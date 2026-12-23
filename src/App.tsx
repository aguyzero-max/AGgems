import { Suspense, lazy, useEffect, useRef, useState } from 'react';
import { Route, Routes, useLocation, type Location } from 'react-router-dom';
import { AnimatePresence, MotionConfig, motion, useReducedMotion } from 'motion/react';
import { AmbientBackground } from './components/AmbientBackground';
import { Header } from './components/Header';
import { VersionRail } from './components/VersionRail';
import { PrivacyProvider } from './components/Privacy';
import { GemMark } from './components/GemMark';
import { useGlassPointer } from './hooks/useGlassPointer';
import { exitTween, routeEnter } from './lib/motion';

// Route-level code splitting keeps the landing page light. Each chunk is tiny
// and the route gem covers the few milliseconds it takes to fetch one.
const Home = lazy(() => import('./pages/Home'));
const Emulator = lazy(() => import('./pages/Emulator'));
const MoreInfo = lazy(() => import('./pages/MoreInfo'));
const Downloads = lazy(() => import('./pages/Downloads'));
const Netplay = lazy(() => import('./pages/Netplay'));
const Status = lazy(() => import('./pages/Status'));
const About = lazy(() => import('./pages/About'));
const Changelog = lazy(() => import('./pages/Changelog'));
const NotFound = lazy(() => import('./pages/NotFound'));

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
  useGlassPointer();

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
    if (reduceMotion) {
      setGem(null);
      return;
    }
    setGem((previous) => ({ key: (previous?.key ?? 0) + 1 }));
    if (gemTimer.current) window.clearTimeout(gemTimer.current);
    gemTimer.current = window.setTimeout(() => setGem(null), 780);
    return () => {
      if (gemTimer.current) window.clearTimeout(gemTimer.current);
    };
  }, [location.pathname, reduceMotion]);

  // After the old page has finished exiting, swap in the latest location and
  // let the new page enter.
  const handleExitComplete = () => {
    setDisplayLocation(latestLocation.current);
    setStage('in');
  };

  // Scroll to the top and move keyboard focus to the new page, but not on the
  // very first load (that would steal the browser's initial focus).
  useEffect(() => {
    if (!didMount.current) {
      didMount.current = true;
      return;
    }
    window.scrollTo(0, 0);
    document.getElementById('main-content')?.focus({ preventScroll: true });
  }, [displayLocation.pathname]);

  return (
    <div className="app">
      <AmbientBackground />
      <Header />

      {gem && (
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
        {stage === 'in' && (
          <motion.main
            id="main-content"
            className="route-main"
            tabIndex={-1}
            key={displayLocation.pathname}
            initial={{ opacity: 0, y: 16, filter: 'blur(8px)' }}
            animate={{ opacity: 1, y: 0, filter: 'blur(0px)', transition: routeEnter }}
            exit={{ opacity: 0, y: -10, filter: 'blur(5px)', transition: exitTween }}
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
                <Route path="*" element={<NotFound />} />
              </Routes>
            </Suspense>
          </motion.main>
        )}
      </AnimatePresence>

      <VersionRail />
    </div>
  );
}

export default function App() {
  return (
    <PrivacyProvider>
      <MotionConfig reducedMotion="user">
        <AppShell />
      </MotionConfig>
    </PrivacyProvider>
  );
}
