import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { batchStaticMeshes, freezeStaticTransforms } from './scenePerfUtils';
import {
  createCarCrashEffects,
  createInitialCarDamageState,
  deformCarBodyGeometry,
  evaluateCarImpact,
  repairCarBodyGeometry,
  type CarDamageState,
  type CarDamageZone,
  type CarImpactEvaluation,
} from './CarDamageSystem';

// Module-level shared GLB template cache so all 4 car managers reuse the same GPU buffers & textures!
const globalCarTemplatePromises = new Map<CarAssetKey, Promise<THREE.Group | null>>();

function loadSharedCarTemplate(key: CarAssetKey): Promise<THREE.Group | null> {
  const existing = globalCarTemplatePromises.get(key);
  if (existing) return existing;
  const loader = new GLTFLoader();
  loader.setMeshoptDecoder(MeshoptDecoder);
  const promise = new Promise<THREE.Group | null>((resolve) => {
    try {
      loader.load(
        OPEN_SOURCE_CAR_URLS[key],
        (gltf) => resolve(gltf.scene),
        undefined,
        () => resolve(null)
      );
    } catch {
      resolve(null);
    }
  });
  globalCarTemplatePromises.set(key, promise);
  return promise;
}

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

export interface ParkedCarEntry {
  id: string;
  carRoot: THREE.Group;
  variant: OpenSourceCarVariant;
  bodyHex: number;
  targetLength?: number;
  heightFactor?: number;
  colliderId?: string;
  taken: boolean;
}

const parkedCarRegistry = new Map<string, ParkedCarEntry>();
const takenCarColliderIds = new Set<string>();
const extraTakenCollidersByCarId = new Map<string, string[]>();
let globalParkedCarSeq = 0;

export function getParkedCars(): ParkedCarEntry[] {
  return Array.from(parkedCarRegistry.values());
}

export function getParkedCarById(id: string): ParkedCarEntry | undefined {
  return parkedCarRegistry.get(id);
}

export function getTakenCarColliderIds(): ReadonlySet<string> {
  return takenCarColliderIds;
}

export function setParkedCarTaken(
  id: string,
  taken: boolean,
  extraColliderIds?: readonly string[]
): void {
  const entry = parkedCarRegistry.get(id);
  if (!entry) return;
  entry.taken = taken;
  entry.carRoot.visible = !taken;
  if (entry.colliderId) {
    if (taken) takenCarColliderIds.add(entry.colliderId);
    else takenCarColliderIds.delete(entry.colliderId);
  }
  if (taken) {
    if (extraColliderIds && extraColliderIds.length > 0) {
      const unique = Array.from(new Set(extraColliderIds));
      extraTakenCollidersByCarId.set(id, unique);
      for (const cid of unique) {
        takenCarColliderIds.add(cid);
      }
    }
  } else {
    const prevExtra = extraTakenCollidersByCarId.get(id);
    if (prevExtra) {
      for (const cid of prevExtra) {
        takenCarColliderIds.delete(cid);
      }
      extraTakenCollidersByCarId.delete(id);
    }
  }
}

