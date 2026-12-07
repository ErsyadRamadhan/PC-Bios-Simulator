import * as THREE from 'three';
import { BETUAH_BOUNDS, BETUAH_L1_HEIGHT, BETUAH_ORIGIN } from './betuahLayout';
import { createContactShadowTexture } from './GraphicsEnvironment';
import {
  createOpenSourceMotorcycleManager,
  type OpenSourceBikeVariant,
} from './OpenSourceMotorcycleLoader';
import {
  batchStaticMeshes,
  expandMultiMaterialMeshes,
  freezeStaticTransforms,
  type ExpandMultiMaterialResult,
  type StaticBatchResult,
} from './scenePerfUtils';

export interface BetuahParkingHandle {
  group: THREE.Group;
  assetsReady: Promise<void>;
  dispose: () => void;
}

type MotorcycleArchetype = 'MATIC' | 'MAXI' | 'SPORT_BEBEK';

interface MotorcyclePlacement {
  x: number;
  y: number;
  z: number;
  rotY: number;
  steerAngle: number;
  archetype: MotorcycleArchetype;
  bodyHex: number;
  plateCode: string;
  helmet?: {
    placement: 'SEAT' | 'HANDLEBAR';
    colorHex: number;
    hasOjolJacket?: boolean;
  };
}

function safeMakeCanvas(
  width: number,
  height: number
): { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D } | null {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  let ctx: CanvasRenderingContext2D | null = null;
  try {
    ctx = canvas.getContext('2d');
  } catch {
    ctx = null;
  }
  if (!ctx) return null;
  return { canvas, ctx };
}

