import * as THREE from 'three';
import { GLTFLoader, type GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { clone as cloneSkinned } from 'three/examples/jsm/utils/SkeletonUtils.js';
import { COURTYARD_SOUTH_OFFSET, COURTYARD_UPPER_Y } from './labLayout';
import {
  createSeatedTypingClip,
  sanitizeRpmClip,
  type AvatarVariant,
} from './RemoteAvatarManager';

export interface LivingWorldHandle {
  group: THREE.Group;
  assetsReady: Promise<void>;
  update: (dtSec: number, timeSec: number, outdoorVisible: boolean) => void;
  dispose: () => void;
}

interface TrafficVehicleEntry {
  root: THREE.Group;
  wheels: THREE.Mesh[];
  speed: number;
  dirZ: 1 | -1;
  minZ: number;
  maxZ: number;
}

interface CampusCatAnim {
  torso: THREE.Mesh;
  tailPivot: THREE.Group;
  head: THREE.Group;
  phase: number;
}

type NpcBehavior = 'STANDING_IDLE' | 'SEATED_BENCH' | 'PATROL_WALK';

interface NpcPatrolSpec {
  axis: 'x' | 'z';
  min: number;
  max: number;
  speed: number;
  dir: 1 | -1;
}

interface RealisticNpcSlot {
  name: string;
  root: THREE.Group;
  fallback: THREE.Group;
  variant: AvatarVariant;
  behavior: NpcBehavior;
  outfitTopHex?: number;
  outfitBottomHex?: number;
  addSatpamCap?: boolean;
  timeOffset: number;
  patrol?: NpcPatrolSpec;
  mixer: THREE.AnimationMixer | null;
  riggedModel: THREE.Object3D | null;
}

interface PreparedNpcTemplate {
  scene: THREE.Group;
  scale: number;
  groundOffsetY: number;
  restHipsY: number;
  idleClip: THREE.AnimationClip;
  walkClip: THREE.AnimationClip;
  seatedClip: THREE.AnimationClip;
}

const NPC_VARIANT_URLS: Record<
  AvatarVariant,
  { model: string; idle: string; walk: string; targetHeight: number }
> = {
  male: {
    model: '/models/avatars/technician-male.glb',
    idle: '/models/animations/M_Standing_Idle_001.glb',
    walk: '/models/animations/M_Walk_001.glb',
    targetHeight: 1.75,
  },
  female: {
    model: '/models/avatars/technician-female.glb',
    idle: '/models/animations/F_Standing_Idle_Variations_001.glb',
    walk: '/models/animations/F_Walk_002.glb',
    targetHeight: 1.65,
  },
};

function disposeClonedScene(root: THREE.Object3D): void {
  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (!mesh.isMesh) return;
    const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    for (const m of mats) {
      if (!m) continue;
      if (m.userData?.npcOwnedMaterial) {
        m.dispose();
      }
    }
  });
}

function disposeTemplateScene(root: THREE.Object3D): void {
  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (!mesh.isMesh) return;
    mesh.geometry?.dispose();
    const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    for (const m of mats) {
      if (!m) continue;
      for (const value of Object.values(m)) {
        if (value && typeof value === 'object' && (value as THREE.Texture).isTexture) {
          (value as THREE.Texture).dispose();
        }
      }
      m.dispose();
    }
  });
}

/**
 * Builds realistic animated life in the UNIKOM courtyard & Bandung street corridor:
 * 1) Jl. Ir. H. Juanda (Dago) West street traffic (Bandung green Angkot, sedans, hatchback & motorcycles)
 * 2) Realistic rigged 3D GLB human NPCs with skeletal animations (zero blocky box people!):
 *    - Pak Satpam guarding Pos Satpam with security cap & skeletal standing idle
 *    - 3 UNIKOM students (male & female) seated naturally on courtyard tree-ring benches
 *    - 2 walking campus pedestrians strolling along Jl. Ir. H. Juanda & Jl. Dipati Ukur sidewalks
 * 3) Relaxed Kucing Kampus curling/napping beside the tree-ring bench
 */
