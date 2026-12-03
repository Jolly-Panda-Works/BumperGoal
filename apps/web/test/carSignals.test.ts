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
  const [left, right] = rig.lamps;
  expect(rig.headlights.children).toHaveLength(6);
  expect(left.light.position.x).toBeLessThan(0);
  expect(right.light.position.x).toBeGreaterThan(0);
  const expectBeamAnchors = () => {
    for (const { beam, light } of rig.lamps) {
      expect(light).toBeInstanceOf(THREE.SpotLight);
      expect(light.position.y).toBeGreaterThan(0.2);
      beam.updateMatrix();
      const lens = new THREE.Vector3(0, 0.5, 0).applyMatrix4(beam.matrix);
      const turf = new THREE.Vector3(0, -0.5, 0).applyMatrix4(beam.matrix);
      expect(lens.distanceTo(light.position)).toBeLessThan(1e-6);
      expect(turf.distanceTo(light.target.position)).toBeLessThan(1e-6);
      expect(turf.y).toBeLessThan(0.02);
      expect(turf.z).toBeGreaterThan(lens.z);
    }
  };
  expectBeamAnchors();
  const idle = left.light.intensity;
  expect(effects.headlightCount).toBe(1);
  expect(rig.headlights.visible).toBe(true);
  expect(idle).toBeGreaterThan(0);

  effects.sample(0, 3, 100, false);
  const ramping = left.light.intensity;
  expect(ramping).toBeGreaterThan(idle);
  effects.sample(0, 3, 300, false);
  const peak = left.light.intensity;
  expect(peak).toBeGreaterThan(ramping);
  expect(right.light.intensity).toBe(peak);
  expectBeamAnchors();
  effects.sample(0, 0, 170, false);
  expect(left.light.intensity).toBeLessThan(peak);
  expect(left.light.intensity).toBeGreaterThan(idle);
  effects.sample(0, 0, 600, false);
  expect(left.light.intensity).toBe(idle);

  root.rotation.y = Math.PI / 2;
  root.updateMatrixWorld(true);
  expect(left.light.target.getWorldPosition(new THREE.Vector3()).x).toBeGreaterThan(2);
  effects.sample(0, 3, 400, false);
  effects.clear();
  expect(left.light.intensity).toBe(idle);
  expect(effects.headlightCount).toBe(1);
  const day = new CarSignals(false);
  const dayRig = day.attach(0, new THREE.Group());
  day.sample(0, 3, 400, false);
  expect(dayRig.headlights.visible).toBe(false);
  expect(dayRig.lamps.map(({ light }) => light.intensity)).toEqual([0, 0]);
});
