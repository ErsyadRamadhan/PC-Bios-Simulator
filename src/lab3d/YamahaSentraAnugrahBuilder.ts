import * as THREE from 'three';
import type {
  NorthToBetuahBikeSlot,
  NorthToBetuahCarSlot,
  NorthToBetuahCullZone,
} from './DipatiUkurNorthToBetuahBuilder';
import { createSignAtlas, type SignAtlasTile } from './signAtlas';
import type { OpenSourceCarVariant } from './OpenSourceCarLoader';
import type { OpenSourceBikeVariant } from './OpenSourceMotorcycleLoader';

export interface YamahaSentraAnugrahHandle {
  group: THREE.Group;
  carSlots: NorthToBetuahCarSlot[];
  bikeSlots: NorthToBetuahBikeSlot[];
  cullZones: NorthToBetuahCullZone[];
  dispose: () => void;
}

// Exact East property edge aligned along DU_BETUAH_S (-41.5, -282.0) -> DU_MULTATULI (-34.16, -375.72).
// Facing East (+X) from Martabak Pecenongan 78 across Jl. Dipati Ukur:
//   - Local -Z (larger |z|, toward Jl. Multatuli) is SCREEN LEFT  (Photo 3: Pos Satpam, Tree + Tanduk Rusa, Service bay)
//   - Local  0 center (-33.5) is SCREEN CENTER (Photo 1: YAMAHA SENTRA ANUGRAH MOTOR + 2 Black Pickups + Folding Gate)
//   - Local +Z (smaller |z|, toward DU_BETUAH_S) is SCREEN RIGHT (Photo 2: Black Gable + Red Car Driveway + White Villa)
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
 * 1:1 Photo-faithful East-side Jl. Dipati Ukur frontage directly across from Martabak Pecenongan 78
 * (DU_BETUAH_S -> DU_MULTATULI, localZ = -2.5 .. -60.0 -> world z ~ -283.8 .. -341.2):
 *  1. White Classic Bandung Residence & Gated Red-Car Driveway (-2.5 .. -19.8, screen right in Photo 2):
 *     - 2-story white villa with upper balcony gallery, brown wood-framed windows, terracotta hipped roof
 *     - Ornamental white pillared fence (with street stencil), sliding black iron gate & Red Hatchback in driveway
 *  2. Black Corrugated Gable Overhang & Yamaha Sentra Anugrah Motor (-19.8 .. -40.2, directly opposite Pecenongan):
 *     - Iconic tall black peaked corrugated gable wing over grey carport divider
 *     - Off-white accordion folding gate ("pintu harmonika") + 5 angled motorcycles on conblock apron
 *     - 2-story silver ACP gridded facade, circular 3D Yamaha badge + bold red YAMAHA + SENTRA ANUGRAH MOTOR
 *     - Glass showroom partition + 2 Black Mini Pickup Trucks backed in + red "SERVICE - SPARE PART" beam
 *     - Twin yellow scooters inside left showroom + chainlink fence w/ "DILARANG MEMBUANG SAMPAH DISINI !!"
 *     - Big sidewalk shade tree in raised square stone tree pit with Tanduk Rusa (staghorn fern) epiphytes
 *  3. Pos Keamanan, Utility Poles & South Bridge (-40.2 .. -60.0, screen left in Photo 3):
 *     - 3 clustered dark utility poles + overhead multi-strand cables + 2 grey concrete sphere bollards ("bola beton")
 *     - Crisp white concrete Pos Satpam with black iron fence & tall leafy shade tree
 *     - Garden wall bridging cleanly South toward Jl. Multatuli
 */
