import { WORKSTATION_IDS, type WorkstationId } from '../store/workstationRegistry';

export const ROOM_WIDTH = 10.4; // X: -5.20 .. +5.20 (4 desk columns with 3 wider walkways; 0 walkway on outer left/right walls)
export const ROOM_DEPTH = 14.8; // Z: -7.40 .. +7.40
export const ROOM_HEIGHT = 3.2;

export const PLAYER_EYE_HEIGHT = 1.66;
export const PLAYER_RADIUS = 0.3;

export const SPAWN_POSE = {
  x: 0,
  y: PLAYER_EYE_HEIGHT,
  z: 5.9,
  yaw: 0,
  pitch: -0.06,
} as const;

export const DESK_WIDTH = 1.4;
export const DESK_DEPTH = 0.76;
export const DESK_TOP_Y = 0.74;

export const MONITOR_SCREEN_WIDTH = 0.512;
export const MONITOR_SCREEN_HEIGHT = 0.288;
export const MONITOR_LOCAL_POS = { x: -0.12, y: 0.965, z: -0.1 } as const;
export const MONITOR_TILT_X = -0.05; // subtle upward tilt facing operator

export interface WorkstationSlot {
  pcId: WorkstationId;
  row: number; // 0..3 (front to back)
  col: number; // 0..3 (left to right)
  x: number;
  z: number;
  monitorWorldPos: { x: number; y: number; z: number };
  operatorCamPos: { x: number; y: number; z: number };
  operatorLookAt: { x: number; y: number; z: number };
  approachPos: { x: number; y: number; z: number };
}

// Col 0 (-4.45) & Col 3 (+4.45) sit flush against West (-5.20) & East (+5.20) walls (0 outer gap);
// 3 generous walkable aisles sit between the 4 columns at x = -2.96, x = 0.00, and x = +2.96 (~1.54m-1.58m wide each).
export const COL_X = [-4.45, -1.47, 1.47, 4.45] as const;
export const AISLE_X = [-2.96, 0.0, 2.96] as const;
export const ROW_Z = [-4.3, -1.6, 1.1, 3.8] as const;

export const CEILING_LAMP_POSITIONS: readonly (readonly [number, number])[] = [
  [-3.7, -5.5], // North-West corner
  [3.7, -5.5], // North-East corner
  [-3.7, 5.5], // South-West corner
  [3.7, 5.5], // South-East corner
] as const;

export const GLASS_DOOR_BOUNDS = {
  x: -3.75,
  halfWidth: 0.59,
  z: ROOM_DEPTH / 2,
} as const;

export const LECTURER_SEAT_POSE = {
  pos: { x: 3.7, y: 1.24, z: -6.78 },
  lookAt: { x: 0.4, y: 1.08, z: 1.2 },
} as const;

export const WORKSTATION_SLOTS: readonly WorkstationSlot[] = WORKSTATION_IDS.map((pcId, index) => {
  const row = Math.floor(index / 4);
  const col = index % 4;
  const x = COL_X[col];
  const z = ROW_Z[row];

  return {
    pcId,
    row,
    col,
    x,
    z,
    monitorWorldPos: {
      x: x + MONITOR_LOCAL_POS.x,
      y: MONITOR_LOCAL_POS.y,
      z: z + MONITOR_LOCAL_POS.z,
    },
    operatorCamPos: {
      x: x - 0.09,
      y: 1.015,
      z: z + 0.52,
    },
    operatorLookAt: {
      x: x - 0.1,
      y: 0.915,
      z: z - 0.1,
    },
    approachPos: {
      x: x - 0.1,
      y: PLAYER_EYE_HEIGHT,
      z: z + 1.15,
    },
  };
});

export function getWorkstationSlot(pcId: WorkstationId): WorkstationSlot {
  return WORKSTATION_SLOTS.find((s) => s.pcId === pcId) ?? WORKSTATION_SLOTS[0];
}

