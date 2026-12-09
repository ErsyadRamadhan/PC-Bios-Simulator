import * as THREE from 'three';
import { createSignTextureBinder } from './signTextureLoader';
import {
  createBotanicalFoliageMaterial,
  createBotanicalLeafClusterTexture,
  createCrossedBotanicalCardGeometry,
} from './CourtyardVisualAssets';

export interface MasjidSouthKiosksOptions {
  swY: number;
}

export interface MasjidSouthBikeSlot {
  bikeRoot: THREE.Group;
  fallbackGroup: THREE.Group;
  variant: 'MATIC' | 'MAXI' | 'SCOOPY_RETRO';
  bodyHex: number;
  leanZ: number;
}

export interface MasjidSouthKiosksHandle {
  group: THREE.Group;
  bikeSlots: MasjidSouthBikeSlot[];
  dispose: () => void;
}

function makeCanvasTexture(
  textures: THREE.Texture[],
  w: number,
  h: number,
  draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void,
  repeatX = 1,
  repeatY = 1
): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  let ctx: CanvasRenderingContext2D | null = null;
  try {
    ctx = canvas.getContext('2d');
  } catch {
    ctx = null;
  }
  if (!ctx) return null;
  draw(ctx, w, h);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  if (repeatX !== 1 || repeatY !== 1) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
  }
  tex.needsUpdate = true;
  textures.push(tex);
  return tex;
}

/**
 * 1:1 Photo-matched continuous row of 7 real Jl. Dipati Ukur storefronts & street carts
 * immediately South (left when facing West) of Masjid Baiturrahman (z = +8.80 .. +33.40),
 * connecting seamlessly into Canon imageRUNNER Digital Copier at z = +33.40:
 *  1. Fotokopi / Soccer Cell + Notaris Dedeh Aminah, S.H. / PPAT + Batagor Du Papi cart (z = 8.80..11.10)
 *  2. Raja Laundry + Teh Cap Poci Es Teh booth (z = 11.10..13.00)
 *  3. Bolu Susu Lembang (z = 13.00..15.80)
 *  4. Yulinda Photocopy & YOMA Computer & Fotocopy (z = 15.80..20.40)
 *  5. Warung Enggal 3 (GGSP) + Alley Tree + Gerobak Tahu Bulat Basmut (z = 20.40..24.00)
 *  6. WNM Warung Nasi & Mie (z = 24.00..27.20)
 *  7. Warung Lina (Gudang Garam De Luxe + pink Bright Gas + mineral gallons) (z = 27.20..29.20)
 *  8. haus! (Buka 24 Hour / Dine In) + L2 Kios Ayam Goreng Neng Lon & neng Laundry (z = 29.20..33.40)
 */
