import * as THREE from 'three';

export type NpcVehicleHitZone = 'FRONT_CENTER' | 'FRONT_CORNER' | 'SIDE_SWIPE' | 'REAR_CLIP';

export interface NpcVehicleImpactInput {
  npcX: number;
  npcZ: number;
  vehicleX: number;
  vehicleZ: number;
  /** Unit travel direction vector of the striking vehicle */
  fwdX: number;
  fwdZ: number;
  halfWidth: number;
  halfLength: number;
  speed: number;
  isCar: boolean;
  lateralVelX?: number;
  lateralVelZ?: number;
}

export interface NpcVehicleImpactResult {
  hitZone: NpcVehicleHitZone;
  shouldRagdoll: boolean;
  impactVelX: number;
  impactVelZ: number;
  pushOutX: number;
  pushOutZ: number;
  launchUpVel: number;
  ragdollDurationSec: number;
  impactIntensity: number;
  spinRate: number;
  pitchRate: number;
  rollRate: number;
  faceDown: boolean;
  damage: number;
}

export interface NpcRagdollState {
  active: boolean;
  elapsedSec: number;
  totalSec: number;
  offsetY: number;
  velX: number;
  velY: number;
  velZ: number;
  airborne: boolean;
  bounceCount: number;
  spinAngle: number;
  spinRate: number;
  tumblePitch: number;
  pitchRate: number;
  tumbleRoll: number;
  rollRate: number;
  impactJolt: number;
  faceDown: boolean;
  seed: number;
  standUpBlend: number;
  hitZone: NpcVehicleHitZone;
  impactIntensity: number;
  fromVehicle: boolean;
}

export interface NpcRagdollBoneRig {
  model: THREE.Object3D;
  restHipsY: number;
  hips: THREE.Object3D | null;
  spine: THREE.Object3D | null;
  spine1: THREE.Object3D | null;
  spine2: THREE.Object3D | null;
  neck: THREE.Object3D | null;
  head: THREE.Object3D | null;
  leftArm: THREE.Object3D | null;
  leftForeArm: THREE.Object3D | null;
  leftHand: THREE.Object3D | null;
  rightArm: THREE.Object3D | null;
  rightForeArm: THREE.Object3D | null;
  rightHand: THREE.Object3D | null;
  leftUpLeg: THREE.Object3D | null;
  leftLeg: THREE.Object3D | null;
  leftFoot: THREE.Object3D | null;
  rightUpLeg: THREE.Object3D | null;
  rightLeg: THREE.Object3D | null;
  rightFoot: THREE.Object3D | null;
}

interface SpringChannel {
  p: number;
  v: number;
}

export interface NpcRagdollSpringState {
  spinePitch: SpringChannel;
  spineTwist: SpringChannel;
  headPitch: SpringChannel;
  headRoll: SpringChannel;
  leftArmFlail: SpringChannel;
  rightArmFlail: SpringChannel;
  leftLegFlail: SpringChannel;
  rightLegFlail: SpringChannel;
  lastJolt: number;
  activeTime: number;
}

// Module-level zero-GC scratch math objects
const _aimRootQuatInv = new THREE.Quaternion();
const _aimParentWorldQ = new THREE.Quaternion();
const _aimParentModelQ = new THREE.Quaternion();
const _aimParentModelQInv = new THREE.Quaternion();
const _aimDesiredModelQ = new THREE.Quaternion();
const _aimTargetQ = new THREE.Quaternion();
const _aimX = new THREE.Vector3();
const _aimY = new THREE.Vector3();
const _aimZ = new THREE.Vector3();
const _aimZHint = new THREE.Vector3();
const _aimBasisMat = new THREE.Matrix4();
const _ragdollJointPos = new THREE.Vector3();

function findBone(root: THREE.Object3D, primary: string): THREE.Object3D | null {
  return root.getObjectByName(primary) ?? root.getObjectByName(`mixamorig${primary}`) ?? null;
}

export function extractNpcRagdollBoneRig(
  clonedModel: THREE.Object3D,
  restHipsY: number
): NpcRagdollBoneRig {
  return {
    model: clonedModel,
    restHipsY: Number.isFinite(restHipsY) && restHipsY > 0.2 ? restHipsY : 1.0,
    hips: findBone(clonedModel, 'Hips'),
    spine: findBone(clonedModel, 'Spine'),
    spine1: findBone(clonedModel, 'Spine1'),
    spine2: findBone(clonedModel, 'Spine2'),
    neck: findBone(clonedModel, 'Neck'),
    head: findBone(clonedModel, 'Head'),
    leftArm: findBone(clonedModel, 'LeftArm'),
    leftForeArm: findBone(clonedModel, 'LeftForeArm'),
    leftHand: findBone(clonedModel, 'LeftHand'),
    rightArm: findBone(clonedModel, 'RightArm'),
    rightForeArm: findBone(clonedModel, 'RightForeArm'),
    rightHand: findBone(clonedModel, 'RightHand'),
    leftUpLeg: findBone(clonedModel, 'LeftUpLeg'),
    leftLeg: findBone(clonedModel, 'LeftLeg'),
    leftFoot: findBone(clonedModel, 'LeftFoot'),
    rightUpLeg: findBone(clonedModel, 'RightUpLeg'),
    rightLeg: findBone(clonedModel, 'RightLeg'),
    rightFoot: findBone(clonedModel, 'RightFoot'),
  };
}

