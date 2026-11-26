import * as THREE from 'three';
import {
  DESK_TOP_Y,
  MONITOR_LOCAL_POS,
  MONITOR_SCREEN_HEIGHT,
  MONITOR_SCREEN_WIDTH,
  MONITOR_TILT_X,
} from './labLayout';

/**
 * Generates an authentic, crisp ACER vector wordmark texture using custom geometric
 * rounded letterforms (a-c-e-r) matching the manufacturer logo on the lower bezel.
 */
export function createAcerWordmarkTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;

  let ctx: CanvasRenderingContext2D | null = null;
  try {
    ctx = canvas.getContext('2d');
  } catch {
    ctx = null;
  }

  if (ctx) {
    ctx.clearRect(0, 0, 512, 128);

    // Subtle satin-black bezel backing with fine metallic specular highlight
    ctx.fillStyle = '#14161b';
    ctx.fillRect(0, 0, 512, 128);

    // Draw custom geometric Acer wordmark ("acer") in brushed silver-white
    const strokeGrad = ctx.createLinearGradient(0, 26, 0, 102);
    strokeGrad.addColorStop(0, '#f1f5f9');
    strokeGrad.addColorStop(0.55, '#cbd5e1');
    strokeGrad.addColorStop(1, '#94a3b8');

    ctx.strokeStyle = strokeGrad;
    ctx.fillStyle = strokeGrad;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.lineWidth = 14.5;

    // Slight forward slant characteristic of the Acer wordmark
    ctx.save();
    ctx.transform(1, 0, -0.16, 1, 56, 0);

    // 1) Letter 'a' (wide rounded bowl + open top sweep)
    ctx.beginPath();
    ctx.moveTo(20, 42);
    ctx.lineTo(66, 42);
    ctx.quadraticCurveTo(84, 42, 84, 58);
    ctx.lineTo(84, 92);
    ctx.lineTo(28, 92);
    ctx.quadraticCurveTo(14, 92, 14, 79);
    ctx.quadraticCurveTo(14, 66, 30, 66);
    ctx.lineTo(84, 66);
    ctx.stroke();

    // 2) Letter 'c' (wide rounded C)
    ctx.beginPath();
    ctx.moveTo(180, 42);
    ctx.lineTo(132, 42);
    ctx.quadraticCurveTo(112, 42, 112, 67);
    ctx.quadraticCurveTo(112, 92, 132, 92);
    ctx.lineTo(180, 92);
    ctx.stroke();

    // 3) Letter 'e' (rounded top loop + horizontal crossbar + open bottom tail)
    ctx.beginPath();
    ctx.moveTo(206, 68);
    ctx.lineTo(272, 68);
    ctx.quadraticCurveTo(274, 42, 244, 42);
    ctx.lineTo(228, 42);
    ctx.quadraticCurveTo(204, 42, 204, 67);
    ctx.quadraticCurveTo(204, 92, 228, 92);
    ctx.lineTo(270, 92);
    ctx.stroke();

    // 4) Letter 'r' (vertical stem + curved upper shoulder)
    ctx.beginPath();
    ctx.moveTo(302, 92);
    ctx.lineTo(302, 54);
    ctx.quadraticCurveTo(302, 42, 324, 42);
    ctx.lineTo(362, 42);
    ctx.stroke();

    ctx.restore();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tex;
}

