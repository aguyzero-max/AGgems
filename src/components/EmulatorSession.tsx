import { useCallback, useEffect, useRef, useState, type CSSProperties } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowLeft,
  Expand,
  Info,
  LockKeyhole,
  LogOut,
  Minimize2,
  TriangleAlert,
} from 'lucide-react';
import { GemMark } from './GemMark';
import { ConsoleGlyph } from './ConsoleGlyph';
import { exitTween, springSoft } from '../lib/motion';
import { FAMILY_MAP } from '../data/consoles';
import {
  FRAME_SOURCE,
  PARENT_SOURCE,
  type EmulatorSessionPayload,
  type FrameActivityMessage,
  type FrameStatusMessage,
} from '../lib/emulator';
import { VERSION } from '../data/version';

interface EmulatorSessionProps {
  session: EmulatorSessionPayload;
  onEnd: () => void;
}

type FrameState = {
  state: 'loading' | 'running' | 'error';
  message?: string;
  detail?: string;
};

/**
 * Immersive player.
 *
 * EmulatorJS is embedded the way its authors recommend for SPAs: inside an
 * iframe (public/emulator-frame.html). EmulatorJS rewrites globals and the DOM,
 * so running it directly inside React would break both. The iframe also lets
 * the emulator live in its own document with cross-origin isolation headers
 * for threaded cores such as PSP.
 *
 * Handshake
 * ─────────
 *  1. The iframe loads <base>emulator-frame.html (base = / on Vercel,
 *     /AGgems/ on GitHub Pages) and fires `onLoad`.
 *  2. This component posts { type: "boot", core, gameName, file, biosFile }
 *     to the frame. File objects are structured-cloned; they never touch a
 *     network.
 *  3. The frame creates blob URLs, injects EmulatorJS's loader.js from its CDN,
 *     and posts { type: "status", state } back as it loads and becomes ready.
 *  4. While a game is loading or has failed, a Liquid Glass veil covers the
 *     iframe. When the frame reports "running", the veil fades away.
 *
 * The glass control bar at the top wakes on pointer activity (forwarded from
 * the frame) and dims to 30% after a few idle seconds so the game feels
 * full-screen without trapping keyboard users.
 *
 * Rendered through a portal on document.body. The route transition puts a
 * `filter` on <main>, which would otherwise make it the containing block for
 * this fixed overlay and break true full-viewport immersion.
 */
