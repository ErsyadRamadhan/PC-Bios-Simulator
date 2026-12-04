import * as THREE from 'three';
import { COURTYARD_SOUTH_OFFSET, COURTYARD_UPPER_Y } from './labLayout';

export interface LivingWorldHandle {
  group: THREE.Group;
  update: (dtSec: number, timeSec: number, outdoorVisible: boolean) => void;
  dispose: () => void;
}

interface TrafficVehicleEntry {
  root: THREE.Group;
  wheels: THREE.Mesh[];
  speed: number;
  dirZ: 1 | -1;
  minZ: number;
  maxZ: number;
}

interface CampusCatAnim {
  torso: THREE.Mesh;
  tailPivot: THREE.Group;
  head: THREE.Group;
  phase: number;
}

interface SeatedStudentAnim {
  torsoPivot: THREE.Group;
  headPivot: THREE.Group;
  phase: number;
}

/**
 * Builds lightweight animated life in the UNIKOM courtyard:
 * 1) Jl. Dipati Ukur West street traffic (Bandung green Angkot, sedans, hatchback & motorcycles)
 * 2) Pak Satpam standing guard outside Pos Satpam with subtle scan & breathing
 * 3) Relaxed Kucing Kampus curling/napping beside the tree-ring bench
 * 4) 3 UNIKOM students seated naturally on courtyard tree-ring benches
 *
 * Zero per-frame heap allocations; all geometries/materials tracked for deterministic disposal.
 */
