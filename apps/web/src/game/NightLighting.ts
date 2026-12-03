import * as THREE from 'three';
import curves from './nightLightCurves.json' with { type: 'json' };

// Rive CLI captures the center pixel of each timeline frame at regular intervals.
export function lightCurve(name: keyof typeof curves, progress: number): number {
  const values = curves[name];
  const frame = THREE.MathUtils.clamp(progress, 0, 1) * (values.length - 1);
  const left = Math.floor(frame);
  return THREE.MathUtils.lerp(values[left]!, values[Math.ceil(frame)]!, frame - left) / 255;
}

function lightTexture(opacityAt: (x: number, y: number) => number): THREE.DataTexture {
  const size = 64;
  const pixels = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const i = (y * size + x) * 4;
      const alpha = opacityAt((2 * x + 1) / size - 1, (y + 0.5) / size);
      pixels.set([255, 255, 255, Math.round(255 * alpha)], i);
    }
  }
  const texture = new THREE.DataTexture(pixels, size, size);
  texture.magFilter = THREE.LinearFilter;
  texture.minFilter = THREE.LinearFilter;
  texture.needsUpdate = true;
  return texture;
}

export function radialLightTexture(): THREE.DataTexture {
  return lightTexture((x, y) => (1 - THREE.MathUtils.smoothstep(Math.hypot(x, 2 * y - 1), 0.1, 1)) ** 2);
}

export function headlightBeamTexture(): THREE.DataTexture {
  return lightTexture((x, y) => {
    const distance = 1 - y;
    const spread = THREE.MathUtils.lerp(0.26, 0.98, distance);
    const edge = 1 - THREE.MathUtils.smoothstep(Math.abs(x) / spread, 0.35, 1);
    const falloff = 1 - THREE.MathUtils.smoothstep(distance, 0.1, 1);
    return edge * falloff * THREE.MathUtils.lerp(0.4, 1, THREE.MathUtils.smoothstep(distance, 0, 0.04));
  });
}

type Floodlight = { glow: THREE.Sprite; lamps: THREE.MeshBasicMaterial; light: THREE.DirectionalLight };

export class StadiumLighting {
  private banks: Floodlight[] = [];
  private glowTexture = radialLightTexture();
  private steel = new THREE.MeshStandardMaterial({ color: 0x263e63, roughness: 0.62 });

  constructor(scene: THREE.Scene, key: THREE.DirectionalLight) {
    for (const x of [-4.75, 4.75]) {
      for (const z of [-5.7, 5.7]) {
        const mast = new THREE.Mesh(new THREE.BoxGeometry(0.13, 2.45, 0.16), this.steel);
        mast.position.set(x, 1.15, z);
        scene.add(mast);

        const fixture = new THREE.Group();
        fixture.position.set(x, 2.4, z);
        fixture.lookAt(x * 0.35, 0, z * 0.62);
        const box = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.46, 0.16), this.steel);
        fixture.add(box);
        const lamps = new THREE.MeshBasicMaterial({ color: 0xedf8ff, toneMapped: false });
        const bulb = new THREE.BoxGeometry(0.24, 0.13, 0.055);
        for (const row of [-1, 1]) {
          for (const column of [-1, 0, 1]) {
            const panel = new THREE.Mesh(bulb, lamps);
            panel.position.set(column * 0.28, row * 0.1, 0.092);
            fixture.add(panel);
          }
        }
        scene.add(fixture);
        const glow = new THREE.Sprite(
          new THREE.SpriteMaterial({
            map: this.glowTexture,
            color: 0x98d6ff,
            transparent: true,
            depthWrite: false,
            blending: THREE.AdditiveBlending,
            toneMapped: false,
          }),
        );
        glow.position.copy(fixture.position);
        glow.position.x *= 0.985;
        glow.scale.set(1.7, 1.2, 1);
        scene.add(glow);

        // One dominant bank casts the field's directional shadows. The other banks fill them.
        const light = x < 0 && z > 0 ? key : new THREE.DirectionalLight(0xc0e2ff);
        light.position.set(x * 1.45, 11, z * 1.45);
        if (light !== key) scene.add(light);
        this.banks.push({ glow, lamps, light });
      }
    }
  }

  update(nowMs: number, reducedMotion: boolean): void {
    this.banks.forEach(({ glow, lamps, light }, index) => {
      const phase = reducedMotion ? 0.5 : lightCurve('stadium', ((nowMs + index * 710) % 4000) / 4000);
      glow.material.opacity = 0.55 + phase * 0.14;
      lamps.color.setRGB(0.68 + phase * 0.12, 0.86 + phase * 0.08, 1);
      light.intensity = (light.castShadow ? 1.12 : 0.22) + phase * 0.055;
    });
  }

  dispose(): void {
    for (const { glow } of this.banks) glow.material.dispose();
    this.glowTexture.dispose();
  }
}
