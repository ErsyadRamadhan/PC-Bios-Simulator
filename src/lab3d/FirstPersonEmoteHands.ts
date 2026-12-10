import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { clone as cloneSkinned } from 'three/examples/jsm/utils/SkeletonUtils.js';
import type { PlayerEmoteId, PunchComboStep } from '../multiplayer/types';
import type { AvatarVariant } from './RemoteAvatarManager';

export interface FirstPersonPunchState {
  active: boolean;
  progress: number;
  combo: PunchComboStep;
}

export type FirstPersonHeldItemKind = 'USB' | 'TOOL' | 'AC_REMOTE' | 'FOOD' | 'ORDER_SLIP';

export interface FirstPersonHandsContext {
  /** Normalized horizontal movement speed (0 = idle, ~0.55 = walk, 1.0 = sprint) */
  moveSpeedNorm?: number;
  /** True while sprinting */
  isSprinting?: boolean;
  /** True while jumping / airborne */
  isAirborne?: boolean;
  /** True when player is actively holding a right-hand item (USB, tool, AC remote, Betuah food) */
  holdingRightItem?: boolean;
  /** Specific item kind for tailored finger grip & wrist alignment */
  heldItemKind?: FirstPersonHeldItemKind | null;
  /** Synchronized vertical bob offset from held item so hand & item stay locked as one unit */
  heldItemBobY?: number;
  /** Synchronized horizontal walk sway offset from held item */
  heldItemSwayX?: number;
  /** Synchronized forward lunge offset (e.g. plugging USB / pressing AC remote) */
  heldItemLungeZ?: number;
  /** Smooth camera yaw look-sway inertia (-0.03..+0.03) */
  lookSwayX?: number;
  /** Smooth camera pitch look-sway inertia (-0.03..+0.03) */
  lookSwayY?: number;
  /** True when riding a motorcycle in FPP so both character hands grip the handlebars */
  ridingBike?: boolean;
  /** Motorcycle steering angle (-1..+1) for FPP handlebar hand tracking */
  bikeSteer?: number;
  /** Show subtle resting/walking hands while roaming on foot in FPP */
  showRoamingHands?: boolean;
}

export interface FirstPersonHandsOptions {
  variant?: AvatarVariant;
  autoLoadGlb?: boolean;
}

export interface FirstPersonEmoteHandsHandle {
  group: THREE.Group;
  setVariant: (variant: AvatarVariant) => void;
  getVariant: () => AvatarVariant;
  isCharacterArmsLoaded: () => boolean;
  update: (
    nowMs: number,
    dtSec: number,
    emote: PlayerEmoteId | null,
    visible: boolean,
    punch?: FirstPersonPunchState | null,
    context?: FirstPersonHandsContext | null
  ) => void;
  dispose: () => void;
}

const CHARACTER_GLB_URLS: Record<AvatarVariant, string> = {
  male: '/models/avatars/technician-male.glb',
  female: '/models/avatars/technician-female.glb',
};

const HIDDEN_CHARACTER_MESH_PATTERN =
  /^(EyeLeft|EyeRight|Wolf3D_Head|Wolf3D_Teeth|Wolf3D_Beard|Wolf3D_Hair|Wolf3D_Glasses|Wolf3D_Headwear|Wolf3D_Outfit_Bottom|Wolf3D_Outfit_Footwear|Mesh)$/i;

const characterTemplateCache = new Map<AvatarVariant, Promise<THREE.Group | null>>();

function loadCharacterArmTemplate(variant: AvatarVariant): Promise<THREE.Group | null> {
  const existing = characterTemplateCache.get(variant);
  if (existing) return existing;

  const promise = new Promise<THREE.Group | null>((resolve) => {
    const loader = new GLTFLoader();
    loader.load(
      CHARACTER_GLB_URLS[variant],
      (gltf) => {
        resolve(gltf.scene);
      },
      undefined,
      () => {
        resolve(null);
      }
    );
  });
  characterTemplateCache.set(variant, promise);
  return promise;
}

/**
 * Clones a SkinnedMesh's BufferGeometry and filters its index buffer to keep ONLY
 * triangles whose vertices are weighted to the requested side's arm/forearm/hand/finger
 * bones. Works seamlessly with both standard and interleaved GLB BufferAttributes.
 */
