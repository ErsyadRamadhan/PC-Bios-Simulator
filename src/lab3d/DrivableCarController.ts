import * as THREE from 'three';
import type { OpenSourceCarVariant } from './OpenSourceCarLoader';
import { isMotorcyclePositionIndoors } from './DrivableMotorcycleController';
import {
  PLAYER_RADIUS,
  getActiveLabColliders,
  resolvePlayerMovement,
} from './labLayout';

export const DRIVABLE_CAR_LABELS: Record<OpenSourceCarVariant, string> = {
  SEDAN: 'BMW M3 E30 Sedan',
  HATCHBACK: 'Hyundai Ioniq 5 N',
  SUV: 'Audi Q7 V12 SUV',
  MPV: 'Suzuki XL7 MPV',
  VAN: 'Minivan Dipati Ukur',
};

export interface CarSpecMetrics {
  halfWidth: number;
  halfLength: number;
  spineOffset: number;
  spineRadius: number;
  wheelRadius: number;
  topSpeed: number;
  boostTopSpeed: number;
  reverseMaxSpeed: number;
  accelRate: number;
  boostAccelRate: number;
  brakeRate: number;
  handbrakeRate: number;
  maxSteerRate: number;
  hoodEyeHeight: number;
  hoodForwardOffset: number;
  chaseDist: number;
  chaseHeight: number;
}

const CAR_METRICS: Record<OpenSourceCarVariant, CarSpecMetrics> = {
  SEDAN: {
    halfWidth: 0.9,
    halfLength: 2.18,
    spineOffset: 1.36,
    spineRadius: 0.82,
    wheelRadius: 0.33,
    topSpeed: 16.5,
    boostTopSpeed: 25.0,
    reverseMaxSpeed: -4.8,
    accelRate: 9.2,
    boostAccelRate: 14.2,
    brakeRate: 19.5,
    handbrakeRate: 26.0,
    maxSteerRate: 2.05,
    hoodEyeHeight: 1.24,
    hoodForwardOffset: 0.42,
    chaseDist: 5.6,
    chaseHeight: 2.05,
  },
  HATCHBACK: {
    halfWidth: 0.9,
    halfLength: 2.08,
    spineOffset: 1.26,
    spineRadius: 0.82,
    wheelRadius: 0.34,
    topSpeed: 17.0,
    boostTopSpeed: 25.5,
    reverseMaxSpeed: -4.8,
    accelRate: 10.2,
    boostAccelRate: 15.2,
    brakeRate: 20.5,
    handbrakeRate: 27.0,
    maxSteerRate: 2.18,
    hoodEyeHeight: 1.28,
    hoodForwardOffset: 0.4,
    chaseDist: 5.4,
    chaseHeight: 2.08,
  },
  SUV: {
    halfWidth: 0.96,
    halfLength: 2.32,
    spineOffset: 1.5,
    spineRadius: 0.82,
    wheelRadius: 0.38,
    topSpeed: 15.8,
    boostTopSpeed: 23.5,
    reverseMaxSpeed: -4.4,
    accelRate: 8.6,
    boostAccelRate: 13.0,
    brakeRate: 18.0,
    handbrakeRate: 24.5,
    maxSteerRate: 1.88,
    hoodEyeHeight: 1.46,
    hoodForwardOffset: 0.45,
    chaseDist: 6.1,
    chaseHeight: 2.32,
  },
  MPV: {
    halfWidth: 0.91,
    halfLength: 2.22,
    spineOffset: 1.4,
    spineRadius: 0.82,
    wheelRadius: 0.34,
    topSpeed: 15.2,
    boostTopSpeed: 22.5,
    reverseMaxSpeed: -4.5,
    accelRate: 8.2,
    boostAccelRate: 12.6,
    brakeRate: 18.5,
    handbrakeRate: 25.0,
    maxSteerRate: 1.98,
    hoodEyeHeight: 1.38,
    hoodForwardOffset: 0.44,
    chaseDist: 5.8,
    chaseHeight: 2.2,
  },
  VAN: {
    halfWidth: 0.93,
    halfLength: 2.28,
    spineOffset: 1.46,
    spineRadius: 0.82,
    wheelRadius: 0.35,
    topSpeed: 14.5,
    boostTopSpeed: 21.0,
    reverseMaxSpeed: -4.2,
    accelRate: 7.6,
    boostAccelRate: 11.8,
    brakeRate: 17.5,
    handbrakeRate: 24.0,
    maxSteerRate: 1.86,
    hoodEyeHeight: 1.48,
    hoodForwardOffset: 0.46,
    chaseDist: 6.0,
    chaseHeight: 2.32,
  },
};

