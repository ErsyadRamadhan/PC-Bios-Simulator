/**
 * Plan of Kost Premium NSP on Lantai 2 & Lantai 3 directly above Harald Barbershop & Eatery
 * (world z = -127.5 .. -140.1, sx = -67.5 .. -49.74), reached from Jl. Dipati Ukur via the
 * walkable 2-lane matte-black steel switchback staircase tower (`UnikomNorthKostNspTower`).
 *
 * All 22 rooms (Lantai 2: Kamar 01-11, Lantai 3: Kamar 12-22) are open, furnished, walkable,
 * and act as distinct per-player spawn points.
 *
 * Coordinates are "street x" (sx = world x - DIPATI_UKUR_SHIFT_X) and world z, like the rest of the corridor
 * builders. Pure data: shared by the 3D builder, the colliders, the ground query and the spawn pose.
 */
export const KOST_NSP_PLAN = {
  /** Centre line of the central corridor on Lantai 2 & Lantai 3 (aligned to Harald's center balcony bay). */
  corridorZ: -131.95,
  corridorHalfW: 0.88,
  /** Front balcony railing plane, front room East window wall, front room West door wall, back rooms East/West edges, rear wall (sx). */
  balconyEastSx: -49.85,
  eastSx: -51.45,
  frontRoomsWestSx: -54.15,
  roomsEastSx: -55.65,
  roomsWestSx: -66.85,
  westSx: -67.5,
  roomW: 2.8,
  roomD: 3.35,
  roomsPerSide: 4,
  storeys: 2,
  storeyH: 3.4,
  ceilingH: 3.1,
  /** Floor offsets above sidewalk (SW_Y): flush with Harald Barbershop Floors 2 & 3 balconies. */
  floor2Offset: 5.1,
  floor3Offset: 8.5,
  wallT: 0.15,
  doorW: 0.9,
  doorH: 2.05,
  /** Default fallback room: room 03 on Lantai 2 (North -Z side, index 2 from East cross-hallway). */
  spawnRoom: { index: 2, side: -1 as const, number: 3 },
} as const;

const P = KOST_NSP_PLAN;

/** Corridor edges and outer walls in z (aligned 1:1 inside Harald Barbershop's South & North walls). */
export const KOST_NSP_Z = {
  corridorMin: P.corridorZ - P.corridorHalfW,
  corridorMax: P.corridorZ + P.corridorHalfW,
  northWall: P.corridorZ - P.corridorHalfW - P.roomD,
  southWall: P.corridorZ + P.corridorHalfW + P.roomD,
} as const;

/** Walkable 2-lane black steel switchback staircase tower directly North of Harald Barbershop. */
export const KOST_NSP_STAIR = {
  eastMinSx: -49.55,
  eastMaxSx: -48.2,
  westMinSx: -51.35,
  westMaxSx: -49.65,
  dividerMinSx: -49.66,
  dividerMaxSx: -49.54,
  /** South foot of East lane (Ground -> Mid 1 & L2 -> Mid 2). */
  southZ: -137.55,
  /** South top of West lane (Mid 1 -> L2 & Mid 2 -> L3) — North edge of the 1.29m Lorong Kecil. */
  westSouthZ: -137.45,
  /** Mid-landing edge where East & West lanes connect in a U-turn. */
  midZ: -139.2,
  /** North outer edge of stair cage. */
  northZ: -140.04,
  /** Floor-landing South edge flush with Harald Barbershop North wall — South edge of the Lorong Kecil. */
  landingSouthZ: -136.16,
  mid1Offset: 2.55,
  mid2Offset: 6.8,
} as const;

/** East / West sx bounds of back-corridor room `index` (0 = next to the East cross-hallway). */
export function kostNspRoomSx(index: number): { east: number; west: number } {
  const east = P.roomsEastSx - index * P.roomW;
  return { east, west: east - P.roomW };
}

export interface KostNspBoxSx {
  minSx: number;
  maxSx: number;
  minZ: number;
  maxZ: number;
}

export type KostNspRoomKind = 'north' | 'south' | 'front';

