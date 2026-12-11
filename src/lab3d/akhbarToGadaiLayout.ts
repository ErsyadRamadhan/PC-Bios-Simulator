/**
 * Plan of the Jl. Dipati Ukur West-side row between Akhbar Digital Printing and Gadai Elektronik
 * (Dokter Gigi -> Baso Aci Tulang Muda -> juice kiosk + stair building -> Gadai Elektronik).
 *
 * Pure data shared by the 3D builder, the physics colliders and the ground-height query, so all three
 * always agree. Zone-local axes: +X towards the road, -Z along the street away from Akhbar, Y up from
 * the sidewalk datum. Local origin = back edge of the West sidewalk at the South end of Akhbar.
 *
 * Dimensions were measured from the four street photos supplied for this row (door leaf 0.9m / 2.1m,
 * 660L bin and scooters as scale objects); see the builder for the per-element notes.
 */
export const AKHBAR_GADAI_ORIGIN = { x: -50.2, z: -252.8 } as const;

export const AKHBAR_GADAI_PLAN = {
  /** Total frontage from Akhbar to the next ruko (Toko Plastik / OXVA). */
  endZ: -29.2,
  /** Rear limit of the modelled masses. */
  backX: -9.6,
  /** Shopfront wall line of the dentist and of the Baso Aci entrance. */
  shopFrontX: -2.4,
  /** Face of the corrugated fascia above those shopfronts. */
  fasciaX: -1.5,
  /** Underside of the corrugated fascia = top of the shop storey. */
  shopH: 2.65,
  greenTopY: 5.4,
  redTopY: 5.2,
  dentist: { z0: 0, z1: -6.0 },
  baso: {
    z0: -6.0,
    entranceMaxZ: -6.3,
    entranceMinZ: -8.7,
    /** The fascia and the terrace rail swing out diagonally between these two lines. */
    diagZ0: -10.0,
    diagZ1: -12.7,
    /** Terrace rail / stone wall line and fascia face of the projecting South part. */
    terraceRailX: -0.6,
    terraceFasciaX: 0.0,
    terraceOpenMinZ: -14.9,
    z1: -18.0,
    entranceBackX: -6.4,
    terraceBackX: -4.6,
  },
  stairBay: {
    z0: -18.0,
    z1: -22.6,
    wallX: -2.6,
    laneOuterX: -1.45,
    landingY: 3.9,
    landingMinZ: -19.0,
    flightMinZ: -22.5,
    height: 9.6,
    kiosk: { minX: -0.6, maxX: 0.9, minZ: -20.9, maxZ: -18.7 },
  },
  gadai: {
    z0: -22.6,
    z1: -29.2,
    shopWallX: -3.2,
    shopBackX: -6.6,
    shopRoofY: 3.3,
    doorMaxZ: -26.2,
    doorMinZ: -27.8,
    pierMinZ: -28.5,
    rearBackX: -10.5,
    rearHeight: 10.2,
    signPoleZ: -22.95,
  },
} as const;

