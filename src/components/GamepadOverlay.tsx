import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from 'react';
import { ChevronDown, ChevronLeft, ChevronRight, ChevronUp } from 'lucide-react';
import type { PadButtonDef, PadLayout, PadTone, StickInputs } from '../data/gamepadLayouts';
import { useSettings } from '../lib/settings';

interface GamepadOverlayProps {
  layout: PadLayout;
  consoleName: string;
  onInput: (index: number, value: number) => void;
  preview?: boolean;
}

type PadVars = CSSProperties & { '--agp-opacity'?: number };

function vibrate(enabled: boolean, ms = 8) {
  if (!enabled) return;
  try {
    navigator.vibrate?.(ms);
  } catch {
    // Haptics are optional and may be blocked by the browser.
  }
}

interface HoldButtonProps {
  input: number;
  label: string;
  name?: string;
  tone?: PadTone;
  className: string;
  children?: ReactNode;
  onInput: (index: number, value: number) => void;
  haptics: boolean;
  preview?: boolean;
}

/** A single glass button that presses on pointer-down and releases on up/cancel. */
function HoldButton({
  input,
  label,
  name,
  tone = 'neutral',
  className,
  children,
  onInput,
  haptics,
  preview = false,
}: HoldButtonProps) {
  const [pressed, setPressed] = useState(false);
  const pressedRef = useRef(false);
  const onInputRef = useRef(onInput);
  onInputRef.current = onInput;

  useEffect(
    () => () => {
      if (!pressedRef.current) return;
      pressedRef.current = false;
      onInputRef.current(input, 0);
    },
    [input],
  );

  const press = (event: ReactPointerEvent<HTMLButtonElement>) => {
    if (preview) return;
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    event.preventDefault();
    try {
      event.currentTarget.setPointerCapture(event.pointerId);
    } catch {
      // Pointer capture can fail if the pointer already ended.
    }
    if (pressedRef.current) return;
    pressedRef.current = true;
    setPressed(true);
    onInputRef.current(input, 1);
    vibrate(haptics);
  };

  const release = () => {
    if (!pressedRef.current) return;
    pressedRef.current = false;
    setPressed(false);
    onInputRef.current(input, 0);
  };

  return (
    <button
      type="button"
      className={`${className}${pressed ? ' is-pressed' : ''}`}
      data-tone={tone}
      data-input={input}
      tabIndex={-1}
      aria-label={preview ? undefined : name ?? label}
      aria-hidden={preview || undefined}
      onPointerDown={press}
      onPointerUp={release}
      onPointerCancel={release}
      onLostPointerCapture={release}
      onContextMenu={(event) => event.preventDefault()}
    >
      <span className="agp__btn-label">{children ?? label}</span>
    </button>
  );
}

interface DirectionPadProps {
  inputs: StickInputs;
  label: string;
  onInput: (index: number, value: number) => void;
  haptics: boolean;
  preview?: boolean;
  variant?: 'dpad' | 'cpad';
}

/** Four direction buttons laid out as a cross. Works for D-pads and N64 C buttons. */
function DirectionPad({
  inputs,
  label,
  onInput,
  haptics,
  preview = false,
  variant = 'dpad',
}: DirectionPadProps) {
  const [up, down, left, right] = inputs;
  const baseClass = variant === 'cpad' ? 'agp__dir agp__dir--cpad' : 'agp__dir';
  return (
    <div
      className={variant === 'cpad' ? 'agp__dpad agp__dpad--cpad' : 'agp__dpad'}
      role={preview ? undefined : 'group'}
      aria-label={preview ? undefined : label}
    >
      <span className="agp__dpad-hub" aria-hidden="true">
        {variant === 'cpad' ? 'C' : ''}
      </span>
      <HoldButton
        input={up}
        label="Up"
        name={`${label} up`}
        tone={variant === 'cpad' ? 'y' : 'neutral'}
        className={`${baseClass} agp__dir--up`}
        onInput={onInput}
        haptics={haptics}
        preview={preview}
      >
        <ChevronUp size={22} strokeWidth={2.4} aria-hidden="true" />
      </HoldButton>
      <HoldButton
        input={left}
        label="Left"
        name={`${label} left`}
        tone={variant === 'cpad' ? 'y' : 'neutral'}
        className={`${baseClass} agp__dir--left`}
        onInput={onInput}
        haptics={haptics}
        preview={preview}
      >
        <ChevronLeft size={22} strokeWidth={2.4} aria-hidden="true" />
      </HoldButton>
      <HoldButton
        input={right}
        label="Right"
        name={`${label} right`}
        tone={variant === 'cpad' ? 'y' : 'neutral'}
        className={`${baseClass} agp__dir--right`}
        onInput={onInput}
        haptics={haptics}
        preview={preview}
      >
        <ChevronRight size={22} strokeWidth={2.4} aria-hidden="true" />
      </HoldButton>
      <HoldButton
        input={down}
        label="Down"
        name={`${label} down`}
        tone={variant === 'cpad' ? 'y' : 'neutral'}
        className={`${baseClass} agp__dir--down`}
        onInput={onInput}
        haptics={haptics}
        preview={preview}
      >
        <ChevronDown size={22} strokeWidth={2.4} aria-hidden="true" />
      </HoldButton>
    </div>
  );
}

