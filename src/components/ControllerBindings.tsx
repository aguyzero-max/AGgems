import { useCallback, useEffect, useMemo, useRef, useState, type RefObject } from 'react';
import { Gamepad2, RotateCcw, X } from 'lucide-react';
import { ControllerVector } from './ControllerVector';
import { vectorForConsole } from '../data/controllerVectors';
import type { FrameControlBinding } from '../lib/emulator';

export interface ConnectedGamepad {
  index: number;
  id: string;
  name: string;
}

interface ControllerBindingsProps {
  consoleId: string;
  consoleName: string;
  controls: Record<string, FrameControlBinding> | null;
  ready: boolean;
  gamepads: ConnectedGamepad[];
  headingRef: RefObject<HTMLHeadingElement | null>;
  onClose: () => void;
  onReset: () => void;
  onSetControl: (index: number, keyCode: number) => void;
}

/** Standard Gamepad API button index → EmulatorJS gamepad label (value2). */
const PAD_BUTTON_LABELS = [
  'BUTTON_1',
  'BUTTON_2',
  'BUTTON_3',
  'BUTTON_4',
  'LEFT_TOP_SHOULDER',
  'RIGHT_TOP_SHOULDER',
  'LEFT_BOTTOM_SHOULDER',
  'RIGHT_BOTTOM_SHOULDER',
  'SELECT',
  'START',
  'LEFT_STICK',
  'RIGHT_STICK',
  'DPAD_UP',
  'DPAD_DOWN',
  'DPAD_LEFT',
  'DPAD_RIGHT',
];

const AXIS_LABELS = ['LEFT_STICK_X', 'LEFT_STICK_Y', 'RIGHT_STICK_X', 'RIGHT_STICK_Y'];

