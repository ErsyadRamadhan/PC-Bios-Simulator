import * as THREE from 'three';
import type { OpenSourceCarVariant } from './OpenSourceCarLoader';
import type { OpenSourceBikeVariant } from './OpenSourceMotorcycleLoader';

export interface UnikomMiracleOptions {
  groundY: number;
  grassMat?: THREE.Material;
}

export interface MiracleCarSlot {
  carRoot: THREE.Group;
  fallbackGroup: THREE.Group;
  variant: OpenSourceCarVariant;
  bodyHex: number;
  targetLength: number;
}

export interface MiracleBikeSlot {
  bikeRoot: THREE.Group;
  fallbackGroup: THREE.Group;
  variant: OpenSourceBikeVariant;
  bodyHex: number;
  leanZ?: number;
}

export interface UnikomMiracleHandle {
  group: THREE.Group;
  carSlots: MiracleCarSlot[];
  bikeSlots: MiracleBikeSlot[];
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

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
): void {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

/**
 * Iconic UNIKOM Miracle forecourt paving (Photos 1, 3, 4):
 * dark natural split Bandung andesite cobbles framed by bold white concrete grid bands.
 */
function createMiracleCobbleGridTexture(): {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} | null {
  const diff = makeCanvas(512, 512);
  const bump = makeCanvas(512, 512);
  if (!diff || !bump) return null;

  const { ctx } = diff;
  const { ctx: bctx } = bump;
  const rng = createRng(9124);

  // Dark mortar base
  ctx.fillStyle = '#3b3e42';
  ctx.fillRect(0, 0, 512, 512);
  bctx.fillStyle = '#303030';
  bctx.fillRect(0, 0, 512, 512);

  // Irregular split andesite stone cobbles inside each square cell
  const cell = 256;
  const band = 26;
  for (let gy = 0; gy < 2; gy += 1) {
    for (let gx = 0; gx < 2; gx += 1) {
      const x0 = gx * cell + band * 0.5;
      const y0 = gy * cell + band * 0.5;
      const span = cell - band;

      // Fill interior with irregular cobble tiles
      const subRows = 5;
      const subCols = 5;
      const sw = span / subCols;
      const sh = span / subRows;
      for (let r = 0; r < subRows; r += 1) {
        for (let c = 0; c < subCols; c += 1) {
          const jx = (rng() - 0.5) * 6;
          const jy = (rng() - 0.5) * 6;
          const px = x0 + c * sw + 3 + jx * 0.35;
          const py = y0 + r * sh + 3 + jy * 0.35;
          const pw = sw - 6;
          const ph = sh - 6;
          const shade = 78 + Math.floor(rng() * 44);
          const warm = Math.floor(rng() * 10) - 3;
          ctx.fillStyle = `rgb(${shade + warm}, ${shade + Math.floor(warm * 0.7)}, ${shade + 2})`;
          ctx.fillRect(px, py, pw, ph);

          const bVal = 155 + Math.floor(rng() * 65);
          bctx.fillStyle = `rgb(${bVal}, ${bVal}, ${bVal})`;
          bctx.fillRect(px, py, pw, ph);
        }
      }
    }
  }

  // Crisp weathered white concrete grid bands separating cobble squares
  ctx.fillStyle = '#e5e7ea';
  bctx.fillStyle = '#c8c8c8';
  for (const pos of [0, 256]) {
    ctx.fillRect(0, pos - band * 0.5, 512, band);
    ctx.fillRect(pos - band * 0.5, 0, band, 512);
    bctx.fillRect(0, pos - band * 0.5, 512, band);
    bctx.fillRect(pos - band * 0.5, 0, band, 512);
  }
  // Wrap bottom & right half-bands cleanly for seamless repeat
  ctx.fillRect(0, 512 - band * 0.5, 512, band * 0.5);
  ctx.fillRect(512 - band * 0.5, 0, band * 0.5, 512);

  // Weathered dust, tire scuffs & subtle stone grain across grid
  for (let i = 0; i < 1400; i += 1) {
    const v = 90 + Math.floor(rng() * 90);
    ctx.fillStyle = `rgba(${v}, ${v - 2}, ${v - 5}, 0.14)`;
    ctx.fillRect(rng() * 512, rng() * 512, 2 + rng() * 4, 2 + rng() * 3);
  }

  return {
    map: configureRepeatTex(diff.canvas, 3.6, 13.5, true),
    bumpMap: configureRepeatTex(bump.canvas, 3.6, 13.5, false),
  };
}

/**
 * Weathered Bandung white painted neoclassical concrete stucco with subtle
 * formwork seams and soft tropical rain-streak patina (Photos 1-4).
 */
function createWeatheredWhitePlasterTexture(): {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} | null {
  const diff = makeCanvas(512, 512);
  const bump = makeCanvas(512, 512);
  if (!diff || !bump) return null;

  const { ctx } = diff;
  const { ctx: bctx } = bump;
  const rng = createRng(4117);

  ctx.fillStyle = '#eef0ed';
  ctx.fillRect(0, 0, 512, 512);
  bctx.fillStyle = '#808080';
  bctx.fillRect(0, 0, 512, 512);

  // Soft vertical tropical weathering streaks
  for (let i = 0; i < 42; i += 1) {
    const sx = rng() * 512;
    const sw = 8 + rng() * 28;
    const grad = ctx.createLinearGradient(sx, 0, sx, 512);
    grad.addColorStop(0, 'rgba(130, 136, 132, 0.12)');
    grad.addColorStop(0.5, 'rgba(145, 148, 142, 0.05)');
    grad.addColorStop(1, 'rgba(120, 124, 118, 0.1)');
    ctx.fillStyle = grad;
    ctx.fillRect(sx, 0, sw, 512);
  }

  // Subtle architectural horizontal rustication seams
  ctx.strokeStyle = 'rgba(148, 154, 160, 0.24)';
  ctx.lineWidth = 2;
  for (let y = 64; y < 512; y += 64) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(512, y);
    ctx.stroke();
  }

  // Fine plaster stucco grain
  for (let i = 0; i < 4800; i += 1) {
    const x = rng() * 512;
    const y = rng() * 512;
    const g = 212 + Math.floor(rng() * 34);
    ctx.fillStyle = `rgba(${g}, ${g}, ${g - 2}, 0.18)`;
    ctx.fillRect(x, y, 2, 2);

    const bv = 112 + Math.floor(rng() * 32);
    bctx.fillStyle = `rgb(${bv},${bv},${bv})`;
    bctx.fillRect(x, y, 2, 2);
  }

  return {
    map: configureRepeatTex(diff.canvas, 2.2, 2.2, true),
    bumpMap: configureRepeatTex(bump.canvas, 2.2, 2.2, false),
  };
}

/**
 * Dark charcoal-tinted architectural office window glass with sky reflection,
 * subtle dark tree-canopy shadow at bottom, and clean aluminum interior blinds hint.
 */
function createMiracleWindowGlassTexture(): THREE.CanvasTexture | null {
  const c = makeCanvas(256, 256);
  if (!c) return null;
  const { canvas, ctx } = c;

  const grad = ctx.createLinearGradient(0, 0, 256, 256);
  grad.addColorStop(0, '#2a3c4d');
  grad.addColorStop(0.45, '#1c2a38');
  grad.addColorStop(0.78, '#131d27');
  grad.addColorStop(1, '#1a2723');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  // Soft diagonal daylight cloud sheen
  ctx.fillStyle = 'rgba(205, 228, 245, 0.18)';
  ctx.beginPath();
  ctx.moveTo(0, 28);
  ctx.lineTo(256, 0);
  ctx.lineTo(256, 74);
  ctx.lineTo(0, 120);
  ctx.closePath();
  ctx.fill();

  // Subtle horizontal interior blind lines
  ctx.fillStyle = 'rgba(255, 255, 255, 0.04)';
  for (let y = 16; y < 140; y += 14) {
    ctx.fillRect(10, y, 236, 3);
  }

  // Faint lower tree silhouette reflection
  const treeGrad = ctx.createLinearGradient(0, 180, 0, 256);
  treeGrad.addColorStop(0, 'rgba(18, 34, 24, 0)');
  treeGrad.addColorStop(1, 'rgba(12, 28, 18, 0.45)');
  ctx.fillStyle = treeGrad;
  ctx.fillRect(0, 180, 256, 76);

  return configureClampTex(canvas);
}

/**
 * Frosted glass-block column texture for Gedung Miracle center tower (Photos 1, 3, 4).
 */
function createGlassBlockTexture(): THREE.CanvasTexture | null {
  const c = makeCanvas(128, 256);
  if (!c) return null;
  const { canvas, ctx } = c;

  ctx.fillStyle = '#dde5ea';
  ctx.fillRect(0, 0, 128, 256);

  const cols = 3;
  const rows = 8;
  const cw = 128 / cols;
  const ch = 256 / rows;
  for (let r = 0; r < rows; r += 1) {
    for (let col = 0; col < cols; col += 1) {
      const x = col * cw;
      const y = r * ch;
      ctx.fillStyle = (r + col) % 2 === 0 ? '#aebfc9' : '#becfd9';
      ctx.fillRect(x + 3, y + 3, cw - 6, ch - 6);
      // Inner frosted pillow refraction
      ctx.fillStyle = 'rgba(255, 255, 255, 0.52)';
      ctx.fillRect(x + 6, y + 6, cw - 14, 5);
      ctx.fillStyle = 'rgba(42, 62, 78, 0.25)';
      ctx.fillRect(x + 5, y + ch - 8, cw - 10, 4);
    }
  }
  return configureClampTex(canvas);
}

/**
 * Dark rough-cut Bandung andesite stone wall texture for basement ramp & planter curbs.
 */
function createDarkAndesiteStoneTexture(): THREE.CanvasTexture | null {
  const c = makeCanvas(256, 256);
  if (!c) return null;
  const { canvas, ctx } = c;
  const rng = createRng(7715);

  ctx.fillStyle = '#333638';
  ctx.fillRect(0, 0, 256, 256);

  const rowH = 22;
  for (let r = 0; r < 12; r += 1) {
    let cx = -(r % 2) * 28;
    while (cx < 256) {
      const w = 36 + Math.floor(rng() * 34);
      const tone = 44 + Math.floor(rng() * 30);
      ctx.fillStyle = `rgb(${tone + 2}, ${tone + 3}, ${tone})`;
      ctx.fillRect(cx + 1, r * rowH + 1, w - 2, rowH - 2);
      cx += w;
    }
  }
  return configureRepeatTex(canvas, 3, 1.5, true);
}

/**
 * Photo 1 & 2 exact BNI UNIKOM bank branch fascia:
 * Left half clean white with stylized orange-teal BNI wave emblem + bold teal "BNI";
 * Right half vibrant BNI corporate orange with subtle white "UNIKOM" text.
 */
