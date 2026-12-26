import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  type RefObject,
} from 'react';

/**
 * Foldable / iPhone Duo viewport + posture state.
 *
 * Why no device sniffing
 * ─────────────────────
 * A foldable has no stable user agent or device fingerprint: the browser sees
 * a window that changes width, height and safe areas when the visitor folds,
 * unfolds or rotates. Apple's guidance (and the Duo's own behaviour) is to
 * adapt to the viewport that is actually available. So nothing here checks a
 * device name, screen model or UA string. The closed outer display, the open
 * inner display, Split View, a tablet, a desktop window and a resized browser
 * all flow through the same measurements and only the resulting size decides
 * the layout.
 *
 * What it measures
 * ────────────────
 *  • width / height        window.innerWidth / window.innerHeight
 *  • safeArea              the four env(safe-area-inset-*) values, read from a
 *                          hidden probe element. They are tracked separately
 *                          because they are often asymmetric on the Duo: the
 *                          camera side, the hinge side and the Split View
 *                          outer-edge controls take different amounts from
 *                          the left and the right. Never assume left === right.
 *  • postureHint           a best-effort label derived from size, plus a
 *                          Split View hint when the visual viewport is
 *                          narrower than the layout viewport.
 *  • isNarrow / isWide     closed-like (< 600 px wide) vs open/tablet-like
 *                          (>= 620 px wide). The Duo outer display is ~466 px
 *                          and the inner display is ~626 x 890 px.
 *  • isNearSquare          a large panel where the long and short sides are
 *                          within 1.6:1 and neither side is tiny. The inner
 *                          display is 890 x 626 (1.42:1).
 *
 * Throttling
 * ──────────
 * Folding fires many resize events. Every listener goes through one trailing
 * throttle (90 ms). The first event measures immediately, events during the
 * window collapse into one follow-up read, and the state only changes when a
 * value really changed, so React does not re-render on every frame of a fold
 * and the page never reloads or loses state.
 *
 * Listeners
 * ─────────
 *  • window resize, orientationchange
 *  • visualViewport resize + scroll (system chrome, keyboard, Split View)
 *  • screen.orientation change
 *  • ResizeObserver on <html>, #root and any panel registered with
 *    useDuoWatch (the emulator stage registers itself)
 *
 * CSS mirrors
 * ───────────
 * The engine writes these attributes and variables to <html> so CSS can adapt
 * without a React render:
 *   data-posture="closed | open | split | unknown"
 *   data-viewport="narrow | wide | mid"
 *   data-near-square="true | false"
 *   data-landscape="true | false"
 *   --duo-w, --duo-h (viewport size in px)
 *
 * Safe-area CSS tokens (--duo-safe-*) live in src/styles/duo.css and read the
 * same env(safe-area-inset-*) values plus a small Split View edge guard.
 */

export interface SafeAreaInsets {
  top: number;
  right: number;
  bottom: number;
  left: number;
}

export type PostureHint = 'closed' | 'open' | 'split' | 'unknown';

export interface DuoViewport {
  width: number;
  height: number;
  aspectRatio: number;
  /** Closed / phone-like width. */
  isNarrow: boolean;
  /** Open / tablet-like width. */
  isWide: boolean;
  /** Large panel whose long and short sides are close in length. */
  isNearSquare: boolean;
  isLandscape: boolean;
  safeArea: SafeAreaInsets;
  postureHint: PostureHint;
}

/** Closed outer display is ~466 px wide; inner display starts at ~626 px. */
const NARROW_BELOW = 600;
const WIDE_FROM = 620;
/** Near-square: inner display 890 x 626 (1.42:1), within a sensible range. */
const NEAR_SQUARE_MIN_SIDE = 560;
const NEAR_SQUARE_MAX_SIDE = 1024;
const NEAR_SQUARE_MAX_RATIO = 1.6;
/** Split View / system controls take space when the visual viewport shrinks. */
const SPLIT_VISUAL_GAP = 32;
/** Minimum time between two state updates while a fold is in progress. */
const THROTTLE_MS = 90;

export const ZERO_SAFE_AREA: SafeAreaInsets = { top: 0, right: 0, bottom: 0, left: 0 };

function round(value: number): number {
  return Math.round(value * 100) / 100;
}

function sanitizeInset(value: number): number {
  return Number.isFinite(value) && value > 0 ? round(value) : 0;
}

