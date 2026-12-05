import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { freezeStaticTransforms } from './scenePerfUtils';

export type OpenSourceCarVariant = 'SEDAN' | 'SUV' | 'MPV' | 'HATCHBACK' | 'VAN';

export const OPEN_SOURCE_CAR_URLS = {
  sedan: '/models/vehicles/car-sedan.glb',
  hatchback: '/models/vehicles/car-hatchback.glb',
  suv: '/models/vehicles/car-suv.glb',
  van: '/models/vehicles/car-van.glb',
} as const;

type CarAssetKey = keyof typeof OPEN_SOURCE_CAR_URLS;

export interface CarAssetProfile {
  key: CarAssetKey;
  /** Y rotation (radians) needed to align raw GLB forward direction to +Z */
  alignYaw: number;
  /** Default target length in meters along +Z */
  defaultLength: number;
  /** Default width multiplier relative to uniform length scale */
  widthFactor: number;
  /** Default height multiplier relative to uniform length scale */
  heightFactor: number;
  /** Material name(s) that hold primary painted bodywork */
  paintMaterialNames: readonly string[];
  /** Material name(s) representing cabin glass/windows */
  glassMaterialNames: readonly string[];
  /** Material name(s) representing front headlights */
  headlightMaterialNames: readonly string[];
  /** Material name(s) representing rear taillights */
  taillightMaterialNames: readonly string[];
  /** Material name(s) representing rims/metallic accents */
  rimMaterialNames: readonly string[];
  /** Material name(s) representing rubber tires & black trim */
  darkTrimMaterialNames: readonly string[];
}

export const CAR_VARIANT_PROFILES: Record<OpenSourceCarVariant, CarAssetProfile> = {
  SEDAN: {
    key: 'sedan',
    alignYaw: 0,
    defaultLength: 4.35,
    widthFactor: 0.96,
    heightFactor: 1.08,
    paintMaterialNames: ['Blue'],
    glassMaterialNames: ['Windows'],
    headlightMaterialNames: ['Headlights'],
    taillightMaterialNames: ['TailLights'],
    rimMaterialNames: ['Grey'],
    darkTrimMaterialNames: ['Black'],
  },
  HATCHBACK: {
    key: 'hatchback',
    alignYaw: 0,
    defaultLength: 3.55,
    widthFactor: 0.96,
    heightFactor: 1.16,
    paintMaterialNames: ['LightBlue'],
    glassMaterialNames: ['Windows'],
    headlightMaterialNames: ['Headlights'],
    taillightMaterialNames: ['TailLights'],
    rimMaterialNames: ['Grey', 'Material.007'],
    darkTrimMaterialNames: ['Black'],
  },
  SUV: {
    key: 'suv',
    alignYaw: 0,
    defaultLength: 4.28,
    widthFactor: 0.88,
    heightFactor: 1.18,
    paintMaterialNames: ['White'],
    glassMaterialNames: ['Windows'],
    headlightMaterialNames: ['Headlights'],
    taillightMaterialNames: ['TailLights'],
    rimMaterialNames: ['Grey'],
    darkTrimMaterialNames: ['Black'],
  },
  MPV: {
    key: 'suv',
    alignYaw: 0,
    defaultLength: 4.36,
    widthFactor: 0.86,
    heightFactor: 1.16,
    paintMaterialNames: ['White'],
    glassMaterialNames: ['Windows'],
    headlightMaterialNames: ['Headlights'],
    taillightMaterialNames: ['TailLights'],
    rimMaterialNames: ['Grey'],
    darkTrimMaterialNames: ['Black'],
  },
  VAN: {
    key: 'van',
    alignYaw: -Math.PI / 2,
    defaultLength: 4.35,
    widthFactor: 0.86,
    heightFactor: 1.06,
    paintMaterialNames: ['FFFFFF'],
    glassMaterialNames: ['455A64'],
    headlightMaterialNames: ['FF9800'],
    taillightMaterialNames: ['F44336'],
    rimMaterialNames: ['78909C'],
    darkTrimMaterialNames: ['1A1A1A', '795548'],
  },
};

