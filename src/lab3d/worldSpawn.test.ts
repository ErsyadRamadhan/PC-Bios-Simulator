import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { PLAYER_MAX_HEALTH, useLabStore } from '../store/useLabStore';
import { buildDagoToUnikomStreetCorridor } from './DagoToUnikomStreetBuilder';
import { KOST_NSP_PLAN, KOST_NSP_SPAWN_ROOM } from './kostNspLayout';
import {
  DIPATI_UKUR_SHIFT_X,
  KOST_NSP_SPAWN_POSE,
  LAB_COLLIDERS,
  PLAYER_EYE_HEIGHT,
  PLAYER_RADIUS,
  getCourtyardGroundY,
  isInsideLabRoom,
  resolvePlayerMovement,
} from './labLayout';
import { ThirdPersonCameraController, type CameraCollisionContext } from './ThirdPersonCameraController';
import {
  WORLD_SPAWN_IN_LAB_ROOM,
  WORLD_SPAWN_POSE,
  WORLD_SPAWN_POSES,
  getWorldSpawnPoseForPlayer,
} from './worldSpawn';

describe('world spawn (Kost Premium NSP, room 03)', () => {
  it('is the kost room pose, standing on its floor inside the room, facing the door', () => {
    expect(WORLD_SPAWN_POSE).toBe(KOST_NSP_SPAWN_POSE);

    const sx = WORLD_SPAWN_POSE.x - DIPATI_UKUR_SHIFT_X;
    expect(sx).toBeGreaterThan(KOST_NSP_SPAWN_ROOM.westSx);
    expect(sx).toBeLessThan(KOST_NSP_SPAWN_ROOM.eastSx);
    expect(WORLD_SPAWN_POSE.z).toBeGreaterThan(KOST_NSP_SPAWN_ROOM.minZ);
    expect(WORLD_SPAWN_POSE.z).toBeLessThan(KOST_NSP_SPAWN_ROOM.maxZ);

    // Eye height matches the physics floor under the spawn (no drop / pop on the first movement frame)
    const floorY = getCourtyardGroundY(WORLD_SPAWN_POSE.x, WORLD_SPAWN_POSE.z, WORLD_SPAWN_POSE.y - PLAYER_EYE_HEIGHT);
    expect(WORLD_SPAWN_POSE.y - PLAYER_EYE_HEIGHT).toBeCloseTo(floorY, 3);

    // yaw PI looks along +Z, towards the room door in the corridor wall
    expect(WORLD_SPAWN_POSE.yaw).toBeCloseTo(Math.PI, 6);
    expect(KOST_NSP_SPAWN_ROOM.maxZ).toBeGreaterThan(WORLD_SPAWN_POSE.z);

    // Not stuck: a zero-length step and a small step in every direction resolve without being pushed away
    const still = resolvePlayerMovement(
      WORLD_SPAWN_POSE.x, WORLD_SPAWN_POSE.z, WORLD_SPAWN_POSE.x, WORLD_SPAWN_POSE.z,
      PLAYER_RADIUS, LAB_COLLIDERS, false, undefined, floorY
    );
    expect(still).toEqual({ x: WORLD_SPAWN_POSE.x, z: WORLD_SPAWN_POSE.z });
    for (const [dx, dz] of [[0.2, 0], [-0.2, 0], [0, 0.2], [0, -0.2]]) {
      const moved = resolvePlayerMovement(
        WORLD_SPAWN_POSE.x, WORLD_SPAWN_POSE.z, WORLD_SPAWN_POSE.x + dx, WORLD_SPAWN_POSE.z + dz,
        PLAYER_RADIUS, LAB_COLLIDERS, false, undefined, floorY
      );
      expect(moved).toEqual({ x: WORLD_SPAWN_POSE.x + dx, z: WORLD_SPAWN_POSE.z + dz });
    }
  });

  it('seeds the store as "not in the Lab classroom" on first load and after a WASTED respawn', () => {
    expect(isInsideLabRoom(WORLD_SPAWN_POSE.x, WORLD_SPAWN_POSE.z)).toBe(false);
    expect(WORLD_SPAWN_IN_LAB_ROOM).toBe(false);
    expect(useLabStore.getInitialState().playerInLabRoom).toBe(false);
    expect(useLabStore.getInitialState().activeLocation).toBe('LAB');

    useLabStore.setState({ playerInLabRoom: true, playerWasted: true, playerHealth: 0 });
    useLabStore.getState().respawnPlayerAtInitialSpawn();
    const s = useLabStore.getState();
    expect(s.playerInLabRoom).toBe(false);
    expect(s.playerWasted).toBe(false);
    expect(s.playerHealth).toBe(PLAYER_MAX_HEALTH);
    expect(s.interactionMode).toBe('ROAMING');
  });

  it('keeps the third-person camera inside the room: behind the player, under the ceiling, in front of the back wall', () => {
    const collision: CameraCollisionContext = {
      location: 'LAB',
      playerInLabRoom: WORLD_SPAWN_IN_LAB_ROOM,
      glassDoorOpen: false,
      courtyardWcDoorsOpen: [false, false, false, false],
      betuahFloor: 1,
      betuahInClub: false,
      betuahWcDoorOpen: false,
      betuahClubDoorOpen: false,
    };
    const anchor = new THREE.Vector3(WORLD_SPAWN_POSE.x, WORLD_SPAWN_POSE.y, WORLD_SPAWN_POSE.z);
    const floorY = WORLD_SPAWN_POSE.y - PLAYER_EYE_HEIGHT;

    for (const pitch of [WORLD_SPAWN_POSE.pitch, -1.1]) {
      const ctrl = new ThirdPersonCameraController();
      ctrl.snap(anchor, WORLD_SPAWN_POSE.yaw, pitch, 'TPP', 3.0);
      let pos = anchor;
      for (let i = 0; i < 180; i += 1) {
        pos = ctrl.update({
          anchorPos: anchor, yaw: WORLD_SPAWN_POSE.yaw, pitch, roll: 0, cameraMode: 'TPP',
          tppDistance: 3.0, tppHeight: 0.4, tppSmoothness: 1.0, dtSec: 0.016, collision,
        }).position;
      }
      const camSx = pos.x - DIPATI_UKUR_SHIFT_X;
      // Facing the door (+Z) puts the camera towards the back (North, -Z) wall, never through it
      expect(pos.z).toBeLessThan(anchor.z);
      expect(pos.z).toBeGreaterThan(KOST_NSP_SPAWN_ROOM.minZ);
      expect(camSx).toBeGreaterThan(KOST_NSP_SPAWN_ROOM.westSx);
      expect(camSx).toBeLessThan(KOST_NSP_SPAWN_ROOM.eastSx);
      // Looking steeply down lifts the boom: it must stop under the 2.75 m ceiling
      expect(pos.y).toBeLessThanOrEqual(floorY + KOST_NSP_PLAN.ceilingH - 0.2);
      expect(pos.y).toBeGreaterThan(floorY + 0.2);
    }
  });
  it('shows the building zone holding the kost as soon as culling resumes around the spawn', () => {
    const street = buildDagoToUnikomStreetCorridor({ loadExternalModels: false });
    const isShown = (obj: THREE.Object3D | undefined): boolean => {
      for (let cur: THREE.Object3D | null = obj ?? null; cur; cur = cur.parent) {
        if (!cur.visible) return false;
        if (cur === street.staticGroup) return true;
      }
      return false;
    };
    const kost = street.staticGroup.getObjectByName('KostPremiumNsp');
    expect(kost).toBeDefined();

    // Legacy behaviour (no focus): culling resumes around the Kampus Dago gate, 180 m away, so the kost is hidden
    street.setForceAllVisibleForWarmup(true);
    street.setForceAllVisibleForWarmup(false);
    expect(isShown(kost)).toBe(false);

    // With the spawn as focus the room is there on the very first frame (no one-zone-per-frame wake-up wait)
    street.setForceAllVisibleForWarmup(true);
    street.setForceAllVisibleForWarmup(false, WORLD_SPAWN_POSE);
    expect(isShown(kost)).toBe(true);

    street.dispose();
  }, 60000);

  it('assigns distinct Kost rooms across Lantai 2 & Lantai 3 per playerId and avoids occupied rooms', () => {
    expect(WORLD_SPAWN_POSES).toHaveLength(22);

    const uniqueRooms = new Set<number>();
    const storeys = new Set<number>();
    for (let i = 0; i < 60; i += 1) {
      const pose = getWorldSpawnPoseForPlayer(`player-uuid-${i}-test`);
      uniqueRooms.add(pose.roomNumber);
      storeys.add(pose.storey);
    }
    // Distribution covers both Lantai 2 & Lantai 3 and many distinct rooms (not everyone in Room 03)
    expect(storeys.has(0)).toBe(true);
    expect(storeys.has(1)).toBe(true);
    expect(uniqueRooms.size).toBeGreaterThanOrEqual(15);

    // Deterministic for the same playerId
    const a1 = getWorldSpawnPoseForPlayer('player-alpha-123');
    const a2 = getWorldSpawnPoseForPlayer('player-alpha-123');
    expect(a1).toEqual(a2);

    // 22 simultaneous players with occupiedRoomNumbers tracking get 22 strictly distinct rooms
    const occupied = new Set<number>();
    for (let i = 0; i < 22; i += 1) {
      const pose = getWorldSpawnPoseForPlayer(`same-prefix-${i}`, occupied);
      expect(occupied.has(pose.roomNumber)).toBe(false);
      occupied.add(pose.roomNumber);
    }
    expect(occupied.size).toBe(22);

    // TPP camera stays below ceiling in sample rooms across North, South, and Front orientations on L2 & L3
    const collision: CameraCollisionContext = {
      location: 'LAB',
      playerInLabRoom: false,
      glassDoorOpen: false,
      courtyardWcDoorsOpen: [false, false, false, false],
      betuahFloor: 1,
      betuahInClub: false,
      betuahWcDoorOpen: false,
      betuahClubDoorOpen: false,
    };
    for (const roomNum of [1, 6, 10, 11, 14, 20, 22]) {
      const pose = WORLD_SPAWN_POSES.find((p) => p.roomNumber === roomNum)!;
      const anchor = new THREE.Vector3(pose.x, pose.y, pose.z);
      const floorY = pose.y - PLAYER_EYE_HEIGHT;
      const ctrl = new ThirdPersonCameraController();
      ctrl.snap(anchor, pose.yaw, pose.pitch, 'TPP', 3.0);
      let pos = anchor;
      for (let i = 0; i < 90; i += 1) {
        pos = ctrl.update({
          anchorPos: anchor,
          yaw: pose.yaw,
          pitch: pose.pitch,
          roll: 0,
          cameraMode: 'TPP',
          tppDistance: 3.0,
          tppHeight: 0.4,
          tppSmoothness: 1.0,
          dtSec: 0.016,
          collision,
        }).position;
      }
      expect(pos.y, `room ${roomNum} camera ceiling`).toBeLessThanOrEqual(
        floorY + KOST_NSP_PLAN.ceilingH - 0.18
      );
      expect(pos.y, `room ${roomNum} camera floor`).toBeGreaterThan(floorY + 0.2);
    }
  });
});