/**
 * Pure derivation from raw measurements. Kept separate from the DOM so it can
 * be reasoned about (and tested) without a browser.
 */
export function deriveDuoViewport(
  width: number,
  height: number,
  safeArea: SafeAreaInsets = ZERO_SAFE_AREA,
  visualWidth: number = width,
): DuoViewport {
  const w = Math.max(1, Math.round(width));
  const h = Math.max(1, Math.round(height));
  const shortSide = Math.min(w, h);
  const longSide = Math.max(w, h);
  const isNarrow = w < NARROW_BELOW;
  const isWide = w >= WIDE_FROM;
  const isNearSquare =
    shortSide >= NEAR_SQUARE_MIN_SIDE &&
    longSide <= NEAR_SQUARE_MAX_SIDE &&
    longSide / shortSide <= NEAR_SQUARE_MAX_RATIO;
  const isLandscape = w > h;
  const split = visualWidth > 0 && visualWidth < w - SPLIT_VISUAL_GAP;
  const postureHint: PostureHint = split ? 'split' : isNarrow ? 'closed' : isWide ? 'open' : 'unknown';

  return {
    width: w,
    height: h,
    aspectRatio: Math.round((w / h) * 1000) / 1000,
    isNarrow,
    isWide,
    isNearSquare,
    isLandscape,
    safeArea: {
      top: sanitizeInset(safeArea.top),
      right: sanitizeInset(safeArea.right),
      bottom: sanitizeInset(safeArea.bottom),
      left: sanitizeInset(safeArea.left),
    },
    postureHint,
  };
}

/**
 * Read the four safe-area insets from the hidden probe element. The probe has
 * `padding: env(safe-area-inset-top) env(safe-area-inset-right)
 * env(safe-area-inset-bottom) env(safe-area-inset-left)`, so its computed
 * padding is the live value of each edge. Each edge is read on its own.
 */
function readSafeArea(probe: HTMLElement | null): SafeAreaInsets {
  if (!probe || typeof window === 'undefined') return ZERO_SAFE_AREA;
  const style = window.getComputedStyle(probe);
  const px = (value: string) => {
    const n = parseFloat(value);
    return Number.isFinite(n) && n > 0 ? n : 0;
  };
  return {
    top: px(style.paddingTop),
    right: px(style.paddingRight),
    bottom: px(style.paddingBottom),
    left: px(style.paddingLeft),
  };
}

function readCurrent(probe: HTMLElement | null): DuoViewport {
  if (typeof window === 'undefined') return deriveDuoViewport(1024, 768);
  const width = window.innerWidth;
  const height = window.innerHeight;
  const vv = window.visualViewport;
  // Ignore pinch zoom when calling something "split"; only a genuinely
  // narrower visible viewport counts.
  const visualWidth = vv && vv.scale <= 1.05 ? vv.width : width;
  return deriveDuoViewport(width, height, readSafeArea(probe), visualWidth);
}

function sameViewport(a: DuoViewport, b: DuoViewport): boolean {
  return (
    a.width === b.width &&
    a.height === b.height &&
    a.aspectRatio === b.aspectRatio &&
    a.isNarrow === b.isNarrow &&
    a.isWide === b.isWide &&
    a.isNearSquare === b.isNearSquare &&
    a.isLandscape === b.isLandscape &&
    a.postureHint === b.postureHint &&
    a.safeArea.top === b.safeArea.top &&
    a.safeArea.right === b.safeArea.right &&
    a.safeArea.bottom === b.safeArea.bottom &&
    a.safeArea.left === b.safeArea.left
  );
}

// ── Shared ResizeObserver for critical panels ────────────────────────────────
// One observer is shared by the whole app. The engine registers <html>, #root
// and every element passed to useDuoWatch (the emulator stage does this).

let sharedObserver: ResizeObserver | null = null;
let sharedNotify: (() => void) | null = null;

function getSharedObserver(): ResizeObserver | null {
  if (typeof ResizeObserver === 'undefined') return null;
  if (!sharedObserver) {
    sharedObserver = new ResizeObserver(() => {
      sharedNotify?.();
    });
  }
  return sharedObserver;
}

/** Ask the viewport engine to re-measure when this element changes size. */
export function useDuoWatch(ref: RefObject<Element | null>) {
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = getSharedObserver();
    if (!observer) return;
    observer.observe(el);
    return () => observer.unobserve(el);
  }, [ref]);
}