export interface AcerMonitorSharedResources {
  housingMat: THREE.MeshStandardMaterial;
  bezelGlossMat: THREE.MeshStandardMaterial;
  rearMat: THREE.MeshStandardMaterial;
  standMat: THREE.MeshStandardMaterial;
  acerLogoMat: THREE.MeshStandardMaterial;
  powerBtnCoreMat: THREE.MeshStandardMaterial;
  ovalBaseGeo: THREE.CylinderGeometry;
  baseInnerRingGeo: THREE.TorusGeometry;
  neckGeo: THREE.CylinderGeometry;
  rearBodyGeo: THREE.BoxGeometry;
  vesaBulgeGeo: THREE.BoxGeometry;
  ventStripGeo: THREE.BoxGeometry;
  bezelTopGeo: THREE.BoxGeometry;
  bezelBottomGeo: THREE.BoxGeometry;
  bezelChinLipGeo: THREE.BoxGeometry;
  bezelSideGeo: THREE.BoxGeometry;
  logoPlaneGeo: THREE.PlaneGeometry;
  screenGeo: THREE.PlaneGeometry;
  powerRingGeo: THREE.RingGeometry;
  powerCoreGeo: THREE.CircleGeometry;
  monitorHitGeo: THREE.BoxGeometry;
  powerBtnHitGeo: THREE.BoxGeometry;
  dispose: () => void;
}

export function createAcerMonitorResources(): AcerMonitorSharedResources {
  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];
  const acerLogoTex = createAcerWordmarkTexture();

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    materials.push(m);
    return m;
  };

  const housingMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x15181e, roughness: 0.36, metalness: 0.08 })
  );
  const bezelGlossMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x14161b, roughness: 0.28, metalness: 0.1 })
  );
  const rearMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x111317, roughness: 0.56, metalness: 0.08 })
  );
  const standMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x181a20, roughness: 0.34, metalness: 0.12 })
  );
  const acerLogoMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: acerLogoTex,
      roughness: 0.3,
      metalness: 0.25,
      polygonOffset: true,
      polygonOffsetFactor: -1,
    })
  );
  const powerBtnCoreMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x101216, roughness: 0.3, metalness: 0.2 })
  );

  // Reference-matched oval base + inner contour + tapered neck + stepped rear housing + bezel
  const ovalBaseGeo = trackGeo(new THREE.CylinderGeometry(0.115, 0.132, 0.015, 28));
  const baseInnerRingGeo = trackGeo(new THREE.TorusGeometry(0.088, 0.0025, 8, 28));
  const neckGeo = trackGeo(new THREE.CylinderGeometry(0.026, 0.032, 0.195, 18));

  const rearBodyGeo = trackGeo(new THREE.BoxGeometry(0.548, 0.338, 0.018));
  const vesaBulgeGeo = trackGeo(new THREE.BoxGeometry(0.30, 0.195, 0.026));
  const ventStripGeo = trackGeo(new THREE.BoxGeometry(0.24, 0.007, 0.006));

  const bezelTopGeo = trackGeo(new THREE.BoxGeometry(0.548, 0.018, 0.014));
  const bezelBottomGeo = trackGeo(new THREE.BoxGeometry(0.548, 0.032, 0.014));
  const bezelChinLipGeo = trackGeo(new THREE.BoxGeometry(0.46, 0.006, 0.01));
  const bezelSideGeo = trackGeo(new THREE.BoxGeometry(0.018, 0.288, 0.014));

  const logoPlaneGeo = trackGeo(new THREE.PlaneGeometry(0.088, 0.022));
  const screenGeo = trackGeo(new THREE.PlaneGeometry(MONITOR_SCREEN_WIDTH, MONITOR_SCREEN_HEIGHT));
  const powerRingGeo = trackGeo(new THREE.RingGeometry(0.0056, 0.009, 24));
  const powerCoreGeo = trackGeo(new THREE.CircleGeometry(0.0056, 20));

  const monitorHitGeo = trackGeo(new THREE.BoxGeometry(0.56, 0.355, 0.08));
  const powerBtnHitGeo = trackGeo(new THREE.BoxGeometry(0.032, 0.032, 0.03));

  return {
    housingMat,
    bezelGlossMat,
    rearMat,
    standMat,
    acerLogoMat,
    powerBtnCoreMat,
    ovalBaseGeo,
    baseInnerRingGeo,
    neckGeo,
    rearBodyGeo,
    vesaBulgeGeo,
    ventStripGeo,
    bezelTopGeo,
    bezelBottomGeo,
    bezelChinLipGeo,
    bezelSideGeo,
    logoPlaneGeo,
    screenGeo,
    powerRingGeo,
    powerCoreGeo,
    monitorHitGeo,
    powerBtnHitGeo,
    dispose: () => {
      acerLogoTex.dispose();
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
    },
  };
}

