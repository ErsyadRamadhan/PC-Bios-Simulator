import { WORKSTATION_IDS, type WorkstationId } from '../store/workstationRegistry';

export const ROOM_WIDTH = 10.4; // X: -5.20 .. +5.20 (4 desk columns with 3 wider walkways; 0 walkway on outer left/right walls)
export const ROOM_DEPTH = 14.8; // Z: -7.40 .. +7.40
export const ROOM_HEIGHT = 3.2;

export const PLAYER_EYE_HEIGHT = 1.66;
export const PLAYER_RADIUS = 0.3;

// Two-level UNIKOM campus outdoor elevation matching the top-down courtyard floor plan:
// Lower LUAR LAB (Lab, Lorong, Old Kelas, Gedung Hits Radio, Pos Satpam, 3 triangle trees, Tembok East bike row, lower bike strip) at y = 0,
// connected by the East Tanjakan ramp climbing South (+Z) along Tembok up to the Upper Lapang Parkir + Kelas + WC at y = 1.18m.
export const COURTYARD_SOUTH_OFFSET = 7.0;
export const COURTYARD_PARKING_EXTRA_DEPTH = 17.0;
export const COURTYARD_EAST_BUILDING_OFFSET = 2.6;
export const COURTYARD_EAST_WING_Z_OFFSET = 15.0;
export const COURTYARD_UPPER_Y = 1.18;
export const COURTYARD_RESTROOM_TERRACE_Y = COURTYARD_UPPER_Y + 0.16;
export const COURTYARD_EAST_RAMP_MIN_X = 15.8;
export const COURTYARD_EAST_RAMP_MAX_X = 20.4;
export const COURTYARD_EAST_RAMP_MIN_Z = 20.6 + COURTYARD_SOUTH_OFFSET;
export const COURTYARD_SOUTH_RAMP_MIN_Z = 23.4 + COURTYARD_SOUTH_OFFSET;
export const COURTYARD_SOUTH_RAMP_MAX_Z = 26.6 + COURTYARD_SOUTH_OFFSET;
export const COURTYARD_SATPAM_LANE_MAX_X = -9.6;

export interface CourtyardWcStallSpec {
  index: 0 | 1 | 2 | 3;
  label: string;
  gender: 'MALE' | 'FEMALE';
  toiletStyle: 'SIT' | 'SQUAT';
  doorX: number;
  doorZ: number;
  doorHalfWidth: number;
  minZ: number;
  maxZ: number;
  interiorMinX: number;
  interiorMaxX: number;
}

