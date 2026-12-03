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

// Match the existing emblem with the rendered lettering for each reading direction.
for (const [language, letteringWidth] of [
  ['fa', 590],
  ['en', 730],
]) {
  const source = new URL(`../art-source/masters/fk_logo_title_${language}.png`, import.meta.url);
  const lettering = await sharp(fileURLToPath(source))
    .resize({ width: letteringWidth })
    .png()
    .toBuffer({ resolveWithObject: true });
  const emblemSize = 190;
  const badge = await sharp(mark).resize(emblemSize, emblemSize).png().toBuffer();
  const padding = 8;
  const gap = 13;
  const height = Math.max(emblemSize, lettering.info.height);
  const rtl = language === 'fa';
  const composite = sharp({
    create: {
      width: lettering.info.width + emblemSize + gap + padding * 2,
      height: height + padding * 2,
      channels: 4,
      background: '#0000',
    },
  }).composite([
    {
      input: badge,
      left: padding + (rtl ? lettering.info.width + gap : 0),
      top: padding + Math.floor((height - emblemSize) / 2),
    },
    {
      input: lettering.data,
      left: padding + (rtl ? 0 : emblemSize + gap),
      top: padding + Math.floor((height - lettering.info.height) / 2),
    },
  ]);
  await composite.webp({ quality: 92 }).toFile(output(`assets/brand/bumper-goal-title-${language}.webp`));
}