export function getCarMetrics(variant: OpenSourceCarVariant): CarSpecMetrics {
  return CAR_METRICS[variant] ?? CAR_METRICS.SEDAN;
}

export interface CarPhysicsState {
  yaw: number;
  speed: number;
  steerSmoothed: number;
  bodyRollZ: number;
  accelPitchX: number;
  wheelSpinRad: number;
}

export interface CarControlInput {
  /** +1 forward (W/Up), -1 brake/reverse (S/Down) */
  throttle: number;
  /** +1 left (A/Left), -1 right (D/Right) */
  steer: number;
  /** Shift turbo boost */
  boost: boolean;
  /** Space handbrake */
  handbrake: boolean;
}

export interface CarStepResult {
  dx: number;
  dz: number;
  speed: number;
  yaw: number;
  steerSmoothed: number;
  bodyRollZ: number;
  accelPitchX: number;
  wheelDeltaRad: number;
  isBraking: boolean;
  boosting: boolean;
  speedKmh: number;
  gear: string;
}

export function createInitialCarPhysics(yaw: number): CarPhysicsState {
  return {
    yaw,
    speed: 0,
    steerSmoothed: 0,
    bodyRollZ: 0,
    accelPitchX: 0,
    wheelSpinRad: 0,
  };
}

export function computeCarGear(speed: number): string {
  if (speed < -0.25) return 'R';
  if (Math.abs(speed) <= 0.25) return 'N';
  const kmh = Math.abs(speed) * 3.6;
  if (kmh < 18) return '1';
  if (kmh < 34) return '2';
  if (kmh < 52) return '3';
  if (kmh < 70) return '4';
  return '5';
}

/**
 * Realistic arcade-sim car physics step.
 * Forward vector matches Three.js camera/avatar convention:
 *   forward = (-sin(yaw), 0, -cos(yaw))
 * Positive `steer` turns left (increases yaw when moving forward, decreases yaw when reversing).
 * Cornering body roll tilts OUTWARD (opposite to motorcycles leaning inward).
 */
