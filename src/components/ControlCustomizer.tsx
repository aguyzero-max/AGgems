import { RotateCcw } from 'lucide-react';
import { GamepadOverlay } from './GamepadOverlay';
import { padLayoutFor, type PadLayout } from '../data/gamepadLayouts';
import {
  DEFAULT_SETTINGS,
  setSettings,
  useSettings,
  type PadHand,
  type PadSize,
  type PadStyle,
  type TouchControlsMode,
} from '../lib/settings';

const ignoreInput = () => {};

export interface ToggleSwitchProps {
  checked: boolean;
  onChange: (next: boolean) => void;
  label: string;
}

/** A small glass switch. Uses role="switch" so screen readers announce on/off. */
export function ToggleSwitch({ checked, onChange, label }: ToggleSwitchProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      className={`switch${checked ? ' is-on' : ''}`}
      onClick={() => onChange(!checked)}
    >
      <span className="switch__thumb" aria-hidden="true" />
    </button>
  );
}

interface SegmentedOption<T extends string> {
  value: T;
  label: string;
}

interface SegmentedProps<T extends string> {
  label: string;
  value: T;
  options: SegmentedOption<T>[];
  onChange: (value: T) => void;
}

function Segmented<T extends string>({ label, value, options, onChange }: SegmentedProps<T>) {
  return (
    <div className="seg" role="group" aria-label={label}>
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          className={`seg__btn${value === option.value ? ' is-active' : ''}`}
          aria-pressed={value === option.value}
          onClick={() => onChange(option.value)}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}

const TOUCH_OPTIONS: SegmentedOption<TouchControlsMode>[] = [
  { value: 'auto', label: 'Auto' },
  { value: 'always', label: 'Always' },
  { value: 'off', label: 'Off' },
];

const SIZE_OPTIONS: SegmentedOption<PadSize>[] = [
  { value: 'compact', label: 'Compact' },
  { value: 'medium', label: 'Medium' },
  { value: 'large', label: 'Large' },
];

const STYLE_OPTIONS: SegmentedOption<PadStyle>[] = [
  { value: 'glass', label: 'Glass' },
  { value: 'solid', label: 'Solid' },
  { value: 'outline', label: 'Outline' },
];

const HAND_OPTIONS: SegmentedOption<PadHand>[] = [
  { value: 'right', label: 'Right' },
  { value: 'left', label: 'Left' },
];

export interface ControlCustomizerProps {
  /** Layout shown in the live preview. Defaults to a SNES pad. */
  previewLayout?: PadLayout;
  previewName?: string;
}

/**
 * Shared touch-control settings.
 *
 * Used by the central Settings page and by the Controls drawer inside the
 * emulator. Both views read and write the same external store, so a change in
 * one place is already applied in the other, and in the live overlay.
 */
export function ControlCustomizer({
  previewLayout,
  previewName = 'SNES',
}: ControlCustomizerProps) {
  const settings = useSettings();
  const layout = previewLayout ?? padLayoutFor('snes');

  const resetControls = () =>
    setSettings({
      touchControls: DEFAULT_SETTINGS.touchControls,
      padSize: DEFAULT_SETTINGS.padSize,
      padStyle: DEFAULT_SETTINGS.padStyle,
      padHand: DEFAULT_SETTINGS.padHand,
      padOpacity: DEFAULT_SETTINGS.padOpacity,
      padHaptics: DEFAULT_SETTINGS.padHaptics,
    });

  return (
    <div className="cc">
      <div className="cc__fields">
        <div className="setting-row">
          <div className="set-field__text">
            <span className="set-field__label">Touch controls</span>
            <p className="set-field__help">
              Replaces the EmulatorJS touch pad with AGgems controls. Auto shows them on touch
              screens; Always lets you click them with a mouse too; Off hides them.
            </p>
          </div>
          <Segmented
            label="Touch controls visibility"
            value={settings.touchControls}
            options={TOUCH_OPTIONS}
            onChange={(touchControls) => setSettings({ touchControls })}
          />
        </div>

        <div className="setting-row">
          <div className="set-field__text">
            <span className="set-field__label">Size</span>
            <p className="set-field__help">Scales every button, stick and D-pad together.</p>
          </div>
          <Segmented
            label="Touch control size"
            value={settings.padSize}
            options={SIZE_OPTIONS}
            onChange={(padSize) => setSettings({ padSize })}
          />
        </div>

        <div className="setting-row">
          <div className="set-field__text">
            <span className="set-field__label">Style</span>
            <p className="set-field__help">
              Glass blurs the game behind the controls. Solid is opaque. Outline keeps a light rim.
            </p>
          </div>
          <Segmented
            label="Touch control style"
            value={settings.padStyle}
            options={STYLE_OPTIONS}
            onChange={(padStyle) => setSettings({ padStyle })}
          />
        </div>

        <div className="setting-row">
          <div className="set-field__text">
            <span className="set-field__label">Thumb side</span>
            <p className="set-field__help">
              Left-handed swaps the clusters: actions and shoulders move to the left side.
            </p>
          </div>
          <Segmented
            label="Thumb side"
            value={settings.padHand}
            options={HAND_OPTIONS}
            onChange={(padHand) => setSettings({ padHand })}
          />
        </div>

        <div className="setting-row">
          <div className="set-field__text">
            <span className="set-field__label">Opacity</span>
            <p className="set-field__help">How strongly the controls show over the game.</p>
          </div>
          <div className="range-field">
            <input
              type="range"
              min={0.35}
              max={1}
              step={0.05}
              value={settings.padOpacity}
              aria-label="Control opacity"
              onChange={(event) => setSettings({ padOpacity: Number(event.target.value) })}
            />
            <span className="range-field__value" aria-hidden="true">
              {Math.round(settings.padOpacity * 100)}%
            </span>
          </div>
        </div>

        <div className="setting-row">
          <div className="set-field__text">
            <span className="set-field__label">Vibration feedback</span>
            <p className="set-field__help">
              A short pulse when a control is pressed, on phones that support it.
            </p>
          </div>
          <ToggleSwitch
            checked={settings.padHaptics}
            onChange={(padHaptics) => setSettings({ padHaptics })}
            label="Vibration feedback"
          />
        </div>

        <div className="cc__actions">
          <button type="button" className="btn btn--ghost btn--compact" onClick={resetControls}>
            <RotateCcw size={14} aria-hidden="true" />
            Reset control defaults
          </button>
        </div>
      </div>

      <div className="cc__preview">
        <div className="cc__preview-head">
          <span>Live preview</span>
          <span>{previewName} layout</span>
        </div>
        <div className="cc__stage">
          <GamepadOverlay
            layout={layout}
            consoleName={previewName}
            onInput={ignoreInput}
            preview
          />
        </div>
      </div>
    </div>
  );
}
