// Render browser, install and in-game icons from the Bumper Goal badge.
import sharp from 'sharp';
import { fileURLToPath } from 'node:url';

const publicDir = new URL('../apps/web/public/', import.meta.url);
const mark = fileURLToPath(new URL('assets/brand/bumper-goal-mark.png', publicDir));
const output = (file) => fileURLToPath(new URL(file, publicDir));
const background = '#0e1630';

for (const [size, file] of [
  [32, 'favicon.png'],
  [192, 'icon-192.png'],
  [512, 'icon-512.png'],
  [180, 'apple-touch-icon.png'],
]) {
  const icon = sharp(mark).resize(size, size);
  if (size === 180) icon.flatten({ background });
  await icon.png({ compressionLevel: 9 }).toFile(output(file));
}

// Keep the full badge inside the maskable icon's central safe zone.
await sharp(mark)
  .resize(400, 400)
  .extend({ top: 56, bottom: 56, left: 56, right: 56, background })
  .flatten({ background })
  .png({ compressionLevel: 9 })
  .toFile(output('icon-maskable-512.png'));

await sharp(mark).resize(256, 256).webp({ quality: 92 }).toFile(output('assets/brand/bumper-goal-mark.webp'));