export interface AcerMonitorInstance {
  monitorGroup: THREE.Group;
  screenMesh: THREE.Mesh;
  screenFocusAnchor: THREE.Object3D;
  bezelLogoMesh: THREE.Mesh;
  monitorLedMat: THREE.MeshStandardMaterial;
  screenMat: THREE.MeshBasicMaterial;
  monitorHitMesh: THREE.Mesh;
  bezelPowerHitMesh: THREE.Mesh;
  dispose: () => void;
}

export function buildAcerMonitorInstance(
  res: AcerMonitorSharedResources,
  screenTexture: THREE.Texture
): AcerMonitorInstance {
  const monitorGroup = new THREE.Group();
  monitorGroup.name = 'AcerMonitor';
  monitorGroup.position.set(MONITOR_LOCAL_POS.x, DESK_TOP_Y, MONITOR_LOCAL_POS.z);

  // 1. Oval Acer Stand Base with recessed contour groove
  const ovalBase = new THREE.Mesh(res.ovalBaseGeo, res.standMat);
  ovalBase.name = 'AcerMonitorBase';
  ovalBase.scale.set(1.24, 1, 0.86);
  ovalBase.position.set(0, 0.0075, 0.012);
  ovalBase.castShadow = true;
  ovalBase.receiveShadow = true;
  monitorGroup.add(ovalBase);

  const innerRing = new THREE.Mesh(res.baseInnerRingGeo, res.rearMat);
  innerRing.rotation.x = Math.PI / 2;
  innerRing.scale.set(1.22, 0.84, 1);
  innerRing.position.set(0, 0.0155, 0.012);
  monitorGroup.add(innerRing);

  // 2. Tapered Stand Neck
  const standNeck = new THREE.Mesh(res.neckGeo, res.standMat);
  standNeck.name = 'AcerMonitorStandNeck';
  standNeck.scale.set(1.15, 1, 0.72);
  standNeck.position.set(0, 0.11, -0.024);
  standNeck.castShadow = true;
  monitorGroup.add(standNeck);

  // 3. Display Panel Assembly (tilted upward toward operator)
  const panelAssembly = new THREE.Group();
  panelAssembly.position.set(0, MONITOR_LOCAL_POS.y - DESK_TOP_Y, 0);
  panelAssembly.rotation.x = MONITOR_TILT_X;

  // Rear VESA housing & vents
  const rearHousing = new THREE.Mesh(res.rearBodyGeo, res.rearMat);
  rearHousing.name = 'AcerMonitorRearHousing';
  rearHousing.position.set(0, -0.006, -0.009);
  rearHousing.castShadow = true;
  panelAssembly.add(rearHousing);

  const vesaBulge = new THREE.Mesh(res.vesaBulgeGeo, res.rearMat);
  vesaBulge.position.set(0, -0.01, -0.025);
  vesaBulge.castShadow = true;
  panelAssembly.add(vesaBulge);

  for (let v = 0; v < 3; v += 1) {
    const vent = new THREE.Mesh(res.ventStripGeo, res.housingMat);
    vent.position.set(0, 0.058 - v * 0.014, -0.038);
    panelAssembly.add(vent);
  }

  // Sculpted 4-Part Front Bezel + Curved Chin Lip
  const bezelGroup = new THREE.Group();
  bezelGroup.name = 'AcerMonitorBezel';

  const bezelTop = new THREE.Mesh(res.bezelTopGeo, res.bezelGlossMat);
  bezelTop.position.set(0, MONITOR_SCREEN_HEIGHT / 2 + 0.009, 0.006);
  bezelGroup.add(bezelTop);

  const bezelBottom = new THREE.Mesh(res.bezelBottomGeo, res.bezelGlossMat);
  bezelBottom.position.set(0, -(MONITOR_SCREEN_HEIGHT / 2 + 0.016), 0.006);
  bezelGroup.add(bezelBottom);

  const bezelChinLip = new THREE.Mesh(res.bezelChinLipGeo, res.housingMat);
  bezelChinLip.position.set(0, -(MONITOR_SCREEN_HEIGHT / 2 + 0.034), 0.005);
  bezelGroup.add(bezelChinLip);

  const bezelLeft = new THREE.Mesh(res.bezelSideGeo, res.bezelGlossMat);
  bezelLeft.position.set(-(MONITOR_SCREEN_WIDTH / 2 + 0.009), 0, 0.006);
  bezelGroup.add(bezelLeft);

  const bezelRight = new THREE.Mesh(res.bezelSideGeo, res.bezelGlossMat);
  bezelRight.position.set(MONITOR_SCREEN_WIDTH / 2 + 0.009, 0, 0.006);
  bezelGroup.add(bezelRight);

  // Physical Printed/Embossed ACER Wordmark centered on lower bezel
  const bezelLogoMesh = new THREE.Mesh(res.logoPlaneGeo, res.acerLogoMat);
  bezelLogoMesh.name = 'AcerBezelLogo';
  bezelLogoMesh.position.set(0, -(MONITOR_SCREEN_HEIGHT / 2 + 0.0155), 0.0132);
  bezelLogoMesh.userData = { brand: 'ACER' };
  bezelGroup.add(bezelLogoMesh);

  // Bottom-Right Glowing Circular Power Button & Ring (reference-accurate)
  const monitorLedMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    emissive: 0xf59e0b,
    emissiveIntensity: 0.72,
    roughness: 0.3,
  });
  const powerCore = new THREE.Mesh(res.powerCoreGeo, res.powerBtnCoreMat);
  powerCore.position.set(
    MONITOR_SCREEN_WIDTH / 2 - 0.02,
    -(MONITOR_SCREEN_HEIGHT / 2 + 0.016),
    0.0133
  );
  bezelGroup.add(powerCore);

  const powerRing = new THREE.Mesh(res.powerRingGeo, monitorLedMat);
  powerRing.position.set(
    MONITOR_SCREEN_WIDTH / 2 - 0.02,
    -(MONITOR_SCREEN_HEIGHT / 2 + 0.016),
    0.0135
  );
  bezelGroup.add(powerRing);

  const bezelPowerHitMesh = new THREE.Mesh(
    res.powerBtnHitGeo,
    new THREE.MeshBasicMaterial({ visible: false })
  );
  bezelPowerHitMesh.position.set(
    MONITOR_SCREEN_WIDTH / 2 - 0.02,
    -(MONITOR_SCREEN_HEIGHT / 2 + 0.016),
    0.015
  );
  bezelGroup.add(bezelPowerHitMesh);

  panelAssembly.add(bezelGroup);

  // Separate Monitor LCD Screen Glass Surface
  const screenMat = new THREE.MeshBasicMaterial({ map: screenTexture });
  const screenMesh = new THREE.Mesh(res.screenGeo, screenMat);
  screenMesh.name = 'AcerMonitorScreen';
  screenMesh.position.set(0, 0, 0.001);
  panelAssembly.add(screenMesh);

  const screenFocusAnchor = new THREE.Object3D();
  screenFocusAnchor.position.set(0, 0, 0.003);
  panelAssembly.add(screenFocusAnchor);

  const monitorHitMesh = new THREE.Mesh(
    res.monitorHitGeo,
    new THREE.MeshBasicMaterial({ visible: false })
  );
  panelAssembly.add(monitorHitMesh);

  monitorGroup.add(panelAssembly);

  return {
    monitorGroup,
    screenMesh,
    screenFocusAnchor,
    bezelLogoMesh,
    monitorLedMat,
    screenMat,
    monitorHitMesh,
    bezelPowerHitMesh,
    dispose: () => {
      monitorLedMat.dispose();
      screenMat.dispose();
      (monitorHitMesh.material as THREE.Material).dispose();
      (bezelPowerHitMesh.material as THREE.Material).dispose();
    },
  };
}
