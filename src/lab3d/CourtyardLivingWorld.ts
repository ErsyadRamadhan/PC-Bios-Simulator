import * as THREE from 'three';
import { GLTFLoader, type GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { clone as cloneSkinned } from 'three/examples/jsm/utils/SkeletonUtils.js';
import {
  COURTYARD_RAMP_AND_CLASS_SHIFT_Z,
  COURTYARD_SOUTH_OFFSET,
  COURTYARD_UPPER_Y,
  DIPATI_UKUR_SHIFT_X,
} from './labLayout';
import { createOpenSourceCarManager, type OpenSourceCarVariant } from './OpenSourceCarLoader';
import {
  createOpenSourceMotorcycleManager,
  type OpenSourceBikeVariant,
} from './OpenSourceMotorcycleLoader';
import {
  stepStreetTraffic,
  type TrafficAgent,
} from './StreetTrafficSystem';
import {
  createSeatedTypingClip,
  sanitizeRpmClip,
  type AvatarVariant,
} from './RemoteAvatarManager';
import {
  computeNpcHitOutcome,
  getNpcPersona,
  pickNpcDialogueLine,
  type InteractiveNpcSnapshot,
  type NpcBubbleTone,
  type NpcHitEffect,
  type NpcInteractContext,
  type NpcInteractOutcome,
  type NpcMood,
  type NpcPersona,
  type NpcTrigger,
} from './NpcInteractionSystem';
import { isMotorcyclePositionIndoors } from './DrivableMotorcycleController';
import type { PlayerEmoteId } from '../multiplayer/types';

export interface LivingWorldHandle {
  group: THREE.Group;
  trafficAgents: TrafficAgent[];
  assetsReady: Promise<void>;
  getInteractiveNpcs: () => InteractiveNpcSnapshot[];
  interactWithNpc: (npcId: string, ctx: NpcInteractContext) => NpcInteractOutcome | null;
  punchNpc: (
    npcId: string,
    damage: number,
    dirX: number,
    dirZ: number,
    heavy: boolean
  ) => NpcHitEffect | null;
  notifyNpcEmote: (
    playerPos: { x: number; y: number; z: number },
    emote: PlayerEmoteId,
    nowMs: number
  ) => NpcInteractOutcome | null;
  notifyNpcHorn: (
    playerPos: { x: number; y: number; z: number },
    nowMs: number
  ) => NpcInteractOutcome | null;
  checkMotorcycleNpcHit: (
    bikeX: number,
    bikeY: number,
    bikeZ: number,
    bikeYaw: number,
    bikeSpeed: number,
    nowMs: number
  ) => NpcHitEffect | null;
  update: (
    dtSec: number,
    timeSec: number,
    outdoorVisible: boolean,
    stepOwnTraffic?: boolean,
    playerPos?: { x: number; z: number },
    renderDistance?: number
  ) => void;
  dispose: () => void;
}

interface NpcSpeechBubbleHandle {
  sprite: THREE.Sprite;
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  tex: THREE.CanvasTexture;
  mat: THREE.SpriteMaterial;
  lastKey: string;
  timerSec: number;
}

interface CampusCatAnim {
  id: string;
  root: THREE.Group;
  persona: NpcPersona;
  torso: THREE.Mesh;
  tailPivot: THREE.Group;
  head: THREE.Group;
  phase: number;
  talkCount: number;
  serviceCooldownUntilMs: number;
  happyTimerSec: number;
  startleTimerSec: number;
  bubble: NpcSpeechBubbleHandle | null;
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
  persona: NpcPersona;
  root: THREE.Group;
  fallback: THREE.Group;
  variant: AvatarVariant;
  behavior: NpcBehavior;
  outfitTopHex?: number;
  outfitBottomHex?: number;
  addSatpamCap?: boolean;
  heightScale?: number;
  timeOffset: number;
  patrol?: NpcPatrolSpec;
  mixer: THREE.AnimationMixer | null;
  riggedModel: THREE.Object3D | null;
  idleAction: THREE.AnimationAction | null;
  walkAction: THREE.AnimationAction | null;
  seatedAction: THREE.AnimationAction | null;
  activeClipKind: 'idle' | 'walk' | 'seated';
  headBone: THREE.Object3D | null;
  rightArmBone: THREE.Object3D | null;
  homeX: number;
  homeY: number;
  homeZ: number;
  homeYaw: number;
  mood: NpcMood;
  hp: number;
  stateTimerSec: number;
  gestureTimerSec: number;
  talkCount: number;
  serviceCooldownUntilMs: number;
  proximityGreetCooldownUntilMs: number;
  hitCooldownUntilMs: number;
  fleeDirX: number;
  fleeDirZ: number;
  knockVelX: number;
  knockVelZ: number;
  returningHome: boolean;
  bubble: NpcSpeechBubbleHandle | null;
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
    targetHeight: 1.7,
  },
  female: {
    model: '/models/avatars/technician-female.glb',
    idle: '/models/animations/F_Standing_Idle_Variations_001.glb',
    walk: '/models/animations/F_Walk_002.glb',
    targetHeight: 1.6,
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
  // 1. ANIMATED WEST STREET TRAFFIC (JL. DIPATI UKUR — GLB CARS & MOTORCYCLES)
  // =========================================================================
  const trafficGroup = new THREE.Group();
  trafficGroup.name = 'WestStreetAnimatedTraffic';
  const streetSurfaceY = COURTYARD_UPPER_Y + 0.02;
  const trafficAgents: TrafficAgent[] = [];
  const trafficCarManager = createOpenSourceCarManager();
  const trafficBikeManager = createOpenSourceMotorcycleManager();

  const brakeGlowMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xff2222,
      emissive: 0xff1111,
      emissiveIntensity: 3.1,
      roughness: 0.18,
    })
  );
  const riderHairMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.86 }));
  const riderJeansMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x1e3a5f, roughness: 0.82 }));
  const riderGloveMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x1f2937, roughness: 0.72 }));
  const riderBackpackMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.78 }));
  const riderVisorMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0x0f172a,
      roughness: 0.12,
      metalness: 0.35,
      clearcoat: 1.0,
      side: THREE.DoubleSide,
    })
  );
  const riderJacketPalette = [0x16a34a, 0x2563eb, 0x9f1239, 0x334155].map((hex) =>
    trackMat(new THREE.MeshStandardMaterial({ color: hex, roughness: 0.68 }))
  );
  const riderHelmetPalette = [0xf8fafc, 0x0f766e, 0xdc2626, 0x1e293b].map((hex) =>
    trackMat(new THREE.MeshStandardMaterial({ color: hex, roughness: 0.24, metalness: 0.25 }))
  );

  const wheelGeo = trackGeo(new THREE.CylinderGeometry(0.3, 0.3, 0.2, 12));
  const rimGeo = trackGeo(new THREE.CylinderGeometry(0.16, 0.16, 0.22, 10));
  const bikeWheelGeo = trackGeo(new THREE.CylinderGeometry(0.24, 0.24, 0.11, 10));
  const riderUpperArmGeo = trackGeo(new THREE.CapsuleGeometry(0.048, 0.22, 4, 8));
  const riderForeArmGeo = trackGeo(new THREE.CapsuleGeometry(0.042, 0.22, 4, 8));
  const riderHandGeo = trackGeo(new THREE.SphereGeometry(0.046, 8, 8));
  const riderJointGeo = trackGeo(new THREE.SphereGeometry(0.052, 8, 8));
  const riderShoeGeo = trackGeo(new THREE.BoxGeometry(0.095, 0.08, 0.22));
  const riderHelmetGeo = trackGeo(new THREE.SphereGeometry(0.15, 14, 12));
  const riderVisorGeo = trackGeo(
    new THREE.CylinderGeometry(0.156, 0.156, 0.072, 14, 1, true, -Math.PI * 0.36, Math.PI * 0.72)
  );
  const riderUpAxis = new THREE.Vector3(0, 1, 0);

  const connectLimb = (
    parent: THREE.Object3D,
    a: THREE.Vector3,
    b: THREE.Vector3,
    rTop: number,
    rBot: number,
    mat: THREE.Material
  ) => {
    const dir = new THREE.Vector3().subVectors(b, a);
    const len = dir.length();
    if (len < 1e-4) return;
    const mesh = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(rTop, rBot, len, 8)),
      mat
    );
    mesh.position.addVectors(a, b).multiplyScalar(0.5);
    mesh.quaternion.setFromUnitVectors(riderUpAxis, dir.normalize());
    parent.add(mesh);
  };

  const buildRealisticMotorcycleRider = (
    variant: OpenSourceBikeVariant,
    jacketIdx: number,
    helmetIdx: number,
    hasBackpack: boolean
  ): THREE.Group => {
    const rider = new THREE.Group();
    rider.name = 'MotorcycleRiderRig';
    const jacketMat = riderJacketPalette[jacketIdx % riderJacketPalette.length];
    const helmetMat = riderHelmetPalette[helmetIdx % riderHelmetPalette.length];

    const isScooter = variant === 'MATIC' || variant === 'SCOOPY_RETRO' || variant === 'MAXI';
    const seatY = isScooter ? 0.64 : 0.74;
    const seatZ = isScooter ? -0.2 : -0.22;
    const gripX = isScooter ? 0.25 : 0.26;
    const gripY = isScooter ? 0.88 : 0.9;
    const gripZ = isScooter ? 0.25 : 0.28;
    const footX = isScooter ? 0.14 : 0.17;
    const footY = isScooter ? 0.27 : 0.34;
    const footZ = isScooter ? 0.08 : -0.04;

    const pelvisPos = new THREE.Vector3(0, seatY + 0.08, seatZ);
    const chestPos = new THREE.Vector3(0, seatY + 0.48, seatZ + (isScooter ? 0.07 : 0.14));
    const neckPos = new THREE.Vector3(0, seatY + 0.6, seatZ + (isScooter ? 0.09 : 0.17));
    const headPos = new THREE.Vector3(0, seatY + 0.73, seatZ + (isScooter ? 0.11 : 0.19));

    // Connected pelvis -> torso -> neck -> helmet + curved flush visor
    const pelvis = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.145, 10, 8)), riderJeansMat);
    pelvis.scale.set(1.15, 0.85, 1.0);
    pelvis.position.copy(pelvisPos);
    rider.add(pelvis);
    connectLimb(rider, pelvisPos, chestPos, 0.15, 0.13, jacketMat);
    const chestCap = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.15, 10, 8)), jacketMat);
    chestCap.scale.set(1.22, 0.78, 0.85);
    chestCap.position.copy(chestPos);
    rider.add(chestCap);
    connectLimb(rider, chestPos, neckPos, 0.055, 0.065, skinMat);

    const helmet = new THREE.Mesh(riderHelmetGeo, helmetMat);
    helmet.position.copy(headPos);
    const visor = new THREE.Mesh(riderVisorGeo, riderVisorMat);
    visor.position.set(headPos.x, headPos.y - 0.01, headPos.z);
    rider.add(helmet, visor);

    if (hasBackpack) {
      const pack = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.26, 0.32, 0.13)), riderBackpackMat);
      pack.position.set(0, seatY + 0.34, seatZ - 0.14);
      pack.rotation.x = isScooter ? 0.18 : 0.32;
      rider.add(pack);
    }

    // Connected point-to-point Left & Right Arms (shoulder -> elbow -> hand gripping handlebar)
    // and Legs (hip -> knee -> ankle -> sneaker resting on footboard/footpeg)
    for (const side of [-1, 1] as const) {
      const shoulderPos = new THREE.Vector3(side * 0.18, chestPos.y - 0.02, chestPos.z - 0.01);
      const handPos = new THREE.Vector3(side * gripX, gripY, gripZ);
      const elbowPos = new THREE.Vector3(
        side * (gripX + 0.02),
        (shoulderPos.y + handPos.y) * 0.5 - 0.09,
        (shoulderPos.z + handPos.z) * 0.5 - 0.02
      );

      const shJoint = new THREE.Mesh(riderJointGeo, jacketMat);
      shJoint.position.copy(shoulderPos);
      const elJoint = new THREE.Mesh(riderJointGeo, jacketMat);
      elJoint.scale.setScalar(0.84);
      elJoint.position.copy(elbowPos);
      const hand = new THREE.Mesh(riderHandGeo, riderGloveMat);
      hand.name = side < 0 ? 'RiderLeftHand' : 'RiderRightHand';
      hand.position.copy(handPos);
      connectLimb(rider, shoulderPos, elbowPos, 0.048, 0.044, jacketMat);
      connectLimb(rider, elbowPos, handPos, 0.042, 0.036, jacketMat);
      rider.add(shJoint, elJoint, hand);

      const hipPos = new THREE.Vector3(side * 0.11, pelvisPos.y - 0.03, pelvisPos.z + 0.02);
      const anklePos = new THREE.Vector3(side * footX, footY + 0.04, footZ);
      const kneePos = new THREE.Vector3(
        side * (footX + 0.04),
        isScooter ? seatY - 0.04 : seatY - 0.06,
        isScooter ? seatZ + 0.3 : seatZ + 0.28
      );

      const knJoint = new THREE.Mesh(riderJointGeo, riderJeansMat);
      knJoint.scale.setScalar(1.1);
      knJoint.position.copy(kneePos);
      const shoe = new THREE.Mesh(riderShoeGeo, shoeMat);
      shoe.position.set(anklePos.x, footY, anklePos.z + 0.05);
      connectLimb(rider, hipPos, kneePos, 0.064, 0.056, riderJeansMat);
      connectLimb(rider, kneePos, anklePos, 0.054, 0.044, riderJeansMat);
      rider.add(knJoint, shoe);
    }

    return rider;
  };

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

  const DIPATI_UKUR_TRAFFIC_MIN_Z = -279;
  const DIPATI_UKUR_TRAFFIC_MAX_Z = 84;

  const buildBandungAngkot = (id: string, x: number, z: number, dirZ: 1 | -1, speed: number) => {
    const v = new THREE.Group();
    v.name = id;
    v.position.set(x, streetSurfaceY, z);
    v.rotation.y = dirZ === 1 ? 0 : Math.PI;
    const pitchGroup = new THREE.Group();
    v.add(pitchGroup);

    const fallbackGroup = new THREE.Group();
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
      fallbackGroup.add(hl, tl);
    }

    fallbackGroup.add(body, nose, stripeL, stripeR, windshield, sideGlass);
    addWheelPair(fallbackGroup, wheels, 0.82, 1.25);
    addWheelPair(fallbackGroup, wheels, 0.82, -1.18);
    pitchGroup.add(fallbackGroup);

    const brakeLights: THREE.Object3D[] = [];
    for (const lx of [-0.56, 0.56]) {
      const bl = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.24, 0.14, 0.06)), brakeGlowMat);
      bl.position.set(lx, 0.72, -1.94);
      bl.visible = false;
      fallbackGroup.add(bl);
      brakeLights.push(bl);
    }

    const agent: TrafficAgent = {
      id,
      kind: 'ANGKOT',
      root: v,
      pitchGroup,
      brakeLights,
      wheels,
      laneX: x,
      dirZ,
      minZ: DIPATI_UKUR_TRAFFIC_MIN_Z,
      maxZ: DIPATI_UKUR_TRAFFIC_MAX_Z,
      roadMinX: -44.45 + DIPATI_UKUR_SHIFT_X,
      roadMaxX: -34.05 + DIPATI_UKUR_SHIFT_X,
      cruiseSpeed: speed,
      currentSpeed: speed,
      halfWidth: 0.9,
      halfLength: 2.15,
      hornCooldownSec: 0,
      blockedTimeSec: 0,
      pitchRad: 0,
      vibPhase: Math.abs(z) * 0.2,
    };

    trafficCarManager.registerSlot({
      carRoot: pitchGroup,
      fallbackGroup,
      variant: 'VAN',
      bodyHex: 0x0e8b56,
      targetLength: 4.15,
      castShadow: false,
      isTraffic: true,
      onWheelsReady: (pivots) => {
        if (pivots.length > 0) {
          agent.wheels = pivots;
        }
      },
      onTaillightMaterialReady: (mat) => {
        agent.brakeMaterial = mat;
        agent.brakeLights = [];
      },
    });

    trafficGroup.add(v);
    trafficAgents.push(agent);
  };

  const buildTrafficCar = (
    name: string,
    x: number,
    z: number,
    dirZ: 1 | -1,
    speed: number,
    bodyMat: THREE.Material,
    variant: OpenSourceCarVariant,
    bodyHex: number
  ) => {
    const v = new THREE.Group();
    v.name = name;
    v.position.set(x, streetSurfaceY, z);
    v.rotation.y = dirZ === 1 ? 0 : Math.PI;
    const pitchGroup = new THREE.Group();
    v.add(pitchGroup);

    const fallbackGroup = new THREE.Group();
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
      fallbackGroup.add(hl, tl);
    }

    fallbackGroup.add(lower, cabin, glass, frontGlass);
    addWheelPair(fallbackGroup, wheels, 0.85, 1.25);
    addWheelPair(fallbackGroup, wheels, 0.85, -1.25);
    pitchGroup.add(fallbackGroup);

    const brakeLights: THREE.Object3D[] = [];
    for (const lx of [-0.58, 0.58]) {
      const bl = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.28, 0.14, 0.06)), brakeGlowMat);
      bl.position.set(lx, 0.68, -2.06);
      bl.visible = false;
      fallbackGroup.add(bl);
      brakeLights.push(bl);
    }

    const agent: TrafficAgent = {
      id: name,
      kind: 'CAR',
      root: v,
      pitchGroup,
      brakeLights,
      wheels,
      laneX: x,
      dirZ,
      minZ: DIPATI_UKUR_TRAFFIC_MIN_Z,
      maxZ: DIPATI_UKUR_TRAFFIC_MAX_Z,
      roadMinX: -44.45 + DIPATI_UKUR_SHIFT_X,
      roadMaxX: -34.05 + DIPATI_UKUR_SHIFT_X,
      cruiseSpeed: speed,
      currentSpeed: speed,
      halfWidth: 0.92,
      halfLength: 2.15,
      hornCooldownSec: 0,
      blockedTimeSec: 0,
      pitchRad: 0,
      vibPhase: Math.abs(z) * 0.17,
    };

    trafficCarManager.registerSlot({
      carRoot: pitchGroup,
      fallbackGroup,
      variant,
      bodyHex,
      targetLength: 4.25,
      castShadow: false,
      isTraffic: true,
      onWheelsReady: (pivots) => {
        if (pivots.length > 0) {
          agent.wheels = pivots;
        }
      },
      onTaillightMaterialReady: (mat) => {
        agent.brakeMaterial = mat;
        agent.brakeLights = [];
      },
    });

    trafficGroup.add(v);
    trafficAgents.push(agent);
  };

  const buildTrafficMotor = (
    name: string,
    x: number,
    z: number,
    dirZ: 1 | -1,
    speed: number,
    bikeMat: THREE.Material,
    variant: OpenSourceBikeVariant,
    bodyHex: number,
    hasKnalpotBrong = false
  ) => {
    const v = new THREE.Group();
    v.name = name;
    v.position.set(x, streetSurfaceY, z);
    v.rotation.y = dirZ === 1 ? 0 : Math.PI;
    const pitchGroup = new THREE.Group();
    v.add(pitchGroup);

    const fallbackGroup = new THREE.Group();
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
    fallbackGroup.add(frame, shield, bar, hl, tl);
    for (const wz of [0.6, -0.58]) {
      const w = new THREE.Mesh(bikeWheelGeo, tireMat);
      w.rotation.z = Math.PI / 2;
      w.position.set(0, 0.24, wz);
      fallbackGroup.add(w);
      wheels.push(w);
    }
    pitchGroup.add(fallbackGroup);

    // Connected point-to-point motorcycle rider sitting flush on saddle with hands gripping handlebars
    const riderIdx = Math.abs(Math.round(z)) % 4;
    const riderRig = buildRealisticMotorcycleRider(
      variant,
      riderIdx,
      riderIdx + 1,
      riderIdx % 2 === 0
    );
    pitchGroup.add(riderRig);

    const brakeTail = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.16, 0.1, 0.05)),
      brakeGlowMat
    );
    brakeTail.position.set(0, 0.72, -0.78);
    brakeTail.visible = false;
    fallbackGroup.add(brakeTail);

    const agent: TrafficAgent = {
      id: name,
      kind: 'MOTOR',
      root: v,
      pitchGroup,
      brakeLights: [brakeTail],
      wheels,
      laneX: x,
      dirZ,
      minZ: DIPATI_UKUR_TRAFFIC_MIN_Z,
      maxZ: DIPATI_UKUR_TRAFFIC_MAX_Z,
      roadMinX: -44.45 + DIPATI_UKUR_SHIFT_X,
      roadMaxX: -34.05 + DIPATI_UKUR_SHIFT_X,
      cruiseSpeed: speed,
      currentSpeed: speed,
      halfWidth: 0.44,
      halfLength: 0.98,
      hornCooldownSec: 0,
      blockedTimeSec: 0,
      pitchRad: 0,
      vibPhase: Math.abs(z) * 0.25,
      hasKnalpotBrong,
    };

    trafficBikeManager.registerSlot({
      bikeRoot: pitchGroup,
      fallbackGroup,
      variant,
      bodyHex,
      leanZ: 0,
      isTraffic: true,
      castShadow: false,
      onMounted: ({ bikeBounds, tailMat }) => {
        if (tailMat) {
          agent.brakeMaterial = tailMat;
          agent.brakeLights = [];
        } else {
          // Tiny flush rear brake jewel directly on actual GLB fender (zero floating gap)
          const flushBrake = new THREE.Mesh(
            trackGeo(new THREE.BoxGeometry(0.11, 0.055, 0.025)),
            brakeGlowMat
          );
          flushBrake.position.set(0, bikeBounds.max.y * 0.54, bikeBounds.min.z + 0.03);
          flushBrake.visible = false;
          pitchGroup.add(flushBrake);
          agent.brakeLights = [flushBrake];
        }
      },
    });

    trafficGroup.add(v);
    trafficAgents.push(agent);
  };

  // Widened 12.8m Jl. Dipati Ukur lanes shifted by DIPATI_UKUR_SHIFT_X (-3.0m), spanning end-to-end (-279..+84)
  buildBandungAngkot('WestTrafficAngkotSouth', -36.8 + DIPATI_UKUR_SHIFT_X, 22.0, 1, 5.4);
  buildTrafficCar('WestTrafficSedanWhite', -36.8 + DIPATI_UKUR_SHIFT_X, -110.0, 1, 5.8, carWhiteMat, 'SEDAN', 0xf1f5f9);
  buildTrafficMotor('WestTrafficMotorFastSouth', -36.8 + DIPATI_UKUR_SHIFT_X, -230.0, 1, 8.6, carRedMat, 'SPORT', 0xdc2626, true);
  buildTrafficMotor('WestTrafficMotorEastLane', -34.8 + DIPATI_UKUR_SHIFT_X, -30.0, 1, 7.6, carBlueMat, 'MATIC', 0x1d4ed8);
  buildTrafficMotor('WestTrafficMotorEastSport', -34.8 + DIPATI_UKUR_SHIFT_X, -175.0, 1, 8.2, carRedMat, 'STREET', 0x1e293b, true);

  buildBandungAngkot('WestTrafficAngkotNorth', -41.8 + DIPATI_UKUR_SHIFT_X, 64.0, -1, 5.3);
  buildTrafficCar('WestTrafficHatchRed', -41.8 + DIPATI_UKUR_SHIFT_X, -55.0, -1, 5.7, carRedMat, 'HATCHBACK', 0xdc2626);
  buildTrafficCar('WestTrafficSedanSilver', -41.8 + DIPATI_UKUR_SHIFT_X, -185.0, -1, 5.6, carSilverMat, 'SUV', 0x94a3b8);
  buildTrafficMotor('WestTrafficMotorFastNorth', -41.8 + DIPATI_UKUR_SHIFT_X, -255.0, -1, 8.8, carBlueMat, 'SPORT', 0x0284c7, true);
  buildTrafficMotor('WestTrafficMotorWestLane', -43.5 + DIPATI_UKUR_SHIFT_X, 12.0, -1, 7.4, carRedMat, 'SCOOPY_RETRO', 0xfef3c7);
  buildTrafficMotor('WestTrafficMotorWestStreet', -43.5 + DIPATI_UKUR_SHIFT_X, -135.0, -1, 7.8, carBlueMat, 'STREET', 0x0f172a);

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
    const neck = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.05, 0.058, 0.09, 8)), skinMat);
    neck.position.set(0, yBase + (seated ? 0.6 : 1.24), 0);
    const head = new THREE.Mesh(fbHeadGeo, skinMat);
    head.position.set(0, yBase + (seated ? 0.72 : 1.38), 0);
    head.castShadow = true;
    const hair = new THREE.Mesh(fbHeadGeo, riderHairMat);
    hair.scale.set(1.04, 0.75, 1.04);
    hair.position.set(0, yBase + (seated ? 0.77 : 1.43), -0.02);

    for (const sx of [-0.09, 0.09]) {
      const leg = new THREE.Mesh(fbLimbGeo, botMat);
      if (seated) {
        leg.position.set(sx, 0.25, 0.22);
      } else {
        leg.position.set(sx, 0.38, 0);
      }
      const shoe = new THREE.Mesh(riderShoeGeo, shoeMat);
      shoe.position.set(sx, 0.05, seated ? 0.26 : 0.04);
      fb.add(leg, shoe);
    }
    for (const sx of [-0.21, 0.21]) {
      const upperArm = new THREE.Mesh(riderUpperArmGeo, topMat);
      upperArm.position.set(sx, yBase + (seated ? 0.42 : 1.06), seated ? 0.04 : 0);
      const foreArm = new THREE.Mesh(riderForeArmGeo, skinMat);
      foreArm.position.set(sx, yBase + (seated ? 0.28 : 0.82), seated ? 0.16 : 0.04);
      if (seated) foreArm.rotation.x = -0.85;
      const hand = new THREE.Mesh(riderHandGeo, skinMat);
      hand.position.set(sx, yBase + (seated ? 0.24 : 0.68), seated ? 0.26 : 0.06);
      fb.add(upperArm, foreArm, hand);
    }
    fb.add(torso, neck, head, hair);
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
    heightScale?: number;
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
    if (spec.heightScale && spec.heightScale !== 1) {
      fallback.scale.setScalar(spec.heightScale);
    }
    root.add(fallback);
    group.add(root);

    npcSlots.push({
      name: spec.name,
      persona: getNpcPersona(spec.name, spec.variant),
      root,
      fallback,
      variant: spec.variant,
      behavior: spec.behavior,
      outfitTopHex: spec.outfitTopHex,
      outfitBottomHex: spec.outfitBottomHex,
      addSatpamCap: spec.addSatpamCap,
      heightScale: spec.heightScale,
      timeOffset: spec.timeOffset,
      patrol: spec.patrol,
      mixer: null,
      riggedModel: null,
      idleAction: null,
      walkAction: null,
      seatedAction: null,
      activeClipKind:
        spec.behavior === 'SEATED_BENCH'
          ? 'seated'
          : spec.behavior === 'PATROL_WALK'
            ? 'walk'
            : 'idle',
      headBone: null,
      rightArmBone: null,
      homeX: spec.x,
      homeY: spec.y,
      homeZ: spec.z,
      homeYaw: spec.rotY,
      mood: 'CALM',
      hp: 100,
      stateTimerSec: 0,
      gestureTimerSec: 0,
      talkCount: 0,
      serviceCooldownUntilMs: 0,
      proximityGreetCooldownUntilMs: 0,
      hitCooldownUntilMs: 0,
      fleeDirX: 0,
      fleeDirZ: 0,
      knockVelX: 0,
      knockVelZ: 0,
      returningHome: false,
      bubble: null,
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
    z: 27.32,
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
    z: 45.4 + S + COURTYARD_RAMP_AND_CLASS_SHIFT_Z,
    rotY: -Math.PI / 2,
    variant: 'female',
    behavior: 'SEATED_BENCH',
    outfitTopHex: 0x0f766e,
    outfitBottomHex: 0x27272a,
    timeOffset: 1.45,
  });

  // 2C. Realistic Walking Bandung Pedestrians centered cleanly on 2.30m Jl. Dipati Ukur sidewalks!
  registerNpc({
    name: 'NpcPedestrianDago',
    x: -31.65 + DIPATI_UKUR_SHIFT_X,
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
    x: -46.05 + DIPATI_UKUR_SHIFT_X,
    y: COURTYARD_UPPER_Y + 0.08,
    z: -56.0,
    rotY: Math.PI,
    variant: 'male',
    behavior: 'PATROL_WALK',
    outfitTopHex: 0x1d4ed8,
    outfitBottomHex: 0x18181b,
    timeOffset: 1.1,
    patrol: { axis: 'z', min: -120.0, max: -24.0, speed: 1.42, dir: -1 },
  });
  registerNpc({
    name: 'NpcPedestrianUnikomPlaza',
    x: -46.25 + DIPATI_UKUR_SHIFT_X,
    y: COURTYARD_UPPER_Y + 0.08,
    z: -72.0,
    rotY: 0,
    variant: 'female',
    behavior: 'PATROL_WALK',
    outfitTopHex: 0x0f766e,
    outfitBottomHex: 0x1e293b,
    timeOffset: 0.65,
    patrol: { axis: 'z', min: -120.0, max: -30.0, speed: 1.28, dir: 1 },
  });
  registerNpc({
    name: 'NpcPedestrianUnikommart',
    x: -31.65 + DIPATI_UKUR_SHIFT_X,
    y: COURTYARD_UPPER_Y + 0.08,
    z: -8.0,
    rotY: Math.PI,
    variant: 'male',
    behavior: 'PATROL_WALK',
    outfitTopHex: 0x7c2d12,
    outfitBottomHex: 0x1e293b,
    timeOffset: 1.75,
    patrol: { axis: 'z', min: -26.0, max: 28.0, speed: 1.35, dir: -1 },
  });

  // 2D. 8 Realistic Rigged GLB UNIKOM Students across the deep Gedung Miracle Cobble Plaza
  registerNpc({
    name: 'NpcMiracleStudent1',
    x: -56.1 + DIPATI_UKUR_SHIFT_X,
    y: COURTYARD_UPPER_Y + 0.08,
    z: -52.6,
    rotY: Math.PI * 0.45,
    variant: 'female',
    behavior: 'STANDING_IDLE',
    outfitTopHex: 0xf1f5f9,
    outfitBottomHex: 0x1f2937,
    heightScale: 0.98,
    timeOffset: 0.25,
  });
  registerNpc({
    name: 'NpcMiracleStudent2',
    x: -55.4 + DIPATI_UKUR_SHIFT_X,
    y: COURTYARD_UPPER_Y + 0.08,
    z: -54.8,
    rotY: Math.PI * 0.32,
    variant: 'male',
    behavior: 'STANDING_IDLE',
    outfitTopHex: 0x1e293b,
    outfitBottomHex: 0x334155,
    heightScale: 1.0,
    timeOffset: 1.1,
  });
  registerNpc({
    name: 'NpcMiracleStudent3',
    x: -52.8 + DIPATI_UKUR_SHIFT_X,
    y: COURTYARD_UPPER_Y + 0.08,
    z: -51.8,
    rotY: Math.PI * 0.58,
    variant: 'male',
    behavior: 'STANDING_IDLE',
    outfitTopHex: 0xd6d3d1,
    outfitBottomHex: 0x4b5563,
    heightScale: 1.02,
    timeOffset: 0.65,
  });
  registerNpc({
    name: 'NpcMiracleStudent4',
    x: -53.2 + DIPATI_UKUR_SHIFT_X,
    y: COURTYARD_UPPER_Y + 0.08,
    z: -54.6,
    rotY: Math.PI * 0.5,
    variant: 'female',
    behavior: 'PATROL_WALK',
    outfitTopHex: 0xe5e7eb,
    outfitBottomHex: 0x18181b,
    heightScale: 0.96,
    timeOffset: 1.4,
    patrol: { axis: 'z', min: -55.0, max: -51.4, speed: 0.95, dir: 1 },
  });
  registerNpc({
    name: 'NpcMiracleStudent5',
    x: -51.2 + DIPATI_UKUR_SHIFT_X,
    y: COURTYARD_UPPER_Y + 0.08,
    z: -52.8,
    rotY: Math.PI * 0.42,
    variant: 'male',
    behavior: 'STANDING_IDLE',
    outfitTopHex: 0x8f2424,
    outfitBottomHex: 0x3b5984,
    heightScale: 1.01,
    timeOffset: 0.9,
  });
  registerNpc({
    name: 'NpcMiracleStudent6',
    x: -48.6 + DIPATI_UKUR_SHIFT_X,
    y: COURTYARD_UPPER_Y + 0.08,
    z: -52.2,
    rotY: Math.PI * 0.64,
    variant: 'male',
    behavior: 'STANDING_IDLE',
    outfitTopHex: 0x2b5d8a,
    outfitBottomHex: 0x9ca3af,
    heightScale: 0.99,
    timeOffset: 0.45,
  });
  registerNpc({
    name: 'NpcMiracleStudent7',
    x: -48.2 + DIPATI_UKUR_SHIFT_X,
    y: COURTYARD_UPPER_Y + 0.08,
    z: -54.0,
    rotY: Math.PI * 0.28,
    variant: 'female',
    behavior: 'STANDING_IDLE',
    outfitTopHex: 0x1f2937,
    outfitBottomHex: 0x475569,
    heightScale: 0.97,
    timeOffset: 1.85,
  });
  registerNpc({
    name: 'NpcMiracleStudent8',
    x: -47.4 + DIPATI_UKUR_SHIFT_X,
    y: COURTYARD_UPPER_Y + 0.08,
    z: -55.2,
    rotY: Math.PI * 0.52,
    variant: 'male',
    behavior: 'STANDING_IDLE',
    outfitTopHex: 0x7f1d1d,
    outfitBottomHex: 0x3b82f6,
    heightScale: 1.03,
    timeOffset: 2.2,
  });

  // 2E. 5 Rigged GLB Human Scale-Anchor Students framing the UNIKOM Smart Building 14-stripe Zebra Crossing (Street View match!)
  registerNpc({
    name: 'NpcZebraCrossStudent',
    x: -44.1 + DIPATI_UKUR_SHIFT_X,
    y: COURTYARD_UPPER_Y,
    z: -65.4,
    rotY: Math.PI * 0.45,
    variant: 'male',
    behavior: 'STANDING_IDLE',
    outfitTopHex: 0x4a3428,
    outfitBottomHex: 0x18181b,
    heightScale: 1.0,
    timeOffset: 0.35,
  });
  registerNpc({
    name: 'NpcSmartSidewalkGirl1',
    x: -46.05 + DIPATI_UKUR_SHIFT_X,
    y: COURTYARD_UPPER_Y + 0.08,
    z: -68.4,
    rotY: Math.PI,
    variant: 'female',
    behavior: 'STANDING_IDLE',
    outfitTopHex: 0xe7e5e4,
    outfitBottomHex: 0x27272a,
    heightScale: 0.98,
    timeOffset: 0.95,
  });
  registerNpc({
    name: 'NpcSmartSidewalkGirl2',
    x: -46.45 + DIPATI_UKUR_SHIFT_X,
    y: COURTYARD_UPPER_Y + 0.08,
    z: -69.1,
    rotY: Math.PI * 0.95,
    variant: 'female',
    behavior: 'STANDING_IDLE',
    outfitTopHex: 0x57534e,
    outfitBottomHex: 0x1c1917,
    heightScale: 0.97,
    timeOffset: 1.5,
  });
  registerNpc({
    name: 'NpcZebraEastStudent1',
    x: -31.25 + DIPATI_UKUR_SHIFT_X,
    y: COURTYARD_UPPER_Y + 0.08,
    z: -61.8,
    rotY: -Math.PI * 0.35,
    variant: 'male',
    behavior: 'STANDING_IDLE',
    outfitTopHex: 0x2b4c7e,
    outfitBottomHex: 0x18181b,
    heightScale: 1.01,
    timeOffset: 0.6,
  });
  registerNpc({
    name: 'NpcZebraEastStudent2',
    x: -31.45 + DIPATI_UKUR_SHIFT_X,
    y: COURTYARD_UPPER_Y + 0.08,
    z: -60.5,
    rotY: -Math.PI * 0.55,
    variant: 'female',
    behavior: 'STANDING_IDLE',
    outfitTopHex: 0x1e4d3a,
    outfitBottomHex: 0x18181b,
    heightScale: 0.98,
    timeOffset: 1.25,
  });

  // 2F. 7 Rigged GLB Human Scale-Anchor Students & Visitors at Unikommart (exact Street View red boxes!)
  const unikommartSwY = COURTYARD_UPPER_Y + 0.08;
  registerNpc({
    name: 'NpcUnikommartPylonGirl',
    x: -30.55 + DIPATI_UKUR_SHIFT_X,
    y: unikommartSwY,
    z: -12.8,
    rotY: -Math.PI * 0.45,
    variant: 'female',
    behavior: 'STANDING_IDLE',
    outfitTopHex: 0xe5e7eb,
    outfitBottomHex: 0x18181b,
    heightScale: 0.98,
    timeOffset: 0.3,
  });
  registerNpc({
    name: 'NpcUnikommartGroup1',
    x: -28.9 + DIPATI_UKUR_SHIFT_X,
    y: unikommartSwY,
    z: -10.3,
    rotY: -Math.PI * 0.42,
    variant: 'female',
    behavior: 'STANDING_IDLE',
    outfitTopHex: 0x1c1917,
    outfitBottomHex: 0x18181b,
    heightScale: 0.97,
    timeOffset: 0.85,
  });
  registerNpc({
    name: 'NpcUnikommartGroup2',
    x: -28.5 + DIPATI_UKUR_SHIFT_X,
    y: unikommartSwY,
    z: -8.8,
    rotY: -Math.PI * 0.55,
    variant: 'male',
    behavior: 'STANDING_IDLE',
    outfitTopHex: 0x18181b,
    outfitBottomHex: 0x27272a,
    heightScale: 1.0,
    timeOffset: 1.4,
  });
  registerNpc({
    name: 'NpcUnikommartGroup3',
    x: -27.7 + DIPATI_UKUR_SHIFT_X,
    y: unikommartSwY,
    z: -8.1,
    rotY: -Math.PI * 0.62,
    variant: 'male',
    behavior: 'STANDING_IDLE',
    outfitTopHex: 0x4b5563,
    outfitBottomHex: 0x18181b,
    heightScale: 1.01,
    timeOffset: 1.95,
  });
  registerNpc({
    name: 'NpcUnikommartSeatedCube',
    x: -30.98 + DIPATI_UKUR_SHIFT_X,
    y: unikommartSwY,
    z: -1.6,
    rotY: -Math.PI * 0.5,
    variant: 'female',
    behavior: 'SEATED_BENCH',
    outfitTopHex: 0x334155,
    outfitBottomHex: 0x1e293b,
    heightScale: 0.98,
    timeOffset: 0.55,
  });
  registerNpc({
    name: 'NpcUnikommartDoorStudent',
    x: -24.25,
    y: unikommartSwY + 0.72,
    z: -4.85,
    rotY: -Math.PI * 0.5,
    variant: 'male',
    behavior: 'STANDING_IDLE',
    outfitTopHex: 0x18181b,
    outfitBottomHex: 0x1f2937,
    heightScale: 0.99,
    timeOffset: 1.15,
  });
  registerNpc({
    name: 'NpcUnikommartPorchSitter',
    x: -23.95,
    y: unikommartSwY + 0.72,
    z: -1.95,
    rotY: -Math.PI * 0.5,
    variant: 'male',
    behavior: 'SEATED_BENCH',
    outfitTopHex: 0xe2e8f0,
    outfitBottomHex: 0x1e293b,
    heightScale: 1.0,
    timeOffset: 1.75,
  });

  // 2G. 11 Animated Rigged GLB Human Scale-Anchor Students at UNIKOM Smart Building (Photos 1, 2, 4 & 5/6 red boxes!)
  // 7 Sidewalk group students walking/hanging out along the widened Smart Building medallion sidewalk
  registerNpc({
    name: 'NpcSmartWalkStudent1',
    x: -46.25 + DIPATI_UKUR_SHIFT_X,
    y: unikommartSwY,
    z: -84.0,
    rotY: Math.PI * 0.15,
    variant: 'female',
    behavior: 'STANDING_IDLE',
    outfitTopHex: 0x18181b,
    outfitBottomHex: 0x18181b,
    heightScale: 0.98,
    timeOffset: 0.2,
  });
  registerNpc({
    name: 'NpcSmartWalkStudent2',
    x: -45.85 + DIPATI_UKUR_SHIFT_X,
    y: unikommartSwY,
    z: -84.9,
    rotY: Math.PI * 0.28,
    variant: 'male',
    behavior: 'STANDING_IDLE',
    outfitTopHex: 0xf1f5f9,
    outfitBottomHex: 0x18181b,
    heightScale: 1.01,
    timeOffset: 0.75,
  });
  registerNpc({
    name: 'NpcSmartWalkStudent3',
    x: -46.45 + DIPATI_UKUR_SHIFT_X,
    y: unikommartSwY,
    z: -85.5,
    rotY: Math.PI * 0.22,
    variant: 'male',
    behavior: 'STANDING_IDLE',
    outfitTopHex: 0x1c1917,
    outfitBottomHex: 0x334155,
    heightScale: 0.99,
    timeOffset: 1.3,
  });
  registerNpc({
    name: 'NpcSmartWalkStudent4',
    x: -45.65 + DIPATI_UKUR_SHIFT_X,
    y: unikommartSwY,
    z: -86.8,
    rotY: Math.PI * 0.12,
    variant: 'male',
    behavior: 'STANDING_IDLE',
    outfitTopHex: 0x273142,
    outfitBottomHex: 0x18181b,
    heightScale: 1.0,
    timeOffset: 1.85,
  });
  registerNpc({
    name: 'NpcSmartWalkStudent5',
    x: -46.3 + DIPATI_UKUR_SHIFT_X,
    y: unikommartSwY,
    z: -87.7,
    rotY: Math.PI * 0.35,
    variant: 'male',
    behavior: 'STANDING_IDLE',
    outfitTopHex: 0x4d4b3a,
    outfitBottomHex: 0x1f2937,
    heightScale: 1.02,
    timeOffset: 0.5,
  });
  registerNpc({
    name: 'NpcSmartWalkStudent6',
    x: -45.85 + DIPATI_UKUR_SHIFT_X,
    y: unikommartSwY,
    z: -88.6,
    rotY: Math.PI * 0.25,
    variant: 'male',
    behavior: 'STANDING_IDLE',
    outfitTopHex: 0x1e2d4a,
    outfitBottomHex: 0x18181b,
    heightScale: 1.0,
    timeOffset: 1.1,
  });
  registerNpc({
    name: 'NpcSmartWalkStudent7',
    x: -46.15 + DIPATI_UKUR_SHIFT_X,
    y: unikommartSwY,
    z: -89.4,
    rotY: Math.PI * 0.3,
    variant: 'male',
    behavior: 'STANDING_IDLE',
    outfitTopHex: 0x6b6052,
    outfitBottomHex: 0x27272a,
    heightScale: 0.99,
    timeOffset: 1.65,
  });
  // 2 Lobby entrance visitors standing inside silver automatic sliding glass doors (centered at smartCenterZ = -91.6!)
  registerNpc({
    name: 'NpcSmartLobbyStudent1',
    x: -57.2 + DIPATI_UKUR_SHIFT_X,
    y: unikommartSwY,
    z: -91.2,
    rotY: Math.PI * 0.5,
    variant: 'male',
    behavior: 'STANDING_IDLE',
    outfitTopHex: 0xe2e8f0,
    outfitBottomHex: 0x475569,
    heightScale: 1.0,
    timeOffset: 0.4,
  });
  registerNpc({
    name: 'NpcSmartLobbyStudent2',
    x: -57.1 + DIPATI_UKUR_SHIFT_X,
    y: unikommartSwY,
    z: -92.0,
    rotY: Math.PI * 0.42,
    variant: 'male',
    behavior: 'STANDING_IDLE',
    outfitTopHex: 0xd6d3d1,
    outfitBottomHex: 0x1e293b,
    heightScale: 0.99,
    timeOffset: 1.2,
  });
  // 2 Students chatting cleanly on the paved West sidewalk beside the North "OUT" exit totem (never inside planter or floating on pedestal!)
  registerNpc({
    name: 'NpcSmartOutTotemStudent1',
    x: -46.35 + DIPATI_UKUR_SHIFT_X,
    y: unikommartSwY,
    z: -123.2,
    rotY: Math.PI * 0.65,
    variant: 'male',
    behavior: 'STANDING_IDLE',
    outfitTopHex: 0xf1f5f9,
    outfitBottomHex: 0x18181b,
    heightScale: 1.0,
    timeOffset: 0.9,
  });
  registerNpc({
    name: 'NpcSmartOutTotemStudent2',
    x: -46.25 + DIPATI_UKUR_SHIFT_X,
    y: unikommartSwY,
    z: -124.25,
    rotY: Math.PI * 0.25,
    variant: 'female',
    behavior: 'STANDING_IDLE',
    outfitTopHex: 0xd6cfc4,
    outfitBottomHex: 0x64748b,
    heightScale: 0.97,
    timeOffset: 1.55,
  });

  // 2H. 5 Rigged GLB Human Scale-Anchor NPCs at Gedung Miracle UTV & BNI
  registerNpc({
    name: 'NpcMiracleBniWalker',
    x: -52.6 + DIPATI_UKUR_SHIFT_X,
    y: unikommartSwY,
    z: -31.4,
    rotY: Math.PI * 0.48,
    variant: 'male',
    behavior: 'STANDING_IDLE',
    outfitTopHex: 0x93b4d8,
    outfitBottomHex: 0x9c8b70,
    heightScale: 1.0,
    timeOffset: 0.35,
  });
  registerNpc({
    name: 'NpcMiracleFrontWhiteGuy',
    x: -46.6 + DIPATI_UKUR_SHIFT_X,
    y: unikommartSwY,
    z: -34.2,
    rotY: Math.PI * 0.25,
    variant: 'male',
    behavior: 'STANDING_IDLE',
    outfitTopHex: 0xf1f5f9,
    outfitBottomHex: 0x4b5563,
    heightScale: 1.01,
    timeOffset: 0.85,
  });
  registerNpc({
    name: 'NpcMiracleFrontBeigeGuy',
    x: -46.4 + DIPATI_UKUR_SHIFT_X,
    y: unikommartSwY,
    z: -38.2,
    rotY: Math.PI * 0.18,
    variant: 'male',
    behavior: 'STANDING_IDLE',
    outfitTopHex: 0xb8a890,
    outfitBottomHex: 0x3b3830,
    heightScale: 1.0,
    timeOffset: 1.4,
  });
  registerNpc({
    name: 'NpcMiracleAtmGirl',
    x: -53.1 + DIPATI_UKUR_SHIFT_X,
    y: unikommartSwY,
    z: -27.8,
    rotY: Math.PI * 0.85,
    variant: 'female',
    behavior: 'STANDING_IDLE',
    outfitTopHex: 0x1e293b,
    outfitBottomHex: 0x18181b,
    heightScale: 0.97,
    timeOffset: 0.6,
  });
  registerNpc({
    name: 'NpcMiracleBniDoorGirl',
    x: -55.8 + DIPATI_UKUR_SHIFT_X,
    y: unikommartSwY,
    z: -30.0,
    rotY: Math.PI * 0.52,
    variant: 'female',
    behavior: 'STANDING_IDLE',
    outfitTopHex: 0xe5e7eb,
    outfitBottomHex: 0x18181b,
    heightScale: 0.98,
    timeOffset: 1.15,
  });

  // 2I. 3 Rigged GLB Human NPCs inside & outside shifted Warung Nasi SPG!
  registerNpc({
    name: 'NpcWarungSpgCashier',
    x: -55.8 + DIPATI_UKUR_SHIFT_X,
    y: unikommartSwY,
    z: -21.3,
    rotY: Math.PI * 0.45,
    variant: 'female',
    behavior: 'STANDING_IDLE',
    outfitTopHex: 0x166534,
    outfitBottomHex: 0x1f2937,
    heightScale: 0.97,
    timeOffset: 0.5,
  });
  registerNpc({
    name: 'NpcWarungSpgDiner',
    x: -55.2 + DIPATI_UKUR_SHIFT_X,
    y: unikommartSwY,
    z: -19.3,
    rotY: -Math.PI * 0.5,
    variant: 'male',
    behavior: 'SEATED_BENCH',
    outfitTopHex: 0x334155,
    outfitBottomHex: 0x18181b,
    heightScale: 1.0,
    timeOffset: 1.05,
  });
  registerNpc({
    name: 'NpcWarungSpgKioskBuyer',
    x: -47.1 + DIPATI_UKUR_SHIFT_X,
    y: unikommartSwY,
    z: -18.9,
    rotY: -Math.PI * 0.65,
    variant: 'male',
    behavior: 'STANDING_IDLE',
    outfitTopHex: 0x7f1d1d,
    outfitBottomHex: 0x1e293b,
    heightScale: 1.0,
    timeOffset: 1.55,
  });

  // Load & mount realistic rigged ReadyPlayerMe/Mixamo human GLBs onto all NPC slots
  const npcTintMatCache = new Map<string, THREE.Material>();
  const mountRealisticNpc = (slot: RealisticNpcSlot, tpl: PreparedNpcTemplate) => {
    if (disposed || slot.riggedModel) return;
    const cloned = cloneSkinned(tpl.scene);

    // Subtle realistic clothing tinting while keeping sculpted face, hair, skin & shading textures intact!
    cloned.traverse((obj) => {
      const mesh = obj as THREE.Mesh;
      if (!mesh.isMesh) return;
      mesh.castShadow = false;
      mesh.receiveShadow = true;
      mesh.frustumCulled = true;

      const lname = (mesh.name || '').toLowerCase();
      const applyTint = (srcMat: THREE.Material, hex: number): THREE.Material => {
        const key = `${srcMat.uuid}|${hex}`;
        const cached = npcTintMatCache.get(key);
        if (cached) return cached;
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
        npcTintMatCache.set(key, nextMat);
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
    const hScale = slot.heightScale ?? 1;
    cloned.scale.setScalar(tpl.scale * hScale);
    cloned.position.set(0, tpl.groundOffsetY * hScale, 0);
    holder.add(cloned);

    const mixer = new THREE.AnimationMixer(cloned);
    const idleAction = mixer.clipAction(tpl.idleClip);
    const walkAction = mixer.clipAction(tpl.walkClip);
    const seatedAction = mixer.clipAction(tpl.seatedClip);
    idleAction.setLoop(THREE.LoopRepeat, Infinity);
    walkAction.setLoop(THREE.LoopRepeat, Infinity);
    seatedAction.setLoop(THREE.LoopRepeat, Infinity);
    idleAction.timeScale = 0.9;
    walkAction.timeScale = 0.96;
    seatedAction.timeScale = 0.55;

    const initialAction =
      slot.behavior === 'SEATED_BENCH'
        ? seatedAction
        : slot.behavior === 'PATROL_WALK'
          ? walkAction
          : idleAction;
    initialAction.play();
    mixer.setTime(slot.timeOffset);

    // Detach fallback cleanly so only the realistic rigged 3D human renders!
    slot.fallback.visible = false;
    slot.fallback.parent?.remove(slot.fallback);
    slot.root.add(holder);
    slot.mixer = mixer;
    slot.riggedModel = holder;
    slot.idleAction = idleAction;
    slot.walkAction = walkAction;
    slot.seatedAction = seatedAction;
    slot.headBone = cloned.getObjectByName('Head') ?? null;
    slot.rightArmBone =
      cloned.getObjectByName('RightArm') ?? cloned.getObjectByName('mixamorigRightArm') ?? null;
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
            trafficCarManager.startLoading(),
            trafficBikeManager.startLoading(),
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
    catAnims.push({
      id: name,
      root: cat,
      persona: getNpcPersona(name, 'cat'),
      torso,
      tailPivot,
      head,
      phase,
      talkCount: 0,
      serviceCooldownUntilMs: 0,
      happyTimerSec: 0,
      startleTimerSec: 0,
      bubble: null,
    });
  };

  buildSleepingCat('NpcKucingKampusBench', -4.22, 0.48, 18.85, 0.65, catOrangeMat, catCreamMat, 0.0);

  // =========================================================================
  // 4. INTERACTIVE NPC SPEECH BUBBLES, AI REACTIONS & COMBAT HANDLERS
  // =========================================================================
  const BUBBLE_TONE_COLORS: Record<
    NpcBubbleTone,
    { bg: string; border: string; badge: string }
  > = {
    info: { bg: 'rgba(10, 29, 61, 0.92)', border: '#38BDF8', badge: '#7DD3FC' },
    warm: { bg: 'rgba(6, 78, 59, 0.92)', border: '#34D399', badge: '#6EE7B7' },
    warn: { bg: 'rgba(120, 53, 15, 0.94)', border: '#F59E0B', badge: '#FDE68A' },
    panic: { bg: 'rgba(127, 29, 29, 0.95)', border: '#F87171', badge: '#FECACA' },
    cat: { bg: 'rgba(124, 45, 18, 0.94)', border: '#FB923C', badge: '#FED7AA' },
  };

  const createSpeechBubbleHandle = (
    parent: THREE.Object3D,
    heightY: number
  ): NpcSpeechBubbleHandle | null => {
    if (typeof document === 'undefined' || isJsdom) return null;
    const canvas = document.createElement('canvas');
    canvas.width = 420;
    canvas.height = 128;
    let ctx: CanvasRenderingContext2D | null = null;
    try {
      ctx = canvas.getContext('2d');
    } catch {
      ctx = null;
    }
    if (!ctx) return null;
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    const mat = new THREE.SpriteMaterial({
      map: tex,
      transparent: true,
      depthWrite: false,
    });
    const sprite = new THREE.Sprite(mat);
    sprite.name = 'NpcSpeechBubble';
    sprite.position.set(0, heightY, 0);
    sprite.scale.set(1.75, 0.54, 1);
    sprite.visible = false;
    parent.add(sprite);
    return { sprite, canvas, ctx, tex, mat, lastKey: '', timerSec: 0 };
  };

  const drawNpcBubble = (
    bubble: NpcSpeechBubbleHandle,
    name: string,
    roleLabel: string,
    text: string,
    tone: NpcBubbleTone,
    durationSec: number
  ): void => {
    bubble.timerSec = durationSec;
    bubble.sprite.visible = true;
    bubble.mat.opacity = 1;
    const key = `${name}|${tone}|${text}`;
    if (bubble.lastKey === key) return;
    bubble.lastKey = key;

    const { ctx, canvas } = bubble;
    const w = canvas.width;
    const h = canvas.height;
    const palette = BUBBLE_TONE_COLORS[tone] ?? BUBBLE_TONE_COLORS.info;

    ctx.clearRect(0, 0, w, h);
    // Rounded pill body
    const rx = 14;
    const boxH = h - 18;
    ctx.beginPath();
    ctx.moveTo(rx, 4);
    ctx.lineTo(w - rx, 4);
    ctx.quadraticCurveTo(w - 4, 4, w - 4, rx + 4);
    ctx.lineTo(w - 4, boxH - rx);
    ctx.quadraticCurveTo(w - 4, boxH, w - rx, boxH);
    ctx.lineTo(w * 0.5 + 12, boxH);
    ctx.lineTo(w * 0.5, h - 4);
    ctx.lineTo(w * 0.5 - 12, boxH);
    ctx.lineTo(rx, boxH);
    ctx.quadraticCurveTo(4, boxH, 4, boxH - rx);
    ctx.lineTo(4, rx + 4);
    ctx.quadraticCurveTo(4, 4, rx, 4);
    ctx.closePath();

    ctx.fillStyle = palette.bg;
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = palette.border;
    ctx.stroke();

    // Header: Name + Role
    ctx.font = 'bold 18px system-ui, -apple-system, sans-serif';
    ctx.fillStyle = palette.badge;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText(`${name} · ${roleLabel}`, 18, 14, w - 36);

    // Body text (wrap up to 2 lines cleanly)
    ctx.font = '600 19px system-ui, -apple-system, sans-serif';
    ctx.fillStyle = '#ffffff';
    const words = text.split(' ');
    const lines: string[] = [];
    let cur = '';
    const maxW = w - 36;
    for (let i = 0; i < words.length; i += 1) {
      const test = cur ? `${cur} ${words[i]}` : words[i];
      if (ctx.measureText(test).width > maxW && cur) {
        lines.push(cur);
        cur = words[i];
        if (lines.length >= 2) break;
      } else {
        cur = test;
      }
    }
    if (cur && lines.length < 2) {
      lines.push(cur);
    }
    for (let i = 0; i < lines.length; i += 1) {
      ctx.fillText(lines[i], 18, 42 + i * 26, maxW);
    }
    bubble.tex.needsUpdate = true;
  };

  const showBubbleOnHuman = (
    slot: RealisticNpcSlot,
    text: string,
    tone: NpcBubbleTone,
    durationSec = 4.4
  ): void => {
    if (!slot.bubble) {
      const bubbleY = slot.behavior === 'SEATED_BENCH' ? 1.62 : 2.08;
      slot.bubble = createSpeechBubbleHandle(slot.root, bubbleY);
    }
    if (slot.bubble) {
      drawNpcBubble(
        slot.bubble,
        slot.persona.displayName,
        slot.persona.roleLabel,
        text,
        tone,
        durationSec
      );
    }
  };

  const showBubbleOnCat = (
    cat: CampusCatAnim,
    text: string,
    tone: NpcBubbleTone,
    durationSec = 3.8
  ): void => {
    if (!cat.bubble) {
      cat.bubble = createSpeechBubbleHandle(cat.root, 0.72);
    }
    if (cat.bubble) {
      drawNpcBubble(
        cat.bubble,
        cat.persona.displayName,
        cat.persona.roleLabel,
        text,
        tone,
        durationSec
      );
    }
  };

  const switchNpcClip = (
    slot: RealisticNpcSlot,
    nextKind: 'idle' | 'walk' | 'seated',
    timeScale?: number
  ): void => {
    if (!slot.mixer) return;
    const actionMap = {
      idle: slot.idleAction,
      walk: slot.walkAction,
      seated: slot.seatedAction,
    };
    const nextAction = actionMap[nextKind];
    if (!nextAction) return;
    if (slot.activeClipKind !== nextKind) {
      actionMap[slot.activeClipKind]?.fadeOut(0.16);
      nextAction.reset().fadeIn(0.16).play();
      slot.activeClipKind = nextKind;
    }
    if (timeScale !== undefined) {
      nextAction.timeScale = timeScale;
    }
  };

  const lerpAngle = (current: number, target: number, alpha: number): number => {
    let diff = ((target - current + Math.PI) % (Math.PI * 2)) - Math.PI;
    if (diff < -Math.PI) diff += Math.PI * 2;
    return current + diff * alpha;
  };

  let lastAmbientGreetGlobalMs = 0;

  const getInteractiveNpcs = (): InteractiveNpcSnapshot[] => {
    const out: InteractiveNpcSnapshot[] = [];
    for (let i = 0; i < npcSlots.length; i += 1) {
      const s = npcSlots[i];
      if (!s.root.visible) continue;
      out.push({
        id: s.name,
        displayName: s.persona.displayName,
        role: s.persona.role,
        roleLabel: s.persona.roleLabel,
        actionVerb: s.persona.actionVerb,
        x: s.root.position.x,
        y: s.root.position.y,
        z: s.root.position.z,
        isCat: false,
        mood: s.mood,
        hp: s.hp,
      });
    }
    for (let i = 0; i < catAnims.length; i += 1) {
      const c = catAnims[i];
      if (!c.root.visible) continue;
      out.push({
        id: c.id,
        displayName: c.persona.displayName,
        role: c.persona.role,
        roleLabel: c.persona.roleLabel,
        actionVerb: c.persona.actionVerb,
        x: c.root.position.x,
        y: c.root.position.y,
        z: c.root.position.z,
        isCat: true,
        mood: 'CALM',
        hp: 100,
      });
    }
    return out;
  };

  const interactWithNpc = (
    npcId: string,
    ctx: NpcInteractContext
  ): NpcInteractOutcome | null => {
    const cat = catAnims.find((c) => c.id === npcId);
    if (cat) {
      const canHeal =
        cat.persona.canHealHp > 0 && ctx.nowMs >= cat.serviceCooldownUntilMs;
      const picked = pickNpcDialogueLine(
        cat.persona,
        'TALK',
        ctx,
        cat.talkCount,
        canHeal
      );
      cat.talkCount += 1;
      cat.happyTimerSec = 3.5;
      if (picked.healHp > 0) {
        cat.serviceCooldownUntilMs = ctx.nowMs + cat.persona.healCooldownMs;
      }
      showBubbleOnCat(cat, picked.text, picked.tone, 4.0);
      return {
        npcId: cat.id,
        displayName: cat.persona.displayName,
        roleLabel: cat.persona.roleLabel,
        voicePitch: cat.persona.voicePitch,
        text: picked.text,
        tone: picked.tone,
        healHp: picked.healHp,
      };
    }

    const slot = npcSlots.find((s) => s.name === npcId);
    if (!slot || slot.mood === 'KNOCKED_DOWN') return null;

    const canHeal =
      slot.persona.canHealHp > 0 && ctx.nowMs >= slot.serviceCooldownUntilMs;
    const picked = pickNpcDialogueLine(
      slot.persona,
      'TALK',
      ctx,
      slot.talkCount,
      canHeal
    );
    slot.talkCount += 1;
    slot.mood = 'TALKING';
    slot.stateTimerSec = 4.2;
    slot.gestureTimerSec = 1.6;
    if (picked.healHp > 0) {
      slot.serviceCooldownUntilMs = ctx.nowMs + slot.persona.healCooldownMs;
    }
    if (slot.behavior === 'PATROL_WALK') {
      switchNpcClip(slot, 'idle', 0.9);
    }
    showBubbleOnHuman(slot, picked.text, picked.tone, 4.6);
    return {
      npcId: slot.name,
      displayName: slot.persona.displayName,
      roleLabel: slot.persona.roleLabel,
      voicePitch: slot.persona.voicePitch,
      text: picked.text,
      tone: picked.tone,
      healHp: picked.healHp,
    };
  };

  const triggerSatpamWitness = (incidentX: number, incidentZ: number): void => {
    const satpam = npcSlots.find((s) => s.persona.role === 'SATPAM');
    if (!satpam || satpam.mood === 'KNOCKED_DOWN' || satpam.mood === 'HOSTILE_WARNING') {
      return;
    }
    const d = Math.hypot(
      satpam.root.position.x - incidentX,
      satpam.root.position.z - incidentZ
    );
    if (d <= 14.5) {
      satpam.mood = 'HOSTILE_WARNING';
      satpam.stateTimerSec = 5.0;
      satpam.gestureTimerSec = 2.0;
      const line = pickNpcDialogueLine(
        satpam.persona,
        'SATPAM_WITNESS',
        {
          playerHealth: 100,
          playerRidingBike: false,
          holdingFood: false,
          holdingUsb: false,
          nowMs: Date.now(),
        },
        satpam.talkCount,
        false
      );
      showBubbleOnHuman(satpam, line.text, line.tone, 4.8);
    }
  };

  const applyHitToHumanSlot = (
    slot: RealisticNpcSlot,
    damage: number,
    dirX: number,
    dirZ: number,
    isBikeHit: boolean,
    heavy: boolean
  ): NpcHitEffect => {
    const outcome = computeNpcHitOutcome(slot.persona, slot.hp, damage, isBikeHit);
    slot.hp = outcome.nextHp;
    slot.mood = outcome.nextMood;

    const pushSpeed = isBikeHit ? 5.6 : heavy ? 4.2 : 2.6;
    if (slot.behavior !== 'SEATED_BENCH') {
      slot.knockVelX = dirX * pushSpeed;
      slot.knockVelZ = dirZ * pushSpeed;
    }

    if (outcome.knockedDown) {
      slot.stateTimerSec = 7.5;
      switchNpcClip(slot, 'idle', 0.15);
    } else if (outcome.nextMood === 'FLEEING') {
      slot.stateTimerSec = 4.6;
      slot.fleeDirX = dirX;
      slot.fleeDirZ = dirZ;
      if (slot.behavior !== 'SEATED_BENCH') {
        switchNpcClip(slot, 'walk', 1.65);
      }
    } else if (outcome.nextMood === 'HOSTILE_WARNING') {
      slot.stateTimerSec = 4.5;
      slot.gestureTimerSec = 1.8;
    }

    showBubbleOnHuman(slot, outcome.line, outcome.tone, 4.6);

    if (slot.persona.role !== 'SATPAM') {
      triggerSatpamWitness(slot.root.position.x, slot.root.position.z);
    }

    return {
      npcId: slot.name,
      displayName: slot.persona.displayName,
      roleLabel: slot.persona.roleLabel,
      text: outcome.line,
      tone: outcome.tone,
      damageApplied: Math.max(0, Math.round(damage)),
      remainingHp: outcome.nextHp,
      knockedDown: outcome.knockedDown,
      counterDamage: outcome.counterDamage,
      counterCause:
        outcome.counterDamage > 0 ? `Didorong ${slot.persona.displayName} (Satpam)` : '',
    };
  };

  const punchNpc = (
    npcId: string,
    damage: number,
    dirX: number,
    dirZ: number,
    heavy: boolean
  ): NpcHitEffect | null => {
    const slot = npcSlots.find((s) => s.name === npcId);
    if (!slot || slot.mood === 'KNOCKED_DOWN') return null;
    return applyHitToHumanSlot(slot, damage, dirX, dirZ, false, heavy);
  };

  const notifyNpcEmote = (
    playerPos: { x: number; y: number; z: number },
    emote: PlayerEmoteId,
    nowMs: number
  ): NpcInteractOutcome | null => {
    const trigger: NpcTrigger =
      emote === 'WAVE'
        ? 'EMOTE_WAVE'
        : emote === 'DANCE'
          ? 'EMOTE_DANCE'
          : emote === 'RAISE_HAND'
            ? 'EMOTE_RAISE_HAND'
            : 'EMOTE_SIT';
    const ctx: NpcInteractContext = {
      playerHealth: 100,
      playerRidingBike: false,
      holdingFood: false,
      holdingUsb: false,
      nowMs,
    };

    let closestOutcome: NpcInteractOutcome | null = null;
    let closestDist = 7.5;

    for (let i = 0; i < npcSlots.length; i += 1) {
      const s = npcSlots[i];
      if (!s.root.visible || s.mood === 'KNOCKED_DOWN' || s.mood === 'FLEEING') continue;
      const d = Math.hypot(
        s.root.position.x - playerPos.x,
        s.root.position.z - playerPos.z
      );
      if (d > 7.5 || Math.abs(s.root.position.y - (playerPos.y - 1.66)) > 2.4) continue;

      const picked = pickNpcDialogueLine(s.persona, trigger, ctx, s.talkCount, false);
      s.mood = 'TALKING';
      s.stateTimerSec = 3.2;
      s.gestureTimerSec = 2.0;
      showBubbleOnHuman(s, picked.text, picked.tone, 3.8);
      if (d < closestDist) {
        closestDist = d;
        closestOutcome = {
          npcId: s.name,
          displayName: s.persona.displayName,
          roleLabel: s.persona.roleLabel,
          voicePitch: s.persona.voicePitch,
          text: picked.text,
          tone: picked.tone,
          healHp: 0,
        };
      }
    }

    for (let i = 0; i < catAnims.length; i += 1) {
      const c = catAnims[i];
      const d = Math.hypot(
        c.root.position.x - playerPos.x,
        c.root.position.z - playerPos.z
      );
      if (d <= 5.5) {
        const picked = pickNpcDialogueLine(c.persona, trigger, ctx, c.talkCount, false);
        c.happyTimerSec = 2.4;
        showBubbleOnCat(c, picked.text, picked.tone, 3.2);
        if (d < closestDist) {
          closestDist = d;
          closestOutcome = {
            npcId: c.id,
            displayName: c.persona.displayName,
            roleLabel: c.persona.roleLabel,
            voicePitch: c.persona.voicePitch,
            text: picked.text,
            tone: picked.tone,
            healHp: 0,
          };
        }
      }
    }

    return closestOutcome;
  };

  const notifyNpcHorn = (
    playerPos: { x: number; y: number; z: number },
    nowMs: number
  ): NpcInteractOutcome | null => {
    const ctx: NpcInteractContext = {
      playerHealth: 100,
      playerRidingBike: true,
      holdingFood: false,
      holdingUsb: false,
      nowMs,
    };
    let closestOutcome: NpcInteractOutcome | null = null;
    let closestDist = 11.5;

    for (let i = 0; i < npcSlots.length; i += 1) {
      const s = npcSlots[i];
      if (!s.root.visible || s.mood === 'KNOCKED_DOWN') continue;
      const d = Math.hypot(
        s.root.position.x - playerPos.x,
        s.root.position.z - playerPos.z
      );
      if (d > 11.5 || Math.abs(s.root.position.y - (playerPos.y - 1.66)) > 2.6) continue;

      const picked = pickNpcDialogueLine(s.persona, 'HORN', ctx, s.talkCount, false);
      s.mood = s.persona.role === 'SATPAM' ? 'HOSTILE_WARNING' : 'STARTLED';
      s.stateTimerSec = 2.8;
      s.gestureTimerSec = 1.4;
      showBubbleOnHuman(s, picked.text, picked.tone, 3.6);
      if (d < closestDist) {
        closestDist = d;
        closestOutcome = {
          npcId: s.name,
          displayName: s.persona.displayName,
          roleLabel: s.persona.roleLabel,
          voicePitch: s.persona.voicePitch,
          text: picked.text,
          tone: picked.tone,
          healHp: 0,
        };
      }
    }

    for (let i = 0; i < catAnims.length; i += 1) {
      const c = catAnims[i];
      const d = Math.hypot(
        c.root.position.x - playerPos.x,
        c.root.position.z - playerPos.z
      );
      if (d <= 9.0) {
        const picked = pickNpcDialogueLine(c.persona, 'HORN', ctx, c.talkCount, false);
        c.startleTimerSec = 1.8;
        showBubbleOnCat(c, picked.text, picked.tone, 3.0);
      }
    }

    return closestOutcome;
  };

  const checkMotorcycleNpcHit = (
    bikeX: number,
    bikeY: number,
    bikeZ: number,
    bikeYaw: number,
    bikeSpeed: number,
    nowMs: number
  ): NpcHitEffect | null => {
    const absSpeed = Math.abs(bikeSpeed);
    if (absSpeed < 4.0) return null;
    const travelSign = bikeSpeed >= 0 ? 1 : -1;
    const fwdX = -Math.sin(bikeYaw) * travelSign;
    const fwdZ = -Math.cos(bikeYaw) * travelSign;

    for (let i = 0; i < npcSlots.length; i += 1) {
      const s = npcSlots[i];
      if (!s.root.visible || s.mood === 'KNOCKED_DOWN' || s.behavior === 'SEATED_BENCH') {
        continue;
      }
      if (nowMs < s.hitCooldownUntilMs) continue;
      if (Math.abs(s.root.position.y - bikeY) > 1.6) continue;

      const dx = s.root.position.x - bikeX;
      const dz = s.root.position.z - bikeZ;
      if (dx * dx + dz * dz > 1.15 * 1.15) continue;

      s.hitCooldownUntilMs = nowMs + 1500;
      const len = Math.hypot(dx, dz) || 1;
      const dirX = fwdX * 0.7 + (dx / len) * 0.3;
      const dirZ = fwdZ * 0.7 + (dz / len) * 0.3;
      const dLen = Math.hypot(dirX, dirZ) || 1;
      const dmg = Math.round(THREE.MathUtils.clamp((absSpeed - 3.0) * 6.5, 25, 85));
      return applyHitToHumanSlot(s, dmg, dirX / dLen, dirZ / dLen, true, true);
    }

    return null;
  };

  const update = (
    dtSec: number,
    timeSec: number,
    outdoorVisible: boolean,
    stepOwnTraffic = true,
    playerPos?: { x: number; z: number },
    renderDistance = 100
  ) => {
    if (!outdoorVisible) return;

    const clampedDt = Math.min(0.1, Math.max(0, dtSec));

    // 1) Advance Jl. Dipati Ukur street traffic when running standalone + distance-cull far traffic vehicles by renderDistance
    if (stepOwnTraffic) {
      stepStreetTraffic(trafficAgents, clampedDt);
    }
    const trafficCullZ = Math.max(55, renderDistance);
    if (playerPos) {
      const pz = playerPos.z;
      for (let i = 0; i < trafficAgents.length; i += 1) {
        const agent = trafficAgents[i];
        const near = Math.abs(agent.root.position.z - pz) <= trafficCullZ;
        if (agent.root.visible !== near) {
          agent.root.visible = near;
        }
      }
    }

    // 2) Update all realistic rigged human NPC skeletal animations, interactive AI, bubbles & patrols
    const npcRadius = Math.min(60, Math.max(28, renderDistance * 0.5));
    const npcCullDistSq = npcRadius * npcRadius;
    const nowMs = typeof performance !== 'undefined' ? performance.now() : Date.now();
    for (let i = 0; i < npcSlots.length; i += 1) {
      const slot = npcSlots[i];
      let playerDistSq = Infinity;
      let dxToPlayer = 0;
      let dzToPlayer = 0;
      if (playerPos) {
        dxToPlayer = playerPos.x - slot.root.position.x;
        dzToPlayer = playerPos.z - slot.root.position.z;
        playerDistSq = dxToPlayer * dxToPlayer + dzToPlayer * dzToPlayer;
        const near = playerDistSq <= npcCullDistSq;
        if (slot.root.visible !== near) {
          slot.root.visible = near;
        }
        if (!near) continue;
      }

      // Speech bubble fade-out timer
      if (slot.bubble && slot.bubble.timerSec > 0) {
        slot.bubble.timerSec = Math.max(0, slot.bubble.timerSec - clampedDt);
        if (slot.bubble.timerSec <= 0) {
          slot.bubble.sprite.visible = false;
        } else if (slot.bubble.timerSec < 0.6) {
          slot.bubble.mat.opacity = slot.bubble.timerSec / 0.6;
        }
      }

      if (slot.mixer) {
        slot.mixer.update(clampedDt);
      }

      // Knockback velocity slide
      if (Math.abs(slot.knockVelX) > 0.03 || Math.abs(slot.knockVelZ) > 0.03) {
        const candX = slot.root.position.x + slot.knockVelX * clampedDt;
        const candZ = slot.root.position.z + slot.knockVelZ * clampedDt;
        if (!isMotorcyclePositionIndoors(candX, candZ)) {
          slot.root.position.x = candX;
          slot.root.position.z = candZ;
        }
        const damp = Math.exp(-7.5 * clampedDt);
        slot.knockVelX *= damp;
        slot.knockVelZ *= damp;
      } else {
        slot.knockVelX = 0;
        slot.knockVelZ = 0;
      }

      // Mood & reaction state machine
      if (slot.stateTimerSec > 0) {
        slot.stateTimerSec = Math.max(0, slot.stateTimerSec - clampedDt);
        if (slot.stateTimerSec <= 0) {
          if (slot.mood === 'KNOCKED_DOWN') {
            slot.hp = 100;
            slot.mood = 'CALM';
            slot.returningHome = slot.behavior === 'STANDING_IDLE';
            switchNpcClip(
              slot,
              slot.behavior === 'SEATED_BENCH'
                ? 'seated'
                : slot.behavior === 'PATROL_WALK'
                  ? 'walk'
                  : 'idle'
            );
          } else if (slot.mood === 'FLEEING') {
            slot.mood = 'CALM';
            slot.returningHome = slot.behavior === 'STANDING_IDLE';
            if (slot.behavior === 'PATROL_WALK') {
              switchNpcClip(slot, 'walk', 0.96);
            } else if (slot.behavior === 'STANDING_IDLE') {
              switchNpcClip(slot, 'walk', 0.85);
            }
          } else {
            slot.mood = 'CALM';
            if (slot.behavior === 'PATROL_WALK') {
              switchNpcClip(slot, 'walk', 0.96);
            }
          }
        }
      }

      if (slot.gestureTimerSec > 0) {
        slot.gestureTimerSec = Math.max(0, slot.gestureTimerSec - clampedDt);
      }

      // Knocked-down tilt vs upright recovery
      if (slot.mood === 'KNOCKED_DOWN') {
        slot.root.rotation.x = THREE.MathUtils.lerp(
          slot.root.rotation.x,
          -Math.PI * 0.45,
          Math.min(1, clampedDt * 9)
        );
        slot.root.position.y = THREE.MathUtils.lerp(
          slot.root.position.y,
          slot.homeY + 0.14,
          Math.min(1, clampedDt * 9)
        );
        continue;
      } else if (Math.abs(slot.root.rotation.x) > 0.005 || Math.abs(slot.root.position.y - slot.homeY) > 0.005) {
        slot.root.rotation.x = THREE.MathUtils.lerp(slot.root.rotation.x, 0, Math.min(1, clampedDt * 8));
        slot.root.position.y = THREE.MathUtils.lerp(slot.root.position.y, slot.homeY, Math.min(1, clampedDt * 8));
      }

      // Fleeing sprint movement
      if (slot.mood === 'FLEEING' && slot.behavior !== 'SEATED_BENCH') {
        const fleeSpeed = 2.65;
        const candX = slot.root.position.x + slot.fleeDirX * fleeSpeed * clampedDt;
        const candZ = slot.root.position.z + slot.fleeDirZ * fleeSpeed * clampedDt;
        const distFromHome = Math.hypot(candX - slot.homeX, candZ - slot.homeZ);
        if (distFromHome < 9.5 && !isMotorcyclePositionIndoors(candX, candZ)) {
          slot.root.position.x = candX;
          slot.root.position.z = candZ;
        }
        const fleeYaw = Math.atan2(slot.fleeDirX, slot.fleeDirZ);
        slot.root.rotation.y = lerpAngle(slot.root.rotation.y, fleeYaw, Math.min(1, clampedDt * 9));
        continue;
      }

      // Return to home post after fleeing or knockback
      if (slot.returningHome && slot.behavior === 'STANDING_IDLE') {
        const hx = slot.homeX - slot.root.position.x;
        const hz = slot.homeZ - slot.root.position.z;
        const hDist = Math.hypot(hx, hz);
        if (hDist > 0.25) {
          switchNpcClip(slot, 'walk', 0.88);
          const step = Math.min(hDist, 1.35 * clampedDt);
          slot.root.position.x += (hx / hDist) * step;
          slot.root.position.z += (hz / hDist) * step;
          slot.root.rotation.y = lerpAngle(
            slot.root.rotation.y,
            Math.atan2(hx, hz),
            Math.min(1, clampedDt * 7)
          );
          continue;
        } else {
          slot.returningHome = false;
          switchNpcClip(slot, 'idle', 0.9);
        }
      }

      // Look toward nearby player when talking, warned, or close
      const engagingPlayer =
        playerPos !== undefined &&
        (slot.mood === 'TALKING' ||
          slot.mood === 'HOSTILE_WARNING' ||
          slot.mood === 'STARTLED' ||
          playerDistSq < 4.4 * 4.4);

      if (engagingPlayer && slot.behavior !== 'SEATED_BENCH') {
        const faceYaw = Math.atan2(dxToPlayer, dzToPlayer);
        slot.root.rotation.y = lerpAngle(
          slot.root.rotation.y,
          faceYaw,
          Math.min(1, clampedDt * 6.5)
        );
        // Pause patrol cleanly while facing a close/talking player
        if (slot.behavior === 'PATROL_WALK' && (slot.mood !== 'CALM' || playerDistSq < 3.1 * 3.1)) {
          switchNpcClip(slot, 'idle', 0.9);
        }
      } else if (slot.behavior === 'STANDING_IDLE' && slot.mood === 'CALM') {
        slot.root.rotation.y = lerpAngle(
          slot.root.rotation.y,
          slot.homeYaw,
          Math.min(1, clampedDt * 2.5)
        );
      }

      // Subtle additive nod / wave gesture while talking or reacting to emotes
      if (slot.gestureTimerSec > 0) {
        const wave = Math.sin(timeSec * 9.5 + slot.timeOffset);
        if (slot.headBone) {
          slot.headBone.rotation.x += wave * 0.08;
        }
        if (slot.rightArmBone && slot.behavior !== 'SEATED_BENCH') {
          slot.rightArmBone.rotation.z -= 0.45 + Math.abs(wave) * 0.25;
        }
      }

      // Gentle throttled ambient proximity greeting when player walks right past a calm NPC
      if (
        playerPos &&
        slot.mood === 'CALM' &&
        playerDistSq < 3.5 * 3.5 &&
        nowMs >= slot.proximityGreetCooldownUntilMs &&
        nowMs - lastAmbientGreetGlobalMs >= 9000
      ) {
        slot.proximityGreetCooldownUntilMs = nowMs + 28000;
        lastAmbientGreetGlobalMs = nowMs;
        slot.gestureTimerSec = 1.2;
        const greet = pickNpcDialogueLine(
          slot.persona,
          'GREET_PROXIMITY',
          {
            playerHealth: 100,
            playerRidingBike: false,
            holdingFood: false,
            holdingUsb: false,
            nowMs,
          },
          slot.talkCount,
          false
        );
        showBubbleOnHuman(slot, greet.text, greet.tone, 3.6);
      }

      if (slot.patrol && slot.mood === 'CALM' && !(playerPos && playerDistSq < 3.1 * 3.1)) {
        switchNpcClip(slot, 'walk', 0.96);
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
          slot.root.rotation.y = lerpAngle(
            slot.root.rotation.y,
            p.dir === 1 ? 0 : Math.PI,
            Math.min(1, clampedDt * 8)
          );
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
          slot.root.rotation.y = lerpAngle(
            slot.root.rotation.y,
            p.dir === 1 ? Math.PI / 2 : -Math.PI / 2,
            Math.min(1, clampedDt * 8)
          );
        }
      }
    }

    // 3) Kucing Kampus rhythmic sleeping breath, happy petting tail wag & speech bubble
    for (let i = 0; i < catAnims.length; i += 1) {
      const c = catAnims[i];
      if (c.happyTimerSec > 0) {
        c.happyTimerSec = Math.max(0, c.happyTimerSec - clampedDt);
      }
      if (c.startleTimerSec > 0) {
        c.startleTimerSec = Math.max(0, c.startleTimerSec - clampedDt);
      }
      if (c.bubble && c.bubble.timerSec > 0) {
        c.bubble.timerSec = Math.max(0, c.bubble.timerSec - clampedDt);
        if (c.bubble.timerSec <= 0) {
          c.bubble.sprite.visible = false;
        } else if (c.bubble.timerSec < 0.6) {
          c.bubble.mat.opacity = c.bubble.timerSec / 0.6;
        }
      }
      const isHappy = c.happyTimerSec > 0;
      const isStartled = c.startleTimerSec > 0;
      const breathRate = isHappy ? 5.2 : 2.1;
      const breath = 1 + Math.sin(timeSec * breathRate + c.phase) * (isHappy ? 0.08 : 0.045);
      c.torso.scale.y = 0.72 * breath;
      c.tailPivot.rotation.y =
        Math.sin(timeSec * (isHappy ? 9.5 : 1.4) + c.phase) * (isHappy ? 0.55 : 0.22);
      c.head.rotation.z = isStartled
        ? Math.sin(timeSec * 18 + c.phase) * 0.24
        : Math.sin(timeSec * (isHappy ? 4.5 : 0.6) + c.phase) * (isHappy ? 0.16 : 0.04);
      c.head.rotation.y = isHappy ? Math.sin(timeSec * 3.8) * 0.25 : 0;
    }
  };

  const dispose = () => {
    disposed = true;
    trafficCarManager.dispose();
    trafficBikeManager.dispose();
    for (const slot of npcSlots) {
      slot.mixer?.stopAllAction();
      if (slot.riggedModel) {
        disposeClonedScene(slot.riggedModel);
      }
      if (slot.bubble) {
        slot.bubble.sprite.parent?.remove(slot.bubble.sprite);
        slot.bubble.tex.dispose();
        slot.bubble.mat.dispose();
        slot.bubble = null;
      }
    }
    for (const cat of catAnims) {
      if (cat.bubble) {
        cat.bubble.sprite.parent?.remove(cat.bubble.sprite);
        cat.bubble.tex.dispose();
        cat.bubble.mat.dispose();
        cat.bubble = null;
      }
    }
    for (const tpl of loadedTemplates) {
      disposeTemplateScene(tpl);
    }
    geometries.forEach((g) => g.dispose());
    materials.forEach((m) => m.dispose());
  };

  return {
    group,
    trafficAgents,
    assetsReady,
    getInteractiveNpcs,
    interactWithNpc,
    punchNpc,
    notifyNpcEmote,
    notifyNpcHorn,
    checkMotorcycleNpcHit,
    update,
    dispose,
  };
}
