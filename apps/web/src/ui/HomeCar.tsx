import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { assetUrl } from '../game/art';
import { cosmetics } from '@flickkick/config';

/** Static showroom rendering of the equipped model; its camera preserves proportions. */
export default function HomeCar({
  model,
  onReady,
  lobbyLighting = false,
  spotlight,
  angle,
}: {
  model: string;
  onReady?: (model: string) => void;
  lobbyLighting?: boolean;
  spotlight?: number;
  angle?: { yaw: number; pitch: number };
}) {
  const ref = useRef<HTMLDivElement>(null);
  const angleRef = useRef(angle);
  const redrawRef = useRef<() => void>(() => {});
  useEffect(() => {
    angleRef.current = angle;
    redrawRef.current();
  }, [angle]);
  useEffect(() => {
    const host = ref.current!;
    let disposed = false;
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
    } catch {
      onReady?.(model);
      return;
    }
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.NeutralToneMapping;
    renderer.toneMappingExposure = lobbyLighting ? 1.04 : 1.1;
    renderer.setClearColor(0, 0);
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(lobbyLighting ? 25 : 29, 1, 0.01, 50);
    const reflections = lobbyLighting ? new THREE.PMREMGenerator(renderer) : undefined;
    const showroom = reflections ? new RoomEnvironment() : undefined;
    const environmentMap = showroom && reflections?.fromScene(showroom, 0.08);
    if (environmentMap) {
      scene.environment = environmentMap.texture;
      scene.environmentIntensity = 0.48;
    }
    showroom?.dispose();
    reflections?.dispose();
    // Match the warm sunlight and softer sky fill of the lobby stadium.
    scene.add(new THREE.HemisphereLight(0xe4eeff, lobbyLighting ? 0x947046 : 0x928254, lobbyLighting ? 0.94 : 1.55));
    const sun = new THREE.DirectionalLight(lobbyLighting ? 0xffd5a3 : 0xffdfb0, lobbyLighting ? 3.2 : 2.4);
    if (lobbyLighting) sun.position.set(1, 5, 3);
    else sun.position.set(-3, 5, 2);
    scene.add(sun);
    const skyBounce = new THREE.DirectionalLight(0xdbe7ff, 0.45);
    skyBounce.position.set(3, 2, -3);
    scene.add(skyBounce);
    if (lobbyLighting) {
      const frontFill = new THREE.DirectionalLight(0xb6dfff, 0.85);
      frontFill.position.set(-2, 1.1, 4);
      scene.add(frontFill);
    }
    if (spotlight !== undefined) {
      sun.intensity = 1.15;
      const stageLight = new THREE.DirectionalLight(spotlight, 4);
      stageLight.position.set(-1.5, 5, 2.5);
      scene.add(stageLight);
    }
    let root: THREE.Object3D | undefined;
    let settled = false;
    const finish = (rendered: boolean) => {
      if (settled) return;
      settled = true;
      clearTimeout(timeout);
      if (rendered) host.dataset.ready = 'true';
      onReady?.(model);
    };
    const timeout = setTimeout(() => finish(false), 12_000);
    const disposeTree = (tree: THREE.Object3D) => {
      const textures = new Set<THREE.Texture>();
      tree.traverse((o) => {
        if (o instanceof THREE.Mesh) {
          o.geometry.dispose();
          for (const m of Array.isArray(o.material) ? o.material : [o.material]) {
            for (const v of Object.values(m)) if (v instanceof THREE.Texture) textures.add(v);
            m.dispose();
          }
        }
      });
      textures.forEach((t) => t.dispose());
    };
    const render = () => {
      const w = host.clientWidth,
        h = host.clientHeight;
      if (!root || !w || !h) return;
      renderer.setSize(w, h);
      camera.aspect = w / h;
      // The stadium horizon is near mid-frame: view the car almost at pitch level.
      const view = angleRef.current;
      const direction = view
        ? new THREE.Vector3().setFromSphericalCoords(
            1,
            THREE.MathUtils.degToRad(90 - view.pitch),
            THREE.MathUtils.degToRad(view.yaw),
          )
        : (lobbyLighting ? new THREE.Vector3(-3.2, 0.68, 2.3) : new THREE.Vector3(-1.5, 0.35, 2.2)).normalize();
      camera.position.copy(direction);
      camera.lookAt(0, 0, 0);
      // Fit all eight model bounds in camera space, leaving a 10% safe border.
      const box = new THREE.Box3().setFromObject(root);
      const rotation = camera.quaternion.clone().invert();
      const tan = Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2) * 0.9;
      let distance = 0;
      for (const x of [box.min.x, box.max.x])
        for (const y of [box.min.y, box.max.y])
          for (const z of [box.min.z, box.max.z]) {
            const p = new THREE.Vector3(x, y, z).applyQuaternion(rotation);
            distance = Math.max(distance, p.z + Math.abs(p.x) / (tan * camera.aspect), p.z + Math.abs(p.y) / tan);
          }
      if (model.startsWith('ball:')) distance = 1.08 / Math.sin(THREE.MathUtils.degToRad(camera.fov) / 2);
      camera.position.copy(direction.multiplyScalar(distance));
      camera.lookAt(0, 0, 0);
      camera.updateProjectionMatrix();
      renderer.render(scene, camera);
      finish(true);
    };
    redrawRef.current = render;
    host.appendChild(renderer.domElement);
    const observer = new ResizeObserver(render);
    observer.observe(host);
    if (model.startsWith('ball:')) {
      const definition = cosmetics.balls.find((ball) => ball.id === model.slice(5)) ?? cosmetics.balls[0]!;
      const ball = new THREE.Mesh(
        new THREE.SphereGeometry(1, 80, 48),
        new THREE.MeshStandardMaterial({ color: definition.primary, roughness: 0.62 }),
      );
      root = ball;
      const layout = new THREE.IcosahedronGeometry(1, 0);
      const vertices = layout.getAttribute('position');
      const used = new Set<string>();
      for (let i = 0; i < vertices.count; i++) {
        const normal = new THREE.Vector3().fromBufferAttribute(vertices, i).normalize();
        const key = normal
          .toArray()
          .map((n) => n.toFixed(3))
          .join(',');
        if (used.has(key)) continue;
        used.add(key);
        const rotation = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), normal);
        const positions: number[] = [];
        // Subdivide before projecting onto the sphere so panel interiors never sink into it.
        for (let side = 0; side < 5; side++) {
          const a = new THREE.Vector3(Math.cos(side * Math.PI * 0.4), Math.sin(side * Math.PI * 0.4), 0).multiplyScalar(
            0.36,
          );
          const b = new THREE.Vector3(
            Math.cos((side + 1) * Math.PI * 0.4),
            Math.sin((side + 1) * Math.PI * 0.4),
            0,
          ).multiplyScalar(0.36);
          const emit = (u: number, v: number) => {
            const point = a
              .clone()
              .multiplyScalar(u / 12)
              .addScaledVector(b, v / 12)
              .applyQuaternion(rotation)
              .add(normal)
              .normalize()
              .multiplyScalar(1.003);
            positions.push(point.x, point.y, point.z);
          };
          for (let u = 0; u < 12; u++)
            for (let v = 0; v < 12 - u; v++) {
              emit(u, v);
              emit(u + 1, v);
              emit(u, v + 1);
              if (u + v < 11) {
                emit(u + 1, v);
                emit(u + 1, v + 1);
                emit(u, v + 1);
              }
            }
        }
        const geometry = new THREE.BufferGeometry();
        geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
        geometry.computeVertexNormals();
        ball.add(
          new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({ color: definition.secondary, roughness: 0.7 })),
        );
      }
      layout.dispose();
      ball.rotation.set(0.2, 0.35, 0.15);
      scene.add(ball);
      render();
    } else
      new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).load(
        assetUrl(`cars/${model}.glb`),
        (gltf) => {
          if (disposed || settled) {
            disposeTree(gltf.scene);
            return;
          }
          root = gltf.scene;
          if (lobbyLighting) {
            const finishedPaint = new Map<THREE.MeshStandardMaterial, THREE.MeshPhysicalMaterial>();
            const enamel = (material: THREE.Material) => {
              if (!(material instanceof THREE.MeshStandardMaterial) || material instanceof THREE.MeshPhysicalMaterial) {
                return material;
              }
              const existing = finishedPaint.get(material);
              if (existing) return existing;
              const paint = new THREE.MeshPhysicalMaterial({
                map: material.map,
                color: material.color,
                normalMap: material.normalMap,
                side: material.side,
                vertexColors: material.vertexColors,
                roughness: 0.43,
                metalness: 0.09,
                clearcoat: 0.55,
                clearcoatRoughness: 0.32,
              });
              finishedPaint.set(material, paint);
              return paint;
            };
            root.traverse((part) => {
              if (part instanceof THREE.Mesh) {
                part.material = Array.isArray(part.material) ? part.material.map(enamel) : enamel(part.material);
              }
            });
            for (const material of finishedPaint.keys()) material.dispose();
          }
          const box = new THREE.Box3().setFromObject(root);
          const center = box.getCenter(new THREE.Vector3());
          const scale = 2 / box.getSize(new THREE.Vector3()).length();
          root.scale.setScalar(scale);
          root.position.copy(center.multiplyScalar(-scale));
          scene.add(root);
          render();
        },
        undefined,
        () => finish(false),
      );
    return () => {
      disposed = true;
      clearTimeout(timeout);
      observer.disconnect();
      redrawRef.current = () => {};
      if (root) disposeTree(root);
      environmentMap?.dispose();
      renderer.dispose();
      renderer.domElement.remove();
      delete host.dataset.ready;
    };
  }, [model, onReady, lobbyLighting, spotlight]);
  return <div className="home-car-render" ref={ref} aria-hidden="true" />;
}
