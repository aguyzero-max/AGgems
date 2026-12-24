import { useEffect } from 'react';

/**
 * Device tilt from the gyroscope (mobile only).
 *
 * On touch devices that report orientation data, tilting the phone writes two
 * small numbers to <html>:
 *
 *   --tilt-x   left / right, -1..1
 *   --tilt-y   forward / back, -1..1
 *
 * and sets html[data-tilt="on"], which CSS uses for page parallax, a gentle
 * 3D turn of the Home gem stage, and a light glint that moves across the Home
 * gem. Desktop browsers and non-touch devices are never touched.
 *
 * Rules:
 *  • Enabled only on pages other than /emulator (the caller sets `enabled`).
 *  • Off for visitors who prefer reduced motion, and when the caller disables
 *    it (for example on the Low performance level).
 *  • The first reading is treated as neutral, so the visitor's natural hold
 *    angle is the resting position. A ±24° change reaches full tilt.
 *  • iOS requires a permission request from a real tap. The first tap asks
 *    once per browser session; Android and other browsers need no permission.
 *  • Values ease toward the target and the loop stops when they settle, so
 *    there is no always-on animation frame.
 */

const RANGE_DEG = 24;
const GRANTED_KEY = 'aggems.tilt.granted.v1';

type PermissionCapableCtor = typeof DeviceOrientationEvent & {
  requestPermission?: () => Promise<'granted' | 'denied'>;
};

function clampTilt(value: number): number {
  return Math.min(1, Math.max(-1, value));
}

function isTouchDevice(): boolean {
  if (typeof navigator === 'undefined') return false;
  if (typeof navigator.maxTouchPoints === 'number' && navigator.maxTouchPoints > 0) return true;
  return typeof window.matchMedia === 'function' && window.matchMedia('(pointer: coarse)').matches;
}

export function useDeviceTilt(enabled: boolean) {
  useEffect(() => {
    const root = document.documentElement;

    const clear = () => {
      root.removeAttribute('data-tilt');
      root.style.removeProperty('--tilt-x');
      root.style.removeProperty('--tilt-y');
    };

    if (!enabled) {
      clear();
      return;
    }
    if (typeof window === 'undefined' || !('DeviceOrientationEvent' in window)) {
      clear();
      return;
    }
    if (!isTouchDevice()) {
      clear();
      return;
    }
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      clear();
      return;
    }

    let removed = false;
    let listening = false;
    let frame = 0;
    let baseX: number | null = null;
    let baseY: number | null = null;
    let currentX = 0;
    let currentY = 0;
    let targetX = 0;
    let targetY = 0;

    const write = () => {
      frame = 0;
      if (removed) return;
      currentX += (targetX - currentX) * 0.32;
      currentY += (targetY - currentY) * 0.32;
      if (Math.abs(targetX - currentX) < 0.002) currentX = targetX;
      if (Math.abs(targetY - currentY) < 0.002) currentY = targetY;
      root.style.setProperty('--tilt-x', currentX.toFixed(3));
      root.style.setProperty('--tilt-y', currentY.toFixed(3));
      if (currentX !== targetX || currentY !== targetY) {
        frame = window.requestAnimationFrame(write);
      }
    };

    const onOrientation = (event: DeviceOrientationEvent) => {
      if (event.beta == null || event.gamma == null) return;

      // Left/right in the visitor's view, adjusted for landscape rotation.
      let x = event.gamma;
      let y = event.beta;
      const angle =
        typeof screen !== 'undefined' && screen.orientation ? screen.orientation.angle : 0;
      if (angle === 90) {
        const nextX = y;
        const nextY = -x;
        x = nextX;
        y = nextY;
      } else if (angle === -90 || angle === 270) {
        const nextX = -y;
        const nextY = x;
        x = nextX;
        y = nextY;
      }

      // First reading = the visitor's natural hold angle.
      if (baseX === null || baseY === null) {
        baseX = x;
        baseY = y;
      }

      targetX = clampTilt((x - baseX) / RANGE_DEG);
      targetY = clampTilt((y - baseY) / RANGE_DEG);
      if (root.dataset.tilt !== 'on') root.dataset.tilt = 'on';
      if (!frame) frame = window.requestAnimationFrame(write);
    };

    const reCenter = () => {
      // Coming back to the page may mean a new hold angle (or a new hand).
      baseX = null;
      baseY = null;
    };

    const startListening = () => {
      if (removed || listening) return;
      listening = true;
      window.addEventListener('deviceorientation', onOrientation, { passive: true });
      document.addEventListener('visibilitychange', onVisible);
    };

    const onVisible = () => {
      if (!document.hidden) reCenter();
    };

    const ctor = window.DeviceOrientationEvent as PermissionCapableCtor;
    let removeGesture: (() => void) | null = null;

    if (typeof ctor.requestPermission === 'function') {
      // iOS 13+: the browser asks for motion access from a real tap.
      let granted = false;
      try {
        granted = window.sessionStorage.getItem(GRANTED_KEY) === '1';
      } catch {
        // If session storage is blocked, ask again on the next tap.
      }
      if (granted) {
        startListening();
      } else {
        const ask = () => {
          window.removeEventListener('pointerdown', ask);
          removeGesture = null;
          try {
            void ctor
              .requestPermission?.()
              .then((result) => {
                if (removed) return;
                if (result === 'granted') {
                  try {
                    window.sessionStorage.setItem(GRANTED_KEY, '1');
                  } catch {
                    // The permission still applies for this visit.
                  }
                  startListening();
                }
              })
              .catch(() => {
                // Denied or unavailable: the site works exactly as before.
              });
          } catch {
            // Some browsers throw outside a user gesture; tilt stays off.
          }
        };
        window.addEventListener('pointerdown', ask, { passive: true });
        removeGesture = () => window.removeEventListener('pointerdown', ask);
      }
    } else {
      startListening();
    }

    return () => {
      removed = true;
      if (frame) window.cancelAnimationFrame(frame);
      if (listening) {
        window.removeEventListener('deviceorientation', onOrientation);
        document.removeEventListener('visibilitychange', onVisible);
      }
      removeGesture?.();
      clear();
    };
  }, [enabled]);
}