export interface AabbCollider2D {
  id: string;
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

export const LAB_COLLIDERS: readonly AabbCollider2D[] = [
  // Room interior perimeter walls (10.4m x 14.8m classroom)
  { id: 'wall-north', minX: -5.6, maxX: 5.6, minZ: -7.7, maxZ: -7.22 },
  { id: 'wall-south', minX: -5.6, maxX: 5.6, minZ: 7.22, maxZ: 7.7 },
  { id: 'wall-west', minX: -5.5, maxX: -5.08, minZ: -7.7, maxZ: 7.7 },
  { id: 'wall-east', minX: 5.08, maxX: 5.5, minZ: -7.7, maxZ: 7.7 },
  // Rear-right 42U server rack (tucked into South-East corner)
  { id: 'server-rack', minX: 4.24, maxX: 5.14, minZ: 6.5, maxZ: 7.36 },
  // Rear-right wooden storage cabinet (lemari kayu beside server rack)
  { id: 'wooden-cabinet', minX: 2.7, maxX: 4.14, minZ: 6.68, maxZ: 7.36 },
  // Front-right lecturer desk & chair (meja dosen)
  { id: 'lecturer-desk', minX: 2.75, maxX: 4.55, minZ: -7.2, maxZ: -5.75 },
  // 16 desks + 16 chairs
  ...WORKSTATION_SLOTS.flatMap<AabbCollider2D>((slot) => [
    {
      id: `desk-${slot.pcId}`,
      minX: slot.x - DESK_WIDTH / 2,
      maxX: slot.x + DESK_WIDTH / 2,
      minZ: slot.z - DESK_DEPTH / 2,
      maxZ: slot.z + DESK_DEPTH / 2,
    },
    {
      id: `chair-${slot.pcId}`,
      minX: slot.x - 0.31,
      maxX: slot.x + 0.07,
      minZ: slot.z + 0.35,
      maxZ: slot.z + 0.73,
    },
  ]),
];

export const LAB_COLLIDERS_DOOR_OPEN: readonly AabbCollider2D[] = [
  ...LAB_COLLIDERS.filter((c) => c.id !== 'wall-south'),
  // South wall split around Rear-Left Glass Doorway (x: -4.34 .. -3.16)
  { id: 'wall-south-left', minX: -5.6, maxX: GLASS_DOOR_BOUNDS.x - GLASS_DOOR_BOUNDS.halfWidth, minZ: 7.22, maxZ: 7.7 },
  { id: 'wall-south-right', minX: GLASS_DOOR_BOUNDS.x + GLASS_DOOR_BOUNDS.halfWidth, maxX: 5.6, minZ: 7.22, maxZ: 7.7 },
  // Exterior hallway corridor bounds behind doorway
  { id: 'corridor-west', minX: -5.6, maxX: -4.24, minZ: 7.35, maxZ: 10.2 },
  { id: 'corridor-east', minX: -3.26, maxX: -2.0, minZ: 7.35, maxZ: 10.2 },
  { id: 'corridor-back', minX: -5.6, maxX: -2.0, minZ: 8.55, maxZ: 10.2 },
];

function intersectsAny(
  x: number,
  z: number,
  radius: number,
  colliders: readonly AabbCollider2D[]
): boolean {
  for (let i = 0; i < colliders.length; i += 1) {
    const c = colliders[i];
    if (
      x + radius > c.minX &&
      x - radius < c.maxX &&
      z + radius > c.minZ &&
      z - radius < c.maxZ
    ) {
      return true;
    }
  }
  return false;
}

/**
 * Resolves 2D XZ player movement against AABB colliders with smooth wall/desk sliding.
 */
export function resolvePlayerMovement(
  currentX: number,
  currentZ: number,
  targetX: number,
  targetZ: number,
  radius: number = PLAYER_RADIUS,
  colliders: readonly AabbCollider2D[] = LAB_COLLIDERS,
  glassDoorOpen = false
): { x: number; z: number } {
  const activeColliders =
    glassDoorOpen && colliders === LAB_COLLIDERS ? LAB_COLLIDERS_DOOR_OPEN : colliders;
  let nextX = currentX;
  let nextZ = currentZ;

  if (!intersectsAny(targetX, nextZ, radius, activeColliders)) {
    nextX = targetX;
  }
  if (!intersectsAny(nextX, targetZ, radius, activeColliders)) {
    nextZ = targetZ;
  }

  return { x: nextX, z: nextZ };
}
