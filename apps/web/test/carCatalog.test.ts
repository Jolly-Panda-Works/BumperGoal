import { expect, it } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';
import { cosmetics, carModelForTeam, legacyTeamId, resolveTeamId } from '@flickkick/config';

it('uses the fifteen Super Cars models and the exclusive variant with matching game and shop assets', () => {
  expect(cosmetics.teams).toHaveLength(16);
  expect(cosmetics.teams.slice(0, 3).map((team) => team.carModel)).toEqual([
    'super-car-07',
    'super-car-12',
    'super-car-09',
  ]);
  expect(new Set(cosmetics.teams.map((team) => team.carModel)).size).toBe(16);
  for (const team of cosmetics.teams) {
    expect(carModelForTeam(team.id)).toBe(team.carModel);
    for (const ext of ['.glb', '.webp', '-preview.webp'])
      expect(existsSync(new URL(`../public/assets/cars/${team.carModel}${ext}`, import.meta.url))).toBe(true);
  }
});

it('keeps retired choices and purchases mapped to the updated team model', () => {
  expect(legacyTeamId('team_forest')).toBe('team_ocean');
  expect(carModelForTeam('team_forest')).toBe('super-car-09');
  expect(resolveTeamId('missing')).toBe('team_volt');
});

it('imports all Super Cars GLBs with four rolling wheels and the shared collider length', () => {
  for (const team of cosmetics.teams) {
    const data = readFileSync(new URL(`../public/assets/cars/${team.carModel}.glb`, import.meta.url));
    const json = JSON.parse(data.subarray(20, 20 + data.readUInt32LE(12)).toString());
    expect(json.images.length).toBeGreaterThan(0);
    expect(json.nodes.filter((node: { name?: string }) => node.name?.startsWith('wheel_')).length).toBe(4);
    const bounds = json.meshes.flatMap((mesh: { primitives: { attributes: { POSITION: number } }[] }) =>
      mesh.primitives.map((primitive) => json.accessors[primitive.attributes.POSITION]),
    );
    const min = Math.min(...bounds.map((a: { min: number[] }) => a.min[2]));
    const max = Math.max(...bounds.map((a: { max: number[] }) => a.max[2]));
    expect(max - min).toBeCloseTo(1.42, 4);
  }
});
