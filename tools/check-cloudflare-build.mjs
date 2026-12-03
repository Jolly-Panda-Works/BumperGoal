import { readdir, stat, readFile } from 'node:fs/promises';
import { resolve, relative } from 'node:path';

const root = resolve(import.meta.dirname, '../apps/web/dist');
const files = [];
async function walk(directory) {
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const path = resolve(directory, entry.name);
    if (entry.isDirectory()) await walk(path);
    else files.push({ path, size: (await stat(path)).size });
  }
}
await walk(root);
const { balls, teams } = JSON.parse(
  await readFile(new URL('../packages/config/data/cosmetics.json', import.meta.url), 'utf8'),
);
const carAssets = [...new Set(teams.map((team) => team.carModel))].flatMap((model) =>
  ['.glb', '.webp', '-preview.webp'].map((suffix) => `assets/cars/${model}${suffix}`),
);
if (files.length > 20_000) throw new Error(`Pages file limit exceeded: ${files.length}`);
for (const file of files) {
  if (file.size > 25 * 1024 * 1024) {
    throw new Error(`Pages 25 MiB asset limit exceeded: ${relative(root, file.path)}`);
  }
}
for (const path of [
  'index.html',
  '_redirects',
  'manifest.webmanifest',
  'favicon.png',
  'apple-touch-icon.png',
  'icon-192.png',
  'icon-512.png',
  'icon-maskable-512.png',
  'assets/brand/bumper-goal-mark.webp',
  'assets/brand/bumper-goal-title-fa.webp',
  'assets/brand/bumper-goal-title-en.webp',
  'assets/fonts/Mikhak-VF.woff2',
  'assets/home/toy-stadium-white.webp',
  'assets/home/toy-icons.webp',
  'assets/home/loading-stadium.webp',
  'assets/arcade/panel-skin.webp',
  'assets/arcade/surfaces/football-scoreboard.webp',
  ...[
    'button-blue',
    'button-gold',
    'button-red',
    'button-teal',
    'panel-modal',
    'panel-card',
    'panel-featured',
    'panel-hud',
  ].map((asset) => `assets/arcade/surfaces/${asset}.webp`),
  ...[
    'formation-pitch',
    'portrait-frame',
    'slider-rail',
    'slider-fill',
    'slider-thumb',
    'switch-frame-off',
    'switch-frame-on',
    'switch-thumb-off',
    'switch-thumb-on',
  ].map((asset) => `assets/arcade/controls/${asset}.webp`),
  ...[
    'back',
    'close',
    'plus',
    'check',
    'edit',
    'lock',
    'globe',
    'users',
    'star',
    'mic',
    'mic-off',
    'speaker-on',
    'speaker-off',
    'offline',
    'info',
    'bolt',
  ].map((asset) => `assets/arcade/utility/${asset}.webp`),
  'assets/arcade/lobby-art.webp',
  'assets/arcade/garage-art.webp',
  ...[
    'audio',
    'ball',
    'car',
    'clock',
    'coins',
    'friendly',
    'garage',
    'helmet',
    'invite',
    'league',
    'lobby-garage',
    'lobby-league',
    'lobby-play',
    'lobby-reward',
    'lobby-settings',
    'lobby-shop',
    'match',
    'paint',
    'pause',
    'practice',
    'reward',
    'settings',
    'shop',
    'stadium',
    'standings',
    'target',
    'tools',
    'wheel',
    'xp',
  ].map((icon) => `assets/arcade/icons/${icon}.webp`),
  ...['gameplay', 'audio', 'messages', 'account', 'other'].map((section) => `assets/arcade/settings/${section}.webp`),
  ...['coins', 'gems'].flatMap((currency) =>
    Array.from({ length: 6 }, (_, index) => `assets/arcade/packs/${currency}-${index + 1}.webp`),
  ),
  ...['search', 'reward', 'reveal'].map((motion) => `assets/arcade/motion/${motion}.webp`),
  ...[...new Set(teams.map((team) => team.carModel)), ...balls.map((ball) => ball.id), 'stadium-art'].map(
    (asset) => `assets/arcade/catalog/${asset}.webp`,
  ),
  ...carAssets,
]) {
  if (!(await stat(resolve(root, path))).isFile()) throw new Error(`Missing deployment asset: ${path}`);
}
if (!(await readFile(resolve(root, '_redirects'), 'utf8')).includes('/* /index.html 200')) {
  throw new Error('SPA route fallback is missing');
}
const largest = files.reduce((a, b) => (a.size > b.size ? a : b));
const total = files.reduce((sum, file) => sum + file.size, 0);
console.log(`Cloudflare Pages ready: ${files.length} files, ${(total / 1024 / 1024).toFixed(1)} MiB total.`);
console.log(`Largest asset: ${relative(root, largest.path)} (${(largest.size / 1024 / 1024).toFixed(2)} MiB).`);
console.log('SPA routing, font, menu art and all configured car assets verified.');
