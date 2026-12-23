import type { GlyphKind } from '../data/consoles';

interface ConsoleGlyphProps {
  kind: GlyphKind;
  className?: string;
  /** Rendered width and height in pixels. */
  size?: number;
}

/**
 * Small line drawings for each hardware family. They are deliberately simple:
 * a single stroke weight, one translucent fill, no gradients. That keeps 26 of
 * them crisp, tiny, and coherent inside glass cards.
 */
export function ConsoleGlyph({ kind, className = '', size = 34 }: ConsoleGlyphProps) {
  return (
    <svg
      className={`console-glyph ${className}`}
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {kind === 'home' && (
        <>
          <path d="M23 25V19a3 3 0 0 1 3-3h12a3 3 0 0 1 3 3v6" opacity="0.55" />
          <rect x="8" y="25" width="48" height="18" rx="5" fill="currentColor" fillOpacity="0.09" />
          <path d="M19 33h17" strokeWidth="2.6" />
          <circle cx="45.5" cy="33" r="2" fill="currentColor" stroke="none" />
          <path d="M15 43v4M49 43v4" opacity="0.45" />
        </>
      )}

      {kind === 'cartridge' && (
        <>
          <g transform="rotate(-5 32 32)">
            <rect x="18" y="10" width="28" height="44" rx="5" fill="currentColor" fillOpacity="0.09" />
            <rect x="23" y="16" width="18" height="17" rx="2" />
            <path d="M23 25h18" opacity="0.4" />
            <path d="M24 44h16M28 48h8" opacity="0.5" />
            <path d="M19 37h26" opacity="0.35" />
          </g>
        </>
      )}

      {kind === 'handheld' && (
        <>
          <rect x="20" y="6" width="24" height="52" rx="7" fill="currentColor" fillOpacity="0.09" />
          <rect x="25.5" y="12" width="13" height="13" rx="2" fill="currentColor" fillOpacity="0.22" />
          <path d="M28 32.5h6M31 29.5v6" strokeWidth="2.2" />
          <circle cx="39" cy="31" r="2.2" fill="currentColor" stroke="none" />
          <circle cx="37.5" cy="37" r="2.2" fill="currentColor" stroke="none" />
          <path d="M27 49h10M28.5 52h7" opacity="0.5" />
        </>
      )}

      {kind === 'wide' && (
        <>
          <rect x="4" y="19" width="56" height="27" rx="12" fill="currentColor" fillOpacity="0.09" />
          <rect x="19" y="23.5" width="26" height="18" rx="3" fill="currentColor" fillOpacity="0.22" />
          <path d="M11 30h6M14 27v6" strokeWidth="2.2" />
          <circle cx="50.5" cy="29" r="2.2" fill="currentColor" stroke="none" />
          <circle cx="53" cy="34.5" r="2.2" fill="currentColor" stroke="none" />
          <path d="M45 37.5h7" opacity="0.5" />
        </>
      )}

      {kind === 'flip' && (
        <>
          <rect x="18" y="5" width="28" height="24" rx="4" fill="currentColor" fillOpacity="0.09" />
          <rect x="18" y="35" width="28" height="24" rx="4" fill="currentColor" fillOpacity="0.09" />
          <rect x="23" y="9.5" width="18" height="14" rx="2" fill="currentColor" fillOpacity="0.2" />
          <path d="M24 43h16M24 48h11" opacity="0.5" />
          <path d="M29 32h6" strokeWidth="2.6" />
          <circle cx="41" cy="29.5" r="1" fill="currentColor" stroke="none" opacity="0.6" />
        </>
      )}

      {kind === 'disc' && (
        <>
          <circle cx="31" cy="33" r="21" fill="currentColor" fillOpacity="0.08" />
          <circle cx="31" cy="33" r="4.2" />
          <path d="M17 24a17 17 0 0 1 11-8" opacity="0.65" />
          <path d="M44 42a17 17 0 0 1-9 7" opacity="0.65" />
          <path d="M23 50h24" strokeWidth="2.4" opacity="0.55" />
        </>
      )}

      {kind === 'arcade' && (
        <>
          <rect x="10" y="42" width="44" height="10" rx="4.5" fill="currentColor" fillOpacity="0.09" />
          <path d="M27 42V24" strokeWidth="2.5" />
          <circle cx="27" cy="20" r="5.5" fill="currentColor" fillOpacity="0.22" />
          <circle cx="43" cy="34" r="3.2" fill="currentColor" stroke="none" />
          <circle cx="50" cy="36" r="3.2" fill="currentColor" stroke="none" />
          <path d="M12 26h5M14.5 23.5v5" opacity="0.55" />
        </>
      )}

      {kind === 'computer' && (
        <>
          <rect x="9" y="10" width="46" height="30" rx="4.5" fill="currentColor" fillOpacity="0.09" />
          <rect x="15" y="16" width="34" height="18" rx="2" fill="currentColor" fillOpacity="0.18" />
          <path d="M20 22l4 3-4 3M27 28h6" strokeWidth="1.7" />
          <path d="M29 44v5M41 44v5" opacity="0.5" />
          <rect x="15" y="51" width="34" height="6" rx="2.5" fill="currentColor" fillOpacity="0.09" />
          <path d="M22 54h12M38 54h3" opacity="0.5" />
        </>
      )}
    </svg>
  );
}
