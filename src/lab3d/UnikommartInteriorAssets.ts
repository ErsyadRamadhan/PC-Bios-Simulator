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

interface NormalizedTemplatePart {
  geometry: THREE.BufferGeometry;
  material: THREE.Material | THREE.Material[];
}

interface NormalizedTemplate {
  parts: NormalizedTemplatePart[];
  /** Axis-aligned bounds of the unrotated normalized template (centered at origin, height === 1.0m) */
  unitBox: THREE.Box3;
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

          // Normalize template: centered on XYZ origin, unit height = 1.0m, baked into shared part geometries
          const h = Math.max(size.y, 0.001);
          const normMatrix = new THREE.Matrix4()
            .makeScale(1 / h, 1 / h, 1 / h)
            .multiply(new THREE.Matrix4().makeTranslation(-center.x, -center.y, -center.z));

          const parts: NormalizedTemplatePart[] = [];
          const unitBox = new THREE.Box3();
          const meshMatrix = new THREE.Matrix4();
          root.traverse((obj) => {
            const mesh = obj as THREE.Mesh;
            if (!mesh.isMesh || !mesh.geometry || !mesh.material) return;
            const geo = mesh.geometry.clone();
            meshMatrix.multiplyMatrices(normMatrix, mesh.matrixWorld);
            geo.applyMatrix4(meshMatrix);
            geo.computeBoundingBox();
            geo.computeBoundingSphere();
            if (geo.boundingBox && !geo.boundingBox.isEmpty()) {
              unitBox.union(geo.boundingBox);
            }
            parts.push({ geometry: geo, material: mesh.material });
          });

          if (parts.length === 0 || unitBox.isEmpty()) {
            parts.forEach((p) => p.geometry.dispose());
            resolve(null);
            return;
          }

          resolve({
            parts,
            unitBox,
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
  const ownedInstancedMeshes: THREE.InstancedMesh[] = [];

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

    const byAsset = new Map<UnikommartAssetKey, UnikommartPropPlacement[]>();
    for (let i = 0; i < placements.length; i += 1) {
      const p = placements[i];
      if (!templates.has(p.asset)) continue;
      const arr = byAsset.get(p.asset);
      if (arr) arr.push(p);
      else byAsset.set(p.asset, [p]);
    }

    const dummy = new THREE.Object3D();
    const rotBox = new THREE.Box3();
    const tmpColor = new THREE.Color();

    for (const [assetKey, items] of byAsset.entries()) {
      const tpl = templates.get(assetKey);
      if (!tpl || items.length === 0) continue;

      const hasAnyTint = items.some((item) => item.tintHex !== undefined);
      const matrices: THREE.Matrix4[] = new Array(items.length);

      for (let i = 0; i < items.length; i += 1) {
        const p = items[i];
        const boundedScale = computeBoundedPropScale(tpl.unitSize, {
          targetHeight: p.targetHeight,
          maxWidth: p.maxWidth,
          maxDepth: p.maxDepth,
          rotX: p.rotX,
          rotY: p.rotY,
          rotZ: p.rotZ,
        });
        dummy.position.set(0, 0, 0);
        dummy.rotation.set(p.rotX ?? 0, p.rotY ?? 0, p.rotZ ?? 0);
        dummy.scale.setScalar(boundedScale);
        dummy.updateMatrix();

        // Measure post-rotation & post-scale bounds so bottom rests 100% flush on y = p.y
        rotBox.copy(tpl.unitBox).applyMatrix4(dummy.matrix);
        const liftY = Number.isFinite(rotBox.min.y) ? -rotBox.min.y : 0;
        dummy.position.set(p.x, p.y + liftY, p.z);
        dummy.updateMatrix();
        matrices[i] = dummy.matrix.clone();
      }

      for (let partIdx = 0; partIdx < tpl.parts.length; partIdx += 1) {
        const part = tpl.parts[partIdx];
        const inst = new THREE.InstancedMesh(part.geometry, part.material, items.length);
        inst.name = `UnikommartGlbInst_${assetKey}_${partIdx}`;
        inst.castShadow = false;
        inst.receiveShadow = true;
        inst.frustumCulled = true;
        for (let i = 0; i < items.length; i += 1) {
          inst.setMatrixAt(i, matrices[i]);
          if (hasAnyTint) {
            inst.setColorAt(i, tmpColor.setHex(items[i].tintHex ?? 0xffffff));
          }
        }
        inst.instanceMatrix.needsUpdate = true;
        if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
        inst.computeBoundingSphere();
        targetGroup.add(inst);
        ownedInstancedMeshes.push(inst);
      }
    }

    targetGroup.updateMatrixWorld(true);
    freezeStaticTransforms(targetGroup, []);
  };

  const dispose = () => {
    disposed = true;
    for (const inst of ownedInstancedMeshes) {
      inst.parent?.remove(inst);
      inst.dispose();
    }
    ownedInstancedMeshes.length = 0;
  };

  return { startLoading, dispose };
}