export function filterSkinnedMeshToArmSide(
  mesh: THREE.SkinnedMesh,
  side: 'left' | 'right',
  includeUpperArm: boolean,
  weightThreshold = 0.35
): number {
  const skeleton = mesh.skeleton;
  if (!skeleton || !mesh.geometry) return 0;

  const prefix = side === 'right' ? 'Right' : 'Left';
  const bonePattern = includeUpperArm
    ? new RegExp(`^${prefix}(Arm|ForeArm|Hand)`)
    : new RegExp(`^${prefix}(ForeArm|Hand)`);

  const allowedJoints = new Set<number>();
  for (let i = 0; i < skeleton.bones.length; i += 1) {
    if (bonePattern.test(skeleton.bones[i].name)) {
      allowedJoints.add(i);
    }
  }
  if (allowedJoints.size === 0) return 0;

  // Clone geometry so the shared template BufferGeometry is never mutated
  const geo = mesh.geometry.clone();
  const skinIndex = geo.getAttribute('skinIndex') as
    | THREE.BufferAttribute
    | THREE.InterleavedBufferAttribute
    | undefined;
  const skinWeight = geo.getAttribute('skinWeight') as
    | THREE.BufferAttribute
    | THREE.InterleavedBufferAttribute
    | undefined;
  const indexAttr = geo.getIndex();

  if (!skinIndex || !skinWeight || !indexAttr) {
    mesh.geometry = geo;
    mesh.frustumCulled = false;
    return 0;
  }

  const isArmVert = (v: number): boolean => {
    let sum = 0;
    const j0 = skinIndex.getX(v);
    const j1 = skinIndex.getY(v);
    const j2 = skinIndex.getZ(v);
    const j3 = skinIndex.getW(v);
    if (allowedJoints.has(j0)) sum += skinWeight.getX(v);
    if (allowedJoints.has(j1)) sum += skinWeight.getY(v);
    if (allowedJoints.has(j2)) sum += skinWeight.getZ(v);
    if (allowedJoints.has(j3)) sum += skinWeight.getW(v);
    return sum >= weightThreshold;
  };

  const kept: number[] = [];
  for (let i = 0; i < indexAttr.count; i += 3) {
    const a = indexAttr.getX(i);
    const b = indexAttr.getX(i + 1);
    const c = indexAttr.getX(i + 2);
    if (isArmVert(a) && isArmVert(b) && isArmVert(c)) {
      kept.push(a, b, c);
    }
  }

  geo.setIndex(kept);
  mesh.geometry = geo;
  mesh.frustumCulled = false;
  return kept.length / 3;
}

/**
 * Computes the exact rigid alignment transform (quaternion + translation) from a
 * ReadyPlayerMe / Mixamo skeleton's bind pose (whether A-pose male or T-pose female)
 * into our canonical FPP arm frame:
 *   +Y = ForeArm -> Fingertips
 *   -Z = Palm normal (curl direction)
 *   +Z = Back of hand
 *   Wrist (`{Side}Hand`) placed at `(0, targetWristY, 0)`
 */
export function computeCharacterArmAlignTransform(
  root: THREE.Object3D,
  side: 'left' | 'right',
  targetWristY = 0.098
): { quaternion: THREE.Quaternion; position: THREE.Vector3 } | null {
  const prefix = side === 'right' ? 'Right' : 'Left';
  const foreArm = root.getObjectByName(`${prefix}ForeArm`);
  const hand = root.getObjectByName(`${prefix}Hand`);
  const idx1 = root.getObjectByName(`${prefix}HandIndex1`);
  const pnk1 = root.getObjectByName(`${prefix}HandPinky1`);
  const mid3 =
    root.getObjectByName(`${prefix}HandMiddle3`) ??
    root.getObjectByName(`${prefix}HandMiddle2`) ??
    root.getObjectByName(`${prefix}HandMiddle1`);

  if (!foreArm || !hand || !idx1 || !pnk1 || !mid3) {
    return null;
  }

  root.updateMatrixWorld(true);
  const rootInv = root.matrixWorld.clone().invert();
  const localPos = (obj: THREE.Object3D): THREE.Vector3 =>
    new THREE.Vector3().setFromMatrixPosition(obj.matrixWorld).applyMatrix4(rootInv);

  const pFore = localPos(foreArm);
  const pHand = localPos(hand);
  const pIdx = localPos(idx1);
  const pPnk = localPos(pnk1);
  const pMid3 = localPos(mid3);

  const yAxis = pMid3.clone().sub(pFore);
  if (yAxis.lengthSq() < 1e-6) return null;
  yAxis.normalize();

  const xRaw = side === 'right' ? pPnk.clone().sub(pIdx) : pIdx.clone().sub(pPnk);
  if (xRaw.lengthSq() < 1e-6) return null;
  xRaw.normalize();

  const zAxis = new THREE.Vector3().crossVectors(xRaw, yAxis);
  if (zAxis.lengthSq() < 1e-6) return null;
  zAxis.normalize();

  const xAxis = new THREE.Vector3().crossVectors(yAxis, zAxis).normalize();

  // M_basis columns = [xAxis, yAxis, zAxis]; transpose maps model arm basis -> canonical [X, Y, Z]
  const basisMat = new THREE.Matrix4().makeBasis(xAxis, yAxis, zAxis);
  const alignMat = basisMat.clone().transpose();
  const quaternion = new THREE.Quaternion().setFromRotationMatrix(alignMat);

  const rotatedWrist = pHand.clone().applyQuaternion(quaternion);
  const position = new THREE.Vector3(
    -rotatedWrist.x,
    targetWristY - rotatedWrist.y,
    -rotatedWrist.z
  );

  return { quaternion, position };
}

