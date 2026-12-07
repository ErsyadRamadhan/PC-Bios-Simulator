import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import {
  createBotanicalFoliageMaterial,
  createBotanicalLeafClusterTexture,
  createCrossedBotanicalCardGeometry,
} from './CourtyardVisualAssets';
import { buildUnikomNorthNeighborBlock } from './UnikomNorthNeighborBuilder';

const UNIKOM_NORTH_BILLBOARD_POSTER_URL = '/textures/unikom/poster_unikom_billboard.jpg';
const UNIKOM_LION_MODEL_URL = '/models/unikom/lion-statue.glb';
const UNIKOM_EAGLE_MODEL_URL = '/models/unikom/eagle-statue.glb';

export interface UnikomSmartBuildingOptions {
  groundY: number;
  grassMat?: THREE.Material;
}

export interface UnikomSmartBuildingHandle {
  group: THREE.Group;
  update: (timeSec: number) => void;
  dispose: () => void;
}

function makeCanvas(w: number, h: number): {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
} | null {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  return { canvas, ctx };
}

function createRng(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 0xffffffff;
  };
}

function configureRepeatTex(
  canvas: HTMLCanvasElement,
  repeatX: number,
  repeatY: number,
  isColor = true
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tex;
}

function configureClampTex(canvas: HTMLCanvasElement): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Ultra-crisp 1024x1024 silvery blue-green reflective architectural curtain wall matching
 * all 6 Street View photos of UNIKOM Smart Building:
 * - Fine 24-row (3 panes/floor x 8 stories) aluminum mullion grid
 * - Sunlit diagonal white Bandung cumulus clouds on pale sky-blue glass
 * - Lush dark emerald Angsana street-tree reflections across lowest 2 stories
 * - Optional staggered pale champagne-silver square spandrel accent panels on flat wings (Photo 2!)
 */
function createSmartCurtainWallTexture(
  cols: number,
  includeDiamondNodes: boolean,
  seed: number
): THREE.CanvasTexture | null {
  const c = makeCanvas(1024, 1024);
  if (!c) return null;
  const { canvas, ctx } = c;
  const rng = createRng(seed);

  // Bright airy pale sky-blue/silver mirror reflection gradient (100% match to Real-Life Image 1!)
  const skyGrad = ctx.createLinearGradient(0, 0, 0, 1024);
  skyGrad.addColorStop(0.0, '#c5dce9');
  skyGrad.addColorStop(0.28, '#9ec4da');
  skyGrad.addColorStop(0.56, '#b2d1e2');
  skyGrad.addColorStop(0.82, '#8ab4ca');
  skyGrad.addColorStop(1.0, '#4a7568');
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, 1024, 1024);

  // Soft luminous sunlit Bandung cumulus cloud reflections sweeping across mirror glass
  const drawCloudPuff = (cx: number, cy: number, rx: number, ry: number, alpha: number) => {
    const g = ctx.createRadialGradient(cx, cy, rx * 0.1, cx, cy, rx);
    g.addColorStop(0, `rgba(255, 255, 255, ${alpha})`);
    g.addColorStop(0.52, `rgba(238, 248, 254, ${alpha * 0.62})`);
    g.addColorStop(1, 'rgba(212, 234, 246, 0)');
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(1, ry / rx);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, rx, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  };
  drawCloudPuff(210, 190, 260, 115, 0.62);
  drawCloudPuff(460, 165, 230, 105, 0.56);
  drawCloudPuff(780, 310, 290, 130, 0.64);
  drawCloudPuff(560, 520, 320, 135, 0.58);
  drawCloudPuff(180, 590, 240, 110, 0.52);
  drawCloudPuff(850, 650, 240, 110, 0.48);

  // Subtle translucent deep-teal canopy & street horizon reflection across lowest floor (clean architectural glass — no cartoonish solid green scallops!)
  const lowRefl = ctx.createLinearGradient(0, 870, 0, 1024);
  lowRefl.addColorStop(0.0, 'rgba(18, 52, 46, 0.0)');
  lowRefl.addColorStop(0.45, 'rgba(16, 46, 42, 0.28)');
  lowRefl.addColorStop(1.0, 'rgba(12, 34, 32, 0.56)');
  ctx.fillStyle = lowRefl;
  ctx.fillRect(0, 870, 1024, 154);
  for (let i = 0; i < 24; i += 1) {
    const cx = (i / 23) * 1024 + (rng() - 0.5) * 38;
    const cy = 960 + (rng() - 0.5) * 32;
    const r = 34 + rng() * 40;
    const g = ctx.createRadialGradient(cx, cy, 4, cx, cy, r);
    g.addColorStop(0, 'rgba(20, 56, 42, 0.26)');
    g.addColorStop(1, 'rgba(20, 56, 42, 0.0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Fine 24-row architectural glass grid (8 floors x 3 vertical panes per story!)
  const floors = 8;
  const rows = floors * 3;
  const rowH = 1024 / rows;
  const colW = 1024 / cols;

  for (let r = 0; r < rows; r += 1) {
    const ry = r * rowH;
    const isFloorSlab = r % 3 === 0;
    if (isFloorSlab) {
      // Subtle translucent blue-grey spandrel band hiding floor slabs
      ctx.fillStyle = 'rgba(36, 70, 86, 0.22)';
      ctx.fillRect(0, ry, 1024, rowH * 0.36);
      ctx.fillStyle = 'rgba(232, 242, 248, 0.52)';
      ctx.fillRect(0, ry + rowH * 0.36, 1024, 1.8);
    }
    // Fine crisp horizontal aluminum transom mullion
    ctx.fillStyle = 'rgba(32, 62, 78, 0.36)';
    ctx.fillRect(0, ry, 1024, isFloorSlab ? 2.4 : 1.5);
  }

  // Fine silver-grey vertical aluminum curtain-wall mullions
  for (let cIdx = 0; cIdx <= cols; cIdx += 1) {
    const mx = cIdx * colW;
    ctx.fillStyle = 'rgba(28, 56, 72, 0.38)';
    ctx.fillRect(mx - 1.2, 0, 2.4, 1024);
    ctx.fillStyle = 'rgba(234, 244, 250, 0.34)';
    ctx.fillRect(mx + 1.2, 0, 1.0, 1024);
  }

  // Signature staggered champagne-silver reflective spandrel squares on flat wings (crystal clear in Photo 2!)
  if (includeDiamondNodes) {
    for (let f = 0; f < floors - 1; f += 1) {
      const r = f * 3 + 1;
      for (let cIdx = 0; cIdx < cols; cIdx += 1) {
        if ((f % 2 === 0 && cIdx % 4 === 1) || (f % 2 === 1 && cIdx % 4 === 3)) {
          ctx.fillStyle = 'rgba(236, 240, 232, 0.46)';
          ctx.fillRect(cIdx * colW + 3, r * rowH + 3, colW - 6, rowH - 6);
        }
      }
    }
  } else {
    // Subtle sunlit panel-to-panel specular tint variation on bowed drum
    for (let r = 0; r < rows - 2; r += 1) {
      for (let cIdx = 0; cIdx < cols; cIdx += 1) {
        if ((r * 7 + cIdx * 5) % 19 === 0) {
          ctx.fillStyle = 'rgba(235, 245, 250, 0.22)';
          ctx.fillRect(cIdx * colW + 2, r * rowH + 2, colW - 4, rowH - 4);
        }
      }
    }
  }

  return configureClampTex(canvas);
}

/**
 * Translucent pale sea-green ground-floor lobby glazing showing faint interior slab,
 * stairwell lines & bright daylight reflection (exact match to Photos 2, 3, 4!).
 */
function createLobbyEmeraldGlassTexture(): THREE.CanvasTexture | null {
  const c = makeCanvas(256, 512);
  if (!c) return null;
  const { canvas, ctx } = c;

  const grad = ctx.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0.0, '#1e3e36');
  grad.addColorStop(0.32, '#4d927c');
  grad.addColorStop(0.68, '#5ea58e');
  grad.addColorStop(1.0, '#2a5a4d');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 512);

  // Subtle interior white wall & horizontal mezzanine slab silhouette behind glass
  ctx.fillStyle = 'rgba(220, 240, 232, 0.24)';
  ctx.fillRect(16, 170, 224, 150);
  ctx.fillStyle = 'rgba(18, 36, 32, 0.42)';
  ctx.fillRect(0, 324, 256, 24);

  // Crisp aluminum transom dividers
  ctx.fillStyle = 'rgba(24, 42, 38, 0.72)';
  for (const y of [168, 344]) {
    ctx.fillRect(0, y, 256, 8);
  }
  ctx.fillRect(125, 0, 6, 512);

  return configureClampTex(canvas);
}

/**
 * Polished jet-black/charcoal flamed granite cladding for Smart Building ground floor.
 */
function createPolishedBlackGraniteTexture(): THREE.CanvasTexture | null {
  const c = makeCanvas(512, 512);
  if (!c) return null;
  const { canvas, ctx } = c;
  const rng = createRng(2918);

  ctx.fillStyle = '#1d2229';
  ctx.fillRect(0, 0, 512, 512);

  // Subtle panel-to-panel polished charcoal granite reflectance variation + sky sheen
  for (let row = 0; row < 8; row += 1) {
    for (let col = 0; col < 4; col += 1) {
      const v = 25 + Math.floor(rng() * 14);
      ctx.fillStyle = `rgb(${v}, ${v + 4}, ${v + 9})`;
      ctx.fillRect(col * 128 + 2, row * 64 + 2, 124, 60);
    }
  }
  const sheenGrad = ctx.createLinearGradient(0, 0, 512, 512);
  sheenGrad.addColorStop(0.0, 'rgba(180, 206, 224, 0.14)');
  sheenGrad.addColorStop(0.45, 'rgba(140, 165, 185, 0.04)');
  sheenGrad.addColorStop(0.75, 'rgba(190, 215, 232, 0.12)');
  sheenGrad.addColorStop(1.0, 'rgba(20, 26, 34, 0.06)');
  ctx.fillStyle = sheenGrad;
  ctx.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 2600; i += 1) {
    const shade = 38 + Math.floor(rng() * 56);
    ctx.fillStyle = `rgba(${shade}, ${shade + 4}, ${shade + 8}, 0.24)`;
    ctx.fillRect(rng() * 512, rng() * 512, 2, 2);
  }

  ctx.strokeStyle = 'rgba(6, 8, 12, 0.85)';
  ctx.lineWidth = 3;
  for (let y = 0; y <= 512; y += 64) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(512, y);
    ctx.stroke();
  }
  for (let x = 0; x <= 512; x += 128) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 512);
    ctx.stroke();
  }
  return configureRepeatTex(canvas, 5, 1.8, true);
}

/**
 * High-density dark-olive botanical micro-leaf texture for Bandung Beringin Korea cloud-pruned bonsai pads.
 */
function createFineBonsaiFoliageTexture(): THREE.CanvasTexture | null {
  const c = makeCanvas(256, 256);
  if (!c) return null;
  const { canvas, ctx } = c;
  const rng = createRng(9311);
  ctx.fillStyle = '#23441b';
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 2000; i += 1) {
    const x = rng() * 256;
    const y = rng() * 256;
    const rx = 2.2 + rng() * 4.4;
    const ry = 1.4 + rng() * 2.6;
    const ang = rng() * Math.PI;
    const t = rng();
    ctx.fillStyle =
      t < 0.34
        ? 'rgba(18, 36, 14, 0.86)'
        : t < 0.74
          ? 'rgba(42, 78, 28, 0.82)'
          : 'rgba(84, 124, 46, 0.76)';
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(ang);
    ctx.beginPath();
    ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  return configureRepeatTex(canvas, 2.4, 2.4, true);
}

/**
 * Yellow & black diagonal hazard stripes for underground basement parking columns & boom barrier arm.
 */
function createBasementHazardTexture(): THREE.CanvasTexture | null {
  const c = makeCanvas(256, 256);
  if (!c) return null;
  const { canvas, ctx } = c;
  ctx.fillStyle = '#eab308';
  ctx.fillRect(0, 0, 256, 256);
  ctx.fillStyle = '#18181b';
  for (let i = -256; i < 512; i += 64) {
    ctx.beginPath();
    ctx.moveTo(i, 256);
    ctx.lineTo(i + 32, 256);
    ctx.lineTo(i + 288, 0);
    ctx.lineTo(i + 256, 0);
    ctx.closePath();
    ctx.fill();
  }
  return configureRepeatTex(canvas, 1.0, 1.0, true);
}

/**
 * Vertically panel-seamed weathered travertine/grey concrete fascia for the bowed porte-cochere
 * (subtle vertical stone cladding joints & rain-wash patina matching Photos 1, 2, 3!).
 */
function createPorteFasciaTexture(): THREE.CanvasTexture | null {
  const c = makeCanvas(512, 128);
  if (!c) return null;
  const { canvas, ctx } = c;
  const rng = createRng(7712);

  ctx.fillStyle = '#bcb8af';
  ctx.fillRect(0, 0, 512, 128);

  // Subtle top rainwater weathering wash
  const wash = ctx.createLinearGradient(0, 0, 0, 46);
  wash.addColorStop(0, 'rgba(62, 60, 54, 0.42)');
  wash.addColorStop(1, 'rgba(62, 60, 54, 0)');
  ctx.fillStyle = wash;
  ctx.fillRect(0, 0, 512, 46);

  // Vertical architectural cladding panel joints
  for (let x = 0; x < 512; x += 32) {
    ctx.fillStyle = 'rgba(48, 46, 42, 0.34)';
    ctx.fillRect(x, 0, 2, 128);
    ctx.fillStyle = 'rgba(244, 240, 234, 0.2)';
    ctx.fillRect(x + 2, 0, 1.5, 128);
  }
  for (let i = 0; i < 900; i += 1) {
    const v = 160 + Math.floor(rng() * 52);
    ctx.fillStyle = `rgba(${v}, ${v - 2}, ${v - 6}, 0.16)`;
    ctx.fillRect(rng() * 512, rng() * 128, 2, 2);
  }
  return configureRepeatTex(canvas, 3.0, 1.0, true);
}

/**
 * High-density coffered waffle-grid illuminated soffit ceiling under the grand bowed
 * porte-cochere canopy (crystal clear in Photos 1, 2, 3!).
 */
function createCofferedSoffitTexture(): THREE.CanvasTexture | null {
  const c = makeCanvas(512, 512);
  if (!c) return null;
  const { canvas, ctx } = c;

  ctx.fillStyle = '#5c5850';
  ctx.fillRect(0, 0, 512, 512);

  const cells = 14;
  const step = 512 / cells;
  for (let r = 0; r < cells; r += 1) {
    for (let col = 0; col < cells; col += 1) {
      const x = col * step;
      const y = r * step;
      ctx.fillStyle = '#8b857b';
      ctx.fillRect(x + 2, y + 2, step - 4, step - 4);
      ctx.fillStyle = (r + col) % 2 === 0 ? '#f4efe5' : '#e7e1d4';
      ctx.fillRect(x + 4.5, y + 4.5, step - 9, step - 9);
    }
  }
  return configureRepeatTex(canvas, 3.0, 6.5, true);
}

/**
 * Weathered warm-white architectural stucco texture for the 8-story side towers.
 */
function createClassicalTowerStuccoTexture(): THREE.CanvasTexture | null {
  const c = makeCanvas(256, 256);
  if (!c) return null;
  const { canvas, ctx } = c;
  const rng = createRng(8812);

  ctx.fillStyle = '#eeece6';
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 1600; i += 1) {
    const v = 222 + Math.floor(rng() * 24);
    ctx.fillStyle = `rgba(${v}, ${v - 2}, ${v - 5}, 0.2)`;
    ctx.fillRect(rng() * 256, rng() * 256, 2, 2);
  }
  const wash = ctx.createLinearGradient(0, 0, 0, 48);
  wash.addColorStop(0, 'rgba(130, 128, 120, 0.16)');
  wash.addColorStop(1, 'rgba(130, 128, 120, 0)');
  ctx.fillStyle = wash;
  ctx.fillRect(0, 0, 256, 48);
  return configureRepeatTex(canvas, 2, 4, true);
}

/**
 * Rough dark stacked Bandung natural stone wall texture ("batu alam / batu kali", Photo 4!).
 */
function createNaturalStoneWallTexture(): THREE.CanvasTexture | null {
  const c = makeCanvas(512, 256);
  if (!c) return null;
  const { canvas, ctx } = c;
  const rng = createRng(4119);

  ctx.fillStyle = '#2d2c28';
  ctx.fillRect(0, 0, 512, 256);

  for (let row = 0; row < 12; row += 1) {
    let x = -12 + (row % 2) * 16;
    const y = row * 22;
    while (x < 512) {
      const sw = 28 + Math.floor(rng() * 44);
      const sh = 17 + Math.floor(rng() * 5);
      const base = 54 + Math.floor(rng() * 48);
      const warm = Math.floor(rng() * 14) - 4;
      ctx.fillStyle = `rgb(${base + warm}, ${base + Math.floor(warm * 0.6)}, ${base - 4})`;
      ctx.fillRect(x + 2, y + 2, sw - 4, sh - 2);
      if (rng() > 0.72) {
        ctx.fillStyle = 'rgba(54, 78, 36, 0.26)';
        ctx.fillRect(x + 3, y + 3, sw - 6, sh * 0.5);
      }
      x += sw;
    }
  }
  return configureRepeatTex(canvas, 3.2, 1.4, true);
}

/**
 * Grooved grey herringbone concrete driveway ramp texture (Photo 4 exact chevron grooves!).
 */
function createGroovedDrivewayTexture(): THREE.CanvasTexture | null {
  const c = makeCanvas(256, 256);
  if (!c) return null;
  const { canvas, ctx } = c;
  const rng = createRng(3314);

  ctx.fillStyle = '#928c84';
  ctx.fillRect(0, 0, 256, 256);

  ctx.strokeStyle = 'rgba(42, 44, 42, 0.5)';
  ctx.lineWidth = 3.2;
  for (let i = -256; i < 512; i += 20) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i + 128, 128);
    ctx.lineTo(i, 256);
    ctx.stroke();
  }
  for (let i = 0; i < 900; i += 1) {
    const v = 110 + Math.floor(rng() * 48);
    ctx.fillStyle = `rgba(${v + 2}, ${v}, ${v - 4}, 0.22)`;
    ctx.fillRect(rng() * 256, rng() * 256, 2, 2);
  }
  return configureRepeatTex(canvas, 3.2, 2.6, true);
}

/**
 * Iconic North-side colossal "UNIKOM" accreditation & laurel-wreath awards billboard
 * (exact 1024x768 match to Photos 2, 3, 4 right!).
 */
function createNorthUnikomBillboardTexture(): THREE.CanvasTexture | null {
  const c = makeCanvas(1024, 768);
  if (!c) return null;
  const { canvas, ctx } = c;

  const grad = ctx.createLinearGradient(0, 0, 1024, 768);
  grad.addColorStop(0, '#1250a8');
  grad.addColorStop(0.5, '#1d4ed8');
  grad.addColorStop(1, '#0f766e');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1024, 768);

  // Header royal blue + lime green split band (Photo 3 & 4!)
  ctx.fillStyle = '#0e4498';
  ctx.fillRect(0, 0, 740, 148);
  ctx.fillStyle = '#65a30d';
  ctx.fillRect(740, 0, 284, 148);

  ctx.fillStyle = '#ffffff';
  ctx.font = '900 94px "Segoe UI", Arial, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('UNIKOM', 36, 72);

  ctx.fillStyle = '#fef08a';
  ctx.font = '800 22px Arial, sans-serif';
  ctx.fillText('UNIVERSITAS KOMPUTER INDONESIA • SMART CAMPUS', 40, 126);

  ctx.fillStyle = '#ffffff';
  ctx.font = '900 32px Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('AKREDITASI', 882, 54);
  ctx.fillStyle = '#fef08a';
  ctx.font = '900 44px Arial, sans-serif';
  ctx.fillText('UNGGUL', 882, 106);

  // 3 rows x 4 golden laurel-wreath accreditation shields (exact Photo 4!)
  const labels = [
    ['INFORMATICS', 'A'],
    ['INFO SYSTEMS', 'A'],
    ['COMM. SCIENCE', 'UNGGUL'],
    ['ENGLISH', 'A'],
    ['ARCHITECTURE', 'B+'],
    ['DESIGN DKV', 'A'],
    ['MANAGEMENT', 'UNGGUL'],
    ['ACCOUNTING', 'UNGGUL'],
  ];
  const shieldColors = ['#2563eb', '#0284c7', '#16a34a', '#b91c1c', '#7c3aed', '#0f766e', '#1d4ed8', '#047857'];
  for (let i = 0; i < labels.length; i += 1) {
    const col = i % 4;
    const row = Math.floor(i / 4);
    const cx = 136 + col * 246;
    const cy = 248 + row * 176;

    // Colorful column card backing
    ctx.fillStyle = shieldColors[i];
    ctx.fillRect(cx - 110, cy - 76, 220, 152);
    ctx.strokeStyle = 'rgba(255,255,255,0.45)';
    ctx.lineWidth = 3;
    ctx.strokeRect(cx - 110, cy - 76, 220, 152);

    // Golden laurel wreath ring
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.arc(cx, cy + 8, 46, 0.25 * Math.PI, 2.75 * Math.PI);
    ctx.stroke();

    ctx.fillStyle = '#ffffff';
    ctx.font = '900 18px Arial, sans-serif';
    ctx.fillText(labels[i][0], cx, cy - 52);

    ctx.fillStyle = '#fef08a';
    ctx.font = '900 24px Arial, sans-serif';
    ctx.fillText(labels[i][1], cx, cy + 12);
  }

  // Lower campus student & robotics achievement photo mosaic strip
  const photoCols = ['#1e3a8a', '#0369a1', '#b45309', '#15803d', '#991b1b', '#334155'];
  for (let p = 0; p < 6; p += 1) {
    const px = 22 + p * 165;
    ctx.fillStyle = photoCols[p];
    ctx.fillRect(px, 536, 152, 154);
    ctx.fillStyle = 'rgba(255,255,255,0.22)';
    ctx.fillRect(px + 10, 550, 132, 34);
    ctx.fillStyle = 'rgba(250,204,21,0.75)';
    ctx.fillRect(px + 10, 658, 132, 18);
  }

  // Signature cyan social-media footer bar (exact Photo 4 bottom!)
  ctx.fillStyle = '#0ea5e9';
  ctx.fillRect(0, 708, 1024, 60);
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 28px Arial, sans-serif';
  ctx.fillText('www.unikom.ac.id   •   @unikombandung.official   •   @unikom_official', 512, 740);

  return configureClampTex(canvas);
}

/**
 * Crisp white panel decal for the raised curved "OUT" face of the UNIKOM exit totem (Photos 4 & 5):
 * South face shows "OUT >>" pointing East (+X) toward Jl. Dipati Ukur; North face shows "OUT <<<".
 */
function createOutTotemPanelTexture(direction: 'right' | 'left'): THREE.CanvasTexture | null {
  const c = makeCanvas(256, 384);
  if (!c) return null;
  const { canvas, ctx } = c;

  ctx.fillStyle = '#edf0f4';
  ctx.fillRect(0, 0, 256, 384);

  ctx.fillStyle = '#b91c1c';
  ctx.font = '900 88px "Segoe UI", Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('OUT', 128, 178);

  ctx.fillStyle = '#b91c1c';
  ctx.font = '900 62px Arial, sans-serif';
  ctx.fillText(direction === 'right' ? '>>' : '<<<', 128, 256);

  return configureClampTex(canvas);
}