export const COURTYARD_WC_STALLS: readonly CourtyardWcStallSpec[] = [
  {
    index: 0,
    label: 'WC Pria 1',
    gender: 'MALE',
    toiletStyle: 'SIT',
    doorX: 20.18 + COURTYARD_EAST_BUILDING_OFFSET,
    doorZ: 30.85 + COURTYARD_SOUTH_OFFSET + COURTYARD_EAST_WING_Z_OFFSET,
    doorHalfWidth: 0.45,
    minZ: 30.22 + COURTYARD_SOUTH_OFFSET + COURTYARD_EAST_WING_Z_OFFSET,
    maxZ: 31.46 + COURTYARD_SOUTH_OFFSET + COURTYARD_EAST_WING_Z_OFFSET,
    interiorMinX: 20.22 + COURTYARD_EAST_BUILDING_OFFSET,
    interiorMaxX: 22.85 + COURTYARD_EAST_BUILDING_OFFSET,
  },
  {
    index: 1,
    label: 'WC Pria 2',
    gender: 'MALE',
    toiletStyle: 'SQUAT',
    doorX: 20.18 + COURTYARD_EAST_BUILDING_OFFSET,
    doorZ: 32.15 + COURTYARD_SOUTH_OFFSET + COURTYARD_EAST_WING_Z_OFFSET,
    doorHalfWidth: 0.45,
    minZ: 31.54 + COURTYARD_SOUTH_OFFSET + COURTYARD_EAST_WING_Z_OFFSET,
    maxZ: 33.16 + COURTYARD_SOUTH_OFFSET + COURTYARD_EAST_WING_Z_OFFSET,
    interiorMinX: 20.22 + COURTYARD_EAST_BUILDING_OFFSET,
    interiorMaxX: 22.85 + COURTYARD_EAST_BUILDING_OFFSET,
  },
  {
    index: 2,
    label: 'WC Wanita 1',
    gender: 'FEMALE',
    toiletStyle: 'SIT',
    doorX: 20.18 + COURTYARD_EAST_BUILDING_OFFSET,
    doorZ: 34.25 + COURTYARD_SOUTH_OFFSET + COURTYARD_EAST_WING_Z_OFFSET,
    doorHalfWidth: 0.45,
    minZ: 33.24 + COURTYARD_SOUTH_OFFSET + COURTYARD_EAST_WING_Z_OFFSET,
    maxZ: 34.86 + COURTYARD_SOUTH_OFFSET + COURTYARD_EAST_WING_Z_OFFSET,
    interiorMinX: 20.22 + COURTYARD_EAST_BUILDING_OFFSET,
    interiorMaxX: 22.85 + COURTYARD_EAST_BUILDING_OFFSET,
  },
  {
    index: 3,
    label: 'WC Wanita 2',
    gender: 'FEMALE',
    toiletStyle: 'SQUAT',
    doorX: 20.18 + COURTYARD_EAST_BUILDING_OFFSET,
    doorZ: 35.55 + COURTYARD_SOUTH_OFFSET + COURTYARD_EAST_WING_Z_OFFSET,
    doorHalfWidth: 0.45,
    minZ: 34.94 + COURTYARD_SOUTH_OFFSET + COURTYARD_EAST_WING_Z_OFFSET,
    maxZ: 36.18 + COURTYARD_SOUTH_OFFSET + COURTYARD_EAST_WING_Z_OFFSET,
    interiorMinX: 20.22 + COURTYARD_EAST_BUILDING_OFFSET,
    interiorMaxX: 22.85 + COURTYARD_EAST_BUILDING_OFFSET,
  },
];

/**
 * Returns true strictly when the player is physically inside the UNIKOM Lab classroom walls.
 */
export function isInsideLabRoom(x: number, z: number): boolean {
  return (
    Math.abs(x) <= ROOM_WIDTH / 2 + 0.05 &&
    z >= -ROOM_DEPTH / 2 - 0.05 &&
    z <= ROOM_DEPTH / 2 + 0.05
  );
}

/**
 * Returns the continuous ground elevation Y at any world (x, z) coordinate inside the Lab or UNIKOM courtyard.
 */
export function getCourtyardGroundY(x: number, z: number): number {
  if (z <= ROOM_DEPTH / 2 + 0.2) return 0;
  // Raised concrete terrace along Kelas, central motorcycle aisle (starting after tanjakan top landing), breezeway & WC (+0.16m step)
  if (
    (x >= 20.4 && z >= COURTYARD_SOUTH_RAMP_MAX_Z - 0.1) ||
    (x >= 17.2 && z >= COURTYARD_SOUTH_RAMP_MAX_Z + 3.2)
  ) {
    return COURTYARD_RESTROOM_TERRACE_Y;
  }
  // Upper Lapang Parkir + flat tanjakan top landing + East scooter strip + South Parkir Motor / Space Motor + West Car Lot
  if (z >= COURTYARD_SOUTH_RAMP_MAX_Z) {
    return COURTYARD_UPPER_Y;
  }
  // East Tanjakan sloped ramp along Tembok (X: 15.8..20.4 climbs smoothly South +Z from y=0 up to Upper Plaza y=1.18m)
  if (
    x >= COURTYARD_EAST_RAMP_MIN_X &&
    x <= COURTYARD_EAST_RAMP_MAX_X + 0.15 &&
    z >= COURTYARD_EAST_RAMP_MIN_Z
  ) {
    const tz = Math.max(
      0,
      Math.min(
        1,
        (z - COURTYARD_EAST_RAMP_MIN_Z) /
          (COURTYARD_SOUTH_RAMP_MAX_Z - COURTYARD_EAST_RAMP_MIN_Z)
      )
    );
    return COURTYARD_UPPER_Y * tz;
  }
  return 0;
}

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