export function buildCourtyardLivingWorld(loadExternalModels = true): LivingWorldHandle {
  const S = COURTYARD_SOUTH_OFFSET;
  const group = new THREE.Group();
  group.name = 'CourtyardLivingWorld';

  let disposed = false;
  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];
  const loadedTemplates: THREE.Group[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    materials.push(m);
    return m;
  };

  // Shared vehicle & prop materials
  const tireMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x181b20, roughness: 0.9 }));
  const rimMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xd1d5db, roughness: 0.35, metalness: 0.6 }));
  const glassMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.22, metalness: 0.35 }));
  const headlightMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xfef9c3, emissive: 0xfef08a, emissiveIntensity: 0.55 })
  );
  const taillightMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xdc2626, emissive: 0xb91c1c, emissiveIntensity: 0.5 })
  );
  const angkotGreenMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x158a55, roughness: 0.36, metalness: 0.2 }));
  const angkotOrangeMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xea580c, roughness: 0.4 }));
  const carWhiteMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.32, metalness: 0.24 }));
  const carSilverMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.3, metalness: 0.45 }));
  const carRedMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xc2410c, roughness: 0.34, metalness: 0.26 }));
  const carBlueMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.34, metalness: 0.26 }));
  const darkMetalMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x262930, roughness: 0.55, metalness: 0.5 }));

  // Organic fallback & prop materials (for Pak Satpam cap & Kucing Kampus)
  const skinMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xdca57c, roughness: 0.72 }));
  const satpamNavyMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x102a56, roughness: 0.72 }));
  const satpamGoldMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xeab308, roughness: 0.34, metalness: 0.58 }));
  const shoeMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x171717, roughness: 0.82 }));
  const catOrangeMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.88 }));
  const catCreamMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.88 }));
  const catNoseMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xf472b6, roughness: 0.6 }));

  // =========================================================================
  // 1. ANIMATED WEST STREET TRAFFIC (JL. IR. H. JUANDA / DAGO)
  // =========================================================================
  const trafficGroup = new THREE.Group();
  trafficGroup.name = 'WestStreetAnimatedTraffic';
  const streetSurfaceY = COURTYARD_UPPER_Y + 0.02;
  const trafficEntries: TrafficVehicleEntry[] = [];

  const wheelGeo = trackGeo(new THREE.CylinderGeometry(0.3, 0.3, 0.2, 12));
  const rimGeo = trackGeo(new THREE.CylinderGeometry(0.16, 0.16, 0.22, 10));
  const bikeWheelGeo = trackGeo(new THREE.CylinderGeometry(0.24, 0.24, 0.11, 10));
  const riderTorsoGeo = trackGeo(new THREE.CapsuleGeometry(0.16, 0.34, 6, 10));
  const riderHelmetGeo = trackGeo(new THREE.SphereGeometry(0.155, 12, 10));

  const addWheelPair = (
    parent: THREE.Group,
    wheels: THREE.Mesh[],
    halfTrack: number,
    zPos: number,
    yPos = 0.3
  ) => {
    for (const wx of [-halfTrack, halfTrack]) {
      const tire = new THREE.Mesh(wheelGeo, tireMat);
      tire.rotation.z = Math.PI / 2;
      tire.position.set(wx, yPos, zPos);
      const rim = new THREE.Mesh(rimGeo, rimMat);
      tire.add(rim);
      parent.add(tire);
      wheels.push(tire);
    }
  };

  const buildBandungAngkot = (x: number, z: number, dirZ: 1 | -1, speed: number) => {
    const v = new THREE.Group();
    v.name = 'WestTrafficAngkot';
    v.position.set(x, streetSurfaceY, z);
    v.rotation.y = dirZ === 1 ? 0 : Math.PI;
    const wheels: THREE.Mesh[] = [];

    const body = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.66, 1.44, 3.6)), angkotGreenMat);
    body.position.set(0, 1.06, -0.1);
    const nose = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.62, 0.72, 0.52)), angkotGreenMat);
    nose.position.set(0, 0.7, 1.88);
    const stripeL = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.05, 0.26, 3.1)), angkotOrangeMat);
    stripeL.position.set(0.84, 0.82, -0.05);
    const stripeR = stripeL.clone();
    stripeR.position.x = -0.84;
    const windshield = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.48, 0.56, 0.08)), glassMat);
    windshield.position.set(0, 1.38, 1.72);
    windshield.rotation.x = -0.24;
    const sideGlass = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.7, 0.52, 2.7)), glassMat);
    sideGlass.position.set(0, 1.42, -0.2);

    for (const lx of [-0.56, 0.56]) {
      const hl = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.24, 0.14, 0.06)), headlightMat);
      hl.position.set(lx, 0.66, 2.15);
      const tl = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.22, 0.16, 0.06)), taillightMat);
      tl.position.set(lx, 0.72, -1.92);
      v.add(hl, tl);
    }

    v.add(body, nose, stripeL, stripeR, windshield, sideGlass);
    addWheelPair(v, wheels, 0.82, 1.25);
    addWheelPair(v, wheels, 0.82, -1.18);
    trafficGroup.add(v);
    trafficEntries.push({ root: v, wheels, speed, dirZ, minZ: -116, maxZ: 82 });
  };

  const buildTrafficCar = (
    name: string,
    x: number,
    z: number,
    dirZ: 1 | -1,
    speed: number,
    bodyMat: THREE.Material
  ) => {
    const v = new THREE.Group();
    v.name = name;
    v.position.set(x, streetSurfaceY, z);
    v.rotation.y = dirZ === 1 ? 0 : Math.PI;
    const wheels: THREE.Mesh[] = [];

    const lower = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.74, 0.66, 4.05)), bodyMat);
    lower.position.set(0, 0.62, 0);
    const cabin = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.52, 0.56, 2.15)), bodyMat);
    cabin.position.set(0, 1.2, -0.18);
    const glass = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.56, 0.44, 1.92)), glassMat);
    glass.position.set(0, 1.2, -0.18);
    const frontGlass = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.42, 0.44, 0.08)), glassMat);
    frontGlass.position.set(0, 1.18, 0.9);
    frontGlass.rotation.x = -0.32;

    for (const lx of [-0.58, 0.58]) {
      const hl = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.26, 0.14, 0.06)), headlightMat);
      hl.position.set(lx, 0.68, 2.04);
      const tl = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.28, 0.14, 0.06)), taillightMat);
      tl.position.set(lx, 0.68, -2.04);
      v.add(hl, tl);
    }

    v.add(lower, cabin, glass, frontGlass);
    addWheelPair(v, wheels, 0.85, 1.25);
    addWheelPair(v, wheels, 0.85, -1.25);
    trafficGroup.add(v);
    trafficEntries.push({ root: v, wheels, speed, dirZ, minZ: -116, maxZ: 82 });
  };

  const buildTrafficMotor = (
    name: string,
    x: number,
    z: number,
    dirZ: 1 | -1,
    speed: number,
    bikeMat: THREE.Material
  ) => {
    const v = new THREE.Group();
    v.name = name;
    v.position.set(x, streetSurfaceY, z);
    v.rotation.y = dirZ === 1 ? 0 : Math.PI;
    const wheels: THREE.Mesh[] = [];

    const frame = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.34, 0.44, 1.48)), bikeMat);
    frame.position.set(0, 0.58, 0);
    const shield = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.42, 0.54, 0.24)), bikeMat);
    shield.position.set(0, 0.82, 0.58);
    const bar = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.68, 0.06, 0.06)), darkMetalMat);
    bar.position.set(0, 1.06, 0.54);
    const hl = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.16, 0.12, 0.06)), headlightMat);
    hl.position.set(0, 0.94, 0.72);
    const tl = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.14, 0.1, 0.06)), taillightMat);
    tl.position.set(0, 0.72, -0.76);

    // Rounded sculpted motorcycle rider silhouette (capsule torso + spherical helmet + dark visor)
    const riderTorso = new THREE.Mesh(riderTorsoGeo, darkMetalMat);
    riderTorso.position.set(0, 1.15, -0.06);
    riderTorso.rotation.x = 0.28;
    const helmet = new THREE.Mesh(riderHelmetGeo, carWhiteMat);
    helmet.position.set(0, 1.54, 0.04);
    const visor = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.22, 0.07, 0.08)), glassMat);
    visor.position.set(0, 1.53, 0.16);

    for (const wz of [0.6, -0.58]) {
      const w = new THREE.Mesh(bikeWheelGeo, tireMat);
      w.rotation.z = Math.PI / 2;
      w.position.set(0, 0.24, wz);
      v.add(w);
      wheels.push(w);
    }

    v.add(frame, shield, bar, hl, tl, riderTorso, helmet, visor);
    trafficGroup.add(v);
    trafficEntries.push({ root: v, wheels, speed, dirZ, minZ: -116, maxZ: 82 });
  };

  // Southbound lane (x = -36.5, unified convoy speed 5.6 m/s) & Northbound lane (x = -40.5, unified 5.4 m/s)
  // Motorcycles travel cleanly along the unobstructed lane shoulders (x = -34.9 & -42.1)
  buildBandungAngkot(-36.5, 22.0, 1, 5.6);
  buildTrafficCar('WestTrafficSedanWhite', -36.5, -68.0, 1, 5.6, carWhiteMat);
  buildTrafficMotor('WestTrafficMotorEastLane', -34.9, 10.0, 1, 6.9, carBlueMat);

  buildBandungAngkot(-40.5, 64.0, -1, 5.4);
  buildTrafficCar('WestTrafficHatchRed', -40.5, 18.0, -1, 5.4, carRedMat);
  buildTrafficCar('WestTrafficSedanSilver', -40.5, -56.0, -1, 5.4, carSilverMat);
  buildTrafficMotor('WestTrafficMotorWestLane', -42.1, -8.0, -1, 6.7, carRedMat);

  group.add(trafficGroup);

  // =========================================================================
  // 2. REALISTIC RIGGED 3D GLB HUMAN NPCS (PAK SATPAM, MAHASISWA, PEDESTRIANS)
  // =========================================================================
  const npcSlots: RealisticNpcSlot[] = [];

  // Smooth rounded organic fallback capsule rig (rendered only before GLB mounts or in jsdom tests)
  const fbHeadGeo = trackGeo(new THREE.SphereGeometry(0.13, 14, 10));
  const fbTorsoGeo = trackGeo(new THREE.CapsuleGeometry(0.15, 0.34, 6, 12));
  const fbLimbGeo = trackGeo(new THREE.CapsuleGeometry(0.055, 0.34, 4, 8));

  const buildSmoothFallback = (topHex: number, bottomHex: number, seated: boolean): THREE.Group => {
    const fb = new THREE.Group();
    const topMat = trackMat(new THREE.MeshStandardMaterial({ color: topHex, roughness: 0.7 }));
    const botMat = trackMat(new THREE.MeshStandardMaterial({ color: bottomHex, roughness: 0.8 }));
    const yBase = seated ? 0.42 : 0.0;

    const torso = new THREE.Mesh(fbTorsoGeo, topMat);
    torso.position.set(0, yBase + (seated ? 0.34 : 0.98), 0);
    torso.castShadow = true;
    const head = new THREE.Mesh(fbHeadGeo, skinMat);
    head.position.set(0, yBase + (seated ? 0.72 : 1.38), 0);
    head.castShadow = true;

    for (const sx of [-0.09, 0.09]) {
      const leg = new THREE.Mesh(fbLimbGeo, botMat);
      if (seated) {
        leg.position.set(sx, 0.25, 0.22);
      } else {
        leg.position.set(sx, 0.36, 0);
      }
      fb.add(leg);
    }
    for (const sx of [-0.21, 0.21]) {
      const arm = new THREE.Mesh(fbLimbGeo, topMat);
      arm.scale.set(0.82, 0.85, 0.82);
      arm.position.set(sx, yBase + (seated ? 0.36 : 0.96), seated ? 0.08 : 0);
      if (seated) arm.rotation.x = -0.55;
      fb.add(arm);
    }
    fb.add(torso, head);
    return fb;
  };

  const buildSatpamCapMesh = (): THREE.Group => {
    const cap = new THREE.Group();
    cap.name = 'SatpamPeakedCap';
    const crown = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.115, 0.105, 0.075, 16)),
      satpamNavyMat
    );
    crown.position.set(0, 0.214, 0.0);
    const band = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.108, 0.108, 0.024, 16)),
      shoeMat
    );
    band.position.set(0, 0.18, 0.0);
    const visor = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.112, 0.112, 0.014, 16, 1, false, -Math.PI * 0.42, Math.PI * 0.84)),
      shoeMat
    );
    visor.position.set(0, 0.174, 0.055);
    visor.rotation.x = 0.14;
    const emblem = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.018, 8, 8)), satpamGoldMat);
    emblem.position.set(0, 0.218, 0.108);
    cap.add(crown, band, visor, emblem);
    return cap;
  };

  const registerNpc = (spec: {
    name: string;
    x: number;
    y: number;
    z: number;
    rotY: number;
    variant: AvatarVariant;
    behavior: NpcBehavior;
    outfitTopHex?: number;
    outfitBottomHex?: number;
    addSatpamCap?: boolean;
    timeOffset: number;
    patrol?: NpcPatrolSpec;
  }) => {
    const root = new THREE.Group();
    root.name = spec.name;
    root.position.set(spec.x, spec.y, spec.z);
    root.rotation.y = spec.rotY;

    const fallback = buildSmoothFallback(
      spec.outfitTopHex ?? 0x1d4ed8,
      spec.outfitBottomHex ?? 0x1e293b,
      spec.behavior === 'SEATED_BENCH'
    );
    root.add(fallback);
    group.add(root);

    npcSlots.push({
      name: spec.name,
      root,
      fallback,
      variant: spec.variant,
      behavior: spec.behavior,
      outfitTopHex: spec.outfitTopHex,
      outfitBottomHex: spec.outfitBottomHex,
      addSatpamCap: spec.addSatpamCap,
      timeOffset: spec.timeOffset,
      patrol: spec.patrol,
      mixer: null,
      riggedModel: null,
    });
  };

  // 2A. Pak Satpam standing guard outside Pos Satpam (crisp white uniform shirt + navy pants + security cap!)
  registerNpc({
    name: 'NpcPakSatpam',
    x: -12.2,
    y: 0.06,
    z: 20.8 + S,
    rotY: Math.PI * 0.42,
    variant: 'male',
    behavior: 'STANDING_IDLE',
    outfitTopHex: 0xf8fafc,
    outfitBottomHex: 0x0f254a,
    addSatpamCap: true,
    timeOffset: 0.2,
  });

  // 2B. 3 Realistic UNIKOM Students seated on Courtyard Tree-Ring Benches (floor-grounded so hips rest on 0.48m bench!)
  registerNpc({
    name: 'NpcMahasiswa1',
    x: 3.45,
    y: 0.0,
    z: 14.8,
    rotY: -Math.PI / 2,
    variant: 'male',
    behavior: 'SEATED_BENCH',
    outfitTopHex: 0x1e40af,
    outfitBottomHex: 0x1e293b,
    timeOffset: 0.0,
  });
  registerNpc({
    name: 'NpcMahasiswa2',
    x: 4.6,
    y: 0.0,
    z: 24.32,
    rotY: 0,
    variant: 'female',
    behavior: 'SEATED_BENCH',
    outfitTopHex: 0x9f1239,
    outfitBottomHex: 0x1f2937,
    timeOffset: 0.85,
  });
  registerNpc({
    name: 'NpcMahasiswa3',
    x: 10.4,
    y: COURTYARD_UPPER_Y,
    z: 45.4 + S,
    rotY: -Math.PI / 2,
    variant: 'female',
    behavior: 'SEATED_BENCH',
    outfitTopHex: 0x0f766e,
    outfitBottomHex: 0x27272a,
    timeOffset: 1.45,
  });

  // 2C. 2 Realistic Walking Bandung Pedestrians along clear unobstructed Jl. Dipati Ukur sidewalk lanes (-Z UNIKOM corridor)!
  registerNpc({
    name: 'NpcPedestrianDago',
    x: -32.15,
    y: COURTYARD_UPPER_Y + 0.08,
    z: 12.0,
    rotY: 0,
    variant: 'female',
    behavior: 'PATROL_WALK',
    outfitTopHex: 0xe2e8f0,
    outfitBottomHex: 0x1e3a5f,
    timeOffset: 0.4,
    patrol: { axis: 'z', min: -90.0, max: 38.0, speed: 1.32, dir: -1 },
  });
  registerNpc({
    name: 'NpcPedestrianDipatiUkur',
    x: -45.0,
    y: COURTYARD_UPPER_Y + 0.08,
    z: -56.0,
    rotY: Math.PI,
    variant: 'male',
    behavior: 'PATROL_WALK',
    outfitTopHex: 0x1d4ed8,
    outfitBottomHex: 0x18181b,
    timeOffset: 1.1,
    patrol: { axis: 'z', min: -102.0, max: -24.0, speed: 1.42, dir: -1 },
  });

  // Load & mount realistic rigged ReadyPlayerMe/Mixamo human GLBs onto all NPC slots
  const mountRealisticNpc = (slot: RealisticNpcSlot, tpl: PreparedNpcTemplate) => {
    if (disposed || slot.riggedModel) return;
    const cloned = cloneSkinned(tpl.scene);

    // Subtle realistic clothing tinting while keeping sculpted face, hair, skin & shading textures intact!
    cloned.traverse((obj) => {
      const mesh = obj as THREE.Mesh;
      if (!mesh.isMesh) return;
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      mesh.frustumCulled = false;

      const lname = (mesh.name || '').toLowerCase();
      const applyTint = (srcMat: THREE.Material, hex: number): THREE.Material => {
        const nextMat = srcMat.clone();
        nextMat.userData = { ...nextMat.userData, npcOwnedMaterial: true };
        const std = nextMat as THREE.MeshStandardMaterial;
        if (std.color) {
          std.color.setHex(hex);
          // For Pak Satpam crisp white uniform, brighten slightly so texture reads cleanly as white shirt
          if (hex === 0xf8fafc) {
            std.roughness = Math.min(0.85, (std.roughness ?? 0.7) + 0.05);
          }
        }
        return nextMat;
      };

      if (slot.outfitTopHex !== undefined && /outfit_top|shirt|jacket|torso|top/.test(lname)) {
        mesh.material = Array.isArray(mesh.material)
          ? mesh.material.map((m) => applyTint(m, slot.outfitTopHex!))
          : applyTint(mesh.material, slot.outfitTopHex);
      } else if (
        slot.outfitBottomHex !== undefined &&
        /outfit_bottom|pants|trouser|bottom/.test(lname)
      ) {
        mesh.material = Array.isArray(mesh.material)
          ? mesh.material.map((m) => applyTint(m, slot.outfitBottomHex!))
          : applyTint(mesh.material, slot.outfitBottomHex);
      }
    });

    if (slot.addSatpamCap) {
      const headBone = cloned.getObjectByName('Head');
      if (headBone) {
        headBone.add(buildSatpamCapMesh());
      }
    }

    const holder = new THREE.Group();
    holder.name = `${slot.name}RiggedGLB`;
    cloned.scale.setScalar(tpl.scale);
    cloned.position.set(0, tpl.groundOffsetY, 0);
    holder.add(cloned);

    const mixer = new THREE.AnimationMixer(cloned);
    const clip =
      slot.behavior === 'SEATED_BENCH'
        ? tpl.seatedClip
        : slot.behavior === 'PATROL_WALK'
          ? tpl.walkClip
          : tpl.idleClip;
    const action = mixer.clipAction(clip);
    action.setLoop(THREE.LoopRepeat, Infinity);
    // Gentle natural tempo (relaxed bench sitting, calm guard idle, realistic urban stroll)
    action.timeScale =
      slot.behavior === 'SEATED_BENCH' ? 0.55 : slot.behavior === 'PATROL_WALK' ? 0.96 : 0.9;
    action.play();
    mixer.setTime(slot.timeOffset);

    // Detach fallback cleanly so only the realistic rigged 3D human renders!
    slot.fallback.visible = false;
    slot.fallback.parent?.remove(slot.fallback);
    slot.root.add(holder);
    slot.mixer = mixer;
    slot.riggedModel = holder;
  };

  const isJsdom =
    typeof navigator !== 'undefined' && /jsdom/i.test(navigator.userAgent || '');

  const loadVariantNpcTemplate = async (
    loader: GLTFLoader,
    variant: AvatarVariant
  ): Promise<void> => {
    const cfg = NPC_VARIANT_URLS[variant];
    try {
      const [modelGltf, idleGltf, walkGltf] = await Promise.all([
        loader.loadAsync(cfg.model),
        loader.loadAsync(cfg.idle),
        loader.loadAsync(cfg.walk),
      ]);
      if (disposed) {
        disposeTemplateScene(modelGltf.scene);
        return;
      }

      const tplScene = modelGltf.scene;
      loadedTemplates.push(tplScene);
      tplScene.updateMatrixWorld(true);
      const box = new THREE.Box3().setFromObject(tplScene);
      const rawHeight = box.max.y - box.min.y;
      const scale = rawHeight > 0.1 ? cfg.targetHeight / rawHeight : 1;
      const groundOffsetY = Number.isFinite(box.min.y) ? -box.min.y * scale : 0;
      const hipsBone = tplScene.getObjectByName('Hips');
      const restHipsY = hipsBone && hipsBone.position.y > 0.2 ? hipsBone.position.y : 1.0;

      const extractClip = (gltf: GLTF, name: string): THREE.AnimationClip =>
        gltf.animations[0] ?? new THREE.AnimationClip(name, 1, []);

      const prepared: PreparedNpcTemplate = {
        scene: tplScene,
        scale,
        groundOffsetY,
        restHipsY,
        idleClip: sanitizeRpmClip(extractClip(idleGltf, `${variant}_npc_idle`), restHipsY),
        walkClip: sanitizeRpmClip(extractClip(walkGltf, `${variant}_npc_walk`), restHipsY),
        seatedClip: createSeatedTypingClip(restHipsY, variant),
      };

      for (const slot of npcSlots) {
        if (slot.variant === variant) {
          mountRealisticNpc(slot, prepared);
        }
      }
    } catch {
      // Keep smooth rounded fallback cleanly on offline/network errors
    }
  };

  const assetsReady: Promise<void> =
    loadExternalModels && typeof window !== 'undefined' && !isJsdom
      ? (() => {
          const loader = new GLTFLoader();
          return Promise.allSettled([
            loadVariantNpcTemplate(loader, 'male'),
            loadVariantNpcTemplate(loader, 'female'),
          ]).then(() => undefined);
        })()
      : Promise.resolve();

  // =========================================================================
  // 3. NPC: KUCING KAMPUS (SLEEPING/RELAXING ON WEST TREE-RING BENCH)
  // =========================================================================
  const catAnims: CampusCatAnim[] = [];
  const buildSleepingCat = (
    name: string,
    x: number,
    y: number,
    z: number,
    rotY: number,
    furMat: THREE.Material,
    bellyMat: THREE.Material,
    phase: number
  ) => {
    const cat = new THREE.Group();
    cat.name = name;
    cat.position.set(x, y, z);
    cat.rotation.y = rotY;

    const torso = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.16, 14, 12)), furMat);
    torso.scale.set(1.35, 0.72, 1.0);
    torso.position.set(0, 0.11, 0);
    torso.castShadow = true;

    const chestPatch = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.11, 12, 10)), bellyMat);
    chestPatch.scale.set(0.9, 0.7, 0.95);
    chestPatch.position.set(0.12, 0.09, 0.04);

    const head = new THREE.Group();
    head.position.set(0.19, 0.14, 0.04);
    const skull = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.095, 12, 10)), furMat);
    const muzzle = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.045, 10, 8)), bellyMat);
    muzzle.position.set(0.075, -0.02, 0);
    const nose = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.014, 6, 6)), catNoseMat);
    nose.position.set(0.11, -0.012, 0);
    const earGeo = trackGeo(new THREE.ConeGeometry(0.034, 0.068, 6));
    const earL = new THREE.Mesh(earGeo, furMat);
    earL.position.set(0.01, 0.088, 0.055);
    earL.rotation.z = -0.18;
    const earR = new THREE.Mesh(earGeo, furMat);
    earR.position.set(0.01, 0.088, -0.055);
    earR.rotation.z = -0.18;
    head.add(skull, muzzle, nose, earL, earR);

    for (const pz of [-0.055, 0.055]) {
      const paw = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.036, 8, 6)), bellyMat);
      paw.scale.set(1.3, 0.6, 0.9);
      paw.position.set(0.24, 0.03, pz + 0.03);
      cat.add(paw);
    }

    const tailPivot = new THREE.Group();
    tailPivot.position.set(-0.19, 0.08, 0);
    const tailSeg = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.024, 0.028, 0.24, 10)), furMat);
    tailSeg.rotation.z = Math.PI / 2;
    tailSeg.position.set(-0.1, 0, 0.04);
    tailSeg.rotation.y = 0.45;
    tailPivot.add(tailSeg);

    cat.add(torso, chestPatch, head, tailPivot);
    group.add(cat);
    catAnims.push({ torso, tailPivot, head, phase });
  };

  buildSleepingCat('NpcKucingKampusBench', -4.22, 0.48, 18.85, 0.65, catOrangeMat, catCreamMat, 0.0);

  const update = (dtSec: number, timeSec: number, outdoorVisible: boolean) => {
    if (!outdoorVisible) return;

    const clampedDt = Math.min(0.1, Math.max(0, dtSec));

    // 1) Advance Jl. Ir. H. Juanda (Dago) West street traffic
    for (let i = 0; i < trafficEntries.length; i += 1) {
      const entry = trafficEntries[i];
      let nextZ = entry.root.position.z + entry.dirZ * entry.speed * clampedDt;
      if (entry.dirZ === 1 && nextZ > entry.maxZ) nextZ = entry.minZ;
      else if (entry.dirZ === -1 && nextZ < entry.minZ) nextZ = entry.maxZ;
      entry.root.position.z = nextZ;

      const wheelSpin = entry.speed * clampedDt * 3.1;
      for (let w = 0; w < entry.wheels.length; w += 1) {
        entry.wheels[w].rotation.x += wheelSpin;
      }
    }

    // 2) Update all realistic rigged human NPC skeletal animations & pedestrian patrols
    for (let i = 0; i < npcSlots.length; i += 1) {
      const slot = npcSlots[i];
      if (slot.mixer) {
        slot.mixer.update(clampedDt);
      }
      if (slot.patrol) {
        const p = slot.patrol;
        if (p.axis === 'z') {
          let nz = slot.root.position.z + p.dir * p.speed * clampedDt;
          if (nz >= p.max) {
            nz = p.max;
            p.dir = -1;
          } else if (nz <= p.min) {
            nz = p.min;
            p.dir = 1;
          }
          slot.root.position.z = nz;
          slot.root.rotation.y = p.dir === 1 ? 0 : Math.PI;
        } else {
          let nx = slot.root.position.x + p.dir * p.speed * clampedDt;
          if (nx >= p.max) {
            nx = p.max;
            p.dir = -1;
          } else if (nx <= p.min) {
            nx = p.min;
            p.dir = 1;
          }
          slot.root.position.x = nx;
          slot.root.rotation.y = p.dir === 1 ? Math.PI / 2 : -Math.PI / 2;
        }
      }
    }

    // 3) Kucing Kampus rhythmic sleeping breath & gentle tail curl
    for (let i = 0; i < catAnims.length; i += 1) {
      const c = catAnims[i];
      const breath = 1 + Math.sin(timeSec * 2.1 + c.phase) * 0.045;
      c.torso.scale.y = 0.72 * breath;
      c.tailPivot.rotation.y = Math.sin(timeSec * 1.4 + c.phase) * 0.22;
      c.head.rotation.z = Math.sin(timeSec * 0.6 + c.phase) * 0.04;
    }
  };

  const dispose = () => {
    disposed = true;
    for (const slot of npcSlots) {
      slot.mixer?.stopAllAction();
      if (slot.riggedModel) {
        disposeClonedScene(slot.riggedModel);
      }
    }
    for (const tpl of loadedTemplates) {
      disposeTemplateScene(tpl);
    }
    geometries.forEach((g) => g.dispose());
    materials.forEach((m) => m.dispose());
  };

  return { group, assetsReady, update, dispose };
}
