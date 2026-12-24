import { useSyncExternalStore } from 'react';

/**
 * User preferences for the whole site.
 *
 * Stored in localStorage as one small JSON object, exposed through a tiny
 * external store so every component (hero gem, header, player, settings page)
 * updates in the same tick. Appearance changes are written to <html> data
 * attributes so CSS can react without a React re-render of the whole tree.
 */

export type SiteColorId = 'emerald' | 'sapphire' | 'amethyst' | 'rose' | 'amber' | 'crimson';
export type GemShapeId = 'classic' | 'diamond' | 'crystal' | 'prism';
export type TouchControlsMode = 'auto' | 'always' | 'off';
export type PadSize = 'compact' | 'medium' | 'large';
export type PadStyle = 'glass' | 'solid' | 'outline';
export type PadHand = 'right' | 'left';

export interface AppSettings {
  siteColor: SiteColorId;
  gemShape: GemShapeId;
  /** When true the opening plays on every fresh visit to Home, not once per tab. */
  introEveryStartup: boolean;
  /** When to show the AGgems touch controller. */
  touchControls: TouchControlsMode;
  padSize: PadSize;
  padStyle: PadStyle;
  padHand: PadHand;
  padOpacity: number;
  padHaptics: boolean;
}

export interface SiteColorOption {
  id: SiteColorId;
  name: string;
  blurb: string;
  swatch: string;
  swatchLight: string;
  /** Hue rotation from the base emerald for SVG gems, the X and the opening. */
  hue: number;
}

export const SITE_COLORS: SiteColorOption[] = [
  {
    id: 'emerald',
    name: 'Emerald',
    blurb: 'The original Liquid Emerald Glass.',
    swatch: '#4af0b4',
    swatchLight: '#92ffd9',
    hue: 0,
  },
  {
    id: 'sapphire',
    name: 'Sapphire',
    blurb: 'Cool blue glass with an icy glow.',
    swatch: '#4aa8ff',
    swatchLight: '#9fd8ff',
    hue: 78,
  },
  {
    id: 'amethyst',
    name: 'Amethyst',
    blurb: 'Violet light with a softer, dreamy feel.',
    swatch: '#9a7bff',
    swatchLight: '#cdbcff',
    hue: 122,
  },
  {
    id: 'rose',
    name: 'Rose',
    blurb: 'Warm pink glass for a bolder look.',
    swatch: '#ff6fae',
    swatchLight: '#ffb2d4',
    hue: 175,
  },
  {
    id: 'amber',
    name: 'Amber',
    blurb: 'Golden light with a retro arcade glow.',
    swatch: '#ffb454',
    swatchLight: '#ffe0a6',
    hue: -112,
  },
  {
    id: 'crimson',
    name: 'Crimson',
    blurb: 'Deep red glass with a sharp edge.',
    swatch: '#ff5f6d',
    swatchLight: '#ffb3b8',
    hue: 208,
  },
];

export interface GemShapeOption {
  id: GemShapeId;
  name: string;
  blurb: string;
}

export const GEM_SHAPES: GemShapeOption[] = [
  { id: 'classic', name: 'Classic cut', blurb: 'The original brilliant-cut emerald.' },
  { id: 'diamond', name: 'Diamond', blurb: 'Wide crown, flat table and a pointed base.' },
  { id: 'crystal', name: 'Crystal', blurb: 'Tall quartz point with a narrow base.' },
  { id: 'prism', name: 'Prism', blurb: 'Hexagonal stone with a central table.' },
];

export const DEFAULT_SETTINGS: AppSettings = {
  siteColor: 'emerald',
  gemShape: 'classic',
  introEveryStartup: false,
  touchControls: 'auto',
  padSize: 'medium',
  padStyle: 'glass',
  padHand: 'right',
  padOpacity: 0.92,
  padHaptics: true,
};

export const SETTINGS_STORAGE_KEY = 'aggems.settings.v1';

/** Set once a first-time visitor finishes or skips the quick tour. */
export const TUTORIAL_SEEN_KEY = 'aggems.tutorial.seen.v1';

