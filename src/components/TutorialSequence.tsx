import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type MouseEvent as ReactMouseEvent,
} from 'react';
import { createPortal } from 'react-dom';
import { Check, Download, Gamepad2, Play } from 'lucide-react';
import { GemMark } from './GemMark';
import { ConsoleGlyph } from './ConsoleGlyph';
import { CONSOLES, type GameConsole } from '../data/consoles';
import { SITE_COLORS } from '../lib/settings';
import { playUiSound } from '../lib/sound';

/**
 * First-visit guided tour.
 *
 * The startup opening hands off into this overlay instead of fading to Home.
 * It plays like a small game tutorial: five short scenes run by themselves,
 * each with a caption card, HUD step counter and progress pips. Clicking or
 * pressing any key moves ahead at once; Skip tour and Escape leave right away.
 * When the last scene ends, the tour fades out and Home is already mounted
 * underneath, so the visitor lands in the app with no extra click needed.
 */
interface TutorialSequenceProps {
  /** Called when the fade to Home starts. Mount the app here. */
  onReveal: () => void;
  /** Called after the fade to Home finishes; unmount the overlay. */
  onFinish: () => void;
}

type TutorialPhase = 'playing' | 'revealing';

const SCENES = [
  { id: 'welcome', label: 'Welcome', duration: 4600 },
  { id: 'consoles', label: 'Pick a console', duration: 5200 },
  { id: 'drop', label: 'Drop a game', duration: 5200 },
  { id: 'controls', label: 'Your controls', duration: 5000 },
  { id: 'ready', label: 'Make it yours', duration: 6400 },
] as const;

const FINAL_SCENE = SCENES.length - 1;
const READY_SWAP_MS = 2500;
const REVEAL_MS = 760;
const PICK_IDS = ['nes', 'genesis', 'n64', 'gba', 'psx', 'snes'];
const PASS_KEYS = new Set([
  'Tab',
  'Shift',
  'Control',
  'Alt',
  'Meta',
  'CapsLock',
  'AltGraph',
  'ContextMenu',
]);

const COPY = [
  {
    title: 'Welcome, Player One.',
    sub: 'This is AGgems X, a console emulator that runs in your browser. Here is a quick tour.',
  },
  {
    title: 'Pick a console.',
    sub: `${CONSOLES.length} classic systems live in one tab. No installs. No setup.`,
  },
  {
    title: 'Drop in a game.',
    sub: 'Choose a ROM file, then play right here. Your file stays on your device.',
  },
  {
    title: 'Play your way.',
    sub: 'Use a keyboard, a controller, or the AGgems touch gamepad. Each console shows only the controls it needs.',
  },
  {
    title: 'Make it yours.',
    sub: 'Change the color, reshape the gem, and keep BIOS files by region in Settings.',
  },
];

const FINAL_COPY = {
  title: 'You are ready, Player One.',
  sub: 'Home is waiting. Have fun out there.',
};

function WelcomeScene() {
  return (
    <div className="tut-welcome" aria-hidden="true">
      <span className="tut-welcome__halo" />
      <span className="tut-welcome__ring" />
      <span className="tut-welcome__gem">
        <span className="tut-welcome__float">
          <GemMark size={214} sparkle />
        </span>
      </span>
    </div>
  );
}

function ConsolePicker() {
  const tiles = PICK_IDS.map((id) => CONSOLES.find((item) => item.id === id)).filter(
    (item): item is GameConsole => Boolean(item),
  );
  const [active, setActive] = useState(0);
  const [picked, setPicked] = useState(false);

  useEffect(() => {
    const timers: number[] = [];
    for (let i = 1; i < tiles.length; i += 1) {
      timers.push(window.setTimeout(() => setActive(i), 340 + (i - 1) * 270));
    }
    timers.push(window.setTimeout(() => setPicked(true), 340 + (tiles.length - 1) * 270 + 180));
    return () => timers.forEach((id) => window.clearTimeout(id));
  }, [tiles.length]);

  return (
    <div className="tut-picker">
      <div className="tut-picker__grid">
        {tiles.map((item, index) => {
          const isActive = index === active;
          return (
            <div
              key={item.id}
              className={`tut-console${isActive ? ' is-active' : ''}${
                isActive && picked ? ' is-picked' : ''
              }`}
              style={{ '--i': index } as CSSProperties}
            >
              <ConsoleGlyph kind={item.glyph} size={34} />
              <span className="tut-console__name">{item.name}</span>
              {isActive && picked && (
                <span className="tut-console__pick">
                  <Check size={12} strokeWidth={3} />
                </span>
              )}
            </div>
          );
        })}
      </div>
      <div className={`tut-picker__press${picked ? ' is-on' : ''}`}>
        <span>A</span>
        Pick a console
      </div>
    </div>
  );
}