export function EmulatorSession({ session, onEnd }: EmulatorSessionProps) {
  const stageRef = useRef<HTMLDivElement>(null);
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const bootedRef = useRef(false);
  const idleTimer = useRef<number | null>(null);

  const [frameState, setFrameState] = useState<FrameState>({ state: 'loading' });
  const [chromeIdle, setChromeIdle] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const { gameConsole, core, gameName, file, biosFile } = session;
  const accent = FAMILY_MAP[gameConsole.family];
  const isRunning = frameState.state === 'running';

  const wakeChrome = useCallback(() => {
    setChromeIdle(false);
    if (idleTimer.current) window.clearTimeout(idleTimer.current);
    idleTimer.current = window.setTimeout(() => setChromeIdle(true), 3400);
  }, []);

  // Hide the fixed version rail while a game is on screen. The version is
  // still shown inside the player's control bar.
  useEffect(() => {
    const root = document.documentElement;
    root.dataset.emulatorSession = 'true';
    return () => {
      delete root.dataset.emulatorSession;
    };
  }, []);

  // Wake the control bar once on mount and clear its timer on unmount.
  useEffect(() => {
    wakeChrome();
    return () => {
      if (idleTimer.current) window.clearTimeout(idleTimer.current);
    };
  }, [wakeChrome]);

  // Listen for status + activity messages from the emulator frame.
  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      if (event.origin !== window.location.origin) return;
      if (event.source !== iframeRef.current?.contentWindow) return;
      const data = event.data as FrameStatusMessage | FrameActivityMessage | null;
      if (!data || data.source !== FRAME_SOURCE) return;

      if (data.type === 'activity') {
        wakeChrome();
        return;
      }
      if (data.type === 'status') {
        setFrameState({ state: data.state, message: data.message, detail: data.detail });
      }
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, [wakeChrome]);

  // Track fullscreen changes triggered by either our button or Escape.
  useEffect(() => {
    const onChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onChange);
    return () => document.removeEventListener('fullscreenchange', onChange);
  }, []);

  const handleFrameLoad = () => {
    if (bootedRef.current) return;
    bootedRef.current = true;
    const target = iframeRef.current?.contentWindow;
    if (!target) {
      setFrameState({ state: 'error', message: 'The player frame could not be opened.' });
      return;
    }
    target.postMessage(
      {
        source: PARENT_SOURCE,
        type: 'boot',
        core,
        gameName,
        file,
        biosFile,
      },
      window.location.origin,
    );
  };

  const toggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement) await stageRef.current?.requestFullscreen();
      else await document.exitFullscreen();
    } catch {
      // Some browsers block fullscreen without a direct gesture or in iframes;
      // the button simply stays in its current state.
    }
  };

  return createPortal(
    <motion.div
      ref={stageRef}
      className="emu-session"
      role="region"
      aria-label={`${gameConsole.fullName} emulator: ${gameName}`}
      initial={{ opacity: 0, scale: 0.965, borderRadius: 32 }}
      animate={{ opacity: 1, scale: 1, borderRadius: 0, transition: springSoft }}
      exit={{ opacity: 0, scale: 0.97, transition: exitTween }}
      onPointerMove={wakeChrome}
    >
      <iframe
        ref={iframeRef}
        className="emu-session__frame"
        src={`${import.meta.env.BASE_URL}emulator-frame.html`}
        title={`${gameConsole.fullName} emulator — ${gameName}`}
        allow="autoplay; fullscreen; gamepad; clipboard-write; cross-origin-isolated"
        allowFullScreen
        onLoad={handleFrameLoad}
      />

      {/* Loading + error veil */}
      <AnimatePresence>
        {!isRunning && (
          <motion.div
            className="emu-session__veil"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1, transition: { duration: 0.25, delay: 0.1 } }}
            exit={{ opacity: 0, transition: { duration: 0.5, ease: 'easeOut' } }}
          >
            {frameState.state === 'loading' ? (
              <div className="emu-loader" role="status" aria-live="polite">
                <div className="emu-loader__stage">
                  <span className="emu-loader__orbit" aria-hidden="true">
                    <span />
                  </span>
                  <GemMark size={94} sparkle className="emu-loader__gem" />
                </div>
                <p className="eyebrow">
                  <span className="eyebrow__dot" />
                  Starting {gameConsole.name}
                </p>
                <h2 className="emu-loader__title">Preparing your game</h2>
                <p className="emu-loader__text">
                  {frameState.message || 'Waking up the emulator core.'}
                </p>
                <span className="emu-loader__privacy">
                  <LockKeyhole size={13} aria-hidden="true" />
                  Reading your ROM locally. Nothing is uploaded.
                </span>
              </div>
            ) : (
              <div className="emu-loader emu-loader--error" role="alert">
                <span className="emu-loader__error-icon" aria-hidden="true">
                  <TriangleAlert size={28} />
                </span>
                <p className="eyebrow eyebrow--warm">
                  <span className="eyebrow__dot" />
                  Core did not start
                </p>
                <h2 className="emu-loader__title">That one would not boot.</h2>
                <p className="emu-loader__text">
                  {frameState.message || 'The emulator core stopped before the game could start.'}
                </p>
                {gameConsole.note && (
                  <p className="emu-loader__note">
                    <Info size={15} aria-hidden="true" />
                    {gameConsole.note}
                  </p>
                )}
                {frameState.detail && <code className="emu-loader__detail">{frameState.detail}</code>}
                <div className="emu-loader__actions">
                  <motion.button
                    type="button"
                    className="btn btn--primary btn--compact"
                    whileTap={{ scale: 0.96 }}
                    transition={springSoft}
                    onClick={onEnd}
                  >
                    <ArrowLeft size={15} aria-hidden="true" />
                    Back to library
                  </motion.button>
                </div>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Auto-dimming Liquid Glass control bar */}
      <div className="emu-session__chrome">
        <div
          className={`emu-chrome glass glass--refract${chromeIdle && isRunning ? ' is-idle' : ''}`}
          data-glass
          style={{ '--accent': accent.accent } as CSSProperties}
        >
          <motion.button
            type="button"
            className="emu-chrome__btn"
            whileTap={{ scale: 0.95 }}
            transition={springSoft}
            onClick={onEnd}
          >
            <LogOut size={15} aria-hidden="true" />
            <span>End session</span>
          </motion.button>

          <div className="emu-chrome__title">
            <span className="emu-chrome__glyph" aria-hidden="true">
              <ConsoleGlyph kind={gameConsole.glyph} size={20} />
            </span>
            <span className="emu-chrome__names">
              <strong>{gameConsole.name}</strong>
              <em title={gameName}>{gameName}</em>
            </span>
          </div>

          <div className="emu-chrome__right">
            <span className="emu-chrome__live" aria-live="polite">
              <span className={`pulse-dot${isRunning ? '' : ' pulse-dot--idle'}`} aria-hidden="true" />
              <span className="emu-chrome__live-label">{isRunning ? 'Running' : 'Loading'}</span>
            </span>
            <span className="emu-chrome__version">v{VERSION}</span>
            <button
              type="button"
              className="emu-chrome__btn emu-chrome__btn--icon"
              aria-label={isFullscreen ? 'Exit full screen' : 'Enter full screen'}
              onClick={toggleFullscreen}
            >
              {isFullscreen ? <Minimize2 size={15} aria-hidden="true" /> : <Expand size={15} aria-hidden="true" />}
            </button>
          </div>
        </div>
      </div>
    </motion.div>,
    document.body,
  );
}
