/**
 * BIOS library catalogue.
 *
 * Only consoles that genuinely need a BIOS in EmulatorJS are listed. Each
 * region maps to the exact file name the core looks for, so a visitor can
 * upload a dump with any name and AGgems writes it under the right one.
 * Region labels are for the visitor; the file name is for the core.
 */
export type BiosRegionId = 'usa' | 'japan' | 'europe' | 'other';

export interface BiosRegionDef {
  id: BiosRegionId;
  label: string;
  /** File name the EmulatorJS core expects inside its virtual file system. */
  canonicalFile: string;
  hint: string;
}

export interface BiosConsoleDef {
  consoleId: string;
  note: string;
  regions: BiosRegionDef[];
}

export const BIOS_CONSOLES: BiosConsoleDef[] = [
  {
    consoleId: 'segacd',
    note: 'Sega CD / Mega-CD needs a region BIOS. Genesis Plus GX looks for a different file name for each region.',
    regions: [
      {
        id: 'usa',
        label: 'USA',
        canonicalFile: 'bios_CD_U.bin',
        hint: 'Sega CD model 1 or 2 BIOS, North America.',
      },
      {
        id: 'japan',
        label: 'Japan',
        canonicalFile: 'bios_CD_J.bin',
        hint: 'Mega-CD BIOS, Japan.',
      },
      {
        id: 'europe',
        label: 'Europe',
        canonicalFile: 'bios_CD_E.bin',
        hint: 'Mega-CD BIOS, Europe.',
      },
    ],
  },
  {
    consoleId: 'psx',
    note: 'PlayStation uses region BIOS files. PCSX-ReARMed prefers the matching region and falls back to HLE without one.',
    regions: [
      {
        id: 'usa',
        label: 'USA',
        canonicalFile: 'scph5501.bin',
        hint: 'North America BIOS, version 3.0 (scph5501).',
      },
      {
        id: 'japan',
        label: 'Japan',
        canonicalFile: 'scph5500.bin',
        hint: 'Japan BIOS, version 3.0 (scph5500).',
      },
      {
        id: 'europe',
        label: 'Europe',
        canonicalFile: 'scph5502.bin',
        hint: 'Europe BIOS, version 3.0 (scph5502).',
      },
    ],
  },
  {
    consoleId: 'saturn',
    note: 'Yabause, the EmulatorJS Saturn core, loads one file called saturn_bios.bin. Store each region you own and switch per game.',
    regions: [
      {
        id: 'usa',
        label: 'USA',
        canonicalFile: 'saturn_bios.bin',
        hint: 'North America Saturn BIOS.',
      },
      {
        id: 'japan',
        label: 'Japan',
        canonicalFile: 'saturn_bios.bin',
        hint: 'Japan Saturn BIOS.',
      },
      {
        id: 'europe',
        label: 'Europe',
        canonicalFile: 'saturn_bios.bin',
        hint: 'Europe Saturn BIOS.',
      },
      {
        id: 'other',
        label: 'Other',
        canonicalFile: 'saturn_bios.bin',
        hint: 'Any other valid Saturn BIOS dump.',
      },
    ],
  },
  {
    consoleId: '3do',
    note: '3DO has no region lock. Opera reads the matching Panasonic / Goldstar BIOS name; any valid 3DO BIOS can be used.',
    regions: [
      {
        id: 'usa',
        label: 'USA',
        canonicalFile: 'panafz10.bin',
        hint: 'Panasonic FZ-10, North America.',
      },
      {
        id: 'japan',
        label: 'Japan',
        canonicalFile: 'panafz1j.bin',
        hint: 'Panasonic FZ-1J, Japan.',
      },
      {
        id: 'europe',
        label: 'Europe',
        canonicalFile: 'panafz10e-anvil.bin',
        hint: 'Panasonic FZ-10-E Anvil, Europe.',
      },
      {
        id: 'other',
        label: 'Other',
        canonicalFile: 'panafz1.bin',
        hint: 'Panasonic FZ-1 or another valid 3DO BIOS.',
      },
    ],
  },
];

export const BIOS_TARGET_BY_CONSOLE: Record<string, BiosConsoleDef> = Object.fromEntries(
  BIOS_CONSOLES.map((item) => [item.consoleId, item]),
);

export const BIOS_REGION_LABEL: Record<BiosRegionId, string> = {
  usa: 'USA',
  japan: 'Japan',
  europe: 'Europe',
  other: 'Other',
};

export function biosTargetFor(consoleId: string): BiosConsoleDef | null {
  return BIOS_TARGET_BY_CONSOLE[consoleId] ?? null;
}

export function biosRegionDef(consoleId: string, region: BiosRegionId): BiosRegionDef | null {
  return BIOS_TARGET_BY_CONSOLE[consoleId]?.regions.find((item) => item.id === region) ?? null;
}

/**
 * The name written into the core file system. Falls back to a cleaned copy of
 * the original file name for unknown consoles, never to a random blob id.
 */
export function canonicalBiosName(consoleId: string, region: BiosRegionId, originalName: string): string {
  const def = biosRegionDef(consoleId, region);
  if (def) return def.canonicalFile;
  const clean = originalName.replace(/[\\/:*?"<>|]/g, '_').trim();
  return clean || 'bios.bin';
}
