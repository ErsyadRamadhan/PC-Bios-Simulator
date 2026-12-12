import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import {
  BETUAH_OPEN_SOURCE_MODELS,
  BETUAH_TABLE_EXTRAJOSS_URL,
  buildBetuahVenue,
} from './BetuahBuilder';
import { BetuahClubAudioEngine } from './betuahClubAudio';
import { BETUAH_BACKDROP_TEXTURE_URL, BETUAH_EXTERIOR_TREE_MODELS } from './betuahExterior';
import { BETUAH_TV_CHANNELS } from './betuahTvChannels';
import { useLabStore } from '../store/useLabStore';
import { PLAYER_EYE_HEIGHT, PLAYER_RADIUS, GLASS_DOOR_BOUNDS, POS_SATPAM_PORTAL_POSE } from './labLayout';
import {
  BETUAH_BOUNDS,
  BETUAH_CLUB_BOUNDS,
  BETUAH_CLUB_DOOR_BOUNDS,
  BETUAH_CLUB_MID_LANDING_BOUNDS,
  BETUAH_CLUB_STAGE_BOUNDS,
  BETUAH_CLUB_STAIR_LOWER_BOUNDS,
  BETUAH_CLUB_STAIR_UPPER_BOUNDS,
  BETUAH_CLUB_VESTIBULE_BOUNDS,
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
  getBetuahClubAudioLevel,
  getBetuahLowerStairElevation,
  getBetuahStairElevation,
  isBetuahClubKeyHolder,
  isInsideLabPortalThreshold,
  isInsideSeamlessBetuahZone,
  isNearBetuahEntrance,
  isNearLabExitDoor,
  resolveBetuahMovement,
  betuahToWorld,
} from './betuahLayout';

