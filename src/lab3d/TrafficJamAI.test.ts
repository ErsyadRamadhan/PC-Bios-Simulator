import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { resolveCarObbVsObb } from './DrivableCarController';
import {
  findSmartJamBypassLaneX,
  stepStreetTraffic,
  type TrafficAgent,
  type TrafficVehicleObstacle,
} from './StreetTrafficSystem';

const DIPATI_UKUR_MIN_X = -47.45;
const DIPATI_UKUR_MAX_X = -37.05;
const SOUTHBOUND_CAR_LANE_X = -39.8;
const NORTHBOUND_CAR_LANE_X = -44.8;

function makeTrafficAgent(overrides: Partial<TrafficAgent> & { id: string }): TrafficAgent {
  const kind = overrides.kind ?? 'CAR';
  const laneX = overrides.laneX ?? SOUTHBOUND_CAR_LANE_X;
  const dirZ = overrides.dirZ ?? 1;
  const root = overrides.root ?? new THREE.Group();
  if (!overrides.root) {
    root.position.set(laneX, 0, 0);
    root.rotation.y = dirZ === 1 ? 0 : Math.PI;
  }
  return {
    kind,
    root,
    laneX,
    dirZ,
    minZ: overrides.minZ ?? -300,
    maxZ: overrides.maxZ ?? 300,
    cruiseSpeed: overrides.cruiseSpeed ?? (kind === 'MOTOR' ? 9.5 : 8.5),
    currentSpeed: overrides.currentSpeed ?? (kind === 'MOTOR' ? 9.5 : 8.5),
    halfWidth: overrides.halfWidth ?? (kind === 'MOTOR' ? 0.38 : 0.92),
    halfLength: overrides.halfLength ?? (kind === 'MOTOR' ? 1.0 : 2.25),
    hornCooldownSec: overrides.hornCooldownSec ?? 0,
    blockedTimeSec: overrides.blockedTimeSec ?? 0,
    pitchRad: overrides.pitchRad ?? 0,
    vibPhase: overrides.vibPhase ?? 0,
    roadMinX: overrides.roadMinX ?? DIPATI_UKUR_MIN_X,
    roadMaxX: overrides.roadMaxX ?? DIPATI_UKUR_MAX_X,
    ...overrides,
  };
}

