/**
 * Plan of Kost Premium NSP on Lantai 2 & Lantai 3 directly above Harald Barbershop & Eatery
 * (world z = -127.5 .. -140.1, sx = -67.5 .. -49.74), reached from Jl. Dipati Ukur via the
 * walkable 2-lane matte-black steel switchback staircase tower (`UnikomNorthKostNspTower`).
 *
 * Coordinates are "street x" (sx = world x - DIPATI_UKUR_SHIFT_X) and world z, like the rest of the corridor
 * builders. Pure data: shared by the 3D builder, the colliders, the ground query and the spawn pose.
 */
export const KOST_NSP_PLAN = {
  /** Centre line of the central corridor on Lantai 2 & Lantai 3 (aligned to Harald's center balcony bay). */
  corridorZ: -131.95,
  corridorHalfW: 0.88,
  /** Front balcony railing plane, balcony gallery wall, room east/west edges, rear wall (sx). */
  balconyEastSx: -49.85,
  eastSx: -51.45,
  roomsEastSx: -53.2,
  roomsWestSx: -67.2,
  westSx: -67.5,
  roomW: 2.8,
  roomD: 3.35,
  roomsPerSide: 5,
  storeys: 2,
  storeyH: 3.4,
  ceilingH: 3.1,
  /** Floor offsets above sidewalk (SW_Y): flush with Harald Barbershop Floors 2 & 3 balconies. */
  floor2Offset: 5.1,
  floor3Offset: 8.5,
  wallT: 0.15,
  doorW: 0.9,
  doorH: 2.05,
  /** The player's room: room 03 on Lantai 2 (North -Z side, index 2 from East cross-hallway). */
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
  southZ: -137.35,
  /** South top of West lane (Mid 1 -> L2 & Mid 2 -> L3). */
  westSouthZ: -137.2,
  /** Mid-landing edge where East & West lanes connect in a U-turn. */
  midZ: -139.2,
  /** North outer edge of stair cage. */
  northZ: -140.04,
  /** Floor-landing South edge connecting into the Cross-Hallway. */
  landingSouthZ: -136.15,
  mid1Offset: 2.55,
  mid2Offset: 6.8,
} as const;

/** East / West sx bounds of room `index` (0 = next to the East cross-hallway). */
export function kostNspRoomSx(index: number): { east: number; west: number } {
  const east = P.roomsEastSx - index * P.roomW;
  return { east, west: east - P.roomW };
}

const SPAWN_SX = kostNspRoomSx(P.spawnRoom.index);

/** Door of the player's room 03: in the corridor wall, at the East end of the room. */
export const KOST_NSP_SPAWN_DOOR = {
  eastSx: SPAWN_SX.east - 0.35,
  westSx: SPAWN_SX.east - 0.35 - P.doorW,
  z: KOST_NSP_Z.corridorMin,
} as const;

/** Furniture footprints of the player's room 03 (sx / z bounds), used for both geometry and colliders. */
export const KOST_NSP_SPAWN_ROOM = {
  eastSx: SPAWN_SX.east,
  westSx: SPAWN_SX.west,
  minZ: KOST_NSP_Z.northWall,
  maxZ: KOST_NSP_Z.corridorMin,
  bed: {
    minSx: SPAWN_SX.west + 0.1,
    maxSx: SPAWN_SX.west + 1.05,
    minZ: KOST_NSP_Z.northWall + 0.12,
    maxZ: KOST_NSP_Z.northWall + 2.12,
  },
  desk: {
    minSx: SPAWN_SX.west + 1.2,
    maxSx: SPAWN_SX.west + 2.2,
    minZ: KOST_NSP_Z.northWall + 0.1,
    maxZ: KOST_NSP_Z.northWall + 0.65,
  },
  wardrobe: {
    minSx: SPAWN_SX.east - 0.55,
    maxSx: SPAWN_SX.east - 0.1,
    minZ: KOST_NSP_Z.northWall + 0.65,
    maxZ: KOST_NSP_Z.northWall + 1.6,
  },
} as const;

/**
 * Where the player wakes up: standing on the rug in the middle of room 03 on Lantai 2, facing the open door (+Z).
 * `yawFacingDoor` assumes yaw 0 looks along -Z (three.js camera default), so +Z is PI.
 */
export const KOST_NSP_SPAWN_SX = {
  sx: SPAWN_SX.west + 1.65,
  z: KOST_NSP_Z.northWall + 2.13,
  yawFacingDoor: Math.PI,
} as const;

export interface KostNspColliderSx {
  id: string;
  minSx: number;
  maxSx: number;
  minZ: number;
  maxZ: number;
}

