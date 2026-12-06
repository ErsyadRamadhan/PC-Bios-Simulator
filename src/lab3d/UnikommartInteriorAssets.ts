import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { freezeStaticTransforms } from './scenePerfUtils';

/**
 * Curated CC0 1.0 Public Domain 3D retail & food assets (Kenney Furniture Kit & Food Kit)
 * used to furnish the walk-in interior of Unikommart (Alfamart) with realistic 3D props.
 */
export const UNIKOMMART_ASSET_URLS = {
  computerScreen: '/models/unikommart/computerScreen.glb',
  computerKeyboard: '/models/unikommart/computerKeyboard.glb',
  computerMouse: '/models/unikommart/computerMouse.glb',
  coffeeMachine: '/models/unikommart/kitchenCoffeeMachine.glb',
  microwave: '/models/unikommart/kitchenMicrowave.glb',
  tvScreen: '/models/unikommart/televisionModern.glb',
  speaker: '/models/unikommart/speaker.glb',
  boxClosed: '/models/unikommart/cardboardBoxClosed.glb',
  boxOpen: '/models/unikommart/cardboardBoxOpen.glb',
  soda: '/models/unikommart/soda.glb',
  carton: '/models/unikommart/carton.glb',
  cup: '/models/unikommart/cup.glb',
  noodleBox: '/models/unikommart/chinese.glb',
  chocolate: '/models/unikommart/chocolate.glb',
  cookie: '/models/unikommart/cookie.glb',
  bread: '/models/unikommart/bread.glb',
  donut: '/models/unikommart/donut.glb',
  croissant: '/models/unikommart/croissant.glb',
  popsicle: '/models/unikommart/popsicle.glb',
} as const;

export type UnikommartAssetKey = keyof typeof UNIKOMMART_ASSET_URLS;

export interface UnikommartPropPlacement {
  asset: UnikommartAssetKey;
  /** Local position inside Unikommart group (y is the resting surface height) */
  x: number;
  y: number;
  z: number;
  /** Desired height in meters (uniformly scales GLB so its bounding box height matches) */
  targetHeight: number;
  rotY?: number;
  rotX?: number;
  rotZ?: number;
  /** Optional subtle color multiplier for product variety */
  tintHex?: number;
}

export interface UnikommartInteriorAssetLoader {
  startLoading: () => Promise<void>;
  dispose: () => void;
}

const templateCache = new Map<UnikommartAssetKey, Promise<THREE.Group | null>>();
let sharedGltfLoader: GLTFLoader | null = null;

function getLoader(): GLTFLoader {
  if (!sharedGltfLoader) {
    sharedGltfLoader = new GLTFLoader();
  }
  return sharedGltfLoader;
}

function loadAssetTemplate(key: UnikommartAssetKey): Promise<THREE.Group | null> {
  const existing = templateCache.get(key);
  if (existing) return existing;

  const url = UNIKOMMART_ASSET_URLS[key];
  const promise = new Promise<THREE.Group | null>((resolve) => {
    try {
      getLoader().load(
        url,
        (gltf) => {
          const root = gltf.scene;
          root.updateMatrixWorld(true);
          const box = new THREE.Box3().setFromObject(root);
          const size = new THREE.Vector3();
          const center = new THREE.Vector3();
          box.getSize(size);
          box.getCenter(center);

          // Normalize template: centered on XZ, bottom sitting flush at y = 0, height = 1.0m
          const h = Math.max(size.y, 0.001);
          const wrapper = new THREE.Group();
          wrapper.name = `UnikommartTemplate_${key}`;
          root.position.set(-center.x, -box.min.y, -center.z);
          wrapper.scale.setScalar(1 / h);
          wrapper.add(root);

          // Wrap once more so clones can cleanly apply targetHeight on top-level scale
          const normalized = new THREE.Group();
          normalized.add(wrapper);
          normalized.updateMatrixWorld(true);
          resolve(normalized);
        },
        undefined,
        () => resolve(null)
      );
    } catch {
      resolve(null);
    }
  });

  templateCache.set(key, promise);
  return promise;
}

/**
 * Asynchronously loads and mounts open-source CC0 GLB retail props into `targetGroup`.
 * Safe in headless/Vitest environments where `startLoading()` is skipped or `fetch` is unavailable.
 */
export function createUnikommartInteriorAssetLoader(
  targetGroup: THREE.Group,
  placements: readonly UnikommartPropPlacement[]
): UnikommartInteriorAssetLoader {
  let disposed = false;
  let started = false;
  const clonedMaterials: THREE.Material[] = [];

  const startLoading = async (): Promise<void> => {
    if (started || disposed || placements.length === 0) return;
    started = true;

    const uniqueKeys = Array.from(new Set(placements.map((p) => p.asset)));
    const loadedEntries = await Promise.all(
      uniqueKeys.map(async (key) => [key, await loadAssetTemplate(key)] as const)
    );
    if (disposed) return;

    const templates = new Map<UnikommartAssetKey, THREE.Group>();
    for (const [key, tpl] of loadedEntries) {
      if (tpl) templates.set(key, tpl);
    }
    if (templates.size === 0) return;

    for (let i = 0; i < placements.length; i += 1) {
      const p = placements[i];
      const tpl = templates.get(p.asset);
      if (!tpl) continue;

      const instance = tpl.clone(true);
      instance.name = `UnikommartGlb_${p.asset}_${i}`;
      instance.position.set(p.x, p.y, p.z);
      instance.scale.setScalar(p.targetHeight);
      if (p.rotY) instance.rotation.y = p.rotY;
      if (p.rotX) instance.rotation.x = p.rotX;
      if (p.rotZ) instance.rotation.z = p.rotZ;

      instance.traverse((obj) => {
        const mesh = obj as THREE.Mesh;
        if (!mesh.isMesh) return;
        mesh.castShadow = false;
        mesh.receiveShadow = true;
        if (p.tintHex !== undefined) {
          const tint = new THREE.Color(p.tintHex);
          const applyTint = (mat: THREE.Material): THREE.Material => {
            const cloned = mat.clone();
            clonedMaterials.push(cloned);
            if ('color' in cloned && cloned.color instanceof THREE.Color) {
              cloned.color.multiply(tint);
            }
            return cloned;
          };
          mesh.material = Array.isArray(mesh.material)
            ? mesh.material.map(applyTint)
            : applyTint(mesh.material);
        }
      });

      targetGroup.add(instance);
    }

    targetGroup.updateMatrixWorld(true);
    freezeStaticTransforms(targetGroup, []);
  };

  const dispose = () => {
    disposed = true;
    for (const mat of clonedMaterials) {
      mat.dispose();
    }
    clonedMaterials.length = 0;
  };

  return { startLoading, dispose };
}
