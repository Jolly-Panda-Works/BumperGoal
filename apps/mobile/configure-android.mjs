import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const android = new URL('./android/app/', import.meta.url);
const manifest = new URL('src/main/AndroidManifest.xml', android);
const xml = readFileSync(manifest, 'utf8');
const activity = /<activity\b[^>]*android:name="\.MainActivity"[^>]*>/;
if (!activity.test(xml)) throw new Error('Capacitor MainActivity declaration was not found');
writeFileSync(
  manifest,
  xml.replace(activity, (tag) => {
    const attributes = tag.replace(/\s+android:screenOrientation="[^"]*"/g, '');
    return attributes.replace(/>$/, ' android:screenOrientation="sensorLandscape">');
  }),
);

const version = process.env.BUMPER_VERSION ?? '1.0.0';
const code = process.env.BUMPER_VERSION_CODE ?? '1';
if (!/^\d+\.\d+\.\d+$/.test(version) || !/^[1-9]\d*$/.test(code) || Number(code) > 2100000000) {
  throw new Error('Invalid Android version or version code');
}
const buildFile = new URL('build.gradle', android);
writeFileSync(
  buildFile,
  readFileSync(buildFile, 'utf8')
    .replace(/versionCode \d+/, `versionCode ${code}`)
    .replace(/versionName "[^"]*"/, `versionName "${version}"`),
);

const mark = fileURLToPath(new URL('../web/public/favicon.svg', import.meta.url));
const background = '#0e1630';
writeFileSync(
  new URL('src/main/res/values/ic_launcher_background.xml', android),
  `<?xml version="1.0" encoding="utf-8"?>
<resources>
    <color name="ic_launcher_background">${background}</color>
</resources>
`,
);

for (const [density, size] of Object.entries({ mdpi: 48, hdpi: 72, xhdpi: 96, xxhdpi: 144, xxxhdpi: 192 })) {
  const iconPath = (name) => fileURLToPath(new URL(`src/main/res/mipmap-${density}/${name}.png`, android));
  for (const name of ['ic_launcher', 'ic_launcher_round']) {
    await sharp(mark, { density: 288 }).resize(size, size).png().toFile(iconPath(name));
  }

  // The 108 dp adaptive layer is masked to 72 dp and can shift in the launcher.
  // Leave the badge inside the central 66 dp safe area.
  const layer = (size * 108) / 48;
  const inner = Math.round((size * 66) / 48);
  const pad = Math.floor((layer - inner) / 2);
  await sharp(mark, { density: 288 })
    .resize(inner, inner)
    .extend({ top: pad, bottom: layer - inner - pad, left: pad, right: layer - inner - pad, background: '#0000' })
    .png()
    .toFile(iconPath('ic_launcher_foreground'));
}