const HALF_T = P.wallT / 2 + 0.03;
const R = KOST_NSP_SPAWN_ROOM;
const S = KOST_NSP_STAIR;

function boundsOf(b: { minSx: number; maxSx: number; minZ: number; maxZ: number }) {
  return { minSx: b.minSx, maxSx: b.maxSx, minZ: b.minZ, maxZ: b.maxZ };
}

/** Shared perimeter colliders for Lantai 2 & Lantai 3 (balcony railing, gallery wall around open center portal, stair lobby). */
const UPPER_SHELL_COLLIDERS_SX: readonly KostNspColliderSx[] = [
  // West back wall of the Kost building
  { id: 'west-wall', minSx: P.westSx - P.wallT, maxSx: P.westSx, minZ: KOST_NSP_Z.northWall - P.wallT, maxZ: KOST_NSP_Z.southWall + P.wallT },
  // South outer wall (under rooms & across cross-hallway to balcony)
  { id: 'south-outer-wall', minSx: P.westSx - P.wallT, maxSx: P.balconyEastSx + 0.2, minZ: KOST_NSP_Z.southWall, maxZ: KOST_NSP_Z.southWall + 0.22 },
  // Front balcony steel railing overlooking Harald Barbershop & Jl. Dipati Ukur
  { id: 'balcony-railing', minSx: P.balconyEastSx, maxSx: P.balconyEastSx + 0.2, minZ: KOST_NSP_Z.northWall - 0.15, maxZ: KOST_NSP_Z.southWall + 0.15 },
  // Gallery wall at eastSx (-51.45) split cleanly around the open center balcony portal (corridorMin .. corridorMax)
  { id: 'gallery-wall-south', minSx: P.eastSx - HALF_T, maxSx: P.eastSx + HALF_T, minZ: KOST_NSP_Z.corridorMax, maxZ: KOST_NSP_Z.southWall + 0.1 },
  { id: 'gallery-wall-north', minSx: P.eastSx - HALF_T, maxSx: P.eastSx + HALF_T, minZ: KOST_NSP_Z.northWall - 0.1, maxZ: KOST_NSP_Z.corridorMin },
  // North balcony end rail so player cannot step off the North edge of Harald's balcony into empty air
  { id: 'balcony-north-end', minSx: P.eastSx, maxSx: P.balconyEastSx + 0.2, minZ: KOST_NSP_Z.northWall - 0.2, maxZ: KOST_NSP_Z.northWall + 0.04 },
  // Stair lobby West wall (continuing roomsEastSx North to the stair tower back wall)
  { id: 'stair-lobby-west', minSx: P.roomsEastSx - 0.22, maxSx: P.roomsEastSx, minZ: S.northZ - 0.15, maxZ: KOST_NSP_Z.northWall + 0.05 },
  // Stair lobby North wall closing the Cross-Hallway end west of the West stair lane so player cannot walk into void
  { id: 'stair-lobby-north', minSx: P.roomsEastSx - 0.22, maxSx: S.westMinSx + 0.02, minZ: S.westSouthZ - 0.18, maxZ: S.westSouthZ + 0.02 },
  // Stair shaft North cage wall
  { id: 'stair-shaft-north', minSx: P.roomsEastSx - 0.2, maxSx: S.eastMaxSx + 0.18, minZ: S.northZ - 0.2, maxZ: S.northZ },
  // Stair shaft East iron cage wall
  { id: 'stair-shaft-east', minSx: S.eastMaxSx, maxSx: S.eastMaxSx + 0.2, minZ: S.northZ - 0.15, maxZ: S.landingSouthZ + 0.15 },
  // South edge of stair landing East of the cross-hallway (closes gap between stair landing and Harald balcony)
  { id: 'stair-landing-south', minSx: P.eastSx, maxSx: S.eastMaxSx + 0.18, minZ: S.landingSouthZ - 0.06, maxZ: S.landingSouthZ + 0.14 },
  // Center divider handrail between East stair lane & West stair lane (extends flush to landing edge)
  { id: 'stair-center-divider', minSx: S.dividerMinSx, maxSx: S.dividerMaxSx, minZ: S.midZ, maxZ: S.westSouthZ + 0.02 },
  // West wall of the West stair lane north of the landing opening
  { id: 'stair-west-wall', minSx: S.westMinSx - 0.18, maxSx: S.westMinSx, minZ: S.northZ, maxZ: S.westSouthZ + 0.02 },
];

