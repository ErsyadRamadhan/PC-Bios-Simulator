import * as THREE from 'three';
import type {
  NorthToBetuahBikeSlot,
  NorthToBetuahCarSlot,
  NorthToBetuahCullZone,
} from './DipatiUkurNorthToBetuahBuilder';
import type { OpenSourceCarVariant } from './OpenSourceCarLoader';
import type { OpenSourceBikeVariant } from './OpenSourceMotorcycleLoader';

export interface IthbToMakaroniHandle {
  group: THREE.Group;
  carSlots: NorthToBetuahCarSlot[];
  bikeSlots: NorthToBetuahBikeSlot[];
  cullZones: NorthToBetuahCullZone[];
  dispose: () => void;
}

// Exact yaw aligning local -Z along DU_MULTATULI (-34.16, -375.72) -> DU_SEKELOA (-62.94, -489.84)
const DU_SEKELOA_ROT_Y = 0.24704;
const ROW_ORIGIN_X = -42.5;
const ROW_ORIGIN_Z = -373.62;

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
 * 1:1 Photo-faithful Jl. Dipati Ukur continuation right from the south end of ITHB (Kampus Harapan Bangsa)
 * through Warmindo Gede MiMilik, Indomaret Dipati Ukur 80A / RM Uni Kapau Jaya, Vilour Custom Apparel (No. 76A),
 * Apotek Nusa Indah, Gokil Zone PS4-PS5, and Makaroni Ngehe (No. 76).
 *
 * Mounted directly in WORLD SPACE along DU_MULTATULI -> DU_SEKELOA in 2 distance-culled static-batched zones:
 *  1. IthbEndToIndomaretRow: ITHB South Wing & Veritas Signboard -> Warmindo Gede MiMilik -> Indomaret 80A / RM Uni Kapau Jaya
 *  2. VilourToMakaroniNgeheRow: Red-Brick Heritage Building & VILOUR 76A -> Apotek Nusa Indah / Gokil Zone / Makaroni Ngehe
 */
