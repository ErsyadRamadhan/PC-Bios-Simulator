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

// Lantai 1 footprint (front street-side dining room)
export const BETUAH_BOUNDS = {
  minX: BETUAH_ORIGIN.x - BETUAH_WIDTH / 2, // 34.8
  maxX: BETUAH_ORIGIN.x + BETUAH_WIDTH / 2, // 45.2
  minZ: -BETUAH_DEPTH / 2, // -6.0
  maxZ: BETUAH_DEPTH / 2, // 6.0
} as const;

// Lantai 2 footprint (staggered NORTH behind L1, NOT stacked directly over L1)
export const BETUAH_L2_BOUNDS = {
  minX: BETUAH_BOUNDS.minX, // 34.8
  maxX: BETUAH_BOUNDS.maxX, // 45.2
  minZ: BETUAH_BOUNDS.minZ - BETUAH_DEPTH, // -18.0 (far north edge -> LUAR balcony)
  maxZ: BETUAH_BOUNDS.minZ, // -6.0 (connects to top of L1 rear stairs)
} as const;

// Lower flight of L-shaped stairs at Back-Right of L1:
// Climbs NORTH (-Z) from z = -3.46 (y = 0) up 3 steps to z = -4.60 (y = 0.72)
export const BETUAH_STAIR_LOWER_BOUNDS = {
  minX: 43.8,
  maxX: 45.12,
  bottomZ: -3.46,
  topZ: -4.6,
  stepCount: 3,
  midLandingY: 0.72,
} as const;

// Corner mid-landing (bordes sudut) where stairs turn 90 degrees West (-X)
export const BETUAH_STAIR_MID_LANDING_BOUNDS = {
  minX: 43.8,
  maxX: 45.12,
  minZ: -5.92,
  maxZ: -4.6,
  elevationY: 0.72,
} as const;

// Upper angled flight climbing WEST (-X) from corner mid-landing (x = 43.80, y = 0.72)
// up 11 steps to top landing (x = 40.90, y = BETUAH_L2_FLOOR_Y = 3.34)
export const BETUAH_STAIR_BOUNDS = {
  bottomX: 43.8,
  topX: 40.9,
  minZ: -5.92,
  maxZ: -4.68,
  stepCount: 11,
  startY: 0.72,
} as const;

