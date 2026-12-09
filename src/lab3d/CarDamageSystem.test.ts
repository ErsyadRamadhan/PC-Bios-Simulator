import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import {
  classifyWorldImpactZone,
  createInitialCarDamageState,
  deformCarBodyGeometry,
  evaluateCarImpact,
  repairCarBodyGeometry,
} from './CarDamageSystem';
import { createDrivableCarVisual } from './OpenSourceCarLoader';

describe('CarDamageSystem', () => {
  it('ignores gentle low-speed bumps below 3.0 m/s', () => {
    const state = createInitialCarDamageState();
    const res = evaluateCarImpact(state, 2.2, 'FRONT', 0);
    expect(res.applied).toBe(false);
    expect(res.dentStrength).toBe(0);
    expect(res.integrityDelta).toBe(0);
    expect(state.integrity).toBe(100);
    expect(state.windshieldCracked).toBe(false);
  });

  it('scales integrity loss, breaks lamps, cracks windshield, and activates hood smoke on heavy frontal crashes', () => {
    let state = createInitialCarDamageState();

    // First heavy frontal hit on left side (-X in outer car space)
    const hit1 = evaluateCarImpact(state, 12.5, 'FRONT', -0.45);
    state = hit1.nextState;
    expect(hit1.applied).toBe(true);
    expect(hit1.dentStrength).toBeGreaterThan(0.5);
    expect(hit1.integrityDelta).toBeGreaterThan(0);
    expect(hit1.cabinDamage).toBeGreaterThan(0);
    expect(state.frontLeftLampBroken).toBe(true);
    expect(state.integrity).toBeLessThan(100);

    // Repeated heavy frontal hits on right/center should break right lamp, crack windshield, and trigger hood smoke
    state = evaluateCarImpact(state, 12.5, 'FRONT', 0.45).nextState;
    state = evaluateCarImpact(state, 12.0, 'FRONT', 0).nextState;
    expect(state.frontRightLampBroken).toBe(true);
    expect(state.windshieldCracked).toBe(true);
    expect(state.hoodSmokeIntensity).toBeGreaterThan(0);
    expect(state.integrity).toBeGreaterThanOrEqual(0);
  });

  it('classifies world impact zones relative to car facing direction (-Z forward)', () => {
    // Car at origin facing -Z (yaw = 0)
    expect(classifyWorldImpactZone(0, 0, 0, 0, -4).zone).toBe('FRONT');
    expect(classifyWorldImpactZone(0, 0, 0, 0, 4).zone).toBe('REAR');
    // For yaw = 0, forward is (0, -1), right is (+1, 0), left is (-1, 0)
    expect(classifyWorldImpactZone(0, 0, 0, 3, 0).zone).toBe('RIGHT');
    expect(classifyWorldImpactZone(0, 0, 0, -3, 0).zone).toBe('LEFT');
  });

  it('deforms car body vertices inward with bounded cumulative dent, preserves underbody, avoids NaN, and repairs cleanly', () => {
    const geo = new THREE.BoxGeometry(1.8, 1.3, 4.2, 6, 4, 10);
    geo.translate(0, 0.75, 0); // y spans [0.10, 1.40]
    const pos = geo.getAttribute('position') as THREE.BufferAttribute;
    const snapshotBefore = new Float32Array(pos.array as Float32Array);

    // Apply multiple strong frontal impacts to verify clamping & stability
    for (let i = 0; i < 6; i += 1) {
      deformCarBodyGeometry([geo], 'FRONT', 0.1, 1.0, 2.1, 0.9);
    }

    expect(geo.userData.carOrigPositions).toBeInstanceOf(Float32Array);

    let movedCount = 0;
    let maxDisp = 0;
    for (let i = 0; i < pos.count; i += 1) {
      const ox = snapshotBefore[i * 3];
      const oy = snapshotBefore[i * 3 + 1];
      const oz = snapshotBefore[i * 3 + 2];
      const nx = pos.getX(i);
      const ny = pos.getY(i);
      const nz = pos.getZ(i);

      expect(Number.isFinite(nx)).toBe(true);
      expect(Number.isFinite(ny)).toBe(true);
      expect(Number.isFinite(nz)).toBe(true);

      const disp = Math.hypot(nx - ox, ny - oy, nz - oz);
      if (disp > 1e-4) movedCount += 1;
      if (disp > maxDisp) maxDisp = disp;

      // Underbody vertices (y < 0.24) must remain untouched
      if (oy < 0.24) {
        expect(disp).toBeLessThan(1e-6);
      }
    }

    expect(movedCount).toBeGreaterThan(0);
    expect(maxDisp).toBeLessThanOrEqual(0.42 + 1e-4);

    // Repair must restore every single vertex to exact original coordinates
    repairCarBodyGeometry([geo]);
    for (let i = 0; i < pos.count; i += 1) {
      expect(pos.getX(i)).toBeCloseTo(snapshotBefore[i * 3], 6);
      expect(pos.getY(i)).toBeCloseTo(snapshotBefore[i * 3 + 1], 6);
      expect(pos.getZ(i)).toBeCloseTo(snapshotBefore[i * 3 + 2], 6);
    }

    geo.dispose();
  });

  it('supports applyCrashImpact, updateEffects, getDamageState, and repair on createDrivableCarVisual', () => {
    const car = createDrivableCarVisual('SEDAN', 0x2563eb);

    expect(car.getDamageState().integrity).toBe(100);
    const eval1 = car.applyCrashImpact('FRONT', 0.3, 10.5);
    expect(eval1.applied).toBe(true);
    expect(car.getDamageState().integrity).toBeLessThan(100);

    // Step effects safely without throwing in JSDOM/headless environment
    expect(() => {
      for (let i = 0; i < 10; i += 1) {
        car.updateEffects(0.033, 6.0);
      }
    }).not.toThrow();

    car.repair();
    expect(car.getDamageState().integrity).toBe(100);
    expect(car.getDamageState().windshieldCracked).toBe(false);
    expect(car.getDamageState().hoodSmokeIntensity).toBe(0);

    // Verify zero detached floating lamp meshes directly on suspensionGroup (only carRoot + CarCrashEffectsGroup)
    const suspensionGroup = car.root.children[0];
    expect(suspensionGroup).toBeDefined();
    const directMeshes = suspensionGroup.children.filter((c) => c instanceof THREE.Mesh);
    expect(directMeshes.length).toBe(0);

    // Verify hood smoke uses lightweight soft THREE.Sprite puffs (zero blocky dodecahedrons)
    const fxGroup = suspensionGroup.getObjectByName('CarCrashEffectsGroup');
    expect(fxGroup).toBeDefined();
    const smokeSprites = fxGroup!.children.filter((c) => c instanceof THREE.Sprite);
    expect(smokeSprites.length).toBe(12);

    car.dispose();
  });
});