interface FingerBoneEntry {
  bone: THREE.Object3D;
  restQuat: THREE.Quaternion;
  curlScale: number;
  isThumb: boolean;
}

interface CharacterArmSkinRig {
  holder: THREE.Group;
  side: 'left' | 'right';
  handBone: THREE.Object3D | null;
  handRestQuat: THREE.Quaternion;
  fingerBones: FingerBoneEntry[];
  ownedGeometries: THREE.BufferGeometry[];
}

interface SideArmRig {
  side: 'left' | 'right';
  armRoot: THREE.Group;
  fallbackGroup: THREE.Group;
  wrist: THREE.Group;
  fingerGroups: THREE.Group[];
  characterRig: CharacterArmSkinRig | null;
}

const FINGER_GROUPS = ['Index', 'Middle', 'Ring', 'Pinky'] as const;
const FINGER_CURL_SCALES = [1.05, 1.25, 0.9] as const;
const THUMB_CURL_SCALES = [0.42, 0.65, 0.55] as const;

const _tmpEuler = new THREE.Euler(0, 0, 0, 'XYZ');
const _tmpQuat = new THREE.Quaternion();

function buildCharacterArmSkinRig(
  templateScene: THREE.Group,
  side: 'left' | 'right',
  variant: AvatarVariant
): CharacterArmSkinRig | null {
  const cloned = cloneSkinned(templateScene) as THREE.Group;
  const ownedGeometries: THREE.BufferGeometry[] = [];
  let keptTotalTris = 0;

  cloned.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (!mesh.isMesh) return;

    if (HIDDEN_CHARACTER_MESH_PATTERN.test(mesh.name)) {
      mesh.visible = false;
      return;
    }

    const skinned = obj as THREE.SkinnedMesh;
    if (!skinned.isSkinnedMesh) {
      mesh.visible = false;
      return;
    }

    const isBody = /Wolf3D_Body/i.test(skinned.name);
    const isTop = /Wolf3D_Outfit_Top/i.test(skinned.name);
    if (!isBody && !isTop) {
      skinned.visible = false;
      return;
    }

    // Keep full upper-arm + forearm + hand sleeve continuity (0.25 threshold eliminates cut-off sleeve gaps)
    const kept = filterSkinnedMeshToArmSide(skinned, side, true, 0.25);
    if (kept <= 0) {
      skinned.visible = false;
      return;
    }

    keptTotalTris += kept;
    ownedGeometries.push(skinned.geometry);
    skinned.castShadow = false;
    skinned.receiveShadow = true;
    skinned.frustumCulled = false;
    const mats = Array.isArray(skinned.material) ? skinned.material : [skinned.material];
    for (let i = 0; i < mats.length; i += 1) {
      const std = mats[i] as THREE.MeshStandardMaterial | undefined;
      if (std && typeof std.envMapIntensity === 'number') {
        std.envMapIntensity = 1.0;
      }
    }
  });

  if (keptTotalTris <= 0) {
    ownedGeometries.forEach((g) => g.dispose());
    return null;
  }

  const align = computeCharacterArmAlignTransform(cloned, side, 0.098);
  if (!align) {
    ownedGeometries.forEach((g) => g.dispose());
    return null;
  }

  const holder = new THREE.Group();
  holder.name = `FPCharacterArm-${side}`;
  // Exact 1:1 TPP character scale matching RemoteAvatarManager (targetHeight 1.70m male / 1.60m female)
  holder.scale.setScalar(variant === 'female' ? 0.9 : 0.907);

  const alignGroup = new THREE.Group();
  alignGroup.position.copy(align.position);
  alignGroup.quaternion.copy(align.quaternion);
  alignGroup.add(cloned);
  holder.add(alignGroup);

  const prefix = side === 'right' ? 'Right' : 'Left';
  const handBone = cloned.getObjectByName(`${prefix}Hand`) ?? null;
  const handRestQuat = handBone ? handBone.quaternion.clone() : new THREE.Quaternion();

  const fingerBones: FingerBoneEntry[] = [];
  for (const finger of FINGER_GROUPS) {
    for (let seg = 1; seg <= 3; seg += 1) {
      const bone = cloned.getObjectByName(`${prefix}Hand${finger}${seg}`);
      if (bone) {
        fingerBones.push({
          bone,
          restQuat: bone.quaternion.clone(),
          curlScale: FINGER_CURL_SCALES[seg - 1],
          isThumb: false,
        });
      }
    }
  }
  for (let seg = 1; seg <= 3; seg += 1) {
    const bone = cloned.getObjectByName(`${prefix}HandThumb${seg}`);
    if (bone) {
      fingerBones.push({
        bone,
        restQuat: bone.quaternion.clone(),
        curlScale: THUMB_CURL_SCALES[seg - 1],
        isThumb: true,
      });
    }
  }

  return {
    holder,
    side,
    handBone,
    handRestQuat,
    fingerBones,
    ownedGeometries,
  };
}