function createBniStorefrontFasciaTexture(): THREE.CanvasTexture | null {
  const c = makeCanvas(1024, 256);
  if (!c) return null;
  const { canvas, ctx } = c;

  // Left crisp white zone
  ctx.fillStyle = '#f3f4f6';
  ctx.fillRect(0, 0, 512, 256);
  // Right corporate BNI orange zone
  ctx.fillStyle = '#f05a22';
  ctx.fillRect(512, 0, 512, 256);

  // Subtle top highlight lip
  ctx.fillStyle = 'rgba(255, 255, 255, 0.22)';
  ctx.fillRect(0, 0, 1024, 14);

  // Stylized BNI orange-teal ribbon icon (left of BNI text)
  const ix = 76;
  const iy = 62;
  drawRoundedRect(ctx, ix, iy, 128, 132, 16);
  ctx.fillStyle = '#f05a22';
  ctx.fill();
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.moveTo(ix + 18, iy + 96);
  ctx.quadraticCurveTo(ix + 64, iy + 22, ix + 110, iy + 96);
  ctx.moveTo(ix + 24, iy + 52);
  ctx.quadraticCurveTo(ix + 64, iy + 112, ix + 104, iy + 48);
  ctx.stroke();

  // Deep teal bold "BNI" wordmark
  ctx.fillStyle = '#005e6a';
  ctx.font = '900 132px "Segoe UI", Arial, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('BNI', 224, 132);

  // Subtle white "UNIKOM" sub-label on right orange half (Photo 1 & 2!)
  ctx.fillStyle = '#ffffff';
  ctx.font = '700 34px "Segoe UI", Arial, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText('UNIKOM', 964, 206);

  return configureClampTex(canvas);
}

/**
 * Photo 2 left: BNI ATM booth fascia with dark-blue horizontal stripe & network icons.
 */
function createBniAtmFasciaTexture(): THREE.CanvasTexture | null {
  const c = makeCanvas(512, 192);
  if (!c) return null;
  const { canvas, ctx } = c;

  ctx.fillStyle = '#eef2f5';
  ctx.fillRect(0, 0, 512, 192);
  ctx.fillStyle = '#0f5298';
  ctx.fillRect(0, 96, 512, 34);

  ctx.fillStyle = '#005e6a';
  ctx.font = '900 62px Arial, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('BNI', 34, 52);
  ctx.fillStyle = '#f05a22';
  ctx.font = '900 42px Arial, sans-serif';
  ctx.fillText('ATM CENTER', 164, 56);

  // Bottom mini network badges (ATM Bersama / Prima / Link / Mastercard / Visa)
  const badges = ['#1d4ed8', '#dc2626', '#f59e0b', '#059669', '#0284c7', '#7c3aed'];
  for (let i = 0; i < badges.length; i += 1) {
    ctx.fillStyle = badges[i];
    ctx.fillRect(28 + i * 74, 144, 58, 30);
  }
  return configureClampTex(canvas);
}

/**
 * Photo 2 far-left: Tall vertical sidewalk "BNI ATM" street pylon sign.
 */
function createBniAtmPylonTexture(): THREE.CanvasTexture | null {
  const c = makeCanvas(256, 640);
  if (!c) return null;
  const { canvas, ctx } = c;

  ctx.fillStyle = '#f3f4f6';
  ctx.fillRect(0, 0, 256, 640);

  // Top orange BNI logo square
  drawRoundedRect(ctx, 44, 34, 168, 152, 18);
  ctx.fillStyle = '#f05a22';
  ctx.fill();
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.moveTo(68, 140);
  ctx.quadraticCurveTo(128, 56, 188, 140);
  ctx.stroke();

  ctx.fillStyle = '#005e6a';
  ctx.font = '900 84px Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('BNI', 128, 258);

  // Middle dark-teal ATM stripe
  ctx.fillStyle = '#005e6a';
  ctx.fillRect(0, 326, 256, 108);
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 66px Arial, sans-serif';
  ctx.fillText('ATM', 128, 382);

  // Bottom payment badges
  const cols = ['#1d4ed8', '#dc2626', '#f59e0b', '#16a34a'];
  for (let i = 0; i < 4; i += 1) {
    ctx.fillStyle = cols[i];
    ctx.fillRect(24 + (i % 2) * 108, 466 + Math.floor(i / 2) * 68, 96, 52);
  }

  return configureClampTex(canvas);
}

/**
 * Photo 1 & 2 exact giant dark-navy "UTV" Campus TV Billboard ("Sekilas Hanya di... UTV"):
 * studio radial glow, top social bar, left & right presenter groups, bold UTV emblem.
 */
