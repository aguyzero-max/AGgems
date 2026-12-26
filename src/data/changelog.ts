export interface ChangelogEntry {
  version: string;
  date: string;
  title: string;
  changes: string[];
  current?: boolean;
}

export const CHANGELOG: ChangelogEntry[] = [
  {
    version: '12.0.0',
    date: '26 Dec 2026',
    title: 'Tuned for every screen',
    current: true,
    changes: [
      'iPhone Duo and foldable support: the Home page, lists and player rearrange between the outer display, the open inner display and Split View. Controls clear the camera, hinge and home gesture areas, and the background still reaches every edge.',
      'The player opens a glass side panel on wide screens with console facts, BIOS and quick actions. Focus mode hides it after a short rest, and the game keeps running when you fold or unfold.',
      'A new Settings page lets you pick the site colour, gem shape and effect level, replay the opening, store BIOS files by region, and adjust the AGgems touch gamepad.',
      'A new AGgems touch gamepad replaces the built-in mobile buttons. Set its layout, size, style, hand and opacity for each console.',
      'A first-visit tour introduces the site, and the opening plays the full soundtrack behind a console-style start gate.',
      'On touch phones, tilting the phone shifts the page a little and moves the shine on the Home gem. Effect levels (Auto, High, Balanced, Low) let each device draw only what it can handle smoothly.',
      'The player bar now hides itself after a few seconds of rest, and new launch screens and icons cover both iPhone Duo displays.',
    ],
  },
  {
    version: '11.0.0',
    date: '23 Dec 2026',
    title: 'Liquid Emerald Glass',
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
