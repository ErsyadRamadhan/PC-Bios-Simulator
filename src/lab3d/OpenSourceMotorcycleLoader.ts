import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { batchStaticMeshes } from './scenePerfUtils';

// Module-level shared GLB template cache so all motorcycle managers reuse the same GPU buffers & textures
const globalBikeTemplatePromises = new Map<BikeAssetKey, Promise<THREE.Group | null>>();

function loadSharedBikeTemplate(key: BikeAssetKey): Promise<THREE.Group | null> {
  const existing = globalBikeTemplatePromises.get(key);
  if (existing) return existing;
  const loader = new GLTFLoader();
  const promise = new Promise<THREE.Group | null>((resolve) => {
    try {
      loader.load(
        OPEN_SOURCE_MOTORCYCLE_URLS[key],
        (gltf) => resolve(gltf.scene),
        undefined,
        () => resolve(null)
      );
    } catch {
      resolve(null);
    }
  });
  globalBikeTemplatePromises.set(key, promise);
  return promise;
}

export type OpenSourceBikeVariant = 'MATIC' | 'MAXI' | 'SCOOPY_RETRO' | 'SPORT' | 'STREET';

export const OPEN_SOURCE_MOTORCYCLE_URLS = {
  scooterMatic: '/models/vehicles/scooter-matic.glb',
  scooterVespa: '/models/vehicles/scooter-vespa.glb',
  motorcycleSport: '/models/vehicles/motorcycle-sport.glb',
  motorcycleStreet: '/models/vehicles/motorcycle-street.glb',
} as const;

type BikeAssetKey = keyof typeof OPEN_SOURCE_MOTORCYCLE_URLS;

interface BikeAssetProfile {
  key: BikeAssetKey;
  /** Y rotation needed to align raw GLB forward direction to +Z */
  alignYaw: number;
  /** Target real-world bike length (meters) along +Z after alignment */
  targetLength: number;
  /** Optional lateral X scale multiplier (keeps wide retro bars clean in tight parking rows) */
  widthFactor: number;
  /** Optional vertical Y scale multiplier */
  heightFactor: number;
  /** Material name(s) that hold the primary painted bodywork for per-bike clearcoat tinting */
  paintMaterialNames: readonly string[];
  /** Whether the model uses a baked color texture (subtle clearcoat polish without overriding texture) */
  texturedPbr: boolean;
}

const VARIANT_PROFILES: Record<OpenSourceBikeVariant, BikeAssetProfile> = {
  MATIC: {
    key: 'scooterMatic',
    alignYaw: Math.PI / 2,
    targetLength: 1.78,
    widthFactor: 0.78,
    heightFactor: 0.96,
    paintMaterialNames: ['mat17'],
    texturedPbr: false,
  },
  MAXI: {
    key: 'scooterMatic',
    alignYaw: Math.PI / 2,
    targetLength: 1.94,
    widthFactor: 0.84,
    heightFactor: 1.0,
    paintMaterialNames: ['mat17'],
    texturedPbr: false,
  },
  SCOOPY_RETRO: {
    key: 'scooterVespa',
    alignYaw: 0,
    targetLength: 1.82,
    widthFactor: 0.96,
    heightFactor: 0.95,
    paintMaterialNames: ['Material.001'],
    texturedPbr: false,
  },
  SPORT: {
    key: 'motorcycleSport',
    alignYaw: Math.PI,
    targetLength: 2.02,
    widthFactor: 1.0,
    heightFactor: 1.0,
    paintMaterialNames: [],
    texturedPbr: true,
  },
  STREET: {
    key: 'motorcycleStreet',
    alignYaw: -Math.PI / 2,
    targetLength: 2.02,
    widthFactor: 0.9,
    heightFactor: 0.96,
    paintMaterialNames: [],
    texturedPbr: true,
  },
};

export interface MotorcycleGlbSlot {
  /** Root bike container already positioned & rotated in world space */
  bikeRoot: THREE.Group;
  /** Procedural fallback group that hides cleanly once the realistic GLB mounts */
  fallbackGroup: THREE.Group;
  variant: OpenSourceBikeVariant;
  bodyHex: number;
  /** Subtle parked kickstand tilt (radians) */
  leanZ?: number;
  /** Whether the GLB bike should cast directional shadows */
  castShadow?: boolean;
  /** Moving street traffic motorcycles ride upright with bright glowing headlights/taillights */
  isTraffic?: boolean;
  /** Optional callback invoked once the GLB mounts with local bounds and any dedicated taillight material */
  onMounted?: (info: { bikeBounds: THREE.Box3; tailMat: THREE.MeshStandardMaterial | null }) => void;
}

export interface OpenSourceMotorcycleManager {
  registerSlot: (slot: MotorcycleGlbSlot) => void;
  startLoading: () => Promise<void>;
  dispose: () => void;
}