export function createNpcRagdollSpringState(): NpcRagdollSpringState {
  return {
    spinePitch: { p: 0, v: 0 },
    spineTwist: { p: 0, v: 0 },
    headPitch: { p: 0, v: 0 },
    headRoll: { p: 0, v: 0 },
    leftArmFlail: { p: 0, v: 0 },
    rightArmFlail: { p: 0, v: 0 },
    leftLegFlail: { p: 0, v: 0 },
    rightLegFlail: { p: 0, v: 0 },
    lastJolt: 0,
    activeTime: 0,
  };
}

export function resetNpcRagdollSpringState(s: NpcRagdollSpringState): void {
  s.spinePitch.p = 0;
  s.spinePitch.v = 0;
  s.spineTwist.p = 0;
  s.spineTwist.v = 0;
  s.headPitch.p = 0;
  s.headPitch.v = 0;
  s.headRoll.p = 0;
  s.headRoll.v = 0;
  s.leftArmFlail.p = 0;
  s.leftArmFlail.v = 0;
  s.rightArmFlail.p = 0;
  s.rightArmFlail.v = 0;
  s.leftLegFlail.p = 0;
  s.leftLegFlail.v = 0;
  s.rightLegFlail.p = 0;
  s.rightLegFlail.v = 0;
  s.lastJolt = 0;
  s.activeTime = 0;
}

function stepSpring(
  ch: SpringChannel,
  target: number,
  stiffness: number,
  damping: number,
  dt: number
): number {
  const h = Math.min(0.05, Math.max(0.001, dt));
  const accel = (target - ch.p) * stiffness - ch.v * damping;
  ch.v = THREE.MathUtils.clamp(ch.v + accel * h, -18, 18);
  ch.p = THREE.MathUtils.clamp(ch.p + ch.v * h, -2.5, 2.5);
  return ch.p;
}

function aimBoneInModelSpace(
  modelRoot: THREE.Object3D,
  bone: THREE.Object3D | null,
  dirX: number,
  dirY: number,
  dirZ: number,
  hintX: number,
  hintY: number,
  hintZ: number,
  blend = 1
): void {
  if (!bone || !bone.parent) return;
  modelRoot.getWorldQuaternion(_aimRootQuatInv).invert();
  bone.parent.getWorldQuaternion(_aimParentWorldQ);
  _aimParentModelQ.copy(_aimRootQuatInv).multiply(_aimParentWorldQ);

  _aimY.set(dirX, dirY, dirZ).normalize();
  _aimZHint.set(hintX, hintY, hintZ).normalize();
  _aimX.crossVectors(_aimY, _aimZHint);
  if (_aimX.lengthSq() < 1e-6) {
    _aimX.set(1, 0, 0);
  } else {
    _aimX.normalize();
  }
  _aimZ.crossVectors(_aimX, _aimY).normalize();

  _aimBasisMat.makeBasis(_aimX, _aimY, _aimZ);
  _aimDesiredModelQ.setFromRotationMatrix(_aimBasisMat);
  _aimParentModelQInv.copy(_aimParentModelQ).invert();
  _aimTargetQ.copy(_aimParentModelQInv).multiply(_aimDesiredModelQ);
  if (blend >= 0.999) {
    bone.quaternion.copy(_aimTargetQ);
  } else {
    bone.quaternion.slerp(_aimTargetQ, THREE.MathUtils.clamp(blend, 0, 1));
  }
  bone.updateMatrixWorld(true);
}

/**
 * Exact 2D rotated OBB-vs-circle overlap test between a moving vehicle and an NPC.
 * Uses orthonormal basis: fwd = normalized(fwdX, fwdZ), right = (-fwdZ, fwdX).
 */
export function checkVehicleObbVsNpc(
  npcX: number,
  npcZ: number,
  npcRadius: number,
  vehicleX: number,
  vehicleZ: number,
  fwdX: number,
  fwdZ: number,
  halfWidth: number,
  halfLength: number
): { hit: boolean; localSide: number; localFwd: number; rightX: number; rightZ: number } {
  const fLen = Math.hypot(fwdX, fwdZ) || 1;
  const nfX = fwdX / fLen;
  const nfZ = fwdZ / fLen;
  const rightX = -nfZ;
  const rightZ = nfX;

  const dx = npcX - vehicleX;
  const dz = npcZ - vehicleZ;
  const localSide = dx * rightX + dz * rightZ;
  const localFwd = dx * nfX + dz * nfZ;

  const clampedSide = THREE.MathUtils.clamp(localSide, -halfWidth, halfWidth);
  const clampedFwd = THREE.MathUtils.clamp(localFwd, -halfLength, halfLength);
  const ds = localSide - clampedSide;
  const df = localFwd - clampedFwd;
  const hit = ds * ds + df * df < npcRadius * npcRadius;

  return { hit, localSide, localFwd, rightX, rightZ };
}

