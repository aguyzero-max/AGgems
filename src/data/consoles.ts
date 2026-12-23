/**
 * Console catalogue.
 *
 * `core` is the exact EmulatorJS system identifier (EJS_core). Keep this list
 * in sync with https://emulatorjs.org/docs/systems when updating the EmulatorJS
 * CDN version. `glyph` picks one of the small hardware drawings in
 * ConsoleGlyph.tsx, and `family` drives filtering + accent colours.
 */
export type FamilyId = 'nintendo' | 'sega' | 'sony' | 'atari' | 'other';
export type InfoGroupId = 'nintendo' | 'sega' | 'atari' | 'other';
export type GlyphKind = 'home' | 'handheld' | 'wide' | 'flip' | 'disc' | 'arcade' | 'computer' | 'cartridge';

export interface GameConsole {
  id: string;
  /** Short name used on cards and chips. */
  name: string;
  /** Full hardware name for headings and the info list. */
  fullName: string;
  core: string;
  family: FamilyId;
  /** Family shown under "Supported consoles" on More Info. Sony lives under Other, as on the original site. */
  infoGroup: InfoGroupId;
  extensions: string[];
  blurb: string;
  glyph: GlyphKind;
  /** BIOS file can be supplied before launch. */
  bios?: boolean;
  /** Core needs SharedArrayBuffer / cross-origin isolation. */
  threads?: boolean;
  /** Core is usable but still being improved. */
  experimental?: boolean;
  /** Quiet one-line note shown in the info list and drop dialog. */
  note?: string;
}

export interface Family {
  id: FamilyId;
  name: string;
  shortName: string;
  blurb: string;
  accent: string;
  accentSoft: string;
}

export const FAMILIES: Family[] = [
  {
    id: 'nintendo',
    name: 'Nintendo',
    shortName: 'Nintendo',
    blurb: 'From the living-room NES to the dual screens of the DS.',
    accent: '#68f5c2',
    accentSoft: 'rgba(104, 245, 194, 0.16)',
  },
  {
    id: 'sega',
    name: 'Sega',
    shortName: 'Sega',
    blurb: 'Blast processing, add-ons, and a few brilliant misfits.',
    accent: '#72d8f4',
    accentSoft: 'rgba(114, 216, 244, 0.16)',
  },
  {
    id: 'sony',
    name: 'PlayStation',
    shortName: 'PlayStation',
    blurb: 'The disc era, from the living room to your pocket.',
    accent: '#8fb7ff',
    accentSoft: 'rgba(143, 183, 255, 0.16)',
  },
  {
    id: 'atari',
    name: 'Atari',
    shortName: 'Atari',
    blurb: 'Where the cartridge, the joystick, and the console war began.',
    accent: '#f1c879',
    accentSoft: 'rgba(241, 200, 121, 0.16)',
  },
  {
    id: 'other',
    name: 'Other',
    shortName: 'Other',
    blurb: 'Arcades, home computers, and a few curious handhelds.',
    accent: '#c1adff',
    accentSoft: 'rgba(193, 173, 255, 0.16)',
  },
];

