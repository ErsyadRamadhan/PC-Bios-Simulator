import {
  GLASS_DOOR_BOUNDS,
  PLAYER_EYE_HEIGHT,
  PLAYER_RADIUS,
  type AabbCollider2D,
} from './labLayout';

export type WorldLocation = 'LAB' | 'BETUAH';

export interface PlayerPose {
  x: number;
  y: number;
  z: number;
  yaw: number;
  pitch: number;
}

export const BETUAH_ORIGIN = {
  x: 40,
  z: 0,
} as const;

export const BETUAH_WIDTH = 10.4;
export const BETUAH_DEPTH = 12.0;
export const BETUAH_L1_HEIGHT = 3.2;
export const BETUAH_SLAB_THICKNESS = 0.14;
export const BETUAH_L2_FLOOR_Y = BETUAH_L1_HEIGHT + BETUAH_SLAB_THICKNESS; // 3.34
export const BETUAH_L2_HEIGHT = 3.0;
export const BETUAH_ROOF_Y = BETUAH_L2_FLOOR_Y + BETUAH_L2_HEIGHT; // 6.34

export const BETUAH_BOUNDS = {
  minX: BETUAH_ORIGIN.x - BETUAH_WIDTH / 2, // 34.8
  maxX: BETUAH_ORIGIN.x + BETUAH_WIDTH / 2, // 45.2
  minZ: -BETUAH_DEPTH / 2, // -6.0
  maxZ: BETUAH_DEPTH / 2, // 6.0
} as const;

// Stairs run along the north wall (back of L1, bottom of L2 sketch):
// Bottom step at Back-Right (x = 44.65, y = 0), top landing at Back-Center (x = 41.15, y = BETUAH_L2_FLOOR_Y).
export const BETUAH_STAIR_BOUNDS = {
  bottomX: 44.65,
  topX: 41.15,
  minZ: -5.85,
  maxZ: -4.62,
  stepCount: 14,
} as const;

// Doorway connecting Betuah L1 entrance to Lab UNIKOM return portal
export const BETUAH_ENTRANCE_BOUNDS = {
  x: BETUAH_ORIGIN.x,
  z: BETUAH_BOUNDS.maxZ,
  halfWidth: 1.15,
} as const;

// Lab exit trigger region right outside/in front of RearLeftGlassDoor
export const LAB_EXIT_PORTAL_TRIGGER = {
  x: GLASS_DOOR_BOUNDS.x,
  z: GLASS_DOOR_BOUNDS.z,
  radius: 1.65,
} as const;

// Betuah L1 entrance trigger region for returning to Lab UNIKOM
export const BETUAH_EXIT_PORTAL_TRIGGER = {
  x: BETUAH_ENTRANCE_BOUNDS.x,
  z: BETUAH_ENTRANCE_BOUNDS.z - 0.15,
  radius: 1.65,
} as const;

export const BETUAH_SPAWN_POSE: PlayerPose = {
  x: BETUAH_ORIGIN.x,
  y: PLAYER_EYE_HEIGHT,
  z: 4.95,
  yaw: 0,
  pitch: -0.04,
};

export const LAB_RETURN_POSE: PlayerPose = {
  x: GLASS_DOOR_BOUNDS.x,
  y: PLAYER_EYE_HEIGHT,
  z: 6.35,
  yaw: 0,
  pitch: -0.04,
};

export interface RectFurnitureSpec {
  id: string;
  x: number;
  z: number;
  width: number;
  depth: number;
}

// Lantai 1: 4 square brown tables (front-left) + 1 long vertical brown table (front-right)
export const BETUAH_L1_SQUARE_TABLES: readonly RectFurnitureSpec[] = [
  { id: 'l1-tbl-fl-1', x: 36.2, z: 4.2, width: 1.08, depth: 1.08 },
  { id: 'l1-tbl-fl-2', x: 38.1, z: 4.2, width: 1.08, depth: 1.08 },
  { id: 'l1-tbl-fl-3', x: 36.2, z: 2.2, width: 1.08, depth: 1.08 },
  { id: 'l1-tbl-fl-4', x: 38.1, z: 2.2, width: 1.08, depth: 1.08 },
];

export const BETUAH_L1_RIGHT_TABLE: RectFurnitureSpec = {
  id: 'l1-tbl-fr-long',
  x: 43.65,
  z: 3.15,
  width: 1.12,
  depth: 3.2,
};

// Lantai 1: Yellow L-shaped Etalase Makanan & Blue Kulkas
export const BETUAH_L1_ETALASE_FRONT: RectFurnitureSpec = {
  id: 'l1-etalase-front',
  x: 37.05,
  z: 0.15,
  width: 4.4,
  depth: 0.72,
};

