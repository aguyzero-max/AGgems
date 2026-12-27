import { useCallback, useEffect, useRef, useState, type CSSProperties } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowLeft,
  Expand,
  Eye,
  Gamepad2,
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
import { ControllerBindings, type ConnectedGamepad } from './ControllerBindings';
import { ControlCustomizer } from './ControlCustomizer';
import { BiosQuickSwitch } from './BiosManager';
import { useModalFocus } from '../hooks/useModalFocus';
import { useDuoViewport, useDuoWatch } from '../hooks/useDuoViewport';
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
  type FrameControlBinding,
  type FrameControlsMessage,
  type FrameGamepadMessage,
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
/** On the open display, Focus Mode starts after this much rest. */
const FOCUS_IDLE_MS = 6800;
const STATE_EXPORT_TIMEOUT_MS = 1800;

type ToastKind = 'info' | 'controller';

/** Turn a Gamepad API id into a short name for notifications. */
function friendlyControllerName(raw: string | undefined): string {
  let name = (raw ?? '').trim();
  if (!name) return 'External controller';
  name = name
    .replace(/\s*\([^()]*?(?:vendor|product|standard gamepad)[^()]*?\)/gi, '')
    .replace(/\s*\([0-9a-f]{4}:[0-9a-f]{4}\)\s*$/i, '')
    .replace(/\s{2,}/g, ' ')
    .trim();
  return name || 'External controller';
}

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
  const gameRef = useRef<HTMLDivElement>(null);
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const chromeRef = useRef<HTMLDivElement>(null);
  const endBtnRef = useRef<HTMLButtonElement>(null);
  const drawerRef = useRef<HTMLElement>(null);
  const drawerHeadingRef = useRef<HTMLHeadingElement>(null);
  const bindingsRef = useRef<HTMLDivElement>(null);
  const bindingsHeadingRef = useRef<HTMLHeadingElement>(null);
  const bootedRef = useRef(false);
  const idleTimer = useRef<number | null>(null);
  const drawerOpenRef = useRef(false);
  const bindingsOpenRef = useRef(false);
  const gamepadsRef = useRef<Map<number, ConnectedGamepad>>(new Map());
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
  const focusEligibleRef = useRef(false);
  const lastBoxRef = useRef({ width: 0, height: 0 });
  const handleSwapStateRef = useRef<(message: FrameStateMessage) => void>(() => {});

  const [frameState, setFrameState] = useState<FrameState>({ state: 'loading' });
  const [chromeHidden, setChromeHidden] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [frameKey, setFrameKey] = useState(0);
  const [loadedBiosId, setLoadedBiosId] = useState<string | null>(session.biosEntryId ?? null);
  const [loadedBiosLabel, setLoadedBiosLabel] = useState<string | null>(session.biosLabel);
  const [swapBusy, setSwapBusy] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [bindingsOpen, setBindingsOpen] = useState(false);
  const [controls, setControls] = useState<Record<string, FrameControlBinding> | null>(null);
  const [gamepads, setGamepads] = useState<ConnectedGamepad[]>([]);
  const [toast, setToast] = useState<{ message: string; icon: ToastKind } | null>(null);
  const [coarsePointer, setCoarsePointer] = useState(
    () => typeof window !== 'undefined' && window.matchMedia('(any-pointer: coarse)').matches,
  );
  const [touchDetected, setTouchDetected] = useState(false);
  const [focusMode, setFocusMode] = useState(false);

  const settings = useSettings();
  const viewport = useDuoViewport();
  // The game surface is a critical panel: re-measure when its box changes.
  useDuoWatch(gameRef);
  const { gameConsole, core, gameName, file } = session;
  const accent = FAMILY_MAP[gameConsole.family];
  const isRunning = frameState.state === 'running';
  const padLayout = padLayoutFor(gameConsole.id);
  const hasBiosTarget = Boolean(biosTargetFor(gameConsole.id));
  const showPad =
    isRunning &&
    settings.touchControls !== 'off' &&
    (settings.touchControls === 'always' || coarsePointer || touchDetected);

  // Dual-pane (open inner display / wide window): game plus a glass side
  // panel. Needs real landscape room; the Duo inner display is ~890 x 626,
  // so the closed outer display (466 x 678) and portrait phones never enter
  // it. Decided from the viewport, never from a device name.
  const dualPaneEligible = viewport.isWide && viewport.width >= 780 && viewport.height >= 480;
  const dualPane = dualPaneEligible && !focusMode;

  runningRef.current = isRunning;
  drawerOpenRef.current = drawerOpen;
  bindingsOpenRef.current = bindingsOpen;
  chromeHiddenRef.current = chromeHidden;
  focusEligibleRef.current = dualPaneEligible && isRunning && !drawerOpen && !bindingsOpen;
  if (lastBoxRef.current.width === 0) {
    lastBoxRef.current = { width: viewport.width, height: viewport.height };
  }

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
    const startedAt = performance.now();
    const tick = () => {
      // Never hide while a game is not running, while the drawer is open, or
      // while a keyboard user is focused inside the bar.
      if (
        !runningRef.current ||
        drawerOpenRef.current ||
        bindingsOpenRef.current ||
        chromeRef.current?.contains(document.activeElement)
      ) {
        idleTimer.current = window.setTimeout(tick, 900);
        return;
      }
      const elapsed = performance.now() - startedAt;
      const eligible = focusEligibleRef.current;
      // Open display: after the bar is hidden and the visitor keeps playing,
      // Focus Mode hides the side panel too.
      if (elapsed >= FOCUS_IDLE_MS && eligible && chromeHiddenRef.current) {
        idleTimer.current = null;
        setFocusMode(true);
        return;
      }
      if (elapsed >= CHROME_IDLE_MS) {
        if (!chromeHiddenRef.current) {
          setChromeHidden(true);
          idleTimer.current = eligible
            ? window.setTimeout(tick, Math.max(50, FOCUS_IDLE_MS - elapsed))
            : null;
          return;
        }
        idleTimer.current = eligible ? window.setTimeout(tick, 400) : null;
        return;
      }
      idleTimer.current = window.setTimeout(tick, CHROME_IDLE_MS - elapsed);
    };
    idleTimer.current = window.setTimeout(tick, CHROME_IDLE_MS);
  }, [clearIdleTimer]);

  const wakeChrome = useCallback(() => {
    setChromeHidden(false);
    scheduleIdle();
  }, [scheduleIdle]);

  const enterFocusMode = useCallback(() => {
    clearIdleTimer();
    setChromeHidden(true);
    setFocusMode(true);
  }, [clearIdleTimer]);

  const exitFocusMode = useCallback(() => {
    setFocusMode(false);
    setChromeHidden(false);
    wakeChrome();
  }, [wakeChrome]);

  // Start the idle countdown once a game is actually running; reveal the bar
  // again whenever loading begins or a new session mounts.
  useEffect(() => {
    if (isRunning) wakeChrome();
    else {
      clearIdleTimer();
      setChromeHidden(false);
    }
  }, [isRunning, wakeChrome, clearIdleTimer]);

  // Drawer / bindings state changes keep the bar awake. While either is open,
  // the idle tick keeps re-arming without hiding.
  useEffect(() => {
    wakeChrome();
  }, [drawerOpen, bindingsOpen, wakeChrome]);

  // Focus Mode: hides the top bar and the side panel so the open display shows
  // almost nothing but the game. It ends as soon as the window is no longer
  // large enough (for example after folding back to the outer display).
  useEffect(() => {
    if (!focusMode) return;
    clearIdleTimer();
    setChromeHidden(true);
  }, [focusMode, clearIdleTimer]);

  useEffect(() => {
    if (dualPaneEligible || !focusMode) return;
    setFocusMode(false);
    wakeChrome();
  }, [dualPaneEligible, focusMode, wakeChrome]);

  // Escape leaves Focus Mode for keyboard users.
  useEffect(() => {
    if (!focusMode) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') exitFocusMode();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [focusMode, exitFocusMode]);

  // After a fold or unfold the iframe keeps its element, its ROM and the core
  // state (nothing remounts). If keyboard input was with the game, hand focus
  // straight back so the next key still reaches the core.
  useEffect(() => {
    const last = lastBoxRef.current;
    if (last.width === viewport.width && last.height === viewport.height) return;
    lastBoxRef.current = { width: viewport.width, height: viewport.height };
    if (!isRunning) return;
    const iframe = iframeRef.current;
    if (!iframe) return;
    const active = document.activeElement;
    if (active === iframe || active === document.body || active === null) {
      window.requestAnimationFrame(() => {
        try {
          iframe.focus({ preventScroll: true });
          iframe.contentWindow?.focus();
        } catch {
          // Focus hand-back is best effort.
        }
      });
    }
  }, [viewport.width, viewport.height, isRunning]);

  // Tab reveals the hidden bar and puts focus on its first control, so keyboard
  // users always have a way back to End session, Controls, and fullscreen.
  // In Focus Mode it also restores the side panel.
  useEffect(() => {
    if (!chromeHidden || drawerOpen || bindingsOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Tab') return;
      event.preventDefault();
      if (focusMode) setFocusMode(false);
      setChromeHidden(false);
      wakeChrome();
      window.requestAnimationFrame(() => endBtnRef.current?.focus({ preventScroll: true }));
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [chromeHidden, drawerOpen, bindingsOpen, focusMode, wakeChrome]);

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

  const showToast = useCallback((message: string, icon: ToastKind = 'info') => {
    setToast({ message, icon });
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 5200);
  }, []);

  // ── External controller notifications ────────────────────────────────────
  const handleGamepadEvent = useCallback(
    (state: 'connected' | 'disconnected', rawId: string, index: number) => {
      const map = gamepadsRef.current;
      if (state === 'connected') {
        const name = friendlyControllerName(rawId);
        const id = rawId || name;
        const existing = map.get(index);
        if (existing && existing.id === id) return;
        map.set(index, { index, id, name });
        setGamepads(Array.from(map.values()).sort((a, b) => a.index - b.index));
        showToast(`Controller connected: ${name}.`, 'controller');
        return;
      }
      const existing = map.get(index);
      map.delete(index);
      if (!existing) return;
      setGamepads(Array.from(map.values()).sort((a, b) => a.index - b.index));
      showToast(`${existing.name} disconnected.`, 'controller');
    },
    [showToast],
  );

  useEffect(() => {
    const onConnected = (event: Event) => {
      const pad = (event as GamepadEvent).gamepad;
      if (!pad) return;
      handleGamepadEvent('connected', pad.id ?? '', typeof pad.index === 'number' ? pad.index : 0);
    };
    const onDisconnected = (event: Event) => {
      const pad = (event as GamepadEvent).gamepad;
      if (!pad) return;
      handleGamepadEvent(
        'disconnected',
        pad.id ?? '',
        typeof pad.index === 'number' ? pad.index : 0,
      );
    };
    window.addEventListener('gamepadconnected', onConnected);
    window.addEventListener('gamepaddisconnected', onDisconnected);
    return () => {
      window.removeEventListener('gamepadconnected', onConnected);
      window.removeEventListener('gamepaddisconnected', onDisconnected);
    };
  }, [handleGamepadEvent]);

  // ── Controller bindings bridge ───────────────────────────────────────────
  const requestControls = useCallback(() => {
    const target = iframeRef.current?.contentWindow;
    if (!target) return;
    target.postMessage(
      { source: PARENT_SOURCE, type: 'controls-get' },
      window.location.origin,
    );
  }, []);

  const sendControlSet = useCallback((index: number, keyCode: number) => {
    const target = iframeRef.current?.contentWindow;
    if (!target) return;
    target.postMessage(
      { source: PARENT_SOURCE, type: 'controls-set', index, keyCode },
      window.location.origin,
    );
  }, []);

  const requestControlsReset = useCallback(() => {
    const target = iframeRef.current?.contentWindow;
    if (!target) return;
    target.postMessage(
      { source: PARENT_SOURCE, type: 'controls-reset' },
      window.location.origin,
    );
  }, []);

  // Ask the running frame for its current controller scheme whenever the
  // Bindings menu opens (or the core restarts while it is open).
  useEffect(() => {
    if (bindingsOpen && isRunning) requestControls();
  }, [bindingsOpen, isRunning, requestControls]);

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

    setBindingsOpen(false);
    setControls(null);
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
      const data = event.data as
        | FrameStatusMessage
        | FrameActivityMessage
        | FrameStateMessage
        | FrameControlsMessage
        | FrameGamepadMessage
        | null;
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
      if (data.type === 'controls') {
        setControls(data.controls);
        return;
      }
      if (data.type === 'gamepad') {
        handleGamepadEvent(data.state, data.id, data.index);
        return;
      }
      if (data.type === 'status') {
        setFrameState({ state: data.state, message: data.message, detail: data.detail });
      }
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, [wakeChrome, handleGamepadEvent]);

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

  const closeBindings = useCallback(() => setBindingsOpen(false), []);
  useModalFocus(bindingsOpen, closeBindings, bindingsRef, bindingsHeadingRef);
  const openBindings = useCallback(() => {
    wakeChrome();
    setDrawerOpen(false);
    setFocusMode(false);
    setBindingsOpen(true);
  }, [wakeChrome]);

  return createPortal(
    <motion.div
      ref={stageRef}
      className={`emu-session${dualPane ? ' is-duopane' : ''}${focusMode ? ' is-focus' : ''}`}
      role="region"
      aria-label={`${gameConsole.fullName} emulator: ${gameName}`}
      initial={{ opacity: 0, scale: 0.965, borderRadius: 32 }}
      animate={{ opacity: 1, scale: 1, borderRadius: 0, transition: springSoft }}
      exit={{ opacity: 0, scale: 0.97, transition: exitTween }}
      onPointerMove={handleStagePointerMove}
    >
      {/* Game surface. It stays mounted across posture changes so the emulator
          never reloads; only its box resizes. It is also a CSS container so
          the chrome can compact itself inside a narrower dual-pane column. */}
      <div ref={gameRef} className="emu-session__game">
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
      {showPad && !drawerOpen && !bindingsOpen && (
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
              className="emu-chrome__btn emu-chrome__btn--bindings"
              aria-label="Controller bindings"
              aria-haspopup="dialog"
              aria-expanded={bindingsOpen}
              disabled={!isRunning}
              onClick={openBindings}
            >
              <Gamepad2 size={15} aria-hidden="true" />
              <span>Bindings</span>
            </button>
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
        <div
          className={`emu-toast${toast.icon === 'controller' ? ' emu-toast--controller' : ''}`}
          role="status"
          aria-live="polite"
        >
          {toast.icon === 'controller' ? (
            <Gamepad2 size={15} aria-hidden="true" />
          ) : (
            <Info size={15} aria-hidden="true" />
          )}
          <span>{toast.message}</span>
        </div>
      )}

      {/* Controller bindings: a translucent board over the game showing the
          console's own controller vector, arrowed key labels and live lights. */}
      <AnimatePresence>
        {bindingsOpen && (
          <motion.div
            className="emu-bindings-layer"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1, transition: { duration: 0.22 } }}
            exit={{ opacity: 0, transition: { duration: 0.18 } }}
            onMouseDown={(event) => {
              if (event.target === event.currentTarget) closeBindings();
            }}
          >
            <motion.div
              ref={bindingsRef}
              className="emu-bindings-dialog"
              role="dialog"
              aria-modal="true"
              aria-labelledby="emu-bindings-title"
              tabIndex={-1}
              initial={{ opacity: 0, y: 16, scale: 0.975 }}
              animate={{ opacity: 1, y: 0, scale: 1, transition: springSoft }}
              exit={{ opacity: 0, y: 10, scale: 0.98, transition: { duration: 0.18, ease: 'easeIn' } }}
            >
              <ControllerBindings
                consoleId={gameConsole.id}
                consoleName={gameConsole.fullName}
                controls={controls}
                ready={Boolean(controls)}
                gamepads={gamepads}
                headingRef={bindingsHeadingRef}
                onClose={closeBindings}
                onReset={requestControlsReset}
                onSetControl={sendControlSet}
              />
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Focus Mode: one small glass pill brings the panel and bar back. */}
      {focusMode && (
        <motion.button
          key="emu-focus-exit"
          type="button"
          className="emu-focus-exit glass glass--refract"
          data-glass
          initial={{ opacity: 0, y: -10, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1, transition: springSoft }}
          whileTap={{ scale: 0.95 }}
          onClick={exitFocusMode}
        >
          <Eye size={15} aria-hidden="true" />
          <span>Show panel</span>
        </motion.button>
      )}
      </div>

      {/* Open display / wide window side panel: console facts, live state and
          quick actions beside the game. Hidden again by Focus Mode. */}
      {dualPane && (
        <motion.aside
          key="emu-side"
          className="emu-side glass glass--strong"
          aria-label="Player panel"
          style={{ '--accent': accent.accent } as CSSProperties}
          initial={{ opacity: 0, x: 28 }}
          animate={{ opacity: 1, x: 0, transition: springSoft }}
        >
          <header className="emu-side__head">
            <span className="emu-side__glyph" aria-hidden="true">
              <ConsoleGlyph kind={gameConsole.glyph} size={22} />
            </span>
            <span className="emu-side__names">
              <strong>{gameConsole.name}</strong>
              <em title={gameName}>{gameName}</em>
            </span>
          </header>

          <div className="emu-side__live" aria-live="polite">
            <span className={`pulse-dot${isRunning ? '' : ' pulse-dot--idle'}`} aria-hidden="true" />
            <span>
              {isRunning ? 'Running' : frameState.state === 'error' ? 'Core did not start' : 'Loading'}
            </span>
          </div>

          <dl className="emu-side__meta">
            <div>
              <dt>Console</dt>
              <dd>{gameConsole.fullName}</dd>
            </div>
            <div>
              <dt>Core</dt>
              <dd>{core}</dd>
            </div>
            {loadedBiosLabel && (
              <div>
                <dt>BIOS</dt>
                <dd>{loadedBiosLabel}</dd>
              </div>
            )}
            <div>
              <dt>Display</dt>
              <dd>
                {Math.round(viewport.width)} × {Math.round(viewport.height)}
              </dd>
            </div>
          </dl>

          <div className="emu-side__actions">
            <button
              type="button"
              className="btn btn--primary btn--compact emu-side__btn"
              onClick={() => {
                wakeChrome();
                setDrawerOpen(true);
              }}
            >
              <SlidersHorizontal size={15} aria-hidden="true" />
              Controls &amp; BIOS
            </button>
            <button
              type="button"
              className="btn btn--ghost btn--compact emu-side__btn"
              disabled={!isRunning}
              onClick={openBindings}
            >
              <Gamepad2 size={15} aria-hidden="true" />
              Controller bindings
            </button>
            <button
              type="button"
              className="btn btn--ghost btn--compact emu-side__btn"
              onClick={toggleFullscreen}
            >
              {isFullscreen ? (
                <Minimize2 size={15} aria-hidden="true" />
              ) : (
                <Expand size={15} aria-hidden="true" />
              )}
              {isFullscreen ? 'Exit full screen' : 'Full screen'}
            </button>
            <button
              type="button"
              className="btn btn--ghost btn--compact emu-side__btn"
              onClick={enterFocusMode}
            >
              <Eye size={15} aria-hidden="true" />
              Focus mode
            </button>
          </div>

          <p className="emu-side__note">
            Focus mode hides this panel and the top bar after a few seconds of rest. The game
            keeps running when you fold or unfold — nothing reloads.
          </p>
        </motion.aside>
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
