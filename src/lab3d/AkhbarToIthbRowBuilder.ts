import * as THREE from 'three';
import type {
  NorthToBetuahBikeSlot,
  NorthToBetuahCarSlot,
  NorthToBetuahCullZone,
} from './DipatiUkurNorthToBetuahBuilder';
import type { OpenSourceCarVariant } from './OpenSourceCarLoader';
import type { OpenSourceBikeVariant } from './OpenSourceMotorcycleLoader';
import { buildAkhbarToGadaiZone } from './AkhbarToGadaiRowBuilder';

export interface AkhbarToIthbHandle {
  group: THREE.Group;
  carSlots: NorthToBetuahCarSlot[];
  bikeSlots: NorthToBetuahBikeSlot[];
  cullZones: NorthToBetuahCullZone[];
  dispose: () => void;
}

const BRAND_URLS = {
  tokoPlastik86: '/textures/unikom/brands/toko_plastik_du86_banner.jpg',
  wartegDu: '/textures/unikom/brands/warteg_du_bahari_fascia.jpg',
  martabakMertua: '/textures/unikom/brands/martabak_mertua_banner.jpg',
  warungDisny: '/textures/unikom/brands/warung_disny_fascia.jpg',
  ithbBeasiswa: '/textures/unikom/brands/ithb_beasiswa_billboard.jpg',
  ithbProdi: '/textures/unikom/brands/ithb_prodi_banner.jpg',
} as const;

// Exact yaw aligning local -Z along DU_BETUAH_S (-41.5, -282.0) -> DU_MULTATULI (-34.16, -375.72)
const DU_SOUTH_ROT_Y = -0.07815;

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
 * 1:1 Photo-faithful Jl. Dipati Ukur building strip continuing South (-Z) right from Akhbar Digital Printing
 * (world z = -252.8) all the way through Institut Teknologi Harapan Bangsa (ITHB) & Kampus Harapan Bangsa
 * (world z = -370.5, immediately North of Jl. Multatuli).
 *
 * Mounted directly in WORLD SPACE (zero DIPATI_UKUR_SHIFT_X offset) in 3 distance-culled static-batched zones:
 *  1. AkhbarToGadaiRow (z = -252.8 .. -282.0): Dokter Gigi -> Baso Aci Tulang Muda -> Es Teler 88 -> Gadai Elektronik
 *     (built by AkhbarToGadaiRowBuilder.ts)
 *  2. OxvaToPecenonganRow (z = -282.0 .. -318.0): Toko Plastik DU 86 / OXVA -> Toko Setia -> Warteg DU Bahari -> Martabak Mertua -> Warung Disny -> Martabak Pecenongan 78
 *  3. IthbCampusComplex (z = -318.0 .. -370.5): ITHB Neoclassical Main Building + ATM BCA + Kampus Harapan Bangsa Green-Glass Tower
 */
