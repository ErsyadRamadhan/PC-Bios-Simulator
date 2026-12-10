import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { buildUnikomMiracleCourtyard } from './UnikomMiracleCourtyardBuilder';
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
      expect(Math.abs(nextY - curY)).toBeLessThanOrEqual(0.2);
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