export function ControllerBindings({
  consoleId,
  consoleName,
  controls,
  ready,
  gamepads,
  headingRef,
  onClose,
  onReset,
  onSetControl,
}: ControllerBindingsProps) {
  const spec = vectorForConsole(consoleId);
  const [captureInput, setCaptureInput] = useState<number | null>(null);
  const [litInputs, setLitInputs] = useState<Set<number>>(new Set());

  const controlsRef = useRef(controls);
  controlsRef.current = controls;
  const captureRef = useRef(captureInput);
  captureRef.current = captureInput;
  const pressedKeysRef = useRef<Set<number>>(new Set());
  const pressedPadsRef = useRef<Set<string>>(new Set());
  const onSetControlRef = useRef(onSetControl);
  onSetControlRef.current = onSetControl;

  const recomputeLit = useCallback(() => {
    const bindings = controlsRef.current;
    if (!bindings) {
      setLitInputs((previous) => (previous.size === 0 ? previous : new Set()));
      return;
    }
    const next = new Set<number>();
    for (const [input, binding] of Object.entries(bindings)) {
      const pressedByKey = binding.keyCode > 0 && pressedKeysRef.current.has(binding.keyCode);
      const pressedByPad = Boolean(binding.pad) && pressedPadsRef.current.has(binding.pad);
      if (pressedByKey || pressedByPad) next.add(Number(input));
    }
    setLitInputs((previous) => {
      if (previous.size === next.size && Array.from(previous).every((value) => next.has(value))) {
        return previous;
      }
      return next;
    });
  }, []);

  // Controls arrive asynchronously; recompute lights when they change.
  useEffect(() => {
    recomputeLit();
  }, [controls, recomputeLit]);

  // Keyboard capture and live key highlighting while the menu is open.
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const activeCapture = captureRef.current;
      if (activeCapture !== null) {
        event.preventDefault();
        event.stopPropagation();
        if (event.key === 'Escape') {
          setCaptureInput(null);
          return;
        }
        if (event.repeat) return;
        const code = event.keyCode || event.which;
        if (code > 0) {
          onSetControlRef.current(activeCapture, code);
          setCaptureInput(null);
        }
        return;
      }
      if (event.key === 'Escape') return;
      const code = event.keyCode || event.which;
      if (code > 0) {
        pressedKeysRef.current.add(code);
        recomputeLit();
      }
    };
    const onKeyUp = (event: KeyboardEvent) => {
      const code = event.keyCode || event.which;
      if (code > 0 && pressedKeysRef.current.delete(code)) recomputeLit();
    };
    const onBlur = () => {
      pressedKeysRef.current.clear();
      pressedPadsRef.current.clear();
      recomputeLit();
    };
    window.addEventListener('keydown', onKeyDown, true);
    window.addEventListener('keyup', onKeyUp, true);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onKeyDown, true);
      window.removeEventListener('keyup', onKeyUp, true);
      window.removeEventListener('blur', onBlur);
    };
  }, [recomputeLit]);

  // Poll connected gamepads and light the vector while their buttons/axes are held.
  useEffect(() => {
    let raf = 0;
    let lastSignature = '';
    const tick = () => {
      const pressed = new Set<string>();
      if (typeof navigator !== 'undefined' && typeof navigator.getGamepads === 'function') {
        for (const pad of Array.from(navigator.getGamepads())) {
          if (!pad) continue;
          (pad.buttons ?? []).forEach((button, index) => {
            const isPressed =
              typeof button === 'object' && button !== null
                ? button.pressed || (button.value ?? 0) > 0.5
                : Boolean(button);
            if (isPressed && PAD_BUTTON_LABELS[index]) pressed.add(PAD_BUTTON_LABELS[index]);
          });
          const axes = pad.axes ?? [];
          AXIS_LABELS.forEach((label, index) => {
            const value = axes[index] ?? 0;
            if (value < -0.55) pressed.add(`${label}:-1`);
            else if (value > 0.55) pressed.add(`${label}:+1`);
          });
        }
      }
      const signature = Array.from(pressed).sort().join('|');
      if (signature !== lastSignature) {
        lastSignature = signature;
        pressedPadsRef.current = pressed;
        recomputeLit();
      }
      raf = window.requestAnimationFrame(tick);
    };
    raf = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(raf);
  }, [recomputeLit]);

  const captureName = useMemo(
    () => spec.buttons.find((button) => button.input === captureInput)?.name ?? null,
    [captureInput, spec.buttons],
  );

  return (
    <div className="emu-bindings glass glass--strong">
      <header className="emu-bindings__head">
        <div className="emu-bindings__intro">
          <p className="eyebrow">
            <span className="eyebrow__dot" />
            Controller bindings
          </p>
          <h2 id="emu-bindings-title" ref={headingRef} tabIndex={-1}>
            {spec.title}
          </h2>
          <p className="emu-bindings__lead">
            Click a button or key label, then press the key you want. Buttons light up when their
            key or controller input is pressed.
          </p>
        </div>
        <button type="button" className="icon-btn" aria-label="Close controller bindings" onClick={onClose}>
          <X size={18} aria-hidden="true" />
        </button>
      </header>

      <div className="emu-bindings__pads" aria-live="polite">
        {gamepads.length > 0 ? (
          gamepads.map((pad) => (
            <span key={`${pad.index}-${pad.id}`} className="emu-bindings__pad">
              <Gamepad2 size={14} aria-hidden="true" />
              <span>{pad.name}</span>
            </span>
          ))
        ) : (
          <span className="emu-bindings__pad emu-bindings__pad--none">
            <Gamepad2 size={14} aria-hidden="true" />
            <span>No external controller connected</span>
          </span>
        )}
      </div>

      <div className="emu-bindings__stage">
        <ControllerVector
          consoleId={consoleId}
          consoleName={consoleName}
          controls={controls}
          litInputs={litInputs}
          captureInput={captureInput}
          ready={ready}
          onSelect={(input) => setCaptureInput(input)}
        />
      </div>

      <footer className="emu-bindings__foot">
        <p className="emu-bindings__hint" aria-live="polite">
          {captureInput !== null ? (
            <>
              Press a key for <strong>{captureName}</strong>…{' '}
              <button
                type="button"
                className="emu-bindings__cancel"
                onClick={() => setCaptureInput(null)}
              >
                Cancel
              </button>
            </>
          ) : ready ? (
            'Playing a game? Your changes apply at once and stay saved in this browser.'
          ) : (
            'Reading the bindings from the running core…'
          )}
        </p>
        <div className="emu-bindings__actions">
          <button
            type="button"
            className="btn btn--ghost btn--compact"
            disabled={!ready}
            onClick={() => {
              setCaptureInput(null);
              onReset();
            }}
          >
            <RotateCcw size={14} aria-hidden="true" />
            Reset defaults
          </button>
        </div>
      </footer>
    </div>
  );
}
