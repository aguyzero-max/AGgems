import { useId } from 'react';

interface GemMarkProps {
  /** Rendered width and height in pixels. The SVG is square. */
  size?: number;
  className?: string;
  /** Adds a title for screen readers. Omit when the gem is decorative. */
  title?: string;
  /** Show a single small star glint. Used on the hero gem only. */
  sparkle?: boolean;
}

/**
 * The AGgems gem.
 *
 * It is drawn as a real brilliant-cut silhouette with eleven individually
 * graded facets, not a flat icon. Each facet has its own gradient so the gem
 * keeps a readable 3D form even when scaled down to 24px in the header.
 *
 * Motion is handled by CSS (see .gem rules in index.css):
 *  - `.gem__sheen` is a white/emerald gradient bar clipped to the gem outline.
 *    It sweeps across every few seconds, like light catching a real stone.
 *  - `.gem__caustic` is a soft blur inside the pavilion and drifts slowly.
 *  - `.gem__star` twinkles on the large hero mark.
 * All three are disabled for `prefers-reduced-motion`.
 *
 * Gradient ids are namespaced per instance with useId(), because the same page
 * can show several gems at once.
 */
export function GemMark({ size = 64, className = '', title, sparkle = false }: GemMarkProps) {
  const uid = `gem-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`;
  const url = (name: string) => `url(#${uid}-${name})`;

  return (
    <span
      className={`gem ${className}`}
      style={{ width: size, height: size }}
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
            <path d="M120 22 L182 46 L218 94 L218 97 L120 222 L22 97 L22 94 L58 46 Z" />
          </clipPath>
          <filter id={`${uid}-blur`} x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation="11" />
          </filter>
          <filter id={`${uid}-starBlur`} x="-200%" y="-200%" width="500%" height="500%">
            <feGaussianBlur stdDeviation="2.2" />
          </filter>
        </defs>

        {/* Soft bloom under the stone */}
        <ellipse cx="120" cy="208" rx="72" ry="14" fill={url('shadow')} opacity="0.8" />

        {/* Facets. A single low-opacity stroke keeps edges crisp at every size. */}
        <g stroke="#eafff5" strokeOpacity="0.24" strokeWidth="0.75" strokeLinejoin="round">
          <path d="M120 22 L58 46 L78 58 Z" fill={url('topL')} />
          <path d="M120 22 L78 58 L162 58 Z" fill={url('topM')} />
          <path d="M120 22 L162 58 L182 46 Z" fill={url('topR')} />
          <path d="M58 46 L78 58 L56 92 Z" fill={url('crownL')} />
          <path d="M182 46 L162 58 L184 92 Z" fill={url('crownR')} />
          <path d="M78 58 L162 58 L184 92 L56 92 Z" fill={url('table')} />
          <path d="M22 94 L56 92 L120 222 Z" fill={url('pav1')} />
          <path d="M56 92 L96 92 L120 222 Z" fill={url('pav2')} />
          <path d="M96 92 L144 92 L120 222 Z" fill={url('pav3')} />
          <path d="M144 92 L184 92 L120 222 Z" fill={url('pav4')} />
          <path d="M184 92 L218 94 L120 222 Z" fill={url('pav5')} />
        </g>

        {/* Girdle highlight: the thin bright belt where crown meets pavilion */}
        <path
          d="M22 95.5 L56 92.5 L96 92.5 L144 92.5 L184 92.5 L218 95.5"
          stroke={url('girdle')}
          strokeWidth="1.5"
          strokeLinecap="round"
        />
        <path d="M56 92.5 L120 222 L144 92.5" stroke="#d8ffef" strokeOpacity="0.16" strokeWidth="0.7" />
        <path d="M78 58 L120 222 L162 58" stroke="#d8ffef" strokeOpacity="0.1" strokeWidth="0.7" />

        {/* Inner light, clipped to the outline */}
        <g clipPath={url(`clip`)}>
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
        </g>

        {/* Glass rim */}
        <path
          d="M120 22 L182 46 L218 94 L218 97 L120 222 L22 97 L22 94 L58 46 Z"
          stroke={url('rim')}
          strokeWidth="1.3"
          strokeLinejoin="round"
        />

        {sparkle && (
          <g transform="translate(193 52)">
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