export function buildCourtyardLivingWorld(): LivingWorldHandle {
  const S = COURTYARD_SOUTH_OFFSET;
  const group = new THREE.Group();
  group.name = 'CourtyardLivingWorld';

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

  // Shared materials
  const tireMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x181b20, roughness: 0.9 }));
  const rimMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xd1d5db, roughness: 0.35, metalness: 0.6 }));
  const glassMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.22, metalness: 0.35 }));
  const headlightMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xfef9c3, emissive: 0xfef08a, emissiveIntensity: 0.55 })
  );
  const taillightMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xdc2626, emissive: 0xb91c1c, emissiveIntensity: 0.5 })
  );
  const angkotGreenMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x158a55, roughness: 0.36, metalness: 0.2 }));
  const angkotOrangeMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xea580c, roughness: 0.4 }));
  const carWhiteMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.32, metalness: 0.24 }));
  const carSilverMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.3, metalness: 0.45 }));
  const carRedMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xc2410c, roughness: 0.34, metalness: 0.26 }));
  const carBlueMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.34, metalness: 0.26 }));
  const darkMetalMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x262930, roughness: 0.55, metalness: 0.5 }));

  // NPC materials
  const skinMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xdca57c, roughness: 0.72 }));
  const skinLightMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xe6b995, roughness: 0.72 }));
  const hairBlackMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x1a1a1f, roughness: 0.86 }));
  const satpamShirtMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.76 }));
  const satpamNavyMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x102a56, roughness: 0.78 }));
  const satpamGoldMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xeab308, roughness: 0.38, metalness: 0.55 }));
  const unikomJacketMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x0b4ba8, roughness: 0.72 }));
  const hoodieMaroonMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x7f1d1d, roughness: 0.78 }));
  const shirtCreamMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xe7e5e4, roughness: 0.76 }));
  const jeansMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x1e3a5f, roughness: 0.85 }));
  const backpackMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x1f2937, roughness: 0.8 }));
  const shoeMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x171717, roughness: 0.82 }));
  const catOrangeMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.88 }));
  const catCreamMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.88 }));
  const catNoseMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xf472b6, roughness: 0.6 }));

  // =========================================================================
  // 1. ANIMATED WEST STREET TRAFFIC (JL. DIPATI UKUR ON WEST BACKDROP)
  // =========================================================================
  const trafficGroup = new THREE.Group();
  trafficGroup.name = 'WestStreetAnimatedTraffic';
  const streetSurfaceY = COURTYARD_UPPER_Y + 0.02;
  const trafficEntries: TrafficVehicleEntry[] = [];

  const wheelGeo = trackGeo(new THREE.CylinderGeometry(0.3, 0.3, 0.2, 12));
  const rimGeo = trackGeo(new THREE.CylinderGeometry(0.16, 0.16, 0.22, 10));
  const bikeWheelGeo = trackGeo(new THREE.CylinderGeometry(0.24, 0.24, 0.11, 10));

  const addWheelPair = (
    parent: THREE.Group,
    wheels: THREE.Mesh[],
    halfTrack: number,
    zPos: number,
    yPos = 0.3
  ) => {
    for (const wx of [-halfTrack, halfTrack]) {
      const tire = new THREE.Mesh(wheelGeo, tireMat);
      tire.rotation.z = Math.PI / 2;
      tire.position.set(wx, yPos, zPos);
      const rim = new THREE.Mesh(rimGeo, rimMat);
      tire.add(rim);
      parent.add(tire);
      wheels.push(tire);
    }
  };

  const buildBandungAngkot = (x: number, z: number, dirZ: 1 | -1, speed: number) => {
    const v = new THREE.Group();
    v.name = 'WestTrafficAngkot';
    v.position.set(x, streetSurfaceY, z);
    v.rotation.y = dirZ === 1 ? 0 : Math.PI;
    const wheels: THREE.Mesh[] = [];

    const body = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.66, 1.44, 3.6)), angkotGreenMat);
    body.position.set(0, 1.06, -0.1);
    const nose = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.62, 0.72, 0.52)), angkotGreenMat);
    nose.position.set(0, 0.7, 1.88);
    const stripeL = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.05, 0.26, 3.1)), angkotOrangeMat);
    stripeL.position.set(0.84, 0.82, -0.05);
    const stripeR = stripeL.clone();
    stripeR.position.x = -0.84;
    const windshield = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.48, 0.56, 0.08)), glassMat);
    windshield.position.set(0, 1.38, 1.72);
    windshield.rotation.x = -0.24;
    const sideGlass = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.7, 0.52, 2.7)), glassMat);
    sideGlass.position.set(0, 1.42, -0.2);

    for (const lx of [-0.56, 0.56]) {
      const hl = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.24, 0.14, 0.06)), headlightMat);
      hl.position.set(lx, 0.66, 2.15);
      const tl = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.22, 0.16, 0.06)), taillightMat);
      tl.position.set(lx, 0.72, -1.92);
      v.add(hl, tl);
    }

    v.add(body, nose, stripeL, stripeR, windshield, sideGlass);
    addWheelPair(v, wheels, 0.82, 1.25);
    addWheelPair(v, wheels, 0.82, -1.18);
    trafficGroup.add(v);
    trafficEntries.push({ root: v, wheels, speed, dirZ, minZ: 4, maxZ: 98 });
  };

  const buildTrafficCar = (
    name: string,
    x: number,
    z: number,
    dirZ: 1 | -1,
    speed: number,
    bodyMat: THREE.Material
  ) => {
    const v = new THREE.Group();
    v.name = name;
    v.position.set(x, streetSurfaceY, z);
    v.rotation.y = dirZ === 1 ? 0 : Math.PI;
    const wheels: THREE.Mesh[] = [];

    const lower = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.74, 0.66, 4.05)), bodyMat);
    lower.position.set(0, 0.62, 0);
    const cabin = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.52, 0.56, 2.15)), bodyMat);
    cabin.position.set(0, 1.2, -0.18);
    const glass = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.56, 0.44, 1.92)), glassMat);
    glass.position.set(0, 1.2, -0.18);
    const frontGlass = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.42, 0.44, 0.08)), glassMat);
    frontGlass.position.set(0, 1.18, 0.9);
    frontGlass.rotation.x = -0.32;

    for (const lx of [-0.58, 0.58]) {
      const hl = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.26, 0.14, 0.06)), headlightMat);
      hl.position.set(lx, 0.68, 2.04);
      const tl = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.28, 0.14, 0.06)), taillightMat);
      tl.position.set(lx, 0.68, -2.04);
      v.add(hl, tl);
    }

    v.add(lower, cabin, glass, frontGlass);
    addWheelPair(v, wheels, 0.85, 1.25);
    addWheelPair(v, wheels, 0.85, -1.25);
    trafficGroup.add(v);
    trafficEntries.push({ root: v, wheels, speed, dirZ, minZ: 4, maxZ: 98 });
  };

  const buildTrafficMotor = (
    name: string,
    x: number,
    z: number,
    dirZ: 1 | -1,
    speed: number,
    bikeMat: THREE.Material
  ) => {
    const v = new THREE.Group();
    v.name = name;
    v.position.set(x, streetSurfaceY, z);
    v.rotation.y = dirZ === 1 ? 0 : Math.PI;
    const wheels: THREE.Mesh[] = [];

    const frame = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.34, 0.44, 1.48)), bikeMat);
    frame.position.set(0, 0.58, 0);
    const shield = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.42, 0.54, 0.24)), bikeMat);
    shield.position.set(0, 0.82, 0.58);
    const bar = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.68, 0.06, 0.06)), darkMetalMat);
    bar.position.set(0, 1.06, 0.54);
    const hl = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.16, 0.12, 0.06)), headlightMat);
    hl.position.set(0, 0.94, 0.72);
    const tl = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.14, 0.1, 0.06)), taillightMat);
    tl.position.set(0, 0.72, -0.76);

    // Compact stylized rider with helmet
    const riderTorso = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.42, 0.56, 0.26)), darkMetalMat);
    riderTorso.position.set(0, 1.18, -0.08);
    riderTorso.rotation.x = 0.22;
    const helmet = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.16, 10, 8)), carWhiteMat);
    helmet.position.set(0, 1.56, 0.02);

    for (const wz of [0.6, -0.58]) {
      const w = new THREE.Mesh(bikeWheelGeo, tireMat);
      w.rotation.z = Math.PI / 2;
      w.position.set(0, 0.24, wz);
      v.add(w);
      wheels.push(w);
    }

    v.add(frame, shield, bar, hl, tl, riderTorso, helmet);
    trafficGroup.add(v);
    trafficEntries.push({ root: v, wheels, speed, dirZ, minZ: 4, maxZ: 98 });
  };

  // Southbound lane (x = -36.65, dirZ = +1) & Northbound lane (x = -40.35, dirZ = -1)
  buildBandungAngkot(-36.65, 10.0, 1, 5.2);
  buildTrafficCar('WestTrafficSedanWhite', -36.65, 38.0, 1, 5.8, carWhiteMat);
  buildTrafficMotor('WestTrafficMotorEastLane', -35.85, 58.0, 1, 7.1, carBlueMat);

  buildBandungAngkot(-40.35, 62.0, -1, 4.9);
  buildTrafficCar('WestTrafficHatchRed', -40.35, 30.0, -1, 6.2, carRedMat);
  buildTrafficCar('WestTrafficSedanSilver', -40.35, 4.0, -1, 5.6, carSilverMat);
  buildTrafficMotor('WestTrafficMotorWestLane', -41.15, 46.0, -1, 6.8, carRedMat);

  group.add(trafficGroup);

  // =========================================================================
  // 2. NPC: PAK SATPAM GUARDING POS SATPAM
  // =========================================================================
  const satpamNpc = new THREE.Group();
  satpamNpc.name = 'NpcPakSatpam';
  // Stands cleanly beside Pos Satpam East window facing LUAR LAB courtyard & entrance
  satpamNpc.position.set(-12.2, 0.0, 20.8 + S);
  satpamNpc.rotation.y = Math.PI * 0.42;

  // Boots & navy trousers
  for (const lx of [-0.11, 0.11]) {
    const leg = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.075, 0.068, 0.84, 8)), satpamNavyMat);
    leg.position.set(lx, 0.44, 0);
    leg.castShadow = true;
    const shoe = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.13, 0.09, 0.24)), shoeMat);
    shoe.position.set(lx, 0.045, 0.04);
    satpamNpc.add(leg, shoe);
  }

  const satpamUpper = new THREE.Group();
  satpamUpper.position.set(0, 0.86, 0);
  // Crisp white security uniform shirt + belt + golden badge
  const satpamTorso = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.42, 0.56, 0.24)), satpamShirtMat);
  satpamTorso.position.set(0, 0.28, 0);
  satpamTorso.castShadow = true;
  const belt = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.44, 0.07, 0.26)), shoeMat);
  belt.position.set(0, 0.03, 0);
  const buckle = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.08, 0.06, 0.04)), satpamGoldMat);
  buckle.position.set(0, 0.03, 0.13);
  const badge = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.06, 0.07, 0.02)), satpamGoldMat);
  badge.position.set(-0.11, 0.36, 0.125);
  const tie = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.055, 0.34, 0.025)), satpamNavyMat);
  tie.position.set(0, 0.33, 0.125);
  // Arms
  const satpamArmL = new THREE.Group();
  satpamArmL.position.set(-0.26, 0.48, 0);
  const sleeveL = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.06, 0.055, 0.24, 8)), satpamShirtMat);
  sleeveL.position.set(0, -0.11, 0);
  const forearmL = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.048, 0.044, 0.28, 8)), skinMat);
  forearmL.position.set(0, -0.34, 0.02);
  satpamArmL.add(sleeveL, forearmL);

  const satpamArmR = new THREE.Group();
  satpamArmR.position.set(0.26, 0.48, 0);
  const sleeveR = sleeveL.clone();
  const forearmR = forearmL.clone();
  satpamArmR.add(sleeveR, forearmR);

  // Head + peaked security cap
  const satpamHead = new THREE.Group();
  satpamHead.position.set(0, 0.62, 0);
  const neck = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.055, 0.06, 0.09, 8)), skinMat);
  neck.position.set(0, 0.03, 0);
  const headSphere = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.135, 12, 10)), skinMat);
  headSphere.position.set(0, 0.16, 0);
  headSphere.castShadow = true;
  const mustache = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.09, 0.022, 0.02)), hairBlackMat);
  mustache.position.set(0, 0.125, 0.128);
  const capCrown = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.145, 0.135, 0.09, 12)), satpamNavyMat);
  capCrown.position.set(0, 0.27, -0.01);
  const capVisor = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.22, 0.025, 0.14)), shoeMat);
  capVisor.position.set(0, 0.23, 0.11);
  const capEmblem = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.04, 0.04, 0.02)), satpamGoldMat);
  capEmblem.position.set(0, 0.27, 0.135);
  satpamHead.add(neck, headSphere, mustache, capCrown, capVisor, capEmblem);

  satpamUpper.add(satpamTorso, belt, buckle, badge, tie, satpamArmL, satpamArmR, satpamHead);
  satpamNpc.add(satpamUpper);
  group.add(satpamNpc);

  // =========================================================================
  // 3. NPC: KUCING KAMPUS (SLEEPING/RELAXING NEAR WEST TREE BENCH)
  // =========================================================================
  const catAnims: CampusCatAnim[] = [];
  const buildSleepingCat = (
    name: string,
    x: number,
    y: number,
    z: number,
    rotY: number,
    furMat: THREE.Material,
    bellyMat: THREE.Material,
    phase: number
  ) => {
    const cat = new THREE.Group();
    cat.name = name;
    cat.position.set(x, y, z);
    cat.rotation.y = rotY;

    // Curled-up napping cat body
    const torso = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.16, 12, 10)), furMat);
    torso.scale.set(1.35, 0.72, 1.0);
    torso.position.set(0, 0.11, 0);
    torso.castShadow = true;

    const chestPatch = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.11, 10, 8)), bellyMat);
    chestPatch.scale.set(0.9, 0.7, 0.95);
    chestPatch.position.set(0.12, 0.09, 0.04);

    const head = new THREE.Group();
    head.position.set(0.19, 0.14, 0.04);
    const skull = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.095, 10, 8)), furMat);
    const muzzle = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.045, 8, 6)), bellyMat);
    muzzle.position.set(0.075, -0.02, 0);
    const nose = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.014, 6, 6)), catNoseMat);
    nose.position.set(0.11, -0.012, 0);
    const earGeo = trackGeo(new THREE.ConeGeometry(0.034, 0.068, 4));
    const earL = new THREE.Mesh(earGeo, furMat);
    earL.position.set(0.01, 0.088, 0.055);
    earL.rotation.z = -0.18;
    const earR = new THREE.Mesh(earGeo, furMat);
    earR.position.set(0.01, 0.088, -0.055);
    earR.rotation.z = -0.18;
    head.add(skull, muzzle, nose, earL, earR);

    // Paws tucked neatly in front
    for (const pz of [-0.055, 0.055]) {
      const paw = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.036, 8, 6)), bellyMat);
      paw.scale.set(1.3, 0.6, 0.9);
      paw.position.set(0.24, 0.03, pz + 0.03);
      cat.add(paw);
    }

    // Swishing tail pivot
    const tailPivot = new THREE.Group();
    tailPivot.position.set(-0.19, 0.08, 0);
    const tailSeg = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.024, 0.028, 0.24, 8)), furMat);
    tailSeg.rotation.z = Math.PI / 2;
    tailSeg.position.set(-0.1, 0, 0.04);
    tailSeg.rotation.y = 0.45;
    tailPivot.add(tailSeg);

    cat.add(torso, chestPatch, head, tailPivot);
    group.add(cat);
    catAnims.push({ torso, tailPivot, head, phase });
  };

  // Resting neatly on the West tree-ring bench concrete ledge (bench top is at y = 0.48m!)
  buildSleepingCat('NpcKucingKampusBench', -4.22, 0.48, 18.85, 0.65, catOrangeMat, catCreamMat, 0.0);

  // =========================================================================
  // 4. NPC: SEATED UNIKOM STUDENTS ON COURTYARD TREE-RING BENCHES
  // =========================================================================
  const studentAnims: SeatedStudentAnim[] = [];
  const buildSeatedStudent = (
    name: string,
    x: number,
    benchTopY: number,
    z: number,
    rotY: number,
    topMat: THREE.Material,
    faceMat: THREE.Material,
    phase: number
  ) => {
    const st = new THREE.Group();
    st.name = name;
    st.position.set(x, benchTopY, z);
    st.rotation.y = rotY;

    // Seated hips & thighs extending forward (+Z) + calves hanging down
    const hips = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.36, 0.14, 0.3)), jeansMat);
    hips.position.set(0, 0.08, 0.02);
    for (const lx of [-0.1, 0.1]) {
      const thigh = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.13, 0.12, 0.36)), jeansMat);
      thigh.position.set(lx, 0.08, 0.22);
      const calf = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.06, 0.052, 0.42, 8)), jeansMat);
      calf.position.set(lx, -0.14, 0.38);
      const shoe = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.11, 0.08, 0.21)), shoeMat);
      shoe.position.set(lx, -0.38, 0.43);
      st.add(thigh, calf, shoe);
    }

    const torsoPivot = new THREE.Group();
    torsoPivot.position.set(0, 0.15, 0);
    const torso = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.38, 0.5, 0.22)), topMat);
    torso.position.set(0, 0.26, 0);
    torso.castShadow = true;
    const backpack = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.3, 0.38, 0.14)), backpackMat);
    backpack.position.set(0, 0.26, -0.16);

    // Arms resting toward lap / holding phone
    for (const ax of [-0.23, 0.23]) {
      const arm = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.05, 0.044, 0.38, 8)), topMat);
      arm.position.set(ax, 0.26, 0.12);
      arm.rotation.x = -0.68;
      torsoPivot.add(arm);
    }
    const phone = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.08, 0.015, 0.14)), darkMetalMat);
    phone.position.set(0, 0.16, 0.3);
    phone.rotation.x = 0.4;

    const headPivot = new THREE.Group();
    headPivot.position.set(0, 0.56, 0);
    const head = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.125, 10, 8)), faceMat);
    head.position.set(0, 0.12, 0);
    head.castShadow = true;
    const hair = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.132, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.58)), hairBlackMat);
    hair.position.set(0, 0.14, -0.01);
    headPivot.add(head, hair);

    torsoPivot.add(torso, backpack, phone, headPivot);
    st.add(hips, torsoPivot);
    group.add(st);
    studentAnims.push({ torsoPivot, headPivot, phase });
  };

  // Bench edges: tree-bench-east center (4.6, 14.8), tree-bench-center (4.6, 23.2), tree-bench-se-1 (11.4, 45.4+S)
  // Bench height = 0.48m, outer bench edge ~1.0m from center
  buildSeatedStudent('NpcMahasiswa1', 3.65, 0.48, 14.8, -Math.PI / 2, unikomJacketMat, skinMat, 0.0);
  buildSeatedStudent('NpcMahasiswa2', 4.6, 0.48, 24.15, 0, hoodieMaroonMat, skinLightMat, 1.9);
  buildSeatedStudent('NpcMahasiswa3', 10.45, COURTYARD_UPPER_Y + 0.48, 45.4 + S, -Math.PI / 2, shirtCreamMat, skinMat, 3.4);

  const update = (dtSec: number, timeSec: number, outdoorVisible: boolean) => {
    if (!outdoorVisible) return;

    // 1) Advance Jl. Dipati Ukur West street traffic
    const clampedDt = Math.min(0.1, Math.max(0, dtSec));
    for (let i = 0; i < trafficEntries.length; i += 1) {
      const entry = trafficEntries[i];
      let nextZ = entry.root.position.z + entry.dirZ * entry.speed * clampedDt;
      if (entry.dirZ === 1 && nextZ > entry.maxZ) nextZ = entry.minZ;
      else if (entry.dirZ === -1 && nextZ < entry.minZ) nextZ = entry.maxZ;
      entry.root.position.z = nextZ;

      const wheelSpin = entry.speed * clampedDt * 3.1;
      for (let w = 0; w < entry.wheels.length; w += 1) {
        entry.wheels[w].rotation.x += wheelSpin;
      }
    }

    // 2) Pak Satpam gentle idle breathing & scanning courtyard
    satpamUpper.position.y = 0.86 + Math.sin(timeSec * 1.9) * 0.008;
    satpamHead.rotation.y = Math.sin(timeSec * 0.55) * 0.34;
    satpamArmR.rotation.x = Math.sin(timeSec * 1.1) * 0.05;

    // 3) Kucing Kampus rhythmic sleeping breath & gentle tail curl
    for (let i = 0; i < catAnims.length; i += 1) {
      const c = catAnims[i];
      const breath = 1 + Math.sin(timeSec * 2.1 + c.phase) * 0.045;
      c.torso.scale.y = 0.72 * breath;
      c.tailPivot.rotation.y = Math.sin(timeSec * 1.4 + c.phase) * 0.22;
      c.head.rotation.z = Math.sin(timeSec * 0.6 + c.phase) * 0.04;
    }

    // 4) Seated students subtle breathing & casual head movement
    for (let i = 0; i < studentAnims.length; i += 1) {
      const s = studentAnims[i];
      s.torsoPivot.rotation.x = 0.05 + Math.sin(timeSec * 1.5 + s.phase) * 0.02;
      s.headPivot.rotation.x = 0.22 + Math.sin(timeSec * 0.8 + s.phase) * 0.06;
      s.headPivot.rotation.y = Math.sin(timeSec * 0.45 + s.phase) * 0.16;
    }
  };

  const dispose = () => {
    geometries.forEach((g) => g.dispose());
    materials.forEach((m) => m.dispose());
  };

  return { group, update, dispose };
}