export interface KostNspRoomDef {
  number: number;
  storey: 0 | 1;
  floorOffset: number;
  kind: KostNspRoomKind;
  westSx: number;
  eastSx: number;
  minZ: number;
  maxZ: number;
  door:
    | { wall: 'south' | 'north'; westSx: number; eastSx: number; z: number }
    | { wall: 'west'; sx: number; minZ: number; maxZ: number };
  bed: KostNspBoxSx;
  desk: KostNspBoxSx;
  wardrobe: KostNspBoxSx;
  /** True when the room uses a compact bedside nightstand instead of a full desk + chair. */
  compactNightstand?: boolean;
  spawn: {
    sx: number;
    z: number;
    yawFacingDoor: number;
  };
}

/** Z partition boundaries separating the 3 front windowed bedrooms (Bay 3 North, Bay 2 Center, Bay 1 South). */
export const KOST_NSP_FRONT_PARTITIONS_Z = [-133.96, -130.98] as const;

function buildAllKostNspRooms(): readonly KostNspRoomDef[] {
  const rooms: KostNspRoomDef[] = [];
  for (const storey of [0, 1] as const) {
    const floorOffset = storey === 0 ? P.floor2Offset : P.floor3Offset;
    const baseNum = storey === 0 ? 0 : 11;

    // 1. North back row (Rooms 01-04 on L2, 12-15 on L3)
    for (let i = 0; i < P.roomsPerSide; i += 1) {
      const { east, west } = kostNspRoomSx(i);
      const minZ = KOST_NSP_Z.northWall;
      const maxZ = KOST_NSP_Z.corridorMin;
      const dEast = east - 0.35;
      const dWest = dEast - P.doorW;
      rooms.push({
        number: baseNum + i + 1,
        storey,
        floorOffset,
        kind: 'north',
        westSx: west,
        eastSx: east,
        minZ,
        maxZ,
        door: { wall: 'south', westSx: dWest, eastSx: dEast, z: maxZ },
        bed: { minSx: west + 0.1, maxSx: west + 1.05, minZ: minZ + 0.12, maxZ: minZ + 2.12 },
        desk: { minSx: west + 1.2, maxSx: west + 2.2, minZ: minZ + 0.1, maxZ: minZ + 0.65 },
        wardrobe: { minSx: east - 0.55, maxSx: east - 0.1, minZ: minZ + 0.65, maxZ: minZ + 1.6 },
        spawn: {
          sx: west + 1.65,
          z: minZ + 2.13,
          yawFacingDoor: Math.PI,
        },
      });
    }

    // 2. South back row (Rooms 05-08 on L2, 16-19 on L3)
    for (let i = 0; i < P.roomsPerSide; i += 1) {
      const { east, west } = kostNspRoomSx(i);
      const minZ = KOST_NSP_Z.corridorMax;
      const maxZ = KOST_NSP_Z.southWall;
      const dEast = east - 0.35;
      const dWest = dEast - P.doorW;
      rooms.push({
        number: baseNum + P.roomsPerSide + i + 1,
        storey,
        floorOffset,
        kind: 'south',
        westSx: west,
        eastSx: east,
        minZ,
        maxZ,
        door: { wall: 'north', westSx: dWest, eastSx: dEast, z: minZ },
        bed: { minSx: west + 0.1, maxSx: west + 1.05, minZ: maxZ - 2.12, maxZ: maxZ - 0.12 },
        desk: { minSx: west + 1.2, maxSx: west + 2.2, minZ: maxZ - 0.65, maxZ: maxZ - 0.1 },
        wardrobe: { minSx: east - 0.55, maxSx: east - 0.1, minZ: maxZ - 1.6, maxZ: maxZ - 0.65 },
        spawn: {
          sx: west + 1.65,
          z: maxZ - 2.13,
          yawFacingDoor: 0,
        },
      });
    }

    // 3. East front windowed bedrooms behind Harald Barbershop's 3 balcony bays (Rooms 09-11 on L2, 20-22 on L3)
    const frontSpecs: ReadonlyArray<{
      number: number;
      minZ: number;
      maxZ: number;
      doorZ: number;
      bed: KostNspBoxSx;
      desk: KostNspBoxSx;
      wardrobe: KostNspBoxSx;
      compactNightstand?: boolean;
      spawnSx: number;
    }> = [
      // South Bay 1 (Rooms 09 & 20)
      {
        number: baseNum + 9,
        minZ: KOST_NSP_FRONT_PARTITIONS_Z[1],
        maxZ: KOST_NSP_Z.southWall,
        doorZ: -129.3,
        bed: { minSx: -53.45, maxSx: -51.55, minZ: -128.62, maxZ: -127.82 },
        desk: { minSx: -52.85, maxSx: -51.85, minZ: -130.86, maxZ: -130.36 },
        wardrobe: { minSx: -54.02, maxSx: -53.55, minZ: -130.86, maxZ: -130.08 },
        spawnSx: -52.85,
      },
      // Center Bay 2 (Rooms 10 & 21)
      {
        number: baseNum + 10,
        minZ: KOST_NSP_FRONT_PARTITIONS_Z[0],
        maxZ: KOST_NSP_FRONT_PARTITIONS_Z[1],
        doorZ: -132.4,
        bed: { minSx: -53.45, maxSx: -51.55, minZ: -131.82, maxZ: -131.08 },
        desk: { minSx: -52.85, maxSx: -51.85, minZ: -133.84, maxZ: -133.34 },
        wardrobe: { minSx: -54.02, maxSx: -53.55, minZ: -133.84, maxZ: -133.1 },
        spawnSx: -52.85,
      },
      // North Bay 3 (Rooms 11 & 22)
      {
        number: baseNum + 11,
        minZ: KOST_NSP_Z.northWall,
        maxZ: KOST_NSP_FRONT_PARTITIONS_Z[0],
        doorZ: -135.0,
        bed: { minSx: -52.42, maxSx: -51.56, minZ: -135.95, maxZ: -134.15 },
        desk: { minSx: -53.25, maxSx: -52.65, minZ: -136.06, maxZ: -135.62 },
        wardrobe: { minSx: -53.98, maxSx: -53.52, minZ: -134.48, maxZ: -134.06 },
        compactNightstand: true,
        spawnSx: -53.15,
      },
    ];

    for (const fs of frontSpecs) {
      rooms.push({
        number: fs.number,
        storey,
        floorOffset,
        kind: 'front',
        westSx: P.frontRoomsWestSx,
        eastSx: P.eastSx,
        minZ: fs.minZ,
        maxZ: fs.maxZ,
        door: {
          wall: 'west',
          sx: P.frontRoomsWestSx,
          minZ: fs.doorZ - P.doorW / 2,
          maxZ: fs.doorZ + P.doorW / 2,
        },
        bed: fs.bed,
        desk: fs.desk,
        wardrobe: fs.wardrobe,
        compactNightstand: fs.compactNightstand,
        spawn: {
          sx: fs.spawnSx,
          z: fs.doorZ,
          yawFacingDoor: Math.PI / 2,
        },
      });
    }
  }
  return rooms;
}

