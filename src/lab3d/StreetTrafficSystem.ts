import * as THREE from 'three';

export type TrafficVehicleKind = 'CAR' | 'ANGKOT' | 'MOTOR';

export interface TrafficAgent {
  id: string;
  kind: TrafficVehicleKind;
  root: THREE.Group;
  pitchGroup?: THREE.Group;
  brakeLights?: THREE.Object3D[];
  brakeMaterial?: THREE.MeshStandardMaterial | THREE.MeshPhysicalMaterial;
  wheels?: THREE.Object3D[];
  laneX: number;
  dirZ: 1 | -1;
  minZ: number;
  maxZ: number;
  cruiseSpeed: number;
  currentSpeed: number;
  halfWidth: number;
  halfLength: number;
  hornCooldownSec: number;
  blockedTimeSec: number;
  pitchRad: number;
  vibPhase: number;
}

export interface TrafficPlayerInput {
  x: number;
  groundY: number;
  z: number;
  isRagdoll: boolean;
}

export interface TrafficHornEvent {
  x: number;
  z: number;
  isMotorcycle: boolean;
  urgent: boolean;
}

export interface TrafficHitEvent {
  impactVelX: number;
  impactVelZ: number;
  speed: number;
  isCar: boolean;
  vehicleX: number;
  vehicleZ: number;
  pushOutX: number;
  pushOutZ: number;
}

export interface TrafficFrameResult {
  horns: TrafficHornEvent[];
  hit: TrafficHitEvent | null;
  nearestCar: { dist: number; speedNorm: number } | null;
  nearestMotor: { dist: number; speedNorm: number } | null;
}

export interface TrafficCollisionResult {
  x: number;
  z: number;
  blocked: boolean;
  roofY: number | null;
}

function hashCooldownOffset(id: string): number {
  let h = 2166136261;
  for (let i = 0; i < id.length; i += 1) {
    h ^= id.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0) / 0xffffffff;
}

/**
 * Resolves solid circle-vs-AABB collision between the player and every active
 * street vehicle so the player cannot walk or clip through stopped or moving
 * cars, angkots, or motorcycles (and can cleanly stand on top of roofs if jumping).
 */
export function resolvePlayerAgainstTraffic(
  x: number,
  z: number,
  playerRadius: number,
  playerGroundY: number,
  agents: readonly TrafficAgent[]
): TrafficCollisionResult {
  let rx = x;
  let rz = z;
  let blocked = false;
  let roofY: number | null = null;

  for (let pass = 0; pass < 2; pass += 1) {
    for (let i = 0; i < agents.length; i += 1) {
      const a = agents[i];
      const ax = a.root.position.x;
      const az = a.root.position.z;
      const baseY = a.root.position.y;
      const roofHeight = a.kind === 'MOTOR' ? 1.12 : 1.54;
      const vehicleTopY = baseY + roofHeight;

      const minX = ax - a.halfWidth;
      const maxX = ax + a.halfWidth;
      const minZ = az - a.halfLength;
      const maxZ = az + a.halfLength;

      const closestX = THREE.MathUtils.clamp(rx, minX, maxX);
      const closestZ = THREE.MathUtils.clamp(rz, minZ, maxZ);
      const dx = rx - closestX;
      const dz = rz - closestZ;
      const distSq = dx * dx + dz * dz;

      if (distSq >= playerRadius * playerRadius) {
        continue;
      }

      // Allow standing cleanly on top of car hood/roof if player jumped above it
      if (playerGroundY >= vehicleTopY - 0.34) {
        roofY = roofY === null ? vehicleTopY : Math.max(roofY, vehicleTopY);
        continue;
      }

      blocked = true;
      if (distSq > 1e-8) {
        const dist = Math.sqrt(distSq);
        const push = playerRadius - dist + 0.008;
        rx += (dx / dist) * push;
        rz += (dz / dist) * push;
      } else {
        // Player center fell inside vehicle hull -> eject along minimum penetration axis
        const penLeft = Math.abs(rx - minX);
        const penRight = Math.abs(maxX - rx);
        const penBack = Math.abs(rz - minZ);
        const penFront = Math.abs(maxZ - rz);
        const minPen = Math.min(penLeft, penRight, penBack, penFront);
        if (minPen === penLeft) rx = minX - playerRadius - 0.01;
        else if (minPen === penRight) rx = maxX + playerRadius + 0.01;
        else if (minPen === penBack) rz = minZ - playerRadius - 0.01;
        else rz = maxZ + playerRadius + 0.01;
      }
    }
  }

  return { x: rx, z: rz, blocked, roofY };
}

/**
 * Steps all Jl. Dipati Ukur vehicles with solid car-following spacing, player-blocking
 * emergency braking, realistic suspension pitch, wheel spin, brake-light illumination,
 * horn triggers, and high-speed GTA-style vehicle-vs-player impact detection.
 */
