import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { buildAkhbarToGadaiZone } from './AkhbarToGadaiRowBuilder';
import {
  AKHBAR_GADAI_COLLIDERS,
  AKHBAR_GADAI_ORIGIN as O,
  AKHBAR_GADAI_PLAN as P,
  isOnAkhbarGadaiLot,
} from './akhbarToGadaiLayout';
import { queryBandungRoadSurface } from './BandungRoadNetwork';
import { COURTYARD_UPPER_Y, PLAYER_RADIUS, getCourtyardGroundY, resolvePlayerMovement } from './labLayout';

const SW_Y = COURTYARD_UPPER_Y + 0.08;

/** Walks the player along zone-local way-points through the real collision resolver. */
function walk(points: ReadonlyArray<readonly [number, number]>): { x: number; z: number; reached: boolean } {
  let x = points[0][0] + O.x;
  let z = points[0][1] + O.z;
  for (const [lx, lz] of points.slice(1)) {
    const tx = lx + O.x;
    const tz = lz + O.z;
    for (let i = 0; i < 600; i += 1) {
      const dx = tx - x;
      const dz = tz - z;
      const dist = Math.hypot(dx, dz);
      if (dist < 0.02) break;
      const step = Math.min(0.08, dist);
      const next = resolvePlayerMovement(
        x,
        z,
        x + (dx / dist) * step,
        z + (dz / dist) * step,
        PLAYER_RADIUS,
        undefined,
        false,
        undefined,
        SW_Y
      );
      if (Math.hypot(next.x - x, next.z - z) < 1e-6) return { x: x - O.x, z: z - O.z, reached: false };
      x = next.x;
      z = next.z;
    }
    if (Math.hypot(tx - x, tz - z) > 0.05) return { x: x - O.x, z: z - O.z, reached: false };
  }
  return { x: x - O.x, z: z - O.z, reached: true };
}