/** Lantai 2 colliders: South rooms 06-10 solid, North rooms 01-02 & 04-05 solid, Room 03 open & furnished. */
export const KOST_NSP_L2_COLLIDERS_SX: readonly KostNspColliderSx[] = [
  ...UPPER_SHELL_COLLIDERS_SX,
  // South row (rooms 06-10): solid block from corridor to south wall
  { id: 'south-rooms', minSx: P.westSx - P.wallT, maxSx: P.roomsEastSx, minZ: KOST_NSP_Z.corridorMax, maxZ: KOST_NSP_Z.southWall },
  // North row either side of Room 03
  { id: 'north-rooms-east', minSx: R.eastSx, maxSx: P.roomsEastSx, minZ: KOST_NSP_Z.northWall, maxZ: KOST_NSP_Z.corridorMin },
  { id: 'north-rooms-west', minSx: P.westSx - P.wallT, maxSx: R.westSx, minZ: KOST_NSP_Z.northWall, maxZ: KOST_NSP_Z.corridorMin },
  // Room 03 back wall, corridor wall either side of the open door, and furniture
  { id: 'room03-back-wall', minSx: R.westSx, maxSx: R.eastSx, minZ: KOST_NSP_Z.northWall - HALF_T, maxZ: KOST_NSP_Z.northWall + HALF_T },
  { id: 'room03-front-wall-west', minSx: R.westSx, maxSx: KOST_NSP_SPAWN_DOOR.westSx, minZ: KOST_NSP_Z.corridorMin - HALF_T, maxZ: KOST_NSP_Z.corridorMin + HALF_T },
  { id: 'room03-front-wall-east', minSx: KOST_NSP_SPAWN_DOOR.eastSx, maxSx: R.eastSx, minZ: KOST_NSP_Z.corridorMin - HALF_T, maxZ: KOST_NSP_Z.corridorMin + HALF_T },
  { id: 'room03-bed', ...boundsOf(R.bed) },
  { id: 'room03-desk', ...boundsOf(R.desk) },
  { id: 'room03-wardrobe', ...boundsOf(R.wardrobe) },
];

/** Lantai 3 colliders: all 10 rooms (11-20) closed solid blocks, open corridor & balcony, East lane guard rail. */
export const KOST_NSP_L3_COLLIDERS_SX: readonly KostNspColliderSx[] = [
  ...UPPER_SHELL_COLLIDERS_SX,
  { id: 'l3-south-rooms', minSx: P.westSx - P.wallT, maxSx: P.roomsEastSx, minZ: KOST_NSP_Z.corridorMax, maxZ: KOST_NSP_Z.southWall },
  { id: 'l3-north-rooms', minSx: P.westSx - P.wallT, maxSx: P.roomsEastSx, minZ: KOST_NSP_Z.northWall, maxZ: KOST_NSP_Z.corridorMin },
  // Guard rail across East stair lane on Lantai 3 so player only descends via West lane (Flight 2B)
  { id: 'l3-east-lane-guard', minSx: S.eastMinSx - 0.1, maxSx: S.eastMaxSx + 0.1, minZ: S.southZ - 0.12, maxZ: S.southZ + 0.08 },
];

/** Mid-staircase colliders: tight shaft cage + center divider keeping player cleanly in-lane while climbing/descending. */
export const KOST_NSP_STAIR_COLLIDERS_SX: readonly KostNspColliderSx[] = [
  { id: 'stair-mid-north', minSx: P.roomsEastSx - 0.2, maxSx: S.eastMaxSx + 0.18, minZ: S.northZ - 0.2, maxZ: S.northZ },
  { id: 'stair-mid-east', minSx: S.eastMaxSx, maxSx: S.eastMaxSx + 0.2, minZ: S.northZ - 0.15, maxZ: S.landingSouthZ + 0.15 },
  { id: 'stair-mid-west-shaft', minSx: S.westMinSx - 0.2, maxSx: S.westMinSx, minZ: S.northZ - 0.15, maxZ: S.westSouthZ + 0.02 },
  { id: 'stair-mid-lobby-north', minSx: P.roomsEastSx - 0.22, maxSx: S.westMinSx + 0.02, minZ: S.westSouthZ - 0.18, maxZ: S.westSouthZ + 0.02 },
  { id: 'stair-mid-lobby-west', minSx: P.roomsEastSx - 0.22, maxSx: P.roomsEastSx, minZ: S.westSouthZ, maxZ: S.landingSouthZ + 0.2 },
  { id: 'stair-mid-south', minSx: P.eastSx, maxSx: S.eastMaxSx + 0.18, minZ: S.landingSouthZ - 0.06, maxZ: S.landingSouthZ + 0.14 },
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