export function stepStreetTraffic(
  agents: readonly TrafficAgent[],
  dtSec: number,
  player?: TrafficPlayerInput
): TrafficFrameResult {
  const clampedDt = Math.min(0.08, Math.max(0, dtSec));
  const horns: TrafficHornEvent[] = [];
  let hit: TrafficHitEvent | null = null;
  let nearestCar: { dist: number; speedNorm: number } | null = null;
  let nearestMotor: { dist: number; speedNorm: number } | null = null;

  const canInteractWithPlayer = Boolean(player && !player.isRagdoll && player.groundY < 1.55);

  for (let i = 0; i < agents.length; i += 1) {
    const a = agents[i];
    if (a.hornCooldownSec > 0) {
      a.hornCooldownSec = Math.max(0, a.hornCooldownSec - clampedDt);
    }

    let targetSpeed = a.cruiseSpeed;
    let blockedByPlayer = false;
    let blockedByTraffic = false;

    const az = a.root.position.z;
    const ax = a.root.position.x;

    // 1. Check if player is standing in front of or colliding with this vehicle
    if (canInteractWithPlayer && player) {
      const lateralDist = Math.abs(player.x - ax);
      const forwardDist = (player.z - az) * a.dirZ;
      const inHitHull =
        lateralDist < a.halfWidth + 0.42 &&
        Math.abs(player.z - az) < a.halfLength + 0.42;

      // Physical hit check when vehicle carries momentum into the player
      if (!hit && a.currentSpeed >= 2.2 && inHitHull) {
        const speed = a.currentSpeed;
        const sideDelta = player.x - ax;
        const sideSign = Math.abs(sideDelta) > 0.06 ? Math.sign(sideDelta) : a.dirZ;
        const forwardThrow = THREE.MathUtils.clamp(speed * 1.62, 7.8, 14.5) * a.dirZ;
        const lateralThrow =
          sideSign * THREE.MathUtils.clamp(2.1 + speed * 0.34, 2.1, 4.4);

        // Eject player cleanly outside front bumper / side fender so body never clips inside car
        const pushOutZ = az + a.dirZ * (a.halfLength + 0.56);
        const pushOutX =
          lateralDist > a.halfWidth * 0.65
            ? ax + sideSign * (a.halfWidth + 0.52)
            : player.x + sideSign * 0.22;

        hit = {
          impactVelX: lateralThrow,
          impactVelZ: forwardThrow,
          speed,
          isCar: a.kind !== 'MOTOR',
          vehicleX: ax,
          vehicleZ: az,
          pushOutX,
          pushOutZ,
        };

        a.currentSpeed *= 0.22;
        targetSpeed = 0;
        blockedByPlayer = true;
        if (a.hornCooldownSec <= 0.4) {
          horns.push({
            x: ax,
            z: az,
            isMotorcycle: a.kind === 'MOTOR',
            urgent: true,
          });
          a.hornCooldownSec = 2.0;
        }
      } else if (
        inHitHull ||
        (lateralDist < a.halfWidth + 0.65 &&
          forwardDist > a.halfLength * 0.4 &&
          forwardDist < 8.8 + a.currentSpeed * 0.78)
      ) {
        // Player is blocking the lane ahead or touching bumper -> hard brake & honk
        blockedByPlayer = true;
        targetSpeed = 0;
        if (inHitHull) {
          a.currentSpeed = 0;
        }
        a.blockedTimeSec += clampedDt;
        if (a.hornCooldownSec <= 0) {
          horns.push({
            x: ax,
            z: az,
            isMotorcycle: a.kind === 'MOTOR',
            urgent: a.currentSpeed > 2.0,
          });
          a.hornCooldownSec = 1.65 + hashCooldownOffset(a.id) * 1.35;
        }
      }
    }

    if (!blockedByPlayer) {
      a.blockedTimeSec = Math.max(0, a.blockedTimeSec - clampedDt * 2);
    }

    // 2. Solid convoy / car-following spacing against vehicles ahead in same lane
    const loopLen = Math.max(20, a.maxZ - a.minZ);
    let minAheadBumperGap = Infinity;
    for (let j = 0; j < agents.length; j += 1) {
      if (i === j) continue;
      const b = agents[j];
      if (b.dirZ !== a.dirZ) continue;
      if (Math.abs(b.root.position.x - ax) > a.halfWidth + b.halfWidth + 0.35) continue;

      let rawDelta = (b.root.position.z - az) * a.dirZ;
      if (rawDelta < 0) rawDelta += loopLen;
      const bumperGap = rawDelta - a.halfLength - b.halfLength;
      if (bumperGap > -2.0 && bumperGap < minAheadBumperGap) {
        minAheadBumperGap = bumperGap;
      }
      const safeFollowGap = 3.6 + a.currentSpeed * 0.58;

      if (bumperGap > -1.0 && bumperGap < safeFollowGap) {
        blockedByTraffic = true;
        const capSpeed =
          bumperGap < 2.2 ? 0 : Math.min(a.cruiseSpeed, Math.max(0, b.currentSpeed * 0.9));
        targetSpeed = Math.min(targetSpeed, capSpeed);

        if (
          b.currentSpeed < 0.4 &&
          bumperGap < 4.5 &&
          a.hornCooldownSec <= 0 &&
          player &&
          Math.hypot(player.x - ax, player.z - az) < 28
        ) {
          horns.push({
            x: ax,
            z: az,
            isMotorcycle: a.kind === 'MOTOR',
            urgent: false,
          });
          a.hornCooldownSec = 2.8 + hashCooldownOffset(a.id) * 1.8;
        }
      }
    }

    // 3. Smooth acceleration / emergency braking physics
    const isBraking = targetSpeed < a.currentSpeed - 0.15;
    const rate = isBraking ? (blockedByPlayer ? 15.5 : 11.5) : 3.6;
    if (a.currentSpeed < targetSpeed) {
      a.currentSpeed = Math.min(targetSpeed, a.currentSpeed + rate * clampedDt);
    } else if (a.currentSpeed > targetSpeed) {
      a.currentSpeed = Math.max(targetSpeed, a.currentSpeed - rate * clampedDt);
    }

    // Hard solid bumper clamp: never advance closer than 1.25m behind the vehicle ahead
    let stepDist = a.currentSpeed * clampedDt;
    if (minAheadBumperGap < 1.25 + stepDist) {
      stepDist = Math.max(0, minAheadBumperGap - 1.25);
      if (stepDist <= 1e-4) {
        a.currentSpeed = 0;
      }
    }

    // Advance vehicle along Z lane with safe wrap-around occupancy check
    let nextZ = az + a.dirZ * stepDist;
    const wantsWrap =
      (a.dirZ === 1 && nextZ > a.maxZ) || (a.dirZ === -1 && nextZ < a.minZ);
    if (wantsWrap) {
      const wrapDest = a.dirZ === 1 ? a.minZ : a.maxZ;
      let destOccupied = false;
      for (let j = 0; j < agents.length; j += 1) {
        if (i === j) continue;
        const b = agents[j];
        if (b.dirZ !== a.dirZ) continue;
        if (Math.abs(b.root.position.x - ax) > a.halfWidth + b.halfWidth + 0.35) continue;
        if (Math.abs(b.root.position.z - wrapDest) < a.halfLength + b.halfLength + 3.0) {
          destOccupied = true;
          break;
        }
      }
      if (destOccupied) {
        nextZ = az;
        a.currentSpeed = 0;
        stepDist = 0;
      } else {
        nextZ = wrapDest;
      }
    }
    a.root.position.z = nextZ;

    // Spin wheels proportionally to real rolled distance
    if (a.wheels && a.wheels.length > 0 && stepDist > 1e-5) {
      const wheelRadius = a.kind === 'MOTOR' ? 0.26 : 0.32;
      const spin = stepDist / wheelRadius;
      for (let w = 0; w < a.wheels.length; w += 1) {
        a.wheels[w].rotation.x += spin;
      }
    }

    // Suspension pitch dive on braking + engine idle/drive micro-vibration
    a.vibPhase += clampedDt * (a.currentSpeed < 0.5 ? 28 : 42);
    if (a.pitchGroup) {
      const accelDelta = targetSpeed - a.currentSpeed;
      const targetPitch =
        isBraking || (blockedByPlayer && a.currentSpeed > 0.2)
          ? 0.046
          : accelDelta > 0.6
            ? -0.024
            : 0;
      a.pitchRad += (targetPitch - a.pitchRad) * Math.min(1, clampedDt * 10);
      a.pitchGroup.rotation.x = a.pitchRad;
      a.pitchGroup.position.y =
        Math.sin(a.vibPhase) * (a.currentSpeed < 0.4 ? 0.004 : 0.0024);
    }

    // Illuminate brake taillights when braking or held stopped
    const brakeLit = isBraking || ((blockedByPlayer || blockedByTraffic) && a.currentSpeed < 0.45);
    if (a.brakeLights) {
      for (let bl = 0; bl < a.brakeLights.length; bl += 1) {
        a.brakeLights[bl].visible = brakeLit;
      }
    }
    if (a.brakeMaterial) {
      a.brakeMaterial.emissiveIntensity = brakeLit ? 3.8 : 0.45;
    }

    // 4. Track closest car/angkot & closest motorcycle for spatial engine sound
    if (player) {
      const dist = Math.hypot(player.x - ax, player.z - nextZ);
      const speedNorm = THREE.MathUtils.clamp(a.currentSpeed / Math.max(1, a.cruiseSpeed), 0, 1);
      if (a.kind === 'MOTOR') {
        if (!nearestMotor || dist < nearestMotor.dist) {
          nearestMotor = { dist, speedNorm };
        }
      } else if (!nearestCar || dist < nearestCar.dist) {
        nearestCar = { dist, speedNorm };
      }
    }
  }

  return { horns, hit, nearestCar, nearestMotor };
}