/**
 * Classifies an NPC-vs-vehicle collision into 4 physical zones (FRONT_CENTER, FRONT_CORNER,
 * SIDE_SWIPE, REAR_CLIP) in the vehicle's rotated local frame and computes non-teleporting
 * eject coordinates, speed-scaled ballistic launch velocity, spin/roll rates, and damage.
 */
export function evaluateNpcVehicleImpact(input: NpcVehicleImpactInput): NpcVehicleImpactResult {
  const {
    npcX,
    npcZ,
    vehicleX,
    vehicleZ,
    halfWidth,
    halfLength,
    isCar,
    lateralVelX = 0,
    lateralVelZ = 0,
  } = input;
  const speed = Math.max(0, Number.isFinite(input.speed) ? input.speed : 0);

  const fLen = Math.hypot(input.fwdX, input.fwdZ) || 1;
  const nfX = input.fwdX / fLen;
  const nfZ = input.fwdZ / fLen;
  const rightX = -nfZ;
  const rightZ = nfX;

  const dx = npcX - vehicleX;
  const dz = npcZ - vehicleZ;
  const localSide = dx * rightX + dz * rightZ;
  const localFwd = dx * nfX + dz * nfZ;
  const absSide = Math.abs(localSide);

  const seedInt = Math.floor(Math.abs(npcX * 7 + npcZ * 13 + speed * 5));
  const sideSign = absSide > 0.06 ? Math.sign(localSide) : seedInt % 2 === 0 ? 1 : -1;
  const vehicleScale = isCar ? 1.0 : 0.76;
  const lateralClosing = Math.max(0, (lateralVelX * rightX + lateralVelZ * rightZ) * sideSign);

  const toWorld = (locSide: number, locFwd: number): { x: number; z: number } => ({
    x: vehicleX + rightX * locSide + nfX * locFwd,
    z: vehicleZ + rightZ * locSide + nfZ * locFwd,
  });

  // 1. Rear clip: vehicle moving away from NPC — never teleport to front bumper or ragdoll forward
  if (localFwd <= -halfLength * 0.62) {
    const out = toWorld(localSide, -(halfLength + 0.48));
    return {
      hitZone: 'REAR_CLIP',
      shouldRagdoll: false,
      impactVelX: 0,
      impactVelZ: 0,
      pushOutX: out.x,
      pushOutZ: out.z,
      launchUpVel: 0,
      ragdollDurationSec: 0,
      impactIntensity: 0,
      spinRate: 0,
      pitchRate: 0,
      rollRate: 0,
      faceDown: false,
      damage: 0,
    };
  }

  // 2. Side swipe: push strictly outside struck left/right flank (preserving localFwd) and throw sideways
  if (absSide >= halfWidth * 0.56 && localFwd < halfLength * 0.66) {
    const effectiveSideSpeed = speed + lateralClosing * 1.35;
    const shouldRagdoll = effectiveSideSpeed >= 3.0;
    const tSide = THREE.MathUtils.clamp((effectiveSideSpeed - 3.0) / 12.0, 0, 1);
    const latMag = (2.4 + tSide * 4.6) * vehicleScale;
    const fwdMag = (0.35 + tSide * 1.15) * vehicleScale;
    const out = toWorld(sideSign * (halfWidth + 0.46), localFwd);
    const velX = shouldRagdoll ? rightX * (sideSign * latMag) + nfX * fwdMag : 0;
    const velZ = shouldRagdoll ? rightZ * (sideSign * latMag) + nfZ * fwdMag : 0;
    return {
      hitZone: 'SIDE_SWIPE',
      shouldRagdoll,
      impactVelX: velX,
      impactVelZ: velZ,
      pushOutX: out.x,
      pushOutZ: out.z,
      launchUpVel: shouldRagdoll ? (1.45 + tSide * 1.65) * (isCar ? 1.0 : 0.84) : 0,
      ragdollDurationSec: shouldRagdoll ? 2.9 + tSide * 1.5 : 0,
      impactIntensity: shouldRagdoll ? THREE.MathUtils.clamp(0.28 + tSide * 0.52, 0.25, 0.82) : 0,
      spinRate: shouldRagdoll ? sideSign * (2.6 + tSide * 3.8) : 0,
      pitchRate: shouldRagdoll ? -(1.8 + tSide * 2.2) : 0,
      rollRate: shouldRagdoll ? -sideSign * (3.6 + tSide * 3.8) : 0,
      faceDown: seedInt % 2 === 0,
      damage: shouldRagdoll
        ? Math.round(THREE.MathUtils.clamp((18 + effectiveSideSpeed * 2.8) * (isCar ? 1 : 0.75), 14, 58))
        : 0,
    };
  }

  // 3. Front corner clip: diagonal eject outside struck headlight/fender & angled spin-out
  if (absSide >= halfWidth * 0.56) {
    const shouldRagdoll = speed >= 2.2;
    const t = THREE.MathUtils.clamp((speed - 2.2) / 13.8, 0, 1);
    const tCurve = t * 0.62 + t * t * 0.38;
    const totalSpd = (2.6 + tCurve * 9.0) * vehicleScale;
    const latMag = totalSpd * 0.64;
    const fwdMag = totalSpd * 0.77;
    const out = toWorld(sideSign * (halfWidth + 0.44), halfLength + 0.36);
    const velX = shouldRagdoll ? rightX * (sideSign * latMag) + nfX * fwdMag : 0;
    const velZ = shouldRagdoll ? rightZ * (sideSign * latMag) + nfZ * fwdMag : 0;
    return {
      hitZone: 'FRONT_CORNER',
      shouldRagdoll,
      impactVelX: velX,
      impactVelZ: velZ,
      pushOutX: out.x,
      pushOutZ: out.z,
      launchUpVel: shouldRagdoll ? (1.95 + tCurve * 3.05) * (isCar ? 1.0 : 0.84) : 0,
      ragdollDurationSec: shouldRagdoll ? 3.5 + tCurve * 2.1 : 0,
      impactIntensity: shouldRagdoll ? THREE.MathUtils.clamp(0.36 + tCurve * 0.58, 0.32, 0.94) : 0,
      spinRate: shouldRagdoll ? sideSign * (3.8 + tCurve * 5.2) : 0,
      pitchRate: shouldRagdoll ? -(2.8 + tCurve * 4.2) : 0,
      rollRate: shouldRagdoll ? -sideSign * (2.6 + tCurve * 3.4) : 0,
      faceDown: seedInt % 3 === 0,
      damage: shouldRagdoll
        ? Math.round(THREE.MathUtils.clamp((24 + speed * 4.0) * (isCar ? 1 : 0.78), 20, 76))
        : 0,
    };
  }

  // 4. Direct front center strike: speed-scaled near/medium/far hood-pop & forward launch
  const shouldRagdoll = speed >= 2.2;
  const t = THREE.MathUtils.clamp((speed - 2.2) / 13.8, 0, 1);
  const tCurve = t * 0.58 + t * t * 0.42;
  const fwdMag = (2.4 + tCurve * 11.4) * vehicleScale;
  const offCenter = THREE.MathUtils.clamp(absSide / Math.max(0.25, halfWidth), 0, 1);
  const latMag = (0.32 + offCenter * 1.15 + tCurve * 0.65) * vehicleScale;
  const out = toWorld(localSide + sideSign * 0.12, halfLength + 0.52);
  const velX = shouldRagdoll ? rightX * (sideSign * latMag) + nfX * fwdMag : 0;
  const velZ = shouldRagdoll ? rightZ * (sideSign * latMag) + nfZ * fwdMag : 0;
  return {
    hitZone: 'FRONT_CENTER',
    shouldRagdoll,
    impactVelX: velX,
    impactVelZ: velZ,
    pushOutX: out.x,
    pushOutZ: out.z,
    launchUpVel: shouldRagdoll ? (1.85 + tCurve * 3.85) * (isCar ? 1.0 : 0.82) : 0,
    ragdollDurationSec: shouldRagdoll ? 3.6 + tCurve * 2.6 : 0,
    impactIntensity: shouldRagdoll ? THREE.MathUtils.clamp(0.35 + tCurve * 0.65, 0.35, 1.0) : 0,
    spinRate: shouldRagdoll ? sideSign * (2.2 + tCurve * 4.2) : 0,
    pitchRate: shouldRagdoll ? -(3.2 + tCurve * 5.2) : 0,
    rollRate: shouldRagdoll ? -sideSign * (1.6 + tCurve * 2.6) : 0,
    faceDown: seedInt % 3 === 0,
    damage: shouldRagdoll
      ? Math.round(THREE.MathUtils.clamp((28 + speed * 4.6) * (isCar ? 1 : 0.78), 24, 88))
      : 0,
  };
}