/**
 * Upper royal-blue curved header crest + "UNIKOM" lettering for the UNIKOM OUT totem (Photos 4 & 5).
 */
function createOutTotemHeaderTexture(): THREE.CanvasTexture | null {
  const c = makeCanvas(256, 288);
  if (!c) return null;
  const { canvas, ctx } = c;

  ctx.fillStyle = '#1452b8';
  ctx.fillRect(0, 0, 256, 288);

  // Circular UNIKOM gold-blue emblem crest
  ctx.fillStyle = '#facc15';
  ctx.beginPath();
  ctx.arc(128, 124, 68, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#0f3f94';
  ctx.beginPath();
  ctx.arc(128, 124, 52, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e0f2fe';
  ctx.beginPath();
  ctx.arc(128, 124, 34, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#b91c1c';
  ctx.beginPath();
  ctx.arc(128, 124, 16, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#f8fafc';
  ctx.font = '900 34px Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('UNIKOM', 128, 232);

  return configureClampTex(canvas);
}

/**
 * Exact 1:1 UNIKOM Smart Building curved 1-car lobby driveway paving texture (Images 1, 2, 4, 5):
 * crisp pale cream-stone outer border bands framing a high-contrast dark-charcoal andesite grid
 * with 4 columns of warm pale-grey rectangular granite paver tiles!
 */
function createCurvedLobbyDrivewayTexture(): THREE.CanvasTexture | null {
  const c = makeCanvas(512, 512);
  if (!c) return null;
  const { canvas, ctx } = c;
  const rng = createRng(6781);

  // Bold dark-charcoal andesite mortar/grid background
  ctx.fillStyle = '#3b4046';
  ctx.fillRect(0, 0, 512, 512);

  // Crisp pale cream-stone outer border bands (u = 0..0.105 and u = 0.895..1.0)
  const borderW = 54;
  ctx.fillStyle = '#ddd9cf';
  ctx.fillRect(0, 0, borderW, 512);
  ctx.fillRect(512 - borderW, 0, borderW, 512);
  // Subtle inner mortar line separating border from dark andesite band
  ctx.fillStyle = '#8b9096';
  ctx.fillRect(borderW - 3, 0, 3, 512);
  ctx.fillRect(512 - borderW, 0, 3, 512);

  // High-contrast 4-column x 6-row warm light-grey rectangular granite paver tiles inside bold charcoal frame
  const rows = 6;
  const rowH = 512 / rows;
  const bandMarginX = 24;
  const innerX0 = borderW + bandMarginX;
  const innerW = 512 - (borderW + bandMarginX) * 2;
  const cols = 4;
  const colW = innerW / cols;
  const gapX = 18;
  const gapY = 20;

  for (let r = 0; r < rows; r += 1) {
    const y = r * rowH;
    for (let col = 0; col < cols; col += 1) {
      const px = innerX0 + col * colW + gapX * 0.5;
      const py = y + gapY * 0.5;
      const tw = colW - gapX;
      const th = rowH - gapY;
      const shade = 142 + Math.floor(rng() * 18);
      ctx.fillStyle = `rgb(${shade}, ${shade + 2}, ${shade + 4})`;
      ctx.fillRect(px, py, tw, th);
      // Subtle top highlight bevel on each rectangular stone tile
      ctx.fillStyle = 'rgba(225, 224, 218, 0.25)';
      ctx.fillRect(px, py, tw, 3);
    }
    // Crisp light-grey horizontal joints along the pale cream border bands
    ctx.fillStyle = 'rgba(110, 114, 118, 0.36)';
    ctx.fillRect(0, y, borderW, 2);
    ctx.fillRect(512 - borderW, y, borderW, 2);
  }

  // Subtle realistic stone aggregate speckle across whole paving surface
  for (let i = 0; i < 2400; i += 1) {
    const gx = rng() * 512;
    const gy = rng() * 512;
    const v = 50 + Math.floor(rng() * 130);
    ctx.fillStyle = `rgba(${v}, ${v + 1}, ${v + 2}, 0.14)`;
    ctx.fillRect(gx, gy, 2, 2);
  }

  // Repeat 1x1 because roadUvs already advances vCoord = arcDist / 3.2 along the curved ribbon!
  return configureRepeatTex(canvas, 1.0, 1.0, true);
}

/**
 * Photo 2 & 3 circular pale-stone 8-petal floral compass medallion inset on the lobby driveway centerline.
 */
function createLobbyMedallionTexture(): THREE.CanvasTexture | null {
  const c = makeCanvas(256, 256);
  if (!c) return null;
  const { canvas, ctx } = c;
  const cx = 128;
  const cy = 128;

  ctx.fillStyle = '#4e5359';
  ctx.fillRect(0, 0, 256, 256);

  // Outer pale cream stone ring
  ctx.fillStyle = '#dfd9cd';
  ctx.beginPath();
  ctx.arc(cx, cy, 122, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#60656b';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(cx, cy, 110, 0, Math.PI * 2);
  ctx.stroke();

  // 8 dark-charcoal radial floral petals
  ctx.fillStyle = '#575c62';
  for (let i = 0; i < 8; i += 1) {
    const ang = (i * Math.PI) / 4;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(ang);
    ctx.beginPath();
    ctx.ellipse(0, -56, 16, 40, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Center cream hub dot
  ctx.fillStyle = '#dfd9cd';
  ctx.beginPath();
  ctx.arc(cx, cy, 22, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#575c62';
  ctx.beginPath();
  ctx.arc(cx, cy, 11, 0, Math.PI * 2);
  ctx.fill();

  return configureClampTex(canvas);
}

/**
 * Helper for Image 4 right-side adjacent Bandung kiosk/shop signboards.
 */
function createSmallSignTexture(
  bg: string,
  border: string,
  line1: string,
  line2: string,
  c1 = '#ffffff',
  c2 = '#fde047'
): THREE.CanvasTexture | null {
  const c = makeCanvas(512, 192);
  if (!c) return null;
  const { canvas, ctx } = c;

  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 512, 192);
  ctx.strokeStyle = border;
  ctx.lineWidth = 10;
  ctx.strokeRect(6, 6, 500, 180);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = c1;
  ctx.font = '900 44px "Segoe UI", Arial, sans-serif';
  ctx.fillText(line1, 256, 72);

  ctx.fillStyle = c2;
  ctx.font = '800 28px Arial, sans-serif';
  ctx.fillText(line2, 256, 134);

  return configureClampTex(canvas);
}

/**
 * Builds a smooth curved ribbon wall BufferGeometry bowing along +X across Z
 * (`z = centerZ - spanZ/2 .. centerZ + spanZ/2`, height `yBot .. yTop`),
 * with outward +X normals and clean [0..1] UVs.
 */
function createSmoothBowedGlassGeometry(
  baseX: number,
  bowDepthX: number,
  centerZ: number,
  spanZ: number,
  yBot: number,
  yTop: number,
  segments = 28
): THREE.BufferGeometry {
  const pos: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let i = 0; i <= segments; i += 1) {
    const t = i / segments;
    const z = centerZ - spanZ * 0.5 + t * spanZ;
    const x = baseX + Math.sin(t * Math.PI) * bowDepthX;

    pos.push(x, yBot, z);
    uvs.push(t, 0);
    pos.push(x, yTop, z);
    uvs.push(t, 1);

    if (i < segments) {
      const b0 = i * 2;
      const t0 = i * 2 + 1;
      const b1 = (i + 1) * 2;
      const t1 = (i + 1) * 2 + 1;
      indices.push(b0, t0, b1);
      indices.push(t0, t1, b1);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Builds the bold projecting baroque double-curved white eyebrow pediment ("alis lengkung klasik")
 * protruding over every window on the 8-story white framing towers (Photos 1, 2, 3, 4!).
 */
function createArchedEyebrowGeometry(
  spanW: number,
  depthX: number,
  archRise: number,
  thickness: number
): THREE.BufferGeometry {
  const hw = spanW * 0.5;
  const shape = new THREE.Shape();
  shape.moveTo(-hw, 0);
  shape.lineTo(-hw, thickness * 0.65);
  shape.quadraticCurveTo(-hw * 0.6, thickness * 0.65, -hw * 0.4, thickness * 0.88);
  shape.quadraticCurveTo(0, thickness + archRise, hw * 0.4, thickness * 0.88);
  shape.quadraticCurveTo(hw * 0.6, thickness * 0.65, hw, thickness * 0.65);
  shape.lineTo(hw, 0);
  shape.quadraticCurveTo(0, archRise * 0.44, -hw, 0);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: depthX,
    bevelEnabled: true,
    bevelThickness: 0.035,
    bevelSize: 0.03,
    bevelSegments: 2,
  });
  geo.translate(0, 0, -depthX * 0.5);
  return geo;
}

/**
 * Builds the photorealistic 100% 1:1 **Gedung Baru UNIKOM / Smart Building**
 * (`GedungBaruUnikomSmartBuilding`, z = -64.0 .. -117.5, strictly x <= -47.2),
 * calibrated to all 6 Bandung Google Street View photos against 1.70m human scale.
 */
export function buildUnikomSmartBuilding(
  options: UnikomSmartBuildingOptions
): UnikomSmartBuildingHandle {
  const { groundY: SW_Y } = options;
  const smartGroup = new THREE.Group();
  smartGroup.name = 'GedungBaruUnikomSmartBuilding';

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
  const trackTex = <T extends THREE.Texture | null | undefined>(t: T): T => {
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
    name?: string,
    castShadow = false
  ): THREE.Mesh => {
    const mesh = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w, h, d)), mat);
    mesh.position.set(x, y, z);
    if (name) mesh.name = name;
    mesh.castShadow = castShadow;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  };

  const upVec = new THREE.Vector3(0, 1, 0);
  const connectSegment = (
    parent: THREE.Object3D,
    p1: THREE.Vector3,
    p2: THREE.Vector3,
    rTop: number,
    rBot: number,
    mat: THREE.Material,
    radialSegments = 8
  ): THREE.Mesh => {
    const dir = new THREE.Vector3().subVectors(p2, p1);
    const len = Math.max(0.001, dir.length());
    const mesh = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(rTop, rBot, len, radialSegments)),
      mat
    );
    mesh.position.copy(p1).add(p2).multiplyScalar(0.5);
    mesh.quaternion.setFromUnitVectors(upVec, dir.normalize());
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  };

  // =========================================================================
  // 1. PROCEDURAL PBR TEXTURES & ARCHITECTURAL MATERIALS
  // =========================================================================
  const drumCurtainTex = trackTex(createSmartCurtainWallTexture(12, false, 6041));
  const wingCurtainTex = trackTex(createSmartCurtainWallTexture(11, true, 6049));
  const lobbyGlassTex = trackTex(createLobbyEmeraldGlassTexture());
  const blackGraniteTex = trackTex(createPolishedBlackGraniteTexture());
  const porteFasciaTex = trackTex(createPorteFasciaTexture());
  const cofferedSoffitTex = trackTex(createCofferedSoffitTexture());
  const towerStuccoTex = trackTex(createClassicalTowerStuccoTexture());
  const stoneWallTex = trackTex(createNaturalStoneWallTexture());
  const drivewayTex = trackTex(createGroovedDrivewayTexture());
  const lobbyDrivewayTex = trackTex(createCurvedLobbyDrivewayTexture());
  const lobbyMedallionTex = trackTex(createLobbyMedallionTexture());
  const fineBonsaiTex = trackTex(createFineBonsaiFoliageTexture());
  const basementHazardTex = trackTex(createBasementHazardTexture());
  const northBillboardTex = trackTex(createNorthUnikomBillboardTexture());
  const outTotemPanelSouthTex = trackTex(createOutTotemPanelTexture('right'));
  const outTotemPanelNorthTex = trackTex(createOutTotemPanelTexture('left'));
  const outTotemHeaderTex = trackTex(createOutTotemHeaderTexture());

  const whiteStuccoMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: towerStuccoTex ?? undefined,
      roughness: 0.66,
      metalness: 0.03,
    })
  );
  const crispWhiteTrimMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xf4f5f2, roughness: 0.56, metalness: 0.04 })
  );
  const warmStoneMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xd9d5cc, roughness: 0.64, metalness: 0.04 })
  );
  const beigePilasterMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xcab693, roughness: 0.52, metalness: 0.08 })
  );
  const blackGraniteMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      map: blackGraniteTex ?? undefined,
      roughness: 0.16,
      metalness: 0.28,
      clearcoat: 0.85,
      clearcoatRoughness: 0.12,
    })
  );
  const drumCurtainWallMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      map: drumCurtainTex ?? undefined,
      roughness: 0.16,
      metalness: 0.26,
      clearcoat: 0.82,
      clearcoatRoughness: 0.14,
    })
  );
  const wingCurtainWallMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      map: wingCurtainTex ?? undefined,
      roughness: 0.16,
      metalness: 0.26,
      clearcoat: 0.82,
      clearcoatRoughness: 0.14,
    })
  );
  const sideTowerGlassMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0x86c0cf,
      roughness: 0.1,
      metalness: 0.46,
      clearcoat: 0.88,
    })
  );
  const emeraldLobbyGlassMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      map: lobbyGlassTex ?? undefined,
      roughness: 0.1,
      metalness: 0.36,
      clearcoat: 0.86,
    })
  );
  const darkLobbyInteriorMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x161c1d, roughness: 0.72, metalness: 0.1 })
  );
  const darkRevealGlassMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0x1a3846,
      roughness: 0.12,
      metalness: 0.52,
      clearcoat: 0.8,
    })
  );
  const rooftopTealGlassMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0x6ecbc0,
      roughness: 0.08,
      metalness: 0.22,
      clearcoat: 0.9,
      transparent: true,
      opacity: 0.56,
      side: THREE.DoubleSide,
    })
  );
  const porteFasciaMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: porteFasciaTex ?? undefined,
      roughness: 0.62,
      metalness: 0.12,
    })
  );
  const cofferedSoffitMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: cofferedSoffitTex ?? undefined,
      emissive: new THREE.Color(0xfff5de),
      emissiveMap: cofferedSoffitTex ?? undefined,
      emissiveIntensity: 0.52,
      roughness: 0.4,
    })
  );
  const lobbyWarmGlowMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfff3d4,
      emissive: 0xffd790,
      emissiveIntensity: 0.88,
      roughness: 0.3,
    })
  );
  const silverAluMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xd0d6de, roughness: 0.26, metalness: 0.78 })
  );
  const darkMetalMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x20262e, roughness: 0.52, metalness: 0.58 })
  );
  const steelTrussMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x454d48, roughness: 0.65, metalness: 0.48 })
  );
  const drivewayMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: drivewayTex ?? undefined,
      roughness: 0.9,
      metalness: 0.02,
    })
  );
  const groovedFlareTex = (() => {
    const c = makeCanvas(512, 512);
    if (!c) return null;
    const { canvas, ctx } = c;
    const rng = createRng(6391);
    ctx.fillStyle = '#756f67';
    ctx.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 4800; i += 1) {
      const gx = rng() * 512;
      const gy = rng() * 512;
      const v = 92 + Math.floor(rng() * 44);
      ctx.fillStyle = `rgba(${v + 4}, ${v}, ${v - 5}, 0.28)`;
      ctx.fillRect(gx, gy, 2 + rng() * 2.5, 2 + rng() * 2.5);
    }
    for (const ty of [148, 364]) {
      const grad = ctx.createLinearGradient(0, ty - 62, 0, ty + 62);
      grad.addColorStop(0, 'rgba(34, 36, 38, 0)');
      grad.addColorStop(0.5, 'rgba(34, 36, 38, 0.28)');
      grad.addColorStop(1, 'rgba(34, 36, 38, 0)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, ty - 62, 512, 124);
    }
    for (let x = 0; x < 512; x += 28) {
      ctx.fillStyle = 'rgba(28, 30, 32, 0.58)';
      ctx.fillRect(x, 0, 6, 512);
      ctx.fillStyle = 'rgba(154, 148, 138, 0.24)';
      ctx.fillRect(x + 6, 0, 2.5, 512);
    }
    return configureRepeatTex(canvas, 3.2, 1.2, true);
  })();
  const southRampFlareMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: groovedFlareTex ?? undefined,
      roughness: 0.92,
      metalness: 0.02,
      vertexColors: true,
    })
  );
  // Dedicated warm-tan chevron-grooved concrete texture with smooth pillar apron & baked undercroft shadow gradient (NO vertexColors -> immune to static mesh batching!)
  const northExitChevronTex = (() => {
    const c = makeCanvas(1024, 512);
    if (!c) return null;
    const { canvas, ctx } = c;
    const rng = createRng(9127);
    ctx.fillStyle = '#a0988b';
    ctx.fillRect(0, 0, 1024, 512);
    // Warm sand-tan weathered concrete aggregate mottling
    for (let i = 0; i < 6800; i += 1) {
      const gx = rng() * 1024;
      const gy = rng() * 512;
      const v = 132 + Math.floor(rng() * 44);
      ctx.fillStyle = `rgba(${v + 8}, ${v + 2}, ${v - 8}, 0.22)`;
      ctx.fillRect(gx, gy, 2 + rng() * 3, 2 + rng() * 3);
    }
    // Crisp narrower dark V-shaped chevron grooves on foreground street apron (x = -180..400, Photos 2–5!)
    ctx.lineCap = 'butt';
    for (let x = -180; x < 400; x += 32) {
      ctx.strokeStyle = 'rgba(38, 38, 36, 0.62)';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x + 140, 256);
      ctx.lineTo(x, 512);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(205, 198, 186, 0.28)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(x + 3.5, 0);
      ctx.lineTo(x + 143.5, 256);
      ctx.lineTo(x + 3.5, 512);
      ctx.stroke();
    }
    // Smooth brushed warm concrete transition in front of Lion rockwork & square pillar (x = 400..540)
    const brushGrad = ctx.createLinearGradient(370, 0, 445, 0);
    brushGrad.addColorStop(0, 'rgba(160, 152, 139, 0)');
    brushGrad.addColorStop(1, 'rgba(156, 148, 136, 0.92)');
    ctx.fillStyle = brushGrad;
    ctx.fillRect(370, 0, 75, 512);
    ctx.fillStyle = 'rgba(156, 148, 136, 0.92)';
    ctx.fillRect(445, 0, 95, 512);
    // Fine brushed concrete grain across transition zone
    for (let i = 0; i < 1600; i += 1) {
      const gx = 390 + rng() * 170;
      const gy = rng() * 512;
      const v = 128 + Math.floor(rng() * 40);
      ctx.fillStyle = `rgba(${v + 6}, ${v + 1}, ${v - 7}, 0.2)`;
      ctx.fillRect(gx, gy, 2 + rng() * 4, 1.5 + rng() * 2);
    }
    // Subtle transverse traction grooves deeper down inside the sloped undercroft (x = 560..1024)
    for (let x = 560; x < 1024; x += 26) {
      ctx.fillStyle = 'rgba(28, 30, 34, 0.28)';
      ctx.fillRect(x, 0, 3, 512);
    }
    // Rich deep undercroft shadow darkening gradient entering the lowered underground portal (x = 420..820)
    const shadeGrad = ctx.createLinearGradient(420, 0, 820, 0);
    shadeGrad.addColorStop(0, 'rgba(8, 10, 14, 0)');
    shadeGrad.addColorStop(0.45, 'rgba(8, 10, 14, 0.54)');
    shadeGrad.addColorStop(1, 'rgba(8, 10, 14, 0.88)');
    ctx.fillStyle = shadeGrad;
    ctx.fillRect(420, 0, 604, 512);
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = THREE.ClampToEdgeWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    tex.anisotropy = 4;
    tex.needsUpdate = true;
    return trackTex(tex);
  })();
  const northExitChevronMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: northExitChevronTex ?? undefined,
      roughness: 0.9,
      metalness: 0.02,
    })
  );
  const lobbyDrivewayMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: lobbyDrivewayTex ?? undefined,
      roughness: 0.84,
      metalness: 0.04,
    })
  );
  const lobbyMedallionMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: lobbyMedallionTex ?? undefined,
      roughness: 0.8,
      metalness: 0.04,
    })
  );
  const paleCurbMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xd5d2c9, roughness: 0.78, metalness: 0.03 })
  );
  const grassMat =
    options.grassMat ??
    trackMat(new THREE.MeshStandardMaterial({ color: 0x4b7f2c, roughness: 0.92 }));
  const lawnBrightMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x5f9636, roughness: 0.9 })
  );
  const smartBotanicalLeafTex = createBotanicalLeafClusterTexture();
  if (smartBotanicalLeafTex) trackTex(smartBotanicalLeafTex);
  void fineBonsaiTex;
  const bonsaiDeepMat = trackMat(createBotanicalFoliageMaterial(smartBotanicalLeafTex, 0x6c9158, 0.86));
  const bonsaiDarkMat = trackMat(createBotanicalFoliageMaterial(smartBotanicalLeafTex, 0x86ab6a, 0.84));
  const bonsaiMidMat = trackMat(createBotanicalFoliageMaterial(smartBotanicalLeafTex, 0x9ec47c, 0.82));
  const bonsaiLightMat = trackMat(createBotanicalFoliageMaterial(smartBotanicalLeafTex, 0xb6da8f, 0.8));
  const basementConcreteMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x3b4048, roughness: 0.92, metalness: 0.04 })
  );
  const rampRetainConcreteMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x9fa5ab, roughness: 0.91, metalness: 0.02 })
  );
  const darkStackedStoneMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x35383b,
      map: stoneWallTex ?? undefined,
      roughness: 0.94,
      metalness: 0.03,
    })
  );
  const pebbleWashApronMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x979a94,
      map: stoneWallTex ?? undefined,
      roughness: 0.9,
      metalness: 0.02,
    })
  );
  const innerColumnWhiteMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xdce0e3, roughness: 0.78, metalness: 0.02 })
  );
  const basementWallMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x262a30, roughness: 0.94, metalness: 0.04 })
  );
  const basementCeilingMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x1d2026, roughness: 0.94 })
  );
  const basementHazardMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: basementHazardTex ?? undefined,
      roughness: 0.55,
      metalness: 0.08,
    })
  );
  const basementLampMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xf1f5f9,
      emissive: 0xbfdbfe,
      emissiveIntensity: 1.25,
      roughness: 0.25,
    })
  );
  const basementPaintLineMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.78 })
  );
  const basementYellowLineMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.65 })
  );
  const bougainvilleaMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xde6f58, roughness: 0.72 })
  );
  const kambojaWhiteMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xf7f5e8, roughness: 0.65 })
  );
  const kambojaBarkMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x8c877c, roughness: 0.88 })
  );
  const trunkMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x4b3a2b, roughness: 0.9 })
  );
  const redFlagMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.64, side: THREE.DoubleSide })
  );
  const whiteFlagMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xf4f5f2, roughness: 0.62, side: THREE.DoubleSide })
  );
  const unikomGoldFlagMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xeab308, roughness: 0.58, side: THREE.DoubleSide })
  );
  const unikomBlueMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x1452b8, roughness: 0.3, metalness: 0.18 })
  );
  const stoneLionMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xb2986e, roughness: 0.62, metalness: 0.16 })
  );
  const eagleSlateMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x4b5159, roughness: 0.66, metalness: 0.18 })
  );
  const rockMoundMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x434644, roughness: 0.94 })
  );
  // Dedicated dark organic layered volcanic cliff rock texture (Bandung volcanic basalt strata + undulating crevices — ZERO uniform brick grid!)
  const cliffRockTex = (() => {
    const c = makeCanvas(512, 512);
    if (!c) return null;
    const { canvas, ctx } = c;
    const rng = createRng(9413);
    ctx.fillStyle = '#282a2c';
    ctx.fillRect(0, 0, 512, 512);
    // Undulating dark volcanic basalt rock strata layers
    let sy = 0;
    while (sy < 512) {
      const sh = 14 + Math.floor(rng() * 28);
      const tone = 34 + Math.floor(rng() * 32);
      ctx.fillStyle = `rgb(${tone + 2}, ${tone + 1}, ${tone - 2})`;
      ctx.beginPath();
      ctx.moveTo(0, sy);
      for (let x = 0; x <= 512; x += 32) {
        ctx.lineTo(x, sy + (rng() - 0.5) * 6);
      }
      ctx.lineTo(512, sy + sh);
      for (let x = 512; x >= 0; x -= 32) {
        ctx.lineTo(x, sy + sh + (rng() - 0.5) * 6);
      }
      ctx.closePath();
      ctx.fill();
      // Deep jagged horizontal basalt fissure shadow
      ctx.strokeStyle = `rgba(12, 13, 14, ${0.58 + rng() * 0.28})`;
      ctx.lineWidth = 2 + rng() * 2.5;
      ctx.beginPath();
      ctx.moveTo(0, sy);
      for (let x = 32; x <= 512; x += 32) {
        ctx.lineTo(x, sy + (rng() - 0.5) * 5);
      }
      ctx.stroke();
      // Subtle warm weathered stone highlight along upper rock lip
      ctx.strokeStyle = `rgba(116, 114, 106, ${0.14 + rng() * 0.14})`;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(0, sy + 3);
      for (let x = 32; x <= 512; x += 32) {
        ctx.lineTo(x, sy + 3 + (rng() - 0.5) * 4);
      }
      ctx.stroke();
      // Irregular organic basalt fracture cracks
      let sx = 18 + Math.floor(rng() * 64);
      while (sx < 500) {
        ctx.strokeStyle = `rgba(14, 15, 16, ${0.38 + rng() * 0.3})`;
        ctx.lineWidth = 1.5 + rng() * 1.5;
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.lineTo(sx + (rng() - 0.5) * 14, sy + sh * 0.5);
        ctx.lineTo(sx + (rng() - 0.5) * 10, sy + sh);
        ctx.stroke();
        sx += 58 + Math.floor(rng() * 96);
      }
      sy += sh;
    }
    // Weathered basalt mineral speckle + damp moss crevices
    for (let i = 0; i < 4600; i += 1) {
      const gx = rng() * 512;
      const gy = rng() * 512;
      if (i % 13 === 0) {
        ctx.fillStyle = `rgba(52, 68, 38, ${0.16 + rng() * 0.16})`;
        ctx.fillRect(gx, gy, 3 + rng() * 7, 2 + rng() * 5);
      } else {
        const v = 22 + Math.floor(rng() * 58);
        ctx.fillStyle = `rgba(${v + 2}, ${v + 1}, ${v - 1}, 0.24)`;
        ctx.fillRect(gx, gy, 2 + rng() * 4, 2 + rng() * 3);
      }
    }
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(3, 2);
    tex.anisotropy = 4;
    tex.needsUpdate = true;
    return trackTex(tex);
  })();
  const cliffRockMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: cliffRockTex ?? undefined,
      roughness: 0.95,
      metalness: 0.02,
    })
  );
  // Natural Bandung botanical foliage palette for cliff vines, ferns & planter beds (alpha-cutout cards — zero low-poly balls!)
  const cliffLeafDarkMat = trackMat(createBotanicalFoliageMaterial(smartBotanicalLeafTex, 0x5c8048, 0.88));
  const cliffLeafMidMat = trackMat(createBotanicalFoliageMaterial(smartBotanicalLeafTex, 0x7ca056, 0.86));
  const cliffLeafSageMat = trackMat(createBotanicalFoliageMaterial(smartBotanicalLeafTex, 0x9eb268, 0.84));
  const cliffDryFernMat = trackMat(createBotanicalFoliageMaterial(smartBotanicalLeafTex, 0xb29c6e, 0.9));
  const cliffBurgundyMat = trackMat(createBotanicalFoliageMaterial(smartBotanicalLeafTex, 0xa84852, 0.86));
  const cliffLeafGeo = trackGeo(createCrossedBotanicalCardGeometry(0.42));
  const cliffBoulderGeo = trackGeo(new THREE.DodecahedronGeometry(0.48, 1));
  const carvedStoneUrnMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x5c626b,
      map: stoneWallTex ?? undefined,
      roughness: 0.86,
      metalness: 0.04,
    })
  );
  const coneOrangeMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xea580c, roughness: 0.42 })
  );
  const northBillboardMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: northBillboardTex ?? undefined,
      roughness: 0.4,
    })
  );
  const outTotemPanelSouthMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: outTotemPanelSouthTex ?? undefined,
      roughness: 0.34,
      metalness: 0.04,
    })
  );
  const outTotemPanelNorthMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: outTotemPanelNorthTex ?? undefined,
      roughness: 0.34,
      metalness: 0.04,
    })
  );
  const outTotemHeaderMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: outTotemHeaderTex ?? undefined,
      roughness: 0.3,
      metalness: 0.14,
    })
  );
  const outTotemWhiteMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xedf0f4,
      roughness: 0.34,
      metalness: 0.06,
    })
  );
  const outTotemBronzeMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x5c574d,
      roughness: 0.44,
      metalness: 0.52,
    })
  );

  // =========================================================================
  // 2. TRUE REAL-LIFE BROAD BUILDING SCALE CONSTANTS & FORECOURT APRON (x <= -47.2)
  //    54.4m wide x 37.8m tall (W/H = 1.44:1) — towers ~1.69x over Miracle's 22.4m crown!
  // =========================================================================
  const smartCenterZ = -91.6;
  const eastFaceX = -58.2; // 11.0m grand setback from sidewalk (-47.2), flush with Miracle wing!
  const baseH = 8.1; // Tall double-height polished jet-black granite podium aligned with Miracle Lantai 3 base (Photos 1 & 4!)
  const upperFloors = 8;
  const upperFloorH = 3.45; // Matches Miracle's 3.45m story cadence so lowest Smart Building upper floor aligns 1:1 with Miracle Lantai 3!
  const mainTowerTopY = baseH + upperFloors * upperFloorH; // 35.70m (+ sleek canopy -> ~38.1m!)

  // Ground forecourt slab trimmed at z = -66.55 (South IN), z = -116.25 (flush against North OUT ramp South edge!), and x = -58.2 (strictly in front of Smart Building East face!)
  addBox(smartGroup, 11.0, 0.16, 49.7, -52.7, SW_Y - 0.08, -91.4, drivewayMat);

  // Smooth continuous 3D ribbon builder for curved & angled 2-tone retaining walls (ZERO stair-step notches!)
  const buildSmoothSmartWallRibbon = (
    curve: THREE.Curve<THREE.Vector3>,
    segs: number,
    halfThick: number,
    yBotFn: (t: number) => number,
    yTopFn: (t: number) => number,
    uScale: number,
    vScale: number
  ): THREE.BufferGeometry => {
    const pos: number[] = [];
    const uvs: number[] = [];
    const idx: number[] = [];
    const pts = curve.getSpacedPoints(segs);
    const northBot: number[] = [];
    const northTop: number[] = [];
    const southBot: number[] = [];
    const southTop: number[] = [];
    const pushV = (x: number, y: number, z: number, u: number, v: number): number => {
      const id = pos.length / 3;
      pos.push(x, y, z);
      uvs.push(u, v);
      return id;
    };
    const pushQuad = (a: number, b: number, c: number, d: number) => {
      idx.push(a, b, c, a, c, d);
    };
    for (let i = 0; i <= segs; i += 1) {
      const t = i / segs;
      const p = pts[i];
      const pPrev = pts[Math.max(0, i - 1)];
      const pNext = pts[Math.min(segs, i + 1)];
      const tx = pNext.x - pPrev.x;
      const tz = pNext.z - pPrev.z;
      const len = Math.hypot(tx, tz) || 1;
      const nx = -tz / len;
      const nz = tx / len;
      const yb = yBotFn(t);
      const yt = Math.max(yb + 0.01, yTopFn(t));
      northBot.push(p.x + nx * halfThick, yb, p.z + nz * halfThick);
      northTop.push(p.x + nx * halfThick, yt, p.z + nz * halfThick);
      southBot.push(p.x - nx * halfThick, yb, p.z - nz * halfThick);
      southTop.push(p.x - nx * halfThick, yt, p.z - nz * halfThick);
    }
    for (let i = 0; i < segs; i += 1) {
      const t0 = i / segs;
      const t1 = (i + 1) / segs;
      const k0 = i * 3;
      const k1 = (i + 1) * 3;
      const a = pushV(northBot[k0], northBot[k0 + 1], northBot[k0 + 2], t0 * uScale, (northBot[k0 + 1] - SW_Y) / vScale);
      const b = pushV(northBot[k1], northBot[k1 + 1], northBot[k1 + 2], t1 * uScale, (northBot[k1 + 1] - SW_Y) / vScale);
      const c = pushV(northTop[k1], northTop[k1 + 1], northTop[k1 + 2], t1 * uScale, (northTop[k1 + 1] - SW_Y) / vScale);
      const d = pushV(northTop[k0], northTop[k0 + 1], northTop[k0 + 2], t0 * uScale, (northTop[k0 + 1] - SW_Y) / vScale);
      pushQuad(a, b, c, d);
    }
    for (let i = 0; i < segs; i += 1) {
      const t0 = i / segs;
      const t1 = (i + 1) / segs;
      const k0 = i * 3;
      const k1 = (i + 1) * 3;
      const a = pushV(southBot[k0], southBot[k0 + 1], southBot[k0 + 2], t0 * uScale, (southBot[k0 + 1] - SW_Y) / vScale);
      const b = pushV(southTop[k0], southTop[k0 + 1], southTop[k0 + 2], t0 * uScale, (southTop[k0 + 1] - SW_Y) / vScale);
      const c = pushV(southTop[k1], southTop[k1 + 1], southTop[k1 + 2], t1 * uScale, (southTop[k1 + 1] - SW_Y) / vScale);
      const d = pushV(southBot[k1], southBot[k1 + 1], southBot[k1 + 2], t1 * uScale, (southBot[k1 + 1] - SW_Y) / vScale);
      pushQuad(a, b, c, d);
    }
    for (let i = 0; i < segs; i += 1) {
      const t0 = i / segs;
      const t1 = (i + 1) / segs;
      const k0 = i * 3;
      const k1 = (i + 1) * 3;
      const a = pushV(southTop[k0], southTop[k0 + 1], southTop[k0 + 2], t0 * uScale, 0);
      const b = pushV(northTop[k0], northTop[k0 + 1], northTop[k0 + 2], t0 * uScale, 0.25);
      const c = pushV(northTop[k1], northTop[k1 + 1], northTop[k1 + 2], t1 * uScale, 0.25);
      const d = pushV(southTop[k1], southTop[k1 + 1], southTop[k1 + 2], t1 * uScale, 0);
      pushQuad(a, b, c, d);
    }
    {
      const a = pushV(southBot[0], southBot[1], southBot[2], 0, 0);
      const b = pushV(northBot[0], northBot[1], northBot[2], 0.25, 0);
      const c = pushV(northTop[0], northTop[1], northTop[2], 0.25, 1);
      const d = pushV(southTop[0], southTop[1], southTop[2], 0, 1);
      pushQuad(a, b, c, d);
      const k = segs * 3;
      const e = pushV(southBot[k], southBot[k + 1], southBot[k + 2], 0, 0);
      const f = pushV(southTop[k], southTop[k + 1], southTop[k + 2], 0, 1);
      const g = pushV(northTop[k], northTop[k + 1], northTop[k + 2], 0.25, 1);
      const h = pushV(northBot[k], northBot[k + 1], northBot[k + 2], 0.25, 0);
      pushQuad(e, f, g, h);
    }
    const geo = trackGeo(new THREE.BufferGeometry());
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    return geo;
  };

  // Seamless North flare of the widened grooved concrete basement ramp (z = -64.91..-66.55 tapering gently to -66.20 under cantilever, extending through curve to -64.80!)
  const northRampSteps = 26;
  const nrPos: number[] = [];
  const nrNorm: number[] = [];
  const nrUvs: number[] = [];
  const nrCols: number[] = [];
  const nrIdx: number[] = [];
  for (let i = 0; i <= northRampSteps; i += 1) {
    const t = i / northRampSteps;
    const rx = -47.15 - t * 17.65; // Matches Miracle half seamlessly (-47.15..-64.80, ZERO floor seam!)
    const slopeT = Math.min(1, t / 0.72);
    const easeT = slopeT < 0.12 ? (slopeT / 0.12) * 0.06 : 0.06 + ((slopeT - 0.12) / 0.88) * 0.94;
    const ry = SW_Y + 0.015 - easeT * 2.64; // Cleanly 2.5cm above garage floor (-2.65) -> zero floor z-fighting!
    const zIn = -64.92; // Exact edge-to-edge meet with Miracle zNorth (-64.92) -> zero coplanar overlap!
    const zOut = -66.55 + slopeT * 0.35; // -66.55 at street mouth -> -66.20 through wide tunnel throat!
    nrPos.push(rx, ry, zIn, rx, ry, zOut);
    nrNorm.push(0, 0.98, 0, 0, 0.98, 0);
    const shadowT = Math.max(0, Math.min(1, (t - 0.54) / 0.38));
    const shade = 1.0 - shadowT * 0.74;
    nrCols.push(shade, shade, shade * 1.02, shade, shade, shade * 1.02);
    const fanShift = Math.max(0, (t - 0.22) / 0.78) * 0.65;
    nrUvs.push(
      t * 1.85 - fanShift * 0.4,
      (-59.4 - zIn) / 3.4,
      t * 1.85 - fanShift * 0.85,
      (-59.4 - zOut) / 3.4
    );
    if (i < northRampSteps) {
      const b = i * 2;
      // Right-handed +Y upward normals (-Z x -X = +Y): FrontSide visible from above!
      nrIdx.push(b, b + 1, b + 2, b + 1, b + 3, b + 2);
    }
  }
  const northRampGeo = trackGeo(new THREE.BufferGeometry());
  northRampGeo.setAttribute('position', new THREE.Float32BufferAttribute(nrPos, 3));
  northRampGeo.setAttribute('normal', new THREE.Float32BufferAttribute(nrNorm, 3));
  northRampGeo.setAttribute('uv', new THREE.Float32BufferAttribute(nrUvs, 2));
  northRampGeo.setAttribute('color', new THREE.Float32BufferAttribute(nrCols, 3));
  northRampGeo.setIndex(nrIdx);
  northRampGeo.computeVertexNormals();
  const northRampMesh = new THREE.Mesh(northRampGeo, southRampFlareMat);
  northRampMesh.name = 'UnikomSmartSouthBasementRampDeck';
  northRampMesh.receiveShadow = true;
  smartGroup.add(northRampMesh);

  // Seamless Continuation of Miracle's Wide Sweeping Concave Two-Tone Curved Wall turning 90° RIGHT (North) into shadowed basement throat!
  const smartCurveContGroup = new THREE.Group();
  smartCurveContGroup.name = 'UnikomSmartBasementCurveContinuation';
  const contCurve = new THREE.QuadraticBezierCurve3(
    new THREE.Vector3(-65.0, SW_Y, -64.82),
    new THREE.Vector3(-65.7, SW_Y, -66.8),
    new THREE.Vector3(-65.9, SW_Y, -69.2)
  );
  const contLowerMesh = new THREE.Mesh(
    buildSmoothSmartWallRibbon(contCurve, 12, 0.19, () => SW_Y - 2.68, () => SW_Y - 1.25, 2.4, 2.0),
    rampRetainConcreteMat
  );
  contLowerMesh.castShadow = true;
  contLowerMesh.receiveShadow = true;
  const contUpperMesh = new THREE.Mesh(
    buildSmoothSmartWallRibbon(contCurve, 12, 0.2, () => SW_Y - 1.25, () => SW_Y + 0.4, 2.8, 1.4),
    darkStackedStoneMat
  );
  contUpperMesh.castShadow = true;
  contUpperMesh.receiveShadow = true;
  smartCurveContGroup.add(contLowerMesh, contUpperMesh);

  const contPts = contCurve.getSpacedPoints(12);
  for (const idxBox of [3, 8]) {
    const p0 = contPts[idxBox];
    const p1 = contPts[idxBox + 1];
    const mid = new THREE.Vector3().addVectors(p0, p1).multiplyScalar(0.5);
    const yaw = -Math.atan2(p1.z - p0.z, p1.x - p0.x);
    const lightBox = new THREE.Group();
    lightBox.position.set(mid.x, SW_Y - 1.72, mid.z);
    lightBox.rotation.y = yaw;
    addBox(lightBox, 0.15, 0.1, 0.06, 0, 0, -0.2, darkMetalMat);
    smartCurveContGroup.add(lightBox);
  }
  // Curved inner right-hand concrete guide curb turning North around cantilevered corner
  const innerCurb = addBox(
    smartCurveContGroup,
    0.26,
    0.65,
    1.7,
    -59.68,
    SW_Y - 2.35,
    -67.15,
    rampRetainConcreteMat
  );
  innerCurb.rotation.y = -0.09;
  smartGroup.add(smartCurveContGroup);

  // Sturdy matte-white inner concrete corner column + clearly visible Thick Black PVC L-Shaped Drainage Pipe + Bold Cascading White-Flowering Shrub (Image 2!)
  const drainPipeGroup = new THREE.Group();
  drainPipeGroup.name = 'UnikomSmartBasementDrainPipe';
  // Sturdy matte off-white inner concrete corner column flush at right edge of wide 4.62m tunnel throat
  addBox(drainPipeGroup, 0.64, 2.98, 0.64, -59.55, SW_Y - 1.17, -66.35, innerColumnWhiteMat, undefined, true);
  // Thick matte black PVC L-shaped drainage elbow clearly visible hugging the front/inner corner of the white column
  const pipeVert = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.105, 0.105, 1.56, 12)),
    darkMetalMat
  );
  pipeVert.position.set(-59.16, SW_Y - 0.36, -66.15);
  const pipeElbow = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.2, 0.105, 8, 12, Math.PI / 2)),
    darkMetalMat
  );
  pipeElbow.rotation.y = Math.PI / 2;
  pipeElbow.position.set(-59.36, SW_Y - 1.14, -66.15);
  const pipeStub = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.105, 0.105, 0.36, 12)),
    darkMetalMat
  );
  pipeStub.rotation.z = Math.PI / 2;
  pipeStub.position.set(-59.54, SW_Y - 1.34, -66.15);
  drainPipeGroup.add(pipeVert, pipeElbow, pipeStub);

  // Lush overhanging white-blossoming shrub positioned STRICTLY OUTSIDE Smart Building East wall (x >= -58.20) so ZERO leaves clip through granite/glass!
  const overhangRng = createRng(7419);
  const leafGeo = trackGeo(createCrossedBotanicalCardGeometry(0.42));
  const bloomGeo = trackGeo(createCrossedBotanicalCardGeometry(0.22));
  const kambojaBloomMat = trackMat(createBotanicalFoliageMaterial(smartBotanicalLeafTex, 0xfefce8, 0.72));
  void kambojaWhiteMat;
  for (let i = 0; i < 42; i += 1) {
    const bx = -57.92 + overhangRng() * 0.68; // -57.92..-57.24 (always cleanly in front of eastFaceX = -58.20!)
    const by = SW_Y + 0.42 + overhangRng() * 1.95;
    const bz = -64.65 - overhangRng() * 1.55;
    const leaf = new THREE.Mesh(leafGeo, i % 2 === 0 ? bonsaiDeepMat : bonsaiDarkMat);
    const ls = 0.72 + overhangRng() * 0.6;
    leaf.scale.set(ls, ls * 0.9, ls);
    leaf.rotation.y = overhangRng() * Math.PI * 2;
    leaf.position.set(bx, by, bz);
    drainPipeGroup.add(leaf);
    if (i % 4 !== 0) {
      const bloom = new THREE.Mesh(bloomGeo, kambojaBloomMat);
      const bs = 0.78 + overhangRng() * 0.55;
      bloom.scale.set(bs, bs * 0.85, bs);
      bloom.rotation.y = overhangRng() * Math.PI * 2;
      bloom.position.set(
        bx + 0.1 + (overhangRng() - 0.3) * 0.16,
        by + (overhangRng() - 0.5) * 0.18,
        bz + (overhangRng() - 0.4) * 0.18
      );
      drainPipeGroup.add(bloom);
    }
  }
  smartGroup.add(drainPipeGroup);

  // Smooth Continuous Non-Jagged Two-Tone Right-Hand Retaining Wall (lower matte light-grey concrete + upper rough dark-charcoal stacked stone, ZERO stair-steps!)
  const rightWallCurve = new THREE.LineCurve3(
    new THREE.Vector3(-48.6, SW_Y, -66.55),
    new THREE.Vector3(-59.4, SW_Y, -66.2)
  );
  const rightTopY = (t: number): number => SW_Y + 0.04 + t * 0.38;
  const rightSplitY = (t: number): number => {
    const topY = rightTopY(t);
    const smoothT = t * t * (3 - 2 * t);
    const stoneH = 0.08 + smoothT * 1.56;
    return topY - stoneH;
  };
  const rightLowerMesh = new THREE.Mesh(
    buildSmoothSmartWallRibbon(rightWallCurve, 18, 0.17, () => SW_Y - 2.68, rightSplitY, 3.6, 2.0),
    rampRetainConcreteMat
  );
  rightLowerMesh.castShadow = true;
  rightLowerMesh.receiveShadow = true;
  const rightUpperMesh = new THREE.Mesh(
    buildSmoothSmartWallRibbon(rightWallCurve, 18, 0.18, rightSplitY, rightTopY, 4.0, 1.4),
    darkStackedStoneMat
  );
  rightUpperMesh.castShadow = true;
  rightUpperMesh.receiveShadow = true;
  const rightRimMesh = new THREE.Mesh(
    buildSmoothSmartWallRibbon(rightWallCurve, 18, 0.19, rightTopY, (t) => rightTopY(t) + 0.055, 3.6, 0.5),
    pebbleWashApronMat
  );
  smartGroup.add(rightLowerMesh, rightUpperMesh, rightRimMesh);

  // Small circular dark drainage weep holes on smooth lower matte grey concrete right wall
  for (const wt of [0.28, 0.68]) {
    const pt = rightWallCurve.getPoint(wt);
    const rWeep = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.045, 0.045, 0.08, 8)),
      darkMetalMat
    );
    rWeep.rotation.x = Math.PI / 2;
    rWeep.position.set(pt.x, SW_Y - 1.05 - wt * 0.85, pt.z + 0.18);
    smartGroup.add(rWeep);
  }

  // Short vertical matte-grey concrete buttress pier projecting cleanly from the right retaining wall (exact Images 1, 2, 3 detail!)
  const rightButtress = addBox(
    smartGroup,
    0.34,
    1.35,
    0.26,
    -54.2,
    SW_Y - 0.65,
    -66.22,
    rampRetainConcreteMat,
    undefined,
    true
  );
  rightButtress.rotation.y = -0.032;

  // Clean upward-facing (+Y normal) pale-stone sloped wing cheek tucked strictly between South IN retaining wall (-66.55) & South driveway edge (-66.72) — ZERO black triangle!
  const wingGeo = trackGeo(new THREE.BufferGeometry());
  const wingVerts = new Float32Array([
    // Top sloped face (counter-clockwise viewed from +Y -> true +Y upward normal!)
    -47.25, SW_Y + 0.03, -66.55,
    -52.2, SW_Y + 0.14, -66.72,
    -52.2, SW_Y + 0.16, -66.48,
    // Front ramp-facing cheek (+Z outward toward South IN ramp)
    -47.25, SW_Y + 0.03, -66.55,
    -52.2, SW_Y - 0.85, -66.48,
    -52.2, SW_Y + 0.16, -66.48,
  ]);
  wingGeo.setAttribute('position', new THREE.BufferAttribute(wingVerts, 3));
  wingGeo.computeVertexNormals();
  const rightWingApron = new THREE.Mesh(wingGeo, paleCurbMat);
  rightWingApron.receiveShadow = true;
  smartGroup.add(rightWingApron);

  // Single orange-and-white safety traffic cone standing cleanly on the South checkered lobby entry mouth (exact Images 1 & 2!)
  const lobbyCone = new THREE.Group();
  lobbyCone.position.set(-49.5, SW_Y + 0.032, -68.15);
  addBox(lobbyCone, 0.36, 0.04, 0.36, 0, 0.02, 0, darkMetalMat);
  const coneBody = new THREE.Mesh(
    trackGeo(new THREE.ConeGeometry(0.14, 0.62, 12)),
    coneOrangeMat
  );
  coneBody.position.y = 0.35;
  coneBody.castShadow = true;
  const coneStripe = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.072, 0.098, 0.15, 12)),
    crispWhiteTrimMat
  );
  coneStripe.position.y = 0.39;
  lobbyCone.add(coneBody, coneStripe);
  smartGroup.add(lobbyCone);

  // =========================================================================
  // 2B. PHOTO-EXACT 1-CAR-WIDE (3.20m) S-CURVED GRANITE COBBLE LOBBY ACCESS DRIVEWAY
  //     Sweeps smoothly from South street entry -> under cantilevered porte-cochere -> North exit beside Lion!
  // =========================================================================
  const lobbyDrivewayGroup = new THREE.Group();
  lobbyDrivewayGroup.name = 'UnikomSmartLobbyDriveway';
  const lobbyLaneWidth = 3.2; // Exact 1-car-wide drop-off lane (Photos 1, 2, 3!)
  lobbyDrivewayGroup.userData.laneWidthMeters = lobbyLaneWidth;

  const drivewayCurve = new THREE.CatmullRomCurve3(
    [
      new THREE.Vector3(-47.2, SW_Y + 0.032, -68.25),
      new THREE.Vector3(-51.0, SW_Y + 0.032, -68.55),
      new THREE.Vector3(-53.6, SW_Y + 0.032, -70.4),
      new THREE.Vector3(-54.5, SW_Y + 0.032, -74.0),
      new THREE.Vector3(-54.5, SW_Y + 0.032, -79.2),
      new THREE.Vector3(-54.5, SW_Y + 0.032, -91.6),
      new THREE.Vector3(-54.5, SW_Y + 0.032, -104.0),
      new THREE.Vector3(-54.5, SW_Y + 0.032, -108.4),
      new THREE.Vector3(-53.6, SW_Y + 0.032, -112.1),
      new THREE.Vector3(-51.4, SW_Y + 0.032, -114.15),
      new THREE.Vector3(-47.2, SW_Y + 0.032, -114.65),
    ],
    false,
    'catmullrom',
    0.45
  );

  // Build smooth flat curved ribbon mesh + continuous raised pale-granite left/right curbs
  const segCount = 88;
  const curvePts = drivewayCurve.getSpacedPoints(segCount);
  const roadPos: number[] = [];
  const roadNorm: number[] = [];
  const roadUvs: number[] = [];
  const roadIdx: number[] = [];
  const halfLane = lobbyLaneWidth * 0.5;
  let arcDist = 0;

  const rightVecs: THREE.Vector3[] = [];
  for (let i = 0; i <= segCount; i += 1) {
    const p = curvePts[i];
    if (i > 0) arcDist += p.distanceTo(curvePts[i - 1]);
    const pPrev = curvePts[Math.max(0, i - 1)];
    const pNext = curvePts[Math.min(segCount, i + 1)];
    const tang = new THREE.Vector3().subVectors(pNext, pPrev).setY(0).normalize();
    // Perpendicular horizontal right vector
    const right = new THREE.Vector3(-tang.z, 0, tang.x).normalize();
    rightVecs.push(right);

    const pL = p.clone().addScaledVector(right, -halfLane);
    const pR = p.clone().addScaledVector(right, halfLane);
    roadPos.push(pL.x, pL.y, pL.z, pR.x, pR.y, pR.z);
    roadNorm.push(0, 1, 0, 0, 1, 0);
    const vCoord = arcDist / 3.2;
    roadUvs.push(0, vCoord, 1, vCoord);

    if (i < segCount) {
      const base = i * 2;
      roadIdx.push(base, base + 1, base + 2, base + 1, base + 3, base + 2);
    }
  }
  const roadGeo = trackGeo(new THREE.BufferGeometry());
  roadGeo.setAttribute('position', new THREE.Float32BufferAttribute(roadPos, 3));
  roadGeo.setAttribute('normal', new THREE.Float32BufferAttribute(roadNorm, 3));
  roadGeo.setAttribute('uv', new THREE.Float32BufferAttribute(roadUvs, 2));
  roadGeo.setIndex(roadIdx);
  const roadMesh = new THREE.Mesh(roadGeo, lobbyDrivewayMat);
  roadMesh.name = 'UnikomSmartLobbyDrivewaySurface';
  roadMesh.receiveShadow = true;
  lobbyDrivewayGroup.add(roadMesh);

  // Continuous sleek pale-granite curved curbs hugging BOTH sides of the 1-car-wide checkered driveway (Images 1, 2, 4, 5!)
  const curbW = 0.16;
  const curbH = 0.075;
  for (const side of [-1, 1] as const) {
    const cPos: number[] = [];
    const cIdx: number[] = [];
    for (let i = 0; i <= segCount; i += 1) {
      const p = curvePts[i];
      const r = rightVecs[i];
      const innerOff = side * halfLane;
      const outerOff = side * (halfLane + curbW);
      const pIn = p.clone().addScaledVector(r, innerOff);
      const pOut = p.clone().addScaledVector(r, outerOff);
      // 4 vertices per cross section: inner-bot, inner-top, outer-top, outer-bot
      cPos.push(
        pIn.x,
        SW_Y,
        pIn.z,
        pIn.x,
        SW_Y + curbH,
        pIn.z,
        pOut.x,
        SW_Y + curbH,
        pOut.z,
        pOut.x,
        SW_Y,
        pOut.z
      );
      if (i < segCount) {
        const a = i * 4;
        const b = (i + 1) * 4;
        // Inner vertical face, top flat face, outer vertical face
        if (side === 1) {
          cIdx.push(a + 0, a + 1, b + 0, a + 1, b + 1, b + 0);
          cIdx.push(a + 1, a + 2, b + 1, a + 2, b + 2, b + 1);
          cIdx.push(a + 2, a + 3, b + 2, a + 3, b + 3, b + 2);
        } else {
          cIdx.push(a + 0, b + 0, a + 1, a + 1, b + 0, b + 1);
          cIdx.push(a + 1, b + 1, a + 2, a + 2, b + 1, b + 2);
          cIdx.push(a + 2, b + 2, a + 3, a + 3, b + 2, b + 3);
        }
      }
    }
    const cGeo = trackGeo(new THREE.BufferGeometry());
    cGeo.setAttribute('position', new THREE.Float32BufferAttribute(cPos, 3));
    cGeo.setIndex(cIdx);
    cGeo.computeVertexNormals();
    const curbMesh = new THREE.Mesh(cGeo, paleCurbMat);
    curbMesh.castShadow = true;
    curbMesh.receiveShadow = true;
    lobbyDrivewayGroup.add(curbMesh);
  }

  // Crisp pale-stone threshold lip bands where the checkered South entry & North exit meet the grooved ramp aprons (Images 1, 2, 4, 5!)
  addBox(lobbyDrivewayGroup, 0.24, 0.05, 3.4, -47.25, SW_Y + 0.025, -68.25, paleCurbMat);
  addBox(lobbyDrivewayGroup, 0.24, 0.05, 3.4, -47.25, SW_Y + 0.025, -114.65, paleCurbMat);

  // 4 Inset Circular Pale-Stone 8-Petal Floral Compass Medallions along the curved driveway centerline (Images 1, 2, 4, 5!)
  const medallionGeo = trackGeo(new THREE.CircleGeometry(0.88, 24));
  for (const [mx, mz] of [
    [-51.4, -68.7],
    [-54.35, -73.6],
    [-54.35, -109.8],
    [-51.4, -114.0],
  ] as const) {
    const med = new THREE.Mesh(medallionGeo, lobbyMedallionMat);
    med.rotation.x = -Math.PI / 2;
    med.position.set(mx, SW_Y + 0.044, mz);
    med.receiveShadow = true;
    lobbyDrivewayGroup.add(med);
  }

  // Raised dark-granite pedestrian lobby entry porch under porte-cochere between driveway West curb (-56.1) and glass doors (-58.2)
  addBox(lobbyDrivewayGroup, 2.05, 0.14, 26.8, -57.15, SW_Y + 0.07, -91.6, rockMoundMat);
  addBox(lobbyDrivewayGroup, 0.16, 0.15, 26.8, -56.18, SW_Y + 0.075, -91.6, paleCurbMat);
  smartGroup.add(lobbyDrivewayGroup);

  // =========================================================================
  // 2C. FULL 3D UNDERGROUND BASEMENT PARKING GARAGE (`UnikomSmartBasementGarage`)
  //     Directly underneath Smart Building's South wing (x = -60.0..-75.5, z = -64.4..-76.2, floor at SW_Y - 2.65m!)
  //     Connected seamlessly to Miracle's wide descending vehicle ramp (z = -62.08..-64.85)!
  // =========================================================================
  const basementGarageGroup = new THREE.Group();
  basementGarageGroup.name = 'UnikomSmartBasementGarage';
  const bmFloorY = SW_Y - 2.65;
  const bmCeilY = SW_Y + 0.36;
  const bmWallMidY = (bmFloorY + bmCeilY) * 0.5;
  const bmWallH = bmCeilY - bmFloorY;

  // Poured dark-concrete basement garage floor slab & dim structural ceiling
  addBox(basementGarageGroup, 15.6, 0.16, 12.0, -67.7, bmFloorY - 0.08, -70.4, basementConcreteMat);
  addBox(basementGarageGroup, 15.6, 0.22, 12.0, -67.7, bmCeilY + 0.11, -70.4, basementCeilingMat);
  // Concrete perimeter walls (East wall x = -60.0 from z = -66.45..-76.3 so z = -64.4..-66.45 stays OPEN for the widened 4.62m ramp portal!)
  addBox(basementGarageGroup, 0.28, bmWallH, 9.85, -60.0, bmWallMidY, -71.375, basementWallMat);
  addBox(basementGarageGroup, 0.28, bmWallH, 12.2, -75.5, bmWallMidY, -70.4, basementWallMat);
  addBox(basementGarageGroup, 15.8, bmWallH, 0.28, -67.7, bmWallMidY, -76.3, basementWallMat);

  // Structural concrete drop beams & 6 columns with yellow-and-black diagonal hazard corner guards
  for (const bx of [-63.2, -68.0, -72.8]) {
    addBox(basementGarageGroup, 0.42, 0.34, 11.8, bx, bmCeilY - 0.15, -70.4, basementWallMat);
  }
  for (const [cx, cz] of [
    [-60.5, -68.4],
    [-64.8, -68.4],
    [-69.6, -68.4],
    [-64.8, -71.6],
    [-69.6, -71.6],
    [-64.8, -75.6],
  ] as const) {
    addBox(basementGarageGroup, 0.52, bmWallH, 0.52, cx, bmWallMidY, cz, basementWallMat);
    addBox(basementGarageGroup, 0.56, 1.05, 0.56, cx, bmFloorY + 0.62, cz, basementHazardMat);
  }

  // Painted white car parking bay stripes (6 full-size stalls along West wall + 2 along North wall) & yellow directional entry arrows!
  for (const pz of [-68.2, -70.6, -73.0, -75.4]) {
    addBox(basementGarageGroup, 5.1, 0.014, 0.1, -72.6, bmFloorY + 0.01, pz, basementPaintLineMat);
  }
  addBox(basementGarageGroup, 0.1, 0.014, 7.6, -70.05, bmFloorY + 0.01, -71.8, basementPaintLineMat);
  // Yellow painted driving lane center dashes (recessed around the right-hand curve!)
  for (const az of [-68.4, -70.8, -73.2, -75.2]) {
    addBox(basementGarageGroup, 0.12, 0.014, 1.4, -65.2, bmFloorY + 0.01, az, basementYellowLineMat);
  }
  addBox(basementGarageGroup, 0.18, 0.014, 1.8, -62.8, bmFloorY + 0.01, -68.6, basementYellowLineMat);

  // Automatic yellow-black parking barrier boom gate & compact ticket dispenser kiosk positioned past the 90° right turn (hidden from street view!)
  addBox(basementGarageGroup, 0.34, 1.12, 0.38, -61.3, bmFloorY + 0.56, -68.5, unikomBlueMat);
  addBox(basementGarageGroup, 0.06, 0.32, 0.24, -61.49, bmFloorY + 0.88, -68.5, basementLampMat);
  const boomArm = addBox(basementGarageGroup, 2.35, 0.08, 0.08, -62.55, bmFloorY + 1.72, -68.5, basementHazardMat);
  boomArm.rotation.z = 0.68;

  // Illuminated interior basement sign ("PARKIR BASEMENT UNIKOM • MAKS 10 KM/JAM") mounted on North wall
  const bmSignTex = trackTex(
    createSmallSignTexture('#0f172a', '#facc15', 'PARKIR BASEMENT UNIKOM', 'MAKS 10 KM/JAM • TINGGI MAKS 2.2M', '#facc15', '#e2e8f0')
  );
  const bmSignMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: bmSignTex ?? undefined,
      emissive: 0x334155,
      emissiveIntensity: 0.4,
      roughness: 0.4,
    })
  );
  addBox(basementGarageGroup, 3.2, 0.82, 0.08, -67.5, bmFloorY + 2.35, -76.08, darkMetalMat);
  const bmSignFace = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(3.08, 0.72)), bmSignMat);
  bmSignFace.position.set(-67.5, bmFloorY + 2.35, -76.02);
  basementGarageGroup.add(bmSignFace);

  // Dim underground lighting: 6 cool-white glowing fluorescent ceiling strips + 1 subtle PointLight recessed past the right turn!
  for (const [lx, lz] of [
    [-62.6, -69.2],
    [-67.6, -69.2],
    [-72.4, -69.2],
    [-62.6, -73.6],
    [-67.6, -73.6],
    [-72.4, -73.6],
  ] as const) {
    addBox(basementGarageGroup, 1.6, 0.06, 0.22, lx, bmCeilY - 0.06, lz, basementLampMat);
  }
  const bmLight = new THREE.PointLight(0xdbeafe, 1.5, 16, 2);
  bmLight.position.set(-67.2, bmCeilY - 0.35, -71.2);
  basementGarageGroup.add(bmLight);

  // 2 neatly parked basement cars tucked inside deep West stalls (leaving wide 4.8m maneuvering aisle completely clear!)
  const addBasementParkedCar = (cx: number, cz: number, colorHex: number) => {
    const car = new THREE.Group();
    car.position.set(cx, bmFloorY, cz);
    const bodyMat = trackMat(
      new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.34, metalness: 0.38 })
    );
    addBox(car, 4.15, 0.62, 1.72, 0, 0.56, 0, bodyMat);
    addBox(car, 2.05, 0.52, 1.5, -0.15, 1.1, 0, bodyMat);
    addBox(car, 1.85, 0.42, 1.54, -0.15, 1.1, 0, sideTowerGlassMat);
    for (const wx of [-1.25, 1.25]) {
      for (const wz of [-0.82, 0.82]) {
        const wheel = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.31, 0.31, 0.22, 10)), darkMetalMat);
        wheel.rotation.x = Math.PI / 2;
        wheel.position.set(wx, 0.31, wz);
        car.add(wheel);
      }
    }
    basementGarageGroup.add(car);
  };
  addBasementParkedCar(-72.4, -66.5, 0xcbd5e1);
  addBasementParkedCar(-72.4, -71.7, 0x1e293b);

  smartGroup.add(basementGarageGroup);

  // =========================================================================
  // 3. POLISHED JET-BLACK GRANITE GROUND PODIUM (54.4m continuous & level: z = -64.4 .. -118.8, y = SW_Y + 0.44 .. SW_Y + 8.10!)
  //    BOTH South corner (z = -64.4..-66.45, IN ramp) AND North corner (z = -115.6..-118.8, OUT ramp)
  //    cantilever symmetrically at SW_Y + 0.44m over the underground descending basement ramps (ZERO step-up notch!)
  // =========================================================================
  const podiumUpperH = baseH - 0.44;
  addBox(
    smartGroup,
    22.0,
    podiumUpperH,
    54.4,
    eastFaceX - 11.0,
    SW_Y + 0.44 + podiumUpperH * 0.5,
    smartCenterZ,
    blackGraniteMat,
    'UnikomSmartBuildingGraniteBase',
    true
  );
  // Ground-level black-granite skirt along z = -66.45..-115.6 (leaves both South IN & North OUT ramp portals cleanly cantilevered open!)
  addBox(smartGroup, 22.0, 0.46, 49.15, eastFaceX - 11.0, SW_Y + 0.21, -91.025, blackGraniteMat, undefined, true);
  // Crisp matte white concrete underside soffit covering the widened cantilevered South corner (strictly z = -64.47..-66.43, zero overlap with Miracle ceiling!)
  addBox(smartGroup, 3.8, 0.14, 1.96, -59.9, SW_Y + 0.42, -65.45, crispWhiteTrimMat);
  // Level crisp matte white underside soffit & sleek projecting transfer beam stub under North corner (beam bottom SW_Y + 0.21 -> 2.835m clearance above basement floor!)
  addBox(smartGroup, 8.2, 0.14, 3.22, eastFaceX - 3.95, SW_Y + 0.42, -117.2, crispWhiteTrimMat, undefined, true);
  addBox(smartGroup, 0.42, 0.14, 3.22, -58.55, SW_Y + 0.28, -117.2, crispWhiteTrimMat);
  // Crisp white horizontal belt-course separating black granite podium from 8 upper stories
  addBox(smartGroup, 22.5, 0.54, 54.8, eastFaceX - 10.8, SW_Y + baseH + 0.27, smartCenterZ, crispWhiteTrimMat);

  // 3 Tall narrow full-height sea-green glass slits under EACH white side tower (level & symmetric South + North!)
  for (const wz of [-65.6, -67.3, -69.0, -114.2, -115.9, -117.6]) {
    addBox(smartGroup, 0.22, 6.85, 1.15, eastFaceX + 0.04, SW_Y + 3.85, wz, emeraldLobbyGlassMat);
    addBox(smartGroup, 0.25, 0.09, 1.19, eastFaceX + 0.06, SW_Y + 4.85, wz, darkMetalMat);
  }
  // 2 Full-height sea-green glass slits wrapping onto the North-facing granite return wall facing the Eagle cliff (z = -118.84)
  for (const nx of [-59.2, -60.6]) {
    addBox(smartGroup, 0.88, 6.8, 0.14, nx, SW_Y + 3.92, -118.84, emeraldLobbyGlassMat);
    addBox(smartGroup, 0.92, 0.08, 0.17, nx, SW_Y + 4.85, -118.85, darkMetalMat);
  }
  // Photo 5 & 6 exact South-facing black-granite return wall (z = -64.40) facing PIQIE & Ramp #2:
  // 3 tall sea-green glass slits projecting 2.0m forward past recessed PIQIE (scaled cleanly to 8.1m granite podium!)
  for (const sx of [-58.95, -60.2, -61.45]) {
    addBox(smartGroup, 0.92, 6.8, 0.18, sx, SW_Y + 3.92, -64.36, emeraldLobbyGlassMat);
    addBox(smartGroup, 0.96, 0.08, 0.21, sx, SW_Y + 4.85, -64.35, darkMetalMat);
  }
  // 3 Wide double-height sea-green glass bays under EACH broad flat glass wing
  for (const wz of [-72.6, -76.6, -80.6, -102.6, -106.6, -110.6]) {
    addBox(smartGroup, 0.22, 6.55, 2.95, eastFaceX + 0.04, SW_Y + 3.7, wz, emeraldLobbyGlassMat);
    addBox(smartGroup, 0.25, 0.09, 3.0, eastFaceX + 0.06, SW_Y + 4.65, wz, darkMetalMat);
  }

  // Wide recessed main lobby glazing + warm illuminated reception backdrop + silver automatic sliding doors
  addBox(smartGroup, 0.28, 6.65, 14.8, eastFaceX + 0.04, SW_Y + 3.325, smartCenterZ, darkLobbyInteriorMat);
  addBox(smartGroup, 0.24, 6.45, 14.4, eastFaceX + 0.08, SW_Y + 3.25, smartCenterZ, emeraldLobbyGlassMat);
  // Warm glowing reception ceiling panels visible behind glass doors
  addBox(smartGroup, 0.18, 0.34, 11.8, eastFaceX + 0.14, SW_Y + 6.1, smartCenterZ, lobbyWarmGlowMat);
  // Silver aluminum automatic double sliding glass entrance doors (h = 2.65m, w = 5.8m)
  addBox(smartGroup, 0.16, 2.78, 5.8, eastFaceX + 0.16, SW_Y + 1.39, smartCenterZ, silverAluMat);
  addBox(smartGroup, 0.2, 2.6, 5.45, eastFaceX + 0.18, SW_Y + 1.32, smartCenterZ, darkLobbyInteriorMat);
  addBox(smartGroup, 0.22, 2.6, 0.08, eastFaceX + 0.2, SW_Y + 1.32, smartCenterZ, silverAluMat);
  for (const dz of [-1.36, 1.36]) {
    addBox(smartGroup, 0.22, 2.6, 0.07, eastFaceX + 0.2, SW_Y + 1.32, smartCenterZ + dz, silverAluMat);
  }
  addBox(smartGroup, 0.22, 0.1, 14.4, eastFaceX + 0.18, SW_Y + 2.78, smartCenterZ, silverAluMat);

  // =========================================================================
  // 4. GRAND WIDE SLEEK CANTILEVERED BOWED PORTE-COCHERE (25.8m wide!)
  // =========================================================================
  const porteGroup = new THREE.Group();
  porteGroup.name = 'UnikomSmartPorteCochere';

  const porteSpanZ = 25.8;
  const porteHalfZ = porteSpanZ * 0.5;
  const porteShape = new THREE.Shape();
  // Cantilevers smoothly 5.8m at edges to 7.6m at gently bowed center!
  porteShape.moveTo(-porteHalfZ, 0);
  porteShape.lineTo(-porteHalfZ, 5.8);
  porteShape.quadraticCurveTo(0, 9.4, porteHalfZ, 5.8);
  porteShape.lineTo(porteHalfZ, 0);
  porteShape.closePath();

  const porteSlabGeo = trackGeo(
    new THREE.ExtrudeGeometry(porteShape, {
      depth: 0.94,
      bevelEnabled: true,
      bevelThickness: 0.04,
      bevelSize: 0.04,
      bevelSegments: 2,
    })
  );
  porteSlabGeo.rotateX(-Math.PI / 2);
  porteSlabGeo.rotateY(-Math.PI / 2);
  const porteSlab = new THREE.Mesh(porteSlabGeo, porteFasciaMat);
  porteSlab.position.set(eastFaceX - 0.05, SW_Y + 6.53, smartCenterZ);
  porteSlab.castShadow = true;
  porteSlab.receiveShadow = true;
  porteGroup.add(porteSlab);

  // Crisp stepped upper coping & lower cornice lip tracing the cantilevered bow (aligned just beneath white belt-course SW_Y + 8.10!)
  const porteLipGeo = trackGeo(
    new THREE.ExtrudeGeometry(porteShape, {
      depth: 0.14,
      bevelEnabled: true,
      bevelThickness: 0.025,
      bevelSize: 0.1,
      bevelSegments: 2,
    })
  );
  porteLipGeo.rotateX(-Math.PI / 2);
  porteLipGeo.rotateY(-Math.PI / 2);
  const porteTopLip = new THREE.Mesh(porteLipGeo, crispWhiteTrimMat);
  porteTopLip.position.set(eastFaceX - 0.05, SW_Y + 7.49, smartCenterZ);
  const porteBotLip = new THREE.Mesh(porteLipGeo, warmStoneMat);
  porteBotLip.position.set(eastFaceX - 0.05, SW_Y + 6.41, smartCenterZ);
  porteGroup.add(porteTopLip, porteBotLip);

  // Bright backlit high-density Coffered Waffle-Grid Ceiling underside (cleanly below porteBotLip bevel so soffit is visible!)
  const cofferGeo = trackGeo(new THREE.ShapeGeometry(porteShape, 28));
  const cUv = cofferGeo.attributes.uv;
  for (let i = 0; i < cUv.count; i += 1) {
    cUv.setXY(i, (cUv.getX(i) + porteHalfZ) / porteSpanZ, cUv.getY(i) / 7.6);
  }
  cofferGeo.rotateX(Math.PI / 2);
  cofferGeo.rotateY(Math.PI / 2);
  const cofferCeiling = new THREE.Mesh(cofferGeo, cofferedSoffitMat);
  cofferCeiling.position.set(eastFaceX - 0.05, SW_Y + 6.375, smartCenterZ);
  porteGroup.add(cofferCeiling);
  smartGroup.add(porteGroup);

  // =========================================================================
  // 5. LEFT & RIGHT 8-STORY SQUAT CLASSICAL WHITE FRAMING TOWERS (3.55m/story!)
  // =========================================================================
  const eyebrowFrontGeo = trackGeo(createArchedEyebrowGeometry(4.65, 0.82, 0.4, 0.2));
  eyebrowFrontGeo.rotateY(Math.PI / 2);

  const eyebrowSideGeo = trackGeo(createArchedEyebrowGeometry(3.35, 0.54, 0.34, 0.18));

  const buildClassicalSideTower = (towerCenterZ: number, isSouthSide: boolean) => {
    const towerGroup = new THREE.Group();
    towerGroup.name = isSouthSide ? 'UnikomSmartSouthTower' : 'UnikomSmartNorthTower';

    const towerW = 19.2;
    const towerD = 5.8;
    const towerH = upperFloors * upperFloorH;
    const towerX = eastFaceX - towerW * 0.5; // -67.8 -> east face = -58.2!

    addBox(
      towerGroup,
      towerW,
      towerH,
      towerD,
      towerX,
      SW_Y + baseH + towerH * 0.5,
      towerCenterZ,
      whiteStuccoMat,
      undefined,
      true
    );
    // Triple-stepped classical white crown cornice entablature
    addBox(towerGroup, towerW + 0.36, 0.26, towerD + 0.36, towerX, SW_Y + mainTowerTopY + 0.13, towerCenterZ, warmStoneMat);
    addBox(towerGroup, towerW + 0.62, 0.32, towerD + 0.6, towerX, SW_Y + mainTowerTopY + 0.42, towerCenterZ, crispWhiteTrimMat);
    addBox(towerGroup, towerW + 0.84, 0.28, towerD + 0.72, towerX, SW_Y + mainTowerTopY + 0.72, towerCenterZ, crispWhiteTrimMat);

    // Outer corner vertical classical frame ribs
    for (const cz of [towerCenterZ - 2.66, towerCenterZ + 2.66]) {
      addBox(towerGroup, 0.3, towerH, 0.44, eastFaceX + 0.1, SW_Y + baseH + towerH * 0.5, cz, crispWhiteTrimMat);
    }

    for (let f = 0; f < upperFloors; f += 1) {
      const fy = SW_Y + baseH + f * upperFloorH;
      // Squat horizontal 2-pane pale sky-green glass window (wider than tall like Real-Life Image 1!)
      addBox(towerGroup, 0.18, 1.75, 2.95, eastFaceX + 0.05, fy + 1.55, towerCenterZ, sideTowerGlassMat);
      addBox(towerGroup, 0.22, 1.78, 0.08, eastFaceX + 0.08, fy + 1.55, towerCenterZ, crispWhiteTrimMat);
      addBox(towerGroup, 0.22, 0.07, 2.98, eastFaceX + 0.08, fy + 2.42, towerCenterZ, silverAluMat);
      addBox(towerGroup, 0.22, 0.07, 2.98, eastFaceX + 0.08, fy + 0.68, towerCenterZ, silverAluMat);

      // Double-stepped paired warm-beige fluted pilasters with capitals & bases
      for (const side of [-1, 1] as const) {
        const innerZ = towerCenterZ + side * 1.72;
        const outerZ = towerCenterZ + side * 2.18;
        addBox(towerGroup, 0.46, 1.98, 0.36, eastFaceX + 0.2, fy + 1.58, innerZ, beigePilasterMat, undefined, true);
        addBox(towerGroup, 0.34, 2.06, 0.34, eastFaceX + 0.14, fy + 1.58, outerZ, crispWhiteTrimMat);
        addBox(towerGroup, 0.54, 0.16, 0.52, eastFaceX + 0.22, fy + 2.58, innerZ, crispWhiteTrimMat);
        addBox(towerGroup, 0.52, 0.16, 0.5, eastFaceX + 0.21, fy + 0.58, innerZ, warmStoneMat);
      }

      // Bold projecting curved white baroque eyebrow hood + underside shadow molding!
      const eyebrow = new THREE.Mesh(eyebrowFrontGeo, crispWhiteTrimMat);
      eyebrow.position.set(eastFaceX + 0.4, fy + 2.6, towerCenterZ);
      eyebrow.castShadow = true;
      eyebrow.receiveShadow = true;
      towerGroup.add(eyebrow);
      addBox(towerGroup, 0.56, 0.08, 4.05, eastFaceX + 0.28, fy + 2.56, towerCenterZ, warmStoneMat);

      // Crisp projecting molded sill ledge
      addBox(towerGroup, 0.52, 0.16, 4.65, eastFaceX + 0.24, fy + 0.5, towerCenterZ, warmStoneMat);

      // Side-facing windows on South (+Z facing Miracle) or North (-Z facing exit driveway) return wall
      const sideFaceZ = isSouthSide ? towerCenterZ + towerD * 0.5 : towerCenterZ - towerD * 0.5;
      const sideSign = isSouthSide ? 1 : -1;
      for (const sx of [-61.4, -67.0, -72.4]) {
        addBox(towerGroup, 2.5, 1.68, 0.18, sx, fy + 1.55, sideFaceZ + sideSign * 0.05, sideTowerGlassMat);
        addBox(towerGroup, 0.08, 1.72, 0.22, sx, fy + 1.55, sideFaceZ + sideSign * 0.07, crispWhiteTrimMat);
        if (sx > -63.0) {
          for (const px of [sx - 1.52, sx + 1.52]) {
            addBox(towerGroup, 0.36, 1.94, 0.34, px, fy + 1.58, sideFaceZ + sideSign * 0.14, beigePilasterMat);
          }
          const sideEyebrow = new THREE.Mesh(eyebrowSideGeo, crispWhiteTrimMat);
          sideEyebrow.position.set(sx, fy + 2.56, sideFaceZ + sideSign * 0.24);
          towerGroup.add(sideEyebrow);
        } else {
          addBox(towerGroup, 3.0, 0.18, 0.3, sx, fy + 2.54, sideFaceZ + sideSign * 0.14, crispWhiteTrimMat);
        }
        addBox(towerGroup, 3.0, 0.14, 0.28, sx, fy + 0.52, sideFaceZ + sideSign * 0.12, warmStoneMat);
      }
    }

    // Cantilevered 2-story white glass sky-box bay on South upper corner (Floors 7-8 above Miracle roof!)
    if (isSouthSide) {
      const skybox = new THREE.Group();
      skybox.name = 'UnikomSmartSouthCantileverSkybox';
      const sbY = SW_Y + baseH + 6.0 * upperFloorH + 3.0;
      addBox(skybox, 5.4, 6.0, 3.0, -74.6, sbY, towerCenterZ + towerD * 0.5 + 1.45, whiteStuccoMat, undefined, true);
      addBox(skybox, 4.6, 0.8, 2.4, -74.6, sbY - 3.25, towerCenterZ + towerD * 0.5 + 0.9, warmStoneMat);
      for (const dy of [-1.35, 1.4]) {
        addBox(skybox, 4.4, 1.85, 0.18, -74.6, sbY + dy, towerCenterZ + towerD * 0.5 + 2.98, sideTowerGlassMat);
        addBox(skybox, 0.18, 1.85, 2.2, -71.86, sbY + dy, towerCenterZ + towerD * 0.5 + 1.45, sideTowerGlassMat);
      }
      towerGroup.add(skybox);
    }

    smartGroup.add(towerGroup);
  };

  buildClassicalSideTower(-67.3, true);
  buildClassicalSideTower(-115.9, false);

  // =========================================================================
  // 6. BROAD 13.6m MIRROR GLASS WINGS, GENTLE SEAMLESS BOWED DRUM (bow 1.65m)
  //    & LOW SLEEK 3-TIER AQUA-TEAL ROOFTOP GLASS CANOPY (37.0m total height!)
  // =========================================================================
  const curtainH = upperFloors * upperFloorH;
  const curtainMidY = SW_Y + baseH + curtainH * 0.5;

  // Inner structural volume behind glazing (preserves UnikomSmartBuildingTowerCore!)
  addBox(
    smartGroup,
    17.4,
    curtainH,
    43.2,
    -68.6,
    curtainMidY,
    smartCenterZ,
    darkRevealGlassMat,
    'UnikomSmartBuildingTowerCore',
    true
  );

  // Broad Left & Right flat recessed reflective mirror glass wings (13.6m wide each, 11 crisp glass columns!)
  const flatWingGeo = trackGeo(new THREE.PlaneGeometry(13.6, curtainH));
  const southGlassWing = new THREE.Mesh(flatWingGeo, wingCurtainWallMat);
  southGlassWing.position.set(-59.55, curtainMidY, -77.0);
  southGlassWing.rotation.y = Math.PI / 2;
  const northGlassWing = new THREE.Mesh(flatWingGeo, wingCurtainWallMat);
  northGlassWing.position.set(-59.55, curtainMidY, -106.2);
  northGlassWing.rotation.y = Math.PI / 2;
  smartGroup.add(southGlassWing, northGlassWing);

  // Crisp white top parapet fascia beam over both broad flat glass wings
  addBox(smartGroup, 1.4, 0.72, 13.7, -59.85, SW_Y + mainTowerTopY + 0.36, -77.0, crispWhiteTrimMat);
  addBox(smartGroup, 1.4, 0.72, 13.7, -59.85, SW_Y + mainTowerTopY + 0.36, -106.2, crispWhiteTrimMat);

  // Ultra-slim architectural expansion seams tucked cleanly behind glass edges (NO thick black bars!)
  for (const rz of [-83.8, -99.4]) {
    addBox(smartGroup, 0.32, curtainH, 0.18, -59.65, curtainMidY, rz, darkRevealGlassMat);
  }

  // BROAD GENTLY-BOWED 32-SEGMENT CENTRAL CURTAIN-WALL DRUM (z = -83.8 .. -99.4, subtle 1.65m bow!)
  const drumBaseX = -59.55;
  const drumBowX = 1.65;
  const drumSpanZ = 15.6;
  const smoothDrumGeo = trackGeo(
    createSmoothBowedGlassGeometry(
      drumBaseX,
      drumBowX,
      smartCenterZ,
      drumSpanZ,
      SW_Y + baseH,
      SW_Y + mainTowerTopY,
      32
    )
  );
  const smoothDrumMesh = new THREE.Mesh(smoothDrumGeo, drumCurtainWallMat);
  smoothDrumMesh.name = 'UnikomSmartSmoothBowedCurtainWall';
  smartGroup.add(smoothDrumMesh);

  // Smooth curved white parapet crown beam tracing the gently bowed drum top
  const drumTopCrownGeo = trackGeo(
    createSmoothBowedGlassGeometry(
      drumBaseX - 0.04,
      drumBowX + 0.06,
      smartCenterZ,
      drumSpanZ + 0.16,
      SW_Y + mainTowerTopY,
      SW_Y + mainTowerTopY + 0.78,
      32
    )
  );
  const drumTopCrown = new THREE.Mesh(drumTopCrownGeo, crispWhiteTrimMat);
  smartGroup.add(drumTopCrown);

  // LOW SLEEK HOVERING 3-TIER AQUA-TEAL ROOFTOP GLASS CANOPY (peaks cleanly at SW_Y + 37.0m!)
  const roofCanopyGroup = new THREE.Group();
  roofCanopyGroup.name = 'UnikomSmartRooftopGlassCanopy';

  const canopySegs = 16;
  const canopyStartZ = smartCenterZ - drumSpanZ * 0.5;
  for (let i = 0; i < canopySegs; i += 1) {
    const t0 = i / canopySegs;
    const t1 = (i + 1) / canopySegs;
    const tm = (t0 + t1) * 0.5;
    const segZ = canopyStartZ + tm * drumSpanZ;
    const segLen = drumSpanZ / canopySegs + 0.04;
    const frontX = drumBaseX + Math.sin(tm * Math.PI) * (drumBowX + 0.45);
    const backX = -64.4;
    const spanX = Math.abs(frontX - backX);
    const midX = (frontX + backX) * 0.5;
    const archY = SW_Y + mainTowerTopY + 1.85 + Math.sin(tm * Math.PI) * 0.55; // peaks at +37.0m!

    addBox(roofCanopyGroup, spanX, 0.09, segLen, midX, archY, segZ, rooftopTealGlassMat);
    addBox(roofCanopyGroup, spanX + 0.25, 0.14, 0.12, midX, archY - 0.09, segZ - segLen * 0.48, crispWhiteTrimMat);
    addBox(roofCanopyGroup, 0.14, 0.14, segLen + 0.05, frontX, archY - 0.07, segZ, crispWhiteTrimMat);
    addBox(roofCanopyGroup, 0.12, 0.12, segLen + 0.05, midX, archY - 0.08, segZ, silverAluMat);

    if (i % 2 === 0) {
      const colH = archY - (SW_Y + mainTowerTopY + 0.72);
      const col = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.09, 0.1, colH, 8)),
        crispWhiteTrimMat
      );
      col.position.set(frontX - 0.45, SW_Y + mainTowerTopY + 0.72 + colH * 0.5, segZ);
      roofCanopyGroup.add(col);
    }
  }
  // Wide sleek flanking flat translucent aqua-teal glass skylight wings (9.2m each, low profile!)
  for (const wz of [-75.4, -107.8]) {
    addBox(roofCanopyGroup, 5.4, 0.09, 9.2, -62.0, SW_Y + mainTowerTopY + 1.68, wz, rooftopTealGlassMat);
    for (const rz of [-4.2, -2.1, 0, 2.1, 4.2]) {
      addBox(roofCanopyGroup, 5.6, 0.13, 0.1, -62.0, SW_Y + mainTowerTopY + 1.6, wz + rz, crispWhiteTrimMat);
    }
    for (const px of [-59.5, -62.0, -64.5]) {
      addBox(roofCanopyGroup, 0.12, 0.12, 9.2, px, SW_Y + mainTowerTopY + 1.58, wz, silverAluMat);
    }
    for (const cz of [-3.6, 0, 3.6]) {
      const wCol = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.085, 0.095, 1.05, 8)),
        crispWhiteTrimMat
      );
      wCol.position.set(-59.8, SW_Y + mainTowerTopY + 1.12, wz + cz);
      roofCanopyGroup.add(wCol);
    }
  }
  smartGroup.add(roofCanopyGroup);

  // =========================================================================
  // 7. CONTINUOUS CURVED FRONT LAWN ISLAND, MULTI-BRANCH CLOUD BONSAIS, KAMBOJA,
  //    BOUGAINVILLEA, 3 DRAGON URNS, 11 FLOWER BOARDS, CHAIN FENCE & TWIN FLAGPOLES!
  //    (ALL strictly x <= -47.2!)
  // =========================================================================
  const gardenGroup = new THREE.Group();
  gardenGroup.name = 'UnikomSmartFrontGarden';

  // Helper: Organic multi-branch gnarled cloud-pruned Bandung bonsai topiary (2.6..3.8m tall!)
  // Uses alpha-cutout 3-plane crossed botanical leaf clusters (zero low-poly dodecahedron blobs!)
  const bonsaiPuffGeo = trackGeo(createCrossedBotanicalCardGeometry(0.7));
  const bonsaiLeafMats = [bonsaiDeepMat, bonsaiDarkMat, bonsaiMidMat, bonsaiLightMat];

  const addCloudBonsaiTree = (
    x: number,
    y: number,
    z: number,
    scale = 1.0,
    seed = 1,
    hasCoralFlowers = false
  ) => {
    const rng = createRng(4400 + seed * 97);
    const g = new THREE.Group();
    g.position.set(x, y, z);

    // Gnarled multi-stem Beringin Korea lower trunk + tangled aerial roots (exact Image 4 Bandung bonsai silhouette!)
    const basePt = new THREE.Vector3(0, 0, 0);
    const midPt = new THREE.Vector3((rng() - 0.5) * 0.2 * scale, 0.72 * scale, (rng() - 0.5) * 0.2 * scale);
    connectSegment(g, basePt, midPt, 0.12 * scale, 0.2 * scale, trunkMat, 8);
    for (let ar = 0; ar < 5; ar += 1) {
      const ang = (ar / 5) * Math.PI * 2 + rng() * 0.5;
      connectSegment(
        g,
        new THREE.Vector3(Math.cos(ang) * 0.22 * scale, 0, Math.sin(ang) * 0.22 * scale),
        new THREE.Vector3(midPt.x + Math.cos(ang) * 0.08 * scale, 0.68 * scale, midPt.z + Math.sin(ang) * 0.08 * scale),
        0.026 * scale,
        0.042 * scale,
        trunkMat,
        5
      );
    }

    // 6-7 spreading twisted hardwood limbs topped with layered ruffled foliage clouds
    const branches: Array<[number, number, number, number]> = [
      [0.05, 1.05, 0.62, 1.05],
      [-0.58, 1.28, -0.35, 0.92],
      [0.54, 1.48, -0.28, 0.88],
      [-0.36, 1.82, 0.42, 0.95],
      [0.32, 2.08, 0.18, 0.84],
      [-0.12, 2.42, -0.14, 0.78],
      [0.08, 2.74, 0.04, 0.64],
    ];
    for (let bi = 0; bi < branches.length; bi += 1) {
      const [bx, by, bz, padScale] = branches[bi];
      const tip = new THREE.Vector3(bx * scale, by * scale, bz * scale);
      connectSegment(g, midPt, tip, 0.055 * scale, 0.11 * scale, trunkMat, 6);

      // 5 overlapping organic ruffled puffs forming each cloud-pruned foliage tier
      for (let p = 0; p < 5; p += 1) {
        const ang = (p / 5) * Math.PI * 2 + rng() * 0.6;
        const rad = (p === 0 ? 0 : 0.34 + rng() * 0.22) * padScale * scale;
        const puffMat =
          hasCoralFlowers && p === 4
            ? bougainvilleaMat
            : bonsaiLeafMats[(bi + p) % bonsaiLeafMats.length];
        const puff = new THREE.Mesh(bonsaiPuffGeo, puffMat);
        puff.position.set(
          tip.x + Math.cos(ang) * rad,
          tip.y + (p === 0 ? 0.14 : (rng() - 0.3) * 0.14) * scale,
          tip.z + Math.sin(ang) * rad
        );
        const sx = (1.05 + rng() * 0.45) * padScale * scale;
        const sy = (0.44 + rng() * 0.18) * padScale * scale;
        const sz = (1.05 + rng() * 0.45) * padScale * scale;
        puff.scale.set(sx, sy, sz);
        puff.rotation.set(rng() * 0.3, rng() * Math.PI, rng() * 0.3);
        puff.castShadow = true;
        puff.receiveShadow = true;
        g.add(puff);
      }
    }
    gardenGroup.add(g);
  };

  // Helper: Slender forked white-blossoming Plumeria / Kamboja tree (Photos 2, 3, 4!)
  const addKambojaTree = (x: number, y: number, z: number, scale = 1.0) => {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    const fork = new THREE.Vector3(0, 1.35 * scale, 0);
    connectSegment(g, new THREE.Vector3(0, 0, 0), fork, 0.08 * scale, 0.13 * scale, kambojaBarkMat, 7);
    const tips: Array<[number, number, number]> = [
      [-0.65, 2.55, -0.45],
      [0.58, 2.75, 0.42],
      [-0.25, 2.95, 0.62],
      [0.35, 2.65, -0.58],
      [0.0, 3.15, 0.05],
    ];
    for (let i = 0; i < tips.length; i += 1) {
      const tip = new THREE.Vector3(tips[i][0] * scale, tips[i][1] * scale, tips[i][2] * scale);
      connectSegment(g, fork, tip, 0.04 * scale, 0.07 * scale, kambojaBarkMat, 6);
      for (let f = 0; f < 4; f += 1) {
        const ang = (f / 4) * Math.PI * 2;
        const puff = new THREE.Mesh(bonsaiPuffGeo, f % 2 === 0 ? kambojaWhiteMat : bonsaiMidMat);
        puff.position.set(tip.x + Math.cos(ang) * 0.26 * scale, tip.y + 0.1 * scale, tip.z + Math.sin(ang) * 0.26 * scale);
        puff.scale.set(0.72 * scale, 0.52 * scale, 0.72 * scale);
        g.add(puff);
      }
    }
    gardenGroup.add(g);
  };

  // Helper: Realistic leafy shrub mound with delicate small coral Bougainvillea blossom specks (NO giant orange ovals!)
  const addBougainvilleaMound = (x: number, y: number, z: number, scale = 1.0, seed = 1) => {
    const rng = createRng(7100 + seed * 31);
    const g = new THREE.Group();
    g.position.set(x, y, z);
    // Dense lush dark/mid green bush body
    for (let i = 0; i < 12; i += 1) {
      const ang = (i / 12) * Math.PI * 2 + rng() * 0.4;
      const r = (i < 4 ? 0.24 : 0.65) * scale;
      const leaf = new THREE.Mesh(
        bonsaiPuffGeo,
        i % 2 === 0 ? bonsaiDarkMat : bonsaiMidMat
      );
      leaf.position.set(Math.cos(ang) * r, (0.42 + (i < 4 ? 0.5 : rng() * 0.44)) * scale, Math.sin(ang) * r);
      leaf.scale.set((0.82 + rng() * 0.35) * scale, (0.64 + rng() * 0.28) * scale, (0.82 + rng() * 0.35) * scale);
      g.add(leaf);
    }
    // Delicate tiny coral-pink flower blossom buds nestled atop green bush
    for (let f = 0; f < 10; f += 1) {
      const ang = (f / 10) * Math.PI * 2 + rng() * 0.5;
      const r = (0.28 + rng() * 0.52) * scale;
      const bud = new THREE.Mesh(bonsaiPuffGeo, bougainvilleaMat);
      bud.position.set(Math.cos(ang) * r, (0.72 + rng() * 0.48) * scale, Math.sin(ang) * r);
      bud.scale.setScalar((0.32 + rng() * 0.14) * scale);
      g.add(bud);
    }
    gardenGroup.add(g);
  };

  // Helper: Carved Dark Volcanic-Stone Twin-Lion Pedestal Bowl Urn ("Pot Batu Ukir Singa") with sprawling bougainvillea
  const addOrnateBlackUrn = (ux: number, uz: number, seed = 1) => {
    const rng = createRng(9400 + seed * 47);
    const u = new THREE.Group();
    u.name = `UnikomSmartSidewalkStoneUrn_${seed}`;
    u.position.set(ux, SW_Y, uz);

    // 1. Two-tier carved stone rectangular plinth resting flush on the sidewalk (clears lawn curb at x = -47.70)
    addBox(u, 0.54, 0.1, 1.04, 0, 0.05, 0, carvedStoneUrnMat, undefined, true);
    addBox(u, 0.46, 0.05, 0.94, 0, 0.125, 0, carvedStoneUrnMat, undefined, true);

    // 2. Central carved pedestal column supporting the wide ribbed stone basin
    const ped = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.18, 0.24, 0.34, 12)),
      carvedStoneUrnMat
    );
    ped.position.y = 0.26;
    ped.castShadow = true;
    u.add(ped);

    // 3. Twin carved guardian lions/dragons crouching on South (+Z) and North (-Z) flanks of the pedestal
    for (const dir of [-1, 1] as const) {
      const flank = new THREE.Group();
      flank.position.set(0, 0.15, dir * 0.34);

      const haunch = new THREE.Mesh(
        trackGeo(new THREE.DodecahedronGeometry(0.15, 0)),
        carvedStoneUrnMat
      );
      haunch.position.set(0, 0.11, dir * 0.04);
      haunch.scale.set(1.05, 1.15, 1.25);
      haunch.castShadow = true;

      const chest = new THREE.Mesh(
        trackGeo(new THREE.DodecahedronGeometry(0.14, 1)),
        carvedStoneUrnMat
      );
      chest.position.set(0.06, 0.27, -dir * 0.04);
      chest.scale.set(0.95, 1.15, 1.0);
      chest.castShadow = true;

      const head = new THREE.Mesh(
        trackGeo(new THREE.SphereGeometry(0.105, 8, 7)),
        carvedStoneUrnMat
      );
      head.position.set(0.11, 0.38, dir * 0.01);

      const frontLeg = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.042, 0.052, 0.2, 7)),
        carvedStoneUrnMat
      );
      frontLeg.position.set(0.12, 0.1, dir * 0.08);
      frontLeg.rotation.z = -0.35;

      const paw = addBox(flank, 0.13, 0.065, 0.14, 0.15, 0.032, dir * 0.1, carvedStoneUrnMat);
      paw.rotation.y = dir * 0.12;

      flank.add(haunch, chest, head, frontLeg);
      u.add(flank);
    }

    // 4. Wide ribbed stone planter bowl + decorative mid-rib ring + flared double rim + soil disc
    const bowl = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.54, 0.28, 0.46, 16)),
      carvedStoneUrnMat
    );
    bowl.position.y = 0.56;
    bowl.castShadow = true;
    bowl.receiveShadow = true;

    const midRib = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.45, 0.032, 6, 16)),
      carvedStoneUrnMat
    );
    midRib.rotation.x = Math.PI / 2;
    midRib.position.y = 0.54;

    const rim = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.55, 0.058, 8, 18)),
      carvedStoneUrnMat
    );
    rim.rotation.x = Math.PI / 2;
    rim.position.y = 0.79;
    rim.castShadow = true;

    const innerLip = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.48, 0.028, 6, 16)),
      carvedStoneUrnMat
    );
    innerLip.rotation.x = Math.PI / 2;
    innerLip.position.y = 0.81;

    const soilDisc = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.47, 0.45, 0.06, 14)),
      rockMoundMat
    );
    soilDisc.position.y = 0.74;
    u.add(bowl, midRib, rim, innerLip, soilDisc);

    // 4B. Cast-iron chain-attachment rim lugs mounted flush on South (+Z) and North (-Z) outer rim edges
    const rimLugGeo = trackGeo(new THREE.TorusGeometry(0.032, 0.01, 6, 10));
    for (const side of [-1, 1] as const) {
      const lug = new THREE.Mesh(rimLugGeo, carvedStoneUrnMat);
      lug.rotation.y = Math.PI / 2;
      lug.position.set(-0.1, 0.78, side * 0.575);
      u.add(lug);
    }

    // 5. Sprawling arching bougainvillea/tropical stems + dense foliage + delicate coral blossoms (Photos 1 & 2!)
    //    Keep East (+X) overhang <= +0.56m so urn stays cleanly west of Jl. Dipati Ukur asphalt (maxX <= -46.8).
    const leafMats = [bonsaiDarkMat, bonsaiMidMat, bonsaiLightMat] as const;

    // Dense central leafy crown rising out of bowl soil
    for (let c = 0; c < 6; c += 1) {
      const ang = (c / 6) * Math.PI * 2 + rng() * 0.4;
      const crown = new THREE.Mesh(bonsaiPuffGeo, leafMats[c % 3]);
      crown.position.set(
        Math.cos(ang) * (0.14 + rng() * 0.16),
        0.96 + rng() * 0.34,
        Math.sin(ang) * (0.16 + rng() * 0.2)
      );
      crown.scale.set(0.62 + rng() * 0.25, 0.48 + rng() * 0.2, 0.62 + rng() * 0.25);
      crown.castShadow = true;
      u.add(crown);
    }

    const stemCount = 6 + (seed % 2);
    for (let s = 0; s < stemCount; s += 1) {
      const az = (s / stemCount) * Math.PI * 2 + (rng() - 0.5) * 0.32;
      const dirX = Math.cos(az);
      const dirZ = Math.sin(az);
      const isLongArch = s === 0 || s === 3;
      const baseReach = (isLongArch ? 1.05 + rng() * 0.28 : 0.75 + rng() * 0.26);
      // Cap East (+X) and West (-X) branch spread so sidewalk urn foliage stays neat above the urn & clears lawn curb
      const eastClampedX =
        dirX > 0 ? Math.min(dirX * baseReach, 0.36) : Math.max(dirX * baseReach, -0.52);
      const spanZ = dirZ * baseReach;
      const peakY = isLongArch ? 1.68 + rng() * 0.26 : 1.24 + rng() * 0.28;

      const p0 = new THREE.Vector3(dirX * 0.08, 0.76, dirZ * 0.08);
      const p1 = new THREE.Vector3(eastClampedX * 0.52, peakY, spanZ * 0.52);
      const p2 = new THREE.Vector3(eastClampedX, peakY - (isLongArch ? 0.12 : 0.06), spanZ);

      connectSegment(u, p0, p1, 0.022, 0.032, trunkMat, 5);
      connectSegment(u, p1, p2, 0.014, 0.022, trunkMat, 5);

      for (let k = 0; k < 4; k += 1) {
        const kt = 0.28 + (k / 3) * 0.72;
        const fx =
          kt < 0.5
            ? THREE.MathUtils.lerp(p0.x, p1.x, kt * 2)
            : THREE.MathUtils.lerp(p1.x, p2.x, (kt - 0.5) * 2);
        const fy =
          kt < 0.5
            ? THREE.MathUtils.lerp(p0.y, p1.y, kt * 2)
            : THREE.MathUtils.lerp(p1.y, p2.y, (kt - 0.5) * 2);
        const fz =
          kt < 0.5
            ? THREE.MathUtils.lerp(p0.z, p1.z, kt * 2)
            : THREE.MathUtils.lerp(p1.z, p2.z, (kt - 0.5) * 2);

        const tuft = new THREE.Mesh(bonsaiPuffGeo, leafMats[(s + k) % 3]);
        tuft.position.set(
          THREE.MathUtils.clamp(fx + (rng() - 0.5) * 0.14, -0.52, 0.36),
          fy + (rng() - 0.5) * 0.1,
          fz + (rng() - 0.5) * 0.14
        );
        const sc = 0.34 + rng() * 0.2;
        tuft.scale.set(sc * 1.15, sc * 0.76, sc * 1.15);
        tuft.castShadow = true;
        u.add(tuft);

        if ((s + k) % 2 === 1) {
          const bud = new THREE.Mesh(bonsaiPuffGeo, bougainvilleaMat);
          bud.position.set(
            THREE.MathUtils.clamp(fx + (rng() - 0.5) * 0.12, -0.52, 0.4),
            fy + 0.08,
            fz + (rng() - 0.5) * 0.12
          );
          bud.scale.setScalar(0.16 + rng() * 0.08);
          u.add(bud);
        }
      }
    }

    gardenGroup.add(u);
  };

  // ONE CONTINUOUS CURVED GREEN LAWN ISLAND (z = -70.0 .. -111.8, cleanly framed inside East side of 1-car S-curve driveway!)
  const lawnZMin = -111.8;
  const lawnZMax = -70.0;
  const lawnLen = lawnZMax - lawnZMin;
  const lawnZMid = (lawnZMin + lawnZMax) * 0.5;
  // Curved granite lawn curb & continuous multi-tiered gently sloped lush grass mound (strictly East of driveway x = -52.8!)
  addBox(gardenGroup, 4.1, 0.2, lawnLen - 0.8, -49.75, SW_Y + 0.1, lawnZMid, paleCurbMat);
  addBox(gardenGroup, 3.8, 0.32, lawnLen - 1.2, -49.75, SW_Y + 0.18, lawnZMid, grassMat);
  addBox(gardenGroup, 2.75, 0.26, lawnLen - 2.8, -49.95, SW_Y + 0.36, lawnZMid, lawnBrightMat);
  // Rounded curved North & South lawn tips tapering cleanly inside the 1-car driveway curves (Photos 1, 2, 3!)
  for (const tipZ of [lawnZMin + 0.7, lawnZMax - 0.7]) {
    const tipCurb = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.75, 1.88, 0.2, 16)), paleCurbMat);
    tipCurb.position.set(-49.55, SW_Y + 0.1, tipZ);
    const tipGrass = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.55, 1.72, 0.32, 16)), grassMat);
    tipGrass.position.set(-49.55, SW_Y + 0.18, tipZ);
    gardenGroup.add(tipCurb, tipGrass);
  }

  // TWO INNER (WEST) CURVED BONSAI GARDEN BEDS tucked against Smart Building's black-granite podium inside the S-curve bends (Photos 1, 2, 3!)
  for (const [gzMin, gzMax] of [
    [-77.4, -66.65],
    [-115.6, -105.8],
  ] as const) {
    const gLen = gzMax - gzMin;
    const gMid = (gzMin + gzMax) * 0.5;
    addBox(gardenGroup, 2.25, 0.24, gLen, -57.05, SW_Y + 0.12, gMid, grassMat);
    addBox(gardenGroup, 1.65, 0.2, gLen - 1.4, -57.3, SW_Y + 0.28, gMid, lawnBrightMat);
    addBox(gardenGroup, 0.16, 0.18, gLen, -55.92, SW_Y + 0.09, gMid, paleCurbMat);
  }
  // 4 lush multi-trunk cloud-pruned Bandung bonsais lining South inner curved garden bed (Photos 1 & 2!)
  addCloudBonsaiTree(-56.9, SW_Y + 0.32, -66.5, 1.05, 12, false);
  addCloudBonsaiTree(-56.75, SW_Y + 0.32, -69.8, 0.96, 13, false);
  addCloudBonsaiTree(-56.95, SW_Y + 0.32, -73.0, 1.08, 14, false);
  addCloudBonsaiTree(-56.8, SW_Y + 0.32, -75.9, 0.94, 15, false);
  // 4 lush multi-trunk cloud-pruned Bandung bonsais lining North inner curved garden bed right behind Golden Stone Lion (Photo 3!)
  addCloudBonsaiTree(-56.8, SW_Y + 0.32, -107.4, 0.96, 16, false);
  addCloudBonsaiTree(-56.95, SW_Y + 0.32, -110.5, 1.08, 17, false);
  addCloudBonsaiTree(-56.75, SW_Y + 0.32, -113.6, 1.02, 18, false);
  addCloudBonsaiTree(-56.9, SW_Y + 0.32, -115.0, 1.12, 19, false);

  // Segmented low stainless-steel post (h = 0.82m) + sagging metallic silver catenary chain fence
  // Chains align 1:1 with the carved stone urns (CHAIN_X === URN_X) and terminate flush on their South/North outer rims
  const urnZs = [-72.8, -82.0, -91.4, -100.8, -110.2] as const;
  const URN_X = -47.02;
  const CHAIN_X = URN_X;
  const CHAIN_Y = SW_Y + 0.78;
  const URN_RIM_ATTACH_DZ = 0.575;

  const chainFenceGroup = new THREE.Group();
  chainFenceGroup.name = 'UnikomSmartFrontChainFence';
  gardenGroup.add(chainFenceGroup);

  const chainPostGeo = trackGeo(new THREE.CylinderGeometry(0.024, 0.028, 0.82, 8));
  const chainFinialGeo = trackGeo(new THREE.SphereGeometry(0.036, 7, 6));
  const addChainPost = (px: number, pz: number) => {
    const post = new THREE.Mesh(chainPostGeo, silverAluMat);
    post.position.set(px, SW_Y + 0.41, pz);
    post.userData.isChainPost = true;
    const finial = new THREE.Mesh(chainFinialGeo, silverAluMat);
    finial.position.set(px, SW_Y + 0.83, pz);
    chainFenceGroup.add(post, finial);
  };
  const addChainSpan = (pA: THREE.Vector3, pB: THREE.Vector3) => {
    const pMid = new THREE.Vector3().addVectors(pA, pB).multiplyScalar(0.5);
    pMid.y -= Math.min(0.18, pA.distanceTo(pB) * 0.075);
    const chainCurve = new THREE.QuadraticBezierCurve3(pA, pMid, pB);
    const chainMesh = new THREE.Mesh(
      trackGeo(new THREE.TubeGeometry(chainCurve, 8, 0.012, 4, false)),
      silverAluMat
    );
    chainMesh.userData.isChainSpan = true;
    chainFenceGroup.add(chainMesh);
  };

  // Segment 0: South corner post (z = -70.0) -> Urn 1 South rim lug + clean horizontal curb return post
  addChainPost(CHAIN_X, lawnZMax);
  addChainPost(CHAIN_X - 0.55, lawnZMax);
  addChainSpan(
    new THREE.Vector3(CHAIN_X - 0.55, CHAIN_Y, lawnZMax),
    new THREE.Vector3(CHAIN_X, CHAIN_Y, lawnZMax)
  );
  addChainSpan(
    new THREE.Vector3(CHAIN_X, CHAIN_Y, lawnZMax),
    new THREE.Vector3(CHAIN_X, CHAIN_Y, urnZs[0] + URN_RIM_ATTACH_DZ)
  );

  // Segments 1..4: Between each adjacent pair of urns (3 equal catenary spans with 2 intermediate posts)
  for (let k = 0; k < urnZs.length - 1; k += 1) {
    const zStart = urnZs[k] - URN_RIM_ATTACH_DZ;
    const zEnd = urnZs[k + 1] + URN_RIM_ATTACH_DZ;
    const subSpans = 3;
    const pts: THREE.Vector3[] = [];
    for (let s = 0; s <= subSpans; s += 1) {
      const zPt = THREE.MathUtils.lerp(zStart, zEnd, s / subSpans);
      if (s > 0 && s < subSpans) {
        addChainPost(CHAIN_X, zPt);
      }
      pts.push(new THREE.Vector3(CHAIN_X, CHAIN_Y, zPt));
    }
    for (let s = 0; s < subSpans; s += 1) {
      addChainSpan(pts[s], pts[s + 1]);
    }
  }

  // Segment 5: Urn 5 North rim lug -> North corner post (connects seamlessly into wraparound curb posts below!)
  const northCornerZ = lawnZMin + 0.4;
  addChainPost(CHAIN_X, northCornerZ);
  addChainSpan(
    new THREE.Vector3(CHAIN_X, CHAIN_Y, urnZs[urnZs.length - 1] - URN_RIM_ATTACH_DZ),
    new THREE.Vector3(CHAIN_X, CHAIN_Y, northCornerZ)
  );

  // Curved North driveway wraparound posts hugging lawn tip (cleanly South of 1-car exit curve at z = -114.0!)
  const wrapPts = [
    new THREE.Vector3(CHAIN_X, CHAIN_Y, northCornerZ),
    new THREE.Vector3(-48.35, CHAIN_Y, -112.1),
    new THREE.Vector3(-49.65, CHAIN_Y, -112.3),
    new THREE.Vector3(-50.85, CHAIN_Y, -112.0),
  ];
  for (let i = 1; i < wrapPts.length; i += 1) {
    addChainPost(wrapPts[i].x, wrapPts[i].z);
    addChainSpan(wrapPts[i - 1], wrapPts[i]);
  }

  // 5 Carved Dark-Stone Lion/Dragon Pedestal Urns lined evenly as inline anchors along the Smart Building sidewalk chain fence
  urnZs.forEach((uz, idx) => {
    addOrnateBlackUrn(URN_X, uz, idx + 1);
  });

  // 11 Rich Multi-Branch Cloud-Pruned Bandung Bonsais framing the widened 54.4m facade (strictly on z = -70.6..-112.4 lawn island!)
  addCloudBonsaiTree(-49.55, SW_Y + 0.36, -71.0, 1.08, 1, false);
  addCloudBonsaiTree(-49.75, SW_Y + 0.36, -75.0, 0.96, 2, false);
  addCloudBonsaiTree(-49.4, SW_Y + 0.36, -79.2, 1.14, 3, false);
  addCloudBonsaiTree(-49.7, SW_Y + 0.36, -83.4, 1.04, 4, false);
  addCloudBonsaiTree(-49.45, SW_Y + 0.36, -87.6, 1.12, 5, false);
  addCloudBonsaiTree(-49.4, SW_Y + 0.36, -93.0, 1.24, 6, false); // Hero tall center-right bonsai!
  addCloudBonsaiTree(-49.75, SW_Y + 0.36, -97.4, 1.1, 7, false);
  addCloudBonsaiTree(-49.5, SW_Y + 0.36, -101.6, 1.06, 8, false);
  addCloudBonsaiTree(-49.65, SW_Y + 0.36, -105.6, 1.14, 9, false);
  addCloudBonsaiTree(-49.8, SW_Y + 0.36, -109.2, 1.08, 10, false);
  addCloudBonsaiTree(-49.85, SW_Y + 0.36, -112.2, 0.94, 11, false);

  // 2 White-blossoming Plumeria / Kamboja trees + 2 realistic subtle Bougainvillea mounds
  addKambojaTree(-49.55, SW_Y + 0.36, -107.8, 1.05);
  addKambojaTree(-49.4, SW_Y + 0.36, -112.8, 0.96);
  addBougainvilleaMound(-50.0, SW_Y + 0.36, -75.8, 1.02, 1);
  addBougainvilleaMound(-50.1, SW_Y + 0.36, -109.6, 1.12, 2);

  // Twin 11.2m Tapered Stainless Flagpoles with REAL-TIME WAVING FLAGS (Merah Putih + UNIKOM Gold!)
  const flagPoleX = -48.2;
  const flagSpecs: Array<{ z: number; isIndonesia: boolean; phaseOffset: number }> = [
    { z: -88.2, isIndonesia: true, phaseOffset: 0 },
    { z: -89.5, isIndonesia: false, phaseOffset: 0.85 },
  ];
  const flagSegU = 14;
  const flagSegV = 4;
  const flagLen = 1.62;
  const flagTopY = SW_Y + 11.08;
  const flagMidY = SW_Y + 10.54;
  const flagBotY = SW_Y + 10.0;
  // Wind blows diagonally West-Northwest (-X, -Z) over the Smart Building garden (never onto the sidewalk!)
  const windAngle = Math.atan2(-0.52, -0.85);
  const windDirX = Math.cos(windAngle);
  const windDirZ = Math.sin(windAngle);
  const windPerpX = -windDirZ;
  const windPerpZ = windDirX;

  interface SmartFlagMeshSpec {
    poleZ: number;
    yStart: number;
    yEnd: number;
    vOffsetRatio: number;
    phaseOffset: number;
    geo: THREE.BufferGeometry;
    posAttr: THREE.BufferAttribute;
  }
  const animatedFlagMeshes: SmartFlagMeshSpec[] = [];

  const createWaveClothMesh = (
    parent: THREE.Object3D,
    name: string,
    mat: THREE.Material,
    poleZ: number,
    yStart: number,
    yEnd: number,
    vOffsetRatio: number,
    phaseOffset: number
  ) => {
    const vertCount = (flagSegU + 1) * (flagSegV + 1);
    const posArr = new Float32Array(vertCount * 3);
    const indices: number[] = [];
    for (let u = 0; u < flagSegU; u += 1) {
      for (let v = 0; v < flagSegV; v += 1) {
        const a = u * (flagSegV + 1) + v;
        const b = a + 1;
        const c = (u + 1) * (flagSegV + 1) + v;
        const d = c + 1;
        indices.push(a, b, c, b, d, c);
      }
    }
    const geo = trackGeo(new THREE.BufferGeometry());
    const posAttr = new THREE.BufferAttribute(posArr, 3);
    posAttr.setUsage(THREE.DynamicDrawUsage);
    geo.setAttribute('position', posAttr);
    geo.setIndex(indices);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.name = name;
    mesh.castShadow = true;
    parent.add(mesh);
    animatedFlagMeshes.push({ poleZ, yStart, yEnd, vOffsetRatio, phaseOffset, geo, posAttr });
  };

  for (const fs of flagSpecs) {
    // Ground base block + twin stainless support collar sleeves flanking pole (exact Street View photo!)
    addBox(gardenGroup, 0.24, 0.92, 0.24, flagPoleX, SW_Y + 0.46, fs.z, rockMoundMat, undefined, true);
    for (const dzCollar of [-0.14, 0.14]) {
      const collarPost = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.032, 0.034, 1.05, 8)),
        silverAluMat
      );
      collarPost.position.set(flagPoleX, SW_Y + 0.525, fs.z + dzCollar);
      gardenGroup.add(collarPost);
    }

    const pole = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.036, 0.06, 11.2, 10)),
      silverAluMat
    );
    pole.position.set(flagPoleX, SW_Y + 5.6, fs.z);
    pole.castShadow = true;
    const finial = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.075, 8, 8)), unikomGoldFlagMat);
    finial.position.set(flagPoleX, SW_Y + 11.25, fs.z);
    gardenGroup.add(pole, finial);

    const clothGroup = new THREE.Group();
    clothGroup.name = fs.isIndonesia ? 'UnikomSmartIndonesiaFlag' : 'UnikomSmartCampusFlag';
    if (fs.isIndonesia) {
      createWaveClothMesh(
        clothGroup,
        'SmartFlagRedStripe',
        redFlagMat,
        fs.z,
        flagMidY,
        flagTopY,
        0.5,
        fs.phaseOffset
      );
      createWaveClothMesh(
        clothGroup,
        'SmartFlagWhiteStripe',
        whiteFlagMat,
        fs.z,
        flagBotY,
        flagMidY,
        0.0,
        fs.phaseOffset
      );
    } else {
      createWaveClothMesh(
        clothGroup,
        'SmartFlagUnikomGold',
        unikomGoldFlagMat,
        fs.z,
        flagBotY,
        flagTopY,
        0.0,
        fs.phaseOffset
      );
    }
    gardenGroup.add(clothGroup);
  }

  const updateSmartFlags = (timeSec: number) => {
    for (const fm of animatedFlagMeshes) {
      const arr = fm.posAttr.array as Float32Array;
      const tPhase = timeSec + fm.phaseOffset;
      let ptr = 0;
      for (let iu = 0; iu <= flagSegU; iu += 1) {
        const u = iu / flagSegU;
        const env = Math.pow(u, 1.15);
        const radial = u * flagLen * (1 - 0.055 * env);
        for (let iv = 0; iv <= flagSegV; iv += 1) {
          const vLocal = iv / flagSegV;
          const vTotal = fm.vOffsetRatio + vLocal * 0.5;
          const yBase = fm.yStart + (fm.yEnd - fm.yStart) * vLocal;
          const primaryWave = Math.sin(u * 6.4 - tPhase * 4.8 + vTotal * 0.85) * 0.145;
          const flutter = Math.sin(u * 12.0 - tPhase * 8.2 - vTotal * 1.2) * 0.055 * u;
          const gustSway = Math.sin(tPhase * 1.45 + u * 1.5) * 0.11;
          const lateral = (primaryWave + flutter + gustSway) * env;
          const vertWave =
            -u * u * 0.05 +
            Math.sin(u * 7.2 - tPhase * 5.2 + vTotal * 0.6) * 0.048 * env +
            Math.sin(tPhase * 2.2) * 0.025 * u;

          arr[ptr] = flagPoleX + windDirX * radial + windPerpX * lateral;
          arr[ptr + 1] = yBase + vertWave;
          arr[ptr + 2] = fm.poleZ + windDirZ * radial + windPerpZ * lateral;
          ptr += 3;
        }
      }
      fm.posAttr.needsUpdate = true;
      fm.geo.computeVertexNormals();
    }
  };
  updateSmartFlags(0);

  // Single orange-and-white traffic cone centered cleanly on North checkered lobby exit mouth beside Golden Stone Lion's paws (exact Images 4 & 5!)
  const northMouthCone = new THREE.Group();
  northMouthCone.position.set(-50.2, SW_Y + 0.032, -114.55);
  addBox(northMouthCone, 0.34, 0.04, 0.34, 0, 0.02, 0, darkMetalMat);
  const cone = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.135, 0.62, 12)), coneOrangeMat);
  cone.position.y = 0.34;
  const collar = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.058, 0.088, 0.12, 12)),
    crispWhiteTrimMat
  );
  collar.position.y = 0.42;
  northMouthCone.add(cone, collar);
  gardenGroup.add(northMouthCone);

  // =========================================================================
  // 8. EXACT PHOTO 4 NORTH EXIT DRIVEWAY, NATURAL-STONE RETAINING WALL,
  //    ELEVATED SPREAD-WINGED EAGLE, "OUT >>>" TOTEM, COLOSSAL BILLBOARD
  //    & ADJACENT 4-STORY NEIGHBOR RUKO + KIOSKS + GEROBAK (shifted -14m North!)
  // =========================================================================
  // Continuous Smooth Curved 4m-Tall Organic Volcanic Stone Cliff Wall recessed cleanly behind Gang Kecil stone corner (-48.65, -124.35) around the North OUT ramp bend to Smart Building North edge (-63.4, -118.6)
  const upperCliffCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-48.65, SW_Y, -124.35),
    new THREE.Vector3(-54.2, SW_Y, -124.1),
    new THREE.Vector3(-58.8, SW_Y, -123.55),
    new THREE.Vector3(-61.8, SW_Y, -122.35),
    new THREE.Vector3(-63.2, SW_Y, -120.5),
    new THREE.Vector3(-63.4, SW_Y, -118.6),
  ]);
  const upperCliffWallMesh = new THREE.Mesh(
    buildSmoothSmartWallRibbon(
      upperCliffCurve,
      32,
      0.36,
      () => SW_Y - 2.75,
      (t) => SW_Y + 3.22 + Math.min(1, t / 0.16) * 0.6 - Math.sin(t * Math.PI) * 0.16,
      7.2,
      2.4
    ),
    cliffRockMat
  );
  upperCliffWallMesh.castShadow = true;
  upperCliffWallMesh.receiveShadow = true;
  gardenGroup.add(upperCliffWallMesh);

  // Below-ground curved rear cliff foundation (x = -67.5) sealing deep underground pocket behind curved OUT ramp without obstructing the ramp lane!
  addBox(gardenGroup, 1.4, 2.8, 5.8, -67.5, SW_Y - 1.35, -121.6, cliffRockMat, undefined, true);

  // Embedded organic volcanic rock outcrops hugging the curved cliff face directly (grounded inside curve — ZERO floating oval pebbles!)
  const cliffSculptRng = createRng(8341);
  for (let i = 0; i < 36; i += 1) {
    const t = 0.04 + (i / 35) * 0.92;
    const pt = upperCliffCurve.getPoint(t);
    const tang = upperCliffCurve.getTangent(t);
    // Inward normal pointing toward ramp (+Z / +X)
    const nx = tang.z;
    const nz = -tang.x;
    const ry = SW_Y - 0.15 + cliffSculptRng() * 3.55;
    const rock = new THREE.Mesh(cliffBoulderGeo, cliffRockMat);
    const embedOffset = 0.34 + cliffSculptRng() * 0.24;
    rock.position.set(pt.x + nx * embedOffset, ry, pt.z + nz * embedOffset);
    rock.rotation.set(
      (cliffSculptRng() - 0.5) * 0.35,
      Math.atan2(nx, nz) + (cliffSculptRng() - 0.5) * 0.4,
      (cliffSculptRng() - 0.5) * 0.3
    );
    rock.scale.set(1.25 + cliffSculptRng() * 1.45, 0.72 + cliffSculptRng() * 0.85, 0.62 + cliffSculptRng() * 0.45);
    rock.castShadow = true;
    rock.receiveShadow = true;
    gardenGroup.add(rock);
  }

  // Organic sculpted rocky ledge pockets embedded into the curved cliff face overflowing with alpha-cutout botanical ferns!
  const cliffFoliageMats = [cliffLeafDarkMat, cliffLeafMidMat, cliffLeafSageMat, cliffDryFernMat];
  const cliffPlanterTs: readonly [number, number, number][] = [
    [0.18, SW_Y + 0.85, 0.88],
    [0.32, SW_Y + 1.45, 0.92],
    [0.44, SW_Y + 2.15, 0.84],
    [0.54, SW_Y + 0.95, 0.82],
    [0.64, SW_Y + 1.55, 0.78],
    [0.76, SW_Y + 1.15, 0.74],
  ];
  const pocketShrubRng = createRng(8291);
  for (let pIdx = 0; pIdx < cliffPlanterTs.length; pIdx += 1) {
    const [ct, py, pr] = cliffPlanterTs[pIdx];
    const pt = upperCliffCurve.getPoint(ct);
    const tang = upperCliffCurve.getTangent(ct);
    const nx = tang.z;
    const nz = -tang.x;
    const px = pt.x + nx * 0.56;
    const pz = pt.z + nz * 0.56;
    const rockShelf = new THREE.Mesh(cliffBoulderGeo, cliffRockMat);
    rockShelf.position.set(px, py - 0.08, pz);
    rockShelf.rotation.set(0.1, Math.atan2(nx, nz), 0.08);
    rockShelf.scale.set(pr * 1.35, 0.48, pr * 0.95);
    rockShelf.castShadow = true;
    rockShelf.receiveShadow = true;
    gardenGroup.add(rockShelf);
    for (let s = 0; s < 10; s += 1) {
      const mat = cliffFoliageMats[(pIdx + s) % (pIdx === 4 ? 4 : 3)];
      const leaf = new THREE.Mesh(cliffLeafGeo, mat);
      leaf.position.set(
        px + (pocketShrubRng() - 0.5) * pr * 1.05,
        py + 0.16 + pocketShrubRng() * 0.38,
        pz + (pocketShrubRng() - 0.5) * pr * 0.65
      );
      leaf.rotation.y = pocketShrubRng() * Math.PI * 2;
      leaf.scale.set(
        0.72 + pocketShrubRng() * 0.72,
        0.58 + pocketShrubRng() * 0.58,
        0.7 + pocketShrubRng() * 0.68
      );
      gardenGroup.add(leaf);
    }
  }

  // Delicate feathery cascading botanical vine canopy arching naturally along the curved cliff crest!
  const wallVineRng = createRng(8211);
  for (let b = 0; b < 5; b += 1) {
    const bt = 0.08 + b * 0.14;
    const bPt = upperCliffCurve.getPoint(bt);
    const branch = addBox(gardenGroup, 0.09, 1.55, 0.09, bPt.x, SW_Y + 3.55, bPt.z + 0.25, trunkMat);
    branch.rotation.x = 0.48 + (b % 2) * 0.16;
    branch.rotation.z = (b - 2) * 0.14;
  }
  for (let i = 0; i < 96; i += 1) {
    const ct = 0.02 + wallVineRng() * 0.95;
    const pt = upperCliffCurve.getPoint(ct);
    const tang = upperCliffCurve.getTangent(ct);
    const nx = tang.z;
    const nz = -tang.x;
    const off = 0.2 + wallVineRng() * 0.65;
    const vy = SW_Y + 2.75 + (wallVineRng() - 0.15) * 1.65;
    const mat =
      i % 7 === 0
        ? cliffDryFernMat
        : i % 3 === 0
          ? cliffLeafSageMat
          : i % 2 === 0
            ? cliffLeafMidMat
            : cliffLeafDarkMat;
    const vPuff = new THREE.Mesh(cliffLeafGeo, mat);
    vPuff.position.set(pt.x + nx * off, vy, pt.z + nz * off);
    vPuff.rotation.y = wallVineRng() * Math.PI * 2;
    vPuff.scale.set(0.85 + wallVineRng() * 1.15, 0.62 + wallVineRng() * 0.8, 0.8 + wallVineRng() * 1.05);
    gardenGroup.add(vPuff);
  }

  // Hero Landmark: Sculpted Spread-Winged Eagle Statue perched on left-center cliff crest directly above wire-mesh gate!
  // Uses open-source Poly by Google Eagle GLB (body/head/talons) + dramatic arched feathered V-wings (exact Image 2!)
  const eagleGroup = new THREE.Group();
  eagleGroup.name = 'UnikomSmartEagleStatue';
  eagleGroup.position.set(-58.2, SW_Y + 3.55, -123.35);
  eagleGroup.rotation.y = -0.28;
  const eaglePerch = new THREE.Mesh(cliffBoulderGeo, cliffRockMat);
  eaglePerch.position.set(0, 0.24, 0);
  eaglePerch.scale.set(1.55, 0.58, 1.45);
  eaglePerch.castShadow = true;
  eagleGroup.add(eaglePerch);
  // Fallback body (replaced seamlessly by open-source eagle-statue.glb in browser)
  const eagleFallbackGroup = new THREE.Group();
  for (const tz of [-0.18, 0.18]) {
    addBox(eagleFallbackGroup, 0.24, 0.14, 0.16, 0.24, 0.48, tz, unikomGoldFlagMat);
  }
  const eBody = new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(0.28, 0.78, 6, 10)), eagleSlateMat);
  eBody.position.set(0.12, 0.95, 0);
  eBody.rotation.z = -0.35;
  const eHead = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.22, 10, 8)), silverAluMat);
  eHead.position.set(0.36, 1.48, 0);
  const eBeak = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.08, 0.26, 6)), unikomGoldFlagMat);
  eBeak.rotation.z = -Math.PI / 2;
  eBeak.position.set(0.62, 1.44, 0);
  eagleFallbackGroup.add(eBody, eHead, eBeak);
  eagleGroup.add(eagleFallbackGroup);
  // Sculpted sweeping feathered V-dihedral wings spanning ~3.4m wide (kept alongside GLB Eagle body for authentic spread-wing UNIKOM silhouette!)
  const wingFeatherGeo = trackGeo(new THREE.ConeGeometry(0.11, 0.78, 5));
  for (const side of [-1, 1] as const) {
    const wingPivot = new THREE.Group();
    wingPivot.position.set(0.02, 1.12, side * 0.22);
    wingPivot.rotation.x = side * 0.42;
    wingPivot.rotation.y = side * 0.22;
    const innerWing = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.16, 0.24, 1.1, 8)), eagleSlateMat);
    innerWing.rotation.x = side * Math.PI * 0.46;
    innerWing.position.set(-0.04, 0.22, side * 0.48);
    innerWing.scale.set(0.45, 1.0, 1.45);
    const outerWing = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.1, 0.18, 1.12, 8)), eagleSlateMat);
    outerWing.rotation.x = side * Math.PI * 0.36;
    outerWing.position.set(-0.18, 0.78, side * 1.18);
    outerWing.scale.set(0.38, 1.0, 1.25);
    wingPivot.add(innerWing, outerWing);
    // 7 fanned primary wingtip flight feathers
    for (let f = 0; f < 7; f += 1) {
      const feather = new THREE.Mesh(wingFeatherGeo, f % 2 === 0 ? eagleSlateMat : silverAluMat);
      feather.position.set(-0.26 - f * 0.035, 1.08 + f * 0.085, side * (1.42 + f * 0.095));
      feather.rotation.x = side * (0.62 + f * 0.09);
      feather.rotation.z = 0.22 + f * 0.04;
      feather.scale.set(0.35, 0.82 + f * 0.07, 1.0);
      wingPivot.add(feather);
    }
    eagleGroup.add(wingPivot);
  }
  gardenGroup.add(eagleGroup);

  // Sculpted Golden-Stone Guardian Lion Statue on clean organic volcanic stone pedestal flanking South edge of North OUT ramp!
  // Uses real open-source Poly by Google Lion GLB (lion-statue.glb) replacing blocky placeholder cube+sphere!
  const lionGroup = new THREE.Group();
  lionGroup.name = 'UnikomSmartStoneLionStatue';
  lionGroup.position.set(-53.8, SW_Y, -115.55);
  // Clean sculpted volcanic stone pedestal sitting strictly South of the continuous left retaining wall (ZERO wall clipping!)
  addBox(lionGroup, 1.85, 0.92, 0.84, 0, 0.46, 0, cliffRockMat, undefined, true);
  for (let i = 0; i < 5; i += 1) {
    const rk = new THREE.Mesh(cliffBoulderGeo, cliffRockMat);
    rk.position.set(-0.72 + i * 0.36, 0.24 + (i % 2) * 0.28, (i % 2 === 0 ? -0.34 : 0.34));
    rk.scale.set(0.75, 0.55, 0.55);
    lionGroup.add(rk);
  }
  // Lightweight fallback lion silhouette (removed automatically once open-source lion-statue.glb loads in browser!)
  const lionFallbackGroup = new THREE.Group();
  const lionBodyFallback = new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(0.24, 0.68, 6, 10)), stoneLionMat);
  lionBodyFallback.rotation.z = Math.PI / 2;
  lionBodyFallback.position.set(-0.08, 1.24, 0);
  const lionManeFallback = new THREE.Mesh(trackGeo(new THREE.DodecahedronGeometry(0.32, 1)), stoneLionMat);
  lionManeFallback.position.set(0.32, 1.48, 0);
  const lionHeadFallback = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.2, 10, 8)), stoneLionMat);
  lionHeadFallback.position.set(0.5, 1.48, 0);
  lionFallbackGroup.add(lionBodyFallback, lionManeFallback, lionHeadFallback);
  lionGroup.add(lionFallbackGroup);
  gardenGroup.add(lionGroup);

  // Photos 4 & 5: Curved-Top Blue-and-White "UNIKOM OUT" Exit Totem Pylon (named UnikomMonumentSign!)
  // Grounded solidly on UnikomSmartNorthExitSidewalkApron at (-47.68, SW_Y, -123.26), hugging the dark volcanic-rock corner planter & OUT ramp corner!
  const outTotemGroup = new THREE.Group();
  outTotemGroup.name = 'UnikomMonumentSign';
  outTotemGroup.position.set(-47.68, SW_Y, -123.26);
  outTotemGroup.rotation.y = Math.PI / 2;
  // 2-tier weathered concrete curb foot plinth + brushed bronze-grey metallic pedestal + top collar lip (Photos 4 & 5!)
  addBox(outTotemGroup, 0.62, 0.1, 0.86, 0, 0.05, 0, rampRetainConcreteMat, undefined, true);
  addBox(outTotemGroup, 0.54, 0.08, 0.78, 0, 0.14, 0, rampRetainConcreteMat, undefined, true);
  addBox(outTotemGroup, 0.46, 0.66, 0.68, 0, 0.51, 0, outTotemBronzeMat, undefined, true);
  addBox(outTotemGroup, 0.54, 0.045, 0.76, 0, 0.86, 0, silverAluMat);
  // Small sidewalk weed tufts sprouting cleanly along concrete pedestal base seam (Photos 4 & 5)
  const totemWeedGeo = trackGeo(new THREE.ConeGeometry(0.06, 0.14, 5));
  for (const [wx, wz] of [
    [-0.33, 0.34],
    [-0.32, -0.28],
    [0.33, 0.28],
    [0.28, -0.44],
    [-0.14, -0.45],
  ] as const) {
    const tw = new THREE.Mesh(totemWeedGeo, cliffLeafDarkMat);
    tw.position.set(wx, 0.07, wz);
    outTotemGroup.add(tw);
  }
  // Upper royal-blue housing: tall straight vertical edge on East/street side (shapeX = -0.34 -> world +X), curving smoothly down toward West/cliff side (shapeX = +0.34 -> world -X)!
  const outShape = new THREE.Shape();
  outShape.moveTo(-0.34, 0);
  outShape.lineTo(0.34, 0);
  outShape.lineTo(0.34, 1.24);
  outShape.quadraticCurveTo(0.28, 1.84, -0.34, 1.88);
  outShape.closePath();
  const outBodyGeo = trackGeo(
    new THREE.ExtrudeGeometry(outShape, {
      depth: 0.38,
      bevelEnabled: true,
      bevelThickness: 0.02,
      bevelSize: 0.02,
      bevelSegments: 2,
    })
  );
  outBodyGeo.translate(0, 0, -0.19);
  const outBody = new THREE.Mesh(outBodyGeo, unikomBlueMat);
  outBody.position.set(0, 0.88, 0);
  outBody.rotation.y = Math.PI / 2;
  outBody.castShadow = true;
  outTotemGroup.add(outBody);
  // Raised sculptural curved white "OUT" side panels proud of the royal-blue housing on both North (+X local) & South (-X local) faces (Photos 4 & 5!)
  const outWhitePanelShape = new THREE.Shape();
  outWhitePanelShape.moveTo(-0.18, 0.02);
  outWhitePanelShape.lineTo(0.33, 0.02);
  outWhitePanelShape.lineTo(0.33, 1.18);
  outWhitePanelShape.quadraticCurveTo(-0.12, 1.12, -0.18, 0.68);
  outWhitePanelShape.closePath();
  const outWhitePanelGeo = trackGeo(
    new THREE.ExtrudeGeometry(outWhitePanelShape, {
      depth: 0.032,
      bevelEnabled: true,
      bevelThickness: 0.008,
      bevelSize: 0.008,
      bevelSegments: 2,
    })
  );
  const outWhitePanelNorth = new THREE.Mesh(outWhitePanelGeo, outTotemWhiteMat);
  outWhitePanelNorth.position.set(0.195, 0.88, 0);
  outWhitePanelNorth.rotation.y = Math.PI / 2;
  const outWhitePanelSouth = new THREE.Mesh(outWhitePanelGeo, outTotemWhiteMat);
  outWhitePanelSouth.position.set(-0.227, 0.88, 0);
  outWhitePanelSouth.rotation.y = Math.PI / 2;
  outTotemGroup.add(outWhitePanelNorth, outWhitePanelSouth);
  // Crisp "OUT <<<" (North face, Photo 4) & "OUT >>" (South face, Photo 5) decals mounted flush on the raised white panels
  const outFaceNorth = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.44, 0.64)), outTotemPanelNorthMat);
  outFaceNorth.position.set(0.242, 1.44, -0.075);
  outFaceNorth.rotation.y = Math.PI / 2;
  const outFaceSouth = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.44, 0.64)), outTotemPanelSouthMat);
  outFaceSouth.position.set(-0.242, 1.44, -0.075);
  outFaceSouth.rotation.y = -Math.PI / 2;
  // Circular UNIKOM crest + white "UNIKOM" lettering on upper royal-blue curved header (both faces)
  const outHeaderNorth = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.4, 0.44)), outTotemHeaderMat);
  outHeaderNorth.position.set(0.214, 2.34, 0.02);
  outHeaderNorth.rotation.y = Math.PI / 2;
  const outHeaderSouth = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.4, 0.44)), outTotemHeaderMat);
  outHeaderSouth.position.set(-0.214, 2.34, 0.02);
  outHeaderSouth.rotation.y = -Math.PI / 2;
  outTotemGroup.add(outFaceNorth, outFaceSouth, outHeaderNorth, outHeaderSouth);
  gardenGroup.add(outTotemGroup);

  // Wide Seamless North Basement OUT Ramp ("lorong ke atas": warm-tan chevron foreground apron + smooth pillar zone + concrete ramp sloping down into dark undercroft, Photos 2–5!)
  const northExitGroup = new THREE.Group();
  northExitGroup.name = 'UnikomSmartNorthBasementExitRamp';

  const neSteps = 32;
  const nePos: number[] = [];
  const neNorm: number[] = [];
  const neUvs: number[] = [];
  const neIdx: number[] = [];
  for (let i = 0; i <= neSteps; i += 1) {
    const t = i / neSteps;
    const rx = -47.15 - t * 20.85; // Flush at Jl. Dipati Ukur (-47.15) deep into dark basement undercroft (-68.0)!
    // Foreground chevron apron transitions smoothly into descent right past the sidewalk (t = 0.05..0.52, x = -48.20..-58.00),
    // reaching full basement depth SW_Y - 2.625 right at the canopy entry (x = -58.00) -> 2.67m-2.835m vertical clearance under canopy/beam!
    const rampSlopeT = Math.max(0, Math.min(1, (t - 0.05) / 0.47));
    const smoothSlope = rampSlopeT * rampSlopeT * (3 - 2 * rampSlopeT);
    const ry = SW_Y + 0.025 - smoothSlope * 2.65;
    const curveT = Math.max(0, Math.min(1, (t - 0.4) / 0.6));
    const curveEase = curveT * curveT * (3 - 2 * curveT);
    const curveNorthT = Math.max(0, Math.min(1, (t - 0.52) / 0.48));
    const curveNorthEase = curveNorthT * curveNorthT * (3 - 2 * curveNorthT);
    const zSouth = -116.25 + curveEase * 3.25; // Flush against Lion & lobby driveway (-116.25), curving smoothly LEFT (+Z) to -113.00!
    const zNorth = -122.15 + curveNorthEase * 3.45; // Generous space right of BOTH pillars (-122.15 -> -120.63 at rear pillar -> -118.70 deep tunnel)!
    nePos.push(rx, ry, zSouth, rx, ry, zNorth);
    neNorm.push(0, 0.98, 0, 0, 0.98, 0);
    // Clean 0..1 UVs matching the 1024x512 warm-chevron-to-dark-undercroft canvas texture
    neUvs.push(t, 0, t, 1);
    if (i < neSteps) {
      const b = i * 2;
      neIdx.push(b, b + 1, b + 2, b + 1, b + 3, b + 2);
    }
  }
  const northExitGeo = trackGeo(new THREE.BufferGeometry());
  northExitGeo.setAttribute('position', new THREE.Float32BufferAttribute(nePos, 3));
  northExitGeo.setAttribute('normal', new THREE.Float32BufferAttribute(neNorm, 3));
  northExitGeo.setAttribute('uv', new THREE.Float32BufferAttribute(neUvs, 2));
  northExitGeo.setIndex(neIdx);
  northExitGeo.computeVertexNormals();
  const northExitRampMesh = new THREE.Mesh(northExitGeo, northExitChevronMat);
  northExitRampMesh.name = 'UnikomSmartNorthExitRampDeck';
  northExitRampMesh.receiveShadow = true;
  northExitGroup.add(northExitRampMesh);

  // 2 compact black CCTV security cameras tucked under the level SW_Y + 0.42 North tower white soffit
  for (const [cx, cz, ry] of [
    [-58.15, -117.2, 0.2],
    [-59.2, -118.86, -1.3],
  ] as const) {
    const camMount = addBox(northExitGroup, 0.05, 0.12, 0.05, cx, SW_Y + 0.3, cz, darkMetalMat);
    camMount.rotation.y = ry;
    const camBody = addBox(northExitGroup, 0.18, 0.08, 0.08, cx + 0.05, SW_Y + 0.24, cz, darkMetalMat);
    camBody.rotation.y = ry;
    camBody.rotation.z = -0.25;
  }

  // Front Prominent Square Two-Tone Structural Concrete Pillar standing inside the lowered basement portal (exact center position x=-58.55, z=-117.65, touching soffit at SW_Y + 0.42 with ZERO gap!)
  addBox(northExitGroup, 0.78, 1.35, 0.78, -58.55, SW_Y - 1.975, -117.65, rampRetainConcreteMat, undefined, true);
  addBox(northExitGroup, 0.78, 1.72, 0.78, -58.55, SW_Y - 0.44, -117.65, innerColumnWhiteMat, undefined, true);
  // 2nd Rear Square Off-White Structural Concrete Pillar supporting rear North corner of cantilevered podium (exact reference photo!)
  addBox(northExitGroup, 0.76, 3.07, 0.76, -62.6, SW_Y - 1.115, -118.55, innerColumnWhiteMat, undefined, true);
  // Iconic Grey Steel Wire-Mesh Security Gate ("pagar besi kawat abu-abu") aligned smoothly along the curved stone retaining curb!
  const exitGateGroup = new THREE.Group();
  exitGateGroup.name = 'UnikomSmartNorthExitWireGate';
  exitGateGroup.position.set(-59.5, SW_Y - 0.65, -121.55);
  exitGateGroup.rotation.y = 0.34;
  const gateW = 2.35;
  const gateH = 2.15;
  // Tubular steel perimeter frame + center crossbars
  addBox(exitGateGroup, gateW, 0.075, 0.075, 0, gateH * 0.5, 0, silverAluMat, undefined, true);
  addBox(exitGateGroup, gateW, 0.075, 0.075, 0, -gateH * 0.5, 0, silverAluMat, undefined, true);
  addBox(exitGateGroup, gateW, 0.06, 0.06, 0, 0, 0, silverAluMat);
  addBox(exitGateGroup, 0.075, gateH, 0.075, -gateW * 0.5, 0, 0, silverAluMat, undefined, true);
  addBox(exitGateGroup, 0.075, gateH, 0.075, gateW * 0.5, 0, 0, silverAluMat, undefined, true);
  addBox(exitGateGroup, 0.06, gateH, 0.06, 0, 0, 0, silverAluMat);
  // Grey wire-mesh vertical & horizontal lattice bars
  for (let gx = -gateW * 0.5 + 0.14; gx < gateW * 0.5 - 0.08; gx += 0.14) {
    if (Math.abs(gx) < 0.05) continue;
    addBox(exitGateGroup, 0.016, gateH - 0.08, 0.016, gx, 0, 0, rampRetainConcreteMat);
  }
  for (let gy = -gateH * 0.5 + 0.14; gy < gateH * 0.5 - 0.08; gy += 0.14) {
    if (Math.abs(gy) < 0.05) continue;
    addBox(exitGateGroup, gateW - 0.08, 0.016, 0.016, 0, gy, 0, rampRetainConcreteMat);
  }
  // Sturdy steel hinge post anchored into rocky North retaining wall
  addBox(exitGateGroup, 0.11, gateH + 0.55, 0.11, gateW * 0.5 + 0.05, -0.22, 0, rampRetainConcreteMat);
  northExitGroup.add(exitGateGroup);

  // Underground Dark Shadowed Basement Undercroft STRICTLY UNDERNEATH Smart Building (x = -58.2..-68.0, z = -112.2..-118.8, y = SW_Y - 2.68 .. SW_Y + 0.40)
  // ZERO above-ground black box sticking out North past z = -118.8 — keeps z = -118.8..-122.4 100% OPEN TO BLUE SKY!
  addBox(northExitGroup, 9.8, 0.14, 6.6, -63.1, SW_Y + 0.34, -115.5, basementCeilingMat);
  addBox(northExitGroup, 0.28, 3.1, 6.64, -68.0, SW_Y - 1.13, -115.5, basementWallMat);
  // Subtle recessed interior ceiling light far back inside left-curved underground undercroft
  addBox(northExitGroup, 1.2, 0.05, 0.2, -65.5, SW_Y + 0.22, -115.2, basementLampMat);

  // ONE Single Continuous Smooth Curved 2-Tone Left Retaining Wall running unbroken from sidewalk (-48.2) past Lion (-53.4) curving LEFT under building (-68.0) — ZERO choppy overlapping boxes!
  const southFullLeftCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-48.2, SW_Y, -116.25),
    new THREE.Vector3(-53.4, SW_Y, -116.25),
    new THREE.Vector3(-58.2, SW_Y, -115.75),
    new THREE.Vector3(-63.0, SW_Y, -114.6),
    new THREE.Vector3(-68.0, SW_Y, -113.0),
  ]);
  const southLowerConcreteMesh = new THREE.Mesh(
    buildSmoothSmartWallRibbon(
      southFullLeftCurve,
      26,
      0.2,
      () => SW_Y - 2.75,
      () => SW_Y - 0.85,
      6.0,
      1.2
    ),
    innerColumnWhiteMat
  );
  southLowerConcreteMesh.receiveShadow = true;
  northExitGroup.add(southLowerConcreteMesh);
  // Upper volcanic stone coping strictly along exterior left bank (x = -48.2..-58.2, flush with driveway & inner grass edge at SW_Y + 0.04!)
  const southExteriorUpperCurve = new THREE.QuadraticBezierCurve3(
    new THREE.Vector3(-48.2, SW_Y, -116.25),
    new THREE.Vector3(-53.4, SW_Y, -116.25),
    new THREE.Vector3(-58.2, SW_Y, -115.75)
  );
  const southExteriorUpperMesh = new THREE.Mesh(
    buildSmoothSmartWallRibbon(
      southExteriorUpperCurve,
      16,
      0.21,
      () => SW_Y - 0.85,
      () => SW_Y + 0.04,
      4.0,
      0.8
    ),
    cliffRockMat
  );
  southExteriorUpperMesh.receiveShadow = true;
  northExitGroup.add(southExteriorUpperMesh);
  // Upper dark curved wall strictly underneath the Smart Building (x <= -58.2)
  const southInnerUpperCurve = new THREE.QuadraticBezierCurve3(
    new THREE.Vector3(-58.2, SW_Y, -115.75),
    new THREE.Vector3(-63.0, SW_Y, -114.6),
    new THREE.Vector3(-68.0, SW_Y, -113.0)
  );
  const southInnerUpperMesh = new THREE.Mesh(
    buildSmoothSmartWallRibbon(
      southInnerUpperCurve,
      14,
      0.2,
      () => SW_Y - 0.85,
      () => SW_Y + 0.42,
      3.5,
      1.0
    ),
    basementWallMat
  );
  northExitGroup.add(southInnerUpperMesh);

  // ONE Continuous Sweeping Curved Volcanic Natural-Stone Retaining Wall (ZERO sharp boxy step next to wire-mesh gate!)
  const northFullRetainCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-48.2, SW_Y, -122.25),
    new THREE.Vector3(-53.2, SW_Y, -122.1),
    new THREE.Vector3(-58.2, SW_Y, -121.85),
    new THREE.Vector3(-62.5, SW_Y, -120.55),
    new THREE.Vector3(-67.8, SW_Y, -118.7),
  ]);
  const northRetainTopY = (t: number): number => {
    // Smooth organic curved downward slope from SW_Y + 0.56 (street mouth) into SW_Y - 1.35 beneath the wire-mesh gate
    const u = Math.max(0, Math.min(1, t / 0.56));
    const ease = u * u * (3 - 2 * u);
    return SW_Y + 0.56 - ease * 1.91;
  };
  const northFullRetainMesh = new THREE.Mesh(
    buildSmoothSmartWallRibbon(
      northFullRetainCurve,
      32,
      0.28,
      () => SW_Y - 2.75,
      northRetainTopY,
      7.2,
      1.4
    ),
    cliffRockMat
  );
  northFullRetainMesh.castShadow = true;
  northFullRetainMesh.receiveShadow = true;
  northExitGroup.add(northFullRetainMesh);

  // Organic natural coping boulders & botanical tropical ferns crowning the curved stone planter curb (t = 0.03..0.52)
  const outPlanterRng = createRng(8247);
  for (let i = 0; i < 34; i += 1) {
    const t = 0.03 + (i / 33) * 0.49;
    const pt = northFullRetainCurve.getPoint(t);
    const topY = northRetainTopY(t);
    if (i % 3 === 0) {
      const boulder = new THREE.Mesh(cliffBoulderGeo, cliffRockMat);
      boulder.position.set(pt.x, topY - 0.05, pt.z - 0.08);
      boulder.rotation.set(0.2, i * 0.8, 0.15);
      boulder.scale.set(0.62 + outPlanterRng() * 0.32, 0.32 + outPlanterRng() * 0.2, 0.52 + outPlanterRng() * 0.26);
      northExitGroup.add(boulder);
    }
    const plantMat =
      i % 8 === 0
        ? cliffBurgundyMat
        : i % 5 === 0
          ? cliffDryFernMat
          : i % 3 === 0
            ? cliffLeafSageMat
            : i % 2 === 0
              ? cliffLeafMidMat
              : cliffLeafDarkMat;
    const bush = new THREE.Mesh(cliffLeafGeo, plantMat);
    bush.position.set(
      pt.x + (outPlanterRng() - 0.5) * 0.28,
      topY + 0.14 + outPlanterRng() * 0.22,
      pt.z - 0.34 - outPlanterRng() * 0.48
    );
    bush.rotation.y = outPlanterRng() * Math.PI * 2;
    bush.scale.set(0.65 + outPlanterRng() * 0.65, 0.52 + outPlanterRng() * 0.48, 0.65 + outPlanterRng() * 0.58);
    northExitGroup.add(bush);
  }

  // Continuous Curved Volcanic Stone Cap sealing the entire sloped terrace pocket between northFullRetainCurve & upperCliffCurve (ZERO boxy corner shelves or gaps!)
  const pocketSegs = 28;
  const pocketPos: number[] = [];
  const pocketNorm: number[] = [];
  const pocketUv: number[] = [];
  for (let i = 0; i < pocketSegs; i += 1) {
    const t0 = i / pocketSegs;
    const t1 = (i + 1) / pocketSegs;
    const f0 = northFullRetainCurve.getPoint(t0);
    const f1 = northFullRetainCurve.getPoint(t1);
    const b0 = upperCliffCurve.getPoint(Math.min(1, t0 * 1.05));
    const b1 = upperCliffCurve.getPoint(Math.min(1, t1 * 1.05));
    const y0 = northRetainTopY(t0) - 0.04;
    const y1 = northRetainTopY(t1) - 0.04;
    const verts: Array<[number, number, number]> = [
      [f0.x, y0, f0.z],
      [b0.x, y0, b0.z],
      [b1.x, y1, b1.z],
      [f0.x, y0, f0.z],
      [b1.x, y1, b1.z],
      [f1.x, y1, f1.z],
    ];
    for (const [vx, vy, vz] of verts) {
      pocketPos.push(vx, vy, vz);
      pocketNorm.push(0, 1, 0);
      pocketUv.push((vx + 68) * 0.45, (vz + 124.5) * 0.45);
    }
  }
  const northGatePocketCapGeo = trackGeo(new THREE.BufferGeometry());
  northGatePocketCapGeo.setAttribute('position', new THREE.Float32BufferAttribute(pocketPos, 3));
  northGatePocketCapGeo.setAttribute('normal', new THREE.Float32BufferAttribute(pocketNorm, 3));
  northGatePocketCapGeo.setAttribute('uv', new THREE.Float32BufferAttribute(pocketUv, 2));
  const northGatePocketCapMesh = new THREE.Mesh(northGatePocketCapGeo, cliffRockMat);
  northGatePocketCapMesh.receiveShadow = true;
  northExitGroup.add(northGatePocketCapMesh);

  // Solid weathered concrete sidewalk apron sealing the entire zone between OUT ramp (-122.15), West sidewalk (-47.20), and Gang Kecil (-124.55) — ZERO ground pit!
  addBox(
    northExitGroup,
    1.85,
    0.16,
    2.68,
    -48.075,
    SW_Y - 0.08,
    -123.42,
    rampRetainConcreteMat,
    'UnikomSmartNorthExitSidewalkApron',
    false
  );
  // Closed volcanic-stone East end-cap wall + organic coping boulders & variegated plants sealing the raised planter pocket right behind the UNIKOM OUT totem (Photo 5!)
  addBox(northExitGroup, 0.34, 0.68, 2.12, -48.25, SW_Y + 0.28, -123.26, cliffRockMat, undefined, true);
  for (const [bx, by, bz, sx, sy, sz] of [
    [-48.22, SW_Y + 0.56, -122.42, 0.62, 0.34, 0.56],
    [-48.28, SW_Y + 0.58, -123.08, 0.58, 0.36, 0.62],
    [-48.32, SW_Y + 0.6, -123.78, 0.64, 0.38, 0.58],
  ] as const) {
    const capBoulder = new THREE.Mesh(cliffBoulderGeo, cliffRockMat);
    capBoulder.position.set(bx, by, bz);
    capBoulder.rotation.set(0.18, bz * 0.7, 0.12);
    capBoulder.scale.set(sx, sy, sz);
    capBoulder.castShadow = true;
    capBoulder.receiveShadow = true;
    northExitGroup.add(capBoulder);
  }
  for (const [px, pz, matIdx] of [
    [-48.45, -122.65, 0],
    [-48.72, -122.95, 1],
    [-48.38, -123.35, 2],
    [-48.68, -123.58, 0],
    [-48.26, -122.45, 1],
  ] as const) {
    const pMat = matIdx === 0 ? cliffBurgundyMat : matIdx === 1 ? cliffLeafMidMat : cliffLeafSageMat;
    const tuft = new THREE.Mesh(cliffLeafGeo, pMat);
    tuft.position.set(px, SW_Y + 0.72, pz);
    tuft.rotation.y = (px + pz) * 1.3;
    tuft.scale.set(0.76, 0.58, 0.74);
    northExitGroup.add(tuft);
  }

  // Embedded natural volcanic rock accents grounding the curved lower shelf behind the wire-mesh gate
  for (const [bx, by, bz, sx, sy, sz, ry] of [
    [-60.8, SW_Y - 1.38, -122.0, 0.95, 0.34, 0.78, 0.4],
    [-62.0, SW_Y - 1.34, -121.3, 1.05, 0.38, 0.85, 1.1],
    [-59.8, SW_Y - 1.36, -122.6, 0.88, 0.34, 0.82, 2.0],
    [-61.8, SW_Y - 1.32, -122.2, 1.12, 0.42, 0.9, 2.7],
  ] as const) {
    const shelfRock = new THREE.Mesh(cliffBoulderGeo, cliffRockMat);
    shelfRock.position.set(bx, by, bz);
    shelfRock.rotation.set(0.12, ry, 0.08);
    shelfRock.scale.set(sx, sy, sz);
    shelfRock.receiveShadow = true;
    northExitGroup.add(shelfRock);
  }

  gardenGroup.add(northExitGroup);

  // Photos 2, 3, 4 right: Colossal North-Side "UNIKOM" Accreditation Billboard (exact 3:2 aspect matching Image 1 & 2!)
  const northBillboardGroup = new THREE.Group();
  northBillboardGroup.name = 'UnikomSmartNorthBillboard';
  northBillboardGroup.position.set(-55.4, SW_Y + 9.4, -124.5);
  northBillboardGroup.rotation.y = 0.14;
  addBox(northBillboardGroup, 14.1, 9.5, 0.24, 0, 0, 0, steelTrussMat, undefined, true);
  const nbFace = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(13.8, 9.2)),
    northBillboardMat
  );
  nbFace.name = 'UnikomSmartNorthBillboardPoster';
  nbFace.position.set(0, 0, 0.14);
  northBillboardGroup.add(nbFace);
  for (let tx = -6.0; tx <= 6.0; tx += 3.0) {
    addBox(northBillboardGroup, 0.14, 9.7, 0.95, tx, 0, -0.5, steelTrussMat);
  }
  for (const ty of [-3.6, -1.2, 1.2, 3.6]) {
    addBox(northBillboardGroup, 14.1, 0.14, 0.95, 0, ty, -0.5, steelTrussMat);
  }
  // 3 angled black top billboard floodlights jutting forward matching Image 2
  for (const lx of [-4.6, 0, 4.6]) {
    const arm = addBox(northBillboardGroup, 0.08, 0.08, 1.35, lx, 4.95, 0.62, darkMetalMat);
    arm.rotation.x = 0.24;
    addBox(northBillboardGroup, 0.42, 0.14, 0.24, lx, 4.78, 1.25, darkMetalMat);
  }
  gardenGroup.add(northBillboardGroup);

  let disposed = false;
  const canLoadExternalPoster =
    typeof window !== 'undefined' &&
    typeof document !== 'undefined' &&
    !/jsdom/i.test(navigator.userAgent || '');
  if (canLoadExternalPoster) {
    const posterLoader = new THREE.TextureLoader();
    posterLoader.load(
      UNIKOM_NORTH_BILLBOARD_POSTER_URL,
      (loadedTex) => {
        if (disposed) {
          loadedTex.dispose();
          return;
        }
        loadedTex.colorSpace = THREE.SRGBColorSpace;
        loadedTex.anisotropy = 8;
        loadedTex.needsUpdate = true;
        trackTex(loadedTex);
        northBillboardMat.map = loadedTex;
        northBillboardMat.needsUpdate = true;
      },
      undefined,
      () => {
        // Keep procedural fallback texture on network error
      }
    );

    const landmarkGltfLoader = new GLTFLoader();
    // Load open-source Poly by Google Lion statue GLB onto Golden Stone Lion pedestal facing East (+X) toward Jl. Dipati Ukur
    landmarkGltfLoader.load(
      UNIKOM_LION_MODEL_URL,
      (gltf) => {
        if (disposed) return;
        const lionRoot = gltf.scene;
        lionRoot.traverse((child) => {
          if (child instanceof THREE.Mesh) {
            trackGeo(child.geometry);
            child.material = stoneLionMat;
            child.castShadow = true;
            child.receiveShadow = true;
          }
        });
        const rawBox = new THREE.Box3().setFromObject(lionRoot);
        const rawSize = rawBox.getSize(new THREE.Vector3());
        const scale = rawSize.z > 0.001 ? 1.52 / rawSize.z : 1;
        lionRoot.scale.setScalar(scale);
        // Lion head is along +Z -> rotate +90deg Y so it faces +X (East toward Jl. Dipati Ukur)
        lionRoot.rotation.y = Math.PI / 2;
        lionRoot.updateMatrixWorld(true);
        const fittedBox = new THREE.Box3().setFromObject(lionRoot);
        const center = fittedBox.getCenter(new THREE.Vector3());
        lionRoot.position.set(-center.x, 0.92 - fittedBox.min.y, -center.z);
        lionGroup.remove(lionFallbackGroup);
        lionGroup.add(lionRoot);
      },
      undefined,
      () => {
        // Keep procedural fallback lion on network error
      }
    );

    // Load open-source Poly by Google Eagle statue GLB onto rocky cliff crest perched above the wire-mesh gate
    landmarkGltfLoader.load(
      UNIKOM_EAGLE_MODEL_URL,
      (gltf) => {
        if (disposed) return;
        const eagleRoot = gltf.scene;
        eagleRoot.traverse((child) => {
          if (child instanceof THREE.Mesh) {
            trackGeo(child.geometry);
            if (Array.isArray(child.material)) {
              child.material.forEach((m) => trackMat(m));
            } else if (child.material) {
              trackMat(child.material);
            }
            child.castShadow = true;
            child.receiveShadow = true;
          }
        });
        const rawBox = new THREE.Box3().setFromObject(eagleRoot);
        const rawSize = rawBox.getSize(new THREE.Vector3());
        const scale = rawSize.y > 0.001 ? 1.48 / rawSize.y : 1;
        eagleRoot.scale.setScalar(scale);
        // Perched eagle faces +Z -> rotate +90deg Y inside eagleGroup so it faces East/South-East out over the ramp!
        eagleRoot.rotation.y = Math.PI / 2;
        eagleRoot.updateMatrixWorld(true);
        const fittedBox = new THREE.Box3().setFromObject(eagleRoot);
        const center = fittedBox.getCenter(new THREE.Vector3());
        eagleRoot.position.set(0.08 - center.x, 0.42 - fittedBox.min.y, -center.z);
        eagleGroup.remove(eagleFallbackGroup);
        eagleGroup.add(eagleRoot);
      },
      undefined,
      () => {
        // Keep procedural fallback eagle on network error
      }
    );
  }

  // 1:1 North neighbor block past UNIKOM Smart Building exit: Gang Kecil + 3-Story Harald Barbershop / Eatery + Cuanki/Cakue Carts (shifted -1.4m North for extra OUT ramp breathing room!)
  const northNeighbor = buildUnikomNorthNeighborBlock({ groundY: SW_Y });
  northNeighbor.group.position.z = -1.4;
  gardenGroup.add(northNeighbor.group);
  smartGroup.add(gardenGroup);

  const dispose = () => {
    disposed = true;
    northNeighbor.dispose();
    geometries.forEach((g) => g.dispose());
    materials.forEach((m) => m.dispose());
    textures.forEach((t) => t.dispose());
  };

  return {
    group: smartGroup,
    update: updateSmartFlags,
    dispose,
  };
}
