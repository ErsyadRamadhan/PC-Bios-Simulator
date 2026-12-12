import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { buildKostNsp } from './KostNspBuilder';
import {
  KOST_NSP_L2_COLLIDERS_SX,
  KOST_NSP_PLAN as P,
  KOST_NSP_SPAWN_DOOR,
  KOST_NSP_SPAWN_ROOM,
  KOST_NSP_STAIR as S,
  KOST_NSP_Z as Z,
  isInKostNspFootprintSx,
  isOnKostNspStairSx,
} from './kostNspLayout';
import {
  LEDGE_FALL_THRESHOLD,
  createInitialPlayerJumpState,
  reconcilePlayerGroundSurface,
} from './PlayerJumpPhysics';
import {
  COURTYARD_UPPER_Y,
  DIPATI_UKUR_SHIFT_X,
  KOST_NSP_L2_COLLIDERS,
  KOST_NSP_SPAWN_POSE,
  LAB_COLLIDERS,
  PLAYER_EYE_HEIGHT,
  PLAYER_RADIUS,
  getCourtyardGroundY,
  resolvePlayerMovement,
} from './labLayout';
import { buildDagoToUnikomStreetCorridor } from './DagoToUnikomStreetBuilder';

const SW_Y = COURTYARD_UPPER_Y + 0.08;
const L2_Y = SW_Y + P.floor2Offset;
const L3_Y = SW_Y + P.floor3Offset;
const toX = (sx: number) => sx + DIPATI_UKUR_SHIFT_X;

/** Walks the player through way-points given as [sx, z] starting at `startGroundY` with real collision + ground physics. */
function walk(
  points: ReadonlyArray<readonly [number, number]>,
  startGroundY = L2_Y
): { sx: number; z: number; groundY: number; reached: boolean; minY: number; maxY: number } {
  let x = toX(points[0][0]);
  let z = points[0][1];
  let groundY = getCourtyardGroundY(x, z, startGroundY);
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
      const next = resolvePlayerMovement(
        x,
        z,
        x + (dx / dist) * step,
        z + (dz / dist) * step,
        PLAYER_RADIUS,
        undefined,
        false,
        undefined,
        groundY
      );
      if (Math.hypot(next.x - x, next.z - z) < 1e-6) {
        return { sx: x - DIPATI_UKUR_SHIFT_X, z, groundY, reached: false, minY, maxY };
      }
      x = next.x;
      z = next.z;
      groundY = getCourtyardGroundY(x, z, groundY);
      minY = Math.min(minY, groundY);
      maxY = Math.max(maxY, groundY);
    }
    if (Math.hypot(tx - x, tz - z) > 0.05) {
      return { sx: x - DIPATI_UKUR_SHIFT_X, z, groundY, reached: false, minY, maxY };
    }
  }
  return { sx: x - DIPATI_UKUR_SHIFT_X, z, groundY, reached: true, minY, maxY };
}

const spawnSx = KOST_NSP_SPAWN_POSE.x - DIPATI_UKUR_SHIFT_X;
const doorMidSx = (KOST_NSP_SPAWN_DOOR.eastSx + KOST_NSP_SPAWN_DOOR.westSx) / 2;

