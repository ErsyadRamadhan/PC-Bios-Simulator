import * as THREE from 'three';
import { COURTYARD_UPPER_Y } from './labLayout';

export interface DagoToUnikomStreetHandle {
  staticGroup: THREE.Group;
  dynamicGroup: THREE.Group;
  update: (dtSec: number, timeSec: number, outdoorVisible: boolean) => void;
  dispose: () => void;
}

interface DuTrafficVehicle {
  root: THREE.Group;
  wheels: THREE.Mesh[];
  speed: number;
  dirX: 1 | -1;
  minX: number;
  maxX: number;
}

function makeCanvas(
  w: number,
  h: number
): { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D } | null {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  let ctx: CanvasRenderingContext2D | null = null;
  try {
    ctx = canvas.getContext('2d');
  } catch {
    return null;
  }
  if (!ctx) return null;
  return { canvas, ctx };
}

function toTex(canvas: HTMLCanvasElement): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Real-life Google Maps / Google Earth 3D corridor connecting Kampus Dago UNIKOM
 * (Jl. Ir. H. Juanda No. 160-162, exiting West of Lapang Parkir at x = -25, z = 42..49)
 * along Jl. Ir. H. Juanda (Dago) -> Simpang Dago (McDonald's Simpang Dago, HokBen,
 * Dago Butik Apartment, Pasar Simpang Dago, Lampu Merah) -> Jl. Dipati Ukur
 * (Bank BRI/Mandiri, Indomaret, Kafe, Kuliner Mahasiswa) -> Gedung Baru UNIKOM
 * (16-Story UNIKOM Smart Building + Miracle Wing, Jl. Dipati Ukur No. 112-116).
 */
