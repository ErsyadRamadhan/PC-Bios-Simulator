import * as THREE from 'three';
import {
  createBotanicalFoliageMaterial,
  createBotanicalLeafClusterTexture,
  createCrossedBotanicalCardGeometry,
} from './CourtyardVisualAssets';

const WARKOP_SUKA_RASA_POSTER_URL = '/textures/unikom/poster_warkop_suka_rasa.jpg';

export interface WarkopSukaRasaOptions {
  groundY: number;
}

export interface WarkopSukaRasaHandle {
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

function configureTexture(canvas: HTMLCanvasElement): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Procedural fallback matching Image 1 "WARKOP SUKA RASA" green/yellow/red banner (replaced at runtime by poster_warkop_suka_rasa.jpg).
 */
function createWarkopSukaRasaBannerTexture(): THREE.CanvasTexture | null {
  const res = makeCanvas(1024, 256);
  if (!res) return null;
  const { canvas, ctx } = res;
  ctx.fillStyle = '#1d8a38';
  ctx.fillRect(0, 0, 1024, 256);
  // Bright yellow middle tagline bar
  ctx.fillStyle = '#facc15';
  ctx.fillRect(0, 108, 1024, 34);

  // Huge red-with-white-and-dark-green-outline header "WARKOP SUKA RASA"
  ctx.textAlign = 'center';
  ctx.font = '900 84px "Segoe UI", Arial, sans-serif';
  ctx.lineWidth = 12;
  ctx.strokeStyle = '#0f3f1d';
  ctx.strokeText('WARKOP SUKA RASA', 512, 86);
  ctx.lineWidth = 6;
  ctx.strokeStyle = '#ffffff';
  ctx.strokeText('WARKOP SUKA RASA', 512, 86);
  ctx.fillStyle = '#dc2626';
  ctx.fillText('WARKOP SUKA RASA', 512, 86);

  // Yellow bar texts
  ctx.font = '900 22px "Segoe UI", Arial, sans-serif';
  ctx.fillStyle = '#14532d';
  ctx.textAlign = 'left';
  ctx.fillText('BUKA 24 JAM', 28, 132);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#dc2626';
  ctx.fillText('HARGA HEMAT RASA NIKMAT', 512, 132);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#14532d';
  ctx.fillText('DIPATIUKUR 01', 996, 132);

  // 4 crisp white bulleted menu columns
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 18px "Segoe UI", Arial, sans-serif';
  const cols = [
    ['• INDOMIE', '• MIE TEK - TEK', '• MIE DOK - DOK', '• MAGELANGAN'],
    ['• NASI TELUR', '• NASI OMLET', '• NASI KORNET', '• NASI ORAK ARIK'],
    ['• NASI SARDEN', '• NASI GORENG', '• AYAM GEPREK', '• PAKET HEMAT'],
    ['• ANEKA KOPI, SUSU', '• MILO, BENGBENG', '• NUTRISARI, JOSSU', '• MINUMAN DINGIN LAINNYA'],
  ];
  const colXs = [28, 232, 444, 650];
  cols.forEach((items, ci) => {
    items.forEach((txt, ri) => {
      ctx.fillText(txt, colXs[ci], 170 + ri * 23);
    });
  });
  return configureTexture(canvas);
}

/**
 * Square crimson-red hanging sign with rounded white inner border ("WARKOP / SUKA RASA", Photos 2, 3 & 4).
 */
function createWarkopRedHangingSignTexture(): THREE.CanvasTexture | null {
  const res = makeCanvas(256, 192);
  if (!res) return null;
  const { canvas, ctx } = res;
  ctx.fillStyle = '#e2e8f0';
  ctx.fillRect(0, 0, 256, 192);
  ctx.fillStyle = '#9b2626';
  ctx.beginPath();
  ctx.roundRect(8, 8, 240, 176, 14);
  ctx.fill();
  ctx.strokeStyle = '#f8fafc';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.roundRect(14, 14, 228, 164, 10);
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#f8fafc';
  ctx.font = '900 42px "Segoe UI", Arial, sans-serif';
  ctx.fillText('WARKOP', 128, 76);
  ctx.fillStyle = '#fde68a';
  ctx.fillRect(34, 96, 188, 3);
  ctx.fillStyle = '#f8fafc';
  ctx.font = '800 34px "Segoe UI", Arial, sans-serif';
  ctx.fillText('SUKA RASA', 128, 146);
  return configureTexture(canvas);
}

/**
 * Circular maroon/gold "WARKOP SUKA RASA" crest medallion with crossed fork & spoon (Photos 2, 3 & 4).
 */
function createWarkopCircularCrestTexture(): THREE.CanvasTexture | null {
  const res = makeCanvas(256, 256);
  if (!res) return null;
  const { canvas, ctx } = res;
  ctx.fillStyle = '#1f7a32';
  ctx.fillRect(0, 0, 256, 256);
  ctx.beginPath();
  ctx.arc(128, 128, 114, 0, Math.PI * 2);
  ctx.fillStyle = '#8b1e24';
  ctx.fill();
  ctx.lineWidth = 7;
  ctx.strokeStyle = '#facc15';
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(128, 128, 98, 0, Math.PI * 2);
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = '#fef3c7';
  ctx.stroke();
  ctx.save();
  ctx.translate(128, 134);
  ctx.strokeStyle = '#ffffff';
  ctx.fillStyle = '#ffffff';
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-26, 24);
  ctx.lineTo(24, -24);
  ctx.moveTo(26, 24);
  ctx.lineTo(-24, -24);
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(24, -24, 9, 13, Math.PI / 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#fef08a';
  ctx.font = '900 28px "Segoe UI", Arial, sans-serif';
  ctx.fillText('SUKA RASA', 128, 80);
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 15px "Segoe UI", Arial, sans-serif';
  ctx.fillText('HARGA HEMAT RASA NIKMAT', 128, 198);
  return configureTexture(canvas);
}

/**
 * Round vibrant green "AVAILABLE ON GrabFood" hanging disc sign (Photo 2 far right).
 */
function createWarkopGrabFoodDiscTexture(): THREE.CanvasTexture | null {
  const res = makeCanvas(192, 192);
  if (!res) return null;
  const { canvas, ctx } = res;
  ctx.fillStyle = '#00b14f';
  ctx.fillRect(0, 0, 192, 192);
  ctx.beginPath();
  ctx.arc(96, 96, 88, 0, Math.PI * 2);
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 5;
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#dcfce7';
  ctx.font = '700 17px "Segoe UI", Arial, sans-serif';
  ctx.fillText('AVAILABLE ON', 96, 68);
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 34px "Segoe UI", Arial, sans-serif';
  ctx.fillText('Grab', 96, 108);
  ctx.fillText('Food', 96, 142);
  return configureTexture(canvas);
}

/**
 * Hanging golden-orange circular Indomie/food promo disc dangling beside the red lightbox (Photos 3 & 4).
 */
function createWarkopFoodPromoDiscTexture(): THREE.CanvasTexture | null {
  const res = makeCanvas(192, 192);
  if (!res) return null;
  const { canvas, ctx } = res;
  const grad = ctx.createRadialGradient(96, 84, 16, 96, 96, 96);
  grad.addColorStop(0, '#fef08a');
  grad.addColorStop(0.55, '#f59e0b');
  grad.addColorStop(1, '#b45309');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 192, 192);
  ctx.fillStyle = '#7c2d12';
  ctx.beginPath();
  ctx.arc(96, 82, 46, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fde047';
  ctx.beginPath();
  ctx.arc(96, 80, 38, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ef4444';
  ctx.beginPath();
  ctx.arc(82, 74, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#22c55e';
  ctx.beginPath();
  ctx.arc(110, 72, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#18181b';
  ctx.fillRect(14, 122, 164, 42);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#fde047';
  ctx.font = '900 17px "Segoe UI", Arial, sans-serif';
  ctx.fillText('INDOMIE SPESIAL', 96, 140);
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 13px "Segoe UI", Arial, sans-serif';
  ctx.fillText('LANGSUNG BIKIN NAGIH', 96, 157);
  return configureTexture(canvas);
}

/**
 * Iconic bright-yellow laminated warkop tabletop with red/green menu border & promo graphics (Photos 3 & 4).
 */
function createWarkopYellowTableTopTexture(): THREE.CanvasTexture | null {
  const res = makeCanvas(256, 384);
  if (!res) return null;
  const { canvas, ctx } = res;
  ctx.fillStyle = '#facc15';
  ctx.fillRect(0, 0, 256, 384);
  ctx.strokeStyle = '#dc2626';
  ctx.lineWidth = 8;
  ctx.strokeRect(10, 10, 236, 364);
  ctx.strokeStyle = '#15803d';
  ctx.lineWidth = 3;
  ctx.strokeRect(18, 18, 220, 348);
  ctx.fillStyle = '#dc2626';
  ctx.fillRect(28, 30, 200, 36);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 18px "Segoe UI", Arial, sans-serif';
  ctx.fillText('WARKOP SUKA RASA', 128, 54);
  for (const cy of [128, 256]) {
    ctx.fillStyle = '#fef08a';
    ctx.beginPath();
    ctx.arc(76, cy, 34, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#dc2626';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = '#b91c1c';
    ctx.fillRect(122, cy - 22, 96, 14);
    ctx.fillStyle = '#14532d';
    ctx.fillRect(122, cy - 2, 86, 10);
    ctx.fillRect(122, cy + 14, 72, 10);
  }
  ctx.fillStyle = '#14532d';
  ctx.font = '800 13px "Segoe UI", Arial, sans-serif';
  ctx.fillText('INDOMIE • KOPI • NASI GORENG', 128, 346);
  return configureTexture(canvas);
}

/**
 * Vertical white/green warkop wall menu board & food photo grid (Photos 3 & 4 interior walls).
 */
function createWarkopWallMenuBoardTexture(): THREE.CanvasTexture | null {
  const res = makeCanvas(384, 512);
  if (!res) return null;
  const { canvas, ctx } = res;
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(0, 0, 384, 512);
  ctx.fillStyle = '#15803d';
  ctx.fillRect(0, 0, 384, 72);
  ctx.fillStyle = '#facc15';
  ctx.fillRect(0, 72, 384, 14);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 30px "Segoe UI", Arial, sans-serif';
  ctx.fillText('DAFTAR MENU', 192, 47);

  const items = [
    ['INDOMIE GORENG', '9K'],
    ['INDOMIE REBUS TELUR', '13K'],
    ['MIE TEK-TEK', '15K'],
    ['MIE DOK-DOK', '16K'],
    ['MAGELANGAN', '16K'],
    ['NASI TELUR DADAR', '12K'],
    ['NASI OMLET', '14K'],
    ['NASI GORENG', '16K'],
    ['AYAM GEPREK', '17K'],
    ['KOPI SUSU / MILO', '7K'],
    ['ES NUTRISARI', '6K'],
    ['ES TEH MANIS', '5K'],
  ];
  ctx.font = '700 18px "Segoe UI", Arial, sans-serif';
  items.forEach(([name, price], i) => {
    const y = 118 + i * 31;
    if (i % 2 === 0) {
      ctx.fillStyle = '#f1f5f9';
      ctx.fillRect(16, y - 20, 352, 26);
    }
    ctx.textAlign = 'left';
    ctx.fillStyle = '#0f172a';
    ctx.fillText(name, 26, y);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#b91c1c';
    ctx.fillText(price, 358, y);
  });
  ctx.strokeStyle = '#15803d';
  ctx.lineWidth = 6;
  ctx.strokeRect(3, 3, 378, 506);
  return configureTexture(canvas);
}

/**
 * Grass-green painted masonry brick wall with subtle mortar lines, base weathering & corner sticker (Photos 3 & 4 right wall).
 */
function createWarkopGreenBrickTexture(): THREE.CanvasTexture | null {
  const res = makeCanvas(256, 256);
  if (!res) return null;
  const { canvas, ctx } = res;
  ctx.fillStyle = '#2d7a22';
  ctx.fillRect(0, 0, 256, 256);
  ctx.strokeStyle = 'rgba(18, 56, 14, 0.34)';
  ctx.lineWidth = 2;
  for (let row = 0; row < 12; row += 1) {
    const y = row * 22;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(256, y);
    ctx.stroke();
    const offset = (row % 2) * 24;
    for (let x = offset; x < 256; x += 48) {
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x, y + 22);
      ctx.stroke();
    }
  }
  const damp = ctx.createLinearGradient(0, 195, 0, 256);
  damp.addColorStop(0, 'rgba(15, 36, 12, 0)');
  damp.addColorStop(1, 'rgba(15, 36, 12, 0.45)');
  ctx.fillStyle = damp;
  ctx.fillRect(0, 195, 256, 61);
  ctx.fillStyle = '#e2e8f0';
  ctx.fillRect(156, 136, 24, 32);
  ctx.fillStyle = '#2563eb';
  ctx.fillRect(160, 142, 16, 12);
  return configureTexture(canvas);
}

/**
 * Dimpled 5x5 tan molded-pulp egg carton tray texture (Photo 3 lower left).
 */
function createWarkopEggTrayTexture(): THREE.CanvasTexture | null {
  const res = makeCanvas(128, 128);
  if (!res) return null;
  const { canvas, ctx } = res;
  ctx.fillStyle = '#b99f7d';
  ctx.fillRect(0, 0, 128, 128);
  for (let r = 0; r < 5; r += 1) {
    for (let c = 0; c < 5; c += 1) {
      const cx = 14 + c * 25;
      const cy = 14 + r * 25;
      ctx.fillStyle = '#8b7355';
      ctx.beginPath();
      ctx.arc(cx, cy, 8.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#cbb392';
      ctx.beginPath();
      ctx.arc(cx - 2, cy - 2, 4.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  return configureTexture(canvas);
}

/**
 * Matte-black & gold tabletop acrylic table-number tent card ("8", "28", "26", etc., Photos 3 & 4).
 */
function createWarkopTableNumberTexture(num: string): THREE.CanvasTexture | null {
  const res = makeCanvas(64, 64);
  if (!res) return null;
  const { canvas, ctx } = res;
  ctx.fillStyle = '#18181b';
  ctx.fillRect(0, 0, 64, 64);
  ctx.strokeStyle = '#facc15';
  ctx.lineWidth = 4;
  ctx.strokeRect(4, 4, 56, 56);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#facc15';
  ctx.font = '900 34px "Segoe UI", Arial, sans-serif';
  ctx.fillText(num, 32, 34);
  return configureTexture(canvas);
}

/**
 * 1:1 Photo-faithful 2-story walk-in "WARKOP SUKA RASA" (Dipatiukur 01).
 * Mounted inside `nspGangGroup` (local z = -139.22 .. -144.60, world z = -141.80 .. -147.18).
 */
export function buildWarkopSukaRasaBuilding(options: WarkopSukaRasaOptions): WarkopSukaRasaHandle {
  const SW_Y = options.groundY;
  const warkopGroup = new THREE.Group();
  warkopGroup.name = 'WarkopSukaRasaBuilding';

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

  // Shared base & Warkop Suka Rasa materials
  const crispWhiteMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xf4f6f8, roughness: 0.62 }));
  const darkMetalMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x262a30, roughness: 0.48, metalness: 0.58 })
  );
  const darkCharcoalMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x1e2228, roughness: 0.62, metalness: 0.25 })
  );
  const redTrimMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.52 }));
  const stoolWoodMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x9c7b5c, roughness: 0.82 }));
  const warkopBannerMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: trackTex(createWarkopSukaRasaBannerTexture()) ?? undefined,
      roughness: 0.44,
    })
  );
  const warkopRedHangMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: trackTex(createWarkopRedHangingSignTexture()) ?? undefined,
      emissive: 0x3b0d0d,
      emissiveIntensity: 0.35,
      roughness: 0.38,
      side: THREE.DoubleSide,
    })
  );
  const warkopCrestMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: trackTex(createWarkopCircularCrestTexture()) ?? undefined,
      roughness: 0.42,
      side: THREE.DoubleSide,
    })
  );
  const warkopGrabFoodMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: trackTex(createWarkopGrabFoodDiscTexture()) ?? undefined,
      roughness: 0.4,
      side: THREE.DoubleSide,
    })
  );
  const warkopFoodPromoMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: trackTex(createWarkopFoodPromoDiscTexture()) ?? undefined,
      emissive: 0x331c00,
      emissiveIntensity: 0.25,
      roughness: 0.42,
      side: THREE.DoubleSide,
    })
  );
  const warkopGreenWallMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: trackTex(createWarkopGreenBrickTexture()) ?? undefined,
      roughness: 0.84,
      metalness: 0.02,
    })
  );
  const warkopStripeGreenMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x1e6b20, roughness: 0.8, metalness: 0.02 })
  );
  const warkopBrightGreenMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x3fa33b, roughness: 0.76, metalness: 0.02 })
  );
  const warkopUpperStuccoMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xcbc2ad, roughness: 0.86, metalness: 0.02 })
  );
  const warkopRoofFasciaMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x526470, roughness: 0.68, metalness: 0.22 })
  );
  const warkopGateBlueGreyMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x78909c, roughness: 0.65, metalness: 0.35 })
  );
  const warkopYellowTableMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: trackTex(createWarkopYellowTableTopTexture()) ?? undefined,
      roughness: 0.42,
      metalness: 0.06,
    })
  );
  const warkopYellowPostMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xeab308, roughness: 0.48, metalness: 0.14 })
  );
  const warkopWallMenuMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: trackTex(createWarkopWallMenuBoardTexture()) ?? undefined,
      roughness: 0.48,
    })
  );
  const warkopEggTrayMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: trackTex(createWarkopEggTrayTexture()) ?? undefined,
      roughness: 0.94,
    })
  );
  const warkopCurtainMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xd6ccb8, roughness: 0.9 }));
  const warkopGlassMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x94a8b8,
      transparent: true,
      opacity: 0.48,
      roughness: 0.12,
      metalness: 0.35,
    })
  );
  const warkopRainTarpMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xe2e8f0,
      transparent: true,
      opacity: 0.78,
      roughness: 0.42,
      side: THREE.DoubleSide,
    })
  );
  const warkopTileFloorMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xb8b2a6, roughness: 0.76, metalness: 0.04 })
  );
  const warkopSteelCounterMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.32, metalness: 0.72 })
  );
  const warkopWaterBlueMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.25, metalness: 0.1 })
  );
  const warkopCupClearMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfef3c7,
      transparent: true,
      opacity: 0.78,
      roughness: 0.2,
    })
  );
  const warkopIvyLeafTex = trackTex(createBotanicalLeafClusterTexture());
  const warkopFoliageMat = trackMat(createBotanicalFoliageMaterial(warkopIvyLeafTex));
  const warkopFoliageGeo = trackGeo(createCrossedBotanicalCardGeometry(0.42));
  const warkopBulbGlowMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfef3c7,
      emissive: 0xf59e0b,
      emissiveIntensity: 1.25,
      roughness: 0.18,
    })
  );
  const warkopLedWhiteMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: 0xe0f2fe,
      emissiveIntensity: 1.35,
      roughness: 0.15,
    })
  );

  // FLOOR 2 (y = 3.85..7.15): Recessed weathered beige stucco + slate-blue overhanging flat fascia roof with standing seams + wild rooftop sapling + 2 dark knee brackets + elbow PVC downspout + reflective 3-pane pleated-curtain window + dense 14-slat louver window + full balcony rail + Yagi antenna & utility cables (Photo 1!)
  addBox(warkopGroup, 9.8, 3.2, 5.36, -54.45, SW_Y + 5.25, -141.91, warkopUpperStuccoMat, true);
  addBox(warkopGroup, 2.6, 0.62, 5.56, -49.15, SW_Y + 6.92, -141.91, warkopRoofFasciaMat, true);
  addBox(warkopGroup, 2.66, 0.05, 5.6, -49.15, SW_Y + 7.25, -141.91, darkCharcoalMat);
  addBox(warkopGroup, 2.4, 0.08, 5.44, -49.15, SW_Y + 6.58, -141.91, crispWhiteMat);
  for (let ri = 0; ri < 6; ri += 1) {
    const rz = -139.55 - ri * 0.94;
    addBox(warkopGroup, 0.03, 0.62, 0.03, -47.84, SW_Y + 6.92, rz, darkCharcoalMat);
  }
  for (let si = 0; si < 3; si += 1) {
    const sapling = new THREE.Mesh(warkopFoliageGeo, warkopFoliageMat);
    sapling.position.set(-48.65 - si * 0.14, SW_Y + 7.42 + si * 0.24, -143.92 - (si % 2) * 0.14);
    sapling.rotation.y = si * 1.1;
    sapling.scale.setScalar(0.85 + si * 0.12);
    warkopGroup.add(sapling);
  }
  for (const bz of [-142.35, -144.15]) {
    addBox(warkopGroup, 0.12, 0.96, 0.1, -49.48, SW_Y + 6.08, bz, darkCharcoalMat);
    const strut = addBox(warkopGroup, 0.98, 0.1, 0.09, -49.02, SW_Y + 6.18, bz, darkCharcoalMat);
    strut.rotation.z = 0.68;
  }
  addBox(warkopGroup, 0.18, 1.85, 0.52, -49.46, SW_Y + 5.2, -144.22, darkCharcoalMat);
  const warkopDownspout = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.042, 0.042, 6.3, 8)),
    crispWhiteMat
  );
  warkopDownspout.position.set(-48.36, SW_Y + 3.15, -144.36);
  warkopGroup.add(warkopDownspout);
  const downspoutElbow = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.042, 0.042, 0.46, 8)),
    crispWhiteMat
  );
  downspoutElbow.position.set(-48.52, SW_Y + 6.46, -144.36);
  downspoutElbow.rotation.z = 0.72;
  warkopGroup.add(downspoutElbow);
  for (const cy of [1.8, 3.9, 5.6]) {
    addBox(warkopGroup, 0.12, 0.04, 0.12, -48.38, SW_Y + cy, -144.36, darkCharcoalMat);
  }

  // Left wide 3-pane sliding glass window with dark recessed interior, reflective glass, & 5-pleat draped cream curtain on right pane (Photo 1!)
  addBox(warkopGroup, 0.14, 1.84, 2.42, -49.54, SW_Y + 5.24, -141.0, darkCharcoalMat);
  addBox(warkopGroup, 0.06, 1.7, 2.28, -49.55, SW_Y + 5.24, -141.0, darkMetalMat);
  for (let pi = 0; pi < 5; pi += 1) {
    addBox(
      warkopGroup,
      0.06 + (pi % 2) * 0.03,
      1.66,
      0.11,
      -49.51,
      SW_Y + 5.24,
      -141.5 + pi * 0.13,
      warkopCurtainMat
    );
  }
  const glassPane = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(2.26, 1.68)), warkopGlassMat);
  glassPane.position.set(-49.45, SW_Y + 5.24, -141.0);
  glassPane.rotation.y = Math.PI / 2;
  warkopGroup.add(glassPane);
  for (const mz of [-140.58, -141.36]) {
    addBox(warkopGroup, 0.12, 1.74, 0.045, -49.47, SW_Y + 5.24, mz, darkCharcoalMat);
  }
  for (const ry of [4.18, 4.54]) {
    addBox(warkopGroup, 0.038, 0.038, 2.65, -48.62, SW_Y + ry, -142.88, darkMetalMat);
  }
  for (const sz of [-141.58, -142.22, -142.88, -143.54, -144.18]) {
    addBox(warkopGroup, 0.038, 0.76, 0.038, -48.62, SW_Y + 4.2, sz, darkMetalMat);
  }
  addBox(warkopGroup, 0.14, 1.78, 1.12, -49.52, SW_Y + 5.2, -143.35, darkCharcoalMat);
  addBox(warkopGroup, 0.06, 1.68, 1.0, -49.55, SW_Y + 5.2, -143.35, darkMetalMat);
  for (let li = 0; li < 14; li += 1) {
    const slat = addBox(
      warkopGroup,
      0.11,
      0.032,
      0.98,
      -49.47,
      SW_Y + 4.44 + li * 0.116,
      -143.35,
      darkCharcoalMat
    );
    slat.rotation.z = -0.35;
  }
  addBox(warkopGroup, 0.03, 0.92, 0.03, -49.18, SW_Y + 5.75, -139.42, darkMetalMat);
  addBox(warkopGroup, 0.56, 0.025, 0.025, -48.96, SW_Y + 6.08, -139.42, darkMetalMat);
  for (const ax of [-49.12, -48.96, -48.8]) {
    addBox(warkopGroup, 0.02, 0.02, 0.42, ax, SW_Y + 6.08, -139.42, darkMetalMat);
  }
  for (const [cy, tilt] of [
    [4.68, 0.12],
    [5.05, 0.16],
    [5.48, 0.1],
    [5.96, 0.18],
    [6.38, 0.14],
  ] as const) {
    const cable = addBox(warkopGroup, 0.014, 0.014, 5.5, -48.02, SW_Y + cy, -141.91, darkCharcoalMat);
    cable.rotation.x = tilt;
  }

  // MAIN WIDE "WARKOP SUKA RASA" FACADE BANNER (real Image 1 poster!) + steel border frame + 4 glowing black LED floodlights (Photo 2!)
  addBox(warkopGroup, 0.08, 1.34, 5.34, -48.12, SW_Y + 3.55, -141.91, darkCharcoalMat, true);
  const warkopBannerFace = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(5.26, 1.26)), warkopBannerMat);
  warkopBannerFace.position.set(-48.06, SW_Y + 3.55, -141.91);
  warkopBannerFace.rotation.y = Math.PI / 2;
  warkopGroup.add(warkopBannerFace);
  for (const lz of [-140.0, -141.3, -142.6, -143.8]) {
    addBox(warkopGroup, 0.3, 0.035, 0.035, -48.0, SW_Y + 4.24, lz, darkCharcoalMat);
    const fl = addBox(warkopGroup, 0.16, 0.11, 0.22, -47.86, SW_Y + 4.22, lz, darkCharcoalMat);
    fl.rotation.z = -0.45;
    const flLens = addBox(warkopGroup, 0.12, 0.025, 0.18, -47.84, SW_Y + 4.16, lz, warkopLedWhiteMat);
    flLens.rotation.z = -0.45;
  }

  // GROUND FLOOR LEFT BAY (z = -139.26 .. -140.42): Concrete/steel stairs + handrail + pale blue-grey double iron gate + 2 stacks of dimpled egg trays & trash bags (Photo 3!)
  for (let st = 0; st < 8; st += 1) {
    addBox(warkopGroup, 0.34, 0.12, 1.12, -48.62 - st * 0.34, SW_Y + 0.24 + st * 0.28, -139.84, darkCharcoalMat);
  }
  const stairHandrail = addBox(warkopGroup, 2.95, 0.04, 0.04, -49.8, SW_Y + 1.92, -140.35, darkMetalMat);
  stairHandrail.rotation.z = -0.68;
  addBox(warkopGroup, 0.05, 0.05, 1.14, -48.22, SW_Y + 2.7, -139.84, warkopGateBlueGreyMat);
  addBox(warkopGroup, 0.05, 0.05, 1.14, -48.22, SW_Y + 1.38, -139.84, warkopGateBlueGreyMat);
  addBox(warkopGroup, 0.05, 0.05, 1.14, -48.22, SW_Y + 0.08, -139.84, warkopGateBlueGreyMat);
  addBox(warkopGroup, 0.08, 0.1, 0.12, -48.18, SW_Y + 1.32, -139.85, darkCharcoalMat);
  for (const gz of [-139.28, -139.82, -139.88, -140.4]) {
    addBox(warkopGroup, 0.055, 2.66, 0.055, -48.22, SW_Y + 1.39, gz, warkopGateBlueGreyMat);
  }
  for (let bi = 1; bi <= 9; bi += 1) {
    const bz = -139.28 - (bi / 10) * 1.12;
    if (Math.abs(bz - -139.85) < 0.06) continue;
    addBox(warkopGroup, 0.022, 2.6, 0.022, -48.22, SW_Y + 1.39, bz, warkopGateBlueGreyMat);
  }
  for (let et = 0; et < 9; et += 1) {
    const tray = addBox(
      warkopGroup,
      0.34,
      0.065,
      0.34,
      -47.92 + (et % 2) * 0.02,
      SW_Y + 0.16 + et * 0.072,
      -139.54 + ((et % 3) - 1) * 0.02,
      warkopEggTrayMat
    );
    tray.rotation.y = (et - 4) * 0.07;
  }
  for (let et = 0; et < 4; et += 1) {
    const tray2 = addBox(
      warkopGroup,
      0.33,
      0.062,
      0.33,
      -47.88,
      SW_Y + 0.36 + et * 0.068,
      -139.88 + (et % 2) * 0.02,
      warkopEggTrayMat
    );
    tray2.rotation.y = 0.22 + et * 0.08;
  }
  const warkopTrashGeo = trackGeo(new THREE.IcosahedronGeometry(0.24, 1));
  for (const [tx, ty, tz, sc, isWhite] of [
    [-47.92, 0.2, -139.96, 1.05, false],
    [-47.88, 0.22, -140.22, 1.14, true],
    [-47.96, 0.44, -140.06, 0.85, false],
  ] as const) {
    const bag = new THREE.Mesh(warkopTrashGeo, isWhite ? crispWhiteMat : darkCharcoalMat);
    bag.position.set(tx, SW_Y + ty, tz);
    bag.scale.set(sc * 1.1, sc * 0.85, sc);
    warkopGroup.add(bag);
  }

  // GROUND FLOOR CENTER WALK-IN OPEN DINING BAY (local z = -140.45 .. -143.65, world z = -143.03 .. -146.23, Photos 3 & 4!)
  addBox(warkopGroup, 7.45, 0.12, 3.25, -51.88, SW_Y - 0.05, -142.05, warkopTileFloorMat);
  addBox(warkopGroup, 7.45, 0.12, 3.25, -51.88, SW_Y + 3.06, -142.05, crispWhiteMat);
  for (const fx of [-49.85, -52.45]) {
    addBox(warkopGroup, 0.1, 0.05, 1.25, fx, SW_Y + 2.98, -142.05, warkopLedWhiteMat);
  }
  addBox(warkopGroup, 7.3, 3.12, 0.16, -51.95, SW_Y + 1.56, -143.65, crispWhiteMat);
  addBox(warkopGroup, 7.2, 0.28, 0.18, -51.95, SW_Y + 1.08, -143.64, warkopStripeGreenMat);
  addBox(warkopGroup, 7.2, 0.28, 0.18, -51.95, SW_Y + 1.72, -143.64, warkopStripeGreenMat);

  addBox(warkopGroup, 7.3, 3.12, 0.14, -51.95, SW_Y + 1.56, -140.46, crispWhiteMat);
  addBox(warkopGroup, 7.2, 0.28, 0.16, -51.95, SW_Y + 1.08, -140.47, warkopStripeGreenMat);
  addBox(warkopGroup, 7.2, 0.28, 0.16, -51.95, SW_Y + 1.72, -140.47, warkopStripeGreenMat);

  addBox(warkopGroup, 0.22, 3.6, 5.36, -55.55, SW_Y + 1.8, -141.91, crispWhiteMat);
  addBox(warkopGroup, 0.24, 0.28, 3.15, -55.52, SW_Y + 1.08, -142.05, warkopStripeGreenMat);
  addBox(warkopGroup, 0.24, 0.28, 3.15, -55.52, SW_Y + 1.72, -142.05, warkopStripeGreenMat);

  for (const mx of [-49.85, -51.15, -52.45]) {
    const board = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.86, 1.12)), warkopWallMenuMat);
    board.position.set(mx, SW_Y + 2.02, -140.55);
    board.rotation.y = Math.PI;
    warkopGroup.add(board);
  }
  const backMenuBoard = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.95, 1.18)), warkopWallMenuMat);
  backMenuBoard.position.set(-55.38, SW_Y + 2.18, -142.05);
  backMenuBoard.rotation.y = Math.PI / 2;
  warkopGroup.add(backMenuBoard);

  // Matte-black front steel canopy frame + dangling artificial ivy vines (Photos 3 & 4!)
  addBox(warkopGroup, 0.06, 0.06, 4.12, -48.16, SW_Y + 2.86, -142.45, darkCharcoalMat);
  addBox(warkopGroup, 0.055, 2.86, 0.055, -48.16, SW_Y + 1.43, -140.43, darkCharcoalMat);
  addBox(warkopGroup, 0.055, 2.86, 0.055, -48.16, SW_Y + 1.43, -144.48, darkCharcoalMat);
  addBox(warkopGroup, 0.56, 0.05, 4.18, -48.36, SW_Y + 2.91, -142.45, darkMetalMat);
  for (const [ix, iy, iz, sc] of [
    [-48.18, 2.65, -140.46, 0.85],
    [-48.18, 2.25, -140.44, 0.72],
    [-48.18, 2.72, -143.95, 0.78],
    [-48.18, 2.48, -144.36, 0.88],
    [-48.18, 2.06, -144.44, 0.7],
  ] as const) {
    const ivy = new THREE.Mesh(warkopFoliageGeo, warkopFoliageMat);
    ivy.position.set(ix, SW_Y + iy, iz);
    ivy.scale.setScalar(sc);
    warkopGroup.add(ivy);
  }

  // Bright lime-green upper entry header with 45° left diagonal corner gusset + centered maroon circular crest medallion (Photos 3 & 4!)
  addBox(warkopGroup, 0.22, 0.42, 3.22, -48.46, SW_Y + 2.74, -142.05, warkopBrightGreenMat);
  const leftGusset = addBox(warkopGroup, 0.22, 0.68, 0.68, -48.46, SW_Y + 2.44, -140.72, warkopBrightGreenMat);
  leftGusset.rotation.x = Math.PI / 4;
  const crestMedallion = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(0.32, 24)), warkopCrestMat);
  crestMedallion.name = 'WarkopSukaRasaCrestMedallion';
  crestMedallion.position.set(-48.34, SW_Y + 2.74, -142.05);
  crestMedallion.rotation.y = Math.PI / 2;
  warkopGroup.add(crestMedallion);

  // 8 warm dangling Edison string-light bulbs with white porcelain sockets + 2 conical metal-shade pendant lamps inside entry (Photos 3 & 4!)
  const bulbGeo = trackGeo(new THREE.SphereGeometry(0.042, 8, 6));
  const socketGeo = trackGeo(new THREE.CylinderGeometry(0.022, 0.022, 0.045, 6));
  for (let li = 0; li < 8; li += 1) {
    const bz = -140.58 - li * 0.48;
    const cordLen = 0.2 + (li % 3) * 0.11;
    addBox(warkopGroup, 0.01, cordLen, 0.01, -48.24, SW_Y + 2.84 - cordLen * 0.5, bz, darkCharcoalMat);
    const sock = new THREE.Mesh(socketGeo, crispWhiteMat);
    sock.position.set(-48.24, SW_Y + 2.84 - cordLen + 0.03, bz);
    const bulb = new THREE.Mesh(bulbGeo, warkopBulbGlowMat);
    bulb.position.set(-48.24, SW_Y + 2.84 - cordLen, bz);
    warkopGroup.add(sock, bulb);
  }
  const shadeGeo = trackGeo(new THREE.ConeGeometry(0.16, 0.11, 12, 1, true));
  for (const [px, pz, plen] of [
    [-48.62, -141.32, 0.46],
    [-48.62, -142.42, 0.36],
  ] as const) {
    addBox(warkopGroup, 0.012, plen, 0.012, px, SW_Y + 2.94 - plen * 0.5, pz, darkCharcoalMat);
    const shade = new THREE.Mesh(shadeGeo, stoolWoodMat);
    shade.position.set(px, SW_Y + 2.94 - plen, pz);
    const pBulb = new THREE.Mesh(bulbGeo, warkopBulbGlowMat);
    pBulb.position.set(px, SW_Y + 2.9 - plen, pz);
    warkopGroup.add(shade, pBulb);
  }

  // Circular hanging golden Indomie/food promo disc dangling left of the red lightbox (Photos 3 & 4!)
  addBox(warkopGroup, 0.01, 0.38, 0.01, -48.38, SW_Y + 2.68, -142.18, darkCharcoalMat);
  const promoDisc = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(0.21, 20)), warkopFoodPromoMat);
  promoDisc.position.set(-48.38, SW_Y + 2.34, -142.18);
  promoDisc.rotation.y = Math.PI / 2;
  warkopGroup.add(promoDisc);

  // Crimson-red hanging "WARKOP / SUKA RASA" lightbox + crumpled white translucent plastic rain-shield tarpaulin on top (Photos 2, 3 & 4!)
  const redLightboxGroup = new THREE.Group();
  redLightboxGroup.name = 'WarkopSukaRasaRedLightbox';
  addBox(redLightboxGroup, 0.09, 0.64, 0.86, -48.3, SW_Y + 2.34, -142.92, crispWhiteMat);
  const redHangFaceF = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.84, 0.62)), warkopRedHangMat);
  redHangFaceF.position.set(-48.25, SW_Y + 2.34, -142.92);
  redHangFaceF.rotation.y = Math.PI / 2;
  const redHangFaceB = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.84, 0.62)), warkopRedHangMat);
  redHangFaceB.position.set(-48.35, SW_Y + 2.34, -142.92);
  redHangFaceB.rotation.y = -Math.PI / 2;
  const rainTarpTop = addBox(redLightboxGroup, 0.22, 0.06, 0.96, -48.3, SW_Y + 2.69, -142.92, warkopRainTarpMat);
  rainTarpTop.rotation.x = 0.06;
  const rainTarpFlap = addBox(redLightboxGroup, 0.04, 0.14, 0.94, -48.22, SW_Y + 2.64, -142.92, warkopRainTarpMat);
  rainTarpFlap.rotation.z = -0.28;
  redLightboxGroup.add(redHangFaceF, redHangFaceB);
  warkopGroup.add(redLightboxGroup);

  // 6 Iconic bright-yellow laminated warkop tables (2 rows of 3, generous 1.14m center walkway along z = -142.05) with table-number tent cards ("8", "28", "26", "12", "15", "20"), cups, bowls & benches (Photos 3 & 4!)
  const cupGeo = trackGeo(new THREE.CylinderGeometry(0.036, 0.028, 0.11, 8));
  const bowlGeo = trackGeo(new THREE.CylinderGeometry(0.09, 0.06, 0.055, 10));
  const bottleGeo = trackGeo(new THREE.CylinderGeometry(0.026, 0.028, 0.18, 8));
  const tableConfigs: Array<{ tx: number; tz: number; nums: string[] }> = [
    { tx: -48.95, tz: -141.02, nums: ['8', '28'] },
    { tx: -50.55, tz: -141.02, nums: ['26'] },
    { tx: -52.15, tz: -141.02, nums: ['12'] },
    { tx: -48.95, tz: -143.08, nums: ['15'] },
    { tx: -50.55, tz: -143.08, nums: ['20'] },
    { tx: -52.15, tz: -143.08, nums: ['22'] },
  ];
  for (const cfg of tableConfigs) {
    const { tx, tz, nums } = cfg;
    addBox(warkopGroup, 0.68, 0.05, 0.92, tx, SW_Y + 0.72, tz, warkopYellowTableMat);
    for (const [lx, lz] of [
      [-0.28, -0.4],
      [0.28, -0.4],
      [-0.28, 0.4],
      [0.28, 0.4],
    ] as const) {
      addBox(warkopGroup, 0.04, 0.72, 0.04, tx + lx, SW_Y + 0.36, tz + lz, darkCharcoalMat);
    }
    addBox(warkopGroup, 0.24, 0.05, 0.84, tx + 0.44, SW_Y + 0.44, tz, stoolWoodMat);
    addBox(warkopGroup, 0.04, 0.42, 0.04, tx + 0.44, SW_Y + 0.21, tz - 0.34, darkCharcoalMat);
    addBox(warkopGroup, 0.04, 0.42, 0.04, tx + 0.44, SW_Y + 0.21, tz + 0.34, darkCharcoalMat);
    for (const sz of [-0.24, 0.24]) {
      addBox(warkopGroup, 0.26, 0.42, 0.26, tx - 0.46, SW_Y + 0.21, tz + sz, darkCharcoalMat);
    }
    nums.forEach((numStr, ni) => {
      const numMat = trackMat(
        new THREE.MeshStandardMaterial({
          color: 0xffffff,
          map: trackTex(createWarkopTableNumberTexture(numStr)) ?? undefined,
          roughness: 0.4,
        })
      );
      addBox(warkopGroup, 0.05, 0.13, 0.09, tx + 0.24, SW_Y + 0.81, tz - 0.26 + ni * 0.14, numMat);
    });
    const cup = new THREE.Mesh(cupGeo, warkopCupClearMat);
    cup.position.set(tx - 0.08, SW_Y + 0.8, tz + 0.18);
    const straw = addBox(warkopGroup, 0.008, 0.16, 0.008, tx - 0.07, SW_Y + 0.85, tz + 0.19, warkopBrightGreenMat);
    straw.rotation.z = 0.18;
    const bowl = new THREE.Mesh(bowlGeo, crispWhiteMat);
    bowl.position.set(tx + 0.04, SW_Y + 0.77, tz + 0.02);
    const bottle = new THREE.Mesh(bottleGeo, warkopCupClearMat);
    bottle.position.set(tx - 0.14, SW_Y + 0.83, tz - 0.24);
    const sambal = new THREE.Mesh(bottleGeo, redTrimMat);
    sambal.scale.set(0.7, 0.75, 0.7);
    sambal.position.set(tx - 0.05, SW_Y + 0.81, tz - 0.28);
    warkopGroup.add(cup, bowl, bottle, sambal);
  }

  // Deep rear Warkop Suka Rasa cooking & beverage bar (local x = -53.95..-55.25, z = -140.65..-143.45)
  const kitchenCounter = new THREE.Group();
  kitchenCounter.name = 'WarkopSukaRasaKitchenCounter';
  addBox(kitchenCounter, 0.84, 0.88, 2.86, -54.25, SW_Y + 0.44, -142.05, warkopStripeGreenMat, true);
  addBox(kitchenCounter, 0.9, 0.06, 2.92, -54.25, SW_Y + 0.9, -142.05, warkopSteelCounterMat);
  addBox(kitchenCounter, 0.48, 0.1, 0.76, -54.25, SW_Y + 0.98, -141.35, darkCharcoalMat);
  const pot = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.14, 0.13, 0.16, 10)), warkopSteelCounterMat);
  pot.position.set(-54.25, SW_Y + 1.11, -141.2);
  const kerupukJar = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.13, 0.13, 0.34, 10)), warkopCupClearMat);
  kerupukJar.position.set(-54.15, SW_Y + 1.1, -142.35);
  const gallon = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.15, 0.15, 0.44, 10)), warkopWaterBlueMat);
  gallon.position.set(-54.25, SW_Y + 1.15, -143.05);
  kitchenCounter.add(pot, kerupukJar, gallon);
  addBox(kitchenCounter, 0.05, 0.05, 2.7, -53.92, SW_Y + 2.38, -142.05, darkCharcoalMat);
  const sachetMats = [redTrimMat, warkopYellowPostMat, warkopBrightGreenMat, warkopWaterBlueMat, crispWhiteMat];
  for (let sc = 0; sc < 11; sc += 1) {
    const sz = -140.82 - sc * 0.24;
    for (let sr = 0; sr < 4; sr += 1) {
      addBox(
        kitchenCounter,
        0.025,
        0.13,
        0.1,
        -53.92,
        SW_Y + 2.26 - sr * 0.15,
        sz,
        sachetMats[(sc + sr) % sachetMats.length]
      );
    }
  }
  warkopGroup.add(kitchenCounter);

  // GROUND FLOOR RIGHT BAY (z = -143.65 .. -144.60): Grass-green brick wall + angled drain pipe + yellow corner post + utility crate + dual side blade signs (Photos 2 & 3!)
  addBox(warkopGroup, 0.85, 2.95, 0.96, -48.62, SW_Y + 1.48, -144.12, warkopGreenWallMat, true);
  addBox(warkopGroup, 0.075, 3.16, 0.075, -48.12, SW_Y + 1.58, -144.54, warkopYellowPostMat);
  const diagPipe = addBox(warkopGroup, 0.06, 2.2, 0.06, -48.16, SW_Y + 1.95, -144.14, darkCharcoalMat);
  diagPipe.rotation.x = -0.34;
  addBox(warkopGroup, 0.38, 0.28, 0.42, -47.92, SW_Y + 0.14, -144.08, darkCharcoalMat);
  addBox(warkopGroup, 0.24, 0.12, 0.26, -47.92, SW_Y + 0.34, -144.08, crispWhiteMat);
  const crestBladeGroup = new THREE.Group();
  crestBladeGroup.name = 'WarkopSukaRasaCrestBlade';
  addBox(crestBladeGroup, 0.68, 0.78, 0.07, -47.82, SW_Y + 3.66, -144.52, warkopStripeGreenMat);
  const crestBladeF = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.62, 0.72)), warkopCrestMat);
  crestBladeF.position.set(-47.82, SW_Y + 3.66, -144.48);
  const crestBladeB = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.62, 0.72)), warkopCrestMat);
  crestBladeB.position.set(-47.82, SW_Y + 3.66, -144.56);
  crestBladeB.rotation.y = Math.PI;
  crestBladeGroup.add(crestBladeF, crestBladeB);
  warkopGroup.add(crestBladeGroup);
  const grabDiscGroup = new THREE.Group();
  grabDiscGroup.name = 'WarkopSukaRasaGrabFoodDisc';
  const grabDiscGeo = trackGeo(new THREE.CircleGeometry(0.32, 24));
  const grabDiscF = new THREE.Mesh(grabDiscGeo, warkopGrabFoodMat);
  grabDiscF.position.set(-47.72, SW_Y + 2.84, -144.5);
  const grabDiscB = new THREE.Mesh(grabDiscGeo, warkopGrabFoodMat);
  grabDiscB.position.set(-47.72, SW_Y + 2.84, -144.54);
  grabDiscB.rotation.y = Math.PI;
  grabDiscGroup.add(grabDiscF, grabDiscB);
  warkopGroup.add(grabDiscGroup);

  let disposed = false;
  const canLoadExternalPoster =
    typeof window !== 'undefined' &&
    typeof document !== 'undefined' &&
    !/jsdom/i.test(navigator.userAgent || '');
  if (canLoadExternalPoster) {
    const posterLoader = new THREE.TextureLoader();
    posterLoader.load(
      WARKOP_SUKA_RASA_POSTER_URL,
      (loadedTex) => {
        if (disposed) {
          loadedTex.dispose();
          return;
        }
        loadedTex.colorSpace = THREE.SRGBColorSpace;
        loadedTex.anisotropy = 8;
        loadedTex.needsUpdate = true;
        trackTex(loadedTex);
        warkopBannerMat.map = loadedTex;
        warkopBannerMat.needsUpdate = true;
      },
      undefined,
      () => {
        // Keep procedural fallback texture on network error
      }
    );
  }

  const dispose = () => {
    disposed = true;
    geometries.forEach((g) => g.dispose());
    materials.forEach((m) => m.dispose());
    textures.forEach((t) => t.dispose());
  };

  return { group: warkopGroup, dispose };
}
