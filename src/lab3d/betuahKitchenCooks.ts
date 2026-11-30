import * as THREE from 'three';

export interface BetuahKitchenCooksHandle {
  group: THREE.Group;
  update: (dtSec: number) => void;
  dispose: () => void;
}

type CookActionKind = 'STIR_POT' | 'CHOP_PREP' | 'CHECK_RICE' | 'SERVE_ETALASE';

type CookSegment =
  | {
      kind: 'ACTION';
      duration: number;
      action: CookActionKind;
      x: number;
      z: number;
      yaw: number;
    }
  | {
      kind: 'WALK';
      duration: number;
      fromX: number;
      fromZ: number;
      toX: number;
      toZ: number;
    };

interface CookRig {
  root: THREE.Group;
  bodyRoot: THREE.Group;
  torsoGroup: THREE.Group;
  headGroup: THREE.Group;
  leftHip: THREE.Group;
  rightHip: THREE.Group;
  leftKnee: THREE.Group;
  rightKnee: THREE.Group;
  leftShoulder: THREE.Group;
  rightShoulder: THREE.Group;
  leftElbow: THREE.Group;
  rightElbow: THREE.Group;
  segments: readonly CookSegment[];
  totalDuration: number;
  elapsed: number;
  currentYaw: number;
}

interface SteamPuff {
  mesh: THREE.Mesh;
  mat: THREE.MeshBasicMaterial;
  baseX: number;
  baseY: number;
  baseZ: number;
  phase: number;
}

function normalizeAngleDelta(from: number, to: number): number {
  let diff = ((to - from + Math.PI) % (Math.PI * 2)) - Math.PI;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return diff;
}

function lerpAngle(current: number, target: number, alpha: number): number {
  return current + normalizeAngleDelta(current, target) * alpha;
}

function buildCookingSegments(
  waypoints: ReadonlyArray<{
    x: number;
    z: number;
    yaw: number;
    action: CookActionKind;
    actionDuration: number;
    walkDurationToNext: number;
  }>
): { segments: CookSegment[]; totalDuration: number } {
  const segments: CookSegment[] = [];
  let totalDuration = 0;

  for (let i = 0; i < waypoints.length; i++) {
    const cur = waypoints[i];
    const next = waypoints[(i + 1) % waypoints.length];

    segments.push({
      kind: 'ACTION',
      duration: cur.actionDuration,
      action: cur.action,
      x: cur.x,
      z: cur.z,
      yaw: cur.yaw,
    });
    totalDuration += cur.actionDuration;

    segments.push({
      kind: 'WALK',
      duration: cur.walkDurationToNext,
      fromX: cur.x,
      fromZ: cur.z,
      toX: next.x,
      toZ: next.z,
    });
    totalDuration += cur.walkDurationToNext;
  }

  return { segments, totalDuration };
}