export function resetAllParkedCarsTaken(): void {
  takenCarColliderIds.clear();
  extraTakenCollidersByCarId.clear();
  for (const entry of parkedCarRegistry.values()) {
    entry.taken = false;
    entry.carRoot.visible = true;
  }
}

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
  /** Mark this parked car as mountable & drivable by the player */
  drivable?: boolean;
  /** Optional deterministic ID for parked car registry */
  drivableId?: string;
  /** Optional static collider ID in labLayout.ts to disable while this car is driven away */
  colliderId?: string;
  /** Optional callback receiving axle-centered wheel pivots extracted from the GLB */
  onWheelsReady?: (wheels: THREE.Object3D[]) => void;
  /** Optional callback receiving dedicated per-car GLB headlight material for dynamic/crash lighting */
  onHeadlightMaterialReady?: (mat: THREE.MeshStandardMaterial) => void;
  /** Optional callback receiving dedicated per-car GLB taillight material for dynamic braking glow */
  onTaillightMaterialReady?: (mat: THREE.MeshStandardMaterial) => void;
  /** Optional callback receiving mutable per-car batched bodywork geometries for real-time denting */
  onBodyGeometriesReady?: (geometries: THREE.BufferGeometry[]) => void;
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
export function createOpenSourceCarManager(scopePrefix?: string): OpenSourceCarManager {
  const slots: CarGlbSlot[] = [];
  const registeredParkedIds: string[] = [];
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

  const sanitizedOrigMatCache = new Map<THREE.Material, THREE.Material>();
  const sanitizeOriginalCarMat = (orig: THREE.Material): THREE.Material => {
    const cached = sanitizedOrigMatCache.get(orig);
    if (cached) return cached;
    // CRITICAL: Strip KHR_materials_transmission / MeshPhysicalMaterial so Three.js NEVER runs a 2x full-scene renderTransmissionPass!
    const phys = orig as THREE.MeshPhysicalMaterial;
    const isPhys = orig instanceof THREE.MeshPhysicalMaterial || (typeof phys.transmission === 'number' && phys.transmission > 0);
    if (!isPhys) {
      sanitizedOrigMatCache.set(orig, orig);
      return orig;
    }
    const clean = trackMat(
      new THREE.MeshStandardMaterial({
        name: orig.name,
        color: phys.color ? phys.color.clone() : new THREE.Color(0xffffff),
        map: phys.map ?? null,
        normalMap: phys.normalMap ?? null,
        roughnessMap: phys.roughnessMap ?? null,
        metalnessMap: phys.metalnessMap ?? null,
        emissive: phys.emissive ? phys.emissive.clone() : new THREE.Color(0x000000),
        emissiveMap: phys.emissiveMap ?? null,
        emissiveIntensity: phys.emissiveIntensity ?? 1,
        roughness: typeof phys.roughness === 'number' ? phys.roughness : 0.45,
        metalness: typeof phys.metalness === 'number' ? phys.metalness : 0.25,
        transparent: Boolean(phys.transparent || (typeof phys.transmission === 'number' && phys.transmission > 0.1)),
        opacity:
          typeof phys.transmission === 'number' && phys.transmission > 0.1
            ? Math.min(phys.opacity ?? 1, 0.55)
            : phys.opacity ?? 1,
        alphaTest: phys.alphaTest ?? 0,
        side: phys.side ?? THREE.FrontSide,
        envMapIntensity: phys.envMapIntensity ?? 1.0,
      })
    );
    sanitizedOrigMatCache.set(orig, clean);
    return clean;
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

    const perCarHeadMat = slot.onHeadlightMaterialReady
      ? trackMat(
          new THREE.MeshStandardMaterial({
            color: 0xf8fafc,
            emissive: 0xfff8dc,
            emissiveIntensity: slot.isTraffic ? 1.5 : 0.25,
            roughness: 0.14,
            metalness: 0.12,
          })
        )
      : null;
    const activeHeadlightMat = perCarHeadMat ?? (slot.isTraffic ? trafficHeadlightMat : headlightMat);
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
      return sanitizeOriginalCarMat(orig);
    };

    // Disable expensive per-triangle shadow-map rasterization on detailed GLB cars (use 2-tri ground contact shadow instead!)
    // Also hide unseen interior/engine submeshes behind opaque tinted glass (~500K+ tris saved across courtyard & street!)
    const hiddenInteriorPattern = /(InteriorA_Material1|EngineA_Material1|^Q7interior$|^xl6_int_)/i;
    instance.traverse((obj) => {
      if (!(obj instanceof THREE.Mesh)) return;
      if (hiddenInteriorPattern.test(obj.name || '')) {
        obj.visible = false;
        return;
      }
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
    // Winding-safe static mesh batching merges mirrored negative-determinant car panels cleanly by material!
    slot.fallbackGroup.visible = false;
    slot.fallbackGroup.parent?.remove(slot.fallbackGroup);
    slot.carRoot.add(holder);
    const bodyBatch = batchStaticMeshes(holder, {
      includeNamedMeshes: true,
      excludeSubtrees: wheelPivots,
      excludeObjects: [shadowQuad],
      batchNamePrefix: 'CarBodyBatch',
    });
    for (const g of bodyBatch.mergedGeometries) {
      disposableGeometries.add(g);
    }
    if (wheelPivots.length > 0) {
      for (const pivot of wheelPivots) {
        const wBatch = batchStaticMeshes(pivot, {
          includeNamedMeshes: true,
          batchNamePrefix: 'CarWheelBatch',
        });
        for (const g of wBatch.mergedGeometries) {
          disposableGeometries.add(g);
        }
      }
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
    if (perCarHeadMat) {
      slot.onHeadlightMaterialReady?.(perCarHeadMat);
    }
    if (perCarTailMat) {
      slot.onTaillightMaterialReady?.(perCarTailMat);
    }
    if (slot.onBodyGeometriesReady) {
      const mutableBodyGeos = [...bodyBatch.mergedGeometries];
      if (mutableBodyGeos.length === 0) {
        holder.traverse((n) => {
          if (n instanceof THREE.Mesh && n !== shadowQuad && !dynamicWheelNodes.has(n)) {
            const clonedGeo = n.geometry.clone();
            n.geometry = clonedGeo;
            disposableGeometries.add(clonedGeo);
            mutableBodyGeos.push(clonedGeo);
          }
        });
      }
      slot.onBodyGeometriesReady(mutableBodyGeos);
    }
  };

  return {
    registerSlot: (slot: CarGlbSlot) => {
      slots.push(slot);
      if (slot.drivable && !slot.isTraffic) {
        const prefix = scopePrefix ?? 'car';
        const id = slot.drivableId ?? `${prefix}-${++globalParkedCarSeq}`;
        parkedCarRegistry.set(id, {
          id,
          carRoot: slot.carRoot,
          variant: slot.variant,
          bodyHex: slot.bodyHex,
          targetLength: slot.targetLength,
          heightFactor: slot.heightFactor,
          colliderId: slot.colliderId,
          taken: false,
        });
        registeredParkedIds.push(id);
      }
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

      const promises: Promise<void>[] = [];
      for (const [key, keySlots] of byKey.entries()) {
        promises.push(
          loadSharedCarTemplate(key).then((templateScene) => {
            if (disposed || !templateScene) return;
            for (const slot of keySlots) {
              mountCarInstance(templateScene, slot);
            }
          })
        );
      }
      return Promise.all(promises).then(() => undefined);
    },
    dispose: () => {
      disposed = true;
      for (const id of registeredParkedIds) {
        const entry = parkedCarRegistry.get(id);
        if (entry?.colliderId) {
          takenCarColliderIds.delete(entry.colliderId);
        }
        const extraIds = extraTakenCollidersByCarId.get(id);
        if (extraIds) {
          for (const cid of extraIds) takenCarColliderIds.delete(cid);
          extraTakenCollidersByCarId.delete(id);
        }
        parkedCarRegistry.delete(id);
      }
      registeredParkedIds.length = 0;
      void disposeSceneMeshes;
      void trackOriginalMaterialAndTextures;
      for (const g of disposableGeometries) g.dispose();
      for (const t of disposableTextures) t.dispose();
      for (const m of disposableMaterials) m.dispose();
      disposableGeometries.clear();
      disposableTextures.clear();
      disposableMaterials.clear();
      paintMatCache.clear();
      sanitizedOrigMatCache.clear();
    },
  };
}

export interface DrivableCarVisualHandle {
  root: THREE.Group;
  setActiveState: (active: boolean) => void;
  setBraking: (braking: boolean) => void;
  setSuspension: (pitchX: number, rollZ: number) => void;
  spinWheels: (deltaRad: number) => void;
  applyCrashImpact: (
    zone: CarDamageZone,
    localOffsetX: number,
    impactSpeed: number
  ) => CarImpactEvaluation;
  updateEffects: (dtSec: number, carSpeed: number) => void;
  getDamageState: () => CarDamageState;
  repair: () => void;
  dispose: () => void;
}

/**
 * Builds a drivable 3D car visual facing local -Z (matching Three.js player & motorcycle
 * forward vector `(-sin(yaw), 0, -cos(yaw))`), mounting the shared realistic GLB model
 * asynchronously with spinning wheels, LED headlights, dynamic brake taillights, suspension
 * pitch/roll, and real-time 3D vertex deformation ("penyok") + crash sparks/smoke.
 */
export function createDrivableCarVisual(
  variant: OpenSourceCarVariant,
  bodyHex: number,
  opts?: { active?: boolean; targetLength?: number; heightFactor?: number }
): DrivableCarVisualHandle {
  const root = new THREE.Group();
  root.name = `DrivableCar_${variant}`;

  const suspensionGroup = new THREE.Group();
  suspensionGroup.name = 'CarSuspensionPivot';
  root.add(suspensionGroup);

  // Inner carRoot faces local +Z as expected by OpenSourceCarManager; rotating PI aligns it to local -Z!
  const carRoot = new THREE.Group();
  carRoot.rotation.y = Math.PI;
  suspensionGroup.add(carRoot);

  const localGeos: THREE.BufferGeometry[] = [];
  const localMats: THREE.Material[] = [];
  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    localGeos.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    localMats.push(m);
    return m;
  };

  // Subdivided procedural fallback so vertex denting works immediately even before GLB mounts
  const fallbackGroup = new THREE.Group();
  const profile = CAR_VARIANT_PROFILES[variant];
  const len = opts?.targetLength ?? profile.defaultLength;
  const halfLen = len * 0.49;
  const bodyMat = trackMat(
    new THREE.MeshStandardMaterial({ color: bodyHex, roughness: 0.24, metalness: 0.45 })
  );
  const cabinMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x162430, roughness: 0.14, metalness: 0.25 })
  );
  const wheelMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x181b20, roughness: 0.9 }));

  const chassisGeo = trackGeo(new THREE.BoxGeometry(1.78, 0.56, len * 0.94, 6, 3, 10));
  chassisGeo.translate(0, 0.54, 0);
  const chassis = new THREE.Mesh(chassisGeo, bodyMat);
  const cabinGeo = trackGeo(new THREE.BoxGeometry(1.52, 0.48, len * 0.52, 4, 2, 6));
  cabinGeo.translate(0, 1.02, -0.15);
  const cabin = new THREE.Mesh(cabinGeo, cabinMat);
  fallbackGroup.add(chassis, cabin);
  const fallbackBodyGeos: THREE.BufferGeometry[] = [chassisGeo, cabinGeo];

  const fallbackWheels: THREE.Object3D[] = [];
  const wGeo = trackGeo(new THREE.CylinderGeometry(0.34, 0.34, 0.24, 14));
  wGeo.rotateZ(Math.PI / 2);
  for (const [wx, wz] of [
    [-0.84, len * 0.3],
    [0.84, len * 0.3],
    [-0.84, -len * 0.3],
    [0.84, -len * 0.3],
  ]) {
    const wMesh = new THREE.Mesh(wGeo, wheelMat);
    wMesh.position.set(wx, 0.34, wz);
    fallbackGroup.add(wMesh);
    fallbackWheels.push(wMesh);
  }
  // Fallback-only headlight/taillight strips (mounted inside fallbackGroup so they detach cleanly once GLB loads — zero floating lamps!)
  const fbHeadMat = trackMat(new THREE.MeshBasicMaterial({ color: 0xfff8dc }));
  const fbTailMat = trackMat(new THREE.MeshBasicMaterial({ color: 0xff2222 }));
  const lampGeo = trackGeo(new THREE.BoxGeometry(0.3, 0.08, 0.03));
  const fbHlLeft = new THREE.Mesh(lampGeo, fbHeadMat);
  fbHlLeft.position.set(0.58, 0.62, len * 0.47);
  const fbHlRight = new THREE.Mesh(lampGeo, fbHeadMat);
  fbHlRight.position.set(-0.58, 0.62, len * 0.47);
  const fbTlLeft = new THREE.Mesh(lampGeo, fbTailMat);
  fbTlLeft.position.set(0.58, 0.68, -len * 0.47);
  const fbTlRight = new THREE.Mesh(lampGeo, fbTailMat);
  fbTlRight.position.set(-0.58, 0.68, -len * 0.47);
  fallbackGroup.add(fbHlLeft, fbHlRight, fbTlLeft, fbTlRight);
  carRoot.add(fallbackGroup);

  const crashFx = createCarCrashEffects(suspensionGroup, halfLen);

  let glbWheels: THREE.Object3D[] = [];
  let glbBodyGeos: THREE.BufferGeometry[] = [];
  let glbHeadMat: THREE.MeshStandardMaterial | null = null;
  let glbTailMat: THREE.MeshStandardMaterial | null = null;
  let isActive = Boolean(opts?.active);
  let isBraking = false;
  let damageState: CarDamageState = createInitialCarDamageState();
  const recordedImpacts: Array<{ zone: CarDamageZone; localOffsetX: number; dentStrength: number }> = [];

  const updateLampVisuals = () => {
    fbHlLeft.visible = isActive && !damageState.frontLeftLampBroken;
    fbHlRight.visible = isActive && !damageState.frontRightLampBroken;
    fbTlLeft.visible = isActive && !damageState.rearLeftLampBroken;
    fbTlRight.visible = isActive && !damageState.rearRightLampBroken;
    if (glbHeadMat) {
      const bothFrontBroken = damageState.frontLeftLampBroken && damageState.frontRightLampBroken;
      const oneFrontBroken = damageState.frontLeftLampBroken || damageState.frontRightLampBroken;
      glbHeadMat.emissiveIntensity =
        !isActive || bothFrontBroken ? 0.02 : oneFrontBroken ? 0.75 : 1.85;
    }
    if (glbTailMat) {
      const bothRearBroken = damageState.rearLeftLampBroken && damageState.rearRightLampBroken;
      const oneRearBroken = damageState.rearLeftLampBroken || damageState.rearRightLampBroken;
      const baseTail = isBraking ? 3.8 : 0.65;
      glbTailMat.emissiveIntensity =
        !isActive || bothRearBroken ? 0.05 : oneRearBroken ? baseTail * 0.5 : baseTail;
    }
  };
  updateLampVisuals();

  const singleCarManager = createOpenSourceCarManager();
  singleCarManager.registerSlot({
    carRoot,
    fallbackGroup,
    variant,
    bodyHex,
    targetLength: opts?.targetLength,
    heightFactor: opts?.heightFactor,
    isTraffic: true,
    castShadow: true,
    onWheelsReady: (wheels) => {
      glbWheels = wheels;
    },
    onHeadlightMaterialReady: (mat) => {
      glbHeadMat = mat;
      updateLampVisuals();
    },
    onTaillightMaterialReady: (mat) => {
      glbTailMat = mat;
      updateLampVisuals();
    },
    onBodyGeometriesReady: (geos) => {
      glbBodyGeos = geos;
      // Replay any crash dents that occurred before the GLB finished streaming in
      for (const imp of recordedImpacts) {
        deformCarBodyGeometry(glbBodyGeos, imp.zone, imp.localOffsetX, imp.dentStrength, halfLen, 0.92);
      }
    },
  });
  void singleCarManager.startLoading();

  return {
    root,
    setActiveState: (active: boolean) => {
      isActive = active;
      updateLampVisuals();
    },
    setBraking: (braking: boolean) => {
      if (isBraking === braking) return;
      isBraking = braking;
      updateLampVisuals();
    },
    setSuspension: (pitchX: number, rollZ: number) => {
      suspensionGroup.rotation.x = pitchX;
      suspensionGroup.rotation.z = rollZ;
    },
    spinWheels: (deltaRad: number) => {
      const list = glbWheels.length > 0 ? glbWheels : fallbackWheels;
      for (let i = 0; i < list.length; i += 1) {
        list[i].rotation.x += deltaRad;
      }
    },
    applyCrashImpact: (zone, localOffsetX, impactSpeed) => {
      const evalRes = evaluateCarImpact(damageState, impactSpeed, zone, localOffsetX);
      if (!evalRes.applied) return evalRes;
      damageState = evalRes.nextState;
      recordedImpacts.push({ zone, localOffsetX, dentStrength: evalRes.dentStrength });
      const activeGeos = glbBodyGeos.length > 0 ? glbBodyGeos : fallbackBodyGeos;
      deformCarBodyGeometry(activeGeos, zone, localOffsetX, evalRes.dentStrength, halfLen, 0.92);
      crashFx.triggerImpactBurst(zone, localOffsetX, evalRes.dentStrength);
      crashFx.syncDamageVisuals(damageState);
      updateLampVisuals();
      return evalRes;
    },
    updateEffects: (dtSec, carSpeed) => {
      crashFx.update(dtSec, carSpeed);
    },
    getDamageState: () => damageState,
    repair: () => {
      damageState = createInitialCarDamageState();
      recordedImpacts.length = 0;
      repairCarBodyGeometry(fallbackBodyGeos);
      if (glbBodyGeos.length > 0) {
        repairCarBodyGeometry(glbBodyGeos);
      }
      crashFx.syncDamageVisuals(damageState);
      updateLampVisuals();
    },
    dispose: () => {
      root.parent?.remove(root);
      crashFx.dispose();
      singleCarManager.dispose();
      for (const g of localGeos) g.dispose();
      for (const m of localMats) m.dispose();
    },
  };
}