export function createNpcRagdollState(
  impact: NpcVehicleImpactResult,
  fromVehicle = true
): NpcRagdollState {
  const seed = ((Math.abs(impact.pushOutX * 11.3 + impact.pushOutZ * 17.7 + impact.launchUpVel * 9.1)) % 100) + 1;
  return {
    active: true,
    elapsedSec: 0,
    totalSec: Math.max(2.4, impact.ragdollDurationSec),
    offsetY: 0.08,
    velX: impact.impactVelX,
    velY: impact.launchUpVel,
    velZ: impact.impactVelZ,
    airborne: true,
    bounceCount: 0,
    spinAngle: 0,
    spinRate: impact.spinRate,
    tumblePitch: impact.hitZone === 'SIDE_SWIPE' ? -0.18 : -0.32,
    pitchRate: impact.pitchRate,
    tumbleRoll: 0,
    rollRate: impact.rollRate,
    impactJolt: THREE.MathUtils.clamp(0.55 + impact.impactIntensity * 0.5, 0.5, 1.05),
    faceDown: impact.faceDown,
    seed,
    standUpBlend: 0,
    hitZone: impact.hitZone,
    impactIntensity: impact.impactIntensity,
    fromVehicle,
  };
}

/**
 * Steps 3D ballistic flight, asymmetric gravity, primary asphalt impact bounce, speed-adaptive
 * ground skid, wall rebound, and final stand-up recovery blend for a ragdolling NPC.
 */
