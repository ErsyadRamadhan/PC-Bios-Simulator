import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { WORKSTATION_IDS } from '../store/workstationRegistry';
import { buildAcerMonitorInstance, createAcerMonitorResources } from './AcerMonitorModel';
import { createSharedLabTextures } from './proceduralTextures';
import { buildLabRoom } from './RoomBuilder';
import {
  AISLE_X,
  LAB_COLLIDERS,
  PLAYER_RADIUS,
  SPAWN_POSE,
  WORKSTATION_SLOTS,
  getWorkstationSlot,
  resolvePlayerMovement,
} from './labLayout';

describe('3D Computer Laboratory Layout, Collision & Acer Monitor Model', () => {
  it('builds a physical Acer monitor with separate screen, bezel, stand, base, rear housing, and ACER logo mesh', () => {
    const res = createAcerMonitorResources();
    const dummyTex = new THREE.Texture();
    const mon = buildAcerMonitorInstance(res, dummyTex);

    expect(mon.monitorGroup.getObjectByName('AcerMonitorScreen')).toBe(mon.screenMesh);
    expect(mon.monitorGroup.getObjectByName('AcerMonitorBezel')).toBeDefined();
    expect(mon.monitorGroup.getObjectByName('AcerMonitorStandNeck')).toBeDefined();
    expect(mon.monitorGroup.getObjectByName('AcerMonitorBase')).toBeDefined();
    expect(mon.monitorGroup.getObjectByName('AcerMonitorRearHousing')).toBeDefined();
    expect(mon.bezelLogoMesh.name).toBe('AcerBezelLogo');
    expect(mon.bezelLogoMesh.userData.brand).toBe('ACER');

    mon.dispose();
    dummyTex.dispose();
    res.dispose();
  });
  it('places 16 distinct workstations in a 4x4 grid with valid spawn clearance', () => {
    expect(WORKSTATION_SLOTS).toHaveLength(16);

    const coords = new Set(WORKSTATION_SLOTS.map((s) => `${s.row},${s.col}`));
    expect(coords.size).toBe(16);

    // Spawn point does not intersect any collider
    const resolved = resolvePlayerMovement(
      SPAWN_POSE.x,
      SPAWN_POSE.z,
      SPAWN_POSE.x,
      SPAWN_POSE.z,
      PLAYER_RADIUS,
      LAB_COLLIDERS
    );
    expect(resolved).toEqual({ x: SPAWN_POSE.x, z: SPAWN_POSE.z });
  });

  it('blocks outer left/right wall corners and rear-right server/cabinet while allowing all 3 wider inner aisles', () => {
    // Try walking straight through south wall
    const southPush = resolvePlayerMovement(0, 6.6, 0, 7.7);
    expect(southPush.z).toBeLessThanOrEqual(7.0);

    // Try walking into PC-01 desk center directly
    const pc1 = getWorkstationSlot('PC-01');
    const outsideDesk = { x: pc1.x, z: pc1.z - 0.9 };
    const deskPush = resolvePlayerMovement(outsideDesk.x, outsideDesk.z, pc1.x, pc1.z);
    expect(deskPush.z).toBe(outsideDesk.z);

    // Outer left (-4.8) and outer right (+4.8) walls have NO side walking space beside desks
    const leftEdgeBlocked = resolvePlayerMovement(-4.8, pc1.z - 0.9, -4.8, pc1.z);
    expect(leftEdgeBlocked.z).toBe(pc1.z - 0.9);
    const rightEdgeBlocked = resolvePlayerMovement(4.8, pc1.z - 0.9, 4.8, pc1.z);
    expect(rightEdgeBlocked.z).toBe(pc1.z - 0.9);

    // Rear-right server rack and wooden cabinet block walking into them
    const serverPush = resolvePlayerMovement(4.65, 6.0, 4.65, 6.8);
    expect(serverPush.z).toBe(6.0);
    const cabinetPush = resolvePlayerMovement(3.4, 6.0, 3.4, 6.9);
    expect(cabinetPush.z).toBe(6.0);

    // Front-right lecturer desk (meja dosen) blocks walking into it
    const lecturerPush = resolvePlayerMovement(3.65, -5.2, 3.65, -6.0);
    expect(lecturerPush.z).toBe(-5.2);

    // All 3 wider inner walkways (between Col0-Col1, Col1-Col2, Col2-Col3) are walkable end-to-end
    expect(AISLE_X).toHaveLength(3);
    for (const ax of AISLE_X) {
      const walk = resolvePlayerMovement(ax, 5.6, ax, -5.2);
      expect(walk).toEqual({ x: ax, z: -5.2 });
    }
  });

  it('animates the 3D analog wall clock hands clockwise in real time', () => {
    const scene = new THREE.Scene();
    const textures = createSharedLabTextures(WORKSTATION_IDS);
    const room = buildLabRoom(scene, textures);

    const clockGroup = room.group.getObjectByName('RealtimeWallClock');
    expect(clockGroup).toBeDefined();

    const hourPivot = clockGroup?.getObjectByName('ClockHourPivot');
    const minutePivot = clockGroup?.getObjectByName('ClockMinutePivot');
    const secondPivot = clockGroup?.getObjectByName('ClockSecondPivot');
    expect(hourPivot).toBeDefined();
    expect(minutePivot).toBeDefined();
    expect(secondPivot).toBeDefined();

    // Test exact 03:00:15.500 -> second hand at 3 o'clock (-PI/2), minute hand at 15.5s, hour hand at 3h15.5s
    room.updateRealtimeClock(new Date(2026, 10, 26, 3, 0, 15, 500));

    expect(secondPivot!.rotation.z).toBeCloseTo(-Math.PI / 2, 4);
    expect(minutePivot!.rotation.z).toBeCloseTo(-(15.5 / 3600) * Math.PI * 2, 4);
    expect(hourPivot!.rotation.z).toBeCloseTo(-((3 + 15.5 / 3600) / 12) * Math.PI * 2, 4);

    room.dispose();
    textures.dispose();
  });
});
