import * as THREE from 'three';
import type { OpenSourceBikeVariant } from './OpenSourceMotorcycleLoader';

export interface UnikommartOptions {
  y?: number;
  anchorX?: number;
  anchorZ?: number;
}

export interface UnikommartBikeSlot {
  bikeRoot: THREE.Group;
  fallbackGroup: THREE.Group;
  variant: OpenSourceBikeVariant;
  bodyHex: number;
  leanZ?: number;
}

export interface UnikommartHandle {
  group: THREE.Group;
  suvSlot: {
    carRoot: THREE.Group;
    fallbackGroup: THREE.Group;
  };
  bikeSlots: UnikommartBikeSlot[];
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

function configureRepeatTexture(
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

function configureClampTexture(canvas: HTMLCanvasElement): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tex;
}

function drawRoundedRectPath(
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

function createRoundedRectShape(w: number, h: number, r: number): THREE.Shape {
  const hw = w * 0.5;
  const hh = h * 0.5;
  const cr = Math.min(r, hw, hh);
  const shape = new THREE.Shape();
  shape.moveTo(-hw + cr, -hh);
  shape.lineTo(hw - cr, -hh);
  shape.quadraticCurveTo(hw, -hh, hw, -hh + cr);
  shape.lineTo(hw, hh - cr);
  shape.quadraticCurveTo(hw, hh, hw - cr, hh);
  shape.lineTo(-hw + cr, hh);
  shape.quadraticCurveTo(-hw, hh, -hw, hh - cr);
  shape.lineTo(-hw, -hh + cr);
  shape.quadraticCurveTo(-hw, -hh, -hw + cr, -hh);
  return shape;
}

/**
 * Weathered Bandung terracotta-brown genteng clay tile texture with organic soot,
 * moss flecks, and barrel-tile relief. Repeat is 1x1 because custom hipped roof UVs
 * encode world-meter scale cleanly per face.
 */
function createWeatheredGentengTexture(): {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} | null {
  const diff = makeCanvas(512, 512);
  const bump = makeCanvas(512, 512);
  if (!diff || !bump) return null;

  const { ctx } = diff;
  const { ctx: bctx } = bump;
  const rng = createRng(7321);

  ctx.fillStyle = '#8b5438';
  ctx.fillRect(0, 0, 512, 512);
  bctx.fillStyle = '#707070';
  bctx.fillRect(0, 0, 512, 512);

  const cols = 14;
  const rows = 12;
  const cw = 512 / cols;
  const rh = 512 / rows;

  const tilePalette = [
    '#9d5e3f',
    '#884f33',
    '#ae6c4a',
    '#78452c',
    '#94583b',
    '#6c3f28',
    '#a36647',
  ];

  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < cols; c += 1) {
      const x = c * cw;
      const y = r * rh;
      ctx.fillStyle = tilePalette[Math.floor(rng() * tilePalette.length)];
      ctx.fillRect(x, y, cw + 0.6, rh + 0.6);

      // Barrel-tile ridge & trough shading
      const grad = ctx.createLinearGradient(x, y, x + cw, y);
      grad.addColorStop(0, 'rgba(28, 16, 10, 0.42)');
      grad.addColorStop(0.28, 'rgba(235, 178, 140, 0.24)');
      grad.addColorStop(0.64, 'rgba(42, 24, 15, 0.16)');
      grad.addColorStop(1, 'rgba(18, 10, 6, 0.48)');
      ctx.fillStyle = grad;
      ctx.fillRect(x, y, cw, rh);

      // Horizontal tile lap shadow
      ctx.fillStyle = 'rgba(22, 13, 8, 0.48)';
      ctx.fillRect(x, y + rh - 5, cw, 5);

      // Weathered Bandung soot & lichen patches
      if (rng() > 0.48) {
        ctx.fillStyle =
          rng() > 0.32 ? 'rgba(34, 29, 24, 0.28)' : 'rgba(108, 128, 82, 0.24)';
        ctx.beginPath();
        ctx.ellipse(
          x + rng() * cw,
          y + rng() * rh,
          4 + rng() * 10,
          3 + rng() * 8,
          rng() * Math.PI,
          0,
          Math.PI * 2
        );
        ctx.fill();
      }

      // Matching bump relief
      const bGrad = bctx.createLinearGradient(x, y, x + cw, y);
      bGrad.addColorStop(0, '#303030');
      bGrad.addColorStop(0.36, '#dcdcdc');
      bGrad.addColorStop(0.72, '#7a7a7a');
      bGrad.addColorStop(1, '#262626');
      bctx.fillStyle = bGrad;
      bctx.fillRect(x, y, cw, rh);
      bctx.fillStyle = '#1c1c1c';
      bctx.fillRect(x, y + rh - 5, cw, 5);
    }
  }

  return {
    map: configureRepeatTexture(diff.canvas, 1, 1, true),
    bumpMap: configureRepeatTexture(bump.canvas, 1, 1, false),
  };
}

/**
 * Authentic Bandung hexagonal concrete paving blocks ("paving block segi enam")
 * with dark sandy/mossy mortar seams, subtle warm/cool block tone variation,
 * weathered tire tracks, and dappled leaf flecks.
 */
function createApronPavingTexture(): {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} | null {
  const diff = makeCanvas(512, 512);
  const bump = makeCanvas(512, 512);
  if (!diff || !bump) return null;

  const { ctx } = diff;
  const { ctx: bctx } = bump;
  const rng = createRng(8842);

  // Dark sandy/mossy seam grout base
  ctx.fillStyle = '#3f4345';
  ctx.fillRect(0, 0, 512, 512);
  bctx.fillStyle = '#282828';
  bctx.fillRect(0, 0, 512, 512);

  // Seamless flat-top hex tiling across 512x512
  const cols = 10;
  const dx = 512 / cols;
  const r = dx / 1.5;
  const hexH = Math.sqrt(3) * r;
  const rows = Math.ceil(512 / hexH) + 2;

  const drawHex = (
    c2d: CanvasRenderingContext2D,
    cx: number,
    cy: number,
    rad: number
  ) => {
    c2d.beginPath();
    for (let i = 0; i < 6; i += 1) {
      const ang = (Math.PI / 3) * i;
      const vx = cx + Math.cos(ang) * rad;
      const vy = cy + Math.sin(ang) * rad;
      if (i === 0) c2d.moveTo(vx, vy);
      else c2d.lineTo(vx, vy);
    }
    c2d.closePath();
  };

  for (let row = -1; row <= rows; row += 1) {
    for (let col = -1; col <= cols + 1; col += 1) {
      const cx = col * dx;
      const cy = row * hexH + (Math.abs(col) % 2 === 1 ? hexH * 0.5 : 0);
      const base = 104 + Math.floor(rng() * 34);
      const warm = Math.floor(rng() * 10) - 3;
      const mossTint = rng() > 0.78 ? 8 : 0;

      // Diffuse hex block
      drawHex(ctx, cx, cy, r - 2.3);
      ctx.fillStyle = `rgb(${base + warm}, ${base + Math.floor(warm * 0.6) + mossTint}, ${base - 4})`;
      ctx.fill();

      // Subtle inner chamfer highlight
      drawHex(ctx, cx, cy, r - 4.5);
      ctx.strokeStyle = 'rgba(220, 224, 228, 0.14)';
      ctx.lineWidth = 1.4;
      ctx.stroke();

      // Bump height for raised paving block
      drawHex(bctx, cx, cy, r - 2.3);
      const bVal = 178 + Math.floor(rng() * 38);
      bctx.fillStyle = `rgb(${bVal},${bVal},${bVal})`;
      bctx.fill();
    }
  }

  // Subtle tire wear bands & dusty concrete patina
  for (let i = 0; i < 320; i += 1) {
    const x = rng() * 512;
    const y = rng() * 512;
    ctx.fillStyle =
      rng() > 0.5 ? 'rgba(54, 58, 52, 0.16)' : 'rgba(148, 144, 134, 0.12)';
    ctx.beginPath();
    ctx.ellipse(x, y, 4 + rng() * 14, 3 + rng() * 10, rng() * Math.PI, 0, Math.PI * 2);
    ctx.fill();
  }

  // Scattered small dry leaf flecks under street trees
  for (let i = 0; i < 200; i += 1) {
    ctx.fillStyle =
      rng() > 0.45 ? 'rgba(84, 70, 44, 0.34)' : 'rgba(120, 114, 96, 0.28)';
    ctx.fillRect(rng() * 512, rng() * 512, 3 + rng() * 3, 2);
  }

  return {
    map: configureRepeatTexture(diff.canvas, 3.2, 7.6, true),
    bumpMap: configureRepeatTexture(bump.canvas, 3.2, 7.6, false),
  };
}

/**
 * Classic Bandung Jl. Dipati Ukur striped terrazzo/granite sidewalk pattern:
 * alternating transverse grey, muted terracotta-rose, and light cream concrete bands.
 */
function createBandungTerrazzoSidewalkTexture(): THREE.CanvasTexture | null {
  const c = makeCanvas(512, 512);
  if (!c) return null;
  const { canvas, ctx } = c;
  const rng = createRng(6214);

  const bands = [
    '#9fa5ab',
    '#b6bcc2',
    '#9a7e7b',
    '#b5babf',
    '#858c94',
    '#c2c6ca',
    '#9c827e',
    '#aab0b7',
  ];
  const bandH = 512 / bands.length;

  for (let b = 0; b < bands.length; b += 1) {
    const y = b * bandH;
    ctx.fillStyle = bands[b];
    ctx.fillRect(0, y, 512, bandH);

    // Individual rectangular concrete slab seams along band
    for (let sx = 0; sx < 512; sx += 64) {
      ctx.strokeStyle = 'rgba(42, 46, 52, 0.34)';
      ctx.lineWidth = 2;
      ctx.strokeRect(sx + 1, y + 1, 62, bandH - 2);
    }
  }

  // Fine Bandung mineral speckle + weathered foot traffic
  for (let i = 0; i < 2600; i += 1) {
    const v = 90 + Math.floor(rng() * 110);
    ctx.fillStyle = `rgba(${v}, ${v - 2}, ${v - 4}, 0.16)`;
    ctx.fillRect(rng() * 512, rng() * 512, 2, 2);
  }

  return configureRepeatTexture(canvas, 1.0, 4.4, true);
}

/**
 * Crisp bright white 30x30cm ceramic floor tiles for the elevated Unikommart porch ("teras").
 */
function createPorchTileTexture(): THREE.CanvasTexture | null {
  const c = makeCanvas(256, 256);
  if (!c) return null;
  const { canvas, ctx } = c;
  const rng = createRng(5190);

  ctx.fillStyle = '#eceff3';
  ctx.fillRect(0, 0, 256, 256);

  const step = 64;
  for (let r = 0; r < 4; r += 1) {
    for (let col = 0; col < 4; col += 1) {
      const tone = 232 + Math.floor(rng() * 12);
      ctx.fillStyle = `rgb(${tone}, ${tone + 1}, ${tone + 2})`;
      ctx.fillRect(col * step + 2, r * step + 2, step - 4, step - 4);
    }
  }
  ctx.strokeStyle = '#aeb6c0';
  ctx.lineWidth = 2;
  for (let i = 0; i <= 256; i += step) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 256);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(256, i);
    ctx.stroke();
  }
  return configureRepeatTexture(canvas, 1.5, 14.0, true);
}

/**
 * Weathered Bandung brick + flaky white plaster perimeter wall behind left bamboo benches.
 */
function createWeatheredBrickWallTexture(): THREE.CanvasTexture | null {
  const c = makeCanvas(512, 256);
  if (!c) return null;
  const { canvas, ctx } = c;
  const rng = createRng(4409);

  // Exposed dark reddish-brown Bandung brickwork upper half
  ctx.fillStyle = '#6c493b';
  ctx.fillRect(0, 0, 512, 256);

  const brickW = 32;
  const brickH = 14;
  for (let r = 0; r < 14; r += 1) {
    const offset = (r % 2) * (brickW * 0.5);
    for (let col = -1; col < 17; col += 1) {
      const bx = col * brickW + offset;
      const by = r * brickH;
      const tone = 92 + Math.floor(rng() * 38);
      ctx.fillStyle = `rgb(${tone + 28}, ${tone - 8}, ${tone - 22})`;
      ctx.fillRect(bx + 1, by + 1, brickW - 2, brickH - 2);
    }
  }

  // Lower white plastered masonry band (matching Photo 1 left wall!)
  ctx.fillStyle = '#dedad1';
  ctx.fillRect(0, 128, 512, 128);
  // Damp mossy grime along bottom of wall
  const grime = ctx.createLinearGradient(0, 196, 0, 256);
  grime.addColorStop(0, 'rgba(72, 82, 58, 0)');
  grime.addColorStop(1, 'rgba(54, 62, 42, 0.55)');
  ctx.fillStyle = grime;
  ctx.fillRect(0, 196, 512, 60);

  return configureRepeatTexture(canvas, 2.2, 1, true);
}