export interface CarGlbSlot {
  /** Root car container positioned & rotated in world space (facing +Z locally) */
  carRoot: THREE.Group;
  /** Procedural fallback group that detaches cleanly once the realistic GLB mounts */
  fallbackGroup: THREE.Group;
  variant: OpenSourceCarVariant;
  bodyHex: number;
  /** Optional custom length override in meters */
  targetLength?: number;
  /** Optional width/height ratio tweaks (e.g. boxy city car or compact Angkot) */
  widthFactor?: number;
  heightFactor?: number;
  rimStyle?: 'WHITE_ALLOY' | 'SILVER_ALLOY' | 'BLACK_STEEL';
  castShadow?: boolean;
  /** Moving street traffic vehicles receive bright LED headlights/taillights */
  isTraffic?: boolean;
  /** Optional callback receiving axle-centered wheel pivots extracted from the GLB */
  onWheelsReady?: (wheels: THREE.Object3D[]) => void;
  /** Optional callback receiving dedicated per-car GLB taillight material for dynamic braking glow */
  onTaillightMaterialReady?: (mat: THREE.MeshPhysicalMaterial) => void;
}

export interface OpenSourceCarManager {
  registerSlot: (slot: CarGlbSlot) => void;
  startLoading: () => Promise<void>;
  dispose: () => void;
}

/**
 * Loads open-source CC0 / CC-BY realistic car & van GLBs once per asset, normalizes
 * real-world scale/forward alignment/grounding (minY = 0), upgrades body/glass/lamp/rim
 * materials to automotive clearcoat PBR, detaches procedural fallbacks, and freezes
 * static transforms for zero per-frame CPU cost.
 */