// Flat top landing platform connecting the top step straight NORTH across z = -6.0 into L2
export const BETUAH_STAIR_LANDING_BOUNDS = {
  minX: 39.25,
  maxX: 40.9,
  minZ: -6.15,
  maxZ: -4.68,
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

// Lantai 1: 4 square brown tables (front-left) + 1 long vertical brown counter (Meja Kasir, front-right)
export const BETUAH_L1_SQUARE_TABLES: readonly RectFurnitureSpec[] = [
  { id: 'l1-tbl-fl-1', x: 36.25, z: 4.05, width: 1.08, depth: 1.08 },
  { id: 'l1-tbl-fl-2', x: 38.08, z: 4.05, width: 1.08, depth: 1.08 },
  { id: 'l1-tbl-fl-3', x: 36.25, z: 2.2, width: 1.08, depth: 1.08 },
  { id: 'l1-tbl-fl-4', x: 38.08, z: 2.2, width: 1.08, depth: 1.08 },
];

export const BETUAH_L1_RIGHT_TABLE: RectFurnitureSpec = {
  id: 'l1-tbl-fr-long',
  x: 43.82,
  z: 4.48,
  width: 0.76,
  depth: 1.64,
};

// Lantai 1: Wide Yellow L-shaped Etalase Makanan & Blue Kulkas
export const BETUAH_L1_ETALASE_FRONT: RectFurnitureSpec = {
  id: 'l1-etalase-front',
  x: 37.54,
  z: 0.25,
  width: 5.44,
  depth: 0.8,
};

export const BETUAH_L1_ETALASE_SIDE: RectFurnitureSpec = {
  id: 'l1-etalase-side',
  x: 39.86,
  z: -2.65,
  width: 0.8,
  depth: 5.0,
};

export const BETUAH_L1_KULKAS: RectFurnitureSpec = {
  id: 'l1-kulkas',
  x: 41.95,
  z: -4.14,
  width: 1.05,
  depth: 0.92,
};

export const BETUAH_L1_KERIPIK_RACK: RectFurnitureSpec = {
  id: 'l1-keripik-rack',
  x: 45.01,
  z: 2.85,
  width: 0.36,
  depth: 1.02,
};

// Lantai 2 (z in [-18.0, -6.0]), facing NORTH (-Z) toward -> LUAR balcony:
// Left = West (-X, open balcony with bamboo blinds), Right = East (+X, TV/Dishwash/WC)
export const BETUAH_L2_LEFT_TABLES: readonly RectFurnitureSpec[] = [
  { id: 'l2-tbl-left-top', x: 35.8, z: -16.9, width: 1.02, depth: 1.02 },
  { id: 'l2-tbl-left-mid', x: 35.85, z: -14.05, width: 1.02, depth: 2.3 },
  { id: 'l2-tbl-left-low', x: 35.85, z: -10.75, width: 1.02, depth: 2.15 },
];

export const BETUAH_L2_CENTER_TABLES: readonly RectFurnitureSpec[] = [
  // Row 0 (front section nearest South wall / Tangga kebawah) - paired flush like 1 long table
  { id: 'l2-tbl-c0a', x: 38.824, z: -10.1, width: 1.75, depth: 0.9 },
  { id: 'l2-tbl-c0b', x: 40.776, z: -10.1, width: 2.15, depth: 0.9 },
  // Row 1
  { id: 'l2-tbl-c1a', x: 38.824, z: -12.4, width: 1.75, depth: 0.9 },
  { id: 'l2-tbl-c1b', x: 40.776, z: -12.4, width: 2.15, depth: 0.9 },
  // Row 2 (middle)
  { id: 'l2-tbl-c2a', x: 38.824, z: -14.7, width: 1.75, depth: 0.9 },
  { id: 'l2-tbl-c2b', x: 40.776, z: -14.7, width: 2.15, depth: 0.9 },
  // Row 3 (hugs far north -> LUAR balcony parapet; stool rims ~18cm from wall)
  { id: 'l2-tbl-c3a', x: 38.824, z: -17.0, width: 1.75, depth: 0.9 },
  { id: 'l2-tbl-c3b', x: 40.776, z: -17.0, width: 2.15, depth: 0.9 },
];

export const BETUAH_L2_RIGHT_TABLES: readonly RectFurnitureSpec[] = [
  { id: 'l2-tbl-right-1', x: 44.12, z: -16.95, width: 1.02, depth: 1.02 },
  { id: 'l2-tbl-right-2', x: 44.12, z: -15.15, width: 1.02, depth: 1.02 },
  { id: 'l2-tbl-right-3', x: 44.12, z: -13.35, width: 1.02, depth: 1.02 },
  { id: 'l2-tbl-right-dishwash', x: 44.62, z: -9.58, width: 0.88, depth: 1.04 },
];

export const BETUAH_L2_CENTER_PILLAR = {
  x: 39.7,
  z: -8.9,
  size: 0.24,
} as const;

// Lantai 2 exterior annexes extending EAST (+X) on the right side of Image 2
export const BETUAH_L2_DISHWASH_BOUNDS = {
  minX: 45.2,
  maxX: 48.7,
  minZ: -12.0,
  maxZ: -9.0,
  doorMinZ: -11.75,
  doorMaxZ: -9.35,
} as const;

export const BETUAH_L2_DISHWASH_DIVIDER_BOUNDS = {
  minX: 45.08,
  maxX: 45.32,
  minZ: -10.18,
  maxZ: -9.35,
  height: 1.25,
} as const;

export const BETUAH_L2_WC_BOUNDS = {
  minX: 45.2,
  maxX: 50.2,
  minZ: -8.9,
  maxZ: -5.3,
  doorX: 46.2,
  doorCenterZ: -7.5,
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
  rectToCollider(BETUAH_L1_KERIPIK_RACK, 0.04),
  // Solid brown wooden under-stair foundation wall & West side of lower flight
  // leaving the South front mouth of the lower flight (x in [43.8, 45.12], z = -3.46) open
  {
    id: 'l1-stair-under-wall',
    minX: BETUAH_STAIR_BOUNDS.topX - 0.04,
    maxX: BETUAH_STAIR_LOWER_BOUNDS.minX + 0.04,
    minZ: BETUAH_BOUNDS.minZ,
    maxZ: BETUAH_STAIR_BOUNDS.maxZ + 0.06,
  },
  {
    id: 'l1-stair-lower-side-guard',
    minX: BETUAH_STAIR_LOWER_BOUNDS.minX - 0.12,
    maxX: BETUAH_STAIR_LOWER_BOUNDS.minX + 0.04,
    minZ: BETUAH_STAIR_LOWER_BOUNDS.topZ,
    maxZ: BETUAH_STAIR_LOWER_BOUNDS.bottomZ,
  },
];

const BETUAH_L2_BASE_COLLIDERS: readonly AabbCollider2D[] = [
  // Bottom-Left hollow red-curtain room perimeter walls (leaving doorway x in [35.3, 36.3] walkable)
  {
    id: 'l2-curtain-room-east-wall',
    minX: 36.66,
    maxX: 36.82,
    minZ: -7.65,
    maxZ: BETUAH_L2_BOUNDS.maxZ,
  },
  {
    id: 'l2-curtain-room-north-left',
    minX: BETUAH_L2_BOUNDS.minX,
    maxX: 35.3,
    minZ: -7.68,
    maxZ: -7.52,
  },
  {
    id: 'l2-curtain-room-north-right',
    minX: 36.3,
    maxX: 36.82,
    minZ: -7.68,
    maxZ: -7.52,
  },
  // Far-left TOILET corner partition framing approach to WC without blocking door at z = -7.5
  {
    id: 'l2-toilet-corner-partition',
    minX: 43.95,
    maxX: BETUAH_L2_BOUNDS.maxX,
    minZ: -6.85,
    maxZ: BETUAH_L2_BOUNDS.maxZ,
  },
  ...BETUAH_L2_LEFT_TABLES.map((t) => rectToCollider(t, 0.12)),
  ...BETUAH_L2_CENTER_TABLES.map((t) => rectToCollider(t, 0.12)),
  ...BETUAH_L2_RIGHT_TABLES.map((t) => rectToCollider(t, 0.12)),
  {
    id: 'l2-center-pillar',
    minX: BETUAH_L2_CENTER_PILLAR.x - BETUAH_L2_CENTER_PILLAR.size / 2 - 0.04,
    maxX: BETUAH_L2_CENTER_PILLAR.x + BETUAH_L2_CENTER_PILLAR.size / 2 + 0.04,
    minZ: BETUAH_L2_CENTER_PILLAR.z - BETUAH_L2_CENTER_PILLAR.size / 2 - 0.04,
    maxZ: BETUAH_L2_CENTER_PILLAR.z + BETUAH_L2_CENTER_PILLAR.size / 2 + 0.04,
  },
  // Tri-color protruding WC North partition wall right next to brown Dishwash prep table
  {
    id: 'l2-wc-north-wall',
    minX: 44.05,
    maxX: BETUAH_L2_BOUNDS.maxX,
    minZ: -9.06,
    maxZ: -8.88,
  },
  // Dishwashing stainless twin-sink counter along South wall of Tempat cuci piring
  {
    id: 'l2-dishwash-sink-counter',
    minX: 45.55,
    maxX: BETUAH_L2_DISHWASH_BOUNDS.maxX - 0.12,
    minZ: -9.85,
    maxZ: BETUAH_L2_DISHWASH_BOUNDS.maxZ,
  },
  // WC sitting toilet + bucket (South-East) & adjacent sink right of toilet along South wall
  {
    id: 'l2-wc-toilet',
    minX: 48.5,
    maxX: BETUAH_L2_WC_BOUNDS.maxX - 0.05,
    minZ: BETUAH_L2_WC_BOUNDS.maxZ - 0.9,
    maxZ: BETUAH_L2_WC_BOUNDS.maxZ - 0.05,
  },
  {
    id: 'l2-wc-sink',
    minX: 47.45,
    maxX: 48.25,
    minZ: BETUAH_L2_WC_BOUNDS.maxZ - 0.8,
    maxZ: BETUAH_L2_WC_BOUNDS.maxZ - 0.05,
  },
  // Wall segments between main L2 East wall (x = 45.2) and East annexes
  {
    id: 'l2-east-wall-north-of-dishwash',
    minX: BETUAH_L2_BOUNDS.maxX - 0.12,
    maxX: BETUAH_L2_BOUNDS.maxX + 0.12,
    minZ: BETUAH_L2_BOUNDS.minZ,
    maxZ: BETUAH_L2_DISHWASH_BOUNDS.doorMinZ,
  },
  {
    id: 'l2-east-wall-between-dishwash-wc',
    minX: BETUAH_L2_BOUNDS.maxX - 0.12,
    maxX: BETUAH_L2_BOUNDS.maxX + 0.12,
    minZ: BETUAH_L2_DISHWASH_BOUNDS.doorMaxZ,
    maxZ: BETUAH_L2_WC_BOUNDS.doorCenterZ - BETUAH_L2_WC_BOUNDS.doorHalfWidth,
  },
  {
    id: 'l2-east-wall-south-of-wc',
    minX: BETUAH_L2_BOUNDS.maxX - 0.12,
    maxX: BETUAH_L2_BOUNDS.maxX + 0.12,
    minZ: BETUAH_L2_WC_BOUNDS.doorCenterZ + BETUAH_L2_WC_BOUNDS.doorHalfWidth,
    maxZ: BETUAH_L2_BOUNDS.maxZ,
  },
  // Low divider wall at Dishwash pass-through opening (leaves -11.75..-10.18 walkable)
  {
    id: 'l2-dishwash-divider-wall',
    minX: BETUAH_L2_DISHWASH_DIVIDER_BOUNDS.minX,
    maxX: BETUAH_L2_DISHWASH_DIVIDER_BOUNDS.maxX,
    minZ: BETUAH_L2_DISHWASH_DIVIDER_BOUNDS.minZ,
    maxZ: BETUAH_L2_DISHWASH_DIVIDER_BOUNDS.maxZ,
  },
  // 1m recessed WC hallway side walls between main hall (x = 45.2) and recessed WC door (x = 46.2)
  {
    id: 'l2-wc-corridor-north',
    minX: BETUAH_L2_WC_BOUNDS.minX,
    maxX: BETUAH_L2_WC_BOUNDS.doorX + 0.06,
    minZ: BETUAH_L2_WC_BOUNDS.minZ,
    maxZ: BETUAH_L2_WC_BOUNDS.doorCenterZ - BETUAH_L2_WC_BOUNDS.doorHalfWidth,
  },
  {
    id: 'l2-wc-corridor-south',
    minX: BETUAH_L2_WC_BOUNDS.minX,
    maxX: BETUAH_L2_WC_BOUNDS.doorX + 0.06,
    minZ: BETUAH_L2_WC_BOUNDS.doorCenterZ + BETUAH_L2_WC_BOUNDS.doorHalfWidth,
    maxZ: BETUAH_L2_WC_BOUNDS.maxZ,
  },
];

export const BETUAH_L2_COLLIDERS_WC_CLOSED: readonly AabbCollider2D[] = [
  ...BETUAH_L2_BASE_COLLIDERS,
  {
    id: 'l2-wc-door-closed',
    minX: BETUAH_L2_WC_BOUNDS.doorX - 0.12,
    maxX: BETUAH_L2_WC_BOUNDS.doorX + 0.12,
    minZ: BETUAH_L2_WC_BOUNDS.doorCenterZ - BETUAH_L2_WC_BOUNDS.doorHalfWidth,
    maxZ: BETUAH_L2_WC_BOUNDS.doorCenterZ + BETUAH_L2_WC_BOUNDS.doorHalfWidth,
  },
];

export const BETUAH_L2_COLLIDERS_WC_OPEN: readonly AabbCollider2D[] =
  BETUAH_L2_BASE_COLLIDERS;

export function isOnLowerStairFootprint(x: number, z: number): boolean {
  return (
    x >= BETUAH_STAIR_LOWER_BOUNDS.minX - 0.04 &&
    x <= BETUAH_STAIR_LOWER_BOUNDS.maxX + 0.08 &&
    z >= BETUAH_STAIR_LOWER_BOUNDS.topZ - 0.05 &&
    z <= BETUAH_STAIR_LOWER_BOUNDS.bottomZ + 0.06
  );
}

export function isOnMidLandingFootprint(x: number, z: number): boolean {
  return (
    x >= BETUAH_STAIR_MID_LANDING_BOUNDS.minX - 0.06 &&
    x <= BETUAH_STAIR_MID_LANDING_BOUNDS.maxX + 0.08 &&
    z >= BETUAH_STAIR_MID_LANDING_BOUNDS.minZ - 0.05 &&
    z <= BETUAH_STAIR_MID_LANDING_BOUNDS.maxZ + 0.05
  );
}

export function isOnStairRampFootprint(x: number, z: number): boolean {
  return (
    x >= BETUAH_STAIR_BOUNDS.topX - 0.05 &&
    x <= BETUAH_STAIR_BOUNDS.bottomX + 0.06 &&
    z >= BETUAH_STAIR_BOUNDS.minZ - 0.1 &&
    z <= BETUAH_STAIR_BOUNDS.maxZ + 0.1
  );
}

export function isOnStairLandingFootprint(x: number, z: number): boolean {
  return (
    x >= BETUAH_STAIR_LANDING_BOUNDS.minX - 0.05 &&
    x <= BETUAH_STAIR_LANDING_BOUNDS.maxX + 0.05 &&
    z >= BETUAH_STAIR_LANDING_BOUNDS.minZ &&
    z <= BETUAH_STAIR_LANDING_BOUNDS.maxZ + 0.05
  );
}

export function getBetuahLowerStairElevation(z: number): number {
  const span = BETUAH_STAIR_LOWER_BOUNDS.bottomZ - BETUAH_STAIR_LOWER_BOUNDS.topZ;
  if (span <= 0) return 0;
  const t = Math.max(0, Math.min(1, (BETUAH_STAIR_LOWER_BOUNDS.bottomZ - z) / span));
  return t * BETUAH_STAIR_LOWER_BOUNDS.midLandingY;
}

export function getBetuahStairElevation(x: number): number {
  const span = BETUAH_STAIR_BOUNDS.bottomX - BETUAH_STAIR_BOUNDS.topX;
  if (span <= 0) return BETUAH_STAIR_BOUNDS.startY;
  const t = Math.max(0, Math.min(1, (BETUAH_STAIR_BOUNDS.bottomX - x) / span));
  return BETUAH_STAIR_BOUNDS.startY + t * (BETUAH_L2_FLOOR_Y - BETUAH_STAIR_BOUNDS.startY);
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
  radius: number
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
    Math.min(BETUAH_BOUNDS.maxX - radius, x)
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
        px
      )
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
  const pxMin = BETUAH_L2_BOUNDS.minX + radius;
  const pzMin = BETUAH_L2_BOUNDS.minZ + radius;

  // Allow walking south across z = -6.0 into the top stair landing doorway
  const inStairDoorway =
    x >= BETUAH_STAIR_LANDING_BOUNDS.minX + radius * 0.4 &&
    x <= BETUAH_STAIR_LANDING_BOUNDS.maxX - radius * 0.4;
  const pzMax = inStairDoorway
    ? BETUAH_STAIR_LANDING_BOUNDS.maxZ - radius * 0.5
    : BETUAH_L2_BOUNDS.maxZ - radius;

  // Allow walking east across x = 45.2 into Dishwash, the 1m WC corridor, or open WC stall
  const inDishwashOpening =
    z >= BETUAH_L2_DISHWASH_BOUNDS.doorMinZ + radius * 0.4 &&
    z <= BETUAH_L2_DISHWASH_BOUNDS.doorMaxZ - radius * 0.4;
  const inWcEntryway =
    z >= BETUAH_L2_WC_BOUNDS.doorCenterZ - (BETUAH_L2_WC_BOUNDS.doorHalfWidth - radius * 0.35) &&
    z <= BETUAH_L2_WC_BOUNDS.doorCenterZ + (BETUAH_L2_WC_BOUNDS.doorHalfWidth - radius * 0.35);

  const alreadyInsideWc = curX > BETUAH_L2_BOUNDS.maxX && z >= -8.95;
  const alreadyInsideDishwash = curX > BETUAH_L2_BOUNDS.maxX && z < -8.95;

  let pxMax = BETUAH_L2_BOUNDS.maxX - radius;
  if (alreadyInsideWc || inWcEntryway) {
    pxMax =
      wcDoorOpen || curX > BETUAH_L2_WC_BOUNDS.doorX
        ? BETUAH_L2_WC_BOUNDS.maxX - radius
        : BETUAH_L2_WC_BOUNDS.doorX - radius;
  } else if (alreadyInsideDishwash || inDishwashOpening) {
    pxMax = BETUAH_L2_DISHWASH_BOUNDS.maxX - radius;
  }

  const px = Math.max(pxMin, Math.min(pxMax, x));
  let pz: number;

  // Inside east annex, clamp directly against annex Z bounds so enlarged South WC space is walkable
  if (px > BETUAH_L2_BOUNDS.maxX) {
    if (z >= -8.95) {
      pz = Math.max(
        BETUAH_L2_WC_BOUNDS.minZ + radius,
        Math.min(BETUAH_L2_WC_BOUNDS.maxZ - radius, z)
      );
    } else {
      pz = Math.max(
        BETUAH_L2_DISHWASH_BOUNDS.minZ + radius,
        Math.min(BETUAH_L2_DISHWASH_BOUNDS.maxZ - radius, z)
      );
    }
  } else {
    pz = Math.max(pzMin, Math.min(pzMax, z));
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
  radius = PLAYER_RADIUS
): BetuahMoveResult {
  const curFloorHeight = Math.max(0, curY - PLAYER_EYE_HEIGHT);
  const nearUpperFloor = curFloorHeight >= BETUAH_L2_FLOOR_Y * 0.55;
  const targetX = curX + dx;
  const targetZ = curZ + dz;

  // Zone 1: Flat top landing (connects top of stairs straight NORTH into L2)
  if (nearUpperFloor && isOnStairLandingFootprint(targetX, targetZ)) {
    const landingX = Math.max(
      BETUAH_STAIR_LANDING_BOUNDS.minX + radius,
      Math.min(BETUAH_STAIR_LANDING_BOUNDS.maxX + 0.05, targetX)
    );
    const landingZ = Math.max(
      BETUAH_L2_BOUNDS.minZ + radius,
      Math.min(BETUAH_STAIR_LANDING_BOUNDS.maxZ - radius * 0.5, targetZ)
    );
    return {
      x: landingX,
      y: PLAYER_EYE_HEIGHT + BETUAH_L2_FLOOR_Y,
      z: landingZ,
      floor: 2,
    };
  }

  // Zone 2A: Upper angled staircase flight climbing West from corner mid-landing to top landing
  const canUseUpperRamp =
    curFloorHeight >= 0.45 ||
    isOnStairRampFootprint(curX, curZ) ||
    isOnMidLandingFootprint(curX, curZ);

  if (
    canUseUpperRamp &&
    isOnStairRampFootprint(targetX, targetZ) &&
    targetX <= BETUAH_STAIR_BOUNDS.bottomX + 0.04
  ) {
    const stairX = Math.max(
      BETUAH_STAIR_BOUNDS.topX - 0.05,
      Math.min(BETUAH_STAIR_BOUNDS.bottomX + 0.06, targetX)
    );
    const stairZ = Math.max(
      BETUAH_STAIR_BOUNDS.minZ + radius * 0.45,
      Math.min(BETUAH_STAIR_BOUNDS.maxZ - radius * 0.45, targetZ)
    );
    const elev = getBetuahStairElevation(stairX);
    return {
      x: stairX,
      y: PLAYER_EYE_HEIGHT + elev,
      z: stairZ,
      floor: elev >= BETUAH_L2_FLOOR_Y * 0.5 ? 2 : 1,
    };
  }

  // Zone 2B: Square corner mid-landing (bordes sudut) turning 90 degrees between lower & upper flights
  const canUseMidLanding =
    curFloorHeight >= 0.3 ||
    isOnLowerStairFootprint(curX, curZ) ||
    isOnMidLandingFootprint(curX, curZ) ||
    isOnStairRampFootprint(curX, curZ);

  if (canUseMidLanding && isOnMidLandingFootprint(targetX, targetZ)) {
    const midX = Math.max(
      BETUAH_STAIR_MID_LANDING_BOUNDS.minX - 0.06,
      Math.min(BETUAH_STAIR_MID_LANDING_BOUNDS.maxX - radius * 0.45, targetX)
    );
    const midZ = Math.max(
      BETUAH_STAIR_MID_LANDING_BOUNDS.minZ + radius * 0.45,
      Math.min(BETUAH_STAIR_MID_LANDING_BOUNDS.maxZ + 0.05, targetZ)
    );
    return {
      x: midX,
      y: PLAYER_EYE_HEIGHT + BETUAH_STAIR_MID_LANDING_BOUNDS.elevationY,
      z: midZ,
      floor: 1,
    };
  }

  // Zone 2C: Lower 3-step flight climbing North (-Z) from L1 Back-Right to corner mid-landing
  const canUseLowerFlight =
    curFloorHeight <= 1.1 &&
    (isOnLowerStairFootprint(curX, curZ) ||
      isOnMidLandingFootprint(curX, curZ) ||
      curZ >= BETUAH_STAIR_LOWER_BOUNDS.bottomZ - 0.12);

  if (canUseLowerFlight && isOnLowerStairFootprint(targetX, targetZ)) {
    const lowerX = Math.max(
      BETUAH_STAIR_LOWER_BOUNDS.minX + radius * 0.45,
      Math.min(BETUAH_STAIR_LOWER_BOUNDS.maxX - radius * 0.45, targetX)
    );
    const lowerZ = Math.max(
      BETUAH_STAIR_LOWER_BOUNDS.topZ - 0.05,
      Math.min(BETUAH_STAIR_LOWER_BOUNDS.bottomZ + 0.06, targetZ)
    );
    const elev = getBetuahLowerStairElevation(lowerZ);
    return {
      x: lowerX,
      y: PLAYER_EYE_HEIGHT + elev,
      z: lowerZ,
      floor: 1,
    };
  }

  // Zone 3: Lantai 2 main hall & East annexes (staggered behind L1, z <= -6.0)
  if (nearUpperFloor && (curZ <= BETUAH_L2_BOUNDS.maxZ + 0.1 || targetZ <= BETUAH_L2_BOUNDS.maxZ)) {
    const c = clampPlayerAgainstColliders(
      targetX,
      targetZ,
      wcDoorOpen ? BETUAH_L2_COLLIDERS_WC_OPEN : BETUAH_L2_COLLIDERS_WC_CLOSED,
      radius
    );
    const bounded = clampL2Bounds(curX, c.x, c.z, wcDoorOpen, radius);
    return {
      x: bounded.x,
      y: PLAYER_EYE_HEIGHT + BETUAH_L2_FLOOR_Y,
      z: bounded.z,
      floor: 2,
    };
  }

  // Zone 4: Lantai 1 main hall & front porch (z in [-6.0, +6.0])
  const c = clampPlayerAgainstColliders(targetX, targetZ, BETUAH_L1_COLLIDERS, radius);
  const bounded = clampL1Bounds(c.x, c.z, radius);
  return {
    x: bounded.x,
    y: PLAYER_EYE_HEIGHT,
    z: bounded.z,
    floor: 1,
  };
}