/** All 22 accessible Kost Premium NSP rooms across Lantai 2 (01-11) & Lantai 3 (12-22). */
export const KOST_NSP_ROOMS: readonly KostNspRoomDef[] = buildAllKostNspRooms();

export interface KostNspBedPoseSx {
  readonly roomNumber: number;
  readonly storey: 0 | 1;
  readonly floorOffset: number;
  readonly minSx: number;
  readonly maxSx: number;
  readonly minZ: number;
  readonly maxZ: number;
  readonly centerSx: number;
  readonly centerZ: number;
  readonly pillowSx: number;
  readonly pillowZ: number;
  /** Yaw facing from pillow toward the foot of the bed (matches Three.js camera & avatar yaw). */
  readonly yaw: number;
  /** Safe standing wake-up fallback inside the same room (clear of bed collider). */
  readonly wakeSx: number;
  readonly wakeZ: number;
  readonly wakeYaw: number;
}

/**
 * Exact supine bed sleep poses for all 22 Kost Premium NSP rooms, matching KostNspBuilder's
 * headboard/pillow/blanket orientation 1:1.
 */
export const KOST_NSP_BED_POSES_SX: readonly KostNspBedPoseSx[] = KOST_NSP_ROOMS.map((r) => {
  const B = r.bed;
  const bedW = B.maxSx - B.minSx;
  const bedD = B.maxZ - B.minZ;
  const centerSx = (B.minSx + B.maxSx) / 2;
  const centerZ = (B.minZ + B.maxZ) / 2;

  let pillowSx = centerSx;
  let pillowZ = centerZ;
  let yaw = Math.PI;

  if (bedD >= bedW) {
    const headAtMinZ = r.kind !== 'south';
    if (headAtMinZ) {
      pillowZ = B.minZ + 0.34;
      yaw = Math.PI;
    } else {
      pillowZ = B.maxZ - 0.34;
      yaw = 0;
    }
  } else {
    pillowSx = B.maxSx - 0.34;
    yaw = Math.PI / 2;
  }

  return {
    roomNumber: r.number,
    storey: r.storey,
    floorOffset: r.floorOffset,
    minSx: B.minSx,
    maxSx: B.maxSx,
    minZ: B.minZ,
    maxZ: B.maxZ,
    centerSx,
    centerZ,
    pillowSx,
    pillowZ,
    yaw,
    wakeSx: r.spawn.sx,
    wakeZ: r.spawn.z,
    wakeYaw: r.spawn.yawFacingDoor,
  };
});

