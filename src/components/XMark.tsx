import { useId } from 'react';

interface XMarkProps {
  size?: number;
  className?: string;
}

/**
 * The "X" in AGgems X, drawn as two beveled glass cuts that cross at a tiny
 * point of light. It replaces the old raster x.png and stays sharp at any size.
 */
export function XMark({ size = 20, className = '' }: XMarkProps) {
  const uid = `xmark-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`;
  return (
    <span className={`xmark ${className}`} style={{ width: size, height: size }} aria-hidden="true">
      <svg viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <linearGradient id={`${uid}-a`} x1="10" y1="8" x2="54" y2="56" gradientUnits="userSpaceOnUse">
            <stop stopColor="#f4fff9" />
            <stop offset="0.32" stopColor="#a9ffe0" />
            <stop offset="0.68" stopColor="#38dfa8" />
            <stop offset="1" stopColor="#0b8a63" />
          </linearGradient>
          <linearGradient id={`${uid}-b`} x1="54" y1="8" x2="10" y2="56" gradientUnits="userSpaceOnUse">
            <stop stopColor="#d9fff0" />
            <stop offset="0.3" stopColor="#63efbf" />
            <stop offset="0.7" stopColor="#17a97c" />
            <stop offset="1" stopColor="#07654b" />
          </linearGradient>
          <radialGradient id={`${uid}-glint`} cx="0.5" cy="0.5" r="0.5">
            <stop stopColor="#ffffff" />
            <stop offset="0.4" stopColor="#c8ffea" stopOpacity="0.7" />
            <stop offset="1" stopColor="#8fffd4" stopOpacity="0" />
          </radialGradient>
        </defs>
        <path d="M12 9 L52 55" stroke={`url(#${uid}-a)`} strokeWidth="10" strokeLinecap="round" />
        <path d="M52 9 L12 55" stroke={`url(#${uid}-b)`} strokeWidth="10" strokeLinecap="round" />
        {/* Bevel highlights */}
        <path d="M9.5 11 L49.5 55" stroke="#ffffff" strokeOpacity="0.62" strokeWidth="1.6" strokeLinecap="round" />
        <path d="M54.5 11 L14.5 55" stroke="#ecfff7" strokeOpacity="0.44" strokeWidth="1.4" strokeLinecap="round" />
        <path d="M15 7.5 L54 50" stroke="#063d2f" strokeOpacity="0.35" strokeWidth="1.2" strokeLinecap="round" />
        <circle cx="32" cy="32" r="6.5" fill={`url(#${uid}-glint)`} />
        <circle cx="32" cy="32" r="1.7" fill="#ffffff" />
      </svg>
    </span>
  );
}