export function buildDagoToUnikomStreetCorridor(): DagoToUnikomStreetHandle {
  const staticGroup = new THREE.Group();
  staticGroup.name = 'DagoToUnikomStreetCorridor';
  const dynamicGroup = new THREE.Group();
  dynamicGroup.name = 'DagoToUnikomStreetDynamic';

  const Y = COURTYARD_UPPER_Y; // 1.18m flush with Lapang Parkir & WestStreetBackdrop
  const SW_Y = Y + 0.08; // Gentle 8cm raised Bandung pedestrian sidewalk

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
  const trackTex = <T extends THREE.Texture>(t: T): T => {
    textures.push(t);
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
    name?: string
  ): THREE.Mesh => {
    const mesh = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w, h, d)), mat);
    mesh.position.set(x, y, z);
    mesh.receiveShadow = true;
    if (name) mesh.name = name;
    parent.add(mesh);
    return mesh;
  };

  // =========================================================================
  // 1. SHARED ARCHITECTURAL & ROAD MATERIALS
  // =========================================================================
  const asphaltMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x383d44, roughness: 0.84, metalness: 0.05 })
  );
  const sidewalkMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x9aa2ab, roughness: 0.88, metalness: 0.02 })
  );
  const tactileYellowMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xeab308, roughness: 0.72 })
  );
  const curbMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xc2c8cf, roughness: 0.86 })
  );
  const paintWhiteMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.72 })
  );
  const paintYellowMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.68 })
  );
  const unikomBlueMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x0046a8, roughness: 0.36, metalness: 0.16 })
  );
  const unikomLightBlueMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x1d6fe2, roughness: 0.34, metalness: 0.18 })
  );
  const whiteFacadeMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.62, metalness: 0.04 })
  );
  const creamFacadeMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xe6dfd3, roughness: 0.78 })
  );
  const warmGreyMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x7b838e, roughness: 0.82 })
  );
  const darkSlateMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x262b33, roughness: 0.56, metalness: 0.36 })
  );
  const graniteMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.64, metalness: 0.12 })
  );
  const plazaTileMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xdbe4ef, roughness: 0.76, metalness: 0.04 })
  );
  const silverPoleMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x8e98a4, roughness: 0.45, metalness: 0.52 })
  );
  const glassDarkMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x182638, roughness: 0.18, metalness: 0.46 })
  );
  const warmLobbyGlassMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x93c5fd,
      emissive: 0x3b82f6,
      emissiveIntensity: 0.32,
      roughness: 0.2,
      metalness: 0.35,
    })
  );
  const darkRoofMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x33302d, roughness: 0.84 })
  );
  const terracottaRoofMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x9c4529, roughness: 0.8 })
  );
  const woodAccentMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x854d27, roughness: 0.72 })
  );
  const redAccentMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.48 })
  );
  const goldAccentMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.36, metalness: 0.24 })
  );
  const trunkMat = trackMat(new THREE.MeshLambertMaterial({ color: 0x453426 }));
  const soilMat = trackMat(new THREE.MeshLambertMaterial({ color: 0x382c21 }));
  const leafPalette = [
    trackMat(new THREE.MeshLambertMaterial({ color: 0x245225 })),
    trackMat(new THREE.MeshLambertMaterial({ color: 0x2f6c2e })),
    trackMat(new THREE.MeshLambertMaterial({ color: 0x438234 })),
  ];
  const lampGlowMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xfef9c3, emissive: 0xfef08a, emissiveIntensity: 0.85 })
  );

  // Helper to create crisp readable signage materials
  const makeSignMat = (
    bg: string,
    border: string,
    line1: string,
    line2: string,
    c1 = '#ffffff',
    c2 = '#fde047',
    w = 512,
    h = 160,
    emissiveBoost = 0
  ): THREE.MeshStandardMaterial => {
    const c = makeCanvas(w, h);
    let tex: THREE.CanvasTexture | undefined;
    if (c) {
      const { canvas, ctx } = c;
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = border;
      ctx.fillRect(0, 0, w, Math.round(h * 0.12));
      ctx.fillRect(0, Math.round(h * 0.88), w, Math.round(h * 0.12));
      ctx.textAlign = 'center';
      ctx.fillStyle = c1;
      ctx.font = `900 ${Math.round(h * 0.28)}px "Segoe UI", Arial, sans-serif`;
      ctx.fillText(line1, w / 2, Math.round(h * 0.48));
      ctx.fillStyle = c2;
      ctx.font = `bold ${Math.round(h * 0.15)}px "Segoe UI", Arial, sans-serif`;
      ctx.fillText(line2, w / 2, Math.round(h * 0.76));
      tex = trackTex(toTex(canvas));
    }
    return trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        map: tex,
        ...(emissiveBoost > 0 && tex
          ? { emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: emissiveBoost }
          : {}),
        roughness: 0.4,
      })
    );
  };

  // =========================================================================
  // 2. GERBANG UTAMA KAMPUS DAGO UNIKOM (x = -33.2 .. -24.5, z = 42.2 .. 49.0)
  // =========================================================================
  const gateGroup = new THREE.Group();
  gateGroup.name = 'KampusDagoMainGate';

  // Continuous concrete driveway apron bridging Lapang Parkir (-24.5) straight to Jl. Ir. H. Juanda (-33.2)
  addBox(gateGroup, 9.2, 1.32, 7.4, -28.8, Y - 0.65, 45.6, asphaltMat);
  // Concrete flanking sidewalks on North & South edge of driveway
  addBox(gateGroup, 8.6, 1.4, 1.2, -28.8, Y - 0.62, 41.3, sidewalkMat);
  addBox(gateGroup, 8.6, 1.4, 1.2, -28.8, Y - 0.62, 49.9, sidewalkMat);
  // Iconic White & UNIKOM Blue Campus Gate Pillars + Overhead Steel Archway Sign
  for (const gz of [42.0, 49.2]) {
    addBox(gateGroup, 0.95, 4.4, 0.95, -26.2, Y + 2.2, gz, whiteFacadeMat);
    addBox(gateGroup, 1.04, 0.75, 1.04, -26.2, Y + 0.4, gz, unikomBlueMat);
    addBox(gateGroup, 1.04, 0.32, 1.04, -26.2, Y + 4.35, gz, unikomBlueMat);
  }
  addBox(gateGroup, 0.75, 1.05, 8.2, -26.2, Y + 4.55, 45.6, unikomBlueMat);
  const dagoGateSignMat = makeSignMat(
    '#0046a8',
    '#facc15',
    'UNIKOM KAMPUS DAGO',
    'JL. IR. H. JUANDA NO. 160-162 · BANDUNG',
    '#ffffff',
    '#fde047',
    768,
    192,
    0.18
  );
  // Double-sided gate sign facing both Jl. Ir. H. Juanda (-X) and inside Lapang Parkir (+X)
  for (const [ox, ry] of [
    [-26.6, -Math.PI / 2],
    [-25.8, Math.PI / 2],
  ] as const) {
    const face = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(7.2, 1.1)), dagoGateSignMat);
    face.position.set(ox, Y + 4.55, 45.6);
    face.rotation.y = ry;
    gateGroup.add(face);
  }
  // Raised red-and-white security boom arm (open for pedestrians & campus vehicles)
  addBox(gateGroup, 0.42, 1.05, 0.42, -27.4, Y + 0.525, 42.6, unikomBlueMat);
  const boomArm = addBox(gateGroup, 0.1, 3.6, 0.1, -27.4, Y + 2.55, 42.85, redAccentMat);
  boomArm.rotation.x = 0.24;

  staticGroup.add(gateGroup);

  // =========================================================================
  // 3. ROAD NETWORK: JL. IR. H. JUANDA (DAGO) + SIMPANG DAGO + JL. DIPATI UKUR
  // =========================================================================
  const roadGroup = new THREE.Group();
  roadGroup.name = 'BandungRoadNetwork';

  // Ground foundation slab underneath entire road corridor so zero gaps/voids appear
  addBox(roadGroup, 190, 1.4, 156, 18, Y - 0.78, 66, warmGreyMat);

  // 3A. Jl. Ir. H. Juanda (Jl. Dago) — runs North-South at x = -43.8 .. -33.2, z = 0 .. 124
  addBox(roadGroup, 10.6, 0.12, 124.0, -38.5, Y - 0.04, 62.0, asphaltMat, 'JlIrHJuandaAsphalt');
  // Double solid yellow center divider along Jl. Ir. H. Juanda (pauses at Simpang Dago z = 104..116)
  addBox(roadGroup, 0.12, 0.012, 100.0, -38.68, Y + 0.024, 52.0, paintYellowMat);
  addBox(roadGroup, 0.12, 0.012, 100.0, -38.32, Y + 0.024, 52.0, paintYellowMat);
  // Dashed lane lines on East & West carriageways
  for (let lz = 4; lz <= 98; lz += 6.0) {
    addBox(roadGroup, 0.11, 0.012, 2.6, -35.85, Y + 0.024, lz, paintWhiteMat);
    addBox(roadGroup, 0.11, 0.012, 2.6, -41.15, Y + 0.024, lz, paintWhiteMat);
  }
  // Raised Jl. Ir. H. Juanda East & West Sidewalks with yellow tactile blocks
  // East sidewalk split around Kampus Dago driveway (z = 42.0..49.2) & Simpang Dago corner (z = 102..118)
  addBox(roadGroup, 3.2, 0.22, 42.0, -31.6, SW_Y - 0.11, 21.0, sidewalkMat);
  addBox(roadGroup, 3.2, 0.22, 53.0, -31.6, SW_Y - 0.11, 75.7, sidewalkMat);
  addBox(roadGroup, 0.26, 0.015, 51.0, -32.2, SW_Y + 0.008, 75.5, tactileYellowMat);
  // West sidewalk continuous from z = 0 .. 124
  addBox(roadGroup, 3.4, 0.22, 124.0, -45.5, SW_Y - 0.11, 62.0, sidewalkMat);
  addBox(roadGroup, 0.26, 0.015, 118.0, -44.7, SW_Y + 0.008, 62.0, tactileYellowMat);
  // Concrete street curbs
  addBox(roadGroup, 0.22, 0.24, 42.0, -33.2, SW_Y - 0.1, 21.0, curbMat);
  addBox(roadGroup, 0.22, 0.24, 53.0, -33.2, SW_Y - 0.1, 75.7, curbMat);
  addBox(roadGroup, 0.22, 0.24, 124.0, -43.8, SW_Y - 0.1, 62.0, curbMat);

  // 3B. Jl. Dipati Ukur — runs West-East from Simpang Dago (x = -33.2) to Gedung Baru UNIKOM (x = +102), z = 105.4 .. 114.6
  addBox(roadGroup, 136.0, 0.12, 9.2, 34.8, Y - 0.04, 110.0, asphaltMat, 'JlDipatiUkurAsphalt');
  // Dashed white & yellow centerline along Jl. Dipati Ukur
  for (let lx = -26; lx <= 98; lx += 5.5) {
    addBox(roadGroup, 2.6, 0.012, 0.14, lx, Y + 0.024, 110.0, paintYellowMat);
  }
  // North & South raised pedestrian sidewalks along Jl. Dipati Ukur
  addBox(roadGroup, 136.0, 0.22, 3.4, 34.8, SW_Y - 0.11, 103.7, sidewalkMat);
  addBox(roadGroup, 136.0, 0.015, 0.26, 34.8, SW_Y + 0.008, 104.5, tactileYellowMat);
  addBox(roadGroup, 136.0, 0.24, 0.22, 34.8, SW_Y - 0.1, 105.4, curbMat);

  addBox(roadGroup, 146.0, 0.22, 3.4, 29.8, SW_Y - 0.11, 116.3, sidewalkMat);
  addBox(roadGroup, 146.0, 0.015, 0.26, 29.8, SW_Y + 0.008, 115.5, tactileYellowMat);
  addBox(roadGroup, 146.0, 0.24, 0.22, 29.8, SW_Y - 0.1, 114.6, curbMat);

  // 3C. SIMPANG DAGO INTERSECTION: 4-Sided Zebra Crosses, Traffic Lights & Overhead Highway Gantry
  const simpangGroup = new THREE.Group();
  simpangGroup.name = 'SimpangDagoIntersection';

  // Zebra cross North approach (Jl. Ir. H. Juanda z = 101.8..104.2) & South (z = 115.8..118.2)
  for (let xi = 0; xi < 7; xi += 1) {
    const zx = -42.7 + xi * 1.4;
    addBox(simpangGroup, 0.62, 0.014, 2.5, zx, Y + 0.026, 103.2, paintWhiteMat);
    addBox(simpangGroup, 0.62, 0.014, 2.5, zx, Y + 0.026, 116.8, paintWhiteMat);
  }
  // Zebra cross East approach (Jl. Dipati Ukur x = -31.8..-29.4)
  for (let zi = 0; zi < 6; zi += 1) {
    const zz = 106.4 + zi * 1.44;
    addBox(simpangGroup, 2.5, 0.014, 0.62, -30.8, Y + 0.026, zz, paintWhiteMat);
  }
  // Zebra cross directly in front of Gedung Baru UNIKOM (x = 64.5..72.5, z = 105.8..114.2)
  for (let zi = 0; zi < 6; zi += 1) {
    const zz = 106.4 + zi * 1.44;
    addBox(simpangGroup, 3.8, 0.014, 0.62, 68.0, Y + 0.026, zz, paintWhiteMat);
  }

  // Overhead Bandung Green Directional Highway Gantry Sign at Simpang Dago
  addBox(simpangGroup, 0.36, 7.6, 0.36, -44.2, Y + 3.8, 101.0, silverPoleMat);
  addBox(simpangGroup, 0.36, 7.6, 0.36, -32.6, Y + 3.8, 101.0, silverPoleMat);
  addBox(simpangGroup, 12.2, 0.32, 0.32, -38.4, Y + 7.2, 101.0, silverPoleMat);
  const gantrySignMat = makeSignMat(
    '#14532d',
    '#ffffff',
    'SIMPANG DAGO · BANDUNG',
    '↑ DAGO BAWAH / BIP   |   → JL. DIPATI UKUR · UNIKOM',
    '#ffffff',
    '#fef08a',
    1024,
    220,
    0.15
  );
  const gantryBoard = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(9.6, 1.75, 0.14)), gantrySignMat);
  gantryBoard.position.set(-38.4, Y + 6.45, 101.0);
  simpangGroup.add(gantryBoard);

  // Corner Pos Polisi / Dishub Simpang Dago booth at SW corner (-45.8, 117.2)
  addBox(simpangGroup, 2.6, 2.75, 2.4, -46.2, SW_Y + 1.375, 117.6, whiteFacadeMat);
  addBox(simpangGroup, 2.75, 0.35, 2.55, -46.2, SW_Y + 2.75, 117.6, unikomBlueMat);
  addBox(simpangGroup, 2.0, 1.15, 0.1, -46.2, SW_Y + 1.75, 116.36, glassDarkMat);

  // Animated Traffic Lights (Lampu Merah Simpang Dago) mounted in dynamicGroup
  const tlRedMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xdc2626, emissiveIntensity: 1.5 })
  );
  const tlYellowMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0xca8a04, emissiveIntensity: 0.15 })
  );
  const tlGreenMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x22c55e, emissive: 0x16a34a, emissiveIntensity: 0.15 })
  );
  const tlRed2Mat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xdc2626, emissiveIntensity: 0.15 })
  );
  const tlGreen2Mat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x22c55e, emissive: 0x16a34a, emissiveIntensity: 1.5 })
  );

  const addTrafficLightPole = (
    px: number,
    pz: number,
    armDx: number,
    armDz: number,
    isDipatiUkurPhase: boolean
  ) => {
    const p = new THREE.Group();
    p.position.set(px, SW_Y, pz);
    addBox(p, 0.22, 5.8, 0.22, 0, 2.9, 0, darkSlateMat);
    addBox(p, Math.max(0.18, Math.abs(armDx)), 0.16, Math.max(0.18, Math.abs(armDz)), armDx * 0.5, 5.5, armDz * 0.5, darkSlateMat);
    // Lamp housing box
    addBox(p, 0.42, 1.18, 0.34, armDx, 5.15, armDz, darkSlateMat);
    const bulbGeo = trackGeo(new THREE.SphereGeometry(0.11, 8, 8));
    const rBulb = new THREE.Mesh(bulbGeo, isDipatiUkurPhase ? tlRed2Mat : tlRedMat);
    rBulb.position.set(armDx, 5.48, armDz + (armDz === 0 ? -0.17 : 0));
    const yBulb = new THREE.Mesh(bulbGeo, tlYellowMat);
    yBulb.position.set(armDx, 5.15, armDz + (armDz === 0 ? -0.17 : 0));
    const gBulb = new THREE.Mesh(bulbGeo, isDipatiUkurPhase ? tlGreen2Mat : tlGreenMat);
    gBulb.position.set(armDx, 4.82, armDz + (armDz === 0 ? -0.17 : 0));
    p.add(rBulb, yBulb, gBulb);
    dynamicGroup.add(p);
  };
  addTrafficLightPole(-32.8, 104.2, -3.2, 0, false);
  addTrafficLightPole(-44.4, 115.6, 3.2, 0, false);
  addTrafficLightPole(-32.8, 115.6, 0, -2.8, true);

  roadGroup.add(simpangGroup);
  staticGroup.add(roadGroup);

  // =========================================================================
  // 4. REAL-LIFE ROADSIDE BUILDINGS ALONG JL. IR. H. JUANDA (DAGO)
  // =========================================================================
  const dagoBuildings = new THREE.Group();
  dagoBuildings.name = 'JlIrHJuandaBuildings';

  const buildShophouse = (opts: {
    parent: THREE.Object3D;
    name: string;
    x: number;
    z: number;
    w: number;
    h: number;
    d: number;
    rotY: number;
    wallMat: THREE.Material;
    awningMat: THREE.Material;
    signMat: THREE.Material;
    floors: number;
    pitchedRoof?: boolean;
  }) => {
    const g = new THREE.Group();
    g.name = opts.name;
    g.position.set(opts.x, SW_Y, opts.z);
    g.rotation.y = opts.rotY;

    addBox(g, opts.w, opts.h, opts.d, 0, opts.h * 0.5, 0, opts.wallMat);
    // Ground-floor glass shopfront + canopy overhang facing +Z locally
    addBox(g, opts.w * 0.78, 2.55, 0.14, 0, 1.32, opts.d * 0.5 + 0.04, glassDarkMat);
    addBox(g, opts.w + 0.18, 0.24, 1.45, 0, 3.05, opts.d * 0.5 + 0.72, opts.awningMat);
    // Upper floor windows
    for (let fl = 1; fl < opts.floors; fl += 1) {
      const wy = 1.65 + fl * 2.85;
      if (wy < opts.h - 0.9) {
        addBox(g, opts.w * 0.72, 1.25, 0.12, 0, wy, opts.d * 0.5 + 0.04, glassDarkMat);
      }
    }
    // Crisp signboard above awning
    const sign = new THREE.Mesh(
      trackGeo(new THREE.PlaneGeometry(opts.w * 0.86, 1.05)),
      opts.signMat
    );
    sign.position.set(0, 3.72, opts.d * 0.5 + 0.14);
    g.add(sign);

    if (opts.pitchedRoof) {
      const roof = addBox(g, opts.w + 0.8, 0.26, opts.d + 1.0, 0, opts.h + 0.45, 0, terracottaRoofMat);
      roof.rotation.x = 0.16;
      addBox(g, opts.w * 0.8, 1.1, opts.d * 0.65, 0, opts.h + 0.8, 0, terracottaRoofMat);
    } else {
      addBox(g, opts.w + 0.2, 0.28, opts.d + 0.2, 0, opts.h + 0.14, 0, darkSlateMat);
    }
    opts.parent.add(g);
  };

  // West side of Jl. Ir. H. Juanda (x = -52.5, facing East +X toward Kampus Dago UNIKOM -> rotY = +PI/2)
  buildShophouse({
    parent: dagoBuildings,
    name: 'DagoNotarisOffice160',
    x: -52.2,
    z: 22.0,
    w: 12.6,
    h: 9.2,
    d: 8.6,
    rotY: Math.PI / 2,
    wallMat: creamFacadeMat,
    awningMat: darkSlateMat,
    signMat: makeSignMat('#1e293b', '#cbd5e1', 'GRAHA DAGO 160', 'KANTOR NOTARIS & PERKANTORAN'),
    floors: 3,
    pitchedRoof: true,
  });

  buildShophouse({
    parent: dagoBuildings,
    name: 'AlfamartDagoCoffee',
    x: -52.2,
    z: 38.5,
    w: 13.8,
    h: 7.4,
    d: 8.6,
    rotY: Math.PI / 2,
    wallMat: whiteFacadeMat,
    awningMat: redAccentMat,
    signMat: makeSignMat('#dc2626', '#facc15', 'ALFAMART DAGO · KOPI', 'MINIMARKET 24 JAM · SEBERANG UNIKOM', '#ffffff', '#fef08a', 512, 160, 0.22),
    floors: 2,
  });

  buildShophouse({
    parent: dagoBuildings,
    name: 'KlinikApotekDago',
    x: -52.2,
    z: 55.5,
    w: 14.0,
    h: 9.8,
    d: 8.6,
    rotY: Math.PI / 2,
    wallMat: creamFacadeMat,
    awningMat: trackMat(new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.55 })),
    signMat: makeSignMat('#14532d', '#4ade80', 'APOTEK & KLINIK DAGO', 'LAYANAN KESEHATAN · OPTIK · CAFE'),
    floors: 3,
  });

  buildShophouse({
    parent: dagoBuildings,
    name: 'BankBjbDago',
    x: -52.2,
    z: 74.0,
    w: 15.2,
    h: 10.6,
    d: 8.6,
    rotY: Math.PI / 2,
    wallMat: whiteFacadeMat,
    awningMat: unikomBlueMat,
    signMat: makeSignMat('#0046a8', '#facc15', 'BANK BJB · KCP DAGO', 'ATM CENTER · LAYANAN PERBANKAN', '#ffffff', '#fde047', 512, 160, 0.2),
    floors: 3,
  });

  // ICONIC SIMPANG DAGO CORNER: McDonald's Simpang Dago + HokBen + 10-Story Dago Butik Apartment (z = 88..108, x = -53..-65)
  const mcdGroup = new THREE.Group();
  mcdGroup.name = 'McDonaldsSimpangDagoComplex';
  // McDonald's Simpang Dago modern dark-slate & warm-wood pavilion (x = -52.8, z = 95.5)
  addBox(mcdGroup, 10.2, 6.2, 14.5, -52.8, SW_Y + 3.1, 95.5, darkSlateMat);
  addBox(mcdGroup, 0.32, 3.6, 13.8, -47.62, SW_Y + 4.4, 95.5, woodAccentMat);
  addBox(mcdGroup, 0.28, 0.45, 14.8, -47.55, SW_Y + 6.25, 95.5, redAccentMat);
  addBox(mcdGroup, 0.16, 2.8, 12.6, -47.6, SW_Y + 1.45, 95.5, warmLobbyGlassMat);
  const mcdSignMat = makeSignMat(
    '#991b1b',
    '#facc15',
    'McD SIMPANG DAGO · HOKBEN',
    'DRIVE-THRU 24 JAM · JL. IR. H. JUANDA NO. 181',
    '#fde047',
    '#ffffff',
    768,
    180,
    0.3
  );
  const mcdBanner = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(11.6, 1.35)), mcdSignMat);
  mcdBanner.position.set(-47.42, SW_Y + 5.1, 95.5);
  mcdBanner.rotation.y = Math.PI / 2;
  mcdGroup.add(mcdBanner);
  // Iconic tall golden-arches pylon totem at Simpang Dago corner
  addBox(mcdGroup, 0.48, 10.5, 0.48, -46.4, SW_Y + 5.25, 102.2, darkSlateMat);
  addBox(mcdGroup, 1.75, 1.95, 0.34, -46.4, SW_Y + 9.8, 102.2, redAccentMat);
  addBox(mcdGroup, 1.15, 1.05, 0.38, -46.4, SW_Y + 9.85, 102.2, goldAccentMat);
  // Towering 10-story Dago Butik Apartment rising behind McDonald's Simpang Dago!
  addBox(mcdGroup, 14.0, 29.0, 18.0, -64.5, SW_Y + 14.5, 95.5, creamFacadeMat, 'DagoButikApartmentTower');
  for (let fl = 0; fl < 9; fl += 1) {
    addBox(mcdGroup, 0.25, 1.4, 15.8, -57.4, SW_Y + 4.0 + fl * 2.8, 95.5, glassDarkMat);
    addBox(mcdGroup, 0.35, 0.22, 16.4, -57.35, SW_Y + 2.9 + fl * 2.8, 95.5, whiteFacadeMat);
  }
  dagoBuildings.add(mcdGroup);

  // East side of Jl. Ir. H. Juanda South of Kampus Dago (x = -24.5, facing West -X -> rotY = -PI/2)
  buildShophouse({
    parent: dagoBuildings,
    name: 'IndomaretPointDago',
    x: -24.6,
    z: 75.0,
    w: 14.2,
    h: 8.2,
    d: 8.4,
    rotY: -Math.PI / 2,
    wallMat: whiteFacadeMat,
    awningMat: unikomBlueMat,
    signMat: makeSignMat('#0046a8', '#dc2626', 'INDOMARET POINT DAGO', 'COFFEE · SNACK · KULINER SATE', '#fde047', '#ffffff', 512, 160, 0.22),
    floors: 2,
  });

  buildShophouse({
    parent: dagoBuildings,
    name: 'PasarSimpangDago',
    x: -24.6,
    z: 92.0,
    w: 15.4,
    h: 6.8,
    d: 8.8,
    rotY: -Math.PI / 2,
    wallMat: creamFacadeMat,
    awningMat: trackMat(new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.65 })),
    signMat: makeSignMat('#7c2d12', '#f59e0b', 'PASAR SIMPANG DAGO', 'PUSAT KULINER & KIOS BANDUNG'),
    floors: 2,
    pitchedRoof: true,
  });

  staticGroup.add(dagoBuildings);

  // =========================================================================
  // 5. REAL-LIFE ROADSIDE BUILDINGS ALONG JL. DIPATI UKUR (SIMPANG DAGO -> UNIKOM)
  // =========================================================================
  const dipatiBuildings = new THREE.Group();
  dipatiBuildings.name = 'JlDipatiUkurBuildings';

  // North side of Jl. Dipati Ukur (z = 97.2, facing South +Z -> rotY = 0)
  buildShophouse({
    parent: dipatiBuildings,
    name: 'DuPrintWarungSunda',
    x: -12.0,
    z: 97.2,
    w: 14.8,
    h: 8.4,
    d: 8.2,
    rotY: 0,
    wallMat: creamFacadeMat,
    awningMat: unikomBlueMat,
    signMat: makeSignMat('#0f2d6e', '#facc15', 'DU PRINT & WARUNG SUNDA', 'FOTOKOPI 24 JAM · NASI TIMBEL BANDUNG'),
    floors: 3,
  });

  buildShophouse({
    parent: dipatiBuildings,
    name: 'BankBriMandiriDipatiUkur',
    x: 5.5,
    z: 97.2,
    w: 15.6,
    h: 10.2,
    d: 8.4,
    rotY: 0,
    wallMat: whiteFacadeMat,
    awningMat: unikomBlueMat,
    signMat: makeSignMat('#003888', '#f59e0b', 'BANK BRI · MANDIRI DU', 'KCP DIPATI UKUR · ATM CENTER 24 JAM', '#ffffff', '#fde047', 512, 160, 0.2),
    floors: 3,
  });

  buildShophouse({
    parent: dipatiBuildings,
    name: 'IndomaretCafeDipatiUkur',
    x: 22.8,
    z: 97.2,
    w: 14.6,
    h: 8.8,
    d: 8.2,
    rotY: 0,
    wallMat: warmGreyMat,
    awningMat: darkSlateMat,
    signMat: makeSignMat('#111827', '#38bdf8', 'INDOMARET · DIPATI COFFEE', 'CO-WORKING SPACE · KOPI SUSU MAHASISWA', '#ffffff', '#7dd3fc', 512, 160, 0.18),
    floors: 3,
  });

  buildShophouse({
    parent: dipatiBuildings,
    name: 'KulinerMahasiswaDipatiUkur',
    x: 39.5,
    z: 97.2,
    w: 14.8,
    h: 7.8,
    d: 8.2,
    rotY: 0,
    wallMat: creamFacadeMat,
    awningMat: redAccentMat,
    signMat: makeSignMat('#991b1b', '#facc15', 'KULINER DIPATI UKUR', 'WARMINDO · AYAM GEPREK · APOTEK DU', '#fef08a', '#ffffff'),
    floors: 2,
    pitchedRoof: true,
  });

  // Opposite South side of Jl. Dipati Ukur (z = 124.0, facing North -Z -> rotY = Math.PI)
  // Colonial white Bandung fence + institutional pavilions (Unpad Dipati Ukur style) + opposite ruko row
  addBox(dipatiBuildings, 118.0, 1.15, 0.24, 28.0, SW_Y + 0.575, 118.4, whiteFacadeMat);
  for (let fx = -28; fx <= 86; fx += 5.5) {
    addBox(dipatiBuildings, 0.38, 2.35, 0.38, fx, SW_Y + 1.18, 118.4, whiteFacadeMat);
  }
  for (const px of [-16, 4, 24, 44]) {
    addBox(dipatiBuildings, 14.5, 6.2, 8.6, px, SW_Y + 3.1, 124.2, creamFacadeMat);
    const roof = addBox(dipatiBuildings, 15.8, 0.3, 10.0, px, SW_Y + 6.75, 124.0, darkRoofMat);
    roof.rotation.x = -0.16;
    addBox(dipatiBuildings, 11.4, 1.35, 5.4, px, SW_Y + 7.25, 124.2, darkRoofMat);
    for (let wx = px - 4.8; wx <= px + 4.8; wx += 2.4) {
      addBox(dipatiBuildings, 1.15, 1.55, 0.12, wx, SW_Y + 2.5, 119.86, glassDarkMat);
    }
  }
  // Opposite commercial row directly facing Gedung Baru UNIKOM (x = 60..92, z = 123.5)
  buildShophouse({
    parent: dipatiBuildings,
    name: 'SeberangUnikomBniKafe',
    x: 68.0,
    z: 123.6,
    w: 16.0,
    h: 8.6,
    d: 8.4,
    rotY: Math.PI,
    wallMat: whiteFacadeMat,
    awningMat: trackMat(new THREE.MeshStandardMaterial({ color: 0xea580c, roughness: 0.52 })),
    signMat: makeSignMat('#0f766e', '#f97316', 'BANK BNI · KANTIN DU', 'FOTOKOPI · KOPI · SEBERANG UNIKOM'),
    floors: 3,
  });
  buildShophouse({
    parent: dipatiBuildings,
    name: 'SeberangUnikomRuko',
    x: 86.0,
    z: 123.6,
    w: 15.5,
    h: 9.2,
    d: 8.4,
    rotY: Math.PI,
    wallMat: creamFacadeMat,
    awningMat: unikomBlueMat,
    signMat: makeSignMat('#1e3a8a', '#38bdf8', 'DIPATI UKUR PLAZA', 'ALAT TULIS · PRINT · MINIMARKET'),
    floors: 3,
  });

  staticGroup.add(dipatiBuildings);

  // =========================================================================
  // 6. GEDUNG BARU UNIKOM — 16-STORY SMART BUILDING + MIRACLE WING
  //    (Jl. Dipati Ukur No. 112-116, x = 50..96, z = 78..105.4)
  // =========================================================================
  const unikomMainGroup = new THREE.Group();
  unikomMainGroup.name = 'GedungBaruUnikomSmartBuilding';

  // Wide walkable Granite Forecourt Plaza directly off Jl. Dipati Ukur North sidewalk (x = 49..96, z = 95.5..105.4)
  addBox(unikomMainGroup, 48.0, 0.24, 10.5, 73.0, SW_Y - 0.11, 100.2, plazaTileMat);
  // UNIKOM Cobalt-Blue inlaid ceremonial walkway strips leading from Zebra Cross (x = 68) to Lobby Portico
  addBox(unikomMainGroup, 0.34, 0.014, 7.6, 64.2, SW_Y + 0.01, 100.4, unikomBlueMat);
  addBox(unikomMainGroup, 0.34, 0.014, 7.6, 71.8, SW_Y + 0.01, 100.4, unikomBlueMat);

  // 16-Story UNIKOM Smart Building Curtain-Wall Glass Texture (procedural cobalt-blue architectural glass)
  let smartGlassTex: THREE.CanvasTexture | undefined;
  const sgC = makeCanvas(512, 1024);
  if (sgC) {
    const { canvas, ctx } = sgC;
    const g = ctx.createLinearGradient(0, 0, 0, 1024);
    g.addColorStop(0, '#1e4fa3');
    g.addColorStop(0.5, '#123577');
    g.addColorStop(1, '#0a1f47');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 512, 1024);
    const floors = 16;
    const fH = 1024 / floors;
    const cols = 8;
    const cW = 512 / cols;
    for (let f = 0; f < floors; f += 1) {
      const fy = f * fH;
      ctx.fillStyle = '#dce7f7';
      ctx.fillRect(0, fy, 512, 10);
      ctx.fillStyle = '#091a3b';
      ctx.fillRect(0, fy + 10, 512, 6);
      for (let c = 0; c < cols; c += 1) {
        const cx = c * cW;
        const lit = (f * 7 + c * 3) % 5 === 0;
        ctx.fillStyle = lit ? '#60a5fa' : '#1d4ed8';
        ctx.fillRect(cx + 4, fy + 16, cW - 8, fH - 20);
        ctx.fillStyle = 'rgba(224, 242, 254, 0.18)';
        ctx.beginPath();
        ctx.moveTo(cx + 6, fy + 18);
        ctx.lineTo(cx + cW * 0.65, fy + 18);
        ctx.lineTo(cx + 6, fy + fH - 8);
        ctx.closePath();
        ctx.fill();
      }
    }
    smartGlassTex = trackTex(toTex(canvas));
  }
  const smartGlassMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: smartGlassTex,
      roughness: 0.2,
      metalness: 0.48,
    })
  );

  // 6A. Main 16-Story Smart Building Tower (center x = 68.0, z = 88.2, height = 42.0m!)
  const towerX = 68.0;
  const towerZ = 88.2;
  const towerW = 24.0;
  const towerD = 13.6;
  const towerH = 42.0;

  const towerCore = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(towerW - 1.0, towerH, towerD - 0.8)),
    [smartGlassMat, smartGlassMat, whiteFacadeMat, graniteMat, smartGlassMat, smartGlassMat]
  );
  towerCore.name = 'UnikomSmartBuildingTowerCore';
  towerCore.position.set(towerX, SW_Y + towerH * 0.5, towerZ);
  unikomMainGroup.add(towerCore);

  // Crisp White Architectural Vertical Fins & Modern-Classical Podium Cornice (Signature Gedung Baru UNIKOM!)
  for (const fx of [-11.5, -7.0, -2.4, 2.4, 7.0, 11.5]) {
    const outer = Math.abs(fx) > 10;
    addBox(
      unikomMainGroup,
      outer ? 1.45 : 0.58,
      towerH + 0.8,
      outer ? towerD + 0.35 : 0.72,
      towerX + fx,
      SW_Y + (towerH + 0.8) * 0.5,
      outer ? towerZ : towerZ + towerD * 0.5 + 0.08,
      whiteFacadeMat
    );
  }
  // Horizontal modern-classical podium & mid-tower cornice bands
  for (const by of [6.4, 17.5, 30.0, 42.2]) {
    addBox(unikomMainGroup, towerW + 0.6, 0.75, towerD + 0.6, towerX, SW_Y + by, towerZ, whiteFacadeMat);
    addBox(unikomMainGroup, towerW + 0.75, 0.24, towerD + 0.75, towerX, SW_Y + by + 0.35, towerZ, unikomBlueMat);
  }

  // Monumental Cantilevered Main Entrance Lobby Portico facing Jl. Dipati Ukur (+Z)
  addBox(unikomMainGroup, 14.5, 0.85, 5.4, towerX, SW_Y + 5.2, towerZ + towerD * 0.5 + 2.4, whiteFacadeMat);
  addBox(unikomMainGroup, 14.7, 0.26, 5.6, towerX, SW_Y + 5.65, towerZ + towerD * 0.5 + 2.4, unikomBlueMat);
  for (const cx of [-6.4, -3.2, 3.2, 6.4]) {
    addBox(unikomMainGroup, 0.68, 5.2, 0.68, towerX + cx, SW_Y + 2.6, towerZ + towerD * 0.5 + 4.4, whiteFacadeMat);
    addBox(unikomMainGroup, 0.76, 0.6, 0.76, towerX + cx, SW_Y + 0.3, towerZ + towerD * 0.5 + 4.4, graniteMat);
  }
  // Glowing glass lobby entrance atrium
  addBox(unikomMainGroup, 12.6, 4.8, 0.24, towerX, SW_Y + 2.4, towerZ + towerD * 0.5 + 0.1, warmLobbyGlassMat);
  const lobbyHeaderMat = makeSignMat(
    '#0046a8',
    '#ffffff',
    'UNIKOM SMART BUILDING',
    'UNIVERSITAS KOMPUTER INDONESIA · JL. DIPATI UKUR NO. 112-116',
    '#ffffff',
    '#fde047',
    1024,
    180,
    0.26
  );
  const lobbyHeader = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(13.6, 1.15)), lobbyHeaderMat);
  lobbyHeader.position.set(towerX, SW_Y + 5.2, towerZ + towerD * 0.5 + 5.15);
  unikomMainGroup.add(lobbyHeader);

  // Huge Illuminated Rooftop Crown Sign "UNIKOM" (visible down the entire Jl. Dipati Ukur & skyline!)
  const roofCrownMat = makeSignMat(
    '#0046a8',
    '#ffffff',
    'UNIKOM',
    'SMART DIGITAL CAMPUS · BANDUNG',
    '#ffffff',
    '#bae6fd',
    1024,
    256,
    0.45
  );
  addBox(unikomMainGroup, 19.0, 4.4, 2.2, towerX, SW_Y + towerH + 2.4, towerZ + towerD * 0.5 - 1.2, unikomBlueMat);
  const crownFront = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(18.2, 3.9)), roofCrownMat);
  crownFront.position.set(towerX, SW_Y + towerH + 2.4, towerZ + towerD * 0.5 - 0.06);
  const crownWest = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(14.0, 3.4)), roofCrownMat);
  crownWest.position.set(towerX - towerW * 0.5 - 0.2, SW_Y + towerH + 2.2, towerZ);
  crownWest.rotation.y = -Math.PI / 2;
  unikomMainGroup.add(crownFront, crownWest);

  // 6B. Flanking 8-Story Gedung Kampus I / Miracle Wing UNIKOM (East side: x = 87.5, z = 89.2)
  const miracleH = 24.5;
  addBox(unikomMainGroup, 14.2, miracleH, 12.2, 87.5, SW_Y + miracleH * 0.5, 89.2, whiteFacadeMat, 'UnikomMiracleWing');
  for (let mf = 0; mf < 7; mf += 1) {
    const my = SW_Y + 3.2 + mf * 3.05;
    addBox(unikomMainGroup, 12.8, 1.45, 0.16, 87.5, my, 95.36, smartGlassMat);
    addBox(unikomMainGroup, 14.35, 0.34, 12.35, 87.5, my - 1.05, 89.2, unikomLightBlueMat);
  }
  const miracleHeader = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(11.0, 1.2)),
    makeSignMat('#003888', '#38bdf8', 'GEDUNG MIRACLE · KAMPUS I', 'UNIVERSITAS KOMPUTER INDONESIA', '#ffffff', '#e0f2fe', 768, 160, 0.2)
  );
  miracleHeader.position.set(87.5, SW_Y + miracleH - 1.4, 95.44);
  unikomMainGroup.add(miracleHeader);

  // 6C. Street-side Monumental UNIKOM Signboard + Flagpoles + Pos Satpam UNIKOM on Granite Plaza
  addBox(unikomMainGroup, 5.4, 0.75, 0.72, 56.5, SW_Y + 0.38, 102.6, graniteMat);
  const monumentMat = makeSignMat(
    '#0046a8',
    '#facc15',
    'UNIKOM BANDUNG',
    'JL. DIPATI UKUR NO. 112-116 · SMART BUILDING',
    '#ffffff',
    '#fde047',
    768,
    220,
    0.2
  );
  const monumentBoard = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(5.1, 1.95, 0.32)), monumentMat);
  monumentBoard.position.set(56.5, SW_Y + 1.72, 102.6);
  unikomMainGroup.add(monumentBoard);

  // Two Ceremonial Flagpoles (Merah Putih + Bendera UNIKOM)
  for (const [fx, topMat, botMat] of [
    [61.6, redAccentMat, whiteFacadeMat],
    [74.4, unikomBlueMat, unikomLightBlueMat],
  ] as const) {
    const pole = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.055, 0.085, 9.2, 10)), silverPoleMat);
    pole.position.set(fx, SW_Y + 4.6, 101.8);
    unikomMainGroup.add(pole);
    addBox(unikomMainGroup, 1.35, 0.42, 0.04, fx + 0.7, SW_Y + 8.72, 101.8, topMat);
    addBox(unikomMainGroup, 1.35, 0.42, 0.04, fx + 0.7, SW_Y + 8.3, 101.8, botMat);
  }

  // Pos Satpam Utama UNIKOM at East plaza edge (x = 80.5, z = 102.2)
  addBox(unikomMainGroup, 2.8, 2.75, 2.5, 80.5, SW_Y + 1.375, 102.2, whiteFacadeMat);
  addBox(unikomMainGroup, 3.05, 0.34, 2.75, 80.5, SW_Y + 2.8, 102.2, unikomBlueMat);
  addBox(unikomMainGroup, 2.1, 1.15, 0.1, 80.5, SW_Y + 1.75, 103.48, glassDarkMat);

  staticGroup.add(unikomMainGroup);

  // =========================================================================
  // 7. STREET FURNITURE: ANGSANA TREES, PJU LAMPS & BANDUNG GREEN STREET SIGNS
  // =========================================================================
  const streetFurnGroup = new THREE.Group();
  streetFurnGroup.name = 'BandungStreetFurniture';

  const trunkGeo = trackGeo(new THREE.CylinderGeometry(0.2, 0.32, 1, 8));
  const crownGeo = trackGeo(new THREE.DodecahedronGeometry(1, 1));
  const addStreetTree = (tx: number, tz: number, idx: number) => {
    const t = new THREE.Group();
    t.position.set(tx, SW_Y, tz);
    addBox(t, 1.45, 0.22, 1.45, 0, 0.11, 0, curbMat);
    addBox(t, 1.25, 0.2, 1.25, 0, 0.13, 0, soilMat);
    const th = 3.8 + (idx % 3) * 0.45;
    const trunk = new THREE.Mesh(trunkGeo, trunkMat);
    trunk.scale.set(1, th, 1);
    trunk.position.y = th * 0.5;
    t.add(trunk);
    const puffs: Array<[number, number, number, number, number]> = [
      [0, th + 1.75, 0, 2.65, 1.6],
      [-1.4, th + 1.2, -0.7, 1.85, 1.3],
      [1.4, th + 1.3, 0.7, 1.85, 1.3],
    ];
    puffs.forEach(([px, py, pz, rx, ry], pi) => {
      const puff = new THREE.Mesh(crownGeo, leafPalette[(idx + pi) % leafPalette.length]);
      puff.scale.set(rx, ry, rx * 0.92);
      puff.position.set(px, py, pz);
      t.add(puff);
    });
    streetFurnGroup.add(t);
  };

  // Shady Bandung Angsana trees along Jl. Ir. H. Juanda & Jl. Dipati Ukur
  const dagoTreeCoords: Array<[number, number]> = [
    [-45.2, 16],
    [-45.2, 32],
    [-45.2, 50],
    [-45.2, 68],
    [-45.2, 86],
    [-31.2, 62],
    [-31.2, 82],
    [-31.2, 96],
  ];
  const dipatiTreeCoords: Array<[number, number]> = [
    [-22, 116.5],
    [-8, 116.5],
    [6, 116.5],
    [20, 116.5],
    [34, 116.5],
    [48, 116.5],
    [62, 116.5],
    [78, 116.5],
    [92, 116.5],
    [-14, 103.3],
    [14, 103.3],
    [46, 103.3],
  ];
  [...dagoTreeCoords, ...dipatiTreeCoords].forEach(([tx, tz], idx) => addStreetTree(tx, tz, idx));

  // Classic Bandung PJU Streetlamps along both streets
  const addStreetLamp = (lx: number, lz: number, armDx: number, armDz: number) => {
    const pole = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.065, 0.1, 6.8, 8)), silverPoleMat);
    pole.position.set(lx, SW_Y + 3.4, lz);
    streetFurnGroup.add(pole);
    addBox(streetFurnGroup, Math.max(0.08, Math.abs(armDx)), 0.08, Math.max(0.08, Math.abs(armDz)), lx + armDx * 0.5, SW_Y + 6.65, lz + armDz * 0.5, silverPoleMat);
    addBox(streetFurnGroup, 0.34, 0.09, 0.24, lx + armDx, SW_Y + 6.58, lz + armDz, lampGlowMat);
  };
  for (const lz of [24, 54, 78, 96]) {
    addStreetLamp(-44.0, lz, 1.35, 0);
  }
  for (const lx of [-20, 0, 20, 40, 60, 82]) {
    addStreetLamp(lx, 105.0, 0, 1.35);
  }

  // Green Indonesian Street Nameplates ("JL. IR. H. JUANDA (DAGO)" & "JL. DIPATI UKUR")
  const dagoSignMat = makeSignMat('#15803d', '#ffffff', 'JL. IR. H. JUANDA', 'KAWASAN DAGO · BANDUNG', '#ffffff', '#dcfce7');
  const duSignMat = makeSignMat('#15803d', '#ffffff', 'JL. DIPATI UKUR', 'KEC. COBLONG · KAMPUS UNIKOM', '#ffffff', '#dcfce7');
  const addGreenRoadSign = (sx: number, sz: number, rotY: number, mat: THREE.Material) => {
    const pole = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.045, 0.05, 3.6, 8)), silverPoleMat);
    pole.position.set(sx, SW_Y + 1.8, sz);
    const board = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.75, 0.54, 0.06)), mat);
    board.position.set(sx, SW_Y + 3.35, sz);
    board.rotation.y = rotY;
    streetFurnGroup.add(pole, board);
  };
  addGreenRoadSign(-32.6, 51.5, Math.PI / 2, dagoSignMat);
  addGreenRoadSign(-26.5, 104.8, 0, duSignMat);
  addGreenRoadSign(50.5, 104.8, 0, duSignMat);

  staticGroup.add(streetFurnGroup);

  // =========================================================================
  // 8. ANIMATED BANDUNG TRAFFIC ALONG JL. DIPATI UKUR (ANGKOT, CARS, MOTORS)
  // =========================================================================
  const duTrafficGroup = new THREE.Group();
  duTrafficGroup.name = 'DipatiUkurAnimatedTraffic';
  const duVehicles: DuTrafficVehicle[] = [];

  const tireMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x181b20, roughness: 0.9 }));
  const angkotGreenMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x158a55, roughness: 0.36, metalness: 0.2 }));
  const angkotOrangeMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xea580c, roughness: 0.4 }));
  const carSilverMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.32, metalness: 0.42 }));
  const carDarkBlueMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x1e3a8a, roughness: 0.34, metalness: 0.28 }));
  const wheelGeo = trackGeo(new THREE.CylinderGeometry(0.28, 0.28, 0.18, 10));

  const buildDuAngkot = (x: number, z: number, dirX: 1 | -1, speed: number) => {
    const v = new THREE.Group();
    v.name = 'DipatiUkurMovingAngkot';
    v.position.set(x, Y + 0.02, z);
    v.rotation.y = dirX === 1 ? Math.PI / 2 : -Math.PI / 2;
    const wheels: THREE.Mesh[] = [];
    addBox(v, 1.62, 1.42, 3.55, 0, 1.05, -0.1, angkotGreenMat);
    addBox(v, 1.66, 0.24, 3.0, 0, 0.82, -0.1, angkotOrangeMat);
    addBox(v, 1.58, 0.7, 0.5, 0, 0.68, 1.85, angkotGreenMat);
    addBox(v, 1.46, 0.56, 0.08, 0, 1.38, 1.7, glassDarkMat);
    addBox(v, 1.68, 0.5, 2.6, 0, 1.4, -0.2, glassDarkMat);
    for (const [wx, wz] of [
      [-0.8, 1.2],
      [0.8, 1.2],
      [-0.8, -1.15],
      [0.8, -1.15],
    ] as const) {
      const w = new THREE.Mesh(wheelGeo, tireMat);
      w.rotation.z = Math.PI / 2;
      w.position.set(wx, 0.28, wz);
      v.add(w);
      wheels.push(w);
    }
    duTrafficGroup.add(v);
    duVehicles.push({ root: v, wheels, speed, dirX, minX: -28, maxX: 98 });
  };

  const buildDuCar = (
    name: string,
    x: number,
    z: number,
    dirX: 1 | -1,
    speed: number,
    bodyMat: THREE.Material
  ) => {
    const v = new THREE.Group();
    v.name = name;
    v.position.set(x, Y + 0.02, z);
    v.rotation.y = dirX === 1 ? Math.PI / 2 : -Math.PI / 2;
    const wheels: THREE.Mesh[] = [];
    addBox(v, 1.72, 0.65, 4.0, 0, 0.62, 0, bodyMat);
    addBox(v, 1.5, 0.55, 2.1, 0, 1.18, -0.18, bodyMat);
    addBox(v, 1.54, 0.44, 1.88, 0, 1.18, -0.18, glassDarkMat);
    for (const [wx, wz] of [
      [-0.84, 1.22],
      [0.84, 1.22],
      [-0.84, -1.22],
      [0.84, -1.22],
    ] as const) {
      const w = new THREE.Mesh(wheelGeo, tireMat);
      w.rotation.z = Math.PI / 2;
      w.position.set(wx, 0.28, wz);
      v.add(w);
      wheels.push(w);
    }
    duTrafficGroup.add(v);
    duVehicles.push({ root: v, wheels, speed, dirX, minX: -28, maxX: 98 });
  };

  // Eastbound (z = 112.2, toward UNIKOM) & Westbound (z = 107.8, toward Simpang Dago)
  buildDuAngkot(-8.0, 112.2, 1, 5.4);
  buildDuCar('DipatiUkurSedanSilver', 48.0, 112.2, 1, 6.2, carSilverMat);
  buildDuAngkot(76.0, 107.8, -1, 5.1);
  buildDuCar('DipatiUkurSedanBlue', 18.0, 107.8, -1, 5.8, carDarkBlueMat);

  dynamicGroup.add(duTrafficGroup);

  const update = (dtSec: number, timeSec: number, outdoorVisible: boolean) => {
    if (!outdoorVisible) return;

    // 1. Cycle Simpang Dago Traffic Lights (14s cycle: 6s Green / 1.5s Yellow / 6.5s Red)
    const phase = timeSec % 14.0;
    const dagoGreen = phase < 6.0;
    const dagoYellow = phase >= 6.0 && phase < 7.5;
    tlGreenMat.emissiveIntensity = dagoGreen ? 1.65 : 0.12;
    tlYellowMat.emissiveIntensity = dagoYellow ? 1.65 : 0.12;
    tlRedMat.emissiveIntensity = !dagoGreen && !dagoYellow ? 1.65 : 0.12;

    tlGreen2Mat.emissiveIntensity = !dagoGreen && !dagoYellow ? 1.65 : 0.12;
    tlRed2Mat.emissiveIntensity = dagoGreen || dagoYellow ? 1.65 : 0.12;

    // 2. Move Jl. Dipati Ukur Bandung vehicles smoothly
    const clampedDt = Math.min(0.1, Math.max(0, dtSec));
    for (let i = 0; i < duVehicles.length; i += 1) {
      const entry = duVehicles[i];
      let nx = entry.root.position.x + entry.dirX * entry.speed * clampedDt;
      if (entry.dirX === 1 && nx > entry.maxX) nx = entry.minX;
      else if (entry.dirX === -1 && nx < entry.minX) nx = entry.maxX;
      entry.root.position.x = nx;

      const spin = entry.speed * clampedDt * 3.2;
      for (let w = 0; w < entry.wheels.length; w += 1) {
        entry.wheels[w].rotation.x += spin;
      }
    }
  };

  const dispose = () => {
    geometries.forEach((g) => g.dispose());
    materials.forEach((m) => m.dispose());
    textures.forEach((t) => t.dispose());
  };

  return { staticGroup, dynamicGroup, update, dispose };
}