const DEFAULT_SPAWN_ROOM_DEF = KOST_NSP_ROOMS.find((r) => r.number === P.spawnRoom.number)!;
const SPAWN_SX = kostNspRoomSx(P.spawnRoom.index);

/** Door of default Room 03: in the corridor wall, at the East end of the room. */
export const KOST_NSP_SPAWN_DOOR = {
  eastSx: SPAWN_SX.east - 0.35,
  westSx: SPAWN_SX.east - 0.35 - P.doorW,
  z: KOST_NSP_Z.corridorMin,
} as const;

/** Furniture footprints of default Room 03 (sx / z bounds), preserved for backwards compatibility. */
export const KOST_NSP_SPAWN_ROOM = {
  eastSx: DEFAULT_SPAWN_ROOM_DEF.eastSx,
  westSx: DEFAULT_SPAWN_ROOM_DEF.westSx,
  minZ: DEFAULT_SPAWN_ROOM_DEF.minZ,
  maxZ: DEFAULT_SPAWN_ROOM_DEF.maxZ,
  bed: DEFAULT_SPAWN_ROOM_DEF.bed,
  desk: DEFAULT_SPAWN_ROOM_DEF.desk,
  wardrobe: DEFAULT_SPAWN_ROOM_DEF.wardrobe,
} as const;

/**
 * Default wake-up pose: standing on the rug in the middle of Room 03 on Lantai 2, facing the open door (+Z).
 * `yawFacingDoor` assumes yaw 0 looks along -Z (three.js camera default), so +Z is PI.
 */
export const KOST_NSP_SPAWN_SX = {
  sx: DEFAULT_SPAWN_ROOM_DEF.spawn.sx,
  z: DEFAULT_SPAWN_ROOM_DEF.spawn.z,
  yawFacingDoor: DEFAULT_SPAWN_ROOM_DEF.spawn.yawFacingDoor,
} as const;

/**
 * Deterministically assigns a unique Kost room index (0..21 across Lantai 2 & Lantai 3) for `playerId`.
 * When `occupiedRoomNumbers` is supplied, linearly probes for the first unoccupied room so up to 22
 * simultaneous players never spawn stacked inside the same room.
 */