describe('Smart Traffic Jam-Break AI', () => {
  it('routes both cars and motorcycles cleanly around a stopped lead car and merges back into home lane', () => {
    const stoppedLead = makeTrafficAgent({
      id: 'stopped-lead',
      kind: 'CAR',
      laneX: SOUTHBOUND_CAR_LANE_X,
      dirZ: 1,
      cruiseSpeed: 0,
      currentSpeed: 0,
    });
    stoppedLead.root.position.set(SOUTHBOUND_CAR_LANE_X, 0, 20);

    const trailingCar = makeTrafficAgent({
      id: 'trailing-car',
      kind: 'CAR',
      laneX: SOUTHBOUND_CAR_LANE_X,
      dirZ: 1,
      cruiseSpeed: 8.5,
      currentSpeed: 6.5,
    });
    trailingCar.root.position.set(SOUTHBOUND_CAR_LANE_X, 0, 6);

    const trailingMotor = makeTrafficAgent({
      id: 'trailing-motor',
      kind: 'MOTOR',
      laneX: SOUTHBOUND_CAR_LANE_X,
      dirZ: 1,
      cruiseSpeed: 10.0,
      currentSpeed: 8.0,
    });
    trailingMotor.root.position.set(SOUTHBOUND_CAR_LANE_X, 0, -4);

    const agents = [stoppedLead, trailingCar, trailingMotor];
    let carUsedBypass = false;
    let motorUsedBypass = false;

    const dt = 1 / 30;
    for (let step = 0; step < 30 * 14; step += 1) {
      stepStreetTraffic(agents, dt, undefined, undefined, undefined);
      if (
        trailingCar.maneuver === 'JAM_BYPASS' ||
        trailingCar.maneuver === 'JAM_BACKUP' ||
        trailingCar.maneuver === 'OVERTAKE'
      ) {
        carUsedBypass = true;
      }
      if (
        trailingMotor.maneuver === 'JAM_BYPASS' ||
        trailingMotor.maneuver === 'JAM_BACKUP' ||
        trailingMotor.maneuver === 'OVERTAKE'
      ) {
        motorUsedBypass = true;
      }
    }

    expect(carUsedBypass).toBe(true);
    expect(motorUsedBypass).toBe(true);
    expect(trailingCar.root.position.z).toBeGreaterThan(stoppedLead.root.position.z + 6);
    expect(trailingMotor.root.position.z).toBeGreaterThan(stoppedLead.root.position.z + 6);
    // Both should have merged back close to their home lane after passing
    expect(Math.abs(trailingCar.root.position.x - SOUTHBOUND_CAR_LANE_X)).toBeLessThan(0.45);
    expect(Math.abs(trailingMotor.root.position.x - SOUTHBOUND_CAR_LANE_X)).toBeLessThan(0.45);
  });

  it('executes a 3-point JAM_BACKUP -> JAM_BYPASS around a bumper-to-bumper parked player car with zero OBB clipping', () => {
    const parkedPlayerCar: TrafficVehicleObstacle = {
      id: 'player-parked-car',
      x: SOUTHBOUND_CAR_LANE_X,
      y: 0,
      z: 20,
      yaw: Math.PI, // facing +Z
      halfWidth: 0.94,
      halfLength: 2.25,
      speed: 0,
      isCar: true,
    };

    // Place traffic car bumper-to-bumper (~0.30m gap) directly behind the parked player car
    const startZ = parkedPlayerCar.z - parkedPlayerCar.halfLength - 2.25 - 0.3;
    const stuckCar = makeTrafficAgent({
      id: 'stuck-behind-player',
      kind: 'CAR',
      laneX: SOUTHBOUND_CAR_LANE_X,
      dirZ: 1,
      cruiseSpeed: 8.5,
      currentSpeed: 0,
    });
    stuckCar.root.position.set(SOUTHBOUND_CAR_LANE_X, 0, startZ);

    const agents = [stuckCar];
    const obstacles = [parkedPlayerCar];

    let enteredBackup = false;
    let enteredBypass = false;
    let minZReached = startZ;
    let anyObbClip = false;

    const dt = 1 / 30;
    for (let step = 0; step < 30 * 14; step += 1) {
      stepStreetTraffic(agents, dt, undefined, undefined, obstacles);
      if (stuckCar.maneuver === 'JAM_BACKUP') enteredBackup = true;
      if (stuckCar.maneuver === 'JAM_BYPASS') enteredBypass = true;
      if (stuckCar.root.position.z < minZReached) {
        minZReached = stuckCar.root.position.z;
      }

      const obbHit = resolveCarObbVsObb(
        {
          x: stuckCar.root.position.x,
          z: stuckCar.root.position.z,
          yaw: stuckCar.root.rotation.y + Math.PI,
          halfWidth: stuckCar.halfWidth,
          halfLength: stuckCar.halfLength,
        },
        {
          x: parkedPlayerCar.x,
          z: parkedPlayerCar.z,
          yaw: parkedPlayerCar.yaw,
          halfWidth: parkedPlayerCar.halfWidth,
          halfLength: parkedPlayerCar.halfLength,
        }
      );
      if (obbHit.hit && Math.hypot(obbHit.pushX, obbHit.pushZ) > 0.02) {
        anyObbClip = true;
      }
    }

    expect(enteredBackup).toBe(true);
    expect(enteredBypass).toBe(true);
    expect(minZReached).toBeLessThan(startZ - 0.35);
    expect(anyObbClip).toBe(false);
    expect(stuckCar.root.position.z).toBeGreaterThan(parkedPlayerCar.z + 6);
  });

  it('scans the full road width in a multi-obstacle staggered jam and finds the open gap', () => {
    const stuckCar = makeTrafficAgent({
      id: 'scanner-car',
      kind: 'CAR',
      laneX: SOUTHBOUND_CAR_LANE_X,
      dirZ: 1,
      cruiseSpeed: 8.5,
      currentSpeed: 0,
    });
    stuckCar.root.position.set(SOUTHBOUND_CAR_LANE_X, 0, 10);

    // Block right/east lane (-39.8) and center (-42.1), leaving west/northbound lane (-45.3) wide open
    const obstacles: TrafficVehicleObstacle[] = [
      {
        id: 'obs-east',
        x: -39.6,
        y: 0,
        z: 18,
        yaw: Math.PI,
        halfWidth: 0.95,
        halfLength: 2.25,
        speed: 0,
        isCar: true,
      },
      {
        id: 'obs-center',
        x: -42.1,
        y: 0,
        z: 19,
        yaw: Math.PI,
        halfWidth: 0.95,
        halfLength: 2.25,
        speed: 0,
        isCar: true,
      },
    ];

    const bypassX = findSmartJamBypassLaneX([stuckCar], 0, {
      vehicleObstacles: obstacles,
      allowOppositeLane: true,
      tightPass: true,
      allowShoulderEdge: false,
    });

    expect(bypassX).not.toBeNull();
    // Should pick the clear west corridor past -44.2
    expect(bypassX!).toBeLessThan(-44.1);
    expect(bypassX!).toBeGreaterThanOrEqual(DIPATI_UKUR_MIN_X + stuckCar.halfWidth - 0.01);
  });

  it('refuses to swerve head-on into an approaching oncoming car, waits for it to pass, then safely bypasses', () => {
    const blockedCar = makeTrafficAgent({
      id: 'blocked-southbound',
      kind: 'CAR',
      laneX: SOUTHBOUND_CAR_LANE_X,
      dirZ: 1,
      cruiseSpeed: 8.5,
      currentSpeed: 0,
    });
    blockedCar.root.position.set(SOUTHBOUND_CAR_LANE_X, 0, 10);

    // Stopped car blocking southbound lane and center edge
    const stoppedBlocker = makeTrafficAgent({
      id: 'stopped-southbound',
      kind: 'CAR',
      laneX: -40.2,
      dirZ: 1,
      cruiseSpeed: 0,
      currentSpeed: 0,
    });
    stoppedBlocker.root.position.set(-40.2, 0, 19);

    // Approaching oncoming northbound car in the opposite lane
    const oncomingCar = makeTrafficAgent({
      id: 'oncoming-northbound',
      kind: 'CAR',
      laneX: NORTHBOUND_CAR_LANE_X,
      dirZ: -1,
      cruiseSpeed: 9.0,
      currentSpeed: 9.0,
    });
    oncomingCar.root.position.set(NORTHBOUND_CAR_LANE_X, 0, 26);

    const agents = [blockedCar, stoppedBlocker, oncomingCar];

    // While oncoming car is approaching in the opposite lane, scanner must NOT choose the oncoming lane
    const laneWhileOncoming = findSmartJamBypassLaneX(agents, 0, {
      allowOppositeLane: true,
      tightPass: false,
      allowShoulderEdge: false,
    });
    if (laneWhileOncoming !== null) {
      // If a narrow own-side/center slot existed it still must stay strictly clear of the oncoming car
      expect(
        Math.abs(laneWhileOncoming - oncomingCar.root.position.x)
      ).toBeGreaterThanOrEqual(blockedCar.halfWidth + oncomingCar.halfWidth + 0.34);
    }

    // Move oncoming car safely behind blockedCar -> opposite lane is now clear for bypass
    oncomingCar.root.position.z = -15;
    const laneAfterPassed = findSmartJamBypassLaneX(agents, 0, {
      allowOppositeLane: true,
      tightPass: false,
      allowShoulderEdge: false,
    });
    expect(laneAfterPassed).not.toBeNull();
  });
});