export function stepCarPhysics(
  state: CarPhysicsState,
  input: CarControlInput,
  variant: OpenSourceCarVariant,
  dtSec: number
): CarStepResult {
  const dt = Math.min(Math.max(dtSec, 0), 0.1);
  const metrics = getCarMetrics(variant);
  const throttle = THREE.MathUtils.clamp(input.throttle, -1, 1);
  const steer = THREE.MathUtils.clamp(input.steer, -1, 1);
  const boosting = Boolean(input.boost && throttle > 0.15 && !input.handbrake);

  const topSpeed = boosting ? metrics.boostTopSpeed : metrics.topSpeed;
  const accelRate = boosting ? metrics.boostAccelRate : metrics.accelRate;
  const coastDrag = 2.6;
  const reverseAccel = 5.6;

  let speed = state.speed;
  let isBraking = false;
  let targetAccelPitch = 0;

  if (input.handbrake) {
    isBraking = Math.abs(speed) > 0.15 || throttle < -0.1;
    const decel = metrics.handbrakeRate * dt;
    if (Math.abs(speed) <= decel) {
      speed = 0;
    } else {
      speed -= Math.sign(speed) * decel;
    }
    if (speed > 0.6) {
      targetAccelPitch = -0.038;
    }
  } else if (throttle > 0.05) {
    if (speed < -0.1) {
      isBraking = true;
      speed = Math.min(0, speed + metrics.brakeRate * dt);
    } else {
      const target = topSpeed * throttle;
      if (speed < target) {
        speed = Math.min(target, speed + accelRate * throttle * dt);
        targetAccelPitch = boosting ? 0.032 : 0.018;
      } else {
        speed = Math.max(target, speed - coastDrag * 1.4 * dt);
      }
    }
  } else if (throttle < -0.05) {
    if (speed > 0.2) {
      isBraking = true;
      speed = Math.max(0, speed - metrics.brakeRate * Math.abs(throttle) * dt);
      targetAccelPitch = -0.036;
    } else {
      const targetRev = metrics.reverseMaxSpeed * Math.abs(throttle);
      speed = Math.max(targetRev, speed - reverseAccel * Math.abs(throttle) * dt);
      isBraking = true;
    }
  } else {
    const drag = (coastDrag + 0.025 * speed * speed) * dt;
    if (Math.abs(speed) <= drag) {
      speed = 0;
    } else {
      speed -= Math.sign(speed) * drag;
    }
  }

  // Smooth steering wheel response
  const steerAlpha = 1 - Math.exp(-10.5 * dt);
  const steerSmoothed = state.steerSmoothed + (steer - state.steerSmoothed) * steerAlpha;

  // Ackerman-like velocity-dependent yaw rate: zero spin-in-place at rest, responsive low-speed parking
  const absSpeed = Math.abs(speed);
  let yaw = state.yaw;
  if (absSpeed > 0.08) {
    const ramp = THREE.MathUtils.clamp((absSpeed - 0.08) / 1.8, 0, 1);
    const highSpeedTaper = 1 / (1 + Math.max(0, absSpeed - 9.0) * 0.055);
    const revSign = speed >= 0 ? 1 : -1;
    const yawRate = metrics.maxSteerRate * ramp * highSpeedTaper * steerSmoothed * revSign;
    yaw += yawRate * dt;
  }

  // Outward cornering body roll (negative rollZ when turning left in -Z-forward space)
  const lateralG = THREE.MathUtils.clamp((absSpeed / 12.0) * steerSmoothed, -1, 1);
  const targetRollZ = -lateralG * 0.052;
  const suspAlpha = 1 - Math.exp(-8.5 * dt);
  const bodyRollZ = state.bodyRollZ + (targetRollZ - state.bodyRollZ) * suspAlpha;
  const accelPitchX = state.accelPitchX + (targetAccelPitch - state.accelPitchX) * suspAlpha;

  const dist = speed * dt;
  const dx = -Math.sin(yaw) * dist;
  const dz = -Math.cos(yaw) * dist;
  const wheelDeltaRad = dist / metrics.wheelRadius;

  state.yaw = yaw;
  state.speed = speed;
  state.steerSmoothed = steerSmoothed;
  state.bodyRollZ = bodyRollZ;
  state.accelPitchX = accelPitchX;
  state.wheelSpinRad += wheelDeltaRad;

  return {
    dx,
    dz,
    speed,
    yaw,
    steerSmoothed,
    bodyRollZ,
    accelPitchX,
    wheelDeltaRad,
    isBraking,
    boosting,
    speedKmh: Math.round(absSpeed * 3.6),
    gear: computeCarGear(speed),
  };
}

const _carQuat = new THREE.Quaternion();
const _carFwd = new THREE.Vector3();

/**
 * Extracts world-space driving yaw from a parked carRoot (which faces local +Z).
 * Driving forward vector is (-sin(yaw), 0, -cos(yaw)), so matching parked +Z gives:
 *   yaw = atan2(-fwd.x, -fwd.z).
 */
