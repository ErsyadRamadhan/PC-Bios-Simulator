import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { BETUAH_OPEN_SOURCE_MODELS, buildBetuahVenue } from './BetuahBuilder';
import { PLAYER_EYE_HEIGHT, GLASS_DOOR_BOUNDS } from './labLayout';
import {
  BETUAH_BOUNDS,
  BETUAH_ENTRANCE_BOUNDS,
  BETUAH_L1_ETALASE_SIDE,
  BETUAH_L1_KULKAS,
  BETUAH_L1_RIGHT_TABLE,
  BETUAH_L1_SQUARE_TABLES,
  BETUAH_L2_CENTER_TABLES,
  BETUAH_L2_DISHWASH_BOUNDS,
  BETUAH_L2_FLOOR_Y,
  BETUAH_L2_LEFT_TABLES,
  BETUAH_L2_RIGHT_TABLES,
  BETUAH_L2_WC_BOUNDS,
  BETUAH_STAIR_BOUNDS,
  getBetuahStairElevation,
  isNearBetuahEntrance,
  isNearLabExitDoor,
  resolveBetuahMovement,
} from './betuahLayout';

describe('betuahLayout', () => {
  it('triggers Lab exit portal near RearLeftGlassDoor and not at Lab center', () => {
    expect(isNearLabExitDoor(GLASS_DOOR_BOUNDS.x, GLASS_DOOR_BOUNDS.z - 0.5)).toBe(true);
    expect(isNearLabExitDoor(0, 0)).toBe(false);
  });

  it('triggers Betuah entrance portal only on Lantai 1 near entrance', () => {
    expect(isNearBetuahEntrance(BETUAH_ENTRANCE_BOUNDS.x, BETUAH_ENTRANCE_BOUNDS.z - 0.3, 1)).toBe(
      true
    );
    expect(isNearBetuahEntrance(BETUAH_ENTRANCE_BOUNDS.x, BETUAH_ENTRANCE_BOUNDS.z - 0.3, 2)).toBe(
      false
    );
    expect(isNearBetuahEntrance(BETUAH_ENTRANCE_BOUNDS.x, -2, 1)).toBe(false);
  });

  it('matches Image 1 Lantai 1 layout geometry (tables, yellow etalase, blue kulkas, stairs)', () => {
    expect(BETUAH_L1_SQUARE_TABLES).toHaveLength(4);
    expect(BETUAH_L1_RIGHT_TABLE.depth).toBeGreaterThan(BETUAH_L1_RIGHT_TABLE.width);
    expect(BETUAH_L1_KULKAS.x).toBeGreaterThan(BETUAH_L1_ETALASE_SIDE.x);
    expect(BETUAH_L1_KULKAS.x).toBeLessThan(BETUAH_STAIR_BOUNDS.topX);
  });

  it('matches Image 2 Lantai 2 table counts (3 left, 6 center, 3 right)', () => {
    expect(BETUAH_L2_LEFT_TABLES).toHaveLength(3);
    expect(BETUAH_L2_CENTER_TABLES).toHaveLength(6);
    expect(BETUAH_L2_RIGHT_TABLES).toHaveLength(3);
  });

  it('walks smoothly up Tangga Keatas from Lantai 1 to Lantai 2 and back down', () => {
    expect(getBetuahStairElevation(BETUAH_STAIR_BOUNDS.bottomX)).toBeCloseTo(0, 4);
    expect(getBetuahStairElevation(BETUAH_STAIR_BOUNDS.topX)).toBeCloseTo(BETUAH_L2_FLOOR_Y, 4);

    let x = BETUAH_STAIR_BOUNDS.bottomX + 0.1;
    let y = PLAYER_EYE_HEIGHT;
    const z = (BETUAH_STAIR_BOUNDS.minZ + BETUAH_STAIR_BOUNDS.maxZ) / 2;
    let floor: 1 | 2 = 1;

    for (let step = 0; step < 18; step++) {
      const moved = resolveBetuahMovement(x, y, z, -0.22, 0, false);
      x = moved.x;
      y = moved.y;
      floor = moved.floor;
    }

    expect(floor).toBe(2);
    expect(y).toBeCloseTo(PLAYER_EYE_HEIGHT + BETUAH_L2_FLOOR_Y, 2);

    // Step off top landing into L2 room
    const landedL2 = resolveBetuahMovement(41.0, y, -4.4, 0, 0.45, false);
    expect(landedL2.floor).toBe(2);
    expect(landedL2.y).toBeCloseTo(PLAYER_EYE_HEIGHT + BETUAH_L2_FLOOR_Y, 2);
  });

  it('allows walking into Tempat cuci piring and gates WC room by wcDoorOpen', () => {
    const l2Y = PLAYER_EYE_HEIGHT + BETUAH_L2_FLOOR_Y;
    const dishMidZ = (BETUAH_L2_DISHWASH_BOUNDS.doorMinZ + BETUAH_L2_DISHWASH_BOUNDS.doorMaxZ) / 2;
    const intoDishwash = resolveBetuahMovement(BETUAH_BOUNDS.minX + 0.35, l2Y, dishMidZ, -0.85, 0, false);
    expect(intoDishwash.x).toBeLessThan(BETUAH_BOUNDS.minX);

    const closedWc = resolveBetuahMovement(
      BETUAH_BOUNDS.minX + 0.4,
      l2Y,
      BETUAH_L2_WC_BOUNDS.doorCenterZ,
      -0.8,
      0,
      false
    );
    expect(closedWc.x).toBeGreaterThanOrEqual(BETUAH_BOUNDS.minX);

    const openWc = resolveBetuahMovement(
      BETUAH_BOUNDS.minX + 0.4,
      l2Y,
      BETUAH_L2_WC_BOUNDS.doorCenterZ,
      -0.8,
      0,
      true
    );
    expect(openWc.x).toBeLessThan(BETUAH_BOUNDS.minX);
  });

  it('places plastic bakso stools on L1 square tables, 1 cashier chair inside L1 counter, and stools on all L2 tables', () => {
    const scene = new THREE.Scene();
    const handle = buildBetuahVenue(scene);

    let l1StoolCount = 0;
    let l1CashierChairCount = 0;
    let l1CashierChairX = 0;
    let l2ChairCount = 0;

    handle.group.traverse((obj) => {
      if (obj.name === 'BetuahL1PlasticStool') l1StoolCount += 1;
      if (obj.name === 'BetuahL1CashierChair') {
        l1CashierChairCount += 1;
        l1CashierChairX = obj.position.x;
      }
      if (obj.name === 'BetuahL2Chair') l2ChairCount += 1;
    });

    expect(handle.group.getObjectByName('BetuahL1CashierCounter')).toBeDefined();
    expect(l1StoolCount).toBe(16);
    expect(l1CashierChairCount).toBe(1);
    expect(l1CashierChairX).toBeGreaterThan(BETUAH_L1_RIGHT_TABLE.x);
    expect(l2ChairCount).toBeGreaterThan(40);

    handle.dispose();
  });

  it('configures valid CC0 open-source GLB/GLTF paths under /models/betuah/', () => {
    const entries = Object.entries(BETUAH_OPEN_SOURCE_MODELS);
    expect(entries).toHaveLength(16);
    for (const [, modelUrl] of entries) {
      expect(modelUrl).toMatch(/^\/models\/betuah\/.+\.(glb|gltf)$/);
    }
  });
});
