import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { buildKostNsp } from './KostNspBuilder';
import {
  KOST_NSP_COLLIDERS_SX,
  KOST_NSP_PLAN as P,
  KOST_NSP_SPAWN_DOOR,
  KOST_NSP_SPAWN_ROOM,
  KOST_NSP_Z as Z,
  isOnKostNspFloorSx,
} from './kostNspLayout';
import {
  COURTYARD_UPPER_Y,
  DIPATI_UKUR_SHIFT_X,
  KOST_NSP_SPAWN_POSE,
  LAB_COLLIDERS,
  PLAYER_EYE_HEIGHT,
  PLAYER_RADIUS,
  getCourtyardGroundY,
  resolvePlayerMovement,
} from './labLayout';
import { buildDagoToUnikomStreetCorridor } from './DagoToUnikomStreetBuilder';

const SW_Y = COURTYARD_UPPER_Y + 0.08;
const toX = (sx: number) => sx + DIPATI_UKUR_SHIFT_X;

/** Walks the player through way-points given as [sx, z] with the real collision + ground functions. */
function walk(points: ReadonlyArray<readonly [number, number]>): { sx: number; z: number; reached: boolean; minY: number; maxY: number } {
  let x = toX(points[0][0]);
  let z = points[0][1];
  let groundY = getCourtyardGroundY(x, z, SW_Y);
  let minY = groundY;
  let maxY = groundY;
  for (const [sx, tz] of points.slice(1)) {
    const tx = toX(sx);
    for (let i = 0; i < 2000; i += 1) {
      const dx = tx - x;
      const dz = tz - z;
      const dist = Math.hypot(dx, dz);
      if (dist < 0.02) break;
      const step = Math.min(0.08, dist);
      const next = resolvePlayerMovement(x, z, x + (dx / dist) * step, z + (dz / dist) * step, PLAYER_RADIUS, undefined, false, undefined, groundY);
      if (Math.hypot(next.x - x, next.z - z) < 1e-6) return { sx: x - DIPATI_UKUR_SHIFT_X, z, reached: false, minY, maxY };
      x = next.x;
      z = next.z;
      groundY = getCourtyardGroundY(x, z, groundY);
      minY = Math.min(minY, groundY);
      maxY = Math.max(maxY, groundY);
    }
    if (Math.hypot(tx - x, tz - z) > 0.05) return { sx: x - DIPATI_UKUR_SHIFT_X, z, reached: false, minY, maxY };
  }
  return { sx: x - DIPATI_UKUR_SHIFT_X, z, reached: true, minY, maxY };
}

const spawnSx = KOST_NSP_SPAWN_POSE.x - DIPATI_UKUR_SHIFT_X;
const doorMidSx = (KOST_NSP_SPAWN_DOOR.eastSx + KOST_NSP_SPAWN_DOOR.westSx) / 2;