function DropScene() {
  return (
    <div className="tut-drop">
      <div className="tut-player">
        <div className="tut-player__bar">
          <i />
          <i />
          <i />
          <span>AGgems Player</span>
        </div>
        <div className="tut-player__screen">
          <div className="tut-player__idle">
            <span className="tut-player__idle-icon">
              <Gamepad2 size={30} strokeWidth={1.7} />
            </span>
            <span>Drop a ROM here</span>
          </div>
          <div className="tut-player__game">
            <span className="tut-player__sun" />
            <span className="tut-player__hills" />
            <span className="tut-player__press">PRESS START</span>
          </div>
          <span className="tut-player__scan" />
        </div>
      </div>
      <div className="tut-drop__chip">
        <ConsoleGlyph kind="cartridge" size={20} />
        <span className="tut-drop__chip-copy">
          <strong>my-game.sfc</strong>
          <em>2.4 MB</em>
        </span>
        <Download size={14} />
      </div>
    </div>
  );
}

function ControlsScene() {
  return (
    <div className="tut-pad-wrap">
      <div className="tut-pad">
        <div className="tut-pad__dpad">
          <span className="tut-pad__key tut-pad__key--up" />
          <span className="tut-pad__key tut-pad__key--left" />
          <span className="tut-pad__key tut-pad__key--center" />
          <span className="tut-pad__key tut-pad__key--right">
            <i className="tut-pad__ripple" />
          </span>
          <span className="tut-pad__key tut-pad__key--down" />
        </div>
        <div className="tut-pad__mid">
          <span className="tut-pad__brand">AGgems pad</span>
          <span className="tut-pad__pill">SELECT</span>
          <span className="tut-pad__pill">START</span>
        </div>
        <div className="tut-pad__face">
          <span className="tut-pad__btn tut-pad__btn--b">B</span>
          <span className="tut-pad__btn tut-pad__btn--a">
            A
            <i className="tut-pad__ripple" />
          </span>
        </div>
      </div>
    </div>
  );
}

function ReadyScene({ beat }: { beat: number }) {
  const done = beat === 1;
  return (
    <div className="tut-ready">
      <div className={`tut-ready__make${done ? ' is-gone' : ''}`}>
        <div className="tut-ready__card">
          <span className="tut-ready__card-label">Color</span>
          <span className="tut-ready__swatches">
            {SITE_COLORS.map((option) => (
              <i key={option.id} style={{ background: option.swatch, color: option.swatch }} />
            ))}
          </span>
        </div>
        <div className="tut-ready__card">
          <span className="tut-ready__card-label">Gem</span>
          <span className="tut-ready__gem">
            <GemMark size={58} sparkle />
          </span>
        </div>
        <div className="tut-ready__card">
          <span className="tut-ready__card-label">BIOS</span>
          <span className="tut-ready__bios">
            <b>USA</b>
            <b>Japan</b>
          </span>
        </div>
      </div>

      <div className={`tut-ready__go${done ? ' is-on' : ''}`}>
        <span className="tut-ready__go-gem">
          <GemMark size={104} sparkle />
        </span>
        <span className="tut-ready__start">
          <Play size={16} strokeWidth={2.6} fill="currentColor" />
          START
        </span>
        <span className="tut-ready__bar">
          <i />
        </span>
      </div>
    </div>
  );
}