export function selectKostRoomIndexForPlayer(
  playerId?: string,
  occupiedRoomNumbers?: Iterable<number>
): number {
  const total = KOST_NSP_ROOMS.length;
  const defaultIdx = Math.max(0, KOST_NSP_ROOMS.findIndex((r) => r.number === P.spawnRoom.number));
  let startIdx = defaultIdx;
  if (playerId && playerId.trim().length > 0) {
    // FNV-1a 32-bit hash for uniform distribution across all 22 Kost rooms
    let hash = 0x811c9dc5;
    for (let i = 0; i < playerId.length; i += 1) {
      hash ^= playerId.charCodeAt(i);
      hash = Math.imul(hash, 0x01000193) >>> 0;
    }
    startIdx = hash % total;
  }
  if (!occupiedRoomNumbers) {
    return startIdx;
  }
  const occupied = new Set<number>(occupiedRoomNumbers);
  for (let offset = 0; offset < total; offset += 1) {
    const idx = (startIdx + offset) % total;
    if (!occupied.has(KOST_NSP_ROOMS[idx].number)) {
      return idx;
    }
  }
  return startIdx;
}

export interface KostNspColliderSx {
  id: string;
  minSx: number;
  maxSx: number;
  minZ: number;
  maxZ: number;
}

const HALF_T = P.wallT / 2 + 0.03;
const S = KOST_NSP_STAIR;

function boundsOf(b: KostNspBoxSx): KostNspBoxSx {
  return { minSx: b.minSx, maxSx: b.maxSx, minZ: b.minZ, maxZ: b.maxZ };
}

/** Shared perimeter colliders for Lantai 2 & Lantai 3 (open to all 22 rooms, North Lorong Kecil & stair shaft). */
const UPPER_SHELL_COLLIDERS_SX: readonly KostNspColliderSx[] = [
  // West back wall of the Kost building
  { id: 'west-wall', minSx: P.westSx - P.wallT, maxSx: P.westSx, minZ: KOST_NSP_Z.northWall - P.wallT, maxZ: KOST_NSP_Z.southWall + P.wallT },
  // South outer wall (under back rooms, interior N-S hallway & South front bedroom)
  { id: 'south-outer-wall', minSx: P.westSx - P.wallT, maxSx: P.eastSx + 0.15, minZ: KOST_NSP_Z.southWall, maxZ: KOST_NSP_Z.southWall + 0.22 },
  // East exterior window wall of the 3 front bedrooms (blocks walking out through windows onto Harald balcony)
  { id: 'east-outer-wall', minSx: P.eastSx, maxSx: P.eastSx + 0.18, minZ: KOST_NSP_Z.northWall - 0.05, maxZ: KOST_NSP_Z.southWall + 0.05 },
  // North outer wall behind back rooms (West to roomsEastSx; leaves Lorong Kecil opening roomsEastSx..frontRoomsWestSx open!)
  { id: 'north-outer-wall-rooms', minSx: P.westSx - P.wallT, maxSx: P.roomsEastSx + HALF_T, minZ: KOST_NSP_Z.northWall - 0.22, maxZ: KOST_NSP_Z.northWall + HALF_T },
  // North outer wall of North front bedroom (South wall of the Lorong Kecil)
  { id: 'north-outer-wall-front', minSx: P.frontRoomsWestSx - HALF_T, maxSx: P.eastSx + 0.15, minZ: KOST_NSP_Z.northWall - HALF_T, maxZ: KOST_NSP_Z.northWall + HALF_T },
  // End walls closing back rooms off from the interior N-S hallway at roomsEastSx
  { id: 'back-north-east-end', minSx: P.roomsEastSx - HALF_T, maxSx: P.roomsEastSx + HALF_T, minZ: KOST_NSP_Z.northWall, maxZ: KOST_NSP_Z.corridorMin + HALF_T },
  { id: 'back-south-east-end', minSx: P.roomsEastSx - HALF_T, maxSx: P.roomsEastSx + HALF_T, minZ: KOST_NSP_Z.corridorMax - HALF_T, maxZ: KOST_NSP_Z.southWall },
  // West stub walls between roomsWestSx and westSx along corridor
  { id: 'corridor-west-stub-n', minSx: P.westSx - P.wallT, maxSx: P.roomsWestSx, minZ: KOST_NSP_Z.northWall, maxZ: KOST_NSP_Z.corridorMin + HALF_T },
  { id: 'corridor-west-stub-s', minSx: P.westSx - P.wallT, maxSx: P.roomsWestSx, minZ: KOST_NSP_Z.corridorMax - HALF_T, maxZ: KOST_NSP_Z.southWall },
  // Stair lobby / Lorong Kecil West end wall (continuing roomsEastSx North to the Lorong Kecil North wall)
  { id: 'stair-lobby-west', minSx: P.roomsEastSx - 0.22, maxSx: P.roomsEastSx, minZ: S.westSouthZ - 0.2, maxZ: KOST_NSP_Z.northWall + 0.05 },
  // Lorong Kecil North wall from interior N-S hallway East to the West stair lane edge
  { id: 'stair-lobby-north', minSx: P.roomsEastSx - 0.22, maxSx: S.westMinSx + 0.02, minZ: S.westSouthZ - 0.18, maxZ: S.westSouthZ + 0.02 },
  // Stair shaft North cage wall
  { id: 'stair-shaft-north', minSx: S.westMinSx - 0.2, maxSx: S.eastMaxSx + 0.18, minZ: S.northZ - 0.2, maxZ: S.northZ },
  // Stair shaft East iron cage wall
  { id: 'stair-shaft-east', minSx: S.eastMaxSx, maxSx: S.eastMaxSx + 0.2, minZ: S.northZ - 0.15, maxZ: S.landingSouthZ + 0.15 },
  // South safety railing of stair landing East of the Lorong Kecil mouth
  { id: 'stair-landing-south', minSx: P.eastSx, maxSx: S.eastMaxSx + 0.18, minZ: S.landingSouthZ - 0.06, maxZ: S.landingSouthZ + 0.14 },
  // Center divider handrail between East stair lane & West stair lane (extends flush to landing edge)
  { id: 'stair-center-divider', minSx: S.dividerMinSx, maxSx: S.dividerMaxSx, minZ: S.midZ, maxZ: S.westSouthZ + 0.02 },
  // West wall of the West stair lane north of the Lorong Kecil opening
  { id: 'stair-west-wall', minSx: S.westMinSx - 0.18, maxSx: S.westMinSx, minZ: S.northZ, maxZ: S.westSouthZ + 0.02 },
];

