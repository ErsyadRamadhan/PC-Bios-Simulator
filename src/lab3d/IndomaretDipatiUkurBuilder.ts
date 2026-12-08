import * as THREE from 'three';
import { createSignTextureBinder } from './signTextureLoader';

export interface IndomaretDipatiUkurOptions {
  groundY: number;
  pavingMat?: THREE.Material;
}

export interface IndomaretBikeSlot {
  bikeRoot: THREE.Group;
  fallbackGroup: THREE.Group;
  variant: 'MATIC' | 'MAXI' | 'SCOOPY_RETRO';
  bodyHex: number;
  leanZ: number;
}

export interface IndomaretDipatiUkurHandle {
  group: THREE.Group;
  bikeSlots: IndomaretBikeSlot[];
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
  let ctx: CanvasRenderingContext2D | null = null;
  try {
    ctx = canvas.getContext('2d');
  } catch {
    ctx = null;
  }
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

function configureClampTex(canvas: HTMLCanvasElement): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tex;
}

function configureRepeatTex(
  canvas: HTMLCanvasElement,
  repeatX: number,
  repeatY: number,
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tex;
}

function drawIndomaretOvalBadge(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
): void {
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(cx, cy, rx, ry, -0.04, 0, Math.PI * 2);
  ctx.fillStyle = '#ffffff';
  ctx.fill();
  ctx.lineWidth = Math.max(4, ry * 0.14);
  ctx.strokeStyle = '#d92128';
  ctx.stroke();

  ctx.beginPath();
  ctx.ellipse(cx, cy, rx - ry * 0.1, ry - ry * 0.1, -0.04, 0, Math.PI * 2);
  ctx.lineWidth = Math.max(2, ry * 0.05);
  ctx.strokeStyle = '#0055a5';
  ctx.stroke();

  ctx.fillStyle = '#0055a5';
  ctx.font = `italic 900 ${Math.round(ry * 0.92)}px Georgia, "Times New Roman", serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('Indomaret', cx, cy + ry * 0.04);
  ctx.restore();
}

/**
 * Warm honey-tan horizontal composite wood-plank cladding (Photos 1 & 3).
 */
function createWoodPlankCladdingTexture(repeatX = 4, repeatY = 2): THREE.CanvasTexture | null {
  const res = makeCanvas(512, 256);
  if (!res) return null;
  const { canvas, ctx } = res;
  const rng = createRng(8512);

  ctx.fillStyle = '#a88055';
  ctx.fillRect(0, 0, 512, 256);

  const plankH = 32;
  for (let row = 0; row < 8; row += 1) {
    const y = row * plankH;
    const toneShift = Math.floor((rng() - 0.5) * 14);
    ctx.fillStyle = `rgb(${168 + toneShift}, ${128 + toneShift}, ${85 + Math.floor(toneShift * 0.7)})`;
    ctx.fillRect(0, y, 512, plankH - 2);
    // Subtle wood grain fibers
    for (let g = 0; g < 18; g += 1) {
      ctx.fillStyle = rng() > 0.5 ? 'rgba(92, 62, 34, 0.12)' : 'rgba(235, 206, 166, 0.08)';
      ctx.fillRect(0, y + rng() * (plankH - 3), 512, 1.5);
    }
    // Crisp horizontal plank groove seam
    ctx.fillStyle = 'rgba(58, 38, 20, 0.45)';
    ctx.fillRect(0, y + plankH - 2, 512, 2);
    // Staggered faint vertical plank joint
    const jx = ((row * 137 + 90) % 440) + 36;
    ctx.fillStyle = 'rgba(58, 38, 20, 0.25)';
    ctx.fillRect(jx, y, 2, plankH);
  }

  return configureRepeatTex(canvas, repeatX, repeatY);
}

/**
 * Corrugated grey-white metal rain awning texture (Photos 3 & 4).
 */
function createCorrugatedAwningTexture(): THREE.CanvasTexture | null {
  const res = makeCanvas(256, 256);
  if (!res) return null;
  const { canvas, ctx } = res;
  ctx.fillStyle = '#b4b7ba';
  ctx.fillRect(0, 0, 256, 256);
  for (let x = 0; x < 256; x += 12) {
    ctx.fillStyle = 'rgba(255, 255, 255, 0.34)';
    ctx.fillRect(x, 0, 5, 256);
    ctx.fillStyle = 'rgba(42, 46, 52, 0.28)';
    ctx.fillRect(x + 6, 0, 5, 256);
  }
  return configureRepeatTex(canvas, 7, 1);
}

/**
 * Full-width Indomaret Dipatiukur 85 top lightbox fascia (Photo 1!):
 * Crisp white outer border + 9 vertical white panel dividers + Red / Royal Blue / Golden Yellow
 * full-height stripes + "DIPATIUKUR 85" far-left label + prominent right-aligned oval Indomaret badge.
 */
function createIndomaretFasciaTexture(): THREE.CanvasTexture | null {
  const res = makeCanvas(1024, 192);
  if (!res) return null;
  const { canvas, ctx } = res;

  // White outer lightbox frame
  ctx.fillStyle = '#f1f5f9';
  ctx.fillRect(0, 0, 1024, 192);

  const pad = 10;
  const innerW = 1024 - pad * 2;
  const innerH = 192 - pad * 2;

  // Iconic Indomaret red / royal blue / golden yellow horizontal bands
  ctx.fillStyle = '#cc292f';
  ctx.fillRect(pad, pad, innerW, innerH * 0.34);
  ctx.fillStyle = '#0e5ca8';
  ctx.fillRect(pad, pad + innerH * 0.34, innerW, innerH * 0.34);
  ctx.fillStyle = '#e5be28';
  ctx.fillRect(pad, pad + innerH * 0.68, innerW, innerH * 0.32);

  // Crisp white horizontal pinstripe separators
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(pad, pad + innerH * 0.34 - 2, innerW, 4);
  ctx.fillRect(pad, pad + innerH * 0.68 - 2, innerW, 4);

  // 9 vertical white panel frame seams matching Photo 1
  for (let i = 1; i < 9; i += 1) {
    const sx = pad + (innerW / 9) * i;
    ctx.fillStyle = 'rgba(248, 250, 252, 0.85)';
    ctx.fillRect(sx - 2, pad, 4, innerH);
  }

  // Exact branch text on far-left red band: "DIPATIUKUR 85" (Photo 1!)
  ctx.fillStyle = 'rgba(255, 255, 255, 0.94)';
  ctx.font = '700 17px "Segoe UI", Arial, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('DIPATIUKUR 85', 24, 46);

  // Prominent right-aligned oval Indomaret logo badge spanning all 3 stripes
  drawIndomaretOvalBadge(ctx, 868, 96, 118, 66);

  return configureClampTex(canvas);
}

/**
 * Hanging "PROMO INDOMARET PALING MURAH" banner under left-center awning (Photo 3!).
 */
function createPromoBannerTexture(): THREE.CanvasTexture | null {
  const res = makeCanvas(512, 192);
  if (!res) return null;
  const { canvas, ctx } = res;

  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(0, 0, 512, 192);
  ctx.strokeStyle = '#dc2626';
  ctx.lineWidth = 6;
  ctx.strokeRect(3, 3, 506, 186);

  // Red top promo header
  ctx.fillStyle = '#dc2626';
  ctx.fillRect(6, 6, 500, 38);
  ctx.fillStyle = '#fef08a';
  ctx.textAlign = 'center';
  ctx.font = '900 22px "Arial Black", Arial, sans-serif';
  ctx.fillText('PROMO INDOMARET PALING MURAH', 256, 33);

  // 3 product promo cards with yellow price tags (17.900, 13.900, 14.900)
  const cards: Array<[number, string, string]> = [
    [16, '#1d4ed8', '17.900'],
    [178, '#2563eb', '13.900'],
    [340, '#0284c7', '14.900'],
  ];
  for (const [cx, col, price] of cards) {
    ctx.fillStyle = '#f1f5f9';
    ctx.fillRect(cx, 52, 152, 128);
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 2;
    ctx.strokeRect(cx, 52, 152, 128);
    // Product box illustration
    ctx.fillStyle = col;
    ctx.fillRect(cx + 14, 70, 52, 86);
    ctx.fillStyle = '#fef08a';
    ctx.fillRect(cx + 74, 128, 70, 42);
    ctx.fillStyle = '#b91c1c';
    ctx.font = '900 20px Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(price, cx + 109, 156);
    ctx.fillStyle = '#334155';
    ctx.font = 'bold 12px Arial, sans-serif';
    ctx.fillText('HEMAT', cx + 109, 96);
  }

  return configureClampTex(canvas);
}

/**
 * Top roadside Indomaret lightbox face (Photo 5 right).
 */
function createIndomaretPoleLogoTexture(): THREE.CanvasTexture | null {
  const res = makeCanvas(512, 256);
  if (!res) return null;
  const { canvas, ctx } = res;

  ctx.fillStyle = '#d92128';
  ctx.fillRect(0, 0, 512, 86);
  ctx.fillStyle = '#0055a5';
  ctx.fillRect(0, 86, 512, 86);
  ctx.fillStyle = '#f5c400';
  ctx.fillRect(0, 172, 512, 84);

  drawIndomaretOvalBadge(ctx, 256, 128, 198, 76);
  return configureClampTex(canvas);
}

/**
 * Middle roadside royal-blue facility icon bar (Wi-Fi, Dine-in, Cutlery, Ice Cream).
 */
function createIndomaretFacilityBarTexture(): THREE.CanvasTexture | null {
  const res = makeCanvas(512, 160);
  if (!res) return null;
  const { canvas, ctx } = res;

  ctx.fillStyle = '#0055a5';
  ctx.fillRect(0, 0, 512, 160);
  ctx.strokeStyle = '#ffffff';
  ctx.fillStyle = '#ffffff';
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // 1) Wi-Fi signal arcs
  ctx.lineWidth = 8;
  for (const r of [24, 42, 60]) {
    ctx.beginPath();
    ctx.arc(76, 118, r, Math.PI * 1.22, Math.PI * 1.78);
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.arc(76, 118, 8, 0, Math.PI * 2);
  ctx.fill();

  // 2) Dining table & 2 chairs
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(176, 78);
  ctx.lineTo(220, 78);
  ctx.moveTo(198, 78);
  ctx.lineTo(198, 124);
  ctx.moveTo(186, 124);
  ctx.lineTo(210, 124);
  ctx.moveTo(156, 58);
  ctx.lineTo(156, 124);
  ctx.moveTo(156, 94);
  ctx.lineTo(174, 94);
  ctx.lineTo(174, 124);
  ctx.moveTo(240, 58);
  ctx.lineTo(240, 124);
  ctx.moveTo(240, 94);
  ctx.lineTo(222, 94);
  ctx.lineTo(222, 124);
  ctx.stroke();

  // 3) Fork & Spoon
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(306, 40);
  ctx.lineTo(306, 74);
  ctx.moveTo(296, 40);
  ctx.lineTo(296, 68);
  ctx.quadraticCurveTo(296, 78, 306, 78);
  ctx.moveTo(316, 40);
  ctx.lineTo(316, 68);
  ctx.quadraticCurveTo(316, 78, 306, 78);
  ctx.moveTo(306, 76);
  ctx.lineTo(306, 126);
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(340, 56, 11, 18, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(340, 72);
  ctx.lineTo(340, 126);
  ctx.stroke();

  // 4) Soft-serve ice cream cone
  ctx.beginPath();
  ctx.moveTo(422, 86);
  ctx.lineTo(458, 86);
  ctx.lineTo(440, 132);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.arc(440, 74, 18, 0, Math.PI * 2);
  ctx.arc(440, 54, 13, 0, Math.PI * 2);
  ctx.arc(440, 38, 7, 0, Math.PI * 2);
  ctx.fill();

  return configureClampTex(canvas);
}

/**
 * Blue "ATM BCA" lightbox badge on roadside totem (Photo 5 right!).
 */
function createAtmBcaBadgeTexture(): THREE.CanvasTexture | null {
  const res = makeCanvas(256, 144);
  if (!res) return null;
  const { canvas, ctx } = res;
  ctx.fillStyle = '#0f3d8a';
  ctx.fillRect(0, 0, 256, 144);
  ctx.strokeStyle = '#e2e8f0';
  ctx.lineWidth = 8;
  ctx.strokeRect(4, 4, 248, 136);
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.font = '900 38px "Arial Black", Arial, sans-serif';
  ctx.fillText('ATM', 128, 60);
  ctx.font = 'italic 900 44px "Arial Black", Arial, sans-serif';
  ctx.fillText('BCA', 128, 114);
  return configureClampTex(canvas);
}

/**
 * Round green "point COFFEE" circular lightbox badge (Photo 5 far-right!).
 */
function createPointCoffeeRoundTexture(): THREE.CanvasTexture | null {
  const res = makeCanvas(256, 256);
  if (!res) return null;
  const { canvas, ctx } = res;

  ctx.fillStyle = '#3c8c36';
  ctx.fillRect(0, 0, 256, 256);
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.arc(128, 128, 118, 0, Math.PI * 2);
  ctx.stroke();

  // White map-pin coffee drop icon
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(128, 88, 30, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(102, 100);
  ctx.lineTo(154, 100);
  ctx.lineTo(128, 144);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#3c8c36';
  ctx.beginPath();
  ctx.arc(128, 88, 12, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#ffffff';
  ctx.font = '800 42px "Segoe UI", Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('point', 128, 194);
  ctx.font = '700 18px "Segoe UI", Arial, sans-serif';
  ctx.fillText('COFFEE', 128, 222);

  return configureClampTex(canvas);
}

/**
 * Dual tall "Yummy Choice" Indomaret food menu billboards (Photo 5 right-center!).
 */
function createYummyMenuBoardTexture(side: 'LEFT' | 'RIGHT'): THREE.CanvasTexture | null {
  const res = makeCanvas(256, 640);
  if (!res) return null;
  const { canvas, ctx } = res;

  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(0, 0, 256, 640);

  // Royal-blue Indomaret header
  ctx.fillStyle = '#1d4ed8';
  ctx.fillRect(0, 0, 256, 98);
  ctx.fillStyle = '#f8fafc';
  ctx.textAlign = 'center';
  ctx.font = '800 15px Arial, sans-serif';
  ctx.fillText('KAMI HADIR LEBIH LENGKAP', 128, 42);
  ctx.font = '700 13px Arial, sans-serif';
  ctx.fillText('MAKANAN SIAP SAJI & SNACK', 128, 66);
  ctx.fillStyle = '#facc15';
  ctx.fillRect(0, 92, 256, 6);

  const items: Array<[string, string, string]> =
    side === 'LEFT'
      ? [
          ['Say Bread', '10.500', '#b45309'],
          ['Sosis Bakar', '13.000', '#dc2626'],
          ['Steamfood', '9.000', '#d97706'],
        ]
      : [
          ['Onigiri', '4.000', '#16a34a'],
          ['Snack & Mie', '6.000', '#ea580c'],
          ['Fried Chicken', '12.900', '#c2410c'],
        ];

  items.forEach(([title, price, col], idx) => {
    const y0 = 114 + idx * 168;
    ctx.fillStyle = '#f1f5f9';
    ctx.fillRect(10, y0, 236, 154);
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 2;
    ctx.strokeRect(10, y0, 236, 154);

    // Title + red price badge on left
    ctx.fillStyle = '#1e293b';
    ctx.textAlign = 'left';
    ctx.font = '900 18px Arial, sans-serif';
    ctx.fillText(title, 20, y0 + 42);
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(18, y0 + 62, 86, 38);
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 20px Arial, sans-serif';
    ctx.fillText(price, 26, y0 + 88);

    // Appetizing food dish circle on right
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(178, y0 + 78, 52, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.arc(178, y0 + 78, 42, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fde68a';
    ctx.beginPath();
    ctx.arc(172, y0 + 72, 18, 0, Math.PI * 2);
    ctx.fill();
  });

  ctx.fillStyle = '#0055a5';
  ctx.fillRect(0, 616, 256, 24);
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.font = 'bold 12px Arial, sans-serif';
  ctx.fillText('INDOMARET POINT DIPATIUKUR 85', 128, 632);

  return configureClampTex(canvas);
}

/**
 * Weathered blue/white "PARKIR GRATIS — KHUSUS KONSUMEN INDOMARET" banner (Photo 5 bottom!).
 */
function createParkirGratisBannerTexture(): THREE.CanvasTexture | null {
  const res = makeCanvas(512, 160);
  if (!res) return null;
  const { canvas, ctx } = res;
  ctx.fillStyle = '#1e3a8a';
  ctx.fillRect(0, 0, 512, 160);
  ctx.fillStyle = '#e2e8f0';
  ctx.fillRect(8, 8, 496, 144);
  ctx.fillStyle = '#1e40af';
  ctx.textAlign = 'center';
  ctx.font = '900 44px "Arial Black", Arial, sans-serif';
  ctx.fillText('PARKIR GRATIS', 256, 64);
  ctx.fillStyle = '#dc2626';
  ctx.font = '800 22px Arial, sans-serif';
  ctx.fillText('KHUSUS KONSUMEN INDOMARET', 256, 108);
  ctx.fillStyle = '#334155';
  ctx.font = 'bold 15px Arial, sans-serif';
  ctx.fillText('KOTA BANDUNG • PERDA 2024', 256, 138);
  return configureClampTex(canvas);
}

/**
 * Brightly lit Indomaret interior shelves, cold drink chillers & fluorescent ceiling tubes.
 */
function createIndomaretInteriorShelvesTexture(): THREE.CanvasTexture | null {
  const res = makeCanvas(1024, 512);
  if (!res) return null;
  const { canvas, ctx } = res;
  const rng = createRng(4117);

  const bg = ctx.createLinearGradient(0, 0, 0, 512);
  bg.addColorStop(0, '#e5eef5');
  bg.addColorStop(0.28, '#cbd5e1');
  bg.addColorStop(1, '#94a3b8');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 1024, 512);

  ctx.fillStyle = '#ffffff';
  for (const lx of [90, 290, 510, 730, 910]) {
    ctx.fillRect(lx - 45, 22, 90, 16);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.22)';
    ctx.fillRect(lx - 65, 38, 130, 52);
    ctx.fillStyle = '#ffffff';
  }

  ctx.fillStyle = '#0055a5';
  ctx.fillRect(0, 118, 1024, 22);
  ctx.fillStyle = '#d92128';
  ctx.fillRect(0, 140, 1024, 12);
  ctx.fillStyle = '#f5c400';
  ctx.fillRect(0, 152, 1024, 8);

  const prodColors = ['#ef4444', '#f59e0b', '#22c55e', '#3b82f6', '#eab308', '#ec4899', '#f8fafc', '#14b8a6'];
  for (let bay = 0; bay < 6; bay += 1) {
    const bx = 26 + bay * 164;
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(bx, 178, 142, 286);
    for (let row = 0; row < 5; row += 1) {
      const ry = 192 + row * 52;
      ctx.fillStyle = '#64748b';
      ctx.fillRect(bx + 4, ry + 36, 134, 5);
      for (let px = bx + 8; px < bx + 126; px += 18) {
        ctx.fillStyle = prodColors[Math.floor(rng() * prodColors.length)];
        const ph = 20 + Math.floor(rng() * 14);
        ctx.fillRect(px, ry + 36 - ph, 14, ph);
      }
    }
  }

  const sheen = ctx.createLinearGradient(0, 0, 1024, 512);
  sheen.addColorStop(0, 'rgba(255, 255, 255, 0.14)');
  sheen.addColorStop(0.5, 'rgba(15, 23, 42, 0.08)');
  sheen.addColorStop(1, 'rgba(255, 255, 255, 0.12)');
  ctx.fillStyle = sheen;
  ctx.fillRect(0, 0, 1024, 512);

  return configureClampTex(canvas);
}

/**
 * Interlocking grey-tan Bandung concrete paving blocks for Indomaret's spacious parking forecourt.
 */
function createIndomaretPavingTexture(): THREE.CanvasTexture | null {
  const res = makeCanvas(512, 512);
  if (!res) return null;
  const { canvas, ctx } = res;
  const rng = createRng(6319);

  ctx.fillStyle = '#9e978e';
  ctx.fillRect(0, 0, 512, 512);

  const bw = 32;
  const bh = 16;
  for (let row = 0; row < 32; row += 1) {
    const offset = (row % 2) * (bw * 0.5);
    for (let col = -1; col < 17; col += 1) {
      const shade = 136 + Math.floor((rng() - 0.5) * 32);
      ctx.fillStyle = `rgb(${shade + 4}, ${shade}, ${shade - 6})`;
      ctx.fillRect(col * bw + offset + 1, row * bh + 1, bw - 2, bh - 2);
    }
  }

  for (let i = 0; i < 1400; i += 1) {
    ctx.fillStyle = rng() > 0.5 ? 'rgba(52, 48, 44, 0.14)' : 'rgba(214, 208, 198, 0.12)';
    ctx.fillRect(rng() * 512, rng() * 512, 2 + rng() * 3, 2 + rng() * 3);
  }

  return configureRepeatTex(canvas, 5, 7);
}

/**
 * Weathered white-patched concrete & red/grey sidewalk tile curb ramp apron.
 */
function createDamagedCurbApronTexture(): THREE.CanvasTexture | null {
  const res = makeCanvas(512, 256);
  if (!res) return null;
  const { canvas, ctx } = res;
  const rng = createRng(7213);

  ctx.fillStyle = '#b4ada4';
  ctx.fillRect(0, 0, 512, 256);
  for (let x = 0; x < 512; x += 64) {
    ctx.fillStyle = x % 128 === 0 ? '#a66d62' : '#c0b9b0';
    ctx.fillRect(x + 2, 16, 60, 190);
  }
  ctx.fillStyle = 'rgba(226, 224, 218, 0.78)';
  ctx.beginPath();
  ctx.ellipse(256, 138, 164, 72, 0.04, 0, Math.PI * 2);
  ctx.fill();
  for (let i = 0; i < 650; i += 1) {
    ctx.fillStyle = rng() > 0.5 ? 'rgba(92, 84, 76, 0.22)' : 'rgba(240, 238, 232, 0.28)';
    ctx.fillRect(rng() * 512, rng() * 256, 3 + rng() * 7, 2 + rng() * 5);
  }

  return configureClampTex(canvas);
}

/**
 * Builds 1:1 photo-realistic 2-story Indomaret Dipatiukur 85 immediately North of Richeese Factory
 * (East side of Jl. Dipati Ukur: x = -29.8 .. -12.2, world z = -161.2 .. -145.2).
 */
export function buildIndomaretDipatiUkurBuilding(
  options: IndomaretDipatiUkurOptions
): IndomaretDipatiUkurHandle {
  const SW_Y = options.groundY;
  const group = new THREE.Group();
  group.name = 'IndomaretDipatiUkur';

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
    castShadow = false,
    name?: string
  ) => {
    const mesh = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w, h, d)), mat);
    mesh.position.set(x, y, z);
    mesh.castShadow = castShadow;
    mesh.receiveShadow = true;
    if (name) mesh.name = name;
    parent.add(mesh);
    return mesh;
  };

  // Shared PBR materials
  const pavingMat =
    options.pavingMat ??
    trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        map: trackTex(createIndomaretPavingTexture()) ?? undefined,
        roughness: 0.9,
        metalness: 0.02,
      })
    );
  const curbApronMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: trackTex(createDamagedCurbApronTexture()) ?? undefined,
      roughness: 0.92,
      metalness: 0.02,
    })
  );
  const woodPlankParapetMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: trackTex(createWoodPlankCladdingTexture(4, 2)) ?? undefined,
      roughness: 0.78,
    })
  );
  const woodPlankBandMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: trackTex(createWoodPlankCladdingTexture(4, 1)) ?? undefined,
      roughness: 0.78,
    })
  );
  const corrugatedAwningMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: trackTex(createCorrugatedAwningTexture()) ?? undefined,
      roughness: 0.72,
      metalness: 0.25,
    })
  );
  const crispWhiteMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xf1f3f5, roughness: 0.62, metalness: 0.06 })
  );
  const weatheredPlasterMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xc8c5be, roughness: 0.88 })
  );
  const porchTileMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xd9d6ce, roughness: 0.72 })
  );
  const darkSteelMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x24282e, roughness: 0.48, metalness: 0.56 })
  );
  const stairRoofMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x6b4b38, roughness: 0.82, metalness: 0.28 })
  );
  const weatheredWoodMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x6b4a33, roughness: 0.82 })
  );
  const poleCreamMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xe5e2d8, roughness: 0.54, metalness: 0.22 })
  );
  const silverAluMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xb8c0ca, roughness: 0.34, metalness: 0.62 })
  );
  const glassFrontMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xcce4f5,
      roughness: 0.12,
      metalness: 0.15,
      transparent: true,
      opacity: 0.34,
    })
  );
  const darkInteriorMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x262b33, roughness: 0.85 })
  );
  const rollerShutterMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x4b525c, roughness: 0.72, metalness: 0.42 })
  );
  const aquaGalonMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.25, metalness: 0.1, transparent: true, opacity: 0.78 })
  );
  const lpgPinkMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xbe185d, roughness: 0.48, metalness: 0.25 })
  );
  const promoYellowStripMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xeab308, roughness: 0.55 })
  );
  const promoBlueSignMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.5 })
  );
  const coneOrangeMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.46 })
  );
  const yellowCurbMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xeab308, roughness: 0.65 })
  );
  const lampGlowMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xf8fafc,
      emissive: 0xe0f2fe,
      emissiveIntensity: 1.5,
      roughness: 0.2,
    })
  );

  // Signage & interior materials
  const fasciaMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: trackTex(createIndomaretFasciaTexture()) ?? undefined,
      roughness: 0.36,
    })
  );
  const promoBannerMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: trackTex(createPromoBannerTexture()) ?? undefined,
      roughness: 0.46,
    })
  );
  const poleLogoMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: trackTex(createIndomaretPoleLogoTexture()) ?? undefined,
      emissive: 0x1e293b,
      emissiveIntensity: 0.1,
      roughness: 0.32,
    })
  );
  const facilityBarMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: trackTex(createIndomaretFacilityBarTexture()) ?? undefined,
      emissive: 0x0c4a6e,
      emissiveIntensity: 0.12,
      roughness: 0.34,
    })
  );
  const atmBcaMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: trackTex(createAtmBcaBadgeTexture()) ?? undefined,
      emissive: 0x0f3d8a,
      emissiveIntensity: 0.16,
      roughness: 0.34,
    })
  );
  const pointRoundMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: trackTex(createPointCoffeeRoundTexture()) ?? undefined,
      roughness: 0.36,
    })
  );
  const yummyLeftMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: trackTex(createYummyMenuBoardTexture('LEFT')) ?? undefined,
      roughness: 0.42,
    })
  );
  const yummyRightMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: trackTex(createYummyMenuBoardTexture('RIGHT')) ?? undefined,
      roughness: 0.42,
    })
  );
  const parkirGratisMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: trackTex(createParkirGratisBannerTexture()) ?? undefined,
      roughness: 0.72,
    })
  );
  const interiorShelvesMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: trackTex(createIndomaretInteriorShelvesTexture()) ?? undefined,
      emissive: 0xfffbeb,
      emissiveIntensity: 0.36,
      roughness: 0.44,
    })
  );

  // =========================================================================
  // 1. SPACIOUS WALKABLE PAVING-BLOCK PARKING FORECOURT & CURB APRON
  //    x = -29.8 .. -19.4, world z = -161.2 .. -145.2 (flush North of Richeese Factory!)
  // =========================================================================
  const forecourtGroup = new THREE.Group();
  forecourtGroup.name = 'IndomaretPavingForecourt';
  addBox(forecourtGroup, 10.4, 0.12, 16.0, -24.6, SW_Y - 0.06, -153.2, pavingMat);
  const curbOverlay = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(1.15, 12.2)), curbApronMat);
  curbOverlay.rotation.x = -Math.PI / 2;
  curbOverlay.position.set(-29.75, SW_Y + 0.012, -152.8);
  curbOverlay.receiveShadow = true;
  forecourtGroup.add(curbOverlay);

  // 2 bright orange safety traffic cones beside North entry
  const coneGeo = trackGeo(new THREE.ConeGeometry(0.14, 0.56, 10));
  const coneBaseGeo = trackGeo(new THREE.BoxGeometry(0.32, 0.04, 0.32));
  for (const cz of [-157.35, -156.85]) {
    const cBase = new THREE.Mesh(coneBaseGeo, darkSteelMat);
    cBase.position.set(-29.45, SW_Y + 0.02, cz);
    const cBody = new THREE.Mesh(coneGeo, coneOrangeMat);
    cBody.position.set(-29.45, SW_Y + 0.3, cz);
    cBody.castShadow = true;
    forecourtGroup.add(cBase, cBody);
  }

  // Shared South concrete boundary wall separating Indomaret & Richeese Factory (z = -145.35)
  addBox(forecourtGroup, 7.8, 1.55, 0.22, -23.3, SW_Y + 0.775, -145.35, weatheredPlasterMat, true);
  addBox(forecourtGroup, 0.24, 0.62, 0.24, -27.55, SW_Y + 0.31, -145.35, yellowCurbMat);
  addBox(forecourtGroup, 0.26, 0.16, 0.26, -27.55, SW_Y + 0.14, -145.35, darkSteelMat);

  // Weathered blue/white "PARKIR GRATIS — KHUSUS KONSUMEN INDOMARET" vinyl banner along South wall (Photo 5!)
  const parkirFace = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(4.8, 1.15)), parkirGratisMat);
  parkirFace.position.set(-24.2, SW_Y + 0.85, -145.49);
  parkirFace.rotation.y = Math.PI;
  forecourtGroup.add(parkirFace);

  // North boundary weathered stone/wood perimeter fence (z = -161.1)
  addBox(forecourtGroup, 9.4, 1.85, 0.22, -24.1, SW_Y + 0.925, -161.1, weatheredPlasterMat, true);
  for (let fx = -28.2; fx <= -20.0; fx += 0.95) {
    addBox(forecourtGroup, 0.08, 1.78, 0.26, fx, SW_Y + 0.92, -161.1, weatheredWoodMat);
  }

  // Low dark steel wheel-stopper bar in front of raised porch
  addBox(forecourtGroup, 0.08, 0.12, 8.6, -21.15, SW_Y + 0.06, -153.0, darkSteelMat);
  group.add(forecourtGroup);

  // =========================================================================
  // 1B. LEFT/NORTH COVERED WHITE-STEEL OUTDOOR SEATING PAVILION (Photo 4!)
  //     x = -26.0 .. -21.2, z = -160.92 .. -158.15
  // =========================================================================
  const pavilionGroup = new THREE.Group();
  pavilionGroup.name = 'IndomaretNorthSeatingPavilion';

  // Slim white-painted steel posts & roof frame
  for (const px of [-25.8, -23.5, -21.35]) {
    addBox(pavilionGroup, 0.075, 2.65, 0.075, px, SW_Y + 1.325, -158.25, crispWhiteMat, true);
    addBox(pavilionGroup, 0.075, 2.95, 0.075, px, SW_Y + 1.475, -160.82, crispWhiteMat);
  }
  addBox(pavilionGroup, 4.65, 0.08, 0.08, -23.58, SW_Y + 2.64, -158.25, crispWhiteMat);
  addBox(pavilionGroup, 4.65, 0.08, 0.08, -23.58, SW_Y + 2.94, -160.82, crispWhiteMat);
  // Sloped corrugated roof canopy + white PVC rainwater gutter pipe along front eave (Photo 4!)
  const pavRoof = addBox(pavilionGroup, 4.95, 0.06, 2.85, -23.62, SW_Y + 2.84, -159.52, corrugatedAwningMat, true);
  pavRoof.rotation.x = 0.1;
  const pvcGutter = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.055, 0.055, 4.85, 8)), crispWhiteMat);
  pvcGutter.rotation.z = Math.PI / 2;
  pvcGutter.position.set(-23.62, SW_Y + 2.54, -158.16);
  pavilionGroup.add(pvcGutter);
  // L-shaped dark-steel & warm wood-top wraparound seating counter rail + stools underneath
  addBox(pavilionGroup, 4.55, 0.92, 0.08, -23.58, SW_Y + 0.46, -158.32, darkSteelMat);
  addBox(pavilionGroup, 4.6, 0.06, 0.36, -23.58, SW_Y + 0.95, -158.42, weatheredWoodMat);
  addBox(pavilionGroup, 0.08, 0.92, 2.45, -25.82, SW_Y + 0.46, -159.55, darkSteelMat);
  addBox(pavilionGroup, 0.36, 0.06, 2.5, -25.72, SW_Y + 0.95, -159.55, weatheredWoodMat);
  for (const sx of [-24.9, -23.9, -22.9, -21.9]) {
    addBox(pavilionGroup, 0.34, 0.46, 0.34, sx, SW_Y + 0.23, -159.15, darkSteelMat);
  }
  // Small round dark-green "point coffee" circular hanging blade sign peeking beside pavilion (Photo 4 right!)
  const miniPointDrum = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.24, 0.24, 0.06, 16)), crispWhiteMat);
  miniPointDrum.rotation.z = Math.PI / 2;
  miniPointDrum.position.set(-20.42, SW_Y + 2.88, -157.55);
  pavilionGroup.add(miniPointDrum);
  const miniPointFace = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(0.22, 16)), pointRoundMat);
  miniPointFace.rotation.y = -Math.PI / 2;
  miniPointFace.position.set(-20.46, SW_Y + 2.88, -157.55);
  pavilionGroup.add(miniPointFace);
  group.add(pavilionGroup);

  // =========================================================================
  // 2. ICONIC ROADSIDE TALL "Indomaret" + BLUE 4-ICON BAR + "ATM BCA" + ROUND GREEN "point COFFEE"
  //    AND DUAL TALL "Yummy Choice" MENU BILLBOARDS (Photo 5!)
  // =========================================================================
  const poleGroup = new THREE.Group();
  poleGroup.name = 'IndomaretRoadsidePoleSign';
  poleGroup.position.set(-28.85, SW_Y, -145.65);

  const mainPole = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.095, 0.115, 5.65, 10)),
    poleCreamMat
  );
  mainPole.position.set(0, 2.825, 0);
  mainPole.castShadow = true;
  poleGroup.add(mainPole);

  const woodPost = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.06, 0.075, 4.1, 8)),
    weatheredWoodMat
  );
  woodPost.position.set(0.18, 2.05, 0.28);
  poleGroup.add(woodPost);

  // Top illuminated double-sided Indomaret lightbox
  addBox(poleGroup, 2.24, 1.02, 0.24, -0.02, 5.06, 0, crispWhiteMat, true);
  const poleLogoN = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(2.14, 0.92)), poleLogoMat);
  poleLogoN.position.set(-0.02, 5.06, -0.128);
  poleLogoN.rotation.y = Math.PI;
  const poleLogoS = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(2.14, 0.92)), poleLogoMat);
  poleLogoS.position.set(-0.02, 5.06, 0.128);
  poleGroup.add(poleLogoN, poleLogoS);

  // Middle illuminated double-sided royal-blue 4-icon facility bar
  addBox(poleGroup, 2.24, 0.68, 0.22, -0.02, 3.96, 0, crispWhiteMat, true);
  const facBarN = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(2.14, 0.58)), facilityBarMat);
  facBarN.position.set(-0.02, 3.96, -0.118);
  facBarN.rotation.y = Math.PI;
  const facBarS = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(2.14, 0.58)), facilityBarMat);
  facBarS.position.set(-0.02, 3.96, 0.118);
  poleGroup.add(facBarN, facBarS);

  // Blue "ATM BCA" illuminated double-sided box (Photo 5 far-right!)
  addBox(poleGroup, 0.74, 0.44, 0.16, -0.12, 3.24, 0, crispWhiteMat, true);
  const bcaN = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.68, 0.38)), atmBcaMat);
  bcaN.position.set(-0.12, 3.24, -0.088);
  bcaN.rotation.y = Math.PI;
  const bcaS = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.68, 0.38)), atmBcaMat);
  bcaS.position.set(-0.12, 3.24, 0.088);
  poleGroup.add(bcaN, bcaS);

  // Round green "point COFFEE" circular double-sided lightbox drum (Photo 5 far-right!)
  const pointDrum = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.34, 0.34, 0.14, 20)), crispWhiteMat);
  pointDrum.rotation.x = Math.PI / 2;
  pointDrum.position.set(-0.12, 2.52, 0);
  poleGroup.add(pointDrum);
  const pointN = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(0.32, 20)), pointRoundMat);
  pointN.position.set(-0.12, 2.52, -0.076);
  pointN.rotation.y = Math.PI;
  const pointS = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(0.32, 20)), pointRoundMat);
  pointS.position.set(-0.12, 2.52, 0.076);
  poleGroup.add(pointN, pointS);
  group.add(poleGroup);

  // Dual tall side-by-side "Yummy Choice" menu billboards on slim white steel legs (Photo 5 right-center!)
  const yummyBoardsGroup = new THREE.Group();
  yummyBoardsGroup.name = 'IndomaretYummyChoiceBoards';
  for (const [bx, mat] of [
    [-26.25, yummyLeftMat],
    [-25.25, yummyRightMat],
  ] as const) {
    addBox(yummyBoardsGroup, 0.06, 3.2, 0.06, bx, SW_Y + 1.6, -145.68, crispWhiteMat);
    addBox(yummyBoardsGroup, 0.92, 2.25, 0.08, bx, SW_Y + 2.45, -145.68, crispWhiteMat, true);
    const face = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.86, 2.18)), mat);
    face.position.set(bx, SW_Y + 2.45, -145.73);
    face.rotation.y = Math.PI;
    yummyBoardsGroup.add(face);
    // Angled overhead spotlight arm
    const arm = addBox(yummyBoardsGroup, 0.04, 0.04, 0.55, bx, SW_Y + 1.62, -145.95, silverAluMat);
    arm.rotation.x = -0.32;
  }
  group.add(yummyBoardsGroup);

  // =========================================================================
  // 3. 2-STORY INDOMARET DIPATIUKUR 85 BUILDING, WOOD-PLANK FASCIA & GLAZED STOREFRONT (Photos 1–3!)
  //    x = -19.4 .. -12.2, world z = -161.2 .. -145.2, height = 8.35m
  // =========================================================================
  const storeGroup = new THREE.Group();
  storeGroup.name = 'IndomaretGlazedStorefront';

  // Main rear structural volume
  addBox(storeGroup, 6.2, 8.35, 16.0, -15.3, SW_Y + 4.175, -153.2, crispWhiteMat, true);
  // Side wing walls bounding North (-161.1) & South (-145.3)
  addBox(storeGroup, 1.6, 8.35, 0.24, -19.0, SW_Y + 4.175, -161.08, crispWhiteMat, true);
  addBox(storeGroup, 1.6, 7.2, 0.24, -19.0, SW_Y + 3.6, -145.32, weatheredPlasterMat, true);

  // Raised tiled porch deck & single entry step
  addBox(storeGroup, 2.4, 0.22, 15.8, -19.6, SW_Y + 0.11, -153.2, porchTileMat);
  addBox(storeGroup, 0.34, 0.11, 15.8, -20.92, SW_Y + 0.055, -153.2, porchTileMat);

  // White ground-floor structural porch columns dividing bays
  for (const cz of [-160.6, -156.55, -149.75, -148.35, -145.45]) {
    addBox(storeGroup, 0.36, 3.38, 0.36, -19.65, SW_Y + 1.91, cz, crispWhiteMat, true);
  }

  // Brightly lit recessed interior shelves backdrop visible through glass storefront
  const interiorPlane = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(11.4, 3.15)), interiorShelvesMat);
  interiorPlane.position.set(-18.45, SW_Y + 1.82, -154.35);
  interiorPlane.rotation.y = -Math.PI / 2;
  storeGroup.add(interiorPlane);

  // Clear floor-to-ceiling storefront glass panes + silver aluminum door/window mullions
  const glassPane = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(11.4, 3.1)), glassFrontMat);
  glassPane.position.set(-19.22, SW_Y + 1.8, -154.35);
  glassPane.rotation.y = -Math.PI / 2;
  storeGroup.add(glassPane);
  addBox(storeGroup, 0.08, 0.09, 11.4, -19.22, SW_Y + 3.32, -154.35, silverAluMat);
  addBox(storeGroup, 0.08, 0.14, 11.4, -19.22, SW_Y + 0.29, -154.35, silverAluMat);
  for (const mz of [-159.4, -156.55, -154.4, -152.2, -149.75, -148.55]) {
    addBox(storeGroup, 0.08, 3.12, 0.07, -19.22, SW_Y + 1.8, mz, silverAluMat);
  }
  for (const hz of [-153.45, -153.15]) {
    addBox(storeGroup, 0.06, 0.56, 0.035, -19.3, SW_Y + 1.32, hz, silverAluMat);
  }
  // Tall vertical yellow-green Indomaret promo poster strips flanking the double entrance doors (Photo 3!)
  for (const pz of [-154.08, -151.92]) {
    addBox(storeGroup, 0.03, 2.25, 0.42, -19.27, SW_Y + 1.48, pz, promoYellowStripMat);
  }

  // Dark-wood outdoor bar counter in front of left-center glass window (Photo 3 left-center!)
  addBox(storeGroup, 0.48, 0.92, 2.65, -20.08, SW_Y + 0.68, -155.85, darkSteelMat);
  addBox(storeGroup, 0.54, 0.06, 2.7, -20.08, SW_Y + 1.16, -155.85, weatheredWoodMat);

  // Shaded porch bistro tables & stools in right/far-left nooks (keeps table at z = -150.7 intact!)
  const tableTopGeo = trackGeo(new THREE.CylinderGeometry(0.32, 0.32, 0.04, 12));
  const tableLegGeo = trackGeo(new THREE.CylinderGeometry(0.03, 0.035, 0.72, 8));
  for (const tz of [-158.1, -150.7, -147.2]) {
    const tTop = new THREE.Mesh(tableTopGeo, darkSteelMat);
    tTop.position.set(-19.95, SW_Y + 0.96, tz);
    const tLeg = new THREE.Mesh(tableLegGeo, darkSteelMat);
    tLeg.position.set(-19.95, SW_Y + 0.58, tz);
    storeGroup.add(tTop, tLeg);
    for (const sz of [-0.45, 0.45]) {
      addBox(storeGroup, 0.3, 0.48, 0.3, -19.95, SW_Y + 0.46, tz + sz, darkSteelMat);
    }
  }

  // Right-side (South) blue/white promo banner + standing red/white Yummy Fried Chicken frame (Photo 3 & 5!)
  addBox(storeGroup, 0.04, 0.68, 0.88, -19.72, SW_Y + 2.75, -148.85, promoBlueSignMat);
  addBox(storeGroup, 0.06, 1.45, 0.68, -19.78, SW_Y + 0.95, -148.62, crispWhiteMat);
  const porchYummy = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.62, 1.38)), yummyRightMat);
  porchYummy.position.set(-19.83, SW_Y + 0.95, -148.62);
  porchYummy.rotation.y = -Math.PI / 2;
  storeGroup.add(porchYummy);

  // Right-side (South) storage bay: glowing ceiling tubes + metal cages filled with blue Aqua galons & pink LPG cylinders (Photo 5!)
  addBox(storeGroup, 0.08, 0.08, 2.2, -18.8, SW_Y + 3.22, -146.9, lampGlowMat);
  addBox(storeGroup, 0.08, 0.08, 2.2, -17.6, SW_Y + 3.22, -146.9, lampGlowMat);
  const galonGeo = trackGeo(new THREE.CylinderGeometry(0.13, 0.13, 0.42, 10));
  const lpgGeo = trackGeo(new THREE.CylinderGeometry(0.14, 0.14, 0.48, 10));
  // Cage 1: Blue Aqua water galons (z = -147.8 .. -147.1)
  addBox(storeGroup, 0.72, 0.04, 0.92, -18.6, SW_Y + 1.12, -147.45, silverAluMat);
  for (const gz of [-147.72, -147.42, -147.12]) {
    for (const gy of [0.44, 0.88]) {
      const gMesh = new THREE.Mesh(galonGeo, aquaGalonMat);
      gMesh.position.set(-18.6, SW_Y + gy, gz);
      storeGroup.add(gMesh);
    }
  }
  // Cage 2: Pink/Red 12kg Bright Gas / LPG cylinders (z = -146.7 .. -145.9)
  addBox(storeGroup, 0.72, 0.04, 0.92, -18.6, SW_Y + 1.12, -146.3, silverAluMat);
  for (const lz of [-146.58, -146.28, -145.98]) {
    const lpgMesh = new THREE.Mesh(lpgGeo, lpgPinkMat);
    lpgMesh.position.set(-18.6, SW_Y + 0.48, lz);
    storeGroup.add(lpgMesh);
  }

  // Corrugated grey-white metal rain awning over front porch + white diagonal struts (Photo 3!)
  const awning = addBox(storeGroup, 1.72, 0.07, 12.45, -20.06, SW_Y + 3.46, -154.4, corrugatedAwningMat, true);
  awning.rotation.z = 0.14;
  addBox(storeGroup, 0.06, 0.06, 12.45, -20.82, SW_Y + 3.3, -154.4, crispWhiteMat);
  for (let az = -160.2; az <= -148.6; az += 1.95) {
    const brace = addBox(storeGroup, 1.25, 0.045, 0.045, -19.88, SW_Y + 3.24, az, crispWhiteMat);
    brace.rotation.z = 0.24;
  }

  // Hanging "PROMO INDOMARET PALING MURAH" banner under left-center awning (Photo 3!)
  addBox(storeGroup, 0.05, 0.92, 2.68, -20.52, SW_Y + 2.66, -155.85, crispWhiteMat);
  const promoFace = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(2.62, 0.86)), promoBannerMat);
  promoFace.position.set(-20.56, SW_Y + 2.66, -155.85);
  promoFace.rotation.y = -Math.PI / 2;
  storeGroup.add(promoFace);

  // Lower Horizontal Warm Honey-Tan Wood-Plank Band between awning and L2 windows (y = 3.74..4.66m, Photo 3!)
  addBox(storeGroup, 0.42, 0.94, 12.55, -19.52, SW_Y + 4.18, -154.4, woodPlankBandMat, true);

  // 2nd Floor Continuous White Sliding-Glass Window Gallery (y = 4.66..6.28m, Photo 2!)
  addBox(storeGroup, 1.15, 0.18, 12.5, -19.05, SW_Y + 4.72, -154.4, crispWhiteMat);
  addBox(storeGroup, 0.12, 1.54, 12.2, -18.55, SW_Y + 5.52, -154.4, darkInteriorMat);
  // Right-half raised white sill (Photo 2 right!)
  addBox(storeGroup, 0.36, 0.32, 6.2, -18.92, SW_Y + 4.92, -151.35, crispWhiteMat);
  // Translucent reflective sliding glass across full L2 gallery
  const l2Glass = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(12.15, 1.48)), glassFrontMat);
  l2Glass.position.set(-18.92, SW_Y + 5.54, -154.4);
  l2Glass.rotation.y = -Math.PI / 2;
  storeGroup.add(l2Glass);
  addBox(storeGroup, 0.16, 0.08, 12.2, -18.94, SW_Y + 6.28, -154.4, crispWhiteMat);
  for (let wz = -160.3; wz <= -148.4; wz += 1.32) {
    addBox(storeGroup, 0.14, 1.52, 0.065, -18.94, SW_Y + 5.52, wz, crispWhiteMat);
  }

  // Top Honey-Tan Wood-Plank Parapet (y = 6.32..8.35m) + Iconic "DIPATIUKUR 85" Red/Blue/Yellow Lightbox (Photo 1!)
  addBox(storeGroup, 1.35, 2.04, 12.55, -18.98, SW_Y + 7.34, -154.4, woodPlankParapetMat, true);
  addBox(storeGroup, 1.42, 0.08, 12.6, -18.98, SW_Y + 8.38, -154.4, darkSteelMat);
  addBox(storeGroup, 0.16, 1.08, 12.38, -19.68, SW_Y + 7.3, -154.4, crispWhiteMat, true);
  const fasciaFace = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(12.3, 1.02)), fasciaMat);
  fasciaFace.position.set(-19.77, SW_Y + 7.3, -154.4);
  fasciaFace.rotation.y = -Math.PI / 2;
  storeGroup.add(fasciaFace);

  // Right-side (South) L2 recessed storage balcony + vertical roller shutter & iron railing (z = -148.2 .. -145.4, Photo 5!)
  addBox(storeGroup, 1.25, 0.22, 2.9, -19.0, SW_Y + 3.68, -146.85, crispWhiteMat);
  addBox(storeGroup, 0.14, 2.85, 2.7, -18.65, SW_Y + 5.18, -146.85, rollerShutterMat);
  addBox(storeGroup, 0.06, 0.92, 2.75, -19.55, SW_Y + 4.24, -146.85, darkSteelMat);
  addBox(storeGroup, 1.45, 0.16, 3.05, -19.1, SW_Y + 6.72, -146.85, stairRoofMat, true);
  group.add(storeGroup);

  // =========================================================================
  // 4. ICONIC COVERED EXTERIOR STEEL STAIRCASE ON SOUTH/RIGHT BAY (Photo 5!)
  //    Base starts at x = -20.85 (aligned 1:1 with indomaret-du-ext-stairs collider!)
  // =========================================================================
  const stairGroup = new THREE.Group();
  stairGroup.name = 'IndomaretCoveredStaircase';
  const steps = 12;
  for (let i = 0; i < steps; i += 1) {
    const t = i / (steps - 1);
    const sx = THREE.MathUtils.lerp(-20.85, -18.65, t);
    const sy = SW_Y + 0.34 + t * 3.25;
    addBox(stairGroup, 0.24, 0.05, 0.96, sx, sy, -146.05, darkSteelMat, true);
  }
  const sDx = 2.2;
  const sDy = 3.25;
  const sLen = Math.hypot(sDx, sDy);
  const sAng = Math.atan2(sDy, sDx);
  for (const sz of [-145.58, -146.52]) {
    const stringer = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(sLen + 0.2, 0.12, 0.05)), darkSteelMat);
    stringer.position.set(-19.75, SW_Y + 1.92, sz);
    stringer.rotation.z = sAng;
    stairGroup.add(stringer);
    const rail = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(sLen + 0.2, 0.045, 0.045)), darkSteelMat);
    rail.position.set(-19.75, SW_Y + 2.75, sz);
    rail.rotation.z = sAng;
    stairGroup.add(rail);
  }
  // Signature long steeply-pitched weathered rusty-brown corrugated metal stair chute canopy + side skirt (Photo 5!)
  const stairCanopy = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(sLen + 0.85, 0.08, 1.48)), stairRoofMat);
  stairCanopy.position.set(-20.02, SW_Y + 4.35, -146.05);
  stairCanopy.rotation.z = sAng * 0.94;
  stairCanopy.castShadow = true;
  stairCanopy.receiveShadow = true;
  stairGroup.add(stairCanopy);
  const stairSkirt = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(sLen + 0.65, 0.34, 0.06)), darkSteelMat);
  stairSkirt.position.set(-20.02, SW_Y + 4.18, -146.76);
  stairSkirt.rotation.z = sAng * 0.94;
  stairGroup.add(stairSkirt);
  group.add(stairGroup);

  // =========================================================================
  // 5. 10 PARKED TEXTURED 3D GLB SCOOTER SLOTS (clear of North pavilion & central doorway!)
  // =========================================================================
  const bikeSlots: IndomaretBikeSlot[] = [];
  const bikePlacements: Array<{
    x: number;
    z: number;
    rotY: number;
    variant: 'MATIC' | 'MAXI' | 'SCOOPY_RETRO';
    bodyHex: number;
    leanZ: number;
  }> = [
    // North/Left parking cluster in front of PROMO banner (z = -157.2 .. -154.2, clear of North seating pavilion!)
    { x: -24.8, z: -157.2, rotY: Math.PI * 0.5 + 0.14, variant: 'MATIC', bodyHex: 0x18181b, leanZ: 0.08 },
    { x: -24.4, z: -156.2, rotY: Math.PI * 0.5 - 0.1, variant: 'SCOOPY_RETRO', bodyHex: 0x991b1b, leanZ: -0.07 },
    { x: -23.9, z: -155.2, rotY: Math.PI * 0.5 + 0.08, variant: 'MAXI', bodyHex: 0x1e293b, leanZ: 0.08 },
    { x: -23.5, z: -154.2, rotY: Math.PI * 0.5 - 0.14, variant: 'MATIC', bodyHex: 0x334155, leanZ: 0.07 },
    // South/Right parking cluster (z = -150.4 .. -147.0, leaving -153.6..-151.4 wide open!)
    { x: -23.4, z: -150.4, rotY: Math.PI * 0.5 + 0.12, variant: 'SCOOPY_RETRO', bodyHex: 0xe2e8f0, leanZ: -0.07 },
    { x: -23.6, z: -149.3, rotY: Math.PI * 0.5 - 0.08, variant: 'MATIC', bodyHex: 0x111827, leanZ: 0.08 },
    { x: -23.8, z: -148.2, rotY: Math.PI * 0.5 + 0.16, variant: 'MAXI', bodyHex: 0x1f2937, leanZ: 0.08 },
    { x: -24.2, z: -147.0, rotY: Math.PI * 0.5 - 0.12, variant: 'MATIC', bodyHex: 0xb91c1c, leanZ: -0.08 },
    // 2 scooters parked right beside the Indomaret pole sign
    { x: -27.55, z: -146.35, rotY: Math.PI * 0.5 + 0.28, variant: 'MATIC', bodyHex: 0x18181b, leanZ: 0.08 },
    { x: -27.4, z: -147.35, rotY: Math.PI * 0.5 + 0.22, variant: 'SCOOPY_RETRO', bodyHex: 0xf1f5f9, leanZ: -0.07 },
  ];

  for (const bp of bikePlacements) {
    const bikeRoot = new THREE.Group();
    bikeRoot.position.set(bp.x, SW_Y + 0.02, bp.z);
    bikeRoot.rotation.y = bp.rotY;
    const fallbackGroup = new THREE.Group();
    const bMat = trackMat(
      new THREE.MeshStandardMaterial({ color: bp.bodyHex, roughness: 0.42, metalness: 0.22 })
    );
    addBox(fallbackGroup, 0.42, 0.5, 1.5, 0, 0.54, 0, bMat);
    addBox(fallbackGroup, 0.52, 0.07, 0.1, 0, 0.98, 0.44, darkSteelMat);
    bikeRoot.add(fallbackGroup);
    group.add(bikeRoot);
    bikeSlots.push({
      bikeRoot,
      fallbackGroup,
      variant: bp.variant,
      bodyHex: bp.bodyHex,
      leanZ: bp.leanZ,
    });
  }

  const signBinder = createSignTextureBinder(trackTex);
  signBinder.bind('/textures/unikom/brands/indomaret_fascia.jpg', fasciaMat, { alsoEmissiveMap: true });
  signBinder.bind('/textures/unikom/brands/indomaret_fascia.jpg', poleLogoMat, { alsoEmissiveMap: true });
  signBinder.bind('/textures/unikom/brands/indomaret_promo_banner.jpg', promoBannerMat);
  signBinder.bind('/textures/unikom/brands/indomaret_yummy_menu_left.jpg', yummyLeftMat, { alsoEmissiveMap: true });
  signBinder.bind('/textures/unikom/brands/indomaret_yummy_menu_right.jpg', yummyRightMat, { alsoEmissiveMap: true });
  signBinder.bind('/textures/unikom/brands/indomaret_point_coffee.jpg', pointRoundMat, { alsoEmissiveMap: true });
  signBinder.bind('/textures/unikom/brands/indomaret_atm_bca.jpg', atmBcaMat, { alsoEmissiveMap: true });

  const dispose = () => {
    signBinder.markDisposed();
    geometries.forEach((g) => g.dispose());
    materials.forEach((m) => m.dispose());
    textures.forEach((t) => t.dispose());
  };

  return { group, bikeSlots, dispose };
}
