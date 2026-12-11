/**
 * Plan of Kost Premium NSP, the boarding house the player wakes up in.
 *
 * The real kost sits above and behind the shops beside Harald Barbershop and is reached through the black steel
 * stair tower and the narrow gang next to it. In the game the building is extended towards the back (West) of that
 * gang, as requested: two storeys of ten rooms (twenty rooms in total), a central corridor that lines up with the
 * gang, and the ground floor at sidewalk level so the way out to Jl. Dipati Ukur is one straight walk.
 *
 * Coordinates are "street x" (sx = world x - DIPATI_UKUR_SHIFT_X) and world z, like the rest of the corridor
 * builders. Pure data: shared by the 3D builder, the colliders, the ground query and the spawn pose.
 * Room sizes are ordinary Bandung kost sizes (3.0m x 3.3m); they are a design choice, not a survey.
 */
export const KOST_NSP_PLAN = {
  /** Centre line of the existing gang and of the corridor that continues it. */
  corridorZ: -140.93,
  corridorHalfW: 0.85,
  /** Entrance wall at the end of the gang, rooms, stair hall, back wall (sx). */
  eastSx: -56.0,
  roomsEastSx: -58.0,
  roomsWestSx: -73.0,
  westSx: -75.0,
  roomW: 3.0,
  roomD: 3.3,
  roomsPerSide: 5,
  storeys: 2,
  storeyH: 3.0,
  ceilingH: 2.75,
  wallT: 0.15,
  doorW: 0.9,
  doorH: 2.05,
  /** The player's room: third room on the North (-Z) side, counted from the entrance. */
  spawnRoom: { index: 2, side: -1 as const, number: 3 },
} as const;

const P = KOST_NSP_PLAN;

/** Corridor edges and outer walls in z. */
export const KOST_NSP_Z = {
  corridorMin: P.corridorZ - P.corridorHalfW,
  corridorMax: P.corridorZ + P.corridorHalfW,
  northWall: P.corridorZ - P.corridorHalfW - P.roomD,
  southWall: P.corridorZ + P.corridorHalfW + P.roomD,
} as const;

/** East / West sx bounds of room `index` (0 = next to the entrance). */
export function kostNspRoomSx(index: number): { east: number; west: number } {
  const east = P.roomsEastSx - index * P.roomW;
  return { east, west: east - P.roomW };
}

const SPAWN_SX = kostNspRoomSx(P.spawnRoom.index);

/** Door of the player's room: in the corridor wall, at the entrance end of the room. */
export const KOST_NSP_SPAWN_DOOR = {
  eastSx: SPAWN_SX.east - 0.35,
  westSx: SPAWN_SX.east - 0.35 - P.doorW,
  z: KOST_NSP_Z.corridorMin,
} as const;

/** Furniture footprints of the player's room (sx / z bounds), used for both geometry and colliders. */
export const KOST_NSP_SPAWN_ROOM = {
  eastSx: SPAWN_SX.east,
  westSx: SPAWN_SX.west,
  minZ: KOST_NSP_Z.northWall,
  maxZ: KOST_NSP_Z.corridorMin,
  bed: { minSx: SPAWN_SX.west + 0.1, maxSx: SPAWN_SX.west + 1.05, minZ: KOST_NSP_Z.northWall + 0.12, maxZ: KOST_NSP_Z.northWall + 2.12 },
  desk: { minSx: SPAWN_SX.west + 1.25, maxSx: SPAWN_SX.west + 2.35, minZ: KOST_NSP_Z.northWall + 0.1, maxZ: KOST_NSP_Z.northWall + 0.65 },
  wardrobe: { minSx: SPAWN_SX.east - 0.65, maxSx: SPAWN_SX.east - 0.1, minZ: KOST_NSP_Z.northWall + 0.75, maxZ: KOST_NSP_Z.northWall + 1.85 },
} as const;

/**
 * Where the player wakes up: standing on the rug in the middle of room 03, facing the open door (+Z).
 * `yawFacingDoor` assumes yaw 0 looks along -Z (three.js camera default), so +Z is PI.
 */
export const KOST_NSP_SPAWN_SX = {
  sx: SPAWN_SX.west + 1.75,
  z: KOST_NSP_Z.northWall + 1.9,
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

/** Solid parts. Closed rooms are whole blocks; only the corridor, the stair hall front and room 03 are open. */
export const KOST_NSP_COLLIDERS_SX: readonly KostNspColliderSx[] = [
  // South row (rooms 06-10 + entrance-side wall): one block from the corridor to the outer wall
  { id: 'south-rooms', minSx: P.westSx - P.wallT, maxSx: P.eastSx + P.wallT, minZ: KOST_NSP_Z.corridorMax, maxZ: KOST_NSP_Z.southWall },
  // North row either side of the player's room
  { id: 'north-rooms-east', minSx: R.eastSx, maxSx: P.eastSx + P.wallT, minZ: KOST_NSP_Z.northWall, maxZ: KOST_NSP_Z.corridorMin },
  { id: 'north-rooms-west', minSx: P.westSx - P.wallT, maxSx: R.westSx, minZ: KOST_NSP_Z.northWall, maxZ: KOST_NSP_Z.corridorMin },
  // Player's room: back wall, and the corridor wall either side of the door
  { id: 'room03-back-wall', minSx: R.westSx, maxSx: R.eastSx, minZ: KOST_NSP_Z.northWall - HALF_T, maxZ: KOST_NSP_Z.northWall + HALF_T },
  { id: 'room03-front-wall-west', minSx: R.westSx, maxSx: KOST_NSP_SPAWN_DOOR.westSx, minZ: KOST_NSP_Z.corridorMin - HALF_T, maxZ: KOST_NSP_Z.corridorMin + HALF_T },
  { id: 'room03-front-wall-east', minSx: KOST_NSP_SPAWN_DOOR.eastSx, maxSx: R.eastSx, minZ: KOST_NSP_Z.corridorMin - HALF_T, maxZ: KOST_NSP_Z.corridorMin + HALF_T },
  { id: 'room03-bed', ...boundsOf(R.bed) },
  { id: 'room03-desk', ...boundsOf(R.desk) },
  { id: 'room03-wardrobe', ...boundsOf(R.wardrobe) },
  // Stair up to the second floor at the West end of the corridor (gated, not climbable) + back wall
  { id: 'stair-hall', minSx: P.westSx - P.wallT, maxSx: P.roomsWestSx + 0.2, minZ: KOST_NSP_Z.corridorMin, maxZ: KOST_NSP_Z.corridorMax },
  // South wall of the gang between the old stair-tower collider and the kost entrance
  { id: 'gang-south-wall', minSx: P.eastSx, maxSx: -52.0, minZ: KOST_NSP_Z.corridorMax - 0.05, maxZ: KOST_NSP_Z.corridorMax + 0.2 },
];

function boundsOf(b: { minSx: number; maxSx: number; minZ: number; maxZ: number }) {
  return { minSx: b.minSx, maxSx: b.maxSx, minZ: b.minZ, maxZ: b.maxZ };
}

/** True on the kost's ground floor slab (corridor, rooms, stair hall): flush with the sidewalk. */
export function isOnKostNspFloorSx(sx: number, z: number): boolean {
  return sx >= P.westSx - 0.3 && sx <= P.eastSx + 0.3 && z >= KOST_NSP_Z.northWall - 0.3 && z <= KOST_NSP_Z.southWall + 0.3;
}
