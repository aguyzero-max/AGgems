/**
 * Generates PNG app icons and iPhone Duo launch (splash) screens from
 * public/favicon.svg.
 * Run with: npm run assets
 *
 * Sharp rasterises the SVG at high density first, then downsamples, so the
 * small sizes keep clean facet edges instead of a blurry favicon.
 *
 * The splash screens are the same gem on the site's deep green-black glass
 * gradient. They are sized in physical pixels (CSS size × 3, the Duo's pixel
 * ratio) and referenced from index.html with apple-touch-startup-image media
 * queries for the outer display (466 × 678 CSS px) and the inner display
 * (626 × 890 / 890 × 626 CSS px).
 */
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

const root = process.cwd();
const iconsDir = path.join(root, 'public', 'icons');
const splashDir = path.join(root, 'public', 'splash');
await mkdir(iconsDir, { recursive: true });
await mkdir(splashDir, { recursive: true });

const svgBuffer = await readFile(path.join(root, 'public', 'favicon.svg'));
const svg = svgBuffer.toString('utf8');

const targets = [
  { file: 'favicon-32.png', size: 32 },
  { file: 'apple-touch-icon.png', size: 180 },
  { file: 'icon-192.png', size: 192 },
  { file: 'icon-512.png', size: 512 },
];

for (const { file, size } of targets) {
  await sharp(svgBuffer, { density: 768 })
    .resize(size, size, { fit: 'cover' })
    .png({ compressionLevel: 9 })
    .toFile(path.join(iconsDir, file));
  console.log(`icons/${file} — ${size}×${size}`);
}

// The maskable icon uses the same full-bleed artwork: the gem sits inside the
// 80% safe zone, so platform masks never clip the silhouette.
await writeFile(path.join(iconsDir, 'maskable-512.png'), await readFile(path.join(iconsDir, 'icon-512.png')));
console.log('icons/maskable-512.png — copied from icon-512.png');

// ── Launch screens ──────────────────────────────────────────────────────────
// Take the gem artwork out of favicon.svg (drop its square background, halo
// and border so only the faceted stone and sparkle remain).
const gemInner = svg
  .replace(/^[\s\S]*?<svg[^>]*>/, '')
  .replace(/<\/svg>\s*$/, '')
  .replace(/<rect width="64" height="64" fill="url\(#bg\)" \/>/, '')
  .replace(/<circle cx="32" cy="31" r="29" fill="url\(#halo\)" \/>/, '')
  .replace(/<rect x="0\.5" y="0\.5"[^>]*\/>/, '');

function splashSvg(width, height) {
  const short = Math.min(width, height);
  const gem = Math.round(short * 0.36);
  const gx = Math.round((width - gem) / 2);
  const gy = Math.round((height - gem) / 2);
  // No text in the artwork: the launch image is drawn by the OS with whatever
  // fonts exist there, and a missing font would show as empty boxes. The gem
  // alone matches the app icon and the Home hero.
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
  <defs>
    <radialGradient id="splash-bg" cx="50%" cy="40%" r="78%">
      <stop offset="0" stop-color="#0d3b2b"/>
      <stop offset="0.45" stop-color="#071a13"/>
      <stop offset="1" stop-color="#050a08"/>
    </radialGradient>
    <radialGradient id="splash-halo" cx="50%" cy="50%" r="50%">
      <stop offset="0" stop-color="#4af0b4" stop-opacity="0.3"/>
      <stop offset="0.5" stop-color="#2bd79d" stop-opacity="0.08"/>
      <stop offset="1" stop-color="#4af0b4" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect width="${width}" height="${height}" fill="url(#splash-bg)"/>
  <circle cx="${width / 2}" cy="${gy + gem / 2}" r="${gem * 0.95}" fill="url(#splash-halo)"/>
  <svg x="${gx}" y="${gy}" width="${gem}" height="${gem}" viewBox="0 0 64 64">${gemInner}</svg>
</svg>`;
}

// Logical CSS sizes × 3 (Super Retina). Same names are used in index.html.
const splashTargets = [
  { file: 'splash-1398x2034.png', width: 1398, height: 2034 }, // outer, portrait 466×678
  { file: 'splash-2034x1398.png', width: 2034, height: 1398 }, // outer, landscape
  { file: 'splash-1878x2670.png', width: 1878, height: 2670 }, // inner, portrait 626×890
  { file: 'splash-2670x1878.png', width: 2670, height: 1878 }, // inner, landscape 890×626
];

for (const { file, width, height } of splashTargets) {
  await sharp(Buffer.from(splashSvg(width, height)), { density: 96 })
    .png({ compressionLevel: 9 })
    .toFile(path.join(splashDir, file));
  console.log(`splash/${file} — ${width}×${height}`);
}
