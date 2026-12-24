import { useId } from 'react';
import { useSettings, type GemShapeId } from '../lib/settings';

interface GemMarkProps {
  /** Rendered width and height in pixels. The SVG is square. */
  size?: number;
  className?: string;
  /** Adds a title for screen readers. Omit when the gem is decorative. */
  title?: string;
  /** Show a single small star glint. Used on the hero gem only. */
  sparkle?: boolean;
  /** Override the site-wide gem shape (used by the Settings previews). */
  shape?: GemShapeId;
}

interface GemGeometry {
  outline: string;
  facets: Array<{ d: string; fill: string }>;
  girdle: string;
  edges: string[];
  star: [number, number];
}

/**
 * Geometry for each gem shape. All four share the same gradient set, bloom,
 * clipped sheen and caustic, so changing shape keeps the same material.
 */
const GEOMETRY: Record<GemShapeId, GemGeometry> = {
  classic: {
    outline: 'M120 22 L182 46 L218 94 L218 97 L120 222 L22 97 L22 94 L58 46 Z',
    facets: [
      { d: 'M120 22 L58 46 L78 58 Z', fill: 'topL' },
      { d: 'M120 22 L78 58 L162 58 Z', fill: 'topM' },
      { d: 'M120 22 L162 58 L182 46 Z', fill: 'topR' },
      { d: 'M58 46 L78 58 L56 92 Z', fill: 'crownL' },
      { d: 'M182 46 L162 58 L184 92 Z', fill: 'crownR' },
      { d: 'M78 58 L162 58 L184 92 L56 92 Z', fill: 'table' },
      { d: 'M22 94 L56 92 L120 222 Z', fill: 'pav1' },
      { d: 'M56 92 L96 92 L120 222 Z', fill: 'pav2' },
      { d: 'M96 92 L144 92 L120 222 Z', fill: 'pav3' },
      { d: 'M144 92 L184 92 L120 222 Z', fill: 'pav4' },
      { d: 'M184 92 L218 94 L120 222 Z', fill: 'pav5' },
    ],
    girdle: 'M22 95.5 L56 92.5 L96 92.5 L144 92.5 L184 92.5 L218 95.5',
    edges: ['M56 92.5 L120 222 L144 92.5', 'M78 58 L120 222 L162 58'],
    star: [193, 52],
  },
  diamond: {
    outline: 'M70 24 L170 24 L218 94 L120 226 L22 94 Z',
    facets: [
      { d: 'M70 24 L100 24 L94 58 L72 58 Z', fill: 'topL' },
      { d: 'M100 24 L140 24 L146 58 L94 58 Z', fill: 'topM' },
      { d: 'M140 24 L170 24 L168 58 L146 58 Z', fill: 'topR' },
      { d: 'M70 24 L72 58 L56 94 L22 94 Z', fill: 'crownL' },
      { d: 'M170 24 L218 94 L184 94 L168 58 Z', fill: 'crownR' },
      { d: 'M72 58 L168 58 L184 94 L56 94 Z', fill: 'table' },
      { d: 'M22 94 L56 94 L120 226 Z', fill: 'pav1' },
      { d: 'M56 94 L96 94 L120 226 Z', fill: 'pav2' },
      { d: 'M96 94 L144 94 L120 226 Z', fill: 'pav3' },
      { d: 'M144 94 L184 94 L120 226 Z', fill: 'pav4' },
      { d: 'M184 94 L218 94 L120 226 Z', fill: 'pav5' },
    ],
    girdle: 'M22 94.5 L56 94.5 L96 94.5 L144 94.5 L184 94.5 L218 94.5',
    edges: ['M72 58 L120 226 L168 58', 'M56 94 L120 226 L184 94'],
    star: [197, 48],
  },
  crystal: {
    outline: 'M120 10 L176 46 L204 112 L166 220 L120 232 L74 220 L36 112 L64 46 Z',
    facets: [
      { d: 'M120 10 L64 46 L92 64 Z', fill: 'topL' },
      { d: 'M120 10 L92 64 L148 64 Z', fill: 'topM' },
      { d: 'M120 10 L176 46 L148 64 Z', fill: 'topR' },
      { d: 'M64 46 L70 106 L36 112 Z', fill: 'crownL' },
      { d: 'M176 46 L204 112 L170 106 Z', fill: 'crownR' },
      { d: 'M92 64 L148 64 L170 106 L70 106 Z', fill: 'table' },
      { d: 'M36 112 L70 106 L102 228 L74 220 Z', fill: 'pav1' },
      { d: 'M70 106 L120 106 L120 232 L102 228 Z', fill: 'pav2' },
      { d: 'M120 106 L170 106 L138 228 L120 232 Z', fill: 'pav3' },
      { d: 'M170 106 L204 112 L166 220 L138 228 Z', fill: 'pav4' },
    ],
    girdle: 'M36 112.5 L70 106.5 L170 106.5 L204 112.5',
    edges: ['M70 106 L120 232 L170 106', 'M92 64 L120 106 L148 64'],
    star: [178, 42],
  },
  prism: {
    outline: 'M120 14 L196 58 L196 162 L120 226 L44 162 L44 58 Z',
    facets: [
      { d: 'M44 58 L120 14 L120 72 L80 94 Z', fill: 'topL' },
      { d: 'M120 14 L196 58 L160 94 L120 72 Z', fill: 'topM' },
      { d: 'M44 162 L44 58 L80 94 L80 140 Z', fill: 'crownL' },
      { d: 'M196 58 L196 162 L160 140 L160 94 Z', fill: 'crownR' },
      { d: 'M44 162 L80 140 L120 164 L120 226 Z', fill: 'pav5' },
      { d: 'M196 162 L120 226 L120 164 L160 140 Z', fill: 'pav4' },
      { d: 'M120 72 L160 94 L160 140 L120 164 L80 140 L80 94 Z', fill: 'table' },
    ],
    girdle: 'M120 72 L160 94 L160 140 L120 164 L80 140 L80 94 Z',
    edges: ['M80 94 L120 226', 'M160 94 L120 226', 'M80 140 L120 164 L160 140'],
    star: [198, 56],
  },
};