export const BETUAH_L1_ETALASE_SIDE: RectFurnitureSpec = {
  id: 'l1-etalase-side',
  x: 38.9,
  z: -2.05,
  width: 0.72,
  depth: 4.4,
};

export const BETUAH_L1_KULKAS: RectFurnitureSpec = {
  id: 'l1-kulkas',
  x: 40.05,
  z: -4.85,
  width: 1.05,
  depth: 1.7,
};

// Lantai 2: Looking South (+Z) from Tangga kebawah:
// Left = +X (43.5..45.2), Right = -X (34.8..36.6)
export const BETUAH_L2_LEFT_TABLES: readonly RectFurnitureSpec[] = [
  { id: 'l2-tbl-left-top', x: 44.2, z: 4.65, width: 1.02, depth: 1.02 },
  { id: 'l2-tbl-left-mid', x: 44.15, z: 1.35, width: 1.02, depth: 2.3 },
  { id: 'l2-tbl-left-low', x: 44.15, z: -2.05, width: 1.02, depth: 2.15 },
];

export const BETUAH_L2_CENTER_TABLES: readonly RectFurnitureSpec[] = [
  // Row 1 (nearest stairs)
  { id: 'l2-tbl-c1a', x: 41.4, z: -0.95, width: 1.75, depth: 0.9 },
  { id: 'l2-tbl-c1b', x: 39.05, z: -0.95, width: 2.15, depth: 0.9 },
  // Row 2 (middle)
  { id: 'l2-tbl-c2a', x: 41.4, z: 1.85, width: 1.75, depth: 0.9 },
  { id: 'l2-tbl-c2b', x: 39.05, z: 1.85, width: 2.15, depth: 0.9 },
  // Row 3 (far/top wall)
  { id: 'l2-tbl-c3a', x: 41.4, z: 4.55, width: 1.75, depth: 0.9 },
  { id: 'l2-tbl-c3b', x: 39.05, z: 4.55, width: 2.15, depth: 0.9 },
];

export const BETUAH_L2_RIGHT_TABLES: readonly RectFurnitureSpec[] = [
  { id: 'l2-tbl-right-1', x: 36.05, z: 4.7, width: 1.02, depth: 1.02 },
  { id: 'l2-tbl-right-2', x: 36.05, z: 2.8, width: 1.02, depth: 1.02 },
  { id: 'l2-tbl-right-3', x: 36.05, z: 0.9, width: 1.02, depth: 1.02 },
];

// Lantai 2 exterior annexes extending west (-X)
export const BETUAH_L2_DISHWASH_BOUNDS = {
  minX: 31.3,
  maxX: 34.8,
  minZ: -3.35,
  maxZ: -0.35,
  doorMinZ: -2.55,
  doorMaxZ: -1.15,
} as const;

export const BETUAH_L2_WC_BOUNDS = {
  minX: 31.3,
  maxX: 34.8,
  minZ: -5.95,
  maxZ: -3.45,
  doorCenterZ: -4.65,
  doorHalfWidth: 0.48,
} as const;

function rectToCollider(spec: RectFurnitureSpec, pad = 0.08): AabbCollider2D {
  return {
    id: spec.id,
    minX: spec.x - spec.width / 2 - pad,
    maxX: spec.x + spec.width / 2 + pad,
    minZ: spec.z - spec.depth / 2 - pad,
    maxZ: spec.z + spec.depth / 2 + pad,
  };
}

export const BETUAH_L1_COLLIDERS: readonly AabbCollider2D[] = [
  ...BETUAH_L1_SQUARE_TABLES.map((t) => rectToCollider(t, 0.14)),
  rectToCollider(BETUAH_L1_RIGHT_TABLE, 0.14),
  rectToCollider(BETUAH_L1_ETALASE_FRONT, 0.06),
  rectToCollider(BETUAH_L1_ETALASE_SIDE, 0.06),
  rectToCollider(BETUAH_L1_KULKAS, 0.06),
  // Keep north wall stair guardrail on dining-room side except open entry at Back-Right (x >= 44.0)
  {
    id: 'l1-stair-guardrail',
    minX: BETUAH_STAIR_BOUNDS.topX - 0.15,
    maxX: 43.95,
    minZ: BETUAH_STAIR_BOUNDS.maxZ - 0.08,
    maxZ: BETUAH_STAIR_BOUNDS.maxZ + 0.12,
  },
];