interface AnalogStickProps {
  inputs: StickInputs;
  label: string;
  onInput: (index: number, value: number) => void;
  haptics: boolean;
  preview?: boolean;
}

const DEADZONE = 0.14;
const MAX_ANALOG = 32767;

/** Analog thumb stick. Maps to two axis pairs: [right, left, down, up]. */
function AnalogStick({ inputs, label, onInput, haptics, preview = false }: AnalogStickProps) {
  const baseRef = useRef<HTMLDivElement>(null);
  const pointerRef = useRef<number | null>(null);
  const onInputRef = useRef(onInput);
  const inputsRef = useRef(inputs);
  const [active, setActive] = useState(false);
  const [knob, setKnob] = useState({ x: 0, y: 0 });
  onInputRef.current = onInput;
  inputsRef.current = inputs;

  const emitAxes = (x: number, y: number) => {
    const [right, left, down, up] = inputsRef.current;
    const send = onInputRef.current;
    send(right, x > 0 ? Math.round(x * MAX_ANALOG) : 0);
    send(left, x < 0 ? Math.round(-x * MAX_ANALOG) : 0);
    send(down, y > 0 ? Math.round(y * MAX_ANALOG) : 0);
    send(up, y < 0 ? Math.round(-y * MAX_ANALOG) : 0);
  };

  const release = () => {
    if (pointerRef.current === null) return;
    pointerRef.current = null;
    setActive(false);
    setKnob({ x: 0, y: 0 });
    emitAxes(0, 0);
  };

  useEffect(
    () => () => {
      if (pointerRef.current !== null) {
        pointerRef.current = null;
        const [right, left, down, up] = inputsRef.current;
        const send = onInputRef.current;
        send(right, 0);
        send(left, 0);
        send(down, 0);
        send(up, 0);
      }
    },
    [],
  );

  const update = (clientX: number, clientY: number) => {
    const base = baseRef.current;
    if (!base) return;
    const rect = base.getBoundingClientRect();
    if (!rect.width) return;
    const radius = rect.width * 0.3;
    const rawX = (clientX - (rect.left + rect.width / 2)) / radius;
    const rawY = (clientY - (rect.top + rect.height / 2)) / radius;
    const length = Math.hypot(rawX, rawY);
    const clamped = length > 1 ? 1 / length : 1;
    const vx = rawX * clamped;
    const vy = rawY * clamped;
    setKnob({ x: vx, y: vy });

    if (length <= DEADZONE) {
      emitAxes(0, 0);
      return;
    }
    const magnitude = Math.min(1, (length - DEADZONE) / (1 - DEADZONE));
    emitAxes((vx / length) * magnitude, (vy / length) * magnitude);
  };

  const onPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (preview) return;
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    event.preventDefault();
    pointerRef.current = event.pointerId;
    setActive(true);
    try {
      event.currentTarget.setPointerCapture(event.pointerId);
    } catch {
      // Ignore capture failures; pointermove still works while inside.
    }
    vibrate(haptics, 6);
    update(event.clientX, event.clientY);
  };

  const onPointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (preview || pointerRef.current !== event.pointerId) return;
    event.preventDefault();
    update(event.clientX, event.clientY);
  };

  const onPointerEnd = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (preview || pointerRef.current !== event.pointerId) return;
    release();
  };

  return (
    <div
      ref={baseRef}
      className={`agp__stick${active ? ' is-active' : ''}`}
      role={preview ? undefined : 'group'}
      aria-label={preview ? undefined : label}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerEnd}
      onPointerCancel={onPointerEnd}
      onLostPointerCapture={onPointerEnd}
      onContextMenu={(event) => event.preventDefault()}
    >
      <span className="agp__stick-ring" aria-hidden="true" />
      <span
        className="agp__stick-knob"
        aria-hidden="true"
        style={{ left: `${50 + knob.x * 23}%`, top: `${50 + knob.y * 23}%` }}
      />
    </div>
  );
}

