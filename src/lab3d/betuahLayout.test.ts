import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { BETUAH_OPEN_SOURCE_MODELS, buildBetuahVenue } from './BetuahBuilder';
import { BETUAH_BACKDROP_TEXTURE_URL } from './betuahExterior';
import { BETUAH_TV_CHANNELS } from './betuahTvChannels';
import { useLabStore } from '../store/useLabStore';
import { PLAYER_EYE_HEIGHT, GLASS_DOOR_BOUNDS } from './labLayout';
import {
  BETUAH_BOUNDS,
  BETUAH_ENTRANCE_BOUNDS,
  BETUAH_L1_ETALASE_FRONT,
  BETUAH_L1_ETALASE_SIDE,
  BETUAH_L1_HEIGHT,
  BETUAH_L1_KERIPIK_RACK,
  BETUAH_L1_KULKAS,
  BETUAH_L1_RIGHT_TABLE,
  BETUAH_L1_SQUARE_TABLES,
  BETUAH_L2_BOUNDS,
  BETUAH_L2_CENTER_TABLES,
  BETUAH_L2_DISHWASH_BOUNDS,
  BETUAH_L2_FLOOR_Y,
  BETUAH_L2_LEFT_TABLES,
  BETUAH_L2_RIGHT_TABLES,
  BETUAH_L2_WC_BOUNDS,
  BETUAH_STAIR_BOUNDS,
  BETUAH_STAIR_LANDING_BOUNDS,
  BETUAH_STAIR_LOWER_BOUNDS,
  BETUAH_STAIR_MID_LANDING_BOUNDS,
  getBetuahLowerStairElevation,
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

  it('staggers Lantai 2 behind Lantai 1 instead of stacking directly in one box', () => {
    expect(BETUAH_L2_BOUNDS.maxZ).toBeLessThanOrEqual(BETUAH_BOUNDS.minZ);
    expect(BETUAH_L2_BOUNDS.minZ).toBeLessThan(BETUAH_L2_BOUNDS.maxZ);
    expect(BETUAH_L1_SQUARE_TABLES).toHaveLength(4);
    expect(BETUAH_L1_RIGHT_TABLE.depth).toBeGreaterThan(BETUAH_L1_RIGHT_TABLE.width);
    expect(BETUAH_L1_RIGHT_TABLE.depth).toBeLessThanOrEqual(1.8);
    expect(BETUAH_L1_RIGHT_TABLE.width).toBeLessThanOrEqual(0.85);
    expect(BETUAH_L1_RIGHT_TABLE.z).toBeGreaterThanOrEqual(4.2);
    expect(BETUAH_L1_ETALASE_FRONT.width).toBeGreaterThanOrEqual(5.2);
    expect(BETUAH_L1_ETALASE_SIDE.depth).toBeGreaterThanOrEqual(4.8);
    expect(BETUAH_L1_ETALASE_SIDE.x + BETUAH_L1_ETALASE_SIDE.width / 2).toBeLessThan(
      BETUAH_L1_KULKAS.x - BETUAH_L1_KULKAS.width / 2 - 0.8
    );
    expect(BETUAH_L1_KULKAS.x).toBeGreaterThan(BETUAH_L1_ETALASE_SIDE.x);
    expect(BETUAH_L1_KULKAS.x).toBeGreaterThan(BETUAH_STAIR_BOUNDS.topX);
    expect(BETUAH_L1_KULKAS.x).toBeLessThan(BETUAH_STAIR_BOUNDS.bottomX);
    expect(BETUAH_L1_KULKAS.z).toBeGreaterThan(BETUAH_STAIR_BOUNDS.maxZ);
    expect(BETUAH_L2_LEFT_TABLES).toHaveLength(3);
    expect(BETUAH_L2_CENTER_TABLES).toHaveLength(8);
    for (let i = 0; i < BETUAH_L2_CENTER_TABLES.length; i += 2) {
      const left = BETUAH_L2_CENTER_TABLES[i];
      const right = BETUAH_L2_CENTER_TABLES[i + 1];
      expect(left.z).toBe(right.z);
      const gap = right.x - right.width / 2 - (left.x + left.width / 2);
      expect(gap).toBeGreaterThanOrEqual(0);
      expect(gap).toBeLessThanOrEqual(0.01);
    }
    expect(BETUAH_L2_CENTER_TABLES[6].z).toBeLessThanOrEqual(-16.85);
    expect(BETUAH_L2_RIGHT_TABLES).toHaveLength(4);
    expect(BETUAH_L2_RIGHT_TABLES[0].x).toBeGreaterThanOrEqual(44.05);
    expect(BETUAH_L2_RIGHT_TABLES[3].id).toBe('l2-tbl-right-dishwash');
  });

  it('walks smoothly up L-shaped Tangga Keatas (North lower flight -> corner mid-landing -> West upper flight -> staggered L2)', () => {
    expect(getBetuahLowerStairElevation(BETUAH_STAIR_LOWER_BOUNDS.bottomZ)).toBeCloseTo(0, 4);
    expect(getBetuahLowerStairElevation(BETUAH_STAIR_LOWER_BOUNDS.topZ)).toBeCloseTo(
      BETUAH_STAIR_MID_LANDING_BOUNDS.elevationY,
      4
    );
    expect(getBetuahStairElevation(BETUAH_STAIR_BOUNDS.bottomX)).toBeCloseTo(
      BETUAH_STAIR_BOUNDS.startY,
      4
    );
    expect(getBetuahStairElevation(BETUAH_STAIR_BOUNDS.topX)).toBeCloseTo(BETUAH_L2_FLOOR_Y, 4);

    let x = 44.45;
    let y = PLAYER_EYE_HEIGHT;
    let z = -3.2;
    let floor: 1 | 2 = 1;

    // 1. Climb North (-Z) up the 3 lower steps onto the square corner mid-landing
    for (let step = 0; step < 10; step++) {
      const moved = resolveBetuahMovement(x, y, z, 0, -0.22, false);
      x = moved.x;
      y = moved.y;
      z = moved.z;
      floor = moved.floor;
    }
    expect(floor).toBe(1);
    expect(y).toBeCloseTo(PLAYER_EYE_HEIGHT + BETUAH_STAIR_MID_LANDING_BOUNDS.elevationY, 2);

    // 2. Turn 90 degrees left and climb West (-X) up the 11 angled upper steps onto top landing
    for (let step = 0; step < 22; step++) {
      const moved = resolveBetuahMovement(x, y, z, -0.2, 0, false);
      x = moved.x;
      y = moved.y;
      z = moved.z;
      floor = moved.floor;
    }

    expect(floor).toBe(2);
    expect(y).toBeCloseTo(PLAYER_EYE_HEIGHT + BETUAH_L2_FLOOR_Y, 2);

    // 3. Step north from top landing across z = -6.0 into staggered L2 hall
    for (let step = 0; step < 8; step++) {
      const moved = resolveBetuahMovement(x, y, z, 0, -0.25, false);
      x = moved.x;
      y = moved.y;
      z = moved.z;
      floor = moved.floor;
    }
    expect(floor).toBe(2);
    expect(z).toBeLessThan(BETUAH_L2_BOUNDS.maxZ);
    expect(y).toBeCloseTo(PLAYER_EYE_HEIGHT + BETUAH_L2_FLOOR_Y, 2);

    // 4. Traverse East from the stair arrival vestibule past Row 0 toward the Dishwash/WC aisle
    for (let step = 0; step < 12; step++) {
      const moved = resolveBetuahMovement(x, y, z, 0.25, 0, false);
      x = moved.x;
      y = moved.y;
      z = moved.z;
      floor = moved.floor;
    }
    expect(floor).toBe(2);
    expect(x).toBeGreaterThan(42.5);
  });

  it('allows walking east into Tempat cuci piring, the 1m WC corridor, and gates WC stall by wcDoorOpen', () => {
    const l2Y = PLAYER_EYE_HEIGHT + BETUAH_L2_FLOOR_Y;
    const dishMidZ = BETUAH_L2_DISHWASH_BOUNDS.doorMinZ + 0.8;
    const intoDishwash = resolveBetuahMovement(
      BETUAH_L2_BOUNDS.maxX - 0.35,
      l2Y,
      dishMidZ,
      0.85,
      0,
      false
    );
    expect(intoDishwash.x).toBeGreaterThan(BETUAH_L2_BOUNDS.maxX);

    // Closed WC still allows entering the ~1m recessed corridor up to doorX = 46.2
    const inCorridorClosed = resolveBetuahMovement(
      BETUAH_L2_BOUNDS.maxX - 0.3,
      l2Y,
      BETUAH_L2_WC_BOUNDS.doorCenterZ,
      0.8,
      0,
      false
    );
    expect(inCorridorClosed.x).toBeGreaterThan(BETUAH_L2_BOUNDS.maxX);
    expect(inCorridorClosed.x).toBeLessThanOrEqual(BETUAH_L2_WC_BOUNDS.doorX);

    const openWc = resolveBetuahMovement(
      BETUAH_L2_WC_BOUNDS.doorX - 0.45,
      l2Y,
      BETUAH_L2_WC_BOUNDS.doorCenterZ,
      0.85,
      0,
      true
    );
    expect(openWc.x).toBeGreaterThan(BETUAH_L2_WC_BOUNDS.doorX);
    expect(BETUAH_L2_WC_BOUNDS.maxX - BETUAH_L2_WC_BOUNDS.doorX).toBeGreaterThanOrEqual(3.8);
    expect(BETUAH_L2_WC_BOUNDS.maxZ - BETUAH_L2_WC_BOUNDS.minZ).toBeGreaterThanOrEqual(3.4);

    // Player can walk deeper East and South inside the enlarged WC room
    const deepWcEast = resolveBetuahMovement(48.3, l2Y, -7.2, 0.7, 0, true);
    expect(deepWcEast.x).toBeGreaterThan(48.8);
    const deepWcSouth = resolveBetuahMovement(46.9, l2Y, -6.2, 0, 0.55, true);
    expect(deepWcSouth.z).toBeGreaterThan(-6.0);
  });

  it('builds L1 stools, cashier counter, L2 stools, and photo-accurate L2 landmarks cleanly', () => {
    const scene = new THREE.Scene();
    const handle = buildBetuahVenue(scene);

    let l1StoolCount = 0;
    let l1CashierChairCount = 0;
    let l1CashierChairX = 0;
    let l2ChairCount = 0;
    let diningTableCount = 0;
    let rotatedTableCount = 0;
    let unrotatedTableCount = 0;
    let ceilingBulbCount = 0;

    handle.group.traverse((obj) => {
      if (obj.name === 'BetuahL1PlasticStool') l1StoolCount += 1;
      if (obj.name === 'BetuahL1CashierChair') {
        l1CashierChairCount += 1;
        l1CashierChairX = obj.position.x;
      }
      if (obj.name === 'BetuahL2Chair') l2ChairCount += 1;
      if (obj.name === 'BetuahCeilingBulb') ceilingBulbCount += 1;
      if (obj.name === 'BetuahDiningTable') {
        diningTableCount += 1;
        if (Math.abs(obj.rotation.y - Math.PI / 2) < 0.01) {
          rotatedTableCount += 1;
        } else if (Math.abs(obj.rotation.y) < 0.01) {
          unrotatedTableCount += 1;
        }
      }
    });

    expect(diningTableCount).toBe(19);
    expect(rotatedTableCount).toBe(3);
    expect(unrotatedTableCount).toBe(16);
    expect(ceilingBulbCount).toBe(15);

    const cashierCounter = handle.group.getObjectByName('BetuahL1CashierCounter');
    expect(cashierCounter).toBeDefined();
    expect(cashierCounter?.getObjectByName('BetuahCashierQrisStand')).toBeDefined();
    const keripikRack = handle.group.getObjectByName('BetuahL1KeripikRack');
    expect(keripikRack).toBeDefined();
    expect(keripikRack?.children.length).toBeGreaterThanOrEqual(25);
    const whiteGlassFridge = handle.group.getObjectByName('BetuahL1WhiteGlassFridge');
    expect(whiteGlassFridge).toBeDefined();
    expect(whiteGlassFridge?.children.length).toBeGreaterThanOrEqual(20);
    handle.group.updateMatrixWorld(true);
    if (keripikRack) {
      const rackBox = new THREE.Box3().setFromObject(keripikRack);
      expect(Math.abs(rackBox.max.x - BETUAH_BOUNDS.maxX)).toBeLessThan(0.08);
      expect(
        Math.abs(rackBox.min.z - (BETUAH_L1_KERIPIK_RACK.z - BETUAH_L1_KERIPIK_RACK.depth / 2))
      ).toBeLessThan(0.05);
      expect(rackBox.max.y).toBeLessThanOrEqual(1.65);
      expect(rackBox.max.y).toBeGreaterThanOrEqual(1.4);
      expect(rackBox.max.z).toBeLessThanOrEqual(BETUAH_L1_RIGHT_TABLE.z);
    }
    if (whiteGlassFridge) {
      const fridgeBox = new THREE.Box3().setFromObject(whiteGlassFridge);
      const fridgeCenterX = (fridgeBox.min.x + fridgeBox.max.x) / 2;
      const fridgeCenterZ = (fridgeBox.min.z + fridgeBox.max.z) / 2;
      expect(Math.abs(fridgeCenterX - BETUAH_L1_KULKAS.x)).toBeLessThan(0.1);
      expect(Math.abs(fridgeCenterZ - BETUAH_L1_KULKAS.z)).toBeLessThan(0.15);
      expect(fridgeBox.max.y - fridgeBox.min.y).toBeGreaterThanOrEqual(1.95);
    }
    const kitchenArea = handle.group.getObjectByName('BetuahL1KitchenArea');
    expect(kitchenArea).toBeDefined();
    if (kitchenArea) {
      const kitchenBox = new THREE.Box3().setFromObject(kitchenArea);
      expect(kitchenBox.max.x - kitchenBox.min.x).toBeGreaterThanOrEqual(3.8);
      expect(kitchenArea.getObjectByName('BetuahKitchenWok')).toBeDefined();
      expect(kitchenArea.getObjectByName('BetuahKitchenLpgCylinder')).toBeDefined();
      expect(kitchenArea.getObjectByName('BetuahKitchenCobek')).toBeDefined();
    }
    const kitchenCooks = handle.group.getObjectByName('BetuahL1KitchenCooks');
    const cook1Obj = handle.group.getObjectByName('BetuahKitchenCook1');
    const cook2Obj = handle.group.getObjectByName('BetuahKitchenCook2');
    expect(kitchenCooks).toBeDefined();
    expect(cook1Obj).toBeDefined();
    expect(cook2Obj).toBeDefined();
    if (cook1Obj && cook2Obj) {
      const c1Start = cook1Obj.position.clone();
      const c2Start = cook2Obj.position.clone();
      let c1MaxDist = 0;
      let c2MaxDist = 0;
      let minSeparation = Infinity;
      for (let step = 0; step < 20; step++) {
        handle.update({ wcDoorOpen: false, inBetuah: true }, 0.6);
        for (const c of [cook1Obj, cook2Obj]) {
          expect(c.position.x).toBeGreaterThanOrEqual(35.7);
          expect(c.position.x).toBeLessThanOrEqual(39.4);
          expect(c.position.z).toBeGreaterThanOrEqual(-5.05);
          expect(c.position.z).toBeLessThanOrEqual(-0.25);
        }
        c1MaxDist = Math.max(c1MaxDist, cook1Obj.position.distanceTo(c1Start));
        c2MaxDist = Math.max(c2MaxDist, cook2Obj.position.distanceTo(c2Start));
        minSeparation = Math.min(minSeparation, cook1Obj.position.distanceTo(cook2Obj.position));
      }
      expect(c1MaxDist).toBeGreaterThan(1.2);
      expect(c2MaxDist).toBeGreaterThan(1.2);
      expect(minSeparation).toBeGreaterThanOrEqual(1.0);
    }
    const etalase = handle.group.getObjectByName('BetuahL1EtalaseMakanan');
    expect(etalase).toBeDefined();
    if (etalase) {
      const etalaseBox = new THREE.Box3().setFromObject(etalase);
      expect(etalaseBox.max.y).toBeLessThanOrEqual(1.25);
      expect(etalaseBox.max.y).toBeGreaterThanOrEqual(0.96);
      let glassMeshCount = 0;
      let metalTrayCount = 0;
      etalase.traverse((obj) => {
        if (obj.name === 'BetuahEtalaseMetalTray') metalTrayCount += 1;
        if (obj instanceof THREE.Mesh) {
          const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
          for (const mat of mats) {
            if (mat instanceof THREE.MeshPhysicalMaterial && mat.transparent) {
              glassMeshCount += 1;
            }
          }
        }
      });
      expect(glassMeshCount).toBe(0);
      expect(metalTrayCount).toBe(13);
    }
    const hangingSachets = handle.group.getObjectByName('BetuahL1HangingSachets');
    expect(hangingSachets).toBeDefined();
    if (hangingSachets) {
      const sachetPouches = hangingSachets.getObjectByName('BetuahSachetPouches');
      expect(sachetPouches).toBeInstanceOf(THREE.InstancedMesh);
      if (sachetPouches instanceof THREE.InstancedMesh) {
        expect(sachetPouches.count).toBeGreaterThanOrEqual(200);
      }
      for (let b = 0; b < 8; b++) {
        expect(hangingSachets.getObjectByName(`BetuahSachetPrint_${b}`)).toBeDefined();
      }
      const sachetsBox = new THREE.Box3().setFromObject(hangingSachets);
      expect(sachetsBox.min.y).toBeGreaterThanOrEqual(1.55);
      expect(sachetsBox.max.y).toBeLessThanOrEqual(3.25);
    }
    const lShapedStairs = handle.group.getObjectByName('BetuahLShapedStaircase');
    expect(lShapedStairs).toBeDefined();
    expect(lShapedStairs?.children.length).toBeGreaterThanOrEqual(30);
    if (lShapedStairs) {
      const stairBox = new THREE.Box3().setFromObject(lShapedStairs);
      expect(stairBox.max.y).toBeLessThanOrEqual(BETUAH_L2_FLOOR_Y + 0.15);
    }
    const stairUnderWall = handle.group.getObjectByName('BetuahStairUnderWall');
    expect(stairUnderWall).toBeDefined();
    if (stairUnderWall) {
      const underWallBox = new THREE.Box3().setFromObject(stairUnderWall);
      expect(underWallBox.min.y).toBeLessThanOrEqual(0.01);
      expect(underWallBox.max.y).toBeGreaterThanOrEqual(3.15);
      expect(underWallBox.min.x).toBeLessThanOrEqual(BETUAH_STAIR_BOUNDS.topX + 0.05);
      expect(underWallBox.max.x).toBeGreaterThanOrEqual(BETUAH_STAIR_BOUNDS.bottomX - 0.05);
    }
    const l1Fan = handle.group.getObjectByName('BetuahL1CeilingFan');
    const l2Fan = handle.group.getObjectByName('BetuahL2CeilingFan');
    expect(l1Fan).toBeDefined();
    expect(l2Fan).toBeDefined();
    const l1Rotor = l1Fan?.getObjectByName('CeilingFanRotor');
    const l2Rotor = l2Fan?.getObjectByName('CeilingFanRotor');
    expect(l1Rotor).toBeDefined();
    expect(l2Rotor).toBeDefined();
    expect(l1Rotor?.position.x).toBe(0);
    expect(l1Rotor?.position.z).toBe(0);
    expect(l2Rotor?.position.x).toBe(0);
    expect(l2Rotor?.position.z).toBe(0);
    // Stationary canopy + downrod + collar remain outside the spinning rotor
    expect((l1Fan?.children.length ?? 0)).toBeGreaterThanOrEqual(4);
    expect((l2Fan?.children.length ?? 0)).toBeGreaterThanOrEqual(4);
    handle.update({ wcDoorOpen: false }, 0.5);
    expect(Math.abs(l1Rotor?.rotation.y ?? 0)).toBeGreaterThan(2);
    expect(Math.abs(l2Rotor?.rotation.y ?? 0)).toBeGreaterThan(2);
    expect(l1Fan?.rotation.y).toBe(0);
    expect(l2Fan?.rotation.y).toBe(0);
    expect(handle.group.getObjectByName('BetuahL2WallTv')).toBeDefined();
    expect(handle.group.getObjectByName('BetuahL2WallTvScreen')).toBeDefined();
    expect(handle.group.getObjectByName('BetuahL2WallTvLed')).toBeDefined();
    expect(handle.interactables.some((obj) => obj.userData?.part === 'BETUAH_TV')).toBe(true);
    expect(BETUAH_TV_CHANNELS.length).toBeGreaterThanOrEqual(4);
    for (const ch of BETUAH_TV_CHANNELS) {
      expect(ch.src).toMatch(/^\/videos\/tv\/.+\.mp4$/);
    }

    const labStore = useLabStore.getState();
    labStore.resetLabSession();
    expect(useLabStore.getState().betuahTvPoweredOn).toBe(false);
    labStore.toggleBetuahTvPower();
    expect(useLabStore.getState().betuahTvPoweredOn).toBe(true);
    labStore.nextBetuahTvChannel();
    expect(useLabStore.getState().betuahTvChannelIndex).toBe(1);
    for (let k = 0; k < BETUAH_TV_CHANNELS.length - 1; k++) {
      useLabStore.getState().nextBetuahTvChannel();
    }
    expect(useLabStore.getState().betuahTvChannelIndex).toBe(0);
    useLabStore.getState().prevBetuahTvChannel();
    expect(useLabStore.getState().betuahTvChannelIndex).toBe(BETUAH_TV_CHANNELS.length - 1);
    useLabStore.getState().setBetuahTvMuted(true);
    expect(useLabStore.getState().betuahTvMuted).toBe(true);
    handle.update(
      { wcDoorOpen: false, tvPoweredOn: true, tvChannelIndex: 1, inBetuah: true },
      0.016
    );
    labStore.resetLabSession();
    const centerPillar = handle.group.getObjectByName('BetuahL2CenterPillar');
    const centerPillarFan = handle.group.getObjectByName('BetuahL2CenterPillarFan');
    expect(centerPillar).toBeDefined();
    expect(centerPillarFan).toBeDefined();
    if (centerPillar && centerPillarFan) {
      const pillarBox = new THREE.Box3().setFromObject(centerPillar);
      const fanBox = new THREE.Box3().setFromObject(centerPillarFan);
      expect(pillarBox.min.z).toBeGreaterThanOrEqual(-9.3);
      expect(pillarBox.max.z).toBeLessThanOrEqual(-8.5);
      expect(fanBox.max.z).toBeLessThanOrEqual(-8.6);
    }
    expect(handle.group.getObjectByName('BetuahL2CurtainRoom')).toBeDefined();
    expect(handle.group.getObjectByName('BetuahL2RedCurtain')).toBeDefined();
    expect(handle.group.getObjectByName('BetuahL2ToiletPartition')).toBeDefined();
    const l2SouthLeftWall = handle.group.getObjectByName('BetuahL2SouthLeftWall');
    expect(l2SouthLeftWall).toBeDefined();
    if (l2SouthLeftWall) {
      const southLeftWallBox = new THREE.Box3().setFromObject(l2SouthLeftWall);
      expect(southLeftWallBox.max.x).toBeLessThanOrEqual(BETUAH_STAIR_LANDING_BOUNDS.minX + 0.01);
    }
    expect(handle.group.getObjectByName('BetuahL2StairwellEdgeTrim')).toBeDefined();
    expect(handle.group.getObjectByName('BetuahL2DishwashFridge')).toBeUndefined();
    expect(handle.group.getObjectByName('BetuahL2DishwashPeelingCounter')).toBeUndefined();
    const dishwashSink = handle.group.getObjectByName('BetuahL2DishwashSink');
    const prepTable = handle.group.getObjectByName('BetuahL2DishwashPrepTable');
    const wcNorthWall = handle.group.getObjectByName('BetuahL2WcNorthWall');
    expect(dishwashSink).toBeDefined();
    expect(prepTable).toBeDefined();
    expect(wcNorthWall).toBeDefined();
    if (dishwashSink) {
      const sinkBox = new THREE.Box3().setFromObject(dishwashSink);
      const sinkCenterZ = (sinkBox.min.z + sinkBox.max.z) / 2;
      expect(sinkCenterZ).toBeGreaterThan(-9.95);
      expect(sinkBox.min.x).toBeGreaterThanOrEqual(45.4);
    }
    if (prepTable) {
      expect(prepTable.children.length).toBeGreaterThanOrEqual(18);
      expect(prepTable.getObjectByName('BetuahPrepEggTray')).toBeDefined();
      const prepBox = new THREE.Box3().setFromObject(prepTable);
      expect(prepBox.max.x).toBeGreaterThanOrEqual(45.0);
    }
    const dishDividerWall = handle.group.getObjectByName('BetuahL2DishwashDividerWall');
    const wcCorridor = handle.group.getObjectByName('BetuahL2WcCorridor');
    const wcDoorPivot = handle.group.getObjectByName('BetuahWcDoorPivot');
    expect(dishDividerWall).toBeDefined();
    expect(wcCorridor).toBeDefined();
    expect(wcDoorPivot).toBeDefined();
    if (dishDividerWall) {
      const dividerBox = new THREE.Box3().setFromObject(dishDividerWall);
      expect(dividerBox.max.y - dividerBox.min.y).toBeLessThanOrEqual(1.4);
    }
    const wcDoorFrame = handle.group.getObjectByName('BetuahWcDoorFrame');
    const wcFloor = handle.group.getObjectByName('BetuahWcFloor');
    const wcToilet = handle.group.getObjectByName('BetuahWcToilet');
    const wcSink = handle.group.getObjectByName('BetuahWcSink');
    const wcBucket = handle.group.getObjectByName('BetuahWcBucketAndFaucet');
    const wcMirror = handle.group.getObjectByName('BetuahWcMirror');
    expect(wcDoorFrame).toBeDefined();
    expect(wcFloor).toBeDefined();
    expect(wcToilet).toBeDefined();
    expect(wcSink).toBeDefined();
    expect(wcBucket).toBeDefined();
    expect(wcMirror).toBeUndefined();
    if (wcToilet && wcSink) {
      const toiletBox = new THREE.Box3().setFromObject(wcToilet);
      const sinkBox = new THREE.Box3().setFromObject(wcSink);
      const toiletCenterX = (toiletBox.min.x + toiletBox.max.x) / 2;
      const sinkCenterX = (sinkBox.min.x + sinkBox.max.x) / 2;
      expect(Math.abs(sinkBox.max.z - toiletBox.max.z)).toBeLessThan(0.35);
      expect(sinkCenterX).toBeLessThan(toiletCenterX);
      expect(toiletCenterX - sinkCenterX).toBeLessThan(1.4);
    }
    if (wcBucket) {
      const bucketBox = new THREE.Box3().setFromObject(wcBucket);
      expect(bucketBox.max.x).toBeGreaterThanOrEqual(BETUAH_L2_WC_BOUNDS.maxX - 0.15);
    }
    if (wcDoorPivot) {
      expect(wcDoorPivot.position.x).toBeGreaterThanOrEqual(BETUAH_L2_WC_BOUNDS.doorX - 0.05);
    }
    const serviceDoor = handle.group.getObjectByName('BetuahL2ServiceDoor');
    expect(serviceDoor).toBeDefined();
    if (serviceDoor) {
      let whiteOrCreamMeshes = 0;
      serviceDoor.traverse((obj) => {
        if (obj instanceof THREE.Mesh && obj.material instanceof THREE.MeshStandardMaterial) {
          if (obj.material.color.getHex() === 0xf1f3f5 || obj.material.bumpScale === 0.012) {
            whiteOrCreamMeshes += 1;
          }
        }
      });
      expect(whiteOrCreamMeshes).toBe(0);
    }
    expect(handle.group.getObjectByName('BetuahL2BalconyRailing')).toBeDefined();
    expect(handle.group.getObjectByName('BetuahL2BambooBlind')).toBeDefined();

    const ceilingDamage = handle.group.getObjectByName('BetuahL2CeilingDamage');
    const exposedWiring = handle.group.getObjectByName('BetuahL2ExposedWiring');
    const l2Weathering = handle.group.getObjectByName('BetuahL2WeatheringDetails');
    const tableClutter = handle.group.getObjectByName('BetuahTableClutter');
    const l1Weathering = handle.group.getObjectByName('BetuahL1WeatheringDetails');
    expect(ceilingDamage).toBeDefined();
    expect(exposedWiring).toBeDefined();
    expect(l2Weathering).toBeDefined();
    expect(tableClutter).toBeDefined();
    expect(l1Weathering).toBeDefined();
    expect(ceilingDamage?.children.length).toBeGreaterThanOrEqual(6);
    expect(exposedWiring?.children.length).toBeGreaterThanOrEqual(6);
    expect(l1StoolCount).toBe(16);
    expect(l1CashierChairCount).toBe(1);
    expect(l1CashierChairX).toBeGreaterThan(BETUAH_L1_RIGHT_TABLE.x);
    expect(l2ChairCount).toBeGreaterThanOrEqual(66);

    // Realistic Warmindo Betuah 88 menu posters mounted on L1 East wall clear of fan and keripik rack
    const menuPostersGroup = handle.group.getObjectByName('BetuahL1MenuPosters');
    const mainMenuPoster = handle.group.getObjectByName('BetuahL1MenuPosterMain');
    const drinksMenuPoster = handle.group.getObjectByName('BetuahL1MenuPosterDrinks');
    expect(menuPostersGroup).toBeDefined();
    expect(mainMenuPoster).toBeDefined();
    expect(drinksMenuPoster).toBeDefined();
    if (mainMenuPoster && drinksMenuPoster) {
      const mainBox = new THREE.Box3().setFromObject(mainMenuPoster);
      const drinksBox = new THREE.Box3().setFromObject(drinksMenuPoster);
      for (const b of [mainBox, drinksBox]) {
        expect(b.max.x).toBeLessThanOrEqual(BETUAH_BOUNDS.maxX + 0.02);
        expect(b.min.x).toBeGreaterThanOrEqual(BETUAH_BOUNDS.maxX - 0.12);
        expect(b.min.y).toBeGreaterThanOrEqual(1.65);
        expect(b.max.y).toBeLessThanOrEqual(BETUAH_L1_HEIGHT - 0.1);
      }
      // East wall fan sits at z = 1.2; posters stay strictly separated on either side
      expect(mainBox.max.z).toBeLessThan(0.9);
      expect(drinksBox.min.z).toBeGreaterThan(1.5);
    }

    // Realistic outdoor motorcycle parking lot right outside full-open L1 South entrance
    const parkingGroup = handle.group.getObjectByName('BetuahL1MotorcycleParking');
    expect(parkingGroup).toBeDefined();
    expect(handle.group.getObjectByName('BetuahParkingCanopy')).toBeDefined();
    expect(handle.group.getObjectByName('BetuahParkingSign')).toBeDefined();
    expect(handle.group.getObjectByName('BetuahParkingAttendantStool')).toBeDefined();
    if (parkingGroup) {
      const motorcycles: THREE.Object3D[] = [];
      parkingGroup.traverse((obj) => {
        if (obj.name === 'BetuahParkedMotorcycle') {
          motorcycles.push(obj);
        }
      });
      expect(motorcycles.length).toBeGreaterThanOrEqual(12);
      for (const bike of motorcycles) {
        const bikeBox = new THREE.Box3().setFromObject(bike);
        expect(bikeBox.min.y).toBeGreaterThanOrEqual(-0.22);
        expect(bikeBox.min.y).toBeLessThanOrEqual(0.06);
        expect(bikeBox.min.z).toBeGreaterThanOrEqual(BETUAH_BOUNDS.maxZ + 0.3);
        // Sidewalk bikes must keep the central L1 entrance walkway clear
        if (bikeBox.min.z < 9.1) {
          const overlapsWalkway = bikeBox.max.x > 38.6 && bikeBox.min.x < 41.4;
          expect(overlapsWalkway).toBe(false);
        }
      }
    }

    handle.dispose();
    expect(scene.getObjectByName('RumahMakanBetuahGroup')).toBeUndefined();
  });

  it('configures valid CC0 open-source GLB/GLTF paths under /models/betuah/', () => {
    const entries = Object.entries(BETUAH_OPEN_SOURCE_MODELS);
    expect(entries).toHaveLength(22);
    for (const [, modelUrl] of entries) {
      expect(modelUrl).toMatch(/^\/models\/betuah\/.+\.(glb|gltf)$/);
    }
  });

  it('builds a dense grounded looping Bandung hillside exterior with zero floating houses', () => {
    expect(BETUAH_BACKDROP_TEXTURE_URL).toBe('/textures/betuah/bandung_backdrop.jpg');

    const scene = new THREE.Scene();
    const handle = buildBetuahVenue(scene);
    handle.group.updateMatrixWorld(true);

    const neighborhood = handle.group.getObjectByName('BetuahBandungNeighborhood');
    const terrain = handle.group.getObjectByName('BetuahHillsideTerrain');
    const houses = handle.group.getObjectByName('BetuahKampungHouses');
    const treesAndCables = handle.group.getObjectByName('BetuahKampungTreesAndCables');
    const skyPanorama = handle.group.getObjectByName('BetuahSkyPanorama');

    expect(neighborhood).toBeDefined();
    expect(terrain).toBeDefined();
    expect(houses).toBeDefined();
    expect(treesAndCables).toBeDefined();
    expect(skyPanorama).toBeDefined();
    const sunLight = handle.group.getObjectByName('BetuahDaytimeSunLight');
    const hemiLight = handle.group.getObjectByName('BetuahDaylightHemisphere');
    expect(sunLight).toBeInstanceOf(THREE.DirectionalLight);
    expect(hemiLight).toBeInstanceOf(THREE.HemisphereLight);
    if (sunLight instanceof THREE.DirectionalLight) {
      expect(sunLight.intensity).toBeGreaterThanOrEqual(0.8);
      expect(sunLight.intensity).toBeLessThanOrEqual(1.4);
    }
    if (hemiLight instanceof THREE.HemisphereLight) {
      expect(hemiLight.intensity).toBeGreaterThanOrEqual(0.55);
      expect(hemiLight.intensity).toBeLessThanOrEqual(1.0);
    }

    expect(houses?.children.length).toBeGreaterThanOrEqual(45);
    expect(treesAndCables?.children.length).toBeGreaterThanOrEqual(16);
    expect(skyPanorama?.children.length).toBeGreaterThanOrEqual(2);

    // Every exterior house & water tower must reach down solidly below y = -1.0 (zero floating)
    for (const child of houses?.children ?? []) {
      const box = new THREE.Box3().setFromObject(child);
      expect(box.min.y).toBeLessThanOrEqual(-1.0);
    }

    // No terrain/foundation skirt may reach up to y = 3.34 L2/Dishwash/WC floors (zero floor z-fighting!)
    for (const child of terrain?.children ?? []) {
      const box = new THREE.Box3().setFromObject(child);
      expect(box.max.y).toBeLessThanOrEqual(3.2);
    }

    // L2 concrete substructure must stay strictly behind L1 North wall (zero cream wall poking into L1!)
    const l2Substructure = handle.group.getObjectByName('BetuahL2ConcreteSubstructure');
    expect(l2Substructure).toBeDefined();
    if (l2Substructure) {
      const subBox = new THREE.Box3().setFromObject(l2Substructure);
      expect(subBox.max.z).toBeLessThanOrEqual(BETUAH_BOUNDS.minZ - 0.15);
      expect(subBox.max.y).toBeLessThanOrEqual(3.2);
    }

    // All L1 side/rear perimeter walls exist while South storefront stays full open (only ceiling fascia header)
    const l1North = handle.group.getObjectByName('BetuahL1NorthWall');
    const l1East = handle.group.getObjectByName('BetuahL1EastWall');
    const l1West = handle.group.getObjectByName('BetuahL1WestWall');
    const l1SouthLeft = handle.group.getObjectByName('BetuahL1SouthLeftWall');
    const l1SouthRight = handle.group.getObjectByName('BetuahL1SouthRightWall');
    const l1SouthHeader = handle.group.getObjectByName('BetuahL1SouthOpenHeader');
    expect(l1North).toBeDefined();
    expect(l1East).toBeDefined();
    expect(l1West).toBeDefined();
    expect(l1SouthLeft).toBeUndefined();
    expect(l1SouthRight).toBeUndefined();
    expect(l1SouthHeader).toBeDefined();
    if (l1North && l1SouthHeader) {
      const northBox = new THREE.Box3().setFromObject(l1North);
      const headerBox = new THREE.Box3().setFromObject(l1SouthHeader);
      expect(northBox.max.z).toBeLessThanOrEqual(BETUAH_BOUNDS.minZ + 0.001);
      expect(northBox.min.x).toBeLessThanOrEqual(BETUAH_BOUNDS.minX - 0.15);
      expect(northBox.max.x).toBeGreaterThanOrEqual(BETUAH_BOUNDS.maxX + 0.15);
      expect(headerBox.min.y).toBeGreaterThanOrEqual(BETUAH_L1_HEIGHT - 0.02);
      expect(headerBox.min.x).toBeLessThanOrEqual(BETUAH_BOUNDS.minX - 0.15);
      expect(headerBox.max.x).toBeGreaterThanOrEqual(BETUAH_BOUNDS.maxX + 0.15);
    }

    // Realistic Warmindo Betuah 88 menu posters mounted on L1 East wall clear of fan and keripik rack
    const menuPostersGroup = handle.group.getObjectByName('BetuahL1MenuPosters');
    const mainMenuPoster = handle.group.getObjectByName('BetuahL1MenuPosterMain');
    const drinksMenuPoster = handle.group.getObjectByName('BetuahL1MenuPosterDrinks');
    expect(menuPostersGroup).toBeDefined();
    expect(mainMenuPoster).toBeDefined();
    expect(drinksMenuPoster).toBeDefined();
    if (mainMenuPoster && drinksMenuPoster) {
      const mainBox = new THREE.Box3().setFromObject(mainMenuPoster);
      const drinksBox = new THREE.Box3().setFromObject(drinksMenuPoster);
      for (const b of [mainBox, drinksBox]) {
        expect(b.max.x).toBeLessThanOrEqual(BETUAH_BOUNDS.maxX + 0.02);
        expect(b.min.x).toBeGreaterThanOrEqual(BETUAH_BOUNDS.maxX - 0.12);
        expect(b.min.y).toBeGreaterThanOrEqual(1.65);
        expect(b.max.y).toBeLessThanOrEqual(BETUAH_L1_HEIGHT - 0.1);
      }
      // East wall fan sits at z = 1.2; posters stay strictly separated on either side
      expect(mainBox.max.z).toBeLessThan(0.9);
      expect(drinksBox.min.z).toBeGreaterThan(1.5);
    }

    // Realistic outdoor motorcycle parking lot right outside full-open L1 South entrance
    const parkingGroup = handle.group.getObjectByName('BetuahL1MotorcycleParking');
    expect(parkingGroup).toBeDefined();
    expect(handle.group.getObjectByName('BetuahParkingCanopy')).toBeDefined();
    expect(handle.group.getObjectByName('BetuahParkingSign')).toBeDefined();
    expect(handle.group.getObjectByName('BetuahParkingAttendantStool')).toBeDefined();
    if (parkingGroup) {
      const motorcycles: THREE.Object3D[] = [];
      parkingGroup.traverse((obj) => {
        if (obj.name === 'BetuahParkedMotorcycle') {
          motorcycles.push(obj);
        }
      });
      expect(motorcycles.length).toBeGreaterThanOrEqual(12);
      for (const bike of motorcycles) {
        const bikeBox = new THREE.Box3().setFromObject(bike);
        expect(bikeBox.min.y).toBeGreaterThanOrEqual(-0.22);
        expect(bikeBox.min.y).toBeLessThanOrEqual(0.06);
        expect(bikeBox.min.z).toBeGreaterThanOrEqual(BETUAH_BOUNDS.maxZ + 0.3);
        // Sidewalk bikes must keep the central L1 entrance walkway clear
        if (bikeBox.min.z < 9.1) {
          const overlapsWalkway = bikeBox.max.x > 38.6 && bikeBox.min.x < 41.4;
          expect(overlapsWalkway).toBe(false);
        }
      }
    }

    handle.dispose();
    expect(scene.getObjectByName('RumahMakanBetuahGroup')).toBeUndefined();
  });
});