const BETUAH_L2_BASE_COLLIDERS: readonly AabbCollider2D[] = [
  // Stairwell bulkhead box at bottom-left (+X, -Z) of L2
  {
    id: 'l2-stairwell-box',
    minX: 43.45,
    maxX: BETUAH_BOUNDS.maxX,
    minZ: BETUAH_BOUNDS.minZ,
    maxZ: -4.45,
  },
  // Guardrail along stairwell opening (except open exit/entry at x in [40.5, 41.65])
  {
    id: 'l2-stair-rail',
    minX: 41.68,
    maxX: 43.55,
    minZ: BETUAH_STAIR_BOUNDS.maxZ - 0.08,
    maxZ: BETUAH_STAIR_BOUNDS.maxZ + 0.14,
  },
  ...BETUAH_L2_LEFT_TABLES.map((t) => rectToCollider(t, 0.12)),
  ...BETUAH_L2_CENTER_TABLES.map((t) => rectToCollider(t, 0.12)),
  ...BETUAH_L2_RIGHT_TABLES.map((t) => rectToCollider(t, 0.12)),
  // Dishwashing sink counter along far-west wall
  {
    id: 'l2-dishwash-counter',
    minX: BETUAH_L2_DISHWASH_BOUNDS.minX,
    maxX: BETUAH_L2_DISHWASH_BOUNDS.minX + 0.85,
    minZ: BETUAH_L2_DISHWASH_BOUNDS.minZ + 0.15,
    maxZ: BETUAH_L2_DISHWASH_BOUNDS.maxZ - 0.15,
  },
  // WC toilet & sink fixtures
  {
    id: 'l2-wc-toilet',
    minX: BETUAH_L2_WC_BOUNDS.minX + 0.05,
    maxX: BETUAH_L2_WC_BOUNDS.minX + 0.9,
    minZ: BETUAH_L2_WC_BOUNDS.minZ + 0.08,
    maxZ: BETUAH_L2_WC_BOUNDS.minZ + 0.9,
  },
  {
    id: 'l2-wc-sink',
    minX: BETUAH_L2_WC_BOUNDS.minX + 0.2,
    maxX: BETUAH_L2_WC_BOUNDS.minX + 1.15,
    minZ: BETUAH_L2_WC_BOUNDS.maxZ - 0.72,
    maxZ: BETUAH_L2_WC_BOUNDS.maxZ - 0.05,
  },
  // Wall segments between main L2 west wall (x=34.8) and annexes
  {
    id: 'l2-west-wall-north-of-wc',
    minX: BETUAH_BOUNDS.minX - 0.12,
    maxX: BETUAH_BOUNDS.minX + 0.12,
    minZ: BETUAH_BOUNDS.minZ,
    maxZ: BETUAH_L2_WC_BOUNDS.doorCenterZ - BETUAH_L2_WC_BOUNDS.doorHalfWidth,
  },
  {
    id: 'l2-west-wall-between-wc-dishwash',
    minX: BETUAH_BOUNDS.minX - 0.12,
    maxX: BETUAH_BOUNDS.minX + 0.12,
    minZ: BETUAH_L2_WC_BOUNDS.doorCenterZ + BETUAH_L2_WC_BOUNDS.doorHalfWidth,
    maxZ: BETUAH_L2_DISHWASH_BOUNDS.doorMinZ,
  },
  {
    id: 'l2-west-wall-south-of-dishwash',
    minX: BETUAH_BOUNDS.minX - 0.12,
    maxX: BETUAH_BOUNDS.minX + 0.12,
    minZ: BETUAH_L2_DISHWASH_BOUNDS.doorMaxZ,
    maxZ: BETUAH_BOUNDS.maxZ,
  },
];

export const BETUAH_L2_COLLIDERS_WC_CLOSED: readonly AabbCollider2D[] = [
  ...BETUAH_L2_BASE_COLLIDERS,
  {
    id: 'l2-wc-door-closed',
    minX: BETUAH_BOUNDS.minX - 0.12,
    maxX: BETUAH_BOUNDS.minX + 0.12,
    minZ: BETUAH_L2_WC_BOUNDS.doorCenterZ - BETUAH_L2_WC_BOUNDS.doorHalfWidth,
    maxZ: BETUAH_L2_WC_BOUNDS.doorCenterZ + BETUAH_L2_WC_BOUNDS.doorHalfWidth,
  },
];

export const BETUAH_L2_COLLIDERS_WC_OPEN: readonly AabbCollider2D[] =
  BETUAH_L2_BASE_COLLIDERS;