export function computeWorldYawFromCarRoot(carRoot: THREE.Object3D): number {
  carRoot.updateWorldMatrix(true, false);
  carRoot.getWorldQuaternion(_carQuat);
  _carFwd.set(0, 0, 1).applyQuaternion(_carQuat);
  return Math.atan2(-_carFwd.x, -_carFwd.z);
}

export interface CarCollisionMoveResult {
  x: number;
  z: number;
  blocked: boolean;
  hitIndoorWall: boolean;
}

export interface CarObb2D {
  x: number;
  z: number;
  /** Driving yaw in radians where forward = (-sin(yaw), -cos(yaw)), right = (cos(yaw), -sin(yaw)) */
  yaw: number;
  halfWidth: number;
  halfLength: number;
}

export interface CarObbCollisionResult {
  hit: boolean;
  pushX: number;
  pushZ: number;
  overlap: number;
}

/**
 * Exact 4-axis 2D Separating Axis Theorem (SAT) Oriented Bounding Box collision solver.
 * Returns the minimum translation vector pushing `a` cleanly flush outside `b` with zero
 * nose/door/corner penetration.
 */
export function resolveCarObbVsObb(a: CarObb2D, b: CarObb2D): CarObbCollisionResult {
  const dx = a.x - b.x;
  const dz = a.z - b.z;
  const maxR = a.halfLength + a.halfWidth + b.halfLength + b.halfWidth;
  if (dx * dx + dz * dz >= maxR * maxR) {
    return { hit: false, pushX: 0, pushZ: 0, overlap: 0 };
  }

  const aCos = Math.cos(a.yaw);
  const aSin = Math.sin(a.yaw);
  const aRx = aCos;
  const aRz = -aSin;
  const aFx = -aSin;
  const aFz = -aCos;

  const bCos = Math.cos(b.yaw);
  const bSin = Math.sin(b.yaw);
  const bRx = bCos;
  const bRz = -bSin;
  const bFx = -bSin;
  const bFz = -bCos;

  let minOverlap = Infinity;
  let bestAxisX = 0;
  let bestAxisZ = 0;

  const axes: Array<[number, number]> = [
    [aRx, aRz],
    [aFx, aFz],
    [bRx, bRz],
    [bFx, bFz],
  ];

  for (let i = 0; i < 4; i += 1) {
    const ax = axes[i][0];
    const az = axes[i][1];
    const distProj = Math.abs(dx * ax + dz * az);
    const aProj =
      a.halfWidth * Math.abs(aRx * ax + aRz * az) +
      a.halfLength * Math.abs(aFx * ax + aFz * az);
    const bProj =
      b.halfWidth * Math.abs(bRx * ax + bRz * az) +
      b.halfLength * Math.abs(bFx * ax + bFz * az);
    const overlap = aProj + bProj - distProj;
    if (overlap <= 0) {
      return { hit: false, pushX: 0, pushZ: 0, overlap: 0 };
    }
    if (overlap < minOverlap) {
      minOverlap = overlap;
      bestAxisX = ax;
      bestAxisZ = az;
    }
  }

  // Ensure push vector points from b -> a
  if (dx * bestAxisX + dz * bestAxisZ < 0) {
    bestAxisX = -bestAxisX;
    bestAxisZ = -bestAxisZ;
  }

  const pushMag = minOverlap + 0.004;
  return {
    hit: true,
    pushX: bestAxisX * pushMag,
    pushZ: bestAxisZ * pushMag,
    overlap: minOverlap,
  };
}

export function resolveCarObbVsAabb(
  car: CarObb2D,
  minX: number,
  maxX: number,
  minZ: number,
  maxZ: number
): CarObbCollisionResult {
  return resolveCarObbVsObb(car, {
    x: (minX + maxX) * 0.5,
    z: (minZ + maxZ) * 0.5,
    yaw: 0,
    halfWidth: (maxX - minX) * 0.5,
    halfLength: (maxZ - minZ) * 0.5,
  });
}

