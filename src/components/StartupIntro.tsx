import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent as ReactPointerEvent,
} from 'react';
import { createPortal } from 'react-dom';
import { Play } from 'lucide-react';
import { GemMark } from './GemMark';
import { XMark } from './XMark';
import { VERSION } from '../data/version';
import { isSoundEnabled, stopUiSounds } from '../lib/sound';

/**
 * Console-style opening.
 *
 * Timeline (after the visitor starts it or autoplay is allowed):
 *   0.00–1.90 s  PS3-like ribbons sweep in; Xbox-like light tunnel, rings and
 *                particles converge; the emerald crystal forms.
 *   1.35–2.50 s  Wordmark resolves under the crystal.
 *   2.50–3.40 s  Curtain dissolves while the crystal flies to the real Home
 *                hero gem. Home and the header mount underneath the dissolve,
 *                so there is never a blank frame between opening and page.
 *
 * Browsers block audible autoplay before a gesture. When that happens the same
 * scene waits in a quiet "Press any button to start" state, which is both a
 * familiar console beat and a real click/key press that unlocks the clip.
 */
type Phase = 'checking' | 'gate' | 'playing' | 'revealing' | 'handoff' | 'leaving';

const REVEAL_AT_MS = 2500;
const REVEAL_DURATION_MS = 880;
const FLIGHT_MS = 820;
const LEAVE_DURATION_MS = 380;
/** First visit: let the full clip play, then hand off to the quick tour. */
const TUTORIAL_HANDOFF_MS = 3050;
const HANDOFF_DURATION_MS = 620;
const BASE_URL = import.meta.env.BASE_URL;

/**
 * The opening score lives in a detached element. A natural finish releases the
 * ref so the full clip plays to its end after the overlay unmounts, with no
 * fade and no volume changes.
 */
let introAudio: HTMLAudioElement | null = null;

function getIntroAudio(): HTMLAudioElement {
  if (!introAudio) {
    const audio = new Audio();
    audio.preload = 'auto';
    const mp3 = document.createElement('source');
    mp3.src = `${BASE_URL}audio/startup.mp3`;
    mp3.type = 'audio/mpeg';
    const ogg = document.createElement('source');
    ogg.src = `${BASE_URL}audio/startup.ogg`;
    ogg.type = 'audio/ogg';
    audio.append(mp3, ogg);
    introAudio = audio;
  }
  return introAudio;
}

const MOTES = [
  { x: '-34vw', y: '-24vh', delay: '0.02s', size: 0.8 },
  { x: '31vw', y: '-28vh', delay: '0.16s', size: 1.05 },
  { x: '-41vw', y: '3vh', delay: '0.28s', size: 0.65 },
  { x: '39vw', y: '8vh', delay: '0.1s', size: 0.9 },
  { x: '-27vw', y: '27vh', delay: '0.34s', size: 1.1 },
  { x: '22vw', y: '31vh', delay: '0.2s', size: 0.7 },
  { x: '-11vw', y: '-33vh', delay: '0.4s', size: 0.7 },
  { x: '9vw', y: '35vh', delay: '0.06s', size: 0.95 },
  { x: '-46vw', y: '-10vh', delay: '0.24s', size: 0.7 },
  { x: '44vw', y: '-6vh', delay: '0.32s', size: 0.75 },
  { x: '-19vw', y: '-17vh', delay: '0.12s', size: 0.55 },
  { x: '19vw', y: '15vh', delay: '0.42s', size: 0.65 },
  { x: '-37vw', y: '19vh', delay: '0.46s', size: 0.55 },
  { x: '36vw', y: '-16vh', delay: '0.5s', size: 0.6 },
];

const PASS_KEYS = new Set(['Tab', 'Shift', 'Control', 'Alt', 'Meta', 'CapsLock', 'AltGraph', 'ContextMenu']);

interface StartupIntroProps {
  /** Called the moment the curtain begins to clear. Mount the app here. */
  onReveal: () => void;
  /** Called after the dissolve has finished; unmount the overlay. */
  onFinish: () => void;
  /** Preview mode is opened from Settings; it never marks the opening as seen. */
  preview?: boolean;
  /** First visit: hand off to the quick tour instead of fading to Home. */
  onTutorial?: () => void;
}