function buildFloorRoomColliders(storey: 0 | 1): KostNspColliderSx[] {
  const out: KostNspColliderSx[] = [...UPPER_SHELL_COLLIDERS_SX];
  const floorRooms = KOST_NSP_ROOMS.filter((r) => r.storey === storey);
  const tag = storey === 0 ? 'l2' : 'l3';

  // Interior partition walls between adjacent back-row rooms (3 partitions per side)
  for (let i = 1; i < P.roomsPerSide; i += 1) {
    const px = P.roomsEastSx - i * P.roomW;
    out.push({
      id: `${tag}-part-north-${i}`,
      minSx: px - HALF_T,
      maxSx: px + HALF_T,
      minZ: KOST_NSP_Z.northWall,
      maxZ: KOST_NSP_Z.corridorMin,
    });
    out.push({
      id: `${tag}-part-south-${i}`,
      minSx: px - HALF_T,
      maxSx: px + HALF_T,
      minZ: KOST_NSP_Z.corridorMax,
      maxZ: KOST_NSP_Z.southWall,
    });
  }

  // Interior partition walls between the 3 East front bedrooms
  for (let i = 0; i < KOST_NSP_FRONT_PARTITIONS_Z.length; i += 1) {
    const pz = KOST_NSP_FRONT_PARTITIONS_Z[i];
    out.push({
      id: `${tag}-part-front-${i}`,
      minSx: P.frontRoomsWestSx,
      maxSx: P.eastSx,
      minZ: pz - HALF_T,
      maxZ: pz + HALF_T,
    });
  }

  // Per-room doorway wall segments (leaving exact 0.90m open doorway) + furniture colliders
  for (const r of floorRooms) {
    const rId = `room${String(r.number).padStart(2, '0')}`;
    if (r.door.wall === 'west') {
      const xLine = r.door.sx;
      out.push({
        id: `${rId}-door-wall-north`,
        minSx: xLine - HALF_T,
        maxSx: xLine + HALF_T,
        minZ: r.minZ,
        maxZ: r.door.minZ,
      });
      out.push({
        id: `${rId}-door-wall-south`,
        minSx: xLine - HALF_T,
        maxSx: xLine + HALF_T,
        minZ: r.door.maxZ,
        maxZ: r.maxZ,
      });
    } else {
      const zLine = r.door.z;
      out.push({
        id: `${rId}-front-wall-west`,
        minSx: r.westSx,
        maxSx: r.door.westSx,
        minZ: zLine - HALF_T,
        maxZ: zLine + HALF_T,
      });
      out.push({
        id: `${rId}-front-wall-east`,
        minSx: r.door.eastSx,
        maxSx: r.eastSx,
        minZ: zLine - HALF_T,
        maxZ: zLine + HALF_T,
      });
    }
    out.push({ id: `${rId}-bed`, ...boundsOf(r.bed) });
    out.push({ id: `${rId}-desk`, ...boundsOf(r.desk) });
    out.push({ id: `${rId}-wardrobe`, ...boundsOf(r.wardrobe) });
  }

  if (storey === 1) {
    // Guard rail across East stair lane on Lantai 3 so player only descends via West lane (Flight 2B)
    out.push({
      id: 'l3-east-lane-guard',
      minSx: S.eastMinSx - 0.1,
      maxSx: S.eastMaxSx + 0.1,
      minZ: S.southZ - 0.12,
      maxZ: S.southZ + 0.08,
    });
  }
  return out;
}

