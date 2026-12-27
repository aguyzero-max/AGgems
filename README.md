# AGgems X — Liquid Emerald Glass

**Version 12.0.0 — Made by AGuyProductions**

A complete rebuild of the original AGgems site as a production-ready, single-page, multi-console emulator, hosted on GitHub Pages at **[aguyzero-max.github.io/AGgems](https://aguyzero-max.github.io/AGgems/)** from the public repository **[aguyzero-max/AGgems](https://github.com/aguyzero-max/AGgems)**. The green gem identity stays; the material, motion and architecture are new. Built with **Vite 8 + React 19 + TypeScript + Motion (motion/react) + Tailwind CSS v4 utilities + hand-written CSS layers**, with **EmulatorJS** embedded in an isolated same-origin iframe. Menu sounds come from **UI SFX (`uisfx`)** and a short console-style opening uses the supplied startup clip. A Settings page lets each visitor recolor the site, reshape the gem, pick a performance level for their device, control the opening, store region BIOS files, and customize an AGgems touch controller that replaces EmulatorJS's mobile buttons.

> Your ROMs never leave your device. Files are read in the browser, passed to the player iframe as `File` objects, and turned into blob URLs inside that frame only.

---

## Quick start

Requirements: Node 20.19+ or 22.12+ (developed on Node 24), npm.

```bash
npm install
npm run dev        # http://localhost:3000
npm run build      # tsc --noEmit && vite build → dist/
npm run preview    # serves dist/ on http://localhost:4173
npm run typecheck  # tsc --noEmit
npm run assets     # regenerates PNG icons from public/favicon.svg
```

The dev and preview servers bind to `0.0.0.0` and send `Cross-Origin-Opener-Policy: same-origin` + `Cross-Origin-Embedder-Policy: require-corp` on every response (see `vite.config.ts`) so the PSP core can use threads while you develop. If you open the dev server through a tunnel or preview hostname, allow that hostname for the session:

```bash
__VITE_ADDITIONAL_SERVER_ALLOWED_HOSTS=your-host.example npm run dev
```

No `.env` file is required. Optional: `VITE_ENABLE_ANALYTICS=true` lets a dev build inject Vercel Analytics after opt-in (normally production-only). `VITE_BASE=/AGgems/` builds the site for the GitHub Pages subfolder; `npm run build` uses the domain root for Vercel and local preview.

---

## Routes

| Route         | Page        | Notes                                                                 |
| ------------- | ----------- | --------------------------------------------------------------------- |
| `/`           | Home        | Gem hero, wordmark, tagline, seven-action glass grid, ambient field; startup opening on first load |
| `/emulator`   | Emulator    | Immersive header-less library, search, family filters, player overlay |
| `/settings`   | Settings    | Site color, gem shape, performance level, opening toggle + preview, shared touch-control options, BIOS library |
| `/more-info`  | More Info   | ROM education, legal tone, Nintendo/Sega/Atari/Other accordions        |
| `/downloads`  | Download ROMs | Legal sources and a homebrew-first guide                             |
| `/netplay`    | Netplay Demo | Honest preview of the room UI; nothing connects or sends data yet     |
| `/status`     | Status      | “All Systems Operational” hero, three live probes with liquid charts  |
| `/about`      | About       | AGuyProductions profile and links                                     |
| `/changelog`  | Changelog   | Version timeline                                                      |
| `*`           | Not Found   | Same glass treatment and route transition                             |

All routes are real URLs (deep-linkable). On Vercel they are rewritten to `/index.html`; on GitHub Pages the workflow copies `index.html` to `404.html` so deep links such as `/AGgems/emulator` boot the app and the client-side router shows the right page. Navigation after first load is client-side only: there is no full reload, no white flash and no lost scroll state when returning from a game.

---

## Architecture

```
index.html                     Meta, Open Graph, JSON-LD, manifest, pre-paint dark bg
vercel.json                    Optional Vercel config: rewrite, COOP/COEP, caching, headers
vite.config.ts                 Base path, React + Tailwind plugins, isolation headers, chunks
.github/workflows/deploy.yml   Builds with VITE_BASE=/<repo>/ and deploys to GitHub Pages
scripts/generate-assets.mjs    Sharp-based icon and launch-screen generation from favicon.svg
LICENSE                        CC0 1.0 Universal
public/
  emulator-frame.html          EmulatorJS iframe bridge (boot, BIOS hot swap, input, bindings, gamepads, skin)
  audio/startup.{mp3,ogg}      Full 6.79 s opening score from the supplied startup SFX, no fade
  favicon.svg                  Full-bleed app icon
  icons/                       32, 180, 192, 512, maskable
  splash/                      iPhone Duo launch screens (outer 466×678, inner 626×890 / 890×626 at 3x)
  manifest.webmanifest         PWA manifest + shortcuts (scope-relative URLs)
  sw.js                        Shell service worker (production only, scope-relative)
  og-image.jpg                 1200×630 social card
  robots.txt, sitemap.xml
src/
  main.tsx                     React root, router basename, production-only SW registration
  App.tsx                      Startup gate, route stage machine, lazy routes, gem bridge, Header/Rail
  index.css                    Tailwind import + CSS layer order
  data/
    version.ts                 VERSION = '12.0.0' source of truth
    consoles.ts                26 systems, families, cores, extensions, search
    bios.ts                    BIOS consoles, region catalogue and canonical file names
    gamepadLayouts.ts          Per-console touch controller layouts and RetroPad inputs
    controllerVectors.tsx      Per-console controller vector drawings + key callouts for the Bindings menu
    changelog.ts               Release history rendered by the Changelog page
  lib/
    motion.ts                  Spring/tween tokens + shared variants
    emulator.ts                Parent/frame message constants + payload types
    settings.ts                Shared settings store, themes, gem shapes, touch options, performance level
    biosStore.ts               IndexedDB BIOS library + active region map + hooks
    sound.ts                   Lazy UI SFX player, organic pack, sound preference
  hooks/
    useGlassPointer.ts         One delegated pointer listener → --mx/--my on [data-glass]
    useDeviceTilt.ts           Mobile gyroscope tilt → --tilt-x/--tilt-y + html[data-tilt]
    useDuoViewport.ts          Foldable/iPhone Duo viewport, safe areas, posture state + engine

    useModalFocus.ts           Focus trap, initial focus, restore, Escape, scroll lock
    useStatusMonitor.ts        Real timed probes for the Status page
  components/
    GemMark.tsx, XMark.tsx     Faceted emerald gem and the glass-cut X
    DuoViewportProvider.tsx    Provides the shared viewport/posture state to the whole app
    StartupIntro.tsx           Console-style opening, start gate, gem hand-off, preview mode
    Sound.tsx                  Sound provider, delegated press/hover cues, toggle
    GamepadOverlay.tsx         AGgems touch controller: glass buttons, D-pad, C-pad, stick
    ControllerBindings.tsx     Translucent bindings menu: key capture, live lights, controller names
    ControllerVector.tsx       Renders a console's controller vector, arrowed key chips and lit states
    ControlCustomizer.tsx      Shared touch-control options + live preview (Settings and in-game)
    BiosManager.tsx            Region-categorized BIOS library + in-emulator hot-swap list
    AmbientBackground.tsx      Fixed orbs, light rays, shard field, noise
    Header.tsx                 Floating glass nav + mobile menu (morphs out on /emulator)
    VersionRail.tsx            Fixed “Version 12.0.0 — Made by AGuyProductions”
    Privacy.tsx                Consent context, banner, preferences dialog, analytics gate
    PageShell.tsx              Page/PageHeader stagger containers
    ConsoleGlyph.tsx           Line-art console hardware icons
    CategoryArt.tsx            Holographic hardware silhouettes for More Info
    RomDropDialog.tsx          Portal dialog: pick/drop ROM (+ library BIOS selector per region)
    EmulatorSession.tsx        Portal immersive player, auto-hiding chrome, Controls drawer, Bindings menu, BIOS hot swap
    ResponseChart.tsx          Hand-drawn-feeling cubic-bezier response-time chart
    InlineFooter.tsx           Per-page footer + Privacy choices link
  pages/                       Home, Emulator, Settings, MoreInfo, Downloads, Netplay,
                               Status, About, Changelog, NotFound
  styles/
    base.css                   Tokens, reset extras, glass material, buttons, gems, modal base
    chrome.css                 Ambient bg, header, menu, version rail, route gem, privacy
    home.css                   Hero, action grid, floating cards
    intro.css                  Startup opening, light tunnel, ribbons, gate, hand-off
    emulator.css               Library, console cards, drop dialog, player, chart
    pages.css                  More Info, Downloads, Netplay, About, Changelog, 404
    status.css                 Status hero, orbits, service cards
    settings.css               Theme overrides, Settings page, touch controller, BIOS UI, drawer
    responsive.css             Breakpoints, touch degradation, short screens, reduced motion
    tilt.css                   Gyroscope tilt parallax, hero stage turn, Home gem glint
    duo.css                    Foldable safe areas, posture layouts, dual-pane panel, Focus Mode
    performance.css            High / Balanced / Low effect levels (blur, particles, motion)
```

Route chunks are lazy-loaded (`React.lazy` + `Suspense`), so the home page ships only React, Motion, the shared icons and the Home chunk. `vite.config.ts` splits `react`, `motion` and `lucide-react` into stable vendor chunks.

---

## “Liquid Emerald Glass” design system

### Material

- **Tokens** live at the top of `src/styles/base.css`: near-black green backgrounds (`#050a08` → `#0a1612`), luminous emerald accents, ink levels, radii, z-index scale, and `--ease-*` curves.
- **Glass surfaces** use `.glass` (translucent emerald-black fill, 1px specular border, inset highlights, soft drop + inner glow) and `.glass--refract` for the interactive material.
- **Cursor refraction** is handled by `useGlassPointer`: one `pointermove` listener, throttled with `requestAnimationFrame`, writes `--mx` / `--my` on the nearest `[data-glass]` element. CSS paints two slightly offset radial highlights at that point — a bright specular glare and a cool prism tint — which reads as chromatic separation without a real displacement filter or canvas cost. Touch devices skip the listener and keep the static top-left highlight.
- **Specular edges** come from layered `inset` box-shadows on the same element; `.glass--refract::before/::after` render the moving highlights and vignette. A film-grain SVG data URI (`--noise`) adds the subtle frosted texture.
- **Bloom and chromatic aberration are restricted to glow elements**: the gem, the X, primary buttons and status indicators. Text and panels stay crisp.
- **Performance guardrails**: large `backdrop-filter` areas are avoided; grids and cards use transforms/opacity only; ambient orbs are static radial gradients with slow CSS animation; particles are a small fixed set of elements, not a per-frame canvas; `useGlassPointer` is a single listener instead of one per card. On `(hover: none)` the blur radius is reduced and two shards are hidden. `prefers-reduced-motion` collapses all animations and transitions.

### Gem, X and ambient field

- `GemMark` is an SVG gem with four silhouettes (Classic, Diamond, Crystal, Prism), each built from hand-tuned facets, a shared gradient set, rim stroke and optional sparkle. Light sweeps across it through CSS (moving specular sheen and a drifting caustic in `base.css`), so it catches light without JavaScript.
- `XMark` is a custom glass-cut X, not a font glyph; in the hero it sits beside the wordmark, in the header it is 14px.
- `AmbientBackground` is fixed behind everything: three blurred green orbs, two slow corner light rays, drifting square glass shards (with slight mouse parallax via CSS variables set in App), and grain. It fades out on `/emulator` and during games.
- Sound is opt-in-feeling but on by default: the toggle lives in the header and mobile menu, the browser decides whether the opening may autoplay, and reduced-motion visitors skip the opening.

### Motion

Core library: **Motion 15 (`motion/react`)**. Shared tokens are in `src/lib/motion.ts`: `springSnappy` for chip/hover/press, `springSoft` for dialogs and hero-scale moves, `springGentle` for slow floats, `exitTween` for exits (leaving elements should not bounce or delay the next screen), and `routeEnter` for page entrances.

- **Continuous route transitions** (`App.tsx`): the location is decoupled from what is displayed. When the path changes, `stage` flips to `out`; the current `<motion.main>` exits with a small lift and blur; `onExitComplete` swaps `displayLocation` in the same tick and enters the next page with opacity, lift and blur. No white frame is ever shown because `index.html` paints the dark background before CSS and the route never renders an empty stage.
- **Gem bridge** (`App.tsx`, `.route-gem`): on every SPA path change (not the first load) the emerald gem scales/fades in at viewport centre, rotates through the transition and fades out. It is a fixed overlay outside `<main>`; reduced-motion visitors skip it.
- **Page choreography**: `PageShell` is a stagger container; children opt in with `variants={fadeUp}`. Shared nav active pills use `layoutId="nav-active"`, filter chips use `layoutId="family-chip-active"` and the console grid uses `AnimatePresence mode="popLayout"` with `forwardRef` cards so filtering animates positions smoothly.
- **Header morph**: `Header` is outside the route stage and stays mounted. On `/emulator` it exits upward; the emulator page supplies its own compact brand bar and “Home” button. The player renders through a `createPortal` to `document.body`; this is required because the route transition leaves a `filter` on `<main>`, and a filtered ancestor becomes the containing block for `position: fixed` descendants. Without the portal, the dialog and player would be positioned against the full document height instead of the viewport. `RomDropDialog` uses the same portal.
- **Interactive springs**: cards and buttons use `whileHover` / `whileTap` spring states; the compile-time `MotionConfig reducedMotion="user"` in `App.tsx` plus CSS media queries both honour the OS setting.
- **Command bar** (`EmulatorSession`): while a game is running, the player chrome hides completely after about 3.2 s of idle. An invisible hot zone along the top edge (and Tab for keyboard users) brings it back; pointer activity inside the game iframe is ignored while the bar is hidden. The bar also holds a Controls button that opens the glass Controls & BIOS drawer.
- **Status indicators**: breathing dot/pulse animations are CSS keyframes; the orbit rings around the overall status are slow CSS rotations.

---

## Sound and startup opening

### Sound library

- **UI SFX (`uisfx` 0.4.0)** supplies the interface sounds: 78 semantic cues, 12 interchangeable sound packs, 936 recorded/synthesized sounds. The runtime is 12 kB, has zero dependencies, and synthesizes each cue in the browser, so menu sounds add no audio file downloads.
- The site uses the **`organic`** pack, chosen for its soft, round, water-like ticks and pops — the closest match to the bubbly Steam Big Picture feel. Change `PACK` in `src/lib/sound.ts` to `rubber`, `glass`, `arcade`, `dreamy`, `scifi`, etc. to re-skin every cue at once.
- `SoundProvider` installs one delegated listener set for the whole app: `press` on buttons, links, cards and chips; a quieter `hover` tick on pointer hover; `toggle-on` / `toggle-off` for the sound switch; and `open` on route changes. Elements can opt out with `data-sound="off"`; controls that play their own cue use `data-sound="self"`.
- The header has a round sound toggle (it moves into the mobile menu below 420 px). The choice is saved in `localStorage['aggems.sound.v1']` as `on` or `off` and defaults to on. When sound is off, no cue plays and the opening runs silently without the start gate.
- Library licences: code is MIT, sounds are CC0 (`node_modules/uisfx/LICENSE` and `LICENSE-AUDIO`). Attribution is not required.

### Opening clip

The supplied `startup.wav` (6.79 s, 44.1 kHz stereo float) is encoded in full, untouched: no trim, no loudness normalisation, no volume change and no fade-out. It is stored as `public/audio/startup.mp3` (128 kbps) and `public/audio/startup.ogg`. Playback uses the element's default volume (1.0).

### Sequence and autoplay

- By default the opening plays **once per tab session** on a full load of Home only (`sessionStorage['aggems.intro.seen.v1']`). Turning on **Play the opening every time Home loads** in Settings (`introEveryStartup`) makes it play on every fresh Home load, including reloads. It is always skipped on deep links such as `/emulator`, after in-app navigation, and whenever `prefers-reduced-motion: reduce` is set. The flag is written only when the opening finishes or is skipped, so the one-time GitHub Pages service-worker reload for cross-origin isolation cannot swallow a first-time visitor's opening.
- Settings also has a **Preview intro** button. It plays the opening as an overlay above Settings, with sound if enabled, and returns to Settings when it finishes or is skipped. Previewing never writes the seen flag.
- Browsers block audible autoplay before a user gesture. On mount the clip tries to play; if the browser allows it, the sequence starts by itself. If it is blocked (the usual first-visit case), the same scene waits at a console-style **“Press any button to start”** gate. Clicking anywhere, or pressing any key except Tab and modifier shortcuts, starts the clip and animation together. A visible `Skip intro` button and `Escape` skip it. The gate is also why sound is reliably audible on the first visit.
- Timeline after start: 0–1.9 s ribbons sweep in, the Xbox-style light tunnel and rings expand, and the emerald crystal forms; 1.3–2.5 s the wordmark resolves; at 2.5 s the curtain clears while the crystal flies to the Home hero gem. The overlay is gone at about 3.4 s. The animation length is unchanged; the sound keeps playing at full volume after the overlay unmounts and runs to the natural end of the clip (about 6.8 s). Only `Skip intro` or leaving before the end stops it.
- During `is-revealing`, Home and the header mount underneath the fading curtain. The real `.hero__gem` is hidden by CSS while a clone tracks its live rectangle every animation frame and lands in the same spot; the hand-over commits when the overlay unmounts, so there is no blank frame, double gem, or layout jump. Home is imported in the main bundle (not lazy) so no loading fallback can appear during the reveal.
- **First-visit tour** (`TutorialSequence.tsx`, `tutorial.css`): on a first visit (`localStorage['aggems.tutorial.seen.v1']` not set) the opening does not fade to Home. After the opening animation, at 3.05 s, the crystal and wordmark fade while the dark curtain dissolves into the tour backdrop, which uses the same gradient, so the handoff is seamless. The tour plays five automatic scenes (welcome, console picker, drop a ROM, touch pad, make it yours) with a HUD step counter, a caption card and progress pips. Clicking or pressing any key moves ahead; `Skip tour`, `Escape` or clicking during the opening leaves for Home immediately. At the end it fades out over the mounted Home page in 760 ms. Skipping the opening also skips the tour. The tour is only armed on the real Home opening, never in the Settings preview, and never under `prefers-reduced-motion: reduce`.
- The overlay is portaled to `<body>` at `z-index: 120`, above the privacy banner (`80`), dialogs (`84`) and skip link. The tour sits at `z-index: 119`, under the opening during the handoff. The skip link is hidden while `html[data-intro]` is set. Focus moves to the gate button, then to the main content when the overlay leaves.
- If a visitor has sound off, the visual sequence runs by itself from 0 s with no gate and no audio. If the clip file cannot play, the visuals still run on their fallback timer.
- The worker precaches both audio files and serves `/audio/*` cache-first, so the opening sound and page work offline after the first visit.

---

## Performance settings

Settings → Performance → **Effect level** (`perfMode` in `settings.ts`) lets each visitor pick how much visual effect the site draws. The glass look, gem, colors and layout stay the same at every level; only the cost of drawing them changes.

| Level         | Background canvas                         | Glass blur                      | Motion and extras                                             |
| ------------- | ----------------------------------------- | ------------------------------- | ------------------------------------------------------------- |
| **Auto**      | Picks a level for the device (see below)  | —                               | —                                                             |
| **High**      | Full motes, DPR up to 1.5, pointer sway   | 22 px / 28 px strong            | Every loop and transition runs                                 |
| **Balanced**  | About half the motes, DPR 1, no sway      | 14 px / 18 px strong            | Loops run; two of four ambient flakes hidden                  |
| **Low**       | Canvas off; still aurora orbs, no flakes  | None (opaque glass fill)        | No looping or entrance animation, no route gem, lighter opening |

- The active level is written to `html[data-quality]` by `applyAppearance()`, so CSS can react without a React re-render. `performance.css` is loaded last and overrides the glass and responsive rules. A small Settings note shows the level that is active now.
- `resolveQuality(mode)` turns the setting into the drawn level. On **Auto** it checks `navigator.connection.saveData`, CPU cores (`hardwareConcurrency`), memory (`deviceMemory`), touch input (`pointer: coarse`) and screen size: save-data, 2 cores or less, or 2 GB or less gives **Low**; touch input, a small screen or 4 cores or less gives **Balanced**; everything else gets **High**.
- `AmbientBackground.tsx` reads the same resolved level for its canvas: Low does not create a loop at all, Balanced lowers the mote count and DPR and ignores pointer movement, High is unchanged.
- `App.tsx` softens the route blur on Balanced, removes it on Low, and skips the route bridge gem on Low. `MotionConfig` uses `reducedMotion="always"` on Low so Motion springs become instant.
- The operating-system reduced-motion setting still applies at every level. The opening timeline and audio are unchanged on every level; Low only hides the heavy layers (tunnel, waves, motes, flash) and keeps the crystal, wordmark and audio.

---

## Device tilt (mobile gyroscope)

On touch devices that report orientation data, tilting the phone moves the page a little and makes the Home gem shine in different areas. It runs on every page except `/emulator`, where the game needs a still screen.

- `src/hooks/useDeviceTilt.ts` listens to `deviceorientation` and writes `--tilt-x` (left / right) and `--tilt-y` (forward / back), each in `-1..1`, to `<html>`. It also sets `html[data-tilt="on"]` once valid readings arrive. The first reading is the neutral hold angle; a ±24° change is full tilt. The axes are adjusted for landscape rotation, the values ease toward the target in a short animation-frame loop that stops once they settle, and the neutral angle resets when the visitor returns to the tab.
- It is off on desktop and non-touch devices (no `data-tilt` attribute, no listeners), off when `prefers-reduced-motion: reduce` is set, and off on the Settings Low performance level (`App.tsx` passes `enabled`). Nothing changes if orientation events never arrive.
- iOS 13+ needs motion permission from a real tap. The hook asks on the first tap of the page once per browser session (`sessionStorage['aggems.tilt.granted.v1']`); if the visitor declines, the site behaves exactly as before. Android and other browsers need no permission.
- `src/styles/tilt.css` holds every visual rule behind `html[data-tilt="on"]`: page content drifts a few pixels (`translate` on `.route-main`), the ambient orbs, grid and rays shift the other way for depth, glass glare (`--mx`/`--my`) follows the tilt, and the Home gem stage turns slightly in 3D (`rotateX`/`rotateY`).
- `gem__glint` in `GemMark.tsx` is a soft radial highlight clipped to the gem outline. It is hidden on every gem except the Home hero, where `tilt.css` slides it across the facets with the tilt values.

---

## Foldable and iPhone Duo support

AGgems adapts to Apple’s iPhone Duo — and to any foldable, tablet, desktop window or resized browser — by reacting to the viewport that is actually available. It never looks for a device name, model or user-agent string: the web only ever sees a changing window, and foldables have no stable fingerprint to read.

### Viewport and posture state

`src/hooks/useDuoViewport.ts` is the single source of truth. `DuoViewportProvider` (mounted once in `App.tsx`) runs the detection engine, and pages read the shared state with `useDuoViewport()`:

```ts
{
  width: number
  height: number
  aspectRatio: number
  isNarrow: boolean       // width < 600 px: closed outer display / phone-like
  isWide: boolean         // width >= 620 px: open inner display / tablet-like
  isNearSquare: boolean   // min side >= 560, max side <= 1024, ratio <= 1.6:1
  isLandscape: boolean
  safeArea: { top, right, bottom, left }
  postureHint: 'closed' | 'open' | 'split' | 'unknown'
}
```

- Thresholds sit between the two Duo displays: the outer display is about 466 × 678 CSS px and the inner display about 626 × 890 / 890 × 626 CSS px. `deriveDuoViewport()` is a pure function, so the rules can be reasoned about without a browser.
- `postureHint` is a hint, not a promise. `split` is set when the visual viewport is at least 32 px narrower than the layout viewport (system controls or a Split View edge take space); otherwise `closed` / `open` come from the width and `unknown` covers the small gap between the two thresholds. Split View also resizes the whole window, which the web cannot tell apart from a small browser window, so the layout never depends on the hint alone.
- Listeners: `window` `resize` and `orientationchange`, `visualViewport` `resize` and `scroll`, `screen.orientation` `change`, and one shared `ResizeObserver` on `<html>`, `#root` and critical panels registered with `useDuoWatch()` (the emulator game surface registers itself).
- Updates are throttled (90 ms trailing, leading read immediate), only state that really changed triggers a React render, and all page state — game, emulator iframe, scroll, menus, settings — is kept because nothing remounts or reloads on a resize.

### CSS contract

| Where | Value | Used for |
| --- | --- | --- |
| `html[data-posture]` | `closed`, `open`, `split`, `unknown` | Split View edge guard, layout hints |
| `html[data-viewport]` | `narrow`, `wide`, `mid` | Width class |
| `html[data-near-square]` | `true`, `false` | Near-square panel hints |
| `html[data-landscape]` | `true`, `false` | Orientation hints |
| `html.style` | `--duo-w`, `--duo-h` | Current viewport in px |
| `.page` attributes | `data-duo`, `data-posture`, `data-near-square` | Per-page hooks set by `PageShell` |

Safe areas live in `src/styles/duo.css`:

```css
--duo-safe-t: env(safe-area-inset-top, 0px);
--duo-safe-r: max(env(safe-area-inset-right, 0px), var(--duo-guard-r));
--duo-safe-b: env(safe-area-inset-bottom, 0px);
--duo-safe-l: max(env(safe-area-inset-left, 0px), var(--duo-guard-l));
```

- Each edge is applied on its own everywhere (`.page`, header, privacy banner, dialogs, player chrome, drawer, controls). Left is never reused for right, because the Duo’s camera side, hinge side and Split View outer-edge controls make them asymmetric; the hidden probe element reads the same four `env(safe-area-inset-*)` values for the JS state.
- Safari folds every reserved region (outer camera, Dynamic Island-style cutout, home gesture, Split View controls) into those four `env()` values; there are no extra per-region variables to read. In `html[data-posture="split"]` an extra 10 px guard (`--duo-guard-l/r`) keeps primary actions off the shared edge even when the browser reports zero.
- Safe-area padding is applied only to foreground controls and content containers. The ambient background, glass surfaces, hero halo and the player iframe stay full-bleed on purpose.

### Layout adaptations

- **Closed outer display** (≈466 × 678): single-column layout, condensed header with menu, full-width action cards, full-screen player with compact chrome and one column of console tiles.
- **Open inner display, landscape** (≈890 × 626): Home becomes two panes — gem and wordmark on the left, the bento action grid on the right (`home-page--duo-open`, only when the viewport is wide, near-square and landscape). More Info, Downloads, Status, About and Netplay keep two columns between 700 and 980 px instead of collapsing to one, the emulator library shows four tiles per row, Settings shows three color swatches and four gem cuts per row, and pages tighten their top spacing.
- **Open inner display, portrait** (≈626 × 890): centered Home with a two-column action grid, two-column tile grids, full-height player.
- **Split View**: narrower content plus the extra edge guard; no critical control sits at the shared edge.
- `src/styles/duo.css` is loaded after the page styles and before `performance.css`, so High / Balanced / Low still control blur, motion and particles. Container queries (`container: emu-game`) compact the player chrome based on the game column, not the window.

### Emulator: dual pane, Focus Mode, state preservation

- **Dual pane** activates when the viewport is wide enough for both panes (width ≥ 780 px and height ≥ 480 px — the Duo inner display in landscape, tablets and desktops; never the closed phone-sized display). The game fills the left column and a Liquid Glass side panel (`emu-side`) shows the console, game file, live state, core, active BIOS, viewport size, and buttons for Controls & BIOS, full screen and Focus mode. The Controls & BIOS drawer still opens over both.
- **Focus Mode** is automatic on that large layout: after the top bar hides (3.2 s) and the visitor keeps playing, at 6.8 s of rest the side panel hides too and the game gets the full width. A small glass “Show panel” pill, Escape, or Tab brings it back. There is also a manual Focus mode button in the side panel. If the window becomes too small (folding back to the outer display), Focus Mode ends and the normal layout returns.
- **State and input focus**: the player iframe is never unmounted or remounted for a posture change — only its CSS box changes — so the ROM, running core and save state survive every fold, unfold and rotation. If keyboard input was with the game, focus is handed back to the iframe after the layout settles.
- **Touch controls**: on a roomy game surface (600 px wide or more, 561 px tall or more, not in dual pane) the glass buttons scale up (compact 0.94, medium 1.1, large 1.28). In dual pane the game column is narrower, so the default size and shoulder placement are kept below the top bar.
- **Transitions**: the side panel enters with a Motion spring (opacity + small slide). The game column itself resizes in one step instead of animating width, so the emulator canvas is resized once per fold rather than every frame. Reduced-motion visitors get no panel transition.

### PWA for the Duo

- `index.html` keeps `viewport-fit=cover`, `apple-mobile-web-app-capable`, `mobile-web-app-capable`, `apple-mobile-web-app-status-bar-style: black-translucent`, and adds four `apple-touch-startup-image` launch screens: outer portrait/landscape (466 × 678 CSS px) and inner portrait/landscape (626 × 890 / 890 × 626 CSS px), rendered at 3x by `npm run assets` into `public/splash/`.
- `public/manifest.webmanifest` stays `standalone` with `orientation: any`, adds the 180 px touch icon plus `lang`/`dir`, and keeps relative URLs so it works at a domain root and under `/AGgems/`.
- `public/sw.js` (`CACHE_VERSION = aggems-shell-v12.0.1`) caches the shell, hashed assets, icons, audio and splash images cache-first and leaves navigations network-first, so folding and going offline do not break the installed app. `vercel.json` excludes `splash/` from the SPA rewrite and caches it for a week.

### How to test

1. **Simulated sizes** (Chrome/Edge DevTools device toolbar, or Playwright `page.setViewportSize`): use 466 × 678 (closed portrait), 678 × 466 (closed landscape), 626 × 890 (inner portrait), 890 × 626 (inner landscape) and 890 × 626 rotated. Check `document.documentElement.dataset` shows `posture`, `viewport`, `near-square`, `landscape`, and that Home, the library, More Info, Status, Settings and `/emulator` all fit without horizontal scrolling.
2. **Folding during play**: start a ROM, then change the viewport between 890 × 626 and 466 × 678 while it runs. The side panel should leave and return, the game must keep running, and the iframe must be the same element (state preserved). Close the display and check the side panel and Focus Mode are gone.
3. **Focus Mode**: on 890 × 626 wait about 7 seconds without touching the screen; the top bar disappears, then the side panel hides, leaving the “Show panel” pill. Click the pill or press Escape to restore.
4. **Safe areas and Split View**: safe-area insets only come from the real device or simulator. In Xcode’s simulator (or a Duo simulator) open the installed PWA and check that header, page content, controls and dialogs clear the camera side, hinge side and home gesture; try Split View to check the outer-edge guard. On desktop browsers the insets are 0, which is the expected fallback.
5. **Installed PWA**: add to Home Screen from Safari, launch from the icon (the gem launch screen should match the current display), fold/unfold in standalone mode, and confirm there is no reload and no control under the camera or system gesture area.

Automated checks in this repo used a real EmulatorJS core with a tiny test NES file at 890 × 626, 466 × 678 and 992 × 693: state attributes, dual pane, side panel, fold/unfold without iframe remount, automatic and manual Focus Mode, Escape/Tab/pill exit, secondary-page column counts, and desktop Home unchanged at 1440 × 900. A physical iPhone Duo was not available, so real safe-area insets and the Split View hint were not measured on hardware.

---

## EmulatorJS integration

### Runtime flow

1. Visitor picks a console in `/emulator` (search by name/alias/extension, or filter by family). The selected console opens `RomDropDialog` (portal) with a drag-and-drop zone and hidden file input.
2. The dialog checks the extension against the console’s accepted list; mismatches show a non-blocking warning. Systems that need a BIOS show the local BIOS library for that console: choose a region, add a file, and pick which stored file this session loads. Files are never uploaded and no `fetch` is made.
3. “Start playing” creates an `EmulatorSessionPayload` (`core`, display name, `File`, `biosFile`, `biosLabel`, `biosEntryId`) and mounts `EmulatorSession` (portal).
4. The player iframe loads `/emulator-frame.html`. On `load`, the parent posts one message, origin-checked on both sides:

   ```ts
   // parent → frame
   { source: 'aggems-parent', type: 'boot', core, gameName, file, biosFile, biosLabel, loadState }
   { source: 'aggems-parent', type: 'input', index, value }       // touch controller input
   { source: 'aggems-parent', type: 'export-state' }              // before a BIOS hot swap
   { source: 'aggems-parent', type: 'controls-get' }              // read player-1 bindings
   { source: 'aggems-parent', type: 'controls-set', index, keyCode } // rebind one input
   { source: 'aggems-parent', type: 'controls-reset' }            // restore EmulatorJS defaults

   // frame → parent
   { source: 'aggems-frame', type: 'status', state: 'loading' | 'running' | 'error', message?, detail? }
   { source: 'aggems-frame', type: 'activity' }
   { source: 'aggems-frame', type: 'state', supported, data }     // save-state snapshot, or null
   { source: 'aggems-frame', type: 'controls', controls }         // { [input]: { key, keyCode, pad } } or null
   { source: 'aggems-frame', type: 'gamepad', state: 'connected' | 'disconnected', id, index }
   ```

5. The bridge (`public/emulator-frame.html`) creates a blob URL for the ROM inside its own document, sets `EJS_player`, `EJS_core`, `EJS_gameUrl`, `EJS_gameName`, `EJS_pathtodata`, `EJS_startOnLoaded`, `EJS_ready` and `EJS_onGameStart`, then injects `https://cdn.emulatorjs.org/stable/data/loader.js` with `crossorigin="anonymous"`. It also sets `EJS_color = '#4af0b4'` and passes `EJS_Buttons` to hide EmulatorJS's Control Settings, cache manager, save export/import and exit icons, and injects a `#game`-scoped CSS skin (glass emerald pill bar, settings popup, popups, volume slider, tooltips). `EJS_threads` is set for `psp`. The BIOS `File` is handed directly to `EJS_biosUrl`; EmulatorJS reads `File.name`, so AGgems renames each upload to the canonical name the core expects (`bios_CD_U.bin`, `bios_CD_J.bin`, `scph5501.bin`, `saturn_bios.bin`, etc.).
6. `EJS_ready` hides the frame’s own boot card and reports “Starting the game…”. `EJS_onGameStart` reports `running` and lifts the glass veil; after a BIOS swap it first applies the supplied save state (best effort, with a short safety timeout). A 2.5 s fallback after `EJS_ready` covers cores that start without firing the callback. A 50 s watchdog and a loader `onerror` handler produce a legible error state with a way back to the library.
7. EmulatorJS owns keyboard/gamepad input inside its iframe. The frame hides EmulatorJS’s built-in virtual gamepad and Control Settings button, receives AGgems `input` messages that call `gameManager.simulateInput(0, index, value)`, and exposes player-1 bindings (`EJS_emulator.controls[0]`) through `controls-get/set/reset`. EmulatorJS’s own gamepad handler already polls `navigator.getGamepads()`; the bridge wraps its `connected`/`disconnected` listeners without replacing them, forwards the controller id to the parent and keeps the gamepad assigned to player 1.
8. The Glass top bar offers End session, game name, BIOS pill, Running/Loading pulse, `v12.0.0`, Bindings, Controls, and fullscreen. It hides after about 3.2 s of idle while running; reaching the top edge or pressing Tab reveals it. Controls opens a drawer with the shared touch-control customizer and, for systems that use one, the BIOS hot-swap list. Bindings opens a translucent board over the game: a console-specific controller vector (NES, SNES, N64, Game Boy, Genesis and Genesis 6-button for CD/32X, PlayStation, handhelds, joysticks, arcade stick, keyboard notice, etc.), key chips with arrowed leaders to each button, click-to-rebind, Reset defaults, and live lighting from keys and Gamepad API buttons/axes. EmulatorJS’s restyled bottom bar auto-hides after 3 seconds; the skin uses the site’s forest glass, emerald accent and rounded shapes. External controller connections show a toast with the controller name, and the Bindings menu lists connected pads. Ending returns to the library with focus restored to the first console card, search/filters intact. The fixed version rail is hidden while a game is active (`html[data-emulator-session="true"]`).

### Isolation headers (important for PSP)

PSP uses a threaded WebAssembly core. SharedArrayBuffer needs **both the top-level document and the iframe** to be cross-origin isolated: `Cross-Origin-Opener-Policy: same-origin` + `Cross-Origin-Embedder-Policy: require-corp` on the page response, and COEP on the iframe. `vercel.json` therefore applies COOP + COEP to every route, and the iframe carries `allow="…; cross-origin-isolated"`. The bridge checks `SharedArrayBuffer` before downloading the PSP core and fails with a clear message if isolation is missing. The EmulatorJS CDN must serve CORP/CORS headers (it does); if you self-host EmulatorJS, serve its files with `Cross-Origin-Resource-Policy: cross-origin` (or same-origin) so COEP does not block them.

### Self-hosting EmulatorJS cores

Change two things and you are offline-capable for the emulator too:

1. Copy EmulatorJS’s `data/` folder to `public/emulatorjs/data/`.
2. In `public/emulator-frame.html`, set `EJS_DATA = '/emulatorjs/data/'`.

No other code changes are needed. Keep `loader.js` same-origin; drop `crossorigin="anonymous"` in that case if you prefer. The service worker does not cache EmulatorJS CDN files.

### Adding or changing a console

Edit `src/data/consoles.ts`. Each entry has `id`, `name`, `fullName`, `family`, `core` (EmulatorJS core key), `extensions`, `glyph`, optional `bios`, `experimental`, `note`, and search aliases. The library grid, counts, filters, More Info groups, drop-dialog accept list and core pass-through are all derived from this file. Existing core keys include `nes`, `snes`, `n64`, `gb`, `gba`, `nds`, `vb`, `segaMD`, `segaMS`, `segaGG`, `segaCD`, `sega32x`, `segaSaturn`, `psx`, `psp`, `atari2600`, `atari5200`, `atari7800`, `lynx`, `jaguar`, `3do`, `ngp`, `mame2003`, `dos`, `pce`, `ws`.

### ROMs, BIOS and formats

- Supported formats are declared per console and shown in each card and dialog. `.zip` (and `.7z` for many consoles) is accepted because EmulatorJS can unpack archives that contain a single ROM.
- Arcade (`mame2003`) and some disc systems need the right ROM set or BIOS; the UI labels these with a `BIOS` badge, but **no ROMs, BIOS files or copyrighted game data are bundled or linked directly**.
- **BIOS library:** Sega CD, PlayStation, Saturn, and 3DO files are stored only in this browser’s IndexedDB (`aggems-bios-v1`). The library is categorized by console and region (USA, Japan, Europe, and Other where relevant) and maps each region to the canonical file name the core expects. The active file per console is kept in `localStorage['aggems.bios.v1']`.
- **Hot swap:** choosing another stored BIOS inside the Controls drawer asks the running frame for a save state (`export-state`), then remounts the iframe with the new canonical BIOS `File` and applies the state once the core is ready. The toast always says the core restarted, and says whether the state was restored. Cores without save states (or a failed/timed-out snapshot) start the game fresh with the new BIOS. Tests for the player flow use a mocked frame; real cores vary in save-state support and disc-loading behavior.
- The Downloads page explains where to find legal ROMs (dumps of owned cartridges, public-domain/homebrew sites, itch.io) and the More Info page keeps the educational, balanced legal tone.

---

## Netplay

`/netplay` is deliberately a **demo/lobby preview**. It shows the planned room card, code format, player slots and the three-step flow, but it does not create a room, open a socket or send any data. The old site popped an “under construction” alert; this page keeps the honesty in the design language.

To make it real, the work is server-side plus a thin bridge addition:

1. Run an EmulatorJS-compatible netplay relay (WebSocket signalling + WebRTC data channels; EmulatorJS documents its netplay server/ICE options in its netplay guide, linked from the page).
2. Add a server endpoint to create/join short room codes and return relay credentials.
3. Extend the `boot` message with the room/session data and set the corresponding `EJS_netplay*` globals in `public/emulator-frame.html` before loading `loader.js` (and load EmulatorJS’s netplay addon if your build requires it).
4. Replace the placeholder room card with a real lobby that uses those endpoints. Both players must load their own copy of the same ROM, exactly as the page describes.

Until then, all netplay UI remains `aria-disabled` or clearly labelled preview.

---

## Privacy, cookies and analytics

`src/components/Privacy.tsx` owns consent:

- `localStorage['aggems.privacy.v1']` is `'accepted'`, `'essential'`, or absent. No cookie is used.
- The banner waits 1.4 s after load and is a quiet bottom sheet. Closing it with `×` stores **essential only**; it never counts as implied consent.
- `Global Privacy Control` or `DNT` signals suppress the banner, force essential-only behaviour and disable the analytics option in the preferences dialog.
- Vercel Web Analytics is injected **only** when the choice is `accepted` (and not when a privacy signal is present) and only in a production build. Withdrawing consent after analytics loaded reloads once to remove the script; otherwise it just updates state.
- The preferences dialog is reachable from the footer on every page and from the mobile menu. It uses a real focus trap, `role="radiogroup"` with arrow-key selection, `Escape` to close, focus restoration and body scroll lock. The banner returns if the dialog is dismissed without a choice.
- Vercel Analytics requires enabling Web Analytics in the Vercel project dashboard; the script URL is the public `va.vercel-scripts.com` endpoint. To remove analytics entirely, delete the `allowAnalytics` effect and the dependency.

---

## Status page

`src/hooks/useStatusMonitor.ts` performs **real probes from the visitor’s browser**; nothing is seeded, simulated or back-filled, and no server stores history.

- Three services: Emulator Service (`cdn.emulatorjs.org/.../loader.js`), Vercel Analytics (`va.vercel-scripts.com/v1/script.js`), and Server Response (`/favicon.svg?probe=…` on this origin).
- Each service gets an 8-probe warm-up burst over the first second, then one probe every 15 s. “Probe all now” adds a fresh sample on demand.
- A probe times fetch + body read with an 8 s timeout. Failures become `null` samples, which the chart renders as a **real gap** instead of a fake value.
- `ResponseChart` uses Catmull-Rom→cubic Bézier smoothing, a gradient area fill, quiet dashed reference lines and a softly breathing halo on the newest successful point.
- The overall hero copy is exactly **“All Systems Operational”** when every latest probe succeeds, “Checking systems…” while the first probes are in flight, and “Degraded performance” when any latest probe failed. The hero’s orbit rings and pulse dot are pure CSS.
- The same-origin probe keeps credentials (`same-origin`) so it measures the route a visitor actually uses, including authenticated preview deployments. Cross-origin probes use `omit` + CORS.
- Note: absolute latency includes the visitor’s network, ad blockers can affect the third-party probes, and results are per-visitor by design.

---

## PWA, icons and social assets

- `index.html` includes title/description, canonical, theme colour, Open Graph and Twitter tags, JSON-LD, SVG + PNG favicons, Apple touch icon, manifest (`crossorigin="use-credentials"`), and an inline dark background so first paint is never white. `public/og-image.jpg` is a 1200×630 capture of the Home hero (54 KB).
- `public/manifest.webmanifest`: standalone display, dark theme colours, 180/192/512/maskable icons and two shortcuts (Open Emulator, System Status). URLs are relative to the manifest, so the same file works at a domain root and under `/AGgems/`.
- `npm run assets` also writes the iPhone Duo launch screens to `public/splash/` (outer 466 × 678 and inner 626 × 890 / 890 × 626 CSS px at 3x). `index.html` links them with `apple-touch-startup-image` media queries.
- `public/sw.js` is registered in `main.tsx` **only in production**, at `${BASE_URL}sw.js` with scope `${BASE_URL}`. All cache keys derive from the registration scope. Navigations are network-first with a cached app-shell fallback; content-hashed assets, icons, manifest, the startup audio and the emulator frame are cache-first and stored on first use. Cross-origin requests and `?probe=` status checks are never intercepted. The worker also attaches the isolation headers to its responses so GitHub Pages can run the threaded PSP core; on the first visit `main.tsx` reloads once after the worker claims the page (never on Vercel, where the headers are already present). Bump `CACHE_VERSION` in `public/sw.js` whenever you change `emulator-frame.html` or the worker itself.
- Icons are generated from the single SVG source: `npm run assets` writes `public/icons/{favicon-32,apple-touch-icon,icon-192,icon-512,maskable-512}.png`. The gem sits inside the 80% safe zone, so the same full-bleed artwork works as a maskable icon.
- `robots.txt` and `sitemap.xml` cover all public routes.

---

## Deployment

The app is fully static; there is no API, database or server runtime. It is built for GitHub Pages first and can also run on Vercel from the same code.

### GitHub Pages (current host)

**Live URL:** https://aguyzero-max.github.io/AGgems/  
**Repository:** https://github.com/aguyzero-max/AGgems (public, default branch `main`)

1. Repository **Settings → Pages → Build and deployment** uses **Source: GitHub Actions**. `.github/workflows/deploy.yml` runs on every push to `main` (and from **Run workflow** in the Actions tab) with the official `configure-pages`, `upload-pages-artifact` and `deploy-pages` actions. Permissions are `contents: read`, `pages: write`, `id-token: write`; the `github-pages` environment is created by the deployment.
2. The workflow installs with `npm ci`, builds with `VITE_BASE=/${{ github.event.repository.name }}/` (so the base is `/AGgems/`; a renamed repository works without code changes), copies `dist/index.html` to `dist/404.html`, adds `dist/.nojekyll`, uploads the artifact and deploys it.
3. Project sites live under a subfolder, so the code reads Vite’s `BASE_URL` everywhere it matters: React Router’s `basename`, the favicon/status probe, the service worker registration and scope, the player iframe `src`, and the manifest’s relative `start_url`, `scope`, icons and shortcuts. `public/sw.js` builds every cache key from its registration scope, so the same worker works at `/` and at `/AGgems/`.
4. The service worker is production-only. After the first visit it stores the app shell and hashed assets; navigations stay network-first, with the cached shell as the offline fallback.
5. Canonical, Open Graph, Twitter, JSON-LD, `robots.txt` and `sitemap.xml` URLs point at `https://aguyzero-max.github.io/AGgems/`. If you rename the repository or add a custom domain, update those plus the live URL above.
6. GitHub Pages cannot send custom response headers, so `public/sw.js` adds `COOP: same-origin`, `COEP: require-corp` and `CORP: same-origin` to every same-origin response it serves. On the first production visit the worker claims the page and `main.tsx` reloads once (guarded by `sessionStorage`, and skipped when `window.crossOriginIsolated` is already true as on Vercel). After that reload the top-level page and the player iframe are cross-origin isolated on GitHub Pages too, so `SharedArrayBuffer` and the PSP core work without a custom server. If a browser never becomes isolated, the reload is not repeated and the bridge shows its clear “PSP needs threads” message.

### Vercel (optional, enables threaded PSP)

1. Import the same repository into Vercel. Framework preset **Vite**; build command `npm run build`; output directory `dist`. Do not set `VITE_BASE` here: Vercel serves from the domain root, so leave it unset. `vercel.json` declares the build values and headers.
2. `vercel.json` provides:
   - SPA fallback to `/index.html` for app routes, excluding static files, assets, icons, `sw.js`, `robots.txt`, `sitemap.xml`, `og-image.jpg`, `manifest.webmanifest` and `emulator-frame.html`.
   - `COOP: same-origin` + `COEP: require-corp` on every route (needed for cross-origin isolation and the PSP core).
   - `Cache-Control: public, max-age=31536000, immutable` for hashed `/assets/*`, one-week caching for icons, `must-revalidate` for `sw.js` and `emulator-frame.html`.
   - `X-Content-Type-Options: nosniff`, `X-Frame-Options: SAMEORIGIN`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy: camera=(), microphone=(), geolocation=()`.
3. Enable Vercel Web Analytics in the project dashboard if you want the optional analytics script to record anything. GitHub Pages has no `/_vercel/insights` endpoint, so on Pages the opt-in script may load but Vercel will not collect page views; the Status page only checks that the script is deliverable. No other environment variables are needed.
4. Post-deploy smoke check on either host: load the home page, deep-link `/emulator` and `/more-info`, confirm `manifest.webmanifest` and `og-image.jpg` return 200, then launch a homebrew ROM on `/emulator` and end the session. On Vercel, also check the COOP/COEP headers on `/` and `/emulator-frame.html`.

---

## Accessibility and resilience

- Semantic landmarks, skip link (`Skip to content` → `#main-content`), visible focus rings, `aria-current` on active nav items, `aria-live` for status/result text and player state, labelled icon buttons, and reduced-motion support at both the Motion and CSS levels.
- Dialogs (ROM drop, privacy preferences) use the shared `useModalFocus` hook: initial focus on the heading, Tab wrap inside the dialog, Escape and backdrop click to close, focus returned to the trigger, and body scroll lock.
- On `/emulator`, pressing `/` anywhere outside an input focuses the search field. Filter chips expose `aria-pressed`. The console list and accordions are real buttons, so Enter/Space work.
- Touch targets are at least 40 px, mobile layouts are single-column, the header collapses to a menu below 900 px, ambient effects degrade on touch and narrow screens, and short landscape phones get a compact hero. The Settings page also offers High, Balanced and Low effect levels, and Auto picks Balanced for phones and tablets and Low for save-data or low-memory devices.
- The AGgems touch controller uses real buttons with labels, pointer capture so drags do not stick, the same options in Settings and the in-game drawer, and only the controls each console has (for example NES: D-pad, A/B, Select/Start; N64: stick, D-pad, C buttons, A/B, L/R/Z, Start). MS-DOS shows a keyboard notice instead of buttons. Reduced-motion visitors skip the settings preview float and transitions.
- There is no light theme; `color-scheme: dark` and dark `theme-color` are declared, with dark-only being an explicit design decision.

---

## Design rationale

- **Restraint over spectacle.** The strongest effects (gem, primary action, status rings) get the glow, refraction and chroma. Body text and secondary cards stay quiet so the product feels premium instead of noisy.
- **Green-black, not black-black.** Backgrounds are near-black with real emerald undertone (`#050a08` → `#0a1612`); glass panels are tinted green rather than neutral grey so every surface belongs to the same material.
- **Glass that costs almost nothing.** Cursor refraction is two radial gradients driven by two CSS variables; grain is one tiny data URI; the ambient field is CSS gradients plus one small 2D canvas for glass motes. No WebGL is used, and Web Audio is created lazily only for optional sound, which keeps mid-range laptops and phones smooth and the JS payload small.
- **Continuous, never cut.** The persistent header, fixed ambient field, decoupled route stage and gem bridge mean that moving between pages feels like one surface rearranging. A short blur/lift exit is paired with a spring entrance; the next page mounts only when the old one has left, so there is no layout fight or flash.
- **Springs for touch, tweens for exits.** Anything the visitor pushes, hovers or drags uses spring physics. Anything leaving uses a fast tween so it never adds bounce or latency.
- **Honest features.** Netplay is a designed preview, not a fake room. Status numbers are real probes, including gaps on failure. Privacy is opt-in analytics with essential-only as the default close action. The emulator tells the truth about loading, errors and PSP requirements.
- **Local-first by construction.** ROM files never touch a network boundary in our code: parent → `postMessage` → blob URL inside the iframe. That is also why zero uploads is a factual claim on the Emulator page.
- **Continuity with the old site.** Name, gem motif, dark green palette, version line, tagline, page set, console focus, AGuyProductions personality and the EmulatorJS engine all remain; the version is bumped to 12.0.0 and the library lists 26 systems, with Atari 5200, TurboGrafx-16 and WonderSwan Color added to the systems the old site offered.

---

## Known limits

- No game ROMs, BIOS files, save-state cloud or accounts are included. Saves live inside EmulatorJS’s in-browser storage for the current session/browser.
- Netplay is a preview only (see above).
- Sound starts only after a click or key press unless the browser allows audible autoplay. By default the opening appears once per tab session on Home; enable “Play the opening every time Home loads” in Settings to replay it on each fresh Home load, or use the Preview button. Visitors who prefer reduced motion skip the automatic opening.
- BIOS hot swapping restarts the emulator core. Save states are restored when the core supports them; otherwise the game starts fresh. The BIOS hot-swap protocol checks use a mocked frame; real NES and Genesis cores were launched in the automated browser checks for the skin, auto-hide timing, bindings bridge, key lighting and gamepad detection.
- External controller detection and lighting were checked with simulated Gamepad API devices and synthetic connect/disconnect events, not with a physical controller. Controller names are shortened from the browser’s Gamepad id string.
- UI SFX cues are synthesized at runtime, so play them in a real browser to check volume on the target device. The intro score is the full supplied `startup.wav` with no fade or gain change; replace `public/audio/startup.{mp3,ogg}` to change it and bump `CACHE_VERSION` in `public/sw.js`.
- EmulatorJS cores load from the public CDN by default; first launch needs a connection. Self-host them for offline use.
- PSP requires a recent desktop browser with cross-origin isolation; Safari/iOS and some embedded browsers may not provide threaded WASM.
- The service worker caches the shell after the first production visit; if you change `emulator-frame.html`, bump `CACHE_VERSION` so returning visitors get the new bridge.
- Status latency is measured from the visitor’s browser, not from a global monitoring network; use a dedicated uptime monitor for server-side SLOs.
- iPhone Duo support is built from viewport and safe-area measurement only (no device sniffing). A physical Duo was not available for verification: safe-area insets, Split View detection and the installed launch screens follow Safari’s documented behaviour and were checked with simulated sizes, but not on real hardware. Split View resizing a window is indistinguishable from a small browser window, so `postureHint` is only a hint.
- Vercel Analytics only records data when the site is served with Vercel’s `/_vercel/insights` endpoint, enabled in the Vercel dashboard, and after a visitor opts in. On GitHub Pages there is no such endpoint.
- The first production visit on GitHub Pages reloads once after the service worker takes control so the page can become cross-origin isolated (needed for PSP). Later visits and the Vercel deployment do not reload. On browsers without threaded WebAssembly support the PSP core is unavailable and the iframe shows a clear message.

---

Built for **AGuyProductions** · Powered by [EmulatorJS](https://emulatorjs.org/) · Hosted on [GitHub Pages](https://aguyzero-max.github.io/AGgems/) · [Source on GitHub](https://github.com/aguyzero-max/AGgems)

Released under **CC0 1.0 Universal** (see [LICENSE](LICENSE)).