/**
 * Full-size 2D OBB-vs-AABB SAT car collision resolver matching exact bumper length & body width.
 * Slides smoothly along parallel walls/curbs without deadlocking forward or reverse, while
 * solidly blocking walls, buildings, and indoor rooms with zero bumper clipping.
 */
export function resolveCarMovement3Circle(
  prevX: number,
  prevZ: number,
  candX: number,
  candZ: number,
  yaw: number,
  variant: OpenSourceCarVariant,
  groundY: number,
  glassDoorOpen: boolean,
  wcDoorsOpen: readonly boolean[],
  skipColliderIds?: ReadonlySet<string>,
  targetLength?: number
): CarCollisionMoveResult {
  const m = getCarMetrics(variant);
  const fwdX = -Math.sin(yaw);
  const fwdZ = -Math.cos(yaw);
  const halfWidth = m.halfWidth * 0.92;
  const halfLength = (targetLength ? targetLength * 0.49 : m.halfLength) * 0.98;
  const boundR = Math.hypot(halfWidth, halfLength);

  let curX = candX;
  let curZ = candZ;
  let blocked = false;

  const activeColliders = getActiveLabColliders(
    glassDoorOpen,
    wcDoorsOpen,
    groundY,
    skipColliderIds,
    curX,
    curZ
  );

  for (let pass = 0; pass < 3; pass += 1) {
    let anyPush = false;
    for (let j = 0; j < activeColliders.length; j += 1) {
      const c = activeColliders[j];
      if (
        curX + boundR <= c.minX ||
        curX - boundR >= c.maxX ||
        curZ + boundR <= c.minZ ||
        curZ - boundR >= c.maxZ
      ) {
        continue;
      }
      const res = resolveCarObbVsAabb(
        { x: curX, z: curZ, yaw, halfWidth, halfLength },
        c.minX,
        c.maxX,
        c.minZ,
        c.maxZ
      );
      if (res.hit) {
        blocked = true;
        anyPush = true;
        curX += res.pushX;
        curZ += res.pushZ;
      }
    }
    if (!anyPush) break;
  }

  const indoorCheckOff = halfLength * 0.85;
  const hitIndoorWall =
    isMotorcyclePositionIndoors(curX, curZ) ||
    isMotorcyclePositionIndoors(curX + fwdX * indoorCheckOff, curZ + fwdZ * indoorCheckOff) ||
    isMotorcyclePositionIndoors(curX - fwdX * indoorCheckOff, curZ - fwdZ * indoorCheckOff);

  if (hitIndoorWall) {
    return { x: prevX, z: prevZ, blocked: true, hitIndoorWall: true };
  }

  return { x: curX, z: curZ, blocked, hitIndoorWall: false };
}

/**
 * Finds a guaranteed walkable, wall-free dismount position outside the car's driver door
 * (fallback: passenger door, rear, front, diagonals, then pre-mount spot).
 */
export function findSafeCarDismountPosition(
  carX: number,
  carZ: number,
  carYaw: number,
  fallbackX: number,
  fallbackZ: number,
  glassDoorOpen: boolean,
  wcDoorsOpen: readonly boolean[],
  groundY: number,
  skipColliderIds?: ReadonlySet<string>
): { x: number; z: number } {
  const fwdX = -Math.sin(carYaw);
  const fwdZ = -Math.cos(carYaw);
  const rightX = Math.cos(carYaw);
  const rightZ = -Math.sin(carYaw);

  // Driver side (Indonesian right-hand drive -> right door first, then left door, rear, front)
  const candidates: Array<[number, number]> = [
    [carX + rightX * 1.68, carZ + rightZ * 1.68],
    [carX - rightX * 1.68, carZ - rightZ * 1.68],
    [carX - fwdX * 2.85, carZ - fwdZ * 2.85],
    [carX + fwdX * 2.85, carZ + fwdZ * 2.85],
    [carX + rightX * 1.75 - fwdX * 1.5, carZ + rightZ * 1.75 - fwdZ * 1.5],
    [carX - rightX * 1.75 - fwdX * 1.5, carZ - rightZ * 1.75 - fwdZ * 1.5],
    [fallbackX, fallbackZ],
  ];

  for (const [cx, cz] of candidates) {
    if (isMotorcyclePositionIndoors(cx, cz)) continue;
    const res = resolvePlayerMovement(
      cx,
      cz,
      cx,
      cz,
      PLAYER_RADIUS,
      undefined,
      glassDoorOpen,
      wcDoorsOpen,
      groundY,
      skipColliderIds
    );
    if (Math.hypot(res.x - cx, res.z - cz) < 0.08) {
      return { x: res.x, z: res.z };
    }
  }

  return { x: fallbackX, z: fallbackZ };
}