/**
 * Loads open-source CC-BY motorcycle & scooter GLBs once per asset, normalizes scale/alignment/grounding,
 * upgrades paint materials to automotive clearcoat PBR, and progressively replaces procedural fallbacks.
 */
export function createOpenSourceMotorcycleManager(): OpenSourceMotorcycleManager {
  const slots: MotorcycleGlbSlot[] = [];
  const disposableMaterials: THREE.Material[] = [];
  const disposableGeometries: THREE.BufferGeometry[] = [];
  const paintMatCache = new Map<number, THREE.MeshStandardMaterial>();
  const texturedAuxCache = new Map<string, THREE.Material>();
  let started = false;
  let disposed = false;

  const trackMat = <T extends THREE.Material>(m: T): T => {
    disposableMaterials.push(m);
    return m;
  };

  const getClearcoatPaintMat = (hex: number): THREE.MeshStandardMaterial => {
    const cached = paintMatCache.get(hex);
    if (cached) return cached;
    const mat = trackMat(
      new THREE.MeshStandardMaterial({
        color: hex,
        roughness: 0.24,
        metalness: 0.34,
        envMapIntensity: 1.15,
      })
    );
    paintMatCache.set(hex, mat);
    return mat;
  };

  const upgradeAuxMaterial = (
    src: THREE.Material,
    texturedPbr: boolean,
    bodyHex: number,
    isTraffic = false
  ): THREE.Material => {
    const std = src as THREE.MeshStandardMaterial;
    const col = std.color ? std.color.clone() : new THREE.Color(0xcccccc);
    if (texturedPbr) {
      const isDarkTint = new THREE.Color(bodyHex).getHSL({ h: 0, s: 0, l: 0 }).l < 0.25;
      const key = `${src.uuid}|${isDarkTint ? 1 : 0}`;
      const cached = texturedAuxCache.get(key);
      if (cached) return cached;
      const mat = trackMat(
        new THREE.MeshStandardMaterial({
          map: std.map ?? null,
          normalMap: std.normalMap ?? null,
          color: isDarkTint ? new THREE.Color(0xd8dde4) : new THREE.Color(0xffffff),
          roughness: 0.34,
          metalness: 0.24,
          envMapIntensity: 1.05,
        })
      );
      texturedAuxCache.set(key, mat);
      return mat;
    }

    const transparent = Boolean(std.transparent || (typeof std.opacity === 'number' && std.opacity < 0.95));
    if (transparent) {
      return trackMat(
        new THREE.MeshStandardMaterial({
          color: col,
          roughness: 0.1,
          metalness: 0.15,
          transparent: true,
          opacity: Math.max(0.45, std.opacity ?? 0.6),
          envMapIntensity: 1.5,
        })
      );
    }

    const hsl = { h: 0, s: 0, l: 0 };
    col.getHSL(hsl);
    if (hsl.s < 0.12 && hsl.l > 0.52) {
      return trackMat(
        new THREE.MeshStandardMaterial({
          color: col,
          roughness: 0.26,
          metalness: 0.74,
          envMapIntensity: 1.1,
        })
      );
    }
    if (hsl.l < 0.14) {
      return trackMat(
        new THREE.MeshStandardMaterial({
          color: col.lerp(new THREE.Color(0x16181c), 0.5),
          roughness: 0.88,
          metalness: 0.06,
        })
      );
    }
    const isLamp = hsl.s > 0.45 && (hsl.h < 0.17 || hsl.h > 0.92);
    return trackMat(
      new THREE.MeshStandardMaterial({
        color: col,
        emissive: isLamp ? col : new THREE.Color(0x000000),
        emissiveIntensity: isLamp ? (isTraffic ? 1.55 : 0.18) : 0,
        roughness: isLamp ? 0.14 : 0.34,
        metalness: isLamp ? 0.12 : 0.24,
        envMapIntensity: 1.2,
      })
    );
  };

  const startLoading = (): Promise<void> => {
    if (started || disposed || typeof window === 'undefined') return Promise.resolve();
    if (typeof navigator !== 'undefined' && /jsdom/i.test(navigator.userAgent || '')) {
      return Promise.resolve();
    }
    started = true;

    const slotsByAsset = new Map<BikeAssetKey, MotorcycleGlbSlot[]>();
    for (const s of slots) {
      const profile = VARIANT_PROFILES[s.variant];
      const list = slotsByAsset.get(profile.key) ?? [];
      list.push(s);
      slotsByAsset.set(profile.key, list);
    }

    const promises: Promise<void>[] = [];
    for (const [assetKey, assetSlots] of slotsByAsset.entries()) {
      promises.push(
        loadSharedBikeTemplate(assetKey).then((templateScene) => {
          if (disposed || !templateScene) return;

          // Cache upgraded non-paint materials per template material so draw/material overhead stays minimal
          const sharedAuxCache = new Map<THREE.Material, THREE.Material>();
          const sharedTrafficAuxCache = new Map<THREE.Material, THREE.Material>();

          for (const slot of assetSlots) {
            const profile = VARIANT_PROFILES[slot.variant];
            const holder = new THREE.Group();
            holder.name = `OpenSourceBikeModel-${slot.variant}`;

            const aligned = new THREE.Group();
            aligned.rotation.y = profile.alignYaw;
            const clone = templateScene.clone(true);

            const paintMat = !profile.texturedPbr ? getClearcoatPaintMat(slot.bodyHex) : null;
            let dedicatedTailMat: THREE.MeshStandardMaterial | null = null;
            const mapMat = (src: THREE.Material): THREE.Material => {
              if (!profile.texturedPbr && paintMat && profile.paintMaterialNames.includes(src.name)) {
                return paintMat;
              }
              if (slot.isTraffic && slot.onMounted && !profile.texturedPbr) {
                const std = src as THREE.MeshStandardMaterial;
                if (std.color) {
                  const hsl = { h: 0, s: 0, l: 0 };
                  std.color.getHSL(hsl);
                  if (hsl.s > 0.45 && (hsl.h < 0.06 || hsl.h > 0.92)) {
                    if (!dedicatedTailMat) {
                      dedicatedTailMat = trackMat(
                        new THREE.MeshStandardMaterial({
                          color: std.color.clone(),
                          emissive: new THREE.Color(0xff1111),
                          emissiveIntensity: 0.45,
                          roughness: 0.14,
                          metalness: 0.12,
                        })
                      );
                    }
                    return dedicatedTailMat;
                  }
                }
              }
              if (profile.texturedPbr) {
                return upgradeAuxMaterial(src, true, slot.bodyHex, Boolean(slot.isTraffic));
              }
              const cache = slot.isTraffic ? sharedTrafficAuxCache : sharedAuxCache;
              let cached = cache.get(src);
              if (!cached) {
                cached = upgradeAuxMaterial(src, false, slot.bodyHex, Boolean(slot.isTraffic));
                cache.set(src, cached);
              }
              return cached;
            };

            clone.traverse((obj) => {
              if (!(obj instanceof THREE.Mesh)) return;
              if (Array.isArray(obj.material)) {
                obj.material = obj.material.map(mapMat);
              } else if (obj.material) {
                obj.material = mapMat(obj.material);
              }
              // Disable expensive per-bike directional shadow casting (eliminates ~300 shadow draw calls)
              obj.castShadow = false;
              obj.receiveShadow = true;
            });

            aligned.add(clone);
            aligned.updateMatrixWorld(true);

            // Measure aligned bounding box so tires rest flush at y = 0 and length matches real-world meters
            const box = new THREE.Box3().setFromObject(aligned);
            const size = new THREE.Vector3();
            const center = new THREE.Vector3();
            box.getSize(size);
            box.getCenter(center);

            const rawLen = Math.max(0.001, size.z);
            const uniformScale = profile.targetLength / rawLen;
            const sx = uniformScale * profile.widthFactor;
            const sy = uniformScale * profile.heightFactor;
            const sz = uniformScale;

            aligned.scale.set(sx, sy, sz);
            aligned.position.set(-center.x * sx, -box.min.y * sy, -center.z * sz);

            holder.add(aligned);
            holder.rotation.z = slot.leanZ ?? (slot.isTraffic ? 0 : 0.085);
            holder.updateMatrixWorld(true);
            const localBounds = slot.onMounted ? new THREE.Box3().setFromObject(holder) : null;
            const bikeBatch = batchStaticMeshes(holder, {
              includeNamedMeshes: true,
              batchNamePrefix: 'BikeBatch',
            });
            for (const g of bikeBatch.mergedGeometries) {
              disposableGeometries.push(g);
            }
            slot.bikeRoot.add(holder);
            // Detach procedural fallback subtree once the GLB mounts so Three.js skips traversing it
            slot.fallbackGroup.visible = false;
            slot.fallbackGroup.parent?.remove(slot.fallbackGroup);
            // Freeze static parked bike transforms to avoid redundant per-frame matrix updates
            holder.updateMatrixWorld(true);
            holder.traverse((n) => {
              n.updateMatrix();
              n.matrixAutoUpdate = false;
            });
            if (localBounds && slot.onMounted) {
              slot.onMounted({ bikeBounds: localBounds, tailMat: dedicatedTailMat });
            }
          }
        })
      );
    }
    return Promise.all(promises).then(() => undefined);
  };

  return {
    registerSlot: (slot) => {
      slots.push(slot);
    },
    startLoading,
    dispose: () => {
      disposed = true;
      disposableGeometries.forEach((g) => g.dispose());
      disposableMaterials.forEach((m) => m.dispose());
      paintMatCache.clear();
      texturedAuxCache.clear();
    },
  };
}
