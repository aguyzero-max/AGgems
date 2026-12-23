export interface ChangelogEntry {
  version: string;
  date: string;
  title: string;
  changes: string[];
  current?: boolean;
}

export const CHANGELOG: ChangelogEntry[] = [
  {
    version: '11.0.0',
    date: '23 Dec 2026',
    title: 'Liquid Emerald Glass',
    current: true,
    changes: [
      'A new Liquid Glass design system across every screen, with emerald refraction that follows your pointer.',
      'The emulator now lives inside the app: pick a console, drop a ROM, and play with no page reloads.',
      'Added Atari 5200, TurboGrafx-16, and WonderSwan Color. That brings the library to 26 systems.',
      'A live status dashboard that probes EmulatorJS, Vercel Analytics delivery, and this site from your browser.',
      'Privacy choices, an installable app manifest, Open Graph artwork, and a calmer background that respects reduced motion.',
      'Everything is lighter: route-level code splitting, GPU-friendly glass, and self-hosted fonts.',
    ],
  },
  {
    version: '10.0.5',
    date: '2025',
    title: 'Complete overhaul',
    changes: [
      'Moved to the latest EmulatorJS cores.',
      'Added PSP and MS-DOS support.',
      'Reworked animations and rebuilt the menus.',
    ],
  },
  {
    version: '5.8.0',
    date: '20 Jan 2025',
    title: 'New cores and a safer front door',
    changes: [
      'Added a notice for visitors in the UK and improved the first-load animation.',
      'Updated emulator cores for better compatibility.',
      'Added new language support.',
    ],
  },
  {
    version: '5.7.5',
    date: '15 Jan 2025',
    title: 'Small fixes, steadier launches',
    changes: [
      'Fixed ROM loading for several file formats.',
      'Refreshed emulator cores for better performance.',
    ],
  },
  {
    version: '5.7.0',
    date: '10 Jan 2025',
    title: 'Netplay preview and live status',
    changes: [
      'Introduced the netplay demo.',
      'Improved the mobile layout.',
      'Added the first real-time status page.',
    ],
  },
];
