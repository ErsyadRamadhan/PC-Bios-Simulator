import * as THREE from 'three';
import type {
  NorthToBetuahBikeSlot,
  NorthToBetuahCarSlot,
  NorthToBetuahCullZone,
} from './DipatiUkurNorthToBetuahBuilder';
import { createSignAtlas, type SignAtlasTile } from './signAtlas';
import type { OpenSourceCarVariant } from './OpenSourceCarLoader';

export interface BrotherChangHandle {
  group: THREE.Group;
  carSlots: NorthToBetuahCarSlot[];
  bikeSlots: NorthToBetuahBikeSlot[];
  cullZones: NorthToBetuahCullZone[];
  dispose: () => void;
}

// Continuous East property origin immediately South of Yamaha's "NO PORK LARD" booth (localZ = -45.6 .. -75.0)
// Directly across Jl. Dipati Ukur from ITHB Neoclassical Main Building (localZ = -49.2 .. -68.0).
const DU_SOUTH_ROT_Y = -0.07815;
const EAST_ORIGIN_X = -32.926;
const EAST_ORIGIN_Z = -281.329;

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
 * 1:1 Photo-faithful Jl. Dipati Ukur No. 73 ("BROTHER CHANG") & flanking red-tiled garden house
 * directly across Jl. Dipati Ukur from Institut Teknologi Harapan Bangsa (ITHB) Main Building
 * (localZ = -45.6 .. -75.0 -> world z ~ -326.8 .. -356.1):
 *  1. Utility Pad, Driveway Entrance & BRIKFAST Covered Wing (-45.6 .. -53.2):
 *     - Concrete electric pole + grey metal transformer box beside NO PORK LARD booth
 *     - Stone-clad "IN DIPATI UKUR 73" entrance gate pillar + sidewalk A-frame menu board
 *     - Dark steel covered side dining patio with blue "BRIKFAST at Brother Chang · Diskon 20%" food billboard
 *     - Silver sedan entering concrete driveway forecourt
 *  2. Brother Chang Heritage Restaurant & Hedged Front Parking Lot (-50.2 .. -65.0, opposite ITHB):
 *     - 2-tier weathered brown terracotta pyramid/hipped tiled roofs over white colonial verandah
 *     - Dark brown wood-framed windows, stone planter base, potted lush indoor greenery
 *     - Open-frame sculpted white "BROTHER / CHANG" sign behind lush green trimmed sidewalk hedge
 *     - 4 customer cars parked angled in front yard + massive Staghorn-Fern roadside shade tree
 *     - Pole-mounted red/white "Dilarang Parkir (P)" sign, grey concrete sphere bollard & orange traffic cone
 *  3. Adjacent Red-Terracotta House & Blooming Shrub Border (-65.0 .. -75.0):
 *     - Green & crimson garden shrub belt framing pitched red-tiled neighborhood residence toward Multatuli
 */