export function buildAkhbarToIthbRow(options: { groundY: number }): AkhbarToIthbHandle {
  const SW_Y = options.groundY;
  const group = new THREE.Group();
  group.name = 'DipatiUkurAkhbarToIthbRow';

  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];
  const textures: THREE.Texture[] = [];
  let disposed = false;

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

  const makeBannerMat = (
    w: number,
    h: number,
    drawFn: (ctx: CanvasRenderingContext2D, w: number, h: number) => void,
    opts?: { roughness?: number; emissiveHex?: number; emissiveIntensity?: number; doubleSide?: boolean }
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
        emissive: opts?.emissiveHex ?? 0x000000,
        emissiveIntensity: opts?.emissiveIntensity ?? 0,
        side: opts?.doubleSide ? THREE.DoubleSide : THREE.FrontSide,
      })
    );
  };

  const texLoader = typeof window !== 'undefined' && typeof Image !== 'undefined' ? new THREE.TextureLoader() : null;
  const makeImgBannerMat = (
    url: string,
    w: number,
    h: number,
    drawFallback: (ctx: CanvasRenderingContext2D, w: number, h: number) => void,
    opts?: { roughness?: number; doubleSide?: boolean }
  ): THREE.MeshStandardMaterial => {
    const mat = makeBannerMat(w, h, drawFallback, opts);
    if (texLoader && typeof navigator !== 'undefined' && !/jsdom/i.test(navigator.userAgent)) {
      texLoader.load(
        url,
        (loaded) => {
          if (disposed) {
            loaded.dispose();
            return;
          }
          loaded.colorSpace = THREE.SRGBColorSpace;
          loaded.anisotropy = 4;
          loaded.needsUpdate = true;
          trackTex(loaded);
          mat.map = loaded;
          mat.needsUpdate = true;
        },
        undefined,
        () => {
          // Keep crisp canvas fallback if image fails to load
        }
      );
    }
    return mat;
  };

  // =========================================================================
  // SHARED ARCHITECTURAL & PROCEDURAL MATERIALS
  // =========================================================================
  const whiteWallMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xeae7e0, roughness: 0.84 }));
  const creamWallMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xf1e8d6, roughness: 0.82 }));
  const stoneWallMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x5c5b58, roughness: 0.92 }));
  const darkInteriorMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x1e2126, roughness: 0.92 }));
  const warmInteriorMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xe5dac5, roughness: 0.85 }));
  const tileFloorMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xd8dce0, roughness: 0.72 }));
  const concreteApronMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x8b8f94, roughness: 0.9 }));
  const darkSteelMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x1c2026, roughness: 0.56, metalness: 0.44 }));
  const silverAlumMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xbac2cb, roughness: 0.36, metalness: 0.52 }));
  const whiteTrimMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xf4f5f7, roughness: 0.46, metalness: 0.14 }));
  const woodMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x7b4f2b, roughness: 0.76 }));
  const darkWoodMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x3b2416, roughness: 0.78 }));
  const orangeConeMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xea580c, roughness: 0.52 }));
  const redPlasticMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.48 }));
  const greenBinMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.62 }));
  const oliveBinMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x5f6b45, roughness: 0.7 }));
  const limeWallMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x7bc26d, roughness: 0.78 }));
  const navyPylonMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x1e3264, roughness: 0.38, metalness: 0.22 }));
  const ithbTaupeMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xc2bfb7, roughness: 0.78 }));
  const ithbPlinthMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x56595e, roughness: 0.84 }));
  const trunkMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x5c4330, roughness: 0.94 }));
  const leafDarkMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x245224, roughness: 0.8 }));
  const leafMidMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x3b7631, roughness: 0.76 }));
  const shopGlassMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x1e2c3b,
      roughness: 0.16,
      metalness: 0.28,
      transparent: true,
      opacity: 0.62,
    })
  );
  const ithbGreenGlassMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x2d7b74,
      roughness: 0.14,
      metalness: 0.58,
      transparent: true,
      opacity: 0.84,
    })
  );

  // Corrugated spandek textures (Green Dokter Gigi, Crimson Baso Aci, Blue Warung Disny, Grey Asbestos)
  const makeCorrugMat = (hex: string): THREE.MeshStandardMaterial =>
    makeBannerMat(
      256,
      256,
      (ctx, w, h) => {
        ctx.fillStyle = hex;
        ctx.fillRect(0, 0, w, h);
        for (let x = 0; x < w; x += 12) {
          ctx.fillStyle = x % 24 === 0 ? 'rgba(0,0,0,0.22)' : 'rgba(255,255,255,0.12)';
          ctx.fillRect(x, 0, 6, h);
        }
      },
      { roughness: 0.58 }
    );

  const blueCorrugMat = makeCorrugMat('#1d5e96');
  const greyTinRoofMat = makeCorrugMat('#9ca3af');

  // Terracotta genteng roof for Toko Setia
  const gentengMat = makeBannerMat(
    256,
    256,
    (ctx, w, h) => {
      ctx.fillStyle = '#8d563c';
      ctx.fillRect(0, 0, w, h);
      for (let r = 0; r < 12; r += 1) {
        for (let c = 0; c < 10; c += 1) {
          const j = ((r * 23 + c * 17) % 18) - 9;
          ctx.fillStyle = `rgb(${144 + j},${90 + Math.round(j * 0.5)},${62 + Math.round(j * 0.4)})`;
          ctx.fillRect(c * 26 + 1, r * 22 + 1, 24, 19);
        }
      }
    },
    { roughness: 0.9 }
  );

  // Graffiti rolling shutter texture (Toko Setia / Martabak Mertua)
  const graffitiShutterMat = makeBannerMat(
    256,
    256,
    (ctx, w, h) => {
      ctx.fillStyle = '#1f5a38';
      ctx.fillRect(0, 0, w, h);
      for (let y = 0; y < h; y += 14) {
        ctx.fillStyle = 'rgba(0,0,0,0.22)';
        ctx.fillRect(0, y, w, 3);
      }
      ctx.strokeStyle = 'rgba(230,240,230,0.65)';
      ctx.lineWidth = 6;
      ctx.font = 'italic 900 54px Arial, sans-serif';
      ctx.strokeText('BORD', 36, 175);
      ctx.strokeStyle = 'rgba(15,23,42,0.75)';
      ctx.strokeText('DU86', 70, 220);
    },
    { roughness: 0.78 }
  );

  // ITHB diamond-grid stone parking forecourt texture (Photos 11-15!)
  const ithbDiamondPavingMat = (() => {
    const res = makeCanvas(256, 256);
    let tex: THREE.CanvasTexture | null = null;
    if (res) {
      const { canvas, ctx } = res;
      ctx.fillStyle = '#6c6a66';
      ctx.fillRect(0, 0, 256, 256);
      ctx.strokeStyle = '#d8dad5';
      ctx.lineWidth = 22;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(256, 256);
      ctx.moveTo(256, 0);
      ctx.lineTo(0, 256);
      ctx.stroke();
      tex = trackTex(makeTex(canvas, 14, 4, true));
    }
    return trackMat(new THREE.MeshStandardMaterial({ color: 0xffffff, map: tex ?? undefined, roughness: 0.86 }));
  })();

  // Helper: roadside shade tree
  const addShadeTree = (parent: THREE.Object3D, x: number, z: number, scale = 1.0) => {
    addCyl(parent, 0.2 * scale, 0.3 * scale, 3.6 * scale, 7, x, 1.8 * scale, z, trunkMat, true);
    const c1 = new THREE.Mesh(trackGeo(new THREE.DodecahedronGeometry(1.7 * scale, 1)), leafDarkMat);
    c1.position.set(x, 4.3 * scale, z);
    c1.scale.set(1.15, 0.85, 1.15);
    c1.castShadow = true;
    const c2 = new THREE.Mesh(trackGeo(new THREE.DodecahedronGeometry(1.35 * scale, 1)), leafMidMat);
    c2.position.set(x + 0.55 * scale, 4.9 * scale, z - 0.35 * scale);
    parent.add(c1, c2);
  };

  // Helper: GLB vehicle slots
  const carSlots: NorthToBetuahCarSlot[] = [];
  const bikeSlots: NorthToBetuahBikeSlot[] = [];

  const addCarSlot = (
    zoneGroup: THREE.Group,
    x: number,
    z: number,
    rotY: number,
    variant: OpenSourceCarVariant,
    bodyHex: number,
    targetLength = 4.45
  ) => {
    const carRoot = new THREE.Group();
    carRoot.position.set(x, 0.02, z);
    carRoot.rotation.y = rotY;
    const fallbackGroup = new THREE.Group();
    const fbMat = trackMat(new THREE.MeshStandardMaterial({ color: bodyHex, roughness: 0.35, metalness: 0.32 }));
    addBox(fallbackGroup, 1.72, 1.32, targetLength * 0.9, 0, 0.72, 0, fbMat);
    carRoot.add(fallbackGroup);
    zoneGroup.add(carRoot);
    carSlots.push({ carRoot, fallbackGroup, variant, bodyHex, targetLength });
  };

  const addBikeSlot = (
    zoneGroup: THREE.Group,
    x: number,
    z: number,
    rotY: number,
    variant: OpenSourceBikeVariant,
    bodyHex: number,
    leanZ: number
  ) => {
    const bikeRoot = new THREE.Group();
    bikeRoot.position.set(x, 0.02, z);
    bikeRoot.rotation.y = rotY;
    const fallbackGroup = new THREE.Group();
    const fbMat = trackMat(new THREE.MeshStandardMaterial({ color: bodyHex, roughness: 0.42, metalness: 0.3 }));
    addBox(fallbackGroup, 0.42, 0.52, 1.45, 0, 0.54, 0, fbMat);
    bikeRoot.add(fallbackGroup);
    zoneGroup.add(bikeRoot);
    bikeSlots.push({ bikeRoot, fallbackGroup, variant, bodyHex, leanZ });
  };

  // =========================================================================
  // ZONE 1: AKHBAR TO GADAI ELEKTRONIK (world z = -252.8 .. -282.0, straight)
  // Photo-matched rebuild lives in AkhbarToGadaiRowBuilder.ts (plan + colliders: akhbarToGadaiLayout.ts)
  // =========================================================================
  const akhbarToGadai = buildAkhbarToGadaiZone({ groundY: SW_Y });
  const zone1 = akhbarToGadai.group;
  group.add(zone1);
  bikeSlots.push(...akhbarToGadai.bikeSlots);

  // =========================================================================
  // ZONE 2: TOKO PLASTIK DU 86 / OXVA TO MARTABAK PECENONGAN 78 (s = 0 .. -36.0)
  // Aligned 1:1 with dipati-ukur-south (DU_BETUAH_S -> DU_MULTATULI)
  // =========================================================================
  const zone2 = new THREE.Group();
  zone2.name = 'OxvaToPecenonganRow';
  zone2.position.set(-50.1, SW_Y, -282.0);
  zone2.rotation.y = DU_SOUTH_ROT_Y;
  group.add(zone2);

  // Continuous paving apron along Zone 2 (localZ: 0 .. -36.0)
  addBox(zone2, 9.0, 0.1, 36.0, -4.5, -0.05, -18.0, concreteApronMat);

  // 5. TOKO PLASTIK DU 86 (L1 left) + OXVA VAPING REIMAGINED (L1 right + L2) (localZ: 0.0 .. -10.5, Photos 5 & 6)
  const oxvaPlastik = new THREE.Group();
  oxvaPlastik.name = 'TokoPlastikOxva';
  addBox(oxvaPlastik, 7.8, 7.6, 10.4, -8.2, 3.8, -5.25, whiteWallMat, true);
  addBox(oxvaPlastik, 8.8, 0.35, 10.5, -7.8, 7.72, -5.25, darkSteelMat);
  // Left bay: L2 awning canopy + white steel exterior stairs + red DISEWAKAN banner + Toko Plastik DU 86
  addBox(oxvaPlastik, 4.4, 0.16, 4.8, -3.2, 6.4, -2.4, darkSteelMat, true);
  addBox(oxvaPlastik, 0.12, 3.6, 0.12, -1.25, 4.6, -0.4, whiteTrimMat);
  addBox(oxvaPlastik, 0.12, 3.6, 0.12, -1.25, 4.6, -4.4, whiteTrimMat);
  addBox(oxvaPlastik, 2.4, 1.05, 4.6, -2.2, 3.4, -2.4, whiteTrimMat);
  // Red "DISEWAKAN HUB: 0812 2122 5475" banner
  const disewakanMat = makeBannerMat(384, 192, (ctx, w, h) => {
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 48px Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('DISEWAKAN', w / 2, 66);
    ctx.font = '700 28px Arial, sans-serif';
    ctx.fillText('HUB:', w / 2, 112);
    ctx.font = '900 34px Arial, sans-serif';
    ctx.fillText('0812 2122 5475', w / 2, 162);
  });
  addSignPlane(oxvaPlastik, 2.9, 1.35, -1.16, 4.75, -1.8, disewakanMat);
  // Vertical "TOKO PLASTIK DU 86 WE ARE OPEN" banner on front stone pillar
  const plastikMat = makeImgBannerMat(BRAND_URLS.tokoPlastik86, 256, 384, (ctx, w, h) => {
    ctx.fillStyle = '#dbeafe';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#1d4ed8';
    ctx.font = '900 34px Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('TOKO', w / 2, 58);
    ctx.fillText('PLASTIK', w / 2, 98);
    ctx.fillText('DU 86', w / 2, 138);
    ctx.fillStyle = '#facc15';
    ctx.fillRect(22, 165, w - 44, 64);
    ctx.fillStyle = '#1e3a8a';
    ctx.font = '900 26px Arial, sans-serif';
    ctx.fillText('WE ARE OPEN', w / 2, 206);
    ctx.fillStyle = '#1e3a8a';
    ctx.fillRect(0, h - 54, w, 54);
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 18px Arial, sans-serif';
    ctx.fillText('Jl. Dipatiukur No. 86', w / 2, h - 22);
  });
  addBox(oxvaPlastik, 0.12, 2.25, 1.45, -1.05, 1.15, -1.25, whiteTrimMat, true);
  addSignPlane(oxvaPlastik, 1.4, 2.18, -0.97, 1.15, -1.25, plastikMat);
  // Glass display counter inside Toko Plastik
  addBox(oxvaPlastik, 0.85, 1.25, 2.6, -4.1, 0.65, -3.5, shopGlassMat);
  addSignPlane(oxvaPlastik, 2.4, 0.72, -3.6, 2.85, -3.5, plastikMat);
  // Right bay: HUGE matte-black 2-story "OXVA VAPING REIMAGINED" billboard + red/black "OXVA | OX PASSION" fascia
  const oxvaMainMat = makeBannerMat(512, 320, (ctx, w, h) => {
    ctx.fillStyle = '#1c1e21';
    ctx.fillRect(0, 0, w, h);
    ctx.font = '900 116px Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#f1f5f9';
    ctx.fillText('O', 110, 160);
    ctx.fillStyle = '#e11d48';
    ctx.fillText('X', 214, 160);
    ctx.fillStyle = '#f1f5f9';
    ctx.fillText('V', 318, 160);
    ctx.fillText('A', 412, 160);
    ctx.fillStyle = '#e2e8f0';
    ctx.font = '800 32px Arial, sans-serif';
    ctx.fillText('VAPING REIMAGINED', w / 2, 226);
  });
  addBox(oxvaPlastik, 0.35, 3.65, 5.4, -3.5, 5.85, -7.6, darkSteelMat, true);
  addSignPlane(oxvaPlastik, 5.28, 3.55, -3.3, 5.85, -7.6, oxvaMainMat);
  const oxvaLowerMat = makeBannerMat(512, 128, (ctx, w, h) => {
    ctx.fillStyle = '#e11d48';
    ctx.fillRect(0, 0, w * 0.62, h);
    ctx.fillStyle = '#18181b';
    ctx.fillRect(w * 0.62, 0, w * 0.38, h);
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 54px Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('OXVA', w * 0.31, 82);
    ctx.font = '800 34px Arial, sans-serif';
    ctx.fillText('OX', w * 0.81, 56);
    ctx.font = '700 24px Arial, sans-serif';
    ctx.fillText('PASSION', w * 0.81, 96);
  });
  addBox(oxvaPlastik, 0.3, 1.15, 5.4, -3.35, 3.45, -7.6, darkSteelMat, true);
  addSignPlane(oxvaPlastik, 5.3, 1.08, -3.18, 3.45, -7.6, oxvaLowerMat);
  // White-framed vape store glass doors + white brick right party wall + olive bin
  addBox(oxvaPlastik, 0.14, 2.75, 4.4, -4.15, 1.4, -7.4, shopGlassMat);
  for (const gz of [-5.4, -6.7, -8.0, -9.3]) {
    addBox(oxvaPlastik, 0.16, 2.8, 0.1, -4.1, 1.4, gz, whiteTrimMat);
  }
  addBox(oxvaPlastik, 4.2, 2.8, 0.28, -2.5, 1.4, -10.35, whiteWallMat);
  addBox(oxvaPlastik, 0.56, 0.88, 0.56, -1.35, 0.44, -9.8, oliveBinMat);
  zone2.add(oxvaPlastik);
  addBikeSlot(zone2, -2.35, -6.2, -Math.PI / 2 + 0.14, 'MATIC', 0x18181b, 0.08);
  addBikeSlot(zone2, -2.35, -7.6, -Math.PI / 2 - 0.12, 'MAXI', 0x0f172a, -0.07);

  // 6. TOKO SETIA AQUA AGEN MINUMAN (localZ: -10.5 .. -16.5, Photo 7)
  const tokoSetia = new THREE.Group();
  tokoSetia.name = 'TokoSetiaAqua';
  addBox(tokoSetia, 6.2, 3.0, 5.9, -6.8, 1.5, -13.5, creamWallMat, true);
  // Pitched weathered genteng roof + overhanging grey corrugated porch awning
  const setiaRoof = addBox(tokoSetia, 4.8, 0.18, 6.0, -6.2, 3.65, -13.5, gentengMat, true);
  setiaRoof.rotation.z = -0.35;
  const setiaAwning = addBox(tokoSetia, 3.1, 0.1, 6.0, -2.35, 2.55, -13.5, greyTinRoofMat, true);
  setiaAwning.rotation.z = -0.14;
  // Open left doorway with stacked Aqua crates + green graffiti rolling shutter on right
  addBox(tokoSetia, 0.14, 2.35, 2.2, -3.72, 1.18, -11.9, darkInteriorMat);
  addBox(tokoSetia, 0.65, 1.35, 0.9, -3.45, 0.68, -11.6, creamWallMat);
  addBox(tokoSetia, 0.16, 2.35, 3.1, -3.72, 1.18, -14.8, graffitiShutterMat);
  // Twin sky-blue AQUA signboards ("100% MURNI" + "TOKO SETIA") + oversized 3D AQUA bottle
  const aquaLogoMat = makeBannerMat(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#0284c7';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#bae6fd';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.arc(w / 2, 108, 42, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 30px Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('100%', w / 2, 194);
    ctx.font = '700 24px Arial, sans-serif';
    ctx.fillText('MURNI', w / 2, 228);
  });
  const tokoSetiaMat = makeBannerMat(384, 256, (ctx, w, h) => {
    ctx.fillStyle = '#0284c7';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 66px Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('TOKO', w / 2, 112);
    ctx.fillText('SETIA', w / 2, 192);
  });
  addBox(tokoSetia, 0.12, 1.25, 1.15, -2.55, 3.38, -12.1, navyPylonMat);
  addSignPlane(tokoSetia, 1.1, 1.2, -2.47, 3.38, -12.1, aquaLogoMat);
  addBox(tokoSetia, 0.12, 1.25, 1.65, -2.55, 3.38, -13.65, navyPylonMat);
  addSignPlane(tokoSetia, 1.6, 1.2, -2.47, 3.38, -13.65, tokoSetiaMat);
  // 3D oversized AQUA bottle on awning
  addCyl(tokoSetia, 0.24, 0.26, 1.25, 12, -2.5, 3.35, -14.85, shopGlassMat);
  addCyl(tokoSetia, 0.12, 0.22, 0.28, 12, -2.5, 4.1, -14.85, navyPylonMat);
  // Rustic wooden bench outside
  addBox(tokoSetia, 1.55, 0.45, 0.42, -1.9, 0.23, -13.5, woodMat);
  zone2.add(tokoSetia);
  addBikeSlot(zone2, -1.65, -11.55, -Math.PI / 2 + 0.24, 'MATIC', 0x18181b, 0.08);
  addBikeSlot(zone2, -1.75, -14.65, -Math.PI / 2 - 0.1, 'SCOOPY_RETRO', 0x334155, -0.07);

  // 7. WARTEG D.U. BAHARI "WARTEG DIPATIUKUR" (localZ: -16.5 .. -21.0, Photo 8 left)
  const wartegDu = new THREE.Group();
  wartegDu.name = 'WartegDuBahari';
  addBox(wartegDu, 5.8, 3.4, 4.45, -6.5, 1.7, -18.75, warmInteriorMat, true);
  addBox(wartegDu, 2.8, 0.12, 4.5, -2.4, 2.85, -18.75, greyTinRoofMat);
  // Red upper "WARTEG D.U BAHARI" signboard + Teh Pucuk bottle cutout
  const wartegRedMat = makeBannerMat(384, 192, (ctx, w, h) => {
    ctx.fillStyle = '#c83228';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 6;
    ctx.strokeRect(8, 8, w - 16, h - 16);
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 44px Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('WARTEG D.U', w / 2, 78);
    ctx.font = '900 58px Arial, sans-serif';
    ctx.fillText('BAHARI', w / 2, 148);
  });
  addBox(wartegDu, 0.16, 1.15, 2.4, -1.6, 3.6, -18.9, redPlasticMat);
  addSignPlane(wartegDu, 2.32, 1.08, -1.5, 3.6, -18.9, wartegRedMat);
  addCyl(wartegDu, 0.14, 0.18, 1.65, 10, -1.55, 3.65, -17.35, orangeConeMat);
  // Yellow/green "WARTEG DIPATIUKUR" awning valance & glass food vitrine
  const wartegBannerMat = makeImgBannerMat(BRAND_URLS.wartegDu, 512, 224, (ctx, w, h) => {
    ctx.fillStyle = '#eab308';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#15803d';
    ctx.font = '900 52px Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('WARTEG', w / 2, 86);
    ctx.fillText('DIPATIUKUR', w / 2, 152);
    ctx.fillStyle = '#dc2626';
    ctx.font = '700 24px Arial, sans-serif';
    ctx.fillText('Enak Murah Kenyang!', w / 2, 196);
  });
  addSignPlane(wartegDu, 3.8, 0.92, -1.15, 2.32, -18.75, wartegBannerMat);
  addBox(wartegDu, 0.95, 1.65, 3.4, -1.75, 0.84, -18.75, shopGlassMat);
  addSignPlane(wartegDu, 3.32, 0.82, -1.25, 0.45, -18.75, wartegBannerMat);
  zone2.add(wartegDu);

  // 8. MARTABAK MERTUA (localZ: -21.0 .. -26.0, Photos 8 & 9)
  const martabakMertua = new THREE.Group();
  martabakMertua.name = 'MartabakMertua';
  addBox(martabakMertua, 6.0, 5.2, 4.95, -6.6, 2.6, -23.5, creamWallMat, true);
  addBox(martabakMertua, 0.16, 2.6, 4.2, -3.55, 1.32, -23.5, graffitiShutterMat);
  // Cream upper signboard "Martabak Mertua"
  const mertuaTopMat = makeBannerMat(512, 256, (ctx, w, h) => {
    ctx.fillStyle = '#f5f2e6';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#78716c';
    ctx.lineWidth = 8;
    ctx.strokeRect(6, 6, w - 12, h - 12);
    ctx.fillStyle = '#dc2626';
    ctx.font = 'italic 900 84px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('Mertua', w / 2, 128);
    ctx.fillStyle = '#14532d';
    ctx.font = '800 22px Arial, sans-serif';
    ctx.fillText('SUKSES RAYU CALON MERTUA', w / 2, 182);
    ctx.fillText('JAM BUKA 15.00 - 22.00', w / 2, 224);
  });
  addBox(martabakMertua, 0.2, 2.1, 4.4, -2.7, 4.15, -23.5, whiteTrimMat, true);
  addSignPlane(martabakMertua, 4.3, 2.0, -2.58, 4.15, -23.5, mertuaTopMat);
  // Hanging photo banner "MARTABAK FAVORITNYA PARA MERTUA"
  const mertuaPromoMat = makeImgBannerMat(BRAND_URLS.martabakMertua, 512, 288, (ctx, w, h) => {
    ctx.fillStyle = '#fef3c7';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#b91c1c';
    ctx.font = '900 32px Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('MARTABAK FAVORITNYA', w / 2, 74);
    ctx.fillText('PARA MERTUA', w / 2, 122);
    ctx.fillStyle = '#92400e';
    ctx.fillRect(42, 154, w - 84, 102);
  });
  addSignPlane(martabakMertua, 3.4, 1.35, -2.4, 2.25, -23.5, mertuaPromoMat);
  // Projecting dark-green GoFood sign + round maroon GoFood disc
  addBox(martabakMertua, 1.45, 2.15, 0.16, -1.75, 4.35, -25.85, greenBinMat);
  const gofoodDisc = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.45, 0.45, 0.14, 16)), redPlasticMat);
  gofoodDisc.rotation.x = Math.PI / 2;
  gofoodDisc.position.set(-2.15, 2.4, -25.85);
  martabakMertua.add(gofoodDisc);
  zone2.add(martabakMertua);
  addBikeSlot(zone2, -1.85, -21.8, -Math.PI / 2 + 0.35, 'STREET', 0x1e3a8a, 0.08);
  addBikeSlot(zone2, -1.75, -23.1, -Math.PI / 2 + 0.25, 'STREET', 0xf8fafc, -0.07);

  // 9. WARUNG DISNY "Kembali Ke Selera Asal · WARKOP 24 JAM" (localZ: -26.0 .. -31.0, Photos 8, 9, 10)
  const warungDisny = new THREE.Group();
  warungDisny.name = 'WarungDisny';
  addBox(warungDisny, 5.2, 5.1, 4.95, -7.2, 2.55, -28.5, warmInteriorMat, true);
  // Dark blue vertical corrugated upper backing
  addBox(warungDisny, 0.2, 1.5, 5.0, -2.45, 4.65, -28.5, blueCorrugMat, true);
  // Open walk-in white-tiled dining room with lime-green pillars & wooden tables
  addBox(warungDisny, 4.4, 0.12, 4.8, -4.6, 0.06, -28.5, tileFloorMat);
  addBox(warungDisny, 0.34, 2.65, 0.34, -2.5, 1.32, -26.25, limeWallMat);
  addBox(warungDisny, 0.34, 2.65, 0.34, -2.5, 1.32, -29.6, limeWallMat);
  addBox(warungDisny, 0.34, 2.65, 0.34, -2.5, 1.32, -30.85, limeWallMat);
  for (const tz of [-27.6, -29.2]) {
    addBox(warungDisny, 0.95, 0.72, 1.15, -3.8, 0.38, tz, woodMat);
  }
  // Signature red-green-yellow curved fascia "Warung Disny / Kembali Ke Selera Asal / WARKOP 24 JAM"
  const disnyFasciaMat = makeImgBannerMat(BRAND_URLS.warungDisny, 512, 224, (ctx, w, _h) => {
    ctx.fillStyle = '#e11d48';
    ctx.fillRect(0, 0, w, 72);
    ctx.fillStyle = '#22c55e';
    ctx.fillRect(0, 72, w, 62);
    ctx.fillStyle = '#fde047';
    ctx.fillRect(0, 134, w, 90);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'italic 900 34px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('Kembali Ke Selera Asal', w / 2, 114);
    ctx.font = '800 22px Arial, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('Warung Disny', 18, 44);
    ctx.textAlign = 'right';
    ctx.fillText('WARKOP 24 JAM', w - 18, 44);
    ctx.fillStyle = '#14532d';
    ctx.font = '700 18px Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('AYAM KALIWANG • NASI GILA • INDOMIE • NASI GORENG', w / 2, 188);
  });
  addBox(warungDisny, 0.2, 1.55, 4.95, -2.25, 3.45, -28.5, darkSteelMat, true);
  addSignPlane(warungDisny, 4.86, 1.48, -2.13, 3.45, -28.5, disnyFasciaMat);
  zone2.add(warungDisny);

  // 10. MARTABAK PECENONGAN 78 (localZ: -31.0 .. -36.0, Photos 9 & 10)
  const pecenongan = new THREE.Group();
  pecenongan.name = 'MartabakPecenongan78';
  addBox(pecenongan, 5.2, 5.0, 4.95, -7.2, 2.5, -33.5, whiteWallMat, true);
  addBox(pecenongan, 0.2, 1.4, 3.6, -2.5, 4.55, -32.8, blueCorrugMat);
  // Crisp white red-bordered lightbox "MARTABAK PECENONGAN 78"
  const pecenonganMat = makeBannerMat(
    512,
    192,
    (ctx, w, h) => {
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = '#dc2626';
      ctx.lineWidth = 10;
      ctx.strokeRect(10, 10, w - 20, h - 20);
      ctx.fillStyle = '#dc2626';
      ctx.font = '900 44px Arial, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('MARTABAK', w * 0.42, 74);
      ctx.fillText('PECENONGAN', w * 0.42, 126);
      ctx.beginPath();
      ctx.arc(w * 0.84, 92, 46, 0, Math.PI * 2);
      ctx.stroke();
      ctx.font = '900 46px Arial, sans-serif';
      ctx.fillText('78', w * 0.84, 108);
      ctx.font = '700 20px Arial, sans-serif';
      ctx.fillText('CABANG ASLI JAKARTA · SEJAK 1960', w / 2, 166);
    },
    { doubleSide: true }
  );
  addBox(pecenongan, 0.28, 1.15, 3.6, -2.2, 3.35, -32.8, whiteTrimMat, true);
  addSignPlane(pecenongan, 3.52, 1.08, -2.04, 3.35, -32.8, pecenonganMat);
  // Perpendicular projecting "MARTABAK PECENONGAN 78" sign beside roadside tree
  addBox(pecenongan, 0.2, 1.0, 2.4, -1.75, 3.15, -35.4, whiteTrimMat);
  addSignPlane(pecenongan, 2.34, 0.94, -1.63, 3.15, -35.4, pecenonganMat);
  // Dark brown promo valance "MARTABAK MINI START RP. 5000"
  const miniMat = makeBannerMat(384, 128, (ctx, w, h) => {
    ctx.fillStyle = '#3b2416';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#fbbf24';
    ctx.font = '900 32px Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('MARTABAK MINI', w / 2, 54);
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 38px Arial, sans-serif';
    ctx.fillText('START RP. 5000', w / 2, 104);
  });
  addSignPlane(pecenongan, 2.8, 0.72, -2.18, 2.38, -33.2, miniMat);
  // White-and-red striped serving counter + 3 bright red plastic stools + roadside shade tree
  addBox(pecenongan, 0.95, 1.05, 2.75, -3.2, 0.54, -32.4, whiteTrimMat);
  addBox(pecenongan, 0.98, 0.12, 2.78, -3.18, 0.72, -32.4, redPlasticMat);
  for (const sz of [-31.4, -32.3, -33.25]) {
    addBox(pecenongan, 0.34, 0.45, 0.34, -1.75, 0.23, sz, redPlasticMat);
  }
  addShadeTree(pecenongan, -1.25, -35.3, 1.2);
  zone2.add(pecenongan);
  addBikeSlot(zone2, -1.55, -34.4, -Math.PI / 2 + 0.18, 'MATIC', 0x18181b, 0.08);

  // =========================================================================
  // ZONE 3: INSTITUT TEKNOLOGI HARAPAN BANGSA (ITHB) & KAMPUS HARAPAN BANGSA
  // Aligned 1:1 with dipati-ukur-south (localZ: -36.0 .. -88.0)
  // =========================================================================
  const zone3 = new THREE.Group();
  zone3.name = 'IthbCampusComplex';
  zone3.position.set(-50.1, SW_Y, -282.0);
  zone3.rotation.y = DU_SOUTH_ROT_Y;
  group.add(zone3);

  // Iconic diamond-grid stone-and-concrete front parking forecourt across entire ITHB frontage
  addBox(zone3, 8.6, 0.12, 52.0, -4.3, -0.04, -62.0, ithbDiamondPavingMat);

  // 11. ITHB NEOCLASSICAL MAIN BUILDING + ATM BCA + BILLBOARDS + PYLON (localZ: -36.0 .. -68.0, Photos 11-14)
  const ithbMain = new THREE.Group();
  ithbMain.name = 'IthbNeoclassicalMain';

  // 11A. Left dark-stone boundary wall + navy "Beasiswa Rp. 20 juta + Free Study Tour Singapore" billboard
  addBox(ithbMain, 5.2, 2.8, 0.36, -4.6, 1.4, -36.2, stoneWallMat);
  addBox(ithbMain, 0.45, 2.8, 6.2, -7.0, 1.4, -39.1, stoneWallMat);
  const beasiswaMat = makeImgBannerMat(BRAND_URLS.ithbBeasiswa, 512, 288, (ctx, w, h) => {
    ctx.fillStyle = '#172554';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 26px Arial, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('INSTITUT TEKNOLOGI', 36, 62);
    ctx.fillText('HARAPAN BANGSA', 36, 94);
    ctx.fillStyle = '#facc15';
    ctx.font = '900 32px Arial, sans-serif';
    ctx.fillText('Beasiswa Rp. 20 juta', 36, 168);
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 24px Arial, sans-serif';
    ctx.fillText('+ Free Study Tour Singapore', 36, 212);
  });
  addBox(ithbMain, 0.25, 3.1, 6.1, -6.4, 4.45, -39.1, navyPylonMat, true);
  addSignPlane(ithbMain, 6.0, 3.0, -6.24, 4.45, -39.1, beasiswaMat);

  // 11B. ATM BCA white flat-roof pavilion on left wing (localZ: -42.2 .. -49.2)
  addBox(ithbMain, 3.4, 3.3, 6.8, -6.6, 1.65, -45.6, whiteWallMat, true);
  addBox(ithbMain, 4.2, 0.42, 7.4, -6.2, 3.45, -45.6, whiteTrimMat, true);
  addBox(ithbMain, 0.14, 2.55, 5.4, -4.88, 1.35, -45.6, shopGlassMat);
  const atmBcaMat = makeBannerMat(
    256,
    192,
    (ctx, w, h) => {
      ctx.fillStyle = '#1e3a8a';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#ffffff';
      ctx.font = '900 54px Arial, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('ATM', w / 2, 74);
      ctx.font = 'italic 900 66px Arial, sans-serif';
      ctx.fillText('BCA', w / 2, 148);
    },
    { emissiveHex: 0x1d4ed8, emissiveIntensity: 0.45 }
  );
  addBox(ithbMain, 0.26, 1.25, 1.55, -4.55, 4.35, -44.2, navyPylonMat);
  addSignPlane(ithbMain, 1.48, 1.18, -4.4, 4.35, -44.2, atmBcaMat);

  // Royal-blue campus banner "RAIH KARIER GLOBAL DENGAN PILIHAN PRODI SARJANA TERBAIK"
  const prodiMat = makeImgBannerMat(BRAND_URLS.ithbProdi, 512, 224, (ctx, w, h) => {
    ctx.fillStyle = '#1d4ed8';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#facc15';
    ctx.font = '900 24px Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('RAIH KARIER GLOBAL · PRODI SARJANA TERBAIK', w / 2, 54);
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 18px Arial, sans-serif';
    ctx.fillText('DKV • Online Business • Sistem Informasi • Teknik Industri', w / 2, 114);
    ctx.fillText('Manajemen • Akuntansi • Informatika', w / 2, 148);
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 174, w, 50);
    ctx.fillStyle = '#f472b6';
    ctx.font = '900 22px Arial, sans-serif';
    ctx.fillText('3+1 TAHUN  |  67% BEKERJA SEBELUM LULUS  |  ithb.ac.id', w / 2, 206);
  });
  addBox(ithbMain, 0.16, 2.25, 6.2, -7.85, 5.1, -48.0, navyPylonMat);
  addSignPlane(ithbMain, 6.1, 2.18, -7.75, 5.1, -48.0, prodiMat);

  // 11C. Grand 4-Story Light-Taupe Neoclassical Main Facade (localZ: -42.2 .. -68.0, localX: -8.2 .. -20.5)
  addBox(ithbMain, 12.2, 14.2, 25.8, -14.3, 7.1, -55.1, ithbTaupeMat, true);
  // Dark-charcoal ground-floor neoclassical plinth
  addBox(ithbMain, 0.3, 3.6, 25.9, -8.15, 1.8, -55.1, ithbPlinthMat);
  // White horizontal classical cornices & mansard attic crown
  addBox(ithbMain, 12.8, 0.55, 26.2, -14.1, 11.4, -55.1, whiteTrimMat, true);
  addBox(ithbMain, 11.6, 2.4, 24.8, -14.5, 13.0, -55.1, ithbTaupeMat);
  addBox(ithbMain, 12.2, 0.52, 25.4, -14.3, 14.4, -55.1, whiteTrimMat);
  // Central raised attic parapet crown
  addBox(ithbMain, 11.2, 1.6, 10.6, -14.2, 15.2, -55.0, ithbTaupeMat);
  addBox(ithbMain, 11.6, 0.44, 11.0, -14.1, 16.1, -55.0, whiteTrimMat);

  // Fluted neoclassical pilasters & multi-pane Georgian windows with triangular pediments
  for (const wz of [-44.5, -48.0, -60.5, -64.2]) {
    addBox(ithbMain, 0.18, 2.6, 1.9, -8.12, 7.2, wz, shopGlassMat);
    addBox(ithbMain, 0.24, 0.22, 2.25, -8.06, 8.6, wz, whiteTrimMat);
    // Triangular window pediment
    const ped = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(1.18, 0.65, 3)), whiteTrimMat);
    ped.rotation.y = Math.PI / 2;
    ped.position.set(-8.04, 9.0, wz);
    ithbMain.add(ped);
    addBox(ithbMain, 0.18, 1.8, 1.8, -8.12, 10.2, wz, shopGlassMat);
    addBox(ithbMain, 0.22, 0.16, 2.0, -8.08, 11.15, wz, whiteTrimMat);
  }
  for (const pz of [-42.6, -46.2, -59.0, -62.5, -66.0]) {
    addCyl(ithbMain, 0.26, 0.3, 7.6, 10, -8.02, 7.4, pz, whiteTrimMat, true);
  }

  // 11D. ICONIC GRAND TRIANGULAR PEDIMENT PORTICO (centered at localZ = -54.8, Photos 12-13!)
  addBox(ithbMain, 4.4, 0.95, 9.8, -6.0, 6.25, -54.8, whiteTrimMat, true);
  // Classical triangular gable pediment above portico
  const gableGeo = trackGeo(new THREE.CylinderGeometry(0.1, 4.85, 2.1, 3));
  // Build crisp triangular prism pediment using ExtrudeGeometry
  const pedShape = new THREE.Shape();
  pedShape.moveTo(-4.95, 0);
  pedShape.lineTo(4.95, 0);
  pedShape.lineTo(0, 2.05);
  pedShape.closePath();
  const pedGeo = trackGeo(
    new THREE.ExtrudeGeometry(pedShape, { depth: 4.2, bevelEnabled: false })
  );
  pedGeo.rotateY(Math.PI / 2);
  const pedMesh = new THREE.Mesh(pedGeo, whiteTrimMat);
  pedMesh.position.set(-8.1, 6.72, -54.8);
  pedMesh.castShadow = true;
  ithbMain.add(pedMesh);
  void gableGeo;
  // Entablature signage "INSTITUT TEKNOLOGI HARAPAN BANGSA"
  const ithbEntabMat = makeBannerMat(1024, 128, (ctx, w, h) => {
    ctx.fillStyle = '#e5e7eb';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#1f2937';
    ctx.font = '800 44px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('INSTITUT TEKNOLOGI HARAPAN BANGSA', w / 2, 82);
  });
  addSignPlane(ithbMain, 9.5, 0.85, -3.77, 6.25, -54.8, ithbEntabMat);
  // 4 massive fluted classical portico columns with molded bases & capitals
  for (const cz of [-50.5, -53.35, -56.25, -59.1]) {
    addBox(ithbMain, 0.95, 0.42, 0.95, -4.35, 0.21, cz, ithbPlinthMat);
    addCyl(ithbMain, 0.34, 0.4, 5.45, 14, -4.35, 3.1, cz, whiteTrimMat, true);
    addBox(ithbMain, 0.92, 0.34, 0.92, -4.35, 5.75, cz, whiteTrimMat);
  }
  // Arched dark-wood main campus entrance doorway
  addBox(ithbMain, 0.24, 3.1, 2.5, -8.02, 1.55, -54.8, darkWoodMat);
  addBox(ithbMain, 0.16, 2.35, 1.35, -8.02, 1.45, -52.2, darkWoodMat);
  addBox(ithbMain, 0.16, 2.35, 1.35, -8.02, 1.45, -57.4, darkWoodMat);

  // 11E. Right wing: Purple Magister Manajemen banner + Green electrical boxes + Pos Satpam + Arched Passage (Photo 14)
  const mmBannerMat = makeBannerMat(512, 256, (ctx, w, h) => {
    ctx.fillStyle = '#6d28d9';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#fde047';
    ctx.font = '900 26px Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('MAGISTER MANAJEMEN HARAPAN BANGSA', w / 2, 54);
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 30px Arial, sans-serif';
    ctx.fillText('Kuliah sambil tetap bekerja!', w / 2, 120);
    ctx.fillText('12-18 bulan • Rp. 30 juta', w / 2, 174);
  });
  addBox(ithbMain, 0.16, 2.15, 4.4, -7.85, 5.15, -62.2, navyPylonMat);
  addSignPlane(ithbMain, 4.3, 2.08, -7.75, 5.15, -62.2, mmBannerMat);
  // Twin green electrical cabinets + Cream Pos Satpam security booth
  addBox(ithbMain, 1.25, 1.95, 1.6, -5.8, 0.98, -65.2, greenBinMat, true);
  addBox(ithbMain, 1.85, 2.15, 2.4, -3.1, 1.08, -66.6, creamWallMat, true);
  addBox(ithbMain, 2.25, 0.24, 2.8, -3.1, 2.25, -66.6, whiteTrimMat);
  addBox(ithbMain, 0.12, 1.05, 1.95, -2.14, 1.35, -66.6, shopGlassMat);

  // 11F. Iconic tilted navy-blue vertical totem pylon "INSTITUT ... BANGSA" at front forecourt edge
  const pylonMat = makeBannerMat(
    192,
    512,
    (ctx, w, h) => {
      ctx.fillStyle = '#1e3264';
      ctx.fillRect(0, 0, w, h);
      ctx.save();
      ctx.translate(w / 2, h / 2);
      ctx.rotate(-Math.PI / 2);
      ctx.fillStyle = '#ffffff';
      ctx.font = '900 44px Arial, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('INSTITUT HARAPAN BANGSA', 0, 14);
      ctx.restore();
    },
    { doubleSide: true }
  );
  const pylon1 = addBox(ithbMain, 0.42, 4.6, 1.05, -0.75, 2.3, -58.6, navyPylonMat, true);
  pylon1.rotation.x = -0.1;
  const p1Face = addSignPlane(ithbMain, 0.98, 4.45, -0.52, 2.3, -58.6, pylonMat);
  p1Face.rotation.x = -0.1;
  zone3.add(ithbMain);

  // 12. KAMPUS HARAPAN BANGSA — MODERN EMERALD-GREEN GLASS TOWER (localZ: -68.0 .. -88.0, Photos 14 & 15)
  const ithbGlass = new THREE.Group();
  ithbGlass.name = 'IthbGreenGlassTower';
  // Rear dark interior core + stepped emerald/teal curtain-wall glass facade (6 stories, height ~18.5m)
  addBox(ithbGlass, 13.0, 18.2, 19.8, -14.8, 9.1, -78.0, darkInteriorMat, true);
  addBox(ithbGlass, 0.28, 18.0, 19.6, -8.25, 9.0, -78.0, ithbGreenGlassMat);
  // Protruding stepped modern glass bay on right/south half
  addBox(ithbGlass, 2.4, 14.2, 13.8, -7.2, 11.0, -80.4, ithbGreenGlassMat, true);
  // Crisp silver-grey horizontal & vertical aluminum curtain-wall mullions
  for (let fy = 3.8; fy <= 17.8; fy += 2.8) {
    addBox(ithbGlass, 0.34, 0.16, 19.7, -8.16, fy, -78.0, silverAlumMat);
    if (fy >= 4.2) {
      addBox(ithbGlass, 2.5, 0.16, 13.9, -7.15, fy, -80.4, silverAlumMat);
    }
  }
  for (let mz = -68.6; mz >= -87.6; mz -= 2.35) {
    addBox(ithbGlass, 0.34, 18.0, 0.14, -8.16, 9.0, mz, silverAlumMat);
  }
  // Sleek modern flat metallic portico canopy with "KAMPUS HARAPAN BANGSA"
  addBox(ithbGlass, 5.2, 0.78, 14.2, -5.6, 5.25, -79.2, silverAlumMat, true);
  const khbSignMat = makeBannerMat(768, 128, (ctx, w, h) => {
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#1e293b';
    ctx.font = '900 46px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('KAMPUS HARAPAN BANGSA', w / 2, 82);
  });
  addSignPlane(ithbGlass, 13.6, 0.68, -2.97, 5.25, -79.2, khbSignMat);
  // 4 tall paneled rectangular modern lobby columns
  for (const cz of [-73.5, -77.2, -81.0, -84.8]) {
    addBox(ithbGlass, 0.78, 5.0, 0.78, -3.75, 2.5, cz, silverAlumMat, true);
  }
  // Entrance planter bed + shrubs + second tilted navy monolith pylon "HARAPAN BANGSA"
  addBox(ithbGlass, 2.2, 0.52, 4.8, -5.4, 0.26, -71.5, stoneWallMat);
  for (let i = 0; i < 4; i += 1) {
    const shrub = new THREE.Mesh(trackGeo(new THREE.DodecahedronGeometry(0.68, 0)), leafMidMat);
    shrub.position.set(-5.3, 0.95, -69.8 - i * 1.15);
    ithbGlass.add(shrub);
  }
  const pylon2 = addBox(ithbGlass, 0.42, 4.6, 1.05, -0.75, 2.3, -75.0, navyPylonMat, true);
  pylon2.rotation.x = -0.1;
  const p2Face = addSignPlane(ithbGlass, 0.98, 4.45, -0.52, 2.3, -75.0, pylonMat);
  p2Face.rotation.x = -0.1;
  zone3.add(ithbGlass);

  // 6 GLB Drivable Parked Cars across ITHB's diamond-paved front parking forecourt (Photos 11-15!)
  addCarSlot(zone3, -2.95, -40.2, -Math.PI / 2 - 0.14, 'MPV', 0xcbd5e1, 4.55);
  addCarSlot(zone3, -2.85, -43.0, -Math.PI / 2 - 0.08, 'HATCHBACK', 0x94a3b8, 3.85);
  addCarSlot(zone3, -2.75, -45.8, -Math.PI / 2 + 0.06, 'MPV', 0xf8fafc, 4.35);
  addCarSlot(zone3, -3.15, -51.8, -Math.PI / 2 + 0.04, 'SUV', 0x18181b, 4.5);
  addCarSlot(zone3, -2.65, -55.4, -Math.PI / 2 - 0.12, 'HATCHBACK', 0x4b5563, 3.9);
  addCarSlot(zone3, -2.85, -60.8, -Math.PI / 2 + 0.16, 'SEDAN', 0xb0b8c1, 4.45);

  const cullZones: NorthToBetuahCullZone[] = [
    { group: zone1, minZ: -283.0, maxZ: -252.0, name: 'AkhbarToGadaiRow' },
    { group: zone2, minZ: -319.0, maxZ: -281.5, name: 'OxvaToPecenonganRow' },
    { group: zone3, minZ: -371.5, maxZ: -317.5, name: 'IthbCampusComplex' },
  ];

  const dispose = () => {
    disposed = true;
    akhbarToGadai.dispose();
    geometries.forEach((g) => g.dispose());
    materials.forEach((m) => m.dispose());
    textures.forEach((t) => t.dispose());
  };

  return { group, carSlots, bikeSlots, cullZones, dispose };
}
