import {
  COURTYARD_UPPER_Y,
  DIPATI_UKUR_SHIFT_X,
  PLAYER_EYE_HEIGHT,
  PLAYER_RADIUS,
  POS_SATPAM_PORTAL_POSE,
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

// Rigid 90°-rotated world mount placing real 3D Warmindo Betuah directly on the West side of
// Jl. Dipati Ukur at z = -239.6 (immediately North of Kios DU after removing fictional Kopi & Print).
export const BETUAH_WORLD_ANCHOR = {
  x: -54.02 + DIPATI_UKUR_SHIFT_X,
  y: COURTYARD_UPPER_Y + 0.08,
  z: -239.6,
} as const;
export const BETUAH_WORLD_ROT_Y = Math.PI / 2;

export function betuahToWorld(
  bx: number,
  by: number,
  bz: number
): { x: number; y: number; z: number } {
  return {
    x: BETUAH_WORLD_ANCHOR.x + bz,
    y: BETUAH_WORLD_ANCHOR.y + by,
    z: BETUAH_WORLD_ANCHOR.z - (bx - BETUAH_ORIGIN.x),
  };
}

export function worldToBetuah(
  wx: number,
  wy: number,
  wz: number
): { x: number; y: number; z: number } {
  return {
    x: BETUAH_ORIGIN.x - (wz - BETUAH_WORLD_ANCHOR.z),
    y: wy - BETUAH_WORLD_ANCHOR.y,
    z: wx - BETUAH_WORLD_ANCHOR.x,
  };
}

export function isInsideSeamlessBetuahZone(wx: number, wz: number): boolean {
  const b = worldToBetuah(wx, BETUAH_WORLD_ANCHOR.y, wz);
  const inMainBuilding = b.x >= 34.4 && b.x <= 45.6 && b.z >= -18.5 && b.z <= 6.2;
  const inEastAnnex = b.x >= 45.0 && b.x <= 50.6 && b.z >= -12.4 && b.z <= -5.0;
  // Underground Club Stairwell Annex extends behind L2 East wall (x in [45.2, 46.55], z in [-16.85, -12.12]).
  // Keep outer bound right inside the exterior annex shell (x <= 46.60) so players on the stairs stay in
  // Betuah collision instead of dropping out to courtyard collision and clipping through stairwell walls.
  const inClubStairwell = b.x >= 45.0 && b.x <= 46.6 && b.z >= -16.92 && b.z <= -12.06;
  return inMainBuilding || inEastAnnex || inClubStairwell;
}

export const BETUAH_WIDTH = 10.4;
export const BETUAH_DEPTH = 12.0;
export const BETUAH_L1_HEIGHT = 3.2;
export const BETUAH_SLAB_THICKNESS = 0.14;
export const BETUAH_L2_FLOOR_Y = BETUAH_L1_HEIGHT + BETUAH_SLAB_THICKNESS; // 3.34
export const BETUAH_L2_HEIGHT = 3.0;
export const BETUAH_ROOF_Y = BETUAH_L2_FLOOR_Y + BETUAH_L2_HEIGHT; // 6.34
export const BETUAH_L2_TV_Z = -14.93;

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

// Lab campus exit portal trigger region relocated beside Pos Satpam
export const LAB_EXIT_PORTAL_TRIGGER = {
  x: POS_SATPAM_PORTAL_POSE.x,
  z: POS_SATPAM_PORTAL_POSE.triggerZ,
  radius: POS_SATPAM_PORTAL_POSE.nearRadius,
} as const;

// Betuah L1 entrance trigger region for returning to Lab UNIKOM
export const BETUAH_EXIT_PORTAL_TRIGGER = {
  x: BETUAH_ENTRANCE_BOUNDS.x,
  z: BETUAH_ENTRANCE_BOUNDS.z - 0.15,
  radius: 1.65,
} as const;

// Walkable Jl. Dipati Ukur corridor stretching from Kios Juara/Gantry (West) to Kampus UNIKOM (East)
export const DIPATI_UKUR_CORRIDOR_BOUNDS = {
  minX: 16.0,
  maxX: 146.5,
  roadMinZ: 9.15,
  roadMaxZ: 18.0,
  northSidewalkMinZ: 6.25,
  southSidewalkMaxZ: 19.6,
} as const;

export const UNIKOM_CAMPUS_PLAZA_BOUNDS = {
  minX: 113.0,
  maxX: 141.5,
  minZ: 4.1,
  maxZ: 9.25,
} as const;

export const UNIKOM_CAMPUS_PORTAL_TRIGGER = {
  x: 128.0,
  z: 5.4,
  radius: 3.6,
} as const;

export const BETUAH_SPAWN_POSE: PlayerPose = {
  x: 41.65,
  y: PLAYER_EYE_HEIGHT,
  z: 5.05,
  yaw: 0,
  pitch: -0.04,
};

export const LAB_RETURN_POSE: PlayerPose = {
  x: POS_SATPAM_PORTAL_POSE.x,
  y: PLAYER_EYE_HEIGHT,
  z: POS_SATPAM_PORTAL_POSE.triggerZ - 2.3,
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

// Lantai 1: 6 square brown tables (3x2 front-left/center grid) + 1 long vertical brown counter (Meja Kasir, front-right)
export const BETUAH_L1_SQUARE_TABLES: readonly RectFurnitureSpec[] = [
  { id: 'l1-tbl-fl-1', x: 36.25, z: 4.05, width: 1.08, depth: 1.08 },
  { id: 'l1-tbl-fl-2', x: 38.08, z: 4.05, width: 1.08, depth: 1.08 },
  { id: 'l1-tbl-fl-3', x: 36.25, z: 2.2, width: 1.08, depth: 1.08 },
  { id: 'l1-tbl-fl-4', x: 38.08, z: 2.2, width: 1.08, depth: 1.08 },
  { id: 'l1-tbl-fl-5', x: 39.91, z: 4.05, width: 1.08, depth: 1.08 },
  { id: 'l1-tbl-fl-6', x: 39.91, z: 2.2, width: 1.08, depth: 1.08 },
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
  { id: 'l2-tbl-right-2', x: 44.12, z: -15.35, width: 1.02, depth: 1.02 },
  { id: 'l2-tbl-right-3', x: 44.12, z: -13.75, width: 1.02, depth: 1.02 },
  { id: 'l2-tbl-right-dishwash', x: 44.62, z: -9.58, width: 0.88, depth: 1.04 },
];

export interface BetuahNumberedTable {
  number: number;
  label: string;
  floor: 1 | 2;
  id: string;
  x: number;
  y: number;
  z: number;
  width: number;
  depth: number;
}

const BETUAH_TABLE_TOP_OFFSET_Y = 0.768;

function buildNumberedTables(): readonly BetuahNumberedTable[] {
  const result: BetuahNumberedTable[] = [];
  let num = 1;
  const pushTable = (spec: RectFurnitureSpec, floor: 1 | 2) => {
    const padded = String(num).padStart(2, '0');
    result.push({
      number: num,
      label: `Meja ${padded}`,
      floor,
      id: spec.id,
      x: spec.x,
      y: (floor === 2 ? BETUAH_L2_FLOOR_Y : 0) + BETUAH_TABLE_TOP_OFFSET_Y,
      z: spec.z,
      width: spec.width,
      depth: spec.depth,
    });
    num += 1;
  };

  for (const spec of BETUAH_L1_SQUARE_TABLES) {
    pushTable(spec, 1);
  }
  for (const spec of BETUAH_L2_LEFT_TABLES) {
    pushTable(spec, 2);
  }
  for (const spec of BETUAH_L2_CENTER_TABLES) {
    pushTable(spec, 2);
  }
  for (const spec of BETUAH_L2_RIGHT_TABLES) {
    if (spec.id === 'l2-tbl-right-dishwash') continue;
    pushTable(spec, 2);
  }
  return result;
}

export const BETUAH_NUMBERED_TABLES: readonly BetuahNumberedTable[] = buildNumberedTables();

export function getBetuahTableByNumber(tableNumber: number): BetuahNumberedTable | null {
  return BETUAH_NUMBERED_TABLES.find((t) => t.number === tableNumber) ?? null;
}

export function getBetuahTableById(id: string): BetuahNumberedTable | null {
  return BETUAH_NUMBERED_TABLES.find((t) => t.id === id) ?? null;
}

export function findNearestBetuahTable(
  x: number,
  z: number,
  preferredFloor?: 1 | 2
): BetuahNumberedTable {
  const candidates =
    preferredFloor !== undefined
      ? BETUAH_NUMBERED_TABLES.filter((t) => t.floor === preferredFloor)
      : BETUAH_NUMBERED_TABLES;
  const pool = candidates.length > 0 ? candidates : BETUAH_NUMBERED_TABLES;
  let best = pool[0];
  let bestDistSq = Number.POSITIVE_INFINITY;
  for (const table of pool) {
    const dx = table.x - x;
    const dz = table.z - z;
    const d2 = dx * dx + dz * dz;
    if (d2 < bestDistSq) {
      bestDistSq = d2;
      best = table;
    }
  }
  return best;
}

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

// Secret VIP Underground Nightclub directly underneath Lantai 2 (accessed via Ersyad's locked service door at x = 45.2, z = -12.65)
export const BETUAH_CLUB_DOOR_BOUNDS = {
  x: 45.2,
  centerZ: -12.65,
  halfWidth: 0.48,
} as const;

export const BETUAH_CLUB_VESTIBULE_BOUNDS = {
  minX: 45.2,
  maxX: 46.55,
  minZ: -13.22,
  maxZ: -12.12,
} as const;

// Descending Flight 1 (North -Z) from dark vestibule (z = -13.22, y = 3.34) down to corner mid-landing (z = -15.65, y = 1.24)
export const BETUAH_CLUB_STAIR_UPPER_BOUNDS = {
  minX: 45.32,
  maxX: 46.55,
  topZ: -13.22,
  bottomZ: -15.65,
  topY: BETUAH_L2_FLOOR_Y,
  bottomY: 1.24,
  stepCount: 12,
} as const;

// Dark corner mid-landing turning 90 degrees West (-X) under Lantai 2 (1.24m gives generous doorway headroom)
export const BETUAH_CLUB_MID_LANDING_BOUNDS = {
  minX: 45.32,
  maxX: 46.55,
  minZ: -16.85,
  maxZ: -15.65,
  elevationY: 1.24,
} as const;

// Descending Flight 2 (West -X) from mid-landing (x = 45.32, y = 1.24) down to Underground Club floor (x = 43.1, y = 0)
export const BETUAH_CLUB_STAIR_LOWER_BOUNDS = {
  topX: 45.32,
  bottomX: 43.1,
  minZ: -16.85,
  maxZ: -15.65,
  topY: 1.24,
  bottomY: 0,
  stepCount: 7,
} as const;

// Underground Club main floor directly beneath Lantai 2 (z in [-17.85, -6.35], x in [34.95, 45.05], y = 0)
export const BETUAH_CLUB_BOUNDS = {
  minX: 34.95,
  maxX: 45.05,
  minZ: -17.85,
  maxZ: -6.35,
  ceilingY: 3.16,
} as const;

// Walkable elevated DJ stage (y = 0.44) accessed via illuminated North & South 3-step stairs
export const BETUAH_CLUB_STAGE_BOUNDS = {
  minX: 34.95,
  maxX: 37.9,
  minZ: -14.55,
  maxZ: -9.45,
  elevationY: 0.44,
} as const;

export const BETUAH_CLUB_STAGE_NORTH_STAIRS = {
  minX: 36.15,
  maxX: 37.5,
  bottomZ: -15.2,
  topZ: -14.55,
} as const;

export const BETUAH_CLUB_STAGE_SOUTH_STAIRS = {
  minX: 36.15,
  maxX: 37.5,
  bottomZ: -8.8,
  topZ: -9.45,
} as const;

export function isBetuahClubKeyHolder(username: string | null | undefined): boolean {
  return (username ?? '').trim().toLowerCase() === 'ersyad';
}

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
  // Front-right structural tri-color storefront pillar supporting red entrance beam & coffee quote poster
  {
    id: 'l1-front-pillar',
    minX: 42.04,
    maxX: 42.32,
    minZ: 5.8,
    maxZ: 6.08,
  },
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
  // Expanded Jl. Dipati Ukur sidewalk landmarks (Gerobak Batagor/Cilok, Gerobak Bubur Ayam, Angkot Ngetem)
  { id: 'dipati-gerobak-batagor', minX: 45.45, maxX: 47.25, minZ: 6.85, maxZ: 7.88 },
  { id: 'dipati-gerobak-bubur', minX: 54.75, maxX: 56.55, minZ: 6.85, maxZ: 7.88 },
  { id: 'dipati-angkot-ngetem', minX: 50.45, maxX: 54.85, minZ: 9.58, maxZ: 11.38 },
];

const BETUAH_L2_BASE_COLLIDERS: readonly AabbCollider2D[] = [
  // Bottom-Left hollow red-curtain room perimeter walls (widened East to x = 37.46, doorway x in [35.55, 36.55] walkable)
  {
    id: 'l2-curtain-room-east-wall',
    minX: 37.38,
    maxX: 37.54,
    minZ: -7.65,
    maxZ: BETUAH_L2_BOUNDS.maxZ,
  },
  {
    id: 'l2-curtain-room-north-left',
    minX: BETUAH_L2_BOUNDS.minX,
    maxX: 35.55,
    minZ: -7.68,
    maxZ: -7.52,
  },
  {
    id: 'l2-curtain-room-north-right',
    minX: 36.55,
    maxX: 37.54,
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
    id: 'l2-east-wall-north-of-club-door',
    minX: BETUAH_L2_BOUNDS.maxX - 0.12,
    maxX: BETUAH_L2_BOUNDS.maxX + 0.12,
    minZ: BETUAH_L2_BOUNDS.minZ,
    maxZ: BETUAH_CLUB_DOOR_BOUNDS.centerZ - BETUAH_CLUB_DOOR_BOUNDS.halfWidth,
  },
  {
    id: 'l2-east-wall-between-club-and-dishwash',
    minX: BETUAH_L2_BOUNDS.maxX - 0.12,
    maxX: BETUAH_L2_BOUNDS.maxX + 0.12,
    minZ: BETUAH_CLUB_DOOR_BOUNDS.centerZ + BETUAH_CLUB_DOOR_BOUNDS.halfWidth,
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

const BETUAH_L2_WC_DOOR_COLLIDER: AabbCollider2D = {
  id: 'l2-wc-door-closed',
  minX: BETUAH_L2_WC_BOUNDS.doorX - 0.12,
  maxX: BETUAH_L2_WC_BOUNDS.doorX + 0.12,
  minZ: BETUAH_L2_WC_BOUNDS.doorCenterZ - BETUAH_L2_WC_BOUNDS.doorHalfWidth,
  maxZ: BETUAH_L2_WC_BOUNDS.doorCenterZ + BETUAH_L2_WC_BOUNDS.doorHalfWidth,
};

const BETUAH_L2_CLUB_DOOR_COLLIDER: AabbCollider2D = {
  id: 'l2-club-door-closed',
  minX: BETUAH_CLUB_DOOR_BOUNDS.x - 0.12,
  maxX: BETUAH_CLUB_DOOR_BOUNDS.x + 0.12,
  minZ: BETUAH_CLUB_DOOR_BOUNDS.centerZ - BETUAH_CLUB_DOOR_BOUNDS.halfWidth,
  maxZ: BETUAH_CLUB_DOOR_BOUNDS.centerZ + BETUAH_CLUB_DOOR_BOUNDS.halfWidth,
};

export const BETUAH_L2_COLLIDERS_WC_CLOSED: readonly AabbCollider2D[] = [
  ...BETUAH_L2_BASE_COLLIDERS,
  BETUAH_L2_WC_DOOR_COLLIDER,
];

export const BETUAH_L2_COLLIDERS_WC_OPEN: readonly AabbCollider2D[] =
  BETUAH_L2_BASE_COLLIDERS;

function getL2Colliders(wcDoorOpen: boolean, clubDoorOpen: boolean): readonly AabbCollider2D[] {
  if (wcDoorOpen && clubDoorOpen) return BETUAH_L2_BASE_COLLIDERS;
  const list: AabbCollider2D[] = [...BETUAH_L2_BASE_COLLIDERS];
  if (!wcDoorOpen) list.push(BETUAH_L2_WC_DOOR_COLLIDER);
  if (!clubDoorOpen) list.push(BETUAH_L2_CLUB_DOOR_COLLIDER);
  return list;
}

export const BETUAH_CLUB_COLLIDERS: readonly AabbCollider2D[] = [
  // DJ Booth Console on front-center of walkable DJ stage (wide 1.3m+ deck behind booth for DJ)
  { id: 'club-dj-booth', minX: 36.68, maxX: 37.44, minZ: -13.08, maxZ: -10.92 },
  // Dual Speaker Stacks flanking outer stage corners
  { id: 'club-speaker-north', minX: 35.15, maxX: 35.92, minZ: -14.52, maxZ: -13.78 },
  { id: 'club-speaker-south', minX: 35.15, maxX: 35.92, minZ: -10.22, maxZ: -9.48 },
  // Backlit neon bar counter along South wall
  { id: 'club-bar-counter', minX: 38.0, maxX: 43.4, minZ: -7.65, maxZ: -6.35 },
  // VIP lounge sofa booth 1 (North-West)
  { id: 'club-vip-booth-1', minX: 36.0, maxX: 38.9, minZ: -17.85, maxZ: -16.15 },
  // VIP lounge sofa booth 2 (North-Center, leaves wide landing clearance East of x = 42.2)
  { id: 'club-vip-booth-2', minX: 39.5, maxX: 42.2, minZ: -17.85, maxZ: -16.15 },
    // Single solid under-stair block enclosure prevents slipping/tunneling laterally through the narrow guard rails into under-stairs
    {
      id: 'club-stair-lower-enclosure',
      minX: BETUAH_CLUB_STAIR_LOWER_BOUNDS.bottomX + 0.14,
      maxX: BETUAH_CLUB_BOUNDS.maxX,
      minZ: BETUAH_CLUB_STAIR_LOWER_BOUNDS.minZ - 0.12,
      maxZ: BETUAH_CLUB_STAIR_LOWER_BOUNDS.maxZ + 0.12,
    },
  ];

// Floor-level stage riser lips (only block walking straight into the 0.44m riser from the dancefloor;
// players climb smoothly via North/South stage stairs and can step down anywhere off the stage).
const BETUAH_CLUB_FLOOR_WITH_STAGE_LIPS: readonly AabbCollider2D[] = [
  ...BETUAH_CLUB_COLLIDERS,
  { id: 'club-stage-front-lip', minX: 37.78, maxX: 37.94, minZ: -14.55, maxZ: -9.45 },
  { id: 'club-stage-north-west-lip', minX: 34.95, maxX: 36.12, minZ: -14.58, maxZ: -14.44 },
  { id: 'club-stage-south-west-lip', minX: 34.95, maxX: 36.12, minZ: -9.56, maxZ: -9.42 },
];

export function getBetuahClubStageElevation(x: number, z: number): number {
  if (
    x >= BETUAH_CLUB_STAGE_BOUNDS.minX - 0.05 &&
    x <= BETUAH_CLUB_STAGE_BOUNDS.maxX &&
    z >= BETUAH_CLUB_STAGE_BOUNDS.minZ &&
    z <= BETUAH_CLUB_STAGE_BOUNDS.maxZ
  ) {
    return BETUAH_CLUB_STAGE_BOUNDS.elevationY;
  }
  if (
    x >= BETUAH_CLUB_STAGE_NORTH_STAIRS.minX - 0.04 &&
    x <= BETUAH_CLUB_STAGE_NORTH_STAIRS.maxX + 0.04 &&
    z >= BETUAH_CLUB_STAGE_NORTH_STAIRS.bottomZ &&
    z <= BETUAH_CLUB_STAGE_NORTH_STAIRS.topZ
  ) {
    const span = BETUAH_CLUB_STAGE_NORTH_STAIRS.topZ - BETUAH_CLUB_STAGE_NORTH_STAIRS.bottomZ;
    const t = Math.max(0, Math.min(1, (z - BETUAH_CLUB_STAGE_NORTH_STAIRS.bottomZ) / span));
    return t * BETUAH_CLUB_STAGE_BOUNDS.elevationY;
  }
  if (
    x >= BETUAH_CLUB_STAGE_SOUTH_STAIRS.minX - 0.04 &&
    x <= BETUAH_CLUB_STAGE_SOUTH_STAIRS.maxX + 0.04 &&
    z >= BETUAH_CLUB_STAGE_SOUTH_STAIRS.topZ &&
    z <= BETUAH_CLUB_STAGE_SOUTH_STAIRS.bottomZ
  ) {
    const span = BETUAH_CLUB_STAGE_SOUTH_STAIRS.bottomZ - BETUAH_CLUB_STAGE_SOUTH_STAIRS.topZ;
    const t = Math.max(0, Math.min(1, (BETUAH_CLUB_STAGE_SOUTH_STAIRS.bottomZ - z) / span));
    return t * BETUAH_CLUB_STAGE_BOUNDS.elevationY;
  }
  return 0;
}

export function isOnClubVestibuleFootprint(x: number, z: number): boolean {
  return (
    x >= BETUAH_CLUB_VESTIBULE_BOUNDS.minX - 0.04 &&
    x <= BETUAH_CLUB_VESTIBULE_BOUNDS.maxX + 0.05 &&
    z >= BETUAH_CLUB_VESTIBULE_BOUNDS.minZ - 0.05 &&
    z <= BETUAH_CLUB_VESTIBULE_BOUNDS.maxZ + 0.05
  );
}

export function isOnClubUpperStairFootprint(x: number, z: number): boolean {
  return (
    x >= BETUAH_CLUB_STAIR_UPPER_BOUNDS.minX - 0.1 &&
    x <= BETUAH_CLUB_STAIR_UPPER_BOUNDS.maxX + 0.06 &&
    z >= BETUAH_CLUB_STAIR_UPPER_BOUNDS.bottomZ - 0.05 &&
    z <= BETUAH_CLUB_STAIR_UPPER_BOUNDS.topZ + 0.04
  );
}

export function isOnClubMidLandingFootprint(x: number, z: number): boolean {
  return (
    x >= BETUAH_CLUB_MID_LANDING_BOUNDS.minX - 0.06 &&
    x <= BETUAH_CLUB_MID_LANDING_BOUNDS.maxX + 0.06 &&
    z >= BETUAH_CLUB_MID_LANDING_BOUNDS.minZ - 0.05 &&
    z <= BETUAH_CLUB_MID_LANDING_BOUNDS.maxZ + 0.05
  );
}

export function isOnClubLowerStairFootprint(x: number, z: number): boolean {
  return (
    x >= BETUAH_CLUB_STAIR_LOWER_BOUNDS.bottomX - 0.14 &&
    x <= BETUAH_CLUB_STAIR_LOWER_BOUNDS.topX + 0.06 &&
    z >= BETUAH_CLUB_STAIR_LOWER_BOUNDS.minZ - 0.06 &&
    z <= BETUAH_CLUB_STAIR_LOWER_BOUNDS.maxZ + 0.06
  );
}

export function isInClubMainRoomFootprint(x: number, z: number): boolean {
  return (
    x >= BETUAH_CLUB_BOUNDS.minX - 0.1 &&
    x <= BETUAH_CLUB_BOUNDS.maxX + 0.1 &&
    z >= BETUAH_CLUB_BOUNDS.minZ - 0.1 &&
    z <= BETUAH_CLUB_BOUNDS.maxZ + 0.1
  );
}

export function getBetuahClubUpperStairElevation(z: number): number {
  const span = BETUAH_CLUB_STAIR_UPPER_BOUNDS.topZ - BETUAH_CLUB_STAIR_UPPER_BOUNDS.bottomZ;
  if (span <= 0) return BETUAH_CLUB_STAIR_UPPER_BOUNDS.topY;
  const t = Math.max(0, Math.min(1, (BETUAH_CLUB_STAIR_UPPER_BOUNDS.topZ - z) / span));
  return (
    BETUAH_CLUB_STAIR_UPPER_BOUNDS.topY -
    t * (BETUAH_CLUB_STAIR_UPPER_BOUNDS.topY - BETUAH_CLUB_STAIR_UPPER_BOUNDS.bottomY)
  );
}

export function getBetuahClubLowerStairElevation(x: number): number {
  const span = BETUAH_CLUB_STAIR_LOWER_BOUNDS.topX - BETUAH_CLUB_STAIR_LOWER_BOUNDS.bottomX;
  if (span <= 0) return BETUAH_CLUB_STAIR_LOWER_BOUNDS.bottomY;
  const t = Math.max(0, Math.min(1, (x - BETUAH_CLUB_STAIR_LOWER_BOUNDS.bottomX) / span));
  return (
    BETUAH_CLUB_STAIR_LOWER_BOUNDS.bottomY +
    t * (BETUAH_CLUB_STAIR_LOWER_BOUNDS.topY - BETUAH_CLUB_STAIR_LOWER_BOUNDS.bottomY)
  );
}

export function getBetuahClubAudioLevel(
  x: number,
  eyeY: number,
  z: number
): { active: boolean; proximity: number } {
  const floorY = Math.max(0, eyeY - PLAYER_EYE_HEIGHT);

  // Never leak sound into Betuah L1 dining hall
  if (z > BETUAH_CLUB_BOUNDS.maxZ + 0.2) {
    return { active: false, proximity: 0 };
  }
  // Never leak sound into Lantai 2 dining hall, Dishwash, or WC
  if (x <= BETUAH_L2_BOUNDS.maxX + 0.02 && floorY > 2.2) {
    return { active: false, proximity: 0 };
  }
  // Never leak sound while standing in the flat upper vestibule before stepping onto the descending stairs
  if (
    x >= BETUAH_L2_BOUNDS.maxX &&
    z >= BETUAH_CLUB_STAIR_UPPER_BOUNDS.topZ - 0.02 &&
    floorY >= BETUAH_L2_FLOOR_Y - 0.05
  ) {
    return { active: false, proximity: 0 };
  }

  const onStairs =
    (isOnClubUpperStairFootprint(x, z) && floorY < BETUAH_L2_FLOOR_Y - 0.03) ||
    isOnClubMidLandingFootprint(x, z) ||
    isOnClubLowerStairFootprint(x, z);
  const inBasement = isInClubMainRoomFootprint(x, z) && floorY < 2.2;

  if (!onStairs && !inBasement) {
    return { active: false, proximity: 0 };
  }

  // Full crisp club audio anywhere on club dancefloor OR elevated 0.44m DJ stage
  if (inBasement && floorY <= 0.6) {
    return { active: true, proximity: 1 };
  }

  const raw = (BETUAH_L2_FLOOR_Y - floorY) / BETUAH_L2_FLOOR_Y;
  const proximity = Math.max(0.08, Math.min(1, raw));
  return { active: true, proximity };
}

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

export function isInsideLabPortalThreshold(
  x: number,
  z: number,
  _glassDoorOpen = true
): boolean {
  return (
    Math.abs(x - POS_SATPAM_PORTAL_POSE.x) <= POS_SATPAM_PORTAL_POSE.halfWidth &&
    z >= POS_SATPAM_PORTAL_POSE.z - 0.85 &&
    z <= POS_SATPAM_PORTAL_POSE.z + 0.85
  );
}

export function isNearUnikomCampusGate(x: number, z: number, floor: 1 | 2): boolean {
  if (floor !== 1) return false;
  const dx = x - UNIKOM_CAMPUS_PORTAL_TRIGGER.x;
  const dz = z - UNIKOM_CAMPUS_PORTAL_TRIGGER.z;
  return dx * dx + dz * dz <= UNIKOM_CAMPUS_PORTAL_TRIGGER.radius * UNIKOM_CAMPUS_PORTAL_TRIGGER.radius;
}

export function isNearBetuahEntrance(x: number, z: number, floor: 1 | 2): boolean {
  if (floor !== 1) return false;
  const dx = x - BETUAH_EXIT_PORTAL_TRIGGER.x;
  const dz = z - BETUAH_EXIT_PORTAL_TRIGGER.z;
  const nearBetuahDoor =
    dx * dx + dz * dz <= BETUAH_EXIT_PORTAL_TRIGGER.radius * BETUAH_EXIT_PORTAL_TRIGGER.radius;
  return nearBetuahDoor || isNearUnikomCampusGate(x, z, floor);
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

const BETUAH_STREET_COLLIDERS: readonly AabbCollider2D[] = [
  // Parked West & East motorcycle rows strictly on the conblock apron (never onto Jl. Dipati Ukur asphalt!)
  { id: 'street-bikes-west', minX: 33.7, maxX: 38.4, minZ: 6.45, maxZ: 8.75 },
  { id: 'street-bikes-east', minX: 41.6, maxX: 46.1, minZ: 6.45, maxZ: 8.75 },
  // Iconic Green Bandung Angkot on far lane of Jl. Dipati Ukur (near Betuah)
  { id: 'street-bandung-angkot', minX: 35.5, maxX: 39.9, minZ: 14.7, maxZ: 16.55 },
  // Second Green Bandung Angkot cruising near Kampus UNIKOM
  { id: 'street-unikom-angkot', minX: 98.0, maxX: 102.4, minZ: 14.7, maxZ: 16.55 },
  // Roadside Warmindo Betuah signboard & Kios Juara
  { id: 'street-kios-juara', minX: 28.1, maxX: 33.6, minZ: 6.1, maxZ: 9.4 },
  // Parked white travel van & grey SUV on West stretch
  { id: 'street-white-van', minX: 22.1, maxX: 27.1, minZ: 9.5, maxZ: 11.6 },
  { id: 'street-parked-suv', minX: 25.0, maxX: 29.4, minZ: 15.8, maxZ: 17.8 },
  // UNIKOM Campus stone monument sign & Pos Satpam along front plaza
  { id: 'unikom-monument-sign', minX: 114.6, maxX: 120.4, minZ: 7.2, maxZ: 8.15 },
  { id: 'unikom-pos-satpam', minX: 138.2, maxX: 141.2, minZ: 4.8, maxZ: 7.4 },
];

function clampL1Bounds(x: number, z: number, radius: number): { x: number; z: number } {
  // Zone 4C: Kampus UNIKOM Front Plaza (x in [113, 141.5], z in [4.1, 9.25]) & East North Sidewalk (x >= 46.6, z >= 6.25)
  const onUnikomPlaza =
    x >= UNIKOM_CAMPUS_PLAZA_BOUNDS.minX &&
    x <= UNIKOM_CAMPUS_PLAZA_BOUNDS.maxX &&
    z >= UNIKOM_CAMPUS_PLAZA_BOUNDS.minZ - 0.15;
  const onEastNorthSidewalk = x >= 46.6 && z >= DIPATI_UKUR_CORRIDOR_BOUNDS.northSidewalkMinZ - 0.15;

  // Zone 4B: Outside on Jl. Dipati Ukur street, sidewalks, and Kampus UNIKOM plaza
  if (z >= 11.15 || onUnikomPlaza || onEastNorthSidewalk) {
    const c = clampPlayerAgainstColliders(x, z, BETUAH_STREET_COLLIDERS, radius);
    const px = Math.max(
      DIPATI_UKUR_CORRIDOR_BOUNDS.minX + radius,
      Math.min(DIPATI_UKUR_CORRIDOR_BOUNDS.maxX - radius, c.x)
    );
    const minZForX =
      px >= UNIKOM_CAMPUS_PLAZA_BOUNDS.minX && px <= UNIKOM_CAMPUS_PLAZA_BOUNDS.maxX
        ? UNIKOM_CAMPUS_PLAZA_BOUNDS.minZ + radius
        : px >= 46.6
          ? DIPATI_UKUR_CORRIDOR_BOUNDS.northSidewalkMinZ + radius
          : BETUAH_BOUNDS.minZ + radius;
    const pz = Math.max(
      minZForX,
      Math.min(DIPATI_UKUR_CORRIDOR_BOUNDS.southSidewalkMaxZ - radius, c.z)
    );
    return { x: px, z: pz };
  }

  let px = Math.max(
    BETUAH_BOUNDS.minX + radius,
    Math.min(BETUAH_BOUNDS.maxX - radius, x)
  );
  let pz = Math.max(BETUAH_BOUNDS.minZ + radius, z);

  // Allow walking straight out through the open front walkway onto sidewalk & Jl. Dipati Ukur
  const inDoorway =
    px >= BETUAH_ENTRANCE_BOUNDS.x - (BETUAH_ENTRANCE_BOUNDS.halfWidth - radius * 0.4) &&
    px <= BETUAH_ENTRANCE_BOUNDS.x + (BETUAH_ENTRANCE_BOUNDS.halfWidth - radius * 0.4);
  const maxPorchZ = inDoorway
    ? DIPATI_UKUR_CORRIDOR_BOUNDS.southSidewalkMaxZ - radius
    : BETUAH_BOUNDS.maxZ - radius;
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
  curZ: number,
  x: number,
  z: number,
  wcDoorOpen: boolean,
  radius: number,
  clubDoorOpen = false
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

  // Allow walking east across x = 45.2 into Dishwash, the 1m WC corridor, open WC stall, or open Club vestibule
  const inDishwashOpening =
    z >= BETUAH_L2_DISHWASH_BOUNDS.doorMinZ + radius * 0.4 &&
    z <= BETUAH_L2_DISHWASH_BOUNDS.doorMaxZ - radius * 0.4;
  const inWcEntryway =
    z >= BETUAH_L2_WC_BOUNDS.doorCenterZ - (BETUAH_L2_WC_BOUNDS.doorHalfWidth - radius * 0.35) &&
    z <= BETUAH_L2_WC_BOUNDS.doorCenterZ + (BETUAH_L2_WC_BOUNDS.doorHalfWidth - radius * 0.35);
  const inClubDoorway =
    z >= BETUAH_CLUB_DOOR_BOUNDS.centerZ - (BETUAH_CLUB_DOOR_BOUNDS.halfWidth - radius * 0.35) &&
    z <= BETUAH_CLUB_DOOR_BOUNDS.centerZ + (BETUAH_CLUB_DOOR_BOUNDS.halfWidth - radius * 0.35);

  const alreadyInsideWc = curX > BETUAH_L2_BOUNDS.maxX && curZ >= -8.95;
  const alreadyInsideDishwash =
    curX > BETUAH_L2_BOUNDS.maxX && curZ < -8.95 && curZ >= BETUAH_L2_DISHWASH_BOUNDS.minZ;
  const alreadyInsideClubVestibule =
    curX > BETUAH_L2_BOUNDS.maxX && curZ < BETUAH_L2_DISHWASH_BOUNDS.minZ;

  let pxMax = BETUAH_L2_BOUNDS.maxX - radius;
  if (alreadyInsideClubVestibule || (clubDoorOpen && inClubDoorway)) {
    pxMax = BETUAH_CLUB_VESTIBULE_BOUNDS.maxX - radius;
  } else if (alreadyInsideWc || inWcEntryway) {
    pxMax =
      wcDoorOpen || curX > BETUAH_L2_WC_BOUNDS.doorX
        ? BETUAH_L2_WC_BOUNDS.maxX - radius
        : BETUAH_L2_WC_BOUNDS.doorX - radius;
  } else if (alreadyInsideDishwash || inDishwashOpening) {
    pxMax = BETUAH_L2_DISHWASH_BOUNDS.maxX - radius;
  }

  let px = Math.max(pxMin, Math.min(pxMax, x));
  if (alreadyInsideClubVestibule && !clubDoorOpen) {
    px = Math.max(BETUAH_CLUB_VESTIBULE_BOUNDS.minX + radius, px);
  }
  let pz: number;

  // Inside east annexes, clamp directly against annex Z bounds
  if (px > BETUAH_L2_BOUNDS.maxX) {
    if (alreadyInsideClubVestibule || z < BETUAH_L2_DISHWASH_BOUNDS.minZ) {
      pz = Math.max(
        BETUAH_CLUB_VESTIBULE_BOUNDS.minZ - 0.08,
        Math.min(BETUAH_CLUB_VESTIBULE_BOUNDS.maxZ - radius, z)
      );
    } else if (z >= -8.95) {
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
  inClub?: boolean;
  clubProximity?: number;
}

// A single walking step may be nudged by collider clamps and may climb one stair tread, but never more than this.
const BETUAH_MOVE_MAX_SNAP = 0.75;
const BETUAH_MOVE_MAX_RISE = 0.6;
const BETUAH_MOVE_RISE_PER_METER = 1.2;

function isContinuousBetuahStep(
  curX: number,
  curY: number,
  curZ: number,
  stepLen: number,
  next: BetuahMoveResult
): boolean {
  return (
    Math.hypot(next.x - curX, next.z - curZ) <= stepLen + BETUAH_MOVE_MAX_SNAP &&
    Math.abs(next.y - curY) <= BETUAH_MOVE_MAX_RISE + stepLen * BETUAH_MOVE_RISE_PER_METER
  );
}

/**
 * Resolves one walking step inside Warmindo Betuah (L1, stairs, L2, club shaft, club floor).
 *
 * Stair flights and landings are picked by the *target* footprint, so a step that overshoots a walled edge
 * (large dt at low FPS, or a slimmer body radius) used to match no stair zone and fall through to the L1 hall
 * resolver, teleporting the player across floors. A step is therefore only accepted when it is continuous;
 * otherwise the player slides along the wall (X-only, then Z-only) or stays put.
 */
export function resolveBetuahMovement(
  curX: number,
  curY: number,
  curZ: number,
  dx: number,
  dz: number,
  wcDoorOpen: boolean,
  radius = PLAYER_RADIUS,
  clubDoorOpen = false
): BetuahMoveResult {
  const next = resolveBetuahZoneStep(curX, curY, curZ, dx, dz, wcDoorOpen, radius, clubDoorOpen);
  const stepLen = Math.hypot(dx, dz);
  if (isContinuousBetuahStep(curX, curY, curZ, stepLen, next)) return next;

  // If even standing still is "discontinuous", the incoming pose is being normalised (spawn, portal, floor
  // hand-off): keep the original behaviour instead of trapping the player.
  const stay = resolveBetuahZoneStep(curX, curY, curZ, 0, 0, wcDoorOpen, radius, clubDoorOpen);
  if (!isContinuousBetuahStep(curX, curY, curZ, 0, stay)) return next;

  if (dx !== 0 && dz !== 0) {
    const slideX = resolveBetuahZoneStep(curX, curY, curZ, dx, 0, wcDoorOpen, radius, clubDoorOpen);
    if (isContinuousBetuahStep(curX, curY, curZ, Math.abs(dx), slideX)) return slideX;
    const slideZ = resolveBetuahZoneStep(curX, curY, curZ, 0, dz, wcDoorOpen, radius, clubDoorOpen);
    if (isContinuousBetuahStep(curX, curY, curZ, Math.abs(dz), slideZ)) return slideZ;
  }
  return stay;
}

function resolveBetuahZoneStep(
  curX: number,
  curY: number,
  curZ: number,
  dx: number,
  dz: number,
  wcDoorOpen: boolean,
  radius: number,
  clubDoorOpen: boolean
): BetuahMoveResult {
  const curFloorHeight = Math.max(0, curY - PLAYER_EYE_HEIGHT);
  const nearUpperFloor = curFloorHeight >= BETUAH_L2_FLOOR_Y * 0.55;
  const targetX = curX + dx;
  const targetZ = curZ + dz;

  const onClubVestibule = isOnClubVestibuleFootprint(curX, curZ);
  const onClubUpperStair = isOnClubUpperStairFootprint(curX, curZ);
  const onClubMidLanding = isOnClubMidLandingFootprint(curX, curZ);
  const onClubLowerStair = isOnClubLowerStairFootprint(curX, curZ);

  // Club Zone C2: Corner mid-landing between upper and lower descending flights (y = 1.24)
  const canUseClubMidLanding =
    curFloorHeight >= BETUAH_CLUB_MID_LANDING_BOUNDS.elevationY - 0.55 &&
    curFloorHeight <= BETUAH_CLUB_MID_LANDING_BOUNDS.elevationY + 0.65 &&
    (onClubUpperStair || onClubMidLanding || onClubLowerStair);

  if (
    canUseClubMidLanding &&
    targetX >= BETUAH_CLUB_MID_LANDING_BOUNDS.minX - 0.02 &&
    targetZ <= BETUAH_CLUB_MID_LANDING_BOUNDS.maxZ &&
    (isOnClubMidLandingFootprint(targetX, targetZ) || onClubMidLanding || onClubLowerStair)
  ) {
    const midX = Math.max(
      BETUAH_CLUB_MID_LANDING_BOUNDS.minX - 0.04,
      Math.min(BETUAH_CLUB_MID_LANDING_BOUNDS.maxX - radius, targetX)
    );
    const midZ = Math.max(
      BETUAH_CLUB_MID_LANDING_BOUNDS.minZ + radius,
      Math.min(BETUAH_CLUB_MID_LANDING_BOUNDS.maxZ + 0.04, targetZ)
    );
    const eyeY = PLAYER_EYE_HEIGHT + BETUAH_CLUB_MID_LANDING_BOUNDS.elevationY;
    const audio = getBetuahClubAudioLevel(midX, eyeY, midZ);
    return {
      x: midX,
      y: eyeY,
      z: midZ,
      floor: 2,
      inClub: false,
      clubProximity: audio.proximity,
    };
  }

  // Club Zone C1: Upper descending flight North (-Z) from dark vestibule (z = -13.22, y = 3.34) to mid-landing (z = -15.65, y = 1.24)
  const canUseClubUpperStair =
    curFloorHeight >= BETUAH_CLUB_MID_LANDING_BOUNDS.elevationY - 0.35 &&
    (onClubVestibule ||
      onClubUpperStair ||
      onClubMidLanding ||
      (onClubLowerStair && curX >= BETUAH_CLUB_STAIR_LOWER_BOUNDS.topX - 0.2));

  if (
    canUseClubUpperStair &&
    targetZ <= BETUAH_CLUB_STAIR_UPPER_BOUNDS.topZ &&
    targetZ > BETUAH_CLUB_STAIR_UPPER_BOUNDS.bottomZ &&
    (isOnClubUpperStairFootprint(targetX, targetZ) ||
      onClubUpperStair ||
      onClubMidLanding ||
      (onClubVestibule && targetX >= BETUAH_CLUB_STAIR_UPPER_BOUNDS.minX - 0.25))
  ) {
    const stairX = Math.max(
      BETUAH_CLUB_STAIR_UPPER_BOUNDS.minX + radius,
      Math.min(BETUAH_CLUB_STAIR_UPPER_BOUNDS.maxX - radius, targetX)
    );
    const stairZ = Math.max(
      BETUAH_CLUB_STAIR_UPPER_BOUNDS.bottomZ - 0.04,
      Math.min(BETUAH_CLUB_STAIR_UPPER_BOUNDS.topZ + 0.02, targetZ)
    );
    const elev = getBetuahClubUpperStairElevation(stairZ);
    const eyeY = PLAYER_EYE_HEIGHT + elev;
    const audio = getBetuahClubAudioLevel(stairX, eyeY, stairZ);
    return {
      x: stairX,
      y: eyeY,
      z: stairZ,
      floor: 2,
      inClub: false,
      clubProximity: audio.proximity,
    };
  }

  // Club Zone C3: Lower descending flight West (-X) from mid-landing (x = 45.32, y = 1.24) to Club floor (x = 43.1, y = 0)
  const canUseClubLowerStair =
    curFloorHeight <= BETUAH_CLUB_MID_LANDING_BOUNDS.elevationY + 0.5 &&
    (onClubMidLanding ||
      onClubLowerStair ||
      (curFloorHeight <= 0.35 &&
        curX <= BETUAH_CLUB_STAIR_LOWER_BOUNDS.bottomX + 0.3 &&
        curZ >= BETUAH_CLUB_STAIR_LOWER_BOUNDS.minZ - 0.06 &&
        curZ <= BETUAH_CLUB_STAIR_LOWER_BOUNDS.maxZ + 0.06));

  if (
    canUseClubLowerStair &&
    targetX >= BETUAH_CLUB_STAIR_LOWER_BOUNDS.bottomX - 0.12 &&
    targetX < BETUAH_CLUB_STAIR_LOWER_BOUNDS.topX + 0.02 &&
    (isOnClubLowerStairFootprint(targetX, targetZ) ||
      (onClubLowerStair && curX >= BETUAH_CLUB_STAIR_LOWER_BOUNDS.bottomX) ||
      (onClubMidLanding && targetZ <= BETUAH_CLUB_STAIR_LOWER_BOUNDS.maxZ + 0.06))
  ) {
    const stairX = Math.max(
      BETUAH_CLUB_STAIR_LOWER_BOUNDS.bottomX - 0.14,
      Math.min(BETUAH_CLUB_STAIR_LOWER_BOUNDS.topX + 0.02, targetX)
    );
    const stairZ = Math.max(
      BETUAH_CLUB_STAIR_LOWER_BOUNDS.minZ + radius,
      Math.min(BETUAH_CLUB_STAIR_LOWER_BOUNDS.maxZ - radius, targetZ)
    );
    const elev = getBetuahClubLowerStairElevation(stairX);
    const eyeY = PLAYER_EYE_HEIGHT + elev;
    const audio = getBetuahClubAudioLevel(stairX, eyeY, stairZ);
    const pastCorner = stairX < 45.0;
    return {
      x: stairX,
      y: eyeY,
      z: stairZ,
      floor: pastCorner ? 1 : 2,
      inClub: pastCorner,
      clubProximity: audio.proximity,
    };
  }

  // Club Zone C4: Underground Club main floor + walkable elevated DJ stage (z <= -6.15, below L2 floor)
  // Keep jumping club guests (curFloorHeight in [1.0, 1.8]) in Club collision rather than falling through to L1.
  if (
    !nearUpperFloor &&
    curZ <= BETUAH_CLUB_BOUNDS.maxZ + 0.22 &&
    curX <= BETUAH_CLUB_BOUNDS.maxX + 0.15
  ) {
    const activeClubColliders =
      curFloorHeight < 0.22 ? BETUAH_CLUB_FLOOR_WITH_STAGE_LIPS : BETUAH_CLUB_COLLIDERS;
    const c = clampPlayerAgainstColliders(targetX, targetZ, activeClubColliders, radius);
    const px = Math.max(
      BETUAH_CLUB_BOUNDS.minX + radius,
      Math.min(BETUAH_CLUB_BOUNDS.maxX - radius, c.x)
    );
    const pz = Math.max(
      BETUAH_CLUB_BOUNDS.minZ + radius,
      // ClubSouthWall inner face sits at clubMaxZ - 0.08 = BETUAH_CLUB_BOUNDS.maxZ - 0.03 (-6.38).
      Math.min(BETUAH_CLUB_BOUNDS.maxZ - 0.03 - radius, c.z)
    );
    const stageElev = getBetuahClubStageElevation(px, pz);
    const eyeY = PLAYER_EYE_HEIGHT + stageElev;
    const audio = getBetuahClubAudioLevel(px, eyeY, pz);
    return {
      x: px,
      y: eyeY,
      z: pz,
      floor: 1,
      inClub: true,
      clubProximity: audio.proximity,
    };
  }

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
      inClub: false,
      clubProximity: 0,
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
      inClub: false,
      clubProximity: 0,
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
      inClub: false,
      clubProximity: 0,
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
      inClub: false,
      clubProximity: 0,
    };
  }

  // Zone 3: Lantai 2 main hall & East annexes (staggered behind L1, z <= -6.0)
  if (nearUpperFloor && (curZ <= BETUAH_L2_BOUNDS.maxZ + 0.1 || targetZ <= BETUAH_L2_BOUNDS.maxZ)) {
    const c = clampPlayerAgainstColliders(
      targetX,
      targetZ,
      getL2Colliders(wcDoorOpen, clubDoorOpen),
      radius
    );
    const bounded = clampL2Bounds(curX, curZ, c.x, c.z, wcDoorOpen, radius, clubDoorOpen);
    return {
      x: bounded.x,
      y: PLAYER_EYE_HEIGHT + BETUAH_L2_FLOOR_Y,
      z: bounded.z,
      floor: 2,
      inClub: false,
      clubProximity: 0,
    };
  }

  // Zone 4: Lantai 1 main hall, front porch & Jl. Dipati Ukur street (z in [-6.0, 17.95])
  const c = clampPlayerAgainstColliders(targetX, targetZ, BETUAH_L1_COLLIDERS, radius);
  const bounded = clampL1Bounds(c.x, c.z, radius);
  const streetStepY = bounded.z > 9.15 && bounded.z < 18.1 ? -0.14 : 0;
  return {
    x: bounded.x,
    y: PLAYER_EYE_HEIGHT + streetStepY,
    z: bounded.z,
    floor: 1,
    inClub: false,
    clubProximity: 0,
  };
}
