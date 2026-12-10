import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { TrafficAudioEngine } from '../audio/trafficAudio';
import { resolveCarObbVsObb } from './DrivableCarController';
import {
  resolveCarObbAgainstTraffic,
  resolveNpcAgainstTraffic,
  resolvePlayerAgainstTraffic,
  stepStreetTraffic,
  type TrafficAgent,
  type TrafficEmergencyLightRig,
  type TrafficEmergencyRole,
} from './StreetTrafficSystem';

const ROAD_MIN_X = -47.45;
const ROAD_MAX_X = -37.05;
const SOUTH_LANE_X = -39.8;
const NORTH_LANE_X = -44.8;

function makeEmergencyRig(): TrafficEmergencyLightRig {
  const leftLensMat = new THREE.MeshStandardMaterial({
    color: 0x2563eb,
    emissive: 0x2563eb,
    emissiveIntensity: 0.3,
  });
  const rightLensMat = new THREE.MeshStandardMaterial({
    color: 0xef4444,
    emissive: 0xef4444,
    emissiveIntensity: 0.3,
  });
  const centerLensMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: 0xffffff,
    emissiveIntensity: 0.2,
  });
  const leftHalo = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.5), new THREE.MeshBasicMaterial());
  const rightHalo = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.5), new THREE.MeshBasicMaterial());
  const groundGlowMat = new THREE.MeshBasicMaterial({ color: 0xef4444, transparent: true, opacity: 0.2 });
  const groundGlow = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), groundGlowMat);
  return {
    leftLensMat,
    rightLensMat,
    centerLensMat,
    leftHalo,
    rightHalo,
    groundGlow,
    groundGlowMat,
  };
}

function makeEmergencyAgent(
  id: string,
  role: TrafficEmergencyRole,
  opts: Partial<TrafficAgent> = {}
): TrafficAgent {
  const dirZ = opts.dirZ ?? (role === 'AMBULANCE' ? 1 : -1);
  const laneX = opts.laneX ?? (dirZ === 1 ? SOUTH_LANE_X : NORTH_LANE_X);
  const minZ = opts.minZ ?? -60;
  const maxZ = opts.maxZ ?? 60;
  const root = opts.root ?? new THREE.Group();
  if (!opts.root) {
    root.position.set(laneX, 0, minZ - 85);
    root.rotation.y = dirZ === 1 ? 0 : Math.PI;
    root.visible = opts.emergencyActive !== false;
  }
  return {
    id,
    kind: 'CAR',
    root,
    laneX,
    dirZ,
    minZ,
    maxZ,
    roadMinX: ROAD_MIN_X,
    roadMaxX: ROAD_MAX_X,
    cruiseSpeed: role === 'AMBULANCE' ? 10.6 : 10.2,
    currentSpeed: 0,
    halfWidth: 0.92,
    halfLength: role === 'AMBULANCE' ? 2.28 : 2.18,
    hornCooldownSec: 0,
    blockedTimeSec: 0,
    pitchRad: 0,
    vibPhase: 0,
    emergencyRole: role,
    emergencyActive: false,
    emergencyStandbySec: 2.0,
    emergencySirenActive: false,
    emergencyFlashPhase: 0,
    emergencyDispatchCount: 0,
    emergencyLightRig: makeEmergencyRig(),
    ...opts,
  };
}

function makeCivilianCar(id: string, z: number, speed = 4.5): TrafficAgent {
  const root = new THREE.Group();
  root.position.set(SOUTH_LANE_X, 0, z);
  return {
    id,
    kind: 'CAR',
    root,
    laneX: SOUTH_LANE_X,
    dirZ: 1,
    minZ: -120,
    maxZ: 120,
    roadMinX: ROAD_MIN_X,
    roadMaxX: ROAD_MAX_X,
    cruiseSpeed: speed,
    currentSpeed: speed,
    halfWidth: 0.92,
    halfLength: 2.15,
    hornCooldownSec: 0,
    blockedTimeSec: 0,
    pitchRad: 0,
    vibPhase: 0,
  };
}

