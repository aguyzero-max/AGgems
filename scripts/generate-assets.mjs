/**
 * Generates PNG app icons from public/favicon.svg.
 * Run with: npm run assets
 *
 * Sharp rasterises the SVG at high density first, then downsamples, so the
 * small sizes keep clean facet edges instead of a blurry favicon.
 */
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

const root = process.cwd();
const iconsDir = path.join(root, 'public', 'icons');
await mkdir(iconsDir, { recursive: true });

const svg = await readFile(path.join(root, 'public', 'favicon.svg'));

const targets = [
  { file: 'favicon-32.png', size: 32 },
  { file: 'apple-touch-icon.png', size: 180 },
  { file: 'icon-192.png', size: 192 },
  { file: 'icon-512.png', size: 512 },
];

for (const { file, size } of targets) {
  await sharp(svg, { density: 768 })
    .resize(size, size, { fit: 'cover' })
    .png({ compressionLevel: 9 })
    .toFile(path.join(iconsDir, file));
  console.log(`icons/${file} — ${size}×${size}`);
}

// The maskable icon uses the same full-bleed artwork: the gem sits inside the
// 80% safe zone, so platform masks never clip the silhouette.
await writeFile(path.join(iconsDir, 'maskable-512.png'), await readFile(path.join(iconsDir, 'icon-512.png')));
console.log('icons/maskable-512.png — copied from icon-512.png');
