import * as THREE from 'three';

const KIOS_DU_SIGNBOARD_URL = '/textures/unikom/kios_du_signboard.jpg';
const KIOS_DU_WINDOW_DISPLAY_URL = '/textures/unikom/kios_du_window_display.jpg';
const KIOS_DU_YELLOW_FRONT_URL = '/textures/unikom/kios_du_yellow_wall_front.jpg';
const KIOS_DU_YELLOW_SOUTH_URL = '/textures/unikom/kios_du_yellow_wall_south.jpg';
const KIOS_DU_INDOMIE_HYPE_URL = '/textures/unikom/kios_du_indomie_hype.jpg';

export interface KiosDuOptions {
  groundY: number;
}

export interface KiosDuHandle {
  group: THREE.Group;
  dispose: () => void;
}

function makeCanvas(w: number, h: number): { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D } | null {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  return { canvas, ctx };
}

function makeTex(canvas: HTMLCanvasElement, repeatX = 1, repeatY = 1, repeat = false): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  if (repeat) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
  }
  tex.needsUpdate = true;
  return tex;
}

/**
 * 1:1 Photo-faithful "KIOS DU • CLAS MILD PURPLE DUO / BLUETEA DUO" kiosk + alley props
 * immediately South of Warmindo Betuah (Jl. Dipati Ukur West side, world z = -225.2 .. -234.4).
 * Uses crisp generated flat remake textures for the signboard, packed serving-window display,
 * weathered yellow graffiti corrugated walls, and hanging Indomie Hype Abis promo sign.
 */
