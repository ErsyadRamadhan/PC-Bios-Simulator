import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import {
  UNIKOM_BASEMENT_PARKED_CARS_GROUP_NAME,
  buildUnikomSmartBasement,
  isNearUnikomBasementOpenings,
} from './UnikomSmartBasementBuilder';
import {
  COURTYARD_UPPER_Y,
  DIPATI_UKUR_SHIFT_X,
  LAB_BASEMENT_COLLIDERS,
  PARKED_CAR_COLLIDER_IDS,
  UNIKOM_BASEMENT_CEIL_OFFSET,
  UNIKOM_BASEMENT_FLOOR_OFFSET,
  UNIKOM_BASEMENT_PLAN,
  UNIKOM_BASEMENT_RAMP_LANDING_OFFSET,
  UNIKOM_BASEMENT_STAIR_BOUNDS,
  getCourtyardGroundY,
  getUnikomNorthInnerRampOffset,
  getUnikomSouthInnerRampOffset,
  resolvePlayerMovement,
} from './labLayout';
import { resolveCarMovement3Circle } from './DrivableCarController';
import { buildUnikomCampusBuildings } from './UnikomBuildingsBuilder';
import { buildDagoToUnikomStreetCorridor } from './DagoToUnikomStreetBuilder';
import { getMinimapZoneLabel } from '../components/lab/GtaMinimapHud';