describe('Akhbar -> Gadai Elektronik row (Dokter Gigi, Baso Aci, juice kiosk + stair building, Gadai)', () => {
  it('builds the four photo-matched units inside the lot, between Akhbar and the next ruko', () => {
    const zone = buildAkhbarToGadaiZone({ groundY: SW_Y });
    zone.group.updateMatrixWorld(true);
    expect(zone.group.name).toBe('AkhbarToGadaiRow');
    for (const name of ['DokterGigiHasiana', 'BasoAciTulangMuda', 'EsTelerSultan88', 'GadaiElektronik']) {
      expect(zone.group.getObjectByName(name), name).toBeDefined();
    }
    expect(zone.bikeSlots).toHaveLength(7);

    const bounds = new THREE.Box3().setFromObject(zone.group);
    // Never crosses into Akhbar (North) and only roof / pillar overhangs reach past the lot's South line
    expect(bounds.max.z).toBeLessThanOrEqual(O.z + 0.001);
    expect(bounds.min.z).toBeGreaterThanOrEqual(O.z + P.endZ - 0.2);
    // Nothing solid reaches the kerb: the sidewalk is 2.3m wide and only the tree crown overhangs it
    expect(bounds.max.x).toBeLessThanOrEqual(O.x + 2.8);
    expect(bounds.min.x).toBeGreaterThanOrEqual(O.x + P.gadai.rearBackX - 0.2);

    // Measured heights: fascia tops, three-storey stair building, rooftop billboard above the yellow building
    const unitTop = (name: string) => new THREE.Box3().setFromObject(zone.group.getObjectByName(name)!).max.y - SW_Y;
    expect(unitTop('BasoAciTulangMuda')).toBeGreaterThanOrEqual(P.redTopY - 0.01);
    expect(unitTop('EsTelerSultan88')).toBeGreaterThan(P.stairBay.height);
    expect(unitTop('EsTelerSultan88')).toBeLessThan(P.stairBay.height + 0.8);
    expect(unitTop('GadaiElektronik')).toBeGreaterThan(P.gadai.rearHeight + 3.0);
    expect(unitTop('GadaiElektronik')).toBeLessThan(P.gadai.rearHeight + 4.6);

    // Every drawn sign shares one atlas texture that fits a 2048 square
    const atlas = zone.group.userData.signAtlas as { width: number; height: number; usedHeight: number; signs: number };
    expect(atlas.signs).toBeGreaterThanOrEqual(20);
    expect(atlas.usedHeight).toBeLessThanOrEqual(atlas.height);
    expect(atlas.height).toBeLessThanOrEqual(2048);

    expect(() => zone.dispose()).not.toThrow();
  });

  it('keeps head-high things clear of pedestrians and floors flush with the sidewalk', () => {
    const zone = buildAkhbarToGadaiZone({ groundY: SW_Y });
    zone.group.updateMatrixWorld(true);
    zone.group.traverse((o) => {
      const m = o as THREE.Mesh;
      if (!m.isMesh) return;
      for (const mat of Array.isArray(m.material) ? m.material : [m.material]) mat.side = THREE.DoubleSide;
    });
    const ray = new THREE.Raycaster();
    const probe = (lx: number, lz: number) => {
      ray.set(new THREE.Vector3(lx + O.x, SW_Y + 1.2, lz + O.z), new THREE.Vector3(0, -1, 0));
      const down = ray.intersectObject(zone.group, true)[0];
      ray.set(new THREE.Vector3(lx + O.x, SW_Y + 0.3, lz + O.z), new THREE.Vector3(0, 1, 0));
      const up = ray.intersectObject(zone.group, true)[0];
      return {
        floor: down ? down.point.y - SW_Y : Number.NaN,
        headroom: up ? up.point.y - SW_Y : Number.POSITIVE_INFINITY,
      };
    };
    // [x, z, minimum headroom]: forecourt, Baso entrance + terrace, stair lane, Gadai driveway + shop
    const walkable: Array<[number, number, number]> = [
      [-1.2, -2.0, 2.6],
      [-1.2, -8.0, 2.6],
      [-4.2, -8.15, 2.6],
      [-3.0, -11.0, 2.6],
      [-1.6, -13.8, 2.6],
      [-0.2, -16.5, 2.6],
      [-1.0, -20.0, 2.0],
      [-1.5, -25.0, 3.0],
      [-2.5, -27.0, 3.0],
      [-4.8, -27.0, 2.45],
    ];
    for (const [lx, lz, minHead] of walkable) {
      const { floor, headroom } = probe(lx, lz);
      expect(floor, `floor at ${lx},${lz}`).toBeGreaterThanOrEqual(-0.001);
      expect(floor, `floor at ${lx},${lz}`).toBeLessThanOrEqual(0.04);
      expect(headroom, `headroom at ${lx},${lz}`).toBeGreaterThanOrEqual(minHead);
      expect(getCourtyardGroundY(lx + O.x, lz + O.z, SW_Y)).toBeCloseTo(SW_Y, 5);
    }
    // Signs that hang over the forecourt stay above head height: blue blade sign, dentist lightbox, kiosk awning
    expect(probe(-1.9, P.gadai.signPoleZ).headroom).toBeGreaterThanOrEqual(1.85);
    expect(probe(0.34, -3.52).headroom).toBeGreaterThanOrEqual(1.8);
    expect(probe(1.7, -19.8).headroom).toBeGreaterThanOrEqual(1.85);
    // Baso Aci doorway header (2.45m) and the Gadai door header (2.3m)
    expect(probe(P.shopFrontX - 0.1, -7.5).headroom).toBeCloseTo(2.45, 1);
    expect(probe(P.gadai.shopWallX, -27.0).headroom).toBeCloseTo(2.3, 1);
    zone.dispose();
  });

  it('puts the whole lot at sidewalk level and leaves the asphalt alone', () => {
    expect(isOnAkhbarGadaiLot(O.x - 1.0, O.z - 10)).toBe(true);
    expect(isOnAkhbarGadaiLot(O.x + 0.5, O.z - 10)).toBe(false);
    expect(isOnAkhbarGadaiLot(O.x - 1.0, O.z + 0.5)).toBe(false);
    expect(isOnAkhbarGadaiLot(O.x - 1.0, O.z + P.endZ - 0.5)).toBe(false);
    // Road centre next to the row stays at road level
    expect(getCourtyardGroundY(-41.5, O.z - 10, SW_Y)).toBeCloseTo(COURTYARD_UPPER_Y, 5);
    expect(getCourtyardGroundY(O.x + 1.0, O.z - 10, SW_Y)).toBeCloseTo(SW_Y, 5);
  });

  it('lets the player walk into the Baso Aci dining room and terrace and into the Gadai shop', () => {
    // Sidewalk -> doorway -> between the two tables -> terrace -> up to the rail counter
    const baso = walk([
      [1.5, -7.5],
      [-3.2, -8.1],
      [-4.1, -8.15],
      [-2.9, -8.2],
      [-2.9, -10.6],
      [-2.2, -12.4],
      [-1.4, -14.2],
    ]);
    expect(baso.reached, `stopped at ${baso.x.toFixed(2)}, ${baso.z.toFixed(2)}`).toBe(true);
    // Sidewalk -> flagstone driveway -> yellow door -> shop floor in front of the counter
    const gadai = walk([
      [1.5, -25.0],
      [-2.4, -27.0],
      [-4.6, -27.0],
      [-4.6, -24.5],
    ]);
    expect(gadai.reached, `stopped at ${gadai.x.toFixed(2)}, ${gadai.z.toFixed(2)}`).toBe(true);
    // Around the South side of the juice kiosk and up the narrow passage between kiosk and stair
    const lane = walk([
      [1.9, -21.7],
      [-1.02, -21.7],
      [-1.02, -18.6],
    ]);
    expect(lane.reached, `stopped at ${lane.x.toFixed(2)}, ${lane.z.toFixed(2)}`).toBe(true);
  });

  it('keeps every wall, rail and street prop solid', () => {
    const blocked = (from: readonly [number, number], to: readonly [number, number]) => walk([from, to]).reached === false;
    // Closed dentist shopfront, terrace rail (front and diagonal), stone room, stair building, kiosk
    expect(blocked([-1.0, -1.3], [-4.0, -1.3])).toBe(true);
    expect(blocked([0.3, -13.6], [-2.0, -13.6])).toBe(true);
    expect(blocked([-0.6, -11.0], [-3.0, -11.6])).toBe(true);
    expect(blocked([0.0, -16.8], [-3.0, -16.8])).toBe(true);
    expect(blocked([-1.0, -20.5], [-4.0, -20.5])).toBe(true);
    expect(blocked([1.6, -19.8], [-0.2, -19.8])).toBe(true);
    // Gadai stone wall beside the door, boundary wall, rear building behind the counter
    expect(blocked([-2.0, -24.5], [-4.5, -24.5])).toBe(true);
    expect(blocked([-1.5, -27.8], [-1.5, -29.6])).toBe(true);
    expect(blocked([-4.6, -27.0], [-8.0, -27.0])).toBe(true);
    // Tree, bench, dumpster and poster planter on the forecourt
    expect(blocked([0.35, -2.4], [0.35, -4.0])).toBe(true);
    expect(blocked([1.6, -13.9], [-0.4, -13.9])).toBe(true);
    expect(blocked([1.9, -17.0], [0.2, -17.0])).toBe(true);

    // At least 0.75m of sidewalk stays free beside every prop, and no collider touches the asphalt
    for (const c of AKHBAR_GADAI_COLLIDERS) {
      expect(c.maxX, c.id).toBeLessThanOrEqual(O.x + 1.55);
      expect(c.minX, c.id).toBeLessThan(c.maxX);
      expect(c.minZ, c.id).toBeLessThan(c.maxZ);
      expect(c.maxZ, c.id).toBeLessThanOrEqual(O.z + 0.001);
      expect(c.minZ, c.id).toBeGreaterThanOrEqual(O.z + P.endZ - 0.001);
      expect(queryBandungRoadSurface((c.minX + c.maxX) / 2, (c.minZ + c.maxZ) / 2).onRoad, c.id).toBe(false);
    }
    const alongKerb = walk([
      [1.95, 2.0],
      [1.95, -31.0],
    ]);
    expect(alongKerb.reached, `stopped at ${alongKerb.x.toFixed(2)}, ${alongKerb.z.toFixed(2)}`).toBe(true);
  });
});