export function buildKiosDuBuilding(options: KiosDuOptions): KiosDuHandle {
  const SW_Y = options.groundY;
  const group = new THREE.Group();
  group.name = 'KiosDuBuilding';

  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];
  const textures: THREE.Texture[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    materials.push(m);
    return m;
  };
  const trackTex = <T extends THREE.Texture | null>(t: T): T => {
    if (t) textures.push(t);
    return t;
  };

  const addBox = (
    parent: THREE.Object3D,
    w: number,
    h: number,
    d: number,
    x: number,
    y: number,
    z: number,
    mat: THREE.Material,
    castShadow = false
  ): THREE.Mesh => {
    const mesh = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w, h, d)), mat);
    mesh.position.set(x, y, z);
    mesh.castShadow = castShadow;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  };

  const addSignPlane = (
    parent: THREE.Object3D,
    w: number,
    h: number,
    x: number,
    y: number,
    z: number,
    mat: THREE.Material,
    rotY = Math.PI / 2
  ): THREE.Mesh => {
    const mesh = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(w, h)), mat);
    mesh.position.set(x, y, z);
    mesh.rotation.y = rotY;
    parent.add(mesh);
    return mesh;
  };

  const makeFallbackMat = (
    w: number,
    h: number,
    drawFn: (ctx: CanvasRenderingContext2D, w: number, h: number) => void,
    opts?: { roughness?: number; metalness?: number; doubleSide?: boolean }
  ): THREE.MeshStandardMaterial => {
    const res = makeCanvas(w, h);
    let tex: THREE.CanvasTexture | null = null;
    if (res) {
      drawFn(res.ctx, w, h);
      tex = trackTex(makeTex(res.canvas));
    }
    return trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        map: tex ?? undefined,
        roughness: opts?.roughness ?? 0.54,
        metalness: opts?.metalness ?? 0.06,
        side: opts?.doubleSide ? THREE.DoubleSide : THREE.FrontSide,
      })
    );
  };

  // =========================================================================
  // SHARED MATERIALS
  // =========================================================================
  const darkNavyFrameMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x16203a, roughness: 0.52, metalness: 0.35 }));
  const darkSteelMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x20242a, roughness: 0.56, metalness: 0.45 }));
  const silverMetalMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xb6bec6, roughness: 0.36, metalness: 0.6 }));
  const weatheredConcreteMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x868a8e, roughness: 0.92 }));
  const benchLightGreyMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xc2c6c4, roughness: 0.84 }));
  const darkWoodMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x4b3626, roughness: 0.84 }));
  const blueBenchLegMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x3b6ea5, roughness: 0.72 }));
  const yellowCabinBaseMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xc9a030, roughness: 0.72, metalness: 0.18 }));
  const greenRearStripMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x4c8246, roughness: 0.8 }));
  const maroonLedgeMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x6b1d22, roughness: 0.62 }));
  const darkInteriorMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x14161a, roughness: 0.92 }));
  const leafGreenMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x4b7d34, roughness: 0.78 }));
  const rockGreyMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x73716c, roughness: 0.95 }));
  const trashBlackMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x181a1e, roughness: 0.44 }));
  const waterBottleMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xdbeafe,
      roughness: 0.14,
      metalness: 0.1,
      transparent: true,
      opacity: 0.68,
    })
  );
  const bottleCapBlueMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.4 }));
  const warmBulbMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfff8e7,
      emissive: 0xfde68a,
      emissiveIntensity: 1.5,
      roughness: 0.2,
    })
  );

  // Corrugated weathered galvanized zinc roof texture
  const corrugatedRoofMat = (() => {
    const res = makeCanvas(256, 256);
    let tex: THREE.CanvasTexture | null = null;
    if (res) {
      const { canvas, ctx } = res;
      ctx.fillStyle = '#7c7870';
      ctx.fillRect(0, 0, 256, 256);
      for (let x = 0; x < 256; x += 14) {
        ctx.fillStyle = '#9a968e';
        ctx.fillRect(x, 0, 6, 256);
        ctx.fillStyle = '#57534c';
        ctx.fillRect(x + 6, 0, 4, 256);
      }
      ctx.fillStyle = 'rgba(110, 62, 34, 0.28)';
      ctx.fillRect(0, 180, 256, 76);
      tex = trackTex(makeTex(canvas, 3, 2, true));
    }
    return trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        map: tex ?? undefined,
        roughness: 0.78,
        metalness: 0.28,
      })
    );
  })();

  // 5 Custom Remake Image Materials (with crisp procedural fallbacks replaced by /textures/unikom/kios_du_*.jpg at runtime)
  const signboardMat = makeFallbackMat(
    640,
    224,
    (ctx, w, h) => {
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(0, 0, w * 0.8, h);
      ctx.fillStyle = '#e2e8f0';
      ctx.fillRect(w * 0.8, 0, w * 0.2, h);
      ctx.strokeStyle = '#a855f7';
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.arc(140, 118, 56, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = '#38bdf8';
      ctx.beginPath();
      ctx.arc(365, 118, 56, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.textAlign = 'center';
      ctx.font = '900 30px Arial, sans-serif';
      ctx.fillText('CLAS MILD', 140, 120);
      ctx.fillText('CLAS MILD', 365, 120);
      ctx.fillStyle = '#c084fc';
      ctx.font = '800 18px Arial, sans-serif';
      ctx.fillText('PURPLE DUO', 140, 188);
      ctx.fillStyle = '#7dd3fc';
      ctx.fillText('BLUETEA DUO', 365, 188);
      ctx.fillStyle = '#1d4ed8';
      ctx.font = '900 32px Arial, sans-serif';
      ctx.fillText('KIOS', w * 0.9, 102);
      ctx.font = '900 44px Arial, sans-serif';
      ctx.fillText('DU', w * 0.9, 152);
    },
    { roughness: 0.42 }
  );

  const windowDisplayMat = makeFallbackMat(
    512,
    256,
    (ctx, w, h) => {
      ctx.fillStyle = '#15171c';
      ctx.fillRect(0, 0, w, h);
      const cols = ['#dc2626', '#eab308', '#d97706', '#991b1b', '#f59e0b'];
      for (let i = 0; i < 10; i += 1) {
        ctx.fillStyle = cols[i % cols.length];
        ctx.fillRect(14 + i * 26, 12, 20, h - 36);
      }
      ctx.fillStyle = '#cbd5e1';
      ctx.fillRect(w * 0.58, 34, w * 0.36, h - 48);
      ctx.fillStyle = '#334155';
      ctx.fillRect(w * 0.6, 46, w * 0.32, h - 72);
    },
    { roughness: 0.48 }
  );

  const yellowWallFrontMat = makeFallbackMat(
    512,
    256,
    (ctx, w, h) => {
      ctx.fillStyle = '#c7a02e';
      ctx.fillRect(0, 0, w, h);
      for (let x = 0; x < w; x += 22) {
        ctx.fillStyle = 'rgba(0,0,0,0.12)';
        ctx.fillRect(x, 0, 8, h);
      }
      ctx.fillStyle = '#1e1f22';
      ctx.font = '900 96px Arial, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('AKSB', w / 2, h * 0.58);
    },
    { roughness: 0.72, metalness: 0.2 }
  );

  const yellowWallSouthMat = makeFallbackMat(
    256,
    256,
    (ctx, w, h) => {
      ctx.fillStyle = '#c7a02e';
      ctx.fillRect(0, 0, w, h);
      for (let x = 0; x < w; x += 18) {
        ctx.fillStyle = 'rgba(0,0,0,0.12)';
        ctx.fillRect(x, 0, 6, h);
      }
      ctx.strokeStyle = '#1b1d21';
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.moveTo(40, 90);
      ctx.bezierCurveTo(100, 30, 180, 150, 210, 190);
      ctx.stroke();
    },
    { roughness: 0.72, metalness: 0.2 }
  );

  const indomieHypeMat = makeFallbackMat(
    256,
    320,
    (ctx, w, h) => {
      ctx.fillStyle = '#ea580c';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#18181b';
      ctx.fillRect(14, 72, w - 28, h - 88);
      ctx.fillStyle = '#ffffff';
      ctx.textAlign = 'center';
      ctx.font = '900 26px Arial, sans-serif';
      ctx.fillText('ADA MENU VIRAL', w / 2, 46);
      ctx.fillStyle = '#facc15';
      ctx.font = '900 38px Arial, sans-serif';
      ctx.fillText('Indomie', w / 2, 128);
      ctx.fillStyle = '#ffffff';
      ctx.font = '900 30px Arial, sans-serif';
      ctx.fillText('HYPE ABIS', w / 2, 172);
    },
    { roughness: 0.44, doubleSide: true }
  );

  // =========================================================================
  // SUB-GROUP 1: OVERHANGING CORRUGATED ROOF & CLAS MILD "KIOS DU" SIGNBOARD
  // =========================================================================
  const roofSignGroup = new THREE.Group();
  roofSignGroup.name = 'KiosDuSignboardAndRoof';
  group.add(roofSignGroup);

  const CZ = -228.2;
  // Sloped overhanging corrugated galvanized zinc roof (x = -51.8 .. -47.6, z = -225.8 .. -230.8)
  const mainRoof = addBox(roofSignGroup, 4.25, 0.08, 5.05, -49.72, SW_Y + 2.78, CZ, corrugatedRoofMat, true);
  mainRoof.rotation.z = -0.1;
  // Timber fascia & edge rafters under front roof lip
  addBox(roofSignGroup, 0.08, 0.1, 5.05, -47.62, SW_Y + 2.57, CZ, darkSteelMat);
  for (const rz of [-226.1, -228.2, -230.3]) {
    const purlin = addBox(roofSignGroup, 4.1, 0.07, 0.06, -49.7, SW_Y + 2.71, rz, darkWoodMat);
    purlin.rotation.z = -0.1;
  }

  // Main horizontal "CLAS MILD PURPLE DUO / BLUETEA DUO • KIOS DU" signboard perched above roof front eave
  addBox(roofSignGroup, 0.18, 1.44, 4.74, -48.42, SW_Y + 3.48, CZ, darkNavyFrameMat, true);
  addSignPlane(roofSignGroup, 4.66, 1.36, -48.32, SW_Y + 3.48, CZ, signboardMat);
  // Steel mounting legs anchoring signboard to roof frame
  for (const sz of [-226.4, -230.0]) {
    addBox(roofSignGroup, 0.07, 0.35, 0.07, -48.45, SW_Y + 2.72, sz, darkSteelMat);
  }

  // =========================================================================
  // SUB-GROUP 2: KIOSK CABIN, REMAKE WINDOW DISPLAY, GRAFFITI WALLS & SIDE DOOR
  // =========================================================================
  const cabinGroup = new THREE.Group();
  cabinGroup.name = 'KiosDuCabinAndWindowDisplay';
  group.add(cabinGroup);

  // Raised weathered concrete plinth pad under kiosk & bench (Photo 4!)
  addBox(cabinGroup, 4.0, 0.12, 4.8, -49.6, SW_Y + 0.06, CZ, weatheredConcreteMat);

  // Compact yellow corrugated kiosk cabin shell (x = -51.4 .. -48.8, z = -226.4 .. -230.0, h = 2.65m)
  addBox(cabinGroup, 2.6, 1.06, 3.6, -50.1, SW_Y + 0.65, CZ, yellowCabinBaseMat, true);
  // Upper rear & side frame around recessed front serving window
  addBox(cabinGroup, 0.22, 1.56, 3.6, -51.28, SW_Y + 1.94, CZ, yellowCabinBaseMat);
  addBox(cabinGroup, 2.6, 1.56, 0.28, -50.1, SW_Y + 1.94, -226.54, yellowCabinBaseMat);
  addBox(cabinGroup, 2.6, 1.56, 0.28, -50.1, SW_Y + 1.94, -229.86, yellowCabinBaseMat);
  addBox(cabinGroup, 2.6, 0.28, 3.6, -50.1, SW_Y + 2.58, CZ, yellowCabinBaseMat);
  // Narrow weathered green rear timber strip on South-West corner (Photo 5!)
  addBox(cabinGroup, 0.32, 2.58, 0.06, -51.24, SW_Y + 1.4, -226.37, greenRearStripMat);

  // Front lower yellow corrugated wall with "AKSB" spray graffiti (Remake Texture #3!)
  addSignPlane(cabinGroup, 3.56, 1.04, -48.785, SW_Y + 0.65, CZ, yellowWallFrontMat);
  // South yellow corrugated wall with looping black street graffiti (Remake Texture #4!)
  addSignPlane(cabinGroup, 2.26, 2.54, -49.94, SW_Y + 1.4, -226.385, yellowWallSouthMat, 0);

  // Recessed front serving window mapped with crisp Remake Texture #2 (all hanging sachets + glass vitrine + snacks + bulb!)
  addBox(cabinGroup, 0.08, 1.38, 3.04, -49.14, SW_Y + 1.82, CZ, darkInteriorMat);
  addSignPlane(cabinGroup, 3.0, 1.34, -49.08, SW_Y + 1.82, CZ, windowDisplayMat);
  // Warm dangling bulb glow point right at top-center of window recess
  const bulb = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.055, 8, 8)), warmBulbMat);
  bulb.position.set(-48.86, SW_Y + 2.34, CZ - 0.15);
  cabinGroup.add(bulb);

  // 3D propped-open hinged wooden/zinc window shutter flap above serving opening (Photo 2 & 4!)
  const windowFlap = addBox(cabinGroup, 0.72, 0.05, 3.1, -48.46, SW_Y + 2.48, CZ, corrugatedRoofMat, true);
  windowFlap.rotation.z = -0.06;
  addBox(cabinGroup, 0.04, 0.06, 3.12, -48.1, SW_Y + 2.46, CZ, darkSteelMat);

  // 3D dark-maroon padded counter serving ledge + 4 translucent mineral water bottles + clear candy jar (Photo 2 & 3!)
  addBox(cabinGroup, 0.56, 0.08, 3.16, -48.54, SW_Y + 1.15, CZ, maroonLedgeMat, true);
  for (const bz of [-227.62, -227.78, -227.94, -228.1]) {
    const btl = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.034, 0.036, 0.21, 8)), waterBottleMat);
    btl.position.set(-48.46, SW_Y + 1.295, bz);
    const cap = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.016, 0.016, 0.025, 8)), bottleCapBlueMat);
    cap.position.set(-48.46, SW_Y + 1.41, bz);
    cabinGroup.add(btl, cap);
  }
  const candyJar = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.065, 0.062, 0.14, 10)), waterBottleMat);
  candyJar.position.set(-48.46, SW_Y + 1.26, -228.34);
  cabinGroup.add(candyJar);

  // Small 3D grey electric meter box at upper-North front corner (Photo 2 top-right!)
  addBox(cabinGroup, 0.12, 0.26, 0.18, -48.76, SW_Y + 2.38, -229.82, silverMetalMat);

  // North side wall (z = -230.0): open dark side doorway + sloped metal rain hood + Indomie Hype Abis hanging sign (Photo 4!)
  addBox(cabinGroup, 0.85, 2.02, 0.08, -49.6, SW_Y + 1.12, -230.01, darkInteriorMat);
  const doorHood = addBox(cabinGroup, 1.15, 0.05, 0.42, -49.55, SW_Y + 2.18, -230.2, silverMetalMat);
  doorHood.rotation.x = 0.22;
  // Black steel corner sign post & double-sided hanging "ADA MENU VIRAL • Indomie HYPE ABIS" poster
  addBox(cabinGroup, 0.065, 2.95, 0.065, -48.25, SW_Y + 1.48, -230.42, darkSteelMat, true);
  addBox(cabinGroup, 0.62, 0.04, 0.04, -48.55, SW_Y + 2.62, -230.42, darkSteelMat);
  addSignPlane(cabinGroup, 0.56, 0.72, -48.56, SW_Y + 2.24, -230.42, indomieHypeMat, 0);

  // =========================================================================
  // SUB-GROUP 3: WEATHERED L-BENCH, SOUTH VERGE ROCKS/PLANTS & NORTH ALLEY PROPS
  // =========================================================================
  const propsGroup = new THREE.Group();
  propsGroup.name = 'KiosDuBenchAndAlleyProps';
  group.add(propsGroup);

  // Weathered pale-grey wooden L-shaped bench wrapping front-South corner (Photo 2, 4 & 5!)
  // Front bench leg (parallel to front wall, x = -47.92, z = -226.0 .. -227.95)
  addBox(propsGroup, 0.48, 0.07, 1.96, -47.92, SW_Y + 0.48, -226.98, benchLightGreyMat, true);
  for (const lz of [-226.15, -227.0, -227.82]) {
    addBox(propsGroup, 0.07, 0.44, 0.07, -47.76, SW_Y + 0.24, lz, darkWoodMat);
    addBox(propsGroup, 0.07, 0.44, 0.07, -48.08, SW_Y + 0.24, lz, darkWoodMat);
  }
  // South wrap bench leg (parallel to South graffiti wall, x = -48.16 .. -50.56, z = -226.02)
  addBox(propsGroup, 2.4, 0.07, 0.44, -49.36, SW_Y + 0.48, -226.02, benchLightGreyMat, true);
  for (const [lx, isBlue] of [
    [-48.45, false],
    [-49.36, true], // iconic single blue painted center leg (Photo 5!)
    [-50.35, false],
  ] as const) {
    addBox(propsGroup, 0.07, 0.44, 0.07, lx, SW_Y + 0.24, -225.88, isBlue ? blueBenchLegMat : darkWoodMat);
    addBox(propsGroup, 0.07, 0.44, 0.07, lx, SW_Y + 0.24, -226.16, darkWoodMat);
  }

  // South verge beside Heritage House 90 fence: concrete marker ("R.U 2019"), river rocks & broadleaf plants (Photo 2!)
  addBox(propsGroup, 0.22, 0.46, 0.22, -49.85, SW_Y + 0.23, -225.42, weatheredConcreteMat);
  for (const [rx, rz, r] of [
    [-48.45, -225.48, 0.16],
    [-48.82, -225.52, 0.19],
    [-49.2, -225.46, 0.15],
  ] as const) {
    const rock = new THREE.Mesh(trackGeo(new THREE.DodecahedronGeometry(r, 0)), rockGreyMat);
    rock.position.set(rx, SW_Y + r * 0.55, rz);
    rock.scale.set(1.2, 0.65, 1.0);
    propsGroup.add(rock);
  }
  for (const [px, py, pz, r] of [
    [-49.35, 0.34, -225.55, 0.3],
    [-49.68, 0.42, -225.62, 0.34],
    [-49.05, 0.28, -225.6, 0.24],
  ] as const) {
    const leaf = new THREE.Mesh(trackGeo(new THREE.DodecahedronGeometry(r, 1)), leafGreenMat);
    leaf.position.set(px, SW_Y + py, pz);
    leaf.scale.set(0.95, 1.15, 0.95);
    propsGroup.add(leaf);
  }

  // North alley gap toward Warmindo Betuah (z = -230.6 .. -234.1): dark steel table + tied black trash sacks (Photo 4!)
  addBox(propsGroup, 1.35, 0.06, 1.55, -49.1, SW_Y + 0.72, -231.95, darkSteelMat, true);
  for (const [tx, tz] of [
    [-48.52, -231.28],
    [-49.68, -231.28],
    [-48.52, -232.62],
    [-49.68, -232.62],
  ] as const) {
    addBox(propsGroup, 0.055, 0.72, 0.055, tx, SW_Y + 0.36, tz, darkSteelMat);
  }
  const trashBag1 = new THREE.Mesh(trackGeo(new THREE.IcosahedronGeometry(0.32, 1)), trashBlackMat);
  trashBag1.position.set(-48.45, SW_Y + 0.26, -233.55);
  const trashBag2 = new THREE.Mesh(trackGeo(new THREE.IcosahedronGeometry(0.26, 1)), trashBlackMat);
  trashBag2.position.set(-48.85, SW_Y + 0.22, -233.85);
  propsGroup.add(trashBag1, trashBag2);

  // =========================================================================
  // ASYNC RUNTIME TEXTURE BINDING (SAFE IN BROWSER, SKIPPED IN JSDOM)
  // =========================================================================
  let disposed = false;
  const canLoadExternalTextures =
    typeof window !== 'undefined' &&
    typeof document !== 'undefined' &&
    !/jsdom/i.test(navigator.userAgent || '');

  if (canLoadExternalTextures) {
    const loader = new THREE.TextureLoader();
    const bindTexture = (url: string, targetMat: THREE.MeshStandardMaterial) => {
      loader.load(
        url,
        (loadedTex) => {
          if (disposed) {
            loadedTex.dispose();
            return;
          }
          loadedTex.colorSpace = THREE.SRGBColorSpace;
          loadedTex.anisotropy = 8;
          loadedTex.needsUpdate = true;
          trackTex(loadedTex);
          targetMat.map = loadedTex;
          targetMat.needsUpdate = true;
        },
        undefined,
        () => {
          // Keep procedural fallback texture on load failure
        }
      );
    };

    bindTexture(KIOS_DU_SIGNBOARD_URL, signboardMat);
    bindTexture(KIOS_DU_WINDOW_DISPLAY_URL, windowDisplayMat);
    bindTexture(KIOS_DU_YELLOW_FRONT_URL, yellowWallFrontMat);
    bindTexture(KIOS_DU_YELLOW_SOUTH_URL, yellowWallSouthMat);
    bindTexture(KIOS_DU_INDOMIE_HYPE_URL, indomieHypeMat);
  }

  const dispose = () => {
    disposed = true;
    geometries.forEach((g) => g.dispose());
    materials.forEach((m) => m.dispose());
    textures.forEach((t) => t.dispose());
  };

  return { group, dispose };
}
