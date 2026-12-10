import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { buildUnikomMiracleCourtyard } from './UnikomMiracleCourtyardBuilder';
import { buildUnikomCampusBuildings } from './UnikomBuildingsBuilder';
import {
  COURTYARD_UPPER_Y,
  DIPATI_UKUR_SHIFT_X,
  MIRACLE_COURTYARD_FLOOR_OFFSET,
  UNIKOM_BASEMENT_FLOOR_OFFSET,
  getCourtyardGroundY,
  resolvePlayerMovement,
} from './labLayout';
import { getMinimapZoneLabel } from '../components/lab/GtaMinimapHud';

describe('UnikomMiracleCourtyardBuilder (1:1 Miracle Underpass, Inner Courtyard & Mossy Ramp)', () => {
  it('builds all 15-photo architectural zones with finite bounds and safe dispose()', () => {
    const swY = -0.14;
    const handle = buildUnikomMiracleCourtyard({ groundY: swY });

    expect(handle.group.name).toBe('UnikomMiracleWhiteCorridorBehindGate');
    expect(handle.group.getObjectByName('UnikomMiracleUnderpassTunnel')).toBeDefined();
    expect(handle.group.getObjectByName('UnikomMiracleTurquoiseBench')).toBeDefined();
    expect(handle.group.getObjectByName('UnikomMiraclePlnWall')).toBeDefined();
    expect(handle.group.getObjectByName('UnikomMiracleInnerCourtyard')).toBeDefined();
    expect(handle.group.getObjectByName('UnikomMiracleWestGlassFacade')).toBeDefined();
    expect(handle.group.getObjectByName('UnikomMiracleSouthBlueBalconyWing')).toBeDefined();
    expect(handle.group.getObjectByName('UnikomMiracleNorthLouverTower')).toBeDefined();
    expect(handle.group.getObjectByName('UnikomMiracleMossySteppedRamp')).toBeDefined();

    handle.group.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(handle.group);
    expect(Number.isFinite(box.min.x)).toBe(true);
    expect(Number.isFinite(box.max.x)).toBe(true);
    expect(Number.isFinite(box.min.y)).toBe(true);
    expect(Number.isFinite(box.max.y)).toBe(true);
    expect(box.max.x).toBeLessThanOrEqual(-59.5);
    expect(box.min.y).toBeLessThan(swY - 2.6);

    handle.dispose();
  });

  it('keeps the underpass on real-life human scale: 1.35m paving module, ribbed ceiling >= 2.5m clear, gate leaf inside walls', () => {
    const swY = COURTYARD_UPPER_Y + 0.08;
    const mcFloorY = swY + MIRACLE_COURTYARD_FLOOR_OFFSET;
    const handle = buildUnikomMiracleCourtyard({ groundY: swY });
    const underpass = handle.group.getObjectByName('UnikomMiracleUnderpassTunnel')!;
    underpass.updateMatrixWorld(true);

    // Floor slab UVs: 1 UV unit == 1.35m paving module across the 5.1m slab width (~3.8 modules)
    const floor = underpass.children.find(
      (c) => (c as THREE.Mesh).isMesh && Math.abs(new THREE.Box3().setFromObject(c).max.y - mcFloorY) < 0.01
    ) as THREE.Mesh;
    expect(floor).toBeDefined();
    floor.geometry.computeBoundingBox();
    const uv = floor.geometry.getAttribute('uv');
    let vMin = Infinity;
    let vMax = -Infinity;
    for (let i = 0; i < uv.count; i += 1) {
      vMin = Math.min(vMin, uv.getY(i));
      vMax = Math.max(vMax, uv.getY(i));
    }
    const slabDepth = floor.geometry.boundingBox!.max.z - floor.geometry.boundingBox!.min.z;
    expect((vMax - vMin) * 1.35).toBeCloseTo(slabDepth, 2);

    // Every ceiling-mounted element leaves >= 2.5m headroom over the 1.6–1.7m students (structure >= 2.6m)
    let lowestCeilingBottom = Infinity;
    underpass.traverse((o) => {
      if (!(o as THREE.Mesh).isMesh) return;
      const b = new THREE.Box3().setFromObject(o);
      // Ceiling members span >= 1m (joists, girders, tube fittings); small wall plaques are excluded
      const span = Math.max(b.max.x - b.min.x, b.max.z - b.min.z);
      if (b.min.y > mcFloorY + 2.3 && span >= 1.0) lowestCeilingBottom = Math.min(lowestCeilingBottom, b.min.y);
    });
    expect(lowestCeilingBottom - mcFloorY).toBeGreaterThanOrEqual(2.5);
    expect(lowestCeilingBottom - mcFloorY).toBeLessThan(2.9);

    // Courtyard buildings measured against the students in the annotated photos:
    // West storefront glass 2.6m, projecting canopy soffit >= 4.0m, blue balcony bay only ~4.0m wide (East side)
    const courtyard = handle.group.getObjectByName('UnikomMiracleInnerCourtyard')!;
    courtyard.updateMatrixWorld(true);
    const west = courtyard.getObjectByName('UnikomMiracleWestGlassFacade')!;
    let glassH = 0;
    let canopySoffit = Infinity;
    west.traverse((o) => {
      const m = o as THREE.Mesh;
      if (!m.isMesh) return;
      const b = new THREE.Box3().setFromObject(m);
      const mat = m.material as THREE.MeshStandardMaterial;
      if (mat.transparent && mat.color.getHex() === 0x94b8c8) glassH = Math.max(glassH, b.max.y - b.min.y);
      if (b.max.x - b.min.x > 1.0 && b.max.z - b.min.z > 10 && b.min.y > mcFloorY + 3.0) {
        canopySoffit = Math.min(canopySoffit, b.min.y - mcFloorY);
      }
    });
    expect(glassH).toBeCloseTo(2.6, 2);
    expect(canopySoffit).toBeGreaterThanOrEqual(4.0);
    expect(canopySoffit).toBeLessThanOrEqual(4.4);
    const south = courtyard.getObjectByName('UnikomMiracleSouthBlueBalconyWing')!;
    let blueMaxW = 0;
    south.traverse((o) => {
      const m = o as THREE.Mesh;
      if (!m.isMesh) return;
      if ((m.material as THREE.MeshStandardMaterial).color?.getHex() === 0x1e56b5) {
        const b = new THREE.Box3().setFromObject(m);
        blueMaxW = Math.max(blueMaxW, b.max.x - b.min.x);
      }
    });
    expect(blueMaxW).toBeGreaterThan(3.5);
    expect(blueMaxW).toBeLessThanOrEqual(4.1);
    handle.dispose();

    // Open North gate leaf swings inward but never pierces the underpass North wall (z = -61.1)
    const campus = buildUnikomCampusBuildings({ groundY: swY });
    campus.group.updateMatrixWorld(true);
    const gate = campus.group.getObjectByName('UnikomMiracleBasementIronGate')!;
    expect(gate).toBeDefined();
    const northLeaf = gate.children.find((c) => Math.abs(c.rotation.y) > 0.5)!;
    const leafBox = new THREE.Box3().setFromObject(northLeaf);
    expect(leafBox.min.z).toBeGreaterThanOrEqual(-61.12);
    campus.dispose();
  });

  it('allows walking continuously from Ramp #1 through open North gate leaf into Miracle Courtyard and down Mossy Ramp into Smart Building B1', () => {
    const swY = COURTYARD_UPPER_Y + 0.08;
    const mcFloorY = swY + MIRACLE_COURTYARD_FLOOR_OFFSET;
    const bmFloorY = swY + UNIKOM_BASEMENT_FLOOR_OFFSET;
    const sx = DIPATI_UKUR_SHIFT_X;

    // 1. Walk through open North leaf of Miracle Iron Gate (z = -59.8, sx = -58.8 -> -62.0)
    const throughGate = resolvePlayerMovement(
      -58.8 + sx,
      -59.8,
      -62.0 + sx,
      -59.8,
      0.3,
      undefined,
      true,
      [false, false, false, false],
      mcFloorY
    );
    expect(throughGate.x).toBeCloseTo(-62.0 + sx, 2);
    expect(getCourtyardGroundY(throughGate.x, throughGate.z, mcFloorY)).toBeCloseTo(mcFloorY, 3);

    // 2. Closed South leaf still blocks at z = -58.35
    const blockedSouthLeaf = resolvePlayerMovement(
      -59.2 + sx,
      -58.35,
      -60.6 + sx,
      -58.35,
      0.3,
      undefined,
      true,
      [false, false, false, false],
      mcFloorY
    );
    expect(blockedSouthLeaf.x).toBeGreaterThan(-59.95 + sx);

    // 3. Walk straight West through Miracle Underpass into Sunlit Inner Courtyard (-62.0 -> -77.6 at z = -59.0)
    const intoCourtyard = resolvePlayerMovement(
      -62.0 + sx,
      -59.0,
      -77.6 + sx,
      -59.0,
      0.3,
      undefined,
      true,
      [false, false, false, false],
      mcFloorY
    );
    expect(intoCourtyard.x).toBeCloseTo(-77.6 + sx, 2);
    expect(getCourtyardGroundY(intoCourtyard.x, intoCourtyard.z, mcFloorY)).toBeCloseTo(mcFloorY, 3);

    // 4. Descend Curved Mossy Stepped Ramp (-77.6, z = -60.4 -> -65.5) smoothly into Smart Building B1 Basement
    let curY = mcFloorY;
    for (let z = -60.4; z >= -65.4; z -= 0.5) {
      const moved = resolvePlayerMovement(
        -77.6 + sx,
        z,
        -77.6 + sx,
        z - 0.5,
        0.3,
        undefined,
        true,
        [false, false, false, false],
        curY
      );
      expect(moved.z).toBeCloseTo(z - 0.5, 2);
      const nextY = getCourtyardGroundY(moved.x, moved.z, curY);
      expect(nextY).toBeLessThanOrEqual(curY + 0.01);
      // 13 real-scale steps: 2.19m over 4.0m (0.27m per 0.5m walked)
      expect(Math.abs(nextY - curY)).toBeLessThanOrEqual(0.3);
      curY = nextY;
    }
    expect(curY).toBeCloseTo(bmFloorY, 3);

    // 5. Minimap zone labels distinguish Miracle Underpass & Sunlit Miracle Courtyard
    expect(getMinimapZoneLabel('LAB', -66.0 + sx, mcFloorY + 1.66, -58.6, 1, false)).toBe(
      'LORONG BAWAH · MIRACLE'
    );
    expect(getMinimapZoneLabel('LAB', -79.0 + sx, mcFloorY + 1.66, -54.0, 1, false)).toBe(
      'PELATARAN MIRACLE · UNIKOM'
    );
  });
});