describe('Intermittent Indonesian Ambulance & Polisi NPC Traffic', () => {
  it('has zero phantom collisions on standby, dispatches Code 3, emits nearestEmergency audio, and retires with cooldown', () => {
    const ambulance = makeEmergencyAgent('test-ambulance', 'AMBULANCE', {
      minZ: -20,
      maxZ: 25,
      emergencyActive: false,
      emergencyStandbySec: 0.5,
    });
    // Place off-road standby car at same coordinates as a test probe to verify 0 phantom collision
    ambulance.root.position.set(SOUTH_LANE_X, 0, 0);

    const playerHit = resolvePlayerAgainstTraffic(SOUTH_LANE_X, 0, 0.35, 0, [ambulance]);
    const npcHit = resolveNpcAgainstTraffic(SOUTH_LANE_X, 0, 0.35, 0, [ambulance]);
    const carHit = resolveCarObbAgainstTraffic(
      { x: SOUTH_LANE_X, z: 0, yaw: Math.PI, halfWidth: 0.92, halfLength: 2.2 },
      0,
      [ambulance]
    );
    expect(playerHit.blocked).toBe(false);
    expect(npcHit.blocked).toBe(false);
    expect(carHit.blocked).toBe(false);

    const player = { x: SOUTH_LANE_X + 3.5, groundY: 0, z: 0, isRagdoll: false };
    let dispatched = false;
    let sawNearestEmergency = false;
    let retiredAfterPass = false;

    const dt = 1 / 30;
    for (let step = 0; step < 30 * 10; step += 1) {
      const res = stepStreetTraffic([ambulance], dt, player);
      if (ambulance.emergencyActive) {
        dispatched = true;
        expect(ambulance.root.visible).toBe(true);
        expect(ambulance.emergencySirenActive).toBe(true);
      }
      if (res.nearestEmergency && res.nearestEmergency.role === 'AMBULANCE' && res.nearestEmergency.sirenActive) {
        sawNearestEmergency = true;
      }
      if (dispatched && ambulance.emergencyActive === false) {
        retiredAfterPass = true;
        break;
      }
    }

    expect(dispatched).toBe(true);
    expect(sawNearestEmergency).toBe(true);
    expect(retiredAfterPass).toBe(true);
    expect(ambulance.root.visible).toBe(false);
    expect(ambulance.emergencyStandbySec).toBeGreaterThanOrEqual(28);
  });

  it('enforces max 1 active emergency vehicle at a time between Ambulance and Polisi', () => {
    const ambulance = makeEmergencyAgent('amb-1', 'AMBULANCE', {
      minZ: -30,
      maxZ: 30,
      emergencyActive: false,
      emergencyStandbySec: 0.1,
    });
    const police = makeEmergencyAgent('pol-1', 'POLICE', {
      minZ: -30,
      maxZ: 30,
      emergencyActive: false,
      emergencyStandbySec: 0.1,
    });
    const agents = [ambulance, police];

    let maxSimultaneous = 0;
    let ambulanceDispatched = false;
    let policeDispatched = false;

    const dt = 1 / 30;
    for (let step = 0; step < 30 * 18; step += 1) {
      stepStreetTraffic(agents, dt);
      const activeNow = agents.filter((a) => a.emergencyActive !== false).length;
      if (activeNow > maxSimultaneous) maxSimultaneous = activeNow;
      if (ambulance.emergencyActive) ambulanceDispatched = true;
      if (police.emergencyActive) policeDispatched = true;
    }

    expect(maxSimultaneous).toBe(1);
    expect(ambulanceDispatched).toBe(true);
    expect(policeDispatched).toBe(true);
  });

  it('causes civilian traffic ahead of a Code 3 ambulance to yield toward the curb while the ambulance passes cleanly', () => {
    const ambulance = makeEmergencyAgent('amb-code3', 'AMBULANCE', {
      minZ: -120,
      maxZ: 120,
      emergencyActive: true,
      emergencySirenActive: true,
      emergencyDispatchCount: 1,
      currentSpeed: 10.6,
    });
    ambulance.root.position.set(SOUTH_LANE_X, 0, -10);
    ambulance.root.visible = true;

    const civilian = makeCivilianCar('civ-ahead', 8, 4.0);
    const agents = [ambulance, civilian];

    let civilianShiftedRight = false;
    let anyClip = false;

    const dt = 1 / 30;
    for (let step = 0; step < 30 * 9; step += 1) {
      stepStreetTraffic(agents, dt);
      if (civilian.root.position.x > SOUTH_LANE_X + 0.35) {
        civilianShiftedRight = true;
      }
      const obb = resolveCarObbVsObb(
        {
          x: ambulance.root.position.x,
          z: ambulance.root.position.z,
          yaw: ambulance.root.rotation.y + Math.PI,
          halfWidth: ambulance.halfWidth,
          halfLength: ambulance.halfLength,
        },
        {
          x: civilian.root.position.x,
          z: civilian.root.position.z,
          yaw: civilian.root.rotation.y + Math.PI,
          halfWidth: civilian.halfWidth,
          halfLength: civilian.halfLength,
        }
      );
      if (obb.hit && Math.hypot(obb.pushX, obb.pushZ) > 0.04) {
        anyClip = true;
      }
    }

    expect(civilianShiftedRight).toBe(true);
    expect(anyClip).toBe(false);
    expect(ambulance.root.position.z).toBeGreaterThan(civilian.root.position.z + 5);
  });

  it('alternates roof strobe lightbar emissive intensities and safely feeds Ambulance/Polisi siren updates to TrafficAudioEngine', () => {
    const police = makeEmergencyAgent('pol-strobe', 'POLICE', {
      minZ: -100,
      maxZ: 100,
      emergencyActive: true,
      emergencySirenActive: true,
      emergencyDispatchCount: 1,
      currentSpeed: 10.0,
    });
    police.root.position.set(NORTH_LANE_X, 0, 20);
    police.root.visible = true;

    let sawLeftBright = false;
    let sawRightBright = false;
    const rig = police.emergencyLightRig!;

    for (let step = 0; step < 24; step += 1) {
      stepStreetTraffic([police], 1 / 30);
      if (rig.leftLensMat.emissiveIntensity > 5.0) sawLeftBright = true;
      if (rig.rightLensMat.emissiveIntensity > 5.0) sawRightBright = true;
    }

    expect(sawLeftBright).toBe(true);
    expect(sawRightBright).toBe(true);

    const audio = new TrafficAudioEngine();
    expect(() => {
      audio.update({
        nearestCar: null,
        nearestMotor: null,
        nearestEmergency: { dist: 14, role: 'AMBULANCE', approachNorm: 0.7, sirenActive: true },
        volume: 0.8,
        muted: false,
        outdoorBlend: 1,
        dtSec: 0.016,
      });
      audio.update({
        nearestCar: null,
        nearestMotor: null,
        nearestEmergency: { dist: 18, role: 'POLICE', approachNorm: -0.4, sirenActive: true },
        volume: 0.8,
        muted: false,
        outdoorBlend: 1,
        dtSec: 0.016,
      });
      audio.dispose();
    }).not.toThrow();
  });
});
