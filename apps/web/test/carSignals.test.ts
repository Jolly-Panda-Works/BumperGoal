import { expect, it } from 'vitest';
import * as THREE from 'three';
import { CarSignals, nightForMatch } from '../src/game/CarSignals';

it('chooses a stable mix of day and night without depending on advanced gameplay RNG', () => {
  const choices = Array.from({ length: 1000 }, (_, i) => nightForMatch(i, `match-${i}`));
  const nights = choices.filter(Boolean).length;
  expect(nights).toBeGreaterThan(180);
  expect(nights).toBeLessThan(320);
  expect(nightForMatch(1, 'same-match')).toBe(nightForMatch(999, 'same-match'));
});

it('honks only for two cars and throttles contact noise', () => {
  const effects = new CarSignals(false);
  effects.attach(0, new THREE.Group());
  effects.attach(1, new THREE.Group());
  expect(effects.collision([0], 1000)).toBe(false);
  expect(effects.collision([0, 6], 1000)).toBe(false);
  expect(effects.collision([0, 1], 1000)).toBe(true);
  expect(effects.collision([0, 1], 1100)).toBe(false);
  expect(effects.hornCount).toBe(1);
});

it('lights the path ahead only when a car moves at night and clears all lamps on kickoff', () => {
  const root = new THREE.Group(),
    effects = new CarSignals(true),
    rig = effects.attach(0, root);
  effects.sample(0, true);
  effects.updateCounts();
  expect(rig.headlights.visible).toBe(true);
  expect(rig.beam.visible).toBe(true);
  expect(rig.light.intensity).toBeGreaterThan(0);
  expect(rig.light.target.position.z).toBeGreaterThan(rig.light.position.z);
  root.rotation.y = Math.PI / 2;
  root.updateMatrixWorld(true);
  expect(rig.light.target.getWorldPosition(new THREE.Vector3()).x).toBeGreaterThan(4);
  effects.sample(0, false);
  expect(rig.light.intensity).toBe(0);
  effects.collision([0, 0], 1200);
  effects.clear();
  expect(effects.headlightCount).toBe(0);
  const day = new CarSignals(false),
    dayRig = day.attach(0, new THREE.Group());
  day.sample(0, true);
  expect(dayRig.headlights.visible).toBe(false);
});