export function buildIthbToMakaroniNgeheRow(options: { groundY: number }): IthbToMakaroniHandle {
  const SW_Y = options.groundY;
  const group = new THREE.Group();
  group.name = 'DipatiUkurIthbToMakaroniRow';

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

  // =========================================================================
  // SHARED ARCHITECTURAL & PROCEDURAL MATERIALS
  // =========================================================================
  const whiteWallMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xece9e2, roughness: 0.84 }));
  const creamWallMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xf1e8d6, roughness: 0.82 }));
  const paleBlueWallMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x9cb4cc, roughness: 0.86 }));
  const ithbTaupeMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xc2bfb7, roughness: 0.78 }));
  const stoneWallMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x545452, roughness: 0.92 }));
  const darkSlateMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x26292e, roughness: 0.65, metalness: 0.22 }));
  const darkSteelMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x1c2026, roughness: 0.56, metalness: 0.44 }));
  const silverAlumMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xbac2cb, roughness: 0.36, metalness: 0.52 }));
  const whiteTrimMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xf4f5f7, roughness: 0.46, metalness: 0.14 }));
  const darkWoodMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x3b2416, roughness: 0.78 }));
  const warmWoodMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x7c4e2a, roughness: 0.72 }));
  const copperMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x9a5534, roughness: 0.34, metalness: 0.62 }));
  const redAwningMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xc81e1e, roughness: 0.68 }));
  const orangeConeMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xea580c, roughness: 0.52 }));
  const greenBinMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.62 }));
  const blueSignMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.48 }));
  const concreteFloorMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x9ea2a6, roughness: 0.9 }));
  const conblockMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x828487, roughness: 0.92 }));
  const whiteTileMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.62 }));
  const rustedTinMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x6b4c3d, roughness: 0.88, metalness: 0.18 }));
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
  const redCurtainGlassMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x7f1d1d,
      roughness: 0.32,
      metalness: 0.14,
    })
  );

  // Procedural exposed red-brick with crisp white mortar (Vilour No. 76A heritage building, Photos 7-8!)
  const vilourRedBrickMat = (() => {
    const res = makeCanvas(256, 256);
    let tex: THREE.CanvasTexture | null = null;
    if (res) {
      const { canvas, ctx } = res;
      ctx.fillStyle = '#e5e7eb'; // crisp white mortar lines
      ctx.fillRect(0, 0, 256, 256);
      for (let r = 0; r < 16; r += 1) {
        const off = (r % 2) * 16;
        for (let c = -1; c < 9; c += 1) {
          const j = ((r * 23 + c * 17) % 24) - 12;
          ctx.fillStyle = `rgb(${156 + j}, ${74 + Math.round(j * 0.5)}, ${62 + Math.round(j * 0.4)})`;
          ctx.fillRect(c * 32 + off + 2, r * 16 + 2, 28, 12);
        }
      }
      tex = trackTex(makeTex(canvas, 6, 2, true));
    }
    return trackMat(new THREE.MeshStandardMaterial({ color: 0xffffff, map: tex ?? undefined, roughness: 0.88 }));
  })();

  // ITHB diamond-grid stone paving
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
      tex = trackTex(makeTex(canvas, 4, 2, true));
    }
    return trackMat(new THREE.MeshStandardMaterial({ color: 0xffffff, map: tex ?? undefined, roughness: 0.86 }));
  })();

  const addShadeTree = (parent: THREE.Object3D, x: number, z: number, scale = 1.0) => {
    addCyl(parent, 0.22 * scale, 0.32 * scale, 3.8 * scale, 7, x, 1.9 * scale, z, trunkMat, true);
    const c1 = new THREE.Mesh(trackGeo(new THREE.DodecahedronGeometry(1.85 * scale, 1)), leafDarkMat);
    c1.position.set(x, 4.5 * scale, z);
    c1.scale.set(1.15, 0.88, 1.15);
    c1.castShadow = true;
    const c2 = new THREE.Mesh(trackGeo(new THREE.DodecahedronGeometry(1.4 * scale, 1)), leafMidMat);
    c2.position.set(x + 0.5 * scale, 5.1 * scale, z - 0.35 * scale);
    parent.add(c1, c2);
  };

  // GLB Vehicle Slot Helpers
  const carSlots: NorthToBetuahCarSlot[] = [];
  const bikeSlots: NorthToBetuahBikeSlot[] = [];

  const addCarSlot = (
    zoneGroup: THREE.Group,
    x: number,
    z: number,
    rotY: number,
    variant: OpenSourceCarVariant,
    bodyHex: number,
    targetLength = 4.35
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
  // ZONE 1: ITHB SOUTH END -> WARMINDO GEDE MIMILIK -> INDOMARET 80A / RM UNI KAPAU JAYA
  // =========================================================================
  const zone1 = new THREE.Group();
  zone1.name = 'IthbEndToIndomaretRow';
  zone1.position.set(ROW_ORIGIN_X, SW_Y, ROW_ORIGIN_Z);
  zone1.rotation.y = DU_SEKELOA_ROT_Y;
  group.add(zone1);

  // 1. ITHB SOUTH END WING & GIANT SLATE-GREY "VERITAS VOS LIBERABIT" SIGNBOARD (localZ: +1.0 .. -2.5, Photos 1-3)
  const ithbEnd = new THREE.Group();
  ithbEnd.name = 'IthbSouthEndWing';
  addBox(ithbEnd, 8.2, 0.1, 3.8, -4.1, -0.04, -0.7, ithbDiamondPavingMat);
  // Neoclassical corner wing continuing seamlessly from green glass tower
  addBox(ithbEnd, 9.6, 14.4, 3.6, -13.0, 7.2, -0.8, ithbTaupeMat, true);
  addBox(ithbEnd, 10.0, 0.48, 3.8, -12.9, 11.6, -0.8, whiteTrimMat);
  addBox(ithbEnd, 9.8, 0.44, 3.7, -13.0, 14.5, -0.8, whiteTrimMat);
  // White pedimented multi-pane windows + ground lobby glass
  addBox(ithbEnd, 0.18, 2.8, 2.0, -8.12, 7.2, -0.6, shopGlassMat);
  addBox(ithbEnd, 0.24, 0.22, 2.35, -8.06, 8.7, -0.6, whiteTrimMat);
  const cornerPed = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(1.2, 0.68, 3)), whiteTrimMat);
  cornerPed.rotation.y = Math.PI / 2;
  cornerPed.position.set(-8.04, 9.15, -0.6);
  ithbEnd.add(cornerPed);
  addBox(ithbEnd, 0.16, 3.2, 3.4, -8.12, 1.65, -0.8, shopGlassMat);
  // Ornamental small tree + green bin + 2 orange traffic cones
  addShadeTree(ithbEnd, -6.9, 0.2, 0.55);
  addBox(ithbEnd, 0.45, 0.72, 0.45, -7.2, 0.36, 0.85, greenBinMat);
  addCyl(ithbEnd, 0.06, 0.18, 0.56, 8, -1.35, 0.28, 0.95, orangeConeMat);
  addCyl(ithbEnd, 0.06, 0.18, 0.56, 8, -1.65, 0.28, 0.45, orangeConeMat);
  // Iconic large dark-slate monument signboard "INSTITUT TEKNOLOGI HARAPAN BANGSA / Veritas vos liberabit"
  addBox(ithbEnd, 5.2, 1.45, 0.42, -3.9, 0.72, -2.2, stoneWallMat, true);
  const veritasMat = makeBannerMat(768, 384, (ctx, w, h) => {
    ctx.fillStyle = '#474c52';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#18181b';
    ctx.lineWidth = 18;
    ctx.strokeRect(9, 9, w - 18, h - 18);
    // Shield crest with blue lighthouse & crimson wave
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(64, 72);
    ctx.lineTo(206, 72);
    ctx.lineTo(206, 210);
    ctx.quadraticCurveTo(206, 274, 135, 308);
    ctx.quadraticCurveTo(64, 274, 64, 210);
    ctx.closePath();
    ctx.lineWidth = 12;
    ctx.strokeStyle = '#1d4ed8';
    ctx.stroke();
    // Lighthouse tower
    ctx.fillStyle = '#1e40af';
    ctx.fillRect(118, 126, 34, 108);
    ctx.fillStyle = '#60a5fa';
    ctx.fillRect(126, 144, 18, 16);
    ctx.fillRect(126, 174, 18, 16);
    // Crimson wave ribbon
    ctx.fillStyle = '#dc2626';
    ctx.beginPath();
    ctx.moveTo(76, 232);
    ctx.quadraticCurveTo(135, 200, 194, 238);
    ctx.lineTo(182, 266);
    ctx.quadraticCurveTo(135, 240, 88, 264);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    // Silver metallic stacked lettering
    ctx.fillStyle = '#e5e7eb';
    ctx.font = '900 48px Arial, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('INSTITUT', 248, 110);
    ctx.fillText('TEKNOLOGI', 248, 168);
    ctx.fillText('HARAPAN', 248, 226);
    ctx.fillText('BANGSA', 248, 284);
    ctx.fillStyle = '#dc2626';
    ctx.font = 'italic 700 32px Georgia, serif';
    ctx.fillText('Veritas vos liberabit', 248, 336);
  });
  addBox(ithbEnd, 4.9, 2.45, 0.32, -3.7, 2.65, -2.2, darkSlateMat, true);
  addSignPlane(ithbEnd, 4.72, 2.3, -3.7, 2.65, -2.02, veritasMat, 0);
  // Big overhanging shade tree right beside the Veritas signboard (Photo 2)
  addShadeTree(ithbEnd, -1.2, -2.5, 1.35);
  zone1.add(ithbEnd);
  // 3 GLB Drivable Parked Cars on diamond paving (white MPV, light-blue hatchback, black hatchback)
  addCarSlot(zone1, -3.3, 1.25, -Math.PI / 2 - 0.14, 'MPV', 0xf8fafc, 4.4);
  addCarSlot(zone1, -3.55, -0.15, -Math.PI / 2 - 0.1, 'HATCHBACK', 0x7ea1c4, 3.75);
  addCarSlot(zone1, -3.8, -1.45, -Math.PI / 2 - 0.08, 'HATCHBACK', 0x18181b, 3.7);

  // 2. WARMINDO GEDE MIMILIK & RM UNI KAPAU JAYA ALLEY KIOSK (localZ: -2.5 .. -8.0, Photo 4 left)
  const warmindo = new THREE.Group();
  warmindo.name = 'WarmindoGedeMiMilik';
  addBox(warmindo, 7.6, 0.1, 5.5, -3.8, -0.05, -5.25, concreteFloorMat);
  addBox(warmindo, 5.2, 3.3, 5.4, -6.2, 1.65, -5.25, whiteWallMat, true);
  addBox(warmindo, 4.8, 0.14, 5.5, -3.8, 3.25, -5.25, rustedTinMat);
  // Green/brown fascia "Warmindo Gede MiMilik"
  const warmindoMat = makeBannerMat(512, 128, (ctx, w, h) => {
    ctx.fillStyle = '#92400e';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#fef08a';
    ctx.font = 'italic 900 44px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('Warmindo Gede MiMilik', w / 2, 78);
  });
  addBox(warmindo, 0.18, 0.78, 5.2, -1.65, 3.1, -5.25, darkWoodMat);
  addSignPlane(warmindo, 5.1, 0.72, -1.54, 3.1, -5.25, warmindoMat);
  // Indomie showcase with red "INDOMIE SELERAKU" skirt + hanging vertical RM UNI KAPAU JAYA banner
  addBox(warmindo, 0.95, 1.65, 2.6, -2.5, 0.84, -4.7, shopGlassMat);
  addBox(warmindo, 0.98, 0.85, 2.65, -2.48, 0.44, -4.7, redAwningMat);
  const kapauStripMat = makeBannerMat(
    128,
    384,
    (ctx, w, h) => {
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#dc2626';
      ctx.font = '900 24px Arial, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('RM UNI', w / 2, 46);
      ctx.fillText('KAPAU', w / 2, 92);
      ctx.fillText('JAYA', w / 2, 138);
      ctx.fillStyle = '#15803d';
      ctx.font = '700 16px Arial, sans-serif';
      ctx.fillText('Lantai 2', w / 2, 220);
      ctx.fillText('No. 80A', w / 2, 260);
    },
    { doubleSide: true }
  );
  addSignPlane(warmindo, 0.75, 2.1, -1.65, 1.75, -5.45, kapauStripMat);
  // Red-checkered sidewalk table & black office chair
  addBox(warmindo, 0.82, 0.72, 0.95, -1.25, 0.36, -6.5, redAwningMat);
  addBox(warmindo, 0.46, 0.85, 0.46, -1.0, 0.43, -5.3, darkSteelMat);
  zone1.add(warmindo);

  // 3. INDOMARET DIPATI UKUR 80A (L1) + RM UNI KAPAU JAYA (L2) + POLE SIGN (localZ: -8.0 .. -22.5, Photos 4-6)
  const indomaret80 = new THREE.Group();
  indomaret80.name = 'IndomaretUniKapau80A';
  addBox(indomaret80, 9.2, 0.1, 14.5, -4.6, -0.05, -15.25, conblockMat);
  // 2-story commercial building shell
  addBox(indomaret80, 9.5, 7.8, 14.4, -10.8, 3.9, -15.25, creamWallMat, true);
  addBox(indomaret80, 10.6, 0.36, 14.5, -10.2, 7.9, -15.25, darkSteelMat);
  // Iconic full-width red-blue-yellow Indomaret fascia ribbon + brown wood-slat soffit
  const indoRibbonMat = makeBannerMat(1024, 160, (ctx, w, h) => {
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(0, 0, w, h * 0.34);
    ctx.fillStyle = '#1d4ed8';
    ctx.fillRect(0, h * 0.34, w, h * 0.34);
    ctx.fillStyle = '#facc15';
    ctx.fillRect(0, h * 0.68, w, h * 0.32);
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 18px Arial, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('DIPATIUKUR 80 A', 22, 34);
    // Oval Indomaret emblem on right
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.ellipse(w - 135, h / 2, 106, 46, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#dc2626';
    ctx.lineWidth = 5;
    ctx.stroke();
    ctx.fillStyle = '#1d4ed8';
    ctx.font = 'italic 900 34px Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Indomaret', w - 135, h / 2 + 12);
  });
  addBox(indomaret80, 0.28, 1.32, 14.4, -5.6, 6.75, -15.25, warmWoodMat, true);
  addSignPlane(indomaret80, 14.3, 1.18, -5.44, 6.75, -15.25, indoRibbonMat);
  // Floor 2: Left yellow "RM UNI KAPAU JAYA PINDAH KE LANTAI 2" banner + center red-white bunting balcony + right RM Uni Kapau Jaya
  const kapauMoveMat = makeBannerMat(384, 160, (ctx, w, h) => {
    ctx.fillStyle = '#d4d46c';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#14532d';
    ctx.font = '900 32px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('RM UNI KAPAU JAYA', w / 2, 66);
    ctx.fillText('PINDAH KE LANTAI 2', w / 2, 118);
  });
  addSignPlane(indomaret80, 4.4, 1.45, -5.65, 5.15, -10.5, kapauMoveMat);
  // Center L2 balcony draped in red-and-white independence bunting
  const buntingMat = makeBannerMat(256, 96, (ctx, w, h) => {
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(0, 0, w, h * 0.55);
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(0, h * 0.55, w, h * 0.45);
  });
  addBox(indomaret80, 1.2, 0.95, 4.4, -5.45, 4.2, -15.0, buntingMat);
  // Right L2 RM Uni Kapau Jaya window banner with Minangkabau Rumah Gadang roof emblem
  const kapauMainMat = makeBannerMat(768, 384, (ctx, w, h) => {
    ctx.fillStyle = '#18181b';
    ctx.fillRect(0, 0, w, h * 0.74);
    ctx.fillStyle = '#d4d46c';
    ctx.fillRect(0, h * 0.74, w, h * 0.26);
    ctx.fillStyle = '#dc2626';
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 4;
    ctx.font = '900 54px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.strokeText('RM UNI KAPAU JAYA', w / 2, 74);
    ctx.fillText('RM UNI KAPAU JAYA', w / 2, 74);
    // Spiked Minangkabau Rumah Gadang roof silhouette
    ctx.beginPath();
    ctx.moveTo(230, 194);
    ctx.lineTo(270, 118);
    ctx.quadraticCurveTo(320, 166, 354, 108);
    ctx.lineTo(384, 152);
    ctx.lineTo(414, 108);
    ctx.quadraticCurveTo(448, 166, 498, 118);
    ctx.lineTo(538, 194);
    ctx.closePath();
    ctx.fillStyle = '#b91c1c';
    ctx.fill();
    ctx.strokeStyle = '#fca5a5';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 32px Arial, sans-serif';
    ctx.fillText('Jln. Dipatiukur No. 80A', w / 2, 250);
    ctx.fillStyle = '#14532d';
    ctx.font = '900 40px Georgia, serif';
    ctx.fillText('RM UNI KAPAU JAYA', w / 2, 344);
  });
  addSignPlane(indomaret80, 4.8, 2.35, -5.55, 4.85, -19.8, kapauMainMat);
  // Floor 1: White canopy + classical round columns + Indomaret entrance + "PROMO INDOMARET" & "PARKIR GRATIS" banners
  addBox(indomaret80, 2.2, 0.22, 14.5, -5.1, 3.35, -15.25, whiteTrimMat, true);
  for (const cz of [-10.2, -13.2, -16.8, -19.8]) {
    addCyl(indomaret80, 0.22, 0.26, 3.3, 10, -5.25, 1.65, cz, whiteTrimMat, true);
  }
  addBox(indomaret80, 0.16, 2.85, 7.6, -6.1, 1.45, -15.6, shopGlassMat);
  const promoMat = makeBannerMat(384, 128, (ctx, w, h) => {
    ctx.fillStyle = '#fef08a';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(0, 0, w, 34);
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 18px Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('PROMO INDOMARET PALING MURAH', w / 2, 24);
    ctx.fillStyle = '#1d4ed8';
    ctx.font = '900 32px Arial, sans-serif';
    ctx.fillText('17.900  •  13.500  •  14.900', w / 2, 92);
  });
  addSignPlane(indomaret80, 3.2, 0.95, -4.95, 2.75, -11.4, promoMat);
  const parkirMat = makeBannerMat(256, 128, (ctx, w, h) => {
    ctx.fillStyle = '#1d4ed8';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 32px Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('PARKIR GRATIS', w / 2, 64);
    ctx.font = '700 14px Arial, sans-serif';
    ctx.fillText('KHUSUS KONSUMEN INDOMARET', w / 2, 96);
  });
  addSignPlane(indomaret80, 2.4, 0.85, -4.95, 2.75, -18.8, parkirMat);
  // Iconic Roadside Indomaret Double-Sided Pole Sign + Blue Amenities Strip + Coffee Gold Disc (Photo 6!)
  const indoPoleMat = makeBannerMat(
    512,
    192,
    (ctx, w, h) => {
      ctx.fillStyle = '#dc2626';
      ctx.fillRect(0, 0, w, h * 0.34);
      ctx.fillStyle = '#1d4ed8';
      ctx.fillRect(0, h * 0.34, w, h * 0.34);
      ctx.fillStyle = '#facc15';
      ctx.fillRect(0, h * 0.68, w, h * 0.32);
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.ellipse(w / 2, h / 2, 160, 62, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#1d4ed8';
      ctx.font = 'italic 900 52px Arial, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Indomaret', w / 2, h / 2 + 18);
    },
    { doubleSide: true }
  );
  addCyl(indomaret80, 0.08, 0.1, 4.9, 8, -0.95, 2.45, -21.9, silverAlumMat, true);
  addBox(indomaret80, 2.45, 0.92, 0.24, -1.65, 4.35, -21.9, whiteTrimMat, true);
  addSignPlane(indomaret80, 2.35, 0.84, -1.65, 4.35, -21.77, indoPoleMat, 0);
  addSignPlane(indomaret80, 2.35, 0.84, -1.65, 4.35, -22.03, indoPoleMat, Math.PI);
  addBox(indomaret80, 2.45, 0.44, 0.2, -1.65, 3.6, -21.9, blueSignMat);
  addCyl(indomaret80, 0.06, 0.18, 0.56, 8, -0.75, 0.28, -22.15, orangeConeMat);
  zone1.add(indomaret80);
  // 5 GLB Parked Scooters on Indomaret conblock forecourt
  addBikeSlot(zone1, -3.1, -9.8, -Math.PI / 2 + 0.14, 'MATIC', 0x18181b, 0.08);
  addBikeSlot(zone1, -3.1, -11.0, -Math.PI / 2 + 0.1, 'MAXI', 0x1e293b, -0.07);
  addBikeSlot(zone1, -3.1, -12.3, -Math.PI / 2 - 0.12, 'SCOOPY_RETRO', 0x991b1b, 0.08);
  addBikeSlot(zone1, -3.1, -17.8, -Math.PI / 2 + 0.18, 'MATIC', 0x0f172a, 0.08);
  addBikeSlot(zone1, -3.1, -19.2, -Math.PI / 2 - 0.08, 'MATIC', 0x334155, -0.07);

  // =========================================================================
  // ZONE 2: VILOUR RED-BRICK BUILDING (No. 76A) -> APOTEK NUSA INDAH / GOKIL ZONE / MAKARONI NGEHE (No. 76)
  // =========================================================================
  const zone2 = new THREE.Group();
  zone2.name = 'VilourToMakaroniNgeheRow';
  zone2.position.set(ROW_ORIGIN_X, SW_Y, ROW_ORIGIN_Z);
  zone2.rotation.y = DU_SEKELOA_ROT_Y;
  group.add(zone2);

  // 4. RED-BRICK 2-STORY HERITAGE COMMERCIAL BUILDING & VILOUR CUSTOM APPAREL No. 76A (localZ: -22.5 .. -41.5, Photos 7-8)
  const vilour = new THREE.Group();
  vilour.name = 'VilourRedBrickBuilding';
  addBox(vilour, 8.8, 0.1, 19.0, -4.4, -0.05, -32.0, concreteFloorMat);
  // Ground-floor exposed red-brick facade + upper dark-wood open veranda balcony + dark timber roof
  addBox(vilour, 9.2, 3.65, 18.8, -10.8, 1.82, -32.0, vilourRedBrickMat, true);
  addBox(vilour, 8.6, 3.1, 18.8, -11.4, 5.15, -32.0, darkWoodMat, true);
  const vilourRoof = addBox(vilour, 10.6, 0.24, 19.0, -10.2, 6.95, -32.0, darkSteelMat, true);
  vilourRoof.rotation.z = -0.14;
  // L2 continuous veranda steel railing
  addBox(vilour, 0.08, 0.95, 18.6, -6.25, 4.15, -32.0, darkSteelMat);
  // Left bay: White-framed multi-pane red-curtained window + central arched glazed doorway under projecting white concrete balcony
  addBox(vilour, 0.16, 2.2, 3.2, -6.12, 1.65, -25.8, redCurtainGlassMat);
  addBox(vilour, 0.2, 0.12, 3.4, -6.08, 2.8, -25.8, whiteTrimMat);
  addBox(vilour, 0.2, 0.12, 3.4, -6.08, 0.52, -25.8, whiteTrimMat);
  addBox(vilour, 0.16, 2.7, 2.1, -6.12, 1.38, -29.1, shopGlassMat);
  addBox(vilour, 1.8, 0.28, 3.9, -5.3, 3.65, -29.1, whiteTrimMat, true);
  addBox(vilour, 0.08, 0.95, 3.8, -4.45, 4.25, -29.1, darkSteelMat);
  // Mid bay: Red "DIKONTRAKAN 0813.1347.5276" banner + glass storefront with copper urns
  const dikontrakanMat = makeBannerMat(256, 96, (ctx, w, h) => {
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 32px Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('DIKONTRAKAN', w / 2, 46);
    ctx.font = '800 22px Arial, sans-serif';
    ctx.fillText('0813.1347.5276', w / 2, 80);
  });
  addSignPlane(vilour, 2.2, 0.72, -5.95, 3.4, -32.2, dikontrakanMat);
  addBox(vilour, 0.16, 2.6, 3.4, -6.12, 1.32, -32.2, shopGlassMat);
  addCyl(vilour, 0.2, 0.24, 1.05, 10, -5.65, 0.55, -31.1, copperMat);
  addCyl(vilour, 0.2, 0.24, 1.05, 10, -5.65, 0.55, -33.2, copperMat);
  // Right bay: VILOUR Custom Apparel (No. 76A) — Tall olive-yellow vertical monolith pillar
  const vilourPillarMat = makeBannerMat(384, 768, (ctx, w, h) => {
    ctx.fillStyle = '#c8c464';
    ctx.fillRect(0, 0, w, h * 0.76);
    ctx.fillStyle = '#1f2937';
    ctx.fillRect(0, h * 0.76, w, h * 0.24);
    // Circular charcoal V emblem
    ctx.beginPath();
    ctx.arc(w / 2, 102, 68, 0, Math.PI * 2);
    ctx.fillStyle = '#27272a';
    ctx.fill();
    ctx.fillStyle = '#c8c464';
    ctx.font = '900 66px Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('V', w / 2, 114);
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 20px Arial, sans-serif';
    ctx.fillText('VILOUR', w / 2, 148);
    ctx.fillStyle = '#1f2937';
    ctx.font = '800 24px Arial, sans-serif';
    ctx.fillText('READY STOCK & CUSTOMIZE', w / 2, 214);
    ctx.font = '900 44px Arial, sans-serif';
    ctx.fillText('T-SHIRT', w / 2, 290);
    ctx.fillText('POLOSHIRT', w / 2, 352);
    ctx.fillText('SWEATER', w / 2, 414);
    ctx.fillText('JACKET', w / 2, 476);
    ctx.fillText('JERSEY', w / 2, 538);
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 24px Arial, sans-serif';
    ctx.fillText('JL. DIPATIUKUR NO. 76A', w / 2, h - 110);
    ctx.fillText('BANDUNG', w / 2, h - 72);
    ctx.fillStyle = '#fde047';
    ctx.font = '900 28px Arial, sans-serif';
    ctx.fillText('022 - 2506643', w / 2, h - 28);
  });
  addBox(vilour, 0.45, 3.7, 1.45, -5.1, 1.9, -34.6, darkSteelMat, true);
  addSignPlane(vilour, 1.38, 3.6, -4.85, 1.9, -34.6, vilourPillarMat);
  // Silver "VILOUR" lintel sign + wood-framed glass door + blue "P PARKIR KHUSUS PELANGGAN VILOUR"
  const vilourLintelMat = makeBannerMat(256, 64, (ctx, w, h) => {
    ctx.fillStyle = '#64748b';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 36px Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('VILOUR', w / 2, 44);
  });
  addBox(vilour, 0.16, 0.46, 2.2, -5.95, 2.75, -36.5, silverAlumMat);
  addSignPlane(vilour, 2.12, 0.4, -5.85, 2.75, -36.5, vilourLintelMat);
  addBox(vilour, 0.14, 2.4, 1.9, -6.12, 1.22, -36.5, shopGlassMat);
  const parkirVilourMat = makeBannerMat(128, 192, (ctx, w, h) => {
    ctx.fillStyle = '#1d4ed8';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 72px Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('P', w / 2, 86);
    ctx.font = '800 16px Arial, sans-serif';
    ctx.fillText('PARKIR KHUSUS', w / 2, 134);
    ctx.fillText('VILOUR', w / 2, 164);
  });
  addSignPlane(vilour, 0.85, 1.2, -5.95, 2.0, -37.9, parkirVilourMat);
  // Projecting corrugated steel canopy over Vilour mannequin display window
  addBox(vilour, 3.4, 0.16, 4.6, -4.4, 3.25, -39.4, silverAlumMat, true);
  addBox(vilour, 0.16, 2.2, 2.6, -6.12, 1.45, -39.4, shopGlassMat);
  // Round projecting white "VILOUR" lightbox disc on right brick pillar + lush green shrub
  const vilourRoundMat = makeBannerMat(
    256,
    256,
    (ctx, w, h) => {
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.arc(w / 2, h / 2, 118, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#27272a';
      ctx.font = '900 44px Arial, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('VILOUR', w / 2, 152);
    },
    { doubleSide: true }
  );
  addBox(vilour, 0.85, 3.2, 0.85, -1.65, 1.6, -41.2, vilourRedBrickMat, true);
  const vilourDisc = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.68, 0.68, 0.24, 18)), vilourRoundMat);
  vilourDisc.rotation.x = Math.PI / 2;
  vilourDisc.position.set(-1.35, 3.35, -41.2);
  vilour.add(vilourDisc);
  addShadeTree(vilour, -1.35, -41.5, 0.65);
  zone2.add(vilour);
  // Bright orange Suzuki Ignis-style GLB drivable hatchback + 2 parked scooters (Photos 7 & 8!)
  addCarSlot(zone2, -3.15, -39.1, -Math.PI / 2 + 0.08, 'HATCHBACK', 0xd9481e, 3.75);
  addBikeSlot(zone2, -4.55, -25.4, -Math.PI / 2 + 0.35, 'MATIC', 0x18181b, 0.08);
  addBikeSlot(zone2, -4.45, -28.0, -Math.PI / 2 + 0.28, 'MATIC', 0x27272a, -0.07);

  // 5. APOTEK NUSA INDAH + GOKIL ZONE PS4-PS5 + MAKARONI NGEHE (localZ: -41.5 .. -56.5, Photos 8-10)
  const makaroni = new THREE.Group();
  makaroni.name = 'ApotekGokilMakaroniNgehe';
  addBox(makaroni, 8.8, 0.1, 15.0, -4.4, -0.05, -49.0, concreteFloorMat);
  addBox(makaroni, 4.6, 0.12, 4.4, -3.2, 0.02, -44.2, whiteTileMat);
  // 3-story weathered pale-blue & cream commercial building (Jl. Dipatiukur No. 76)
  addBox(makaroni, 9.6, 10.6, 12.2, -10.8, 5.3, -50.2, whiteWallMat, true);
  // Top floor pale-blue upper facade band + dark multi-pane windows + rusted attic roof
  addBox(makaroni, 0.24, 3.2, 12.3, -5.98, 8.7, -50.2, paleBlueWallMat);
  addBox(makaroni, 0.16, 2.2, 11.2, -5.88, 8.6, -50.2, shopGlassMat);
  addBox(makaroni, 0.16, 2.4, 11.2, -5.92, 5.6, -50.2, shopGlassMat);
  addBox(makaroni, 10.8, 0.3, 12.6, -10.2, 10.75, -50.2, rustedTinMat, true);
  // Left courtyard wall: Projecting vintage rusted "APOTIK PHARMACY NUSA INDAH" frame + blue Oskadon billboard
  const apotikOldMat = makeBannerMat(
    384,
    192,
    (ctx, w, h) => {
      ctx.fillStyle = '#e7e5e4';
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = '#7c2d12';
      ctx.lineWidth = 8;
      ctx.strokeRect(6, 6, w - 12, h - 12);
      ctx.fillStyle = '#7c2d12';
      ctx.font = '900 44px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillText('APOTIK', w / 2, 62);
      ctx.fillStyle = '#334155';
      ctx.font = '700 26px Arial, sans-serif';
      ctx.fillText('PHARMACY', w / 2, 102);
      ctx.fillStyle = '#7c2d12';
      ctx.font = '900 38px Georgia, serif';
      ctx.fillText('NUSA INDAH', w / 2, 152);
    },
    { doubleSide: true }
  );
  addBox(makaroni, 2.4, 1.35, 0.16, -2.55, 4.35, -42.2, rustedTinMat);
  addSignPlane(makaroni, 2.32, 1.28, -2.55, 4.35, -42.1, apotikOldMat, 0);
  addSignPlane(makaroni, 2.32, 1.28, -2.55, 4.35, -42.3, apotikOldMat, Math.PI);
  const oskadonMat = makeBannerMat(768, 384, (ctx, w, h) => {
    ctx.fillStyle = '#1e3a8a';
    ctx.fillRect(0, 0, w, h * 0.8);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, h * 0.8, w, h * 0.2);
    ctx.fillStyle = '#fde047';
    ctx.font = 'italic 900 44px Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Oskadon Pancen Oye!', w / 2, 72);
    // 3 colorful blister-box product illustrations
    const boxColors = ['#2563eb', '#dc2626', '#16a34a'];
    for (let i = 0; i < 3; i += 1) {
      const bx = 92 + i * 185;
      ctx.fillStyle = boxColors[i];
      ctx.fillRect(bx, 114, 144, 152);
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 4;
      ctx.strokeRect(bx, 114, 144, 152);
      ctx.fillStyle = '#ffffff';
      ctx.font = '900 22px Arial, sans-serif';
      ctx.fillText('OSKADON', bx + 72, 194);
    }
    ctx.fillStyle = '#0f172a';
    ctx.font = '900 40px Arial, sans-serif';
    ctx.fillText('APOTEK NUSA INDAH', w / 2, 358);
  });
  addBox(makaroni, 3.6, 1.55, 0.18, -4.1, 3.1, -43.5, darkSteelMat);
  addSignPlane(makaroni, 3.52, 1.48, -4.1, 3.1, -43.4, oskadonMat, 0);
  addBox(makaroni, 3.4, 0.85, 0.18, -4.1, 1.9, -43.55, redAwningMat);
  // Black wrought-iron fence separating parking bay
  addBox(makaroni, 3.8, 1.85, 0.1, -3.5, 0.94, -47.2, darkSteelMat);

  // Floor 2 Fascia Strip (3 bays across localZ: -44.2 .. -56.2):
  // Bay A (Left): Yellow/black "GOKIL ZONE PS 4 - PS 5" with soccer-ball O's
  const gokilMat = makeBannerMat(768, 320, (ctx, w, h) => {
    ctx.fillStyle = '#eab308';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#111827';
    ctx.font = '900 94px Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('GOKIL ZONE', w / 2, 162);
    // Soccer-ball accents inside both O's
    for (const bx of [192, 540]) {
      ctx.beginPath();
      ctx.arc(bx, 128, 32, 0, Math.PI * 2);
      ctx.fillStyle = '#ffffff';
      ctx.fill();
      ctx.lineWidth = 6;
      ctx.strokeStyle = '#111827';
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(bx, 128, 12, 0, Math.PI * 2);
      ctx.fillStyle = '#111827';
      ctx.fill();
    }
    ctx.fillStyle = '#111827';
    ctx.font = '900 54px Arial, sans-serif';
    ctx.fillText('PS 4 - PS 5', w / 2, 258);
  });
  addBox(makaroni, 0.2, 1.25, 4.1, -5.85, 3.75, -46.4, darkSteelMat);
  addSignPlane(makaroni, 4.02, 1.18, -5.73, 3.75, -46.4, gokilMat);
  addBox(makaroni, 0.14, 2.5, 3.6, -5.98, 1.28, -46.4, shopGlassMat);

  // Bay B (Center): Yellow/green GrabJastip Apotek Nusa Indah + Panadol pharmacy doorway
  const grabJastipMat = makeBannerMat(384, 160, (ctx, w, h) => {
    ctx.fillStyle = '#e6e878';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#15803d';
    ctx.font = '700 24px Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Apotek Nusa Indah', w / 2, 62);
    ctx.font = '900 30px Arial, sans-serif';
    ctx.fillText('sama GrabJastip', w / 2, 108);
  });
  addSignPlane(makaroni, 2.8, 1.25, -5.75, 3.75, -49.9, grabJastipMat);
  addBox(makaroni, 0.16, 2.35, 1.75, -5.98, 1.18, -49.9, darkWoodMat);

  // Bay C (Right): Signature Crimson-Red MAKARONI NGEHE Fascia with twin chef-hat mascots
  const makaroniMat = makeBannerMat(768, 320, (ctx, w, h) => {
    ctx.fillStyle = '#c81e1e';
    ctx.fillRect(0, 0, w, h);
    for (let x = 0; x < w; x += 18) {
      ctx.fillStyle = x % 36 === 0 ? 'rgba(0,0,0,0.14)' : 'rgba(255,255,255,0.08)';
      ctx.fillRect(x, 0, 8, h);
    }
    // Cute twin white chef-hat mascot faces on left
    for (const mx of [94, 172]) {
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(mx, 124, 34, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillRect(mx - 26, 124, 52, 28);
      ctx.fillStyle = '#fde68a';
      ctx.beginPath();
      ctx.arc(mx, 186, 36, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#111827';
      ctx.beginPath();
      ctx.arc(mx - 12, 180, 5, 0, Math.PI * 2);
      ctx.arc(mx + 12, 180, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#dc2626';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(mx, 190, 14, 0.1 * Math.PI, 0.9 * Math.PI);
      ctx.stroke();
    }
    ctx.fillStyle = '#ffffff';
    ctx.font = 'italic 900 74px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('Makaroni Ngehe', w * 0.64, 186);
  });
  addBox(makaroni, 0.24, 1.52, 4.6, -5.8, 3.85, -53.7, redAwningMat, true);
  addSignPlane(makaroni, 4.52, 1.44, -5.66, 3.85, -53.7, makaroniMat);
  // Bright red retractable fabric awning + red-framed serving window
  const ngeheAwning = addBox(makaroni, 1.55, 0.12, 4.5, -5.1, 2.9, -53.7, redAwningMat, true);
  ngeheAwning.rotation.z = -0.26;
  addBox(makaroni, 0.16, 2.45, 3.2, -5.95, 1.24, -53.2, redAwningMat);
  addBox(makaroni, 0.18, 1.55, 2.6, -5.92, 1.48, -53.2, shopGlassMat);

  // Right curb tall red Makaroni Ngehe mascot pole lightbox + dark-blue "PS5 GOKIL ZONE BUKA 24 JAM" sign (Photo 10 right)
  addCyl(makaroni, 0.06, 0.08, 5.1, 8, -2.2, 2.55, -56.1, redAwningMat, true);
  addBox(makaroni, 0.22, 1.55, 1.05, -2.2, 4.75, -56.1, redAwningMat, true);
  addSignPlane(makaroni, 0.98, 1.46, -2.07, 4.75, -56.1, makaroniMat);
  const ps5SignMat = makeBannerMat(
    192,
    256,
    (ctx, w, h) => {
      ctx.fillStyle = '#1e3a8a';
      ctx.fillRect(0, 0, w, h * 0.72);
      ctx.fillStyle = '#facc15';
      ctx.fillRect(0, h * 0.72, w, h * 0.28);
      ctx.fillStyle = '#ffffff';
      ctx.font = '900 56px Arial, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('PS5', w / 2, 102);
      ctx.font = '700 22px Arial, sans-serif';
      ctx.fillText('GOKIL ZONE', w / 2, 152);
      ctx.fillStyle = '#111827';
      ctx.font = '900 24px Arial, sans-serif';
      ctx.fillText('BUKA 24 JAM', w / 2, 232);
    },
    { doubleSide: true }
  );
  addBox(makaroni, 1.05, 1.35, 0.16, -3.55, 4.15, -56.3, blueSignMat);
  addSignPlane(makaroni, 0.98, 1.28, -3.55, 4.15, -56.2, ps5SignMat, 0);
  zone2.add(makaroni);

  // 5 GLB Parked Scooters in front of Apotek Nusa Indah, Gokil Zone & Makaroni Ngehe (Photos 9 & 10!)
  addBikeSlot(zone2, -2.7, -43.5, -Math.PI / 2 + 0.35, 'MATIC', 0x18181b, 0.08);
  addBikeSlot(zone2, -2.9, -45.2, -Math.PI / 2 + 0.22, 'MATIC', 0x991b1b, -0.07);
  addBikeSlot(zone2, -2.7, -47.9, -Math.PI / 2 + 0.12, 'STREET', 0x475569, 0.08);
  addBikeSlot(zone2, -2.9, -51.6, -Math.PI / 2 + 0.08, 'MATIC', 0x0f172a, 0.08);
  addBikeSlot(zone2, -2.8, -53.8, -Math.PI / 2 + 0.14, 'STREET', 0xdc2626, -0.07);

  const cullZones: NorthToBetuahCullZone[] = [
    { group: zone1, minZ: -399.0, maxZ: -368.0, name: 'IthbEndToIndomaretRow' },
    { group: zone2, minZ: -433.0, maxZ: -394.0, name: 'VilourToMakaroniNgeheRow' },
  ];

  const dispose = () => {
    geometries.forEach((g) => g.dispose());
    materials.forEach((m) => m.dispose());
    textures.forEach((t) => t.dispose());
  };

  return { group, carSlots, bikeSlots, cullZones, dispose };
}