export function buildBrotherChangRow(options: { groundY: number }): BrotherChangHandle {
  const SW_Y = options.groundY;
  const group = new THREE.Group();
  group.name = 'DipatiUkurBrotherChangRow';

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

  const addCyl = (
    parent: THREE.Object3D,
    rTop: number,
    rBot: number,
    h: number,
    seg: number,
    x: number,
    y: number,
    z: number,
    mat: THREE.Material,
    castShadow = false
  ): THREE.Mesh => {
    const mesh = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(rTop, rBot, h, seg)), mat);
    mesh.position.set(x, y, z);
    mesh.castShadow = castShadow;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  };

  const signAtlas = createSignAtlas(2048, 2048);

  const addSignPlane = (
    parent: THREE.Object3D,
    w: number,
    h: number,
    x: number,
    y: number,
    z: number,
    matOrTile: THREE.Material | SignAtlasTile,
    rotY = -Math.PI / 2
  ): THREE.Mesh => {
    const mesh =
      'u0' in matOrTile
        ? signAtlas.createSignMesh(w, h, matOrTile, trackGeo)
        : new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(w, h)), matOrTile);
    mesh.position.set(x, y, z);
    mesh.rotation.y = rotY;
    parent.add(mesh);
    return mesh;
  };

  const makePatternMat = (
    w: number,
    h: number,
    drawFn: (ctx: CanvasRenderingContext2D, w: number, h: number) => void,
    opts?: { repeatX?: number; repeatY?: number; roughness?: number; metalness?: number }
  ): THREE.MeshStandardMaterial => {
    const res = makeCanvas(w, h);
    let tex: THREE.CanvasTexture | null = null;
    if (res) {
      drawFn(res.ctx, w, h);
      const rep = (opts?.repeatX ?? 1) !== 1 || (opts?.repeatY ?? 1) !== 1;
      tex = trackTex(makeTex(res.canvas, opts?.repeatX ?? 1, opts?.repeatY ?? 1, rep));
    }
    return trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        map: tex ?? undefined,
        roughness: opts?.roughness ?? 0.68,
        metalness: opts?.metalness ?? 0.06,
      })
    );
  };

  // =========================================================================
  // SHARED ARCHITECTURAL & PHOTO-MATCHED MATERIALS
  // =========================================================================
  const roofTaupeMat = makePatternMat(
    256,
    256,
    (ctx, w, h) => {
      ctx.fillStyle = '#6c6259';
      ctx.fillRect(0, 0, w, h);
      for (let r = 0; r < 14; r += 1) {
        const y = r * 18;
        ctx.fillStyle = r % 2 === 0 ? 'rgba(0,0,0,0.22)' : 'rgba(255,255,255,0.06)';
        ctx.fillRect(0, y, w, 4);
      }
      ctx.strokeStyle = 'rgba(30,26,22,0.28)';
      ctx.lineWidth = 2;
      for (let x = 0; x < w; x += 22) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, h);
        ctx.stroke();
      }
    },
    { repeatX: 4, repeatY: 3, roughness: 0.9 }
  );

  const roofRedMat = makePatternMat(
    256,
    256,
    (ctx, w, h) => {
      ctx.fillStyle = '#8b4e38';
      ctx.fillRect(0, 0, w, h);
      for (let y = 0; y < h; y += 20) {
        ctx.fillStyle = y % 40 === 0 ? 'rgba(0,0,0,0.22)' : 'rgba(255,255,255,0.08)';
        ctx.fillRect(0, y, w, 5);
      }
    },
    { repeatX: 3, repeatY: 3, roughness: 0.88 }
  );

  const yardPavingMat = makePatternMat(
    256,
    256,
    (ctx, w, h) => {
      ctx.fillStyle = '#a3998e';
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = 'rgba(48,44,40,0.16)';
      ctx.lineWidth = 2;
      for (let y = 0; y < h; y += 32) {
        ctx.strokeRect(0, y, w, 32);
      }
    },
    { repeatX: 5, repeatY: 6, roughness: 0.92 }
  );

  const naturalStoneMat = makePatternMat(
    128,
    128,
    (ctx, w, h) => {
      ctx.fillStyle = '#585652';
      ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 42; i += 1) {
        const x = (i * 37) % w;
        const y = (i * 53) % h;
        ctx.fillStyle = i % 2 === 0 ? '#73706a' : '#3f3d39';
        ctx.fillRect(x, y, 18, 12);
      }
    },
    { repeatX: 2, repeatY: 2, roughness: 0.94 }
  );

  const creamWallMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xf1ece2, roughness: 0.82 }));
  const darkSteelMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x1b2025, roughness: 0.5, metalness: 0.44 }));
  const galvSteelMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xaab1ba, roughness: 0.42, metalness: 0.46 }));
  const cabinetBeigeMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xc2c3bd, roughness: 0.65, metalness: 0.18 }));
  const concretePoleMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x9ba0a6, roughness: 0.86 }));
  const cableBlackMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x121417, roughness: 0.72 }));
  const woodBrownMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x452a1b, roughness: 0.74 }));
  const orangeConeMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xea580c, roughness: 0.5 }));
  const trunkMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x523f31, roughness: 0.94 }));
  const mossBrownMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x7c5333, roughness: 0.92 }));
  const fernGreenMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x4d8b31, roughness: 0.78 }));
  const hedgeGreenMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x2a5422, roughness: 0.86 }));
  const bushRedTipMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x993b2e, roughness: 0.84 }));
  const leafDarkMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x265424, roughness: 0.8 }));
  const leafMidMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x3b7631, roughness: 0.76 }));
  const glassShopMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x1c2733,
      roughness: 0.16,
      metalness: 0.3,
      transparent: true,
      opacity: 0.65,
    })
  );

  // See-through cutout lettering sign "BROTHER / CHANG" so parked cars stay visible right behind the letters!
  const brotherChangSignMat = (() => {
    const res = makeCanvas(640, 224);
    let tex: THREE.CanvasTexture | null = null;
    if (res) {
      const { canvas, ctx } = res;
      ctx.clearRect(0, 0, 640, 224);
      // Crisp top/middle/bottom steel wire rails
      ctx.fillStyle = '#181a1f';
      ctx.fillRect(10, 48, 620, 6);
      ctx.fillRect(10, 120, 620, 7);
      ctx.fillRect(10, 198, 620, 8);
      // "BROTHER" smaller upper channel letters
      ctx.fillStyle = '#f8fafc';
      ctx.strokeStyle = '#1f2937';
      ctx.lineWidth = 4;
      ctx.font = '800 32px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.strokeText('B R O T H E R', 320, 32);
      ctx.fillText('B R O T H E R', 320, 32);
      // Giant sculptural architectural "C H A N G" serif letters
      ctx.font = '800 108px Georgia, serif';
      ctx.lineWidth = 6;
      ctx.strokeText('C H A N G', 320, 146);
      ctx.fillText('C H A N G', 320, 146);
      tex = trackTex(makeTex(canvas));
    }
    return trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        map: tex ?? undefined,
        alphaTest: 0.45,
        roughness: 0.42,
        metalness: 0.25,
        side: THREE.DoubleSide,
      })
    );
  })();

  // See-through circular red/white "Dilarang Parkir (P)" street sign
  const noParkingSignMat = (() => {
    const res = makeCanvas(192, 192);
    let tex: THREE.CanvasTexture | null = null;
    if (res) {
      const { canvas, ctx } = res;
      ctx.clearRect(0, 0, 192, 192);
      const cx = 96;
      const cy = 96;
      ctx.beginPath();
      ctx.arc(cx, cy, 86, 0, Math.PI * 2);
      ctx.fillStyle = '#f8fafc';
      ctx.fill();
      ctx.lineWidth = 18;
      ctx.strokeStyle = '#dc2626';
      ctx.stroke();
      ctx.fillStyle = '#111827';
      ctx.font = '900 104px Arial, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('P', cx, cy + 6);
      ctx.strokeStyle = '#dc2626';
      ctx.lineWidth = 16;
      ctx.beginPath();
      ctx.moveTo(34, 34);
      ctx.lineTo(158, 158);
      ctx.stroke();
      tex = trackTex(makeTex(canvas));
    }
    return trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        map: tex ?? undefined,
        alphaTest: 0.45,
        roughness: 0.42,
        side: THREE.DoubleSide,
      })
    );
  })();

  // =========================================================================
  // MAIN ZONE CONTAINER ALIGNED WITH YAMAHA AT EAST_ORIGIN
  // =========================================================================
  const zone = new THREE.Group();
  zone.name = 'BrotherChangDipatiUkurRow';
  zone.position.set(EAST_ORIGIN_X, SW_Y, EAST_ORIGIN_Z);
  zone.rotation.y = DU_SOUTH_ROT_Y;
  group.add(zone);

  const carSlots: NorthToBetuahCarSlot[] = [];
  const bikeSlots: NorthToBetuahBikeSlot[] = [];

  const addCarSlot = (
    x: number,
    z: number,
    rotY: number,
    variant: OpenSourceCarVariant,
    bodyHex: number,
    targetLength: number
  ) => {
    const carRoot = new THREE.Group();
    carRoot.position.set(x, 0.03, z);
    carRoot.rotation.y = rotY;
    const fallbackGroup = new THREE.Group();
    const fbMat = trackMat(new THREE.MeshStandardMaterial({ color: bodyHex, roughness: 0.35, metalness: 0.3 }));
    addBox(fallbackGroup, 1.7, 1.28, targetLength * 0.9, 0, 0.7, 0, fbMat);
    carRoot.add(fallbackGroup);
    zone.add(carRoot);
    carSlots.push({ carRoot, fallbackGroup, variant, bodyHex, targetLength });
  };

  const addShadeTree = (parent: THREE.Object3D, x: number, z: number, scale = 1.0) => {
    addCyl(parent, 0.22 * scale, 0.32 * scale, 3.8 * scale, 8, x, 1.9 * scale, z, trunkMat, true);
    const c1 = new THREE.Mesh(trackGeo(new THREE.DodecahedronGeometry(1.75 * scale, 1)), leafDarkMat);
    c1.position.set(x, 4.6 * scale, z);
    c1.scale.set(1.15, 0.85, 1.15);
    c1.castShadow = true;
    const c2 = new THREE.Mesh(trackGeo(new THREE.DodecahedronGeometry(1.38 * scale, 1)), leafMidMat);
    c2.position.set(x - 0.55 * scale, 5.2 * scale, z + 0.35 * scale);
    parent.add(c1, c2);
  };

  // =========================================================================
  // ATLAS SIGNAGE (BRIKFAST Billboard, "IN DIPATI UKUR 73" Pillar, Menu A-Frame)
  // =========================================================================
  const brikfastTile = signAtlas.addTile(512, 224, (ctx, w, h) => {
    // Left blue promo panel + right bright circular food plates collage (Photos 1, 2, 3!)
    ctx.fillStyle = '#2653a8';
    ctx.fillRect(0, 0, w * 0.46, h);
    ctx.fillStyle = '#e5e7eb';
    ctx.fillRect(w * 0.46, 0, w * 0.54, h);
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 18px Arial, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('Brother Chang', 20, 32);
    ctx.fillStyle = '#fde047';
    ctx.font = '900 36px Arial, sans-serif';
    ctx.fillText('BRIKFAST', 20, 74);
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 15px Arial, sans-serif';
    ctx.fillText('setiap pagi · jam 07.00', 20, 102);
    ctx.fillStyle = '#facc15';
    ctx.font = '900 26px Arial, sans-serif';
    ctx.fillText('Diskon 20%', 20, 142);
    ctx.fillStyle = '#dbeafe';
    ctx.font = '700 14px Arial, sans-serif';
    ctx.fillText('DIMSUM • BAKMI • KOPI', 20, 186);

    // 5 colorful ceramic food bowls on marble backdrop
    const plates: Array<[number, number, number, string, string]> = [
      [296, 62, 34, '#f8fafc', '#d97706'],
      [392, 52, 36, '#f8fafc', '#dc2626'],
      [468, 70, 34, '#f8fafc', '#15803d'],
      [340, 152, 42, '#f8fafc', '#b45309'],
      [444, 158, 36, '#f8fafc', '#ea580c'],
    ];
    for (const [px, py, r, rim, fill] of plates) {
      ctx.beginPath();
      ctx.arc(px, py, r, 0, Math.PI * 2);
      ctx.fillStyle = rim;
      ctx.fill();
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(px, py, r * 0.68, 0, Math.PI * 2);
      ctx.fillStyle = fill;
      ctx.fill();
    }
  });

  const gateInTile = signAtlas.addTile(128, 128, (ctx, w, h) => {
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#0f172a';
    ctx.font = '900 44px Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('IN', w / 2, 52);
    ctx.font = '700 15px Arial, sans-serif';
    ctx.fillText('DIPATI UKUR', w / 2, 82);
    ctx.font = '900 28px Arial, sans-serif';
    ctx.fillText('73', w / 2, 112);
  });

  const aFrameMenuTile = signAtlas.addTile(160, 224, (ctx, w, h) => {
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#2563eb';
    ctx.fillRect(10, 12, w - 20, 56);
    ctx.fillStyle = '#facc15';
    ctx.font = '900 22px Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('BRIKFAST', w / 2, 46);
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 18px Arial, sans-serif';
    ctx.fillText('BROTHER CHANG', w / 2, 102);
    ctx.fillStyle = '#cbd5e1';
    ctx.font = '700 15px Arial, sans-serif';
    ctx.fillText('NO PORK NO LARD', w / 2, 134);
    ctx.fillText('OPEN DAILY', w / 2, 166);
    ctx.fillText('07.00 - 22.00', w / 2, 194);
  });

  // =========================================================================
  // 1. RIGHT SIDE: UTILITY CABINET, IN GATE, SIDE PAVILION & BRIKFAST (localZ = -45.6 .. -53.2)
  // =========================================================================
  const bcRight = new THREE.Group();
  bcRight.name = 'BrotherChangDrivewayAndBrikfast';

  // Concrete transformer pad + utility pole + grey electrical box beside Yamaha booth (Photo 2 center)
  addBox(bcRight, 2.2, 0.24, 2.6, 1.3, 0.12, -46.8, concretePoleMat);
  addBox(bcRight, 0.85, 1.18, 0.95, 1.05, 0.83, -46.4, cabinetBeigeMat, true);
  addCyl(bcRight, 0.12, 0.15, 7.6, 8, 1.15, 3.8, -47.2, concretePoleMat, true);
  // Overhead utility transformer rack & thick black bundled cables continuing South across Brother Chang!
  addBox(bcRight, 0.72, 0.85, 0.85, 1.15, 6.2, -46.6, concretePoleMat);
  for (let cy = 5.15; cy <= 5.65; cy += 0.16) {
    addBox(bcRight, 0.045, 0.045, 29.0, 0.15, cy, -59.5, cableBlackMat);
  }

  // Wide paved driveway & courtyard forecourt across Brother Chang (localX = -0.1 .. 15.0, localZ = -45.8 .. -65.2)
  addBox(bcRight, 15.2, 0.08, 19.6, 7.5, 0.02, -55.5, yardPavingMat);

  // Stone-clad Entrance Pillar "IN / DIPATI UKUR 73" + Sidewalk A-Frame Menu Sign (Photo 1/2/3/4!)
  addBox(bcRight, 0.76, 1.48, 0.76, 0.45, 0.74, -49.9, naturalStoneMat, true);
  addBox(bcRight, 0.84, 0.14, 0.84, 0.45, 1.52, -49.9, creamWallMat);
  addSignPlane(bcRight, 0.56, 0.56, 0.06, 1.12, -49.9, gateInTile);
  // Wooden A-frame chalkboard next to pillar
  const aFront = addSignPlane(bcRight, 0.58, 0.92, -0.18, 0.5, -50.55, aFrameMenuTile, -Math.PI / 2 - 0.14);
  aFront.rotation.x = 0.12;

  // Covered dark-steel right patio / carport bay + blue "BRIKFAST Diskon 20%" billboard (localZ = -46.5 .. -53.2)
  addBox(bcRight, 6.2, 2.95, 6.4, 9.6, 1.48, -49.8, darkSteelMat, true);
  addBox(bcRight, 6.6, 0.35, 6.7, 9.5, 3.05, -49.8, darkSteelMat);
  // Dark interior grillwork & recessed dining glass behind driveway
  addBox(bcRight, 0.12, 2.75, 6.1, 6.55, 1.38, -49.8, glassShopMat);
  // Vivid BRIKFAST food collage billboard mounted on upper steel fascia
  addSignPlane(bcRight, 5.8, 2.15, 6.38, 4.18, -49.8, brikfastTile);

  // Silver/grey sporty Sedan parked in Brother Chang entrance driveway facing Left (-Z) matching Photo 2!
  addCarSlot(4.4, -47.9, Math.PI - 0.08, 'SEDAN', 0xcbd5e1, 4.35);

  zone.add(bcRight);

  // =========================================================================
  // 2. MAIN HERITAGE RESTAURANT: "BROTHER CHANG" & HEDGED LOT (localZ = -50.2 .. -65.0)
  // =========================================================================
  const bcMain = new THREE.Group();
  bcMain.name = 'BrotherChangMainRestaurant';

  // Main plaster body + dark stone plinth wall + deep cool verandah overhang (localZ = -52.8 .. -63.6)
  addBox(bcMain, 10.6, 3.35, 10.6, 12.6, 1.68, -58.2, creamWallMat, true);
  addBox(bcMain, 10.8, 0.85, 10.8, 12.5, 0.44, -58.2, naturalStoneMat);
  // Dark timber window bays & central glass entrance doors under front porch
  for (const wz of [-54.8, -58.2, -61.5]) {
    addBox(bcMain, 0.24, 1.75, 2.6, 7.25, 1.78, wz, woodBrownMat);
    addBox(bcMain, 0.28, 1.38, 2.2, 7.21, 1.78, wz, glassShopMat);
  }
  // White square verandah columns along front terrace (x = 5.45)
  for (const cz of [-53.3, -56.6, -59.8, -63.1]) {
    addBox(bcMain, 0.34, 3.25, 0.34, 5.45, 1.62, cz, creamWallMat, true);
  }
  // Lush potted ornamental green plant at right front porch corner (Photo 1/2/3!)
  const potMesh = new THREE.Mesh(trackGeo(new THREE.DodecahedronGeometry(0.78, 1)), leafMidMat);
  potMesh.position.set(5.45, 0.92, -52.95);
  addCyl(bcMain, 0.34, 0.26, 0.52, 8, 5.45, 0.26, -52.95, creamWallMat);
  bcMain.add(potMesh);

  // Signature Two-Tier Weathered Taupe-Brown Terracotta Hipped Roofs (Photo 1/3/4!)
  const lowerRoofGeo = trackGeo(new THREE.ConeGeometry(8.9, 2.35, 4));
  const lowerRoof = new THREE.Mesh(lowerRoofGeo, roofTaupeMat);
  lowerRoof.rotation.y = Math.PI / 4;
  lowerRoof.scale.set(1.06, 1.0, 1.08);
  lowerRoof.position.set(11.1, 4.35, -58.2);
  lowerRoof.castShadow = true;
  bcMain.add(lowerRoof);

  const upperRoofGeo = trackGeo(new THREE.ConeGeometry(6.8, 2.8, 4));
  const upperRoof = new THREE.Mesh(upperRoofGeo, roofTaupeMat);
  upperRoof.rotation.y = Math.PI / 4;
  upperRoof.scale.set(1.04, 1.0, 1.04);
  upperRoof.position.set(12.3, 6.25, -58.2);
  upperRoof.castShadow = true;
  bcMain.add(upperRoof);

  // Sidewalk Hedge Planter Curb + Lush Trimmed Dark-Green Hedge Row (z = -50.6 .. -65.2)
  addBox(bcMain, 0.72, 0.32, 14.5, 0.45, 0.16, -57.9, naturalStoneMat);
  addBox(bcMain, 0.62, 1.02, 14.2, 0.45, 0.78, -57.9, hedgeGreenMat, true);
  // Iconic Open-Frame Sculpted "BROTHER / CHANG" Letters mounted cleanly right behind the hedge!
  for (const postZ of [-54.4, -60.2]) {
    addBox(bcMain, 0.08, 1.75, 0.08, 0.85, 1.15, postZ, darkSteelMat);
  }
  addSignPlane(bcMain, 5.7, 1.95, 0.82, 1.56, -57.3, brotherChangSignMat);

  // 4 Customer Cars Parked in Front Courtyard (visible right behind BROTHER / CHANG letters, Photo 1!)
  addCarSlot(3.9, -54.8, Math.PI / 2 - 0.1, 'SUV', 0xf8fafc, 4.3); // White SUV
  addCarSlot(3.8, -57.35, Math.PI / 2 + 0.05, 'SUV', 0x363d34, 4.05); // Dark olive compact Jeep/SUV
  addCarSlot(3.95, -60.05, Math.PI / 2 - 0.04, 'SEDAN', 0x1f2937, 4.35); // Dark sedan
  addCarSlot(3.35, -63.45, -Math.PI / 2 + 0.48, 'MPV', 0xe5e7eb, 4.4); // White-silver MPV left

  // Giant Roadside Shade Tree w/ Tanduk Rusa Epiphyte in Square Pit (Photo 1 & 4 left-center!)
  const treeX = -0.68;
  const treeZ = -60.5;
  addBox(bcMain, 1.55, 0.18, 1.55, treeX, 0.09, treeZ, naturalStoneMat);
  addCyl(bcMain, 0.3, 0.42, 6.2, 9, treeX, 3.1, treeZ, trunkMat, true);
  const bigCanopy = new THREE.Mesh(trackGeo(new THREE.DodecahedronGeometry(2.6, 1)), leafDarkMat);
  bigCanopy.position.set(treeX, 6.7, treeZ);
  bigCanopy.scale.set(1.25, 0.88, 1.35);
  bigCanopy.castShadow = true;
  bcMain.add(bigCanopy);
  const fernNest = new THREE.Mesh(trackGeo(new THREE.DodecahedronGeometry(0.42, 0)), mossBrownMat);
  fernNest.position.set(treeX - 0.24, 1.9, treeZ);
  bcMain.add(fernNest);
  for (let f = 0; f < 5; f += 1) {
    const frond = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.13, 0.88, 0.3)), fernGreenMat);
    const angle = (f - 2) * 0.35;
    frond.position.set(treeX - 0.4, 1.62, treeZ + Math.sin(angle) * 0.45);
    frond.rotation.set(angle * 0.6, 0, -0.35);
    bcMain.add(frond);
  }

  // Tall Galvanized Pole w/ Circular Red-White "Dilarang Parkir (P)" Sign (Photos 1, 2, 3, 4!)
  addBox(bcMain, 0.55, 0.36, 0.55, -1.55, 0.18, -53.05, naturalStoneMat);
  addCyl(bcMain, 0.04, 0.045, 3.25, 8, -1.55, 1.65, -53.05, galvSteelMat);
  addSignPlane(bcMain, 0.62, 0.62, -1.59, 2.75, -53.05, noParkingSignMat);

  // Curb Grey Concrete Sphere Bollard & Orange Traffic Cone at South Corner (Photo 4 bottom-left!)
  const cornerSphere = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.28, 10, 8)), cabinetBeigeMat);
  cornerSphere.position.set(-1.35, 0.28, -64.4);
  const cone = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.22, 0.66, 8)), orangeConeMat);
  cone.position.set(-2.05, 0.33, -64.5);
  bcMain.add(cornerSphere, cone);

  zone.add(bcMain);

  // =========================================================================
  // 3. SOUTH HERITAGE NEIGHBOR HOUSE & SHRUB BORDER (localZ = -65.0 .. -75.0, Photos 1 & 4 left!)
  // =========================================================================
  const southNeighbor = new THREE.Group();
  southNeighbor.name = 'BrotherChangSouthGardenHouse';

  addBox(southNeighbor, 0.8, 0.32, 9.6, 0.45, 0.16, -69.8, naturalStoneMat);
  addBox(southNeighbor, 0.72, 1.15, 9.4, 0.5, 0.85, -69.8, hedgeGreenMat, true);
  // Crimson blooming garden shrubs bordering side driveway (Photo 1/4 left!)
  for (const bz of [-65.8, -67.6, -69.4, -71.2, -73.0]) {
    const shrub = new THREE.Mesh(trackGeo(new THREE.DodecahedronGeometry(0.74, 0)), bushRedTipMat);
    shrub.position.set(1.6, 1.28, bz);
    southNeighbor.add(shrub);
  }
  addBox(southNeighbor, 10.0, 3.4, 8.8, 12.2, 1.7, -70.2, creamWallMat, true);
  const redRoof = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(7.6, 2.5, 4)), roofRedMat);
  redRoof.rotation.y = Math.PI / 4;
  redRoof.position.set(12.2, 4.65, -70.2);
  redRoof.castShadow = true;
  southNeighbor.add(redRoof);
  addShadeTree(southNeighbor, 3.2, -68.0, 1.15);

  zone.add(southNeighbor);

  signAtlas.finalize();

  // Distance cull zone spanning localZ = -45.6 .. -75.0 -> world z = -326.8 .. -356.2
  const cullZones: NorthToBetuahCullZone[] = [
    { group: zone, minZ: -357.5, maxZ: -325.5, name: 'BrotherChangDipatiUkurRow' },
  ];

  const dispose = () => {
    signAtlas.dispose();
    geometries.forEach((g) => g.dispose());
    materials.forEach((m) => m.dispose());
    textures.forEach((t) => t.dispose());
  };

  return { group, carSlots, bikeSlots, cullZones, dispose };
}