/**
 * Alfamart-style Unikommart lightbox signboard texture: crimson-red outer frame,
 * yellow lower accent lip, crisp white rounded pill card, bold royal-blue "Unikom"
 * + italic crimson "mart", and twin red/yellow curved underline swoops.
 */
function createUnikommartLogoTexture(): THREE.CanvasTexture | null {
  const c = makeCanvas(1024, 384);
  if (!c) return null;
  const { canvas, ctx } = c;

  ctx.fillStyle = '#c91c22';
  ctx.fillRect(0, 0, 1024, 384);

  // Golden yellow lower trim bar along bottom edge of sign face
  ctx.fillStyle = '#f4c41c';
  ctx.fillRect(0, 354, 1024, 30);

  // Subtle white inner pinstripe border
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
  ctx.lineWidth = 6;
  drawRoundedRectPath(ctx, 18, 16, 988, 326, 42);
  ctx.stroke();

  // Centered white rounded pill card
  drawRoundedRectPath(ctx, 50, 40, 924, 282, 52);
  ctx.fillStyle = '#ffffff';
  ctx.fill();

  // Bold royal-blue "Unikom" + italic crimson "mart" wordmark
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  const fontBlue = '900 124px "Segoe UI", Arial, sans-serif';
  const fontRed = 'italic 900 124px "Segoe UI", Arial, sans-serif';

  ctx.font = fontBlue;
  const wBlue = ctx.measureText('Unikom').width;
  ctx.font = fontRed;
  const wRed = ctx.measureText('mart').width;
  const startX = (1024 - (wBlue + wRed)) * 0.5 - 6;
  const textY = 166;

  ctx.font = fontBlue;
  ctx.fillStyle = '#0f4fa8';
  ctx.fillText('Unikom', startX, textY);

  ctx.font = fontRed;
  ctx.fillStyle = '#d91820';
  ctx.fillText('mart', startX + wBlue + 2, textY);

  // Signature twin red + golden-yellow underline swoops
  ctx.fillStyle = '#d91820';
  ctx.beginPath();
  ctx.moveTo(106, 248);
  ctx.quadraticCurveTo(512, 232, 918, 248);
  ctx.lineTo(906, 265);
  ctx.quadraticCurveTo(512, 251, 118, 265);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#facc15';
  ctx.beginPath();
  ctx.moveTo(122, 272);
  ctx.quadraticCurveTo(512, 258, 902, 272);
  ctx.lineTo(892, 287);
  ctx.quadraticCurveTo(512, 275, 132, 287);
  ctx.closePath();
  ctx.fill();

  return configureClampTexture(canvas);
}

/**
 * Tall double-sided street pylon signboard texture (Photos 1 & 2 left edge):
 * crimson frame, large white Unikommart logo card on top 62%, golden-yellow
 * service-icon footer strip on bottom 32% (5 crisp service badges).
 */
function createUnikommartPylonTexture(): THREE.CanvasTexture | null {
  const c = makeCanvas(768, 768);
  if (!c) return null;
  const { canvas, ctx } = c;

  // Crimson red outer cabinet face
  ctx.fillStyle = '#c91c22';
  ctx.fillRect(0, 0, 768, 768);

  // Upper white rounded logo card
  drawRoundedRectPath(ctx, 34, 38, 700, 412, 54);
  ctx.fillStyle = '#ffffff';
  ctx.fill();

  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  const fontBlue = '900 98px "Segoe UI", Arial, sans-serif';
  const fontRed = 'italic 900 98px "Segoe UI", Arial, sans-serif';
  ctx.font = fontBlue;
  const wBlue = ctx.measureText('Unikom').width;
  ctx.font = fontRed;
  const wRed = ctx.measureText('mart').width;
  const startX = (768 - (wBlue + wRed)) * 0.5 - 4;

  ctx.font = fontBlue;
  ctx.fillStyle = '#0f4fa8';
  ctx.fillText('Unikom', startX, 212);
  ctx.font = fontRed;
  ctx.fillStyle = '#d91820';
  ctx.fillText('mart', startX + wBlue + 2, 212);

  // Twin swoop stripes
  ctx.fillStyle = '#d91820';
  ctx.beginPath();
  ctx.moveTo(80, 312);
  ctx.quadraticCurveTo(384, 290, 688, 312);
  ctx.lineTo(676, 336);
  ctx.quadraticCurveTo(384, 316, 92, 336);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#facc15';
  ctx.beginPath();
  ctx.moveTo(96, 348);
  ctx.quadraticCurveTo(384, 328, 672, 348);
  ctx.lineTo(662, 370);
  ctx.quadraticCurveTo(384, 352, 106, 370);
  ctx.closePath();
  ctx.fill();

  // Lower golden-yellow service badge bar (exact Alfamart pylon layout!)
  drawRoundedRectPath(ctx, 34, 480, 700, 244, 32);
  ctx.fillStyle = '#f4c41c';
  ctx.fill();

  // Red banner strip above icons
  ctx.fillStyle = '#b91c1c';
  ctx.fillRect(54, 496, 660, 44);
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 26px Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('BELANJA PUAS • HARGA PAS • DIPATI UKUR', 384, 519);

  // 5 Crisp rounded mini-service tiles
  const services = [
    { label: '24 JAM', bg: '#0f4fa8' },
    { label: 'ATM', bg: '#16a34a' },
    { label: 'PULSA', bg: '#dc2626' },
    { label: 'KOPI', bg: '#7c2d12' },
    { label: 'QRIS', bg: '#1e293b' },
  ];
  const cardW = 114;
  const gap = 16;
  const totalW = services.length * cardW + (services.length - 1) * gap;
  const sx0 = (768 - totalW) * 0.5;
  for (let i = 0; i < services.length; i += 1) {
    const cx = sx0 + i * (cardW + gap);
    drawRoundedRectPath(ctx, cx, 558, cardW, 140, 18);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.strokeStyle = '#dc2626';
    ctx.lineWidth = 4;
    ctx.stroke();

    drawRoundedRectPath(ctx, cx + 14, 574, cardW - 28, 68, 12);
    ctx.fillStyle = services[i].bg;
    ctx.fill();

    ctx.fillStyle = '#1e293b';
    ctx.font = '900 22px Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(services[i].label, cx + cardW * 0.5, 672);
  }

  return configureClampTexture(canvas);
}

/**
 * Twin hanging front promo banners over left glass bay (Photos 1 & 3):
 * crisp light cream payment/promo collage left + bold red/white promo right.
 */
function createAlfamartPromoBannerTexture(): THREE.CanvasTexture | null {
  const c = makeCanvas(1024, 448);
  if (!c) return null;
  const { canvas, ctx } = c;

  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(0, 0, 1024, 448);

  // Left vinyl banner: light cream promo + QRIS / GoPay / OVO / Dana badges
  ctx.fillStyle = '#fffbeb';
  ctx.fillRect(14, 14, 482, 420);
  ctx.fillStyle = '#dc2626';
  ctx.fillRect(14, 14, 482, 74);
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 34px Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('PROMO HEMAT SETIAP HARI', 255, 52);

  const items = [
    { x: 42, y: 112, w: 122, h: 184, color: '#2563eb', tag: 'RP 5.900' },
    { x: 194, y: 102, w: 124, h: 194, color: '#ea580c', tag: 'RP 8.500' },
    { x: 346, y: 118, w: 122, h: 178, color: '#16a34a', tag: 'RP 9.900' },
  ];
  for (const it of items) {
    drawRoundedRectPath(ctx, it.x, it.y, it.w, it.h, 12);
    ctx.fillStyle = it.color;
    ctx.fill();
    ctx.fillStyle = '#facc15';
    ctx.fillRect(it.x + 10, it.y + 24, it.w - 20, 42);
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(it.x + 8, it.y + it.h - 40, it.w - 16, 30);
    ctx.fillStyle = '#fef08a';
    ctx.font = 'bold 18px Arial, sans-serif';
    ctx.fillText(it.tag, it.x + it.w * 0.5, it.y + it.h - 24);
  }

  // Payment badge strip along bottom of left banner
  const pays = ['QRIS', 'GOPAY', 'OVO', 'DANA'];
  for (let i = 0; i < pays.length; i += 1) {
    const px = 34 + i * 112;
    drawRoundedRectPath(ctx, px, 336, 98, 72, 10);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = i === 0 ? '#dc2626' : '#0f4fa8';
    ctx.font = '900 22px Arial, sans-serif';
    ctx.fillText(pays[i], px + 49, 372);
  }

  // Right twin vinyl banner: bold red/white "SEMUA BISA DI UNIKOMMART"
  ctx.fillStyle = '#c91c22';
  ctx.fillRect(528, 14, 482, 420);
  drawRoundedRectPath(ctx, 554, 38, 430, 372, 22);
  ctx.fillStyle = '#ffffff';
  ctx.fill();

  ctx.fillStyle = '#c91c22';
  ctx.font = '900 50px Arial, sans-serif';
  ctx.fillText('SEMUA BISA', 769, 118);
  ctx.fillStyle = '#0f4fa8';
  ctx.font = '900 44px Arial, sans-serif';
  ctx.fillText('DI UNIKOMMART', 769, 178);

  ctx.fillStyle = '#facc15';
  ctx.fillRect(606, 212, 326, 14);

  ctx.fillStyle = '#1e293b';
  ctx.font = 'bold 28px Arial, sans-serif';
  ctx.fillText('BELANJA DEKAT KAMPUS', 769, 272);
  ctx.fillStyle = '#dc2626';
  ctx.font = 'bold 26px Arial, sans-serif';
  ctx.fillText('PULSA • E-WALLET • SNACK', 769, 326);
  ctx.fillStyle = '#0f4fa8';
  ctx.font = 'bold 24px Arial, sans-serif';
  ctx.fillText('TEBUS MURAH TIAP HARI!', 769, 374);

  // Subtle gap divider between the two hanging banners
  ctx.fillStyle = '#94a3b8';
  ctx.fillRect(504, 0, 16, 448);

  return configureClampTexture(canvas);
}

/**
 * Colorful lower window decal graphic footer along right storefront glass sill (Photo 1).
 */
function createStoreWindowFooterTexture(): THREE.CanvasTexture | null {
  const c = makeCanvas(512, 128);
  if (!c) return null;
  const { canvas, ctx } = c;

  ctx.fillStyle = '#dc2626';
  ctx.fillRect(0, 0, 512, 128);
  ctx.fillStyle = '#facc15';
  ctx.fillRect(0, 0, 512, 26);
  ctx.fillStyle = '#16a34a';
  ctx.fillRect(160, 26, 192, 102);
  ctx.fillStyle = '#0f4fa8';
  ctx.fillRect(352, 26, 160, 102);

  ctx.fillStyle = '#ffffff';
  ctx.font = '900 28px Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('MINUMAN', 80, 76);
  ctx.fillText('SNACK HEMAT', 256, 76);
  ctx.fillText('KOPI & ROTI', 432, 76);

  return configureClampTexture(canvas);
}

/**
 * Vertical glass door promo poster + BUKA / TARIK / DORONG decal.
 */
function createDoorPosterTexture(): THREE.CanvasTexture | null {
  const c = makeCanvas(256, 384);
  if (!c) return null;
  const { canvas, ctx } = c;

  ctx.fillStyle = '#fef08a';
  ctx.fillRect(0, 0, 256, 384);

  ctx.fillStyle = '#c91c22';
  ctx.fillRect(0, 0, 256, 94);
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '900 30px Arial, sans-serif';
  ctx.fillText('BUKA / DORONG', 128, 48);

  ctx.fillStyle = '#0f4fa8';
  ctx.font = '900 28px Arial, sans-serif';
  ctx.fillText('PROMO', 128, 146);
  ctx.fillStyle = '#dc2626';
  ctx.font = '900 28px Arial, sans-serif';
  ctx.fillText('UNIKOMMART', 128, 186);

  ctx.fillStyle = '#ffffff';
  ctx.fillRect(24, 218, 208, 132);
  ctx.fillStyle = '#1e293b';
  ctx.font = 'bold 20px Arial, sans-serif';
  ctx.fillText('QRIS & E-WALLET', 128, 262);
  ctx.fillStyle = '#dc2626';
  ctx.font = '900 26px Arial, sans-serif';
  ctx.fillText('AIR GALON 19L', 128, 312);

  return configureClampTexture(canvas);
}