export function buildMasjidSouthKiosks(
  options: MasjidSouthKiosksOptions
): MasjidSouthKiosksHandle {
  const { swY: SW_Y } = options;
  const group = new THREE.Group();
  group.name = 'MasjidSouthKiosks';

  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];
  const textures: THREE.Texture[] = [];
  const bikeSlots: MasjidSouthBikeSlot[] = [];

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
  const signBinder = createSignTextureBinder(trackTex);

  const makeStdMat = (
    params: THREE.MeshStandardMaterialParameters,
    tex?: THREE.Texture | null
  ): THREE.MeshStandardMaterial => {
    const matParams: THREE.MeshStandardMaterialParameters = { ...params };
    if (tex) {
      matParams.map = tex;
    }
    return trackMat(new THREE.MeshStandardMaterial(matParams));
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
    const m = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w, h, d)), mat);
    m.position.set(x, y, z);
    if (name) m.name = name;
    m.castShadow = false;
    m.receiveShadow = true;
    parent.add(m);
    return m;
  };

  const addEastPlane = (
    parent: THREE.Object3D,
    w: number,
    h: number,
    x: number,
    y: number,
    z: number,
    mat: THREE.Material,
    name?: string
  ): THREE.Mesh => {
    const p = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(w, h)), mat);
    p.position.set(x, y, z);
    p.rotation.y = Math.PI / 2;
    if (name) p.name = name;
    parent.add(p);
    return p;
  };

  // Shared materials & procedural textures
  const zincTex = makeCanvasTexture(
    textures,
    256,
    256,
    (ctx, w, h) => {
      ctx.fillStyle = '#7e8791';
      ctx.fillRect(0, 0, w, h);
      for (let x = 0; x < w; x += 14) {
        ctx.fillStyle = 'rgba(255,255,255,0.16)';
        ctx.fillRect(x, 0, 5, h);
        ctx.fillStyle = 'rgba(22,26,32,0.24)';
        ctx.fillRect(x + 7, 0, 4, h);
      }
      ctx.fillStyle = 'rgba(122, 68, 36, 0.22)';
      ctx.fillRect(0, h * 0.58, w, h * 0.42);
    },
    3,
    1
  );
  const zincRoofMat = makeStdMat({ color: 0xffffff, roughness: 0.78, metalness: 0.32 }, zincTex);

  const batakoTex = makeCanvasTexture(
    textures,
    256,
    256,
    (ctx, w, h) => {
      ctx.fillStyle = '#7c7b74';
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = '#4e4d47';
      ctx.lineWidth = 3;
      const rows = 8;
      const rh = h / rows;
      for (let r = 0; r < rows; r += 1) {
        const y = r * rh;
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
        ctx.stroke();
        const off = r % 2 === 0 ? 0 : 32;
        for (let x = off; x < w; x += 64) {
          ctx.beginPath();
          ctx.moveTo(x, y);
          ctx.lineTo(x, y + rh);
          ctx.stroke();
        }
      }
    },
    2,
    2
  );
  const batakoMat = makeStdMat({ color: 0xffffff, roughness: 0.92 }, batakoTex);

  const shutterGreenGraffitiTex = makeCanvasTexture(textures, 256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#14533c';
    ctx.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 12) {
      ctx.fillStyle = 'rgba(0,0,0,0.22)';
      ctx.fillRect(0, y, w, 3);
    }
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(w * 0.48, h * 0.62, 46, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(w * 0.38, h * 0.28, 16, 36, -0.15, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(w * 0.6, h * 0.28, 16, 34, 0.15, 0, Math.PI * 2);
    ctx.stroke();
  });
  const shutterGreenMat = makeStdMat({ color: 0xffffff, roughness: 0.65, metalness: 0.35 }, shutterGreenGraffitiTex);

  const tileRoofTex = makeCanvasTexture(
    textures,
    256,
    256,
    (ctx, w, h) => {
      ctx.fillStyle = '#8b4528';
      ctx.fillRect(0, 0, w, h);
      for (let y = 0; y < h; y += 22) {
        ctx.fillStyle = 'rgba(42,16,8,0.34)';
        ctx.fillRect(0, y, w, 5);
        for (let x = 0; x < w; x += 28) {
          ctx.fillStyle = 'rgba(255,214,180,0.14)';
          ctx.fillRect(x + 4, y + 5, 16, 12);
        }
      }
    },
    3,
    2
  );
  const terracottaRoofMat = makeStdMat({ color: 0xffffff, roughness: 0.86 }, tileRoofTex);

  const wnmRibbedTex = makeCanvasTexture(
    textures,
    256,
    256,
    (ctx, w, h) => {
      ctx.fillStyle = '#c5a22a';
      ctx.fillRect(0, 0, w, h);
      for (let x = 0; x < w; x += 14) {
        ctx.fillStyle = 'rgba(255,244,194,0.18)';
        ctx.fillRect(x, 0, 5, h);
        ctx.fillStyle = 'rgba(65,48,8,0.22)';
        ctx.fillRect(x + 7, 0, 5, h);
      }
    },
    3,
    1
  );
  const wnmYellowCladMat = makeStdMat({ color: 0xffffff, roughness: 0.56, metalness: 0.25 }, wnmRibbedTex);

  const rosterBlockTex = makeCanvasTexture(
    textures,
    256,
    256,
    (ctx, w, h) => {
      ctx.fillStyle = '#e8e2d3';
      ctx.fillRect(0, 0, w, h);
      const cell = 32;
      for (let y = 0; y < h; y += cell) {
        for (let x = 0; x < w; x += cell) {
          ctx.fillStyle = '#5c5549';
          ctx.fillRect(x + 6, y + 6, cell - 12, cell - 12);
        }
      }
    },
    2,
    2
  );
  const rosterBlockMat = makeStdMat({ color: 0xffffff, roughness: 0.84 }, rosterBlockTex);

  const creamPlasterMat = makeStdMat({ color: 0xe6e0d2, roughness: 0.84 });
  const whiteWallMat = makeStdMat({ color: 0xf4f5f7, roughness: 0.72 });
  const yomaYellowWallMat = makeStdMat({ color: 0xb7a648, roughness: 0.88 });
  const steelDarkMat = makeStdMat({ color: 0x262b33, roughness: 0.5, metalness: 0.65 });
  const silverPoleMat = makeStdMat({ color: 0xcbd5e1, roughness: 0.34, metalness: 0.74 });
  const darkWoodMat = makeStdMat({ color: 0x3b2618, roughness: 0.82 });
  const darkInteriorMat = makeStdMat({ color: 0x181c22, roughness: 0.92 });
  const warmInteriorMat = makeStdMat({ color: 0xe2d9c8, roughness: 0.8 });
  const glassMat = makeStdMat({
    color: 0xbfd7ea,
    roughness: 0.14,
    metalness: 0.38,
    transparent: true,
    opacity: 0.56,
  });
  const navyBlueMat = makeStdMat({ color: 0x16264d, roughness: 0.44 });
  const gopayBlueMat = makeStdMat({ color: 0x0ea5e9, roughness: 0.36 });
  const vivanRedMat = makeStdMat({ color: 0xc81e1e, roughness: 0.34 });
  const pociOrangeMat = makeStdMat({ color: 0xea8a1a, roughness: 0.45 });
  const redPlasticMat = makeStdMat({ color: 0xdc2626, roughness: 0.48 });
  const pinkGasMat = makeStdMat({ color: 0xd93878, roughness: 0.42, metalness: 0.18 });
  const greenGasMat = makeStdMat({ color: 0x65a30d, roughness: 0.46, metalness: 0.18 });
  const aquaBlueMat = makeStdMat({ color: 0x1d6fb8, roughness: 0.22, metalness: 0.12 });
  const hausPinkMat = makeStdMat({ color: 0xc0327c, roughness: 0.38 });
  const redFlagMat = makeStdMat({ color: 0xdc2626, roughness: 0.72, side: THREE.DoubleSide });
  const whiteFlagMat = makeStdMat({ color: 0xf8fafc, roughness: 0.72, side: THREE.DoubleSide });
  const tireMat = makeStdMat({ color: 0x1b1e23, roughness: 0.9 });
  const frameBlueMat = makeStdMat({ color: 0x1d4e89, roughness: 0.54 });

  // Reusable helper to place drivable parked GLB motorcycle slots cleanly on the sidewalk apron
  const addParkedScooter = (
    parent: THREE.Object3D,
    x: number,
    z: number,
    rotY: number,
    bodyHex: number,
    variant: 'MATIC' | 'MAXI' | 'SCOOPY_RETRO' = 'MATIC'
  ) => {
    const bikeRoot = new THREE.Group();
    bikeRoot.position.set(x, SW_Y, z);
    bikeRoot.rotation.y = rotY;
    const fallbackGroup = new THREE.Group();
    const fbMat = makeStdMat({ color: bodyHex, roughness: 0.4, metalness: 0.3 });
    addBox(fallbackGroup, 0.44, 0.48, 1.32, 0, 0.52, 0, fbMat);
    bikeRoot.add(fallbackGroup);
    parent.add(bikeRoot);
    bikeSlots.push({ bikeRoot, fallbackGroup, variant, bodyHex, leanZ: 0.085 });
  };

  // Building frontage sits flush at frontX = -47.2 (matches MasjidBaiturrahman & OppositeKiosks)
  const frontX = -47.2;

  // =========================================================================
  // UNIT 1A: FOTOKOPI / SOCCER CELL + NOTARIS DEDEH AMINAH, S.H. + BATAGOR DU PAPI (z = 8.80..11.00)
  // =========================================================================
  const unit1a = new THREE.Group();
  unit1a.name = 'KiosNotarisSoccerCellBatagor';
  const z1a = 9.9;

  // Main shell + recessed open photocopy counter interior
  addBox(unit1a, 9.0, 3.6, 2.2, frontX - 4.5, SW_Y + 1.8, z1a, batakoMat);
  addBox(unit1a, 1.4, 2.5, 1.8, frontX - 0.65, SW_Y + 1.25, z1a, darkInteriorMat);
  // Glass display counter inside shopfront
  addBox(unit1a, 0.52, 0.92, 1.55, frontX - 0.35, SW_Y + 0.46, z1a, glassMat);
  addBox(unit1a, 0.54, 0.06, 1.58, frontX - 0.35, SW_Y + 0.94, z1a, silverPoleMat);
  // Sloped corrugated zinc awning + steel posts
  const awning1a = addBox(unit1a, 1.85, 0.08, 2.2, frontX + 0.85, SW_Y + 2.75, z1a, zincRoofMat);
  awning1a.rotation.z = -0.14;
  addBox(unit1a, 0.06, 2.68, 0.06, frontX + 1.65, SW_Y + 1.34, 8.95, steelDarkMat);

  // Blue GoPay Photocopy overhang banner
  const gopayCopyTex = makeCanvasTexture(textures, 512, 128, (ctx, w, h) => {
    ctx.fillStyle = '#1d4ed8';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 38px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('gopay  •  PHOTOCOPY & ATK', w * 0.5, 76);
  });
  const gopayCopyMat = makeStdMat({ color: 0xffffff, roughness: 0.55 }, gopayCopyTex);
  addEastPlane(unit1a, 2.05, 0.52, frontX + 1.68, SW_Y + 2.38, z1a, gopayCopyMat);
  // Protruding cyan GoPay badge
  addBox(unit1a, 0.42, 0.46, 0.1, frontX + 1.68, SW_Y + 2.65, 10.55, gopayBlueMat);

  // Protruding red vertical VIVAN / SOCCER CELL lightbox near Masjid Baiturrahman border
  const vivanTex = makeCanvasTexture(textures, 192, 384, (ctx, w, h) => {
    ctx.fillStyle = '#b91c1c';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#f8fafc';
    ctx.font = '900 42px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('VIVAN', w * 0.5, 140);
    ctx.fillStyle = '#111827';
    ctx.fillRect(0, h - 72, w, 72);
    ctx.fillStyle = '#fde047';
    ctx.font = '800 22px sans-serif';
    ctx.fillText('SOCCER CELL', w * 0.5, h - 28);
  });
  const vivanMat = makeStdMat({ color: 0xffffff, roughness: 0.38 }, vivanTex);
  addBox(unit1a, 0.68, 1.25, 0.14, frontX + 0.72, SW_Y + 4.15, 9.5, vivanRedMat);
  addEastPlane(unit1a, 0.68, 1.22, frontX + 1.07, SW_Y + 4.15, 9.5, vivanMat);

  // Stacked white vertical NOTARIS & PPAT DEDEH AMINAH, S.H. signboard (Photo 2 centerpiece!)
  const notarisFallbackTex = makeCanvasTexture(textures, 512, 512, (ctx, w, h) => {
    ctx.fillStyle = '#f1f5f9';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(0, h * 0.49, w, 12);
    ctx.textAlign = 'center';
    ctx.font = '900 54px Georgia, serif';
    ctx.fillText('NOTARIS', w * 0.5, 86);
    ctx.font = '800 36px sans-serif';
    ctx.fillText('DEDEH AMINAH, S.H.', w * 0.5, 152);
    ctx.font = '700 26px sans-serif';
    ctx.fillText('PEJABAT PEMBUAT AKTA TANAH', w * 0.5, 318);
    ctx.font = '900 34px sans-serif';
    ctx.fillText('( P.P.A.T )', w * 0.5, 368);
    ctx.font = '800 34px sans-serif';
    ctx.fillText('DEDEH AMINAH, S.H.', w * 0.5, 424);
  });
  const notarisMat = makeStdMat({ color: 0xffffff, roughness: 0.48 }, notarisFallbackTex);
  signBinder.bind('/textures/unikom/brands/notaris_dedeh_sign.jpg', notarisMat);
  addBox(unit1a, 0.14, 1.85, 1.38, frontX + 1.18, SW_Y + 4.48, 10.55, steelDarkMat);
  addEastPlane(unit1a, 1.34, 1.8, frontX + 1.26, SW_Y + 4.48, 10.55, notarisMat);
  addBox(unit1a, 0.08, 2.2, 0.08, frontX + 1.15, SW_Y + 3.55, 10.55, steelDarkMat);

  // Small Indonesian red-white flag leaning from awning pole
  const flag1 = new THREE.Group();
  flag1.position.set(frontX + 1.55, SW_Y + 2.95, 10.45);
  flag1.rotation.z = -0.28;
  addBox(flag1, 0.03, 1.15, 0.03, 0, 0.55, 0, silverPoleMat);
  addBox(flag1, 0.02, 0.24, 0.52, 0, 0.98, 0.26, redFlagMat);
  addBox(flag1, 0.02, 0.24, 0.52, 0, 0.74, 0.26, whiteFlagMat);
  unit1a.add(flag1);

  // Street Cart: BATAGOR DU PAPI parked neatly on apron (x = -46.05, z = 11.10)
  const batagorCart = new THREE.Group();
  batagorCart.name = 'GerobakBatagorDuPapi';
  batagorCart.position.set(frontX + 1.15, SW_Y, 11.1);
  const batagorSignTex = makeCanvasTexture(textures, 512, 256, (ctx, w, h) => {
    ctx.fillStyle = '#241913';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#facc15';
    ctx.font = 'italic 700 28px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('"Rasa Mempertemukan Kita"', w * 0.5, 48);
    ctx.fillStyle = '#dc2626';
    ctx.font = '900 44px sans-serif';
    ctx.fillText('BATAGOR DU PAPI', w * 0.5, 134);
    ctx.fillStyle = '#f5e6c8';
    ctx.font = '700 24px sans-serif';
    ctx.fillText('SIOMAY • BATAGOR BANDUNG', w * 0.5, 206);
  });
  const batagorSignMat = makeStdMat({ color: 0xffffff, roughness: 0.65 }, batagorSignTex);
  addBox(batagorCart, 0.78, 0.78, 1.24, 0, 0.68, 0, darkWoodMat);
  addEastPlane(batagorCart, 1.18, 0.68, 0.4, 0.68, 0, batagorSignMat);
  addBox(batagorCart, 0.72, 0.62, 1.18, 0, 1.38, 0, glassMat);
  for (const cz of [-0.56, 0.56]) {
    for (const cx of [-0.34, 0.34]) {
      addBox(batagorCart, 0.04, 0.76, 0.04, cx, 1.44, cz, darkWoodMat);
    }
  }
  const batagorRoof = addBox(batagorCart, 0.98, 0.08, 1.46, 0, 1.88, 0, steelDarkMat);
  batagorRoof.rotation.z = -0.08;
  // Two spoked cart wheels
  for (const wx of [-0.42, 0.42]) {
    const wheel = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.28, 0.28, 0.06, 14)),
      tireMat
    );
    wheel.rotation.z = Math.PI / 2;
    wheel.position.set(wx, 0.28, -0.18);
    batagorCart.add(wheel);
  }
  unit1a.add(batagorCart);

  // Parked scooter right beside Batagor cart / Fotokopi
  addParkedScooter(unit1a, frontX + 1.55, 9.6, 0.62, 0x1e293b, 'MAXI');
  group.add(unit1a);

  // =========================================================================
  // UNIT 1B: RAJA LAUNDRY + TEH CAP POCI ES TEH BOOTH (z = 11.00..12.80)
  // =========================================================================
  const unit1b = new THREE.Group();
  unit1b.name = 'KiosRajaLaundryEsTehPoci';
  const z1b = 11.9;

  addBox(unit1b, 9.0, 4.6, 1.8, frontX - 4.5, SW_Y + 2.3, z1b, batakoMat);
  // Closed green rolling shutter with white street graffiti
  addBox(unit1b, 0.14, 2.55, 1.65, frontX + 0.02, SW_Y + 1.28, z1b, shutterGreenMat);

  // Sky-blue Raja Laundry / GoPay banner mounted above shutter
  const rajaFallbackTex = makeCanvasTexture(textures, 512, 256, (ctx, w, h) => {
    const grad = ctx.createLinearGradient(0, 0, w, h);
    grad.addColorStop(0, '#0284c7');
    grad.addColorStop(1, '#38bdf8');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 32px sans-serif';
    ctx.fillText('gopay', 36, 98);
    ctx.font = '900 54px sans-serif';
    ctx.fillText('Raja', 210, 112);
    ctx.fillText('Laundry', 210, 174);
  });
  const rajaMat = makeStdMat({ color: 0xffffff, roughness: 0.52 }, rajaFallbackTex);
  signBinder.bind('/textures/unikom/brands/raja_laundry_banner.jpg', rajaMat);
  addEastPlane(unit1b, 1.75, 0.92, frontX + 0.14, SW_Y + 3.25, z1b, rajaMat);

  // Jutting orange/yellow TEH Cap POCI — Es Teh beverage booth
  const pociBooth = new THREE.Group();
  pociBooth.name = 'BoothEsTehPoci';
  pociBooth.position.set(frontX + 0.72, SW_Y, 11.85);
  addBox(pociBooth, 0.76, 0.96, 1.12, 0, 0.48, 0, pociOrangeMat);
  addBox(pociBooth, 0.82, 0.05, 1.16, 0, 0.98, 0, whiteWallMat);
  for (const pz of [-0.52, 0.52]) {
    addBox(pociBooth, 0.05, 1.05, 0.05, 0.34, 1.48, pz, redPlasticMat);
  }
  const pociFallbackTex = makeCanvasTexture(textures, 512, 256, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, w, h);
    g.addColorStop(0, '#f59e0b');
    g.addColorStop(1, '#facc15');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#991b1b';
    ctx.font = '800 34px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('TEH Cap POCI', w * 0.5, 68);
    ctx.fillStyle = '#14532d';
    ctx.font = '900 96px Georgia, serif';
    ctx.fillText('Es Teh', w * 0.5, 182);
  });
  const pociHeaderMat = makeStdMat({ color: 0xffffff, roughness: 0.42 }, pociFallbackTex);
  signBinder.bind('/textures/unikom/brands/es_teh_poci_sign.jpg', pociHeaderMat);
  addBox(pociBooth, 0.82, 0.48, 1.18, 0, 2.02, 0, pociOrangeMat);
  addEastPlane(pociBooth, 1.14, 0.46, 0.42, 2.02, 0, pociHeaderMat);
  // Green 3kg LPG cylinder + red plastic stool beside booth
  const lpgPoci = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.14, 0.14, 0.36, 12)),
    greenGasMat
  );
  lpgPoci.position.set(0.18, 0.18, -0.68);
  pociBooth.add(lpgPoci);
  addBox(pociBooth, 0.28, 0.38, 0.28, 0.86, 0.19, 0.58, redPlasticMat);
  unit1b.add(pociBooth);

  group.add(unit1b);

  // =========================================================================
  // UNIT 2: BOLU SUSU LEMBANG (z = 12.80..15.30, Photo 3 right)
  // =========================================================================
  const unit2 = new THREE.Group();
  unit2.name = 'KiosBoluSusuLembang';
  const z2 = 14.05;

  // Narrow 2-story cream/white building with terracotta tiled gable roof
  addBox(unit2, 9.0, 6.2, 2.5, frontX - 4.5, SW_Y + 3.1, z2, creamPlasterMat);
  addBox(unit2, 9.2, 0.22, 2.54, frontX - 4.4, SW_Y + 6.22, z2, whiteWallMat);
  const boluRoof = addBox(unit2, 4.2, 0.9, 2.46, frontX - 2.6, SW_Y + 6.68, z2, terracottaRoofMat);
  boluRoof.rotation.z = -0.18;
  // L2 cornice ledge & dark wooden multi-pane window
  addBox(unit2, 0.55, 0.16, 2.54, frontX + 0.24, SW_Y + 5.75, z2, creamPlasterMat);
  addBox(unit2, 0.16, 1.45, 1.38, frontX + 0.02, SW_Y + 4.72, z2, darkWoodMat);
  addBox(unit2, 0.12, 1.25, 1.2, frontX + 0.06, SW_Y + 4.72, z2, darkInteriorMat);

  // Ground floor recessed glass storefront + door
  addBox(unit2, 1.2, 2.55, 2.05, frontX - 0.55, SW_Y + 1.28, z2, darkInteriorMat);
  addBox(unit2, 0.08, 2.45, 0.98, frontX - 0.05, SW_Y + 1.24, z2 + 0.48, glassMat);
  addBox(unit2, 0.08, 2.45, 0.88, frontX - 0.05, SW_Y + 1.24, z2 - 0.48, whiteWallMat);

  // Iconic pitched white & navy BOLU SUSU LEMBANG arch fascia + Grand Opening banner
  const boluFallbackTex = makeCanvasTexture(textures, 512, 384, (ctx, w, h) => {
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(0, 0, w, h * 0.72);
    ctx.fillStyle = '#172554';
    ctx.beginPath();
    ctx.arc(w * 0.5, h * 0.65, w * 0.38, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.font = '800 22px sans-serif';
    ctx.fillText('BOLU SUSU', w * 0.5, h * 0.45);
    ctx.font = '900 44px Georgia, serif';
    ctx.fillText('LEMBANG', w * 0.5, h * 0.61);
    ctx.fillStyle = '#1e3a8a';
    ctx.fillRect(0, h * 0.72, w, h * 0.28);
    ctx.fillStyle = '#fde047';
    ctx.font = '900 32px sans-serif';
    ctx.fillText('GRAND OPENING • 25rb', w * 0.5, h * 0.89);
  });
  const boluMat = makeStdMat({ color: 0xffffff, roughness: 0.4 }, boluFallbackTex);
  signBinder.bind('/textures/unikom/brands/bolu_susu_lembang_arch.jpg', boluMat);
  addBox(unit2, 0.26, 1.72, 2.46, frontX + 0.16, SW_Y + 3.12, z2, navyBlueMat);
  addEastPlane(unit2, 2.42, 1.68, frontX + 0.31, SW_Y + 3.12, z2, boluMat);

  // Protruding vertical white/navy BOLU SUSU LEMBANG lightbox on North edge
  addBox(unit2, 0.68, 1.35, 0.16, frontX + 0.58, SW_Y + 4.45, 12.88, whiteWallMat);
  addBox(unit2, 0.62, 1.24, 0.18, frontX + 0.58, SW_Y + 4.45, 12.88, navyBlueMat);
  group.add(unit2);

  // =========================================================================
  // UNIT 3: YULINDA PHOTOCOPY & YOMA COMPUTER & FOTOCOPY (z = 15.30..19.50, Photo 3 left)
  // =========================================================================
  const unit3 = new THREE.Group();
  unit3.name = 'KiosYulindaYomaPhotocopy';
  const z3 = 17.4;

  // 2-story weathered mustard-yellow stucco facade + terracotta gable roof + rusty corrugated overhang
  addBox(unit3, 9.0, 5.5, 4.2, frontX - 4.5, SW_Y + 2.75, z3, yomaYellowWallMat);
  const yomaRoof = addBox(unit3, 6.2, 1.15, 4.24, frontX - 3.6, SW_Y + 6.02, z3, terracottaRoofMat);
  yomaRoof.rotation.z = -0.22;
  const yomaOverhang = addBox(unit3, 1.2, 0.1, 4.24, frontX + 0.45, SW_Y + 5.15, z3, zincRoofMat);
  yomaOverhang.rotation.z = -0.2;

  // L2 blue-framed windows (with Samsung decal on South/left window)
  addBox(unit3, 0.16, 1.32, 1.45, frontX + 0.02, SW_Y + 4.18, 16.35, frameBlueMat);
  addBox(unit3, 0.12, 1.12, 1.25, frontX + 0.06, SW_Y + 4.18, 16.35, darkInteriorMat);
  addBox(unit3, 0.16, 1.32, 1.52, frontX + 0.02, SW_Y + 4.18, 18.45, frameBlueMat);
  addBox(unit3, 0.12, 1.12, 1.32, frontX + 0.06, SW_Y + 4.18, 18.45, darkInteriorMat);

  // Recessed twin ground-floor photocopy bays + interior display showcases
  addBox(unit3, 1.4, 2.48, 3.75, frontX - 0.65, SW_Y + 1.24, z3, darkInteriorMat);
  addBox(unit3, 0.52, 0.92, 1.52, frontX - 0.32, SW_Y + 0.46, 16.4, glassMat);
  addBox(unit3, 0.52, 0.92, 1.52, frontX - 0.32, SW_Y + 0.46, 18.4, glassMat);

  // Split vinyl banner: YOMA Computer & Fotocopy (South/left) + YULINDA PHOTOCOPY (North/right)
  const yomaYulindaFallbackTex = makeCanvasTexture(textures, 1024, 384, (ctx, w, h) => {
    // Left half (South/+Z in east plane) = YOMA
    ctx.fillStyle = '#eab308';
    ctx.fillRect(0, 0, w * 0.5, h);
    ctx.fillStyle = '#b91c1c';
    ctx.fillRect(0, 0, 96, h);
    ctx.textAlign = 'center';
    ctx.font = '900 84px sans-serif';
    ctx.fillText('YOMA', w * 0.28, 118);
    ctx.fillStyle = '#1e3a8a';
    ctx.font = '800 32px sans-serif';
    ctx.fillText('Computer & Fotocopy', w * 0.28, 176);
    ctx.fillStyle = '#1f2937';
    ctx.font = '700 24px sans-serif';
    ctx.fillText('Print • Fotocopy • Laminating • Jilid', w * 0.28, 248);

    // Right half (North/-Z) = YULINDA PHOTOCOPY
    ctx.fillStyle = '#3b82f6';
    ctx.fillRect(w * 0.5, 0, w * 0.5, h);
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 44px sans-serif';
    ctx.fillText('YULINDA PHOTOCOPY', w * 0.75, 96);
    ctx.font = '700 26px sans-serif';
    ctx.fillText('Print Warna • Cetak Photo • Jilid', w * 0.75, 176);
    ctx.fillText('Jl. Dipatiukur No. 120', w * 0.75, 250);
  });
  const yomaYulindaMat = makeStdMat({ color: 0xffffff, roughness: 0.58 }, yomaYulindaFallbackTex);
  signBinder.bind('/textures/unikom/brands/yoma_yulinda_banners.jpg', yomaYulindaMat);
  addEastPlane(unit3, 4.08, 1.18, frontX + 0.16, SW_Y + 2.68, z3, yomaYulindaMat);

  // Parked scooters in front of Yulinda & YOMA (Photo 3 foreground)
  addParkedScooter(unit3, frontX + 1.45, 16.3, 0.75, 0x18181b, 'MATIC');
  addParkedScooter(unit3, frontX + 1.52, 18.55, 0.58, 0xe2e8f0, 'SCOOPY_RETRO');
  group.add(unit3);

  // =========================================================================
  // UNIT 4: WARUNG ENGGAL 3 (GGSP) + ALLEY TREE + GEROBAK TAHU BULAT BASMUT (z = 19.50..22.90)
  // =========================================================================
  const unit4 = new THREE.Group();
  unit4.name = 'KiosEnggalTahuBulat';

  // North bay: Warung Enggal 3 (z = 19.50..21.40)
  addBox(unit4, 9.0, 4.3, 1.9, frontX - 4.5, SW_Y + 2.15, 20.45, batakoMat);
  addBox(unit4, 0.14, 2.45, 1.75, frontX + 0.02, SW_Y + 1.22, 20.45, shutterGreenMat);
  const enggalAwning = addBox(unit4, 1.55, 0.08, 1.94, frontX + 0.72, SW_Y + 2.82, 20.45, zincRoofMat);
  enggalAwning.rotation.z = -0.15;

  const enggalFallbackTex = makeCanvasTexture(textures, 768, 288, (ctx, w, h) => {
    ctx.fillStyle = '#581523';
    ctx.fillRect(0, 0, w * 0.65, h);
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(w * 0.65, 0, w * 0.35, h);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#facc15';
    ctx.font = '800 32px Georgia, serif';
    ctx.fillText('GUDANG GARAM', w * 0.32, 92);
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 38px sans-serif';
    ctx.fillText('FILTER International', w * 0.32, 168);
    ctx.fillStyle = '#1e3a8a';
    ctx.font = '900 54px sans-serif';
    ctx.fillText('GGSP', w * 0.825, 118);
    ctx.font = '800 30px sans-serif';
    ctx.fillText('ENGGAL 3', w * 0.825, 224);
  });
  const enggalMat = makeStdMat({ color: 0xffffff, roughness: 0.56 }, enggalFallbackTex);
  signBinder.bind('/textures/unikom/brands/ggsp_enggal3_banner.jpg', enggalMat);
  addEastPlane(unit4, 1.88, 0.88, frontX + 1.48, SW_Y + 2.38, 20.45, enggalMat);

  // Tall blue vertical pole signboard beside alley edge
  addBox(unit4, 0.08, 4.4, 0.08, frontX + 1.22, SW_Y + 2.2, 21.38, steelDarkMat);
  addBox(unit4, 0.62, 1.55, 0.12, frontX + 1.22, SW_Y + 3.65, 21.38, frameBlueMat);

  // South alley gap (z = 21.40..22.90): recessed Bandung valley houses + leafy street tree
  addBox(unit4, 3.2, 3.6, 1.5, frontX - 7.4, SW_Y + 1.8, 22.15, creamPlasterMat);
  addBox(unit4, 3.4, 0.7, 1.55, frontX - 7.4, SW_Y + 3.9, 22.15, terracottaRoofMat);
  const treeTrunk = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.18, 0.24, 4.2, 8)),
    darkWoodMat
  );
  treeTrunk.position.set(frontX - 0.55, SW_Y + 2.1, 21.85);
  treeTrunk.rotation.x = -0.14;
  unit4.add(treeTrunk);
  const alleyLeafTex = createBotanicalLeafClusterTexture();
  if (alleyLeafTex) trackTex(alleyLeafTex);
  const alleyLeafMat = trackMat(createBotanicalFoliageMaterial(alleyLeafTex, 0x4b7d3b, 0.86));
  const alleyLeafGeo = trackGeo(createCrossedBotanicalCardGeometry(2.35));
  for (const [lx, ly, lz] of [
    [frontX - 0.3, SW_Y + 4.7, 21.75],
    [frontX + 0.35, SW_Y + 5.15, 22.3],
    [frontX - 0.8, SW_Y + 5.35, 21.35],
  ]) {
    const crown = new THREE.Mesh(alleyLeafGeo, alleyLeafMat);
    crown.position.set(lx, ly, lz);
    unit4.add(crown);
  }

  // Street Cart: TAHU BULAT / BASMUT parked in front of alley (x = -46.05, z = 22.10)
  const tahuCart = new THREE.Group();
  tahuCart.name = 'GerobakTahuBulatBasmut';
  tahuCart.position.set(frontX + 1.15, SW_Y, 22.1);
  const tahuTex = makeCanvasTexture(textures, 512, 256, (ctx, w, h) => {
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#1e3a8a';
    ctx.fillRect(0, 0, w, 46);
    ctx.fillStyle = '#0f172a';
    ctx.textAlign = 'center';
    ctx.font = '900 54px sans-serif';
    ctx.fillText('TAHU BULAT', w * 0.5, 132);
    ctx.fillText('BASMUT', w * 0.5, 206);
  });
  const tahuMat = makeStdMat({ color: 0xffffff, roughness: 0.62 }, tahuTex);
  addBox(tahuCart, 0.78, 0.78, 1.24, 0, 0.66, 0, whiteWallMat);
  addBox(tahuCart, 0.8, 0.14, 1.26, 0, 1.04, 0, frameBlueMat);
  addBox(tahuCart, 0.72, 0.66, 1.18, 0, 1.42, 0, glassMat);
  addEastPlane(tahuCart, 1.04, 0.56, 0.38, 1.42, 0, tahuMat);
  for (const cz of [-0.56, 0.56]) {
    for (const cx of [-0.34, 0.34]) {
      addBox(tahuCart, 0.04, 0.78, 0.04, cx, 1.44, cz, frameBlueMat);
    }
  }
  const tahuRoof = addBox(tahuCart, 1.04, 0.12, 1.48, 0, 1.9, 0, zincRoofMat);
  tahuRoof.rotation.z = -0.14;
  for (const wx of [-0.42, 0.42]) {
    const wheel = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.28, 0.28, 0.06, 14)),
      tireMat
    );
    wheel.rotation.z = Math.PI / 2;
    wheel.position.set(wx, 0.28, -0.12);
    tahuCart.add(wheel);
  }
  const lpgTahu = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.14, 0.14, 0.36, 12)),
    greenGasMat
  );
  lpgTahu.position.set(0.12, 0.18, 0.76);
  tahuCart.add(lpgTahu);
  unit4.add(tahuCart);

  group.add(unit4);

  // =========================================================================
  // UNIT 5: WNM — WARUNG NASI & MIE (z = 22.90..25.95, Photo 4 left)
  // =========================================================================
  const unit5 = new THREE.Group();
  unit5.name = 'KiosWnmWarungNasiMie';
  const z5 = 24.425;

  // Ground floor cream modern eatery + L2 mustard-yellow ribbed metal cladding
  addBox(unit5, 9.0, 3.1, 3.05, frontX - 4.5, SW_Y + 1.55, z5, creamPlasterMat);
  addBox(unit5, 9.0, 2.9, 3.05, frontX - 4.5, SW_Y + 4.55, z5, wnmYellowCladMat);
  // Open doorway (North half) + decorative white roster/breeze-block wall (South half)
  addBox(unit5, 1.3, 2.45, 1.3, frontX - 0.6, SW_Y + 1.22, 23.7, darkInteriorMat);
  addBox(unit5, 0.18, 1.35, 1.3, frontX + 0.04, SW_Y + 0.68, 25.15, rosterBlockMat);
  addBox(unit5, 0.14, 1.15, 1.3, frontX - 0.04, SW_Y + 1.95, 25.15, glassMat);
  const wnmAwning = addBox(unit5, 1.15, 0.08, 3.08, frontX + 0.55, SW_Y + 2.92, z5, whiteWallMat);
  wnmAwning.rotation.z = -0.1;

  // Crisp white rectangular WNM WARUNG NASI & MIE signboard
  const wnmFallbackTex = makeCanvasTexture(textures, 512, 384, (ctx, w, h) => {
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(0, 0, w, h);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#d9531e';
    ctx.font = '900 132px sans-serif';
    ctx.fillText('WNM', w * 0.5, 198);
    ctx.fillStyle = '#334155';
    ctx.font = '800 32px sans-serif';
    ctx.fillText('WARUNG NASI & MIE', w * 0.5, 268);
  });
  const wnmMat = makeStdMat({ color: 0xffffff, roughness: 0.42 }, wnmFallbackTex);
  signBinder.bind('/textures/unikom/brands/wnm_signboard.jpg', wnmMat);
  addBox(unit5, 0.16, 1.55, 2.45, frontX + 0.16, SW_Y + 3.88, z5, whiteWallMat);
  addEastPlane(unit5, 2.42, 1.52, frontX + 0.25, SW_Y + 3.88, z5, wnmMat);

  // Standing vertical WNM menu board on sidewalk
  const wnmMenuTex = makeCanvasTexture(textures, 256, 512, (ctx, w, h) => {
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(0, 0, w, h);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#d9531e';
    ctx.font = '900 54px sans-serif';
    ctx.fillText('WNM', w * 0.5, 68);
    ctx.fillStyle = '#1e293b';
    ctx.font = '700 22px sans-serif';
    ctx.fillText('Paket Wareg 20K', w * 0.5, 162);
    ctx.fillText('Paket Manis 13K', w * 0.5, 264);
    ctx.fillText('Mie Kimci 15K', w * 0.5, 366);
  });
  const wnmMenuMat = makeStdMat({ color: 0xffffff, roughness: 0.5 }, wnmMenuTex);
  addBox(unit5, 0.08, 1.55, 0.62, frontX + 0.45, SW_Y + 0.78, 24.55, whiteWallMat);
  addEastPlane(unit5, 0.6, 1.52, frontX + 0.5, SW_Y + 0.78, 24.55, wnmMenuMat);

  addParkedScooter(unit5, frontX + 1.48, 24.4, 0.72, 0x111827, 'MAXI');
  group.add(unit5);

  // =========================================================================
  // UNIT 6: WARUNG LINA — GUDANG GARAM DE LUXE + GAS & GALON (z = 25.95..27.95, Photo 5)
  // =========================================================================
  const unit6 = new THREE.Group();
  unit6.name = 'KiosWarungLina';
  const z6 = 26.95;

  addBox(unit6, 9.0, 4.4, 2.0, frontX - 4.5, SW_Y + 2.2, z6, batakoMat);
  addBox(unit6, 1.1, 2.35, 1.45, frontX - 0.5, SW_Y + 1.18, z6, darkInteriorMat);
  const linaAwning = addBox(unit6, 1.25, 0.08, 2.04, frontX + 0.56, SW_Y + 2.75, z6, zincRoofMat);
  linaAwning.rotation.z = -0.14;

  // Gold/black GUDANG GARAM DE LUXE / LINA signboard above awning
  const linaFallbackTex = makeCanvasTexture(textures, 512, 256, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, w, h * 0.78);
    g.addColorStop(0, '#c89b3c');
    g.addColorStop(1, '#784e16');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h * 0.78);
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(0, h * 0.78, w, h * 0.22);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#291708';
    ctx.font = '900 34px Georgia, serif';
    ctx.fillText('GUDANG GARAM DE LUXE', w * 0.5, 92);
    ctx.fillStyle = '#fef3c7';
    ctx.font = '800 24px sans-serif';
    ctx.fillText('SENSASI BERKELAS SEMUA PUAS', w * 0.5, 148);
    ctx.fillStyle = '#0f172a';
    ctx.font = '900 32px sans-serif';
    ctx.fillText('LINA', w * 0.5, 236);
  });
  const linaMat = makeStdMat({ color: 0xffffff, roughness: 0.44 }, linaFallbackTex);
  signBinder.bind('/textures/unikom/brands/warung_lina_sign.jpg', linaMat);
  addBox(unit6, 0.14, 1.05, 1.92, frontX + 0.35, SW_Y + 3.45, z6, steelDarkMat);
  addEastPlane(unit6, 1.88, 1.02, frontX + 0.43, SW_Y + 3.45, z6, linaMat);

  // Stacked pink Bright Gas LPG cylinders (South/left) & blue mineral water gallons (North/right)
  const gasGeo = trackGeo(new THREE.CylinderGeometry(0.14, 0.14, 0.42, 10));
  for (let row = 0; row < 2; row += 1) {
    for (let col = 0; col < 3; col += 1) {
      const cyl = new THREE.Mesh(gasGeo, pinkGasMat);
      cyl.position.set(frontX + 0.38, SW_Y + 0.21 + row * 0.42, 27.32 + col * 0.24);
      unit6.add(cyl);
    }
  }
  const galonGeo = trackGeo(new THREE.CylinderGeometry(0.13, 0.13, 0.44, 10));
  for (let row = 0; row < 2; row += 1) {
    for (let col = 0; col < 2; col += 1) {
      const galon = new THREE.Mesh(galonGeo, aquaBlueMat);
      galon.position.set(frontX + 0.38, SW_Y + 0.22 + row * 0.44, 26.2 + col * 0.26);
      unit6.add(galon);
    }
  }
  // Vertical Indonesian red-white flagpole on North edge
  addBox(unit6, 0.04, 4.2, 0.04, frontX + 0.92, SW_Y + 2.1, 26.02, silverPoleMat);
  addBox(unit6, 0.02, 0.55, 0.32, frontX + 0.92, SW_Y + 3.85, 26.2, redFlagMat);
  addBox(unit6, 0.02, 0.55, 0.32, frontX + 0.92, SW_Y + 3.3, 26.2, whiteFlagMat);

  group.add(unit6);

  // =========================================================================
  // UNIT 7: haus! (BUKA 24 HOUR / DINE IN) + L2 AYAM GORENG NENG LON & NENG LAUNDRY
  //         (z = 27.95..32.35, exact center z = 30.15 dead-center across HITS UNIKOM RADIO 103.9 FM!)
  // =========================================================================
  const unit7 = new THREE.Group();
  unit7.name = 'KiosHausNengLaundry';
  const z7 = 30.15;

  // 2-story clean cream-white shopfront with curved corrugated metal arch canopy
  addBox(unit7, 9.0, 5.9, 4.4, frontX - 4.5, SW_Y + 2.95, z7, whiteWallMat);
  // Open bright L1 haus! dine-in interior + pink-trimmed service counter
  addBox(unit7, 2.2, 2.65, 3.8, frontX - 1.05, SW_Y + 1.32, z7, warmInteriorMat);
  addBox(unit7, 0.45, 0.96, 2.95, frontX - 1.65, SW_Y + 0.48, z7, whiteWallMat);
  addBox(unit7, 0.48, 0.14, 2.98, frontX - 1.65, SW_Y + 0.92, z7, hausPinkMat);

  // L2 recessed balcony + dark railing
  addBox(unit7, 1.15, 2.15, 3.9, frontX - 0.55, SW_Y + 4.35, z7, darkInteriorMat);
  addBox(unit7, 0.06, 0.92, 4.1, frontX + 0.14, SW_Y + 3.78, z7, steelDarkMat);
  // Curved arched corrugated roof over L2 (exact 4.40m span matching z = 27.95..32.35)
  const archRoof = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(2.2, 2.2, 5.2, 14, 1, true, -Math.PI * 0.34, Math.PI * 0.68)),
    zincRoofMat
  );
  archRoof.rotation.z = Math.PI / 2;
  archRoof.scale.set(0.32, 1, 1);
  archRoof.position.set(frontX - 2.1, SW_Y + 5.65, z7);
  unit7.add(archRoof);

  // L2 Banners: KIOS AYAM GORENG Neng Lon (South/left) + neng Laundry (North/right)
  const nengFallbackTex = makeCanvasTexture(textures, 768, 384, (ctx, w, h) => {
    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(0, 0, w * 0.58, h);
    ctx.fillStyle = '#f472b6';
    ctx.fillRect(w * 0.58, 0, w * 0.42, h);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#7c2d12';
    ctx.font = '900 34px sans-serif';
    ctx.fillText('KIOS AYAM GORENG', w * 0.29, 76);
    ctx.font = 'italic 700 28px Georgia, serif';
    ctx.fillText('Neng Lon • BUKA 24 JAM', w * 0.29, 134);
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 42px sans-serif';
    ctx.fillText('neng', w * 0.79, 118);
    ctx.fillText('Laundry', w * 0.79, 174);
  });
  const nengMat = makeStdMat({ color: 0xffffff, roughness: 0.5 }, nengFallbackTex);
  signBinder.bind('/textures/unikom/brands/neng_laundry_aygor.jpg', nengMat);
  addEastPlane(unit7, 4.05, 1.72, frontX + 0.16, SW_Y + 4.82, z7, nengMat);

  // L1 Magenta/pink haus! fascia + Buka 24 Hour / Tersedia DINE IN banner
  const hausFallbackTex = makeCanvasTexture(textures, 768, 256, (ctx, w, h) => {
    ctx.fillStyle = '#c0327c';
    ctx.fillRect(0, 0, w, 34);
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(0, 34, w, h - 34);
    ctx.fillStyle = '#334155';
    ctx.fillRect(28, 62, 230, 152);
    ctx.fillStyle = '#e11d48';
    ctx.fillRect(278, 62, 240, 152);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 44px sans-serif';
    ctx.fillText('24 Hour', 143, 148);
    ctx.font = '900 46px sans-serif';
    ctx.fillText('DINE IN', 398, 156);
    ctx.fillStyle = '#c0327c';
    ctx.font = '900 54px sans-serif';
    ctx.fillText('haus!', 642, 152);
  });
  const hausMat = makeStdMat({ color: 0xffffff, roughness: 0.42 }, hausFallbackTex);
  signBinder.bind('/textures/unikom/brands/haus_banner.jpg', hausMat);
  addBox(unit7, 0.24, 1.24, 4.32, frontX + 0.24, SW_Y + 2.95, z7, hausPinkMat);
  addEastPlane(unit7, 4.24, 1.12, frontX + 0.37, SW_Y + 2.92, z7, hausMat);
  // Decorative red-white gathered cloth valance ("rumbai merah putih") beneath haus! fascia
  for (let i = 0; i < 6; i += 1) {
    const vz = 28.3 + i * 0.74;
    addBox(unit7, 0.08, 0.22, 0.64, frontX + 0.32, SW_Y + 2.24, vz, i % 2 === 0 ? whiteFlagMat : redFlagMat);
  }

  // Tall silver street pole on North edge with pink haus! lightbox + yellow Neng Laundry lightbox (Photo 6 right!)
  const hausPylon = new THREE.Group();
  hausPylon.name = 'PylonHausNengLaundry';
  hausPylon.position.set(frontX + 1.55, SW_Y, 28.2);
  const pole = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.06, 0.07, 5.6, 10)),
    silverPoleMat
  );
  pole.position.y = 2.8;
  hausPylon.add(pole);

  const hausLogoTex = makeCanvasTexture(textures, 256, 128, (ctx, w, h) => {
    ctx.fillStyle = '#f472b6';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 66px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('haus!', w * 0.5, 86);
  });
  const hausLogoMat = makeStdMat({ color: 0xffffff, roughness: 0.32 }, hausLogoTex);
  addBox(hausPylon, 0.16, 0.66, 1.18, 0, 5.15, 0.42, hausPinkMat);
  addEastPlane(hausPylon, 1.14, 0.62, 0.09, 5.15, 0.42, hausLogoMat);

  const nengBoxTex = makeCanvasTexture(textures, 256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#fef3c7';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#1e3a8a';
    ctx.textAlign = 'center';
    ctx.font = '900 36px sans-serif';
    ctx.fillText('Neng', w * 0.5, 68);
    ctx.fillText('Laundry', w * 0.5, 112);
    ctx.strokeStyle = '#1e3a8a';
    ctx.lineWidth = 6;
    ctx.strokeRect(72, 134, 112, 92);
    ctx.beginPath();
    ctx.arc(128, 180, 28, 0, Math.PI * 2);
    ctx.stroke();
  });
  const nengBoxMat = makeStdMat({ color: 0xffffff, roughness: 0.38 }, nengBoxTex);
  addBox(hausPylon, 0.18, 0.84, 0.72, 0, 3.65, 0.25, creamPlasterMat);
  addEastPlane(hausPylon, 0.68, 0.8, 0.1, 3.65, 0.25, nengBoxMat);
  unit7.add(hausPylon);

  // Two parked scooters in front of haus! (Photo 6 foreground)
  addParkedScooter(unit7, frontX + 1.48, 31.35, 0.72, 0x1e293b, 'MATIC');
  addParkedScooter(unit7, frontX + 1.12, 29.65, 0.55, 0xf8fafc, 'SCOOPY_RETRO');
  group.add(unit7);

  return {
    group,
    bikeSlots,
    dispose: () => {
      signBinder.markDisposed();
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
      textures.forEach((t) => t.dispose());
    },
  };
}