function createUtvBillboardTexture(): THREE.CanvasTexture | null {
  const c = makeCanvas(1024, 384);
  if (!c) return null;
  const { canvas, ctx } = c;

  // Deep studio navy-blue radial glow
  const bg = ctx.createRadialGradient(512, 195, 36, 512, 195, 520);
  bg.addColorStop(0, '#5ea8dc');
  bg.addColorStop(0.36, '#1f4f82');
  bg.addColorStop(0.78, '#102948');
  bg.addColorStop(1, '#09192e');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 1024, 384);

  // Top dark social-media header bar
  ctx.fillStyle = 'rgba(7, 19, 36, 0.72)';
  ctx.fillRect(0, 0, 1024, 42);
  ctx.fillStyle = '#cbd5e1';
  ctx.font = '600 18px Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('utv.id   •   @utvofficial.id   •   UTV Televisi Indonesia', 512, 22);

  // Stylized presenter figures on left (4 presenters) and right (4 presenters)
  const drawPresenter = (px: number, py: number, scale: number, suitHex: string) => {
    // Shoulders & blazer
    ctx.fillStyle = suitHex;
    ctx.beginPath();
    ctx.ellipse(px, py + 78 * scale, 42 * scale, 64 * scale, 0, Math.PI, Math.PI * 2);
    ctx.fill();
    // Shirt collar V
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.moveTo(px - 12 * scale, py + 22 * scale);
    ctx.lineTo(px + 12 * scale, py + 22 * scale);
    ctx.lineTo(px, py + 54 * scale);
    ctx.closePath();
    ctx.fill();
    // Head
    ctx.fillStyle = '#deb18c';
    ctx.beginPath();
    ctx.arc(px, py - 4 * scale, 22 * scale, 0, Math.PI * 2);
    ctx.fill();
    // Hair cap
    ctx.fillStyle = '#1e1b18';
    ctx.beginPath();
    ctx.arc(px, py - 10 * scale, 22 * scale, Math.PI, Math.PI * 2);
    ctx.fill();
  };

  drawPresenter(82, 185, 1.05, '#1e293b');
  drawPresenter(162, 174, 1.12, '#e2e8f0');
  drawPresenter(248, 178, 1.08, '#991b1b');
  drawPresenter(328, 186, 1.02, '#1d4ed8');

  drawPresenter(712, 184, 1.02, '#334155');
  drawPresenter(792, 176, 1.1, '#94a3b8');
  drawPresenter(874, 174, 1.08, '#cbd5e1');
  drawPresenter(950, 186, 1.04, '#1e3a5f');

  // Small circular program/talent badges along bottom left & right (Photo 1 & 2!)
  for (let i = 0; i < 4; i += 1) {
    for (const baseX of [136, 738]) {
      const bx = baseX + i * 44;
      ctx.fillStyle = '#dc2626';
      ctx.beginPath();
      ctx.arc(bx, 336, 18, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#f1f5f9';
      ctx.beginPath();
      ctx.arc(bx, 336, 13, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Center tagline + UTV glowing wordmark
  ctx.fillStyle = '#e0f2fe';
  ctx.font = 'italic 700 32px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('Sekilas Hanya di...', 512, 128);

  ctx.font = '900 108px "Segoe UI", Arial, sans-serif';
  ctx.fillStyle = '#0ea5e9';
  ctx.fillText('U', 452, 226);
  ctx.fillStyle = '#facc15';
  ctx.fillText('TV', 552, 226);

  ctx.fillStyle = '#bae6fd';
  ctx.font = '700 22px Arial, sans-serif';
  ctx.fillText('TELEVISI KAMPUS UNIKOM BANDUNG', 512, 312);

  return configureClampTex(canvas);
}

/**
 * Photo 3 & 4 exact "UNIKOM UNGGUL / BEBAS ASAP ROKOK / NO SMOKING AREA !!!" banner.
 */
function createNoSmokingBannerTexture(): THREE.CanvasTexture | null {
  const c = makeCanvas(768, 192);
  if (!c) return null;
  const { canvas, ctx } = c;

  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(0, 0, 768, 192);
  ctx.strokeStyle = '#dc2626';
  ctx.lineWidth = 10;
  ctx.strokeRect(8, 8, 752, 176);

  // Subtle sky-blue header wash
  const grad = ctx.createLinearGradient(0, 0, 0, 125);
  grad.addColorStop(0, '#dbeafe');
  grad.addColorStop(1, '#ffffff');
  ctx.fillStyle = grad;
  ctx.fillRect(14, 14, 740, 112);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#1d4ed8';
  ctx.font = '900 38px Arial, sans-serif';
  ctx.fillText('UNIKOM UNGGUL', 318, 48);
  ctx.fillStyle = '#1e40af';
  ctx.font = '900 42px Arial, sans-serif';
  ctx.fillText('BEBAS ASAP ROKOK', 318, 98);

  ctx.fillStyle = '#dc2626';
  ctx.font = '900 40px Arial, sans-serif';
  ctx.fillText('NO SMOKING AREA !!!', 318, 148);

  // Crisp red no-smoking circle icon on right
  const cx = 668;
  const cy = 96;
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(cx, cy, 56, 0, Math.PI * 2);
  ctx.fill();
  // Cigarette graphic
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(cx - 34, cy - 6, 48, 12);
  ctx.fillStyle = '#f59e0b';
  ctx.fillRect(cx + 14, cy - 6, 18, 12);
  // Red prohibition ring + slash
  ctx.strokeStyle = '#dc2626';
  ctx.lineWidth = 12;
  ctx.beginPath();
  ctx.arc(cx, cy, 54, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(cx - 38, cy - 38);
  ctx.lineTo(cx + 38, cy + 38);
  ctx.stroke();

  return configureClampTex(canvas);
}

/**
 * Photo 3 & 4 far-right vertical blue & gold "PIQIE" UNIKOM core values pillar banner.
 */
function createPiqieBannerTexture(): THREE.CanvasTexture | null {
  const c = makeCanvas(384, 896);
  if (!c) return null;
  const { canvas, ctx } = c;

  const grad = ctx.createLinearGradient(0, 0, 0, 896);
  grad.addColorStop(0, '#1e3a8a');
  grad.addColorStop(0.62, '#172554');
  grad.addColorStop(1, '#1d4ed8');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 384, 896);

  // Top tiny circular UNIKOM & Kampus Merdeka emblems
  for (let i = 0; i < 4; i += 1) {
    ctx.fillStyle = i % 2 === 0 ? '#facc15' : '#38bdf8';
    ctx.beginPath();
    ctx.arc(96 + i * 64, 52, 20, 0, Math.PI * 2);
    ctx.fill();
  }

  // Bold gold "PIQIE" heading
  ctx.fillStyle = '#facc15';
  ctx.font = '900 84px "Segoe UI", Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('PIQIE', 192, 134);

  // Gold horizontal divider bar
  ctx.fillStyle = '#facc15';
  ctx.fillRect(32, 186, 320, 6);

  // 5 UNIKOM Core Values
  const lines = [
    '• PROFESSIONALISM',
    '• INTEGRITY',
    '• QUALITY',
    '• INFORMATION',
    '  TECHNOLOGY',
    '• EXCELLENCE',
  ];
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 28px Arial, sans-serif';
  ctx.textAlign = 'left';
  lines.forEach((line, idx) => {
    const ly = 236 + idx * 54;
    ctx.fillText(line, 28, ly);
    if (idx !== 3) {
      ctx.fillStyle = 'rgba(250, 204, 21, 0.35)';
      ctx.fillRect(28, ly + 26, 328, 2);
      ctx.fillStyle = '#ffffff';
    }
  });

  // Lower campus student graphic card
  drawRoundedRect(ctx, 24, 580, 336, 260, 18);
  ctx.fillStyle = '#3b82f6';
  ctx.fill();
  // Stylized student silhouettes in UNIKOM blazers
  ctx.fillStyle = '#1e3a8a';
  ctx.beginPath();
  ctx.ellipse(126, 780, 56, 72, 0, Math.PI, Math.PI * 2);
  ctx.ellipse(258, 780, 56, 72, 0, Math.PI, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e5b893';
  ctx.beginPath();
  ctx.arc(126, 682, 32, 0, Math.PI * 2);
  ctx.arc(258, 682, 32, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#18181b';
  ctx.beginPath();
  ctx.arc(126, 672, 32, Math.PI, Math.PI * 2);
  ctx.arc(258, 672, 32, Math.PI, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#facc15';
  ctx.font = '900 26px Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('UNIKOM BANDUNG', 192, 868);

  return configureClampTex(canvas);
}

/**
 * Photo 3 & 4 iconic white-and-blue curved "UNIKOM IN >>>" driveway totem face.
 */
function createUnikomInTotemTexture(): THREE.CanvasTexture | null {
  const c = makeCanvas(384, 768);
  if (!c) return null;
  const { canvas, ctx } = c;

  ctx.fillStyle = '#f1f5f9';
  ctx.fillRect(0, 0, 384, 768);

  // Subtle curved royal-blue top accent arch
  ctx.fillStyle = '#1452b8';
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(384, 0);
  ctx.lineTo(384, 210);
  ctx.quadraticCurveTo(192, 130, 0, 210);
  ctx.closePath();
  ctx.fill();

  // Circular blue & gold UNIKOM emblem
  ctx.fillStyle = '#facc15';
  ctx.beginPath();
  ctx.arc(192, 112, 62, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#0f3f94';
  ctx.beginPath();
  ctx.arc(192, 112, 48, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#facc15';
  ctx.beginPath();
  ctx.arc(192, 112, 22, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#0f3f94';
  ctx.font = '900 40px Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('UNIKOM', 192, 256);

  // Bold "IN" + ">>>" arrows
  ctx.fillStyle = '#0b2c68';
  ctx.font = '900 132px "Segoe UI", Arial, sans-serif';
  ctx.fillText('IN', 192, 464);

  ctx.fillStyle = '#1452b8';
  ctx.font = '900 84px Arial, sans-serif';
  ctx.fillText('>>>', 192, 578);

  // Bottom blue accent bar
  ctx.fillStyle = '#1452b8';
  ctx.fillRect(0, 712, 384, 56);

  return configureClampTex(canvas);
}

/**
 * Photo 2 far-left wall: tall vibrant UNIKOM faculties/accreditation mural banner.
 */
function createSouthWallBannerTexture(): THREE.CanvasTexture | null {
  const c = makeCanvas(512, 768);
  if (!c) return null;
  const { canvas, ctx } = c;

  ctx.fillStyle = '#1e40af';
  ctx.fillRect(0, 0, 512, 768);
  ctx.strokeStyle = '#facc15';
  ctx.lineWidth = 14;
  ctx.strokeRect(10, 10, 492, 748);

  // Grid of faculty/accreditation badges matching Photo 2 left wall banner
  const cols = 3;
  const rows = 4;
  const cw = 452 / cols;
  const ch = 680 / rows;
  const badgeColors = ['#2563eb', '#dc2626', '#059669', '#d97706', '#7c3aed', '#0284c7'];
  for (let r = 0; r < rows; r += 1) {
    for (let col = 0; col < cols; col += 1) {
      const bx = 30 + col * cw + 6;
      const by = 44 + r * ch + 6;
      drawRoundedRect(ctx, bx, by, cw - 12, ch - 14, 14);
      ctx.fillStyle = badgeColors[(r * cols + col) % badgeColors.length];
      ctx.fill();
      ctx.fillStyle = '#facc15';
      ctx.beginPath();
      ctx.arc(bx + (cw - 12) * 0.5, by + 56, 32, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(bx + 18, by + 108, cw - 48, 12);
      ctx.fillRect(bx + 26, by + 128, cw - 64, 10);
    }
  }
  return configureClampTex(canvas);
}

/**
 * Helper to create true 3D extruded geometric block letters (U, T, V, N, I, K, M)
 * centered horizontally around x = 0, resting on y = 0..h, depth along Z.
 */
function createBlockLetterShape(letter: string, w: number, h: number): THREE.Shape {
  const s = new THREE.Shape();
  const hw = w * 0.5;
  const t = Math.min(w * 0.28, h * 0.22); // stroke thickness

  switch (letter) {
    case 'U': {
      s.moveTo(-hw, h);
      s.lineTo(-hw + t, h);
      s.lineTo(-hw + t, t * 1.15);
      s.quadraticCurveTo(-hw + t, t * 0.85, 0, t * 0.85);
      s.quadraticCurveTo(hw - t, t * 0.85, hw - t, t * 1.15);
      s.lineTo(hw - t, h);
      s.lineTo(hw, h);
      s.lineTo(hw, t * 1.1);
      s.quadraticCurveTo(hw, 0, 0, 0);
      s.quadraticCurveTo(-hw, 0, -hw, t * 1.1);
      s.closePath();
      break;
    }
    case 'T': {
      s.moveTo(-hw, h);
      s.lineTo(hw, h);
      s.lineTo(hw, h - t);
      s.lineTo(t * 0.52, h - t);
      s.lineTo(t * 0.52, 0);
      s.lineTo(-t * 0.52, 0);
      s.lineTo(-t * 0.52, h - t);
      s.lineTo(-hw, h - t);
      s.closePath();
      break;
    }
    case 'V': {
      s.moveTo(-hw, h);
      s.lineTo(-hw + t * 1.05, h);
      s.lineTo(0, t * 1.25);
      s.lineTo(hw - t * 1.05, h);
      s.lineTo(hw, h);
      s.lineTo(t * 0.52, 0);
      s.lineTo(-t * 0.52, 0);
      s.closePath();
      break;
    }
    case 'N': {
      s.moveTo(-hw, 0);
      s.lineTo(-hw, h);
      s.lineTo(-hw + t * 0.95, h);
      s.lineTo(hw - t * 0.9, t * 1.7);
      s.lineTo(hw - t * 0.9, h);
      s.lineTo(hw, h);
      s.lineTo(hw, 0);
      s.lineTo(hw - t * 0.95, 0);
      s.lineTo(-hw + t * 0.9, h - t * 1.7);
      s.lineTo(-hw + t * 0.9, 0);
      s.closePath();
      break;
    }
    case 'I': {
      const ihw = t * 0.58;
      s.moveTo(-ihw, 0);
      s.lineTo(ihw, 0);
      s.lineTo(ihw, h);
      s.lineTo(-ihw, h);
      s.closePath();
      break;
    }
    case 'K': {
      s.moveTo(-hw, 0);
      s.lineTo(-hw, h);
      s.lineTo(-hw + t, h);
      s.lineTo(-hw + t, h * 0.58);
      s.lineTo(hw - t * 0.9, h);
      s.lineTo(hw, h);
      s.lineTo(-hw + t * 1.55, h * 0.5);
      s.lineTo(hw, 0);
      s.lineTo(hw - t * 0.95, 0);
      s.lineTo(-hw + t, h * 0.42);
      s.lineTo(-hw + t, 0);
      s.closePath();
      break;
    }
    case 'M': {
      const mhw = hw * 1.08;
      s.moveTo(-mhw, 0);
      s.lineTo(-mhw, h);
      s.lineTo(-mhw + t * 0.95, h);
      s.lineTo(0, h * 0.42);
      s.lineTo(mhw - t * 0.95, h);
      s.lineTo(mhw, h);
      s.lineTo(mhw, 0);
      s.lineTo(mhw - t * 0.85, 0);
      s.lineTo(mhw - t * 0.85, h * 0.68);
      s.lineTo(0, h * 0.18);
      s.lineTo(-mhw + t * 0.85, h * 0.68);
      s.lineTo(-mhw + t * 0.85, 0);
      s.closePath();
      break;
    }
    default: {
      s.moveTo(-hw, 0);
      s.lineTo(hw, 0);
      s.lineTo(hw, h);
      s.lineTo(-hw, h);
      s.closePath();
    }
  }
  return s;
}

/**
 * Builds the photorealistic 1:1 **Gedung Miracle UNIKOM** (`UnikomMiracleWing`, z = -26.5 .. -63.8)
 * along Jl. Dipati Ukur, matching all 4 Google Street View reference photos.
 */
export function buildUnikomMiracleBuilding(
  options: UnikomMiracleOptions
): UnikomMiracleHandle {
  const { groundY: SW_Y } = options;
  const miracleGroup = new THREE.Group();
  miracleGroup.name = 'UnikomMiracleWing';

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
    radialSegments = 8,
    castShadow = false
  ): THREE.Mesh => {
    const dir = new THREE.Vector3().subVectors(p2, p1);
    const len = Math.max(0.001, dir.length());
    const mesh = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(rTop, rBot, len, radialSegments)),
      mat
    );
    mesh.position.copy(p1).add(p2).multiplyScalar(0.5);
    mesh.quaternion.setFromUnitVectors(upVec, dir.normalize());
    mesh.castShadow = castShadow;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  };

  // =========================================================================
  // 1. PROCEDURAL PBR TEXTURES & ARCHITECTURAL MATERIALS
  // =========================================================================
  const cobbleGridTex = createMiracleCobbleGridTexture();
  if (cobbleGridTex) {
    trackTex(cobbleGridTex.map);
    trackTex(cobbleGridTex.bumpMap);
  }
  const whitePlasterTex = createWeatheredWhitePlasterTexture();
  if (whitePlasterTex) {
    trackTex(whitePlasterTex.map);
    trackTex(whitePlasterTex.bumpMap);
  }
  const windowGlassTex = trackTex(createMiracleWindowGlassTexture());
  const glassBlockTex = trackTex(createGlassBlockTexture());
  const andesiteTex = trackTex(createDarkAndesiteStoneTexture());
  const bniFasciaTex = trackTex(createBniStorefrontFasciaTexture());
  const bniAtmFasciaTex = trackTex(createBniAtmFasciaTexture());
  const bniAtmPylonTex = trackTex(createBniAtmPylonTexture());
  const utvBillboardTex = trackTex(createUtvBillboardTexture());
  const noSmokingTex = trackTex(createNoSmokingBannerTexture());
  const piqieTex = trackTex(createPiqieBannerTexture());
  const inTotemTex = trackTex(createUnikomInTotemTexture());
  const southBannerTex = trackTex(createSouthWallBannerTexture());

  const whiteStuccoMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: whitePlasterTex?.map ?? undefined,
      bumpMap: whitePlasterTex?.bumpMap ?? undefined,
      bumpScale: 0.015,
      roughness: 0.72,
      metalness: 0.02,
    })
  );
  const warmCorniceMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xe6e8e4, roughness: 0.68, metalness: 0.03 })
  );
  const brightWhiteTrimMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xf4f6f8, roughness: 0.56, metalness: 0.04 })
  );
  const cobbleGridMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: cobbleGridTex?.map ?? undefined,
      bumpMap: cobbleGridTex?.bumpMap ?? undefined,
      bumpScale: 0.032,
      roughness: 0.88,
      metalness: 0.03,
    })
  );
  const andesiteMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: andesiteTex ?? undefined,
      roughness: 0.9,
      metalness: 0.04,
    })
  );
  const rampConcreteMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x9fa5ac, roughness: 0.92, metalness: 0.02 })
  );
  const windowGlassMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      map: windowGlassTex ?? undefined,
      roughness: 0.1,
      metalness: 0.42,
      clearcoat: 0.85,
      clearcoatRoughness: 0.12,
    })
  );
  const lobbyDarkGlassMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0x16222e,
      roughness: 0.12,
      metalness: 0.45,
      clearcoat: 0.8,
    })
  );
  const glassBlockMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: glassBlockTex ?? undefined,
      roughness: 0.28,
      metalness: 0.16,
    })
  );
  const silverAluMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xcbd2db, roughness: 0.28, metalness: 0.72 })
  );
  const darkMetalMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x1e242c, roughness: 0.54, metalness: 0.52 })
  );
  const bronzeCladMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x615044, roughness: 0.48, metalness: 0.34 })
  );
  const zincRoofMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xb6bec7, roughness: 0.56, metalness: 0.28 })
  );
  const acUnitMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xe5e7eb, roughness: 0.52, metalness: 0.18 })
  );
  const utvBlueMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x1461b8, roughness: 0.28, metalness: 0.22 })
  );
  const utvGoldMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xf2b318, roughness: 0.3, metalness: 0.22 })
  );
  const unikomBlueMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x0e56b4, roughness: 0.28, metalness: 0.24 })
  );
  const bniOrangeMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xf05a22, roughness: 0.38, metalness: 0.1 })
  );
  const bniWoodWarmMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x9b6637,
      emissive: 0x5c3615,
      emissiveIntensity: 0.28,
      roughness: 0.55,
    })
  );
  const warmLobbyGlowMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfff0c8,
      emissive: 0xffd78a,
      emissiveIntensity: 0.95,
      roughness: 0.25,
    })
  );
  const bniFasciaMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: bniFasciaTex ?? undefined,
      roughness: 0.34,
      metalness: 0.08,
    })
  );
  const bniAtmFasciaMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: bniAtmFasciaTex ?? undefined,
      roughness: 0.36,
      metalness: 0.08,
    })
  );
  const bniAtmPylonMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: bniAtmPylonTex ?? undefined,
      roughness: 0.34,
      metalness: 0.1,
    })
  );
  const utvBillboardMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: utvBillboardTex ?? undefined,
      roughness: 0.4,
      metalness: 0.06,
    })
  );
  const noSmokingMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: noSmokingTex ?? undefined,
      roughness: 0.44,
    })
  );
  const piqieMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: piqieTex ?? undefined,
      roughness: 0.4,
    })
  );
  const inTotemMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: inTotemTex ?? undefined,
      roughness: 0.32,
      metalness: 0.06,
    })
  );
  const southBannerMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: southBannerTex ?? undefined,
      roughness: 0.46,
    })
  );
  const coneOrangeMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xea580c, roughness: 0.42 })
  );
  const bonsaiDarkMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x2c6d2c, roughness: 0.82 })
  );
  const bonsaiLightMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x478c3a, roughness: 0.78 })
  );
  const trunkMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x4e3c2d, roughness: 0.9 })
  );
  const grassMat =
    options.grassMat ??
    trackMat(new THREE.MeshStandardMaterial({ color: 0x3f7d38, roughness: 0.9 }));
  const redFlagMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.65 })
  );
  const pkdVestMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xd9f99d,
      emissive: 0x84cc16,
      emissiveIntensity: 0.25,
      roughness: 0.55,
    })
  );
  const redBatonMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xef4444,
      emissive: 0xdc2626,
      emissiveIntensity: 0.6,
      roughness: 0.35,
    })
  );
  const skinMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xc6936b, roughness: 0.76 })
  );
  const hairBlackMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.85 })
  );
  const flannelRedMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x991b1b, roughness: 0.84 })
  );
  const shirtBlueMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x93c5fd, roughness: 0.78 })
  );
  const denimMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x3b5984, roughness: 0.85 })
  );
  const khakiMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xa89b84, roughness: 0.86 })
  );
  const rubberTireMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x17191d, roughness: 0.92 })
  );

  // Helper: Sculpted tiered Bandung bonsai topiary (Photos 1 & 4)
  const addTieredBonsai = (
    parent: THREE.Object3D,
    x: number,
    y: number,
    z: number,
    scale = 1.0
  ) => {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    const trunk = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.11 * scale, 0.2 * scale, 1.3 * scale, 7)),
      trunkMat
    );
    trunk.position.y = 0.62 * scale;
    trunk.castShadow = true;
    g.add(trunk);

    const pads: [number, number, number, number][] = [
      [0, 0.95, 0.44, 0.86],
      [-0.5, 1.25, -0.2, 0.68],
      [0.48, 1.48, 0.24, 0.64],
      [0.04, 1.88, -0.06, 0.76],
      [-0.22, 2.3, 0.12, 0.5],
    ];
    pads.forEach(([px, py, pz, r], idx) => {
      const pad = new THREE.Mesh(
        trackGeo(new THREE.SphereGeometry(r * scale, 10, 7)),
        idx % 2 === 0 ? bonsaiDarkMat : bonsaiLightMat
      );
      pad.scale.set(1.26, 0.46, 1.26);
      pad.position.set(px * scale, py * scale, pz * scale);
      pad.castShadow = true;
      pad.receiveShadow = true;
      g.add(pad);
    });
    parent.add(g);
  };

  // Helper: Recessed realistic 2-pane aluminum sliding window (Floors 2-4) or 3-unit clerestory (Floor 5)
  const addMiracleWindowBay = (
    parent: THREE.Object3D,
    frontX: number,
    centerZ: number,
    baySpanZ: number,
    floorY: number,
    isClerestory: boolean,
    tiltVents = false
  ) => {
    if (isClerestory) {
      const step = baySpanZ * 0.29;
      const winW = Math.min(1.08, baySpanZ * 0.22);
      for (let i = 0; i < 3; i += 1) {
        const dz = (i - 1) * step;
        // Molded white outer frame + sill
        addBox(parent, 0.14, 1.34, winW + 0.18, frontX + 0.06, floorY + 1.28, centerZ + dz, brightWhiteTrimMat);
        addBox(parent, 0.2, 0.12, winW + 0.28, frontX + 0.09, floorY + 0.58, centerZ + dz, warmCorniceMat);
        // Dark window pane (optionally tilted open like awning vent in Photos 1 & 2!)
        const pane = addBox(
          parent,
          0.08,
          1.12,
          winW,
          frontX + 0.11,
          floorY + 1.28,
          centerZ + dz,
          windowGlassMat
        );
        if (tiltVents && i !== 1) {
          pane.rotation.z = -0.22;
          pane.position.x += 0.07;
        }
        // Aluminum top/bottom/side frame trim
        addBox(parent, 0.1, 0.05, winW + 0.04, frontX + 0.12, floorY + 1.84, centerZ + dz, silverAluMat);
        addBox(parent, 0.1, 0.05, winW + 0.04, frontX + 0.12, floorY + 0.72, centerZ + dz, silverAluMat);
      }
    } else {
      const winW = baySpanZ * 0.74;
      const winH = 1.66;
      const cy = floorY + 1.56;
      // Classical molded header cornice, side casings & projecting lower sill
      addBox(parent, 0.22, 0.16, winW + 0.48, frontX + 0.1, cy + winH * 0.5 + 0.14, centerZ, warmCorniceMat);
      addBox(parent, 0.18, 0.14, winW + 0.36, frontX + 0.09, cy - winH * 0.5 - 0.12, centerZ, warmCorniceMat);
      addBox(parent, 0.14, winH + 0.18, winW + 0.22, frontX + 0.06, cy, centerZ, brightWhiteTrimMat);
      // Recessed tinted window glass
      addBox(parent, 0.1, winH, winW, frontX + 0.11, cy, centerZ, windowGlassMat);
      // Crisp silver aluminum perimeter frame + center vertical sliding mullion
      addBox(parent, 0.13, winH + 0.02, 0.08, frontX + 0.13, cy, centerZ, silverAluMat);
      addBox(parent, 0.13, 0.06, winW + 0.02, frontX + 0.13, cy + winH * 0.5 - 0.02, centerZ, silverAluMat);
      addBox(parent, 0.13, 0.06, winW + 0.02, frontX + 0.13, cy - winH * 0.5 + 0.02, centerZ, silverAluMat);
      addBox(parent, 0.13, winH, 0.06, frontX + 0.13, cy, centerZ - winW * 0.5 + 0.02, silverAluMat);
      addBox(parent, 0.13, winH, 0.06, frontX + 0.13, cy, centerZ + winW * 0.5 - 0.02, silverAluMat);
    }
  };

  // =========================================================================
  // 2. ICONIC COBBLE-AND-WHITE-GRID FORECOURT PLAZA (x = -55.4 .. -47.2, z = -26.4 .. -59.0)
  // =========================================================================
  const forecourtGroup = new THREE.Group();
  forecourtGroup.name = 'UnikomMiracleCobblePlaza';
  addBox(forecourtGroup, 8.6, 0.14, 32.8, -51.5, SW_Y - 0.06, -42.8, cobbleGridMat);
  // Subtle edge granite border strip meeting West sidewalk cleanly at x = -47.2
  addBox(forecourtGroup, 0.18, 0.15, 32.8, -47.29, SW_Y - 0.055, -42.8, warmCorniceMat);
  miracleGroup.add(forecourtGroup);

  // =========================================================================
  // 3. ZONE A — SOUTH / LEFT 3-BAY WING (z = -26.8 .. -42.4, x = -53.8, h = 16.4m)
  //    5 levels: Ground (BNI ATM + BNI Branch) + Floors 2, 3, 4 + Floor 5 Clerestory
  //    Signature 3D "UTV" letters + Giant "UTV" presenter billboard!
  // =========================================================================
  const leftFrontX = -53.8;
  const leftWingH = 16.4;
  addBox(
    miracleGroup,
    18.2,
    leftWingH,
    15.6,
    leftFrontX - 9.1,
    SW_Y + leftWingH * 0.5,
    -34.6,
    whiteStuccoMat,
    'UnikomMiracleLeftWingBody',
    true
  );
  // Heavy stepped neoclassical roof crown entablature + recessed zinc roof
  addBox(miracleGroup, 18.6, 0.34, 16.0, leftFrontX - 9.1, SW_Y + leftWingH + 0.17, -34.6, brightWhiteTrimMat);
  addBox(miracleGroup, 19.0, 0.28, 16.4, leftFrontX - 9.0, SW_Y + leftWingH + 0.48, -34.6, warmCorniceMat);
  addBox(miracleGroup, 16.6, 1.0, 14.0, leftFrontX - 9.8, SW_Y + leftWingH + 1.0, -34.6, zincRoofMat);

  // Horizontal stepped floor stringcourses across all 5 levels
  for (const cy of [3.75, 6.95, 10.15, 13.35, 15.95]) {
    addBox(miracleGroup, 0.28, 0.24, 15.8, leftFrontX + 0.12, SW_Y + cy, -34.6, warmCorniceMat);
  }
  // 4 full-height fluted classical pilasters separating the 3 window bays
  for (const pz of [-27.0, -32.1, -37.2, -42.2]) {
    addBox(miracleGroup, 0.28, leftWingH, 0.44, leftFrontX + 0.12, SW_Y + leftWingH * 0.5, pz, brightWhiteTrimMat);
    addBox(miracleGroup, 0.36, 0.26, 0.56, leftFrontX + 0.14, SW_Y + 15.75, pz, warmCorniceMat);
  }

  // 3 window bays across Floors 2, 3, 4 & Floor 5 Clerestory (tilt vents on left bay like Photos 1 & 2!)
  const leftBayZs = [-29.55, -34.65, -39.75];
  leftBayZs.forEach((bz, idx) => {
    addMiracleWindowBay(miracleGroup, leftFrontX, bz, 4.5, SW_Y + 3.85, false);
    addMiracleWindowBay(miracleGroup, leftFrontX, bz, 4.5, SW_Y + 7.05, false);
    addMiracleWindowBay(miracleGroup, leftFrontX, bz, 4.5, SW_Y + 10.25, false);
    addMiracleWindowBay(miracleGroup, leftFrontX, bz, 4.5, SW_Y + 13.4, true, idx === 0);
  });

  // --- 3A. GROUND FLOOR: BNI ATM BOOTH + BNI UNIKOM BRANCH + CANOPY ---
  const bniGroup = new THREE.Group();
  bniGroup.name = 'UnikomMiracleBniBranch';

  // Far-left BNI ATM glass kiosk projecting forward (z = -27.1 .. -30.2, x = -53.8 .. -51.4)
  addBox(bniGroup, 2.4, 3.25, 3.1, -52.6, SW_Y + 1.625, -28.65, brightWhiteTrimMat, undefined, true);
  // Recessed glass front + warm wood-clad ATM interior glow
  addBox(bniGroup, 0.12, 2.55, 2.65, -51.42, SW_Y + 1.4, -28.65, lobbyDarkGlassMat);
  addBox(bniGroup, 0.15, 2.2, 2.2, -51.62, SW_Y + 1.35, -28.65, bniWoodWarmMat);
  // BNI ATM cantilevered fascia & awning
  addBox(bniGroup, 2.95, 0.68, 3.35, -52.35, SW_Y + 3.38, -28.65, brightWhiteTrimMat, undefined, true);
  const bniAtmFace = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(3.25, 0.64)),
    bniAtmFasciaMat
  );
  bniAtmFace.position.set(-50.85, SW_Y + 3.38, -28.65);
  bniAtmFace.rotation.y = Math.PI / 2;
  bniGroup.add(bniAtmFace);
  // Thin metal rain awning overhanging BNI ATM entrance
  addBox(bniGroup, 1.35, 0.08, 3.55, -50.6, SW_Y + 2.98, -28.65, silverAluMat);

  // Photo 2 far-left: Tall vertical sidewalk "BNI ATM" street pylon sign
  const bniPylon = new THREE.Group();
  bniPylon.name = 'MiracleBniAtmPylon';
  bniPylon.position.set(-48.35, SW_Y, -27.55);
  addBox(bniPylon, 0.16, 4.1, 0.16, 0, 2.05, 0, silverAluMat, undefined, true);
  addBox(bniPylon, 0.24, 2.15, 0.68, 0.06, 2.95, 0, brightWhiteTrimMat, undefined, true);
  const bniPylonFront = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(0.64, 2.05)),
    bniAtmPylonMat
  );
  bniPylonFront.position.set(0.19, 2.95, 0);
  bniPylonFront.rotation.y = Math.PI / 2;
  const bniPylonBack = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(0.64, 2.05)),
    bniAtmPylonMat
  );
  bniPylonBack.position.set(-0.07, 2.95, 0);
  bniPylonBack.rotation.y = -Math.PI / 2;
  bniPylon.add(bniPylonFront, bniPylonBack);
  bniGroup.add(bniPylon);

  // Main Ground Floor Cantilevered Canopy spanning BNI Branch & Right Bay (z = -30.3 .. -42.4)
  addBox(bniGroup, 1.85, 0.72, 12.1, leftFrontX + 0.9, SW_Y + 3.45, -36.35, warmCorniceMat, undefined, true);
  // Exact BNI White-and-Orange Storefront Fascia (z = -30.5 .. -36.8)
  const bniMainFace = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(6.3, 0.72)),
    bniFasciaMat
  );
  bniMainFace.position.set(leftFrontX + 1.84, SW_Y + 3.45, -33.65);
  bniMainFace.rotation.y = Math.PI / 2;
  bniGroup.add(bniMainFace);

  // Recessed BNI Bank Entrance (warm bronze frame, glass doors, vertical orange BNI door pillar, warm interior glow)
  addBox(bniGroup, 0.42, 3.05, 0.56, leftFrontX + 0.95, SW_Y + 1.525, -30.7, bronzeCladMat, undefined, true);
  addBox(bniGroup, 0.42, 3.05, 0.56, leftFrontX + 0.95, SW_Y + 1.525, -36.6, bronzeCladMat, undefined, true);
  addBox(bniGroup, 0.22, 3.0, 5.4, leftFrontX + 0.16, SW_Y + 1.5, -33.65, lobbyDarkGlassMat);
  addBox(bniGroup, 0.08, 2.4, 4.6, leftFrontX + 0.08, SW_Y + 1.5, -33.65, bniWoodWarmMat);
  // Vertical orange BNI pillar beside glass bank door + warm ceiling glow
  addBox(bniGroup, 0.14, 2.35, 0.48, leftFrontX + 0.34, SW_Y + 1.35, -32.2, bniOrangeMat);
  addBox(bniGroup, 0.4, 0.08, 4.8, leftFrontX + 0.85, SW_Y + 3.05, -33.65, warmLobbyGlowMat);

  // Right ground-floor recessed dark lounge bay (z = -37.0 .. -42.2) + outdoor AC condensers on canopy ledge
  addBox(bniGroup, 0.2, 2.95, 4.8, leftFrontX + 0.12, SW_Y + 1.5, -39.6, lobbyDarkGlassMat);
  addBox(bniGroup, 0.24, 0.08, 4.8, leftFrontX + 0.16, SW_Y + 2.95, -39.6, silverAluMat);
  for (const acz of [-38.1, -39.4, -41.4]) {
    addBox(bniGroup, 0.34, 0.54, 0.76, leftFrontX + 0.85, SW_Y + 4.08, acz, acUnitMat, undefined, true);
    const fan = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.18, 0.18, 0.04, 10)),
      darkMetalMat
    );
    fan.rotation.z = Math.PI / 2;
    fan.position.set(leftFrontX + 1.03, SW_Y + 4.08, acz);
    bniGroup.add(fan);
  }
  miracleGroup.add(bniGroup);

  // --- 3B. TRUE 3D EXTRUDED "UTV" CHANNEL LETTERS + GIANT "UTV" PRESENTER BILLBOARD ---
  const utvGroup = new THREE.Group();
  utvGroup.name = 'UnikomMiracleUtvSignage';

  const utvLetters: Array<{ ch: string; z: number; mat: THREE.Material }> = [
    { ch: 'U', z: -32.2, mat: utvBlueMat },
    { ch: 'T', z: -33.75, mat: utvGoldMat },
    { ch: 'V', z: -35.25, mat: utvGoldMat },
  ];
  for (const l of utvLetters) {
    const geo = trackGeo(
      new THREE.ExtrudeGeometry(createBlockLetterShape(l.ch, 1.32, 1.52), {
        depth: 0.24,
        bevelEnabled: true,
        bevelThickness: 0.03,
        bevelSize: 0.025,
        bevelSegments: 2,
      })
    );
    geo.translate(0, 0, -0.12);
    const mesh = new THREE.Mesh(geo, l.mat);
    mesh.position.set(leftFrontX + 1.32, SW_Y + 3.84, l.z);
    mesh.rotation.y = Math.PI / 2;
    mesh.castShadow = true;
    utvGroup.add(mesh);
    // Slim dark steel support legs bracing the 3D letters on the canopy roof
    addBox(utvGroup, 0.32, 0.28, 0.06, leftFrontX + 1.15, SW_Y + 3.94, l.z, darkMetalMat);
  }

  // Giant dark-navy "UTV" presenter billboard spanning above the 3D UTV letters (Photos 1 & 2!)
  addBox(utvGroup, 0.18, 2.38, 7.65, leftFrontX + 0.54, SW_Y + 6.95, -34.0, darkMetalMat, undefined, true);
  const utvBoardFace = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(7.52, 2.28)),
    utvBillboardMat
  );
  utvBoardFace.position.set(leftFrontX + 0.65, SW_Y + 6.95, -34.0);
  utvBoardFace.rotation.y = Math.PI / 2;
  utvGroup.add(utvBoardFace);
  // 4 top billboard floodlight arms + rear steel mounting struts bolted cleanly to facade
  for (const lz of [-31.0, -33.0, -35.0, -37.0]) {
    addBox(utvGroup, 0.55, 0.04, 0.04, leftFrontX + 0.85, SW_Y + 8.18, lz, darkMetalMat);
    addBox(utvGroup, 0.12, 0.08, 0.18, leftFrontX + 1.12, SW_Y + 8.14, lz, darkMetalMat);
    addBox(utvGroup, 0.46, 0.06, 0.06, leftFrontX + 0.23, SW_Y + 7.75, lz, darkMetalMat);
    addBox(utvGroup, 0.46, 0.06, 0.06, leftFrontX + 0.23, SW_Y + 6.15, lz, darkMetalMat);
  }
  miracleGroup.add(utvGroup);

  // Photo 2 far-left: Vibrant UNIKOM faculties/accreditation vertical wall banner on South return wall
  addBox(miracleGroup, 3.2, 5.4, 0.12, -52.2, SW_Y + 6.95, -26.72, darkMetalMat);
  const southBannerFace = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(3.08, 5.28)),
    southBannerMat
  );
  southBannerFace.position.set(-52.2, SW_Y + 6.95, -26.64);
  miracleGroup.add(southBannerFace);

  // =========================================================================
  // 4. ZONE B — CENTER-LEFT RECESSED BAY (z = -42.4 .. -46.8, x = -54.8, h = 15.0m)
  // =========================================================================
  const midFrontX = -54.8;
  const midWingH = 15.0;
  addBox(
    miracleGroup,
    18.5,
    midWingH,
    4.6,
    midFrontX - 9.25,
    SW_Y + midWingH * 0.5,
    -44.6,
    whiteStuccoMat,
    'UnikomMiracleMidLeftBay',
    true
  );
  addBox(miracleGroup, 18.8, 0.38, 4.8, midFrontX - 9.2, SW_Y + midWingH + 0.19, -44.6, warmCorniceMat);
  for (const cy of [3.75, 6.75, 9.75, 12.75, 14.65]) {
    addBox(miracleGroup, 0.24, 0.2, 4.7, midFrontX + 0.1, SW_Y + cy, -44.6, warmCorniceMat);
  }
  // Ground dark lounge glass + Floors 2, 3, 4 horizontal windows + Floor 5 clerestory
  addBox(miracleGroup, 0.18, 2.95, 3.6, midFrontX + 0.08, SW_Y + 1.5, -44.6, lobbyDarkGlassMat);
  addMiracleWindowBay(miracleGroup, midFrontX, -44.6, 3.85, SW_Y + 3.8, false);
  addMiracleWindowBay(miracleGroup, midFrontX, -44.6, 3.85, SW_Y + 6.8, false);
  addMiracleWindowBay(miracleGroup, midFrontX, -44.6, 3.85, SW_Y + 9.8, false);
  addMiracleWindowBay(miracleGroup, midFrontX, -44.6, 3.85, SW_Y + 12.6, true);

  // Lush potted tropical palms tucked in inner corner beside Zone B (Photo 1 center-right!)
  const palmCluster = new THREE.Group();
  palmCluster.position.set(-53.6, SW_Y, -43.2);
  addBox(palmCluster, 0.9, 0.48, 1.5, 0, 0.24, 0, andesiteMat);
  for (let i = 0; i < 6; i += 1) {
    const frond = new THREE.Mesh(
      trackGeo(new THREE.ConeGeometry(0.32, 1.45, 5)),
      i % 2 === 0 ? bonsaiDarkMat : bonsaiLightMat
    );
    frond.position.set((i % 2) * 0.28 - 0.1, 1.15 + (i % 3) * 0.22, (i - 2.5) * 0.22);
    frond.rotation.z = -0.35 - (i % 3) * 0.15;
    palmCluster.add(frond);
  }
  miracleGroup.add(palmCluster);

  // =========================================================================
  // 5. ZONE C — PROJECTING CENTER "The MIRACLE" TOWER & 2-COLUMN PORTICO
  //    (z = -46.8 .. -53.2, front face x = -53.3, height 18.2m)
  // =========================================================================
  const towerFrontX = -53.3;
  const towerZ = -50.0;
  const towerH = 18.2;
  const towerGroup = new THREE.Group();
  towerGroup.name = 'UnikomMiracleCenterTower';

  // Main projecting tower shaft
  addBox(towerGroup, 19.8, towerH, 6.4, towerFrontX - 9.9, SW_Y + towerH * 0.5, towerZ, whiteStuccoMat, undefined, true);
  // Deep 3-tier neoclassical crown entablature & stepped cornice (Photos 1, 3, 4!)
  addBox(towerGroup, 20.2, 0.34, 6.85, towerFrontX - 9.85, SW_Y + towerH - 0.55, towerZ, brightWhiteTrimMat);
  addBox(towerGroup, 20.5, 0.32, 7.15, towerFrontX - 9.75, SW_Y + towerH + 0.05, towerZ, warmCorniceMat);
  addBox(towerGroup, 20.8, 0.36, 7.45, towerFrontX - 9.65, SW_Y + towerH + 0.38, towerZ, brightWhiteTrimMat);
  // Subtle recessed architectural frieze panel at crown
  addBox(towerGroup, 0.16, 1.1, 4.9, towerFrontX + 0.06, SW_Y + 16.95, towerZ, warmCorniceMat);

  // Horizontal rusticated stone bands wrapping all 3 projecting sides of tower
  for (const cy of [4.65, 7.55, 10.45, 13.35, 16.05]) {
    addBox(towerGroup, 2.35, 0.28, 6.66, towerFrontX - 1.0, SW_Y + cy, towerZ, warmCorniceMat);
  }
  // Corner white pilasters flanking the center tower
  for (const cz of [towerZ - 3.02, towerZ + 3.02]) {
    addBox(towerGroup, 0.3, towerH - 0.8, 0.44, towerFrontX + 0.12, SW_Y + (towerH - 0.8) * 0.5, cz, brightWhiteTrimMat);
  }

  // Signature Center Continuous Dark-Glass Vertical Spine (y = 4.65 .. 15.95)
  addBox(towerGroup, 0.22, 11.2, 1.66, towerFrontX + 0.08, SW_Y + 10.3, towerZ, windowGlassMat);
  // Sleek dark-aluminum horizontal spandrel rails & vertical mullions on glass spine
  for (const sy of [5.85, 7.55, 9.0, 10.45, 11.9, 13.35, 14.75]) {
    addBox(towerGroup, 0.26, 0.08, 1.72, towerFrontX + 0.1, SW_Y + sy, towerZ, darkMetalMat);
  }
  for (const sz of [towerZ - 0.84, towerZ + 0.84]) {
    addBox(towerGroup, 0.26, 11.3, 0.08, towerFrontX + 0.1, SW_Y + 10.3, sz, darkMetalMat);
  }

  // Segmented Floor-by-Floor Flanking Frosted Glass-Block Shafts (Photos 1, 3, 4!)
  const gbBands: Array<[number, number]> = [
    [4.88, 2.48],
    [7.78, 2.48],
    [10.68, 2.48],
    [13.58, 2.15],
  ];
  for (const gbz of [towerZ - 1.78, towerZ + 1.78]) {
    for (const [yBot, segH] of gbBands) {
      addBox(
        towerGroup,
        0.16,
        segH,
        0.64,
        towerFrontX + 0.08,
        SW_Y + yBot + segH * 0.5,
        gbz,
        glassBlockMat
      );
      addBox(
        towerGroup,
        0.2,
        0.07,
        0.74,
        towerFrontX + 0.1,
        SW_Y + yBot + segH + 0.03,
        gbz,
        brightWhiteTrimMat
      );
    }
  }

  // Ground-Floor 2-Column Classical Entrance Portico (x = -53.3 .. -49.55, z = -46.6 .. -53.4)
  addBox(towerGroup, 3.85, 0.56, 6.9, towerFrontX + 1.88, SW_Y + 4.22, towerZ, brightWhiteTrimMat, undefined, true);
  addBox(towerGroup, 4.05, 0.18, 7.12, towerFrontX + 1.92, SW_Y + 4.56, towerZ, warmCorniceMat);
  // Warm recessed soffit ceiling glow under portico
  addBox(towerGroup, 2.2, 0.06, 5.2, towerFrontX + 1.65, SW_Y + 3.92, towerZ, warmLobbyGlowMat);

  // 2 Stout Classical Round White Columns with square pedestals & molded capitals
  for (const cz of [towerZ - 2.65, towerZ + 2.65]) {
    addBox(towerGroup, 0.78, 0.42, 0.78, towerFrontX + 3.25, SW_Y + 0.21, cz, warmCorniceMat, undefined, true);
    const col = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.28, 0.31, 3.45, 16)),
      brightWhiteTrimMat
    );
    col.position.set(towerFrontX + 3.25, SW_Y + 2.12, cz);
    col.castShadow = true;
    towerGroup.add(col);
    addBox(towerGroup, 0.76, 0.24, 0.76, towerFrontX + 3.25, SW_Y + 3.84, cz, warmCorniceMat);
  }
  // Recessed deep glass lobby entrance + entry steps
  addBox(towerGroup, 0.22, 3.65, 5.2, towerFrontX + 0.08, SW_Y + 1.85, towerZ, lobbyDarkGlassMat);
  addBox(towerGroup, 0.14, 2.8, 0.08, towerFrontX + 0.18, SW_Y + 1.5, towerZ, silverAluMat);
  addBox(towerGroup, 0.85, 0.16, 4.8, towerFrontX + 0.45, SW_Y + 0.08, towerZ, warmCorniceMat);

  // True 3D Extruded Royal-Blue "UNIK[Crest]M" Roof-of-Portico Letters (Photos 1, 3, 4!)
  const unikomSignGroup = new THREE.Group();
  unikomSignGroup.name = 'UnikomMiraclePortico3DSign';
  const porticoLetterSpecs: Array<{ ch: string; z: number; w: number }> = [
    { ch: 'U', z: towerZ + 2.45, w: 0.78 },
    { ch: 'N', z: towerZ + 1.52, w: 0.78 },
    { ch: 'I', z: towerZ + 0.78, w: 0.46 },
    { ch: 'K', z: towerZ + 0.04, w: 0.78 },
    { ch: 'M', z: towerZ - 2.18, w: 0.94 },
  ];
  for (const pl of porticoLetterSpecs) {
    const geo = trackGeo(
      new THREE.ExtrudeGeometry(createBlockLetterShape(pl.ch, pl.w, 1.04), {
        depth: 0.2,
        bevelEnabled: true,
        bevelThickness: 0.024,
        bevelSize: 0.02,
        bevelSegments: 2,
      })
    );
    geo.translate(0, 0, -0.1);
    const lMesh = new THREE.Mesh(geo, unikomBlueMat);
    lMesh.position.set(towerFrontX + 3.72, SW_Y + 4.66, pl.z);
    lMesh.rotation.y = Math.PI / 2;
    lMesh.castShadow = true;
    unikomSignGroup.add(lMesh);
  }
  // 3D Circular UNIKOM Gold-and-Blue Crest Disc replacing 'O'
  const crestOuter = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.54, 0.54, 0.2, 20)),
    unikomBlueMat
  );
  crestOuter.rotation.z = Math.PI / 2;
  crestOuter.position.set(towerFrontX + 3.72, SW_Y + 5.18, towerZ - 1.02);
  const crestGold = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.41, 0.41, 0.23, 20)),
    utvGoldMat
  );
  crestGold.rotation.z = Math.PI / 2;
  crestGold.position.set(towerFrontX + 3.72, SW_Y + 5.18, towerZ - 1.02);
  const crestInner = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.24, 0.24, 0.25, 16)),
    unikomBlueMat
  );
  crestInner.rotation.z = Math.PI / 2;
  crestInner.position.set(towerFrontX + 3.72, SW_Y + 5.18, towerZ - 1.02);
  unikomSignGroup.add(crestOuter, crestGold, crestInner);
  towerGroup.add(unikomSignGroup);

  // Subtle decorative greenery peeking over portico roof corner (Photo 4!)
  for (let i = 0; i < 4; i += 1) {
    const leaf = new THREE.Mesh(
      trackGeo(new THREE.DodecahedronGeometry(0.28, 0)),
      i % 2 === 0 ? bonsaiDarkMat : bonsaiLightMat
    );
    leaf.position.set(towerFrontX + 2.4 + i * 0.25, SW_Y + 4.82 + (i % 2) * 0.14, towerZ + 2.75);
    towerGroup.add(leaf);
  }
  miracleGroup.add(towerGroup);

  // =========================================================================
  // 6. ZONE D — CENTER-RIGHT BAY (z = -53.2 .. -58.4) + FAR-RIGHT VERTICAL WING (z = -58.4 .. -63.4)
  //    Photo 3 & 4 exact match: NO SMOKING banner, vertical 4-window annex, side AC units & PIQIE pillar!
  // =========================================================================
  const rightBayGroup = new THREE.Group();
  rightBayGroup.name = 'UnikomMiracleRightWings';

  // 6A. Center-Right Recessed Bay (z = -53.2 .. -58.4, front face x = -54.8, h = 15.0m)
  addBox(
    rightBayGroup,
    18.5,
    midWingH,
    5.2,
    midFrontX - 9.25,
    SW_Y + midWingH * 0.5,
    -55.8,
    whiteStuccoMat,
    'UnikomMiracleMainBody',
    true
  );
  addBox(rightBayGroup, 18.8, 0.38, 5.4, midFrontX - 9.2, SW_Y + midWingH + 0.19, -55.8, warmCorniceMat);
  for (const cy of [3.75, 6.75, 9.75, 12.75, 14.65]) {
    addBox(rightBayGroup, 0.24, 0.2, 5.3, midFrontX + 0.1, SW_Y + cy, -55.8, warmCorniceMat);
  }
  // Floors 2, 3, 4 horizontal windows + Floor 5 clerestory
  addMiracleWindowBay(rightBayGroup, midFrontX, -55.8, 4.35, SW_Y + 3.8, false);
  addMiracleWindowBay(rightBayGroup, midFrontX, -55.8, 4.35, SW_Y + 6.8, false);
  addMiracleWindowBay(rightBayGroup, midFrontX, -55.8, 4.35, SW_Y + 9.8, false);
  addMiracleWindowBay(rightBayGroup, midFrontX, -55.8, 4.35, SW_Y + 12.6, true);

  // Ground floor recessed dark lounge glass, low iron safety railing & right-side service door (Photo 3 & 4!)
  addBox(rightBayGroup, 0.2, 2.75, 3.4, midFrontX + 0.08, SW_Y + 1.45, -55.25, lobbyDarkGlassMat);
  addBox(rightBayGroup, 0.16, 2.45, 0.96, midFrontX + 0.1, SW_Y + 1.28, -57.65, brightWhiteTrimMat);
  addBox(rightBayGroup, 0.18, 2.25, 0.78, midFrontX + 0.12, SW_Y + 1.24, -57.65, bronzeCladMat);
  // Low dark-iron balcony/window railing in front of ground lounge glass
  addBox(rightBayGroup, 0.06, 0.06, 3.6, midFrontX + 0.42, SW_Y + 0.72, -55.25, darkMetalMat);
  for (let rz = -56.9; rz <= -53.6; rz += 0.32) {
    addBox(rightBayGroup, 0.03, 0.68, 0.03, midFrontX + 0.42, SW_Y + 0.36, rz, darkMetalMat);
  }
  // Exact white-blue-red "UNIKOM UNGGUL / BEBAS ASAP ROKOK / NO SMOKING AREA !!!" banner (Photos 3 & 4!)
  addBox(rightBayGroup, 0.08, 0.92, 4.55, midFrontX + 0.28, SW_Y + 3.36, -55.8, brightWhiteTrimMat);
  const noSmokeFace = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(4.46, 0.86)),
    noSmokingMat
  );
  noSmokeFace.position.set(midFrontX + 0.34, SW_Y + 3.36, -55.8);
  noSmokeFace.rotation.y = Math.PI / 2;
  rightBayGroup.add(noSmokeFace);
  // Black exterior bundled conduit running along transom above No Smoking banner & down right corner (Photos 3 & 4)
  addBox(rightBayGroup, 0.07, 0.07, 5.2, midFrontX + 0.24, SW_Y + 3.9, -55.8, darkMetalMat);
  addBox(rightBayGroup, 0.07, 3.85, 0.07, midFrontX + 0.24, SW_Y + 1.98, -58.36, darkMetalMat);

  // 6B. Far-Right Vertical-Window Connector Wing (z = -58.4 .. -63.4, set back to x = -55.4, h = 14.0m)
  const farFrontX = -55.4;
  const farH = 14.0;
  addBox(
    rightBayGroup,
    17.6,
    farH,
    5.0,
    farFrontX - 8.8,
    SW_Y + farH * 0.5,
    -60.9,
    whiteStuccoMat,
    'UnikomMiracleFarRightVerticalWing',
    true
  );
  addBox(rightBayGroup, 17.9, 0.3, 5.2, farFrontX - 8.75, SW_Y + farH + 0.15, -60.9, warmCorniceMat);
  // Horizontal floor lines across far-right wing
  for (const cy of [3.55, 6.95, 10.35, 13.75]) {
    addBox(rightBayGroup, 0.2, 0.18, 5.1, farFrontX + 0.08, SW_Y + cy, -60.9, warmCorniceMat);
  }
  // Iconic single central vertical column of 4 stacked tall dark-tinted windows (Photos 3 & 4!)
  for (const wy of [1.75, 5.15, 8.55, 11.95]) {
    addBox(rightBayGroup, 0.14, 2.75, 1.62, farFrontX + 0.06, SW_Y + wy, -60.9, brightWhiteTrimMat);
    addBox(rightBayGroup, 0.16, 2.55, 1.44, farFrontX + 0.1, SW_Y + wy, -60.9, windowGlassMat);
    addBox(rightBayGroup, 0.18, 0.06, 1.46, farFrontX + 0.12, SW_Y + wy, -60.9, darkMetalMat);
  }
  // North return wall side windows + outdoor AC condensers on steel brackets (Photo 4 far right!)
  for (const ay of [5.2, 8.6, 11.8]) {
    addBox(rightBayGroup, 1.85, 1.65, 0.16, farFrontX - 3.6, SW_Y + ay, -63.44, windowGlassMat);
    addBox(rightBayGroup, 0.72, 0.52, 0.34, farFrontX - 2.2, SW_Y + ay - 0.35, -63.56, acUnitMat);
  }
  // Dark basement ventilation grate + small metal gate beneath far-right wing
  addBox(rightBayGroup, 0.18, 1.15, 2.6, farFrontX + 0.1, SW_Y - 0.45, -60.9, darkMetalMat);
  miracleGroup.add(rightBayGroup);

  // =========================================================================
  // 7. GARDEN PLANTER + WROUGHT-IRON FENCE, FLAGPOLE, BASEMENT RAMP,
  //    CURVED "UNIKOM IN >>>" TOTEM & "PIQIE" PILLAR (Photos 1, 3, 4!)
  // =========================================================================
  const landscapeGroup = new THREE.Group();
  landscapeGroup.name = 'UnikomMiracleLandscapingAndRamp';

  // 7A. Raised Dark-Andesite Garden Bed + Tiered Bonsai + Black Wrought-Iron Fence in front of Portico
  addBox(landscapeGroup, 2.1, 0.44, 5.8, -48.6, SW_Y + 0.22, -49.9, andesiteMat, undefined, true);
  addBox(landscapeGroup, 1.75, 0.48, 5.45, -48.6, SW_Y + 0.25, -49.9, grassMat);
  addTieredBonsai(landscapeGroup, -48.6, SW_Y + 0.45, -49.6, 1.08);
  addTieredBonsai(landscapeGroup, -48.55, SW_Y + 0.45, -51.6, 0.72);

  // Ornate low black wrought-iron garden fence wrapping planter curb (Photo 1 right!)
  addBox(landscapeGroup, 0.04, 0.04, 5.86, -47.56, SW_Y + 0.88, -49.9, darkMetalMat);
  addBox(landscapeGroup, 0.04, 0.04, 5.86, -47.56, SW_Y + 0.56, -49.9, darkMetalMat);
  for (let fz = -52.7; fz <= -47.1; fz += 0.35) {
    addBox(landscapeGroup, 0.03, 0.48, 0.03, -47.56, SW_Y + 0.68, fz, darkMetalMat);
  }

  // Silver Flagpole with Red-White Indonesian Flag ("Merah Putih", Photo 4!)
  const flagPole = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.038, 0.058, 8.2, 8)),
    silverAluMat
  );
  flagPole.position.set(-48.5, SW_Y + 4.1, -45.6);
  landscapeGroup.add(flagPole);
  addBox(landscapeGroup, 0.04, 0.38, 1.2, -48.5, SW_Y + 7.9, -46.2, redFlagMat);
  addBox(landscapeGroup, 0.04, 0.38, 1.2, -48.5, SW_Y + 7.52, -46.2, brightWhiteTrimMat);

  // White stainless-steel pedestrian chain bollards lining plaza edge (Photos 3 & 4!)
  for (const bz of [-53.4, -54.8, -56.2, -57.4]) {
    const post = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.032, 0.036, 0.78, 8)),
      silverAluMat
    );
    post.position.set(-48.1, SW_Y + 0.39, bz);
    landscapeGroup.add(post);
  }
  connectSegment(
    landscapeGroup,
    new THREE.Vector3(-48.1, SW_Y + 0.66, -53.4),
    new THREE.Vector3(-48.1, SW_Y + 0.66, -57.4),
    0.012,
    0.012,
    silverAluMat,
    6
  );

  // 7B. Iconic Curved-Top Blue-and-White "UNIKOM IN >>>" Totem Pylon (Photos 3 & 4!)
  const totemGroup = new THREE.Group();
  totemGroup.name = 'UnikomMiracleInTotem';
  totemGroup.position.set(-48.45, SW_Y, -58.45);
  // Dark stone base pedestal
  addBox(totemGroup, 0.68, 0.56, 1.05, 0, 0.28, 0, andesiteMat, undefined, true);
  // Curved-top asymmetrical royal-blue outer body (ExtrudeGeometry)
  const totemShape = new THREE.Shape();
  totemShape.moveTo(-0.48, 0);
  totemShape.lineTo(0.48, 0);
  totemShape.lineTo(0.48, 2.28);
  totemShape.quadraticCurveTo(0.15, 2.66, -0.48, 2.42);
  totemShape.closePath();
  const totemBodyGeo = trackGeo(
    new THREE.ExtrudeGeometry(totemShape, {
      depth: 0.42,
      bevelEnabled: true,
      bevelThickness: 0.03,
      bevelSize: 0.025,
      bevelSegments: 2,
    })
  );
  totemBodyGeo.translate(0, 0, -0.21);
  const totemBody = new THREE.Mesh(totemBodyGeo, unikomBlueMat);
  totemBody.position.set(0, 0.54, 0);
  totemBody.rotation.y = Math.PI / 2;
  totemBody.castShadow = true;
  totemGroup.add(totemBody);

  // White & blue "UNIKOM IN >>>" front face facing Jl. Dipati Ukur (+X) & South (+Z angled look)
  const totemFace = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(0.88, 2.26)),
    inTotemMat
  );
  totemFace.position.set(0.25, 1.72, 0);
  totemFace.rotation.y = Math.PI / 2;
  const totemBackFace = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(0.88, 2.26)),
    inTotemMat
  );
  totemBackFace.position.set(-0.25, 1.72, 0);
  totemBackFace.rotation.y = -Math.PI / 2;
  totemGroup.add(totemFace, totemBackFace);
  landscapeGroup.add(totemGroup);

  // 7C. Basement Parking Driveway Ramp + Dark-Andesite Retaining Wall + Bushy Shrub (Photos 3 & 4!)
  const rampDeck = addBox(
    landscapeGroup,
    10.4,
    0.16,
    4.6,
    -52.4,
    SW_Y - 0.57,
    -61.4,
    rampConcreteMat
  );
  rampDeck.rotation.z = 0.095; // slopes gently downward into basement entrance (-X)
  // Dark andesite stone retaining wall flanking Miracle side of basement ramp + small grey lattice basement gate
  addBox(landscapeGroup, 8.2, 1.25, 0.36, -51.8, SW_Y + 0.18, -58.85, andesiteMat, undefined, true);
  addBox(landscapeGroup, 8.3, 0.1, 0.46, -51.8, SW_Y + 0.84, -58.85, warmCorniceMat);
  addBox(landscapeGroup, 0.92, 0.92, 0.08, -53.9, SW_Y - 0.12, -59.05, silverAluMat);
  for (let gx = -54.25; gx <= -53.55; gx += 0.175) {
    addBox(landscapeGroup, 0.025, 0.86, 0.1, gx, SW_Y - 0.12, -59.05, darkMetalMat);
  }
  // Lush green spherical tropical shrub right beside far-right vertical wing (Photos 3 & 4!)
  const shrubCluster = new THREE.Group();
  shrubCluster.position.set(-54.6, SW_Y + 0.42, -60.6);
  for (let i = 0; i < 6; i += 1) {
    const ball = new THREE.Mesh(
      trackGeo(new THREE.DodecahedronGeometry(0.54, 1)),
      i % 2 === 0 ? bonsaiDarkMat : bonsaiLightMat
    );
    ball.position.set((i % 3) * 0.32 - 0.3, (i % 2) * 0.32 + 0.25, Math.floor(i / 3) * 0.42 - 0.2);
    ball.castShadow = true;
    shrubCluster.add(ball);
  }
  landscapeGroup.add(shrubCluster);

  // 7D. Iconic Tall Blue & Gold "PIQIE" Campus Pillar Banner (z = -63.6, separating Miracle & Gedung Baru!)
  const piqieGroup = new THREE.Group();
  piqieGroup.name = 'UnikomMiraclePiqieBanner';
  addBox(piqieGroup, 0.26, 4.75, 1.98, -54.5, SW_Y + 2.55, -63.55, unikomBlueMat, undefined, true);
  const piqieFace = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(1.92, 4.65)),
    piqieMat
  );
  piqieFace.position.set(-54.35, SW_Y + 2.55, -63.55);
  piqieFace.rotation.y = Math.PI / 2;
  piqieGroup.add(piqieFace);
  landscapeGroup.add(piqieGroup);

  // Photo 1: 2 Bright Orange Traffic Cones on the white-grid cobble plaza
  for (const [cx, cz] of [
    [-48.6, -33.8],
    [-48.45, -46.1],
  ] as const) {
    const cg = new THREE.Group();
    cg.position.set(cx, SW_Y + 0.01, cz);
    addBox(cg, 0.34, 0.04, 0.34, 0, 0.02, 0, darkMetalMat, undefined, true);
    const cone = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.135, 0.64, 14)), coneOrangeMat);
    cone.position.y = 0.34;
    cone.castShadow = true;
    const collar = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.058, 0.088, 0.13, 14)),
      brightWhiteTrimMat
    );
    collar.position.y = 0.42;
    cg.add(cone, collar);
    landscapeGroup.add(cg);
  }
  miracleGroup.add(landscapeGroup);

  // =========================================================================
  // 8. GLB PARKED CARS (3 BLACK SUVs + 1 RED HATCHBACK) & 5 GLB PARKED SCOOTERS
  // =========================================================================
  const carSlots: MiracleCarSlot[] = [];
  const bikeSlots: MiracleBikeSlot[] = [];

  const createCarSlot = (
    x: number,
    z: number,
    rotY: number,
    variant: OpenSourceCarVariant,
    bodyHex: number,
    targetLength: number
  ) => {
    const carRoot = new THREE.Group();
    carRoot.position.set(x, SW_Y + 0.02, z);
    carRoot.rotation.y = rotY;

    const fallbackGroup = new THREE.Group();
    const paintMat = trackMat(
      new THREE.MeshPhysicalMaterial({
        color: bodyHex,
        roughness: 0.28,
        metalness: 0.36,
        clearcoat: 0.72,
      })
    );
    addBox(fallbackGroup, 1.78, 0.66, targetLength * 0.92, 0, 0.6, 0, paintMat, undefined, true);
    addBox(fallbackGroup, 1.56, 0.56, targetLength * 0.52, 0, 1.2, -0.18, paintMat, undefined, true);
    addBox(fallbackGroup, 1.6, 0.44, targetLength * 0.44, 0, 1.2, -0.18, lobbyDarkGlassMat);
    for (const wx of [-0.82, 0.82]) {
      for (const wz of [-targetLength * 0.3, targetLength * 0.3]) {
        const tire = new THREE.Mesh(
          trackGeo(new THREE.CylinderGeometry(0.32, 0.32, 0.22, 12)),
          rubberTireMat
        );
        tire.rotation.z = Math.PI / 2;
        tire.position.set(wx, 0.32, wz);
        fallbackGroup.add(tire);
      }
    }
    carRoot.add(fallbackGroup);
    miracleGroup.add(carRoot);
    carSlots.push({ carRoot, fallbackGroup, variant, bodyHex, targetLength });
  };

  // Photo 1 exact car lineup: 3 black SUVs/MPVs nose-in in front of BNI/UTV + 1 bright red Honda Brio hatchback!
  createCarSlot(-50.65, -33.2, -Math.PI / 2, 'SUV', 0x16191f, 4.45);
  createCarSlot(-50.65, -35.8, -Math.PI / 2, 'MPV', 0x242830, 4.3);
  createCarSlot(-50.65, -38.4, -Math.PI / 2, 'SUV', 0x11151b, 4.4);
  createCarSlot(-51.65, -44.2, -Math.PI * 0.62, 'HATCHBACK', 0xdc2626, 3.65);

  const createBikeSlot = (
    x: number,
    z: number,
    rotY: number,
    variant: OpenSourceBikeVariant,
    bodyHex: number,
    leanZ: number
  ) => {
    const bikeRoot = new THREE.Group();
    bikeRoot.position.set(x, SW_Y + 0.02, z);
    bikeRoot.rotation.y = rotY;

    const fallbackGroup = new THREE.Group();
    const paintMat = trackMat(
      new THREE.MeshStandardMaterial({ color: bodyHex, roughness: 0.34, metalness: 0.32 })
    );
    for (const tz of [-0.52, 0.54]) {
      const w = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.21, 0.21, 0.1, 10)),
        rubberTireMat
      );
      w.rotation.z = Math.PI / 2;
      w.position.set(0, 0.21, tz);
      fallbackGroup.add(w);
    }
    addBox(fallbackGroup, 0.34, 0.34, 0.72, 0, 0.56, -0.25, paintMat, undefined, true);
    addBox(fallbackGroup, 0.36, 0.56, 0.28, 0, 0.64, 0.38, paintMat, undefined, true);
    addBox(fallbackGroup, 0.56, 0.05, 0.12, 0, 0.96, 0.36, darkMetalMat);
    fallbackGroup.rotation.z = leanZ;
    bikeRoot.add(fallbackGroup);
    miracleGroup.add(bikeRoot);
    bikeSlots.push({ bikeRoot, fallbackGroup, variant, bodyHex, leanZ });
  };

  // Photo 2 bottom-left: 5 tightly parked student scooters cleanly clear of BNI ATM glass & pylon
  createBikeSlot(-49.6, -28.05, -Math.PI * 0.42, 'MATIC', 0x181c22, 0.07);
  createBikeSlot(-49.75, -28.85, -Math.PI * 0.48, 'SCOOPY_RETRO', 0xe5e0d5, -0.07);
  createBikeSlot(-49.65, -29.65, -Math.PI * 0.44, 'MATIC', 0x1d4ed8, 0.07);
  createBikeSlot(-49.85, -30.45, -Math.PI * 0.52, 'MAXI', 0x14532d, -0.06);
  createBikeSlot(-49.75, -31.25, -Math.PI * 0.46, 'MATIC', 0x26292f, 0.07);

  // =========================================================================
  // 9. CONNECTED CAMPUS LIFE: PKD GUARD, STUDENTS & BNI VISITOR (Photos 1, 3, 4!)
  // =========================================================================
  const peopleGroup = new THREE.Group();
  peopleGroup.name = 'UnikomMiracleCampusPeople';
  const handGeo = trackGeo(new THREE.SphereGeometry(0.042, 8, 8));

  const buildStandingPerson = (
    name: string,
    x: number,
    z: number,
    rotY: number,
    topMat: THREE.Material,
    pantsMat: THREE.Material,
    options?: { isPkdGuard?: boolean; hasBackpack?: boolean }
  ) => {
    const p = new THREE.Group();
    p.name = name;
    p.position.set(x, SW_Y + 0.02, z);
    p.rotation.y = rotY;

    // Legs
    for (const side of [-1, 1] as const) {
      const hip = new THREE.Vector3(0, 0.84, side * 0.1);
      const knee = new THREE.Vector3(side * 0.04, 0.44, side * 0.1);
      const ankle = new THREE.Vector3(side * 0.02, 0.06, side * 0.1);
      connectSegment(p, hip, knee, 0.07, 0.058, pantsMat, 8, true);
      connectSegment(p, knee, ankle, 0.056, 0.045, pantsMat, 8, true);
      addBox(p, 0.22, 0.07, 0.095, 0.04, 0.035, side * 0.1, darkMetalMat, undefined, true);
    }
    // Torso
    connectSegment(
      p,
      new THREE.Vector3(0, 0.84, 0),
      new THREE.Vector3(0, 1.36, 0),
      0.16,
      0.145,
      topMat,
      10,
      true
    );
    // Neck & head
    const neck = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.05, 0.056, 0.08, 8)), skinMat);
    neck.position.set(0, 1.41, 0);
    const head = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.115, 10, 8)), skinMat);
    head.position.set(0, 1.53, 0);
    p.add(neck, head);

    if (options?.isPkdGuard) {
      // White PKD security helmet + dark reflective stripes on vest
      const helmet = new THREE.Mesh(
        trackGeo(new THREE.SphereGeometry(0.128, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.58)),
        brightWhiteTrimMat
      );
      helmet.position.set(0, 1.56, 0);
      addBox(p, 0.22, 0.03, 0.12, 0.1, 1.54, 0, brightWhiteTrimMat); // visor brim
      addBox(p, 0.34, 0.06, 0.34, 0, 1.1, 0, silverAluMat); // reflective belt stripe
      p.add(helmet);
    } else {
      const hair = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.12, 10, 8)), hairBlackMat);
      hair.scale.set(1.02, 0.72, 1.02);
      hair.position.set(-0.01, 1.58, 0);
      p.add(hair);
    }

    if (options?.hasBackpack) {
      addBox(p, 0.16, 0.38, 0.28, -0.2, 1.12, 0, darkMetalMat, undefined, true);
    }

    // Connected arms & hands
    for (const side of [-1, 1] as const) {
      const sh = new THREE.Vector3(0, 1.32, side * 0.185);
      const el = new THREE.Vector3(
        options?.isPkdGuard && side === 1 ? 0.12 : -0.02,
        1.04,
        side * 0.21
      );
      const wr = new THREE.Vector3(
        options?.isPkdGuard && side === 1 ? 0.26 : 0.04,
        options?.isPkdGuard && side === 1 ? 0.96 : 0.78,
        side * 0.19
      );
      connectSegment(p, sh, el, 0.048, 0.042, topMat, 8, true);
      connectSegment(p, el, wr, 0.038, 0.032, skinMat, 8, true);
      const hand = new THREE.Mesh(handGeo, skinMat);
      hand.position.copy(wr);
      p.add(hand);

      // Glowing red PKD traffic baton in right hand (Photos 3 & 4!)
      if (options?.isPkdGuard && side === 1) {
        connectSegment(
          p,
          wr,
          new THREE.Vector3(wr.x + 0.24, wr.y - 0.18, wr.z + 0.06),
          0.022,
          0.022,
          redBatonMat,
          8
        );
      }
    }
    peopleGroup.add(p);
  };

  // Photos 3 & 4: UNIKOM PKD Security Guard in neon-yellow vest + white helmet + red traffic baton
  buildStandingPerson('MiraclePkdGuard', -47.95, -59.95, 0.22, pkdVestMat, darkMetalMat, {
    isPkdGuard: true,
  });

  // Photos 3 & 4: Group of UNIKOM students strolling on the white-grid cobble plaza
  buildStandingPerson('MiracleStudentFlannel', -49.1, -55.4, 0.4, flannelRedMat, denimMat, {
    hasBackpack: true,
  });
  buildStandingPerson('MiracleStudentHoodie', -49.55, -54.5, 0.15, darkMetalMat, denimMat, {
    hasBackpack: true,
  });
  buildStandingPerson('MiracleStudentWhite', -51.6, -56.1, -0.35, brightWhiteTrimMat, darkMetalMat);

  // Photos 1 & 2: Office visitor / lecturer walking in front of BNI branch
  buildStandingPerson('MiracleBniVisitor', -49.15, -32.15, 0.65, shirtBlueMat, khakiMat);

  miracleGroup.add(peopleGroup);

  const dispose = () => {
    geometries.forEach((g) => g.dispose());
    materials.forEach((m) => m.dispose());
    textures.forEach((t) => t.dispose());
  };

  return {
    group: miracleGroup,
    carSlots,
    bikeSlots,
    dispose,
  };
}
