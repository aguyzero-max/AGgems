import { useEffect, useRef } from 'react';
import { resolveQuality, useSettings } from '../lib/settings';

interface Mote {
  x: number;
  y: number;
  size: number;
  alpha: number;
  depth: number;
  phase: number;
  speed: number;
  drift: number;
  rot: number;
  spin: number;
  twinkle: number;
  shard: boolean;
  color: string;
}

const MOTE_COLORS = ['198, 255, 229', '116, 245, 196', '224, 255, 243', '150, 225, 255'];

function makeMotes(count: number): Mote[] {
  return Array.from({ length: count }, () => {
    const shard = Math.random() < 0.32;
    return {
      x: Math.random(),
      y: Math.random(),
      size: shard ? 2.8 + Math.random() * 4.2 : 0.8 + Math.random() * 1.8,
      alpha: shard ? 0.1 + Math.random() * 0.13 : 0.16 + Math.random() * 0.26,
      depth: 0.35 + Math.random() * 0.9,
      phase: Math.random() * Math.PI * 2,
      speed: 0.12 + Math.random() * 0.3,
      drift: 0.018 + Math.random() * 0.05,
      rot: Math.random() * Math.PI,
      spin: (Math.random() - 0.5) * 0.28,
      twinkle: 0.3 + Math.random() * 0.7,
      shard,
      color: MOTE_COLORS[Math.floor(Math.random() * MOTE_COLORS.length)],
    };
  });
}

/**
 * Ambient background: layered CSS light, drifting aurora orbs, and one small
 * canvas of glass motes + shards.
 *
 * Performance notes
 * ─────────────────
 *  • DPR is capped at 1.5 and the mote count drops on small screens.
 *  • The performance level controls the load: High keeps everything,
 *    Balanced uses fewer motes at DPR 1 with no pointer parallax, and Low
 *    paints a still background with no canvas at all.
 *  • The loop pauses when the tab is hidden and never starts for users who
 *    prefer reduced motion (a single static frame is painted instead).
 *  • Pointer input only changes target values. The canvas eases toward them,
 *    so there are no layout reads inside the animation loop.
 *  • Orbs animate transform only. No blur filters are animated per frame.
 */