export function hasSeenTutorial(): boolean {
  try {
    return window.localStorage.getItem(TUTORIAL_SEEN_KEY) === '1';
  } catch {
    // If storage is blocked, do not trap the visitor in the tour on every load.
    return true;
  }
}

export function markTutorialSeen() {
  try {
    window.localStorage.setItem(TUTORIAL_SEEN_KEY, '1');
  } catch {
    // Storage can be blocked in private windows; the tour still closes.
  }
}

function isSiteColor(value: unknown): value is SiteColorId {
  return SITE_COLORS.some((item) => item.id === value);
}

function isGemShape(value: unknown): value is GemShapeId {
  return GEM_SHAPES.some((item) => item.id === value);
}

function sanitize(raw: unknown): AppSettings {
  if (!raw || typeof raw !== 'object') return { ...DEFAULT_SETTINGS };
  const input = raw as Partial<Record<keyof AppSettings, unknown>>;
  const padOpacity =
    typeof input.padOpacity === 'number' && Number.isFinite(input.padOpacity)
      ? Math.min(1, Math.max(0.35, input.padOpacity))
      : DEFAULT_SETTINGS.padOpacity;
  return {
    siteColor: isSiteColor(input.siteColor) ? input.siteColor : DEFAULT_SETTINGS.siteColor,
    gemShape: isGemShape(input.gemShape) ? input.gemShape : DEFAULT_SETTINGS.gemShape,
    introEveryStartup:
      typeof input.introEveryStartup === 'boolean'
        ? input.introEveryStartup
        : DEFAULT_SETTINGS.introEveryStartup,
    touchControls:
      input.touchControls === 'auto' || input.touchControls === 'always' || input.touchControls === 'off'
        ? input.touchControls
        : DEFAULT_SETTINGS.touchControls,
    padSize:
      input.padSize === 'compact' || input.padSize === 'medium' || input.padSize === 'large'
        ? input.padSize
        : DEFAULT_SETTINGS.padSize,
    padStyle:
      input.padStyle === 'glass' || input.padStyle === 'solid' || input.padStyle === 'outline'
        ? input.padStyle
        : DEFAULT_SETTINGS.padStyle,
    padHand:
      input.padHand === 'right' || input.padHand === 'left' ? input.padHand : DEFAULT_SETTINGS.padHand,
    padOpacity,
    padHaptics:
      typeof input.padHaptics === 'boolean' ? input.padHaptics : DEFAULT_SETTINGS.padHaptics,
  };
}

function readSettings(): AppSettings {
  try {
    const stored = window.localStorage.getItem(SETTINGS_STORAGE_KEY);
    return stored ? sanitize(JSON.parse(stored)) : { ...DEFAULT_SETTINGS };
  } catch {
    // Private mode, bad JSON or disabled storage: fall back to defaults.
    return { ...DEFAULT_SETTINGS };
  }
}

let current: AppSettings = typeof window === 'undefined' ? { ...DEFAULT_SETTINGS } : readSettings();
const listeners = new Set<() => void>();

export function applyAppearance(settings: AppSettings) {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  root.dataset.siteColor = settings.siteColor;
  root.dataset.gemShape = settings.gemShape;
}

function emit() {
  listeners.forEach((listener) => listener());
}

function persist(settings: AppSettings) {
  try {
    window.localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // The preference still applies for this visit.
  }
}

export function getSettings(): AppSettings {
  return current;
}

export function setSettings(patch: Partial<AppSettings>) {
  current = sanitize({ ...current, ...patch });
  persist(current);
  applyAppearance(current);
  emit();
}

export function resetSettings() {
  current = { ...DEFAULT_SETTINGS };
  persist(current);
  applyAppearance(current);
  emit();
}

export function subscribeSettings(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function useSettings(): AppSettings {
  return useSyncExternalStore(subscribeSettings, getSettings, getSettings);
}

if (typeof window !== 'undefined') {
  applyAppearance(current);
  window.addEventListener('storage', (event) => {
    if (event.key !== SETTINGS_STORAGE_KEY) return;
    current = readSettings();
    applyAppearance(current);
    emit();
  });
}