export function isOnStairwellFootprint(x: number, z: number): boolean {
  return (
    x >= BETUAH_STAIR_BOUNDS.topX - 0.35 &&
    x <= BETUAH_STAIR_BOUNDS.bottomX + 0.35 &&
    z >= BETUAH_STAIR_BOUNDS.minZ - 0.15 &&
    z <= BETUAH_STAIR_BOUNDS.maxZ + 0.15
  );
}

export function getBetuahStairElevation(x: number): number {
  const span = BETUAH_STAIR_BOUNDS.bottomX - BETUAH_STAIR_BOUNDS.topX;
  if (span <= 0) return 0;
  const t = Math.max(0, Math.min(1, (BETUAH_STAIR_BOUNDS.bottomX - x) / span));
  return t * BETUAH_L2_FLOOR_Y;
}

export function isNearLabExitDoor(x: number, z: number): boolean {
  const dx = x - LAB_EXIT_PORTAL_TRIGGER.x;
  const dz = z - LAB_EXIT_PORTAL_TRIGGER.z;
  return dx * dx + dz * dz <= LAB_EXIT_PORTAL_TRIGGER.radius * LAB_EXIT_PORTAL_TRIGGER.radius;
}

export function isNearBetuahEntrance(x: number, z: number, floor: 1 | 2): boolean {
  if (floor !== 1) return false;
  const dx = x - BETUAH_EXIT_PORTAL_TRIGGER.x;
  const dz = z - BETUAH_EXIT_PORTAL_TRIGGER.z;
  return dx * dx + dz * dz <= BETUAH_EXIT_PORTAL_TRIGGER.radius * BETUAH_EXIT_PORTAL_TRIGGER.radius;
}

function clampPlayerAgainstColliders(
  x: number,
  z: number,
  colliders: readonly AabbCollider2D[],
  radius: number,
): { x: number; z: number } {
  let px = x;
  let pz = z;

  for (let pass = 0; pass < 2; pass++) {
    for (const c of colliders) {
      const nearestX = Math.max(c.minX, Math.min(px, c.maxX));
      const nearestZ = Math.max(c.minZ, Math.min(pz, c.maxZ));
      const dx = px - nearestX;
      const dz = pz - nearestZ;
      const distSq = dx * dx + dz * dz;
      if (distSq >= radius * radius) continue;

      if (distSq > 1e-8) {
        const dist = Math.sqrt(distSq);
        const push = radius - dist;
        px += (dx / dist) * push;
        pz += (dz / dist) * push;
      } else {
        const leftPen = Math.abs(px - c.minX);
        const rightPen = Math.abs(c.maxX - px);
        const topPen = Math.abs(pz - c.minZ);
        const bottomPen = Math.abs(c.maxZ - pz);
        const minPen = Math.min(leftPen, rightPen, topPen, bottomPen);
        if (minPen === leftPen) px = c.minX - radius;
        else if (minPen === rightPen) px = c.maxX + radius;
        else if (minPen === topPen) pz = c.minZ - radius;
        else pz = c.maxZ + radius;
      }
    }
  }

  return { x: px, z: pz };
}

function clampL1Bounds(x: number, z: number, radius: number): { x: number; z: number } {
  let px = Math.max(
    BETUAH_BOUNDS.minX + radius,
    Math.min(BETUAH_BOUNDS.maxX - radius, x),
  );
  let pz = Math.max(BETUAH_BOUNDS.minZ + radius, z);

  // Allow stepping onto exterior porch right outside Pintu Masuk L1
  const inDoorway =
    px >= BETUAH_ENTRANCE_BOUNDS.x - (BETUAH_ENTRANCE_BOUNDS.halfWidth - radius * 0.4) &&
    px <= BETUAH_ENTRANCE_BOUNDS.x + (BETUAH_ENTRANCE_BOUNDS.halfWidth - radius * 0.4);
  const maxPorchZ = inDoorway ? BETUAH_BOUNDS.maxZ + 1.5 : BETUAH_BOUNDS.maxZ - radius;
  pz = Math.min(maxPorchZ, pz);

  if (pz > BETUAH_BOUNDS.maxZ - radius && !inDoorway) {
    px = Math.max(
      BETUAH_ENTRANCE_BOUNDS.x - (BETUAH_ENTRANCE_BOUNDS.halfWidth - radius * 0.4),
      Math.min(
        BETUAH_ENTRANCE_BOUNDS.x + (BETUAH_ENTRANCE_BOUNDS.halfWidth - radius * 0.4),
        px,
      ),
    );
  }
  return { x: px, z: pz };
}