/**
 * AGgems on-screen controller for touch screens and mouse play.
 *
 * Replaces EmulatorJS's built-in touch pad. Every press is forwarded to the
 * emulator iframe as a RetroPad input, and only the controls a given console
 * actually has are rendered.
 */
export function GamepadOverlay({ layout, consoleName, onInput, preview = false }: GamepadOverlayProps) {
  const settings = useSettings();
  const haptics = settings.padHaptics;
  const face = layout.face ?? [];
  const center = layout.center ?? [];
  const leftShoulders = layout.leftShoulders ?? [];
  const rightShoulders = layout.rightShoulders ?? [];
  const hasShoulders = leftShoulders.length > 0 || rightShoulders.length > 0;
  const faceStyle = layout.faceStyle ?? 'row';

  return (
    <div
      className={`agp${preview ? ' agp--preview' : ''}`}
      data-style={settings.padStyle}
      data-hand={settings.padHand}
      data-size={settings.padSize}
      data-sound="off"
      style={{ '--agp-opacity': settings.padOpacity } as PadVars}
      role={preview ? undefined : 'group'}
      aria-label={preview ? undefined : `On-screen controls for ${consoleName}`}
      aria-hidden={preview || undefined}
    >
      {layout.keyboardOnly ? (
        <p className="agp__notice">{layout.note ?? 'This system needs a keyboard.'}</p>
      ) : (
        <>
          {hasShoulders && (
            <div className="agp__shoulders">
              {leftShoulders.length > 0 && (
                <div className="agp__shoulder-group agp__shoulder-group--left">
                  {leftShoulders.map((button) => (
                    <HoldButton
                      key={`l-${button.input}-${button.label}`}
                      input={button.input}
                      label={button.label}
                      name={button.name}
                      tone={button.tone}
                      className="agp__shoulder"
                      onInput={onInput}
                      haptics={haptics}
                      preview={preview}
                    />
                  ))}
                </div>
              )}
              {rightShoulders.length > 0 && (
                <div className="agp__shoulder-group agp__shoulder-group--right">
                  {rightShoulders.map((button) => (
                    <HoldButton
                      key={`r-${button.input}-${button.label}`}
                      input={button.input}
                      label={button.label}
                      name={button.name}
                      tone={button.tone}
                      className={`agp__shoulder${button.tone === 'trigger' ? ' agp__shoulder--trigger' : ''}`}
                      onInput={onInput}
                      haptics={haptics}
                      preview={preview}
                    />
                  ))}
                </div>
              )}
            </div>
          )}

          <div className="agp__side agp__side--left">
            {layout.stick && (
              <AnalogStick
                inputs={layout.stick.inputs}
                label={layout.stick.label}
                onInput={onInput}
                haptics={haptics}
                preview={preview}
              />
            )}
            {layout.dpad && (
              <DirectionPad
                inputs={[4, 5, 6, 7]}
                label={layout.dpadLabel ?? 'D-pad'}
                onInput={onInput}
                haptics={haptics}
                preview={preview}
              />
            )}
          </div>

          <div className="agp__side agp__side--right">
            {layout.cpad && (
              <DirectionPad
                inputs={layout.cpad.inputs}
                label={layout.cpad.label}
                onInput={onInput}
                haptics={haptics}
                preview={preview}
                variant="cpad"
              />
            )}
            {face.length > 0 && (
              <div className={`agp__face agp__face--${faceStyle}`}>
                {face.map((button: PadButtonDef) => (
                  <HoldButton
                    key={`${faceStyle}-${button.input}-${button.label}`}
                    input={button.input}
                    label={button.label}
                    name={button.name}
                    tone={button.tone}
                    className="agp__btn"
                    onInput={onInput}
                    haptics={haptics}
                    preview={preview}
                  />
                ))}
              </div>
            )}
          </div>

          {center.length > 0 && (
            <div className="agp__center">
              {center.map((button) => (
                <HoldButton
                  key={`center-${button.input}-${button.label}`}
                  input={button.input}
                  label={button.label}
                  name={button.name}
                  tone={button.tone}
                  className="agp__pill"
                  onInput={onInput}
                  haptics={haptics}
                  preview={preview}
                />
              ))}
            </div>
          )}

          {layout.note && <p className="agp__note">{layout.note}</p>}
        </>
      )}
    </div>
  );
}
