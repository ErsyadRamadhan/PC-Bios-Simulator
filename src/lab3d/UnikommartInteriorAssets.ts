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
  /** Desired maximum height in meters */
  targetHeight: number;
  /** Optional strict maximum X-axis width (m) after rotation so wide/flat GLBs never protrude past shelf bounds */
  maxWidth?: number;
  /** Optional strict maximum Z-axis depth (m) after rotation so wide/flat GLBs never clip through shelf rails/spines */
  maxDepth?: number;
  rotY?: number;
  rotX?: number;
  rotZ?: number;
  /** Optional subtle color multiplier for product variety */
  tintHex?: number;
}

interface NormalizedTemplate {
  group: THREE.Group;
  /** Bounding size of the unrotated normalized template (with height === 1.0m) */
  unitSize: THREE.Vector3;
}

/**
 * Computes the uniform scale factor for a prop so its rotated bounding box strictly respects
 * `targetHeight`, `maxWidth` (X), and `maxDepth` (Z) — preventing flat/wide GLB assets like
 * `bread.glb` (11:1) or `chocolate.glb` (8.7:1) from exploding past gondola shelf bounds.
 */
export function computeBoundedPropScale(
  rawSize: { x: number; y: number; z: number },
  opts: {
    targetHeight: number;
    maxWidth?: number;
    maxDepth?: number;
    rotX?: number;
    rotY?: number;
    rotZ?: number;
  }
): number {
  const rx = Math.max(rawSize.x, 1e-4);
  const ry = Math.max(rawSize.y, 1e-4);
  const rz = Math.max(rawSize.z, 1e-4);

  // Compute axis-aligned bounding extents of the rotated box using the absolute rotation matrix
  const euler = new THREE.Euler(opts.rotX ?? 0, opts.rotY ?? 0, opts.rotZ ?? 0, 'XYZ');
  const m = new THREE.Matrix4().makeRotationFromEuler(euler).elements;
  const rotW = Math.abs(m[0]) * rx + Math.abs(m[4]) * ry + Math.abs(m[8]) * rz;
  const rotH = Math.abs(m[1]) * rx + Math.abs(m[5]) * ry + Math.abs(m[9]) * rz;
  const rotD = Math.abs(m[2]) * rx + Math.abs(m[6]) * ry + Math.abs(m[10]) * rz;

  const scaleY = opts.targetHeight / Math.max(rotH, 1e-4);
  const hasExplicitHoriz = opts.maxWidth !== undefined || opts.maxDepth !== undefined;
  const defaultHorizCap = Math.max(opts.targetHeight * 2.1, 0.18);
  const effMaxW = opts.maxWidth ?? (hasExplicitHoriz ? Infinity : defaultHorizCap);
  const effMaxD = opts.maxDepth ?? (hasExplicitHoriz ? Infinity : defaultHorizCap);

  const scaleX = effMaxW / Math.max(rotW, 1e-4);
  const scaleZ = effMaxD / Math.max(rotD, 1e-4);
  return Math.max(1e-4, Math.min(scaleY, scaleX, scaleZ));
}

export interface UnikommartInteriorAssetLoader {
  startLoading: () => Promise<void>;
  dispose: () => void;
}

const templateCache = new Map<UnikommartAssetKey, Promise<NormalizedTemplate | null>>();
let sharedGltfLoader: GLTFLoader | null = null;

function getLoader(): GLTFLoader {
  if (!sharedGltfLoader) {
    sharedGltfLoader = new GLTFLoader();
  }
  return sharedGltfLoader;
}

function loadAssetTemplate(key: UnikommartAssetKey): Promise<NormalizedTemplate | null> {
  const existing = templateCache.get(key);
  if (existing) return existing;

  const url = UNIKOMMART_ASSET_URLS[key];
  const promise = new Promise<NormalizedTemplate | null>((resolve) => {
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

          // Normalize template: centered on XYZ origin, unit height = 1.0m
          const h = Math.max(size.y, 0.001);
          const wrapper = new THREE.Group();
          wrapper.name = `UnikommartTemplate_${key}`;
          root.position.set(-center.x, -center.y, -center.z);
          wrapper.scale.setScalar(1 / h);
          wrapper.add(root);

          const normalized = new THREE.Group();
          normalized.add(wrapper);
          normalized.updateMatrixWorld(true);
          resolve({
            group: normalized,
            unitSize: new THREE.Vector3(size.x / h, 1.0, size.z / h),
          });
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

    const templates = new Map<UnikommartAssetKey, NormalizedTemplate>();
    for (const [key, tpl] of loadedEntries) {
      if (tpl) templates.set(key, tpl);
    }
    if (templates.size === 0) return;

    const instBox = new THREE.Box3();
    for (let i = 0; i < placements.length; i += 1) {
      const p = placements[i];
      const tpl = templates.get(p.asset);
      if (!tpl) continue;

      const instance = tpl.group.clone(true);
      instance.name = `UnikommartGlb_${p.asset}_${i}`;
      const boundedScale = computeBoundedPropScale(tpl.unitSize, {
        targetHeight: p.targetHeight,
        maxWidth: p.maxWidth,
        maxDepth: p.maxDepth,
        rotX: p.rotX,
        rotY: p.rotY,
        rotZ: p.rotZ,
      });
      instance.scale.setScalar(boundedScale);
      if (p.rotY) instance.rotation.y = p.rotY;
      if (p.rotX) instance.rotation.x = p.rotX;
      if (p.rotZ) instance.rotation.z = p.rotZ;

      // Measure post-rotation & post-scale bounds so bottom rests 100% flush on y = p.y
      instance.position.set(0, 0, 0);
      instance.updateMatrixWorld(true);
      instBox.setFromObject(instance);
      const liftY = Number.isFinite(instBox.min.y) ? -instBox.min.y : 0;
      instance.position.set(p.x, p.y + liftY, p.z);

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