/**
 * The AGgems gem.
 *
 * Drawn as a faceted brilliant-cut stone with individually graded gradients,
 * a clipped light sweep, a drifting caustic and a glass rim. Four silhouettes
 * are available (Classic, Diamond, Crystal, Prism); the chosen shape comes
 * from the shared settings store unless a `shape` prop overrides it.
 *
 * Motion is handled by CSS (see .gem rules in base.css):
 *  - `.gem__sheen` sweeps across every few seconds.
 *  - `.gem__caustic` drifts inside the pavilion.
 *  - `.gem__star` twinkles on the large hero mark.
 *  - `.gem__glint` slides across the facets on the Home hero when a phone
 *    tilts (see tilt.css); it is hidden everywhere else.
 * All three auto animations are disabled for `prefers-reduced-motion`.
 *
 * Gradient ids are namespaced per instance with useId(), because the same page
 * can show several gems at once.
 */
export function GemMark({
  size = 64,
  className = '',
  title,
  sparkle = false,
  shape: shapeProp,
}: GemMarkProps) {
  const settings = useSettings();
  const shape = shapeProp ?? settings.gemShape;
  const geometry = GEOMETRY[shape] ?? GEOMETRY.classic;
  const uid = `gem-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`;
  const url = (name: string) => `url(#${uid}-${name})`;

  return (
    <span
      className={`gem ${className}`}
      style={{ width: size, height: size }}
      data-shape={shape}
      role={title ? 'img' : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
    >
      <svg className="gem__svg" viewBox="0 0 240 240" fill="none" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <linearGradient id={`${uid}-topL`} x1="70" y1="26" x2="104" y2="56" gradientUnits="userSpaceOnUse">
            <stop stopColor="#8bffd6" />
            <stop offset="0.5" stopColor="#1fd495" />
            <stop offset="1" stopColor="#087254" />
          </linearGradient>
          <linearGradient id={`${uid}-topM`} x1="120" y1="22" x2="120" y2="58" gradientUnits="userSpaceOnUse">
            <stop stopColor="#d5ffef" />
            <stop offset="0.45" stopColor="#6ff2c2" />
            <stop offset="1" stopColor="#19b782" />
          </linearGradient>
          <linearGradient id={`${uid}-topR`} x1="150" y1="28" x2="178" y2="56" gradientUnits="userSpaceOnUse">
            <stop stopColor="#20c892" />
            <stop offset="1" stopColor="#07503c" />
          </linearGradient>
          <linearGradient id={`${uid}-crownL`} x1="64" y1="48" x2="72" y2="92" gradientUnits="userSpaceOnUse">
            <stop stopColor="#62f5c0" />
            <stop offset="0.55" stopColor="#13a877" />
            <stop offset="1" stopColor="#064c3a" />
          </linearGradient>
          <linearGradient id={`${uid}-crownR`} x1="188" y1="48" x2="170" y2="92" gradientUnits="userSpaceOnUse">
            <stop stopColor="#0a7659" />
            <stop offset="0.55" stopColor="#35dfa8" />
            <stop offset="1" stopColor="#0a8b65" />
          </linearGradient>
          <linearGradient id={`${uid}-table`} x1="92" y1="56" x2="152" y2="94" gradientUnits="userSpaceOnUse">
            <stop stopColor="#e8fff6" />
            <stop offset="0.22" stopColor="#a5ffe0" />
            <stop offset="0.52" stopColor="#45e5ae" />
            <stop offset="0.8" stopColor="#12ad7c" />
            <stop offset="1" stopColor="#0a7556" />
          </linearGradient>
          <linearGradient id={`${uid}-pav1`} x1="30" y1="98" x2="112" y2="206" gradientUnits="userSpaceOnUse">
            <stop stopColor="#14a978" />
            <stop offset="0.45" stopColor="#0a6c51" />
            <stop offset="1" stopColor="#03392c" />
          </linearGradient>
          <linearGradient id={`${uid}-pav2`} x1="64" y1="94" x2="120" y2="214" gradientUnits="userSpaceOnUse">
            <stop stopColor="#70f5c5" />
            <stop offset="0.35" stopColor="#22c391" />
            <stop offset="0.78" stopColor="#0a7054" />
            <stop offset="1" stopColor="#064533" />
          </linearGradient>
          <linearGradient id={`${uid}-pav3`} x1="120" y1="92" x2="120" y2="222" gradientUnits="userSpaceOnUse">
            <stop stopColor="#128f69" />
            <stop offset="0.5" stopColor="#075440" />
            <stop offset="1" stopColor="#052f25" />
          </linearGradient>
          <linearGradient id={`${uid}-pav4`} x1="162" y1="94" x2="120" y2="218" gradientUnits="userSpaceOnUse">
            <stop stopColor="#2ed3a0" />
            <stop offset="0.42" stopColor="#0b8662" />
            <stop offset="0.8" stopColor="#064432" />
            <stop offset="1" stopColor="#052f25" />
          </linearGradient>
          <linearGradient id={`${uid}-pav5`} x1="208" y1="98" x2="132" y2="206" gradientUnits="userSpaceOnUse">
            <stop stopColor="#0c7659" />
            <stop offset="0.5" stopColor="#064737" />
            <stop offset="1" stopColor="#02231c" />
          </linearGradient>
          <linearGradient id={`${uid}-rim`} x1="48" y1="40" x2="196" y2="204" gradientUnits="userSpaceOnUse">
            <stop stopColor="#f2fff9" stopOpacity="0.92" />
            <stop offset="0.38" stopColor="#9fffd8" stopOpacity="0.3" />
            <stop offset="0.7" stopColor="#27e3a3" stopOpacity="0.28" />
            <stop offset="1" stopColor="#d2ffec" stopOpacity="0.72" />
          </linearGradient>
          <linearGradient id={`${uid}-sheen`} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor="#ffffff" stopOpacity="0" />
            <stop offset="0.4" stopColor="#effff8" stopOpacity="0.08" />
            <stop offset="0.5" stopColor="#ffffff" stopOpacity="0.62" />
            <stop offset="0.6" stopColor="#c9ffe8" stopOpacity="0.08" />
            <stop offset="1" stopColor="#ffffff" stopOpacity="0" />
          </linearGradient>
          <radialGradient id={`${uid}-caustic`} cx="0.5" cy="0.5" r="0.5">
            <stop stopColor="#f4fff9" stopOpacity="0.72" />
            <stop offset="0.45" stopColor="#9dffdc" stopOpacity="0.26" />
            <stop offset="1" stopColor="#49efb5" stopOpacity="0" />
          </radialGradient>
          <radialGradient id={`${uid}-glint`} cx="0.5" cy="0.5" r="0.5">
            <stop stopColor="#ffffff" stopOpacity="0.95" />
            <stop offset="0.34" stopColor="#e6fff5" stopOpacity="0.56" />
            <stop offset="0.68" stopColor="#8fffd4" stopOpacity="0.18" />
            <stop offset="1" stopColor="#4af0b4" stopOpacity="0" />
          </radialGradient>
          <radialGradient id={`${uid}-shadow`} cx="0.5" cy="0.5" r="0.5">
            <stop stopColor="#2ff0ad" stopOpacity="0.55" />
            <stop offset="1" stopColor="#1ad495" stopOpacity="0" />
          </radialGradient>
          <linearGradient id={`${uid}-girdle`} x1="22" y1="94" x2="218" y2="94" gradientUnits="userSpaceOnUse">
            <stop stopColor="#baffdf" stopOpacity="0.2" />
            <stop offset="0.28" stopColor="#ffffff" stopOpacity="0.8" />
            <stop offset="0.62" stopColor="#9effd9" stopOpacity="0.44" />
            <stop offset="1" stopColor="#c8ffe7" stopOpacity="0.2" />
          </linearGradient>
          <clipPath id={`${uid}-clip`}>
            <path d={geometry.outline} />
          </clipPath>
          <filter id={`${uid}-blur`} x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation="11" />
          </filter>
          <filter id={`${uid}-starBlur`} x="-200%" y="-200%" width="500%" height="500%">
            <feGaussianBlur stdDeviation="2.2" />
          </filter>
        </defs>

        {/* Soft bloom under the stone */}
        <ellipse cx="120" cy="212" rx="72" ry="14" fill={url('shadow')} opacity="0.8" />

        {/* Facets. A single low-opacity stroke keeps edges crisp at every size. */}
        <g stroke="#eafff5" strokeOpacity="0.24" strokeWidth="0.75" strokeLinejoin="round">
          {geometry.facets.map((facet, index) => (
            <path key={index} d={facet.d} fill={url(facet.fill)} />
          ))}
        </g>

        {/* Girdle highlight: the thin bright belt where crown meets pavilion */}
        <path
          d={geometry.girdle}
          stroke={url('girdle')}
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {geometry.edges.map((edge, index) => (
          <path
            key={index}
            d={edge}
            stroke="#d8ffef"
            strokeOpacity={index === 0 ? '0.16' : '0.1'}
            strokeWidth="0.7"
          />
        ))}

        {/* Inner light, clipped to the outline */}
        <g clipPath={url('clip')}>
          <ellipse
            className="gem__caustic"
            cx="117"
            cy="142"
            rx="34"
            ry="52"
            fill={url('caustic')}
            filter={url('blur')}
          />
          <g className="gem__sheen">
            <rect x="-74" y="-30" width="52" height="300" fill={url('sheen')} transform="rotate(20 120 120)" />
          </g>
          <g className="gem__sheen gem__sheen--late">
            <rect x="-74" y="-30" width="22" height="300" fill={url('sheen')} transform="rotate(20 120 120)" />
          </g>
          {/* Device tilt glint. Hidden unless the Home hero enables it in tilt.css. */}
          <g className="gem__glint">
            <circle cx="120" cy="120" r="88" fill={url('glint')} />
          </g>
        </g>

        {/* Glass rim */}
        <path
          d={geometry.outline}
          stroke={url('rim')}
          strokeWidth="1.3"
          strokeLinejoin="round"
        />

        {sparkle && (
          <g transform={`translate(${geometry.star[0]} ${geometry.star[1]})`}>
            <g className="gem__star">
              <circle r="7" fill="#a8ffe0" opacity="0.45" filter={url('starBlur')} />
              <path d="M0 -9 C0.8 -2.6 2.6 -0.8 9 0 C2.6 0.8 0.8 2.6 0 9 C-0.8 2.6 -2.6 0.8 -9 0 C-2.6 -0.8 -0.8 -2.6 0 -9 Z" fill="#f6fffb" />
            </g>
          </g>
        )}
      </svg>
    </span>
  );
}