export const CONSOLES: GameConsole[] = [
  // ── Nintendo ───────────────────────────────────────────────────────────────
  {
    id: 'nes',
    name: 'NES',
    fullName: 'Nintendo Entertainment System',
    core: 'nes',
    family: 'nintendo',
    infoGroup: 'nintendo',
    extensions: ['nes', 'fds', 'unif', 'unf'],
    blurb: 'The 8-bit box that saved the living room.',
    glyph: 'home',
  },
  {
    id: 'snes',
    name: 'SNES',
    fullName: 'Super Nintendo Entertainment System',
    core: 'snes',
    family: 'nintendo',
    infoGroup: 'nintendo',
    extensions: ['smc', 'sfc', 'fig', 'gd3', 'gd7', 'bsx', 'swc'],
    blurb: 'Mode 7, rich sound, and a golden age of RPGs.',
    glyph: 'home',
  },
  {
    id: 'n64',
    name: 'N64',
    fullName: 'Nintendo 64',
    core: 'n64',
    family: 'nintendo',
    infoGroup: 'nintendo',
    extensions: ['z64', 'n64', 'v64'],
    blurb: 'Analog sticks, four ports, and big 3D worlds.',
    glyph: 'home',
  },
  {
    id: 'gb',
    name: 'Game Boy',
    fullName: 'Game Boy / Game Boy Color',
    core: 'gb',
    family: 'nintendo',
    infoGroup: 'nintendo',
    extensions: ['gb', 'gbc'],
    blurb: 'Pocket-sized adventures in four shades of green.',
    glyph: 'handheld',
  },
  {
    id: 'gba',
    name: 'GBA',
    fullName: 'Game Boy Advance',
    core: 'gba',
    family: 'nintendo',
    infoGroup: 'nintendo',
    extensions: ['gba'],
    blurb: 'A 32-bit handheld with a screen worth squinting at.',
    glyph: 'wide',
  },
  {
    id: 'nds',
    name: 'Nintendo DS',
    fullName: 'Nintendo Dual Screen',
    core: 'nds',
    family: 'nintendo',
    infoGroup: 'nintendo',
    extensions: ['nds'],
    blurb: 'Two screens, a stylus, and a microphone.',
    glyph: 'flip',
  },
  {
    id: 'vb',
    name: 'Virtual Boy',
    fullName: 'Virtual Boy',
    core: 'vb',
    family: 'nintendo',
    infoGroup: 'nintendo',
    extensions: ['vb', 'vboy'],
    blurb: 'Red-on-black stereo 3D. Strange, and fondly remembered.',
    glyph: 'handheld',
  },

  // ── Sega ───────────────────────────────────────────────────────────────────
  {
    id: 'genesis',
    name: 'Genesis',
    fullName: 'Mega Drive / Genesis',
    core: 'segaMD',
    family: 'sega',
    infoGroup: 'sega',
    extensions: ['md', 'bin', 'gen', 'smd'],
    blurb: 'Blast processing and a very confident marketing team.',
    glyph: 'home',
  },
  {
    id: 'mastersystem',
    name: 'Master System',
    fullName: 'Sega Master System',
    core: 'segaMS',
    family: 'sega',
    infoGroup: 'sega',
    extensions: ['sms'],
    blurb: 'The 8-bit Sega that did rather well outside the US.',
    glyph: 'home',
  },
  {
    id: 'gamegear',
    name: 'Game Gear',
    fullName: 'Sega Game Gear',
    core: 'segaGG',
    family: 'sega',
    infoGroup: 'sega',
    extensions: ['gg'],
    blurb: 'A colour handheld with a hearty appetite for batteries.',
    glyph: 'wide',
  },
  {
    id: 'segacd',
    name: 'Sega CD',
    fullName: 'Sega CD / Mega-CD',
    core: 'segaCD',
    family: 'sega',
    infoGroup: 'sega',
    extensions: ['iso', 'cue', 'chd'],
    blurb: 'FMV, CD soundtracks, and a bold expansion port.',
    glyph: 'disc',
    bios: true,
    experimental: true,
    note: 'BIOS may be needed. Some disc images are still hit-and-miss.',
  },
  {
    id: 'sega32x',
    name: 'Sega 32X',
    fullName: 'Sega 32X',
    core: 'sega32x',
    family: 'sega',
    infoGroup: 'sega',
    extensions: ['32x'],
    blurb: 'A mushroom-shaped add-on with a few real gems.',
    glyph: 'cartridge',
  },
  {
    id: 'saturn',
    name: 'Sega Saturn',
    fullName: 'Sega Saturn',
    core: 'segaSaturn',
    family: 'sega',
    infoGroup: 'sega',
    extensions: ['iso', 'cue', 'chd'],
    blurb: 'A 2D and 3D powerhouse with a cult following.',
    glyph: 'disc',
    bios: true,
    note: 'BIOS may be needed. Performance varies by game.',
  },

  // ── Sony ───────────────────────────────────────────────────────────────────
  {
    id: 'psx',
    name: 'PlayStation',
    fullName: 'Sony PlayStation',
    core: 'psx',
    family: 'sony',
    infoGroup: 'other',
    extensions: ['iso', 'bin', 'cue', 'chd', 'pbp'],
    blurb: 'Polygons, CD audio, and a generation of classics.',
    glyph: 'disc',
    bios: true,
    note: 'A PlayStation BIOS file may be needed for some games.',
  },
  {
    id: 'psp',
    name: 'PSP',
    fullName: 'PlayStation Portable',
    core: 'psp',
    family: 'sony',
    infoGroup: 'other',
    extensions: ['iso', 'cso', 'pbp'],
    blurb: 'Console-scale games on a wide, glossy screen.',
    glyph: 'wide',
    threads: true,
    experimental: true,
    note: 'Needs SharedArrayBuffer (threads). Desktop Chrome, Edge or Firefox work best.',
  },

  // ── Atari ──────────────────────────────────────────────────────────────────
  {
    id: 'atari2600',
    name: 'Atari 2600',
    fullName: 'Atari 2600',
    core: 'atari2600',
    family: 'atari',
    infoGroup: 'atari',
    extensions: ['a26', 'bin'],
    blurb: 'The wood-panelled console that started the cartridge era.',
    glyph: 'home',
  },
  {
    id: 'atari5200',
    name: 'Atari 5200',
    fullName: 'Atari 5200 SuperSystem',
    core: 'atari5200',
    family: 'atari',
    infoGroup: 'atari',
    extensions: ['a52', 'bin', 'rom'],
    blurb: 'A big, bold follow-up with an analog joystick.',
    glyph: 'home',
  },
  {
    id: 'atari7800',
    name: 'Atari 7800',
    fullName: 'Atari 7800 ProSystem',
    core: 'atari7800',
    family: 'atari',
    infoGroup: 'atari',
    extensions: ['a78', 'bin'],
    blurb: 'Backward-compatible, arcade-leaning, and short-lived.',
    glyph: 'home',
  },
  {
    id: 'lynx',
    name: 'Atari Lynx',
    fullName: 'Atari Lynx',
    core: 'lynx',
    family: 'atari',
    infoGroup: 'atari',
    extensions: ['lnx'],
    blurb: 'The first colour handheld, with a proper wide screen.',
    glyph: 'wide',
  },
  {
    id: 'jaguar',
    name: 'Atari Jaguar',
    fullName: 'Atari Jaguar',
    core: 'jaguar',
    family: 'atari',
    infoGroup: 'atari',
    extensions: ['j64', 'jag'],
    blurb: 'A 64-bit claim, a bold controller, and a small library.',
    glyph: 'home',
    experimental: true,
    note: 'Compatibility is still improving.',
  },

  // ── Other ──────────────────────────────────────────────────────────────────
  {
    id: '3do',
    name: '3DO',
    fullName: '3DO Interactive Multiplayer',
    core: '3do',
    family: 'other',
    infoGroup: 'other',
    extensions: ['iso', 'cue', 'chd'],
    blurb: 'A licensed console vision with CD-ROM ambitions.',
    glyph: 'disc',
    bios: true,
    experimental: true,
    note: 'BIOS may be needed. Some games still have graphical issues.',
  },
  {
    id: 'ngp',
    name: 'Neo Geo Pocket',
    fullName: 'Neo Geo Pocket / Color',
    core: 'ngp',
    family: 'other',
    infoGroup: 'other',
    extensions: ['ngp', 'ngc'],
    blurb: 'A tiny handheld with a legendary clicky stick.',
    glyph: 'handheld',
  },
  {
    id: 'arcade',
    name: 'Arcade',
    fullName: 'MAME 2003',
    core: 'mame2003',
    family: 'other',
    infoGroup: 'other',
    extensions: ['zip'],
    blurb: 'Coin-op classics, one MAME 2003 ROM set at a time.',
    glyph: 'arcade',
    experimental: true,
    note: 'Use a MAME 2003 ROM set. Not every title is compatible.',
  },
  {
    id: 'dos',
    name: 'MS-DOS',
    fullName: 'MS-DOS',
    core: 'dos',
    family: 'other',
    infoGroup: 'other',
    extensions: ['zip', 'jsdos', 'exe', 'com'],
    blurb: 'Boot disks, beige boxes, and a lot of keyboard.',
    glyph: 'computer',
    note: 'ZIP archives with a .bat or .conf file launch most smoothly.',
  },
  {
    id: 'pce',
    name: 'TurboGrafx-16',
    fullName: 'PC Engine / TurboGrafx-16',
    core: 'pce',
    family: 'other',
    infoGroup: 'other',
    extensions: ['pce', 'sgx'],
    blurb: 'A compact 16-bit star with a huge Japanese library.',
    glyph: 'cartridge',
  },
  {
    id: 'ws',
    name: 'WonderSwan',
    fullName: 'WonderSwan / Color',
    core: 'ws',
    family: 'other',
    infoGroup: 'other',
    extensions: ['ws', 'wsc'],
    blurb: 'A slim handheld built for long battery life.',
    glyph: 'handheld',
  },
];

