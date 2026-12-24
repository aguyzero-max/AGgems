import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { Volume2, VolumeX } from 'lucide-react';
import {
  isSoundEnabled,
  onSoundChange,
  playMuteConfirmation,
  playUiSound,
  setSoundEnabled,
  unlockUiSound,
} from '../lib/sound';

interface SoundContextValue {
  soundOn: boolean;
  toggleSound: () => void;
}

const SoundContext = createContext<SoundContextValue | null>(null);

export function useSound(): SoundContextValue {
  const value = useContext(SoundContext);
  if (!value) throw new Error('useSound must be used inside <SoundProvider>.');
  return value;
}

const PRESS_SELECTOR =
  'a[href], button:not([disabled]), [role="button"]:not([aria-disabled="true"]), summary, label, .console-card, .filter-chip';
const HOVER_SELECTOR =
  '.action-card, .console-card, .site-nav__link, .mobile-menu__link, .filter-chip, .btn, .icon-btn, .brand, .info-group__toggle';
const SKIP_INPUTS = 'input, textarea, select, [contenteditable="true"]';

function isOff(target: EventTarget | null): boolean {
  return target instanceof Element && Boolean(target.closest('[data-sound="off"]'));
}

/**
 * Owns the sound preference and installs one delegated pair of listeners for
 * the whole app: soft pops on press, quieter water ticks on pointer hover.
 * Elements can opt out with data-sound="off"; controls that play their own cue
 * use data-sound="self".
 */
export function SoundProvider({ children }: { children: ReactNode }) {
  const [soundOn, setSoundOn] = useState<boolean>(isSoundEnabled);

  useEffect(() => onSoundChange(setSoundOn), []);

  useEffect(() => {
    const onPointerDown = (event: PointerEvent) => {
      if (event.button !== 0 || isOff(event.target)) return;
      const target = event.target instanceof Element ? event.target : null;
      const control = target?.closest(PRESS_SELECTOR);
      if (!control || control.closest('[data-sound="self"]') || control.matches(SKIP_INPUTS)) return;
      if (control.closest('input, textarea, select')) return;
      void unlockUiSound().then(() => playUiSound('press'));
    };

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.repeat || (event.key !== 'Enter' && event.key !== ' ')) return;
      if (isOff(event.target)) return;
      const target = event.target instanceof Element ? event.target : null;
      if (!target || target.matches(SKIP_INPUTS) || target.closest('input, textarea, select')) return;
      const control = target.closest(PRESS_SELECTOR);
      if (!control || control.closest('[data-sound="self"]')) return;
      void unlockUiSound().then(() => playUiSound('press'));
    };

    const onPointerOver = (event: PointerEvent) => {
      if (event.pointerType !== 'mouse' || isOff(event.target)) return;
      const target = event.target instanceof Element ? event.target : null;
      const control = target?.closest(HOVER_SELECTOR);
      if (!control) return;
      const from = event.relatedTarget instanceof Element ? event.relatedTarget : null;
      if (from && control.contains(from)) return;
      playUiSound('hover');
    };

    document.addEventListener('pointerdown', onPointerDown, { passive: true });
    document.addEventListener('keydown', onKeyDown);
    document.addEventListener('pointerover', onPointerOver, { passive: true });
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('pointerover', onPointerOver);
    };
  }, []);

  const toggleSound = useCallback(() => {
    const next = !isSoundEnabled();
    setSoundEnabled(next);
    if (next) {
      void unlockUiSound().then(() => playUiSound('toggle-on'));
    } else {
      playMuteConfirmation();
    }
  }, []);

  const value = useMemo<SoundContextValue>(() => ({ soundOn, toggleSound }), [soundOn, toggleSound]);

  return <SoundContext.Provider value={value}>{children}</SoundContext.Provider>;
}

/** Small round toggle used in the header and the mobile menu. */
export function SoundToggle({ variant = 'icon' }: { variant?: 'icon' | 'menu' }) {
  const { soundOn, toggleSound } = useSound();
  const label = soundOn ? 'Mute sound effects' : 'Turn on sound effects';

  if (variant === 'menu') {
    return (
      <button
        type="button"
        className="mobile-menu__utility"
        data-sound="self"
        onClick={toggleSound}
        aria-pressed={soundOn}
      >
        {soundOn ? <Volume2 size={15} aria-hidden="true" /> : <VolumeX size={15} aria-hidden="true" />}
        <span>Sound effects: {soundOn ? 'on' : 'off'}</span>
      </button>
    );
  }

  return (
    <button
      type="button"
      className="icon-btn header-sound"
      data-sound="self"
      onClick={toggleSound}
      aria-label={label}
      aria-pressed={soundOn}
      title={label}
    >
      {soundOn ? <Volume2 size={16} aria-hidden="true" /> : <VolumeX size={16} aria-hidden="true" />}
    </button>
  );
}
