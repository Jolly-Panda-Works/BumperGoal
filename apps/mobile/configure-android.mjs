import { copyFileSync, existsSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const android = new URL('./android/app/', import.meta.url);
const { appId } = JSON.parse(readFileSync(new URL('./capacitor.config.json', import.meta.url), 'utf8'));
const nativeActivity = new URL(`src/main/java/${appId.replaceAll('.', '/')}/MainActivity.java`, android);
copyFileSync(new URL('./native/android/MainActivity.java', import.meta.url), nativeActivity);

const theme = new URL('src/main/res/values/styles.xml', android);
const styles = readFileSync(theme, 'utf8');
if (!styles.includes('name="android:windowFullscreen"')) {
  writeFileSync(theme, styles.replace(/(<style name="AppTheme.NoActionBarLaunch"[^>]*>)/, '$1\n        <item name="android:windowFullscreen">true</item>'));
}

const manifest = new URL('src/main/AndroidManifest.xml', android);
const xml = readFileSync(manifest, 'utf8');
const activity = /<activity\b[^>]*android:name="\.MainActivity"[^>]*>/;
if (!activity.test(xml)) throw new Error('Capacitor MainActivity declaration was not found');
writeFileSync(
  manifest,
  xml.replace(/\s+android:roundIcon="@mipmap\/ic_launcher_round"/, '').replace(activity, (tag) => {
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

const mark = sharp(fileURLToPath(new URL('./native/android/launcher.webp', import.meta.url)));
const { width, height } = await mark.metadata();
if (!width || width !== height) throw new Error('Android launcher artwork must be square');

// Capacitor supplies adaptive resources with these names by default. Use the
// opaque square bitmap at every API level instead of selecting an adaptive mask.
for (const name of ['ic_launcher', 'ic_launcher_round']) {
  rmSync(new URL(`src/main/res/mipmap-anydpi-v26/${name}.xml`, android), { force: true });
}
for (const [density, size] of Object.entries({ mdpi: 48, hdpi: 72, xhdpi: 96, xxhdpi: 144, xxxhdpi: 192 })) {
  const resources = new URL(`src/main/res/mipmap-${density}/`, android);
  for (const name of ['ic_launcher_round.png', 'ic_launcher_foreground.png']) {
    rmSync(new URL(name, resources), { force: true });
  }
  const iconPath = fileURLToPath(new URL('ic_launcher.png', resources));
  await mark.clone().resize(size, size).flatten({ background: '#0e1630' }).png().toFile(iconPath);
}

// The full-resolution roster PNGs are art-production masters; the game uses the WebP avatar set.
const roster = new URL('src/main/assets/public/assets/avatars/roster/', android);
if (existsSync(roster)) {
  for (const entry of readdirSync(roster, { withFileTypes: true })) {
    if (entry.isFile() && entry.name.endsWith('.png')) rmSync(new URL(entry.name, roster));
  }
}
