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
  SlidersHorizontal,
  TriangleAlert,
  X,
} from 'lucide-react';
import { GemMark } from './GemMark';
import { ConsoleGlyph } from './ConsoleGlyph';
import { GamepadOverlay } from './GamepadOverlay';
import { ControlCustomizer } from './ControlCustomizer';
import { BiosQuickSwitch } from './BiosManager';
import { useModalFocus } from '../hooks/useModalFocus';
import { exitTween, springSoft } from '../lib/motion';
import { FAMILY_MAP } from '../data/consoles';
import { padLayoutFor } from '../data/gamepadLayouts';
import { BIOS_REGION_LABEL, biosTargetFor } from '../data/bios';
import { biosFileForEntry, type BiosEntry } from '../lib/biosStore';
import { useSettings } from '../lib/settings';
import {
  FRAME_SOURCE,
  PARENT_SOURCE,
  type EmulatorSessionPayload,
  type FrameActivityMessage,
  type FrameStateMessage,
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

const CHROME_IDLE_MS = 3200;
const STATE_EXPORT_TIMEOUT_MS = 1800;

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
 *  2. This component posts { type: "boot", core, gameName, file, biosFile,
 *     biosLabel, loadState } to the frame. File objects are structured-cloned;
 *     they never touch a network. The BIOS File is already renamed to the
 *     exact name the core expects.
 *  3. The frame creates blob URLs, injects EmulatorJS's loader.js from its CDN,
 *     and posts { type: "status", state } back as it loads and becomes ready.
 *  4. While a game is loading or has failed, a Liquid Glass veil covers the
 *     iframe. When the frame reports "running", the veil fades away.
 *
 * Top bar
 * ───────
 * The glass control bar hides completely after a few idle seconds while a game
 * is running. It comes back when the pointer reaches the top edge of the game,
 * or when Tab is pressed. Frame activity cannot wake it while hidden, so the
 * game stays full-screen until the visitor reaches for the top.
 *
 * Touch controls
 * ──────────────
 * EmulatorJS's built-in touch pad is hidden by CSS in the frame. AGgems draws
 * its own GamepadOverlay in the parent, with only the buttons a console uses,
 * and forwards RetroPad inputs to the frame through postMessage. The overlay
 * reads the shared settings store, so the Controls drawer here and the central
 * Settings page always agree.
 *
 * BIOS hot swap
 * ─────────────
 * Choosing another stored BIOS asks the running frame for a save state
 * (`export-state`). When the state arrives (or after a short timeout), the
 * iframe is remounted with the new BIOS File and the state is applied once the
 * restarted core is ready. The toast tells the visitor the core restarted, and
 * whether the state was restored.
 *
 * Rendered through a portal on document.body. The route transition puts a
 * `filter` on <main>, which would otherwise make it the containing block for
 * this fixed overlay and break true full-viewport immersion.
 */
export function EmulatorSession({ session, onEnd }: EmulatorSessionProps) {
  const stageRef = useRef<HTMLDivElement>(null);
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const chromeRef = useRef<HTMLDivElement>(null);
  const endBtnRef = useRef<HTMLButtonElement>(null);
  const drawerRef = useRef<HTMLElement>(null);
  const drawerHeadingRef = useRef<HTMLHeadingElement>(null);
  const bootedRef = useRef(false);
  const idleTimer = useRef<number | null>(null);
  const drawerOpenRef = useRef(false);
  const runningRef = useRef(false);
  const chromeHiddenRef = useRef(false);
  const awaitingStateRef = useRef(false);
  const stateTimerRef = useRef<number | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const pendingSwapEntryRef = useRef<BiosEntry | null>(null);
  const pendingBiosRef = useRef<{ file: File | null; label: string | null }>({
    file: session.biosFile,
    label: session.biosLabel,
  });
  const pendingStateRef = useRef<Uint8Array | null>(null);
  const swapBusyRef = useRef(false);
  const handleSwapStateRef = useRef<(message: FrameStateMessage) => void>(() => {});

  const [frameState, setFrameState] = useState<FrameState>({ state: 'loading' });
  const [chromeHidden, setChromeHidden] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [frameKey, setFrameKey] = useState(0);
  const [loadedBiosId, setLoadedBiosId] = useState<string | null>(session.biosEntryId ?? null);
  const [loadedBiosLabel, setLoadedBiosLabel] = useState<string | null>(session.biosLabel);
  const [swapBusy, setSwapBusy] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [coarsePointer, setCoarsePointer] = useState(
    () => typeof window !== 'undefined' && window.matchMedia('(any-pointer: coarse)').matches,
  );
  const [touchDetected, setTouchDetected] = useState(false);

  const settings = useSettings();
  const { gameConsole, core, gameName, file } = session;
  const accent = FAMILY_MAP[gameConsole.family];
  const isRunning = frameState.state === 'running';
  const padLayout = padLayoutFor(gameConsole.id);
  const hasBiosTarget = Boolean(biosTargetFor(gameConsole.id));
  const showPad =
    isRunning &&
    settings.touchControls !== 'off' &&
    (settings.touchControls === 'always' || coarsePointer || touchDetected);

  runningRef.current = isRunning;
  drawerOpenRef.current = drawerOpen;
  chromeHiddenRef.current = chromeHidden;

  // ── Touch / coarse pointer detection for Auto mode ───────────────────────
  useEffect(() => {
    const query = window.matchMedia('(any-pointer: coarse)');
    const onChange = () => setCoarsePointer(query.matches);
    onChange();
    query.addEventListener?.('change', onChange);
    return () => query.removeEventListener?.('change', onChange);
  }, []);

  useEffect(() => {
    const onTouch = () => setTouchDetected(true);
    window.addEventListener('touchstart', onTouch, { passive: true, once: true });
    return () => window.removeEventListener('touchstart', onTouch);
  }, []);

  // ── Auto-hiding top bar ──────────────────────────────────────────────────
  const clearIdleTimer = useCallback(() => {
    if (idleTimer.current) {
      window.clearTimeout(idleTimer.current);
      idleTimer.current = null;
    }
  }, []);

  const scheduleIdle = useCallback(() => {
    clearIdleTimer();
    const tick = () => {
      // Never hide while a game is not running, while the drawer is open, or
      // while a keyboard user is focused inside the bar.
      if (
        !runningRef.current ||
        drawerOpenRef.current ||
        chromeRef.current?.contains(document.activeElement)
      ) {
        idleTimer.current = window.setTimeout(tick, 1200);
        return;
      }
      idleTimer.current = null;
      setChromeHidden(true);
    };
    idleTimer.current = window.setTimeout(tick, CHROME_IDLE_MS);
  }, [clearIdleTimer]);

  const wakeChrome = useCallback(() => {
    setChromeHidden(false);
    scheduleIdle();
  }, [scheduleIdle]);

  // Start the idle countdown once a game is actually running; reveal the bar
  // again whenever loading begins or a new session mounts.
  useEffect(() => {
    if (isRunning) wakeChrome();
    else {
      clearIdleTimer();
      setChromeHidden(false);
    }
  }, [isRunning, wakeChrome, clearIdleTimer]);

  // Drawer state changes keep the bar awake. While the drawer is open, the
  // idle tick keeps re-arming without hiding.
  useEffect(() => {
    wakeChrome();
  }, [drawerOpen, wakeChrome]);

  // Tab reveals the hidden bar and puts focus on its first control, so keyboard
  // users always have a way back to End session, Controls, and fullscreen.
  useEffect(() => {
    if (!chromeHidden || drawerOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Tab') return;
      event.preventDefault();
      wakeChrome();
      window.requestAnimationFrame(() => endBtnRef.current?.focus({ preventScroll: true }));
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [chromeHidden, drawerOpen, wakeChrome]);

  // Hide the fixed version rail while a game is on screen and clear timers.
  useEffect(() => {
    const root = document.documentElement;
    root.dataset.emulatorSession = 'true';
    return () => {
      delete root.dataset.emulatorSession;
      if (idleTimer.current) window.clearTimeout(idleTimer.current);
      if (stateTimerRef.current) window.clearTimeout(stateTimerRef.current);
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
      if (awaitingStateRef.current) {
        awaitingStateRef.current = false;
      }
    };
  }, []);

  const showToast = useCallback((message: string) => {
    setToast(message);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 5200);
  }, []);

  // ── BIOS hot swap ────────────────────────────────────────────────────────
  const performSwap = (
    entry: BiosEntry,
    state: Uint8Array | null,
    fallbackText?: string,
  ) => {
    const label = `${BIOS_REGION_LABEL[entry.region]} BIOS`;
    let nextFile: File;
    try {
      nextFile = biosFileForEntry(entry);
    } catch {
      swapBusyRef.current = false;
      setSwapBusy(false);
      showToast('That BIOS file could not be read from local storage.');
      return;
    }

    pendingBiosRef.current = { file: nextFile, label };
    pendingStateRef.current = state;
    awaitingStateRef.current = false;
    pendingSwapEntryRef.current = null;
    swapBusyRef.current = false;
    bootedRef.current = false;

    setSwapBusy(false);
    setLoadedBiosId(entry.id);
    setLoadedBiosLabel(label);
    setFrameState({ state: 'loading', message: `Restarting the core with the ${label}.` });
    wakeChrome();
    setFrameKey((current) => current + 1);

    const base = `BIOS switched to ${label}. Core restarted`;
    showToast(
      state
        ? `${base} and your game state was restored.`
        : fallbackText ?? `${base}.`,
    );
  };

  const swapBios = (entry: BiosEntry) => {
    if (swapBusyRef.current || entry.id === loadedBiosId) return;
    swapBusyRef.current = true;
    setSwapBusy(true);
    setDrawerOpen(false);

    const label = `${BIOS_REGION_LABEL[entry.region]} BIOS`;
    if (!runningRef.current) {
      performSwap(entry, null, `BIOS switched to ${label}. Core restarted with the new file.`);
      return;
    }

    const target = iframeRef.current?.contentWindow;
    if (!target) {
      performSwap(entry, null, `BIOS switched to ${label}. Core restarted with the new file.`);
      return;
    }

    pendingSwapEntryRef.current = entry;
    awaitingStateRef.current = true;
    target.postMessage({ source: PARENT_SOURCE, type: 'export-state' }, window.location.origin);

    if (stateTimerRef.current) window.clearTimeout(stateTimerRef.current);
    stateTimerRef.current = window.setTimeout(() => {
      stateTimerRef.current = null;
      if (!awaitingStateRef.current) return;
      const pending = pendingSwapEntryRef.current;
      awaitingStateRef.current = false;
      pendingSwapEntryRef.current = null;
      if (!pending) return;
      performSwap(
        pending,
        null,
        `BIOS switched to ${label}. Core restarted; the core did not return a save state, so the game starts fresh.`,
      );
    }, STATE_EXPORT_TIMEOUT_MS);
  };

  handleSwapStateRef.current = (message: FrameStateMessage) => {
    if (!awaitingStateRef.current) return;
    const pending = pendingSwapEntryRef.current;
    if (!pending) return;
    awaitingStateRef.current = false;
    pendingSwapEntryRef.current = null;
    if (stateTimerRef.current) {
      window.clearTimeout(stateTimerRef.current);
      stateTimerRef.current = null;
    }
    const state =
      message.supported && message.data instanceof Uint8Array && message.data.byteLength > 0
        ? message.data
        : null;
    const label = `${BIOS_REGION_LABEL[pending.region]} BIOS`;
    performSwap(
      pending,
      state,
      `BIOS switched to ${label}. Core restarted; this core has no save states, so the game starts fresh.`,
    );
  };

  // ── Frame messages ───────────────────────────────────────────────────────
  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      if (event.origin !== window.location.origin) return;
      if (event.source !== iframeRef.current?.contentWindow) return;
      const data = event.data as FrameStatusMessage | FrameActivityMessage | FrameStateMessage | null;
      if (!data || data.source !== FRAME_SOURCE) return;

      if (data.type === 'activity') {
        // Pointer movement inside the game must not reveal the hidden bar; only
        // the top hot zone or Tab does that.
        if (!chromeHiddenRef.current) wakeChrome();
        return;
      }
      if (data.type === 'state') {
        handleSwapStateRef.current(data);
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
    const loadState = pendingStateRef.current;
    pendingStateRef.current = null;
    target.postMessage(
      {
        source: PARENT_SOURCE,
        type: 'boot',
        core,
        gameName,
        file,
        biosFile: pendingBiosRef.current.file,
        biosLabel: pendingBiosRef.current.label,
        loadState,
      },
      window.location.origin,
    );
  };

  const sendInput = useCallback((index: number, value: number) => {
    const target = iframeRef.current?.contentWindow;
    if (!target) return;
    target.postMessage({ source: PARENT_SOURCE, type: 'input', index, value }, window.location.origin);
  }, []);

  const toggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement) await stageRef.current?.requestFullscreen();
      else await document.exitFullscreen();
    } catch {
      // Some browsers block fullscreen without a direct gesture or in iframes;
      // the button simply stays in its current state.
    }
  };

  const handleStagePointerMove = () => {
    // Reveal a visible bar on any parent pointer activity; when hidden, only
    // the top hot zone wakes it (see .emu-hotzone).
    if (!chromeHidden) wakeChrome();
  };

  const closeDrawer = useCallback(() => setDrawerOpen(false), []);
  useModalFocus(drawerOpen, closeDrawer, drawerRef, drawerHeadingRef);

  return createPortal(
    <motion.div
      ref={stageRef}
      className="emu-session"
      role="region"
      aria-label={`${gameConsole.fullName} emulator: ${gameName}`}
      initial={{ opacity: 0, scale: 0.965, borderRadius: 32 }}
      animate={{ opacity: 1, scale: 1, borderRadius: 0, transition: springSoft }}
      exit={{ opacity: 0, scale: 0.97, transition: exitTween }}
      onPointerMove={handleStagePointerMove}
    >
      <iframe
        key={frameKey}
        ref={iframeRef}
        className="emu-session__frame"
        src={`${import.meta.env.BASE_URL}emulator-frame.html`}
        title={`${gameConsole.fullName} emulator — ${gameName}`}
        allow="autoplay; fullscreen; gamepad; clipboard-write; cross-origin-isolated"
        allowFullScreen
        onLoad={handleFrameLoad}
      />

      {/* Invisible top hot zone: reaching the top edge wakes the hidden bar. */}
      {isRunning && (
        <div
          className="emu-hotzone"
          aria-hidden="true"
          onPointerEnter={wakeChrome}
          onPointerMove={wakeChrome}
          onTouchStart={wakeChrome}
        />
      )}

      {/* AGgems per-console touch controller (replaces the EmulatorJS pad) */}
      {showPad && !drawerOpen && (
        <GamepadOverlay
          layout={padLayout}
          consoleName={gameConsole.fullName}
          onInput={sendInput}
        />
      )}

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

      {/* Auto-hiding Liquid Glass control bar */}
      <div
        className={`emu-session__chrome${chromeHidden ? ' is-hidden' : ''}`}
        aria-hidden={chromeHidden || undefined}
        onFocusCapture={wakeChrome}
      >
        <div
          ref={chromeRef}
          className="emu-chrome glass glass--refract"
          data-glass
          style={{ '--accent': accent.accent } as CSSProperties}
        >
          <motion.button
            ref={endBtnRef}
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
            {loadedBiosLabel && (
              <span className="emu-chrome__bios" title={`BIOS in use: ${loadedBiosLabel}`}>
                {loadedBiosLabel}
              </span>
            )}
            <span className="emu-chrome__live" aria-live="polite">
              <span className={`pulse-dot${isRunning ? '' : ' pulse-dot--idle'}`} aria-hidden="true" />
              <span className="emu-chrome__live-label">{isRunning ? 'Running' : 'Loading'}</span>
            </span>
            <span className="emu-chrome__version">v{VERSION}</span>
            <button
              type="button"
              className="emu-chrome__btn emu-chrome__btn--controls"
              aria-label="Controls and BIOS"
              aria-haspopup="dialog"
              aria-expanded={drawerOpen}
              onClick={() => {
                wakeChrome();
                setDrawerOpen(true);
              }}
            >
              <SlidersHorizontal size={15} aria-hidden="true" />
              <span>Controls</span>
            </button>
            <button
              type="button"
              className="emu-chrome__btn emu-chrome__btn--icon"
              aria-label={isFullscreen ? 'Exit full screen' : 'Enter full screen'}
              onClick={toggleFullscreen}
            >
              {isFullscreen ? (
                <Minimize2 size={15} aria-hidden="true" />
              ) : (
                <Expand size={15} aria-hidden="true" />
              )}
            </button>
          </div>
        </div>
      </div>

      {toast && (
        <div className="emu-toast" role="status" aria-live="polite">
          <Info size={15} aria-hidden="true" />
          <span>{toast}</span>
        </div>
      )}

      {/* Controls & BIOS drawer */}
      <AnimatePresence>
        {drawerOpen && (
          <motion.div
            className="emu-drawer-layer"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1, transition: { duration: 0.2 } }}
            exit={{ opacity: 0, transition: { duration: 0.18 } }}
            onMouseDown={(event) => {
              if (event.target === event.currentTarget) closeDrawer();
            }}
          >
            <motion.aside
              ref={drawerRef}
              className="emu-drawer glass glass--strong"
              role="dialog"
              aria-modal="true"
              aria-labelledby="emu-drawer-title"
              tabIndex={-1}
              initial={{ x: 44, opacity: 0.6 }}
              animate={{ x: 0, opacity: 1, transition: springSoft }}
              exit={{ x: 56, opacity: 0, transition: { duration: 0.2, ease: 'easeIn' } }}
            >
              <header className="emu-drawer__head">
                <div>
                  <p className="eyebrow">
                    <span className="eyebrow__dot" />
                    Controls &amp; BIOS
                  </p>
                  <h2 id="emu-drawer-title" ref={drawerHeadingRef} tabIndex={-1}>
                    While you play
                  </h2>
                  <p className="emu-drawer__lead">
                    Changes apply to this game right away and stay in sync with the Settings page.
                  </p>
                </div>
                <button
                  type="button"
                  className="icon-btn"
                  aria-label="Close controls"
                  onClick={closeDrawer}
                >
                  <X size={18} aria-hidden="true" />
                </button>
              </header>

              <section className="emu-drawer__section" aria-labelledby="emu-drawer-controls-title">
                <h3 id="emu-drawer-controls-title">Touch controls</h3>
                <p className="emu-drawer__note">
                  Only the buttons {gameConsole.name} needs are shown. The preview below uses this
                  console&apos;s layout.
                </p>
                <ControlCustomizer previewLayout={padLayout} previewName={gameConsole.name} />
              </section>

              {hasBiosTarget && (
                <section className="emu-drawer__section" aria-labelledby="emu-drawer-bios-title">
                  <h3 id="emu-drawer-bios-title">{gameConsole.name} BIOS</h3>
                  <p className="emu-drawer__note">
                    Switch the active BIOS and load it without leaving the game. Hot swapping
                    restarts the core, then restores a save state when the core supports it.
                  </p>
                  <BiosQuickSwitch
                    gameConsole={gameConsole}
                    loadedBiosId={loadedBiosId}
                    loadedLabel={loadedBiosLabel}
                    onSwap={swapBios}
                    busy={swapBusy}
                  />
                </section>
              )}
            </motion.aside>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>,
    document.body,
  );
}