describe('Kost Premium NSP on Lantai 2 & Lantai 3 above Harald Barbershop (not in the gang)', () => {
  it('places 20 rooms across Lantai 2 & 3 above Harald Barbershop, restores the gang dead-end, and spawns safely in Room 03 Lantai 2', () => {
    expect(P.roomsPerSide * 2 * P.storeys).toBe(20);
    expect(P.roomsEastSx - P.roomsPerSide * P.roomW).toBeCloseTo(P.roomsWestSx, 6);

    const R = KOST_NSP_SPAWN_ROOM;
    expect(spawnSx).toBeGreaterThan(R.westSx);
    expect(spawnSx).toBeLessThan(R.eastSx);
    expect(KOST_NSP_SPAWN_POSE.z).toBeGreaterThan(R.minZ);
    expect(KOST_NSP_SPAWN_POSE.z).toBeLessThan(R.maxZ);
    expect(KOST_NSP_SPAWN_POSE.y).toBeCloseTo(L2_Y + PLAYER_EYE_HEIGHT, 6);
    expect(-Math.cos(KOST_NSP_SPAWN_POSE.yaw)).toBeCloseTo(1, 6);
    expect(getCourtyardGroundY(KOST_NSP_SPAWN_POSE.x, KOST_NSP_SPAWN_POSE.z, L2_Y)).toBeCloseTo(L2_Y, 6);

    // At least 0.55m clearance from every L2 wall and piece of furniture
    for (const c of KOST_NSP_L2_COLLIDERS) {
      const dx = Math.max(c.minX - KOST_NSP_SPAWN_POSE.x, 0, KOST_NSP_SPAWN_POSE.x - c.maxX);
      const dz = Math.max(c.minZ - KOST_NSP_SPAWN_POSE.z, 0, KOST_NSP_SPAWN_POSE.z - c.maxZ);
      expect(Math.hypot(dx, dz), c.id).toBeGreaterThanOrEqual(0.55);
    }
    expect(KOST_NSP_L2_COLLIDERS).toHaveLength(KOST_NSP_L2_COLLIDERS_SX.length);
    // Kampung gang dead-end is restored on Ground Floor (Kost NSP is NOT inside the gang!)
    expect(LAB_COLLIDERS.some((c) => c.id === 'dipati-west-nsp-gang-back')).toBe(true);
    expect(LAB_COLLIDERS.some((c) => c.id.startsWith('kost-nsp-'))).toBe(false);
    expect(isInKostNspFootprintSx(spawnSx, KOST_NSP_SPAWN_POSE.z)).toBe(true);
    expect(isInKostNspFootprintSx(-80, P.corridorZ)).toBe(false);
  });

  it('lets the player walk from Room 03 Lantai 2 out onto the Harald Front Balcony, down the black steel switchback stairs to Jl. Dipati Ukur, and back up to Lantai 2 & Lantai 3', () => {
    // 1. Walk from Room 03 (Lantai 2) -> Corridor -> Harald Floor 2 Front Balcony overlooking Jl. Dipati Ukur
    const toBalconyL2 = walk(
      [
        [spawnSx, KOST_NSP_SPAWN_POSE.z],
        [doorMidSx, KOST_NSP_SPAWN_POSE.z + 0.5],
        [doorMidSx, P.corridorZ],
        [-52.3, P.corridorZ],
        [-50.5, P.corridorZ],
      ],
      L2_Y
    );
    expect(toBalconyL2.reached, `balcony L2 stopped at sx ${toBalconyL2.sx.toFixed(2)}, z ${toBalconyL2.z.toFixed(2)}`).toBe(true);
    expect(toBalconyL2.groundY).toBeCloseTo(L2_Y, 4);

    // 2. Walk from Floor 2 Balcony -> Cross-Hallway -> Stair Lobby -> Down Flight 1B -> Mid-Landing 1 -> Down Flight 1A -> Jl. Dipati Ukur sidewalk!
    const downToStreet = walk(
      [
        [-50.5, P.corridorZ],
        [-52.3, P.corridorZ],
        [-52.3, -136.7],
        [-50.5, -136.7],
        [-50.5, S.midZ - 0.35],
        [-48.88, S.midZ - 0.35],
        [-48.88, -137.15],
        [-46.0, -137.15],
      ],
      L2_Y
    );
    expect(
      downToStreet.reached,
      `downToStreet stopped at sx ${downToStreet.sx.toFixed(2)}, z ${downToStreet.z.toFixed(2)}, y ${downToStreet.groundY.toFixed(2)}`
    ).toBe(true);
    expect(downToStreet.groundY).toBeCloseTo(SW_Y, 4);

    // 3. Walk back UP from Jl. Dipati Ukur sidewalk -> Flight 1A -> Mid 1 -> Flight 1B -> L2 Landing -> Flight 2A -> Mid 2 -> Flight 2B -> Lantai 3 Corridor & Balcony!
    const upToL3 = walk(
      [
        [-46.0, -137.15],
        [-48.88, -137.15],
        [-48.88, S.midZ - 0.35],
        [-50.5, S.midZ - 0.35],
        [-50.5, -136.7],
        [-48.88, -136.7],
        [-48.88, S.midZ - 0.35],
        [-50.5, S.midZ - 0.35],
        [-50.5, -136.7],
        [-52.3, -136.7],
        [-52.3, P.corridorZ],
        [-50.5, P.corridorZ],
      ],
      SW_Y
    );
    expect(
      upToL3.reached,
      `upToL3 stopped at sx ${upToL3.sx.toFixed(2)}, z ${upToL3.z.toFixed(2)}, y ${upToL3.groundY.toFixed(2)}`
    ).toBe(true);
    expect(upToL3.groundY).toBeCloseTo(L3_Y, 4);
  });

  it('keeps Harald Barbershop solid on Ground Floor, and keeps closed rooms, furniture & balcony railings solid on Lantai 2 & 3', () => {
    const blocked = (from: readonly [number, number], to: readonly [number, number], y = L2_Y) =>
      walk([from, to], y).reached === false;
    const R = KOST_NSP_SPAWN_ROOM;
    // Ground floor: Harald Barbershop front wall stays solid, and kampung gang stops at restored back wall
    expect(blocked([-48.5, -131.0], [-52.0, -131.0], SW_Y)).toBe(true);
    expect(blocked([-52.0, -140.9], [-58.0, -140.9], SW_Y)).toBe(true);
    // Lantai 2 closed rooms, walls, furniture & balcony railing
    expect(blocked([-56.0, P.corridorZ], [-56.0, Z.corridorMax + 1.5], L2_Y)).toBe(true);
    expect(blocked([-56.0, P.corridorZ], [-56.0, Z.corridorMin - 1.5], L2_Y)).toBe(true);
    expect(blocked([spawnSx, KOST_NSP_SPAWN_POSE.z], [R.bed.minSx + 0.3, KOST_NSP_SPAWN_POSE.z], L2_Y)).toBe(true);
    expect(blocked([-50.5, P.corridorZ], [-48.5, P.corridorZ], L2_Y)).toBe(true);
    // Lantai 3 balcony railing & closed rooms
    expect(blocked([-50.5, P.corridorZ], [-48.5, P.corridorZ], L3_Y)).toBe(true);
    expect(blocked([-56.0, P.corridorZ], [-56.0, Z.corridorMin - 1.5], L3_Y)).toBe(true);

    // Walking straight North in the Cross-Hallway stops cleanly at stair-lobby-north and NEVER drops to ground
    const northL2 = walk(
      [
        [-52.3, P.corridorZ],
        [-52.3, -138.5],
      ],
      L2_Y
    );
    expect(northL2.reached).toBe(false);
    expect(northL2.z).toBeGreaterThanOrEqual(S.westSouthZ + 0.15);
    expect(northL2.groundY).toBeCloseTo(L2_Y, 4);

    const northL3 = walk(
      [
        [-52.3, P.corridorZ],
        [-52.3, -138.5],
      ],
      L3_Y
    );
    expect(northL3.reached).toBe(false);
    expect(northL3.z).toBeGreaterThanOrEqual(S.westSouthZ + 0.15);
    expect(northL3.groundY).toBeCloseTo(L3_Y, 4);

    // Sprinting down Flight 1B & Flight 1A in 0.30m steps with stair-aware ledge threshold never triggers false airborne ledge fall
    const jumpState = createInitialPlayerJumpState();
    let prevY = L2_Y;
    for (let z = S.westSouthZ; z >= S.midZ; z -= 0.3) {
      const nextY = getCourtyardGroundY(toX(-50.5), z, prevY);
      const onStair = isOnKostNspStairSx(-50.5, z);
      const rec = reconcilePlayerGroundSurface(
        jumpState,
        prevY,
        nextY,
        0,
        -5.0,
        false,
        onStair ? 0.95 : LEDGE_FALL_THRESHOLD
      );
      expect(rec.enteredLedgeFall).toBe(false);
      expect(jumpState.isAirborne).toBe(false);
      prevY = rec.snappedSurfaceY;
    }
    for (const z of [S.midZ, -138.9, -138.6, -138.3, -138.0, -137.7, -137.4, S.southZ]) {
      const nextY = getCourtyardGroundY(toX(-48.88), z, prevY);
      const onStair = isOnKostNspStairSx(-48.88, z);
      const rec = reconcilePlayerGroundSurface(
        jumpState,
        prevY,
        nextY,
        0,
        5.0,
        false,
        onStair ? 0.95 : LEDGE_FALL_THRESHOLD
      );
      expect(rec.enteredLedgeFall).toBe(false);
      expect(jumpState.isAirborne).toBe(false);
      prevY = rec.snappedSurfaceY;
    }
    expect(prevY).toBeCloseTo(SW_Y, 4);
  });

  it('builds Lantai 2 & 3 above Harald Barbershop with matching floors, ceilings, transparent Room 03 window, and full street integration', () => {
    const kost = buildKostNsp({ groundY: SW_Y });
    kost.group.updateMatrixWorld(true);
    expect(kost.group.getObjectByName('KostNspRoom03')).toBeDefined();
    kost.group.traverse((o) => {
      const m = o as THREE.Mesh;
      if (m.isMesh) (m.material as THREE.Material).side = THREE.DoubleSide;
    });

    const ray = new THREE.Raycaster();
    const probe = (sx: number, z: number, floorY: number) => {
      ray.set(new THREE.Vector3(sx, floorY + 1.2, z), new THREE.Vector3(0, -1, 0));
      const down = ray.intersectObject(kost.group, true)[0];
      ray.set(new THREE.Vector3(sx, floorY + 0.3, z), new THREE.Vector3(0, 1, 0));
      const up = ray.intersectObject(kost.group, true)[0];
      return {
        floor: down ? down.point.y - floorY : Number.NaN,
        head: up ? up.point.y - floorY : Number.POSITIVE_INFINITY,
      };
    };

    for (const [sx, z, fy] of [
      [spawnSx, KOST_NSP_SPAWN_POSE.z, L2_Y],
      [doorMidSx, P.corridorZ, L2_Y],
      [-55.0, P.corridorZ, L2_Y],
      [-55.0, P.corridorZ, L3_Y],
    ] as const) {
      const { floor, head } = probe(sx, z, fy);
      expect(floor, `floor at ${sx},${z}`).toBeGreaterThanOrEqual(-0.05);
      expect(floor, `floor at ${sx},${z}`).toBeLessThanOrEqual(0.05);
      expect(head, `ceiling at ${sx},${z}`).toBeGreaterThanOrEqual(P.ceilingH - 0.08);
    }

    // Room 03 North window is transparent
    const deskSx = (KOST_NSP_SPAWN_ROOM.desk.minSx + KOST_NSP_SPAWN_ROOM.desk.maxSx) / 2;
    ray.set(new THREE.Vector3(deskSx - 0.2, L2_Y + 1.55, KOST_NSP_SPAWN_POSE.z), new THREE.Vector3(0, 0, -1));
    const hits = ray.intersectObject(kost.group, true).filter((h) => h.point.z > Z.northWall - 0.4);
    expect(hits.length).toBeGreaterThanOrEqual(1);
    for (const h of hits) expect(((h.object as THREE.Mesh).material as THREE.Material).transparent).toBe(true);
    expect(() => kost.dispose()).not.toThrow();

    // Full street integration: KostPremiumNsp exists, no solid Harald wall cutting through L2/L3 corridor or balcony portal
    const street = buildDagoToUnikomStreetCorridor({ loadExternalModels: false });
    street.setForceAllVisibleForWarmup(true);
    street.staticGroup.updateMatrixWorld(true);
    expect(street.staticGroup.getObjectByName('KostPremiumNsp')).toBeDefined();
    street.staticGroup.traverse((o) => {
      const m = o as THREE.Mesh;
      if (!m.isMesh) return;
      for (const mat of Array.isArray(m.material) ? m.material : [m.material]) mat.side = THREE.DoubleSide;
    });
    // Sight line from L2 corridor reaches cleanly out onto Harald's Floor 2 front balcony (past gallery wall -51.45)
    ray.set(new THREE.Vector3(toX(-60.0), L2_Y + 1.4, P.corridorZ), new THREE.Vector3(1, 0, 0));
    const balconySightL2 = ray.intersectObject(street.staticGroup, true)[0];
    expect(balconySightL2 === undefined || balconySightL2.point.x > toX(-50.5)).toBe(true);
    // Sight line from L3 corridor looks straight out over the Harald Barbershop sign to Jl. Dipati Ukur
    ray.set(new THREE.Vector3(toX(-60.0), L3_Y + 1.4, P.corridorZ), new THREE.Vector3(1, 0, 0));
    const balconySightL3 = ray.intersectObject(street.staticGroup, true)[0];
    expect(balconySightL3 === undefined || balconySightL3.point.x > toX(-49.0)).toBe(true);
    // Flight 1B (West stair lane, sx = -50.5, z = -139.2..-137.2, y = SW_Y + 2.55..5.10) must be completely clear of solid white stucco walls
    const flightDir = new THREE.Vector3(0, -2.55, -2.0).normalize();
    ray.set(new THREE.Vector3(toX(-50.5), L2_Y + 0.9, S.westSouthZ - 0.1), flightDir);
    const flightHits = ray
      .intersectObject(street.staticGroup, true)
      .filter((h) => h.distance < 2.9 && h.point.z > S.midZ + 0.08);
    expect(flightHits.length).toBe(0);
    street.dispose();
  }, 120000);
});