export const FAMILY_MAP: Record<FamilyId, Family> = Object.fromEntries(
  FAMILIES.map((family) => [family.id, family]),
) as Record<FamilyId, Family>;

export const INFO_GROUPS: Array<{
  id: InfoGroupId;
  index: string;
  name: string;
  blurb: string;
  accent: string;
}> = [
  {
    id: 'nintendo',
    index: '01',
    name: 'Nintendo',
    blurb: 'Living-room icons and the handhelds that went everywhere with us.',
    accent: '#68f5c2',
  },
  {
    id: 'sega',
    index: '02',
    name: 'Sega',
    blurb: 'Blast processing, add-ons, and a few brilliant misfits.',
    accent: '#72d8f4',
  },
  {
    id: 'atari',
    index: '03',
    name: 'Atari',
    blurb: 'The wood-panelled origin of the console as we know it.',
    accent: '#f1c879',
  },
  {
    id: 'other',
    index: '04',
    name: 'Other',
    blurb: 'PlayStation, PSP, MS-DOS, arcades, and the rest of the long tail.',
    accent: '#c1adff',
  },
];

export const consolesForInfoGroup = (group: InfoGroupId) =>
  CONSOLES.filter((console) => console.infoGroup === group);

/** Search matches name, full name, extensions and family. */
export function searchConsoles(query: string): GameConsole[] {
  const q = query.trim().toLowerCase();
  if (!q) return CONSOLES;
  const tokens = q.split(/\s+/);
  return CONSOLES.filter((console) => {
    const haystack = [
      console.name,
      console.fullName,
      console.family,
      console.blurb,
      console.extensions.join(' '),
      `.${console.extensions[0]}`,
    ]
      .join(' ')
      .toLowerCase();
    return tokens.every((token) => haystack.includes(token));
  });
}

/** File extension without the dot, lower-cased. */
export function extensionOf(filename: string): string {
  const dot = filename.lastIndexOf('.');
  return dot === -1 ? '' : filename.slice(dot + 1).toLowerCase();
}

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB'];
  const exponent = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
  const value = bytes / 1024 ** exponent;
  return `${value >= 100 || exponent === 0 ? value.toFixed(0) : value.toFixed(1)} ${units[exponent]}`;
}