function toTex(
  canvas: HTMLCanvasElement,
  repeatX = 1,
  repeatY = 1,
  clamp = true
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = clamp ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping;
  tex.wrapT = clamp ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping;
  if (!clamp) {
    tex.repeat.set(repeatX, repeatY);
  }
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

export function buildBetuahMotorcycleParking(
  parent: THREE.Object3D,
  options: { embeddedInMainWorld?: boolean } = {}
): BetuahParkingHandle {
  const embeddedRoadOffsetY = options.embeddedInMainWorld ? 0.06 : 0;
  const root = new THREE.Group();
  root.name = 'BetuahL1MotorcycleParking';

  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];
  const textures: THREE.Texture[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(geo: T): T => {
    geometries.push(geo);
    return geo;
  };
  const trackMat = <T extends THREE.Material>(mat: T): T => {
    materials.push(mat);
    return mat;
  };
  const trackTex = <T extends THREE.Texture | null>(tex: T): T => {
    if (tex) textures.push(tex);
    return tex;
  };
  const addBox = (
    target: THREE.Object3D,
    w: number,
    h: number,
    d: number,
    x: number,
    y: number,
    z: number,
    mat: THREE.Material
  ): THREE.Mesh => {
    const mesh = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w, h, d)), mat);
    mesh.position.set(x, y, z);
    target.add(mesh);
    return mesh;
  };

  // =========================================================================
  // 1. PROCEDURAL TEXTURES (BANDUNG PLATES, BLUE P SIGN, CURB, POLY CANOPY)
  // =========================================================================
  const plateCodes = [
    'D 4821 JKL',
    'D 6190 ABG',
    'D 3045 UDN',
    'D 5512 YTR',
    'D 2984 KLM',
    'D 6730 ZXC',
    'D 4119 FGH',
    'D 5208 BVN',
  ];
  const plateMats = plateCodes.map((code, idx) => {
    let map: THREE.CanvasTexture | null = null;
    const c = safeMakeCanvas(128, 64);
    if (c) {
      const { canvas, ctx } = c;
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(0, 0, 128, 64);
      ctx.strokeStyle = '#f8fafc';
      ctx.lineWidth = 3;
      ctx.strokeRect(3, 3, 122, 58);
      ctx.fillStyle = '#ffffff';
      ctx.textAlign = 'center';
      ctx.font = 'bold 21px monospace';
      ctx.fillText(code, 64, 34);
      ctx.font = 'bold 11px monospace';
      ctx.fillText(`0${(idx % 9) + 1} . 28`, 64, 53);
      map = trackTex(toTex(canvas, 1, 1, true));
    }
    return trackMat(
      new THREE.MeshStandardMaterial({
        color: map ? 0xffffff : 0x0f172a,
        map: map ?? undefined,
        roughness: 0.42,
        metalness: 0.25,
      })
    );
  });

  // Indonesian Blue Parking Sign Texture
  let signTex: THREE.CanvasTexture | null = null;
  const sc = safeMakeCanvas(256, 320);
  if (sc) {
    const { canvas, ctx } = sc;
    ctx.fillStyle = '#1d4ed8';
    ctx.fillRect(0, 0, 256, 320);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 10;
    ctx.strokeRect(8, 8, 240, 304);
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.font = 'bold 124px "Segoe UI", Arial, sans-serif';
    ctx.fillText('P', 128, 138);
    ctx.font = 'bold 28px "Segoe UI", Arial, sans-serif';
    ctx.fillText('PARKIR MOTOR', 128, 198);
    ctx.fillStyle = '#facc15';
    ctx.font = 'bold 22px Arial, sans-serif';
    ctx.fillText('RM BETUAH', 128, 232);
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(16, 252, 224, 46);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 18px Arial, sans-serif';
    ctx.fillText('KUNCI GANDA', 128, 282);
    signTex = trackTex(toTex(canvas, 1, 1, true));
  }

  // Alternating Black-and-White Curb (Kanstin) Texture
  let curbTex: THREE.CanvasTexture | null = null;
  const cc = safeMakeCanvas(512, 64);
  if (cc) {
    const { canvas, ctx } = cc;
    for (let i = 0; i < 8; i++) {
      ctx.fillStyle = i % 2 === 0 ? '#e5e7eb' : '#1e293b';
      ctx.fillRect(i * 64, 0, 64, 64);
    }
    ctx.fillStyle = 'rgba(71, 56, 40, 0.14)';
    ctx.fillRect(0, 44, 512, 20);
    curbTex = trackTex(toTex(canvas, 6, 1, false));
  }

  // =========================================================================
  // 2. SHARED MATERIALS & SCULPTED MOTORCYCLE GEOMETRIES
  // =========================================================================
  const tireMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.88 }));
  const darkMetalMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x262a30, roughness: 0.56, metalness: 0.58 })
  );
  const chromeMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xd4d4d8, roughness: 0.28, metalness: 0.82 })
  );
  const seatLeatherMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x1f2124, roughness: 0.72, metalness: 0.04 })
  );
  const headlightMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xf8fafc,
      emissive: 0xfef9c3,
      emissiveIntensity: 0.25,
      roughness: 0.14,
      metalness: 0.15,
    })
  );
  const tailLightMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xdc2626,
      emissive: 0x991b1b,
      emissiveIntensity: 0.3,
      roughness: 0.22,
    })
  );
  const amberSignalMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.25 })
  );
  const visorMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x0f172a,
      roughness: 0.12,
      metalness: 0.2,
      transparent: true,
      opacity: 0.82,
    })
  );
  const springShockMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.36, metalness: 0.35 })
  );
  const ojolGreenMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.42, metalness: 0.12 })
  );
  const whiteLineMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xf1f5f9,
      roughness: 0.85,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    })
  );
  const orangeConeMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xea580c, roughness: 0.48 })
  );
  const reflectorWhiteMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.35 })
  );

  // Wheel & motorcycle component geometries
  const stdTireGeo = trackGeo(new THREE.TorusGeometry(0.2, 0.062, 10, 18));
  const maxiTireGeo = trackGeo(new THREE.TorusGeometry(0.215, 0.072, 10, 18));
  const rimHubGeo = trackGeo(new THREE.CylinderGeometry(0.06, 0.06, 0.09, 10));
  const rimSpokeGeo = trackGeo(new THREE.BoxGeometry(0.02, 0.28, 0.025));
  const rotorDiscGeo = trackGeo(new THREE.CylinderGeometry(0.11, 0.11, 0.012, 14));
  const forkTubeGeo = trackGeo(new THREE.CylinderGeometry(0.018, 0.02, 0.56, 8));
  const handleBarGeo = trackGeo(new THREE.CylinderGeometry(0.014, 0.014, 0.64, 10));
  const gripGeo = trackGeo(new THREE.CylinderGeometry(0.02, 0.02, 0.12, 8));
  const mirrorStalkGeo = trackGeo(new THREE.CylinderGeometry(0.007, 0.007, 0.16, 6));
  const mirrorHeadGeo = trackGeo(new THREE.BoxGeometry(0.1, 0.06, 0.02));
  const exhaustBodyGeo = trackGeo(new THREE.CylinderGeometry(0.044, 0.052, 0.54, 10));
  const shockCoilGeo = trackGeo(new THREE.CylinderGeometry(0.026, 0.026, 0.24, 8));
  const kickstandGeo = trackGeo(new THREE.CylinderGeometry(0.01, 0.014, 0.3, 6));
  const plateGeo = trackGeo(new THREE.BoxGeometry(0.22, 0.1, 0.012));
  const helmetShellGeo = trackGeo(
    new THREE.SphereGeometry(0.132, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.68)
  );
  const helmetVisorGeo = trackGeo(
    new THREE.CylinderGeometry(0.135, 0.135, 0.078, 12, 1, true, -Math.PI * 0.35, Math.PI * 0.7)
  );

  const bodyMatCache = new Map<number, THREE.MeshStandardMaterial>();
  const getBodyMat = (hex: number): THREE.MeshStandardMaterial => {
    const existing = bodyMatCache.get(hex);
    if (existing) return existing;
    const mat = trackMat(
      new THREE.MeshStandardMaterial({ color: hex, roughness: 0.28, metalness: 0.38 })
    );
    bodyMatCache.set(hex, mat);
    return mat;
  };

  const addWheelAssembly = (
    target: THREE.Object3D,
    isMaxi: boolean,
    withBrakeRotor: boolean,
    y: number,
    z: number
  ): void => {
    const wheel = new THREE.Group();
    wheel.position.set(0, y, z);

    const tire = new THREE.Mesh(isMaxi ? maxiTireGeo : stdTireGeo, tireMat);
    tire.rotation.y = Math.PI / 2;
    wheel.add(tire);

    const hub = new THREE.Mesh(rimHubGeo, darkMetalMat);
    hub.rotation.z = Math.PI / 2;
    wheel.add(hub);

    for (let s = 0; s < 3; s++) {
      const spoke = new THREE.Mesh(rimSpokeGeo, darkMetalMat);
      spoke.rotation.x = (s * Math.PI) / 3;
      wheel.add(spoke);
    }

    if (withBrakeRotor) {
      const rotor = new THREE.Mesh(rotorDiscGeo, chromeMat);
      rotor.rotation.z = Math.PI / 2;
      rotor.position.x = 0.048;
      wheel.add(rotor);
    }
    target.add(wheel);
  };

  const buildHelmetMesh = (hex: number): THREE.Group => {
    const hg = new THREE.Group();
    const shell = new THREE.Mesh(helmetShellGeo, getBodyMat(hex));
    hg.add(shell);
    const visor = new THREE.Mesh(helmetVisorGeo, visorMat);
    visor.position.set(0, 0.028, 0.004);
    hg.add(visor);
    return hg;
  };

  // =========================================================================
  // 3. SCULPTED MOTORCYCLE BUILDER (OPEN-SOURCE GLBS + FALLBACKS, Y = 0)
  // =========================================================================
  const motorcycleManager = createOpenSourceMotorcycleManager();
  const contactShadowTex = trackTex(createContactShadowTexture());
  const contactShadowMat = contactShadowTex
    ? trackMat(
        new THREE.MeshBasicMaterial({
          map: contactShadowTex,
          transparent: true,
          opacity: 0.62,
          depthWrite: false,
          polygonOffset: true,
          polygonOffsetFactor: -1,
        })
      )
    : null;
  const contactShadowGeo = trackGeo(new THREE.PlaneGeometry(1.02, 1.92));

  const addMotorcycle = (spec: MotorcyclePlacement, idx: number): void => {
    const bikeRoot = new THREE.Group();
    bikeRoot.name = 'BetuahParkedMotorcycle';
    bikeRoot.position.set(spec.x, spec.y, spec.z);
    bikeRoot.rotation.y = spec.rotY;

    if (contactShadowMat) {
      const shadow = new THREE.Mesh(contactShadowGeo, contactShadowMat);
      shadow.rotation.x = -Math.PI / 2;
      shadow.position.set(-0.04, 0.008, 0);
      bikeRoot.add(shadow);
    }

    const isMaxi = spec.archetype === 'MAXI';
    const isSport = spec.archetype === 'SPORT_BEBEK';
    const axleY = isMaxi ? 0.287 : 0.262;
    const frontZ = isMaxi ? 0.62 : 0.56;
    const rearZ = isMaxi ? -0.58 : -0.54;
    const bodyMat = getBodyMat(spec.bodyHex);
    const plateMat = plateMats[idx % plateMats.length];

    // Lean group tilted slightly left onto deployed kickstand
    const leanGroup = new THREE.Group();
    leanGroup.rotation.z = 0.1;
    bikeRoot.add(leanGroup);

    // Rear wheel & swingarm/CVT + exhaust + shock absorber
    addWheelAssembly(leanGroup, isMaxi, false, axleY, rearZ);
    // Left CVT / chain case
    addBox(leanGroup, 0.11, 0.18, 0.52, -0.1, axleY + 0.03, rearZ + 0.2, darkMetalMat);
    // Rear suspension coil spring(s)
    const shockLeft = new THREE.Mesh(shockCoilGeo, springShockMat);
    shockLeft.rotation.x = 0.24;
    shockLeft.position.set(-0.11, axleY + 0.2, rearZ + 0.08);
    leanGroup.add(shockLeft);
    if (isMaxi) {
      const shockRight = new THREE.Mesh(shockCoilGeo, springShockMat);
      shockRight.rotation.x = 0.24;
      shockRight.position.set(0.11, axleY + 0.2, rearZ + 0.08);
      leanGroup.add(shockRight);
    }

    // Right-side black muffler with brushed chrome heat shield
    const muffler = new THREE.Mesh(exhaustBodyGeo, darkMetalMat);
    muffler.rotation.x = Math.PI / 2 - (isSport ? 0.24 : 0.14);
    muffler.position.set(0.14, axleY + (isSport ? 0.09 : 0.04), rearZ + 0.16);
    leanGroup.add(muffler);
    addBox(leanGroup, 0.018, 0.06, 0.36, 0.185, axleY + (isSport ? 0.09 : 0.04), rearZ + 0.16, chromeMat);

    // Deployed left-side kickstand reaching floor surface cleanly
    const stand = new THREE.Mesh(kickstandGeo, chromeMat);
    stand.position.set(-0.16, 0.13, -0.08);
    stand.rotation.set(0.18, 0, -0.45);
    leanGroup.add(stand);

    // Main underbone / frame / body cowling & rider seat
    if (isSport) {
      // Naked/Sport tank + engine block + stepped sport seat
      addBox(leanGroup, 0.26, 0.22, 0.24, 0, axleY + 0.14, 0.05, darkMetalMat);
      addBox(leanGroup, 0.22, 0.14, 0.2, 0, axleY + 0.15, 0.05, chromeMat);
      const tank = addBox(leanGroup, 0.32, 0.22, 0.42, 0, axleY + 0.46, 0.16, bodyMat);
      tank.rotation.x = -0.16;
      const seat = addBox(leanGroup, 0.27, 0.11, 0.62, 0, axleY + 0.46, -0.32, seatLeatherMat);
      seat.rotation.x = 0.1;
      const tail = addBox(leanGroup, 0.24, 0.14, 0.44, 0, axleY + 0.4, -0.48, bodyMat);
      tail.rotation.x = 0.22;
    } else {
      // Flat floorboard (matic) or center tunnel (maxi) + spacious rear body & seat
      const deckH = isMaxi ? 0.18 : 0.07;
      addBox(leanGroup, isMaxi ? 0.34 : 0.38, deckH, 0.44, 0, axleY - 0.02 + deckH / 2, 0.12, darkMetalMat);
      // Colored rear body fairing
      const rearBodyW = isMaxi ? 0.4 : 0.33;
      addBox(leanGroup, rearBodyW, 0.26, 0.68, 0, axleY + 0.27, -0.32, bodyMat);
      // Contoured black leatherette seat (jok) + passenger chrome grab rail (behel)
      addBox(leanGroup, rearBodyW - 0.05, 0.11, 0.66, 0, axleY + 0.44, -0.26, seatLeatherMat);
      if (isMaxi) {
        addBox(leanGroup, 0.28, 0.08, 0.26, 0, axleY + 0.5, -0.44, seatLeatherMat);
      }
      addBox(leanGroup, rearBodyW - 0.06, 0.024, 0.16, 0, axleY + 0.48, -0.64, chromeMat);
    }

    // Rear mudguard, red tail light, amber winkers & Bandung rear plate
    const rearFender = addBox(leanGroup, 0.14, 0.22, 0.03, 0, axleY + 0.19, rearZ - 0.18, darkMetalMat);
    rearFender.rotation.x = 0.32;
    addBox(leanGroup, 0.18, 0.075, 0.04, 0, axleY + 0.36, rearZ - 0.12, tailLightMat);
    addBox(leanGroup, 0.04, 0.04, 0.03, -0.11, axleY + 0.35, rearZ - 0.12, amberSignalMat);
    addBox(leanGroup, 0.04, 0.04, 0.03, 0.11, axleY + 0.35, rearZ - 0.12, amberSignalMat);
    const rearPlate = new THREE.Mesh(plateGeo, plateMat);
    rearPlate.position.set(0, axleY + 0.21, rearZ - 0.21);
    rearPlate.rotation.x = 0.28;
    leanGroup.add(rearPlate);

    // Front steering assembly (turned slightly for parked realism)
    const steerGroup = new THREE.Group();
    steerGroup.position.set(0, 0, frontZ);
    steerGroup.rotation.y = spec.steerAngle;
    leanGroup.add(steerGroup);

    addWheelAssembly(steerGroup, isMaxi, true, axleY, 0);

    // Front mudguard over tire
    const frontFender = addBox(steerGroup, 0.16, 0.05, 0.34, 0, axleY + 0.22, 0.03, bodyMat);
    frontFender.rotation.x = 0.22;

    // Angled telescopic forks + front body cowl / headlight shield
    const forkGroup = new THREE.Group();
    forkGroup.position.set(0, axleY, 0);
    forkGroup.rotation.x = -0.26;
    steerGroup.add(forkGroup);

    for (const fx of [-0.082, 0.082]) {
      const tube = new THREE.Mesh(forkTubeGeo, chromeMat);
      tube.position.set(fx, 0.28, 0);
      forkGroup.add(tube);
    }

    if (!isSport) {
      // Matic / Maxi front leg-shield fairing, headlight & front plate
      const shieldW = isMaxi ? 0.42 : 0.34;
      addBox(forkGroup, shieldW, 0.52, 0.16, 0, 0.44, 0.03, bodyMat);
      addBox(forkGroup, shieldW * 0.68, 0.12, 0.04, 0, 0.46, 0.11, headlightMat);
      addBox(forkGroup, 0.055, 0.06, 0.04, -shieldW * 0.38, 0.5, 0.1, amberSignalMat);
      addBox(forkGroup, 0.055, 0.06, 0.04, shieldW * 0.38, 0.5, 0.1, amberSignalMat);
      if (isMaxi) {
        const windshield = addBox(forkGroup, 0.34, 0.26, 0.018, 0, 0.78, 0.06, visorMat);
        windshield.rotation.x = -0.18;
      }
      const frontPlate = new THREE.Mesh(plateGeo, plateMat);
      frontPlate.position.set(0, 0.28, 0.12);
      forkGroup.add(frontPlate);
    } else {
      // Sport headlight cowl + front plate
      addBox(forkGroup, 0.22, 0.16, 0.14, 0, 0.56, 0.06, bodyMat);
      addBox(forkGroup, 0.14, 0.1, 0.04, 0, 0.56, 0.13, headlightMat);
      const frontPlate = new THREE.Mesh(plateGeo, plateMat);
      frontPlate.position.set(0, 0.42, 0.11);
      forkGroup.add(frontPlate);
    }

    // Handlebars, rubber grips, speedometer console & dual mirrors (spion)
    const barY = isMaxi ? 0.72 : 0.68;
    const handlebar = new THREE.Mesh(handleBarGeo, isSport ? darkMetalMat : chromeMat);
    handlebar.rotation.z = Math.PI / 2;
    handlebar.position.set(0, barY, -0.02);
    forkGroup.add(handlebar);

    for (const sx of [-1, 1]) {
      const grip = new THREE.Mesh(gripGeo, tireMat);
      grip.rotation.z = Math.PI / 2;
      grip.position.set(sx * 0.28, barY, -0.02);
      forkGroup.add(grip);

      const stalk = new THREE.Mesh(mirrorStalkGeo, darkMetalMat);
      stalk.position.set(sx * 0.24, barY + 0.09, -0.02);
      stalk.rotation.z = -sx * 0.28;
      forkGroup.add(stalk);

      const mirrorHead = new THREE.Mesh(mirrorHeadGeo, darkMetalMat);
      mirrorHead.position.set(sx * 0.28, barY + 0.17, -0.03);
      forkGroup.add(mirrorHead);
    }
    addBox(forkGroup, 0.15, 0.07, 0.09, 0, barY + 0.03, 0.01, darkMetalMat);

    // Optional helmet resting on seat or hanging on mirror
    if (spec.helmet) {
      const h = buildHelmetMesh(spec.helmet.colorHex);
      if (spec.helmet.placement === 'SEAT') {
        h.position.set(0, axleY + 0.53, -0.18);
        h.rotation.y = 0.25;
        leanGroup.add(h);
        if (spec.helmet.hasOjolJacket) {
          addBox(leanGroup, 0.25, 0.04, 0.24, 0, axleY + 0.51, -0.4, ojolGreenMat);
        }
      } else {
        h.position.set(-0.27, barY + 0.11, -0.01);
        h.rotation.z = 0.35;
        forkGroup.add(h);
      }
    }

    const glbVariant: OpenSourceBikeVariant =
      spec.archetype === 'MAXI'
        ? 'MAXI'
        : spec.archetype === 'SPORT_BEBEK'
          ? idx > 5
            ? 'STREET'
            : 'SPORT'
          : spec.bodyHex === 0xfef3c7 || spec.bodyHex === 0xf1f5f9
            ? 'SCOOPY_RETRO'
            : 'MATIC';

    motorcycleManager.registerSlot({
      bikeRoot,
      fallbackGroup: leanGroup,
      variant: glbVariant,
      bodyHex: spec.bodyHex,
      leanZ: 0.088,
      castShadow: false,
    });

    bikesSubGroup.add(bikeRoot);
  };

  const bikesSubGroup = new THREE.Group();
  bikesSubGroup.name = 'BetuahBikesSubGroup';
  root.add(bikesSubGroup);

  // =========================================================================
  // 4. 14 INDONESIAN MOTORCYCLES (CENTER ENTRANCE x in [38.6, 41.4] CLEAR!)
  // =========================================================================
  const placements: MotorcyclePlacement[] = [
    // West Sidewalk Row (y = 0.0) - parked nose-in facing Betuah L1 (-Z)
    {
      x: 34.45,
      y: 0,
      z: 7.62,
      rotY: Math.PI - 0.34,
      steerAngle: 0.3,
      archetype: 'MAXI',
      bodyHex: 0x1e293b,
      plateCode: plateCodes[0],
      helmet: { placement: 'SEAT', colorHex: 0x16a34a, hasOjolJacket: true },
    },
    {
      x: 35.48,
      y: 0,
      z: 7.7,
      rotY: Math.PI - 0.4,
      steerAngle: 0.28,
      archetype: 'MATIC',
      bodyHex: 0xdc2626,
      plateCode: plateCodes[1],
      helmet: { placement: 'HANDLEBAR', colorHex: 0xf8fafc },
    },
    {
      x: 36.5,
      y: 0,
      z: 7.64,
      rotY: Math.PI - 0.36,
      steerAngle: 0.32,
      archetype: 'MATIC',
      bodyHex: 0xf1f5f9,
      plateCode: plateCodes[2],
      helmet: { placement: 'SEAT', colorHex: 0x18181b },
    },
    {
      x: 37.52,
      y: 0,
      z: 7.72,
      rotY: Math.PI - 0.42,
      steerAngle: 0.26,
      archetype: 'SPORT_BEBEK',
      bodyHex: 0x1d4ed8,
      plateCode: plateCodes[3],
    },

    // East Sidewalk Row (y = 0.0) - parked nose-in facing Betuah L1 (-Z)
    {
      x: 42.48,
      y: 0,
      z: 7.68,
      rotY: Math.PI + 0.38,
      steerAngle: 0.28,
      archetype: 'MATIC',
      bodyHex: 0x94a3b8,
      plateCode: plateCodes[4],
      helmet: { placement: 'HANDLEBAR', colorHex: 0xdc2626 },
    },
    {
      x: 43.48,
      y: 0,
      z: 7.62,
      rotY: Math.PI + 0.34,
      steerAngle: 0.34,
      archetype: 'MAXI',
      bodyHex: 0x1e3a8a,
      plateCode: plateCodes[5],
      helmet: { placement: 'SEAT', colorHex: 0x334155 },
    },
    {
      x: 44.48,
      y: 0,
      z: 7.7,
      rotY: Math.PI + 0.4,
      steerAngle: 0.26,
      archetype: 'MATIC',
      bodyHex: 0xfef3c7,
      plateCode: plateCodes[6],
      helmet: { placement: 'SEAT', colorHex: 0x16a34a },
    },
    {
      x: 45.48,
      y: 0,
      z: 7.64,
      rotY: Math.PI + 0.32,
      steerAngle: 0.3,
      archetype: 'MATIC',
      bodyHex: 0x18181b,
      plateCode: plateCodes[7],
    },

    // Street Asphalt Curb Row (y = -0.14) - parked nose-in toward curb & Betuah L1 (-Z)
    {
      x: 34.65,
      y: -0.14,
      z: 10.38,
      rotY: Math.PI - 0.68,
      steerAngle: 0.32,
      archetype: 'MATIC',
      bodyHex: 0x991b1b,
      plateCode: plateCodes[2],
    },
    {
      x: 35.95,
      y: -0.14,
      z: 10.42,
      rotY: Math.PI - 0.72,
      steerAngle: 0.28,
      archetype: 'SPORT_BEBEK',
      bodyHex: 0x27272a,
      plateCode: plateCodes[4],
      helmet: { placement: 'HANDLEBAR', colorHex: 0x475569 },
    },
    {
      x: 37.25,
      y: -0.14,
      z: 10.36,
      rotY: Math.PI - 0.66,
      steerAngle: 0.3,
      archetype: 'MATIC',
      bodyHex: 0x365314,
      plateCode: plateCodes[5],
    },
    {
      x: 42.65,
      y: -0.14,
      z: 10.38,
      rotY: Math.PI + 0.68,
      steerAngle: 0.34,
      archetype: 'MAXI',
      bodyHex: 0xe2e8f0,
      plateCode: plateCodes[1],
      helmet: { placement: 'SEAT', colorHex: 0x1d4ed8 },
    },
    {
      x: 43.95,
      y: -0.14,
      z: 10.42,
      rotY: Math.PI + 0.72,
      steerAngle: 0.28,
      archetype: 'MATIC',
      bodyHex: 0x475569,
      plateCode: plateCodes[6],
    },
    {
      x: 45.25,
      y: -0.14,
      z: 10.36,
      rotY: Math.PI + 0.64,
      steerAngle: 0.32,
      archetype: 'MATIC',
      bodyHex: 0xb91c1c,
      plateCode: plateCodes[0],
    },
  ];

  for (const [idx, spec] of placements.entries()) {
    const adjustedSpec =
      embeddedRoadOffsetY !== 0 && (spec.z > 9.12 || spec.y < -0.05)
        ? { ...spec, y: spec.y + embeddedRoadOffsetY }
        : spec;
    addMotorcycle(adjustedSpec, idx);
  }
  let disposed = false;
  let bikesExpand: ExpandMultiMaterialResult | null = null;
  let bikesBatch: StaticBatchResult | null = null;
  const assetsReady = motorcycleManager.startLoading().then(() => {
    if (disposed) return;
    // Collapse 14 multi-material GLB scooters (~178 -> ~12 draw calls) while preserving named canopy/curb/cone groups
    bikesExpand = expandMultiMaterialMeshes(bikesSubGroup);
    bikesBatch = batchStaticMeshes(bikesSubGroup, {
      includeNamedMeshes: true,
      batchNamePrefix: 'BetuahBikesBatch',
    });
    freezeStaticTransforms(bikesSubGroup);
  });

  // =========================================================================
  // 5. STOREFRONT COLUMNS (FLUSH AT BUILDING / REAR SIDEWALK), CURB, LINES & CONES
  // =========================================================================
  const canopyGroup = new THREE.Group();
  canopyGroup.name = 'BetuahParkingCanopy';
  const colZ = BETUAH_BOUNDS.maxZ + 0.08;
  const colH = BETUAH_L1_HEIGHT;
  const canopySpanW = 10.6;

  const pillarRedMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xc43734, roughness: 0.62 }));
  const pillarYellowMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xe09a1d, roughness: 0.62 }));
  const pillarGreenMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x3b9b35, roughness: 0.62 }));

  // 4 slim ground columns flush at building entrance / rear edge of sidewalk (no protruding translucent canopy)
  for (const rx of [34.86, 38.48, 41.52, 45.14]) {
    if (rx === 41.52 || rx === 38.48) {
      addBox(canopyGroup, 0.082, colH * 0.44, 0.082, rx, colH * 0.22, colZ, pillarGreenMat);
      addBox(canopyGroup, 0.082, colH * 0.14, 0.082, rx, colH * 0.51, colZ, pillarYellowMat);
      addBox(canopyGroup, 0.082, colH * 0.42, 0.082, rx, colH * 0.79, colZ, pillarRedMat);
    } else {
      addBox(canopyGroup, 0.075, colH, 0.075, rx, colH / 2, colZ, darkMetalMat);
    }
  }
  addBox(canopyGroup, canopySpanW, 0.06, 0.06, BETUAH_ORIGIN.x, colH - 0.03, colZ, darkMetalMat);
  root.add(canopyGroup);

  // Black-and-white Indonesian striped curb along z = 9.12
  const curbGroup = new THREE.Group();
  curbGroup.name = 'BetuahParkingCurb';
  const curbMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: curbTex ?? undefined,
      roughness: 0.88,
    })
  );
  addBox(curbGroup, 13.2, 0.165, 0.25, BETUAH_ORIGIN.x, -0.058, 9.12, curbMat);
  root.add(curbGroup);

  // Diagonal white parking lines on sidewalk & asphalt street
  for (const sx of [33.95, 34.96, 35.98, 37.0, 38.02, 41.98, 42.98, 43.98, 44.98, 45.98]) {
    const line = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.06, 1.85)), whiteLineMat);
    line.rotation.x = -Math.PI / 2;
    line.rotation.z = sx < BETUAH_ORIGIN.x ? -0.36 : 0.36;
    line.position.set(sx, 0.008, 7.66);
    root.add(line);
  }
  for (const ax of [34.0, 35.3, 36.6, 37.9, 42.0, 43.3, 44.6, 45.9]) {
    const line = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.06, 1.95)), whiteLineMat);
    line.rotation.x = -Math.PI / 2;
    line.rotation.z = ax < BETUAH_ORIGIN.x ? -0.68 : 0.68;
    line.position.set(ax, -0.132 + embeddedRoadOffsetY, 10.38);
    root.add(line);
  }

  // Blue P Parking Sign Pole near East sidewalk corner
  const signGroup = new THREE.Group();
  signGroup.name = 'BetuahParkingSign';
  signGroup.position.set(45.95, 0, 8.82);
  addBox(signGroup, 0.28, 0.08, 0.28, 0, 0.04, 0, darkMetalMat);
  const pole = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.025, 0.028, 1.95, 10)),
    chromeMat
  );
  pole.position.y = 0.98;
  signGroup.add(pole);
  addBox(signGroup, 0.44, 0.56, 0.025, 0, 1.92, 0, darkMetalMat);
  const signMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: signTex ? 0xffffff : 0x1d4ed8,
      map: signTex ?? undefined,
      roughness: 0.38,
    })
  );
  for (const [sz, ry] of [
    [0.015, 0] as const,
    [-0.015, Math.PI] as const,
  ]) {
    const face = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.42, 0.54)), signMat);
    face.position.set(0, 1.92, sz);
    face.rotation.y = ry;
    signGroup.add(face);
  }
  root.add(signGroup);

  // Two striped orange-white traffic cones flanking center pedestrian entrance (clear of canopy poles at 38.48 / 41.52)
  const coneBaseGeo = trackGeo(new THREE.BoxGeometry(0.32, 0.032, 0.32));
  const coneBodyGeo = trackGeo(new THREE.CylinderGeometry(0.032, 0.13, 0.52, 14));
  const coneBandGeo = trackGeo(new THREE.CylinderGeometry(0.072, 0.095, 0.12, 14));
  for (const cx of [38.8, 41.2]) {
    const cone = new THREE.Group();
    cone.name = 'BetuahParkingCone';
    cone.position.set(cx, 0, 8.78);
    cone.add(new THREE.Mesh(coneBaseGeo, tireMat));
    const body = new THREE.Mesh(coneBodyGeo, orangeConeMat);
    body.position.y = 0.275;
    cone.add(body);
    const band = new THREE.Mesh(coneBandGeo, reflectorWhiteMat);
    band.position.y = 0.31;
    cone.add(band);
    root.add(cone);
  }

  parent.add(root);

  return {
    group: root,
    assetsReady,
    dispose: () => {
      disposed = true;
      parent.remove(root);
      bikesBatch?.dispose();
      bikesExpand?.dispose();
      motorcycleManager.dispose();
      for (const geo of geometries) geo.dispose();
      for (const mat of materials) mat.dispose();
      for (const tex of textures) tex.dispose();
    },
  };
}
