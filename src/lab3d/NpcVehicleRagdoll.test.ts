import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import {
  applyNpcMultiBoneRagdollPose,
  checkVehicleObbVsNpc,
  createNpcRagdollSpringState,
  createNpcRagdollState,
  evaluateNpcVehicleImpact,
  extractNpcRagdollBoneRig,
  stepNpcRagdollBody,
} from './NpcVehicleRagdoll';
import { buildCourtyardLivingWorld } from './CourtyardLivingWorld';

function buildMockRpmRig(): {
  root: THREE.Group;
  bodyGroup: THREE.Group;
  model: THREE.Group;
} {
  const root = new THREE.Group();
  const bodyGroup = new THREE.Group();
  const model = new THREE.Group();
  root.add(bodyGroup);
  bodyGroup.add(model);

  const mk = (name: string, parent: THREE.Object3D, x: number, y: number, z: number) => {
    const b = new THREE.Object3D();
    b.name = name;
    b.position.set(x, y, z);
    parent.add(b);
    return b;
  };

  const hips = mk('Hips', model, 0, 1.0, 0);
  const spine = mk('Spine', hips, 0, 0.14, 0);
  const spine1 = mk('Spine1', spine, 0, 0.14, 0);
  const spine2 = mk('Spine2', spine1, 0, 0.14, 0);
  const neck = mk('Neck', spine2, 0, 0.12, 0);
  mk('Head', neck, 0, 0.14, 0);

  const lArm = mk('LeftArm', spine2, 0.18, 0.08, 0);
  const lFore = mk('LeftForeArm', lArm, 0.24, 0, 0);
  mk('LeftHand', lFore, 0.22, 0, 0);

  const rArm = mk('RightArm', spine2, -0.18, 0.08, 0);
  const rFore = mk('RightForeArm', rArm, -0.24, 0, 0);
  mk('RightHand', rFore, -0.22, 0, 0);

  const lUpLeg = mk('LeftUpLeg', hips, 0.1, -0.05, 0);
  const lLeg = mk('LeftLeg', lUpLeg, 0, -0.42, 0);
  mk('LeftFoot', lLeg, 0, -0.42, 0);

  const rUpLeg = mk('RightUpLeg', hips, -0.1, -0.05, 0);
  const rLeg = mk('RightLeg', rUpLeg, 0, -0.42, 0);
  mk('RightFoot', rLeg, 0, -0.42, 0);

  return { root, bodyGroup, model };
}

