import { Suspense, lazy, useCallback, useEffect, useRef, useState } from 'react';
import { Route, Routes, useLocation, type Location } from 'react-router-dom';
import { AnimatePresence, MotionConfig, motion, useReducedMotion } from 'motion/react';
import { AmbientBackground } from './components/AmbientBackground';
import { DuoViewportProvider } from './components/DuoViewportProvider';
import { Header } from './components/Header';
import { VersionRail } from './components/VersionRail';
import { PrivacyProvider } from './components/Privacy';
import { SoundProvider } from './components/Sound';
import { StartupIntro } from './components/StartupIntro';
import { TutorialSequence } from './components/TutorialSequence';
import { GemMark } from './components/GemMark';
import Home from './pages/Home';
import { useGlassPointer } from './hooks/useGlassPointer';
import { useDeviceTilt } from './hooks/useDeviceTilt';
import { exitTween, routeEnter } from './lib/motion';
import { playUiSound } from './lib/sound';
import {
  getSettings,
  hasSeenTutorial,
  markTutorialSeen,
  resolveQuality,
  useSettings,
} from './lib/settings';

// Home is imported directly so it is already in the DOM the instant the opening
// curtain starts to clear. Every other route stays lazy-loaded.
const Emulator = lazy(() => import('./pages/Emulator'));
const MoreInfo = lazy(() => import('./pages/MoreInfo'));
const Downloads = lazy(() => import('./pages/Downloads'));
const Netplay = lazy(() => import('./pages/Netplay'));
const Status = lazy(() => import('./pages/Status'));
const About = lazy(() => import('./pages/About'));
const Changelog = lazy(() => import('./pages/Changelog'));
const Settings = lazy(() => import('./pages/Settings'));
const NotFound = lazy(() => import('./pages/NotFound'));

const INTRO_SEEN_KEY = 'aggems.intro.seen.v1';

type IntroStage = 'none' | 'waiting' | 'revealing' | 'handoff';
type TutorialStage = 'off' | 'armed' | 'on' | 'revealing';

function RouteLoading() {
  return (
    <div className="route-loading" role="status" aria-live="polite">
      <GemMark size={54} className="route-loading__gem" />
      <span>Opening…</span>
    </div>
  );
}