export function AmbientBackground() {
  const rootRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const settings = useSettings();
  const quality = resolveQuality(settings.perfMode);

  useEffect(() => {
    const canvas = canvasRef.current;
    const root = rootRef.current;
    if (!canvas || !root) return;
    // Low: the canvas is hidden by CSS and nothing runs.
    if (quality === 'low') return;
    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) return;

    const reducedQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    let reduced = reducedQuery.matches;
    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = 1;
    let motes: Mote[] = [];
    let raf = 0;
    let running = false;
    let visible = !document.hidden;

    // Eased pointer position, -1..1 on both axes.
    let pointerX = 0;
    let pointerY = 0;
    let targetX = 0;
    let targetY = 0;
    let pointerRaf = 0;

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, quality === 'high' ? 1.5 : 1);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const count =
        quality === 'balanced'
          ? width < 640
            ? 6
            : width < 1100
              ? 10
              : 14
          : width < 640
            ? 11
            : width < 1100
              ? 18
              : 26;
      motes = makeMotes(count);
      if (reduced) draw(0);
    };

    const draw = (timeMs: number) => {
      const t = timeMs / 1000;
      ctx.clearRect(0, 0, width, height);

      // Ease toward the pointer. Slow enough to feel like water, not a cursor.
      pointerX += (targetX - pointerX) * 0.035;
      pointerY += (targetY - pointerY) * 0.035;

      for (const mote of motes) {
        const x =
          mote.x * width +
          Math.sin(t * mote.speed + mote.phase) * mote.drift * width +
          pointerX * mote.depth * 34;
        const y =
          mote.y * height +
          Math.cos(t * mote.speed * 0.82 + mote.phase * 1.4) * mote.drift * height * 0.8 +
          pointerY * mote.depth * 24;

        const shimmer = 0.68 + 0.32 * Math.sin(t * mote.twinkle + mote.phase * 2.1);
        ctx.save();
        ctx.translate(x, y);
        ctx.globalAlpha = mote.alpha * shimmer;

        if (mote.shard) {
          // Tiny triangular glass flake. A thin lighter edge makes it read as
          // a solid fragment instead of a plain dot.
          ctx.rotate(mote.rot + t * mote.spin);
          ctx.beginPath();
          ctx.moveTo(0, -mote.size);
          ctx.lineTo(mote.size * 0.72, mote.size * 0.62);
          ctx.lineTo(-mote.size * 0.62, mote.size * 0.36);
          ctx.closePath();
          ctx.fillStyle = `rgba(${mote.color}, 0.72)`;
          ctx.fill();
          ctx.strokeStyle = 'rgba(240, 255, 249, 0.5)';
          ctx.lineWidth = 0.55;
          ctx.stroke();
        } else {
          // Round light mote with a soft two-step halo.
          ctx.fillStyle = `rgba(${mote.color}, 0.85)`;
          ctx.beginPath();
          ctx.arc(0, 0, mote.size, 0, Math.PI * 2);
          ctx.fill();
          ctx.globalAlpha *= 0.16;
          ctx.beginPath();
          ctx.arc(0, 0, mote.size * 3.4, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      if (!reduced && running) {
        raf = requestAnimationFrame(draw);
      }
    };

    const start = () => {
      cancelAnimationFrame(raf);
      if (reduced) {
        running = false;
        draw(0);
        return;
      }
      if (!visible) return;
      running = true;
      raf = requestAnimationFrame(draw);
    };

    const stop = () => {
      running = false;
      cancelAnimationFrame(raf);
    };

    const onPointerMove = (event: PointerEvent) => {
      if (event.pointerType === 'touch') return;
      // Pointer parallax is reserved for High to keep Balanced light.
      if (quality !== 'high') return;
      targetX = (event.clientX / width - 0.5) * 2;
      targetY = (event.clientY / height - 0.5) * 2;

      // Update the CSS parallax variables for the aurora orbs once per frame.
      if (!pointerRaf) {
        pointerRaf = requestAnimationFrame(() => {
          pointerRaf = 0;
          root.style.setProperty('--px', targetX.toFixed(3));
          root.style.setProperty('--py', targetY.toFixed(3));
        });
      }
    };

    const onPointerLeave = () => {
      targetX = 0;
      targetY = 0;
    };

    const onVisibility = () => {
      visible = !document.hidden;
      if (visible) start();
      else stop();
    };

    const onReducedChange = (event: MediaQueryListEvent) => {
      reduced = event.matches;
      start();
    };

    resize();
    start();

    window.addEventListener('resize', resize, { passive: true });
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    document.documentElement.addEventListener('pointerleave', onPointerLeave);
    document.addEventListener('visibilitychange', onVisibility);
    reducedQuery.addEventListener('change', onReducedChange);

    return () => {
      stop();
      cancelAnimationFrame(pointerRaf);
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', onPointerMove);
      document.documentElement.removeEventListener('pointerleave', onPointerLeave);
      document.removeEventListener('visibilitychange', onVisibility);
      reducedQuery.removeEventListener('change', onReducedChange);
    };
  }, [quality]);

  return (
    <div className="ambient" ref={rootRef} aria-hidden="true">
      <div className="ambient__orb ambient__orb--a">
        <span />
      </div>
      <div className="ambient__orb ambient__orb--b">
        <span />
      </div>
      <div className="ambient__orb ambient__orb--c">
        <span />
      </div>
      <div className="ambient__rays" />
      <div className="ambient__grid" />
      <canvas ref={canvasRef} className="ambient__canvas" />
      <span className="ambient__shard ambient__shard--1" />
      <span className="ambient__shard ambient__shard--2" />
      <span className="ambient__shard ambient__shard--3" />
      <span className="ambient__shard ambient__shard--4" />
      <div className="ambient__noise" />
      <div className="ambient__vignette" />
    </div>
  );
}