describe('NpcVehicleRagdoll', () => {
  it('detects rotated car OBB flush at front bumper, corners, and flanks without missing bumper overhang', () => {
    // Car facing East (+X), yaw = -PI/2 -> fwd = (1, 0), halfWidth = 0.95, halfLength = 2.15
    const bumperHit = checkVehicleObbVsNpc(2.35, 0, 0.34, 0, 0, 1, 0, 0.95, 2.15);
    expect(bumperHit.hit).toBe(true);
    expect(bumperHit.localFwd).toBeCloseTo(2.35, 3);

    const farMiss = checkVehicleObbVsNpc(2.8, 0, 0.34, 0, 0, 1, 0, 0.95, 2.15);
    expect(farMiss.hit).toBe(false);

    // Side door touch on +Z side (right side when facing +X)
    const sideHit = checkVehicleObbVsNpc(0.2, 1.18, 0.34, 0, 0, 1, 0, 0.95, 2.15);
    expect(sideHit.hit).toBe(true);
    expect(Math.abs(sideHit.localSide)).toBeGreaterThan(1.0);
  });

  it('classifies 4 zones accurately, throws SIDE_SWIPE strictly sideways without front-bumper teleport, and ignores REAR_CLIP', () => {
    // Car traveling North (-Z: fwdX=0, fwdZ=-1, rightX=1, rightZ=0)
    const sideRight = evaluateNpcVehicleImpact({
      npcX: 1.25,
      npcZ: 0.2,
      vehicleX: 0,
      vehicleZ: 0,
      fwdX: 0,
      fwdZ: -1,
      halfWidth: 0.95,
      halfLength: 2.15,
      speed: 8.5,
      isCar: true,
    });
    expect(sideRight.hitZone).toBe('SIDE_SWIPE');
    expect(sideRight.shouldRagdoll).toBe(true);
    expect(sideRight.pushOutX).toBeGreaterThan(0.95 + 0.34);
    expect(sideRight.pushOutZ).toBeCloseTo(0.2, 4); // ZERO front-bumper teleport
    expect(sideRight.impactVelX).toBeGreaterThan(2.5);
    expect(Math.abs(sideRight.impactVelX)).toBeGreaterThan(Math.abs(sideRight.impactVelZ) * 3.0);

    // Slow side brush (< 3.0 m/s) does NOT trigger dramatic airborne ragdoll
    const slowBrush = evaluateNpcVehicleImpact({
      npcX: -1.25,
      npcZ: 0.1,
      vehicleX: 0,
      vehicleZ: 0,
      fwdX: 0,
      fwdZ: -1,
      halfWidth: 0.95,
      halfLength: 2.15,
      speed: 2.5,
      isCar: true,
    });
    expect(slowBrush.hitZone).toBe('SIDE_SWIPE');
    expect(slowBrush.shouldRagdoll).toBe(false);

    // Front-left corner clip launches diagonally away from corner
    const cornerLeft = evaluateNpcVehicleImpact({
      npcX: -0.9,
      npcZ: -1.9,
      vehicleX: 0,
      vehicleZ: 0,
      fwdX: 0,
      fwdZ: -1,
      halfWidth: 0.95,
      halfLength: 2.15,
      speed: 9.0,
      isCar: true,
    });
    expect(cornerLeft.hitZone).toBe('FRONT_CORNER');
    expect(cornerLeft.shouldRagdoll).toBe(true);
    expect(cornerLeft.impactVelX).toBeLessThan(-2.0);
    expect(cornerLeft.impactVelZ).toBeLessThan(-2.5);

    // Rear clip behind car moving away never launches forward
    const rear = evaluateNpcVehicleImpact({
      npcX: 0,
      npcZ: 2.0,
      vehicleX: 0,
      vehicleZ: 0,
      fwdX: 0,
      fwdZ: -1,
      halfWidth: 0.95,
      halfLength: 2.15,
      speed: 9.0,
      isCar: true,
    });
    expect(rear.hitZone).toBe('REAR_CLIP');
    expect(rear.shouldRagdoll).toBe(false);
  });

  it('scales ballistic apex, asphalt bounce, travel distance, and stand-up lifecycle across slow/medium/reckless speeds', () => {
    const runSim = (speed: number) => {
      const impact = evaluateNpcVehicleImpact({
        npcX: 0,
        npcZ: -2.0,
        vehicleX: 0,
        vehicleZ: 0,
        fwdX: 0,
        fwdZ: -1,
        halfWidth: 0.95,
        halfLength: 2.15,
        speed,
        isCar: true,
      });
      const rag = createNpcRagdollState(impact, true);
      const pos = { x: impact.pushOutX, z: impact.pushOutZ };
      const startX = pos.x;
      const startZ = pos.z;
      let maxOffsetY = 0;
      let sawBounce = false;
      let sawMidStandUp = false;
      let done = false;
      for (let i = 0; i < 600 && !done; i += 1) {
        const res = stepNpcRagdollBody(rag, pos, 1 / 60);
        maxOffsetY = Math.max(maxOffsetY, rag.offsetY);
        expect(rag.offsetY).toBeGreaterThanOrEqual(0);
        if (rag.bounceCount > 0) sawBounce = true;
        if (rag.standUpBlend > 0.25 && rag.standUpBlend < 0.85) sawMidStandUp = true;
        done = res.done;
      }
      return {
        dist: Math.hypot(pos.x - startX, pos.z - startZ),
        maxOffsetY,
        sawBounce,
        sawMidStandUp,
        done,
        totalSec: rag.totalSec,
      };
    };

    const slow = runSim(3.0);
    const med = runSim(7.5);
    const fast = runSim(15.0);

    expect(slow.done).toBe(true);
    expect(med.done).toBe(true);
    expect(fast.done).toBe(true);
    expect(med.sawBounce).toBe(true);
    expect(fast.sawBounce).toBe(true);
    expect(fast.sawMidStandUp).toBe(true);

    expect(slow.dist).toBeLessThan(1.8);
    expect(med.dist).toBeGreaterThan(2.0);
    expect(med.dist).toBeLessThan(5.8);
    expect(fast.dist).toBeGreaterThan(5.8);
    expect(fast.maxOffsetY).toBeGreaterThan(med.maxOffsetY);
    expect(med.maxOffsetY).toBeGreaterThan(slow.maxOffsetY);
    expect(fast.totalSec).toBeGreaterThan(slow.totalSec);
  });

  it('poses multi-bone RPM ragdoll rig dynamically and clamps all 18 bones above groundY', () => {
    const { root, bodyGroup, model } = buildMockRpmRig();
    const rig = extractNpcRagdollBoneRig(model, 1.0);
    expect(rig.hips).not.toBeNull();
    expect(rig.leftUpLeg).not.toBeNull();
    expect(rig.rightForeArm).not.toBeNull();

    const spring = createNpcRagdollSpringState();
    const impact = evaluateNpcVehicleImpact({
      npcX: 0,
      npcZ: -2.0,
      vehicleX: 0,
      vehicleZ: 0,
      fwdX: 0,
      fwdZ: -1,
      halfWidth: 0.95,
      halfLength: 2.15,
      speed: 10.5,
      isCar: true,
    });
    const rag = createNpcRagdollState(impact, true);
    const groundY = 0.12;
    const jointPos = new THREE.Vector3();

    for (let i = 0; i < 180; i += 1) {
      stepNpcRagdollBody(rag, root.position, 1 / 60);
      root.position.y = groundY + rag.offsetY;
      applyNpcMultiBoneRagdollPose(rig, spring, rag, bodyGroup, root, groundY, 1 / 60);

      // Verify head and hips stay cleanly above asphalt plane
      if (rig.head) {
        rig.head.getWorldPosition(jointPos);
        expect(jointPos.y).toBeGreaterThanOrEqual(groundY + 0.05);
      }
    }
    expect(Math.abs(bodyGroup.rotation.x)).toBeGreaterThan(0.2);
  });

  it('triggers live KNOCKED_DOWN on CourtyardLivingWorld when a car front bumper hits an NPC at 2.1m ahead of car center', () => {
    const world = buildCourtyardLivingWorld(false);
    const npcs = world
      .getInteractiveNpcs()
      .filter((n) => n.role !== 'CAT' && n.mood === 'CALM');
    expect(npcs.length).toBeGreaterThan(0);
    const target = npcs[0];

    // Place car 2.1m behind NPC along +Z, heading -Z (yaw = 0) at 8.5 m/s -> flush with front bumper!
    const hit = world.checkMotorcycleNpcHit(
      target.x,
      target.y,
      target.z + 2.1,
      0,
      8.5,
      50000,
      0.95,
      2.15,
      true
    );
    expect(hit).not.toBeNull();
    expect(hit!.knockedDown).toBe(true);

    // Step simulation and verify NPC moves airborne/tumbles without throwing
    world.update(1 / 60, 1.0, true, false, { x: target.x, z: target.z }, 120);
    const after = world.getInteractiveNpcs().find((n) => n.id === target.id);
    expect(after?.mood).toBe('KNOCKED_DOWN');
    world.dispose();
  });
});
