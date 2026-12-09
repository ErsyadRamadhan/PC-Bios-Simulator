import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import {
  DRIVABLE_CAR_LABELS,
  computeCarGear,
  computeWorldYawFromCarRoot,
  createInitialCarPhysics,
  findSafeCarDismountPosition,
  getCarMetrics,
  resolveCarMovement3Circle,
  stepCarPhysics,
} from './DrivableCarController';
import {
  createDrivableCarVisual,
  getParkedCars,
  getTakenCarColliderIds,
  resetAllParkedCarsTaken,
  setParkedCarTaken,
} from './OpenSourceCarLoader';
import { PARKED_BIKE_COLLIDER_IDS, findOverlappingParkedCarColliderIds } from './labLayout';
import { buildLabCourtyard } from './LabCourtyardBuilder';

describe('DrivableCarController & OpenSourceCarLoader audit', () => {
  it('simulates realistic car acceleration, turbo boost, handbrake, reverse steer inversion, outward roll, and zero spin-in-place', () => {
    const state = createInitialCarPhysics(0);

    // Zero spin-in-place at rest
    const idleSteer = stepCarPhysics(
      state,
      { throttle: 0, steer: 1, boost: false, handbrake: false },
      'SEDAN',
      0.05
    );
    expect(idleSteer.yaw).toBe(0);
    expect(idleSteer.gear).toBe('N');

    // Forward acceleration + left turn -> positive yaw, negative outward body roll
    let lastRes = idleSteer;
    for (let i = 0; i < 40; i += 1) {
      lastRes = stepCarPhysics(
        state,
        { throttle: 1, steer: 1, boost: false, handbrake: false },
        'SEDAN',
        0.05
      );
    }
    expect(lastRes.speed).toBeGreaterThan(10);
    expect(lastRes.yaw).toBeGreaterThan(0.5);
    expect(lastRes.bodyRollZ).toBeLessThan(0); // Outward lean opposite to motorcycle
    expect(['2', '3', '4', '5']).toContain(lastRes.gear);

    // Shift turbo boost exceeds normal top speed
    const metrics = getCarMetrics('SEDAN');
    for (let i = 0; i < 50; i += 1) {
      lastRes = stepCarPhysics(
        state,
        { throttle: 1, steer: 0, boost: true, handbrake: false },
        'SEDAN',
        0.05
      );
    }
    expect(lastRes.speed).toBeGreaterThan(metrics.topSpeed);
    expect(lastRes.boosting).toBe(true);

    // Handbrake brings car cleanly to stop
    for (let i = 0; i < 40; i += 1) {
      lastRes = stepCarPhysics(
        state,
        { throttle: 0, steer: 0, boost: false, handbrake: true },
        'SEDAN',
        0.05
      );
    }
    expect(lastRes.speed).toBe(0);
    expect(lastRes.gear).toBe('N');

    // Reverse acceleration + left steer -> negative yaw (natural reverse steering)
    const revYawBefore = state.yaw;
    for (let i = 0; i < 25; i += 1) {
      lastRes = stepCarPhysics(
        state,
        { throttle: -1, steer: 1, boost: false, handbrake: false },
        'SEDAN',
        0.05
      );
    }
    expect(lastRes.speed).toBeLessThan(-1.5);
    expect(lastRes.gear).toBe('R');
    expect(lastRes.yaw).toBeLessThan(revYawBefore);
    expect(computeCarGear(-2)).toBe('R');
    expect(computeCarGear(0)).toBe('N');
  });

  it('preserves exact world heading when converting parked +Z carRoot to -Z driving yaw', () => {
    const cases: Array<[number, number, number]> = [
      // [parkedRotY, expectedFwdX, expectedFwdZ]
      [0, 0, 1],
      [Math.PI / 2, 1, 0],
      [Math.PI, 0, -1],
      [-Math.PI / 2, -1, 0],
    ];
    for (const [rotY, expX, expZ] of cases) {
      const root = new THREE.Group();
      root.rotation.y = rotY;
      const yaw = computeWorldYawFromCarRoot(root);
      const driveFwdX = -Math.sin(yaw);
      const driveFwdZ = -Math.cos(yaw);
      expect(driveFwdX).toBeCloseTo(expX, 4);
      expect(driveFwdZ).toBeCloseTo(expZ, 4);
    }
  });

  it('blocks driving nose/cabin into indoor lab room via 3-circle spine collision and finds safe dismount spot', () => {
    // 1. Driving toward the Lab glass wall from outside courtyard is blocked cleanly before entering
    const blockedWall = resolveCarMovement3Circle(
      0,
      9.2,
      0,
      4.5,
      0,
      'SUV',
      0,
      true,
      [false, false, false, false]
    );
    expect(blockedWall.blocked).toBe(true);
    expect(blockedWall.z).toBeGreaterThan(6.0);

    // 2. Attempting to drive directly into indoor Lab coordinates triggers indoor guard & holds prev position
    const blockedIndoor = resolveCarMovement3Circle(
      0,
      7.2,
      0,
      2.5,
      0,
      'SUV',
      0,
      true,
      [false, false, false, false]
    );
    expect(blockedIndoor.blocked).toBe(true);
    expect(blockedIndoor.z).toBeGreaterThan(5.0);

    // Safe dismount beside a car parked on Jl. Dipati Ukur returns a valid non-indoor spot
    const spot = findSafeCarDismountPosition(
      -38.5,
      -40.0,
      0,
      -36.0,
      -40.0,
      true,
      [false, false, false, false],
      0.38
    );
    expect(Math.hypot(spot.x - -38.5, spot.z - -40.0)).toBeGreaterThan(1.2);
  });

  it('registers drivable campus cars cleanly, toggles taken collider IDs, and disposes visual handles without leaks', () => {
    resetAllParkedCarsTaken();
    const scene = new THREE.Scene();
    const courtyard = buildLabCourtyard(scene, { loadExternalModels: false });

    const parked = getParkedCars();
    expect(parked.length).toBeGreaterThanOrEqual(8);

    const campusCar = parked.find((c) => c.id === 'courtyard-car-black-accord');
    expect(campusCar).toBeDefined();
    expect(campusCar?.colliderId).toBe('car-black-accord');
    expect(DRIVABLE_CAR_LABELS[campusCar!.variant]).toBe('BMW M3 E30 Sedan');

    setParkedCarTaken(campusCar!.id, true);
    expect(campusCar!.carRoot.visible).toBe(false);
    expect(getTakenCarColliderIds().has('car-black-accord')).toBe(true);

    setParkedCarTaken(campusCar!.id, false);
    expect(campusCar!.carRoot.visible).toBe(true);
    expect(getTakenCarColliderIds().has('car-black-accord')).toBe(false);

    // Spatially matched street/Unikommart parked-car colliders are automatically skipped when mounted
    const unikommartHits = findOverlappingParkedCarColliderIds(-27.4, 1.0, 0.38, 1.65);
    expect(unikommartHits).toContain('unikommart-parked-suv');
    setParkedCarTaken(campusCar!.id, true, unikommartHits);
    expect(getTakenCarColliderIds().has('unikommart-parked-suv')).toBe(true);
    setParkedCarTaken(campusCar!.id, false);
    expect(getTakenCarColliderIds().has('unikommart-parked-suv')).toBe(false);

    // Visual factory creates & disposes cleanly in JSDOM
    const vis = createDrivableCarVisual('SUV', 0x525860, { active: true });
    vis.setBraking(true);
    vis.setSuspension(0.02, -0.03);
    vis.spinWheels(0.4);
    vis.setActiveState(false);
    vis.dispose();

    courtyard.dispose();
  });

  it('never deadlocks forward or reverse when grazing a parallel side wall/curb', () => {
    // East Tembok wall is at minX=20.45..21.0, z=7.4..36.8.
    // Place a sedan facing -Z (yaw=0) grazing the west face of East Tembok (x=19.85, z=25.0).
    const startX = 19.85;
    const startZ = 25.0;

    const fwd = resolveCarMovement3Circle(
      startX,
      startZ,
      startX,
      startZ - 0.5,
      0,
      'SEDAN',
      0,
      false,
      [false, false, false, false],
      PARKED_BIKE_COLLIDER_IDS
    );
    expect(fwd.hitIndoorWall).toBe(false);
    expect(fwd.z).toBeLessThan(startZ - 0.35);

    const rev = resolveCarMovement3Circle(
      startX,
      startZ,
      startX,
      startZ + 0.5,
      0,
      'SEDAN',
      0,
      false,
      [false, false, false, false],
      PARKED_BIKE_COLLIDER_IDS
    );
    expect(rev.hitIndoorWall).toBe(false);
    expect(rev.z).toBeGreaterThan(startZ + 0.35);
  });
});