/** Lantai 2 colliders: all 11 rooms (01-11) open, furnished, and walkable. */
export const KOST_NSP_L2_COLLIDERS_SX: readonly KostNspColliderSx[] = buildFloorRoomColliders(0);

/** Lantai 3 colliders: all 11 rooms (12-22) open, furnished, and walkable, plus East lane guard rail. */
export const KOST_NSP_L3_COLLIDERS_SX: readonly KostNspColliderSx[] = buildFloorRoomColliders(1);

/** Mid-staircase colliders: tight shaft cage + center divider keeping player cleanly in-lane while climbing/descending. */
export const KOST_NSP_STAIR_COLLIDERS_SX: readonly KostNspColliderSx[] = [
  { id: 'stair-mid-north', minSx: S.westMinSx - 0.2, maxSx: S.eastMaxSx + 0.18, minZ: S.northZ - 0.2, maxZ: S.northZ },
  { id: 'stair-mid-east', minSx: S.eastMaxSx, maxSx: S.eastMaxSx + 0.2, minZ: S.northZ - 0.15, maxZ: S.landingSouthZ + 0.15 },
  { id: 'stair-mid-west-shaft', minSx: S.westMinSx - 0.2, maxSx: S.westMinSx, minZ: S.northZ - 0.15, maxZ: S.westSouthZ + 0.02 },
  { id: 'stair-mid-lobby-north', minSx: P.roomsEastSx - 0.22, maxSx: S.westMinSx + 0.02, minZ: S.westSouthZ - 0.18, maxZ: S.westSouthZ + 0.02 },
  { id: 'stair-mid-lobby-west', minSx: P.roomsEastSx - 0.22, maxSx: P.roomsEastSx, minZ: S.westSouthZ, maxZ: S.landingSouthZ + 0.2 },
  { id: 'stair-mid-south', minSx: P.frontRoomsWestSx, maxSx: S.eastMaxSx + 0.18, minZ: S.landingSouthZ - 0.06, maxZ: S.landingSouthZ + 0.14 },
  { id: 'stair-mid-divider', minSx: S.dividerMinSx, maxSx: S.dividerMaxSx, minZ: S.midZ, maxZ: S.westSouthZ + 0.02 },
];

/** Backwards-compatible alias pointing to the Lantai 2 (spawn floor) collider list. */
export const KOST_NSP_COLLIDERS_SX = KOST_NSP_L2_COLLIDERS_SX;

/** True anywhere inside the Kost Premium NSP horizontal footprint (building, balconies & black steel stair tower). */
export function isInKostNspFootprintSx(sx: number, z: number): boolean {
  return sx >= P.westSx - 0.5 && sx <= -47.9 && z >= -140.4 && z <= -127.2;
}