describe('UnikomSmartBasementBuilder (1:1 UNIKOM Smart Building B1 Parking)', () => {
  it('groups the 10 underground parked cars in one cullable container and only reveals them near a B1 opening', () => {
    const handle = buildUnikomSmartBasement({ groundY: -0.14 });
    const container = handle.group.getObjectByName(UNIKOM_BASEMENT_PARKED_CARS_GROUP_NAME)!;
    expect(container).toBeDefined();
    expect(handle.carSlots).toHaveLength(10);
    for (const slot of handle.carSlots) {
      expect(slot.carRoot.parent).toBe(container);
      // carRoot.visible stays reserved for the drivable "taken" flag
      expect(slot.carRoot.visible).toBe(true);
    }
    handle.dispose();

    const s = DIPATI_UKUR_SHIFT_X;
    const near = (sx: number, z: number) => isNearUnikomBasementOpenings(sx + s, z, s);
    // Hidden: Jl. Dipati Ukur roadway facing UNIKOM, East sidewalk, lobby plaza above B1, far North/South
    expect(near(-38.5, -62)).toBe(false);
    expect(near(-38.5, -92)).toBe(false);
    expect(near(-30.5, -92)).toBe(false);
    expect(near(-52.0, -92)).toBe(false);
    expect(near(-45.5, -150)).toBe(false);
    expect(near(-45.5, -20)).toBe(false);
    // Visible: South IN ramp mouth, Miracle underpass & courtyard, inside B1 hall, North OUT ramp
    expect(near(-50.0, -63)).toBe(true);
    expect(near(-66.0, -58.6)).toBe(true);
    expect(near(-79.0, -55)).toBe(true);
    expect(near(-70.5, -92)).toBe(true);
    expect(near(-55.0, -119)).toBe(true);
  });

  it('keeps B1 at full height inside the WHOLE street world (no ground slab or other zone cutting through it)', () => {
    const swY = COURTYARD_UPPER_Y + 0.08;
    const bmFloorY = swY + UNIKOM_BASEMENT_FLOOR_OFFSET;
    const street = buildDagoToUnikomStreetCorridor({ loadExternalModels: false });
    street.staticGroup.updateMatrixWorld(true);
    street.dynamicGroup.updateMatrixWorld(true);
    const meshes: THREE.Mesh[] = [];
    for (const root of [street.staticGroup, street.dynamicGroup]) {
      root.traverse((o) => {
        const m = o as THREE.Mesh;
        if (!m.isMesh) return;
        for (const mat of Array.isArray(m.material) ? m.material : [m.material]) mat.side = THREE.DoubleSide;
        meshes.push(m);
      });
    }
    const ray = new THREE.Raycaster();
    const clearAbove = (sx: number, z: number, fromH: number): number => {
      ray.set(new THREE.Vector3(sx + DIPATI_UKUR_SHIFT_X, bmFloorY + fromH, z), new THREE.Vector3(0, 1, 0));
      ray.far = 10;
      const hit = ray.intersectObjects(meshes, false)[0];
      return hit ? hit.point.y - bmFloorY : Infinity;
    };
    // Open slab bays across the hall, North and South of z = -76.8 where the street's ground skirt used to start
    for (const [sx, z] of [
      [-62.0, -80.5],
      [-75.0, -93.5],
      [-80.5, -100.0],
      [-78.5, -108.0],
      [-70.5, -74.0],
      [-64.0, -116.5],
    ] as const) {
      expect(clearAbove(sx, z, 2.0), `clear height at sx=${sx} z=${z}`).toBeGreaterThan(4.2);
    }
    // Nothing anywhere over the parking & driving floor hangs below 2.8m
    let minClear = Infinity;
    const nl = UNIKOM_BASEMENT_PLAN.northLift;
    for (let sx = -78.0; sx <= -60.0; sx += 1.7) {
      for (let z = -111.0; z <= -76.0; z += 2.3) {
        // Skip the lift core beside the exit (its door header is a wall feature, not something over the floor)
        if (sx > nl.minSx - 0.4 && sx < nl.maxSx + 0.4 && z > nl.minZ - 0.4 && z < nl.maxZ + 0.4) continue;
        minClear = Math.min(minClear, clearAbove(sx, z, 2.0));
      }
    }
    expect(minClear).toBeGreaterThanOrEqual(2.8);
    // Canteen room beyond the West wall: 3.2m dropped ceiling, and its doorway is a real opening
    const ct = UNIKOM_BASEMENT_PLAN.canteen;
    expect(clearAbove(-90.0, -100.0, 0.1)).toBeGreaterThan(3.1);
    expect(clearAbove(-90.0, -100.0, 0.1)).toBeLessThan(3.3);
    const doorZ = (ct.doorMinZ + ct.doorMaxZ) * 0.5;
    ray.set(new THREE.Vector3(-83.0 + DIPATI_UKUR_SHIFT_X, bmFloorY + 1.2, doorZ), new THREE.Vector3(-1, 0, 0));
    ray.far = 30;
    const throughDoor = ray.intersectObjects(meshes, false)[0];
    expect(throughDoor.distance).toBeGreaterThan(8.0); // sees past the wall line into the canteen (rear counter)
    ray.set(new THREE.Vector3(-83.0 + DIPATI_UKUR_SHIFT_X, bmFloorY + 2.9, -100.0), new THREE.Vector3(-1, 0, 0));
    const intoFascia = ray.intersectObjects(meshes, false)[0];
    expect(intoFascia.distance).toBeLessThan(3.3); // blind/fascia band above the glazing is on the wall line
    street.dispose();
  });

  it('gives B1 its real-life scale: 4.30m to the slab, >= 3.5m under beams, nothing from the building above hanging lower', () => {
    const swY = COURTYARD_UPPER_Y + 0.08;
    const bmFloorY = swY + UNIKOM_BASEMENT_FLOOR_OFFSET;
    // Whole campus (basement + Smart Building above it) so intruding podium geometry is caught too
    const campus = buildUnikomCampusBuildings({ groundY: swY });
    campus.group.updateMatrixWorld(true);
    const meshes: THREE.Mesh[] = [];
    campus.group.traverse((o) => {
      const m = o as THREE.Mesh;
      if (!m.isMesh) return;
      (m.material as THREE.Material).side = THREE.DoubleSide;
      meshes.push(m);
    });
    const ray = new THREE.Raycaster();
    const clearAbove = (sx: number, z: number): number => {
      // Start above car roofs / parapets (2.0m) so only overhead structure is measured
      ray.set(new THREE.Vector3(sx, bmFloorY + 2.0, z), new THREE.Vector3(0, 1, 0));
      ray.far = 8;
      const hit = ray.intersectObjects(meshes, false)[0];
      return hit ? hit.point.y - bmFloorY : Infinity;
    };
    // Open slab bays (between beams, pipes & signs) on both driving spines and the mid cross-aisle
    for (const [sx, z] of [
      [-62.0, -80.5],
      [-62.0, -100.0],
      [-75.0, -93.5],
      [-78.5, -108.0],
    ] as const) {
      expect(clearAbove(sx, z)).toBeCloseTo(4.3, 1);
    }
    // Under a primary beam on a column line
    expect(clearAbove(-70.5, -78.0)).toBeGreaterThanOrEqual(3.5);
    expect(clearAbove(-70.5, -78.0)).toBeLessThan(3.7);
    // Nothing anywhere over the parking & driving floor (East of the canteen / lift / stair cores) hangs too low
    let minClear = Infinity;
    for (let sx = -78.0; sx <= -60.0; sx += 1.7) {
      for (let z = -110.0; z <= -76.0; z += 2.3) {
        minClear = Math.min(minClear, clearAbove(sx, z));
      }
    }
    expect(minClear).toBeGreaterThanOrEqual(2.8);
    campus.dispose();
  });

  it('builds the B1 lift lobby at the measured photo scale: two 2.3m x 3.05m marble portals filling a 5.1m niche', () => {
    const swY = COURTYARD_UPPER_Y + 0.08;
    const bmFloorY = swY + UNIKOM_BASEMENT_FLOOR_OFFSET;
    const handle = buildUnikomSmartBasement({ groundY: swY });
    handle.group.updateMatrixWorld(true);
    const lobby = handle.group.getObjectByName('UnikomBasementLiftLobby')!;
    // Dark emperador marble = portals; collect their combined extents per lift (South = LIFT 4, North = LIFT 5)
    const darkBoxes: THREE.Box3[] = [];
    let steelDoorMaxH = 0;
    lobby.traverse((o) => {
      const m = o as THREE.Mesh;
      if (!m.isMesh) return;
      const b = new THREE.Box3().setFromObject(m);
      const sizeZ = b.max.z - b.min.z;
      const sizeY = b.max.y - b.min.y;
      // Portal piers / headers / recess panels are >= 2.4m in one dimension and sit on the lift wall plane
      if (b.max.x < -82.25 && b.min.x > -82.65 && (sizeY >= 2.4 || sizeZ >= 2.2) && sizeY < 3.2 && sizeZ <= 2.31) {
        darkBoxes.push(b);
      }
      // 1.00m wide door leaf panel
      if (Math.abs(sizeZ - 1.0) < 0.01 && sizeY > 2.0 && sizeY < 2.2) steelDoorMaxH = Math.max(steelDoorMaxH, sizeY);
    });
    const south = new THREE.Box3();
    const north = new THREE.Box3();
    for (const b of darkBoxes) (b.getCenter(new THREE.Vector3()).z > -78.2 ? south : north).union(b);
    for (const portal of [south, north]) {
      expect(portal.max.z - portal.min.z).toBeCloseTo(2.3, 2);
      expect(portal.max.y - bmFloorY).toBeCloseTo(3.05, 2);
    }
    // 0.50m cream marble strip (call panel) between the portals; together they span the 5.10m niche
    expect(south.min.z - north.max.z).toBeCloseTo(0.5, 2);
    expect(south.max.z - north.min.z).toBeCloseTo(5.1, 2);
    expect(steelDoorMaxH).toBeCloseTo(2.1, 2);

    // Niche return wall & pilaster are solid; the apron in front of both lifts stays walkable
    const ids = new Set(LAB_BASEMENT_COLLIDERS.map((c) => c.id));
    expect(ids.has('basement-lift-niche-return-s')).toBe(true);
    expect(ids.has('basement-lift-niche-pilaster-n')).toBe(true);
    const alongApron = resolvePlayerMovement(
      -81.75 + DIPATI_UKUR_SHIFT_X,
      -76.3,
      -81.75 + DIPATI_UKUR_SHIFT_X,
      -80.1,
      0.3,
      undefined,
      true,
      [false, false, false, false],
      bmFloorY
    );
    expect(alongApron.z).toBeCloseTo(-80.1, 2);
    // Plan position: lift core on the West wall, South of the canteen
    expect(south.max.z).toBeLessThan(UNIKOM_BASEMENT_PLAN.liftLobby.maxZ);
    expect(north.min.z).toBeGreaterThan(UNIKOM_BASEMENT_PLAN.canteen.maxZ);
    handle.dispose();
  });

  it('builds all photo-matched B1 architectural zones, 10 GLB car slots, and stays strictly underground', () => {
    const swY = -0.14;
    const handle = buildUnikomSmartBasement({ groundY: swY });

    expect(handle.group.name).toBe('UnikomSmartBasementGarage');
    expect(handle.group.getObjectByName('UnikomBasementFloorSlab')).toBeDefined();
    expect(handle.group.getObjectByName('UnikomBasementCeilingSlab')).toBeDefined();
    expect(handle.group.getObjectByName('UnikomBasementTrenchDrain')).toBeDefined();
    expect(handle.group.getObjectByName('UnikomBasementUtilityDoor')).toBeDefined();
    expect(handle.group.getObjectByName('UnikomBasementNoSmokingSign')).toBeDefined();
    expect(handle.group.getObjectByName('UnikomBasementHydrant')).toBeDefined();
    expect(handle.group.getObjectByName('UnikomBasementCanteen')).toBeDefined();
    expect(handle.group.getObjectByName('UnikomBasementLiftLobby')).toBeDefined();
    expect(handle.group.getObjectByName('UnikomBasementStaircase')).toBeDefined();
    expect(handle.group.getObjectByName('UnikomBasementRockLightwell')).toBeDefined();
    expect(handle.group.getObjectByName('UnikomBasementExitGate')).toBeDefined();

    expect(handle.carSlots.length).toBe(10);
    expect(handle.basementLights.length).toBe(3);
    expect(handle.basementLight).toBe(handle.basementLights[0]);

    handle.group.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(handle.group);
    expect(Number.isFinite(box.min.x)).toBe(true);
    expect(Number.isFinite(box.max.x)).toBe(true);
    expect(Number.isFinite(box.min.y)).toBe(true);
    expect(Number.isFinite(box.max.y)).toBe(true);
    // Strictly stays underneath Smart Building footprint & below podium (upper stair handrail reaches SW_Y + 0.95m inside core)
    expect(box.max.x).toBeLessThanOrEqual(-56.9);
    expect(box.max.y).toBeLessThanOrEqual(swY + 1.0);
    expect(box.min.y).toBeLessThan(swY - 2.65);

    // Every basement car slot sits cleanly west of surface facade and has matching PARKED_CAR_COLLIDER_IDS entry
    for (let i = 0; i < handle.carSlots.length; i += 1) {
      const slot = handle.carSlots[i];
      expect(slot.carRoot.position.x).toBeCloseTo(UNIKOM_BASEMENT_PLAN.parkingRow.sx, 4);
      expect(slot.carRoot.position.z).toBeCloseTo(UNIKOM_BASEMENT_PLAN.parkingRow.zs[i], 4);
      expect(slot.carRoot.position.y).toBeCloseTo(swY + UNIKOM_BASEMENT_FLOOR_OFFSET, 4);
      expect(PARKED_CAR_COLLIDER_IDS.has(`basement-car-${i + 1}`)).toBe(true);
    }

    handle.dispose();
  });

  it('provides a continuous, unobstructed drivable loop from South IN ramp through B1 hall out North OUT ramp', () => {
    const swY = COURTYARD_UPPER_Y + 0.08;
    const bmFloorY = swY + UNIKOM_BASEMENT_FLOOR_OFFSET;

    // 1. Descend exterior South IN ramp smoothly from sidewalk (-47.2) to its landing (-62.5) at SW_Y - 2.65m
    let curY = swY;
    for (let sx = -47.5; sx >= -62.5; sx -= 1.0) {
      const nextY = getCourtyardGroundY(sx + DIPATI_UKUR_SHIFT_X, -63.8, curY);
      expect(Math.abs(nextY - curY)).toBeLessThanOrEqual(0.35);
      curY = nextY;
    }
    expect(curY).toBeCloseTo(swY + UNIKOM_BASEMENT_RAMP_LANDING_OFFSET, 3);

    // 1b. Turn North and descend the interior grooved ramp beside the lightwell (z = -66.2 -> -74.0, <= 17% slope)
    //     down to the real-life-depth B1 floor (4.30m below the slab)
    expect(UNIKOM_BASEMENT_CEIL_OFFSET - UNIKOM_BASEMENT_FLOOR_OFFSET).toBeCloseTo(4.3, 2);
    for (let z = -64.0; z >= -75.0; z -= 0.5) {
      const nextY = getCourtyardGroundY(-63.4 + DIPATI_UKUR_SHIFT_X, z, curY);
      expect(nextY).toBeLessThanOrEqual(curY + 1e-6);
      expect(curY - nextY).toBeLessThanOrEqual(0.5 * 0.17 + 1e-6);
      curY = nextY;
    }
    expect(curY).toBeCloseTo(bmFloorY, 3);

    // 2. Drive North: down the interior ramp at sx = -63.4, then along the East entry lane (plan) through the
    //    entry boom gate and past the East-wall parking row, with zero invisible walls
    let spineY = swY + getUnikomSouthInnerRampOffset(-68.0);
    for (let z = -68.0; z >= -109.5; z -= 2.5) {
      const laneSx = z > -75.5 ? -63.4 : UNIKOM_BASEMENT_PLAN.eastLaneSx;
      const wx = laneSx + DIPATI_UKUR_SHIFT_X;
      const gy = getCourtyardGroundY(wx, z, spineY);
      expect(gy).toBeCloseTo(swY + getUnikomSouthInnerRampOffset(z), 3);
      spineY = gy;
      const carMove = resolveCarMovement3Circle(
        wx,
        z,
        wx,
        z - 1.2,
        0,
        'SUV',
        gy,
        true,
        [false, false, false, false]
      );
      expect(carMove.blocked, `East lane blocked at z=${z}`).toBe(false);
    }

    // 2b. The landing/interior ramp is retained: nobody can step off its West edge into the lower hall
    //     (walked in small per-frame steps, like real movement)
    const walkWest = (z: number, groundY: number): number => {
      let px = -64.0 + DIPATI_UKUR_SHIFT_X;
      for (let i = 0; i < 40; i += 1) {
        px = resolvePlayerMovement(px, z, px - 0.1, z, 0.3, undefined, true, [false, false, false, false], groundY).x;
      }
      return px;
    };
    expect(walkWest(-66.0, swY + UNIKOM_BASEMENT_RAMP_LANDING_OFFSET)).toBeGreaterThan(-65.2 + DIPATI_UKUR_SHIFT_X);
    expect(walkWest(-71.0, swY + getUnikomSouthInnerRampOffset(-71.0))).toBeGreaterThan(-65.7 + DIPATI_UKUR_SHIFT_X);

    // 3. Cross the marked central cross-aisle (East lane -> West lane, North lane heading West) with zero blocks
    const crossZ = (UNIKOM_BASEMENT_PLAN.centralLanes.minZ + UNIKOM_BASEMENT_PLAN.centralLanes.midZ) * 0.5;
    for (let sx = UNIKOM_BASEMENT_PLAN.eastLaneSx; sx >= UNIKOM_BASEMENT_PLAN.westLaneSx; sx -= 1.5) {
      const wx = sx + DIPATI_UKUR_SHIFT_X;
      const carMove = resolveCarMovement3Circle(
        wx,
        crossZ,
        wx - 1.0,
        crossZ,
        Math.PI / 2,
        'SEDAN',
        bmFloorY,
        true,
        [false, false, false, false]
      );
      expect(carMove.blocked).toBe(false);
    }

    // 4. Drive North along West Spine (-76.4, z = -74 -> -114.5) and turn East out through B1 Exit Gate onto North OUT ramp
    for (let z = -74.0; z >= -114.5; z -= 2.5) {
      const wx = UNIKOM_BASEMENT_PLAN.westLaneSx + DIPATI_UKUR_SHIFT_X;
      const carMove = resolveCarMovement3Circle(
        wx,
        z,
        wx,
        z - 1.0,
        0,
        'HATCHBACK',
        bmFloorY,
        true,
        [false, false, false, false]
      );
      expect(carMove.blocked).toBe(false);
    }

    // 5. Pass through open B1 Exit Gate lane (z = -115.4 lane line, sx = -74 -> -66) & ascend North OUT ramp (-66 -> -47.5)
    //    (the tunnel's curved South wall now has real colliders, so the path keeps to the lane instead of grazing it)
    const exitLaneZ = -115.4;
    let exitY = bmFloorY;
    for (let sx = -74.0; sx <= -67.0; sx += 1.0) {
      const wx = sx + DIPATI_UKUR_SHIFT_X;
      const carMove = resolveCarMovement3Circle(
        wx,
        exitLaneZ,
        wx + 0.9,
        exitLaneZ,
        -Math.PI / 2,
        'SUV',
        exitY,
        true,
        [false, false, false, false]
      );
      expect(carMove.blocked).toBe(false);
      exitY = getCourtyardGroundY(wx, exitLaneZ, exitY);
    }
    // Past the gate (sx = -68) the tunnel floor already starts rising toward the exterior ramp
    expect(exitY).toBeCloseTo(swY + getUnikomNorthInnerRampOffset(-67.0), 3);
    expect(exitY).toBeGreaterThan(bmFloorY);
    // Driving straight on instead of following the lane's left curve now hits the tunnel's curved South wall
    const intoCurvedWall = resolveCarMovement3Circle(
      -66.0 + DIPATI_UKUR_SHIFT_X,
      exitLaneZ,
      -65.1 + DIPATI_UKUR_SHIFT_X,
      exitLaneZ,
      -Math.PI / 2,
      'SUV',
      exitY,
      true,
      [false, false, false, false]
    );
    expect(intoCurvedWall.blocked).toBe(true);

    // Follow North OUT ramp centerline smoothly back up to street level SW_Y
    for (let sx = -66.0; sx <= -47.5; sx += 1.0) {
      const tOut = Math.max(0, Math.min(1, (-47.15 - sx) / 20.85));
      const curveT = Math.max(0, Math.min(1, (tOut - 0.4) / 0.6));
      const curveEase = curveT * curveT * (3 - 2 * curveT);
      const zCenter = -119.2 + curveEase * 3.3;
      const nextY = getCourtyardGroundY(sx + DIPATI_UKUR_SHIFT_X, zCenter, exitY);
      expect(Math.abs(nextY - exitY)).toBeLessThanOrEqual(0.45);
      exitY = nextY;
    }
    expect(exitY).toBeCloseTo(swY, 3);
  });

  it('supports walking smoothly up the two-tone tiled switchback staircase from B1 to ground level', () => {
    const swY = COURTYARD_UPPER_Y + 0.08;
    const bmFloorY = swY + UNIKOM_BASEMENT_FLOOR_OFFSET;
    const sb = UNIKOM_BASEMENT_STAIR_BOUNDS;
    const lowerZ = (sb.lowerMinZ + sb.lowerMaxZ) * 0.5;
    const upperZ = (sb.upperMinZ + sb.upperMaxZ) * 0.5;
    // Plan: the stairs sit in the North-West corner, in front of the canteen wall
    expect(sb.upperMinZ).toBeLessThan(-118);
    expect(sb.minSx).toBeLessThan(-85);

    // Lower flight: climb West at the lower flight centreline (10 equal steps from maxSx to midLandingMaxSx)
    let y = bmFloorY;
    for (let i = 0; i <= 10; i += 1) {
      const sx = sb.maxSx - (i / 10) * (sb.maxSx - sb.midLandingMaxSx);
      const nextY = getCourtyardGroundY(sx + DIPATI_UKUR_SHIFT_X, lowerZ, y);
      expect(nextY).toBeGreaterThanOrEqual(y - 0.01);
      y = nextY;
    }
    expect(y).toBeCloseTo(swY + sb.midOffsetY, 2);

    // Mid-landing: walk North at sx = -84.8 from z = -99.5 to z = -103.0
    const midRes = resolvePlayerMovement(
      -84.8 + DIPATI_UKUR_SHIFT_X,
      lowerZ,
      -84.8 + DIPATI_UKUR_SHIFT_X,
      upperZ,
      0.3,
      undefined,
      true,
      [false, false, false, false],
      y
    );
    expect(midRes.z).toBeCloseTo(upperZ, 2);
    expect(getCourtyardGroundY(midRes.x, midRes.z, y)).toBeCloseTo(swY + sb.midOffsetY, 2);

    // Upper flight: climb East at z = -103.0 up to ground floor SW_Y (10 equal steps)
    for (let i = 0; i <= 10; i += 1) {
      const sx = sb.midLandingMaxSx + (i / 10) * (sb.maxSx - sb.midLandingMaxSx);
      const nextY = getCourtyardGroundY(sx + DIPATI_UKUR_SHIFT_X, upperZ, y);
      expect(nextY).toBeGreaterThanOrEqual(y - 0.01);
      y = nextY;
    }
    expect(y).toBeCloseTo(swY, 2);
  });

  it('keeps UNIKOM Canteen doorway walkable, isolates surface vs B1 colliders, and reports B1 minimap zones', () => {
    const swY = COURTYARD_UPPER_Y + 0.08;
    const bmFloorY = swY + UNIKOM_BASEMENT_FLOOR_OFFSET;

    // Walk from the hall through the canteen doorway in the West wall into the canteen room beyond it
    const ct = UNIKOM_BASEMENT_PLAN.canteen;
    const doorZ = (ct.doorMinZ + ct.doorMaxZ) * 0.5;
    let px = -83.5 + DIPATI_UKUR_SHIFT_X;
    for (let i = 0; i < 60; i += 1) {
      px = resolvePlayerMovement(px, doorZ, px - 0.1, doorZ, 0.24, undefined, true, [false, false, false, false], bmFloorY).x;
    }
    expect(px).toBeLessThan(-89.0 + DIPATI_UKUR_SHIFT_X);
    expect(getCourtyardGroundY(px, doorZ, bmFloorY)).toBeCloseTo(bmFloorY, 3);
    // ...but the storefront beside the doorway and the canteen's far wall are solid
    let blockedX = -83.5 + DIPATI_UKUR_SHIFT_X;
    for (let i = 0; i < 60; i += 1) {
      blockedX = resolvePlayerMovement(blockedX, -100.0, blockedX - 0.1, -100.0, 0.24, undefined, true, [false, false, false, false], bmFloorY).x;
    }
    expect(blockedX).toBeGreaterThan(-85.8 + DIPATI_UKUR_SHIFT_X);
    for (let i = 0; i < 80; i += 1) {
      px = resolvePlayerMovement(px, doorZ, px - 0.1, doorZ, 0.24, undefined, true, [false, false, false, false], bmFloorY).x;
    }
    expect(px).toBeGreaterThan(ct.minSx + DIPATI_UKUR_SHIFT_X);

    // Plan cores are solid: South-wall lift/room core, North lift core, free-standing wall block
    const planIds = new Set(LAB_BASEMENT_COLLIDERS.map((c) => c.id));
    for (const id of ['basement-south-core', 'basement-north-lift-core', 'basement-wall-block', 'basement-canteen-wall-west']) {
      expect(planIds.has(id), id).toBe(true);
    }

    // Verify all 10 basement car colliders exist in LAB_BASEMENT_COLLIDERS
    const bmIds = new Set(LAB_BASEMENT_COLLIDERS.map((c) => c.id));
    for (let i = 1; i <= 10; i += 1) {
      expect(bmIds.has(`basement-car-${i}`)).toBe(true);
    }

    // Minimap zone labels distinguish B1 Parking, UNIKOM Canteen, Lift/Stairs, and Surface Smart Building
    expect(getMinimapZoneLabel('LAB', -70.0 + DIPATI_UKUR_SHIFT_X, bmFloorY + 1.66, -82.0, 1, false)).toBe(
      'BASEMENT B1 · SMART BLDG'
    );
    // (Canteen / lift / stairs map labels follow UNIKOM_BASEMENT_PLAN and are owned by the HUD module.)
    expect(getMinimapZoneLabel('LAB', -54.0 + DIPATI_UKUR_SHIFT_X, swY + 1.66, -90.0, 1, false)).toBe(
      'GEDUNG UNIKOM · SMART BLDG'
    );
  });
});