/**
 * Interior white ceramic floor tiles visible behind storefront glazing.
 */
function createInteriorTileTexture(): THREE.CanvasTexture | null {
  const c = makeCanvas(256, 256);
  if (!c) return null;
  const { canvas, ctx } = c;
  ctx.fillStyle = '#f1f5f9';
  ctx.fillRect(0, 0, 256, 256);
  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 3;
  for (let i = 0; i <= 256; i += 64) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 256);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(256, i);
    ctx.stroke();
  }
  return configureRepeatTexture(canvas, 3, 5, true);
}

/**
 * Builds a true Indonesian trapezoidal hipped roof ("atap limasan") BufferGeometry
 * with outward-facing CCW winding on all 4 slopes and meter-scaled horizontal tile UVs.
 */
function createHippedRoofGeometry(
  xMin: number,
  xMax: number,
  zMin: number,
  zMax: number,
  yBase: number,
  yTop: number,
  ridgeHalfZ: number
): THREE.BufferGeometry {
  const xMid = (xMin + xMax) * 0.5;
  const zMid = (zMin + zMax) * 0.5;

  const NW: [number, number, number] = [xMin, yBase, zMin];
  const SW: [number, number, number] = [xMin, yBase, zMax];
  const SE: [number, number, number] = [xMax, yBase, zMax];
  const NE: [number, number, number] = [xMax, yBase, zMin];
  const RN: [number, number, number] = [xMid, yTop, zMid - ridgeHalfZ];
  const RS: [number, number, number] = [xMid, yTop, zMid + ridgeHalfZ];

  const pos: number[] = [];
  const uvs: number[] = [];

  const pushTri = (
    a: [number, number, number],
    b: [number, number, number],
    c: [number, number, number],
    uvFn: (p: [number, number, number]) => [number, number]
  ) => {
    pos.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]);
    const uva = uvFn(a);
    const uvb = uvFn(b);
    const uvc = uvFn(c);
    uvs.push(uva[0], uva[1], uvb[0], uvb[1], uvc[0], uvc[1]);
  };

  // West slope (facing Jl. Dipati Ukur, -X / +Y outward)
  const uvWest = (p: [number, number, number]): [number, number] => [
    (p[2] - zMin) / 2.2,
    (p[1] - yBase) / 1.4,
  ];
  pushTri(NW, SW, RS, uvWest);
  pushTri(NW, RS, RN, uvWest);

  // East slope (rear, +X / +Y outward)
  const uvEast = (p: [number, number, number]): [number, number] => [
    (zMax - p[2]) / 2.2,
    (p[1] - yBase) / 1.4,
  ];
  pushTri(SE, NE, RN, uvEast);
  pushTri(SE, RN, RS, uvEast);

  // North hip triangle (-Z / +Y outward)
  const uvNorth = (p: [number, number, number]): [number, number] => [
    (xMax - p[0]) / 2.2,
    (p[1] - yBase) / 1.4,
  ];
  pushTri(NE, NW, RN, uvNorth);

  // South hip triangle (+Z / +Y outward)
  const uvSouth = (p: [number, number, number]): [number, number] => [
    (p[0] - xMin) / 2.2,
    (p[1] - yBase) / 1.4,
  ];
  pushTri(SW, SE, RS, uvSouth);

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.computeVertexNormals();
  return geo;
}

/**
 * Builds the photorealistic 1:1 **Unikommart (Alfamart)** convenience store right beside
 * Gedung Hits Radio along Jl. Dipati Ukur, matching the 3 Bandung Street View reference photos.
 */
