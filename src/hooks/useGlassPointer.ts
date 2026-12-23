import { useEffect } from 'react';

/**
 * Gem refraction for every glass surface.
 *
 * Instead of attaching a React handler to each card (there are dozens), one
 * delegated pointer listener watches the whole document. For the nearest
 * `[data-glass]` element it writes two CSS custom properties:
 *
 *   --mx, --my  → cursor position as percentages inside that element
 *
 * The `.glass--refract::before` layer paints a radial glare at that point and
 * a second, slightly offset cool tint. That offset is the "prism" in the glass:
 * a hint of chromatic separation at the edge of the highlight, with no blur
 * filter and no canvas cost.
 *
 * The listener only runs for fine pointers (mouse/trackpad). Touch devices
 * keep the static top-left highlight, which is cheaper and still looks good.
 */
export function useGlassPointer() {
  useEffect(() => {
    const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');
    if (!finePointer.matches) return;

    let active: HTMLElement | null = null;
    let frame = 0;
    let pendingEvent: PointerEvent | null = null;

    const apply = () => {
      frame = 0;
      const event = pendingEvent;
      pendingEvent = null;
      if (!event) return;

      const target = (event.target as Element | null)?.closest<HTMLElement>('[data-glass]') ?? null;
      if (target !== active) {
        if (active) {
          active.style.removeProperty('--mx');
          active.style.removeProperty('--my');
        }
        active = target;
      }
      if (!active) return;

      const rect = active.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;
      const x = ((event.clientX - rect.left) / rect.width) * 100;
      const y = ((event.clientY - rect.top) / rect.height) * 100;
      active.style.setProperty('--mx', `${x.toFixed(1)}%`);
      active.style.setProperty('--my', `${y.toFixed(1)}%`);
    };

    const onPointerMove = (event: PointerEvent) => {
      if (event.pointerType === 'touch') return;
      pendingEvent = event;
      if (!frame) frame = requestAnimationFrame(apply);
    };

    const clear = () => {
      if (active) {
        active.style.removeProperty('--mx');
        active.style.removeProperty('--my');
        active = null;
      }
    };

    document.addEventListener('pointermove', onPointerMove, { passive: true });
    document.documentElement.addEventListener('pointerleave', clear);
    window.addEventListener('blur', clear);
    return () => {
      cancelAnimationFrame(frame);
      document.removeEventListener('pointermove', onPointerMove);
      document.documentElement.removeEventListener('pointerleave', clear);
      window.removeEventListener('blur', clear);
    };
  }, []);
}