// ── Context ──────────────────────────────────────────────────────────────────

export const DuoViewportContext = createContext<DuoViewport | null>(null);

let fallbackViewport: DuoViewport | null = null;

/** Read the shared viewport state. Must be used under DuoViewportProvider. */
export function useDuoViewport(): DuoViewport {
  const context = useContext(DuoViewportContext);
  if (context) return context;
  // Safe fallback if a component is rendered outside the provider.
  if (!fallbackViewport) {
    fallbackViewport =
      typeof window === 'undefined'
        ? deriveDuoViewport(1024, 768)
        : readCurrent(null);
  }
  return fallbackViewport;
}

/**
 * The detection engine. Mounted once by DuoViewportProvider; everything else
 * reads the result through useDuoViewport().
 */
export function useDuoViewportEngine(): DuoViewport {
  const [viewport, setViewport] = useState<DuoViewport>(() => readCurrent(null));
  const lastRef = useRef<DuoViewport>(viewport);

  useEffect(() => {
    const root = document.documentElement;
    // Hidden probe: fixed, out of flow, no size, invisible. Its computed
    // padding resolves the four safe-area env() values for that moment.
    const probe = document.createElement('div');
    probe.setAttribute('aria-hidden', 'true');
    probe.style.cssText =
      'position:fixed;inset:0;visibility:hidden;pointer-events:none;z-index:-1;' +
      'padding:env(safe-area-inset-top,0px) env(safe-area-inset-right,0px) ' +
      'env(safe-area-inset-bottom,0px) env(safe-area-inset-left,0px)';
    document.body.appendChild(probe);

    let timer = 0;
    let lastRun = 0;
    let disposed = false;

    const applyToDocument = (next: DuoViewport) => {
      // CSS reacts through these attributes without a React render.
      root.dataset.posture = next.postureHint;
      root.dataset.viewport = next.isNarrow ? 'narrow' : next.isWide ? 'wide' : 'mid';
      root.dataset.nearSquare = next.isNearSquare ? 'true' : 'false';
      root.dataset.landscape = next.isLandscape ? 'true' : 'false';
      root.style.setProperty('--duo-w', `${next.width}px`);
      root.style.setProperty('--duo-h', `${next.height}px`);
    };

    const measure = () => {
      timer = 0;
      lastRun = performance.now();
      if (disposed) return;
      const next = readCurrent(probe);
      if (sameViewport(next, lastRef.current)) return;
      lastRef.current = next;
      applyToDocument(next);
      setViewport(next);
    };

    // Trailing throttle: cheap during a continuous fold, always settles.
    const schedule = () => {
      if (disposed || timer) return;
      const wait = Math.max(0, THROTTLE_MS - (performance.now() - lastRun));
      timer = window.setTimeout(measure, wait);
    };

    const observer = getSharedObserver();
    sharedNotify = schedule;
    if (observer) {
      observer.observe(document.documentElement);
      const appRoot = document.getElementById('root');
      if (appRoot) observer.observe(appRoot);
    }

    window.addEventListener('resize', schedule, { passive: true });
    window.addEventListener('orientationchange', schedule, { passive: true });
    const vv = window.visualViewport;
    vv?.addEventListener('resize', schedule, { passive: true });
    vv?.addEventListener('scroll', schedule, { passive: true });
    const orientation = typeof screen !== 'undefined' ? screen.orientation : undefined;
    orientation?.addEventListener?.('change', schedule);

    // First measurement includes the real safe areas now that the probe exists.
    applyToDocument(lastRef.current);
    lastRun = 0;
    measure();

    return () => {
      disposed = true;
      if (timer) window.clearTimeout(timer);
      window.removeEventListener('resize', schedule);
      window.removeEventListener('orientationchange', schedule);
      vv?.removeEventListener('resize', schedule);
      vv?.removeEventListener('scroll', schedule);
      orientation?.removeEventListener?.('change', schedule);
      if (observer) {
        observer.unobserve(document.documentElement);
        const appRoot = document.getElementById('root');
        if (appRoot) observer.unobserve(appRoot);
      }
      if (sharedNotify === schedule) sharedNotify = null;
      probe.remove();
    };
  }, []);

  return viewport;
}
