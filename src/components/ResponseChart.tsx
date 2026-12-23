import { useId } from 'react';
import type { ServiceSample } from '../hooks/useStatusMonitor';

interface ResponseChartProps {
  samples: ServiceSample[];
  accent: string;
  label: string;
}

const W = 320;
const H = 86;
const PAD_X = 6;
const PAD_TOP = 12;
const PAD_BOTTOM = 9;

type Point = { x: number; y: number };

/**
 * Turn points into a smooth cubic Bézier path using Catmull-Rom tangents.
 * The result feels like a hand-drawn line rather than a jagged stock chart.
 */
function smoothPath(points: Point[]): string {
  if (points.length === 0) return '';
  const first = points[0];
  let path = `M ${first.x.toFixed(2)} ${first.y.toFixed(2)}`;
  if (points.length === 1) return path;

  for (let index = 0; index < points.length - 1; index += 1) {
    const p0 = points[index - 1] ?? points[index];
    const p1 = points[index];
    const p2 = points[index + 1];
    const p3 = points[index + 2] ?? p2;
    const c1x = p1.x + (p2.x - p0.x) / 6;
    const c1y = p1.y + (p2.y - p0.y) / 6;
    const c2x = p2.x - (p3.x - p1.x) / 6;
    const c2y = p2.y - (p3.y - p1.y) / 6;
    path += ` C ${c1x.toFixed(2)} ${c1y.toFixed(2)}, ${c2x.toFixed(2)} ${c2y.toFixed(2)}, ${p2.x.toFixed(2)} ${p2.y.toFixed(2)}`;
  }
  return path;
}

/**
 * Liquid response-time graph.
 *
 * Samples with ms === null are failures and break the line into separate
 * segments, so an outage shows up as a real gap instead of a fake value.
 * The newest successful point gets a softly pulsing halo; nothing else moves.
 */
export function ResponseChart({ samples, accent, label }: ResponseChartProps) {
  const gradientId = `chart-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`;
  const okSamples = samples.filter((sample): sample is ServiceSample & { ms: number } => sample.ms !== null);
  const hasData = okSamples.length > 0;

  // Scale using only real successful timings, with breathing room at both ends.
  let low = 0;
  let high = 1;
  if (hasData) {
    const values = okSamples.map((sample) => sample.ms);
    const min = Math.min(...values);
    const max = Math.max(...values);
    const spread = Math.max(max - min, 4);
    low = Math.max(0, min - spread * 0.45);
    high = max + spread * 0.45;
  }

  const count = samples.length;
  const usableWidth = W - PAD_X * 2;
  const usableHeight = H - PAD_TOP - PAD_BOTTOM;

  // Build points for every slot first, keeping failures as gaps.
  const slots: Array<Point | null> = samples.map((sample, index) => {
    if (sample.ms === null) return null;
    const x = count <= 1 ? PAD_X + usableWidth : PAD_X + (index / (count - 1)) * usableWidth;
    const ratio = (sample.ms - low) / (high - low || 1);
    const y = PAD_TOP + (1 - Math.min(1, Math.max(0, ratio))) * usableHeight;
    return { x, y };
  });

  // Split into contiguous runs so failures become visible gaps.
  const segments: Point[][] = [];
  let current: Point[] = [];
  for (const slot of slots) {
    if (slot) {
      current.push(slot);
    } else if (current.length > 0) {
      segments.push(current);
      current = [];
    }
  }
  if (current.length > 0) segments.push(current);

  // The newest successful point keeps its glow even if the very latest probe
  // failed, so the graph always says where the last good reading was.
  const lastGoodIndex = samples.reduce(
    (found, sample, index) => (sample.ms !== null ? index : found),
    -1,
  );
  const lastGoodPoint = lastGoodIndex >= 0 ? slots[lastGoodIndex] : null;

  return (
    <div className="chart">
      <svg
        className="chart__svg"
        viewBox={`0 0 ${W} ${H}`}
        role="img"
        aria-label={
          hasData
            ? `${label}. Latest successful response ${okSamples[okSamples.length - 1].ms} milliseconds.`
            : `${label}. Waiting for the first probe.`
        }
      >
        <defs>
          <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor={accent} stopOpacity="0.34" />
            <stop offset="0.7" stopColor={accent} stopOpacity="0.08" />
            <stop offset="1" stopColor={accent} stopOpacity="0" />
          </linearGradient>
        </defs>

        {/* Quiet reference lines */}
        {[0.25, 0.5, 0.75].map((ratio) => (
          <line
            key={ratio}
            x1={PAD_X}
            x2={W - PAD_X}
            y1={PAD_TOP + usableHeight * ratio}
            y2={PAD_TOP + usableHeight * ratio}
            stroke="rgba(214, 255, 238, 0.075)"
            strokeWidth="1"
            strokeDasharray="2 6"
            strokeLinecap="round"
          />
        ))}

        {segments.map((segment, index) => {
          const line = smoothPath(segment);
          const area = `${line} L ${segment[segment.length - 1].x.toFixed(2)} ${H - PAD_BOTTOM} L ${segment[0].x.toFixed(2)} ${H - PAD_BOTTOM} Z`;
          return (
            <g key={index}>
              {segment.length > 1 && <path d={area} fill={`url(#${gradientId})`} />}
              {segment.length > 1 && (
                <path
                  d={line}
                  fill="none"
                  stroke={accent}
                  strokeWidth="2.1"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              )}
            </g>
          );
        })}

        {lastGoodPoint && (
          <g transform={`translate(${lastGoodPoint.x.toFixed(2)} ${lastGoodPoint.y.toFixed(2)})`}>
            <circle className="chart__halo" r="9" fill={accent} opacity="0.22" />
            <circle r="3.4" fill={accent} stroke="#f2fff9" strokeWidth="1.2" />
          </g>
        )}
      </svg>
      <div className="chart__axis" aria-hidden="true">
        <span>Earlier</span>
        <span>Live now</span>
      </div>
      {!hasData && (
        <span className="chart__waiting" role="status">
          Waiting for the first probe…
        </span>
      )}
    </div>
  );
}