export function buildBetuahKitchenCooks(parent: THREE.Object3D): BetuahKitchenCooksHandle {
  const container = new THREE.Group();
  container.name = 'BetuahL1KitchenCooks';

  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(geo: T): T => {
    geometries.push(geo);
    return geo;
  };
  const trackMat = <T extends THREE.Material>(mat: T): T => {
    materials.push(mat);
    return mat;
  };

  // Shared human anatomy & utensil geometries (front faces +Z local)
  const shoeGeo = trackGeo(new THREE.BoxGeometry(0.1, 0.075, 0.19));
  const thighGeo = trackGeo(new THREE.CylinderGeometry(0.068, 0.056, 0.38, 10));
  const shinGeo = trackGeo(new THREE.CylinderGeometry(0.054, 0.044, 0.36, 10));
  const hipGeo = trackGeo(new THREE.BoxGeometry(0.29, 0.14, 0.18));
  const torsoGeo = trackGeo(new THREE.BoxGeometry(0.35, 0.44, 0.2));
  const apronFrontGeo = trackGeo(new THREE.BoxGeometry(0.32, 0.56, 0.025));
  const apronNeckGeo = trackGeo(new THREE.BoxGeometry(0.18, 0.1, 0.22));
  const apronTieGeo = trackGeo(new THREE.BoxGeometry(0.36, 0.04, 0.22));
  const neckGeo = trackGeo(new THREE.CylinderGeometry(0.055, 0.062, 0.1, 10));
  const headGeo = trackGeo(new THREE.SphereGeometry(0.125, 14, 12));
  const hairBackGeo = trackGeo(new THREE.SphereGeometry(0.128, 12, 10));
  const capBandGeo = trackGeo(new THREE.CylinderGeometry(0.132, 0.132, 0.065, 14));
  const capTopGeo = trackGeo(new THREE.CylinderGeometry(0.128, 0.128, 0.055, 14));
  const capBrimGeo = trackGeo(new THREE.BoxGeometry(0.18, 0.018, 0.09));
  const eyeGeo = trackGeo(new THREE.BoxGeometry(0.022, 0.016, 0.014));
  const upperArmGeo = trackGeo(new THREE.CylinderGeometry(0.048, 0.042, 0.26, 10));
  const forearmGeo = trackGeo(new THREE.CylinderGeometry(0.04, 0.034, 0.24, 10));
  const handGeo = trackGeo(new THREE.SphereGeometry(0.042, 10, 8));
  const ladleHandleGeo = trackGeo(new THREE.CylinderGeometry(0.008, 0.008, 0.32, 8));
  const ladleBowlGeo = trackGeo(new THREE.CylinderGeometry(0.036, 0.026, 0.022, 10));
  const knifeBladeGeo = trackGeo(new THREE.BoxGeometry(0.01, 0.042, 0.17));
  const knifeHandleGeo = trackGeo(new THREE.BoxGeometry(0.018, 0.024, 0.08));

  // Shared materials
  const skinMat1 = trackMat(new THREE.MeshStandardMaterial({ color: 0xd69e74, roughness: 0.65 }));
  const skinMat2 = trackMat(new THREE.MeshStandardMaterial({ color: 0xc98f65, roughness: 0.65 }));
  const hairMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x1c1917, roughness: 0.85 }));
  const pantsMat1 = trackMat(new THREE.MeshStandardMaterial({ color: 0x1f2937, roughness: 0.82 }));
  const pantsMat2 = trackMat(new THREE.MeshStandardMaterial({ color: 0x292524, roughness: 0.82 }));
  const shirtMat1 = trackMat(new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.72 }));
  const shirtMat2 = trackMat(new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.72 }));
  const apronMat1 = trackMat(new THREE.MeshStandardMaterial({ color: 0x991b1b, roughness: 0.76 }));
  const apronMat2 = trackMat(new THREE.MeshStandardMaterial({ color: 0x115e59, roughness: 0.76 }));
  const shoeMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.78 }));
  const steelMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xd1d5db, roughness: 0.32, metalness: 0.78 })
  );
  const darkWoodMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x5c3a21, roughness: 0.72 }));

  const createCookMesh = (
    name: string,
    opts: {
      skinMat: THREE.Material;
      shirtMat: THREE.Material;
      pantsMat: THREE.Material;
      apronMat: THREE.Material;
      toolKind: 'LADLE' | 'KNIFE';
      scaleY: number;
    }
  ): Omit<CookRig, 'segments' | 'totalDuration' | 'elapsed' | 'currentYaw'> => {
    const root = new THREE.Group();
    root.name = name;

    const bodyRoot = new THREE.Group();
    bodyRoot.scale.set(1, opts.scaleY, 1);
    root.add(bodyRoot);

    const buildLeg = (offsetX: number): { hip: THREE.Group; knee: THREE.Group } => {
      const hip = new THREE.Group();
      hip.position.set(offsetX, 0.82, 0);

      const thigh = new THREE.Mesh(thighGeo, opts.pantsMat);
      thigh.position.set(0, -0.19, 0);
      hip.add(thigh);

      const knee = new THREE.Group();
      knee.position.set(0, -0.38, 0);
      hip.add(knee);

      const shin = new THREE.Mesh(shinGeo, opts.pantsMat);
      shin.position.set(0, -0.18, 0);
      knee.add(shin);

      const shoe = new THREE.Mesh(shoeGeo, shoeMat);
      shoe.position.set(0, -0.4, 0.04);
      knee.add(shoe);

      bodyRoot.add(hip);
      return { hip, knee };
    };

    const leftLeg = buildLeg(0.092);
    const rightLeg = buildLeg(-0.092);

    const hipMesh = new THREE.Mesh(hipGeo, opts.pantsMat);
    hipMesh.position.set(0, 0.84, 0);
    bodyRoot.add(hipMesh);

    const torsoGroup = new THREE.Group();
    torsoGroup.position.set(0, 0.9, 0);
    bodyRoot.add(torsoGroup);

    const torsoMesh = new THREE.Mesh(torsoGeo, opts.shirtMat);
    torsoMesh.position.set(0, 0.22, 0);
    torsoGroup.add(torsoMesh);

    // Front warung cooking apron + straps
    const apronFront = new THREE.Mesh(apronFrontGeo, opts.apronMat);
    apronFront.position.set(0, 0.14, 0.108);
    torsoGroup.add(apronFront);

    const apronNeck = new THREE.Mesh(apronNeckGeo, opts.apronMat);
    apronNeck.position.set(0, 0.41, 0);
    torsoGroup.add(apronNeck);

    const apronTie = new THREE.Mesh(apronTieGeo, opts.apronMat);
    apronTie.position.set(0, 0.06, 0);
    torsoGroup.add(apronTie);

    // Neck & head + kitchen cap/bandana facing +Z
    const neckMesh = new THREE.Mesh(neckGeo, opts.skinMat);
    neckMesh.position.set(0, 0.48, 0);
    torsoGroup.add(neckMesh);

    const headGroup = new THREE.Group();
    headGroup.position.set(0, 0.62, 0.01);
    torsoGroup.add(headGroup);

    const headMesh = new THREE.Mesh(headGeo, opts.skinMat);
    headGroup.add(headMesh);

    const hairBack = new THREE.Mesh(hairBackGeo, hairMat);
    hairBack.position.set(0, 0.015, -0.024);
    headGroup.add(hairBack);

    const capBand = new THREE.Mesh(capBandGeo, opts.apronMat);
    capBand.position.set(0, 0.075, -0.005);
    headGroup.add(capBand);

    const capTop = new THREE.Mesh(capTopGeo, opts.apronMat);
    capTop.position.set(0, 0.125, -0.01);
    headGroup.add(capTop);

    const capBrim = new THREE.Mesh(capBrimGeo, opts.apronMat);
    capBrim.position.set(0, 0.055, 0.13);
    headGroup.add(capBrim);

    const leftEye = new THREE.Mesh(eyeGeo, hairMat);
    leftEye.position.set(0.044, 0.014, 0.116);
    headGroup.add(leftEye);

    const rightEye = new THREE.Mesh(eyeGeo, hairMat);
    rightEye.position.set(-0.044, 0.014, 0.116);
    headGroup.add(rightEye);

    const buildArm = (offsetX: number): { shoulder: THREE.Group; elbow: THREE.Group; hand: THREE.Mesh } => {
      const shoulder = new THREE.Group();
      shoulder.position.set(offsetX, 0.4, 0);

      const upperArm = new THREE.Mesh(upperArmGeo, opts.shirtMat);
      upperArm.position.set(0, -0.13, 0);
      shoulder.add(upperArm);

      const elbow = new THREE.Group();
      elbow.position.set(0, -0.26, 0);
      shoulder.add(elbow);

      const forearm = new THREE.Mesh(forearmGeo, opts.skinMat);
      forearm.position.set(0, -0.12, 0);
      elbow.add(forearm);

      const hand = new THREE.Mesh(handGeo, opts.skinMat);
      hand.position.set(0, -0.25, 0);
      elbow.add(hand);

      torsoGroup.add(shoulder);
      return { shoulder, elbow, hand };
    };

    const leftArm = buildArm(0.225);
    const rightArm = buildArm(-0.225);

    // Cooking utensil in right hand (pointing forward along +Z when forearm bends forward)
    if (opts.toolKind === 'LADLE') {
      const ladleHandle = new THREE.Mesh(ladleHandleGeo, steelMat);
      ladleHandle.rotation.x = Math.PI / 2;
      ladleHandle.position.set(0, -0.25, 0.15);
      rightArm.elbow.add(ladleHandle);

      const ladleBowl = new THREE.Mesh(ladleBowlGeo, steelMat);
      ladleBowl.position.set(0, -0.25, 0.31);
      rightArm.elbow.add(ladleBowl);
    } else {
      const handle = new THREE.Mesh(knifeHandleGeo, darkWoodMat);
      handle.position.set(0, -0.25, 0.04);
      rightArm.elbow.add(handle);

      const blade = new THREE.Mesh(knifeBladeGeo, steelMat);
      blade.position.set(0, -0.25, 0.16);
      rightArm.elbow.add(blade);
    }

    container.add(root);
    return {
      root,
      bodyRoot,
      torsoGroup,
      headGroup,
      leftHip: leftLeg.hip,
      rightHip: rightLeg.hip,
      leftKnee: leftLeg.knee,
      rightKnee: rightLeg.knee,
      leftShoulder: leftArm.shoulder,
      rightShoulder: rightArm.shoulder,
      leftElbow: leftArm.elbow,
      rightElbow: rightArm.elbow,
    };
  };

  // Cook 1 (East kitchen lane): Stove stew pot -> Side Etalase -> Front Etalase -> loop
  const cook1Route = buildCookingSegments([
    { x: 38.3, z: -4.58, yaw: Math.PI, action: 'STIR_POT', actionDuration: 4.2, walkDurationToNext: 2.0 },
    { x: 38.88, z: -2.55, yaw: Math.PI / 2, action: 'SERVE_ETALASE', actionDuration: 3.8, walkDurationToNext: 1.8 },
    { x: 38.45, z: -0.78, yaw: 0, action: 'SERVE_ETALASE', actionDuration: 3.2, walkDurationToNext: 2.8 },
  ]);
  const cook1Mesh = createCookMesh('BetuahKitchenCook1', {
    skinMat: skinMat1,
    shirtMat: shirtMat1,
    pantsMat: pantsMat1,
    apronMat: apronMat1,
    toolKind: 'LADLE',
    scaleY: 1.0,
  });
  const cook1: CookRig = {
    ...cook1Mesh,
    segments: cook1Route.segments,
    totalDuration: cook1Route.totalDuration,
    elapsed: 0,
    currentYaw: Math.PI,
  };

  // Cook 2 (West kitchen lane): West cutting board -> North rice warmer & pot -> Front Etalase -> loop
  const cook2Route = buildCookingSegments([
    { x: 36.18, z: -1.8, yaw: -Math.PI / 2, action: 'CHOP_PREP', actionDuration: 4.0, walkDurationToNext: 2.2 },
    { x: 36.55, z: -4.58, yaw: Math.PI, action: 'CHECK_RICE', actionDuration: 3.6, walkDurationToNext: 2.4 },
    { x: 36.85, z: -0.78, yaw: 0, action: 'SERVE_ETALASE', actionDuration: 3.4, walkDurationToNext: 1.6 },
  ]);
  const cook2Mesh = createCookMesh('BetuahKitchenCook2', {
    skinMat: skinMat2,
    shirtMat: shirtMat2,
    pantsMat: pantsMat2,
    apronMat: apronMat2,
    toolKind: 'KNIFE',
    scaleY: 0.96,
  });
  const cook2: CookRig = {
    ...cook2Mesh,
    segments: cook2Route.segments,
    totalDuration: cook2Route.totalDuration,
    elapsed: 5.2,
    currentYaw: -Math.PI / 2,
  };

  // Subtle rising cooking steam puffs above the two large stove pots
  const steamGeo = trackGeo(new THREE.SphereGeometry(0.08, 8, 6));
  const steamPuffs: SteamPuff[] = [];
  for (const [potIdx, [px, pz]] of [
    [35.65, -5.5],
    [38.15, -5.5],
  ].entries()) {
    for (let s = 0; s < 3; s++) {
      const mat = trackMat(
        new THREE.MeshBasicMaterial({
          color: 0xf8fafc,
          transparent: true,
          opacity: 0.25,
          depthWrite: false,
        })
      );
      const puff = new THREE.Mesh(steamGeo, mat);
      puff.position.set(px, 1.32, pz);
      container.add(puff);
      steamPuffs.push({
        mesh: puff,
        mat,
        baseX: px,
        baseY: 1.32,
        baseZ: pz,
        phase: potIdx * 0.45 + s * 0.33,
      });
    }
  }

  const resetLimbPose = (cook: CookRig): void => {
    cook.torsoGroup.rotation.set(0, 0, 0);
    cook.headGroup.rotation.set(0, 0, 0);
    cook.leftHip.rotation.set(0, 0, 0);
    cook.rightHip.rotation.set(0, 0, 0);
    cook.leftKnee.rotation.set(0, 0, 0);
    cook.rightKnee.rotation.set(0, 0, 0);
    cook.leftShoulder.rotation.set(0, 0, 0);
    cook.rightShoulder.rotation.set(0, 0, 0);
    cook.leftElbow.rotation.set(0, 0, 0);
    cook.rightElbow.rotation.set(0, 0, 0);
    cook.bodyRoot.position.y = 0;
  };

  const applyCookState = (cook: CookRig, dtSec: number): void => {
    const loopT = ((cook.elapsed % cook.totalDuration) + cook.totalDuration) % cook.totalDuration;
    let cursor = 0;
    let activeSeg = cook.segments[0];
    let localT = 0;

    for (const seg of cook.segments) {
      if (loopT < cursor + seg.duration) {
        activeSeg = seg;
        localT = loopT - cursor;
        break;
      }
      cursor += seg.duration;
    }

    resetLimbPose(cook);
    const turnAlpha = Math.min(1, dtSec * 8);

    if (activeSeg.kind === 'WALK') {
      const u = Math.max(0, Math.min(1, localT / activeSeg.duration));
      // Smooth ease-in-out stride
      const smoothU = u * u * (3 - 2 * u);
      cook.root.position.set(
        activeSeg.fromX + (activeSeg.toX - activeSeg.fromX) * smoothU,
        0,
        activeSeg.fromZ + (activeSeg.toZ - activeSeg.fromZ) * smoothU
      );
      const dx = activeSeg.toX - activeSeg.fromX;
      const dz = activeSeg.toZ - activeSeg.fromZ;
      const targetYaw = Math.atan2(dx, dz);
      cook.currentYaw = dtSec > 0 ? lerpAngle(cook.currentYaw, targetYaw, turnAlpha) : targetYaw;
      cook.root.rotation.y = cook.currentYaw;

      const stride = Math.sin(localT * 6.8);
      cook.leftHip.rotation.x = stride * 0.44;
      cook.rightHip.rotation.x = -stride * 0.44;
      cook.leftKnee.rotation.x = Math.max(0, -stride) * 0.35;
      cook.rightKnee.rotation.x = Math.max(0, stride) * 0.35;
      cook.leftShoulder.rotation.x = -stride * 0.32;
      cook.rightShoulder.rotation.x = stride * 0.28;
      cook.rightElbow.rotation.x = -0.35;
      cook.torsoGroup.rotation.x = 0.06;
      cook.bodyRoot.position.y = Math.abs(Math.sin(localT * 6.8)) * 0.025;
      return;
    }

    cook.root.position.set(activeSeg.x, 0, activeSeg.z);
    cook.currentYaw = dtSec > 0 ? lerpAngle(cook.currentYaw, activeSeg.yaw, turnAlpha) : activeSeg.yaw;
    cook.root.rotation.y = cook.currentYaw;

    if (activeSeg.action === 'STIR_POT') {
      const stir = localT * 5.2;
      cook.torsoGroup.rotation.x = 0.14;
      cook.torsoGroup.rotation.y = Math.sin(stir) * 0.06;
      cook.headGroup.rotation.x = 0.16;
      cook.rightShoulder.rotation.x = -0.78 + Math.sin(stir) * 0.12;
      cook.rightShoulder.rotation.z = Math.cos(stir) * 0.14;
      cook.rightElbow.rotation.x = -0.65 + Math.cos(stir) * 0.12;
      cook.leftShoulder.rotation.x = -0.45;
      cook.leftElbow.rotation.x = -0.55;
    } else if (activeSeg.action === 'CHOP_PREP') {
      const chop = localT * 9.5;
      cook.torsoGroup.rotation.x = 0.12;
      cook.headGroup.rotation.x = 0.22;
      cook.rightShoulder.rotation.x = -0.7;
      cook.rightElbow.rotation.x = -0.68 + Math.sin(chop) * 0.26;
      cook.leftShoulder.rotation.x = -0.64;
      cook.leftElbow.rotation.x = -0.72;
    } else if (activeSeg.action === 'CHECK_RICE') {
      const scoop = localT * 4.2;
      cook.torsoGroup.rotation.x = 0.1;
      cook.headGroup.rotation.x = 0.14;
      cook.rightShoulder.rotation.x = -0.68 + Math.sin(scoop) * 0.16;
      cook.rightElbow.rotation.x = -0.62 + Math.cos(scoop) * 0.18;
      cook.leftShoulder.rotation.x = -0.58 + Math.sin(scoop * 0.5) * 0.1;
      cook.leftElbow.rotation.x = -0.66;
    } else {
      // SERVE_ETALASE: ladling & arranging food trays along the open counter
      const serve = localT * 4.5;
      cook.torsoGroup.rotation.x = 0.12;
      cook.torsoGroup.rotation.y = Math.sin(serve * 0.6) * 0.14;
      cook.headGroup.rotation.x = 0.18;
      cook.rightShoulder.rotation.x = -0.66 + Math.sin(serve) * 0.18;
      cook.rightElbow.rotation.x = -0.6 + Math.cos(serve) * 0.15;
      cook.leftShoulder.rotation.x = -0.42;
      cook.leftElbow.rotation.x = -0.52;
    }
  };

  let simClock = 0;
  const updateSteam = (): void => {
    for (const puff of steamPuffs) {
      const cycle = (simClock * 0.55 + puff.phase) % 1;
      puff.mesh.position.set(
        puff.baseX + Math.sin(simClock * 2.1 + puff.phase * 6) * 0.05,
        puff.baseY + cycle * 0.55,
        puff.baseZ + Math.cos(simClock * 1.7 + puff.phase * 6) * 0.04
      );
      const scale = 0.7 + cycle * 1.1;
      puff.mesh.scale.setScalar(scale);
      puff.mat.opacity = Math.sin(cycle * Math.PI) * 0.28;
    }
  };

  // Initialize starting poses cleanly at t = 0
  applyCookState(cook1, 0);
  applyCookState(cook2, 0);
  updateSteam();
  parent.add(container);

  return {
    group: container,
    update: (dtSec: number) => {
      const safeDt = Math.min(Math.max(dtSec, 0), 0.75);
      simClock += safeDt;
      cook1.elapsed = (cook1.elapsed + safeDt) % cook1.totalDuration;
      cook2.elapsed = (cook2.elapsed + safeDt) % cook2.totalDuration;
      applyCookState(cook1, safeDt);
      applyCookState(cook2, safeDt);
      updateSteam();
    },
    dispose: () => {
      parent.remove(container);
      for (const geo of geometries) geo.dispose();
      for (const mat of materials) mat.dispose();
    },
  };
}