export function stepNpcRagdollBody(
  state: NpcRagdollState,
  pos: { x: number; z: number },
  dtSec: number,
  canMoveTo?: (x: number, z: number) => boolean
): { done: boolean } {
  const dt = Math.min(0.05, Math.max(0.001, dtSec));
  state.elapsedSec += dt;
  state.impactJolt = Math.max(0, state.impactJolt - dt * 3.4);

  // Horizontal air drag vs speed-adaptive asphalt skid friction
  const horizSpeed = Math.hypot(state.velX, state.velZ);
  const dragRate = state.offsetY <= 0.02 ? (horizSpeed > 3.5 ? 5.2 : 7.8) : 1.15;
  const damp = Math.exp(-dragRate * dt);
  state.velX *= damp;
  state.velZ *= damp;

  if (horizSpeed > 0.02) {
    const candX = pos.x + state.velX * dt;
    const candZ = pos.z + state.velZ * dt;
    if (!canMoveTo || canMoveTo(candX, candZ)) {
      pos.x = candX;
      pos.z = candZ;
    } else {
      // Rebound cleanly off walls/kiosks instead of clipping inside buildings
      const canX = canMoveTo(candX, pos.z);
      const canZ = canMoveTo(pos.x, candZ);
      if (canX) {
        pos.x = candX;
        state.velZ *= -0.35;
      } else if (canZ) {
        pos.z = candZ;
        state.velX *= -0.35;
      } else {
        state.velX *= -0.35;
        state.velZ *= -0.35;
      }
      state.impactJolt = Math.max(state.impactJolt, 0.55);
    }
  } else {
    state.velX = 0;
    state.velZ = 0;
  }

  // Vertical ballistic flight & energy-absorbing asphalt impact bounce
  if (state.airborne) {
    const gravity =
      Math.abs(state.velY) <= 0.85 ? 12.6 : state.velY > 0 ? 16.0 : 22.6;
    state.velY -= gravity * dt;
    state.offsetY += state.velY * dt;

    state.spinAngle += state.spinRate * dt;
    state.tumblePitch = THREE.MathUtils.clamp(
      state.tumblePitch + state.pitchRate * dt,
      -Math.PI * 0.56,
      Math.PI * 0.56
    );
    state.tumbleRoll += state.rollRate * dt;

    if (state.offsetY <= 0) {
      if (state.bounceCount === 0 && state.velY < -2.0) {
        const fallSpeed = Math.abs(state.velY);
        const retention = THREE.MathUtils.clamp(0.54 + (fallSpeed - 2.0) * 0.045, 0.54, 0.7);
        state.offsetY = 0.01;
        state.velY = THREE.MathUtils.clamp(fallSpeed * 0.28, 0.78, 1.7);
        state.bounceCount = 1;
        state.impactJolt = THREE.MathUtils.clamp(0.6 + (fallSpeed - 2.0) * 0.08, 0.6, 0.95);
        state.velX *= retention;
        state.velZ *= retention;
        state.pitchRate *= -0.45;
        state.rollRate *= -0.58;
      } else {
        state.offsetY = 0;
        state.velY = 0;
        state.airborne = false;
      }
    }
  } else {
    state.offsetY = 0;
    state.spinRate *= Math.exp(-6.5 * dt);
    state.spinAngle += state.spinRate * dt * 0.35;
    state.pitchRate *= Math.exp(-6.5 * dt);
    const liePitchTarget = state.faceDown ? Math.PI * 0.47 : -Math.PI * 0.47;
    state.tumblePitch = THREE.MathUtils.lerp(
      state.tumblePitch,
      liePitchTarget,
      Math.min(1, dt * 8.5)
    );
    state.tumbleRoll *= Math.exp(-3.8 * dt);
  }

  // Smooth multi-stage stand-up choreography over the final 1.35s once settled on ground
  const remaining = Math.max(0, state.totalSec - state.elapsedSec);
  if (!state.airborne && remaining <= 1.35) {
    state.standUpBlend = THREE.MathUtils.clamp(1 - remaining / 1.35, 0, 1);
  } else {
    state.standUpBlend = 0;
  }

  const done = state.elapsedSec >= state.totalSec;
  if (done) {
    state.active = false;
    state.standUpBlend = 1;
  }
  return { done };
}

