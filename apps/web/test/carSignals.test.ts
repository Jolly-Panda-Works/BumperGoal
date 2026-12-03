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

it('keeps low beams on at night and smoothly boosts them as the car moves', () => {
  const root = new THREE.Group();
  const effects = new CarSignals(true);
  const rig = effects.attach(0, root);
  effects.updateCounts();
  const idle = rig.light.intensity;
  expect(effects.headlightCount).toBe(1);
  expect(rig.beam.visible).toBe(true);
  expect(idle).toBeGreaterThan(0);

  effects.sample(0, 3, 100, false);
  const ramping = rig.light.intensity;
  expect(ramping).toBeGreaterThan(idle);
  effects.sample(0, 3, 300, false);
  const peak = rig.light.intensity;
  expect(peak).toBeGreaterThan(ramping);
  effects.sample(0, 0, 170, false);
  expect(rig.light.intensity).toBeLessThan(peak);
  expect(rig.light.intensity).toBeGreaterThan(idle);
  effects.sample(0, 0, 600, false);
  expect(rig.light.intensity).toBe(idle);

  root.rotation.y = Math.PI / 2;
  root.updateMatrixWorld(true);
  expect(rig.light.target.getWorldPosition(new THREE.Vector3()).x).toBeGreaterThan(2);
  effects.sample(0, 3, 400, false);
  effects.clear();
  expect(rig.light.intensity).toBe(idle);
  expect(effects.headlightCount).toBe(1);
  const day = new CarSignals(false);
  const dayRig = day.attach(0, new THREE.Group());
  day.sample(0, 3, 400, false);
  expect(dayRig.headlights.visible).toBe(false);
  expect(dayRig.light.intensity).toBe(0);
});