describe('betuahLayout', () => {
  it('triggers Lab exit portal beside Pos Satpam and not at Lab center or Lab doorway', () => {
    expect(isNearLabExitDoor(POS_SATPAM_PORTAL_POSE.x, POS_SATPAM_PORTAL_POSE.triggerZ - 0.8)).toBe(
      true
    );
    expect(isNearLabExitDoor(GLASS_DOOR_BOUNDS.x, GLASS_DOOR_BOUNDS.z)).toBe(false);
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
    // Stepping out of the Lab glass door enters the campus courtyard instead of auto-teleporting
    expect(isInsideLabPortalThreshold(GLASS_DOOR_BOUNDS.x, GLASS_DOOR_BOUNDS.z + 0.1, true)).toBe(
      false
    );
    expect(isInsideLabPortalThreshold(POS_SATPAM_PORTAL_POSE.x, POS_SATPAM_PORTAL_POSE.z - 2.0, true)).toBe(
      false
    );
    // Stepping into the relocated Pos Satpam portal archway triggers teleport to Betuah
    expect(isInsideLabPortalThreshold(POS_SATPAM_PORTAL_POSE.x, POS_SATPAM_PORTAL_POSE.z, false)).toBe(
      true
    );
  });

  it('staggers Lantai 2 behind Lantai 1 instead of stacking directly in one box', () => {
    expect(BETUAH_L2_BOUNDS.maxZ).toBeLessThanOrEqual(BETUAH_BOUNDS.minZ);
    expect(BETUAH_L2_BOUNDS.minZ).toBeLessThan(BETUAH_L2_BOUNDS.maxZ);
    expect(BETUAH_L1_SQUARE_TABLES).toHaveLength(6);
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

    expect(diningTableCount).toBe(21);
    expect(rotatedTableCount).toBe(3);
    expect(unrotatedTableCount).toBe(18);
    expect(ceilingBulbCount).toBe(12);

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
    expect(handle.group.getObjectByName('BetuahL2CurtainRoomWestWall')).toBeDefined();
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
    const wcSouthWall = handle.group.getObjectByName('BetuahWcSouthWall');
    const wcInteriorNorthWall = handle.group.getObjectByName('BetuahWcInteriorNorthWall');
    const wcToilet = handle.group.getObjectByName('BetuahWcToilet');
    const wcSink = handle.group.getObjectByName('BetuahWcSink');
    const wcBucket = handle.group.getObjectByName('BetuahWcBucketAndFaucet');
    const wcMirror = handle.group.getObjectByName('BetuahWcMirror');
    expect(wcDoorFrame).toBeDefined();
    expect(wcFloor).toBeDefined();
    expect(wcSouthWall).toBeDefined();
    expect(wcInteriorNorthWall).toBeDefined();
    // WC South/North walls & main floor slab must start strictly outside L2 East wall (x >= 45.35) so zero white bleed into stairwell
    if (wcSouthWall && wcInteriorNorthWall && wcFloor) {
      expect(new THREE.Box3().setFromObject(wcSouthWall).min.x).toBeGreaterThanOrEqual(
        BETUAH_L2_BOUNDS.maxX + 0.14
      );
      expect(new THREE.Box3().setFromObject(wcInteriorNorthWall).min.x).toBeGreaterThanOrEqual(
        BETUAH_L2_BOUNDS.maxX + 0.14
      );
      expect(new THREE.Box3().setFromObject(wcFloor).min.x).toBeGreaterThanOrEqual(
        BETUAH_L2_BOUNDS.maxX + 0.14
      );
    }
    if (wcInteriorNorthWall instanceof THREE.Mesh && wcInteriorNorthWall.material instanceof THREE.MeshStandardMaterial) {
      expect(wcInteriorNorthWall.material.bumpScale).toBeCloseTo(0.012, 3);
    }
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
    expect(l1StoolCount).toBe(24);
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
      expect(motorcycles.length).toBeGreaterThanOrEqual(8);
      for (const bike of motorcycles) {
        const bikeBox = new THREE.Box3().setFromObject(bike);
        // All parked motorcycles stay strictly on the conblock apron (y = 0, never onto Jl. Dipati Ukur asphalt!)
        expect(bikeBox.min.y).toBeGreaterThanOrEqual(-0.04);
        expect(bikeBox.min.y).toBeLessThanOrEqual(0.06);
        expect(bikeBox.min.z).toBeGreaterThanOrEqual(BETUAH_BOUNDS.maxZ + 0.3);
        expect(bikeBox.max.z).toBeLessThan(9.05);
        // Motorcycles park nose-in facing Betuah L1 (-Z)
        expect(Math.cos(bike.rotation.y)).toBeLessThan(0);
        // Sidewalk bikes must keep the central L1 entrance walkway clear
        const overlapsWalkway = bikeBox.max.x > 38.6 && bikeBox.min.x < 41.4;
        expect(overlapsWalkway).toBe(false);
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
    const treeEntries = Object.entries(BETUAH_EXTERIOR_TREE_MODELS);
    expect(treeEntries).toHaveLength(4);
    for (const [, treeUrl] of treeEntries) {
      expect(treeUrl).toMatch(/^\/models\/betuah\/.+\.glb$/);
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
      expect(motorcycles.length).toBeGreaterThanOrEqual(8);
      for (const bike of motorcycles) {
        const bikeBox = new THREE.Box3().setFromObject(bike);
        // All parked motorcycles stay strictly on the conblock apron (y = 0, never onto Jl. Dipati Ukur asphalt!)
        expect(bikeBox.min.y).toBeGreaterThanOrEqual(-0.04);
        expect(bikeBox.min.y).toBeLessThanOrEqual(0.06);
        expect(bikeBox.min.z).toBeGreaterThanOrEqual(BETUAH_BOUNDS.maxZ + 0.3);
        expect(bikeBox.max.z).toBeLessThan(9.05);
        // Motorcycles park nose-in facing Betuah L1 (-Z)
        expect(Math.cos(bike.rotation.y)).toBeLessThan(0);
        // Sidewalk bikes must keep the central L1 entrance walkway clear
        const overlapsWalkway = bikeBox.max.x > 38.6 && bikeBox.min.x < 41.4;
        expect(overlapsWalkway).toBe(false);
      }
    }

    handle.dispose();
    expect(scene.getObjectByName('RumahMakanBetuahGroup')).toBeUndefined();
  });

  it('registers sittable BETUAH_CHAIR hitboxes on L1/L2 stools and supports sit/stand store transitions', () => {
    const scene = new THREE.Scene();
    const handle = buildBetuahVenue(scene);

    const chairHitboxes = handle.interactables.filter((obj) => obj.userData?.part === 'BETUAH_CHAIR');
    // 24 L1 dining + 1 cashier + 1 outdoor parking + >=66 L2 chairs (excluding 3 stacked spare stools)
    expect(chairHitboxes.length).toBeGreaterThanOrEqual(92);

    let l1ChairHits = 0;
    let l2ChairHits = 0;
    for (const hitbox of chairHitboxes) {
      expect(hitbox.parent?.name).not.toBe('BetuahL2StackedStool');
      const pose = hitbox.userData?.seatPose as
        | { x: number; y: number; z: number; yaw: number; floor: 1 | 2 }
        | undefined;
      expect(pose).toBeDefined();
      if (!pose) continue;
      expect(Number.isFinite(pose.yaw)).toBe(true);
      if (pose.floor === 1) {
        l1ChairHits += 1;
        expect(pose.y).toBeCloseTo(1.18, 2);
      } else {
        l2ChairHits += 1;
        expect(pose.y).toBeCloseTo(BETUAH_L2_FLOOR_Y + 1.18, 2);
      }
    }
    expect(l1ChairHits).toBe(26);
    expect(l2ChairHits).toBeGreaterThanOrEqual(66);

    const samplePose = chairHitboxes[0].userData.seatPose as {
      x: number;
      y: number;
      z: number;
      yaw: number;
      floor: 1 | 2;
    };
    const store = useLabStore.getState();
    store.teleportToLocation('BETUAH');
    store.sitAtBetuahChair(samplePose);
    expect(useLabStore.getState().interactionMode).toBe('TRANSITIONING');
    expect(useLabStore.getState().betuahSeatPose).toEqual(samplePose);
    store.finishTransitionToBetuahSeat();
    expect(useLabStore.getState().interactionMode).toBe('BETUAH_SEAT');
    store.leaveBetuahSeat();
    expect(useLabStore.getState().interactionMode).toBe('TRANSITIONING');
    expect(useLabStore.getState().betuahSeatPose).toBeNull();
    store.finishTransitionToRoaming();
    expect(useLabStore.getState().interactionMode).toBe('ROAMING');

    handle.dispose();
  });

  it('aligns a compact 5-PointLight floor pool dead-center onto active floor ceiling bulbs with zero offset', () => {
    const scene = new THREE.Scene();
    const handle = buildBetuahVenue(scene);

    const pointLights: THREE.PointLight[] = [];
    const bulbs: THREE.Object3D[] = [];
    handle.group.traverse((obj) => {
      if (obj instanceof THREE.PointLight) pointLights.push(obj);
      if (obj.name === 'BetuahCeilingBulb') bulbs.push(obj);
    });

    // Capped at 5 active PointLights (not 10+) for smooth GPU fragment performance
    expect(pointLights).toHaveLength(5);

    const assertEveryLightMatchesBulb = (expectedMinY: number) => {
      for (const pt of pointLights) {
        expect(pt.position.y).toBeGreaterThanOrEqual(expectedMinY);
        const match = bulbs.some(
          (b) =>
            Math.abs(b.position.x - pt.position.x) < 0.01 &&
            Math.abs(b.position.z - pt.position.z) < 0.01 &&
            Math.abs(b.position.y - pt.position.y) <= 0.25
        );
        expect(match).toBe(true);
      }
    };

    // Floor 1 lights match L1 bulbs directly
    assertEveryLightMatchesBulb(2.8);

    // Switching to Floor 2 snaps the same 5 PointLights directly onto L2/Annex/WC bulbs
    handle.update({ wcDoorOpen: false, inBetuah: true, floor: 2 }, 0.016);
    assertEveryLightMatchesBulb(BETUAH_L2_FLOOR_Y + 2.6);

    // Standing on the upper club stairs (still in sightline of open L2 doorway) keeps L2 bright & lit
    handle.update(
      {
        wcDoorOpen: false,
        clubDoorOpen: true,
        clubProximity: 0.45,
        inClub: false,
        inBetuah: true,
        floor: 2,
      },
      0.016
    );
    assertEveryLightMatchesBulb(BETUAH_L2_FLOOR_Y + 2.6);
    const sunUpper = handle.group.getObjectByName('BetuahDaytimeSunLight') as THREE.DirectionalLight;
    const hemiUpper = handle.group.getObjectByName('BetuahDaylightHemisphere') as THREE.HemisphereLight;
    expect(sunUpper.intensity).toBeGreaterThanOrEqual(1.1);
    expect(hemiUpper.intensity).toBeGreaterThanOrEqual(0.9);

    // Entering the underground club repurposes the same 5 PointLights into neon club fixtures & dims daylight
    handle.update(
      {
        wcDoorOpen: false,
        clubDoorOpen: true,
        clubProximity: 1.0,
        inClub: true,
        inBetuah: true,
        floor: 1,
      },
      0.016
    );
    expect(pointLights).toHaveLength(5);
    for (const pt of pointLights) {
      expect(pt.position.y).toBeLessThan(BETUAH_L2_FLOOR_Y);
    }
    const sun = handle.group.getObjectByName('BetuahDaytimeSunLight') as THREE.DirectionalLight;
    const hemi = handle.group.getObjectByName('BetuahDaylightHemisphere') as THREE.HemisphereLight;
    expect(sun.intensity).toBeLessThan(0.1);
    expect(hemi.intensity).toBeLessThan(0.15);

    handle.dispose();
  });

  it('never teleports across floors when a step overshoots a stair-shaft wall (any frame step up to 0.3m)', () => {
    const landingEyeY = PLAYER_EYE_HEIGHT + BETUAH_CLUB_MID_LANDING_BOUNDS.elevationY;
    for (const step of [0.05, 0.12, 0.18, 0.25, 0.3]) {
      // Stand on the club corner mid-landing and keep pushing into its East wall, North wall and the NE corner
      for (const [dx, dz] of [
        [step, 0],
        [0, -step],
        [step, -step],
      ]) {
        let x = 45.9;
        let y = landingEyeY;
        let z = -16.25;
        for (let i = 0; i < 40; i += 1) {
          const m = resolveBetuahMovement(x, y, z, dx, dz, false, undefined, true);
          x = m.x;
          y = m.y;
          z = m.z;
        }
        expect(y).toBeCloseTo(landingEyeY, 3);
        expect(x).toBeLessThanOrEqual(BETUAH_CLUB_MID_LANDING_BOUNDS.maxX);
        expect(z).toBeGreaterThanOrEqual(BETUAH_CLUB_MID_LANDING_BOUNDS.minZ);
      }
    }

    // Seeded random walk through L2 -> club shaft -> club floor: every single step stays continuous
    let seed = 20261210;
    const rand = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };
    let x = 44.95;
    let y = PLAYER_EYE_HEIGHT + BETUAH_L2_FLOOR_Y;
    let z: number = BETUAH_CLUB_DOOR_BOUNDS.centerZ;
    let heading = 0;
    for (let i = 0; i < 6000; i += 1) {
      if (i % 9 === 0) heading = rand() * Math.PI * 2;
      const step = 0.04 + rand() * 0.26;
      const dx = Math.cos(heading) * step;
      const dz = Math.sin(heading) * step;
      const m = resolveBetuahMovement(x, y, z, dx, dz, true, undefined, true);
      expect(Math.hypot(m.x - x, m.z - z)).toBeLessThanOrEqual(step + 0.75);
      expect(Math.abs(m.y - y)).toBeLessThanOrEqual(0.6 + step * 1.2);
      x = m.x;
      y = m.y;
      z = m.z;
    }
  });

  it('grants exclusive VIP club door key privilege to username Ersyad (case-insensitive)', () => {
    expect(isBetuahClubKeyHolder('Ersyad')).toBe(true);
    expect(isBetuahClubKeyHolder('ersyad')).toBe(true);
    expect(isBetuahClubKeyHolder('  ERSYAD  ')).toBe(true);
    expect(isBetuahClubKeyHolder('Budi')).toBe(false);
    expect(isBetuahClubKeyHolder('Ersyad2')).toBe(false);
    expect(isBetuahClubKeyHolder('')).toBe(false);
    expect(isBetuahClubKeyHolder(null)).toBe(false);
    expect(isBetuahClubKeyHolder(undefined)).toBe(false);
  });

  it('blocks secret club door when closed and allows continuous L2 -> dark stairs -> underground club -> L2 traversal when open', () => {
    const startY = PLAYER_EYE_HEIGHT + BETUAH_L2_FLOOR_Y;

    // 1. Closed club door prevents crossing x = 45.2 into dark vestibule
    const blocked = resolveBetuahMovement(
      44.95,
      startY,
      BETUAH_CLUB_DOOR_BOUNDS.centerZ,
      0.5,
      0,
      false,
      undefined,
      false
    );
    expect(blocked.x).toBeLessThan(45.15);
    expect(blocked.inClub).toBe(false);

    // 2. Open club door lets player walk East into dark vestibule -> North down upper stairs -> mid-landing -> West down lower stairs -> Club floor
    let x = 44.95;
    let y = startY;
    let z: number = BETUAH_CLUB_DOOR_BOUNDS.centerZ;
    let inClub = false;

    // Step East into dark vestibule
    for (let i = 0; i < 6; i++) {
      const m = resolveBetuahMovement(x, y, z, 0.18, 0, false, undefined, true);
      x = m.x;
      y = m.y;
      z = m.z;
      inClub = Boolean(m.inClub);
    }
    expect(x).toBeGreaterThan(45.5);
    expect(y).toBeCloseTo(startY, 2);

    // Walk North (-Z) down upper flight to corner mid-landing (y = 1.67 + eye)
    for (let i = 0; i < 20; i++) {
      const m = resolveBetuahMovement(x, y, z, 0, -0.18, false, undefined, true);
      x = m.x;
      y = m.y;
      z = m.z;
      inClub = Boolean(m.inClub);
    }
    expect(z).toBeLessThanOrEqual(BETUAH_CLUB_MID_LANDING_BOUNDS.maxZ);
    expect(y).toBeCloseTo(PLAYER_EYE_HEIGHT + BETUAH_CLUB_MID_LANDING_BOUNDS.elevationY, 2);
    expect(inClub).toBe(false);

    // Turn West (-X) and descend lower flight onto Underground Club main floor (y = PLAYER_EYE_HEIGHT)
    for (let i = 0; i < 22; i++) {
      const m = resolveBetuahMovement(x, y, z, -0.18, 0, false, undefined, true);
      x = m.x;
      y = m.y;
      z = m.z;
      inClub = Boolean(m.inClub);
    }
    expect(x).toBeLessThan(43.0);
    expect(y).toBeCloseTo(PLAYER_EYE_HEIGHT, 2);
    expect(inClub).toBe(true);

    // Walk South into center dancefloor inside club bounds
    for (let i = 0; i < 20; i++) {
      const m = resolveBetuahMovement(x, y, z, 0, 0.2, false, undefined, true);
      x = m.x;
      y = m.y;
      z = m.z;
    }
    expect(z).toBeGreaterThan(-13.5);
    expect(z).toBeLessThanOrEqual(BETUAH_CLUB_BOUNDS.maxZ);
    expect(y).toBeCloseTo(PLAYER_EYE_HEIGHT, 2);

    // Walk back North to lower stair entry (z ~ -16.2), climb East up lower flight -> mid-landing -> South up upper flight -> West back to L2
    for (let i = 0; i < 22; i++) {
      const m = resolveBetuahMovement(x, y, z, 0, -0.2, false, undefined, true);
      x = m.x;
      y = m.y;
      z = m.z;
    }
    for (let i = 0; i < 24; i++) {
      const m = resolveBetuahMovement(x, y, z, 0.18, 0, false, undefined, true);
      x = m.x;
      y = m.y;
      z = m.z;
    }
    expect(y).toBeCloseTo(PLAYER_EYE_HEIGHT + BETUAH_CLUB_MID_LANDING_BOUNDS.elevationY, 2);
    for (let i = 0; i < 22; i++) {
      const m = resolveBetuahMovement(x, y, z, 0, 0.18, false, undefined, true);
      x = m.x;
      y = m.y;
      z = m.z;
    }
    expect(y).toBeCloseTo(startY, 2);
    for (let i = 0; i < 8; i++) {
      const m = resolveBetuahMovement(x, y, z, -0.18, 0, false, undefined, true);
      x = m.x;
      y = m.y;
      z = m.z;
      inClub = Boolean(m.inClub);
    }
    expect(x).toBeLessThan(45.1);
    expect(y).toBeCloseTo(startY, 2);
    expect(inClub).toBe(false);
  });

  it('guarantees zero club music leakage in Lantai 1, Lantai 2, and flat vestibule, fading in only on the descending stairs', () => {
    const l2EyeY = PLAYER_EYE_HEIGHT + BETUAH_L2_FLOOR_Y;

    // Lantai 1 dining hall -> zero leak
    expect(getBetuahClubAudioLevel(40.0, PLAYER_EYE_HEIGHT, 2.0)).toEqual({
      active: false,
      proximity: 0,
    });
    // Lantai 2 dining hall directly right in front of the service door -> zero leak
    expect(getBetuahClubAudioLevel(44.8, l2EyeY, BETUAH_CLUB_DOOR_BOUNDS.centerZ)).toEqual({
      active: false,
      proximity: 0,
    });
    // Lantai 2 directly above the club dancefloor -> zero leak
    expect(getBetuahClubAudioLevel(40.5, l2EyeY, -12.0)).toEqual({
      active: false,
      proximity: 0,
    });
    // Flat upper vestibule behind open door before touching the stairs -> zero leak
    expect(getBetuahClubAudioLevel(45.9, l2EyeY, -12.65)).toEqual({
      active: false,
      proximity: 0,
    });

    // Touching top descending stair step -> music starts softly
    const topStep = getBetuahClubAudioLevel(
      45.9,
      PLAYER_EYE_HEIGHT + (BETUAH_L2_FLOOR_Y - 0.2),
      BETUAH_CLUB_STAIR_UPPER_BOUNDS.topZ - 0.3
    );
    expect(topStep.active).toBe(true);
    expect(topStep.proximity).toBeGreaterThan(0);
    expect(topStep.proximity).toBeLessThan(0.25);

    // Mid-landing -> noticeably louder, proportional to descent depth
    const midLanding = getBetuahClubAudioLevel(
      45.9,
      PLAYER_EYE_HEIGHT + BETUAH_CLUB_MID_LANDING_BOUNDS.elevationY,
      -16.2
    );
    expect(midLanding.active).toBe(true);
    expect(midLanding.proximity).toBeGreaterThan(topStep.proximity);
    expect(midLanding.proximity).toBeCloseTo(
      (BETUAH_L2_FLOOR_Y - BETUAH_CLUB_MID_LANDING_BOUNDS.elevationY) / BETUAH_L2_FLOOR_Y,
      2
    );

    // Underground Club main dancefloor -> full volume (1.0)
    const dancefloor = getBetuahClubAudioLevel(40.5, PLAYER_EYE_HEIGHT, -12.0);
    expect(dancefloor.active).toBe(true);
    expect(dancefloor.proximity).toBe(1);
  });

  it('builds BetuahUndergroundClub with DJ stage, LED wall, disco ball, and swinging BETUAH_CLUB_DOOR hitbox', () => {
    const scene = new THREE.Scene();
    const handle = buildBetuahVenue(scene);

    expect(handle.group.getObjectByName('BetuahUndergroundClub')).toBeDefined();
    expect(handle.group.getObjectByName('BetuahClubStairwell')).toBeDefined();
    expect(handle.group.getObjectByName('ClubDJStage')).toBeDefined();
    expect(handle.group.getObjectByName('ClubLedVisualizerWall')).toBeDefined();
    expect(handle.group.getObjectByName('ClubDiscoBall')).toBeDefined();
    expect(handle.group.getObjectByName('ClubNeonBar')).toBeDefined();

    const clubDoorHitbox = handle.interactables.find(
      (obj) => obj.userData?.part === 'BETUAH_CLUB_DOOR'
    );
    expect(clubDoorHitbox).toBeDefined();

    const doorPivot = handle.group.getObjectByName('BetuahClubDoorPivot');
    expect(doorPivot).toBeDefined();
    if (doorPivot) {
      expect(doorPivot.rotation.y).toBeCloseTo(0, 4);
      handle.update({ wcDoorOpen: false, clubDoorOpen: true, inBetuah: true, floor: 2 }, 0.5);
      expect(doorPivot.rotation.y).toBeLessThan(-0.8);
    }

    handle.dispose();
  });

  it('registers interactive BETUAH_FAN hitboxes on all 8 fans and ceiling-fan switches, toggling individual fans ON/OFF cleanly', () => {
    const scene = new THREE.Scene();
    const handle = buildBetuahVenue(scene);

    const fanHitboxes = handle.interactables.filter((obj) => obj.userData?.part === 'BETUAH_FAN');
    // 8 individual fans + 2 eye-level ceiling-fan wall switches = 10 interactables
    expect(fanHitboxes.length).toBe(10);
    expect(handle.group.getObjectByName('BetuahL1CeilingFanSwitch')).toBeDefined();
    expect(handle.group.getObjectByName('BetuahL2CeilingFanSwitch')).toBeDefined();

    const uniqueIds = new Set(fanHitboxes.map((h) => h.userData?.fanId));
    expect(uniqueIds).toEqual(
      new Set([
        'l1-ceiling',
        'l2-ceiling',
        'l2-west-mid',
        'l2-west-north',
        'l2-center-pillar',
        'l2-dishwash',
        'l1-west',
        'l1-east',
      ])
    );
    for (const hitbox of fanHitboxes) {
      expect(typeof hitbox.userData?.fanLabel).toBe('string');
      expect((hitbox.userData?.fanLabel as string).length).toBeGreaterThan(3);
    }

    const l1Rotor = handle.group
      .getObjectByName('BetuahL1CeilingFan')
      ?.getObjectByName('CeilingFanRotor');
    const l2Rotor = handle.group
      .getObjectByName('BetuahL2CeilingFan')
      ?.getObjectByName('CeilingFanRotor');
    expect(l1Rotor).toBeDefined();
    expect(l2Rotor).toBeDefined();

    const store = useLabStore.getState();
    store.resetLabSession();
    expect(useLabStore.getState().betuahFansOn['l2-ceiling']).toBe(true);

    // Turn L2 ceiling fan OFF via store toggle while keeping L1 ceiling fan ON
    store.toggleBetuahFan('l2-ceiling');
    expect(useLabStore.getState().betuahFansOn['l2-ceiling']).toBe(false);
    expect(useLabStore.getState().betuahFansOn['l1-ceiling']).toBe(true);

    // Advance frames so L2 fan coasts down completely to a stop while L1 keeps spinning
    for (let i = 0; i < 40; i++) {
      handle.update(
        {
          wcDoorOpen: false,
          fansOn: useLabStore.getState().betuahFansOn,
          inBetuah: true,
          floor: 2,
        },
        0.1
      );
    }
    const l1Before = l1Rotor!.rotation.y;
    const l2Before = l2Rotor!.rotation.y;
    handle.update(
      {
        wcDoorOpen: false,
        fansOn: useLabStore.getState().betuahFansOn,
        inBetuah: true,
        floor: 2,
      },
      0.1
    );
    expect(Math.abs(l1Rotor!.rotation.y - l1Before)).toBeGreaterThan(0.4);
    expect(Math.abs(l2Rotor!.rotation.y - l2Before)).toBe(0);

    // Turn L2 ceiling fan back ON and confirm it spins up again
    store.toggleBetuahFan('l2-ceiling');
    expect(useLabStore.getState().betuahFansOn['l2-ceiling']).toBe(true);
    const l2RestartBefore = l2Rotor!.rotation.y;
    handle.update(
      {
        wcDoorOpen: false,
        fansOn: useLabStore.getState().betuahFansOn,
        inBetuah: true,
        floor: 2,
      },
      0.2
    );
    expect(Math.abs(l2Rotor!.rotation.y - l2RestartBefore)).toBeGreaterThan(0.5);

    store.resetLabSession();
    handle.dispose();
  });

  it('produces identical party club lighting, laser angles, disco ball rotation, and music step across independent clients at the same syncedNowMs', () => {
    const sceneA = new THREE.Scene();
    const sceneB = new THREE.Scene();
    const clientA = buildBetuahVenue(sceneA);
    const clientB = buildBetuahVenue(sceneB);

    // Client A runs for several arbitrary prior frames while Client B joins fresh later
    clientA.update(
      {
        wcDoorOpen: false,
        clubDoorOpen: true,
        clubProximity: 1.0,
        inClub: true,
        syncedNowMs: 1_796_100_000_000,
        inBetuah: true,
        floor: 1,
      },
      0.37
    );
    clientA.update(
      {
        wcDoorOpen: false,
        clubDoorOpen: true,
        clubProximity: 1.0,
        inClub: true,
        syncedNowMs: 1_796_100_004_200,
        inBetuah: true,
        floor: 1,
      },
      0.51
    );

    // Both clients now render the exact same synced server wall-clock instant
    const sharedTs = 1_796_100_012_345;
    clientA.update(
      {
        wcDoorOpen: false,
        clubDoorOpen: true,
        clubProximity: 1.0,
        inClub: true,
        syncedNowMs: sharedTs,
        inBetuah: true,
        floor: 1,
      },
      0.016
    );
    clientB.update(
      {
        wcDoorOpen: false,
        clubDoorOpen: true,
        clubProximity: 1.0,
        inClub: true,
        syncedNowMs: sharedTs,
        inBetuah: true,
        floor: 1,
      },
      0.033
    );

    const discoA = clientA.group.getObjectByName('ClubDiscoBall');
    const discoB = clientB.group.getObjectByName('ClubDiscoBall');
    expect(discoA).toBeDefined();
    expect(discoB).toBeDefined();
    expect(discoA!.rotation.y).toBeCloseTo(discoB!.rotation.y, 6);

    for (let i = 0; i < 6; i++) {
      const mhA = clientA.group.getObjectByName(`ClubMovingHead-${i}`);
      const mhB = clientB.group.getObjectByName(`ClubMovingHead-${i}`);
      expect(mhA!.rotation.y).toBeCloseTo(mhB!.rotation.y, 6);
      expect(mhA!.rotation.z).toBeCloseTo(mhB!.rotation.z, 6);
    }
    for (let i = 0; i < 8; i++) {
      const lA = clientA.group.getObjectByName(`ClubLaser-${i}`);
      const lB = clientB.group.getObjectByName(`ClubLaser-${i}`);
      expect(lA!.rotation.y).toBeCloseTo(lB!.rotation.y, 6);
      expect(lA!.rotation.z).toBeCloseTo(lB!.rotation.z, 6);
    }
    for (let i = 0; i < 5; i++) {
      const ptA = clientA.group.getObjectByName(`BetuahBulbPointLight-${i}`) as THREE.PointLight;
      const ptB = clientB.group.getObjectByName(`BetuahBulbPointLight-${i}`) as THREE.PointLight;
      expect(ptA.intensity).toBeCloseTo(ptB.intensity, 6);
      expect(ptA.color.getHex()).toBe(ptB.color.getHex());
    }

    // Two independent audio engines lock to the exact same global step64 & beat pulse
    const audioA = new BetuahClubAudioEngine();
    const audioB = new BetuahClubAudioEngine();
    expect(audioA.getGlobalStepAt(sharedTs)).toEqual(audioB.getGlobalStepAt(sharedTs));
    expect(audioA.getBeatPulse(sharedTs)).toBeCloseTo(audioB.getBeatPulse(sharedTs), 6);
    audioA.dispose();
    audioB.dispose();

    clientA.dispose();
    clientB.dispose();
  });

  it('allows smooth climbing back up from underground club to Lantai 2 at realistic 60 FPS and 144 FPS micro-steps', () => {
    const startL2Y = PLAYER_EYE_HEIGHT + BETUAH_L2_FLOOR_Y;

    for (const stepSize of [0.045, 0.02]) {
      let x = 42.3;
      let y = PLAYER_EYE_HEIGHT;
      let z = -16.25;
      let inClub = true;

      // 1. Walk East (+X) from club floor straight up lower stairs onto corner mid-landing
      const eastSteps = Math.ceil(4.0 / stepSize);
      for (let i = 0; i < eastSteps; i++) {
        const m = resolveBetuahMovement(x, y, z, stepSize, 0, false, undefined, true);
        x = m.x;
        y = m.y;
        z = m.z;
        inClub = Boolean(m.inClub);
      }
      expect(x).toBeGreaterThanOrEqual(45.4);
      expect(y).toBeCloseTo(PLAYER_EYE_HEIGHT + BETUAH_CLUB_MID_LANDING_BOUNDS.elevationY, 2);

      // 2. Walk South (+Z) up upper stairs into dark vestibule at L2 elevation
      const southSteps = Math.ceil(4.2 / stepSize);
      for (let i = 0; i < southSteps; i++) {
        const m = resolveBetuahMovement(x, y, z, 0, stepSize, false, undefined, true);
        x = m.x;
        y = m.y;
        z = m.z;
        inClub = Boolean(m.inClub);
      }
      expect(z).toBeGreaterThan(-13.15);
      expect(y).toBeCloseTo(startL2Y, 2);

      // 3. Walk West (-X) through open club door back into Lantai 2 dining hall
      const westSteps = Math.ceil(2.0 / stepSize);
      for (let i = 0; i < westSteps; i++) {
        const m = resolveBetuahMovement(x, y, z, -stepSize, 0, false, undefined, true);
        x = m.x;
        y = m.y;
        z = m.z;
        inClub = Boolean(m.inClub);
      }
      expect(x).toBeLessThan(45.0);
      expect(y).toBeCloseTo(startL2Y, 2);
      expect(inClub).toBe(false);
    }
  });

  it('allows walking up North & South DJ stage stairs behind the DJ booth with full audio and BETUAH_DJ_CONSOLE hitbox', () => {
    // 1. Climb North 3-step stage staircase at 60 FPS micro-steps and walk behind DJ booth
    let x = 36.8;
    let y = PLAYER_EYE_HEIGHT;
    let z = -15.35;
    for (let i = 0; i < 32; i++) {
      const m = resolveBetuahMovement(x, y, z, 0, 0.045, false, undefined, true);
      x = m.x;
      y = m.y;
      z = m.z;
    }
    expect(y).toBeCloseTo(PLAYER_EYE_HEIGHT + BETUAH_CLUB_STAGE_BOUNDS.elevationY, 2);

    // Move West into the wide DJ area behind the booth, then South to center behind CDJs
    for (let i = 0; i < 24; i++) {
      const m = resolveBetuahMovement(x, y, z, -0.045, 0, false, undefined, true);
      x = m.x;
      y = m.y;
      z = m.z;
    }
    for (let i = 0; i < 45; i++) {
      const m = resolveBetuahMovement(x, y, z, 0, 0.045, false, undefined, true);
      x = m.x;
      y = m.y;
      z = m.z;
    }
    expect(x).toBeLessThan(36.5);
    expect(z).toBeGreaterThan(-12.8);
    expect(z).toBeLessThan(-11.2);
    expect(y).toBeCloseTo(PLAYER_EYE_HEIGHT + BETUAH_CLUB_STAGE_BOUNDS.elevationY, 2);

    // Full 1.0 audio clarity on the elevated DJ stage
    expect(getBetuahClubAudioLevel(x, y, z)).toEqual({ active: true, proximity: 1 });

    // 2. Also climb from South stage staircase cleanly
    let sx = 36.8;
    let sy = PLAYER_EYE_HEIGHT;
    let sz = -8.65;
    for (let i = 0; i < 32; i++) {
      const m = resolveBetuahMovement(sx, sy, sz, 0, -0.045, false, undefined, true);
      sx = m.x;
      sy = m.y;
      sz = m.z;
    }
    expect(sy).toBeCloseTo(PLAYER_EYE_HEIGHT + BETUAH_CLUB_STAGE_BOUNDS.elevationY, 2);

    // 3. Verify DJ stage stairs and BETUAH_DJ_CONSOLE interactable hitbox exist in 3D scene
    const scene = new THREE.Scene();
    const handle = buildBetuahVenue(scene);
    expect(handle.group.getObjectByName('ClubStageNorthStairs')).toBeDefined();
    expect(handle.group.getObjectByName('ClubStageSouthStairs')).toBeDefined();
    expect(
      handle.interactables.some((obj) => obj.userData?.part === 'BETUAH_DJ_CONSOLE')
    ).toBe(true);
    handle.dispose();
  });

  it('builds photo-matched Warmindo Betuah storefront facade, Jl. Dipati Ukur road, opposite white fence & green Bandung Angkot and allows walking onto the street', () => {
    const scene = new THREE.Scene();
    const handle = buildBetuahVenue(scene);
    handle.group.updateMatrixWorld(true);

    // Photo 1: Corrugated spandek facade, circular WARMINDO BETUAH logo, yellow banner, wastafel, A-frame
    expect(handle.group.getObjectByName('BetuahStorefrontFacade')).toBeDefined();
    expect(handle.group.getObjectByName('BetuahStorefrontFascia')).toBeDefined();
    expect(handle.group.getObjectByName('BetuahRoundLogoSign')).toBeDefined();
    expect(handle.group.getObjectByName('BetuahFrontYellowBanner')).toBeDefined();
    expect(handle.group.getObjectByName('BetuahFrontWastafel')).toBeDefined();
    expect(handle.group.getObjectByName('BetuahYellowAFrame')).toBeDefined();

    // Photo 2: Jl. Dipati Ukur road, roadside menu signboard, Kios Juara, parked white van & SUV
    expect(handle.group.getObjectByName('BetuahDipatiUkurRoad')).toBeDefined();
    expect(handle.group.getObjectByName('BetuahRoadsideSignboard')).toBeDefined();
    expect(handle.group.getObjectByName('BetuahNeighborKiosJuara')).toBeDefined();
    expect(handle.group.getObjectByName('BetuahDipatiUkurWhiteVan')).toBeDefined();

    // Photo 3: Opposite white colonial fence, No Parking signs, shady street trees & green Bandung Angkot
    expect(handle.group.getObjectByName('BetuahOppositeWhiteFence')).toBeDefined();
    expect(handle.group.getObjectByName('BetuahNoParkingSigns')).toBeDefined();
    const angkot = handle.group.getObjectByName('BetuahBandungAngkot');
    expect(angkot).toBeDefined();
    if (angkot) {
      const box = new THREE.Box3().setFromObject(angkot);
      expect(box.min.y).toBeCloseTo(-0.14, 1);
      expect(box.min.z).toBeGreaterThan(13.5);
    }

    // Walking straight out from Betuah L1 entrance onto Jl. Dipati Ukur asphalt and roaming East/West
    let px = 40.0;
    let py = PLAYER_EYE_HEIGHT;
    let pz = 5.4;
    for (let i = 0; i < 65; i++) {
      const m = resolveBetuahMovement(px, py, pz, 0, 0.14, false);
      px = m.x;
      py = m.y;
      pz = m.z;
    }
    expect(pz).toBeGreaterThan(12.5);
    expect(py).toBeCloseTo(PLAYER_EYE_HEIGHT - 0.14, 2);

    // Roam West along Jl. Dipati Ukur to admire Warmindo Betuah & Kios Juara
    for (let i = 0; i < 30; i++) {
      const m = resolveBetuahMovement(px, py, pz, -0.14, 0, false);
      px = m.x;
      py = m.y;
      pz = m.z;
    }
    expect(px).toBeLessThan(37.0);

    handle.dispose();
  });

  it('mutually culls Betuah exterior/interior while inside Night Club and culls Night Club hall while outside in Betuah', () => {
    const scene = new THREE.Scene();
    const handle = buildBetuahVenue(scene);

    const clubHall = handle.group.getObjectByName('BetuahClubHall');
    const clubStairwell = handle.group.getObjectByName('BetuahClubStairwell');
    const neighborhood = handle.group.getObjectByName('BetuahBandungNeighborhood');
    const dipatiUkur = handle.group.getObjectByName('BetuahDipatiUkurStreetscape');
    const parking = handle.group.getObjectByName('BetuahL1MotorcycleParking');
    const l1Wall = handle.group.getObjectByName('BetuahL1NorthWall');
    const sunLight = handle.group.getObjectByName('BetuahDaytimeSunLight');

    expect(clubHall).toBeDefined();
    expect(clubStairwell).toBeDefined();
    expect(neighborhood).toBeDefined();
    expect(dipatiUkur).toBeDefined();
    expect(parking).toBeDefined();
    expect(l1Wall).toBeDefined();
    expect(sunLight).toBeDefined();

    // 1. Outside club (L1/L2 Betuah): Betuah renders, heavy Club Hall is NOT rendered
    handle.update({ wcDoorOpen: false, inBetuah: true, floor: 2, inClub: false, clubProximity: 0 }, 0.016);
    expect(clubHall?.visible).toBe(false);
    expect(neighborhood?.visible).toBe(true);
    expect(dipatiUkur?.visible).toBe(true);
    expect(parking?.visible).toBe(true);
    expect(l1Wall?.visible).toBe(true);
    expect(sunLight?.visible).toBe(true);
    const stairPoster = handle.group.getObjectByName('BetuahStairOtotHadidPoster');
    expect(stairPoster).toBeDefined();
    expect(stairPoster?.visible).toBe(true);

    // 2. Rounding the 90-degree stairwell corner: pre-warms Club Hall before entering so zero pop-in
    handle.update({ wcDoorOpen: false, clubDoorOpen: true, inBetuah: true, floor: 2, inClub: false, clubProximity: 0.55 }, 0.016);
    expect(clubHall?.visible).toBe(true);
    expect(neighborhood?.visible).toBe(true);

    // 3. Inside Betuah Night Club: Club renders smoothly, entire Betuah + exteriors + parking + sunlight culled
    handle.update({ wcDoorOpen: false, clubDoorOpen: true, inBetuah: true, floor: 1, inClub: true, clubProximity: 1 }, 0.016);
    expect(clubHall?.visible).toBe(true);
    expect(clubStairwell?.visible).toBe(true);
    expect(neighborhood?.visible).toBe(false);
    expect(dipatiUkur?.visible).toBe(false);
    expect(parking?.visible).toBe(false);
    expect(l1Wall?.visible).toBe(false);
    expect(sunLight?.visible).toBe(false);

    // 4. Exiting back to Betuah L2: Betuah restores cleanly and Club Hall culls again
    handle.update({ wcDoorOpen: false, clubDoorOpen: true, inBetuah: true, floor: 2, inClub: false, clubProximity: 0 }, 0.016);
    expect(clubHall?.visible).toBe(false);
    expect(neighborhood?.visible).toBe(true);
    expect(dipatiUkur?.visible).toBe(true);
    expect(parking?.visible).toBe(true);
    expect(sunLight?.visible).toBe(true);

    handle.dispose();
  });

  it('extends Jl. Dipati Ukur all the way from Warmindo Betuah to Kampus UNIKOM (Smart Building, Miracle Wing, plaza & return portal)', () => {
    const scene = new THREE.Scene();
    const handle = buildBetuahVenue(scene);
    handle.group.updateMatrixWorld(true);

    // 1. Verify realistic Jl. Dipati Ukur commercial corridor & Kampus UNIKOM 3D landmarks
    expect(handle.group.getObjectByName('BetuahDipatiUkurUnikomCorridor')).toBeDefined();
    expect(handle.group.getObjectByName('DipatiUkurCommercialRow')).toBeDefined();
    expect(handle.group.getObjectByName('BetuahUnikomCampus')).toBeDefined();
    expect(handle.group.getObjectByName('BetuahUnikomSmartBuilding')).toBeDefined();
    expect(handle.group.getObjectByName('BetuahUnikomMiracleWing')).toBeDefined();
    expect(handle.group.getObjectByName('BetuahUnikomMonumentSign')).toBeDefined();
    expect(handle.group.getObjectByName('BetuahUnikomSecurityPost')).toBeDefined();
    expect(handle.group.getObjectByName('BetuahUnikomBandungAngkot')).toBeDefined();

    // Smart Building must tower realistically (> 38m tall)
    const smartTower = handle.group.getObjectByName('BetuahUnikomSmartBuilding');
    expect(smartTower).toBeDefined();
    if (smartTower) {
      const towerBox = new THREE.Box3().setFromObject(smartTower);
      expect(towerBox.max.y).toBeGreaterThan(38);
      expect(towerBox.min.x).toBeGreaterThan(114);
    }

    // Clickable campus lobby entrance hitbox registered as BETUAH_EXIT_PORTAL
    const unikomPortal = handle.interactables.find(
      (obj) => obj.name === 'UnikomCampusEntranceHitbox' && obj.userData?.part === 'BETUAH_EXIT_PORTAL'
    );
    expect(unikomPortal).toBeDefined();

    // 2. Walk all the way from Warmindo Betuah (x=40) East along Jl. Dipati Ukur into Kampus UNIKOM plaza (x=128, z=5.4)
    let px = 40.0;
    let py = PLAYER_EYE_HEIGHT - 0.14;
    let pz = 13.0;
    for (let i = 0; i < 450; i++) {
      const m = resolveBetuahMovement(px, py, pz, 0.22, 0, false);
      px = m.x;
      py = m.y;
      pz = m.z;
      if (px >= 128.0) break;
    }
    expect(px).toBeGreaterThanOrEqual(127.5);
    expect(py).toBeCloseTo(PLAYER_EYE_HEIGHT - 0.14, 2);

    // Step North onto the raised UNIKOM front plaza toward the lobby portal
    for (let i = 0; i < 50; i++) {
      const m = resolveBetuahMovement(px, py, pz, 0, -0.18, false);
      px = m.x;
      py = m.y;
      pz = m.z;
    }
    expect(pz).toBeLessThan(6.5);
    expect(py).toBeCloseTo(PLAYER_EYE_HEIGHT, 2);
    expect(isNearBetuahEntrance(px, pz, 1)).toBe(true);

    handle.dispose();
  });

  it('renders photo-matched Betuah L2 North & West balcony landmarks grounded cleanly outside walkspace', () => {
    const scene = new THREE.Scene();
    const handle = buildBetuahVenue(scene);
    handle.group.updateMatrixWorld(true);

    const landmarkNames = [
      'BetuahNorthSpandekRoof',
      'BetuahWaterTankTower',
      'BetuahNorthWhiteHouseLaundry',
      'BetuahNorthGreenTrimHouse',
      'BetuahNorthNeighborhoodMosque',
      'BetuahNorthUnfinishedConcrete',
      'BetuahNorthEastWhiteBuilding',
      'BetuahWestKostWallBuilding',
      'BetuahWestOrangeTankBalcony',
      'BetuahPhotoMatchedFoliage',
    ];
    for (const name of landmarkNames) {
      const obj = handle.group.getObjectByName(name);
      expect(obj).toBeDefined();
    }

    // North spandek roof sits directly outside the L2 North balcony (maxZ < -18.0) and below railing height (< 4.35)
    const spandek = handle.group.getObjectByName('BetuahNorthSpandekRoof')!;
    const spandekBox = new THREE.Box3().setFromObject(spandek);
    expect(spandekBox.max.z).toBeLessThan(-18.0);
    expect(spandekBox.max.y).toBeLessThan(4.1);
    expect(spandekBox.min.y).toBeLessThanOrEqual(-1.0);

    // West grey concrete kost wall with AC units stays cleanly West of Betuah L2 (maxX < 34.0)
    const westKost = handle.group.getObjectByName('BetuahWestKostWallBuilding')!;
    const westKostBox = new THREE.Box3().setFromObject(westKost);
    expect(westKostBox.max.x).toBeLessThan(34.0);
    expect(westKostBox.max.y).toBeGreaterThan(8.5);

    // ExtraJoss yellow vinyl tabletops (18) + West L2 balcony pale-mint Formica tabletops (2) = 20 customer dining tables
    expect(BETUAH_TABLE_EXTRAJOSS_URL).toBe('/textures/betuah/table_extrajoss.jpg');
    let extraJossTopCount = 0;
    let formicaTopCount = 0;
    handle.group.traverse((obj) => {
      if (obj.name === 'BetuahTableExtraJossTop') extraJossTopCount += 1;
      if (obj.name === 'BetuahTableFormicaTop') formicaTopCount += 1;
    });
    expect(extraJossTopCount).toBe(18);
    expect(formicaTopCount).toBe(2);

    // Authentic L2 & L1 interior photo-matched props (quote posters, Wi-Fi router, toilet basin, water gallons, danglers, PLN meters)
    for (const interiorName of [
      'BetuahInteriorPhotoDetails',
      'BetuahL2PosterLangit',
      'BetuahL2PosterSarapan',
      'BetuahL2PosterSukai',
      'BetuahL2WifiAndCables',
      'BetuahL2ToiletFloorProps',
      'BetuahL1WaterGallons',
      'BetuahL1PosterKopiDingin',
      'BetuahL1HangingDanglers',
      'BetuahL1PlnMeters',
      'BetuahL1EtalaseApronPosters',
    ]) {
      expect(handle.group.getObjectByName(interiorName)).toBeDefined();
    }

    handle.dispose();
  });

  it('guarantees zero floating props and zero overlapping furniture/tabletop clutter across L1, L2, and balcony foregrounds', () => {
    const scene = new THREE.Scene();
    const handle = buildBetuahVenue(scene);
    handle.group.updateMatrixWorld(true);

    const requiredNames = [
      'BetuahL1FloorSlab',
      'BetuahL1FrontPillar',
      'BetuahL1FrontRedBeam',
      'BetuahL1EtalaseOvershelf',
      'BetuahL1StoneAccentWall',
      'BetuahCashierWhiteHelmet',
      'BetuahL2ChestFreezer',
      'BetuahL2StairwellRailing',
      'BetuahL2CurtainStorageProps',
      'BetuahL2ToiletSignPlaque',
      'BetuahL2CeilingBattens',
      'BetuahWestBelowDarkRoof',
      'BetuahWestWallOutdoorAcUnits',
    ];
    for (const name of requiredNames) {
      expect(handle.group.getObjectByName(name)).toBeDefined();
    }

    const boxesOverlapXZ = (a: THREE.Box3, b: THREE.Box3, margin = 0.002): boolean =>
      a.min.x < b.max.x - margin &&
      a.max.x > b.min.x + margin &&
      a.min.z < b.max.z - margin &&
      a.max.z > b.min.z + margin;

    // 1. L1 front quote poster mounts flush against BetuahL1FrontPillar (zero air gap!)
    const frontPillar = handle.group.getObjectByName('BetuahL1FrontPillar')!;
    const kopiPoster = handle.group.getObjectByName('BetuahL1PosterKopiDingin')!;
    const pillarBox = new THREE.Box3().setFromObject(frontPillar);
    const posterBox = new THREE.Box3().setFromObject(kopiPoster);
    expect(Math.abs(posterBox.max.z - pillarBox.min.z)).toBeLessThan(0.02);

    // 2. L1 hanging ExtraJoss danglers attach directly into BetuahL1FrontRedBeam underside (y >= 2.98)
    const danglers = handle.group.getObjectByName('BetuahL1HangingDanglers')!;
    const danglerBox = new THREE.Box3().setFromObject(danglers);
    expect(danglerBox.max.y).toBeGreaterThanOrEqual(2.98);

    // 3. L1 Etalase overshelf stands solidly on etalase deck (y = 0.90) and supports the top tray
    const overshelf = handle.group.getObjectByName('BetuahL1EtalaseOvershelf')!;
    const overshelfBox = new THREE.Box3().setFromObject(overshelf);
    expect(overshelfBox.min.y).toBeCloseTo(0.9, 2);
    expect(overshelfBox.max.y).toBeGreaterThanOrEqual(1.36);

    // 4. L2 Wall TV bridges solidly back to East wall (x = 45.20) via steel VESA mount
    const wallTv = handle.group.getObjectByName('BetuahL2WallTv')!;
    const tvBox = new THREE.Box3().setFromObject(wallTv);
    expect(tvBox.max.x).toBeGreaterThanOrEqual(45.19);

    // 5. L2 Toilet floor props (basin, cardboard box, blue WC barrel) never collide with partition or WC door
    const toiletPartition = handle.group.getObjectByName('BetuahL2ToiletPartition')!;
    const wcDoorPivot = handle.group.getObjectByName('BetuahWcDoorPivot')!;
    const toiletBasin = handle.group.getObjectByName('BetuahL2ToiletBasin')!;
    const toiletBox = handle.group.getObjectByName('BetuahL2ToiletCardboardBox')!;
    const wcBlueBarrel = handle.group.getObjectByName('BetuahL2WcBlueBarrel')!;
    const partBox = new THREE.Box3().setFromObject(toiletPartition);
    const doorBox = new THREE.Box3().setFromObject(wcDoorPivot);
    const basinBox = new THREE.Box3().setFromObject(toiletBasin);
    const cardBox = new THREE.Box3().setFromObject(toiletBox);
    const barrelBox = new THREE.Box3().setFromObject(wcBlueBarrel);

    expect(boxesOverlapXZ(basinBox, partBox)).toBe(false);
    expect(boxesOverlapXZ(cardBox, partBox)).toBe(false);
    expect(boxesOverlapXZ(basinBox, cardBox)).toBe(false);
    expect(boxesOverlapXZ(barrelBox, doorBox)).toBe(false);
    expect(barrelBox.min.x).toBeGreaterThan(BETUAH_L2_WC_BOUNDS.doorX + 0.3);

    // 6. L2 stacked stools & white RSA chest freezer both rest on L2 floor and do not overlap in XZ
    const chestFreezer = handle.group.getObjectByName('BetuahL2ChestFreezer')!;
    const freezerBox = new THREE.Box3().setFromObject(chestFreezer);
    expect(freezerBox.min.y).toBeCloseTo(BETUAH_L2_FLOOR_Y, 2);
    const stackedStools: THREE.Object3D[] = [];
    handle.group.traverse((obj) => {
      if (obj.name === 'BetuahL2StackedStool') stackedStools.push(obj);
    });
    expect(stackedStools).toHaveLength(4);
    const bottomStoolBox = new THREE.Box3().setFromObject(stackedStools[0]);
    expect(bottomStoolBox.min.y).toBeCloseTo(BETUAH_L2_FLOOR_Y, 2);
    expect(boxesOverlapXZ(bottomStoolBox, freezerBox)).toBe(false);

    // 7. Cashier QRIS stand and Order Pad never overlap on Meja Kasir
    const qrisStand = handle.group.getObjectByName('BetuahCashierQrisStand')!;
    const orderPad = handle.group.getObjectByName('BetuahCashierOrderPadGroup')!;
    expect(
      boxesOverlapXZ(new THREE.Box3().setFromObject(qrisStand), new THREE.Box3().setFromObject(orderPad))
    ).toBe(false);

    // 8. Every tabletop clutter item rests flush on L1 (0.768) or L2 (4.108) tabletop and never overlaps table tents
    const clutterGroup = handle.group.getObjectByName('BetuahTableClutter')!;
    const tableTents: THREE.Box3[] = [];
    handle.group.traverse((obj) => {
      if (obj.name === 'BetuahTableNumberTent') {
        tableTents.push(new THREE.Box3().setFromObject(obj));
      }
    });
    const clutterBoxes = clutterGroup.children.map((c) => new THREE.Box3().setFromObject(c));
    expect(clutterBoxes.length).toBeGreaterThanOrEqual(20);
    for (let i = 0; i < clutterBoxes.length; i++) {
      const cb = clutterBoxes[i];
      const onL1 = Math.abs(cb.min.y - 0.768) < 0.015;
      const onL2 = Math.abs(cb.min.y - (BETUAH_L2_FLOOR_Y + 0.768)) < 0.015;
      expect(onL1 || onL2).toBe(true);
      for (let j = i + 1; j < clutterBoxes.length; j++) {
        if (Math.abs(clutterBoxes[i].min.y - clutterBoxes[j].min.y) < 0.5) {
          expect(boxesOverlapXZ(clutterBoxes[i], clutterBoxes[j])).toBe(false);
        }
      }
      for (const tb of tableTents) {
        if (Math.abs(cb.min.y - tb.min.y) < 0.5) {
          expect(boxesOverlapXZ(cb, tb)).toBe(false);
        }
      }
    }

    // 9. Exterior dark roof below West balcony & foreground foliage both reach solidly below y = -1.0
    const westDarkRoof = handle.group.getObjectByName('BetuahWestBelowDarkRoof')!;
    const photoFoliage = handle.group.getObjectByName('BetuahPhotoMatchedFoliage')!;
    expect(new THREE.Box3().setFromObject(westDarkRoof).min.y).toBeLessThanOrEqual(-1.0);
    expect(new THREE.Box3().setFromObject(photoFoliage).min.y).toBeLessThanOrEqual(-1.0);

    handle.dispose();
  });

  it('prevents clipping or phasing through any Betuah Club stairwell guard, corner or perimeter wall', () => {
    // 1. Club stairwell annex remains inside seamless Betuah zone all the way to its East & North walls
    const stairwellPts = [
      { x: 46.25, z: BETUAH_CLUB_VESTIBULE_BOUNDS.minZ + 0.3 }, // Vestibule East side
      { x: 46.25, z: -14.4 }, // Upper Stair East side
      { x: 46.25, z: -16.25 }, // Mid-landing NE corner
      { x: 44.2, z: -16.25 }, // Lower Stair
    ];
    for (const pt of stairwellPts) {
      const w = betuahToWorld(pt.x, 0, pt.z);
      expect(isInsideSeamlessBetuahZone(w.x, w.z)).toBe(true);
    }
    const outsideAnnex = betuahToWorld(46.85, 0, -14.4);
    expect(isInsideSeamlessBetuahZone(outsideAnnex.x, outsideAnnex.z)).toBe(false);

    // 2. Pushing hard laterally / diagonally into Upper Stair East & West walls never clips past PLAYER_RADIUS
    let ux = 45.85;
    let uy = PLAYER_EYE_HEIGHT + 2.3;
    let uz = -14.4;
    for (let i = 0; i < 20; i += 1) {
      const step = resolveBetuahMovement(ux, uy, uz, 0.35, -0.05, true, PLAYER_RADIUS, true);
      ux = step.x;
      uy = step.y;
      uz = step.z;
      expect(ux).toBeLessThanOrEqual(BETUAH_CLUB_STAIR_UPPER_BOUNDS.maxX - PLAYER_RADIUS + 1e-4);
    }
    for (let i = 0; i < 20; i += 1) {
      const step = resolveBetuahMovement(ux, uy, uz, -0.35, 0.05, true, PLAYER_RADIUS, true);
      ux = step.x;
      uy = step.y;
      uz = step.z;
      expect(ux).toBeGreaterThanOrEqual(BETUAH_CLUB_STAIR_UPPER_BOUNDS.minX + PLAYER_RADIUS - 1e-4);
    }

    // 3. Pushing diagonally into Lower Stair North/South balustrade walls at mid-flight never leaks to Club floor
    for (const dzPush of [-0.45, 0.45]) {
      let lx = 44.2;
      let ly = PLAYER_EYE_HEIGHT + 0.55;
      let lz = dzPush < 0 ? BETUAH_CLUB_STAIR_LOWER_BOUNDS.minZ + 0.26 : BETUAH_CLUB_STAIR_LOWER_BOUNDS.maxZ - 0.26;
      for (let i = 0; i < 12; i += 1) {
        const res = resolveBetuahMovement(lx, ly, lz, -0.06, dzPush, true, PLAYER_RADIUS, true);
        lx = res.x;
        ly = res.y;
        lz = res.z;
        expect(lz).toBeGreaterThanOrEqual(BETUAH_CLUB_STAIR_LOWER_BOUNDS.minZ + PLAYER_RADIUS - 1e-4);
        expect(lz).toBeLessThanOrEqual(BETUAH_CLUB_STAIR_LOWER_BOUNDS.maxZ - PLAYER_RADIUS + 1e-4);
      }
    }

    // 4. Club floor low-FPS steps cannot tunnel laterally through under-stair enclosure
    const floorNorth = resolveBetuahMovement(44.2, PLAYER_EYE_HEIGHT, -15.29, 0, -0.65, true, PLAYER_RADIUS, true);
    expect(floorNorth.z).toBeGreaterThanOrEqual(BETUAH_CLUB_STAIR_LOWER_BOUNDS.maxZ + 0.12 + PLAYER_RADIUS - 1e-4);

    // 5. Jumping mid-air in Club (including off DJ stage, curFloorHeight >= 1.0) stays bounded inside Club walls
    const jumpSouth = resolveBetuahMovement(
      BETUAH_CLUB_STAGE_BOUNDS.minX + 1.0,
      PLAYER_EYE_HEIGHT + 1.25,
      BETUAH_CLUB_BOUNDS.maxZ - 0.35,
      0,
      0.45,
      true,
      PLAYER_RADIUS,
      true
    );
    expect(jumpSouth.inClub).toBe(true);
    expect(jumpSouth.z).toBeLessThanOrEqual(BETUAH_CLUB_BOUNDS.maxZ - 0.03 - PLAYER_RADIUS + 1e-4);
  });
});