/**
 * Applies multi-bone spring ragdoll kinematics + 18-bone ground-plane clearance clamp
 * to a rigged ReadyPlayerMe/Mixamo NPC skeleton (airborne flail -> asphalt sprawl -> crouch push-up stand-up).
 */
export function applyNpcMultiBoneRagdollPose(
  rig: NpcRagdollBoneRig,
  sp: NpcRagdollSpringState,
  state: NpcRagdollState,
  bodyGroup: THREE.Object3D,
  rootGroup: THREE.Object3D,
  groundY: number,
  dtSec: number
): void {
  const dt = Math.min(0.05, Math.max(0.001, dtSec));
  sp.activeTime += dt;

  const seed = state.seed;
  const asym = Math.sin(seed * 1.7) >= 0 ? 1 : -1;
  const standUp = THREE.MathUtils.clamp(state.standUpBlend, 0, 1);
  const sprawl = 1 - standUp;
  const horizSpeed = Math.hypot(state.velX, state.velZ);

  // Inject secondary spring impulses on impact & primary asphalt bounce
  const jolt = state.impactJolt;
  if (jolt > sp.lastJolt + 0.12) {
    const kick = (jolt - sp.lastJolt) * 14.5;
    sp.spinePitch.v += (state.airborne ? -1.05 : 1.35) * kick;
    sp.spineTwist.v += asym * 0.78 * kick;
    sp.headPitch.v += (state.airborne ? -1.15 : 1.25) * kick;
    sp.headRoll.v += -asym * 0.95 * kick;
    sp.leftArmFlail.v += (0.85 + 0.3 * Math.sin(seed)) * kick;
    sp.rightArmFlail.v += -(0.85 + 0.3 * Math.cos(seed)) * kick;
    sp.leftLegFlail.v += -asym * 0.72 * kick;
    sp.rightLegFlail.v += asym * 0.68 * kick;
  }
  sp.lastJolt = jolt;

  const airFlailWave = Math.sin(sp.activeTime * 9.5 + seed);
  const airFlailCos = Math.cos(sp.activeTime * 8.2 + seed * 0.7);
  const groanTwitch = !state.airborne && standUp < 0.1 ? Math.sin(sp.activeTime * 3.2 + seed) * 0.08 : 0;
  const slideDrag = THREE.MathUtils.clamp(horizSpeed / 6.5, 0, 1);
  const vertDrag = THREE.MathUtils.clamp(-state.velY / 6.0, -1, 1);

  const spineP = stepSpring(
    sp.spinePitch,
    state.airborne ? -0.35 + vertDrag * 0.45 : 0.14 + slideDrag * 0.18 + groanTwitch,
    state.airborne ? 24 : 30,
    5.2,
    dt
  );
  const spineT = stepSpring(
    sp.spineTwist,
    state.airborne ? asym * 0.42 * airFlailWave : asym * 0.22 * sprawl,
    20,
    4.8,
    dt
  );
  const headP = stepSpring(
    sp.headPitch,
    state.airborne ? -0.42 + vertDrag * 0.55 : -0.24 + slideDrag * 0.2 + groanTwitch * 1.4,
    26,
    4.4,
    dt
  );
  const headR = stepSpring(
    sp.headRoll,
    state.airborne ? asym * 0.45 * airFlailCos : asym * 0.32,
    22,
    4.2,
    dt
  );
  const lArmF = stepSpring(
    sp.leftArmFlail,
    state.airborne ? 0.65 * airFlailWave + vertDrag * 0.5 : 0.35 * slideDrag + groanTwitch,
    18,
    3.8,
    dt
  );
  const rArmF = stepSpring(
    sp.rightArmFlail,
    state.airborne ? -0.65 * airFlailCos + vertDrag * 0.5 : -0.32 * slideDrag - groanTwitch,
    18,
    3.8,
    dt
  );
  const lLegF = stepSpring(
    sp.leftLegFlail,
    state.airborne ? 0.55 * airFlailCos - vertDrag * 0.35 : 0.18 * slideDrag,
    20,
    4.2,
    dt
  );
  const rLegF = stepSpring(
    sp.rightLegFlail,
    state.airborne ? -0.55 * airFlailWave - vertDrag * 0.35 : -0.2 * slideDrag,
    20,
    4.2,
    dt
  );

  // Multi-phase GTA get-up choreography: roll/brace -> arm push-up -> staggered crouch rise -> upright
  const rollT = THREE.MathUtils.smoothstep(standUp, 0.0, 0.3);
  const pushT = THREE.MathUtils.smoothstep(standUp, 0.25, 0.62);
  const riseT = THREE.MathUtils.smoothstep(standUp, 0.56, 0.9);
  const crouchPeak = Math.sin(THREE.MathUtils.clamp((standUp - 0.18) / 0.72, 0, 1) * Math.PI);
  const poseW = 1 - THREE.MathUtils.smoothstep(standUp, 0.72, 1.0);

  const liePitch = state.faceDown ? Math.PI * 0.47 : -Math.PI * 0.47;
  const bodyPitch = state.airborne
    ? state.tumblePitch
    : THREE.MathUtils.lerp(
        liePitch,
        0.46 * crouchPeak * (1 - riseT),
        THREE.MathUtils.smoothstep(standUp, 0.06, 0.78)
      );
  const sideRollArc =
    !state.airborne && !state.faceDown
      ? asym * 0.55 * Math.sin(rollT * Math.PI) * (1 - pushT * 0.7)
      : 0;
  const bodyRoll = state.airborne
    ? state.tumbleRoll
    : THREE.MathUtils.lerp(state.tumbleRoll * 0.55 + spineT * 0.16, 0, standUp) + sideRollArc;

  const airHeightNorm = THREE.MathUtils.clamp(state.offsetY / 0.55, 0, 1);
  bodyGroup.position.y = state.airborne
    ? 0.08 + airHeightNorm * 0.16
    : THREE.MathUtils.lerp(0.1, 0, THREE.MathUtils.smoothstep(standUp, 0.25, 0.96));
  bodyGroup.rotation.x = bodyPitch;
  bodyGroup.rotation.y = THREE.MathUtils.lerp(0, state.spinAngle, sprawl);
  bodyGroup.rotation.z = bodyRoll;

  if (rig.hips) {
    rig.hips.position.set(0, rig.restHipsY - crouchPeak * 0.26 * (1 - riseT * 0.65), 0);
    rig.hips.rotation.set(spineP * 0.22 * sprawl, spineT * 0.32 * sprawl, headR * 0.12 * sprawl);
  }
  if (rig.spine) {
    rig.spine.rotation.set(
      (spineP * 0.55 + crouchPeak * 0.38) * poseW,
      spineT * 0.45 * sprawl,
      spineT * 0.22 * sprawl
    );
  }
  if (rig.spine1) {
    rig.spine1.rotation.set(
      (spineP * 0.38 + crouchPeak * 0.22) * poseW,
      spineT * 0.35 * sprawl,
      -headR * 0.16 * sprawl
    );
  }
  if (rig.spine2) {
    rig.spine2.rotation.set(spineP * 0.24 * sprawl, spineT * 0.25 * sprawl, 0);
  }
  if (rig.neck) {
    rig.neck.rotation.set(headP * 0.4 * sprawl, headR * 0.3 * sprawl, headR * 0.25 * sprawl);
  }
  if (rig.head) {
    rig.head.rotation.set(headP * 0.65 * sprawl, headR * 0.55 * sprawl, headR * 0.35 * sprawl);
  }
  if (rig.leftHand) {
    rig.leftHand.rotation.set(0.35 * lArmF * sprawl, 0, 0.25 * sprawl);
  }
  if (rig.rightHand) {
    rig.rightHand.rotation.set(0.35 * rArmF * sprawl, 0, -0.25 * sprawl);
  }
  if (rig.leftFoot) {
    rig.leftFoot.rotation.set((0.45 + 0.25 * lLegF) * sprawl, 0, 0);
  }
  if (rig.rightFoot) {
    rig.rightFoot.rotation.set((0.45 + 0.25 * rLegF) * sprawl, 0, 0);
  }

  rig.model.updateMatrixWorld(true);

  const upZ = state.faceDown ? -1 : 1;
  const braceWeight = THREE.MathUtils.clamp(rollT * 0.75 + pushT * 0.9, 0, 1) * (1 - riseT * 0.85);
  const armBraceFwd = braceWeight * 0.82;
  const armBraceDown = -braceWeight * 0.52;
  const legCrouchFwd = crouchPeak * 0.68 * (1 - riseT * 0.75);
  const legUpZ = THREE.MathUtils.lerp(upZ * 0.22, 0.42, braceWeight);

  aimBoneInModelSpace(
    rig.model,
    rig.leftUpLeg,
    0.22 + 0.14 * lLegF * (1 - braceWeight * 0.6),
    -0.88 + 0.16 * lLegF * (1 - riseT),
    legUpZ + 0.32 * lLegF * (1 - braceWeight * 0.6) + legCrouchFwd * 1.05,
    0,
    0.3,
    0.95,
    poseW
  );
  aimBoneInModelSpace(
    rig.model,
    rig.leftLeg,
    0.12 + 0.1 * lLegF * (1 - braceWeight * 0.6),
    -0.88,
    upZ * 0.12 - 0.32 * Math.abs(lLegF) * (1 - braceWeight * 0.6) - legCrouchFwd * 0.95,
    0,
    0.3,
    0.95,
    poseW
  );
  aimBoneInModelSpace(
    rig.model,
    rig.rightUpLeg,
    -0.2 + 0.14 * rLegF * (1 - braceWeight * 0.6),
    -0.9 + 0.14 * rLegF * (1 - riseT),
    legUpZ * 0.85 + 0.32 * rLegF * (1 - braceWeight * 0.6) + legCrouchFwd * 0.72,
    0,
    0.3,
    0.95,
    poseW
  );
  aimBoneInModelSpace(
    rig.model,
    rig.rightLeg,
    -0.12 + 0.1 * rLegF * (1 - braceWeight * 0.6),
    -0.92,
    upZ * 0.12 - 0.28 * Math.abs(rLegF) * (1 - braceWeight * 0.6) - legCrouchFwd * 0.8,
    0,
    0.3,
    0.95,
    poseW
  );
  aimBoneInModelSpace(
    rig.model,
    rig.leftArm,
    0.84 - armBraceFwd * 0.45,
    -0.06 + 0.42 * lArmF * (1 - braceWeight * 0.5) + armBraceDown,
    upZ * 0.24 * (1 - braceWeight) + 0.4 * lArmF * (1 - braceWeight * 0.5) + armBraceFwd,
    -0.3,
    0.5,
    0.8,
    poseW
  );
  aimBoneInModelSpace(
    rig.model,
    rig.leftForeArm,
    0.6 - armBraceFwd * 0.3,
    0.22 + 0.4 * lArmF * (1 - braceWeight * 0.5) + armBraceDown * 0.55,
    upZ * 0.28 * (1 - braceWeight) + 0.32 * Math.abs(lArmF) * (1 - braceWeight * 0.5) + armBraceFwd * 0.45,
    -0.4,
    0.5,
    0.7,
    poseW
  );
  aimBoneInModelSpace(
    rig.model,
    rig.rightArm,
    -0.82 + armBraceFwd * 0.45,
    -0.12 + 0.42 * rArmF * (1 - braceWeight * 0.5) + armBraceDown,
    upZ * 0.24 * (1 - braceWeight) + 0.4 * rArmF * (1 - braceWeight * 0.5) + armBraceFwd,
    0.3,
    0.5,
    0.8,
    poseW
  );
  aimBoneInModelSpace(
    rig.model,
    rig.rightForeArm,
    -0.56 + armBraceFwd * 0.3,
    0.14 + 0.4 * rArmF * (1 - braceWeight * 0.5) + armBraceDown * 0.55,
    upZ * 0.28 * (1 - braceWeight) + 0.32 * Math.abs(rArmF) * (1 - braceWeight * 0.5) + armBraceFwd * 0.45,
    0.4,
    0.5,
    0.7,
    poseW
  );

  // 18-bone real-time anatomical ground-plane clearance clamp (zero asphalt clipping, zero floating)
  rootGroup.updateMatrixWorld(true);
  const boneSpecs: ReadonlyArray<[THREE.Object3D | null, number]> = [
    [rig.hips, 0.14],
    [rig.spine, 0.13],
    [rig.spine1, 0.13],
    [rig.spine2, 0.14],
    [rig.neck, 0.09],
    [rig.head, 0.14],
    [rig.leftArm, 0.08],
    [rig.rightArm, 0.08],
    [rig.leftForeArm, 0.065],
    [rig.rightForeArm, 0.065],
    [rig.leftHand, 0.06],
    [rig.rightHand, 0.06],
    [rig.leftUpLeg, 0.095],
    [rig.rightUpLeg, 0.095],
    [rig.leftLeg, 0.075],
    [rig.rightLeg, 0.075],
    [rig.leftFoot, 0.075],
    [rig.rightFoot, 0.075],
  ];
  let minClearanceY = Infinity;
  for (let i = 0; i < boneSpecs.length; i += 1) {
    const [bone, radius] = boneSpecs[i];
    if (!bone) continue;
    bone.getWorldPosition(_ragdollJointPos);
    const clearanceY = _ragdollJointPos.y - radius;
    if (clearanceY < minClearanceY) {
      minClearanceY = clearanceY;
    }
  }
  const floorY = groundY + 0.005;
  if (Number.isFinite(minClearanceY)) {
    if (!state.airborne) {
      bodyGroup.position.y += floorY - minClearanceY;
      bodyGroup.updateMatrixWorld(true);
    } else if (minClearanceY < floorY) {
      bodyGroup.position.y += floorY - minClearanceY;
      bodyGroup.updateMatrixWorld(true);
    }
  }
}