export function buildYamahaSentraAnugrahRow(options: { groundY: number }): YamahaSentraAnugrahHandle {
  const SW_Y = options.groundY;
  const group = new THREE.Group();
  group.name = 'DipatiUkurYamahaOppositeRow';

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
        roughness: opts?.roughness ?? 0.65,
        metalness: opts?.metalness ?? 0.08,
      })
    );
  };

  // =========================================================================
  // SHARED ARCHITECTURAL & PHOTO-MATCHED MATERIALS
  // =========================================================================
  const acpCladdingMat = makePatternMat(
    512,
    512,
    (ctx, w, h) => {
      ctx.fillStyle = '#c9cdd3';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#8b929a';
      for (let y = 0; y < h; y += 128) {
        ctx.fillRect(0, y, w, 4);
      }
      for (let x = 0; x < w; x += 170) {
        ctx.fillRect(x, 0, 3, h);
      }
      ctx.fillStyle = 'rgba(255,255,255,0.16)';
      ctx.fillRect(0, 4, w, 6);
      ctx.fillRect(0, 132, w, 6);
    },
    { repeatX: 2, repeatY: 1, roughness: 0.42, metalness: 0.34 }
  );

  const blackSpandekMat = makePatternMat(
    256,
    256,
    (ctx, w, h) => {
      ctx.fillStyle = '#20242a';
      ctx.fillRect(0, 0, w, h);
      for (let x = 0; x < w; x += 14) {
        ctx.fillStyle = x % 28 === 0 ? '#111317' : 'rgba(255,255,255,0.08)';
        ctx.fillRect(x, 0, 5, h);
      }
    },
    { repeatX: 2, repeatY: 2, roughness: 0.56, metalness: 0.25 }
  );

  const conblockApronMat = makePatternMat(
    256,
    256,
    (ctx, w, h) => {
      ctx.fillStyle = '#8d867e';
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = 'rgba(42,38,34,0.28)';
      ctx.lineWidth = 2;
      for (let r = 0; r < 16; r += 1) {
        const y = r * 16;
        const off = (r % 2) * 16;
        for (let c = 0; c < 8; c += 1) {
          ctx.strokeRect(c * 32 + off, y, 32, 16);
        }
      }
      ctx.fillStyle = 'rgba(241,245,249,0.5)';
      ctx.fillRect(10, 0, 8, h);
    },
    { repeatX: 4, repeatY: 6, roughness: 0.9 }
  );

  const foldingGateMat = makePatternMat(
    256,
    256,
    (ctx, w, h) => {
      ctx.fillStyle = '#cfd3d8';
      ctx.fillRect(0, 0, w, h);
      for (let x = 0; x < w; x += 28) {
        ctx.fillStyle = '#9ba1aa';
        ctx.fillRect(x, 0, 4, h);
        ctx.fillStyle = '#e5e7eb';
        ctx.fillRect(x + 4, 0, 12, h);
      }
      ctx.fillStyle = '#64748b';
      ctx.fillRect(0, 124, w, 6);
    },
    { repeatX: 2, repeatY: 1, roughness: 0.58, metalness: 0.28 }
  );

  const villaRoofMat = makePatternMat(
    256,
    256,
    (ctx, w, h) => {
      ctx.fillStyle = '#624839';
      ctx.fillRect(0, 0, w, h);
      for (let y = 0; y < h; y += 20) {
        ctx.fillStyle = y % 40 === 0 ? 'rgba(0,0,0,0.22)' : 'rgba(255,255,255,0.06)';
        ctx.fillRect(0, y, w, 5);
      }
    },
    { repeatX: 3, repeatY: 3, roughness: 0.86 }
  );

  const whiteWallMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xf1f3f5, roughness: 0.82 }));
  const creamWallMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xe9e4d9, roughness: 0.84 }));
  const greyWallMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x8d9196, roughness: 0.88 }));
  const darkStoneMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x52565c, roughness: 0.9 }));
  const bollardStoneMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x9ca3af, roughness: 0.88 }));
  const darkSteelMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x1d2128, roughness: 0.48, metalness: 0.45 }));
  const galvSteelMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xaab1ba, roughness: 0.42, metalness: 0.46 }));
  const cableBlackMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x121417, roughness: 0.72 }));
  const yamahaRedMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xcc291f, roughness: 0.42, metalness: 0.12 }));
  const chromeMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.22, metalness: 0.75 }));
  const darkInteriorMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x191c20, roughness: 0.92 }));
  const woodBrownMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x4b2f21, roughness: 0.74 }));
  const glassShopMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x243447,
      roughness: 0.14,
      metalness: 0.34,
      transparent: true,
      opacity: 0.58,
    })
  );
  const pickupBlackMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x181a1f, roughness: 0.36, metalness: 0.42 }));
  const pickupTireMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x101214, roughness: 0.88 }));
  const trunkMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x564334, roughness: 0.94 }));
  const mossBrownMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x7c5333, roughness: 0.92 }));
  const fernGreenMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x4d8b31, roughness: 0.78 }));
  const leafDarkMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x265424, roughness: 0.8 }));
  const leafMidMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x3b7631, roughness: 0.76 }));

  // =========================================================================
  // MAIN WORLD-ALIGNED EAST ZONE CONTAINER
  // =========================================================================
  const zone = new THREE.Group();
  zone.name = 'YamahaSentraAnugrahRow';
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

  const addBikeSlot = (
    x: number,
    z: number,
    rotY: number,
    variant: OpenSourceBikeVariant,
    bodyHex: number,
    leanZ: number
  ) => {
    const bikeRoot = new THREE.Group();
    bikeRoot.position.set(x, 0.03, z);
    bikeRoot.rotation.y = rotY;
    const fallbackGroup = new THREE.Group();
    const fbMat = trackMat(new THREE.MeshStandardMaterial({ color: bodyHex, roughness: 0.42, metalness: 0.3 }));
    addBox(fallbackGroup, 0.42, 0.52, 1.45, 0, 0.54, 0, fbMat);
    bikeRoot.add(fallbackGroup);
    zone.add(bikeRoot);
    bikeSlots.push({ bikeRoot, fallbackGroup, variant, bodyHex, leanZ });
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
  // ATLAS SIGNAGE & PHOTO-MATCHED BANNERS (packed onto 1 shared texture!)
  // =========================================================================
  const yamahaBoardTile = signAtlas.addTile(512, 140, (ctx, w, h) => {
    ctx.fillStyle = '#c8ccd2';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = 'rgba(90,96,104,0.5)';
    ctx.lineWidth = 4;
    ctx.strokeRect(2, 2, w - 4, h - 4);
    const cx = 74;
    const cy = h / 2;
    ctx.beginPath();
    ctx.arc(cx, cy, 44, 0, Math.PI * 2);
    ctx.fillStyle = '#b91c1c';
    ctx.fill();
    ctx.lineWidth = 6;
    ctx.strokeStyle = '#e5e7eb';
    ctx.stroke();
    ctx.strokeStyle = '#f8fafc';
    ctx.lineWidth = 5;
    for (const ang of [-Math.PI / 2, -Math.PI / 2 + (2 * Math.PI) / 3, -Math.PI / 2 - (2 * Math.PI) / 3]) {
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + Math.cos(ang) * 34, cy + Math.sin(ang) * 34);
      ctx.stroke();
    }
    ctx.fillStyle = '#d43f21';
    ctx.font = '900 72px Arial, sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('YAMAHA', 132, cy + 4);
  });

  const sentraSubTile = signAtlas.addTile(512, 64, (ctx, w, h) => {
    ctx.fillStyle = '#c9cdd3';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#181a1f';
    ctx.font = '800 32px Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('SENTRA ANUGRAH MOTOR', w / 2, h / 2);
  });

  const serviceHeaderTile = signAtlas.addTile(512, 64, (ctx, w, h) => {
    ctx.fillStyle = '#cc291f';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 30px Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('SERVICE - SPARE PART', w / 2, h / 2);
  });

  const dilarangTile = signAtlas.addTile(320, 140, (ctx, w, h) => {
    ctx.fillStyle = '#facc15';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#713f12';
    ctx.lineWidth = 6;
    ctx.strokeRect(4, 4, w - 8, h - 8);
    ctx.fillStyle = '#18181b';
    ctx.font = '900 28px Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('DILARANG', w / 2, 42);
    ctx.font = '700 20px Arial, sans-serif';
    ctx.fillText('MEMBUANG SAMPAH', w / 2, 76);
    ctx.font = '900 30px Arial, sans-serif';
    ctx.fillText('DISINI !!', w / 2, 114);
  });

  const posKeamananTile = signAtlas.addTile(320, 72, (ctx, w, h) => {
    ctx.fillStyle = '#e5e7eb';
    ctx.fillRect(0, 0, w, h);
    // Repeated Photo-2 motifs: [NO badge] [orange jumping tiger] [NO PORK / NO LARD]
    ctx.fillStyle = '#475569';
    ctx.beginPath();
    ctx.arc(36, h / 2, 18, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 16px Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('NO', 36, h / 2);

    ctx.fillStyle = '#c26b2a';
    ctx.fillRect(80, h / 2 - 12, 34, 20);
    ctx.fillRect(108, h / 2 - 18, 12, 12);

    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 3;
    ctx.strokeRect(140, 12, 152, 48);
    ctx.fillStyle = '#1e293b';
    ctx.font = '900 22px Arial, sans-serif';
    ctx.fillText('NO', 166, h / 2);
    ctx.font = '800 15px Arial, sans-serif';
    ctx.fillText('PORK', 238, 24);
    ctx.fillText('LARD', 238, 48);
  });

  const pillarGraffitiTile = signAtlas.addTile(160, 220, (ctx, w, h) => {
    ctx.fillStyle = '#eceef0';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 4;
    ctx.font = 'italic 900 34px Arial, sans-serif';
    ctx.fillStyle = '#334155';
    ctx.fillText('DU', 34, 80);
    ctx.strokeText('BDG', 28, 130);
    ctx.font = '800 22px Arial, sans-serif';
    ctx.fillText('X.87', 52, 175);
  });

  // =========================================================================
  // 1. NORTH CLASSIC WHITE VILLA & GATED RED-CAR DRIVEWAY (localZ = -1.5 .. -19.8, Photo 2 right!)
  // =========================================================================
  const whiteVilla = new THREE.Group();
  whiteVilla.name = 'YamahaSouthDrivewayAndWhiteVilla';

  // Low garden wall seam bridging from WARUNG NASI & ES KELAPA DU (z = -282.0) to Villa corner (-3.0)
  addBox(whiteVilla, 0.25, 1.9, 2.2, 0.28, 0.95, -1.5, whiteWallMat, true);

  // Ornamental White Pillared Fence & Stenciled Corner Pillar beside corner pole (Photo 2!)
  for (const pz of [-3.0, -6.6, -10.2, -13.6, -15.8]) {
    addBox(whiteVilla, 0.48, 2.55, 0.48, 0.28, 1.28, pz, whiteWallMat, true);
    addBox(whiteVilla, 0.56, 0.16, 0.56, 0.28, 2.6, pz, whiteWallMat);
  }
  addSignPlane(whiteVilla, 0.48, 1.9, 0.02, 1.15, -15.8, pillarGraffitiTile);
  addBox(whiteVilla, 0.18, 0.65, 13.0, 0.28, 0.34, -9.4, whiteWallMat);
  addBox(whiteVilla, 0.08, 0.08, 13.0, 0.28, 2.18, -9.4, whiteWallMat);
  for (let pz = -3.3; pz >= -15.5; pz -= 0.28) {
    addBox(whiteVilla, 0.04, 1.65, 0.04, 0.28, 1.38, pz, whiteWallMat);
  }
  addCyl(whiteVilla, 0.075, 0.095, 6.8, 7, -0.05, 3.4, -16.0, cableBlackMat);

  // Small covered vintage outbuilding beside the driveway wall (Photo 2 center-right)
  addBox(whiteVilla, 4.6, 2.45, 3.4, 5.2, 1.22, -13.9, creamWallMat, true);
  addBox(whiteVilla, 5.0, 0.85, 3.8, 5.2, 2.8, -13.9, villaRoofMat, true);

  // Grand 2-Story Classic White Bandung Residence (x = 7.0 .. 18.2, z = -3.0 .. -16.0)
  addBox(whiteVilla, 11.2, 6.9, 13.0, 12.6, 3.45, -9.5, whiteWallMat, true);
  addBox(whiteVilla, 2.2, 0.28, 12.6, 6.2, 3.45, -9.5, whiteWallMat, true);
  addBox(whiteVilla, 0.1, 0.92, 12.4, 5.15, 4.05, -9.5, whiteWallMat);
  for (const colZ of [-3.7, -7.5, -11.5, -15.3]) {
    addBox(whiteVilla, 0.42, 6.8, 0.42, 5.3, 3.4, colZ, whiteWallMat, true);
  }
  for (const wz of [-5.5, -9.5, -13.5]) {
    addBox(whiteVilla, 0.16, 1.65, 2.4, 6.95, 5.15, wz, woodBrownMat);
    addBox(whiteVilla, 0.2, 1.35, 2.1, 6.91, 5.15, wz, glassShopMat);
  }
  const hipRoofGeo = trackGeo(new THREE.ConeGeometry(9.2, 2.75, 4));
  const hipRoof = new THREE.Mesh(hipRoofGeo, villaRoofMat);
  hipRoof.rotation.y = Math.PI / 4;
  hipRoof.scale.set(1.0, 1.0, 0.96);
  hipRoof.position.set(12.2, 8.2, -9.5);
  hipRoof.castShadow = true;
  whiteVilla.add(hipRoof);
  addShadeTree(whiteVilla, 3.4, -5.8, 1.15);

  // Grey concrete driveway lane (z = -16.0 .. -19.8) + sliding black iron gate + Red Hatchback (Photo 2!)
  addBox(whiteVilla, 12.2, 0.08, 3.8, 6.0, 0.02, -17.9, conblockApronMat);
  addBox(whiteVilla, 11.4, 2.35, 0.24, 5.8, 1.18, -16.15, greyWallMat, true);
  addBox(whiteVilla, 11.4, 2.35, 0.26, 5.8, 1.18, -19.75, greyWallMat, true);
  addCyl(whiteVilla, 0.04, 0.045, 0.95, 8, -0.25, 0.48, -16.5, darkSteelMat);
  // Sliding iron gate leaf parked open on South half (-19.75 .. -18.55), keeping driveway exit wide open!
  addBox(whiteVilla, 0.08, 1.45, 1.2, 0.22, 0.75, -19.15, darkSteelMat);
  for (let gz = -19.65; gz <= -18.65; gz += 0.2) {
    addBox(whiteVilla, 0.05, 1.42, 0.04, 0.22, 0.74, gz, darkSteelMat);
  }
  addCarSlot(4.4, -17.45, Math.PI / 2 + 0.06, 'HATCHBACK', 0xdc2626, 4.0);

  zone.add(whiteVilla);

  // =========================================================================
  // 2. YAMAHA SENTRA ANUGRAH MOTOR & BLACK GABLE (localZ = -19.8 .. -40.5, Photos 1 & 2)
  // =========================================================================
  const yamaha = new THREE.Group();
  yamaha.name = 'YamahaSentraAnugrahMotor';

  // Far-Right Peaked Black Corrugated Gable Overhanging Wing (localZ = -19.8 .. -24.0, Photos 1 & 2!)
  const gableShape = new THREE.Shape();
  gableShape.moveTo(-2.1, 0);
  gableShape.lineTo(2.1, 0);
  gableShape.lineTo(2.1, 2.95);
  gableShape.lineTo(0, 5.65);
  gableShape.lineTo(-2.1, 2.95);
  gableShape.closePath();
  const gableGeo = trackGeo(
    new THREE.ExtrudeGeometry(gableShape, {
      depth: 7.4,
      bevelEnabled: false,
      steps: 1,
    })
  );
  const gableMesh = new THREE.Mesh(gableGeo, blackSpandekMat);
  gableMesh.rotation.y = Math.PI / 2;
  gableMesh.position.set(4.65, 2.85, -21.9);
  gableMesh.castShadow = true;
  gableMesh.receiveShadow = true;
  yamaha.add(gableMesh);
  addBox(yamaha, 0.35, 2.85, 4.1, 12.1, 1.425, -21.9, darkInteriorMat);

  // Main Yamaha Conblock Forecourt Apron (localZ = -24.0 .. -40.5 -> centered dead across from Pecenongan!)
  addBox(yamaha, 5.95, 0.08, 16.5, 2.9, 0.02, -32.25, conblockApronMat);

  // Main 2-Story Building Volume & Silver-Grey Metallic ACP Cladding Facade (localZ = -24.0 .. -40.5)
  addBox(yamaha, 9.2, 7.45, 16.5, 12.1, 3.725, -32.25, creamWallMat, true);
  addBox(yamaha, 2.0, 3.05, 16.3, 6.5, 1.52, -32.25, darkInteriorMat);
  addBox(yamaha, 2.4, 4.3, 16.5, 6.6, 5.3, -32.25, acpCladdingMat, true);
  addBox(yamaha, 2.6, 0.18, 16.65, 6.65, 7.52, -32.25, galvSteelMat);

  // Raised Upper-Right 3D YAMAHA Placard & Emblem + "SENTRA ANUGRAH MOTOR" (Photo 1 center-right!)
  // Placard z in [-33.0, -27.2], center = -30.1; left circular emblem u = 74/512 -> world localZ = -32.16!
  addBox(yamaha, 0.28, 1.48, 5.8, 5.28, 5.95, -30.1, acpCladdingMat, true);
  addSignPlane(yamaha, 5.68, 1.38, 5.12, 5.95, -30.1, yamahaBoardTile);
  const badgeRing = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.46, 0.46, 0.14, 16)), yamahaRedMat);
  badgeRing.rotation.z = Math.PI / 2;
  badgeRing.position.set(5.16, 5.95, -32.12);
  const badgeRim = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.44, 0.045, 8, 18)), chromeMat);
  badgeRim.rotation.y = Math.PI / 2;
  badgeRim.position.set(5.1, 5.95, -32.12);
  yamaha.add(badgeRing, badgeRim);
  addSignPlane(yamaha, 5.5, 0.52, 5.38, 4.82, -30.1, sentraSubTile);

  // Ground-Floor Structural Columns
  for (const cz of [-24.15, -29.15, -33.15, -36.95, -40.35]) {
    addBox(yamaha, 0.36, 3.2, 0.36, 5.65, 1.6, cz, galvSteelMat);
  }
  // Left Service & Showroom Red Fascia Header ("SERVICE - SPARE PART", screen left = -Z!)
  addBox(yamaha, 0.34, 0.56, 7.35, 5.38, 3.05, -36.8, yamahaRedMat, true);
  addSignPlane(yamaha, 7.2, 0.48, 5.19, 3.05, -36.8, serviceHeaderTile);

  // Center Aluminum-Framed Glass Showroom Office Partition (localZ = -29.15 .. -33.15)
  addBox(yamaha, 0.1, 2.85, 3.85, 5.75, 1.45, -31.15, glassShopMat);
  for (const mz of [-29.3, -30.55, -31.85, -33.0]) {
    addBox(yamaha, 0.14, 2.85, 0.06, 5.75, 1.45, mz, galvSteelMat);
  }
  addBox(yamaha, 0.14, 0.08, 3.9, 5.75, 1.5, -31.15, galvSteelMat);

  // Right Bay Wide White Accordion Folding Gate ("pintu harmonika", localZ = -24.15 .. -29.15)
  addBox(yamaha, 0.18, 2.95, 4.88, 5.68, 1.48, -26.65, foldingGateMat, true);

  // Big Left Sidewalk Tree in Raised Square Stone Pit + Tanduk Rusa Staghorn Fern Epiphyte! (Photos 1 & 3)
  const treeX = -0.68;
  const treeZ = -37.75;
  addBox(yamaha, 1.55, 0.18, 1.55, treeX, 0.09, treeZ, darkStoneMat);
  addCyl(yamaha, 0.31, 0.44, 6.2, 9, treeX, 3.1, treeZ, trunkMat, true);
  const bigCanopy = new THREE.Mesh(trackGeo(new THREE.DodecahedronGeometry(2.65, 1)), leafDarkMat);
  bigCanopy.position.set(treeX, 6.7, treeZ);
  bigCanopy.scale.set(1.25, 0.88, 1.35);
  bigCanopy.castShadow = true;
  const sideCanopy = new THREE.Mesh(trackGeo(new THREE.DodecahedronGeometry(2.05, 1)), leafMidMat);
  sideCanopy.position.set(treeX - 0.85, 6.1, treeZ - 0.9);
  yamaha.add(bigCanopy, sideCanopy);
  const nestMesh = new THREE.Mesh(trackGeo(new THREE.DodecahedronGeometry(0.46, 0)), mossBrownMat);
  nestMesh.position.set(treeX - 0.25, 1.95, treeZ);
  nestMesh.scale.set(0.85, 0.95, 1.1);
  yamaha.add(nestMesh);
  for (let f = 0; f < 6; f += 1) {
    const frond = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.14, 0.95, 0.34)), fernGreenMat);
    const angle = (f - 2.5) * 0.34;
    frond.position.set(treeX - 0.42, 1.65 - Math.abs(f - 2.5) * 0.06, treeZ + Math.sin(angle) * 0.48);
    frond.rotation.set(angle * 0.6, 0, -0.35);
    yamaha.add(frond);
  }

  // Left Galvanized Steel Fence Gate & Yellow Banner "DILARANG MEMBUANG SAMPAH DISINI !!"
  addBox(yamaha, 0.1, 1.7, 2.75, 0.18, 0.85, -39.1, galvSteelMat);
  for (let fz = -40.3; fz <= -37.9; fz += 0.24) {
    addBox(yamaha, 0.05, 1.65, 0.04, 0.18, 0.85, fz, galvSteelMat);
  }
  addSignPlane(yamaha, 1.65, 0.72, 0.11, 1.15, -39.15, dilarangTile);

  // 2 Photo-Matched Black Mini Pickup Trucks Backed into Center Driveway (Photo 1!)
  for (const truckZ of [-35.15, -32.65]) {
    const truck = new THREE.Group();
    truck.position.set(2.8, 0, truckZ);
    addBox(truck, 1.92, 0.42, 1.46, -0.45, 0.62, 0, pickupBlackMat, true);
    addBox(truck, 1.92, 0.34, 0.08, -0.45, 0.98, 0.7, pickupBlackMat);
    addBox(truck, 1.92, 0.34, 0.08, -0.45, 0.98, -0.7, pickupBlackMat);
    addBox(truck, 0.08, 0.34, 1.46, -1.38, 0.98, 0, pickupBlackMat);
    addBox(truck, 0.05, 0.1, 0.24, -1.42, 0.56, 0.5, yamahaRedMat);
    addBox(truck, 0.05, 0.1, 0.24, -1.42, 0.56, -0.5, yamahaRedMat);
    addBox(truck, 1.28, 1.22, 1.44, 1.05, 1.02, 0, pickupBlackMat, true);
    addBox(truck, 0.12, 0.54, 1.28, 1.66, 1.25, 0, glassShopMat);
    for (const wx of [-0.72, 1.1]) {
      for (const wz of [-0.66, 0.66]) {
        const wheel = addCyl(truck, 0.28, 0.28, 0.18, 12, wx, 0.28, wz, pickupTireMat);
        wheel.rotation.x = Math.PI / 2;
      }
    }
    yamaha.add(truck);
  }

  // 5 Parked Motorcycles angled in front of White Folding Gate + 2 Yellow Scooters inside Showroom Bay (Photo 1)
  addBikeSlot(2.35, -28.45, -Math.PI / 2 - 0.32, 'SPORT', 0x1e293b, 0.09);
  addBikeSlot(2.95, -27.75, -Math.PI / 2 - 0.38, 'MATIC', 0x0f172a, 0.09);
  addBikeSlot(2.55, -26.85, -Math.PI / 2 - 0.34, 'MAXI', 0x1f2937, 0.09);
  addBikeSlot(3.45, -26.15, -Math.PI / 2 - 0.4, 'STREET', 0xdc2626, 0.09);
  addBikeSlot(2.25, -25.35, -Math.PI / 2 - 0.35, 'MAXI', 0x111827, 0.09);
  // Twin yellow Fazzio/Scoopy display bikes visible inside left showroom opening
  addBikeSlot(5.85, -37.8, -Math.PI / 2 + 0.12, 'SCOOPY_RETRO', 0xfacc15, 0.04);
  addBikeSlot(5.85, -36.95, -Math.PI / 2 + 0.12, 'SCOOPY_RETRO', 0xfacc15, 0.04);

  zone.add(yamaha);

  // =========================================================================
  // 3. UTILITY POLE CLUSTER & BROTHER CHANG BOOTH (localZ = -40.5 .. -45.6, Photos 2 & 3!)
  // =========================================================================
  const southSecurity = new THREE.Group();
  southSecurity.name = 'YamahaLeftPosSatpamAndPoles';

  // 2 Iconic grey spherical concrete sidewalk bollards ("bola beton") + 3 clustered dark utility poles
  for (const bz of [-40.85, -41.55]) {
    const bola = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.28, 10, 8)), bollardStoneMat);
    bola.position.set(-0.42, 0.28, bz);
    southSecurity.add(bola);
  }
  for (const pz of [-40.45, -40.95, -41.45]) {
    addCyl(southSecurity, 0.085, 0.11, 7.2, 7, -0.15, 3.6, pz, cableBlackMat, true);
  }
  addBox(southSecurity, 0.28, 0.45, 0.28, -0.18, 4.4, -40.9, darkSteelMat);
  addBox(southSecurity, 0.22, 0.34, 0.22, -0.15, 3.7, -40.4, galvSteelMat);
  // Multi-strand overhead black cables spanning straight across Yamaha & White Villa frontage
  for (let cy = 5.15; cy <= 5.65; cy += 0.16) {
    addBox(southSecurity, 0.045, 0.045, 39.5, -0.15, cy, -21.2, cableBlackMat);
  }

  // Photo-exact "NO PORK NO LARD" Dark-Grey & White Booth beside Yamaha utility poles (Photos 2, 3, 4!)
  addBox(southSecurity, 2.75, 1.72, 3.35, 1.55, 0.86, -43.9, darkStoneMat, true);
  addBox(southSecurity, 2.75, 0.72, 3.35, 1.55, 2.08, -43.9, whiteWallMat, true);
  addBox(southSecurity, 3.15, 0.46, 3.75, 1.38, 2.66, -43.9, whiteWallMat, true);
  addSignPlane(southSecurity, 3.55, 0.4, -0.21, 2.66, -43.9, posKeamananTile);
  addSignPlane(southSecurity, 2.95, 0.4, 1.38, 2.66, -42.0, posKeamananTile, 0);
  addSignPlane(southSecurity, 2.95, 0.4, 1.38, 2.66, -45.8, posKeamananTile, Math.PI);
  addBox(southSecurity, 0.14, 0.92, 2.2, 0.16, 1.48, -43.9, glassShopMat);
  addBox(southSecurity, 0.14, 0.92, 2.2, 1.55, 1.48, -45.59, glassShopMat);
  addShadeTree(southSecurity, 0.85, -42.1, 1.25);

  zone.add(southSecurity);

  signAtlas.finalize();

  // World Z span of Villa + Yamaha + NO PORK LARD booth (seamlessly meets BrotherChang at localZ = -45.6)
  const cullZones: NorthToBetuahCullZone[] = [
    { group: zone, minZ: -329.5, maxZ: -280.5, name: 'YamahaSentraAnugrahRow' },
  ];

  const dispose = () => {
    signAtlas.dispose();
    geometries.forEach((g) => g.dispose());
    materials.forEach((m) => m.dispose());
    textures.forEach((t) => t.dispose());
  };

  return { group, carSlots, bikeSlots, cullZones, dispose };
}