export function StartupIntro({
  onReveal,
  onFinish,
  preview = false,
  onTutorial,
}: StartupIntroProps) {
  const [phase, setPhase] = useState<Phase>('checking');
  const phaseRef = useRef<Phase>('checking');
  const timersRef = useRef<number[]>([]);
  const revealTimerRef = useRef<number | null>(null);
  const finishedRef = useRef(false);
  const startedRef = useRef(false);
  const startingRef = useRef(false);

  // Keep the handoff callback in a ref so a parent re-render cannot change
  // the timeline callbacks and restart (or clear) the opening timers.
  const onTutorialRef = useRef(onTutorial);
  onTutorialRef.current = onTutorial;

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const gemRef = useRef<HTMLDivElement>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const startRef = useRef<HTMLButtonElement>(null);

  const setPhaseSafe = useCallback((next: Phase) => {
    phaseRef.current = next;
    setPhase(next);
  }, []);

  const later = useCallback((callback: () => void, ms: number) => {
    const id = window.setTimeout(callback, ms);
    timersRef.current.push(id);
    return id;
  }, []);

  const clearTimers = useCallback(() => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
    if (revealTimerRef.current !== null) {
      window.clearTimeout(revealTimerRef.current);
      revealTimerRef.current = null;
    }
  }, []);

  const stopAudio = useCallback(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.pause();
    try {
      audio.currentTime = 0;
    } catch {
      // Metadata may not be loaded yet in very old browsers. Nothing to reset.
    }
  }, []);

  const finish = useCallback(() => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    clearTimers();
    // Release the element without stopping it: the score keeps playing to its
    // natural end after the overlay unmounts. Only a skip stops the audio.
    audioRef.current = null;
    onFinish();
  }, [clearTimers, onFinish]);

  const beginReveal = useCallback(() => {
    const current = phaseRef.current;
    if (finishedRef.current || current === 'revealing' || current === 'leaving' || current === 'handoff') return;
    setPhaseSafe('revealing');
    onReveal();
    later(finish, REVEAL_DURATION_MS);
  }, [finish, later, onReveal, setPhaseSafe]);

  // The curtain stays dark and dissolves into the tour's identical backdrop;
  // the crystal, ribbons and wordmark fade away while the tour takes over.
  const beginHandoff = useCallback(() => {
    const current = phaseRef.current;
    if (finishedRef.current || current === 'handoff' || current === 'revealing' || current === 'leaving') return;
    setPhaseSafe('handoff');
    onTutorialRef.current?.();
    later(finish, HANDOFF_DURATION_MS);
  }, [finish, later, setPhaseSafe]);

  const beginTimeline = useCallback(() => {
    const current = phaseRef.current;
    if (finishedRef.current) return;
    if (current === 'revealing' || current === 'leaving') return;
    startedRef.current = true;
    startingRef.current = false;
    if (current !== 'playing') setPhaseSafe('playing');

    // Always (re)arm the reveal timer. React Strict Mode runs effects twice in
    // development, and a cleanup between the two runs may have cleared the
    // first timer while the phase is already "playing". Re-arming here keeps
    // the opening moving in that case too.
    if (revealTimerRef.current !== null) window.clearTimeout(revealTimerRef.current);
    const holdForTutorial = Boolean(onTutorialRef.current);
    revealTimerRef.current = window.setTimeout(() => {
      revealTimerRef.current = null;
      if (holdForTutorial) beginHandoff();
      else beginReveal();
    }, holdForTutorial ? TUTORIAL_HANDOFF_MS : REVEAL_AT_MS);
  }, [beginHandoff, beginReveal, setPhaseSafe]);

  /** Start from a real click, tap or key press. */
  const startSequence = useCallback(() => {
    if (startedRef.current || startingRef.current || finishedRef.current) return;
    if (phaseRef.current !== 'gate' && phaseRef.current !== 'checking') return;
    startingRef.current = true;
    stopUiSounds();

    const audio = audioRef.current;
    if (!audio) {
      startingRef.current = false;
      beginTimeline();
      return;
    }

    try {
      audio.currentTime = 0;
    } catch {
      // Ignore; play() will start from the beginning.
    }

    const runVisuals = () => {
      if (!finishedRef.current) beginTimeline();
    };

    try {
      const attempt = audio.play();
      if (attempt && typeof attempt.then === 'function') {
        attempt.then(runVisuals).catch(runVisuals);
      } else {
        runVisuals();
      }
    } catch {
      runVisuals();
    }
  }, [beginTimeline]);

  const skip = useCallback(() => {
    if (finishedRef.current) return;
    const current = phaseRef.current;
    if (current === 'revealing') {
      finish();
      return;
    }
    if (current === 'leaving' || current === 'handoff') return;

    clearTimers();
    stopUiSounds();
    stopAudio();
    setPhaseSafe('leaving');
    onReveal();
    later(finish, LEAVE_DURATION_MS);
  }, [clearTimers, finish, later, onReveal, setPhaseSafe, stopAudio]);

  // Share the detached opening-score element with the timeline callbacks.
  useEffect(() => {
    audioRef.current = getIntroAudio();
  }, []);

  // Try to start on its own when the browser allows it. If not, wait at the gate.
  useEffect(() => {
    const audio = audioRef.current;
    let cancelled = false;

    if (!isSoundEnabled()) {
      // Sound is off: play the visual opening with no audio and no start gate.
      beginTimeline();
      return () => {
        cancelled = true;
        clearTimers();
      };
    }

    if (!audio) {
      setPhaseSafe('gate');
      return () => {
        cancelled = true;
        clearTimers();
      };
    }

    stopUiSounds();
    const started = () => {
      if (!cancelled && phaseRef.current === 'checking') beginTimeline();
    };
    const blocked = () => {
      if (!cancelled && !finishedRef.current && phaseRef.current === 'checking') setPhaseSafe('gate');
    };

    try {
      const attempt = audio.play();
      if (attempt && typeof attempt.then === 'function') {
        attempt.then(started).catch(blocked);
      } else {
        blocked();
      }
    } catch {
      blocked();
    }

    return () => {
      cancelled = true;
      clearTimers();
    };
  }, [beginTimeline, clearTimers, setPhaseSafe]);

  // Stop the clip only if the overlay leaves before a natural finish (a route
  // change, or a preview closed mid-play). A natural finish has already
  // released the ref so the score plays out.
  useEffect(
    () => () => {
      if (!audioRef.current) return;
      stopAudio();
      audioRef.current = null;
    },
    [stopAudio],
  );

  // Gate keyboard controls: almost any key starts; Tab can still reach Skip.
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.repeat) return;
      const current = phaseRef.current;

      if (current === 'gate') {
        if (event.key === 'Escape') {
          event.preventDefault();
          skip();
          return;
        }
        if (PASS_KEYS.has(event.key) || event.ctrlKey || event.metaKey || event.altKey) return;
        event.preventDefault();
        startSequence();
        return;
      }

      if (event.key === 'Escape') {
        if (current === 'revealing') {
          event.preventDefault();
          finish();
        } else if (current === 'playing' || current === 'checking') {
          event.preventDefault();
          skip();
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [finish, skip, startSequence]);

  // Move focus into the overlay as its state changes.
  useEffect(() => {
    if (phase === 'gate') {
      const timer = window.setTimeout(() => startRef.current?.focus({ preventScroll: true }), 80);
      return () => window.clearTimeout(timer);
    }
    if (phase === 'playing' || phase === 'checking') {
      rootRef.current?.focus({ preventScroll: true });
    }
  }, [phase]);

  // Fly the crystal into the real Home hero gem while the curtain clears. The
  // real hero gem is hidden by CSS during the reveal and the clone stays fully
  // opaque until the overlay unmounts, so the swap has no gap. Reading the
  // target rectangle on every frame means the clone follows the gem's float
  // and the hero's entrance, landing on the exact pixel instead of a guess.
  useEffect(() => {
    if (phase !== 'revealing') return;
    const gem = gemRef.current;
    if (!gem) return;

    const from = gem.getBoundingClientRect();
    if (!from.width) return;
    const originX = from.left + from.width / 2;
    const originY = from.top + from.height / 2;

    let frame = 0;
    const startedAt = performance.now();

    const step = (now: number) => {
      const progress = Math.min(1, Math.max(0, (now - startedAt) / FLIGHT_MS));
      const remaining = 1 - progress;
      const ease = 1 - remaining * remaining * remaining;
      const target = document.querySelector<HTMLElement>('.hero__gem');

      if (target) {
        const rect = target.getBoundingClientRect();
        const dx = rect.left + rect.width / 2 - originX;
        const dy = rect.top + rect.height / 2 - originY;
        const scale = 1 + (rect.width / from.width - 1) * ease;
        gem.style.transform = `translate(calc(-50% + ${dx * ease}px), calc(-50% + ${dy * ease}px)) scale(${scale})`;
      } else {
        // Preview mode has no Home hero to fly into; let the crystal shrink
        // and fade in place while the curtain clears.
        gem.style.transform = `translate(-50%, -50%) scale(${1 - ease * 0.22})`;
        gem.style.opacity = String(1 - ease * 0.9);
      }

      if (progress < 1) frame = window.requestAnimationFrame(step);
    };

    frame = window.requestAnimationFrame(step);
    return () => {
      window.cancelAnimationFrame(frame);
      gem.style.transform = '';
      gem.style.opacity = '';
    };
  }, [phase]);

  const handlePointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (phaseRef.current !== 'gate' || event.button !== 0) return;
    if (event.target instanceof Element && event.target.closest('[data-intro-skip]')) return;
    startSequence();
  };

  // Portal to <body> so the opening sits above the privacy banner (z 80) and
  // every other layer inside the app's own stacking context.
  return createPortal(
    <div
      ref={rootRef}
      className={`intro is-${phase}`}
      role="dialog"
      aria-modal="true"
      aria-label={preview ? 'AGgems X startup preview' : 'AGgems X startup'}
      tabIndex={-1}
      data-sound="off"
      data-preview={preview || undefined}
      onPointerDown={handlePointerDown}
    >
      <div className="intro__curtain" aria-hidden="true">
        <div className="intro__aurora" />
        <div className="intro__tunnel" />
        <div className="intro__flash" />
        <div className="intro__sheen" />
        <div className="intro__vignette" />
        {MOTES.map((mote, index) => (
          <span
            key={index}
            className="intro__mote"
            style={
              {
                '--x': mote.x,
                '--y': mote.y,
                '--delay': mote.delay,
                '--size': mote.size,
              } as CSSProperties
            }
          />
        ))}
      </div>

      <div className="intro__stage" aria-hidden="true">
        <svg
          className="intro__waves"
          viewBox="0 0 1440 760"
          preserveAspectRatio="none"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <defs>
            <linearGradient id="intro-wave-gradient" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0" stopColor="#4af0b4" stopOpacity="0" />
              <stop offset="0.22" stopColor="#95ffe2" stopOpacity="0.92" />
              <stop offset="0.54" stopColor="#2cdca4" stopOpacity="0.46" />
              <stop offset="0.82" stopColor="#d2fff0" stopOpacity="0.86" />
              <stop offset="1" stopColor="#4af0b4" stopOpacity="0" />
            </linearGradient>
            <filter id="intro-wave-blur" x="-15%" y="-60%" width="130%" height="220%">
              <feGaussianBlur stdDeviation="12" />
            </filter>
          </defs>
          <g className="intro__wave-group intro__wave-group--back" filter="url(#intro-wave-blur)">
            <path
              className="intro__wave intro__wave--back"
              d="M-260 500 C 80 300, 340 680, 660 480 C 960 290, 1230 600, 1710 360"
            />
            <path
              className="intro__wave intro__wave--back intro__wave--thin"
              d="M-260 612 C 180 392, 380 742, 760 542 C 1110 362, 1320 640, 1710 472"
            />
          </g>
          <g className="intro__wave-group intro__wave-group--front">
            <path
              className="intro__wave intro__wave--front"
              d="M-260 432 C 100 252, 380 562, 700 392 C 1000 232, 1240 472, 1710 252"
            />
            <path
              className="intro__wave intro__wave--front intro__wave--thin"
              d="M-260 562 C 150 382, 380 682, 740 502 C 1080 332, 1310 542, 1710 412"
            />
          </g>
        </svg>

        <div className="intro__rings">
          <span className="intro__ring intro__ring--1">
            <i />
          </span>
          <span className="intro__ring intro__ring--2" />
          <span className="intro__ring intro__ring--3" />
        </div>

        <div className="intro__gem" ref={gemRef}>
          <span className="intro__gem-halo" />
          <span className="intro__gem-glow" />
          <GemMark size={214} sparkle className="intro__gem-mark" />
        </div>

        <div className="intro__wordmark">
          <div className="intro__logo">
            <span>AGgems</span>
            <XMark size={52} className="intro__logo-x" />
          </div>
          <p className="intro__caption">Liquid Emerald Glass</p>
        </div>
      </div>

      {phase === 'gate' && (
        <div className="intro__gate">
          <button
            ref={startRef}
            type="button"
            className="intro__start"
            onClick={startSequence}
            onPointerDown={(event) => event.stopPropagation()}
          >
            <Play size={14} strokeWidth={2.6} fill="currentColor" aria-hidden="true" />
            <span>Press any button to start</span>
          </button>
          <p className="intro__gate-note">Sound on. Click or press any key to begin.</p>
        </div>
      )}

      <div className="intro__meta" aria-hidden="true">
        <span>AGuyProductions</span>
        <span className="intro__meta-dot">·</span>
        <span>Version {VERSION}</span>
      </div>

      <button
        type="button"
        className="intro__skip"
        data-intro-skip
        onClick={(event) => {
          event.stopPropagation();
          skip();
        }}
        onPointerDown={(event) => event.stopPropagation()}
      >
        Skip intro
      </button>

      <span className="sr-only" role="status" aria-live="polite">
        {phase === 'playing' ? 'Starting AGgems X' : ''}
      </span>
    </div>,
    document.body,
  );
}