export interface CarWallCrashInput {
  preSignedSpeed: number;
  driveFwdX: number;
  driveFwdZ: number;
  intendedDx: number;
  intendedDz: number;
  actualDx: number;
  actualDz: number;
  wallBlocked: boolean;
  wallPushX: number;
  wallPushZ: number;
}

export interface CarWallCrashResult {
  blockedAlongTravel: boolean;
  wallNormalSpeed: number;
  wallCrashTriggered: boolean;
  wallContactDirX: number;
  wallContactDirZ: number;
}

/**
 * Frame-rate-independent wall/pillar/building crash detector (works from 30Hz up to 240Hz+).
 * Computes both longitudinal blockage and exact normal closing speed into angled walls, plus
 * the contact direction vector so side-slams dent the struck door instead of blindly denting FRONT.
 */
export function evaluateCarWallCrash(input: CarWallCrashInput): CarWallCrashResult {
  const {
    preSignedSpeed,
    driveFwdX,
    driveFwdZ,
    intendedDx,
    intendedDz,
    actualDx,
    actualDz,
    wallBlocked,
    wallPushX,
    wallPushZ,
  } = input;

  const signedIntended = intendedDx * driveFwdX + intendedDz * driveFwdZ;
  const moveDotFwd = actualDx * driveFwdX + actualDz * driveFwdZ;
  const blockedAlongTravel =
    Math.abs(signedIntended) > 1e-4 &&
    moveDotFwd * Math.sign(signedIntended) < Math.abs(signedIntended) * 0.45;

  const pushLen = Math.hypot(wallPushX, wallPushZ);
  let wallNormalSpeed = 0;
  let wallContactDirX = driveFwdX * Math.sign(preSignedSpeed || 1);
  let wallContactDirZ = driveFwdZ * Math.sign(preSignedSpeed || 1);

  if (wallBlocked && pushLen > 1e-4) {
    const wnx = wallPushX / pushLen;
    const wnz = wallPushZ / pushLen;
    const vx = driveFwdX * preSignedSpeed;
    const vz = driveFwdZ * preSignedSpeed;
    wallNormalSpeed = Math.max(0, -(vx * wnx + vz * wnz));
    wallContactDirX = -wnx;
    wallContactDirZ = -wnz;
  }

  const wallCrashTriggered =
    (blockedAlongTravel && Math.abs(preSignedSpeed) >= 2.4) ||
    (wallBlocked && wallNormalSpeed >= 2.4);

  return {
    blockedAlongTravel,
    wallNormalSpeed,
    wallCrashTriggered,
    wallContactDirX,
    wallContactDirZ,
  };
}

/**
 * Smart crash cooldown: prevents same-frame / micro-bounce spam while ensuring a light graze
 * can never swallow a major high-speed impact >= 90ms later.
 */
export function shouldAllowCarCrashCooldown(
  nowMs: number,
  lastCrashMs: number,
  lastCrashSpeed: number,
  impactSpeed: number
): boolean {
  if (lastCrashMs <= 0) return true;
  const elapsed = nowMs - lastCrashMs;
  if (elapsed >= 200) return true;
  if (elapsed >= 90 && impactSpeed >= lastCrashSpeed * 1.35) return true;
  return false;
}