export function createOpenSourceCarManager(): OpenSourceCarManager {
  const slots: CarGlbSlot[] = [];
  const disposableMaterials: THREE.Material[] = [];
  const disposableGeometries: THREE.BufferGeometry[] = [];
  const paintMatCache = new Map<number, THREE.MeshPhysicalMaterial>();
  let started = false;
  let disposed = false;

  const trackMat = <T extends THREE.Material>(m: T): T => {
    disposableMaterials.push(m);
    return m;
  };

  const getClearcoatPaintMat = (hex: number): THREE.MeshPhysicalMaterial => {
    const cached = paintMatCache.get(hex);
    if (cached) return cached;
    const mat = trackMat(
      new THREE.MeshPhysicalMaterial({
        color: hex,
        roughness: 0.22,
        metalness: 0.42,
        clearcoat: 1.0,
        clearcoatRoughness: 0.08,
        envMapIntensity: 1.45,
      })
    );
    paintMatCache.set(hex, mat);
    return mat;
  };

  const glassMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0x162430,
      roughness: 0.06,
      metalness: 0.16,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
      reflectivity: 0.96,
      envMapIntensity: 1.75,
    })
  );

  const headlightMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xf8fafc,
      emissive: 0xfff8e1,
      emissiveIntensity: 0.35,
      roughness: 0.08,
      metalness: 0.1,
      clearcoat: 1.0,
    })
  );

  const taillightMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xb91c1c,
      emissive: 0x7f1d1d,
      emissiveIntensity: 0.25,
      roughness: 0.14,
      metalness: 0.15,
      clearcoat: 0.95,
    })
  );

  const trafficHeadlightMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      emissive: 0xfff6d6,
      emissiveIntensity: 2.35,
      roughness: 0.08,
      metalness: 0.1,
      clearcoat: 1.0,
    })
  );

  const trafficTaillightMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xdc2626,
      emissive: 0xef4444,
      emissiveIntensity: 0.95,
      roughness: 0.12,
      metalness: 0.15,
      clearcoat: 0.95,
    })
  );

  const darkTrimMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x181b20,
      roughness: 0.86,
      metalness: 0.1,
    })
  );

  const silverRimMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xd1d5db,
      roughness: 0.24,
      metalness: 0.84,
      envMapIntensity: 1.4,
    })
  );

  const whiteRimMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xf4f6f9,
      roughness: 0.22,
      metalness: 0.26,
      envMapIntensity: 1.15,
    })
  );

  const blackRimMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x22262e,
      roughness: 0.48,
      metalness: 0.48,
    })
  );

  const resolveRimMat = (style?: 'WHITE_ALLOY' | 'SILVER_ALLOY' | 'BLACK_STEEL') => {
    if (style === 'WHITE_ALLOY') return whiteRimMat;
    if (style === 'BLACK_STEEL') return blackRimMat;
    return silverRimMat;
  };

  const disposeSceneMeshes = (root: THREE.Object3D) => {
    root.traverse((obj) => {
      if (!(obj instanceof THREE.Mesh)) return;
      obj.geometry?.dispose();
      const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
      for (const m of mats) {
        if (!m) continue;
        if ('map' in m && m.map instanceof THREE.Texture) {
          m.map.dispose();
        }
        m.dispose();
      }
    });
  };

  const mountCarInstance = (template: THREE.Group, slot: CarGlbSlot): void => {
    const profile = CAR_VARIANT_PROFILES[slot.variant];
    const instance = template.clone(true);
    const paintMat = getClearcoatPaintMat(slot.bodyHex);
    const rimMat = resolveRimMat(slot.rimStyle);
    const paintNames = new Set(profile.paintMaterialNames);
    const glassNames = new Set(profile.glassMaterialNames);
    const headNames = new Set(profile.headlightMaterialNames);
    const tailNames = new Set(profile.taillightMaterialNames);
    const rimNames = new Set(profile.rimMaterialNames);
    const darkNames = new Set(profile.darkTrimMaterialNames);

    const activeHeadlightMat = slot.isTraffic ? trafficHeadlightMat : headlightMat;
    const perCarTailMat =
      slot.isTraffic && slot.onTaillightMaterialReady
        ? trackMat(
            new THREE.MeshPhysicalMaterial({
              color: 0xdc2626,
              emissive: 0xff1111,
              emissiveIntensity: 0.45,
              roughness: 0.12,
              metalness: 0.15,
              clearcoat: 0.95,
            })
          )
        : null;
    const activeTaillightMat = perCarTailMat ?? (slot.isTraffic ? trafficTaillightMat : taillightMat);
    const remapMaterial = (orig: THREE.Material): THREE.Material => {
      const name = orig.name || '';
      if (paintNames.has(name)) return paintMat;
      if (glassNames.has(name)) return glassMat;
      if (headNames.has(name)) return activeHeadlightMat;
      if (tailNames.has(name)) return activeTaillightMat;
      if (rimNames.has(name)) return rimMat;
      if (darkNames.has(name)) return darkTrimMat;
      return orig;
    };

    const castShadow = slot.castShadow !== false;
    instance.traverse((obj) => {
      if (!(obj instanceof THREE.Mesh)) return;
      obj.castShadow = castShadow;
      obj.receiveShadow = true;
      if (Array.isArray(obj.material)) {
        obj.material = obj.material.map(remapMaterial);
      } else if (obj.material) {
        obj.material = remapMaterial(obj.material);
      }
    });

    // Align raw GLB forward axis to +Z, then compute bounding box for exact real-world scaling & ground snap
    const holder = new THREE.Group();
    holder.name = `OpenSourceCarGLB-${slot.variant}`;
    instance.rotation.y = profile.alignYaw;
    holder.add(instance);
    holder.updateMatrixWorld(true);

    const rawBox = new THREE.Box3().setFromObject(instance);
    const rawSize = new THREE.Vector3();
    rawBox.getSize(rawSize);

    if (rawSize.z > 1e-4 && rawSize.y > 1e-4 && rawSize.x > 1e-4) {
      const targetLen = slot.targetLength ?? profile.defaultLength;
      const baseScale = targetLen / rawSize.z;
      const wf = slot.widthFactor ?? profile.widthFactor;
      const hf = slot.heightFactor ?? profile.heightFactor;
      instance.scale.set(baseScale * wf, baseScale * hf, baseScale);
      holder.updateMatrixWorld(true);

      const scaledBox = new THREE.Box3().setFromObject(instance);
      const center = new THREE.Vector3();
      scaledBox.getCenter(center);
      // Center X/Z at origin and ground tire bottoms cleanly at local y = 0
      instance.position.set(-center.x, -scaledBox.min.y, -center.z);
    }

    // Extract axle-centered wheel pivots for moving traffic GLBs before freezing static bodywork
    const wheelPivots: THREE.Object3D[] = [];
    const dynamicWheelNodes = new Set<THREE.Object3D>();
    if (slot.onWheelsReady) {
      holder.updateMatrixWorld(true);
      const wheelMeshes: THREE.Mesh[] = [];
      instance.traverse((obj) => {
        if (obj instanceof THREE.Mesh && /wheel/i.test(obj.name || '')) {
          wheelMeshes.push(obj);
        }
      });
      for (const wm of wheelMeshes) {
        const wBox = new THREE.Box3().setFromObject(wm);
        const wCenter = new THREE.Vector3();
        wBox.getCenter(wCenter);
        if (!Number.isFinite(wCenter.x) || !Number.isFinite(wCenter.y) || !Number.isFinite(wCenter.z)) {
          continue;
        }
        const pivot = new THREE.Group();
        pivot.name = `${wm.name}_Pivot`;
        pivot.position.copy(wCenter);
        holder.add(pivot);
        holder.updateMatrixWorld(true);
        pivot.attach(wm);
        wheelPivots.push(pivot);
        dynamicWheelNodes.add(pivot);
        wm.traverse((child) => dynamicWheelNodes.add(child));
      }
    }

    // Detach procedural fallback from scene graph so it emits 0 draw calls
    slot.fallbackGroup.visible = false;
    slot.fallbackGroup.parent?.remove(slot.fallbackGroup);
    slot.carRoot.add(holder);
    if (wheelPivots.length > 0) {
      holder.updateMatrixWorld(true);
      holder.traverse((n) => {
        if (n === holder || dynamicWheelNodes.has(n)) return;
        n.updateMatrix();
        n.matrixAutoUpdate = false;
      });
      slot.onWheelsReady?.(wheelPivots);
    } else {
      freezeStaticTransforms(holder);
    }
    if (perCarTailMat) {
      slot.onTaillightMaterialReady?.(perCarTailMat);
    }
  };

  return {
    registerSlot: (slot: CarGlbSlot) => {
      slots.push(slot);
    },
    startLoading: () => {
      if (started || disposed || slots.length === 0) return Promise.resolve();
      const isJsdomEnv =
        typeof window !== 'undefined' && /jsdom/i.test(window.navigator?.userAgent ?? '');
      if (isJsdomEnv) return Promise.resolve();
      started = true;

      const byKey = new Map<CarAssetKey, CarGlbSlot[]>();
      for (const slot of slots) {
        const key = CAR_VARIANT_PROFILES[slot.variant].key;
        const arr = byKey.get(key) ?? [];
        arr.push(slot);
        byKey.set(key, arr);
      }

      const loader = new GLTFLoader();
      const promises: Promise<void>[] = [];
      for (const [key, keySlots] of byKey.entries()) {
        const url = OPEN_SOURCE_CAR_URLS[key];
        promises.push(
          new Promise<void>((resolve) => {
            try {
              loader.load(
                url,
                (gltf) => {
                  if (disposed) {
                    disposeSceneMeshes(gltf.scene);
                    resolve();
                    return;
                  }
                  gltf.scene.traverse((obj) => {
                    if (obj instanceof THREE.Mesh && obj.geometry) {
                      disposableGeometries.push(obj.geometry);
                    }
                  });
                  for (const slot of keySlots) {
                    mountCarInstance(gltf.scene, slot);
                  }
                  resolve();
                },
                undefined,
                () => {
                  // Keep procedural fallback visible on offline/network error
                  resolve();
                }
              );
            } catch {
              // Ignore loader errors in constrained environments
              resolve();
            }
          })
        );
      }
      return Promise.all(promises).then(() => undefined);
    },
    dispose: () => {
      disposed = true;
      for (const g of disposableGeometries) g.dispose();
      for (const m of disposableMaterials) m.dispose();
    },
  };
}