export interface AkhbarGadaiCollider {
  id: string;
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

const P = AKHBAR_GADAI_PLAN;

/** Stepped boxes following the diagonal terrace rail of Baso Aci. */
const BASO_DIAGONAL_RAIL_STEPS = 3;

const LOCAL_COLLIDERS: readonly AkhbarGadaiCollider[] = [
  // --- Dokter Gigi: closed clinic ---
  { id: 'dentist-shell', minX: P.backX, maxX: P.shopFrontX, minZ: P.dentist.z1, maxZ: P.dentist.z0 },
  { id: 'dentist-tree', minX: 0.05, maxX: 0.65, minZ: -3.6, maxZ: -3.0 },
  { id: 'dentist-bench', minX: 0.7, maxX: 1.2, minZ: -4.55, maxZ: -3.25 },
  { id: 'dentist-post-sign', minX: 0.2, maxX: 0.4, minZ: -4.1, maxZ: -3.9 },

  // --- Baso Aci: walk-in entrance room + open dining terrace ---
  { id: 'baso-party-wall-north', minX: P.baso.entranceBackX, maxX: P.shopFrontX + 0.15, minZ: -6.3, maxZ: -6.0 },
  { id: 'baso-entrance-back', minX: P.backX, maxX: P.baso.entranceBackX, minZ: P.baso.diagZ0, maxZ: P.baso.z0 },
  { id: 'baso-cashier-counter', minX: P.baso.entranceBackX, maxX: -5.5, minZ: -9.4, maxZ: -6.9 },
  { id: 'baso-front-pier-south', minX: P.shopFrontX - 0.15, maxX: P.shopFrontX + 0.15, minZ: P.baso.diagZ0, maxZ: P.baso.entranceMinZ },
  ...Array.from({ length: BASO_DIAGONAL_RAIL_STEPS }, (_, i) => {
    const stepZ = (P.baso.diagZ1 - P.baso.diagZ0) / BASO_DIAGONAL_RAIL_STEPS;
    const stepX = (P.baso.terraceRailX - P.shopFrontX) / BASO_DIAGONAL_RAIL_STEPS;
    return {
      id: `baso-rail-diagonal-${i}`,
      minX: P.shopFrontX + stepX * i - 0.14,
      maxX: P.shopFrontX + stepX * (i + 1) + 0.14,
      minZ: P.baso.diagZ0 + stepZ * (i + 1),
      maxZ: P.baso.diagZ0 + stepZ * i,
    };
  }),
  { id: 'baso-rail-front', minX: P.baso.terraceRailX - 0.38, maxX: P.baso.terraceRailX + 0.12, minZ: P.baso.terraceOpenMinZ, maxZ: P.baso.diagZ1 },
  { id: 'baso-kitchen-and-booth', minX: P.backX, maxX: P.baso.terraceBackX + 0.65, minZ: P.baso.terraceOpenMinZ, maxZ: P.baso.diagZ0 },
  { id: 'baso-stone-room', minX: P.backX, maxX: P.baso.terraceRailX, minZ: P.baso.z1, maxZ: P.baso.terraceOpenMinZ },
  { id: 'baso-table-entrance-1', minX: -4.55, maxX: -3.85, minZ: -7.55, maxZ: -6.85 },
  { id: 'baso-table-entrance-2', minX: -4.55, maxX: -3.85, minZ: -9.45, maxZ: -8.75 },
  { id: 'baso-table-terrace-1', minX: -3.95, maxX: -3.25, minZ: -11.75, maxZ: -11.05 },
  { id: 'baso-table-terrace-2', minX: -3.95, maxX: -3.25, minZ: -13.75, maxZ: -13.05 },
  { id: 'baso-utility-pole', minX: 0.08, maxX: 0.78, minZ: -12.8, maxZ: -12.3 },
  { id: 'baso-dumpster', minX: 0.2, maxX: 1.05, minZ: -14.55, maxZ: -13.25 },
  { id: 'baso-poster-planter', minX: -0.12, maxX: 1.55, minZ: -18.1, maxZ: -15.65 },

  // --- Juice kiosk + stair building ---
  { id: 'kiosk', minX: P.stairBay.kiosk.minX - 0.05, maxX: P.stairBay.kiosk.maxX + 0.05, minZ: P.stairBay.kiosk.minZ - 0.05, maxZ: P.stairBay.kiosk.maxZ + 0.05 },
  { id: 'stair-building', minX: P.backX, maxX: P.stairBay.laneOuterX + 0.05, minZ: P.stairBay.z1, maxZ: P.stairBay.z0 },

  // --- Gadai Elektronik: driveway + walk-in shop ---
  { id: 'gadai-sign-poles', minX: -0.2, maxX: 0.45, minZ: -23.15, maxZ: -22.65 },
  { id: 'gadai-front-wall', minX: P.gadai.shopWallX - 0.2, maxX: P.gadai.shopWallX + 0.2, minZ: P.gadai.doorMaxZ, maxZ: P.gadai.z0 },
  { id: 'gadai-door-pier', minX: P.gadai.shopWallX - 0.2, maxX: P.gadai.shopWallX + 0.2, minZ: P.gadai.pierMinZ, maxZ: P.gadai.doorMinZ },
  { id: 'gadai-boundary-wall', minX: P.gadai.shopBackX, maxX: 0.0, minZ: P.gadai.z1, maxZ: P.gadai.pierMinZ },
  { id: 'gadai-rear-building', minX: P.gadai.rearBackX, maxX: P.gadai.shopBackX, minZ: P.gadai.z1, maxZ: P.gadai.z0 },
  { id: 'gadai-counter', minX: P.gadai.shopBackX, maxX: -5.5, minZ: -26.4, maxZ: -23.6 },
];

/** World-space solid colliders of the row (ids prefixed `col-akhbar-ithb-gadai-`). */
export const AKHBAR_GADAI_COLLIDERS: readonly AkhbarGadaiCollider[] = LOCAL_COLLIDERS.map((c) => ({
  id: `col-akhbar-ithb-gadai-${c.id}`,
  minX: c.minX + AKHBAR_GADAI_ORIGIN.x,
  maxX: c.maxX + AKHBAR_GADAI_ORIGIN.x,
  minZ: c.minZ + AKHBAR_GADAI_ORIGIN.z,
  maxZ: c.maxZ + AKHBAR_GADAI_ORIGIN.z,
}));

/**
 * True on the paved lots of the row (forecourts, Baso Aci dining floor, Gadai driveway and shop floor).
 * These sit flush with the sidewalk, 8cm above the asphalt.
 */
export function isOnAkhbarGadaiLot(x: number, z: number): boolean {
  const lx = x - AKHBAR_GADAI_ORIGIN.x;
  const lz = z - AKHBAR_GADAI_ORIGIN.z;
  return lx >= P.gadai.rearBackX && lx <= 0 && lz <= 0 && lz >= P.endZ;
}