export function buildUnikommartAlfamart(options: UnikommartOptions = {}): UnikommartHandle {
  const { y = 1.26, anchorX = -23.0, anchorZ = -4.3 } = options;

  const group = new THREE.Group();
  group.name = 'UnikommartAlfamart';
  group.position.set(anchorX, y, anchorZ);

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
    px: number,
    py: number,
    pz: number,
    mat: THREE.Material,
    castShadow = false,
    receiveShadow = true
  ): THREE.Mesh => {
    const m = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w, h, d)), mat);
    m.position.set(px, py, pz);
    m.castShadow = castShadow;
    m.receiveShadow = receiveShadow;
    parent.add(m);
    return m;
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
  // TEXTURES & PBR MATERIALS
  // =========================================================================
  const gentengTex = createWeatheredGentengTexture();
  if (gentengTex) {
    trackTex(gentengTex.map);
    trackTex(gentengTex.bumpMap);
  }
  const apronTex = createApronPavingTexture();
  if (apronTex) {
    trackTex(apronTex.map);
    trackTex(apronTex.bumpMap);
  }
  const terrazzoTex = trackTex(createBandungTerrazzoSidewalkTexture());
  const porchTileTex = trackTex(createPorchTileTexture());
  const brickWallTex = trackTex(createWeatheredBrickWallTexture());
  const logoTex = trackTex(createUnikommartLogoTexture());
  const pylonTex = trackTex(createUnikommartPylonTexture());
  const promoBannerTex = trackTex(createAlfamartPromoBannerTexture());
  const windowFooterTex = trackTex(createStoreWindowFooterTexture());
  const doorPosterTex = trackTex(createDoorPosterTexture());
  const interiorTileTex = trackTex(createInteriorTileTexture());

  const whiteWallMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xf1eee8, roughness: 0.84, metalness: 0.02 })
  );
  const creamColumnMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xd8cdb7, roughness: 0.76, metalness: 0.03 })
  );
  const creamFluteMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xc5b89d, roughness: 0.82, metalness: 0.02 })
  );
  const plinthWhiteMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xf1f3f6, roughness: 0.78, metalness: 0.02 })
  );
  const darkBaseMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x4d535b, roughness: 0.92, metalness: 0.04 })
  );
  const porchTileMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: porchTileTex ?? undefined,
      roughness: 0.62,
      metalness: 0.04,
    })
  );
  const apronMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: apronTex?.map ?? undefined,
      bumpMap: apronTex?.bumpMap ?? undefined,
      bumpScale: 0.028,
      roughness: 0.9,
      metalness: 0.02,
    })
  );
  const terrazzoMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: terrazzoTex ?? undefined,
      roughness: 0.82,
      metalness: 0.03,
    })
  );
  const brickWallMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: brickWallTex ?? undefined,
      roughness: 0.92,
      metalness: 0.02,
    })
  );
  const roofMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: gentengTex?.map ?? undefined,
      bumpMap: gentengTex?.bumpMap ?? undefined,
      bumpScale: 0.055,
      roughness: 0.88,
      metalness: 0.03,
    })
  );
  const darkRoofRidgeMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x76432c, roughness: 0.88, metalness: 0.02 })
  );
  const alfamartRedMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xc91c22, roughness: 0.34, metalness: 0.14 })
  );
  const alfamartYellowMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xf4c41c, roughness: 0.38, metalness: 0.1 })
  );
  const alfamartBlueMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x0f4fa8, roughness: 0.55, metalness: 0.06 })
  );
  const fasciaWhiteMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xf8f6f0, roughness: 0.44, metalness: 0.05 })
  );
  const soffitWhiteMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.68, metalness: 0.04 })
  );
  const ledStripMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: 0xfefce8,
      emissiveIntensity: 1.35,
      roughness: 0.22,
    })
  );
  const signHousingMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.32, metalness: 0.18 })
  );
  const logoFaceMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: logoTex ?? undefined,
      emissive: new THREE.Color(0xffffff),
      emissiveMap: logoTex ?? undefined,
      emissiveIntensity: 0.18,
      roughness: 0.26,
      metalness: 0.06,
    })
  );
  const pylonFaceMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: pylonTex ?? undefined,
      emissive: new THREE.Color(0xffffff),
      emissiveMap: pylonTex ?? undefined,
      emissiveIntensity: 0.16,
      roughness: 0.28,
      metalness: 0.05,
    })
  );
  const promoBannerMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: promoBannerTex ?? undefined,
      roughness: 0.42,
      metalness: 0.04,
      side: THREE.DoubleSide,
    })
  );
  const windowFooterMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: windowFooterTex ?? undefined,
      roughness: 0.36,
      transparent: true,
      opacity: 0.92,
    })
  );
  const doorPosterMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: doorPosterTex ?? undefined,
      roughness: 0.4,
    })
  );
  const silverAluMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xd0d7e0, roughness: 0.26, metalness: 0.74 })
  );
  const darkMetalMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.58, metalness: 0.46 })
  );
  const glassPaneMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xc4e5f7,
      roughness: 0.06,
      metalness: 0.12,
      clearcoat: 0.85,
      clearcoatRoughness: 0.1,
      transparent: true,
      opacity: 0.3,
    })
  );
  const gallonBlueMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0x1c79d6,
      roughness: 0.14,
      metalness: 0.06,
      clearcoat: 0.7,
      transparent: true,
      opacity: 0.84,
    })
  );
  const interiorTileMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: interiorTileTex ?? undefined,
      roughness: 0.52,
      metalness: 0.05,
    })
  );
  const doormatRedMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x991b1b, roughness: 0.94 })
  );
  const acUnitMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xe5e7eb, roughness: 0.5, metalness: 0.2 })
  );
  const paintLineYellowMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xd9a825, roughness: 0.88, metalness: 0.02 })
  );
  const coneOrangeMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xea580c, roughness: 0.42, metalness: 0.04 })
  );
  const bluePostMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.48, metalness: 0.35 })
  );
  const poleRustMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x4b382c, roughness: 0.88, metalness: 0.24 })
  );
  const poleDarkSteelMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x2f353d, roughness: 0.78, metalness: 0.42 })
  );
  const woodPoleMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x6f533b, roughness: 0.92, metalness: 0.04 })
  );
  const bambooMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x865d38, roughness: 0.72, metalness: 0.04 })
  );
  const bambooLightMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xa4784b, roughness: 0.68, metalness: 0.04 })
  );
  const polycarbCanopyMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xf1eadb,
      roughness: 0.34,
      metalness: 0.06,
      transparent: true,
      opacity: 0.84,
      side: THREE.DoubleSide,
    })
  );
  const cableBlackMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x14171c, roughness: 0.72, metalness: 0.22 })
  );
  const rubberTireMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x17191d, roughness: 0.92 })
  );
  const blackPlasticMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x14161a, roughness: 0.62 })
  );
  const graniteCubeMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x8a877d, roughness: 0.92, metalness: 0.02 })
  );
  const planterCurbMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x686e75, roughness: 0.88, metalness: 0.03 })
  );
  const soilMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x3b2f24, roughness: 0.98 })
  );
  const vineDarkMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x2f5e24, roughness: 0.84 })
  );
  const vineMidMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x4b812d, roughness: 0.8 })
  );
  const vineBrightMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x6ba23a, roughness: 0.76 })
  );
  const yellowBlossomMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xfde047, roughness: 0.6 })
  );
  const bananaStemMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x5c7c32, roughness: 0.85 })
  );
  const bananaLeafMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x4d8b31,
      roughness: 0.68,
      side: THREE.DoubleSide,
    })
  );
  const irisLeafMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x568d30,
      roughness: 0.74,
      side: THREE.DoubleSide,
    })
  );
  const fernShieldMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x7b522e, roughness: 0.92, side: THREE.DoubleSide })
  );
  const fernLeafMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x76a844, roughness: 0.72, side: THREE.DoubleSide })
  );
  const skinMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xc6936b, roughness: 0.75 })
  );
  const skinDarkMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xb17d57, roughness: 0.76 })
  );
  const hairBlackMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.85 })
  );
  const beigeCardiganMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xcab38b, roughness: 0.82 })
  );
  const denimJeansMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x2b4b7c, roughness: 0.84 })
  );
  const whiteShirtMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.8 })
  );
  const lanyardGreenMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.55 })
  );

  // =========================================================================
  // 1. FOUNDATION SKIRT, HEXAGONAL PAVING APRON, TERRAZZO SIDEWALK & PROPS
  // =========================================================================
  addBox(group, 10.6, 1.32, 14.5, 4.1, -0.64, 0, darkBaseMat, false, true);
  addBox(group, 5.7, 1.3, 14.8, -4.05, -0.65, 0.1, darkBaseMat, false, true);

  // Hexagonal paving block apron (localX = -6.8 .. -1.2, localZ = -7.3 .. +7.5, top = 0.035)
  addBox(group, 5.65, 0.04, 14.8, -4.0, 0.015, 0.1, apronMat, false, true);

  // Bandung striped terrazzo sidewalk overlay across Unikommart frontage (top = 0.020, zero z-fighting)
  addBox(group, 3.24, 0.006, 15.8, -8.48, 0.017, -0.5, terrazzoMat, false, true);

  // 3 faded yellow parking bay lines & 2 short yellow metal wheel-stop bollards
  for (const lz of [-5.2, -1.2, 2.8]) {
    addBox(group, 4.0, 0.01, 0.1, -3.6, 0.038, lz, paintLineYellowMat, false, true);
  }
  for (const [bx, bz] of [
    [-2.9, -2.2],
    [-4.35, -4.5],
  ] as const) {
    const post = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.045, 0.052, 0.56, 10)),
      alfamartYellowMat
    );
    post.position.set(bx, 0.31, bz);
    post.castShadow = true;
    group.add(post);
  }

  // Photo 1: Bright orange traffic cone with reflective white collar
  const coneGroup = new THREE.Group();
  coneGroup.position.set(-4.35, 0.035, 2.35);
  addBox(coneGroup, 0.34, 0.04, 0.34, 0, 0.02, 0, blackPlasticMat, true);
  const coneBody = new THREE.Mesh(
    trackGeo(new THREE.ConeGeometry(0.135, 0.62, 14)),
    coneOrangeMat
  );
  coneBody.position.y = 0.34;
  coneBody.castShadow = true;
  const coneCollar = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.058, 0.088, 0.13, 14)),
    soffitWhiteMat
  );
  coneCollar.position.y = 0.42;
  coneGroup.add(coneBody, coneCollar);
  group.add(coneGroup);

  // Photo 1: Blue weighted parking divider post beside silver hatchback
  const bluePostGroup = new THREE.Group();
  bluePostGroup.position.set(-4.2, 0.035, 3.55);
  const bpBase = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.14, 0.16, 0.06, 12)),
    bluePostMat
  );
  bpBase.position.y = 0.03;
  const bpShaft = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.024, 0.028, 0.88, 10)),
    bluePostMat
  );
  bpShaft.position.y = 0.48;
  const bpCap = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.048, 10, 8)), blackPlasticMat);
  bpCap.position.y = 0.94;
  bluePostGroup.add(bpBase, bpShaft, bpCap);
  group.add(bluePostGroup);

  // Photo 1 lower-left: Curbside rusty concrete-base metal parking post (localX = -10.02 -> worldX = -33.02)
  const curbPostGroup = new THREE.Group();
  curbPostGroup.position.set(-10.02, 0.02, -6.3);
  const cpBase = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.095, 0.11, 0.24, 10)),
    graniteCubeMat
  );
  cpBase.position.y = 0.12;
  const cpPipe = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.024, 0.026, 0.68, 8)),
    poleRustMat
  );
  cpPipe.position.y = 0.48;
  curbPostGroup.add(cpBase, cpPipe);
  group.add(curbPostGroup);

  // =========================================================================
  // 2. ELEVATED WHITE-TILED PORCH ("TERAS"), ASYMMETRIC STEPS & PORCH PROPS
  // =========================================================================
  addBox(group, 1.32, 0.62, 14.4, -0.55, 0.31, 0, plinthWhiteMat, true, true);
  addBox(group, 1.36, 0.04, 14.44, -0.55, 0.63, 0, porchTileMat, false, true);

  // Asymmetric 2-step white-tiled stairs spanning left & center bays only (Photo 1 & 2 match!)
  // Right side (localZ > +0.75) stays a clean vertical white concrete ledge in front of the silver hatchback
  addBox(group, 0.44, 0.21, 7.35, -1.48, 0.105, -2.925, plinthWhiteMat, false, true);
  addBox(group, 0.46, 0.025, 7.37, -1.48, 0.22, -2.925, porchTileMat, false, true);
  addBox(group, 0.34, 0.42, 7.35, -1.28, 0.21, -2.925, plinthWhiteMat, false, true);
  addBox(group, 0.36, 0.025, 7.37, -1.28, 0.43, -2.925, porchTileMat, false, true);

  // Red rubber welcome doormat at entrance doors
  addBox(group, 0.62, 0.024, 1.56, -0.68, 0.66, -0.25, doormatRedMat, false, true);

  // Photo 3: Iconic yellow plastic Alfamart/Unikommart outdoor trash bin on porch left of door
  const yellowBin = new THREE.Group();
  yellowBin.position.set(-0.56, 0.65, -2.15);
  addBox(yellowBin, 0.36, 0.56, 0.34, 0, 0.28, 0, alfamartYellowMat, true);
  addBox(yellowBin, 0.39, 0.14, 0.37, 0, 0.62, 0, alfamartYellowMat, true);
  addBox(yellowBin, 0.04, 0.1, 0.24, -0.18, 0.6, 0, darkMetalMat);
  group.add(yellowBin);

  // Photo 2 far-left: Stacked yellow beverage crates tucked at North porch corner
  for (let row = 0; row < 2; row += 1) {
    for (let h = 0; h < 3; h += 1) {
      addBox(
        group,
        0.38,
        0.26,
        0.34,
        -0.55,
        0.78 + h * 0.265,
        -6.35 + row * 0.38,
        alfamartYellowMat,
        true
      );
    }
  }

  // Photo 1 right terrace: Metal folding cafe table + 2 plastic stools
  const terraceTable = new THREE.Group();
  terraceTable.position.set(-0.62, 0.65, 3.85);
  addBox(terraceTable, 0.58, 0.035, 0.72, 0, 0.72, 0, darkMetalMat, true);
  for (const tx of [-0.24, 0.24]) {
    for (const tz of [-0.3, 0.3]) {
      addBox(terraceTable, 0.03, 0.72, 0.03, tx, 0.36, tz, darkMetalMat);
    }
  }
  // Two plastic veranda stools
  for (const sz of [0.68, -0.62]) {
    const stool = new THREE.Group();
    stool.position.set(0.02, 0, sz);
    addBox(stool, 0.3, 0.04, 0.3, 0, 0.44, 0, alfamartRedMat, true);
    for (const lx of [-0.11, 0.11]) {
      for (const lz of [-0.11, 0.11]) {
        addBox(stool, 0.03, 0.44, 0.03, lx, 0.22, lz, darkMetalMat);
      }
    }
    terraceTable.add(stool);
  }
  group.add(terraceTable);

  // =========================================================================
  // 3. MAIN STORE SHELL & LIT RECESSED 3D MINIMARKET INTERIOR
  // =========================================================================
  addBox(group, 5.6, 3.82, 14.4, 6.6, 1.91, 0, whiteWallMat, true, true);
  addBox(group, 3.8, 3.82, 0.26, 1.9, 1.91, -7.07, whiteWallMat, true, true);
  addBox(group, 3.8, 3.82, 0.26, 1.9, 1.91, 7.07, whiteWallMat, true, true);
  addBox(group, 0.18, 2.65, 14.0, 3.85, 1.92, 0, soffitWhiteMat, false, true);
  addBox(group, 3.9, 0.06, 14.0, 1.95, 0.62, 0, interiorTileMat, false, true);
  addBox(group, 3.9, 0.16, 14.0, 1.95, 3.16, 0, soffitWhiteMat, false, true);

  // Overhead bright LED fluorescent tube rows inside store
  for (const lz of [-4.6, -0.25, 4.4]) {
    addBox(group, 0.24, 0.05, 3.2, 1.75, 3.05, lz, ledStripMat, false, false);
    addBox(group, 0.24, 0.05, 3.2, 3.05, 3.05, lz, ledStripMat, false, false);
  }

  // Interior Checkout Cashier Counter ("Meja Kasir") + POS monitor visible through glass
  addBox(group, 0.72, 0.96, 2.4, 1.95, 1.12, -2.9, soffitWhiteMat, false, true);
  addBox(group, 0.08, 0.28, 2.42, 1.56, 1.44, -2.9, alfamartRedMat);
  addBox(group, 0.24, 0.34, 0.38, 1.92, 1.78, -2.6, darkMetalMat); // POS terminal
  addBox(group, 0.14, 0.38, 2.8, 3.72, 2.75, -2.9, alfamartRedMat); // Rear cashier header strip

  // Stocked colorful gondola shelves
  const shelfColors = [0xdc2626, 0x2563eb, 0xfacc15, 0x16a34a, 0xf97316, 0xe11d48, 0x0ea5e9];
  const shelfRng = createRng(1945);
  for (const sx of [2.15, 3.42]) {
    for (const sz of [-5.2, 2.6, 4.5, 6.0]) {
      addBox(group, 0.62, 1.74, 1.4, sx, 1.51, sz, creamColumnMat, false, true);
      for (let tier = 0; tier < 4; tier += 1) {
        const sy = 0.94 + tier * 0.36;
        for (let b = 0; b < 3; b += 1) {
          const bHex = shelfColors[Math.floor(shelfRng() * shelfColors.length)];
          const packMat = trackMat(new THREE.MeshStandardMaterial({ color: bHex, roughness: 0.44 }));
          addBox(group, 0.5, 0.22, 0.36, sx - 0.06, sy, sz - 0.42 + b * 0.42, packMat);
        }
      }
    }
  }

  // Illuminated glass-door beverage chillers along interior back wall
  const chillerGlowMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xe0f2fe,
      emissive: 0x7dd3fc,
      emissiveIntensity: 0.62,
      roughness: 0.18,
    })
  );
  addBox(group, 0.65, 2.1, 3.1, 3.42, 1.68, 0.1, darkMetalMat);
  addBox(group, 0.08, 1.78, 2.82, 3.08, 1.72, 0.1, chillerGlowMat);
  for (const cz of [-0.6, 0.1, 0.8]) {
    addBox(group, 0.1, 1.82, 0.05, 3.04, 1.72, cz, silverAluMat);
  }

  // Realistic stacks of royal-blue 19L Aqua water gallons right behind storefront glass (Photos 1 & 3!)
  const gallonBodyGeo = trackGeo(new THREE.CylinderGeometry(0.15, 0.155, 0.42, 12));
  const gallonNeckGeo = trackGeo(new THREE.CylinderGeometry(0.055, 0.12, 0.07, 10));
  const gallonCapGeo = trackGeo(new THREE.CylinderGeometry(0.044, 0.048, 0.05, 8));
  const addGallonStack = (gx: number, gz: number, stackHeight: number) => {
    for (let h = 0; h < stackHeight; h += 1) {
      const baseY = 0.85 + h * 0.47;
      const body = new THREE.Mesh(gallonBodyGeo, gallonBlueMat);
      body.position.set(gx, baseY, gz);
      const neck = new THREE.Mesh(gallonNeckGeo, gallonBlueMat);
      neck.position.set(gx, baseY + 0.23, gz);
      const cap = new THREE.Mesh(gallonCapGeo, soffitWhiteMat);
      cap.position.set(gx, baseY + 0.275, gz);
      group.add(body, neck, cap);
    }
  };
  // Dense blue gallon stacks left of door + right window lower display
  for (const gz of [-6.35, -5.92, -5.48, -5.04, -4.6, -2.02, -1.58, 1.48, 1.92, 2.68, 3.12, 3.56]) {
    addGallonStack(0.36, gz, gz < -4.2 || gz < -1.4 ? 3 : 2);
  }
  for (const gz of [-6.12, -5.68, -5.24, -1.8]) {
    addGallonStack(0.74, gz, 2);
  }

  // =========================================================================
  // 4. FLUTED CREAM COLUMNS, ALUMINUM GLAZING, TRANSOMS & DOUBLE GLASS DOORS
  // =========================================================================
  for (const pz of [-7.0, -2.55, 2.05, 7.0]) {
    addBox(group, 0.44, 2.5, 0.46, -0.02, 1.88, pz, creamColumnMat, true, true);
    // Vertical architectural flute relief strips on street-facing face (Photo 1!)
    for (const fz of [-0.14, 0, 0.14]) {
      addBox(group, 0.04, 2.46, 0.06, -0.245, 1.88, pz + fz, creamFluteMat, false, true);
    }
  }

  // Left glass bay (z = -6.78 .. -2.77) + transom + mullions + red mid stripe
  addBox(group, 0.04, 2.38, 4.02, -0.04, 1.86, -4.775, glassPaneMat, false, false);
  for (const mz of [-5.45, -4.1]) {
    addBox(group, 0.06, 2.4, 0.055, -0.04, 1.86, mz, silverAluMat);
  }
  addBox(group, 0.06, 0.06, 4.02, -0.04, 2.66, -4.775, silverAluMat);
  addBox(group, 0.06, 0.11, 4.02, -0.055, 1.56, -4.775, alfamartRedMat);

  // Center bay sidelights (z = -2.33 .. -1.15 and z = +0.65 .. +1.83)
  addBox(group, 0.04, 2.38, 1.18, -0.04, 1.86, -1.74, glassPaneMat, false, false);
  addBox(group, 0.04, 2.38, 1.18, -0.04, 1.86, 1.24, glassPaneMat, false, false);
  addBox(group, 0.06, 0.06, 1.18, -0.04, 2.66, -1.74, silverAluMat);
  addBox(group, 0.06, 0.06, 1.18, -0.04, 2.66, 1.24, silverAluMat);
  addBox(group, 0.06, 0.11, 1.18, -0.055, 1.56, -1.74, alfamartRedMat);
  addBox(group, 0.06, 0.11, 1.18, -0.055, 1.56, 1.24, alfamartRedMat);

  // Center double aluminum-framed glass entrance doors (z = -1.12 .. +0.62)
  addBox(group, 0.08, 2.44, 0.06, -0.03, 1.86, -1.12, silverAluMat);
  addBox(group, 0.08, 2.44, 0.06, -0.03, 1.86, 0.62, silverAluMat);
  addBox(group, 0.08, 0.06, 1.8, -0.03, 3.06, -0.25, silverAluMat);
  addBox(group, 0.07, 0.06, 1.76, -0.03, 2.66, -0.25, silverAluMat);
  addBox(group, 0.04, 2.28, 1.68, -0.02, 1.82, -0.25, glassPaneMat, false, false);
  addBox(group, 0.07, 2.28, 0.05, -0.02, 1.82, -0.25, silverAluMat);
  addBox(group, 0.08, 0.055, 1.56, -0.06, 1.62, -0.25, silverAluMat);
  addBox(group, 0.06, 0.11, 1.66, -0.05, 1.56, -0.25, alfamartRedMat);
  // Door promo decal on left door leaf
  const doorSticker = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.02, 0.56, 0.36)),
    doorPosterMat
  );
  doorSticker.position.set(-0.06, 2.15, -0.68);
  group.add(doorSticker);

  // Right bay showcase windows (z = +2.27 .. +6.78) + transom + mullions + colorful lower graphic footer
  addBox(group, 0.04, 2.38, 4.52, -0.04, 1.86, 4.525, glassPaneMat, false, false);
  for (const mz of [3.75, 5.25]) {
    addBox(group, 0.06, 2.4, 0.055, -0.04, 1.86, mz, silverAluMat);
  }
  addBox(group, 0.06, 0.06, 4.52, -0.04, 2.66, 4.525, silverAluMat);
  addBox(group, 0.06, 0.11, 4.52, -0.055, 1.56, 4.525, alfamartRedMat);
  const rightFooterDecal = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(4.46, 0.44)),
    windowFooterMat
  );
  rightFooterDecal.position.set(-0.065, 0.96, 4.525);
  rightFooterDecal.rotation.y = -Math.PI / 2;
  group.add(rightFooterDecal);

  // Upper horizontal aluminum storefront transom header & base kickplate
  addBox(group, 0.08, 0.08, 13.7, -0.03, 3.05, 0, silverAluMat);
  addBox(group, 0.08, 0.1, 13.7, -0.03, 0.69, 0, silverAluMat);

  // =========================================================================
  // 5. EXACT RED -> WHITE -> YELLOW FASCIA CANOPY, ROUNDED LIGHTBOX & BANNERS
  // =========================================================================
  // Top dark metal flashing drip edge
  addBox(group, 1.66, 0.05, 14.66, -0.63, 3.79, 0, darkMetalMat, false, false);
  // Wide crimson red Alfamart fascia band
  addBox(group, 1.62, 0.44, 14.62, -0.63, 3.55, 0, alfamartRedMat, true, true);
  // Subtle ACP panel vertical joint seams along fascia
  for (let sz = -6.0; sz <= 6.0; sz += 2.0) {
    addBox(group, 0.015, 0.44, 0.02, -1.445, 3.55, sz, darkMetalMat, false, false);
  }
  // Crisp warm-white middle fascia band
  addBox(group, 1.61, 0.13, 14.6, -0.625, 3.27, 0, fasciaWhiteMat, false, true);
  // Signature golden-yellow bottom fascia stripe (exact order matching Photos 1-3!)
  addBox(group, 1.62, 0.1, 14.62, -0.63, 3.16, 0, alfamartYellowMat, true, false);
  // White paneled canopy soffit + 4 recessed warm-white LED panels
  addBox(group, 1.54, 0.04, 14.54, -0.62, 3.09, 0, soffitWhiteMat, false, false);
  for (const lz of [-5.2, -2.0, 1.6, 5.0]) {
    addBox(group, 0.24, 0.025, 0.68, -0.72, 3.065, lz, ledStripMat, false, false);
  }

  // Protruding rounded-corner "Unikommart" acrylic lightbox signboard (centered over entrance)
  const lightboxGeo = trackGeo(
    new THREE.ExtrudeGeometry(createRoundedRectShape(2.92, 1.04, 0.14), {
      depth: 0.22,
      bevelEnabled: true,
      bevelThickness: 0.028,
      bevelSize: 0.026,
      bevelSegments: 3,
    })
  );
  lightboxGeo.translate(0, 0, -0.11);
  const lightboxBody = new THREE.Mesh(lightboxGeo, signHousingMat);
  lightboxBody.position.set(-1.52, 3.48, -0.25);
  lightboxBody.rotation.y = -Math.PI / 2;
  lightboxBody.castShadow = true;
  group.add(lightboxBody);

  const logoFront = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(2.8, 0.94)),
    logoFaceMat
  );
  logoFront.position.set(-1.662, 3.48, -0.25);
  logoFront.rotation.y = -Math.PI / 2;
  group.add(logoFront);

  // Suspended twin hanging vinyl promo banners over left glass bay (Photos 1 & 3!)
  addBox(group, 0.04, 1.02, 2.86, -1.16, 2.46, -4.55, soffitWhiteMat, true, false);
  const bannerFace = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(2.78, 0.96)),
    promoBannerMat
  );
  bannerFace.position.set(-1.188, 2.46, -4.55);
  bannerFace.rotation.y = -Math.PI / 2;
  group.add(bannerFace);
  for (const rz of [-5.65, -3.45]) {
    connectSegment(
      group,
      new THREE.Vector3(-1.16, 2.97, rz),
      new THREE.Vector3(-1.16, 3.08, rz),
      0.014,
      0.014,
      silverAluMat,
      6
    );
    connectSegment(
      group,
      new THREE.Vector3(-1.14, 2.95, rz),
      new THREE.Vector3(-0.62, 3.08, rz),
      0.012,
      0.012,
      silverAluMat,
      6
    );
  }

  // =========================================================================
  // 6. TRUE HIPPED TERRACOTTA ROOF ("ATAP LIMASAN"), CREEPING IVY & RIGHT ARBOR
  // =========================================================================
  const roofGroup = new THREE.Group();
  roofGroup.name = 'UnikommartHippedRoof';

  // Upper wall infill supporting hipped roof eaves
  addBox(roofGroup, 9.2, 0.72, 13.9, 4.6, 3.82, 0, whiteWallMat, true, true);
  // Underside eave closure soffit
  addBox(roofGroup, 9.6, 0.08, 14.8, 4.5, 3.8, 0, soffitWhiteMat, false, true);

  // True trapezoidal hipped roof (localX: -0.35..+9.35, localZ: -7.45..+7.45, ridge Z: -3.35..+3.35)
  const hipRoofGeo = trackGeo(createHippedRoofGeometry(-0.35, 9.35, -7.45, 7.45, 3.8, 6.35, 3.35));
  const hipRoofMesh = new THREE.Mesh(hipRoofGeo, roofMat);
  hipRoofMesh.castShadow = true;
  hipRoofMesh.receiveShadow = true;
  roofGroup.add(hipRoofMesh);

  // Molded terracotta ridge caps ("bubungan genteng") along main crown & all 4 hip diagonals
  const RN = new THREE.Vector3(4.5, 6.36, -3.35);
  const RS = new THREE.Vector3(4.5, 6.36, 3.35);
  const NW = new THREE.Vector3(-0.35, 3.82, -7.45);
  const SW = new THREE.Vector3(-0.35, 3.82, 7.45);
  const SE = new THREE.Vector3(9.35, 3.82, 7.45);
  const NE = new THREE.Vector3(9.35, 3.82, -7.45);
  connectSegment(roofGroup, RN, RS, 0.14, 0.14, darkRoofRidgeMat, 8, true);
  connectSegment(roofGroup, RN, NW, 0.11, 0.12, darkRoofRidgeMat, 8, true);
  connectSegment(roofGroup, RN, NE, 0.11, 0.12, darkRoofRidgeMat, 8, true);
  connectSegment(roofGroup, RS, SW, 0.11, 0.12, darkRoofRidgeMat, 8, true);
  connectSegment(roofGroup, RS, SE, 0.11, 0.12, darkRoofRidgeMat, 8, true);

  // Photo 3 right edge: White plastered South firewall parapet fin rising above red fascia
  addBox(roofGroup, 2.7, 1.05, 0.24, 1.4, 4.32, 7.18, whiteWallMat, true, true);
  addBox(roofGroup, 2.78, 0.08, 0.3, 1.4, 4.86, 7.18, plinthWhiteMat);

  // Outdoor AC condenser unit tucked on right upper facade + copper piping
  addBox(roofGroup, 0.3, 0.54, 0.78, 0.18, 4.02, 5.2, acUnitMat, true, false);
  const acFan = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.19, 0.19, 0.04, 12)),
    darkMetalMat
  );
  acFan.rotation.z = Math.PI / 2;
  acFan.position.set(0.02, 4.02, 5.04);
  roofGroup.add(acFan);
  addBox(roofGroup, 0.05, 0.42, 0.05, 0.15, 3.8, 5.62, soffitWhiteMat);

  // Photo 1 & 2 left rear: Lower adjacent terracotta annex roof peeking behind bamboo shelters
  const leftAnnexGeo = trackGeo(
    createHippedRoofGeometry(2.5, 7.8, -9.35, -7.35, 3.35, 4.45, 0.2)
  );
  const leftAnnexMesh = new THREE.Mesh(leftAnnexGeo, roofMat);
  leftAnnexMesh.castShadow = true;
  leftAnnexMesh.receiveShadow = true;
  roofGroup.add(leftAnnexMesh);

  // Photo 1 & 3: Dense 3D creeping green roof ivy blanket cascading across the South/right slope!
  const vineRng = createRng(3099);
  const vineMats = [vineDarkMat, vineMidMat, vineBrightMat];
  const vineClusterGeo = trackGeo(new THREE.DodecahedronGeometry(0.32, 0));
  for (let i = 0; i < 48; i += 1) {
    const tSlope = 0.04 + vineRng() * 0.88; // 0 = eave, 1 = ridge
    const xPos = THREE.MathUtils.lerp(-0.22, 4.35, tSlope);
    const yPos = THREE.MathUtils.lerp(3.88, 6.28, tSlope) + 0.08;
    const zMinSlope = THREE.MathUtils.lerp(1.4, 0.8, tSlope);
    const zMaxSlope = THREE.MathUtils.lerp(7.35, 3.4, tSlope);
    const zPos = zMinSlope + vineRng() * (zMaxSlope - zMinSlope);

    const cl = new THREE.Mesh(vineClusterGeo, vineMats[Math.floor(vineRng() * vineMats.length)]);
    cl.position.set(xPos, yPos, zPos);
    cl.scale.set(
      0.95 + vineRng() * 0.85,
      0.34 + vineRng() * 0.22,
      1.0 + vineRng() * 0.95
    );
    cl.rotation.set(vineRng() * 0.4, vineRng() * Math.PI, -0.46 + (vineRng() - 0.5) * 0.18);
    roofGroup.add(cl);
  }

  // Photo 1 far-right: Flowering vine-draped wooden pergola/arbor hugging South edge (localZ <= 7.62)
  addBox(roofGroup, 0.09, 3.1, 0.09, -0.82, 1.55, 7.52, woodPoleMat, true);
  addBox(roofGroup, 0.09, 3.1, 0.09, 0.72, 1.55, 7.52, woodPoleMat, true);
  addBox(roofGroup, 1.85, 0.1, 0.34, -0.05, 3.12, 7.42, woodPoleMat);
  const blossomGeo = trackGeo(new THREE.SphereGeometry(0.045, 6, 5));
  for (let i = 0; i < 16; i += 1) {
    const bx = -1.1 + vineRng() * 2.1;
    const by = 2.78 + vineRng() * 0.62;
    const bz = 7.22 + vineRng() * 0.34;
    const leaf = new THREE.Mesh(vineClusterGeo, vineMats[Math.floor(vineRng() * vineMats.length)]);
    leaf.position.set(bx, by, bz);
    leaf.scale.set(0.65 + vineRng() * 0.45, 0.45 + vineRng() * 0.35, 0.52);
    roofGroup.add(leaf);
    if (i % 2 === 0) {
      const fl = new THREE.Mesh(blossomGeo, yellowBlossomMat);
      fl.position.set(bx - 0.1, by - 0.06, bz - 0.06);
      roofGroup.add(fl);
    }
  }
  group.add(roofGroup);

  // =========================================================================
  // 7. ICONIC LEFT-SIDE CURVED-ROOF BAMBOO BENCH GAZEBOS + BRICK WALL + BANANA TREE
  // =========================================================================
  const gazeboGroup = new THREE.Group();
  gazeboGroup.name = 'UnikommartBambooGazebos';

  // Two consecutive curved barrel-vault polycarbonate shelters with rustic bamboo benches (Photo 1 left!)
  const gazeboCentersX = [-4.65, -2.55];
  for (const gx of gazeboCentersX) {
    const bay = new THREE.Group();
    bay.position.set(gx, 0.035, -6.58);

    // 4 vertical varnished bamboo support posts
    for (const px of [-0.92, 0.92]) {
      for (const pz of [-0.62, 0.62]) {
        const post = new THREE.Mesh(
          trackGeo(new THREE.CylinderGeometry(0.036, 0.044, 2.08, 8)),
          bambooMat
        );
        post.position.set(px, 1.04, pz);
        post.castShadow = true;
        bay.add(post);
      }
      // Side top tie beam
      connectSegment(
        bay,
        new THREE.Vector3(px, 2.04, -0.62),
        new THREE.Vector3(px, 2.04, 0.62),
        0.028,
        0.028,
        bambooMat,
        6
      );
    }
    // Front & back top eaves rails
    for (const pz of [-0.62, 0.62]) {
      connectSegment(
        bay,
        new THREE.Vector3(-0.98, 2.04, pz),
        new THREE.Vector3(0.98, 2.04, pz),
        0.028,
        0.028,
        bambooMat,
        6
      );
    }

    // Curved barrel-vault translucent cream polycarbonate roof
    const vaultRadius = 0.86;
    const vaultGeo = trackGeo(
      new THREE.CylinderGeometry(
        vaultRadius,
        vaultRadius,
        2.06,
        14,
        1,
        true,
        -Math.PI * 0.42,
        Math.PI * 0.84
      )
    );
    vaultGeo.rotateZ(Math.PI / 2);
    const vaultMesh = new THREE.Mesh(vaultGeo, polycarbCanopyMat);
    vaultMesh.position.set(0, 1.88, 0);
    vaultMesh.castShadow = true;
    bay.add(vaultMesh);

    // 3 arched dark-bamboo ribs bracing the curved polycarbonate canopy
    const ribGeo = trackGeo(
      new THREE.TorusGeometry(vaultRadius - 0.015, 0.022, 6, 14, Math.PI * 0.84)
    );
    for (const rx of [-0.92, 0, 0.92]) {
      const rib = new THREE.Mesh(ribGeo, bambooMat);
      rib.position.set(rx, 1.88, 0);
      rib.rotation.y = Math.PI / 2;
      rib.rotation.z = Math.PI * 0.08;
      bay.add(rib);
    }

    // Rustic varnished slatted bamboo long bench underneath each shelter
    const bench = new THREE.Group();
    bench.position.set(0, 0, -0.14);
    // 4 bamboo legs + diagonal X-brace struts
    for (const bx of [-0.74, 0.74]) {
      for (const bz of [-0.26, 0.26]) {
        const leg = new THREE.Mesh(
          trackGeo(new THREE.CylinderGeometry(0.026, 0.03, 0.48, 7)),
          bambooMat
        );
        leg.position.set(bx, 0.24, bz);
        bench.add(leg);
      }
      connectSegment(
        bench,
        new THREE.Vector3(bx, 0.48, -0.26),
        new THREE.Vector3(bx, 0.94, -0.36),
        0.024,
        0.026,
        bambooMat,
        6
      );
      // Bamboo armrest
      connectSegment(
        bench,
        new THREE.Vector3(bx, 0.68, -0.3),
        new THREE.Vector3(bx, 0.66, 0.26),
        0.022,
        0.022,
        bambooLightMat,
        6
      );
      connectSegment(
        bench,
        new THREE.Vector3(bx, 0.46, 0.26),
        new THREE.Vector3(bx, 0.66, 0.26),
        0.02,
        0.02,
        bambooMat,
        6
      );
    }
    // Horizontal slatted bamboo seat (5 round bamboo poles)
    for (let s = 0; s < 5; s += 1) {
      const sz = -0.22 + s * 0.11;
      connectSegment(
        bench,
        new THREE.Vector3(-0.82, 0.47, sz),
        new THREE.Vector3(0.82, 0.47, sz),
        0.024,
        0.024,
        bambooLightMat,
        6,
        true
      );
    }
    // Horizontal slatted bamboo backrest (3 poles)
    for (let b = 0; b < 3; b += 1) {
      const by = 0.64 + b * 0.13;
      const bz = -0.29 - b * 0.03;
      connectSegment(
        bench,
        new THREE.Vector3(-0.82, by, bz),
        new THREE.Vector3(0.82, by, bz),
        0.022,
        0.022,
        bambooLightMat,
        6
      );
    }
    bay.add(bench);
    gazeboGroup.add(bay);
  }

  // Weathered white-plaster & exposed brick garden perimeter wall behind bamboo shelters
  addBox(gazeboGroup, 7.0, 1.95, 0.18, -3.3, 1.0, -7.55, brickWallMat, true, true);
  addBox(gazeboGroup, 7.08, 0.08, 0.24, -3.3, 2.0, -7.55, plinthWhiteMat);

  // Tropical Banana Tree ("Pohon Pisang") rising behind the bamboo shelters (Photos 1, 2, 3!)
  const bananaTree = new THREE.Group();
  bananaTree.position.set(-4.2, 0.035, -8.35);
  const bStem = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.11, 0.16, 2.65, 8)),
    bananaStemMat
  );
  bStem.position.y = 1.32;
  bananaTree.add(bStem);

  const bBladeGeo = trackGeo(new THREE.PlaneGeometry(0.46, 1.45, 2, 4));
  // Subtle natural downward arch on banana leaf blade
  const bPos = bBladeGeo.attributes.position;
  for (let i = 0; i < bPos.count; i += 1) {
    const vy = bPos.getY(i); // -0.725 .. +0.725
    const t = Math.max(0, Math.min(1, (vy + 0.725) / 1.45));
    bPos.setZ(i, -Math.pow(t, 1.8) * 0.42);
    // Taper tip & base
    const widthScale = Math.sin(t * Math.PI) * 0.85 + 0.15;
    bPos.setX(i, bPos.getX(i) * widthScale);
  }
  bBladeGeo.computeVertexNormals();
  for (let i = 0; i < 8; i += 1) {
    const yaw = (i / 8) * Math.PI * 2 + 0.35;
    const pivot = new THREE.Group();
    pivot.position.set(0, 2.35 + (i % 3) * 0.16, 0);
    pivot.rotation.y = yaw;
    const blade = new THREE.Mesh(bBladeGeo, bananaLeafMat);
    blade.position.set(0, 0.56, 0.34);
    blade.rotation.x = 0.78 + (i % 3) * 0.18;
    pivot.add(blade);
    bananaTree.add(pivot);
  }
  gazeboGroup.add(bananaTree);
  group.add(gazeboGroup);

  // =========================================================================
  // 8. ICONIC TALL RED-AND-YELLOW DOUBLE-SIDED STREET PYLON SIGN (Photos 1-3!)
  // =========================================================================
  const pylonGroup = new THREE.Group();
  pylonGroup.name = 'UnikommartPylonSign';
  pylonGroup.position.set(-7.05, 0.02, -7.35);
  pylonGroup.rotation.y = -0.22;

  // Concrete pedestal plinth
  addBox(pylonGroup, 0.42, 0.32, 0.42, 0, 0.16, 0.88, graniteCubeMat, true, true);
  // Iconic split-color mast: golden-yellow lower pole + crimson-red upper pole
  const mastLower = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.068, 0.078, 1.48, 12)),
    alfamartYellowMat
  );
  mastLower.position.set(0, 0.98, 0.88);
  mastLower.castShadow = true;
  const mastUpper = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.064, 0.068, 2.86, 12)),
    alfamartRedMat
  );
  mastUpper.position.set(0, 3.14, 0.88);
  mastUpper.castShadow = true;
  pylonGroup.add(mastLower, mastUpper);

  // Top & bottom tubular red cantilevered frame brackets holding cabinet
  connectSegment(
    pylonGroup,
    new THREE.Vector3(0, 4.44, 0.88),
    new THREE.Vector3(0, 4.44, -0.78),
    0.042,
    0.042,
    alfamartRedMat,
    8
  );
  connectSegment(
    pylonGroup,
    new THREE.Vector3(0, 2.66, 0.88),
    new THREE.Vector3(0, 2.66, -0.78),
    0.042,
    0.042,
    alfamartRedMat,
    8
  );

  // Double-sided rounded illuminated pylon sign cabinet (faces street -X & store +X)
  const pylonCabGeo = trackGeo(
    new THREE.ExtrudeGeometry(createRoundedRectShape(1.74, 1.62, 0.18), {
      depth: 0.22,
      bevelEnabled: true,
      bevelThickness: 0.03,
      bevelSize: 0.028,
      bevelSegments: 3,
    })
  );
  pylonCabGeo.translate(0, 0, -0.11);
  const pylonCab = new THREE.Mesh(pylonCabGeo, signHousingMat);
  pylonCab.position.set(0, 3.55, -0.02);
  pylonCab.rotation.y = -Math.PI / 2;
  pylonCab.castShadow = true;
  pylonGroup.add(pylonCab);

  const pylonFaceGeo = trackGeo(new THREE.PlaneGeometry(1.62, 1.52));
  const pylonFront = new THREE.Mesh(pylonFaceGeo, pylonFaceMat);
  pylonFront.position.set(-0.145, 3.55, -0.02);
  pylonFront.rotation.y = -Math.PI / 2;
  const pylonBack = new THREE.Mesh(pylonFaceGeo, pylonFaceMat);
  pylonBack.position.set(0.145, 3.55, -0.02);
  pylonBack.rotation.y = Math.PI / 2;
  pylonGroup.add(pylonFront, pylonBack);
  group.add(pylonGroup);

  // =========================================================================
  // 9. SIDEWALK GARDEN PLANTERS, GRANITE SITTING CUBES, STAGHORN FERNS & POLES
  // =========================================================================
  const plantersGroup = new THREE.Group();
  plantersGroup.name = 'UnikommartSidewalkPlanters';

  const bladeGeo = trackGeo(new THREE.PlaneGeometry(0.09, 0.56, 1, 2));
  const bpAttr = bladeGeo.attributes.position;
  for (let i = 0; i < bpAttr.count; i += 1) {
    const vy = bpAttr.getY(i);
    const t = Math.max(0, Math.min(1, (vy + 0.28) / 0.56));
    bpAttr.setZ(i, -t * t * 0.16);
    bpAttr.setX(i, bpAttr.getX(i) * (1 - t * 0.72));
  }
  bladeGeo.computeVertexNormals();

  const buildSidewalkPlanter = (px: number, pz: number, depthZ: number, seed: number) => {
    const p = new THREE.Group();
    p.position.set(px, 0.02, pz);
    const w = 1.38;
    const h = 0.22;
    // Granite curb surround & dark garden soil bed
    addBox(p, w, h, 0.12, 0, h * 0.5, -depthZ * 0.5, planterCurbMat, true, true);
    addBox(p, w, h, 0.12, 0, h * 0.5, depthZ * 0.5, planterCurbMat, true, true);
    addBox(p, 0.12, h, depthZ, -w * 0.5, h * 0.5, 0, planterCurbMat, true, true);
    addBox(p, 0.12, h, depthZ, w * 0.5, h * 0.5, 0, planterCurbMat, true, true);
    addBox(p, w - 0.18, h - 0.04, depthZ - 0.18, 0, (h - 0.04) * 0.5, 0, soilMat, false, true);

    // Lush clumps of arching green tropical iris / pandan blades & mossy groundcover
    const pRng = createRng(seed);
    const clumpCount = 26;
    for (let c = 0; c < clumpCount; c += 1) {
      const cx = (pRng() - 0.5) * (w - 0.36);
      const cz = (pRng() - 0.5) * (depthZ - 0.36);
      // Skip tight center occupied by tree trunk
      if (Math.hypot(cx - 0.22, cz) < 0.34) continue;
      const blade = new THREE.Mesh(bladeGeo, c % 3 === 0 ? vineBrightMat : irisLeafMat);
      blade.position.set(cx, h + 0.16 + pRng() * 0.08, cz);
      blade.rotation.y = pRng() * Math.PI * 2;
      blade.rotation.x = 0.18 + pRng() * 0.28;
      blade.scale.setScalar(0.8 + pRng() * 0.55);
      p.add(blade);
    }
    plantersGroup.add(p);
  };
  // Wrap BOTH framing street trees (left-center localZ=-4.2 and right/South localZ=+6.1)
  buildSidewalkPlanter(-7.55, -4.2, 2.65, 9101);
  buildSidewalkPlanter(-7.55, 6.1, 2.35, 9102);

  // 3 Iconic Weathered Square Granite Sitting Cubes ("Batu Duduk Kubus", Photos 1-3!)
  const addGraniteCube = (cx: number, cz: number, rotY: number) => {
    const cube = new THREE.Group();
    cube.position.set(cx, 0.02, cz);
    cube.rotation.y = rotY;
    addBox(cube, 0.48, 0.4, 0.48, 0, 0.2, 0, graniteCubeMat, true, true);
    addBox(cube, 0.44, 0.05, 0.44, 0, 0.425, 0, planterCurbMat, true, true);
    plantersGroup.add(cube);
  };
  addGraniteCube(-8.35, -6.05, 0.04);
  addGraniteCube(-8.35, -2.35, -0.05);
  addGraniteCube(-8.35, -1.78, 0.06);
  group.add(plantersGroup);

  // Giant Sculpted Staghorn Ferns ("Simbar Menjangan") hugging BOTH framing tree trunks!
  const fernsGroup = new THREE.Group();
  fernsGroup.name = 'UnikommartStaghornFerns';

  const frondGeo = trackGeo(new THREE.PlaneGeometry(0.14, 0.88, 1, 3));
  const fAttr = frondGeo.attributes.position;
  for (let i = 0; i < fAttr.count; i += 1) {
    const vy = fAttr.getY(i);
    const t = Math.max(0, Math.min(1, (0.44 - vy) / 0.88)); // 0 top, 1 bottom tip
    fAttr.setZ(i, Math.sin(t * Math.PI) * 0.14 - t * 0.12);
    fAttr.setX(i, fAttr.getX(i) * (0.65 + t * 0.7));
  }
  frondGeo.computeVertexNormals();

  const addStaghornFern = (fx: number, fy: number, fz: number) => {
    const fg = new THREE.Group();
    fg.position.set(fx, fy, fz);

    // Layered papery-brown scalloped basal shield fronds hugging trunk bark
    for (let s = 0; s < 5; s += 1) {
      const shield = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.28, 9, 7)), fernShieldMat);
      const ang = -0.7 + s * 0.35;
      shield.scale.set(0.36, 0.92, 0.78);
      shield.position.set(-0.04 - (s % 2) * 0.04, 0.12 + Math.cos(ang) * 0.08, Math.sin(ang) * 0.2);
      shield.rotation.y = ang * 0.5;
      fg.add(shield);
    }
    // 14 gracefully drooping forked bright-green ribbon fronds
    for (let i = 0; i < 14; i += 1) {
      const spread = (i / 13 - 0.5) * 2.1;
      const frond = new THREE.Mesh(frondGeo, i % 3 === 0 ? vineBrightMat : fernLeafMat);
      frond.position.set(
        -0.16 - (i % 3) * 0.06,
        -0.28 - (i % 2) * 0.08,
        spread * 0.24
      );
      frond.rotation.y = -Math.PI / 2 + spread * 0.48;
      frond.rotation.z = 0.26 + (i % 3) * 0.1;
      frond.scale.setScalar(0.75 + (i % 4) * 0.14);
      fg.add(frond);
    }
    fernsGroup.add(fg);
  };
  addStaghornFern(-7.55, 2.25, -4.2);
  addStaghornFern(-7.55, 2.25, 6.1);
  group.add(fernsGroup);

  // Bundled Bandung Utility Poles, Coiled Fiber-Optic Loops & Dense Overhead Cable Web
  const polesGroup = new THREE.Group();
  polesGroup.name = 'UnikommartBundledUtilityPoles';
  const poleSpecs: Array<{ x: number; z: number; r: number; h: number; mat: THREE.Material }> = [
    { x: -7.22, z: -5.65, r: 0.088, h: 7.7, mat: poleRustMat },
    { x: -7.42, z: -5.42, r: 0.074, h: 7.5, mat: poleDarkSteelMat },
    { x: -7.14, z: -5.92, r: 0.07, h: 7.35, mat: woodPoleMat },
    { x: -7.48, z: -5.78, r: 0.076, h: 7.65, mat: poleRustMat },
    { x: -7.32, z: -6.12, r: 0.066, h: 7.2, mat: poleDarkSteelMat },
  ];
  for (const ps of poleSpecs) {
    const pMesh = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(ps.r * 0.78, ps.r, ps.h, 8)),
      ps.mat
    );
    pMesh.position.set(ps.x, ps.h * 0.5, ps.z);
    pMesh.castShadow = true;
    polesGroup.add(pMesh);
  }
  // Metal strapping bands binding the pole cluster + red/white street lamp reflector box (Photo 1!)
  for (const by of [1.8, 3.6, 5.4]) {
    const band = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.32, 0.018, 6, 16)),
      darkMetalMat
    );
    band.rotation.x = Math.PI / 2;
    band.position.set(-7.32, by, -5.78);
    polesGroup.add(band);
  }
  addBox(polesGroup, 0.24, 0.38, 0.22, -7.34, 3.85, -5.65, silverAluMat);
  addBox(polesGroup, 0.16, 0.28, 0.16, -7.52, 4.95, -5.5, soffitWhiteMat);
  addBox(polesGroup, 0.17, 0.08, 0.17, -7.52, 5.02, -5.5, alfamartRedMat);

  // Thick coiled black fiber-optic cable loops resting at base & mid-pole (Photos 2 & 3!)
  const coilGeo = trackGeo(new THREE.TorusGeometry(0.34, 0.042, 7, 18));
  const baseCoil1 = new THREE.Mesh(coilGeo, cableBlackMat);
  baseCoil1.position.set(-7.58, 0.42, -5.75);
  baseCoil1.rotation.y = Math.PI / 2 + 0.15;
  const baseCoil2 = new THREE.Mesh(coilGeo, cableBlackMat);
  baseCoil2.position.set(-7.62, 0.38, -5.52);
  baseCoil2.rotation.y = Math.PI / 2 - 0.12;
  const highCoil = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.28, 0.032, 7, 16)),
    cableBlackMat
  );
  highCoil.position.set(-7.58, 5.42, -5.78);
  highCoil.rotation.y = Math.PI / 2;
  polesGroup.add(baseCoil1, baseCoil2, highCoil);

  // Dense multi-strand sagging overhead black Bandung cables across Unikommart frontage
  const cableStrands: Array<{ yStart: number; yEnd: number; sag: number; xOff: number; r: number }> = [
    { yStart: 6.45, yEnd: 6.38, sag: 0.45, xOff: -7.24, r: 0.022 },
    { yStart: 6.32, yEnd: 6.26, sag: 0.56, xOff: -7.34, r: 0.018 },
    { yStart: 6.18, yEnd: 6.12, sag: 0.48, xOff: -7.42, r: 0.02 },
    { yStart: 6.02, yEnd: 5.98, sag: 0.62, xOff: -7.28, r: 0.016 },
    { yStart: 5.88, yEnd: 5.84, sag: 0.52, xOff: -7.38, r: 0.016 },
    { yStart: 5.74, yEnd: 5.72, sag: 0.44, xOff: -7.46, r: 0.015 },
    { yStart: 5.62, yEnd: 5.58, sag: 0.58, xOff: -7.3, r: 0.014 },
    { yStart: 5.48, yEnd: 5.46, sag: 0.38, xOff: -7.4, r: 0.014 },
  ];
  for (const cs of cableStrands) {
    const curve = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(cs.xOff, cs.yStart, -8.35),
      new THREE.Vector3(cs.xOff - 0.08, (cs.yStart + cs.yEnd) * 0.5 - cs.sag, -0.5),
      new THREE.Vector3(cs.xOff, cs.yEnd, 7.35)
    );
    const wire = new THREE.Mesh(
      trackGeo(new THREE.TubeGeometry(curve, 10, cs.r, 4, false)),
      cableBlackMat
    );
    polesGroup.add(wire);
  }
  group.add(polesGroup);

  // =========================================================================
  // 10. REAL GLB PARKED SILVER HATCHBACK + 3 GLB PARKED SCOOTER SLOTS
  // =========================================================================
  const bikeSlots: UnikommartBikeSlot[] = [];

  const createParkedScooterSlot = (
    sx: number,
    sz: number,
    rotY: number,
    variant: OpenSourceBikeVariant,
    bodyHex: number,
    leanZ: number
  ) => {
    const bikeRoot = new THREE.Group();
    bikeRoot.position.set(sx, 0.035, sz);
    bikeRoot.rotation.y = rotY;

    const fallbackGroup = new THREE.Group();
    const paintMat = trackMat(
      new THREE.MeshStandardMaterial({ color: bodyHex, roughness: 0.34, metalness: 0.32 })
    );
    for (const tz of [-0.54, 0.56]) {
      const wheel = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.22, 0.22, 0.11, 12)),
        rubberTireMat
      );
      wheel.rotation.z = Math.PI / 2;
      wheel.position.set(0, 0.22, tz);
      wheel.castShadow = true;
      fallbackGroup.add(wheel);
    }
    addBox(fallbackGroup, 0.34, 0.14, 0.64, 0, 0.32, 0.04, paintMat, true);
    addBox(fallbackGroup, 0.4, 0.34, 0.68, 0, 0.58, -0.34, paintMat, true);
    addBox(fallbackGroup, 0.34, 0.12, 0.64, 0, 0.79, -0.3, blackPlasticMat, true);
    addBox(fallbackGroup, 0.36, 0.56, 0.28, 0, 0.64, 0.38, paintMat, true);
    addBox(fallbackGroup, 0.58, 0.055, 0.12, 0, 0.96, 0.36, darkMetalMat);
    addBox(fallbackGroup, 0.17, 0.1, 0.02, 0, 0.42, -0.7, silverAluMat);
    fallbackGroup.rotation.z = leanZ;

    bikeRoot.add(fallbackGroup);
    group.add(bikeRoot);
    bikeSlots.push({ bikeRoot, fallbackGroup, variant, bodyHex, leanZ });
  };

  // 3 realistic parked scooters matching Photo 1 & 3 (upgraded to GLB in DagoToUnikomStreetBuilder!)
  createParkedScooterSlot(-2.35, -2.2, Math.PI * 0.44, 'MATIC', 0x181c22, 0.08);
  createParkedScooterSlot(-2.45, -4.15, Math.PI * 0.56, 'MAXI', 0x222933, -0.07);
  createParkedScooterSlot(-5.55, -4.75, Math.PI * 0.68, 'SCOOPY_RETRO', 0x4a403a, 0.08);

  // Photo 1: Metallic silver hatchback (Honda Jazz style) parked nose-in on right edge of apron
  const suvRoot = new THREE.Group();
  suvRoot.name = 'UnikommartParkedSuv';
  suvRoot.position.set(-3.25, 0.035, 5.75);
  suvRoot.rotation.y = Math.PI / 2;

  const suvFallback = new THREE.Group();
  const silverCarMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xd4d8de,
      roughness: 0.24,
      metalness: 0.52,
      clearcoat: 0.78,
    })
  );
  addBox(suvFallback, 1.72, 0.64, 3.96, 0, 0.58, 0, silverCarMat, true, true);
  addBox(suvFallback, 1.54, 0.56, 2.38, 0, 1.18, -0.22, silverCarMat, true, true);
  addBox(suvFallback, 1.58, 0.42, 2.15, 0, 1.18, -0.22, glassPaneMat, false, false);
  // Rear taillights & license plate facing street (-Z local)
  addBox(suvFallback, 0.34, 0.16, 0.05, -0.62, 0.78, -1.98, alfamartRedMat);
  addBox(suvFallback, 0.34, 0.16, 0.05, 0.62, 0.78, -1.98, alfamartRedMat);
  addBox(suvFallback, 0.42, 0.12, 0.04, 0, 0.6, -1.99, blackPlasticMat);
  for (const wx of [-0.82, 0.82]) {
    for (const wz of [-1.26, 1.26]) {
      const tire = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.32, 0.32, 0.22, 14)),
        rubberTireMat
      );
      tire.rotation.z = Math.PI / 2;
      tire.position.set(wx, 0.32, wz);
      suvFallback.add(tire);
    }
  }
  suvRoot.add(suvFallback);
  group.add(suvRoot);

  // =========================================================================
  // 11. LIFELIKE CONNECTED PEOPLE (ZERO FLOATING JOINTS!)
  // =========================================================================
  const addHeadAndHair = (
    parent: THREE.Object3D,
    hx: number,
    hy: number,
    hz: number,
    faceSkin: THREE.Material
  ) => {
    const neck = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.05, 0.058, 0.08, 8)), faceSkin);
    neck.position.set(hx, hy - 0.11, hz);
    const head = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.118, 12, 10)), faceSkin);
    head.position.set(hx, hy, hz);
    const hair = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.124, 12, 10)), hairBlackMat);
    hair.scale.set(1.02, 0.72, 1.03);
    hair.position.set(hx + 0.01, hy + 0.045, hz);
    parent.add(neck, head, hair);
  };

  // 11A. UnikommartStaffProp (MUST keep exact name + StaffLeftHand / StaffRightHand!)
  const staffGroup = new THREE.Group();
  staffGroup.name = 'UnikommartStaffProp';
  staffGroup.position.set(-1.25, 0.035, 6.55);

  const staffHandGeo = trackGeo(new THREE.SphereGeometry(0.044, 8, 8));
  // Connected legs + sneakers
  for (const side of [-1, 1] as const) {
    const hip = new THREE.Vector3(0, 0.82, side * 0.1);
    const knee = new THREE.Vector3(-0.04, 0.44, side * 0.105);
    const ankle = new THREE.Vector3(0.01, 0.07, side * 0.105);
    connectSegment(staffGroup, hip, knee, 0.072, 0.06, darkMetalMat, 8, true);
    connectSegment(staffGroup, knee, ankle, 0.058, 0.046, darkMetalMat, 8, true);
    addBox(staffGroup, 0.22, 0.075, 0.095, -0.04, 0.038, side * 0.105, blackPlasticMat, true);
  }
  // Leaning red Alfamart polo torso with blue collar & yellow shoulder accent
  const staffPelvis = new THREE.Vector3(0, 0.82, 0);
  const staffChest = new THREE.Vector3(-0.14, 1.24, 0);
  connectSegment(staffGroup, staffPelvis, staffChest, 0.165, 0.14, alfamartRedMat, 10, true);
  const staffCollar = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.082, 0.105, 0.065, 10)),
    alfamartBlueMat
  );
  staffCollar.position.set(-0.16, 1.28, 0);
  staffCollar.rotation.z = 0.28;
  const staffTrim = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.168, 0.168, 0.045, 10)),
    alfamartYellowMat
  );
  staffTrim.position.set(-0.08, 1.06, 0);
  staffTrim.rotation.z = 0.3;
  staffGroup.add(staffCollar, staffTrim);
  addHeadAndHair(staffGroup, -0.21, 1.44, 0, skinMat);

  // Mathematically connected Left & Right Arms reaching toward black bin/bag
  for (const side of [-1, 1] as const) {
    const shoulder = new THREE.Vector3(-0.14, 1.22, side * 0.185);
    const elbow = new THREE.Vector3(-0.3, 0.98, side * 0.21);
    const wrist = new THREE.Vector3(-0.46, 0.74, side * 0.12);
    connectSegment(staffGroup, shoulder, elbow, 0.052, 0.045, alfamartRedMat, 8, true);
    connectSegment(staffGroup, elbow, wrist, 0.042, 0.034, skinMat, 8, true);
    const hand = new THREE.Mesh(staffHandGeo, skinMat);
    hand.name = side < 0 ? 'StaffLeftHand' : 'StaffRightHand';
    hand.position.copy(wrist);
    staffGroup.add(hand);
  }
  // Black plastic trash bin + tied trash bag beside staff
  const binCyl = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.22, 0.18, 0.56, 12)),
    blackPlasticMat
  );
  binCyl.position.set(-0.56, 0.28, -0.18);
  const trashBag = new THREE.Mesh(trackGeo(new THREE.DodecahedronGeometry(0.2, 1)), blackPlasticMat);
  trashBag.position.set(-0.56, 0.56, 0.14);
  trashBag.scale.set(1.08, 0.86, 1.0);
  staffGroup.add(binCyl, trashBag);
  group.add(staffGroup);

  // 11B. Photo 1 center foreground: Seated security/attendant on granite sitting cube (black uniform + green lanyard!)
  const attendant = new THREE.Group();
  attendant.name = 'UnikommartSeatedAttendant';
  attendant.position.set(-8.35, 0.47, -1.78);
  attendant.rotation.y = 0.28; // slightly angled facing road & customers
  // Seated pelvis & upright black uniform torso
  connectSegment(
    attendant,
    new THREE.Vector3(0.02, 0.06, 0),
    new THREE.Vector3(0.05, 0.54, 0),
    0.165,
    0.15,
    blackPlasticMat,
    10,
    true
  );
  // Green ID lanyard draped across chest (exact Photo 1 detail!)
  connectSegment(
    attendant,
    new THREE.Vector3(-0.08, 0.5, -0.06),
    new THREE.Vector3(-0.14, 0.24, 0),
    0.012,
    0.012,
    lanyardGreenMat,
    6
  );
  connectSegment(
    attendant,
    new THREE.Vector3(-0.08, 0.5, 0.06),
    new THREE.Vector3(-0.14, 0.24, 0),
    0.012,
    0.012,
    lanyardGreenMat,
    6
  );
  addHeadAndHair(attendant, 0.03, 0.72, 0, skinDarkMat);
  // Right planted leg
  connectSegment(
    attendant,
    new THREE.Vector3(0.0, 0.06, 0.11),
    new THREE.Vector3(-0.34, 0.02, 0.14),
    0.072,
    0.06,
    blackPlasticMat,
    8,
    true
  );
  connectSegment(
    attendant,
    new THREE.Vector3(-0.34, 0.02, 0.14),
    new THREE.Vector3(-0.36, -0.4, 0.14),
    0.058,
    0.046,
    blackPlasticMat,
    8,
    true
  );
  addBox(attendant, 0.22, 0.07, 0.095, -0.42, -0.42, 0.14, darkMetalMat, true);
  // Left leg casually crossed over right knee (exact Photo 1 posture!)
  connectSegment(
    attendant,
    new THREE.Vector3(0.0, 0.06, -0.11),
    new THREE.Vector3(-0.34, 0.08, 0.05),
    0.072,
    0.06,
    blackPlasticMat,
    8,
    true
  );
  connectSegment(
    attendant,
    new THREE.Vector3(-0.34, 0.08, 0.05),
    new THREE.Vector3(-0.46, -0.18, 0.28),
    0.056,
    0.044,
    blackPlasticMat,
    8,
    true
  );
  addBox(attendant, 0.2, 0.07, 0.09, -0.5, -0.22, 0.34, darkMetalMat, true);
  // Connected arms resting in lap holding phone
  for (const side of [-1, 1] as const) {
    const sh = new THREE.Vector3(0.03, 0.49, side * 0.185);
    const el = new THREE.Vector3(-0.1, 0.25, side * 0.21);
    const wr = new THREE.Vector3(-0.24, 0.16, side * 0.05);
    connectSegment(attendant, sh, el, 0.05, 0.044, blackPlasticMat, 8, true);
    connectSegment(attendant, el, wr, 0.04, 0.032, skinDarkMat, 8, true);
    const hMesh = new THREE.Mesh(staffHandGeo, skinDarkMat);
    hMesh.position.copy(wr);
    attendant.add(hMesh);
  }
  addBox(attendant, 0.07, 0.02, 0.12, -0.26, 0.18, 0, darkMetalMat); // phone
  group.add(attendant);

  // 11C. Photo 1 right terrace: Seated customer at right folding table (warm beige cardigan)
  const terraceVisitor = new THREE.Group();
  terraceVisitor.name = 'UnikommartTerraceVisitor';
  terraceVisitor.position.set(-0.6, 1.11, 4.53);
  connectSegment(
    terraceVisitor,
    new THREE.Vector3(0.02, 0.06, 0),
    new THREE.Vector3(0.04, 0.5, 0),
    0.15,
    0.135,
    beigeCardiganMat,
    10,
    true
  );
  addHeadAndHair(terraceVisitor, 0.02, 0.67, 0, skinMat);
  for (const side of [-1, 1] as const) {
    const hip = new THREE.Vector3(0, 0.05, side * 0.1);
    const knee = new THREE.Vector3(-0.3, 0.02, side * 0.11);
    const foot = new THREE.Vector3(-0.32, -0.41, side * 0.11);
    connectSegment(terraceVisitor, hip, knee, 0.066, 0.056, darkMetalMat, 8, true);
    connectSegment(terraceVisitor, knee, foot, 0.052, 0.042, darkMetalMat, 8, true);
    addBox(terraceVisitor, 0.2, 0.065, 0.09, -0.37, -0.43, side * 0.11, blackPlasticMat);

    const sh = new THREE.Vector3(0.02, 0.45, side * 0.165);
    const el = new THREE.Vector3(-0.08, 0.24, side * 0.17);
    const wr = new THREE.Vector3(-0.22, 0.16, side * 0.06);
    connectSegment(terraceVisitor, sh, el, 0.046, 0.04, beigeCardiganMat, 8);
    connectSegment(terraceVisitor, el, wr, 0.036, 0.03, skinMat, 8);
    const hm = new THREE.Mesh(staffHandGeo, skinMat);
    hm.position.copy(wr);
    terraceVisitor.add(hm);
  }
  group.add(terraceVisitor);

  // 11D. Photo 1 center-right: Student customer in white t-shirt & blue jeans stepping onto porch
  const porchCustomer = new THREE.Group();
  porchCustomer.name = 'UnikommartPorchCustomer';
  porchCustomer.position.set(-0.98, 0.65, 1.15);
  connectSegment(
    porchCustomer,
    new THREE.Vector3(0, 0.84, 0),
    new THREE.Vector3(0.06, 1.32, 0),
    0.16,
    0.145,
    whiteShirtMat,
    10,
    true
  );
  addHeadAndHair(porchCustomer, 0.06, 1.5, 0, skinMat);
  // Mid-stride jeans legs
  connectSegment(
    porchCustomer,
    new THREE.Vector3(0, 0.84, -0.1),
    new THREE.Vector3(0.12, 0.45, -0.1),
    0.072,
    0.06,
    denimJeansMat,
    8,
    true
  );
  connectSegment(
    porchCustomer,
    new THREE.Vector3(0.12, 0.45, -0.1),
    new THREE.Vector3(0.16, 0.06, -0.1),
    0.056,
    0.046,
    denimJeansMat,
    8,
    true
  );
  addBox(porchCustomer, 0.22, 0.07, 0.095, 0.2, 0.035, -0.1, darkMetalMat, true);

  connectSegment(
    porchCustomer,
    new THREE.Vector3(0, 0.84, 0.1),
    new THREE.Vector3(-0.1, 0.44, 0.1),
    0.072,
    0.06,
    denimJeansMat,
    8,
    true
  );
  connectSegment(
    porchCustomer,
    new THREE.Vector3(-0.1, 0.44, 0.1),
    new THREE.Vector3(-0.14, 0.06, 0.1),
    0.056,
    0.046,
    denimJeansMat,
    8,
    true
  );
  addBox(porchCustomer, 0.22, 0.07, 0.095, -0.1, 0.035, 0.1, darkMetalMat, true);

  for (const side of [-1, 1] as const) {
    const sh = new THREE.Vector3(0.04, 1.28, side * 0.185);
    const el = new THREE.Vector3(0.04 - side * 0.07, 1.0, side * 0.21);
    const wr = new THREE.Vector3(0.04 - side * 0.11, 0.74, side * 0.2);
    connectSegment(porchCustomer, sh, el, 0.05, 0.042, whiteShirtMat, 8);
    connectSegment(porchCustomer, el, wr, 0.038, 0.032, skinMat, 8);
    const hm = new THREE.Mesh(staffHandGeo, skinMat);
    hm.position.copy(wr);
    porchCustomer.add(hm);
  }
  group.add(porchCustomer);

  const dispose = () => {
    geometries.forEach((g) => g.dispose());
    materials.forEach((m) => m.dispose());
    textures.forEach((t) => t.dispose());
  };

  return {
    group,
    suvSlot: {
      carRoot: suvRoot,
      fallbackGroup: suvFallback,
    },
    bikeSlots,
    dispose,
  };
}