export function TutorialSequence({ onReveal, onFinish }: TutorialSequenceProps) {
  const [phase, setPhase] = useState<TutorialPhase>('playing');
  const [scene, setScene] = useState(0);
  const [beat, setBeat] = useState(0);
  const rootRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef(0);
  const phaseRef = useRef<TutorialPhase>('playing');
  const finishTimerRef = useRef<number | null>(null);
  sceneRef.current = scene;
  phaseRef.current = phase;

  const beginReveal = useCallback(() => {
    if (phaseRef.current !== 'playing') return;
    phaseRef.current = 'revealing';
    setPhase('revealing');
    playUiSound('open', { volume: 0.6 });
    onReveal();
    finishTimerRef.current = window.setTimeout(() => {
      finishTimerRef.current = null;
      onFinish();
    }, REVEAL_MS);
  }, [onFinish, onReveal]);

  const advance = useCallback(() => {
    if (phaseRef.current !== 'playing') return;
    if (sceneRef.current >= FINAL_SCENE) {
      beginReveal();
      return;
    }
    playUiSound('press', { volume: 0.6 });
    sceneRef.current += 1;
    setScene(sceneRef.current);
  }, [beginReveal]);

  const advanceRef = useRef(advance);
  advanceRef.current = advance;

  // Each scene moves ahead on its own once its caption has been on screen.
  useEffect(() => {
    if (phase !== 'playing') return;
    const timer = window.setTimeout(() => advanceRef.current(), SCENES[scene].duration);
    return () => window.clearTimeout(timer);
  }, [phase, scene]);

  // Reset to the first half of the last scene, then switch to the ready state.
  useEffect(() => {
    setBeat(0);
  }, [scene]);

  useEffect(() => {
    if (phase !== 'playing' || scene !== FINAL_SCENE || beat !== 0) return;
    const timer = window.setTimeout(() => setBeat(1), READY_SWAP_MS);
    return () => window.clearTimeout(timer);
  }, [phase, scene, beat]);

  useEffect(() => () => {
    if (finishTimerRef.current !== null) window.clearTimeout(finishTimerRef.current);
  }, []);

  // Gate keyboard controls: almost any key moves ahead; Tab reaches Skip tour.
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.repeat) return;
      if (event.key === 'Escape') {
        event.preventDefault();
        beginReveal();
        return;
      }
      if (PASS_KEYS.has(event.key) || event.ctrlKey || event.metaKey || event.altKey) return;
      const target = event.target instanceof Element ? event.target : null;
      if (
        target?.closest('[data-tutorial-skip]') &&
        (event.key === 'Enter' || event.key === ' ')
      ) {
        return;
      }
      event.preventDefault();
      advanceRef.current();
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [beginReveal]);

  useEffect(() => {
    rootRef.current?.focus({ preventScroll: true });
  }, []);

  const handleClick = (event: ReactMouseEvent<HTMLDivElement>) => {
    if (event.target instanceof Element && event.target.closest('[data-tutorial-skip]')) return;
    advanceRef.current();
  };

  const base = COPY[scene];
  const finalBeat = scene === FINAL_SCENE && beat === 1;
  const title = finalBeat ? FINAL_COPY.title : base.title;
  const sub = finalBeat ? FINAL_COPY.sub : base.sub;
  const label = SCENES[scene].label;

  return createPortal(
    <div
      ref={rootRef}
      className={`tutorial is-${phase}`}
      role="dialog"
      aria-modal="true"
      aria-label="AGgems X quick tour"
      tabIndex={-1}
      data-sound="off"
      data-scene={SCENES[scene].id}
      onClick={handleClick}
    >
      <div className="tutorial__backdrop" aria-hidden="true">
        <div className="tutorial__aurora" />
        <div className="tutorial__scanlines" />
        <div className="tutorial__vignette" />
      </div>

      <span className="tutorial__corner tutorial__corner--tl" aria-hidden="true" />
      <span className="tutorial__corner tutorial__corner--tr" aria-hidden="true" />
      <span className="tutorial__corner tutorial__corner--bl" aria-hidden="true" />
      <span className="tutorial__corner tutorial__corner--br" aria-hidden="true" />

      <header className="tutorial__hud">
        <div className="tutorial__brand">
          <GemMark size={26} />
          <span className="tutorial__brand-word">AGgems</span>
          <span className="tutorial__brand-tag">Quick tour</span>
        </div>
        <span className="tutorial__step" aria-hidden="true">
          {String(scene + 1).padStart(2, '0')} / {String(SCENES.length).padStart(2, '0')}
        </span>
      </header>

      {scene === 0 && <WelcomeScene />}

      <div className="tutorial__stage" key={SCENES[scene].id} aria-hidden="true">
        {scene === 1 && <ConsolePicker />}
        {scene === 2 && <DropScene />}
        {scene === 3 && <ControlsScene />}
        {scene === FINAL_SCENE && <ReadyScene beat={beat} />}
      </div>

      <div
        className="tutorial__dialog glass glass--strong"
        key={`dialog-${scene}-${beat}`}
      >
        <p className="tutorial__eyebrow">
          <span className="pulse-dot" aria-hidden="true" />
          Step {scene + 1} · {finalBeat ? 'Ready' : label}
        </p>
        <h2 className="tutorial__title">{title}</h2>
        <p className="tutorial__sub">{sub}</p>
        <div className="tutorial__foot">
          <div className="tutorial__dots" aria-hidden="true">
            {SCENES.map((item, index) => (
              <span
                key={item.id}
                className={
                  index < scene ? 'is-done' : index === scene ? 'is-active' : undefined
                }
              />
            ))}
          </div>
          <span className={`tutorial__hint${finalBeat ? ' is-final' : ''}`}>
            {finalBeat ? 'Starting Home…' : 'Click or press any key to go on'}
          </span>
        </div>
      </div>

      <button
        type="button"
        className="tutorial__skip"
        data-tutorial-skip
        onClick={(event) => {
          event.stopPropagation();
          beginReveal();
        }}
        onPointerDown={(event) => event.stopPropagation()}
      >
        Skip tour
      </button>

      <span className="sr-only" role="status" aria-live="polite">
        {phase === 'playing' ? `Step ${scene + 1} of ${SCENES.length}: ${title} ${sub}` : ''}
      </span>
    </div>,
    document.body,
  );
}
