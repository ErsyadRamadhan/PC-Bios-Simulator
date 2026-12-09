import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import {
  applyHoodOpenDeformation,
  classifyWorldImpactZone,
  computeClosestPointOnCarObb,
  createInitialCarDamageState,
  deformCarBodyGeometry,
  evaluateCarImpact,
  repairCarBodyGeometry,
} from './CarDamageSystem';
import {
  createDrivableCarVisual,
  createOpenSourceCarManager,
  damageWorldCarAtPoint,
  findNearestWorldCrashableCar,
  repairWorldCarById,
  updateWorldCrashedCars,
} from './OpenSourceCarLoader';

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

    // Engine bay starts hidden when repaired, reveals on heavy frontal crash with popped hood
    const engineBay = fxGroup!.getObjectByName('CarEngineBayGroup');
    expect(engineBay).toBeDefined();
    expect(engineBay!.visible).toBe(false);

    car.applyCrashImpact('FRONT', 0, 11.5);
    expect(car.getDamageState().hoodOpenRatio).toBeGreaterThan(0.5);
    expect(engineBay!.visible).toBe(true);
    for (let i = 0; i < 8; i += 1) {
      car.updateEffects(0.033, 8.0);
    }

    car.repair();
    expect(car.getDamageState().hoodOpenRatio).toBe(0);
    expect(engineBay!.visible).toBe(false);

    car.dispose();
  });

  it('pops hood upward around windshield hinge without lifting lower body, front bumper, or sides', () => {
    const geo = new THREE.BoxGeometry(1.8, 1.0, 4.2, 6, 4, 10);
    geo.translate(0, 0.55, 0); // y spans [0.05, 1.05], top hood face at y=1.05
    const pos = geo.getAttribute('position') as THREE.BufferAttribute;
    const norm = geo.getAttribute('normal') as THREE.BufferAttribute;
    const before = new Float32Array(pos.array as Float32Array);
    const beforeNormY = new Float32Array(pos.count);
    for (let i = 0; i < pos.count; i += 1) beforeNormY[i] = norm.getY(i);

    const moved = applyHoodOpenDeformation([geo], 0.45, 2.1, 0.9);
    expect(moved).toBeGreaterThan(0);

    let maxLiftY = 0;
    for (let i = 0; i < pos.count; i += 1) {
      expect(Number.isFinite(pos.getX(i))).toBe(true);
      expect(Number.isFinite(pos.getY(i))).toBe(true);
      expect(Number.isFinite(pos.getZ(i))).toBe(true);
      const lift = pos.getY(i) - before[i * 3 + 1];
      if (lift > maxLiftY) maxLiftY = lift;
      // Lower body, bottom floor, vertical front nose, and side fenders MUST stay 100% stationary
      if (before[i * 3 + 1] < 0.95 || beforeNormY[i] < 0.5) {
        expect(Math.abs(lift)).toBe(0);
      }
    }
    expect(maxLiftY).toBeGreaterThan(0.15);

    repairCarBodyGeometry([geo]);
    for (let i = 0; i < pos.count; i += 1) {
      expect(pos.getY(i)).toBeCloseTo(before[i * 3 + 1], 5);
    }
    geo.dispose();
  });

  it('on non-indexed GLB-style paint + grille meshes, lifts ONLY top hood triangles while lower body & grille stay grounded', () => {
    // Non-indexed paint mesh with:
    // 1) Top hood quad at y = 1.08 (z = 0.8..1.7, x = -0.4..0.4, upward normal +Y)
    // 2) Lower bumper shelf right underneath at y = 0.72 (upward normal +Y, MUST NOT LIFT)
    // 3) Underbody chassis floor at y = 0.30 (upward normal +Y, MUST NOT LIFT)
    // 4) Vertical front nose/grille face at z = 2.0 (forward normal +Z, MUST NOT LIFT)
    const paintVerts = new Float32Array([
      // Tri 0 & 1: top hood skin (CCW looking from +Y -> normal = (0, +1, 0))
      -0.4, 1.08, 0.8,   -0.4, 1.08, 1.7,   0.4, 1.08, 1.7,
      -0.4, 1.08, 0.8,    0.4, 1.08, 1.7,   0.4, 1.08, 0.8,
      // Tri 2 & 3: lower panel underneath hood at y = 0.72
      -0.4, 0.72, 0.8,   -0.4, 0.72, 1.7,   0.4, 0.72, 1.7,
      -0.4, 0.72, 0.8,    0.4, 0.72, 1.7,   0.4, 0.72, 0.8,
      // Tri 4 & 5: underbody floor at y = 0.30
      -0.5, 0.30, 0.7,   -0.5, 0.30, 1.8,   0.5, 0.30, 1.8,
      -0.5, 0.30, 0.7,    0.5, 0.30, 1.8,   0.5, 0.30, 0.7,
      // Tri 6 & 7: vertical front fascia at z = 2.0 (normal = (0, 0, +1))
      -0.5, 0.45, 2.0,    0.5, 0.45, 2.0,   0.5, 1.02, 2.0,
      -0.5, 0.45, 2.0,    0.5, 1.02, 2.0,  -0.5, 1.02, 2.0,
    ]);
    const paintGeo = new THREE.BufferGeometry();
    paintGeo.setAttribute('position', new THREE.BufferAttribute(paintVerts, 3));
    paintGeo.userData.carHoodEligible = true;
    const paintBefore = new Float32Array(paintVerts);

    // Separate non-paint grille geometry (carHoodEligible = false) sitting right at hood height
    const grilleVerts = new Float32Array([
      -0.4, 1.05, 0.9,   -0.4, 1.05, 1.6,   0.4, 1.05, 1.6,
    ]);
    const grilleGeo = new THREE.BufferGeometry();
    grilleGeo.setAttribute('position', new THREE.BufferAttribute(grilleVerts, 3));
    grilleGeo.userData.carHoodEligible = false;
    const grilleBefore = new Float32Array(grilleVerts);

    const moved = applyHoodOpenDeformation([paintGeo, grilleGeo], 0.45, 2.1, 0.9);
    expect(moved).toBe(6); // Exactly the 2 top hood triangles (6 vertices)

    const pPos = paintGeo.getAttribute('position') as THREE.BufferAttribute;
    // Top hood vertices (0..5) must lift upward
    let hoodLift = 0;
    for (let i = 0; i < 6; i += 1) {
      hoodLift = Math.max(hoodLift, pPos.getY(i) - paintBefore[i * 3 + 1]);
    }
    expect(hoodLift).toBeGreaterThan(0.25);

    // Lower body (6..11), underbody (12..17), and vertical front nose (18..23) MUST NOT move at all
    for (let i = 6; i < 24; i += 1) {
      expect(pPos.getX(i)).toBe(paintBefore[i * 3]);
      expect(pPos.getY(i)).toBe(paintBefore[i * 3 + 1]);
      expect(pPos.getZ(i)).toBe(paintBefore[i * 3 + 2]);
    }

    // Non-paint grille geometry MUST NOT move at all
    const gPos = grilleGeo.getAttribute('position') as THREE.BufferAttribute;
    for (let i = 0; i < 3; i += 1) {
      expect(gPos.getY(i)).toBe(grilleBefore[i * 3 + 1]);
    }

    repairCarBodyGeometry([paintGeo, grilleGeo]);
    for (let i = 0; i < 24; i += 1) {
      expect(pPos.getY(i)).toBeCloseTo(paintBefore[i * 3 + 1], 5);
    }

    paintGeo.dispose();
    grilleGeo.dispose();
  });

  it('makes ALL world cars (including non-drivable parked & traffic slots) crashable and repairable', () => {
    const mgr = createOpenSourceCarManager('test-world');
    const carRoot = new THREE.Group();
    carRoot.position.set(12, 0, -20);
    const fbGroup = new THREE.Group();
    const bodyGeo = new THREE.BoxGeometry(1.8, 0.9, 4.2, 6, 3, 10);
    bodyGeo.translate(0, 0.55, 0);
    const bodyMesh = new THREE.Mesh(bodyGeo, new THREE.MeshBasicMaterial());
    fbGroup.add(bodyMesh);
    carRoot.add(fbGroup);

    mgr.registerSlot({
      carRoot,
      fallbackGroup: fbGroup,
      variant: 'SUV',
      bodyHex: 0x334155,
      isTraffic: true,
      crashId: 'test-traffic-suv-1',
    });

    const found = findNearestWorldCrashableCar(12.2, -19.5, 3.0, true);
    expect(found?.id).toBe('test-traffic-suv-1');

    // Frontal hit (+Z is forward for world carRoot)
    const impact = damageWorldCarAtPoint('test-traffic-suv-1', 12, -16.5, 11.0);
    expect(impact?.applied).toBe(true);
    expect(impact?.nextState.hoodOpenRatio).toBeGreaterThan(0.5);
    expect(found!.crashFx).not.toBeNull();

    expect(() => updateWorldCrashedCars(0.033)).not.toThrow();

    repairWorldCarById('test-traffic-suv-1');
    expect(found!.damageState.integrity).toBe(100);
    expect(found!.damageState.hoodOpenRatio).toBe(0);

    mgr.dispose();
    bodyGeo.dispose();
    (bodyMesh.material as THREE.Material).dispose();
  });

  it('keeps front undamaged (no hood pop, no hood smoke, no windshield crack, 0 front vertex dent) on repeated heavy REAR crashes', () => {
    let state = createInitialCarDamageState();
    for (let i = 0; i < 4; i += 1) {
      state = evaluateCarImpact(state, 13.0, 'REAR', 0).nextState;
    }
    expect(state.zoneDamage.REAR).toBeGreaterThan(0.8);
    expect(state.zoneDamage.FRONT).toBe(0);
    expect(state.rearLeftLampBroken).toBe(true);
    expect(state.rearRightLampBroken).toBe(true);
    expect(state.frontLeftLampBroken).toBe(false);
    expect(state.frontRightLampBroken).toBe(false);
    expect(state.windshieldCracked).toBe(false);
    expect(state.hoodSmokeIntensity).toBe(0);
    expect(state.hoodOpenRatio).toBe(0);

    const geo = new THREE.BoxGeometry(1.8, 1.2, 4.2, 6, 4, 10);
    geo.translate(0, 0.7, 0);
    const pos = geo.getAttribute('position') as THREE.BufferAttribute;
    const before = new Float32Array(pos.array as Float32Array);

    const deformed = deformCarBodyGeometry([geo], 'REAR', 0, 0.9, 2.1, 0.9);
    expect(deformed).toBeGreaterThan(0);

    let rearMoved = 0;
    let frontMoved = 0;
    for (let i = 0; i < pos.count; i += 1) {
      const origZ = before[i * 3 + 2];
      const moved =
        Math.hypot(
          pos.getX(i) - before[i * 3],
          pos.getY(i) - before[i * 3 + 1],
          pos.getZ(i) - origZ
        ) > 1e-4;
      if (origZ < -1.0 && moved) rearMoved += 1;
      if (origZ > 0.5 && moved) frontMoved += 1;
    }
    expect(rearMoved).toBeGreaterThan(0);
    expect(frontMoved).toBe(0);
    geo.dispose();
  });

  it('localizes angled rear-end and rear-right T-bone impacts accurately using OBB contact points', () => {
    // Target car parked at (0, 0) facing -Z (yaw = 0, halfLen = 2.15, halfWidth = 0.92)
    // Player car at (0.6, 4.3) facing -Z (yaw = 0), rear-ending target car's rear bumper
    const contactOnPlayer = computeClosestPointOnCarObb(0.6, 4.3, 0, 2.15, 0.92, 0, 0);
    const contactOnTarget = computeClosestPointOnCarObb(0, 0, 0, 2.15, 0.92, 0.6, 4.3);

    const targetHit = classifyWorldImpactZone(0, 0, 0, contactOnPlayer.x, contactOnPlayer.z, 2.15, 0.92);
    const playerHit = classifyWorldImpactZone(0.6, 4.3, 0, contactOnTarget.x, contactOnTarget.z, 2.15, 0.92);
    expect(targetHit.zone).toBe('REAR');
    expect(playerHit.zone).toBe('FRONT');

    // Player T-boning target car's REAR-RIGHT quarter panel (x = +3.1, z = +1.9 -> behind center on right side)
    const tboneContact = computeClosestPointOnCarObb(3.1, 1.9, Math.PI / 2, 2.15, 0.92, 0, 0);
    const tboneHit = classifyWorldImpactZone(0, 0, 0, tboneContact.x, tboneContact.z, 2.15, 0.92);
    expect(tboneHit.zone).toBe('RIGHT');
    expect(tboneHit.localOffsetX).toBeLessThan(-0.4); // Rear portion of the right side!

    const geo = new THREE.BoxGeometry(1.8, 1.2, 4.2, 6, 4, 10);
    geo.translate(0, 0.7, 0);
    const pos = geo.getAttribute('position') as THREE.BufferAttribute;
    const before = new Float32Array(pos.array as Float32Array);
    deformCarBodyGeometry([geo], tboneHit.zone, tboneHit.localOffsetX, 0.85, 2.1, 0.9);

    let rearRightMoved = 0;
    let frontRightMoved = 0;
    for (let i = 0; i < pos.count; i += 1) {
      const ox = before[i * 3];
      const oz = before[i * 3 + 2];
      const moved =
        Math.hypot(pos.getX(i) - ox, pos.getY(i) - before[i * 3 + 1], pos.getZ(i) - oz) > 1e-4;
      if (ox < -0.5 && oz < -0.6 && moved) rearRightMoved += 1;
      if (ox < -0.5 && oz > 0.8 && moved) frontRightMoved += 1;
    }
    expect(rearRightMoved).toBeGreaterThan(0);
    expect(frontRightMoved).toBe(0);
    geo.dispose();
  });
});
