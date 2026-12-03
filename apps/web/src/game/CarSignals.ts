import * as THREE from 'three';
import { headlightBeamTexture, lightCurve, radialLightTexture } from './NightLighting';

/** Presentation-only random choice, stable for both clients and independent of physics RNG. */
export function nightForMatch(seed: number, matchId: string): boolean {
  // Match IDs survive reconnects even if the gameplay RNG has already advanced.
  let hash = ((matchId ? 0 : seed) ^ 2166136261) >>> 0;
  for (const letter of matchId) hash = Math.imul(hash ^ letter.charCodeAt(0), 16777619) >>> 0;
  hash ^= hash >>> 16;
  return (hash >>> 0) % 4 === 0;
}

export interface SignalRig {
  headlights: THREE.Group;
  beam: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>;
  glow: THREE.SpriteMaterial;
  level: number;
  light: THREE.SpotLight;
}

/** Local +Z is the car's nose; every lamp and target turns with its heading. */
export class CarSignals {
  private rigs = new Map<number, SignalRig>();
  private lastHorn = -Infinity;
  headlightCount = 0;
  peakIntensity = 0;
  private glowTexture?: THREE.DataTexture;
  private beamTexture?: THREE.DataTexture;
  hornCount = 0;

  constructor(private night: boolean) {}

  attach(index: number, root: THREE.Group): SignalRig {
    const headlights = new THREE.Group();
    headlights.name = 'headlights';
    const texture = (this.glowTexture ??= radialLightTexture());
    const glow = new THREE.SpriteMaterial({
      map: texture,
      color: 0xffdd85,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      toneMapped: false,
    });
    const lenses = new THREE.MeshBasicMaterial({ color: 0xffedb5, toneMapped: false });
    for (const x of [-0.28, 0.28]) {
      const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.062, 10, 8), lenses);
      lamp.position.set(x, 0.255, 0.705);
      const halo = new THREE.Sprite(glow);
      halo.position.set(x, 0.27, 0.75);
      halo.scale.setScalar(0.44);
      headlights.add(lamp, halo);
    }
    root.add(headlights);

    const light = new THREE.SpotLight(0xffebad, 0, 5, Math.PI / 5.7, 0.82, 2);
    light.position.set(0, 0.38, 0.74);
    const target = new THREE.Object3D();
    target.position.set(0, 0, 2.9);
    light.target = target;
    root.add(target, light);

    // Keep a soft pool along the turf even where mobile shading is simplified.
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
    beam.name = 'headlight-ground-beam';
    beam.rotation.x = -Math.PI / 2;
    beam.position.y = 0.016;
    root.add(beam);
    const rig = { headlights, beam, glow, light, level: 0 };
    this.apply(rig, 0);
    this.rigs.set(index, rig);
    return rig;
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
    rig.beam.visible = this.night;
    rig.light.intensity = this.night ? 2.6 + 10 * boost : 0;
    rig.glow.opacity = 0.42 + 0.48 * boost;
    rig.beam.material.opacity = 0.28 + 0.47 * boost;
    rig.beam.scale.set(1.18 + 0.54 * boost, 2.05 + 2.3 * boost, 1);
    rig.beam.position.z = 0.69 + rig.beam.scale.y / 2;
  }

  updateCounts(): void {
    this.headlightCount = 0;
    this.peakIntensity = 0;
    for (const rig of this.rigs.values()) {
      if (rig.headlights.visible) this.headlightCount++;
      this.peakIntensity = Math.max(this.peakIntensity, rig.light.intensity);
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