/**
 * Realistic camera-attached first-person character hands viewmodel.
 * Extracts the actual PBR-textured skinned arms, sleeves, and articulated fingers
 * directly from the player's own 3D character GLB (technician-male / technician-female),
 * with an anatomical fallback while streaming or in headless tests.
 * Supports FPP roaming, punching, emotes, item holding, and motorcycle riding.
 */
export function createFirstPersonEmoteHands(
  options?: FirstPersonHandsOptions
): FirstPersonEmoteHandsHandle {
  const group = new THREE.Group();
  group.name = 'FirstPersonEmoteHands';
  group.visible = false;

  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    materials.push(m);
    return m;
  };

  const skinMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xd9a987,
      roughness: 0.62,
      metalness: 0.02,
    })
  );
  const sleeveMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x0b4ea2,
      roughness: 0.76,
      metalness: 0.04,
    })
  );
  const cuffMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      roughness: 0.68,
      metalness: 0.08,
    })
  );

  // Smooth anatomical fallback primitives (hidden automatically once real GLB character arms load)
  const forearmGeo = trackGeo(new THREE.CylinderGeometry(0.025, 0.031, 0.24, 16));
  const wristJointGeo = trackGeo(new THREE.SphereGeometry(0.026, 14, 10));
  const sleeveGeo = trackGeo(new THREE.CylinderGeometry(0.036, 0.043, 0.24, 16));
  const cuffGeo = trackGeo(new THREE.CylinderGeometry(0.035, 0.036, 0.024, 16));
  const palmGeo = trackGeo(new THREE.SphereGeometry(0.044, 18, 14));
  const fingerProxGeo = trackGeo(new THREE.CapsuleGeometry(0.0072, 0.026, 5, 10));
  const fingerDistGeo = trackGeo(new THREE.CapsuleGeometry(0.0062, 0.022, 5, 10));
  const thumbGeo = trackGeo(new THREE.CapsuleGeometry(0.0082, 0.032, 5, 10));

  const buildHandRig = (side: 'left' | 'right'): SideArmRig => {
    const sign = side === 'right' ? 1 : -1;
    const armRoot = new THREE.Group();
    armRoot.name = `FPEmoteArm-${side}`;
    armRoot.scale.setScalar(1.0);

    const fallbackGroup = new THREE.Group();
    fallbackGroup.name = `FPFallbackArm-${side}`;
    armRoot.add(fallbackGroup);

    const sleeve = new THREE.Mesh(sleeveGeo, sleeveMat);
    sleeve.position.set(0, -0.22, 0);
    fallbackGroup.add(sleeve);

    const cuff = new THREE.Mesh(cuffGeo, cuffMat);
    cuff.position.set(0, -0.095, 0);
    fallbackGroup.add(cuff);

    const forearm = new THREE.Mesh(forearmGeo, skinMat);
    forearm.position.set(0, -0.015, 0);
    fallbackGroup.add(forearm);

    const wrist = new THREE.Group();
    wrist.position.set(0, 0.098, 0);
    fallbackGroup.add(wrist);

    const wristJoint = new THREE.Mesh(wristJointGeo, skinMat);
    wristJoint.scale.set(1.05, 0.85, 0.72);
    wrist.add(wristJoint);

    const palm = new THREE.Mesh(palmGeo, skinMat);
    palm.scale.set(0.92, 1.04, 0.38);
    palm.position.set(0, 0.042, 0);
    wrist.add(palm);

    const fingerGroups: THREE.Group[] = [];
    const fingerSpecs = [
      { x: -sign * 0.027, len: 0.96, y: 0.088, splay: -sign * 0.07 },
      { x: -sign * 0.009, len: 1.08, y: 0.094, splay: -sign * 0.02 },
      { x: sign * 0.009, len: 1.0, y: 0.091, splay: sign * 0.03 },
      { x: sign * 0.026, len: 0.82, y: 0.082, splay: sign * 0.08 },
    ];
    for (const f of fingerSpecs) {
      const fGroup = new THREE.Group();
      fGroup.position.set(f.x, f.y, 0);
      fGroup.rotation.z = f.splay;

      const prox = new THREE.Mesh(fingerProxGeo, skinMat);
      prox.scale.set(1, f.len, 0.92);
      prox.position.set(0, 0.018 * f.len, 0);
      fGroup.add(prox);

      const dist = new THREE.Mesh(fingerDistGeo, skinMat);
      dist.scale.set(0.94, f.len, 0.88);
      dist.position.set(0, 0.042 * f.len, -0.004);
      dist.rotation.x = -0.14;
      fGroup.add(dist);

      wrist.add(fGroup);
      fingerGroups.push(fGroup);
    }

    const thumb = new THREE.Mesh(thumbGeo, skinMat);
    thumb.position.set(-sign * 0.042, 0.045, 0.007);
    thumb.rotation.set(-0.1, 0, sign * 0.56);
    wrist.add(thumb);

    group.add(armRoot);
    return { side, armRoot, fallbackGroup, wrist, fingerGroups, characterRig: null };
  };

  const right = buildHandRig('right');
  const left = buildHandRig('left');

  let activeVariant: AvatarVariant = options?.variant ?? 'male';
  let loadedVariant: AvatarVariant | null = null;
  let disposed = false;
  let loadGeneration = 0;

  const isJsdom =
    typeof navigator !== 'undefined' && /jsdom/i.test(navigator.userAgent || '');
  const allowAutoLoad = options?.autoLoadGlb !== false && !isJsdom;

  const detachCharacterArms = () => {
    for (const rig of [right, left]) {
      if (rig.characterRig) {
        rig.armRoot.remove(rig.characterRig.holder);
        rig.characterRig.ownedGeometries.forEach((g) => g.dispose());
        rig.characterRig = null;
      }
      rig.fallbackGroup.visible = true;
    }
    loadedVariant = null;
  };

  const requestVariantLoad = (variant: AvatarVariant) => {
    if (!allowAutoLoad || disposed) return;
    if (loadedVariant === variant && right.characterRig && left.characterRig) return;

    const gen = ++loadGeneration;
    loadCharacterArmTemplate(variant).then((templateScene) => {
      if (disposed || gen !== loadGeneration || !templateScene) return;

      detachCharacterArms();
      const rightSkin = buildCharacterArmSkinRig(templateScene, 'right', variant);
      const leftSkin = buildCharacterArmSkinRig(templateScene, 'left', variant);
      if (!rightSkin || !leftSkin) {
        rightSkin?.ownedGeometries.forEach((g) => g.dispose());
        leftSkin?.ownedGeometries.forEach((g) => g.dispose());
        return;
      }

      right.characterRig = rightSkin;
      left.characterRig = leftSkin;
      right.armRoot.add(rightSkin.holder);
      left.armRoot.add(leftSkin.holder);
      right.fallbackGroup.visible = false;
      left.fallbackGroup.visible = false;
      loadedVariant = variant;
    });
  };

  if (allowAutoLoad) {
    requestVariantLoad(activeVariant);
  }

  const setVariant = (variant: AvatarVariant) => {
    if (variant === activeVariant && (loadedVariant === variant || !allowAutoLoad)) return;
    activeVariant = variant;
    if (allowAutoLoad) {
      requestVariantLoad(variant);
    }
  };

  const getVariant = (): AvatarVariant => activeVariant;
  const isCharacterArmsLoaded = (): boolean =>
    Boolean(right.characterRig && left.characterRig && loadedVariant === activeVariant);

  let blend = 0;
  let roamingBlend = 0;
  let walkCyclePhase = 0;
  let lastActiveEmote: PlayerEmoteId | null = null;
  let emoteElapsed = 0;

  const applyFingerCurl = (rig: SideArmRig, curl01: number) => {
    // Fallback procedural fingers curl around -X toward palm (-Z)
    const fallbackRad = -curl01 * 1.25;
    for (let i = 0; i < rig.fingerGroups.length; i += 1) {
      rig.fingerGroups[i].rotation.x = fallbackRad;
    }

    // Real character GLB finger bones curl around local +X inward into palm (verified dot = +0.99..1.00)
    const charRig = rig.characterRig;
    if (!charRig) return;
    const sign = rig.side === 'right' ? 1 : -1;
    for (let i = 0; i < charRig.fingerBones.length; i += 1) {
      const entry = charRig.fingerBones[i];
      if (entry.isThumb) {
        _tmpEuler.set(
          curl01 * entry.curlScale,
          sign * curl01 * 0.22,
          -sign * curl01 * 0.28,
          'XYZ'
        );
      } else {
        _tmpEuler.set(curl01 * entry.curlScale, 0, 0, 'XYZ');
      }
      _tmpQuat.setFromEuler(_tmpEuler);
      entry.bone.quaternion.copy(entry.restQuat).multiply(_tmpQuat);
    }
  };

  const applyWristFlex = (rig: SideArmRig, rx: number, ry: number, rz: number) => {
    rig.wrist.rotation.set(rx, ry, rz);
    const charRig = rig.characterRig;
    if (!charRig || !charRig.handBone) return;
    _tmpEuler.set(-rx, ry, rz, 'XYZ');
    _tmpQuat.setFromEuler(_tmpEuler);
    charRig.handBone.quaternion.copy(charRig.handRestQuat).multiply(_tmpQuat);
  };

  const update = (
    nowMs: number,
    dtSec: number,
    emote: PlayerEmoteId | null,
    visible: boolean,
    punch?: FirstPersonPunchState | null,
    context?: FirstPersonHandsContext | null
  ) => {
    const safeDt = Math.min(0.05, Math.max(0.001, dtSec));
    const swayLookX = THREE.MathUtils.clamp(context?.lookSwayX ?? 0, -0.03, 0.03);
    const swayLookY = THREE.MathUtils.clamp(context?.lookSwayY ?? 0, -0.03, 0.03);

    // Priority 1: Melee Punches (forward-pointing -Z boxing jab / cross / hook with clenched character fists)
    if (visible && punch?.active) {
      group.visible = true;
      right.armRoot.visible = true;
      left.armRoot.visible = true;
      applyFingerCurl(left, 1.0);
      applyFingerCurl(right, 1.0);

      const p = THREE.MathUtils.clamp(punch.progress, 0, 1);
      const strike =
        p < 0.34
          ? THREE.MathUtils.smoothstep(p, 0, 0.34)
          : 1 - THREE.MathUtils.smoothstep(p, 0.34, 1);
      const lift =
        THREE.MathUtils.smoothstep(p, 0, 0.14) * (1 - THREE.MathUtils.smoothstep(p, 0.78, 1));
      const dropY = (1 - lift) * 0.22;

      if (punch.combo === 0) {
        // Left Jab punching forward along -Z
        left.armRoot.position.set(
          -0.22 + strike * 0.14 + swayLookX,
          -0.2 + strike * 0.08 - dropY + swayLookY,
          -0.46 - strike * 0.34
        );
        left.armRoot.rotation.set(
          -1.22 - strike * 0.24,
          0.18 - strike * 0.26,
          -0.24 - strike * 0.22
        );
        applyWristFlex(left, 0.14, 0, 0.08);

        // Right boxing guard
        right.armRoot.position.set(
          0.25 + swayLookX,
          -0.25 - dropY + swayLookY,
          -0.47 + strike * 0.04
        );
        right.armRoot.rotation.set(-0.88, -0.24, 0.22);
        applyWristFlex(right, 0.12, 0, -0.08);
      } else if (punch.combo === 1) {
        // Right Cross punching forward along -Z
        right.armRoot.position.set(
          0.23 - strike * 0.15 + swayLookX,
          -0.19 + strike * 0.09 - dropY + swayLookY,
          -0.46 - strike * 0.38
        );
        right.armRoot.rotation.set(
          -1.24 - strike * 0.26,
          -0.2 + strike * 0.32,
          0.24 + strike * 0.24
        );
        applyWristFlex(right, 0.16, 0, -0.1);

        // Left boxing guard
        left.armRoot.position.set(
          -0.25 + swayLookX,
          -0.25 - dropY + swayLookY,
          -0.47 + strike * 0.04
        );
        left.armRoot.rotation.set(-0.88, 0.24, -0.22);
        applyWristFlex(left, 0.12, 0, 0.08);
      } else {
        // Combo 2: Heavy Right Hook sweeping forward across screen center
        const windup =
          p < 0.22
            ? THREE.MathUtils.smoothstep(p, 0, 0.22)
            : 1 - THREE.MathUtils.smoothstep(p, 0.22, 0.45);
        right.armRoot.position.set(
          0.27 + windup * 0.14 - strike * 0.35 + swayLookX,
          -0.17 + strike * 0.1 - dropY + swayLookY,
          -0.44 + windup * 0.05 - strike * 0.32
        );
        right.armRoot.rotation.set(
          -1.18 - strike * 0.2,
          -0.38 + strike * 0.85,
          0.42 + strike * 0.44
        );
        applyWristFlex(right, 0.18, 0.18 * strike, -0.16);

        left.armRoot.position.set(
          -0.26 + swayLookX,
          -0.24 - dropY + swayLookY,
          -0.46 + strike * 0.05
        );
        left.armRoot.rotation.set(-0.92, 0.28, -0.26);
        applyWristFlex(left, 0.12, 0, 0.1);
      }
      return;
    }

    // Priority 2: Riding Motorcycle in FPP (both character hands gripping handlebars)
    if (visible && context?.ridingBike) {
      group.visible = true;
      right.armRoot.visible = true;
      left.armRoot.visible = true;
      applyFingerCurl(left, 0.84);
      applyFingerCurl(right, 0.84);

      const steer = THREE.MathUtils.clamp(context.bikeSteer ?? 0, -1, 1);
      const speedNorm = THREE.MathUtils.clamp(context.moveSpeedNorm ?? 0, 0, 1);
      const vib = Math.sin(nowMs * 0.055) * (0.0018 + speedNorm * 0.0024);
      const steerShiftZ = steer * 0.036;
      const steerShiftY = steer * 0.014;

      right.armRoot.position.set(0.255, -0.245 + vib - steerShiftY, -0.455 + steerShiftZ);
      right.armRoot.rotation.set(-1.18, -0.22 + steer * 0.18, 0.16 - steer * 0.12);
      applyWristFlex(right, -0.14 - speedNorm * 0.16, 0, -0.06);

      left.armRoot.position.set(-0.255, -0.245 - vib + steerShiftY, -0.455 - steerShiftZ);
      left.armRoot.rotation.set(-1.18, 0.22 + steer * 0.18, -0.16 - steer * 0.12);
      applyWristFlex(left, -0.14, 0, 0.06);
      return;
    }

    // Priority 3: Emotes (RAISE_HAND, WAVE, DANCE)
    const wantsEmoteHands =
      visible && (emote === 'RAISE_HAND' || emote === 'WAVE' || emote === 'DANCE');
    if (wantsEmoteHands && emote) {
      if (lastActiveEmote !== emote) {
        lastActiveEmote = emote;
        emoteElapsed = 0;
        blend = Math.min(blend, 0.35);
      }
      emoteElapsed += safeDt;
      blend = Math.min(1, blend + safeDt * 3.2);
    } else {
      blend = Math.max(0, blend - safeDt * 3.8);
    }

    if (blend > 0.005 && lastActiveEmote) {
      group.visible = true;
      const ease = blend * blend * (3 - 2 * blend);
      const unfold = (1 - ease) * 0.35;
      const dropY = (1 - ease) * 0.32;
      const t = emoteElapsed;
      const breath = Math.sin(nowMs * 0.0032) * 0.004;

      if (lastActiveEmote === 'RAISE_HAND') {
        right.armRoot.visible = true;
        left.armRoot.visible = false;
        applyFingerCurl(right, -0.04);
        const sway = Math.sin(t * 3.6) * 0.012 * ease;
        right.armRoot.position.set(
          0.24 + sway * 0.4,
          -0.055 + breath - dropY,
          -0.48 - unfold * 0.12
        );
        right.armRoot.rotation.set(0.14 + unfold, -0.24, 0.06 + sway * 2.0);
        applyWristFlex(right, -0.08 - unfold * 0.35, 0, Math.sin(t * 3.6) * 0.08 * ease);
      } else if (lastActiveEmote === 'WAVE') {
        right.armRoot.visible = true;
        left.armRoot.visible = false;
        applyFingerCurl(right, -0.05);
        const wave = Math.sin(t * 8.5) * ease;
        right.armRoot.position.set(
          0.21 + wave * 0.032,
          -0.11 + breath - dropY,
          -0.49 - unfold * 0.1
        );
        right.armRoot.rotation.set(0.12 + unfold, -0.2, -0.1 - wave * 0.36);
        applyWristFlex(right, -unfold * 0.25, 0, -wave * 0.28);
      } else if (lastActiveEmote === 'DANCE') {
        right.armRoot.visible = true;
        left.armRoot.visible = true;
        applyFingerCurl(right, 0.26);
        applyFingerCurl(left, 0.26);
        const groove = Math.sin(t * 7.2) * ease;
        const half = Math.sin(t * 3.6) * ease;
        right.armRoot.position.set(
          0.25 + half * 0.02,
          -0.23 - groove * 0.038 - dropY,
          -0.5 + groove * 0.016
        );
        right.armRoot.rotation.set(-0.55 - unfold * 0.4 + groove * 0.14, -0.32, 0.22 + half * 0.14);
        applyWristFlex(right, 0.12, 0, -groove * 0.12);

        left.armRoot.position.set(
          -0.25 + half * 0.02,
          -0.23 + groove * 0.038 - dropY,
          -0.5 - groove * 0.016
        );
        left.armRoot.rotation.set(-0.55 - unfold * 0.4 - groove * 0.14, 0.32, -0.22 + half * 0.14);
        applyWristFlex(left, 0.12, 0, groove * 0.12);
      }
      return;
    }

    // Priority 4: Holding an item in FPP (1:1 TPP right hand locked to item bob, sway & tailored grip)
    if (visible && context?.holdingRightItem) {
      group.visible = true;
      right.armRoot.visible = true;
      left.armRoot.visible = false;

      const moveSpeed = THREE.MathUtils.clamp(context.moveSpeedNorm ?? 0, 0, 1);
      const fallbackBob =
        Math.sin(nowMs * (moveSpeed > 0.1 ? 0.0085 : 0.0038)) *
        (moveSpeed > 0.1 ? 0.007 : 0.0032);
      const fallbackSwayX = moveSpeed > 0.1 ? Math.cos(nowMs * 0.00425) * 0.005 : 0;
      const bob = context.heldItemBobY ?? fallbackBob;
      const swayX = context.heldItemSwayX ?? fallbackSwayX;
      const lungeZ = context.heldItemLungeZ ?? 0;
      const kind = context.heldItemKind ?? 'USB';

      if (kind === 'FOOD') {
        // Flat supportive palm cradle directly beneath Warmindo Betuah bowl/plate
        applyFingerCurl(right, 0.28);
        right.armRoot.position.set(
          0.22 + swayX + swayLookX,
          -0.265 + bob + swayLookY,
          -0.4 + lungeZ
        );
        right.armRoot.rotation.set(-1.32, -0.2, -0.92);
        applyWristFlex(right, -0.14, 0.08, 0.06);
      } else if (kind === 'AC_REMOTE') {
        // Thumb-ready remote control grip
        applyFingerCurl(right, 0.68);
        right.armRoot.position.set(
          0.22 + swayX + swayLookX,
          -0.245 + bob + swayLookY,
          -0.385 + lungeZ
        );
        right.armRoot.rotation.set(-1.05, -0.22, 0.18);
        applyWristFlex(right, 0.08, -0.05, -0.08);
      } else if (kind === 'ORDER_SLIP') {
        // Light pinch holding Betuah order slip
        applyFingerCurl(right, 0.48);
        right.armRoot.position.set(
          0.2 + swayX + swayLookX,
          -0.25 + bob + swayLookY,
          -0.37 + lungeZ
        );
        right.armRoot.rotation.set(-0.92, -0.24, 0.16);
        applyWristFlex(right, 0.1, -0.04, -0.06);
      } else {
        // Firm technician grip for SanDisk USB / screwdriver / marker / LAN cable
        applyFingerCurl(right, 0.74);
        right.armRoot.position.set(
          0.21 + swayX + swayLookX,
          -0.245 + bob + swayLookY,
          -0.375 + lungeZ
        );
        right.armRoot.rotation.set(-1.02, -0.24, 0.22);
        applyWristFlex(right, 0.12, -0.06, -0.1);
      }
      return;
    }

    // Priority 5: Subtle realistic roaming hands at lower FPP viewport corners
    const wantsRoaming = Boolean(visible && context?.showRoamingHands);
    if (wantsRoaming) {
      roamingBlend = Math.min(1, roamingBlend + safeDt * 4.5);
    } else {
      roamingBlend = Math.max(0, roamingBlend - safeDt * 5.2);
    }

    if (roamingBlend <= 0.005) {
      group.visible = false;
      return;
    }

    group.visible = true;
    right.armRoot.visible = true;
    left.armRoot.visible = true;

    const easeR = roamingBlend * roamingBlend * (3 - 2 * roamingBlend);
    const dropR = (1 - easeR) * 0.24;
    const speedNorm = THREE.MathUtils.clamp(context?.moveSpeedNorm ?? 0, 0, 1);
    const sprinting = Boolean(context?.isSprinting && speedNorm > 0.35);
    const airborne = Boolean(context?.isAirborne);

    const strideRate = sprinting ? 11.5 : 7.6;
    if (speedNorm > 0.05 && !airborne) {
      walkCyclePhase += safeDt * strideRate * (0.45 + speedNorm * 0.65);
    }

    const swing = Math.sin(walkCyclePhase) * speedNorm * (sprinting ? 1.0 : 0.58);
    const liftBob = Math.abs(Math.cos(walkCyclePhase)) * speedNorm * (sprinting ? 0.022 : 0.01);
    const breath = Math.sin(nowMs * 0.0028) * 0.0035;
    const airLift = airborne ? 0.042 : 0;
    const sprintLift = sprinting ? 0.036 : 0;

    const fingerCurl = airborne ? 0.18 : sprinting ? 0.58 : 0.34;
    applyFingerCurl(right, fingerCurl);
    applyFingerCurl(left, fingerCurl);

    // Right arm tucked cleanly near bottom-right corner so center 90% of screen stays clear
    right.armRoot.position.set(
      0.275 - (sprinting ? 0.018 : 0) - swing * 0.014,
      -0.335 + sprintLift + airLift + liftBob + swing * 0.026 + breath - dropR,
      -0.455 - swing * 0.048
    );
    right.armRoot.rotation.set(
      -0.88 - (sprinting ? 0.16 : 0) - swing * 0.24,
      -0.28 + swing * 0.08,
      0.26 - swing * 0.06
    );
    applyWristFlex(right, 0.08, 0, -0.06);

    // Left arm mirrored in opposite stride phase near bottom-left corner
    left.armRoot.position.set(
      -0.275 + (sprinting ? 0.018 : 0) - swing * 0.014,
      -0.335 + sprintLift + airLift + liftBob - swing * 0.026 + breath - dropR,
      -0.455 + swing * 0.048
    );
    left.armRoot.rotation.set(
      -0.88 - (sprinting ? 0.16 : 0) + swing * 0.24,
      0.28 + swing * 0.08,
      -0.26 - swing * 0.06
    );
    applyWristFlex(left, 0.08, 0, 0.06);
  };

  const dispose = () => {
    disposed = true;
    loadGeneration += 1;
    detachCharacterArms();
    geometries.forEach((g) => g.dispose());
    materials.forEach((m) => m.dispose());
  };

  return {
    group,
    setVariant,
    getVariant,
    isCharacterArmsLoaded,
    update,
    dispose,
  };
}