function AppShell() {
  const location = useLocation();
  const reduceMotion = useReducedMotion();
  const quality = resolveQuality(useSettings().perfMode);
  // Lower levels soften the route blur; Low removes it and skips the bridge gem.
  const enterBlur = quality === 'high' ? 'blur(8px)' : quality === 'balanced' ? 'blur(4px)' : 'none';
  const exitBlur = quality === 'high' ? 'blur(5px)' : quality === 'balanced' ? 'blur(2px)' : 'none';
  useGlassPointer();
  // Phone gyroscope tilt on every page except the emulator. Off for reduced
  // motion and the Low performance level.
  useDeviceTilt(location.pathname !== '/emulator' && quality !== 'low');

  // ── Startup opening ───────────────────────────────────────────────────────
  // By default the opening runs once per tab session on the Home route. When
  // the visitor turns on "Play the opening every time Home loads" in Settings,
  // it plays on every fresh Home load instead. It never runs on deep links and
  // never when the visitor prefers reduced motion. Until the curtain starts to
  // clear, the app itself is not mounted, so nothing animates or takes focus
  // behind the overlay.
  const [intro, setIntro] = useState<IntroStage>(() => {
    if (location.pathname !== '/') return 'none';
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return 'none';
    if (!getSettings().introEveryStartup) {
      try {
        if (window.sessionStorage.getItem(INTRO_SEEN_KEY) === '1') return 'none';
      } catch {
        // If session storage is blocked, the opening still plays normally.
      }
    }
    return 'waiting';
  });
  // First visit on Home: the opening hands off into a short automatic tour
  // before Home appears. Returning visitors go straight to Home as before.
  const [tutorial, setTutorial] = useState<TutorialStage>(() =>
    intro === 'waiting' && !hasSeenTutorial() ? 'armed' : 'off',
  );
  const tutorialRef = useRef(tutorial);
  tutorialRef.current = tutorial;
  const hadIntroRef = useRef(intro !== 'none');
  const appVisible = intro === 'revealing' || (intro === 'none' && tutorial !== 'on');

  const revealIntro = useCallback(() => {
    setIntro((current) => (current === 'waiting' ? 'revealing' : current));
  }, []);
  const startTutorial = useCallback(() => {
    setIntro('handoff');
    setTutorial('on');
  }, []);
  const revealTutorial = useCallback(() => {
    setTutorial('revealing');
  }, []);
  const finishTutorial = useCallback(() => {
    markTutorialSeen();
    try {
      window.sessionStorage.setItem(INTRO_SEEN_KEY, '1');
    } catch {
      // Storage can be blocked in private windows; closing still works.
    }
    setTutorial('off');
  }, []);
  // Mark the opening as seen only when it finishes or is skipped. The first
  // visit on GitHub Pages reloads once after the service worker claims the page
  // (to enable COOP/COEP); writing the flag at mount would make that reload
  // swallow the opening. Waiting until here lets it replay after the reload.
  const finishIntro = useCallback(() => {
    try {
      window.sessionStorage.setItem(INTRO_SEEN_KEY, '1');
    } catch {
      // Storage can be blocked in private windows; closing still works.
    }
    // If the opening was skipped, skip the tour too and remember that.
    if (tutorialRef.current === 'armed') {
      markTutorialSeen();
      setTutorial('off');
    }
    setIntro('none');
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    let value: string | null = null;
    if (intro === 'waiting') value = 'waiting';
    else if (intro === 'revealing') value = 'revealing';
    else if (intro === 'handoff') value = 'handoff';
    else if (tutorial === 'on') value = 'tutorial';
    else if (tutorial === 'revealing') value = 'tutorial-revealing';
    if (value) root.dataset.intro = value;
    else delete root.dataset.intro;
    return () => {
      delete root.dataset.intro;
    };
  }, [intro, tutorial]);

  // Hand keyboard focus to the page once the opening (and tour) has fully left.
  useEffect(() => {
    if (intro !== 'none' || tutorial !== 'off' || !hadIntroRef.current) return;
    hadIntroRef.current = false;
    const frame = window.requestAnimationFrame(() => {
      document.getElementById('main-content')?.focus({ preventScroll: true });
    });
    return () => window.cancelAnimationFrame(frame);
  }, [intro, tutorial]);

  // ── Route transition choreography ────────────────────────────────────────
  // `displayLocation` is the page currently on screen. When the real location
  // changes, the current page exits (opacity + small lift + blur), the route
  // gem spins through the gap, and only then does the next page mount. This
  // guarantees there is never a white frame, a content jump, or two pages
  // fighting over scroll position.
  const latestLocation = useRef(location);
  latestLocation.current = location;
  const [displayLocation, setDisplayLocation] = useState<Location>(location);
  const [stage, setStage] = useState<'in' | 'out'>('in');
  const firstPath = useRef(location.pathname);
  const didMount = useRef(false);

  const [gem, setGem] = useState<{ key: number } | null>(null);
  const gemTimer = useRef<number | null>(null);

  useEffect(() => {
    if (location.pathname !== displayLocation.pathname && stage === 'in') {
      setStage('out');
    }
  }, [location.pathname, displayLocation.pathname, stage]);

  useEffect(() => {
    const root = document.documentElement;
    root.dataset.immersive = location.pathname === '/emulator' ? 'true' : 'false';
    return () => {
      delete root.dataset.immersive;
    };
  }, [location.pathname]);

  // Spin the emerald gem as a bridge between major sections. Skipped on first
  // load and whenever the visitor prefers reduced motion.
  useEffect(() => {
    if (location.pathname === firstPath.current) {
      firstPath.current = '';
      return;
    }
    if (reduceMotion || quality === 'low') {
      setGem(null);
      return;
    }
    setGem((previous) => ({ key: (previous?.key ?? 0) + 1 }));
    if (gemTimer.current) window.clearTimeout(gemTimer.current);
    gemTimer.current = window.setTimeout(() => setGem(null), 780);
    return () => {
      if (gemTimer.current) window.clearTimeout(gemTimer.current);
    };
  }, [location.pathname, reduceMotion, quality]);

  // After the old page has finished exiting, swap in the latest location and
  // let the new page enter.
  const handleExitComplete = () => {
    setDisplayLocation(latestLocation.current);
    setStage('in');
  };

  // Scroll to the top, move keyboard focus to the new page, and add a soft
  // water-drop cue, but not on the very first load.
  useEffect(() => {
    if (!didMount.current) {
      didMount.current = true;
      return;
    }
    window.scrollTo(0, 0);
    document.getElementById('main-content')?.focus({ preventScroll: true });
    playUiSound('open', { volume: 0.65 });
  }, [displayLocation.pathname]);

  return (
    <div className="app">
      <AmbientBackground />

      {appVisible && <Header />}

      {appVisible && gem && (
        <motion.div
          key={gem.key}
          className="route-gem"
          aria-hidden="true"
          initial={{ opacity: 0, scale: 0.45, rotate: -28, y: 8 }}
          animate={{
            opacity: [0, 1, 0.95, 0],
            scale: [0.45, 1.08, 0.92, 0.72],
            rotate: [-28, 14, 62, 104],
            y: [8, -8, -2, 0],
            transition: { duration: 0.72, times: [0, 0.28, 0.68, 1], ease: [0.22, 1, 0.36, 1] },
          }}
        >
          <GemMark size={132} sparkle />
        </motion.div>
      )}

      <AnimatePresence onExitComplete={handleExitComplete}>
        {appVisible && stage === 'in' && (
          <motion.main
            id="main-content"
            className="route-main"
            tabIndex={-1}
            key={displayLocation.pathname}
            initial={{ opacity: 0, y: 16, filter: enterBlur }}
            animate={{ opacity: 1, y: 0, filter: 'blur(0px)', transition: routeEnter }}
            exit={{ opacity: 0, y: -10, filter: exitBlur, transition: exitTween }}
          >
            <Suspense fallback={<RouteLoading />}>
              <Routes location={displayLocation}>
                <Route path="/" element={<Home />} />
                <Route path="/emulator" element={<Emulator />} />
                <Route path="/more-info" element={<MoreInfo />} />
                <Route path="/downloads" element={<Downloads />} />
                <Route path="/netplay" element={<Netplay />} />
                <Route path="/status" element={<Status />} />
                <Route path="/about" element={<About />} />
                <Route path="/changelog" element={<Changelog />} />
                <Route path="/settings" element={<Settings />} />
                <Route path="*" element={<NotFound />} />
              </Routes>
            </Suspense>
          </motion.main>
        )}
      </AnimatePresence>

      {appVisible && <VersionRail />}

      {intro !== 'none' && (
        <StartupIntro
          onReveal={revealIntro}
          onFinish={finishIntro}
          onTutorial={tutorial === 'armed' || tutorial === 'on' ? startTutorial : undefined}
        />
      )}

      {(tutorial === 'on' || tutorial === 'revealing') && (
        <TutorialSequence onReveal={revealTutorial} onFinish={finishTutorial} />
      )}
    </div>
  );
}

export default function App() {
  const quality = resolveQuality(useSettings().perfMode);
  return (
    // DuoViewportProvider tracks size, safe areas and posture once for the
    // whole app (see src/hooks/useDuoViewport.ts).
    <DuoViewportProvider>
      <SoundProvider>
        <PrivacyProvider>
          <MotionConfig reducedMotion={quality === 'low' ? 'always' : 'user'}>
            <AppShell />
          </MotionConfig>
        </PrivacyProvider>
      </SoundProvider>
    </DuoViewportProvider>
  );
}
