import { createUISFX, type CueName, type PlayOptions, type UISFXPlayer } from 'uisfx';

/**
 * Site sound effects.
 *
 * UI SFX (uisfx.com) synthesizes everything in the browser, so the menu sounds
 * add no audio downloads. The "organic" pack is the closest match to the old
 * Steam Big Picture feel: soft, round, water-like ticks and pops.
 *
 * The player is created lazily and only after a visitor's first interaction
 * can the browser unlock audio. The on/off choice is stored locally.
 */
export const SOUND_STORAGE_KEY = 'aggems.sound.v1';
const SOUND_EVENT = 'aggems:soundchange';
const PACK = 'organic';
const MASTER_VOLUME = 0.7;

let player: UISFXPlayer | null = null;
let enabled = readStoredChoice();

function readStoredChoice(): boolean {
  try {
    return window.localStorage.getItem(SOUND_STORAGE_KEY) !== 'off';
  } catch {
    return true;
  }
}

function storeChoice(value: boolean) {
  try {
    window.localStorage.setItem(SOUND_STORAGE_KEY, value ? 'on' : 'off');
  } catch {
    // Storage can be blocked in private windows; the choice still lasts this visit.
  }
}

function getPlayer(): UISFXPlayer {
  if (!player) {
    player = createUISFX({
      pack: PACK,
      volume: MASTER_VOLUME,
      enabled,
      maxVoices: 6,
      cooldownMs: 45,
    });
  }
  return player;
}

export function isSoundEnabled(): boolean {
  return enabled;
}

export function setSoundEnabled(next: boolean) {
  enabled = next;
  storeChoice(next);
  const current = getPlayer();
  current.setEnabled(next);
  window.dispatchEvent(new CustomEvent<boolean>(SOUND_EVENT, { detail: next }));
}

export function onSoundChange(handler: (value: boolean) => void): () => void {
  const listener = (event: Event) => handler((event as CustomEvent<boolean>).detail);
  window.addEventListener(SOUND_EVENT, listener);
  return () => window.removeEventListener(SOUND_EVENT, listener);
}

/** Play a semantic cue. Does nothing while sound is off. */
export function playUiSound(cue: CueName, options?: PlayOptions) {
  if (!enabled) return;
  getPlayer().play(cue, options);
}

/** Resume the audio engine from inside a real click, tap or key press. */
export function unlockUiSound(): Promise<boolean> {
  if (!enabled) return Promise.resolve(false);
  return getPlayer().unlock();
}

export function stopUiSounds() {
  player?.stopAll();
}

/**
 * Turning sound off should still make its little "down" blip, then go quiet.
 * The player is re-enabled for that one cue and disabled again when it ends.
 */
export function playMuteConfirmation() {
  const current = getPlayer();
  current.stopAll();
  current.setEnabled(true);
  void current.unlock();
  current.play('toggle-off');
  window.setTimeout(() => {
    current.setEnabled(isSoundEnabled());
  }, 480);
}
