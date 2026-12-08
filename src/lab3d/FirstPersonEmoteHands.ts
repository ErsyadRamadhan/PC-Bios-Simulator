import * as THREE from 'three';
import type { PlayerEmoteId, PunchComboStep } from '../multiplayer/types';

export interface FirstPersonPunchState {
  active: boolean;
  progress: number;
  combo: PunchComboStep;
}

export interface FirstPersonEmoteHandsHandle {
  group: THREE.Group;
  update: (
    nowMs: number,
    dtSec: number,
    emote: PlayerEmoteId | null,
    visible: boolean,
    punch?: FirstPersonPunchState | null
  ) => void;
  dispose: () => void;
}

/**
 * Sleek sculpted camera-attached first-person hands viewmodel so the local player
 * gets natural visual feedback during RAISE_HAND, WAVE, and DANCE emotes
 * (automatically hidden when holding items or when UI modals are active).
 */
export function createFirstPersonEmoteHands(): FirstPersonEmoteHandsHandle {
  const group = new THREE.Group();
  group.name = 'FirstPersonEmoteHands';
  group.visible = false;

  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    materials.push(m);
    return m;
  };

  const skinMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xdfb292,
      roughness: 0.58,
      metalness: 0.03,
    })
  );
  const sleeveMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x0b4ea2,
      roughness: 0.74,
      metalness: 0.05,
    })
  );
  const cuffMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      roughness: 0.65,
      metalness: 0.1,
    })
  );

  // Smooth anatomical rounded primitives (zero boxy corners)
  const forearmGeo = trackGeo(new THREE.CylinderGeometry(0.025, 0.031, 0.24, 16));
  const wristJointGeo = trackGeo(new THREE.SphereGeometry(0.026, 14, 10));
  const sleeveGeo = trackGeo(new THREE.CylinderGeometry(0.036, 0.043, 0.24, 16));
  const cuffGeo = trackGeo(new THREE.CylinderGeometry(0.035, 0.036, 0.024, 16));
  const palmGeo = trackGeo(new THREE.SphereGeometry(0.044, 18, 14));
  const fingerProxGeo = trackGeo(new THREE.CapsuleGeometry(0.0072, 0.026, 5, 10));
  const fingerDistGeo = trackGeo(new THREE.CapsuleGeometry(0.0062, 0.022, 5, 10));
  const thumbGeo = trackGeo(new THREE.CapsuleGeometry(0.0082, 0.032, 5, 10));

  const buildHandRig = (side: 'left' | 'right') => {
    const sign = side === 'right' ? 1 : -1;
    const armRoot = new THREE.Group();
    armRoot.name = `FPEmoteArm-${side}`;
    armRoot.scale.setScalar(0.84);

    const sleeve = new THREE.Mesh(sleeveGeo, sleeveMat);
    sleeve.position.set(0, -0.22, 0);
    armRoot.add(sleeve);

    const cuff = new THREE.Mesh(cuffGeo, cuffMat);
    cuff.position.set(0, -0.095, 0);
    armRoot.add(cuff);

    const forearm = new THREE.Mesh(forearmGeo, skinMat);
    forearm.position.set(0, -0.015, 0);
    armRoot.add(forearm);

    const wrist = new THREE.Group();
    wrist.position.set(0, 0.098, 0);
    armRoot.add(wrist);

    const wristJoint = new THREE.Mesh(wristJointGeo, skinMat);
    wristJoint.scale.set(1.05, 0.85, 0.72);
    wrist.add(wristJoint);

    // Sculpted flattened organic palm
    const palm = new THREE.Mesh(palmGeo, skinMat);
    palm.scale.set(0.92, 1.04, 0.38);
    palm.position.set(0, 0.042, 0);
    wrist.add(palm);

    // 4 tapered natural fingers with slight organic curve
    const fingerGroups: THREE.Group[] = [];
    const fingerSpecs = [
      { x: -sign * 0.027, len: 0.96, y: 0.088, splay: -sign * 0.07 },
      { x: -sign * 0.009, len: 1.08, y: 0.094, splay: -sign * 0.02 },
      { x: sign * 0.009, len: 1.0, y: 0.091, splay: sign * 0.03 },
      { x: sign * 0.026, len: 0.82, y: 0.082, splay: sign * 0.08 },
    ];
    for (const f of fingerSpecs) {
      const fGroup = new THREE.Group();
      fGroup.position.set(f.x, f.y, 0);
      fGroup.rotation.z = f.splay;

      const prox = new THREE.Mesh(fingerProxGeo, skinMat);
      prox.scale.set(1, f.len, 0.92);
      prox.position.set(0, 0.018 * f.len, 0);
      fGroup.add(prox);

      const dist = new THREE.Mesh(fingerDistGeo, skinMat);
      dist.scale.set(0.94, f.len, 0.88);
      dist.position.set(0, 0.042 * f.len, -0.004);
      dist.rotation.x = -0.14;
      fGroup.add(dist);

      wrist.add(fGroup);
      fingerGroups.push(fGroup);
    }

    // Organic thumb tucked at medial palm edge
    const thumb = new THREE.Mesh(thumbGeo, skinMat);
    thumb.position.set(-sign * 0.042, 0.045, 0.007);
    thumb.rotation.set(-0.1, 0, sign * 0.56);
    wrist.add(thumb);

    group.add(armRoot);
    return { armRoot, wrist, fingerGroups };
  };

  const right = buildHandRig('right');
  const left = buildHandRig('left');

  let blend = 0;
  let lastActiveEmote: PlayerEmoteId | null = null;
  let emoteElapsed = 0;

  const setFistCurl = (rig: { fingerGroups: THREE.Group[] }, curlRad: number) => {
    for (let i = 0; i < rig.fingerGroups.length; i += 1) {
      rig.fingerGroups[i].rotation.x = curlRad;
    }
  };

  const update = (
    nowMs: number,
    dtSec: number,
    emote: PlayerEmoteId | null,
    visible: boolean,
    punch?: FirstPersonPunchState | null
  ) => {
    if (visible && punch?.active) {
      group.visible = true;
      right.armRoot.visible = true;
      left.armRoot.visible = true;
      setFistCurl(left, -1.25);
      setFistCurl(right, -1.25);

      const p = THREE.MathUtils.clamp(punch.progress, 0, 1);
      // Fast snap-out (0..0.34), punch peak (0.34), smooth retract (0.34..1.0)
      const strike =
        p < 0.34
          ? THREE.MathUtils.smoothstep(p, 0, 0.34)
          : 1 - THREE.MathUtils.smoothstep(p, 0.34, 1);
      const lift = THREE.MathUtils.smoothstep(p, 0, 0.14) * (1 - THREE.MathUtils.smoothstep(p, 0.78, 1));
      const dropY = (1 - lift) * 0.24;

      if (punch.combo === 0) {
        // Left Jab
        left.armRoot.position.set(
          -0.21 + strike * 0.14,
          -0.19 + strike * 0.09 - dropY,
          -0.44 - strike * 0.34
        );
        left.armRoot.rotation.set(1.18 + strike * 0.28, 0.22 - strike * 0.32, -0.18 - strike * 0.26);
        left.wrist.rotation.set(0.18, 0, 0.12);

        right.armRoot.position.set(0.24, -0.24 - dropY, -0.45 + strike * 0.05);
        right.armRoot.rotation.set(0.72, -0.26, 0.24);
        right.wrist.rotation.set(0.15, 0, -0.1);
      } else if (punch.combo === 1) {
        // Right Cross
        right.armRoot.position.set(
          0.22 - strike * 0.16,
          -0.18 + strike * 0.1 - dropY,
          -0.44 - strike * 0.38
        );
        right.armRoot.rotation.set(1.22 + strike * 0.3, -0.24 + strike * 0.38, 0.18 + strike * 0.28);
        right.wrist.rotation.set(0.2, 0, -0.14);

        left.armRoot.position.set(-0.24, -0.24 - dropY, -0.45 + strike * 0.05);
        left.armRoot.rotation.set(0.72, 0.26, -0.24);
        left.wrist.rotation.set(0.15, 0, 0.1);
      } else {
        // Combo 2: Heavy Right Hook sweeping across screen center
        const windup = p < 0.22 ? THREE.MathUtils.smoothstep(p, 0, 0.22) : 1 - THREE.MathUtils.smoothstep(p, 0.22, 0.45);
        right.armRoot.position.set(
          0.26 + windup * 0.16 - strike * 0.36,
          -0.16 + strike * 0.12 - dropY,
          -0.42 + windup * 0.06 - strike * 0.32
        );
        right.armRoot.rotation.set(
          1.12 + strike * 0.26,
          -0.45 + strike * 0.92,
          0.35 + strike * 0.48
        );
        right.wrist.rotation.set(0.22, 0.2 * strike, -0.22);

        left.armRoot.position.set(-0.26, -0.22 - dropY, -0.44 + strike * 0.06);
        left.armRoot.rotation.set(0.8, 0.32, -0.28);
        left.wrist.rotation.set(0.14, 0, 0.12);
      }
      return;
    }

    setFistCurl(left, 0);
    setFistCurl(right, 0);

    const wantsHands =
      visible && (emote === 'RAISE_HAND' || emote === 'WAVE' || emote === 'DANCE');
    if (wantsHands && emote) {
      if (lastActiveEmote !== emote) {
        lastActiveEmote = emote;
        emoteElapsed = 0;
        blend = Math.min(blend, 0.35);
      }
      emoteElapsed += Math.min(0.05, Math.max(0.001, dtSec));
      blend = Math.min(1, blend + dtSec * 3.2);
    } else {
      blend = Math.max(0, blend - dtSec * 3.8);
    }

    if (blend <= 0.005 || !lastActiveEmote) {
      group.visible = false;
      return;
    }

    group.visible = true;
    const ease = blend * blend * (3 - 2 * blend);
    const unfold = (1 - ease) * 0.35;
    const dropY = (1 - ease) * 0.32;
    const t = emoteElapsed;
    const breath = Math.sin(nowMs * 0.0032) * 0.004;

    if (lastActiveEmote === 'RAISE_HAND') {
      right.armRoot.visible = true;
      left.armRoot.visible = false;
      const sway = Math.sin(t * 3.6) * 0.012 * ease;
      // Framed cleanly on the right side so full raised palm & fingers are visible
      right.armRoot.position.set(0.24 + sway * 0.4, -0.055 + breath - dropY, -0.48 - unfold * 0.12);
      right.armRoot.rotation.set(0.16 + unfold, -0.26, 0.06 + sway * 2.0);
      right.wrist.rotation.set(-0.08 - unfold * 0.4, 0, Math.sin(t * 3.6) * 0.06 * ease);
    } else if (lastActiveEmote === 'WAVE') {
      right.armRoot.visible = true;
      left.armRoot.visible = false;
      const wave = Math.sin(t * 8.5) * ease;
      right.armRoot.position.set(0.21 + wave * 0.032, -0.11 + breath - dropY, -0.49 - unfold * 0.1);
      right.armRoot.rotation.set(0.14 + unfold, -0.22, -0.1 - wave * 0.36);
      right.wrist.rotation.set(-unfold * 0.3, 0, -wave * 0.28);
    } else if (lastActiveEmote === 'DANCE') {
      right.armRoot.visible = true;
      left.armRoot.visible = true;
      const groove = Math.sin(t * 7.2) * ease;
      const half = Math.sin(t * 3.6) * ease;
      // Subtle lower-corner rhythmic groove hands
      right.armRoot.position.set(
        0.25 + half * 0.02,
        -0.23 - groove * 0.038 - dropY,
        -0.5 + groove * 0.016
      );
      right.armRoot.rotation.set(0.42 + unfold * 0.6 - groove * 0.14, -0.34, 0.22 + half * 0.14);
      right.wrist.rotation.set(0.14, 0, -groove * 0.12);

      left.armRoot.position.set(
        -0.25 + half * 0.02,
        -0.23 + groove * 0.038 - dropY,
        -0.5 - groove * 0.016
      );
      left.armRoot.rotation.set(0.42 + unfold * 0.6 + groove * 0.14, 0.34, -0.22 + half * 0.14);
      left.wrist.rotation.set(0.14, 0, groove * 0.12);
    }
  };

  const dispose = () => {
    geometries.forEach((g) => g.dispose());
    materials.forEach((m) => m.dispose());
  };

  return { group, update, dispose };
}
