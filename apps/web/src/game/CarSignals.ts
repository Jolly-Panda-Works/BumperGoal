import * as THREE from 'three';
import { headlightBeamTexture, lightCurve } from './NightLighting';

/** Presentation-only random choice, stable for both clients and independent of physics RNG. */
export function nightForMatch(seed: number, matchId: string): boolean {
  // Match IDs survive reconnects even if the gameplay RNG has already advanced.
  let hash = ((matchId ? 0 : seed) ^ 2166136261) >>> 0;
  for (const letter of matchId) hash = Math.imul(hash ^ letter.charCodeAt(0), 16777619) >>> 0;
  hash ^= hash >>> 16;
  return (hash >>> 0) % 4 === 0;
}

interface Headlight {
  beam: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>;
  light: THREE.SpotLight;
}

export interface SignalRig {
  headlights: THREE.Group;
  lamps: [Headlight, Headlight];
  level: number;
}

/** Local +Z is the car's nose; every lamp and target turns with its heading. */
export class CarSignals {
  private rigs = new Map<number, SignalRig>();
  private lastHorn = -Infinity;
  headlightCount = 0;
  peakIntensity = 0;
  private beamTexture?: THREE.DataTexture;
  hornCount = 0;

  constructor(private night: boolean) {}

  attach(index: number, root: THREE.Group): SignalRig {
    const headlights = new THREE.Group();
    headlights.name = 'headlights';
    root.add(headlights);
    const lamps: SignalRig['lamps'] = [
      this.makeHeadlight(headlights, -0.28),
      this.makeHeadlight(headlights, 0.28),
    ];
    const rig = { headlights, lamps, level: 0 };
    this.apply(rig, 0);
    this.rigs.set(index, rig);
    return rig;
  }

  private makeHeadlight(group: THREE.Group, x: number): Headlight {
    const light = new THREE.SpotLight(0xffebad, 0, 5, Math.PI / 13, 0.82, 2);
    light.position.set(x, 0.255, 0.72);
    // Keep the sloped beam visible even where mobile shading is simplified.
    const beam = new THREE.Mesh(
      new THREE.PlaneGeometry(1, 1),
      new THREE.MeshBasicMaterial({
        map: (this.beamTexture ??= headlightBeamTexture()),
        color: 0xffe6c1,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        toneMapped: false,
      }),
    );
    beam.name = 'headlight-beam';
    group.add(light, light.target, beam);
    return { beam, light };
  }

  collision(indices: readonly number[], now: number): boolean {
    if (indices.length !== 2 || indices[0] === indices[1] || indices.some((index) => !this.rigs.has(index)))
      return false;
    if (now - this.lastHorn < 450) return false;
    this.lastHorn = now;
    this.hornCount++;
    return true;
  }

  sample(index: number, speed: number, deltaMs: number, reducedMotion: boolean): void {
    const rig = this.rigs.get(index);
    if (!rig || !this.night) return;
    const target = THREE.MathUtils.smoothstep(speed, 0.16, 2.6);
    // Keep a short fade even in reduced motion, without overshoot or flicker.
    const duration = reducedMotion ? 140 : target > rig.level ? 380 : 540;
    const step = deltaMs / duration;
    rig.level += THREE.MathUtils.clamp(target - rig.level, -step, step);
    this.apply(rig, lightCurve('boost', rig.level));
  }

  private apply(rig: SignalRig, boost: number): void {
    rig.headlights.visible = this.night;
    for (const { beam, light } of rig.lamps) {
      light.intensity = this.night ? 1.3 + 5 * boost : 0;
      beam.material.opacity = 0.28 + 0.47 * boost;
      const reach = 2.05 + 2.3 * boost;
      const landingHeight = 0.016;
      const drop = light.position.y - landingHeight;
      // Texture +Y is the narrow end. Keep it fixed at the lens as the beam lengthens.
      beam.rotation.x = -Math.PI / 2 + Math.atan2(drop, reach);
      beam.scale.set(0.52 + 0.14 * boost, Math.hypot(reach, drop), 1);
      beam.position.set(light.position.x, (light.position.y + landingHeight) / 2, light.position.z + reach / 2);
      light.target.position.set(light.position.x, landingHeight, light.position.z + reach);
    }
  }

  updateCounts(): void {
    this.headlightCount = 0;
    this.peakIntensity = 0;
    for (const rig of this.rigs.values()) {
      if (rig.headlights.visible) this.headlightCount++;
      const [left, right] = rig.lamps;
      this.peakIntensity = Math.max(this.peakIntensity, left.light.intensity + right.light.intensity);
    }
  }

  clear(): void {
    for (const rig of this.rigs.values()) {
      rig.level = 0;
      this.apply(rig, 0);
    }
    this.lastHorn = -Infinity;
    this.updateCounts();
  }
}