describe('Kost Premium NSP (wake-up room 03, corridor, gang out to Jl. Dipati Ukur)', () => {
  it('has twenty rooms on two storeys and a wake-up pose with room to stand', () => {
    expect(P.roomsPerSide * 2 * P.storeys).toBe(20);
    expect(P.roomsEastSx - P.roomsPerSide * P.roomW).toBeCloseTo(P.roomsWestSx, 6);

    const R = KOST_NSP_SPAWN_ROOM;
    // Inside room 03, at eye height above the sidewalk-level floor, facing the door (+Z)
    expect(spawnSx).toBeGreaterThan(R.westSx);
    expect(spawnSx).toBeLessThan(R.eastSx);
    expect(KOST_NSP_SPAWN_POSE.z).toBeGreaterThan(R.minZ);
    expect(KOST_NSP_SPAWN_POSE.z).toBeLessThan(R.maxZ);
    expect(KOST_NSP_SPAWN_POSE.y).toBeCloseTo(SW_Y + PLAYER_EYE_HEIGHT, 6);
    expect(-Math.cos(KOST_NSP_SPAWN_POSE.yaw)).toBeCloseTo(1, 6);
    expect(getCourtyardGroundY(KOST_NSP_SPAWN_POSE.x, KOST_NSP_SPAWN_POSE.z, SW_Y)).toBeCloseTo(SW_Y, 6);
    // At least 0.6m from every wall and piece of furniture
    for (const c of LAB_COLLIDERS) {
      if (!c.id.startsWith('kost-nsp-')) continue;
      const dx = Math.max(c.minX - KOST_NSP_SPAWN_POSE.x, 0, KOST_NSP_SPAWN_POSE.x - c.maxX);
      const dz = Math.max(c.minZ - KOST_NSP_SPAWN_POSE.z, 0, KOST_NSP_SPAWN_POSE.z - c.maxZ);
      expect(Math.hypot(dx, dz), c.id).toBeGreaterThanOrEqual(0.6);
    }
    expect(LAB_COLLIDERS.filter((c) => c.id.startsWith('kost-nsp-'))).toHaveLength(KOST_NSP_COLLIDERS_SX.length);
    expect(LAB_COLLIDERS.some((c) => c.id === 'dipati-west-nsp-gang-back')).toBe(false);
  });

  it('lets the player walk from the bed-side out of the room, down the corridor and the gang to the street', () => {
    const out = walk([
      [spawnSx, KOST_NSP_SPAWN_POSE.z],
      [doorMidSx, KOST_NSP_SPAWN_POSE.z + 0.6],
      [doorMidSx, P.corridorZ],
      [P.eastSx + 1.0, P.corridorZ],
      [-49.0, P.corridorZ],
      [-46.0, P.corridorZ],
      [-41.0, P.corridorZ],
    ]);
    expect(out.reached, `stopped at sx ${out.sx.toFixed(2)}, z ${out.z.toFixed(2)}`).toBe(true);
    // One level all the way to the kerb, then the 8cm step down onto the asphalt
    expect(out.maxY).toBeCloseTo(SW_Y, 6);
    expect(out.minY).toBeCloseTo(COURTYARD_UPPER_Y, 6);
    expect(isOnKostNspFloorSx(spawnSx, KOST_NSP_SPAWN_POSE.z)).toBe(true);
    expect(isOnKostNspFloorSx(-80, P.corridorZ)).toBe(false);

    // And back in again, to the far end of the corridor
    const back = walk([
      [-46.0, P.corridorZ],
      [P.roomsWestSx + 0.7, P.corridorZ],
    ]);
    expect(back.reached, `stopped at sx ${back.sx.toFixed(2)}, z ${back.z.toFixed(2)}`).toBe(true);
  });

  it('keeps closed rooms, walls, furniture and the gated stair solid', () => {
    const blocked = (from: readonly [number, number], to: readonly [number, number]) => walk([from, to]).reached === false;
    const R = KOST_NSP_SPAWN_ROOM;
    // Closed room doors either side of the corridor
    expect(blocked([-60.0, P.corridorZ], [-60.0, Z.corridorMax + 1.5])).toBe(true);
    expect(blocked([-60.0, P.corridorZ], [-60.0, Z.corridorMin - 1.5])).toBe(true);
    expect(blocked([-71.0, P.corridorZ], [-71.0, Z.corridorMin - 1.5])).toBe(true);
    // Corridor wall beside the open door, room side walls, back wall with the window
    expect(blocked([R.westSx + 0.6, P.corridorZ], [R.westSx + 0.6, Z.corridorMin - 1.0])).toBe(true);
    expect(blocked([spawnSx, KOST_NSP_SPAWN_POSE.z + 0.9], [R.eastSx + 1.0, KOST_NSP_SPAWN_POSE.z + 0.9])).toBe(true);
    expect(blocked([spawnSx, KOST_NSP_SPAWN_POSE.z + 0.9], [R.westSx - 1.0, KOST_NSP_SPAWN_POSE.z + 0.9])).toBe(true);
    expect(blocked([spawnSx + 0.9, KOST_NSP_SPAWN_POSE.z], [spawnSx + 0.9, Z.northWall - 1.0])).toBe(true);
    // Bed, wardrobe, gated stair, back of the building, South wall of the gang
    expect(blocked([spawnSx, KOST_NSP_SPAWN_POSE.z], [R.bed.minSx + 0.3, KOST_NSP_SPAWN_POSE.z])).toBe(true);
    expect(blocked([spawnSx, KOST_NSP_SPAWN_POSE.z], [R.wardrobe.maxSx - 0.1, (R.wardrobe.minZ + R.wardrobe.maxZ) / 2])).toBe(true);
    expect(blocked([P.roomsWestSx + 0.8, P.corridorZ], [P.westSx + 0.3, P.corridorZ])).toBe(true);
    expect(blocked([-54.0, P.corridorZ], [-54.0, Z.corridorMax + 1.5])).toBe(true);
    expect(blocked([-54.0, P.corridorZ], [-54.0, Z.corridorMin - 1.5])).toBe(true);
    // Nobody walks in from outside through the outer walls
    expect(blocked([-66.0, Z.northWall - 1.2], [-66.0, Z.northWall + 1.0])).toBe(true);
    expect(blocked([P.westSx - 1.2, P.corridorZ], [P.westSx + 1.0, P.corridorZ])).toBe(true);
  });

  it('builds the kost with matching floors, doorway heads and a real window in room 03', () => {
    const kost = buildKostNsp({ groundY: SW_Y });
    kost.group.updateMatrixWorld(true);
    expect(kost.group.getObjectByName('KostNspRoom03')).toBeDefined();
    kost.group.traverse((o) => {
      const m = o as THREE.Mesh;
      if (m.isMesh) (m.material as THREE.Material).side = THREE.DoubleSide;
    });
    const bounds = new THREE.Box3().setFromObject(kost.group);
    // Two 3.0m storeys plus parapet and roof tank; stays behind the gang (sx <= -55.4) and off Harald / the ruko row
    expect(bounds.max.y - SW_Y).toBeGreaterThan(P.storeys * P.storeyH);
    expect(bounds.max.y - SW_Y).toBeLessThan(P.storeys * P.storeyH + 3.4);
    expect(bounds.max.x).toBeLessThanOrEqual(-55.0);
    expect(bounds.min.x).toBeGreaterThanOrEqual(P.westSx - 0.3);
    expect(bounds.max.z).toBeLessThanOrEqual(-136.2);
    expect(bounds.min.z).toBeGreaterThanOrEqual(-146.0);

    const ray = new THREE.Raycaster();
    const probe = (sx: number, z: number) => {
      ray.set(new THREE.Vector3(sx, SW_Y + 1.2, z), new THREE.Vector3(0, -1, 0));
      const down = ray.intersectObject(kost.group, true)[0];
      ray.set(new THREE.Vector3(sx, SW_Y + 0.3, z), new THREE.Vector3(0, 1, 0));
      const up = ray.intersectObject(kost.group, true)[0];
      return { floor: down ? down.point.y - SW_Y : Number.NaN, head: up ? up.point.y - SW_Y : Number.POSITIVE_INFINITY };
    };
    // Floors within 5cm of the walkable level (tile 2cm + room flooring + rug), full ceiling height in room and corridor
    for (const [sx, z] of [
      [spawnSx, KOST_NSP_SPAWN_POSE.z],
      [doorMidSx, P.corridorZ],
      [-57.0, P.corridorZ],
      [-70.0, P.corridorZ],
    ] as const) {
      const { floor, head } = probe(sx, z);
      expect(floor, `floor at ${sx},${z}`).toBeGreaterThanOrEqual(0);
      expect(floor, `floor at ${sx},${z}`).toBeLessThanOrEqual(0.05);
      expect(head, `ceiling at ${sx},${z}`).toBeGreaterThanOrEqual(P.ceilingH - 0.06);
    }
    // Door head of room 03 and of the entrance
    expect(probe(doorMidSx, Z.corridorMin).head).toBeCloseTo(P.doorH, 1);
    expect(probe(P.eastSx + P.wallT / 2, P.corridorZ).head).toBeCloseTo(2.37, 1);

    // The window of room 03 is a real opening: looking out from desk height hits only the glass pane
    const deskSx = (KOST_NSP_SPAWN_ROOM.desk.minSx + KOST_NSP_SPAWN_ROOM.desk.maxSx) / 2;
    ray.set(new THREE.Vector3(deskSx - 0.25, SW_Y + 1.55, KOST_NSP_SPAWN_POSE.z), new THREE.Vector3(0, 0, -1));
    const hits = ray.intersectObject(kost.group, true).filter((h) => h.point.z > Z.northWall - 0.4);
    expect(hits.length).toBeGreaterThanOrEqual(1);
    for (const h of hits) expect(((h.object as THREE.Mesh).material as THREE.Material).transparent).toBe(true);
    // A closed room's window is not see-through
    ray.set(new THREE.Vector3(-59.5, SW_Y + 1.55, Z.northWall - 2), new THREE.Vector3(0, 0, 1));
    const closed = ray.intersectObject(kost.group, true)[0];
    expect(((closed.object as THREE.Mesh).material as THREE.Material).transparent).toBe(false);

    expect(() => kost.dispose()).not.toThrow();
  });

  it('fits into the street world: mounted in the UNIKOM zone, open gang end, nothing else standing in it', () => {
    const street = buildDagoToUnikomStreetCorridor({ loadExternalModels: false });
    street.setForceAllVisibleForWarmup(true);
    street.staticGroup.updateMatrixWorld(true);
    // The source group is still there (its meshes are merged into the zone batches)
    expect(street.staticGroup.getObjectByName('KostPremiumNsp')).toBeDefined();
    street.staticGroup.traverse((o) => {
      const m = o as THREE.Mesh;
      if (!m.isMesh) return;
      for (const mat of Array.isArray(m.material) ? m.material : [m.material]) mat.side = THREE.DoubleSide;
    });
    const ray = new THREE.Raycaster();
    const firstUp = (sx: number, z: number, fromY: number) => {
      ray.set(new THREE.Vector3(toX(sx), SW_Y + fromY, z), new THREE.Vector3(0, 1, 0));
      const hit = ray.intersectObject(street.staticGroup, true)[0];
      return hit ? hit.point.y - SW_Y : Number.POSITIVE_INFINITY;
    };
    // Corridor, room and gang end have their full head height inside the whole world (no slab or old wall cutting through)
    expect(firstUp(spawnSx, KOST_NSP_SPAWN_POSE.z, 0.3)).toBeGreaterThanOrEqual(P.ceilingH - 0.06);
    expect(firstUp(-62.0, P.corridorZ, 0.3)).toBeGreaterThanOrEqual(P.ceilingH - 0.06);
    expect(firstUp(-57.0, P.corridorZ, 0.3)).toBeGreaterThanOrEqual(P.ceilingH - 0.06);
    // Horizontal sight line at chest height from the corridor out through the gang to the street
    ray.set(new THREE.Vector3(toX(-70.0), SW_Y + 1.3, P.corridorZ), new THREE.Vector3(1, 0, 0));
    const sight = ray.intersectObject(street.staticGroup, true)[0];
    expect(sight === undefined || sight.point.x > toX(-47.0)).toBe(true);
    // Walkable floor in the whole world matches the physics level
    for (const [sx, z] of [
      [spawnSx, KOST_NSP_SPAWN_POSE.z],
      [-62.0, P.corridorZ],
      [-56.6, P.corridorZ],
      [-52.0, P.corridorZ],
    ] as const) {
      ray.set(new THREE.Vector3(toX(sx), SW_Y + 1.2, z), new THREE.Vector3(0, -1, 0));
      const hit = ray.intersectObject(street.staticGroup, true)[0];
      expect(hit, `no floor at ${sx},${z}`).toBeDefined();
      expect(Math.abs(hit.point.y - getCourtyardGroundY(toX(sx), z, SW_Y)), `floor at ${sx},${z}`).toBeLessThanOrEqual(0.05);
    }
    street.dispose();
  }, 120000);
});