export const LAB_COURTYARD_BOUNDS = {
  minX: -24.5,
  maxX: 15.2,
  minZ: ROOM_DEPTH / 2,
  maxZ: 38.8 + COURTYARD_SOUTH_OFFSET + COURTYARD_PARKING_EXTRA_DEPTH,
} as const;

export const POS_SATPAM_PORTAL_POSE = {
  x: -11.4,
  z: 25.6 + COURTYARD_SOUTH_OFFSET,
  triggerZ: 24.8 + COURTYARD_SOUTH_OFFSET,
  halfWidth: 0.96,
  nearRadius: 3.2,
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

export const LAB_COURTYARD_COLLIDERS: readonly AabbCollider2D[] = [
  // Flanking exterior Lab building bays (strictly outside interior walls X: -5.2..+5.2)
  { id: 'lab-ext-west-bay', minX: -7.6, maxX: -5.2, minZ: -7.6, maxZ: 7.55 },
  { id: 'lab-ext-east-bay', minX: 5.2, maxX: 10.2, minZ: -7.6, maxZ: 7.55 },
  { id: 'lab-ext-north-shell', minX: -7.6, maxX: 10.2, minZ: -8.0, maxZ: -7.45 },
  // Veranda concrete pillars along z = 9.25 (clear wide opening in front of doorway x = -3.75)
  { id: 'veranda-pillar-1', minX: -7.0, maxX: -6.6, minZ: 9.05, maxZ: 9.45 },
  { id: 'veranda-pillar-2', minX: -1.8, maxX: -1.4, minZ: 9.05, maxZ: 9.45 },
  { id: 'veranda-pillar-3', minX: 2.8, maxX: 3.2, minZ: 9.05, maxZ: 9.45 },
  { id: 'veranda-pillar-4', minX: 7.2, maxX: 7.6, minZ: 9.05, maxZ: 9.45 },
  // Veranda edge parked scooters (Photo 1 right of Lab door)
  { id: 'veranda-bikes-1', minX: 0.1, maxX: 2.4, minZ: 9.5, maxZ: 10.75 },
  { id: 'veranda-bikes-2', minX: 4.1, maxX: 6.5, minZ: 9.5, maxZ: 10.75 },
  // Old 1-story terracotta-roof campus building (shifted West to open 2.6m walkable LORONG beside LAB)
  { id: 'old-terracotta-building', minX: -23.2, maxX: -10.2, minZ: 4.0, maxZ: 11.8 },
  { id: 'lorong-back-wall', minX: -10.3, maxX: -7.5, minZ: 3.6, maxZ: 4.5 },
  { id: 'old-building-bike', minX: -11.9, maxX: -10.2, minZ: 12.0, maxZ: 13.3 },
  // Gedung Hits Radio along West edge of LUAR LAB (connecting Old Kelas cleanly to Pos Satpam)
  { id: 'gedung-hits-radio', minX: -20.2, maxX: -13.0, minZ: 11.8, maxZ: 17.5 + COURTYARD_SOUTH_OFFSET },
  // Pos Satpam white guard house + terracotta annex west of it (Photos 1 & 8)
  { id: 'pos-satpam-building', minX: -20.0, maxX: -13.0, minZ: 17.5 + COURTYARD_SOUTH_OFFSET, maxZ: 24.85 + COURTYARD_SOUTH_OFFSET },
  { id: 'satpam-terracotta-annex', minX: -31.0, maxX: -20.0, minZ: 15.0 + COURTYARD_SOUTH_OFFSET, maxZ: 24.4 + COURTYARD_SOUTH_OFFSET },
  { id: 'satpam-corner-palm', minX: -21.55, maxX: -20.85, minZ: 23.25 + COURTYARD_SOUTH_OFFSET, maxZ: 23.95 + COURTYARD_SOUTH_OFFSET },
  { id: 'pos-satpam-bollards', minX: -14.2, maxX: -13.2, minZ: 15.2 + COURTYARD_SOUTH_OFFSET, maxZ: 16.7 + COURTYARD_SOUTH_OFFSET },
  { id: 'pos-satpam-bike', minX: -10.55, maxX: -9.35, minZ: 19.7 + COURTYARD_SOUTH_OFFSET, maxZ: 21.15 + COURTYARD_SOUTH_OFFSET },
  // Pos Satpam Betuah Portal frame posts & compact rear stop (leaves South & East wide open to car lot!)
  { id: 'satpam-portal-post-w', minX: -12.65, maxX: -12.22, minZ: 25.3 + COURTYARD_SOUTH_OFFSET, maxZ: 26.05 + COURTYARD_SOUTH_OFFSET },
  { id: 'satpam-portal-post-e', minX: -10.58, maxX: -10.15, minZ: 25.3 + COURTYARD_SOUTH_OFFSET, maxZ: 26.05 + COURTYARD_SOUTH_OFFSET },
  { id: 'satpam-portal-back', minX: -12.6, maxX: -10.2, minZ: 26.05 + COURTYARD_SOUTH_OFFSET, maxZ: 26.45 + COURTYARD_SOUTH_OFFSET },
  // Tanjakan West retaining curb & vertical 1.18m South retaining wall separating LUAR LAB from LAPANG PARKIR
  { id: 'courtyard-tanjakan-west-curb', minX: 15.45, maxX: 15.82, minZ: COURTYARD_EAST_RAMP_MIN_Z, maxZ: COURTYARD_SOUTH_RAMP_MAX_Z },
  { id: 'courtyard-retaining-satpam', minX: -25.5, maxX: -12.6, minZ: 25.6 + COURTYARD_SOUTH_OFFSET, maxZ: 26.75 + COURTYARD_SOUTH_OFFSET },
  // Direct vertical 1.18m South retaining wall behind lower motorcycle row (extends across x = -10.2..15.82 right to Tanjakan West curb!)
  { id: 'courtyard-retaining-south-drop', minX: -10.2, maxX: 15.82, minZ: COURTYARD_SOUTH_RAMP_MAX_Z - 0.35, maxZ: COURTYARD_SOUTH_RAMP_MAX_Z + 0.15 },
  // East TEMBOK perimeter wall running continuously from Lab East corner to top of Tanjakan (x = 20.6) + LUAR LAB East bike row
  { id: 'courtyard-back-east-connector', minX: 10.2, maxX: 21.0, minZ: 7.2, maxZ: 8.1 },
  { id: 'courtyard-tembok-east', minX: 20.45, maxX: 21.0, minZ: 7.4, maxZ: COURTYARD_SOUTH_RAMP_MAX_Z + 0.25 },
  { id: 'courtyard-kelas-north-wall', minX: 20.45, maxX: 27.4 + COURTYARD_EAST_BUILDING_OFFSET, minZ: COURTYARD_SOUTH_RAMP_MAX_Z - 0.3, maxZ: COURTYARD_SOUTH_RAMP_MAX_Z + 0.35 },
  { id: 'luar-lab-east-bikes', minX: 18.2, maxX: 20.4, minZ: 10.8, maxZ: 19.8 },
  // 3 LUAR LAB tree-ring concrete benches in the denah 2+1 triangle formation
  { id: 'tree-bench-east', minX: 3.4, maxX: 5.8, minZ: 13.6, maxZ: 16.0 },
  { id: 'tree-bench-center', minX: 3.4, maxX: 5.8, minZ: 22.0, maxZ: 24.4 },
  { id: 'tree-bench-west', minX: -6.4, maxX: -4.0, minZ: 17.8, maxZ: 20.2 },
  // Weathered concrete bollard post (Photo 1 center-right)
  { id: 'courtyard-concrete-bollard', minX: -1.9, maxX: -1.3, minZ: 18.9 + COURTYARD_SOUTH_OFFSET, maxZ: 19.5 + COURTYARD_SOUTH_OFFSET },
  // Foreground mossy concrete slab motorcycle cluster parked cleanly in front of vertical South retaining wall
  { id: 'foreground-pad-bikes', minX: -3.6, maxX: 1.9, minZ: 23.4 + COURTYARD_SOUTH_OFFSET, maxZ: 25.4 + COURTYARD_SOUTH_OFFSET },
  // Two foreground ringed palm trunks with raffia strings (Photo 1 right & Photo 2 foreground)
  { id: 'courtyard-palm-1', minX: 2.85, maxX: 3.55, minZ: 24.45 + COURTYARD_SOUTH_OFFSET, maxZ: 25.15 + COURTYARD_SOUTH_OFFSET },
  { id: 'courtyard-palm-2', minX: 8.45, maxX: 9.15, minZ: 22.85 + COURTYARD_SOUTH_OFFSET, maxZ: 23.55 + COURTYARD_SOUTH_OFFSET },
  // Photo 2 foreground scooters & classic naked/sport motorbike parked in front of vertical South retaining wall
  { id: 'photo2-foreground-bikes', minX: 4.0, maxX: 8.1, minZ: 23.8 + COURTYARD_SOUTH_OFFSET, maxZ: 25.9 + COURTYARD_SOUTH_OFFSET },
  // Hero multi-trunk banyan/ficus tree planter curb (outside shifted Tembok overhanging Tanjakan & Kelas)
  { id: 'courtyard-banyan-planter', minX: 20.5, maxX: 23.5, minZ: 22.1 + COURTYARD_SOUTH_OFFSET, maxZ: 25.1 + COURTYARD_SOUTH_OFFSET },
  // Single LAPANG PARKIR tree-ring bench directly below WC & yellow Pembatas Parkir + West-edge Hero Mossy Tree
  { id: 'tree-bench-se-1', minX: 10.35, maxX: 12.45, minZ: 44.35 + COURTYARD_SOUTH_OFFSET, maxZ: 46.45 + COURTYARD_SOUTH_OFFSET },
  { id: 'hero-mossy-tree-and-bench', minX: -24.5, maxX: -20.8, minZ: 42.5 + COURTYARD_SOUTH_OFFSET, maxZ: 45.5 + COURTYARD_SOUTH_OFFSET },
  // South-West Car Parking Lot: North car row (Black Accord, Silver SUV, Black SUV)
  { id: 'car-black-accord', minX: -17.9, maxX: -15.6, minZ: 26.7 + COURTYARD_SOUTH_OFFSET, maxZ: 30.2 + COURTYARD_SOUTH_OFFSET },
  { id: 'car-silver-suv', minX: -20.8, maxX: -18.5, minZ: 26.5 + COURTYARD_SOUTH_OFFSET, maxZ: 30.0 + COURTYARD_SOUTH_OFFSET },
  { id: 'car-black-suv', minX: -23.7, maxX: -21.4, minZ: 26.4 + COURTYARD_SOUTH_OFFSET, maxZ: 29.8 + COURTYARD_SOUTH_OFFSET },
  // South Car Row & Covered Shelter (Yellow Hatchback, Dark Gray MPV, Black SUV, Teal-Blue Atoz)
  { id: 'car-yellow-hatchback', minX: -14.7, maxX: -12.5, minZ: 34.4 + COURTYARD_SOUTH_OFFSET + COURTYARD_PARKING_EXTRA_DEPTH, maxZ: 38.0 + COURTYARD_SOUTH_OFFSET + COURTYARD_PARKING_EXTRA_DEPTH },
  { id: 'car-sw-shelter-row', minX: -25.0, maxX: -15.4, minZ: 34.6 + COURTYARD_SOUTH_OFFSET + COURTYARD_PARKING_EXTRA_DEPTH, maxZ: 39.5 + COURTYARD_SOUTH_OFFSET + COURTYARD_PARKING_EXTRA_DEPTH },
  { id: 'car-teal-atoz', minX: -11.45, maxX: -9.35, minZ: 34.7 + COURTYARD_SOUTH_OFFSET + COURTYARD_PARKING_EXTRA_DEPTH, maxZ: 38.2 + COURTYARD_SOUTH_OFFSET + COURTYARD_PARKING_EXTRA_DEPTH },
  // Continuous South yellow Pembatas Parkir + PARKIR MOTOR row (leaves open SPACE MOTOR bay behind it walkable!)
  { id: 'south-parking-divider-and-bikes', minX: -8.6, maxX: 14.6, minZ: 32.5 + COURTYARD_SOUTH_OFFSET + COURTYARD_PARKING_EXTRA_DEPTH, maxZ: 35.3 + COURTYARD_SOUTH_OFFSET + COURTYARD_PARKING_EXTRA_DEPTH },
  // Outer expanded perimeter walls + walkable Restroom Wing front corridor & 4 WC stalls
  { id: 'courtyard-bound-west-carlot', minX: -25.5, maxX: -24.5, minZ: 23.5 + COURTYARD_SOUTH_OFFSET, maxZ: 40.2 + COURTYARD_SOUTH_OFFSET + COURTYARD_PARKING_EXTRA_DEPTH },
  { id: 'courtyard-bound-south-wall', minX: -26.0, maxX: 23.4 + COURTYARD_EAST_BUILDING_OFFSET, minZ: 38.8 + COURTYARD_SOUTH_OFFSET + COURTYARD_PARKING_EXTRA_DEPTH, maxZ: 40.5 + COURTYARD_SOUTH_OFFSET + COURTYARD_PARKING_EXTRA_DEPTH },
  // East KELAS front scooter row & rope divider (starts at worldZ = 37.0 leaving 3.4m flat mouth from tanjakan onto LAPANG PARKIR!)
  { id: 'courtyard-east-front-scooters', minX: 15.2, maxX: 17.45, minZ: 15.0 + COURTYARD_SOUTH_OFFSET + COURTYARD_EAST_WING_Z_OFFSET, maxZ: 24.4 + COURTYARD_SOUTH_OFFSET + COURTYARD_EAST_WING_Z_OFFSET },
  // Shifted UNIKOM North Wing (KELAS) facade, blue stairs & rear terrace scooters
  { id: 'courtyard-east-building-north', minX: 17.9 + COURTYARD_EAST_BUILDING_OFFSET, maxX: 27.4 + COURTYARD_EAST_BUILDING_OFFSET, minZ: 11.6 + COURTYARD_SOUTH_OFFSET + COURTYARD_EAST_WING_Z_OFFSET, maxZ: 25.0 + COURTYARD_SOUTH_OFFSET + COURTYARD_EAST_WING_Z_OFFSET },
  // Rear terrace scooter parked beside breezeway stairs
  { id: 'courtyard-east-breezeway-bike', minX: 17.9 + COURTYARD_EAST_BUILDING_OFFSET, maxX: 19.8 + COURTYARD_EAST_BUILDING_OFFSET, minZ: 25.6 + COURTYARD_SOUTH_OFFSET + COURTYARD_EAST_WING_Z_OFFSET, maxZ: 26.8 + COURTYARD_SOUTH_OFFSET + COURTYARD_EAST_WING_Z_OFFSET },
  // Breezeway east building stop & Restroom Wing (WC) north end wall
  { id: 'courtyard-breezeway-east-stop', minX: 20.1 + COURTYARD_EAST_BUILDING_OFFSET, maxX: 27.4 + COURTYARD_EAST_BUILDING_OFFSET, minZ: 26.0 + COURTYARD_SOUTH_OFFSET + COURTYARD_EAST_WING_Z_OFFSET, maxZ: 30.22 + COURTYARD_SOUTH_OFFSET + COURTYARD_EAST_WING_Z_OFFSET },
  // Restroom front parked scooter row — leaves spacious walkway x: 17.45..22.7 clear & stops before SE L-corner!
  { id: 'courtyard-restroom-front-scooters', minX: 15.2, maxX: 17.45, minZ: 28.4 + COURTYARD_SOUTH_OFFSET + COURTYARD_EAST_WING_Z_OFFSET, maxZ: 34.4 + COURTYARD_SOUTH_OFFSET + COURTYARD_EAST_WING_Z_OFFSET },
  // Restroom Wing back & south structural walls (extended cleanly to expanded South wall)
  { id: 'courtyard-wc-east-back', minX: 22.85 + COURTYARD_EAST_BUILDING_OFFSET, maxX: 27.4 + COURTYARD_EAST_BUILDING_OFFSET, minZ: 29.5 + COURTYARD_SOUTH_OFFSET + COURTYARD_EAST_WING_Z_OFFSET, maxZ: 39.5 + COURTYARD_SOUTH_OFFSET + COURTYARD_PARKING_EXTRA_DEPTH },
  { id: 'courtyard-wc-south-end', minX: 20.1 + COURTYARD_EAST_BUILDING_OFFSET, maxX: 27.4 + COURTYARD_EAST_BUILDING_OFFSET, minZ: 36.18 + COURTYARD_SOUTH_OFFSET + COURTYARD_EAST_WING_Z_OFFSET, maxZ: 39.5 + COURTYARD_SOUTH_OFFSET + COURTYARD_PARKING_EXTRA_DEPTH },
  // Front wall piers between the 4 WC doorways
  { id: 'courtyard-wc-pier-0', minX: 20.1 + COURTYARD_EAST_BUILDING_OFFSET, maxX: 20.28 + COURTYARD_EAST_BUILDING_OFFSET, minZ: 30.2 + COURTYARD_SOUTH_OFFSET + COURTYARD_EAST_WING_Z_OFFSET, maxZ: 30.4 + COURTYARD_SOUTH_OFFSET + COURTYARD_EAST_WING_Z_OFFSET },
  { id: 'courtyard-wc-pier-1', minX: 20.1 + COURTYARD_EAST_BUILDING_OFFSET, maxX: 20.28 + COURTYARD_EAST_BUILDING_OFFSET, minZ: 31.3 + COURTYARD_SOUTH_OFFSET + COURTYARD_EAST_WING_Z_OFFSET, maxZ: 31.7 + COURTYARD_SOUTH_OFFSET + COURTYARD_EAST_WING_Z_OFFSET },
  { id: 'courtyard-wc-pier-2', minX: 20.1 + COURTYARD_EAST_BUILDING_OFFSET, maxX: 20.28 + COURTYARD_EAST_BUILDING_OFFSET, minZ: 32.6 + COURTYARD_SOUTH_OFFSET + COURTYARD_EAST_WING_Z_OFFSET, maxZ: 33.8 + COURTYARD_SOUTH_OFFSET + COURTYARD_EAST_WING_Z_OFFSET },
  { id: 'courtyard-wc-pier-3', minX: 20.1 + COURTYARD_EAST_BUILDING_OFFSET, maxX: 20.28 + COURTYARD_EAST_BUILDING_OFFSET, minZ: 34.7 + COURTYARD_SOUTH_OFFSET + COURTYARD_EAST_WING_Z_OFFSET, maxZ: 35.1 + COURTYARD_SOUTH_OFFSET + COURTYARD_EAST_WING_Z_OFFSET },
  { id: 'courtyard-wc-pier-4', minX: 20.1 + COURTYARD_EAST_BUILDING_OFFSET, maxX: 20.28 + COURTYARD_EAST_BUILDING_OFFSET, minZ: 36.0 + COURTYARD_SOUTH_OFFSET + COURTYARD_EAST_WING_Z_OFFSET, maxZ: 36.25 + COURTYARD_SOUTH_OFFSET + COURTYARD_EAST_WING_Z_OFFSET },
  // Interior partition walls separating the 4 WC stalls
  { id: 'courtyard-wc-div-01', minX: 20.1 + COURTYARD_EAST_BUILDING_OFFSET, maxX: 22.9 + COURTYARD_EAST_BUILDING_OFFSET, minZ: 31.46 + COURTYARD_SOUTH_OFFSET + COURTYARD_EAST_WING_Z_OFFSET, maxZ: 31.54 + COURTYARD_SOUTH_OFFSET + COURTYARD_EAST_WING_Z_OFFSET },
  { id: 'courtyard-wc-div-12', minX: 20.1 + COURTYARD_EAST_BUILDING_OFFSET, maxX: 22.9 + COURTYARD_EAST_BUILDING_OFFSET, minZ: 33.16 + COURTYARD_SOUTH_OFFSET + COURTYARD_EAST_WING_Z_OFFSET, maxZ: 33.24 + COURTYARD_SOUTH_OFFSET + COURTYARD_EAST_WING_Z_OFFSET },
  { id: 'courtyard-wc-div-23', minX: 20.1 + COURTYARD_EAST_BUILDING_OFFSET, maxX: 22.9 + COURTYARD_EAST_BUILDING_OFFSET, minZ: 34.86 + COURTYARD_SOUTH_OFFSET + COURTYARD_EAST_WING_Z_OFFSET, maxZ: 34.94 + COURTYARD_SOUTH_OFFSET + COURTYARD_EAST_WING_Z_OFFSET },
];

export const COURTYARD_WC_DOOR_COLLIDERS: readonly AabbCollider2D[] = COURTYARD_WC_STALLS.map(
  (stall) => ({
    id: `courtyard-wc-door-${stall.index}`,
    minX: stall.doorX - 0.08,
    maxX: stall.doorX + 0.08,
    minZ: stall.doorZ - stall.doorHalfWidth,
    maxZ: stall.doorZ + stall.doorHalfWidth,
  })
);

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
  // Keep outdoor courtyard colliders solid even if a player closes the glass door from outside
  ...LAB_COURTYARD_COLLIDERS,
];