function clampL2Bounds(
  curX: number,
  x: number,
  z: number,
  wcDoorOpen: boolean,
  radius: number
): { x: number; z: number } {
  const pxMax = BETUAH_BOUNDS.maxX - radius;
  const pzMax = BETUAH_BOUNDS.maxZ - radius;
  const pzMin = BETUAH_BOUNDS.minZ + radius;

  const inDishwashOpening =
    z >= BETUAH_L2_DISHWASH_BOUNDS.doorMinZ + radius * 0.4 &&
    z <= BETUAH_L2_DISHWASH_BOUNDS.doorMaxZ - radius * 0.4;
  const inWcOpening =
    wcDoorOpen &&
    z >= BETUAH_L2_WC_BOUNDS.doorCenterZ - (BETUAH_L2_WC_BOUNDS.doorHalfWidth - radius * 0.35) &&
    z <= BETUAH_L2_WC_BOUNDS.doorCenterZ + (BETUAH_L2_WC_BOUNDS.doorHalfWidth - radius * 0.35);

  const alreadyInsideWc = curX < BETUAH_BOUNDS.minX && z <= -3.4;
  const alreadyInsideDishwash = curX < BETUAH_BOUNDS.minX && z > -3.4;

  let pxMin = BETUAH_BOUNDS.minX + radius;
  if (alreadyInsideWc || inWcOpening) {
    pxMin = BETUAH_L2_WC_BOUNDS.minX + radius;
  } else if (alreadyInsideDishwash || inDishwashOpening) {
    pxMin = BETUAH_L2_DISHWASH_BOUNDS.minX + radius;
  }

  let px = Math.max(pxMin, Math.min(pxMax, x));
  let pz = Math.max(pzMin, Math.min(pzMax, z));

  // If inside west annex, also clamp Z within that annex
  if (px < BETUAH_BOUNDS.minX) {
    if (z <= -3.4) {
      pz = Math.max(
        BETUAH_L2_WC_BOUNDS.minZ + radius,
        Math.min(BETUAH_L2_WC_BOUNDS.maxZ - radius, pz),
      );
    } else {
      pz = Math.max(
        BETUAH_L2_DISHWASH_BOUNDS.minZ + radius,
        Math.min(BETUAH_L2_DISHWASH_BOUNDS.maxZ - radius, pz),
      );
    }
  }

  return { x: px, z: pz };
}

export interface BetuahMoveResult {
  x: number;
  y: number;
  z: number;
  floor: 1 | 2;
}

export function resolveBetuahMovement(
  curX: number,
  curY: number,
  curZ: number,
  dx: number,
  dz: number,
  wcDoorOpen: boolean,
  radius = PLAYER_RADIUS,
): BetuahMoveResult {
  const curFloorHeight = Math.max(0, curY - PLAYER_EYE_HEIGHT);
  const nearUpperFloor = curFloorHeight >= BETUAH_L2_FLOOR_Y * 0.55;
  const targetX = curX + dx;
  const targetZ = curZ + dz;

  const onStairs = isOnStairwellFootprint(targetX, targetZ) || isOnStairwellFootprint(curX, curZ);

  if (onStairs && isOnStairwellFootprint(targetX, targetZ)) {
    const stairX = Math.max(
      BETUAH_STAIR_BOUNDS.topX - 0.35,
      Math.min(BETUAH_STAIR_BOUNDS.bottomX + 0.35, targetX),
    );
    const stairZ = Math.max(
      BETUAH_STAIR_BOUNDS.minZ + radius * 0.5,
      Math.min(BETUAH_STAIR_BOUNDS.maxZ - radius * 0.5, targetZ),
    );
    const elev = getBetuahStairElevation(stairX);
    return {
      x: stairX,
      y: PLAYER_EYE_HEIGHT + elev,
      z: stairZ,
      floor: elev >= BETUAH_L2_FLOOR_Y * 0.5 ? 2 : 1,
    };
  }

  if (nearUpperFloor) {
    const c = clampPlayerAgainstColliders(
      targetX,
      targetZ,
      wcDoorOpen ? BETUAH_L2_COLLIDERS_WC_OPEN : BETUAH_L2_COLLIDERS_WC_CLOSED,
      radius,
    );
    const bounded = clampL2Bounds(curX, c.x, c.z, wcDoorOpen, radius);
    return {
      x: bounded.x,
      y: PLAYER_EYE_HEIGHT + BETUAH_L2_FLOOR_Y,
      z: bounded.z,
      floor: 2,
    };
  }

  const c = clampPlayerAgainstColliders(targetX, targetZ, BETUAH_L1_COLLIDERS, radius);
  const bounded = clampL1Bounds(c.x, c.z, radius);
  return {
    x: bounded.x,
    y: PLAYER_EYE_HEIGHT,
    z: bounded.z,
    floor: 1,
  };
}
