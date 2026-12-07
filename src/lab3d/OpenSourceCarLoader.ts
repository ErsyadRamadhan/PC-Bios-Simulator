import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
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
  // BMW M3 E30 (CC BY 4.0, Martin Trafas / ahnuchen/auto-atlas) — faces +Z, 1:1 meters
  SEDAN: {
    key: 'sedan',
    alignYaw: 0,
    defaultLength: 4.36,
    widthFactor: 1.0,
    heightFactor: 1.0,
    paintMaterialNames: ['BMW_E30_M3_PAINT'],
    glassMaterialNames: ['PaletteMaterial002'],
    headlightMaterialNames: [],
    taillightMaterialNames: ['BMW_E30_M3_TAILLIGHT_REFLECTOR'],
    rimMaterialNames: [],
    darkTrimMaterialNames: [],
  },
  // 2024 Hyundai Ioniq 5 N (MIT repo ashwin8332/CarHub) — faces +Z
  HATCHBACK: {
    key: 'hatchback',
    alignYaw: 0,
    defaultLength: 4.15,
    widthFactor: 0.98,
    heightFactor: 1.05,
    paintMaterialNames: ['hHyundai_Ioniq5NRewardRecycled_2023Paint_Material1'],
    glassMaterialNames: ['hHyundai_Ioniq5NRewardRecycled_2023Window_Material1'],
    headlightMaterialNames: [],
    taillightMaterialNames: ['red_glass'],
    rimMaterialNames: [],
    darkTrimMaterialNames: [],
  },
  // 2009 Audi Q7 V12 TDI (jeanpx/glb-cars) — faces +Z, real Audi grille & 4 rotating wheel nodes
  SUV: {
    key: 'suv',
    alignYaw: 0,
    defaultLength: 4.65,
    widthFactor: 0.96,
    heightFactor: 1.08,
    paintMaterialNames: ['material'],
    glassMaterialNames: ['vidrionegro', 'vidiro', 'vidrio2'],
    headlightMaterialNames: [],
    taillightMaterialNames: [],
    rimMaterialNames: [],
    darkTrimMaterialNames: [],
  },
  // Suzuki XL6 / XL7 (MIT repo ashwin8332/CarHub) — faces -Z (alignYaw = PI), Indonesia's real 3-row MPV
  MPV: {
    key: 'van',
    alignYaw: Math.PI,
    defaultLength: 4.45,
    widthFactor: 0.96,
    heightFactor: 1.02,
    paintMaterialNames: ['primary'],
    glassMaterialNames: ['glass', 'glass.001'],
    headlightMaterialNames: [],
    taillightMaterialNames: ['glass.002'],
    rimMaterialNames: [],
    darkTrimMaterialNames: [],
  },
  // Suzuki XL6 / XL7 tall MPV/minivan silhouette for Angkot / HiAce / minivan slots
  VAN: {
    key: 'van',
    alignYaw: Math.PI,
    defaultLength: 4.55,
    widthFactor: 0.96,
    heightFactor: 1.12,
    paintMaterialNames: ['primary'],
    glassMaterialNames: ['glass', 'glass.001'],
    headlightMaterialNames: [],
    taillightMaterialNames: ['glass.002'],
    rimMaterialNames: [],
    darkTrimMaterialNames: [],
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
  onTaillightMaterialReady?: (mat: THREE.MeshStandardMaterial) => void;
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
  const disposableMaterials = new Set<THREE.Material>();
  const disposableTextures = new Set<THREE.Texture>();
  const disposableGeometries = new Set<THREE.BufferGeometry>();
  const paintMatCache = new Map<number, THREE.MeshStandardMaterial>();
  let started = false;
  let disposed = false;

  const trackMat = <T extends THREE.Material>(m: T): T => {
    disposableMaterials.add(m);
    return m;
  };

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    disposableGeometries.add(g);
    return g;
  };

  const contactShadowGeo = trackGeo(new THREE.PlaneGeometry(1, 1));
  contactShadowGeo.rotateX(-Math.PI / 2);
  const contactShadowTex = (() => {
    if (typeof document === 'undefined') return null;
    const canvas = document.createElement('canvas');
    canvas.width = 128;
    canvas.height = 128;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    const grad = ctx.createRadialGradient(64, 64, 14, 64, 64, 62);
    grad.addColorStop(0, 'rgba(8, 12, 18, 0.56)');
    grad.addColorStop(0.58, 'rgba(8, 12, 18, 0.32)');
    grad.addColorStop(0.84, 'rgba(8, 12, 18, 0.08)');
    grad.addColorStop(1, 'rgba(8, 12, 18, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 128, 128);
    const tex = new THREE.CanvasTexture(canvas);
    tex.needsUpdate = true;
    disposableTextures.add(tex);
    return tex;
  })();
  const contactShadowMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xffffff,
      map: contactShadowTex ?? undefined,
      transparent: true,
      opacity: contactShadowTex ? 1.0 : 0,
      depthWrite: false,
    })
  );

  const trackOriginalMaterialAndTextures = (mat: THREE.Material) => {
    disposableMaterials.add(mat);
    const std = mat as THREE.MeshStandardMaterial;
    const texKeys = [
      'map',
      'normalMap',
      'roughnessMap',
      'metalnessMap',
      'emissiveMap',
      'aoMap',
      'alphaMap',
      'bumpMap',
    ] as const;
    for (const k of texKeys) {
      const tex = std[k];
      if (tex instanceof THREE.Texture) {
        disposableTextures.add(tex);
      }
    }
  };

  const getClearcoatPaintMat = (hex: number): THREE.MeshStandardMaterial => {
    const cached = paintMatCache.get(hex);
    if (cached) return cached;
    const mat = trackMat(
      new THREE.MeshStandardMaterial({
        color: hex,
        roughness: 0.2,
        metalness: 0.48,
        envMapIntensity: 1.4,
      })
    );
    paintMatCache.set(hex, mat);
    return mat;
  };

  const glassMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x162430,
      roughness: 0.08,
      metalness: 0.25,
      envMapIntensity: 1.65,
    })
  );

  const headlightMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xf8fafc,
      emissive: 0xfff8e1,
      emissiveIntensity: 0.35,
      roughness: 0.1,
      metalness: 0.12,
    })
  );

  const taillightMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xb91c1c,
      emissive: 0x7f1d1d,
      emissiveIntensity: 0.25,
      roughness: 0.16,
      metalness: 0.15,
    })
  );

  const trafficHeadlightMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: 0xfff6d6,
      emissiveIntensity: 2.35,
      roughness: 0.1,
      metalness: 0.12,
    })
  );

  const trafficTaillightMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xdc2626,
      emissive: 0xef4444,
      emissiveIntensity: 0.95,
      roughness: 0.14,
      metalness: 0.15,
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
            new THREE.MeshStandardMaterial({
              color: 0xdc2626,
              emissive: 0xff1111,
              emissiveIntensity: 0.45,
              roughness: 0.14,
              metalness: 0.15,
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

    // Disable expensive per-triangle shadow-map rasterization on detailed GLB cars (use 2-tri ground contact shadow instead!)
    instance.traverse((obj) => {
      if (!(obj instanceof THREE.Mesh)) return;
      obj.castShadow = false;
      obj.receiveShadow = true;
      if (Array.isArray(obj.material)) {
        obj.material = obj.material.map(remapMaterial);
      } else if (obj.material) {
        obj.material = remapMaterial(obj.material);
      }
    });

    // Straighten BMW M3 E30 front wheels, brake discs, calipers & logos from -28.7° showroom pose to 0° dead-straight
    if (slot.variant === 'SEDAN') {
      const bmwFrontWheelPattern = /^(BMW_E30_M3_(RIM|TIRE)|Brake_disc|Brembo_Calipers|Logo_Plane)/i;
      instance.traverse((obj) => {
        if (bmwFrontWheelPattern.test(obj.name || '') && Math.abs(obj.rotation.y) > 0.01) {
          obj.rotation.y = 0;
        }
      });
    }

    // Align raw GLB forward axis to +Z, then compute bounding box for exact real-world scaling & ground snap
    const holder = new THREE.Group();
    holder.name = `OpenSourceCarGLB-${slot.variant}`;
    instance.rotation.y = profile.alignYaw;
    holder.add(instance);
    holder.updateMatrixWorld(true);

    const rawBox = new THREE.Box3().setFromObject(instance);
    const rawSize = new THREE.Vector3();
    rawBox.getSize(rawSize);

    const scaledSize = new THREE.Vector3(1.85, 1.5, slot.targetLength ?? profile.defaultLength);
    if (rawSize.z > 1e-4 && rawSize.y > 1e-4 && rawSize.x > 1e-4) {
      const targetLen = slot.targetLength ?? profile.defaultLength;
      const baseScale = targetLen / rawSize.z;
      const wf = slot.widthFactor ?? profile.widthFactor;
      const hf = slot.heightFactor ?? profile.heightFactor;
      instance.scale.set(baseScale * wf, baseScale * hf, baseScale);
      holder.updateMatrixWorld(true);

      const scaledBox = new THREE.Box3().setFromObject(instance);
      scaledBox.getSize(scaledSize);
      const center = new THREE.Vector3();
      scaledBox.getCenter(center);
      // Center X/Z at origin and ground tire bottoms cleanly at local y = 0
      instance.position.set(-center.x, -scaledBox.min.y, -center.z);
      holder.updateMatrixWorld(true);
    }

    // Add 1 ultra-cheap 2-triangle soft radial-feathered ground contact shadow under the chassis
    const shadowQuad = new THREE.Mesh(contactShadowGeo, contactShadowMat);
    shadowQuad.name = 'CarContactShadow';
    shadowQuad.scale.set(scaledSize.x * 1.12, 1, scaledSize.z * 1.08);
    shadowQuad.position.set(0, 0.015, 0);
    shadowQuad.castShadow = false;
    shadowQuad.receiveShadow = false;
    holder.add(shadowQuad);

    // Extract axle-centered wheel pivots for moving traffic GLBs before freezing static bodywork
    const wheelPivots: THREE.Object3D[] = [];
    const dynamicWheelNodes = new Set<THREE.Object3D>();
    if (slot.onWheelsReady) {
      holder.updateMatrixWorld(true);
      const wheelTargets: THREE.Object3D[] = [];
      const wheelGroupPattern = /^(Q7wheel\d+|wheel_rf\d*|BMW_E30_M3_(RIM|TIRE).*)$/i;
      const bodyTrimExcludePattern = /(xl6_ext|xl6_int|console|dash|seat|door|boot|bumper|body|chassis|mirror|caliper|disc|dummy)/i;
      const collectWheelTargets = (node: THREE.Object3D) => {
        const name = node.name || '';
        if (name && !bodyTrimExcludePattern.test(name)) {
          if (wheelGroupPattern.test(name)) {
            wheelTargets.push(node);
            return; // Keep entire wheel assembly (tire + rim + spokes) as one rigid rotating unit
          }
          if (node instanceof THREE.Mesh && /wheel/i.test(name)) {
            wheelTargets.push(node);
            return;
          }
        }
        for (const child of node.children) {
          collectWheelTargets(child);
        }
      };
      collectWheelTargets(instance);

      for (const wt of wheelTargets) {
        const wBox = new THREE.Box3().setFromObject(wt);
        const wSize = new THREE.Vector3();
        wBox.getSize(wSize);
        const maxDim = Math.max(wSize.x, wSize.y, wSize.z);
        const wCenter = new THREE.Vector3();
        wBox.getCenter(wCenter);
        // Only accept true wheel-sized assemblies positioned on left/right axles at axle height
        if (
          !Number.isFinite(wCenter.x) ||
          !Number.isFinite(wCenter.y) ||
          !Number.isFinite(wCenter.z) ||
          maxDim < 0.35 ||
          maxDim > 0.98 ||
          wCenter.y > 0.62 ||
          Math.abs(wCenter.x) < 0.35
        ) {
          continue;
        }
        // Merge concentric wheel parts (e.g. separate RIM + TIRE sibling nodes) onto the same axle pivot
        let pivot = wheelPivots.find((p) => p.position.distanceTo(wCenter) < 0.16);
        if (!pivot) {
          pivot = new THREE.Group();
          pivot.name = `${wt.name}_Pivot`;
          pivot.position.copy(wCenter);
          holder.add(pivot);
          holder.updateMatrixWorld(true);
          wheelPivots.push(pivot);
          dynamicWheelNodes.add(pivot);
        }
        pivot.attach(wt);
        wt.traverse((child) => dynamicWheelNodes.add(child));
      }
    }

    // Detach procedural fallback from scene graph so it emits 0 draw calls
    // Note: Keep native GLB node hierarchy intact (never merge mirrored negative-determinant car panels)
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
      loader.setMeshoptDecoder(MeshoptDecoder);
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
                    if (obj instanceof THREE.Mesh) {
                      if (obj.geometry) {
                        disposableGeometries.add(obj.geometry);
                      }
                      const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
                      for (const m of mats) {
                        if (m) trackOriginalMaterialAndTextures(m);
                      }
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
      for (const t of disposableTextures) t.dispose();
      for (const m of disposableMaterials) m.dispose();
      disposableGeometries.clear();
      disposableTextures.clear();
      disposableMaterials.clear();
      paintMatCache.clear();
    },
  };
}