/** True inside the 2-lane Kost Premium NSP steel switchback staircase shaft & transition threshold. */
export function isOnKostNspStairSx(sx: number, z: number): boolean {
  return (
    sx >= S.westMinSx - 0.2 &&
    sx <= S.eastMaxSx + 0.2 &&
    z >= S.northZ - 0.15 &&
    z <= S.westSouthZ + 0.25
  );
}

/** True on the Kost Premium NSP upper floor slabs (corridors, rooms, balconies, stair landing). */
export function isOnKostNspFloorSx(sx: number, z: number): boolean {
  return sx >= P.westSx - 0.3 && sx <= -48.1 && z >= -140.2 && z <= KOST_NSP_Z.southWall + 0.3;
}

/**
 * Returns the exact walkable floor Y for Kost Premium NSP (Lantai 2, Lantai 3, and the 2-lane black steel
 * switchback staircase) given street-space `(sx, z)`, the player's `currentGroundY`, and sidewalk height `swY`.
 * Returns `null` when the player is on Ground Floor (Harald Barbershop / sidewalk) outside the stair entry.
 */
export function getKostNspGroundY(
  sx: number,
  z: number,
  currentGroundY: number,
  swY: number
): number | null {
  if (!isInKostNspFootprintSx(sx, z)) return null;

  const yL2 = swY + P.floor2Offset;
  const yL3 = swY + P.floor3Offset;

  // 1. Inside the 2-lane black steel switchback stair shaft (z = -140.15 .. -137.15)
  if (sx >= S.westMinSx - 0.15 && sx <= S.eastMaxSx + 0.15 && z >= S.northZ - 0.12 && z <= S.westSouthZ + 0.05) {
    let cand1: number;
    let cand2: number;
    if (z <= S.midZ) {
      // Mid-landings connecting East & West lanes
      cand1 = swY + S.mid1Offset;
      cand2 = swY + S.mid2Offset;
    } else if (sx >= S.dividerMinSx) {
      // East lane: climbs North from southZ (-137.35) to midZ (-139.20)
      const t = Math.max(0, Math.min(1, (S.southZ - z) / (S.southZ - S.midZ)));
      cand1 = swY + t * S.mid1Offset;
      cand2 = yL2 + t * (S.mid2Offset - P.floor2Offset);
    } else {
      // West lane: climbs South from midZ (-139.20) to westSouthZ (-137.20)
      const t = Math.max(0, Math.min(1, (z - S.midZ) / (S.westSouthZ - S.midZ)));
      cand1 = swY + S.mid1Offset + t * (P.floor2Offset - S.mid1Offset);
      cand2 = swY + S.mid2Offset + t * (P.floor3Offset - S.mid2Offset);
    }
    const d1 = Math.abs(cand1 - currentGroundY);
    const d2 = Math.abs(cand2 - currentGroundY);
    const best = d1 <= d2 ? cand1 : cand2;
    const bestDist = Math.min(d1, d2);
    if (bestDist <= 1.9) {
      return best;
    }
    // Ground-level entry mouth at foot of East lane
    if (currentGroundY < swY + 1.2 && sx >= S.dividerMinSx && z >= S.southZ - 0.45) {
      return cand1;
    }
    return null;
  }

  // 2. Stair landing connecting West/East stair lanes to Cross-Hallway (z = -137.20 .. -136.15)
  if (sx >= P.roomsEastSx - 0.18 && sx <= S.eastMaxSx + 0.15 && z > S.westSouthZ && z <= S.landingSouthZ + 0.12) {
    if (currentGroundY >= swY + 6.6) return yL3;
    if (currentGroundY >= swY + 3.2) return yL2;
    if (currentGroundY >= swY + 1.5 && sx < S.dividerMinSx) return yL2;
    return null;
  }

  // 3. Main Kost Premium NSP Lantai 2 & Lantai 3 building + Harald front balconies
  if (sx >= P.westSx - 0.25 && sx <= P.balconyEastSx + 0.2 && z >= KOST_NSP_Z.northWall - 0.2 && z <= KOST_NSP_Z.southWall + 0.2) {
    if (currentGroundY >= swY + 6.8) return yL3;
    if (currentGroundY >= swY + 3.2) return yL2;
    return null;
  }

  return null;
}