export const LAB_COLLIDERS_DOOR_OPEN: readonly AabbCollider2D[] = [
  ...LAB_COLLIDERS.filter((c) => c.id !== 'wall-south'),
  // South wall split around Rear-Left Glass Doorway (x: -4.34 .. -3.16)
  { id: 'wall-south-left', minX: -5.6, maxX: GLASS_DOOR_BOUNDS.x - GLASS_DOOR_BOUNDS.halfWidth, minZ: 7.22, maxZ: 7.7 },
  { id: 'wall-south-right', minX: GLASS_DOOR_BOUNDS.x + GLASS_DOOR_BOUNDS.halfWidth, maxX: 5.6, minZ: 7.22, maxZ: 7.7 },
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
  glassDoorOpen = false,
  courtyardWcDoorsOpen: readonly boolean[] = [false, false, false, false]
): { x: number; z: number } {
  const baseColliders =
    glassDoorOpen && colliders === LAB_COLLIDERS ? LAB_COLLIDERS_DOOR_OPEN : colliders;
  const activeColliders =
    colliders === LAB_COLLIDERS
      ? [
          ...baseColliders,
          ...COURTYARD_WC_DOOR_COLLIDERS.filter((_, idx) => !courtyardWcDoorsOpen[idx]),
        ]
      : baseColliders;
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
