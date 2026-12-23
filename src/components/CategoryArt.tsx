import { useId } from 'react';
import type { InfoGroupId } from '../data/consoles';

interface CategoryArtProps {
  group: InfoGroupId;
  className?: string;
}

/**
 * Holographic hardware sketches for the More Info accordion. They sit behind
 * each group's header and only "switch on" when the card is hovered, focused,
 * or open. Pure vector line art keeps the effect sharp on every display and
 * costs almost nothing to render.
 */
export function CategoryArt({ group, className = '' }: CategoryArtProps) {
  const uid = `holo-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`;
  const stroke = `url(#${uid}-stroke)`;
  const fill = `url(#${uid}-fill)`;

  return (
    <div className={`holo ${className}`} aria-hidden="true">
      <svg viewBox="0 0 440 240" fill="none" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <linearGradient id={`${uid}-stroke`} x1="40" y1="30" x2="400" y2="220" gradientUnits="userSpaceOnUse">
            <stop stopColor="#f2fff9" stopOpacity="0.9" />
            <stop offset="0.35" stopColor="#8fffd4" stopOpacity="0.75" />
            <stop offset="0.7" stopColor="#37dcaa" stopOpacity="0.5" />
            <stop offset="1" stopColor="#b9ffe4" stopOpacity="0.2" />
          </linearGradient>
          <linearGradient id={`${uid}-fill`} x1="40" y1="30" x2="400" y2="220" gradientUnits="userSpaceOnUse">
            <stop stopColor="#b6ffe0" stopOpacity="0.24" />
            <stop offset="1" stopColor="#1cc592" stopOpacity="0.04" />
          </linearGradient>
          <radialGradient id={`${uid}-glow`} cx="0.5" cy="0.5" r="0.5">
            <stop stopColor="#6ff5c6" stopOpacity="0.35" />
            <stop offset="1" stopColor="#6ff5c6" stopOpacity="0" />
          </radialGradient>
        </defs>

        <ellipse cx="250" cy="128" rx="200" ry="112" fill={`url(#${uid}-glow)`} />

        {group === 'nintendo' && (
          <g stroke={stroke} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            {/* Home console with cartridge */}
            <rect x="78" y="124" width="176" height="65" rx="13" fill={fill} />
            <path d="M116 123v-22a7 7 0 0 1 7-7h46a7 7 0 0 1 7 7v22" fill={fill} />
            <path d="M130 102h32M126 148h62" strokeWidth="3" opacity="0.8" />
            <circle cx="214" cy="148" r="5" fill={fill} />
            <path d="M100 189v10M232 189v10" opacity="0.5" />
            {/* Controller */}
            <rect x="258" y="136" width="112" height="48" rx="20" fill={fill} />
            <path d="M276 160h22M287 149v22" strokeWidth="3" />
            <circle cx="334" cy="154" r="6" fill={fill} />
            <circle cx="350" cy="166" r="6" fill={fill} />
            <path d="M292 196c10 14 24 20 42 20s32-6 42-20" opacity="0.4" />
            {/* Floating pixels */}
            <path d="M62 78h10v10H62zM388 96h8v8h-8zM348 66h6v6h-6z" fill={fill} opacity="0.65" />
          </g>
        )}

        {group === 'sega' && (
          <g stroke={stroke} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            {/* Angular console with cartridge and vents */}
            <path d="M62 132l18-28h196l22 28-12 52H76z" fill={fill} />
            <path d="M112 104V76h62v28" fill={fill} />
            <path d="M86 152h176M92 163h56M222 163h28" strokeWidth="3" opacity="0.7" />
            <circle cx="256" cy="168" r="4.5" fill={fill} />
            {/* Round controller */}
            <ellipse cx="334" cy="160" rx="48" ry="38" fill={fill} />
            <path d="M310 160h22M321 149v22" strokeWidth="3" />
            <circle cx="354" cy="150" r="5" fill={fill} />
            <circle cx="366" cy="164" r="5" fill={fill} />
            <path d="M312 184c12 10 34 10 46 0" opacity="0.45" />
            {/* Speed lines */}
            <path d="M40 90h44M28 104h34M372 72h42M382 86h26" opacity="0.45" />
          </g>
        )}

        {group === 'atari' && (
          <g stroke={stroke} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            {/* Ribbed console with wood-panel band */}
            <path d="M72 132h184l20 24-10 38H64l-10-38z" fill={fill} />
            <path d="M58 156h214" strokeWidth="6" opacity="0.75" />
            <path d="M100 114h128l14 18H86z" fill={fill} />
            <path d="M108 122h112M98 174h28M102 184h38" opacity="0.5" />
            <circle cx="244" cy="177" r="4" fill={fill} />
            {/* Joystick */}
            <rect x="308" y="168" width="70" height="38" rx="10" fill={fill} />
            <path d="M343 168v-66" strokeWidth="3.5" />
            <circle cx="343" cy="96" r="10" fill={fill} />
            <circle cx="361" cy="186" r="7" />
            <path d="M50 82h30v8H50zM394 88h18v8h-18zM386 60h8v8h-8z" fill={fill} opacity="0.55" />
          </g>
        )}

        {group === 'other' && (
          <g stroke={stroke} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            {/* Disc console + disc */}
            <path d="M66 140h166l16 22-10 36H62l-10-36z" fill={fill} />
            <circle cx="150" cy="168" r="15" fill={fill} />
            <path d="M92 168h18M204 168h16" opacity="0.55" />
            <circle cx="308" cy="112" r="56" fill={fill} />
            <circle cx="308" cy="112" r="12" />
            <path d="M268 82a48 48 0 0 1 32-17M346 146a48 48 0 0 1-22 18" opacity="0.6" />
            {/* Handheld screen */}
            <rect x="274" y="172" width="140" height="48" rx="20" fill={fill} />
            <rect x="312" y="180" width="64" height="32" rx="5" fill={fill} />
            <path d="M292 192h9M296.5 187.5v9" strokeWidth="2.4" />
            <circle cx="394" cy="190" r="4" fill={fill} />
            <circle cx="402" cy="200" r="4" fill={fill} />
          </g>
        )}
      </svg>
      <span className="holo__scan" />
    </div>
  );
}
