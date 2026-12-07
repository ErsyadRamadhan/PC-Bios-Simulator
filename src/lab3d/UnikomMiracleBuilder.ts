import * as THREE from 'three';
import {
  createBotanicalFoliageMaterial,
  createBotanicalLeafClusterTexture,
  createCrossedBotanicalCardGeometry,
  createPalmFrondTexture,
} from './CourtyardVisualAssets';
import type { OpenSourceCarVariant } from './OpenSourceCarLoader';
import type { OpenSourceBikeVariant } from './OpenSourceMotorcycleLoader';

const MIRACLE_UTV_POSTER_URL = '/textures/unikom/poster_utv_billboard.jpg';
const MIRACLE_SOUTH_UNIKOM_POSTER_URL = '/textures/unikom/poster_unikom_billboard.jpg';
const MIRACLE_PIQIE_POSTER_URL = '/textures/unikom/poster_piqie_banner.jpg';
const MIRACLE_UNIKOM_CREST_URL = '/textures/unikom/logo_unikom_crest.png';
const MIRACLE_NO_SMOKING_POSTER_URL = '/textures/unikom/poster_no_smoking.jpg';
const MIRACLE_BNI_FASCIA_URL = '/textures/unikom/poster_bni_unikom.png';
const MIRACLE_BNI_ATM_PYLON_URL = '/textures/unikom/poster_bni_atm_pylon.jpg';
const MIRACLE_BNI_ATM_FASCIA_URL = '/textures/unikom/poster_bni_atm_fascia.png';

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
  extraBikeSlots: MiracleBikeSlot[];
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
          // Realistic worn spots: ~9% of cobbles chipped/missing exposing dark brown soil & mortar bed
          if (rng() < 0.09) {
            ctx.fillStyle = rng() > 0.4 ? '#5a4e42' : '#4a4640';
            ctx.fillRect(px - 1, py - 1, pw + 2, ph + 2);
            bctx.fillStyle = '#222222';
            bctx.fillRect(px, py, pw, ph);
          } else {
            const shade = 74 + Math.floor(rng() * 44);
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
  }

  // Crisp weathered white concrete grid bands separating cobble squares
  ctx.fillStyle = '#d8dbdf';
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

  // Fine dark fracture cracks & broken grid chunks along the white concrete bands (Photos 1-4!)
  for (let i = 0; i < 42; i += 1) {
    const horizontal = i % 2 === 0;
    const bandPos = i % 4 < 2 ? 0 : 256;
    const runPos = rng() * 512;
    const cx = horizontal ? runPos : bandPos + (rng() - 0.5) * 14;
    const cy = horizontal ? bandPos + (rng() - 0.5) * 14 : runPos;
    ctx.fillStyle = rng() > 0.35 ? 'rgba(62, 56, 48, 0.72)' : 'rgba(130, 126, 118, 0.85)';
    ctx.fillRect(cx - 5, cy - 5, 10 + rng() * 14, 7 + rng() * 10);
    bctx.fillStyle = '#404040';
    bctx.fillRect(cx - 5, cy - 5, 10, 7);
  }

  // Weathered dust, sandy grit speckles & tire scuffs across grid
  for (let i = 0; i < 1600; i += 1) {
    const v = 86 + Math.floor(rng() * 90);
    ctx.fillStyle = `rgba(${v}, ${v - 4}, ${v - 8}, 0.16)`;
    ctx.fillRect(rng() * 512, rng() * 512, 2 + rng() * 4, 2 + rng() * 3);
  }

  return {
    map: configureRepeatTex(diff.canvas, 4.5, 13.0, true),
    bumpMap: configureRepeatTex(bump.canvas, 4.5, 13.0, false),
  };
}

/**
 * Weathered, cracked concrete curb apron & spalled gravel repair belt along the
 * Jl. Dipati Ukur street approach into Gedung Miracle (matches Photos 1-4).
 */
export function createDamagedMiracleApronTexture(): {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} | null {
  const diff = makeCanvas(256, 1024);
  const bump = makeCanvas(256, 1024);
  if (!diff || !bump) return null;

  const { ctx } = diff;
  const { ctx: bctx } = bump;
  const rng = createRng(9382);

  ctx.clearRect(0, 0, 256, 1024);
  bctx.fillStyle = '#808080';
  bctx.fillRect(0, 0, 256, 1024);

  // Feathered West transition -> solid weathered grey-brown concrete shoulder along East curb (+X -> u=1)
  const shoulderGrad = ctx.createLinearGradient(0, 0, 256, 0);
  shoulderGrad.addColorStop(0.0, 'rgba(148, 144, 136, 0.0)');
  shoulderGrad.addColorStop(0.28, 'rgba(148, 144, 136, 0.55)');
  shoulderGrad.addColorStop(0.58, 'rgba(166, 162, 152, 0.94)');
  shoulderGrad.addColorStop(1.0, 'rgba(138, 134, 126, 0.98)');
  ctx.fillStyle = shoulderGrad;
  ctx.fillRect(0, 0, 256, 1024);

  // Uneven pale-grey & dark-grey cement repair patches (`tambalan semen`, Photo 4!)
  for (let i = 0; i < 24; i += 1) {
    const px = 65 + rng() * 155;
    const py = rng() * 980;
    const pw = 34 + rng() * 56;
    const ph = 40 + rng() * 95;
    ctx.fillStyle = rng() > 0.45 ? 'rgba(176, 174, 166, 0.85)' : 'rgba(116, 114, 108, 0.8)';
    ctx.beginPath();
    ctx.ellipse(px, py, pw * 0.5, ph * 0.5, (rng() - 0.5) * 0.4, 0, Math.PI * 2);
    ctx.fill();
    bctx.fillStyle = '#b4b4b4';
    bctx.fillRect(px - pw * 0.4, py - ph * 0.4, pw * 0.8, ph * 0.8);
  }

  // Chipped spalls exposing brown packed dirt & coarse grey aggregate pebbles
  for (let i = 0; i < 55; i += 1) {
    const sx = 54 + rng() * 182;
    const sy = rng() * 1010;
    const sw = 12 + rng() * 34;
    const sh = 14 + rng() * 44;
    ctx.fillStyle = rng() > 0.4 ? 'rgba(94, 82, 68, 0.88)' : 'rgba(72, 66, 58, 0.9)';
    ctx.fillRect(sx, sy, sw, sh);
    bctx.fillStyle = '#262626';
    bctx.fillRect(sx, sy, sw, sh);

    // Tiny pale crushed-stone aggregate chips inside spall
    for (let k = 0; k < 5; k += 1) {
      ctx.fillStyle = 'rgba(168, 164, 158, 0.85)';
      ctx.fillRect(sx + rng() * sw, sy + rng() * sh, 3, 3);
    }
  }

  // Jagged alligator fracture cracks running along curb seam
  ctx.strokeStyle = 'rgba(42, 38, 34, 0.82)';
  bctx.strokeStyle = '#181818';
  for (let c = 0; c < 36; c += 1) {
    let x = 75 + rng() * 165;
    let y = rng() * 1000;
    ctx.lineWidth = 1.6 + rng() * 1.8;
    bctx.lineWidth = 2.4;
    ctx.beginPath();
    bctx.beginPath();
    ctx.moveTo(x, y);
    bctx.moveTo(x, y);
    for (let s = 0; s < 5; s += 1) {
      x += (rng() - 0.5) * 26;
      y += 10 + rng() * 24;
      ctx.lineTo(x, y);
      bctx.lineTo(x, y);
    }
    ctx.stroke();
    bctx.stroke();
  }

  return {
    map: configureRepeatTex(diff.canvas, 1, 6, true),
    bumpMap: configureRepeatTex(bump.canvas, 1, 6, false),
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
 * Photo-accurate grooved anti-slip poured concrete basement driveway ramp texture
 * with transverse traction ribs and subtle twin tire-wear paths.
 */
function createGroovedBasementRampTexture(): {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} | null {
  const diff = makeCanvas(512, 512);
  const bump = makeCanvas(512, 512);
  if (!diff || !bump) return null;

  const { ctx } = diff;
  const { ctx: bctx } = bump;
  const rng = createRng(6391);

  ctx.fillStyle = '#756f67';
  ctx.fillRect(0, 0, 512, 512);
  bctx.fillStyle = '#888888';
  bctx.fillRect(0, 0, 512, 512);

  // Weathered concrete aggregate mottling & subtle dirt patches
  for (let i = 0; i < 4800; i += 1) {
    const x = rng() * 512;
    const y = rng() * 512;
    const g = 92 + Math.floor(rng() * 44);
    ctx.fillStyle = `rgba(${g + 4}, ${g}, ${g - 5}, 0.28)`;
    ctx.fillRect(x, y, 2 + rng() * 2.5, 2 + rng() * 2.5);
  }

  // Twin subtle darkened car/scooter tire tracks running down the ramp (along U / X)
  for (const ty of [148, 364]) {
    const grad = ctx.createLinearGradient(0, ty - 62, 0, ty + 62);
    grad.addColorStop(0, 'rgba(34, 36, 38, 0)');
    grad.addColorStop(0.5, 'rgba(34, 36, 38, 0.28)');
    grad.addColorStop(1, 'rgba(34, 36, 38, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, ty - 62, 512, 124);
  }

  // Bolder, wider-spaced transverse anti-slip concrete grooves (matches real-life Photo 2 groove cadence!)
  for (let x = 0; x < 512; x += 28) {
    ctx.fillStyle = 'rgba(28, 30, 32, 0.58)';
    ctx.fillRect(x, 0, 6, 512);
    ctx.fillStyle = 'rgba(154, 148, 138, 0.24)';
    ctx.fillRect(x + 6, 0, 2.5, 512);

    bctx.fillStyle = '#242424';
    bctx.fillRect(x, 0, 6, 512);
    bctx.fillStyle = '#d8d8d8';
    bctx.fillRect(x + 6, 0, 3, 512);
  }

  return {
    map: configureRepeatTex(diff.canvas, 3.2, 1.2, true),
    bumpMap: configureRepeatTex(bump.canvas, 3.2, 1.2, false),
  };
}

/**
 * Glossy Bandung emerald/jade-green ceramic wall tile texture for the low parapet
 * flanking Miracle's right-side descending basement driveway (Photo 3).
 */
function createGreenCeramicTileTexture(): THREE.CanvasTexture | null {
  const c = makeCanvas(256, 256);
  if (!c) return null;
  const { canvas, ctx } = c;
  const rng = createRng(7411);

  ctx.fillStyle = '#3f8362';
  ctx.fillRect(0, 0, 256, 256);

  const cell = 64;
  for (let row = 0; row < 4; row += 1) {
    for (let col = 0; col < 4; col += 1) {
      const shade = Math.floor((rng() - 0.5) * 16);
      ctx.fillStyle = `rgb(${61 + shade}, ${130 + shade}, ${98 + shade})`;
      ctx.fillRect(col * cell + 2, row * cell + 2, cell - 4, cell - 4);
      // Soft glossy glaze highlight on upper-left of each ceramic tile
      const grad = ctx.createLinearGradient(
        col * cell,
        row * cell,
        (col + 1) * cell,
        (row + 1) * cell
      );
      grad.addColorStop(0, 'rgba(218, 250, 232, 0.22)');
      grad.addColorStop(0.55, 'rgba(255, 255, 255, 0)');
      grad.addColorStop(1, 'rgba(18, 42, 30, 0.16)');
      ctx.fillStyle = grad;
      ctx.fillRect(col * cell + 2, row * cell + 2, cell - 4, cell - 4);
    }
  }
  // Crisp light-grey grout seams
  ctx.strokeStyle = 'rgba(215, 224, 218, 0.55)';
  ctx.lineWidth = 3;
  for (let i = 0; i <= 256; i += cell) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 256);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(256, i);
    ctx.stroke();
  }
  // Subtle tropical weathering along bottom edge
  for (let i = 0; i < 14; i += 1) {
    const sx = rng() * 256;
    ctx.fillStyle = 'rgba(28, 44, 34, 0.12)';
    ctx.fillRect(sx, 0, 4 + rng() * 8, 256);
  }
  return configureRepeatTex(canvas, 4.5, 0.9, true);
}

/**
 * Weathered light warm-grey poured concrete driveway texture with diagonal expansion joint
 * for Gedung Miracle's gated descending basement ramp (Photos 2 & 3).
 */
function createMiracleConcreteRampTexture(): THREE.CanvasTexture | null {
  const c = makeCanvas(512, 512);
  if (!c) return null;
  const { canvas, ctx } = c;
  const rng = createRng(7429);

  ctx.fillStyle = '#c5c3bc';
  ctx.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 4200; i += 1) {
    const x = rng() * 512;
    const y = rng() * 512;
    const v = 162 + Math.floor(rng() * 54);
    ctx.fillStyle = `rgba(${v}, ${v - 2}, ${v - 6}, 0.28)`;
    ctx.fillRect(x, y, 2 + rng() * 3, 2 + rng() * 3);
  }
  // Subtle worn wheel/foot path
  const pathGrad = ctx.createLinearGradient(0, 120, 0, 390);
  pathGrad.addColorStop(0, 'rgba(90, 88, 82, 0)');
  pathGrad.addColorStop(0.5, 'rgba(90, 88, 82, 0.14)');
  pathGrad.addColorStop(1, 'rgba(90, 88, 82, 0)');
  ctx.fillStyle = pathGrad;
  ctx.fillRect(0, 120, 512, 270);

  // Authentic diagonal concrete expansion-joint seam visible in Photo 3
  ctx.strokeStyle = 'rgba(54, 52, 48, 0.56)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(0, 118);
  ctx.lineTo(512, 342);
  ctx.stroke();

  // Secondary weathered hairline seam
  ctx.strokeStyle = 'rgba(72, 70, 66, 0.28)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(256, 0);
  ctx.lineTo(256, 512);
  ctx.stroke();

  return configureRepeatTex(canvas, 1.5, 1.0, true);
}

/**
 * Checkered light-beige & warm-slate ceramic tile floor texture for the basement landing
 * visible behind the silver wrought-iron double gate (Photo 3).
 */
function createBasementCheckeredTileTexture(): THREE.CanvasTexture | null {
  const c = makeCanvas(256, 256);
  if (!c) return null;
  const { canvas, ctx } = c;
  const tile = 32;
  for (let r = 0; r < 8; r += 1) {
    for (let col = 0; col < 8; col += 1) {
      ctx.fillStyle = (r + col) % 2 === 0 ? '#b8b0a2' : '#5e5952';
      ctx.fillRect(col * tile, r * tile, tile, tile);
    }
  }
  ctx.strokeStyle = 'rgba(35, 33, 30, 0.35)';
  ctx.lineWidth = 1.5;
  for (let i = 0; i <= 256; i += tile) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 256);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(256, i);
    ctx.stroke();
  }
  return configureRepeatTex(canvas, 2.2, 2.2, true);
}

/**
 * High-density fine tropical micro-leaf botanical texture (eliminates smooth plastic spheres on shrubs & bonsais!).
 */
function createFineFoliageTexture(): THREE.CanvasTexture | null {
  const c = makeCanvas(256, 256);
  if (!c) return null;
  const { canvas, ctx } = c;
  const rng = createRng(9183);

  ctx.fillStyle = '#234a1e';
  ctx.fillRect(0, 0, 256, 256);

  // Layered dark shadow pockets & sunlit micro-leaves
  for (let i = 0; i < 1800; i += 1) {
    const x = rng() * 256;
    const y = rng() * 256;
    const rx = 2.5 + rng() * 5.0;
    const ry = 1.6 + rng() * 3.0;
    const ang = rng() * Math.PI;
    const tone = rng();
    ctx.fillStyle =
      tone < 0.32
        ? 'rgba(18, 42, 16, 0.85)'
        : tone < 0.72
          ? 'rgba(42, 86, 32, 0.82)'
          : 'rgba(78, 128, 46, 0.78)';
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(ang);
    ctx.beginPath();
    ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  return configureRepeatTex(canvas, 2.2, 2.2, true);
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

  // Royal-blue main backdrop matching Image 2
  ctx.fillStyle = '#1452b8';
  ctx.fillRect(0, 0, 384, 768);

  // Asymmetric curved white lower panel sweeping smoothly inward toward ramp (Image 2!)
  ctx.fillStyle = '#e5e7eb';
  ctx.beginPath();
  ctx.moveTo(0, 290);
  ctx.quadraticCurveTo(260, 290, 260, 560);
  ctx.lineTo(260, 768);
  ctx.lineTo(0, 768);
  ctx.closePath();
  ctx.fill();

  // Golden pentagonal UNIKOM shield crest at top
  ctx.fillStyle = '#facc15';
  ctx.beginPath();
  ctx.moveTo(154, 48);
  ctx.lineTo(212, 92);
  ctx.lineTo(190, 162);
  ctx.lineTo(118, 162);
  ctx.lineTo(96, 92);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#0284c7';
  ctx.beginPath();
  ctx.arc(154, 112, 34, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#e2e8f0';
  ctx.font = '900 32px Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('UNIKOM', 154, 212);

  // Bold "IN" + "<<<" inward arrows pointing LEFT (-X into campus basement ramp, Image 2!)
  ctx.fillStyle = '#1e3a8a';
  ctx.font = '900 116px "Segoe UI", Arial, sans-serif';
  ctx.fillText('IN', 132, 476);

  ctx.fillStyle = '#1d4ed8';
  ctx.font = '900 72px Arial, sans-serif';
  ctx.fillText('<<<', 132, 574);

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
  const groovedRampTex = createGroovedBasementRampTexture();
  if (groovedRampTex) {
    trackTex(groovedRampTex.map);
    trackTex(groovedRampTex.bumpMap);
  }
  const greenTileTex = trackTex(createGreenCeramicTileTexture());
  const miracleConcreteRampTex = trackTex(createMiracleConcreteRampTexture());
  const basementCheckeredTex = trackTex(createBasementCheckeredTileTexture());
  const fineFoliageTex = trackTex(createFineFoliageTexture());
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
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: groovedRampTex?.map ?? undefined,
      bumpMap: groovedRampTex?.bumpMap ?? undefined,
      bumpScale: 0.032,
      roughness: 0.92,
      metalness: 0.02,
      vertexColors: true,
    })
  );
  const pouredConcreteWallMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xd0d4d8,
      map: miracleConcreteRampTex ?? undefined,
      roughness: 0.9,
      metalness: 0.02,
    })
  );
  const tunnelDarkMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x13171d, roughness: 0.94, metalness: 0.04 })
  );
  const tunnelFloorMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x2c3239, roughness: 0.92, metalness: 0.02 })
  );
  const tunnelLightMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xf8fafc,
      emissive: 0xdbeafe,
      emissiveIntensity: 1.35,
      roughness: 0.25,
    })
  );
  const trashBinGreenMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x1a6838, roughness: 0.64, metalness: 0.06 })
  );
  const foliageMidMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xa5cf88,
      map: fineFoliageTex ?? undefined,
      roughness: 0.86,
    })
  );
  const greenTileMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      map: greenTileTex ?? undefined,
      roughness: 0.22,
      metalness: 0.04,
      clearcoat: 0.72,
      clearcoatRoughness: 0.18,
    })
  );
  const miracleConcreteRampMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: miracleConcreteRampTex ?? undefined,
      roughness: 0.9,
      metalness: 0.02,
    })
  );
  const basementCheckeredMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: basementCheckeredTex ?? undefined,
      roughness: 0.72,
      metalness: 0.04,
    })
  );
  const rhoeoPurpleMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x5c2842,
      roughness: 0.76,
      side: THREE.DoubleSide,
    })
  );
  const rhoeoGreenMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x2f5e2c,
      roughness: 0.78,
      side: THREE.DoubleSide,
    })
  );
  const rustyPoleMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x8b4c2d, roughness: 0.78, metalness: 0.35 })
  );
  const wroughtIronGateMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xadb5bd, roughness: 0.42, metalness: 0.68 })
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
  const bniAmberGlassMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xc96b1f,
      emissive: 0x451a03,
      emissiveIntensity: 0.16,
      roughness: 0.12,
      metalness: 0.18,
      clearcoat: 0.85,
      transparent: true,
      opacity: 0.72,
    })
  );
  const bniFrostedStripeMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xe5e7eb,
      transparent: true,
      opacity: 0.58,
      roughness: 0.5,
      metalness: 0.05,
    })
  );
  const bniAtmKioskBlueGlowMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x1d4ed8,
      emissive: 0x2563eb,
      emissiveIntensity: 0.85,
      roughness: 0.25,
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
  const unikomCrestTex = (() => {
    const c = makeCanvas(256, 256);
    if (!c) return null;
    const { canvas, ctx } = c;
    ctx.clearRect(0, 0, 256, 256);
    ctx.beginPath();
    ctx.moveTo(128, 12);
    ctx.lineTo(244, 96);
    ctx.lineTo(200, 232);
    ctx.lineTo(56, 232);
    ctx.lineTo(12, 96);
    ctx.closePath();
    ctx.fillStyle = '#facc15';
    ctx.fill();
    ctx.lineWidth = 10;
    ctx.strokeStyle = '#d97706';
    ctx.stroke();
    ctx.fillStyle = '#0284c7';
    ctx.beginPath();
    ctx.arc(128, 128, 66, 0, Math.PI * 2);
    ctx.fill();
    return configureClampTex(canvas);
  })();
  if (unikomCrestTex) trackTex(unikomCrestTex);
  const unikomCrestMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: unikomCrestTex ?? undefined,
      alphaTest: 0.4,
      transparent: true,
      roughness: 0.36,
      metalness: 0.08,
    })
  );
  const coneOrangeMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xea580c, roughness: 0.42 })
  );
  const miracleBotanicalLeafTex = createBotanicalLeafClusterTexture();
  if (miracleBotanicalLeafTex) trackTex(miracleBotanicalLeafTex);
  const miraclePalmFrondTex = createPalmFrondTexture();
  if (miraclePalmFrondTex) trackTex(miraclePalmFrondTex);
  void fineFoliageTex;
  const bonsaiDarkMat = trackMat(createBotanicalFoliageMaterial(miracleBotanicalLeafTex, 0x7aa862, 0.86));
  const bonsaiLightMat = trackMat(createBotanicalFoliageMaterial(miracleBotanicalLeafTex, 0xc2e29c, 0.82));
  const botanicalMidLeafMat = trackMat(createBotanicalFoliageMaterial(miracleBotanicalLeafTex, 0x92bf74, 0.84));
  const miraclePalmFrondMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xaad47f,
      map: miraclePalmFrondTex ?? undefined,
      alphaTest: miraclePalmFrondTex ? 0.35 : 0,
      side: THREE.DoubleSide,
      roughness: 0.78,
    })
  );
  const trunkMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x4e3c2d, roughness: 0.9 })
  );
  const grassMat =
    options.grassMat ??
    trackMat(new THREE.MeshStandardMaterial({ color: 0x3f7d38, roughness: 0.9 }));
  const darkGreenFenceMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x1e4d35, roughness: 0.48, metalness: 0.38 })
  );
  const flagWhiteMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xf4f5f2, roughness: 0.62, side: THREE.DoubleSide })
  );
  const redFlagMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.65, side: THREE.DoubleSide })
  );
  const aglaonemaRedMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xc2545c, roughness: 0.72, side: THREE.DoubleSide })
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
  const rubberTireMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x17191d, roughness: 0.92 })
  );

  // Helper: Organic multi-branch gnarled cloud-pruned Bandung bonsai topiary (1:1 Street View photo!)
  const addTieredBonsai = (
    parent: THREE.Object3D,
    x: number,
    y: number,
    z: number,
    scale = 0.84
  ) => {
    const g = new THREE.Group();
    g.position.set(x, y, z);

    // Twisted multi-segment hardwood main trunk + exposed root flare
    const pBase = new THREE.Vector3(0, 0, 0);
    const pMid1 = new THREE.Vector3(0.08 * scale, 0.56 * scale, 0.06 * scale);
    const pMid2 = new THREE.Vector3(-0.07 * scale, 1.18 * scale, -0.04 * scale);
    const pCrown = new THREE.Vector3(0.04 * scale, 1.78 * scale, 0.02 * scale);
    connectSegment(g, pBase, pMid1, 0.13 * scale, 0.2 * scale, trunkMat, 8, true);
    connectSegment(g, pMid1, pMid2, 0.095 * scale, 0.13 * scale, trunkMat, 8, true);
    connectSegment(g, pMid2, pCrown, 0.06 * scale, 0.095 * scale, trunkMat, 7, true);

    const branchDefs: Array<{
      from: THREE.Vector3;
      tip: THREE.Vector3;
      rPad: number;
      mat: THREE.Material;
    }> = [
      {
        from: pMid1,
        tip: new THREE.Vector3(0.14 * scale, 0.98 * scale, 0.68 * scale),
        rPad: 0.72 * scale,
        mat: bonsaiDarkMat,
      },
      {
        from: pMid1,
        tip: new THREE.Vector3(-0.58 * scale, 1.14 * scale, -0.36 * scale),
        rPad: 0.6 * scale,
        mat: bonsaiLightMat,
      },
      {
        from: pMid2,
        tip: new THREE.Vector3(0.56 * scale, 1.48 * scale, 0.22 * scale),
        rPad: 0.58 * scale,
        mat: bonsaiDarkMat,
      },
      {
        from: pMid2,
        tip: new THREE.Vector3(-0.34 * scale, 1.62 * scale, 0.34 * scale),
        rPad: 0.52 * scale,
        mat: bonsaiLightMat,
      },
      {
        from: pCrown,
        tip: new THREE.Vector3(0.04 * scale, 2.04 * scale, -0.08 * scale),
        rPad: 0.66 * scale,
        mat: bonsaiDarkMat,
      },
      {
        from: pCrown,
        tip: new THREE.Vector3(-0.18 * scale, 2.38 * scale, 0.12 * scale),
        rPad: 0.44 * scale,
        mat: bonsaiLightMat,
      },
    ];

    for (const b of branchDefs) {
      connectSegment(g, b.from, b.tip, 0.032 * scale, 0.062 * scale, trunkMat, 6, true);
      // Organic botanical leaf-cluster cloud-pad (zero low-poly dodecahedrons!)
      const puffOffsets: Array<[number, number, number, number]> = [
        [0, 0.04, 0, 1.0],
        [0.42, -0.02, 0.24, 0.68],
        [-0.38, -0.01, -0.26, 0.64],
        [0.12, 0.1, -0.34, 0.58],
      ];
      for (const [ox, oy, oz, rm] of puffOffsets) {
        const puff = new THREE.Mesh(
          trackGeo(createCrossedBotanicalCardGeometry(b.rPad * rm * 1.92)),
          b.mat
        );
        puff.scale.set(1.2, 0.48, 1.18);
        puff.position.set(
          b.tip.x + ox * b.rPad,
          b.tip.y + oy * b.rPad,
          b.tip.z + oz * b.rPad
        );
        puff.rotation.y = (ox + oz) * 3.1;
        puff.castShadow = true;
        puff.receiveShadow = true;
        g.add(puff);
      }
    }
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
      const winW = Math.min(1.24, baySpanZ * 0.22);
      const clH = 1.52;
      const clCenterY = floorY + 1.36;
      for (let i = 0; i < 3; i += 1) {
        const dz = (i - 1) * step;
        // Molded white outer frame + sill
        addBox(parent, 0.16, clH + 0.18, winW + 0.18, frontX + 0.06, clCenterY, centerZ + dz, brightWhiteTrimMat);
        addBox(
          parent,
          0.22,
          0.14,
          winW + 0.28,
          frontX + 0.09,
          clCenterY - clH * 0.5 - 0.12,
          centerZ + dz,
          warmCorniceMat
        );
        // Dark window pane (optionally tilted open like awning vent in Photos 1 & 2!)
        const pane = addBox(
          parent,
          0.08,
          clH - 0.14,
          winW,
          frontX + 0.11,
          clCenterY,
          centerZ + dz,
          windowGlassMat
        );
        if (tiltVents && i !== 1) {
          pane.rotation.z = -0.22;
          pane.position.x += 0.07;
        }
        // Aluminum top/bottom/side frame trim
        addBox(parent, 0.1, 0.05, winW + 0.04, frontX + 0.12, clCenterY + clH * 0.5 - 0.07, centerZ + dz, silverAluMat);
        addBox(parent, 0.1, 0.05, winW + 0.04, frontX + 0.12, clCenterY - clH * 0.5 + 0.07, centerZ + dz, silverAluMat);
      }
    } else {
      const winW = baySpanZ * 0.76;
      const winH = 2.02;
      const cy = floorY + 1.82;
      // Classical molded header cornice, side casings & projecting lower sill
      addBox(parent, 0.24, 0.18, winW + 0.52, frontX + 0.1, cy + winH * 0.5 + 0.16, centerZ, warmCorniceMat);
      addBox(parent, 0.2, 0.15, winW + 0.4, frontX + 0.09, cy - winH * 0.5 - 0.14, centerZ, warmCorniceMat);
      addBox(parent, 0.15, winH + 0.22, winW + 0.26, frontX + 0.06, cy, centerZ, brightWhiteTrimMat);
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

  // +2.0m Southward (+Z / Left) world shift for Gedung Miracle wings so Ramp #1 opens cleanly (~2.7m wide) beside Green Tile Wall
  const MZ = 2.8;

  // =========================================================================
  // 2. DEEP ICONIC COBBLE-AND-WHITE-GRID FORECOURT PLAZA (x = -59.0 .. -47.2, z = -24.1 .. -56.8)
  // =========================================================================
  const forecourtGroup = new THREE.Group();
  forecourtGroup.name = 'UnikomMiracleCobblePlaza';
  addBox(forecourtGroup, 11.8, 0.14, 32.7, -53.1, SW_Y - 0.06, -42.45 + MZ, cobbleGridMat);

  // Damaged roadside curb strip is placed cleanly on Jl. Dipati Ukur edge in DagoToUnikomStreetBuilder
  const damagedApronGroup = new THREE.Group();
  damagedApronGroup.name = 'UnikomMiracleDamagedApron';
  forecourtGroup.add(damagedApronGroup);

  // North stainless chain-link barrier & grey stone threshold curb flanking Ramp #1 driveway (Photo 4!)
  const northChainGroup = new THREE.Group();
  northChainGroup.name = 'UnikomMiracleNorthChainBarrier';
  addBox(northChainGroup, 0.24, 0.05, 3.8, -48.2, SW_Y + 0.025, -53.8, andesiteMat);
  const chainPostZs = [-52.2, -53.9, -55.55];
  for (const cpz of chainPostZs) {
    const post = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.026, 0.028, 0.78, 8)),
      silverAluMat
    );
    post.position.set(-48.85, SW_Y + 0.39, cpz);
    post.castShadow = true;
    northChainGroup.add(post);
  }
  for (let i = 0; i < chainPostZs.length - 1; i += 1) {
    const z0 = chainPostZs[i];
    const z1 = chainPostZs[i + 1];
    const chainCurve = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(-48.85, SW_Y + 0.72, z0),
      new THREE.Vector3(-48.85, SW_Y + 0.56, (z0 + z1) * 0.5),
      new THREE.Vector3(-48.85, SW_Y + 0.72, z1)
    );
    const chainMesh = new THREE.Mesh(
      trackGeo(new THREE.TubeGeometry(chainCurve, 10, 0.012, 6, false)),
      silverAluMat
    );
    northChainGroup.add(chainMesh);
  }
  forecourtGroup.add(northChainGroup);
  miracleGroup.add(forecourtGroup);

  // =========================================================================
  // 3. ZONE A — SOUTH / LEFT 3-BAY WING (z = -24.2 .. -39.6, x = -57.8, h = 19.2m + 0.45m crown = 19.65m)
  //    True 1:1 Photo 3 height aligned with Smart Building's 4th arched window (~19.6m vs Smart 37.8m)!
  //    5 levels: 4.6m Ground (BNI ATM + BNI Branch) + 3.6m Floors 2, 3, 4 + 3.3m Floor 5 Clerestory
  // =========================================================================
  const leftFrontX = -57.8;
  const leftWingH = 19.2;
  addBox(
    miracleGroup,
    14.6,
    leftWingH,
    15.4,
    leftFrontX - 7.3,
    SW_Y + leftWingH * 0.5,
    -33.9 + MZ,
    whiteStuccoMat,
    'UnikomMiracleLeftWingBody',
    true
  );
  // Stepped neoclassical roof crown entablature (top 19.65m) + recessed zinc roof
  addBox(miracleGroup, 15.0, 0.34, 15.8, leftFrontX - 7.3, SW_Y + leftWingH + 0.17, -33.9 + MZ, brightWhiteTrimMat);
  addBox(miracleGroup, 15.4, 0.28, 16.0, leftFrontX - 7.2, SW_Y + leftWingH + 0.46, -33.9 + MZ, warmCorniceMat);
  addBox(miracleGroup, 13.4, 0.72, 14.0, leftFrontX - 7.9, SW_Y + leftWingH + 0.88, -33.9 + MZ, zincRoofMat);

  // Horizontal stepped floor stringcourses across all 5 levels (4.6m ground + 3.6m upper floors!)
  for (const cy of [4.6, 8.2, 11.8, 15.4, 18.75]) {
    addBox(miracleGroup, 0.32, 0.26, 15.6, leftFrontX + 0.14, SW_Y + cy, -33.9 + MZ, warmCorniceMat);
  }
  // 4 full-height fluted classical pilasters separating the 3 window bays
  for (const pz of [-26.4 + MZ, -31.4 + MZ, -36.4 + MZ, -41.4 + MZ]) {
    addBox(miracleGroup, 0.32, leftWingH, 0.5, leftFrontX + 0.14, SW_Y + leftWingH * 0.5, pz, brightWhiteTrimMat);
    addBox(miracleGroup, 0.4, 0.28, 0.62, leftFrontX + 0.16, SW_Y + 18.6, pz, warmCorniceMat);
  }

  // 3 window bays across Floors 2, 3, 4 & Floor 5 Clerestory (tilt vents on left bay like 95 Jl. Dipati Ukur!)
  const leftBayZs = [-28.9 + MZ, -33.9 + MZ, -38.9 + MZ];
  leftBayZs.forEach((bz, idx) => {
    addMiracleWindowBay(miracleGroup, leftFrontX, bz, 4.45, SW_Y + 4.75, false);
    addMiracleWindowBay(miracleGroup, leftFrontX, bz, 4.45, SW_Y + 8.35, false);
    addMiracleWindowBay(miracleGroup, leftFrontX, bz, 4.45, SW_Y + 11.95, false);
    addMiracleWindowBay(miracleGroup, leftFrontX, bz, 4.45, SW_Y + 15.55, true, idx === 0);
  });

  // --- 3A. GROUND FLOOR: 1:1 PHOTO-MATCHED COMPACT BNI ATM GLASS KIOSK FLUSH-LEFT (z = -23.35..-27.20) + SIDEWALK ACP PYLON + BNI UNIKOM BRANCH ---
  const bniGroup = new THREE.Group();
  bniGroup.name = 'UnikomMiracleBniBranch';

  // Compact BNI ATM glass kiosk flush against South boundary wall beside Warung Nasi SPG (x = -57.8..-52.4, z = -23.35..-27.20, height 3.42m, exact Images 1 & 2!)
  const atmCenterZ = -25.275;
  addBox(bniGroup, 5.55, 0.08, 3.95, -55.08, SW_Y + 0.04, atmCenterZ, warmCorniceMat, undefined, true);
  addBox(bniGroup, 0.18, 2.48, 3.85, -57.62, SW_Y + 1.24, atmCenterZ, bniWoodWarmMat, undefined, true);
  addBox(bniGroup, 5.4, 0.08, 3.85, -55.1, SW_Y + 2.48, atmCenterZ, brightWhiteTrimMat);
  addBox(bniGroup, 4.6, 0.05, 3.1, -55.0, SW_Y + 2.42, atmCenterZ, warmLobbyGlowMat);
  // Flush solid South side wall directly bordering Warung Nasi SPG (-23.35)
  addBox(bniGroup, 5.4, 2.48, 0.16, -55.1, SW_Y + 1.24, -23.43, whiteStuccoMat, undefined, true);

  // North courtyard-facing storefront gallery (z = -27.10): 3 crisp white piers, slim spandrel/knee wall & 2 compact amber glass bays
  for (const px of [-57.6, -55.1, -52.55]) {
    addBox(bniGroup, 0.28, 2.08, 0.24, px, SW_Y + 1.12, -27.1, brightWhiteTrimMat, undefined, true);
  }
  addBox(bniGroup, 5.36, 0.34, 0.24, -55.1, SW_Y + 2.31, -27.1, brightWhiteTrimMat, undefined, true);
  addBox(bniGroup, 5.36, 0.3, 0.24, -55.1, SW_Y + 0.22, -27.1, brightWhiteTrimMat, undefined, true);
  for (const [bx, bw] of [
    [-56.35, 2.22],
    [-53.82, 2.26],
  ] as const) {
    addBox(bniGroup, bw, 1.84, 0.05, bx, SW_Y + 1.28, -27.1, bniAmberGlassMat);
    for (let si = 0; si < 6; si += 1) {
      addBox(bniGroup, bw - 0.08, 0.038, 0.065, bx, SW_Y + 0.48 + si * 0.105, -27.1, bniFrostedStripeMat);
    }
  }

  // Open white-walled middle bay between compact ATM kiosk (-27.20) & BNI main branch (-30.5) with recessed white double glass doors (exact Images 1 & 2!)
  addBox(bniGroup, 0.14, 2.34, 1.56, -57.64, SW_Y + 1.17, -28.85, brightWhiteTrimMat);
  addBox(bniGroup, 0.16, 2.22, 1.42, -57.61, SW_Y + 1.13, -28.85, lobbyDarkGlassMat);
  addBox(bniGroup, 0.18, 2.22, 0.05, -57.59, SW_Y + 1.13, -28.85, brightWhiteTrimMat);

  // Three illuminated internal BNI ATM booths visibly glowing behind the warm amber-copper glass
  for (const az of [-24.25, -25.25, -26.25]) {
    addBox(bniGroup, 0.52, 1.98, 0.54, -56.2, SW_Y + 1.04, az, silverAluMat);
    addBox(bniGroup, 0.54, 0.44, 0.56, -56.2, SW_Y + 2.02, az, bniAtmKioskBlueGlowMat);
    addBox(bniGroup, 0.06, 0.32, 0.34, -55.92, SW_Y + 1.24, az, lobbyDarkGlassMat);
  }

  // East front storefront (x = -52.4): 3 slim white piers + 2 compact amber glass bays (left frosted window + right glass door with handle & BNI 24 decal)
  for (const pz of [-23.48, -25.26, -27.08]) {
    addBox(bniGroup, 0.28, 2.1, 0.26, -52.4, SW_Y + 1.13, pz, brightWhiteTrimMat, undefined, true);
  }
  addBox(bniGroup, 0.28, 0.34, 3.85, -52.4, SW_Y + 2.31, atmCenterZ, brightWhiteTrimMat, undefined, true);
  // Left fixed frosted amber window (z = -23.62 .. -25.12)
  addBox(bniGroup, 0.05, 2.12, 1.52, -52.4, SW_Y + 1.14, -24.37, bniAmberGlassMat);
  for (let si = 0; si < 10; si += 1) {
    addBox(bniGroup, 0.065, 0.04, 1.44, -52.39, SW_Y + 0.42 + si * 0.105, -24.37, bniFrostedStripeMat);
  }
  // Right glass entrance door (z = -25.40 .. -26.94) + vertical stainless handle + eye-level BNI ATM 24 Jam decal
  addBox(bniGroup, 0.05, 2.12, 1.54, -52.4, SW_Y + 1.14, -26.17, bniAmberGlassMat);
  addBox(bniGroup, 0.04, 0.56, 0.032, -52.34, SW_Y + 1.08, -25.66, silverAluMat);
  const doorDecal = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.32, 0.82)), bniAtmPylonMat);
  doorDecal.position.set(-52.35, SW_Y + 1.44, -26.42);
  doorDecal.rotation.y = Math.PI / 2;
  bniGroup.add(doorDecal);

  // Sleek low cantilevered rain soffit & compact BNI ATM canopy fascia (y = 2.58 .. 3.42m, exact Images 1 & 2!)
  const canopyCenterZ = -25.38;
  addBox(bniGroup, 5.95, 0.08, 4.35, -54.82, SW_Y + 2.54, canopyCenterZ, zincRoofMat, undefined, true);
  addBox(bniGroup, 0.05, 0.085, 4.37, -51.84, SW_Y + 2.54, canopyCenterZ, darkMetalMat);
  addBox(bniGroup, 5.75, 0.72, 4.15, -54.92, SW_Y + 2.94, canopyCenterZ, brightWhiteTrimMat, undefined, true);
  addBox(bniGroup, 5.88, 0.09, 4.28, -54.92, SW_Y + 3.35, canopyCenterZ, brightWhiteTrimMat);
  addBox(bniGroup, 6.0, 0.09, 4.4, -54.92, SW_Y + 3.42, canopyCenterZ, warmCorniceMat);
  const bniAtmFaceEast = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(4.08, 0.7)),
    bniAtmFasciaMat
  );
  bniAtmFaceEast.name = 'MiracleBniAtmFasciaEast';
  bniAtmFaceEast.position.set(-52.03, SW_Y + 2.94, canopyCenterZ);
  bniAtmFaceEast.rotation.y = Math.PI / 2;
  const bniAtmFaceSouth = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(5.68, 0.7)),
    bniAtmFasciaMat
  );
  bniAtmFaceSouth.name = 'MiracleBniAtmFasciaSouth';
  bniAtmFaceSouth.position.set(-54.92, SW_Y + 2.94, -23.3);
  const bniAtmFaceNorth = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(5.68, 0.7)),
    bniAtmFasciaMat
  );
  bniAtmFaceNorth.name = 'MiracleBniAtmFasciaNorth';
  bniAtmFaceNorth.position.set(-54.92, SW_Y + 2.94, -27.47);
  bniAtmFaceNorth.rotation.y = Math.PI;
  bniGroup.add(bniAtmFaceEast, bniAtmFaceSouth, bniAtmFaceNorth);

  // Small white VSAT satellite dish perched on compact BNI ATM roof (-53.2, SW_Y + 3.68, -24.4)
  const dishMount = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.032, 0.04, 0.4, 8)),
    silverAluMat
  );
  dishMount.position.set(-53.2, SW_Y + 3.66, -24.4);
  const dishBowl = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(0.28, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.42)),
    brightWhiteTrimMat
  );
  dishBowl.position.set(-53.12, SW_Y + 3.88, -24.4);
  dishBowl.rotation.set(0.32, 0.25, -1.08);
  const dishLnb = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.018, 0.018, 0.28, 6)),
    darkMetalMat
  );
  dishLnb.position.set(-52.97, SW_Y + 4.0, -24.35);
  dishLnb.rotation.z = -0.78;
  bniGroup.add(dishMount, dishBowl, dishLnb);

  // Sidewalk Standing "BNI ATM 24 Jam" ACP Pylon Sign flush-left beside ATM kiosk (exact Image 1!)
  const bniPylon = new THREE.Group();
  bniPylon.name = 'MiracleBniAtmPylon';
  bniPylon.position.set(-48.35, SW_Y, -23.75);
  for (const lx of [-0.22, 0.22]) {
    const leg = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.048, 0.052, 0.36, 10)),
      rustyPoleMat
    );
    leg.position.set(lx, 0.18, 0);
    leg.castShadow = true;
    bniPylon.add(leg);
  }
  // Silver-grey ACP lower column (y = 0.34 .. 3.12m) with dark horizontal panel seams + mirror center channel
  addBox(bniPylon, 0.86, 2.78, 0.24, 0, 1.73, 0, silverAluMat, undefined, true);
  for (const sy of [0.95, 1.55, 2.15, 2.75]) {
    addBox(bniPylon, 0.87, 0.018, 0.25, 0, sy, 0, darkMetalMat);
  }
  addBox(bniPylon, 0.014, 2.78, 0.075, 0.435, 1.73, 0, brightWhiteTrimMat);
  addBox(bniPylon, 0.014, 2.78, 0.075, -0.435, 1.73, 0, brightWhiteTrimMat);

  // Upper illuminated "BNI / ATM 24 Jam" lightbox (y = 3.12 .. 5.58m) oriented North-South along Jl. Dipati Ukur
  addBox(bniPylon, 0.88, 2.48, 0.28, 0, 4.35, 0, brightWhiteTrimMat, undefined, true);
  addBox(bniPylon, 0.036, 2.44, 0.1, 0.445, 4.35, 0, bniOrangeMat);
  addBox(bniPylon, 0.036, 2.44, 0.1, -0.445, 4.35, 0, bniOrangeMat);
  const bniPylonFront = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(0.82, 2.44)),
    bniAtmPylonMat
  );
  bniPylonFront.name = 'MiracleBniAtmPylonPoster';
  bniPylonFront.position.set(0, 4.35, 0.145);
  const bniPylonBack = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(0.82, 2.44)),
    bniAtmPylonMat
  );
  bniPylonBack.name = 'MiracleBniAtmPylonPosterBack';
  bniPylonBack.position.set(0, 4.35, -0.145);
  bniPylonBack.rotation.y = Math.PI;
  bniPylon.add(bniPylonFront, bniPylonBack);
  bniGroup.add(bniPylon);

  // Main Ground Floor Cantilevered Canopy spanning BNI Branch & Right Bay (z = -30.3 .. -39.6)
  addBox(bniGroup, 2.15, 0.95, 9.3, leftFrontX + 1.05, SW_Y + 4.78, -34.95, warmCorniceMat, undefined, true);
  // Exact BNI White-and-Orange Storefront Fascia (5.66:1 exact photo aspect: 6.0m x 1.06m)
  addBox(bniGroup, 0.1, 1.08, 6.04, leftFrontX + 2.09, SW_Y + 4.82, -33.45, brightWhiteTrimMat);
  const bniMainFace = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(6.0, 1.06)),
    bniFasciaMat
  );
  bniMainFace.name = 'UnikomMiracleBniPoster';
  bniMainFace.position.set(leftFrontX + 2.16, SW_Y + 4.82, -33.45);
  bniMainFace.rotation.y = Math.PI / 2;
  bniGroup.add(bniMainFace);

  // Recessed BNI Bank Entrance (4.3m bronze pilasters, 2.50m twin aluminum sliding glass doors, orange pillar, 2 entry step risers)
  addBox(bniGroup, 0.46, 4.3, 0.6, leftFrontX + 1.06, SW_Y + 2.15, -30.75, bronzeCladMat, undefined, true);
  addBox(bniGroup, 0.46, 4.3, 0.6, leftFrontX + 1.06, SW_Y + 2.15, -36.15, bronzeCladMat, undefined, true);
  addBox(bniGroup, 0.22, 4.18, 5.4, leftFrontX + 0.16, SW_Y + 2.12, -33.45, lobbyDarkGlassMat);
  addBox(bniGroup, 0.08, 3.35, 4.6, leftFrontX + 0.08, SW_Y + 1.92, -33.45, bniWoodWarmMat);
  // 2.50m twin aluminum-framed glass sliding doors + transom bar
  addBox(bniGroup, 0.14, 0.07, 2.56, leftFrontX + 0.28, SW_Y + 2.74, -33.65, silverAluMat);
  addBox(bniGroup, 0.14, 2.5, 0.06, leftFrontX + 0.28, SW_Y + 1.49, -33.65, silverAluMat);
  addBox(bniGroup, 0.14, 2.5, 0.06, leftFrontX + 0.28, SW_Y + 1.49, -34.9, silverAluMat);
  addBox(bniGroup, 0.14, 2.5, 0.06, leftFrontX + 0.28, SW_Y + 1.49, -32.4, silverAluMat);
  // Vertical orange BNI accent door pillar + warm soffit ceiling strip
  addBox(bniGroup, 0.16, 3.4, 0.52, leftFrontX + 0.36, SW_Y + 1.85, -31.95, bniOrangeMat);
  addBox(bniGroup, 0.45, 0.08, 4.9, leftFrontX + 0.96, SW_Y + 4.28, -33.45, warmLobbyGlowMat);
  // 2 pale granite entry step risers leading up to BNI sliding doors
  addBox(bniGroup, 0.92, 0.12, 4.4, leftFrontX + 0.72, SW_Y + 0.06, -33.45, warmCorniceMat);
  addBox(bniGroup, 0.56, 0.12, 4.4, leftFrontX + 0.44, SW_Y + 0.18, -33.45, brightWhiteTrimMat);

  // Right ground-floor recessed dark lounge bay (z = -36.4 .. -39.5) + outdoor AC condensers on canopy ledge
  addBox(bniGroup, 0.2, 4.18, 3.1, leftFrontX + 0.12, SW_Y + 2.12, -37.95, lobbyDarkGlassMat);
  addBox(bniGroup, 0.24, 0.08, 3.1, leftFrontX + 0.16, SW_Y + 4.2, -37.95, silverAluMat);
  for (const acz of [-37.4 + MZ, -38.7 + MZ, -40.6 + MZ]) {
    addBox(bniGroup, 0.38, 0.58, 0.8, leftFrontX + 0.94, SW_Y + 5.54, acz, acUnitMat, undefined, true);
    const fan = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.19, 0.19, 0.04, 10)),
      darkMetalMat
    );
    fan.rotation.z = Math.PI / 2;
    fan.position.set(leftFrontX + 1.14, SW_Y + 5.54, acz);
    bniGroup.add(fan);
  }
  miracleGroup.add(bniGroup);

  // --- 3B. TRUE 3D EXTRUDED "UTV" CHANNEL LETTERS (2.12m tall!) + GIANT "UTV" PRESENTER BILLBOARD (9.4m x 3.25m) ---
  const utvGroup = new THREE.Group();
  utvGroup.name = 'UnikomMiracleUtvSignage';

  const utvLetters: Array<{ ch: string; z: number; mat: THREE.Material }> = [
    { ch: 'U', z: -32.0 + MZ, mat: utvBlueMat },
    { ch: 'T', z: -33.9 + MZ, mat: utvGoldMat },
    { ch: 'V', z: -35.8 + MZ, mat: utvGoldMat },
  ];
  for (const l of utvLetters) {
    const geo = trackGeo(
      new THREE.ExtrudeGeometry(createBlockLetterShape(l.ch, 1.56, 1.85), {
        depth: 0.26,
        bevelEnabled: true,
        bevelThickness: 0.032,
        bevelSize: 0.024,
        bevelSegments: 2,
      })
    );
    geo.translate(0, 0, -0.13);
    const mesh = new THREE.Mesh(geo, l.mat);
    mesh.position.set(leftFrontX + 1.42, SW_Y + 4.72, l.z);
    mesh.rotation.y = Math.PI / 2;
    mesh.castShadow = true;
    utvGroup.add(mesh);
    addBox(utvGroup, 0.36, 0.32, 0.08, leftFrontX + 1.22, SW_Y + 4.82, l.z, darkMetalMat);
  }

  // Giant "UTV" presenter billboard spanning above the 3D UTV letters (9.24m x 3.60m, exact 2.567 aspect matching Image 3 & 4!)
  addBox(utvGroup, 0.22, 3.74, 9.42, leftFrontX + 0.6, SW_Y + 8.55, -33.3 + MZ, darkMetalMat, undefined, true);
  const utvBoardFace = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(9.24, 3.6)),
    utvBillboardMat
  );
  utvBoardFace.name = 'UnikomMiracleUtvBillboardPoster';
  utvBoardFace.position.set(leftFrontX + 0.72, SW_Y + 8.55, -33.3 + MZ);
  utvBoardFace.rotation.y = Math.PI / 2;
  utvGroup.add(utvBoardFace);
  for (const lz of [-29.6 + MZ, -32.0 + MZ, -34.5 + MZ, -37.0 + MZ]) {
    addBox(utvGroup, 0.62, 0.05, 0.05, leftFrontX + 0.92, SW_Y + 10.52, lz, darkMetalMat);
    addBox(utvGroup, 0.16, 0.1, 0.22, leftFrontX + 1.22, SW_Y + 10.48, lz, darkMetalMat);
    addBox(utvGroup, 0.5, 0.065, 0.065, leftFrontX + 0.26, SW_Y + 9.75, lz, darkMetalMat);
    addBox(utvGroup, 0.5, 0.065, 0.065, leftFrontX + 0.26, SW_Y + 7.35, lz, darkMetalMat);
  }
  miracleGroup.add(utvGroup);

  // Full UNIKOM accreditation billboard above the elongated BNI ATM canopy beside Warung Nasi SPG, facing North (-Z) toward Miracle courtyard
  addBox(miracleGroup, 8.2, 5.7, 0.14, -53.65, SW_Y + 7.15, -24.22, darkMetalMat, undefined, true);
  const southBannerFace = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(8.06, 5.56)),
    southBannerMat
  );
  southBannerFace.name = 'UnikomMiracleSouthBillboardPoster';
  southBannerFace.position.set(-53.65, SW_Y + 7.15, -24.3);
  southBannerFace.rotation.y = Math.PI;
  miracleGroup.add(southBannerFace);

  // Angled top steel floodlight bracket overhanging the UNIKOM poster (matching 1:1 photo)
  const posterLightArm = addBox(miracleGroup, 0.06, 0.06, 1.05, -55.6, SW_Y + 10.18, -24.72, darkMetalMat);
  posterLightArm.rotation.x = -0.18;
  addBox(miracleGroup, 0.24, 0.09, 0.16, -55.6, SW_Y + 10.08, -25.22, darkMetalMat);

  let disposed = false;
  const canLoadExternalPosters =
    typeof window !== 'undefined' &&
    typeof document !== 'undefined' &&
    !/jsdom/i.test(navigator.userAgent || '');
  if (canLoadExternalPosters) {
    const posterLoader = new THREE.TextureLoader();
    posterLoader.load(
      MIRACLE_UTV_POSTER_URL,
      (loadedTex) => {
        if (disposed) {
          loadedTex.dispose();
          return;
        }
        loadedTex.colorSpace = THREE.SRGBColorSpace;
        loadedTex.anisotropy = 8;
        loadedTex.needsUpdate = true;
        trackTex(loadedTex);
        utvBillboardMat.map = loadedTex;
        utvBillboardMat.needsUpdate = true;
      },
      undefined,
      () => {
        // Keep procedural fallback texture on network error
      }
    );
    posterLoader.load(
      MIRACLE_SOUTH_UNIKOM_POSTER_URL,
      (loadedTex) => {
        if (disposed) {
          loadedTex.dispose();
          return;
        }
        loadedTex.wrapS = THREE.ClampToEdgeWrapping;
        loadedTex.wrapT = THREE.ClampToEdgeWrapping;
        loadedTex.colorSpace = THREE.SRGBColorSpace;
        loadedTex.anisotropy = 8;
        loadedTex.needsUpdate = true;
        trackTex(loadedTex);
        southBannerMat.map = loadedTex;
        southBannerMat.needsUpdate = true;
      },
      undefined,
      () => {
        // Keep procedural fallback texture on network error
      }
    );
    posterLoader.load(
      MIRACLE_PIQIE_POSTER_URL,
      (loadedTex) => {
        if (disposed) {
          loadedTex.dispose();
          return;
        }
        loadedTex.wrapS = THREE.ClampToEdgeWrapping;
        loadedTex.wrapT = THREE.ClampToEdgeWrapping;
        loadedTex.colorSpace = THREE.SRGBColorSpace;
        loadedTex.anisotropy = 8;
        loadedTex.needsUpdate = true;
        trackTex(loadedTex);
        piqieMat.map = loadedTex;
        piqieMat.needsUpdate = true;
      },
      undefined,
      () => {
        // Keep procedural fallback texture on network error
      }
    );
    posterLoader.load(
      MIRACLE_UNIKOM_CREST_URL,
      (loadedTex) => {
        if (disposed) {
          loadedTex.dispose();
          return;
        }
        loadedTex.wrapS = THREE.ClampToEdgeWrapping;
        loadedTex.wrapT = THREE.ClampToEdgeWrapping;
        loadedTex.colorSpace = THREE.SRGBColorSpace;
        loadedTex.anisotropy = 8;
        loadedTex.needsUpdate = true;
        trackTex(loadedTex);
        unikomCrestMat.map = loadedTex;
        unikomCrestMat.needsUpdate = true;
      },
      undefined,
      () => {
        // Keep procedural fallback texture on network error
      }
    );
    posterLoader.load(
      MIRACLE_NO_SMOKING_POSTER_URL,
      (loadedTex) => {
        if (disposed) {
          loadedTex.dispose();
          return;
        }
        loadedTex.wrapS = THREE.ClampToEdgeWrapping;
        loadedTex.wrapT = THREE.ClampToEdgeWrapping;
        loadedTex.colorSpace = THREE.SRGBColorSpace;
        loadedTex.anisotropy = 8;
        loadedTex.needsUpdate = true;
        trackTex(loadedTex);
        noSmokingMat.map = loadedTex;
        noSmokingMat.needsUpdate = true;
      },
      undefined,
      () => {
        // Keep procedural fallback texture on network error
      }
    );
    posterLoader.load(
      MIRACLE_BNI_FASCIA_URL,
      (loadedTex) => {
        if (disposed) {
          loadedTex.dispose();
          return;
        }
        loadedTex.wrapS = THREE.ClampToEdgeWrapping;
        loadedTex.wrapT = THREE.ClampToEdgeWrapping;
        loadedTex.colorSpace = THREE.SRGBColorSpace;
        loadedTex.anisotropy = 8;
        loadedTex.needsUpdate = true;
        trackTex(loadedTex);
        bniFasciaMat.map = loadedTex;
        bniFasciaMat.needsUpdate = true;
      },
      undefined,
      () => {
        // Keep procedural fallback texture on network error
      }
    );
    posterLoader.load(
      MIRACLE_BNI_ATM_PYLON_URL,
      (loadedTex) => {
        if (disposed) {
          loadedTex.dispose();
          return;
        }
        loadedTex.wrapS = THREE.ClampToEdgeWrapping;
        loadedTex.wrapT = THREE.ClampToEdgeWrapping;
        loadedTex.colorSpace = THREE.SRGBColorSpace;
        loadedTex.anisotropy = 8;
        loadedTex.needsUpdate = true;
        trackTex(loadedTex);
        bniAtmPylonMat.map = loadedTex;
        bniAtmPylonMat.needsUpdate = true;
      },
      undefined,
      () => {
        // Keep procedural fallback texture on network error
      }
    );
    posterLoader.load(
      MIRACLE_BNI_ATM_FASCIA_URL,
      (loadedTex) => {
        if (disposed) {
          loadedTex.dispose();
          return;
        }
        loadedTex.wrapS = THREE.ClampToEdgeWrapping;
        loadedTex.wrapT = THREE.ClampToEdgeWrapping;
        loadedTex.colorSpace = THREE.SRGBColorSpace;
        loadedTex.anisotropy = 8;
        loadedTex.needsUpdate = true;
        trackTex(loadedTex);
        bniAtmFasciaMat.map = loadedTex;
        bniAtmFasciaMat.needsUpdate = true;
      },
      undefined,
      () => {
        // Keep procedural fallback texture on network error
      }
    );
  }

  // =========================================================================
  // 4. ZONE B — CENTER-LEFT RECESSED BAY (z = -39.6 .. -44.0, x = -58.6, h = 19.2m)
  // =========================================================================
  const midFrontX = -58.6;
  const midWingH = 19.2;
  addBox(
    miracleGroup,
    14.6,
    midWingH,
    4.4,
    midFrontX - 7.3,
    SW_Y + midWingH * 0.5,
    -43.8 + MZ,
    whiteStuccoMat,
    'UnikomMiracleMidLeftBay',
    true
  );
  addBox(miracleGroup, 15.0, 0.42, 4.6, midFrontX - 7.2, SW_Y + midWingH + 0.21, -43.8 + MZ, warmCorniceMat);
  for (const cy of [4.6, 8.2, 11.8, 15.4, 18.75]) {
    addBox(miracleGroup, 0.28, 0.24, 4.5, midFrontX + 0.12, SW_Y + cy, -43.8 + MZ, warmCorniceMat);
  }
  // Ground dark lounge glass (3.7m tall) + Floors 2, 3, 4 horizontal windows + Floor 5 clerestory
  addBox(miracleGroup, 0.18, 3.7, 3.6, midFrontX + 0.08, SW_Y + 1.88, -43.8 + MZ, lobbyDarkGlassMat);
  addMiracleWindowBay(miracleGroup, midFrontX, -43.8 + MZ, 3.8, SW_Y + 4.75, false);
  addMiracleWindowBay(miracleGroup, midFrontX, -43.8 + MZ, 3.8, SW_Y + 8.35, false);
  addMiracleWindowBay(miracleGroup, midFrontX, -43.8 + MZ, 3.8, SW_Y + 11.95, false);
  addMiracleWindowBay(miracleGroup, midFrontX, -43.8 + MZ, 3.8, SW_Y + 15.55, true);

  // Lush potted tropical palms tucked in inner corner beside Zone B
  const palmCluster = new THREE.Group();
  palmCluster.position.set(-57.3, SW_Y, -42.4 + MZ);
  addBox(palmCluster, 0.9, 0.48, 1.5, 0, 0.24, 0, andesiteMat);
  for (let i = 0; i < 6; i += 1) {
    const frond = new THREE.Mesh(
      trackGeo(new THREE.ConeGeometry(0.32, 1.65, 5)),
      i % 2 === 0 ? bonsaiDarkMat : bonsaiLightMat
    );
    frond.position.set((i % 2) * 0.28 - 0.1, 1.25 + (i % 3) * 0.22, (i - 2.5) * 0.22);
    frond.rotation.z = -0.35 - (i % 3) * 0.15;
    palmCluster.add(frond);
  }
  miracleGroup.add(palmCluster);

  // =========================================================================
  // 5. ZONE C — PROJECTING CENTER "The MIRACLE" TOWER & 2-COLUMN PORTICO
  //    (z = -44.0 .. -50.6, front face x = -57.0, height 21.6m + 0.80m crown = 22.40m — exact 59% of 37.8m Smart Building!)
  // =========================================================================
  const towerFrontX = -57.0;
  const towerZ = -49.3 + MZ;
  const towerH = 21.6;
  const towerGroup = new THREE.Group();
  towerGroup.name = 'UnikomMiracleCenterTower';

  // Main projecting tower shaft (rear at -72.4 >= -76.0!)
  addBox(towerGroup, 15.4, towerH, 6.6, towerFrontX - 7.7, SW_Y + towerH * 0.5, towerZ, whiteStuccoMat, undefined, true);
  // 3-tier neoclassical crown entablature & stepped cornice (top 22.40m, aligned with Smart Building's 5th arched window!)
  addBox(towerGroup, 15.7, 0.36, 7.0, towerFrontX - 7.65, SW_Y + towerH - 0.52, towerZ, brightWhiteTrimMat);
  addBox(towerGroup, 16.0, 0.36, 7.3, towerFrontX - 7.6, SW_Y + towerH + 0.18, towerZ, warmCorniceMat);
  addBox(towerGroup, 16.2, 0.42, 7.6, towerFrontX - 7.5, SW_Y + towerH + 0.59, towerZ, brightWhiteTrimMat);
  addBox(towerGroup, 0.16, 1.35, 5.1, towerFrontX + 0.06, SW_Y + 20.1, towerZ, warmCorniceMat);

  // Horizontal rusticated stone bands wrapping all 3 projecting sides of tower
  for (const cy of [5.2, 8.8, 12.4, 16.0, 19.35]) {
    addBox(towerGroup, 2.35, 0.3, 6.86, towerFrontX - 1.0, SW_Y + cy, towerZ, warmCorniceMat);
  }
  // Corner white pilasters flanking the center tower
  for (const cz of [towerZ - 3.12, towerZ + 3.12]) {
    addBox(towerGroup, 0.34, towerH - 0.8, 0.5, towerFrontX + 0.14, SW_Y + (towerH - 0.8) * 0.5, cz, brightWhiteTrimMat);
  }

  // Signature Center Continuous Dark-Glass Vertical Spine (y = 5.2 .. 19.3)
  addBox(towerGroup, 0.22, 14.1, 1.82, towerFrontX + 0.08, SW_Y + 12.25, towerZ, windowGlassMat);
  for (const sy of [7.0, 8.8, 10.6, 12.4, 14.2, 16.0, 17.8]) {
    addBox(towerGroup, 0.26, 0.08, 1.88, towerFrontX + 0.1, SW_Y + sy, towerZ, darkMetalMat);
  }
  for (const sz of [towerZ - 0.92, towerZ + 0.92]) {
    addBox(towerGroup, 0.26, 14.2, 0.09, towerFrontX + 0.1, SW_Y + 12.25, sz, darkMetalMat);
  }

  // Segmented Floor-by-Floor Flanking Frosted Glass-Block Shafts
  const gbBands: Array<[number, number]> = [
    [5.48, 2.98],
    [9.08, 2.98],
    [12.68, 2.98],
    [16.28, 2.74],
  ];
  for (const gbz of [towerZ - 1.9, towerZ + 1.9]) {
    for (const [yBot, segH] of gbBands) {
      addBox(
        towerGroup,
        0.16,
        segH,
        0.7,
        towerFrontX + 0.08,
        SW_Y + yBot + segH * 0.5,
        gbz,
        glassBlockMat
      );
      addBox(
        towerGroup,
        0.2,
        0.08,
        0.8,
        towerFrontX + 0.1,
        SW_Y + yBot + segH + 0.035,
        gbz,
        brightWhiteTrimMat
      );
    }
  }

  // Ground-Floor 2-Column Classical Entrance Portico (x = -57.0 .. -52.4, z = -45.7 .. -52.9)
  addBox(towerGroup, 4.6, 0.64, 7.2, towerFrontX + 2.3, SW_Y + 4.82, towerZ, brightWhiteTrimMat, undefined, true);
  addBox(towerGroup, 4.82, 0.2, 7.42, towerFrontX + 2.35, SW_Y + 5.2, towerZ, warmCorniceMat);
  // Warm recessed soffit ceiling glow under portico (clear headroom 4.48m!)
  addBox(towerGroup, 2.7, 0.06, 5.4, towerFrontX + 2.1, SW_Y + 4.48, towerZ, warmLobbyGlowMat);

  // 2 Stout Classical Round White Columns with square pedestals & molded capitals (x = -53.2, h = 3.92m!)
  for (const cz of [towerZ - 2.75, towerZ + 2.75]) {
    addBox(towerGroup, 0.86, 0.44, 0.86, towerFrontX + 3.8, SW_Y + 0.22, cz, warmCorniceMat, undefined, true);
    const col = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.32, 0.36, 3.92, 16)),
      brightWhiteTrimMat
    );
    col.position.set(towerFrontX + 3.8, SW_Y + 2.4, cz);
    col.castShadow = true;
    towerGroup.add(col);
    addBox(towerGroup, 0.84, 0.26, 0.84, towerFrontX + 3.8, SW_Y + 4.42, cz, warmCorniceMat);
  }
  // Recessed deep glass lobby entrance + entry steps
  addBox(towerGroup, 0.22, 4.35, 5.4, towerFrontX + 0.08, SW_Y + 2.2, towerZ, lobbyDarkGlassMat);
  addBox(towerGroup, 0.14, 3.2, 0.08, towerFrontX + 0.18, SW_Y + 1.65, towerZ, silverAluMat);
  addBox(towerGroup, 0.9, 0.16, 5.0, towerFrontX + 0.45, SW_Y + 0.08, towerZ, warmCorniceMat);

  // True 3D Extruded Royal-Blue "UNIK[Crest]M" Roof-of-Portico Letters (y = 5.32m, 1.32m tall!)
  const unikomSignGroup = new THREE.Group();
  unikomSignGroup.name = 'UnikomMiraclePortico3DSign';
  const porticoLetterSpecs: Array<{ ch: string; z: number; w: number }> = [
    { ch: 'U', z: towerZ + 2.78, w: 0.9 },
    { ch: 'N', z: towerZ + 1.68, w: 0.9 },
    { ch: 'I', z: towerZ + 0.84, w: 0.52 },
    { ch: 'K', z: towerZ - 0.02, w: 0.9 },
    { ch: 'M', z: towerZ - 2.52, w: 1.06 },
  ];
  for (const pl of porticoLetterSpecs) {
    const geo = trackGeo(
      new THREE.ExtrudeGeometry(createBlockLetterShape(pl.ch, pl.w, 1.32), {
        depth: 0.22,
        bevelEnabled: true,
        bevelThickness: 0.026,
        bevelSize: 0.022,
        bevelSegments: 2,
      })
    );
    geo.translate(0, 0, -0.11);
    const lMesh = new THREE.Mesh(geo, unikomBlueMat);
    lMesh.position.set(towerFrontX + 4.35, SW_Y + 5.32, pl.z);
    lMesh.rotation.y = Math.PI / 2;
    lMesh.castShadow = true;
    unikomSignGroup.add(lMesh);
  }
  // True 3D Extruded Pentagonal UNIKOM Shield Crest replacing 'O' (1.36m x 1.36m matching Image 1!)
  const crestGroup = new THREE.Group();
  crestGroup.name = 'UnikomMiraclePorticoLogoCrest';
  crestGroup.position.set(towerFrontX + 4.35, SW_Y + 5.98, towerZ - 1.2);
  const shieldShape = new THREE.Shape();
  shieldShape.moveTo(0, 0.62);
  shieldShape.lineTo(0.61, 0.17);
  shieldShape.lineTo(0.38, -0.53);
  shieldShape.lineTo(-0.38, -0.53);
  shieldShape.lineTo(-0.61, 0.17);
  shieldShape.closePath();
  const shieldGeo = trackGeo(
    new THREE.ExtrudeGeometry(shieldShape, {
      depth: 0.18,
      bevelEnabled: true,
      bevelThickness: 0.02,
      bevelSize: 0.015,
      bevelSegments: 2,
    })
  );
  shieldGeo.translate(0, 0, -0.09);
  const shieldBody = new THREE.Mesh(shieldGeo, utvGoldMat);
  shieldBody.rotation.y = Math.PI / 2;
  shieldBody.castShadow = true;
  const crestFrontFace = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(1.36, 1.36)),
    unikomCrestMat
  );
  crestFrontFace.position.set(0.118, 0, 0);
  crestFrontFace.rotation.y = Math.PI / 2;
  const crestBackFace = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(1.36, 1.36)),
    unikomCrestMat
  );
  crestBackFace.position.set(-0.118, 0, 0);
  crestBackFace.rotation.y = -Math.PI / 2;
  crestGroup.add(shieldBody, crestFrontFace, crestBackFace);
  unikomSignGroup.add(crestGroup);
  towerGroup.add(unikomSignGroup);

  // Subtle decorative botanical greenery peeking over portico roof corner
  const porticoLeafGeo = trackGeo(createCrossedBotanicalCardGeometry(0.62));
  for (let i = 0; i < 4; i += 1) {
    const leaf = new THREE.Mesh(
      porticoLeafGeo,
      i % 2 === 0 ? bonsaiDarkMat : bonsaiLightMat
    );
    leaf.position.set(towerFrontX + 2.8 + i * 0.28, SW_Y + 5.48 + (i % 2) * 0.14, towerZ + 2.85);
    leaf.rotation.y = i * 0.9;
    towerGroup.add(leaf);
  }
  miracleGroup.add(towerGroup);

  // =========================================================================
  // 6. ZONE D — CENTER-RIGHT "NO SMOKING" BAY (already uses +MZ -> world z = -49.80 .. -56.00)
  //    + FAR-RIGHT VERTICAL WING (shifted +0.8m -> world z = -56.00 .. -61.30, 0.00m flush seam!)
  // =========================================================================
  const centerRightBayGroup = new THREE.Group();
  centerRightBayGroup.name = 'UnikomMiracleCenterRightBay';

  // 6A. Center-Right Recessed Bay (already shifted via +MZ to world z = -49.80 .. -56.00, front face x = -58.6, h = 19.2m)
  addBox(
    centerRightBayGroup,
    14.6,
    midWingH,
    6.2,
    midFrontX - 7.3,
    SW_Y + midWingH * 0.5,
    -55.7 + MZ,
    whiteStuccoMat,
    'UnikomMiracleMainBody',
    true
  );
  addBox(centerRightBayGroup, 15.0, 0.42, 6.4, midFrontX - 7.2, SW_Y + midWingH + 0.21, -55.7 + MZ, warmCorniceMat);
  for (const cy of [4.6, 8.2, 11.8, 15.4, 18.75]) {
    addBox(centerRightBayGroup, 0.28, 0.24, 6.3, midFrontX + 0.12, SW_Y + cy, -55.7 + MZ, warmCorniceMat);
  }
  // Floors 2, 3, 4 horizontal windows + Floor 5 clerestory
  addMiracleWindowBay(centerRightBayGroup, midFrontX, -55.7 + MZ, 5.1, SW_Y + 4.75, false);
  addMiracleWindowBay(centerRightBayGroup, midFrontX, -55.7 + MZ, 5.1, SW_Y + 8.35, false);
  addMiracleWindowBay(centerRightBayGroup, midFrontX, -55.7 + MZ, 5.1, SW_Y + 11.95, false);
  addMiracleWindowBay(centerRightBayGroup, midFrontX, -55.7 + MZ, 5.1, SW_Y + 15.55, true);

  // Ground floor recessed dark lounge glass (3.55m tall!), low iron railing & 2.40m service door
  addBox(centerRightBayGroup, 0.2, 3.55, 4.1, midFrontX + 0.08, SW_Y + 1.85, -55.0 + MZ, lobbyDarkGlassMat);
  addBox(centerRightBayGroup, 0.16, 2.5, 1.08, midFrontX + 0.1, SW_Y + 1.28, -57.95 + MZ, brightWhiteTrimMat);
  addBox(centerRightBayGroup, 0.18, 2.4, 0.98, midFrontX + 0.12, SW_Y + 1.26, -57.95 + MZ, bronzeCladMat);
  // Low dark-iron balcony/window railing in front of ground lounge glass (h = 0.86m)
  addBox(centerRightBayGroup, 0.06, 0.06, 4.3, midFrontX + 0.44, SW_Y + 0.86, -55.0 + MZ, darkMetalMat);
  for (let rz = -57.05 + MZ; rz <= -52.95 + MZ; rz += 0.34) {
    addBox(centerRightBayGroup, 0.03, 0.82, 0.03, midFrontX + 0.44, SW_Y + 0.43, rz, darkMetalMat);
  }
  // Exact real-life "UNIKOM UNGGUL / BEBAS ASAP ROKOK / NO SMOKING AREA !!!" banner at y = 4.06m (4.57:1 exact aspect)!
  addBox(centerRightBayGroup, 0.08, 1.24, 5.44, midFrontX + 0.28, SW_Y + 4.06, -55.7 + MZ, brightWhiteTrimMat);
  const noSmokeFace = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(5.36, 1.17)),
    noSmokingMat
  );
  noSmokeFace.name = 'UnikomMiracleNoSmokingPoster';
  noSmokeFace.position.set(midFrontX + 0.34, SW_Y + 4.06, -55.7 + MZ);
  noSmokeFace.rotation.y = Math.PI / 2;
  centerRightBayGroup.add(noSmokeFace);
  // Black exterior bundled conduit running along transom above No Smoking banner & down right corner
  addBox(centerRightBayGroup, 0.07, 0.07, 6.2, midFrontX + 0.24, SW_Y + 4.72, -55.7 + MZ, darkMetalMat);
  addBox(centerRightBayGroup, 0.07, 4.66, 0.07, midFrontX + 0.24, SW_Y + 2.36, -58.75 + MZ, darkMetalMat);
  miracleGroup.add(centerRightBayGroup);

  const rightBayGroup = new THREE.Group();
  rightBayGroup.name = 'UnikomMiracleRightWings';

  // 6B. Far-Right Vertical-Window Connector Wing (z = -56.8 .. -62.1, front x = -58.8, h = 16.6m + 0.32m cornice = 16.92m)
  //     Left half (-56.8..-59.9) houses the 4 vertical windows right above widened Ramp #1 & Silver Iron Gate;
  //     Right half (-59.9..-62.1) matches Image 4's ribbed white stucco bay directly meeting PIQIE!
  const farFrontX = -60.2; // Recessed 1.6m inward behind NO SMOKING bay (midFrontX = -58.6), flush in depth with PIQIE (-60.26) — exact Image 1!
  const farH = 16.6;
  const farUpperH = farH - 1.15;
  addBox(
    rightBayGroup,
    14.2,
    farUpperH,
    5.3,
    farFrontX - 7.1,
    SW_Y + 1.15 + farUpperH * 0.5,
    -59.45,
    whiteStuccoMat,
    'UnikomMiracleFarRightVerticalWing',
    true
  );
  // Crisp white structural side piers flanking the full-width Ramp #1 basement iron gate opening (-56.92 .. -61.98)
  addBox(rightBayGroup, 1.2, 3.05, 0.24, farFrontX - 0.6, SW_Y - 0.35, -56.92, whiteStuccoMat, undefined, true);
  addBox(rightBayGroup, 1.2, 3.05, 0.24, farFrontX - 0.6, SW_Y - 0.35, -61.98, whiteStuccoMat, undefined, true);
  addBox(rightBayGroup, 14.6, 0.32, 5.5, farFrontX - 7.0, SW_Y + farH + 0.16, -59.45, warmCorniceMat);
  for (const cy of [1.25, 4.65, 8.1, 11.55, 15.0]) {
    addBox(rightBayGroup, 0.22, 0.2, 5.4, farFrontX + 0.09, SW_Y + cy, -59.45, warmCorniceMat);
  }
  // Photo 2 & 3 exact cadence: 4 stacked tall vertical dark-tinted windows with crisp 2x2 aluminum mullions centered over Ramp #1 (-58.35)
  for (const wy of [2.95, 6.4, 9.85, 13.3]) {
    addBox(rightBayGroup, 0.14, 2.98, 1.62, farFrontX + 0.06, SW_Y + wy, -58.35, brightWhiteTrimMat);
    addBox(rightBayGroup, 0.16, 2.84, 1.44, farFrontX + 0.1, SW_Y + wy, -58.35, windowGlassMat);
    addBox(rightBayGroup, 0.18, 0.06, 1.46, farFrontX + 0.12, SW_Y + wy, -58.35, darkMetalMat);
    addBox(rightBayGroup, 0.18, 2.86, 0.06, farFrontX + 0.12, SW_Y + wy, -58.35, darkMetalMat);
  }
  // Vertical panel trim grooves along right white stucco wall bay beside PIQIE (Image 4!)
  for (const pz of [-59.95, -61.0, -61.98]) {
    addBox(rightBayGroup, 0.14, farUpperH - 0.4, 0.16, farFrontX + 0.05, SW_Y + 1.15 + farUpperH * 0.5, pz, brightWhiteTrimMat);
  }
  // Photo 2 North return wall (z = -62.12) facing the open alley above PIQIE (strictly below 16.6m parapet!)
  for (const sy of [7.35, 10.9, 14.2]) {
    for (const sx of [farFrontX - 3.3, farFrontX - 7.8]) {
      addBox(rightBayGroup, 2.4, 1.85, 0.14, sx, SW_Y + sy, -62.14, brightWhiteTrimMat);
      addBox(rightBayGroup, 2.24, 1.72, 0.16, sx, SW_Y + sy, -62.16, windowGlassMat);
      addBox(rightBayGroup, 0.06, 1.72, 0.18, sx, SW_Y + sy, -62.17, darkMetalMat);
    }
  }
  for (const by of [6.25, 9.8]) {
    addBox(rightBayGroup, 9.2, 0.1, 0.58, farFrontX - 5.4, SW_Y + by, -62.39, darkMetalMat);
    addBox(rightBayGroup, 9.2, 0.045, 0.045, farFrontX - 5.4, SW_Y + by + 0.88, -62.66, darkMetalMat);
    addBox(rightBayGroup, 9.2, 0.035, 0.035, farFrontX - 5.4, SW_Y + by + 0.46, -62.66, darkMetalMat);
    for (let rx = farFrontX - 1.1; rx >= farFrontX - 9.8; rx -= 1.05) {
      addBox(rightBayGroup, 0.035, 0.88, 0.035, rx, SW_Y + by + 0.44, -62.66, darkMetalMat);
    }
    for (const ax of [farFrontX - 2.3, farFrontX - 5.2, farFrontX - 8.1]) {
      addBox(rightBayGroup, 0.72, 0.52, 0.32, ax, SW_Y + by + 0.32, -62.3, acUnitMat, undefined, true);
    }
  }
  rightBayGroup.position.z = 0.8;
  miracleGroup.add(rightBayGroup);

  // =========================================================================
  // 7. ORGANIC CLOUD BONSAI, 12.2m FLAGPOLE, BASEMENT RAMP,
  //    SLIM "UNIKOM IN >>>" TOTEM & "PIQIE" PILLAR (1:1 scale!)
  // =========================================================================
  const landscapeGroup = new THREE.Group();
  landscapeGroup.name = 'UnikomMiracleLandscapingAndRamp';

  // 7A. Rounded-Corner Stone Garden Bed, Lush Cloud Bonsai, Red-Variegated Shrubs, Left Palm Tree,
  //     Green Wrought-Iron Fence & Front-Curb Stainless Flagpole with Waving Merah Putih Flag (Image 1!)
  const gardenCenterZ = towerZ;
  const gardenHalfZ = 3.15;
  const gardenBackX = -52.2;
  const gardenFrontX = -49.45;
  const gardenRadius = 0.68;

  // Rounded-corner dark stacked-andesite masonry planter wall + pale stone coping rim + grass turf
  const gardenShape = new THREE.Shape();
  const gw = gardenFrontX - gardenBackX;
  gardenShape.moveTo(0, -gardenHalfZ);
  gardenShape.lineTo(gw - gardenRadius, -gardenHalfZ);
  gardenShape.quadraticCurveTo(gw, -gardenHalfZ, gw, -gardenHalfZ + gardenRadius);
  gardenShape.lineTo(gw, gardenHalfZ - gardenRadius);
  gardenShape.quadraticCurveTo(gw, gardenHalfZ, gw - gardenRadius, gardenHalfZ);
  gardenShape.lineTo(0, gardenHalfZ);
  gardenShape.closePath();

  const gardenBaseGeo = trackGeo(new THREE.ExtrudeGeometry(gardenShape, { depth: 0.28, bevelEnabled: false }));
  gardenBaseGeo.rotateX(Math.PI / 2);
  const gardenBase = new THREE.Mesh(gardenBaseGeo, andesiteMat);
  gardenBase.position.set(gardenBackX, SW_Y + 0.28, gardenCenterZ);
  gardenBase.receiveShadow = true;
  gardenBase.castShadow = true;
  landscapeGroup.add(gardenBase);

  const copingGeo = trackGeo(new THREE.ExtrudeGeometry(gardenShape, { depth: 0.06, bevelEnabled: false }));
  copingGeo.rotateX(Math.PI / 2);
  const gardenCoping = new THREE.Mesh(copingGeo, warmCorniceMat);
  gardenCoping.position.set(gardenBackX, SW_Y + 0.34, gardenCenterZ);
  gardenCoping.scale.set(1.03, 1, 1.02);
  gardenCoping.receiveShadow = true;
  landscapeGroup.add(gardenCoping);

  const turfGeo = trackGeo(new THREE.ExtrudeGeometry(gardenShape, { depth: 0.08, bevelEnabled: false }));
  turfGeo.rotateX(Math.PI / 2);
  const gardenTurf = new THREE.Mesh(turfGeo, grassMat);
  gardenTurf.position.set(gardenBackX + 0.08, SW_Y + 0.37, gardenCenterZ);
  gardenTurf.scale.set(0.92, 1, 0.94);
  gardenTurf.receiveShadow = true;
  landscapeGroup.add(gardenTurf);

  // Dark-green wrought-iron perimeter fence tracing South, East rounded corners & North edges (h = 0.54m)
  const fencePts: THREE.Vector3[] = [];
  const fBack = gardenBackX + 0.05;
  const fFront = gardenFrontX - 0.08;
  const fHz = gardenHalfZ - 0.1;
  fencePts.push(new THREE.Vector3(fBack, SW_Y + 0.34, gardenCenterZ - fHz));
  fencePts.push(new THREE.Vector3(fFront - gardenRadius, SW_Y + 0.34, gardenCenterZ - fHz));
  for (let s = 1; s <= 4; s += 1) {
    const a = -Math.PI / 2 + (s / 4) * (Math.PI / 2);
    fencePts.push(
      new THREE.Vector3(
        fFront - gardenRadius + Math.cos(a) * gardenRadius,
        SW_Y + 0.34,
        gardenCenterZ - fHz + gardenRadius + Math.sin(a) * gardenRadius
      )
    );
  }
  for (let s = 0; s <= 4; s += 1) {
    const a = (s / 4) * (Math.PI / 2);
    fencePts.push(
      new THREE.Vector3(
        fFront - gardenRadius + Math.cos(a) * gardenRadius,
        SW_Y + 0.34,
        gardenCenterZ + fHz - gardenRadius + Math.sin(a) * gardenRadius
      )
    );
  }
  fencePts.push(new THREE.Vector3(fBack, SW_Y + 0.34, gardenCenterZ + fHz));

  const fencePath = new THREE.CatmullRomCurve3(fencePts, false, 'centripetal', 0.25);
  const fenceSamples = fencePath.getSpacedPoints(46);
  for (let i = 0; i < fenceSamples.length; i += 1) {
    const pt = fenceSamples[i];
    const post = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.014, 0.014, 0.54, 6)),
      darkGreenFenceMat
    );
    post.position.set(pt.x, SW_Y + 0.61, pt.z);
    landscapeGroup.add(post);
    if (i < fenceSamples.length - 1) {
      const next = fenceSamples[i + 1];
      for (const railOff of [0.24, 0.52]) {
        connectSegment(
          landscapeGroup,
          new THREE.Vector3(pt.x, SW_Y + 0.34 + railOff, pt.z),
          new THREE.Vector3(next.x, SW_Y + 0.34 + railOff, next.z),
          0.014,
          0.014,
          darkGreenFenceMat,
          5
        );
      }
    }
  }

  // Lush tall central cloud bonsai + variegated pink/red Aglaonema & green tropical foreground shrubs (Image 1!)
  addTieredBonsai(landscapeGroup, -50.8, SW_Y + 0.34, gardenCenterZ + 0.08, 1.04);
  addTieredBonsai(landscapeGroup, -50.65, SW_Y + 0.34, gardenCenterZ - 1.1, 0.58);
  const shrubBladeGeo = trackGeo(new THREE.PlaneGeometry(0.14, 0.44));
  const shrubRng = createRng(5192);
  for (const [sx, sz, isRed] of [
    [-51.1, gardenCenterZ + 1.85, true],
    [-50.7, gardenCenterZ + 2.2, true],
    [-50.25, gardenCenterZ + 1.6, false],
    [-50.15, gardenCenterZ + 2.35, false],
    [-51.0, gardenCenterZ - 1.7, true],
    [-50.5, gardenCenterZ - 2.1, true],
    [-50.0, gardenCenterZ - 2.35, false],
    [-50.05, gardenCenterZ + 0.3, false],
  ] as const) {
    const clump = new THREE.Group();
    clump.position.set(sx, SW_Y + 0.36, sz);
    for (let b = 0; b < 11; b += 1) {
      const mat = isRed
        ? b % 3 === 0
          ? aglaonemaRedMat
          : b % 2 === 0
            ? rhoeoPurpleMat
            : foliageMidMat
        : b % 2 === 0
          ? bonsaiDarkMat
          : foliageMidMat;
      const leaf = new THREE.Mesh(shrubBladeGeo, mat);
      const ang = (b * Math.PI * 2) / 11 + shrubRng() * 0.35;
      const dist = 0.08 + shrubRng() * 0.24;
      leaf.position.set(Math.cos(ang) * dist, 0.18 + shrubRng() * 0.14, Math.sin(ang) * dist);
      leaf.rotation.set(0.5 + shrubRng() * 0.35, ang, 0);
      clump.add(leaf);
    }
    landscapeGroup.add(clump);
  }

  // Tall Slender Ornamental Palm Tree at South-West corner of garden beside left portico column (Image 1!)
  const palmTree = new THREE.Group();
  palmTree.position.set(-51.95, SW_Y + 0.34, gardenCenterZ + 3.05);
  connectSegment(palmTree, new THREE.Vector3(0, 0, 0), new THREE.Vector3(0.08, 2.2, -0.04), 0.085, 0.115, trunkMat, 8, true);
  connectSegment(palmTree, new THREE.Vector3(0.08, 2.2, -0.04), new THREE.Vector3(0.14, 4.1, -0.08), 0.062, 0.085, trunkMat, 8, true);
  connectSegment(palmTree, new THREE.Vector3(0.14, 4.1, -0.08), new THREE.Vector3(0.16, 4.65, -0.1), 0.055, 0.065, foliageMidMat, 8);
  const palmFrondCardGeo = trackGeo(new THREE.PlaneGeometry(0.74, 1.88));
  for (let f = 0; f < 9; f += 1) {
    const fAng = (f * Math.PI * 2) / 9;
    const frond = new THREE.Mesh(palmFrondCardGeo, miraclePalmFrondMat);
    frond.position.set(0.16 + Math.cos(fAng) * 0.72, 4.62 + (f % 3) * 0.14, -0.1 + Math.sin(fAng) * 0.72);
    frond.rotation.set(Math.sin(fAng) * 0.85, -fAng, -Math.cos(fAng) * 0.85);
    palmTree.add(frond);
  }
  landscapeGroup.add(palmTree);

  // Orange + Blue campus waste bins beside left palm tree (Image 1!)
  addBox(landscapeGroup, 0.36, 0.56, 0.36, -53.0, SW_Y + 0.28, gardenCenterZ + 3.5, coneOrangeMat, undefined, true);
  addBox(landscapeGroup, 0.36, 0.56, 0.36, -53.0, SW_Y + 0.28, gardenCenterZ + 3.05, unikomBlueMat, undefined, true);

  // Front-Curb Stainless Steel Flagpole centered plumb in front of portico/bonsai planter (exact Photo!)
  const poleX = -49.55;
  const poleZ = gardenCenterZ;
  const flagPole = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.032, 0.05, 11.2, 10)),
    silverAluMat
  );
  flagPole.name = 'UnikomMiracleFlagPole';
  flagPole.position.set(poleX, SW_Y + 5.6, poleZ);
  flagPole.castShadow = true;
  landscapeGroup.add(flagPole);
  // Stainless steel twin support collar posts at base of flagpole
  for (const dz of [-0.08, 0.08]) {
    const collarPost = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.024, 0.026, 1.18, 8)),
      silverAluMat
    );
    collarPost.position.set(poleX, SW_Y + 0.59, poleZ + dz);
    landscapeGroup.add(collarPost);
  }
  const poleFinial = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.06, 10, 8)), silverAluMat);
  poleFinial.position.set(poleX, SW_Y + 11.22, poleZ);
  landscapeGroup.add(poleFinial);

  // Real-time animated undulating Merah Putih cloth flag billowing in the wind (update(timeSec))
  const flagGroup = new THREE.Group();
  flagGroup.name = 'UnikomMiracleMerahPutihFlag';
  const flagSegU = 14;
  const flagSegV = 4;
  const flagLen = 1.56;
  const flagTopY = SW_Y + 11.12;
  const flagMidY = SW_Y + 10.6;
  const flagBotY = SW_Y + 10.08;
  // Wind blows broadside along the facade (+Z/-X) matching the photo so Merah Putih silhouette reads cleanly from Jl. Dipati Ukur
  const windAngle = Math.atan2(0.88, -0.47);
  const windDirX = Math.cos(windAngle);
  const windDirZ = Math.sin(windAngle);
  const windPerpX = -windDirZ;
  const windPerpZ = windDirX;

  const createFlagStripe = (name: string, mat: THREE.Material) => {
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
    flagGroup.add(mesh);
    return { geo, posAttr };
  };

  const redStripe = createFlagStripe('MiracleFlagRedStripe', redFlagMat);
  const whiteStripe = createFlagStripe('MiracleFlagWhiteStripe', flagWhiteMat);

  const updateFlagWave = (timeSec: number) => {
    const updateStripe = (
      stripe: { geo: THREE.BufferGeometry; posAttr: THREE.BufferAttribute },
      yStart: number,
      yEnd: number,
      vOffsetRatio: number
    ) => {
      const arr = stripe.posAttr.array as Float32Array;
      let ptr = 0;
      for (let iu = 0; iu <= flagSegU; iu += 1) {
        const u = iu / flagSegU;
        const env = Math.pow(u, 1.15);
        const radial = u * flagLen * (1 - 0.055 * env);
        for (let iv = 0; iv <= flagSegV; iv += 1) {
          const vLocal = iv / flagSegV;
          const vTotal = vOffsetRatio + vLocal * 0.5;
          const yBase = yStart + (yEnd - yStart) * vLocal;
          const primaryWave = Math.sin(u * 6.4 - timeSec * 4.8 + vTotal * 0.85) * 0.145;
          const flutter = Math.sin(u * 12.0 - timeSec * 8.2 - vTotal * 1.2) * 0.055 * u;
          const gustSway = Math.sin(timeSec * 1.45 + u * 1.5) * 0.11;
          const lateral = (primaryWave + flutter + gustSway) * env;
          const vertWave =
            -u * u * 0.05 +
            Math.sin(u * 7.2 - timeSec * 5.2 + vTotal * 0.6) * 0.048 * env +
            Math.sin(timeSec * 2.2) * 0.025 * u;

          arr[ptr] = poleX + windDirX * radial + windPerpX * lateral;
          arr[ptr + 1] = yBase + vertWave;
          arr[ptr + 2] = poleZ + windDirZ * radial + windPerpZ * lateral;
          ptr += 3;
        }
      }
      stripe.posAttr.needsUpdate = true;
      stripe.geo.computeVertexNormals();
    };

    updateStripe(redStripe, flagTopY, flagMidY, 0);
    updateStripe(whiteStripe, flagMidY, flagBotY, 0.5);
  };

  updateFlagWave(0);
  landscapeGroup.add(flagGroup);

  // Slim white stainless-steel pedestrian chain bollards lining plaza edge (h = 0.72m)
  for (const bz of [-52.8 + MZ, -54.2 + MZ, -55.6 + MZ, -56.4 + MZ]) {
    const post = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.03, 0.034, 0.72, 8)),
      silverAluMat
    );
    post.position.set(-47.9, SW_Y + 0.36, bz);
    landscapeGroup.add(post);
  }
  connectSegment(
    landscapeGroup,
    new THREE.Vector3(-47.9, SW_Y + 0.62, -52.8 + MZ),
    new THREE.Vector3(-47.9, SW_Y + 0.62, -56.4 + MZ),
    0.011,
    0.011,
    silverAluMat,
    6
  );

  // 7B. Compact Realistic Curved-Top Blue-and-White "UNIKOM IN <<<" Totem Pylon (0.68m x 2.16m!)
  //     Aligned coaxially with the start tangent of planterCurve (P0: -48.45,-59.75 -> P1: -53.6,-61.18)
  //     so its pedestal & sign sit flush and parallel ("sejajar") with the divider wall while "<<<" points inward down the ramp.
  const planterTanX = -53.6 - -48.45;
  const planterTanZ = -61.18 - -59.75;
  const planterTanLen = Math.hypot(planterTanX, planterTanZ);
  const planterDirX = planterTanX / planterTanLen;
  const planterDirZ = planterTanZ / planterTanLen;
  const totemGroup = new THREE.Group();
  totemGroup.name = 'UnikomMiracleInTotem';
  totemGroup.position.set(-48.45 - 0.38 * planterDirX, SW_Y, -59.75 - 0.38 * planterDirZ);
  totemGroup.rotation.y = Math.atan2(planterDirX, planterDirZ);
  addBox(totemGroup, 0.5, 0.44, 0.74, 0, 0.22, 0, pouredConcreteWallMat, undefined, true);
  addBox(totemGroup, 0.56, 0.08, 0.8, 0, 0.46, 0, warmCorniceMat);
  const totemShape = new THREE.Shape();
  totemShape.moveTo(-0.32, 0);
  totemShape.lineTo(0.32, 0);
  totemShape.lineTo(0.32, 1.62);
  totemShape.quadraticCurveTo(0.1, 1.84, -0.32, 1.68);
  totemShape.closePath();
  const totemBodyGeo = trackGeo(
    new THREE.ExtrudeGeometry(totemShape, {
      depth: 0.3,
      bevelEnabled: true,
      bevelThickness: 0.022,
      bevelSize: 0.02,
      bevelSegments: 2,
    })
  );
  totemBodyGeo.translate(0, 0, -0.15);
  const totemBody = new THREE.Mesh(totemBodyGeo, unikomBlueMat);
  totemBody.position.set(0, 0.48, 0);
  totemBody.rotation.y = Math.PI / 2;
  totemBody.castShadow = true;
  totemGroup.add(totemBody);

  const totemFace = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(0.58, 1.56)),
    inTotemMat
  );
  totemFace.position.set(0.18, 1.3, 0);
  totemFace.rotation.y = Math.PI / 2;
  const totemBackFace = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(0.58, 1.56)),
    inTotemMat
  );
  totemBackFace.position.set(-0.18, 1.3, 0);
  totemBackFace.rotation.y = -Math.PI / 2;
  totemGroup.add(totemFace, totemBackFace);
  landscapeGroup.add(totemGroup);

  // 7C. 1:1 REAL-LIFE DUAL DESCENDING BASEMENT JUNCTION (Photos 1, 2, 3 & Street View):
  //     Left (z = -58.55): Glossy emerald-green ceramic-tiled low parapet wall + stone step pad
  //     Ramp #1 (z = -58.82..-61.75): Weathered concrete ramp descending -1.75m to tall silver wrought-iron double gate + visible checkered landing & basement stairs!
  //     Divider (z = -61.64..-62.28): Curved dark-andesite stacked-stone planter wall with purple/green Rhoeo plants + lush leafy tropical tree
  //     Ramp #2 (z = -62.25..-64.55): Grooved concrete ramp descending -2.25m under flush PIQIE banner into dark shaded basement tunnel + open sky alley!

  // 7C-1. Dark-Andesite Wall with Crisp Glossy Emerald-Green Ceramic Top Coping (South edge of Ramp #1, z = -55.85)
  const greenTileWallGroup = new THREE.Group();
  greenTileWallGroup.name = 'UnikomMiracleGreenTileWall';
  const greenWallZ = -55.85;
  // Dark stacked-andesite main parapet body + crisp 0.16m glossy green ceramic top cap (no thick green block!)
  const andesiteParapetBody = addBox(
    greenTileWallGroup,
    7.45,
    0.66,
    0.52,
    -54.82,
    SW_Y + 0.42,
    greenWallZ,
    andesiteMat,
    undefined,
    true
  );
  andesiteParapetBody.rotation.z = -0.045;
  const greenParapetTop = addBox(
    greenTileWallGroup,
    7.52,
    0.16,
    0.56,
    -54.82,
    SW_Y + 0.82,
    greenWallZ,
    greenTileMat,
    undefined,
    true
  );
  greenParapetTop.rotation.z = -0.045;
  // Crisp green-tiled street end cap + dark-andesite lower plinth extending down into Ramp #1 pit
  addBox(greenTileWallGroup, 0.56, 0.22, 0.56, -51.12, SW_Y + 0.58, greenWallZ, greenTileMat, undefined, true);
  addBox(greenTileWallGroup, 7.65, 1.95, 0.54, -54.85, SW_Y - 0.85, greenWallZ, andesiteMat, undefined, true);
  // Compact flush dark-stone plinth pad cleanly aligned at the East foot of the green parapet (never blocking Ramp #1!)
  addBox(greenTileWallGroup, 0.84, 0.12, 0.56, -50.6, SW_Y + 0.02, greenWallZ, andesiteMat, undefined, true);
  // Subtle round white column base perched atop West end of green-tiled wall
  const greenWallCol = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.18, 0.2, 4.1, 14)),
    whiteStuccoMat
  );
  greenWallCol.position.set(-58.38, SW_Y + 3.05, -55.92);
  greenTileWallGroup.add(greenWallCol);
  landscapeGroup.add(greenTileWallGroup);

  // 7C-2. Ramp #1 — Full-Width Miracle Gated Concrete Basement Driveway + Silver Wrought-Iron Double Gate + Basement Stairs
  const gateCenterZ = -59.45; // Full 4.84m opening spanning -57.03 .. -61.87 (zero solid wall on right!)
  const ironGateGroup = new THREE.Group();
  ironGateGroup.name = 'UnikomMiracleBasementIronGate';
  const gateX = -60.15;
  const gateBotY = SW_Y - 1.75;
  const gateTopY = SW_Y + 0.75;
  const gateMidY = (gateBotY + gateTopY) * 0.5;
  const gateH = gateTopY - gateBotY;
  const gateW = 4.84;

  // Perimeter frame, center double-leaf meeting stiles, and horizontal rails
  addBox(ironGateGroup, 0.055, gateH, 0.06, gateX, gateMidY, gateCenterZ - gateW * 0.5, wroughtIronGateMat);
  addBox(ironGateGroup, 0.055, gateH, 0.06, gateX, gateMidY, gateCenterZ + gateW * 0.5, wroughtIronGateMat);
  addBox(ironGateGroup, 0.055, gateH, 0.045, gateX, gateMidY, gateCenterZ - 0.03, wroughtIronGateMat);
  addBox(ironGateGroup, 0.055, gateH, 0.045, gateX, gateMidY, gateCenterZ + 0.03, wroughtIronGateMat);
  addBox(ironGateGroup, 0.055, 0.06, gateW, gateX, gateTopY - 0.03, gateCenterZ, wroughtIronGateMat);
  addBox(ironGateGroup, 0.055, 0.06, gateW, gateX, gateMidY, gateCenterZ, wroughtIronGateMat);
  addBox(ironGateGroup, 0.055, 0.06, gateW, gateX, gateBotY + 0.04, gateCenterZ, wroughtIronGateMat);

  // 36 closely spaced vertical silver-grey steel picket bars across full 4.84m gate width
  const picketCount = 36;
  for (let i = 1; i < picketCount; i += 1) {
    const pz = gateCenterZ - gateW * 0.5 + (i * gateW) / picketCount;
    if (Math.abs(pz - gateCenterZ) < 0.05) continue;
    addBox(ironGateGroup, 0.024, gateH - 0.1, 0.024, gateX, gateMidY, pz, wroughtIronGateMat);
  }

  // Ornate wrought-iron center diamond & scrollwork filigree medallion (Photo 3 signature motif!)
  const emblemOuter = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.32, 0.022, 8, 20)),
    wroughtIronGateMat
  );
  emblemOuter.position.set(gateX + 0.02, gateMidY, gateCenterZ);
  emblemOuter.rotation.y = Math.PI / 2;
  const emblemInner = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.18, 0.018, 8, 16)),
    wroughtIronGateMat
  );
  emblemInner.position.set(gateX + 0.02, gateMidY, gateCenterZ);
  emblemInner.rotation.y = Math.PI / 2;
  ironGateGroup.add(emblemOuter, emblemInner);
  for (const angle of [Math.PI / 4, -Math.PI / 4]) {
    const diagBar = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.03, 0.72, 0.024)),
      wroughtIronGateMat
    );
    diagBar.position.set(gateX + 0.02, gateMidY, gateCenterZ);
    diagBar.rotation.x = angle;
    ironGateGroup.add(diagBar);
  }
  for (const dz of [-0.46, 0.46]) {
    const sideScroll = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.13, 0.016, 6, 14)),
      wroughtIronGateMat
    );
    sideScroll.position.set(gateX + 0.02, gateMidY, gateCenterZ + dz);
    sideScroll.rotation.y = Math.PI / 2;
    ironGateGroup.add(sideScroll);
  }

  // Upper horizontal transom security grille right beneath the white concrete garage lintel (SW_Y + 0.78..1.12)
  addBox(ironGateGroup, 0.045, 0.04, gateW + 0.1, gateX, SW_Y + 0.95, gateCenterZ, wroughtIronGateMat);
  addBox(ironGateGroup, 0.045, 0.04, gateW + 0.1, gateX, SW_Y + 1.11, gateCenterZ, wroughtIronGateMat);
  for (let i = 0; i <= 24; i += 1) {
    const tz = gateCenterZ - gateW * 0.5 + (i * gateW) / 24;
    addBox(ironGateGroup, 0.024, 0.34, 0.024, gateX, SW_Y + 0.95, tz, wroughtIronGateMat);
  }
  ironGateGroup.position.z = 0.8;
  landscapeGroup.add(ironGateGroup);

  // Bright White-Walled Campus Corridor ("Lorong Tembok Putih") visible behind the locked Silver Iron Gate
  const behindGateGroup = new THREE.Group();
  behindGateGroup.name = 'UnikomMiracleWhiteCorridorBehindGate';
  const corridorWhiteWallMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xf4f6f8,
      map: whitePlasterTex?.map ?? undefined,
      roughness: 0.76,
      metalness: 0.02,
      emissive: 0xdce4ee,
      emissiveIntensity: 0.28,
    })
  );
  const corridorWhiteCeilMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xf8fafc,
      roughness: 0.72,
      metalness: 0.02,
      emissive: 0xe5ecf5,
      emissiveIntensity: 0.34,
    })
  );
  const corridorBaseboardMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xcbd5e1,
      roughness: 0.52,
      metalness: 0.04,
      emissive: 0x94a3b8,
      emissiveIntensity: 0.14,
    })
  );
  const corridorDoorWoodMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x7c5a43,
      roughness: 0.62,
      metalness: 0.04,
      emissive: 0x3b281c,
      emissiveIntensity: 0.18,
    })
  );

  // Continuous square-tiled checkered ceramic corridor floor running 13.4m straight inward behind locked gate (x = -60.1..-73.5)
  for (let seg = 0; seg < 5; seg += 1) {
    addBox(behindGateGroup, 2.7, 0.14, 5.0, -61.45 - seg * 2.7, SW_Y - 1.82, gateCenterZ, basementCheckeredMat);
  }
  // Crisp bright white painted side walls, far end wall & white concrete ceiling (strictly inside Miracle wing x = -60.1..-73.6, z = gateCenterZ ± 2.5)
  const corrLen = 13.5;
  const corrMidX = -60.15 - corrLen * 0.5; // -66.9
  const corrH = 2.95;
  const corrMidY = SW_Y - 1.75 + corrH * 0.5; // SW_Y - 0.275
  addBox(behindGateGroup, corrLen, corrH, 0.18, corrMidX, corrMidY, gateCenterZ + 2.48, corridorWhiteWallMat);
  addBox(behindGateGroup, corrLen, corrH, 0.18, corrMidX, corrMidY, gateCenterZ - 2.48, corridorWhiteWallMat);
  addBox(behindGateGroup, 0.22, corrH, 5.04, -73.6, corrMidY, gateCenterZ, corridorWhiteWallMat);
  addBox(behindGateGroup, corrLen, 0.14, 5.04, corrMidX, SW_Y + 1.12, gateCenterZ, corridorWhiteCeilMat);

  // Subtle grey ceramic baseboards ("plint") + white architectural wall pilasters along both hallway sides
  for (const side of [-1, 1] as const) {
    addBox(behindGateGroup, corrLen - 0.1, 0.14, 0.05, corrMidX, SW_Y - 1.68, gateCenterZ + side * 2.38, corridorBaseboardMat);
    for (const px of [-62.6, -66.2, -69.8]) {
      addBox(behindGateGroup, 0.34, corrH - 0.06, 0.22, px, corrMidY, gateCenterZ + side * 2.34, corridorWhiteCeilMat);
    }
  }
  // 3 Clean glowing cool-white LED ceiling strip lamps illuminating the white corridor
  for (const lx of [-62.2, -66.2, -70.2]) {
    addBox(behindGateGroup, 0.22, 0.06, 2.2, lx, SW_Y + 1.03, gateCenterZ, tunnelLightMat);
  }
  // Subtle framed campus hallway double door at the far end of the white corridor (x = -73.45)
  addBox(behindGateGroup, 0.1, 2.26, 1.88, -73.46, SW_Y - 0.62, gateCenterZ, corridorBaseboardMat);
  addBox(behindGateGroup, 0.12, 2.16, 1.72, -73.44, SW_Y - 0.67, gateCenterZ, corridorDoorWoodMat);
  addBox(behindGateGroup, 0.14, 2.16, 0.04, -73.42, SW_Y - 0.67, gateCenterZ, corridorBaseboardMat);

  behindGateGroup.position.set(0, 0, 0.8);
  landscapeGroup.add(behindGateGroup);

  // 7C-3. Sweeping Concave 2-Tone Curved Retaining Wall & Planter (exact Image 2 + Image 4 geometry!)
  //       Starts at (-48.45, -59.75) leaving a wide 2.7m Ramp #1 on its left AND a 6.0m wide Ramp #2 on its right,
  //       curving smoothly back to (-59.8, -62.08) in front of PIQIE!
  const planterDividerGroup = new THREE.Group();
  planterDividerGroup.name = 'UnikomMiracleRampPlanterDivider';

  const planterCurve = new THREE.QuadraticBezierCurve3(
    new THREE.Vector3(-47.6, SW_Y, -59.6),
    new THREE.Vector3(-53.5, SW_Y, -60.55),
    new THREE.Vector3(-59.5, SW_Y, -61.45)
  );

  // Seamless custom 3D concrete deck for widened Ramp #1 fitting flush between greenTileWall (-56.55) and curved planterCurve (-59.75..-62.08)!
  const ramp1Steps = 16;
  const r1Pos: number[] = [];
  const r1Norm: number[] = [];
  const r1Uvs: number[] = [];
  const r1Idx: number[] = [];
  for (let i = 0; i <= ramp1Steps; i += 1) {
    const t = i / ramp1Steps;
    const rx = -47.2 - t * 12.95; // -47.2 down to recessed iron gate (-60.15)
    const ry = SW_Y + 0.005 - t * 1.755;
    const curvePt = planterCurve.getPoint(Math.min(1, t * 0.95));
    const zSouth = greenWallZ; // Tucked cleanly right under green-tile wall lower andesite plinth (-55.85)
    const zNorth = curvePt.z;
    r1Pos.push(rx, ry, zSouth, rx, ry, zNorth);
    r1Norm.push(0, 0.98, 0, 0, 0.98, 0);
    r1Uvs.push(t * 1.4, 0, t * 1.4, (zSouth - zNorth) / 2.8);
    if (i < ramp1Steps) {
      const b = i * 2;
      // Right-handed +Y upward normals (-Z x -X = +Y): FrontSide visible from above!
      r1Idx.push(b, b + 1, b + 2, b + 1, b + 3, b + 2);
    }
  }
  const ramp1Geo = trackGeo(new THREE.BufferGeometry());
  ramp1Geo.setAttribute('position', new THREE.Float32BufferAttribute(r1Pos, 3));
  ramp1Geo.setAttribute('normal', new THREE.Float32BufferAttribute(r1Norm, 3));
  ramp1Geo.setAttribute('uv', new THREE.Float32BufferAttribute(r1Uvs, 2));
  ramp1Geo.setIndex(r1Idx);
  ramp1Geo.computeVertexNormals();
  const miracleConcreteRampDeck = new THREE.Mesh(ramp1Geo, miracleConcreteRampMat);
  miracleConcreteRampDeck.receiveShadow = true;
  landscapeGroup.add(miracleConcreteRampDeck);
  // Smooth continuous 3D ribbon builder for curved 2-tone retaining wall (ZERO stair-step notches!)
  const buildSmoothWallRibbon = (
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
      // Outward North (-Z) normal for a -X-running curve
      const nx = -tz / len;
      const nz = tx / len;
      const yb = yBotFn(t);
      const yt = Math.max(yb + 0.01, yTopFn(t));
      northBot.push(p.x + nx * halfThick, yb, p.z + nz * halfThick);
      northTop.push(p.x + nx * halfThick, yt, p.z + nz * halfThick);
      southBot.push(p.x - nx * halfThick, yb, p.z - nz * halfThick);
      southTop.push(p.x - nx * halfThick, yt, p.z - nz * halfThick);
    }
    // North (ramp-facing) face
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
    // South (back) face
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
    // Top face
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
    // Front East cap (i = 0) & Back West cap (i = segs)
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

  const planterTopY = (t: number): number => {
    const riseT = Math.min(1, t / 0.44);
    const smoothRise = riseT * riseT * (3 - 2 * riseT);
    return SW_Y + 0.12 + smoothRise * 0.28;
  };
  const planterSplitY = (t: number): number => {
    const topY = planterTopY(t);
    if (t <= 0.16) return topY;
    const stoneT = Math.min(1, (t - 0.16) / 0.42);
    const smoothStone = stoneT * stoneT * (3 - 2 * stoneT);
    // Smooth continuous diagonal stone wedge dipping into level tunnel concrete seam (SW_Y - 1.25)
    const stoneH = 0.02 + smoothStone * 1.63;
    return topY - stoneH;
  };

  const leftLowerMesh = new THREE.Mesh(
    buildSmoothWallRibbon(planterCurve, 24, 0.19, () => SW_Y - 2.68, planterSplitY, 4.0, 2.0),
    pouredConcreteWallMat
  );
  leftLowerMesh.castShadow = true;
  leftLowerMesh.receiveShadow = true;
  planterDividerGroup.add(leftLowerMesh);

  const leftUpperStoneMesh = new THREE.Mesh(
    buildSmoothWallRibbon(planterCurve, 24, 0.2, planterSplitY, planterTopY, 4.5, 1.4),
    andesiteMat
  );
  leftUpperStoneMesh.castShadow = true;
  leftUpperStoneMesh.receiveShadow = true;
  planterDividerGroup.add(leftUpperStoneMesh);

  // Round dark drainage weep holes along smooth lower poured-concrete face (exact Image 2!)
  for (const wt of [0.16, 0.34, 0.52, 0.72, 0.88]) {
    const pt = planterCurve.getPoint(wt);
    const weep = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.045, 0.045, 0.08, 8)),
      tunnelDarkMat
    );
    weep.rotation.x = Math.PI / 2;
    weep.position.set(pt.x, SW_Y - 0.52 - wt * 1.12, pt.z - 0.2);
    planterDividerGroup.add(weep);
  }

  // Low dense tropical Rhoeo groundcover cascading neatly along the sloped curved left planter crest (Image 2!)
  const rhoeoRng = createRng(8291);
  const bladeGeo = trackGeo(new THREE.PlaneGeometry(0.072, 0.23));
  for (let i = 0; i < 42; i += 1) {
    const t = 0.1 + (i / 41) * 0.78;
    const pt = planterCurve.getPoint(t);
    const ry = planterTopY(t) + 0.01;
    const rosette = new THREE.Group();
    rosette.position.set(pt.x, ry, pt.z + 0.08 + (rhoeoRng() - 0.5) * 0.16);
    for (let b = 0; b < 5; b += 1) {
      const blade = new THREE.Mesh(
        bladeGeo,
        b % 3 === 0 ? rhoeoPurpleMat : rhoeoGreenMat
      );
      const ang = (b * Math.PI * 2) / 5 + rhoeoRng() * 0.5;
      blade.position.set(Math.cos(ang) * 0.055, 0.085, Math.sin(ang) * 0.055);
      blade.rotation.set(0.62 + rhoeoRng() * 0.32, ang, 0);
      rosette.add(blade);
    }
    planterDividerGroup.add(rosette);
  }

  // Finely textured compact organic green bush tucked cleanly LEFT of PIQIE (never overlapping PIQIE banner face, Image 2!)
  const rampTreeGroup = new THREE.Group();
  rampTreeGroup.position.set(-57.4, SW_Y - 0.22, -60.63);
  const tBase = new THREE.Vector3(0, 0, 0);
  const tFork = new THREE.Vector3(0.03, 0.48, 0.02);
  connectSegment(rampTreeGroup, tBase, tFork, 0.06, 0.095, trunkMat, 8, true);
  const rampBranchTips: Array<[number, number, number]> = [
    [0.44, 1.05, 0.36],
    [-0.4, 1.12, 0.28],
    [0.16, 1.32, -0.28],
    [-0.32, 1.02, -0.3],
    [0.48, 0.94, -0.14],
    [0.04, 1.46, 0.04],
    [-0.16, 1.2, 0.42],
    [0.28, 1.24, 0.16],
    [-0.24, 1.32, -0.1],
  ];
  for (const [bx, by, bz] of rampBranchTips) {
    connectSegment(
      rampTreeGroup,
      tFork,
      new THREE.Vector3(bx, by, bz),
      0.02,
      0.042,
      trunkMat,
      6,
      true
    );
  }
  const leafRng = createRng(8243);
  const leafMats = [bonsaiDarkMat, botanicalMidLeafMat, bonsaiLightMat];
  const leafGeo = trackGeo(createCrossedBotanicalCardGeometry(0.4));
  for (let i = 0; i < 60; i += 1) {
    const tip = rampBranchTips[i % rampBranchTips.length];
    const puff = new THREE.Mesh(leafGeo, leafMats[i % leafMats.length]);
    const ox = (leafRng() - 0.5) * 0.58;
    const oy = (leafRng() - 0.4) * 0.42;
    const oz = (leafRng() - 0.5) * 0.52;
    puff.position.set(tip[0] + ox, tip[1] + oy, tip[2] + oz);
    puff.scale.set(
      0.78 + leafRng() * 0.48,
      0.54 + leafRng() * 0.32,
      0.78 + leafRng() * 0.48
    );
    puff.rotation.set(leafRng() * Math.PI, leafRng() * Math.PI, leafRng() * Math.PI);
    puff.castShadow = true;
    puff.receiveShadow = true;
    rampTreeGroup.add(puff);
  }
  planterDividerGroup.add(rampTreeGroup);

  // Small dark-green UNIKOM campus trash bin grounded flush on Ramp #1 floor beside the gate shoulder
  addBox(planterDividerGroup, 0.44, 0.64, 0.44, -58.2, SW_Y - 1.34, -60.45, trashBinGreenMat, undefined, true);
  addBox(planterDividerGroup, 0.48, 0.08, 0.48, -58.2, SW_Y - 1.0, -60.45, darkMetalMat);
  landscapeGroup.add(planterDividerGroup);

  // 7C-4. Wide Sweeping Tapered 3D Grooved Concrete Vehicle Ramp (6.7m wide at street mouth -> 3.5m basement portal, Image 2!)
  //       Miracle half covers zSouth(x)..-64.92 (strictly min.z >= -65.0, max.x <= -47.1!); Smart half seamlessly completes -64.92..-65.92!
  const basementTunnelGroup = new THREE.Group();
  basementTunnelGroup.name = 'UnikomMiracleBasementTunnel';

  const rampSteps = 26;
  const rampPos: number[] = [];
  const rampNorm: number[] = [];
  const rampUvs: number[] = [];
  const rampCols: number[] = [];
  const rampIdx: number[] = [];
  for (let i = 0; i <= rampSteps; i += 1) {
    const t = i / rampSteps;
    const rx = -47.15 - t * 17.65; // Flush at street edge (-47.15) seamlessly through curve to -64.80 (ZERO floor seam!)
    // Descends smoothly from SW_Y + 0.015 down to SW_Y - 2.65 by t = 0.72 (x = -59.85), then stays level into curve!
    const slopeT = Math.min(1, t / 0.72);
    const easeT = slopeT < 0.12 ? (slopeT / 0.12) * 0.06 : 0.06 + ((slopeT - 0.12) / 0.88) * 0.94;
    const ry = SW_Y + 0.015 - easeT * 2.64; // Cleanly 2.5cm above tunnelFloorMat / garage floor (-2.65) -> zero floor z-fighting!
    const curvePt = planterCurve.getPoint(Math.min(1, slopeT * 1.02));
    const zSouth = Math.min(-59.58, curvePt.z - 0.12);
    const zNorth = -64.92; // Strictly >= -65.0 inside Miracle group!

    rampPos.push(rx, ry, zSouth, rx, ry, zNorth);
    rampNorm.push(0, 0.98, 0, 0, 0.98, 0);
    // Natural shadow darkening into the curved underground tunnel mouth (matches Image 2!)
    const shadowT = Math.max(0, Math.min(1, (t - 0.54) / 0.38));
    const shade = 1.0 - shadowT * 0.74;
    rampCols.push(shade, shade, shade * 1.02, shade, shade, shade * 1.02);
    // Radial right-turn UV fan so concrete traction grooves sweep rightward into basement turn!
    const fanShift = Math.max(0, (t - 0.22) / 0.78) * 0.65;
    rampUvs.push(
      t * 1.85 + fanShift,
      (-59.4 - zSouth) / 3.4,
      t * 1.85 - fanShift * 0.4,
      (-59.4 - zNorth) / 3.4
    );
    if (i < rampSteps) {
      const b = i * 2;
      // Right-handed +Y upward normals (-Z x -X = +Y): FrontSide visible from above!
      rampIdx.push(b, b + 1, b + 2, b + 1, b + 3, b + 2);
    }
  }
  const wideRampGeo = trackGeo(new THREE.BufferGeometry());
  wideRampGeo.setAttribute('position', new THREE.Float32BufferAttribute(rampPos, 3));
  wideRampGeo.setAttribute('normal', new THREE.Float32BufferAttribute(rampNorm, 3));
  wideRampGeo.setAttribute('uv', new THREE.Float32BufferAttribute(rampUvs, 2));
  wideRampGeo.setAttribute('color', new THREE.Float32BufferAttribute(rampCols, 3));
  wideRampGeo.setIndex(rampIdx);
  wideRampGeo.computeVertexNormals();
  const wideRampMesh = new THREE.Mesh(wideRampGeo, rampConcreteMat);
  wideRampMesh.receiveShadow = true;
  basementTunnelGroup.add(wideRampMesh);

  // Wide Sweeping Concave Right-Turn Two-Tone Retaining Wall under PIQIE & EXCELLENCE (smooth continuous ribbon, ZERO stair-steps!):
  // Sweeps wide from (-59.4, -61.45) across to (-65.0, -64.82) so the tunnel mouth is wide & low while sealing the straight-ahead sightline!
  const rightTurnCurve = new THREE.QuadraticBezierCurve3(
    new THREE.Vector3(-59.4, SW_Y, -61.45),
    new THREE.Vector3(-63.2, SW_Y, -62.05),
    new THREE.Vector3(-65.0, SW_Y, -64.82)
  );
  const rightCurveGroup = new THREE.Group();
  rightCurveGroup.name = 'UnikomBasementRightCurveWall';
  const curveLowerMesh = new THREE.Mesh(
    buildSmoothWallRibbon(rightTurnCurve, 18, 0.19, () => SW_Y - 2.68, () => SW_Y - 1.25, 3.0, 2.0),
    pouredConcreteWallMat
  );
  curveLowerMesh.castShadow = true;
  curveLowerMesh.receiveShadow = true;
  const curveUpperMesh = new THREE.Mesh(
    buildSmoothWallRibbon(rightTurnCurve, 18, 0.2, () => SW_Y - 1.25, () => SW_Y + 0.32, 3.6, 1.4),
    andesiteMat
  );
  curveUpperMesh.castShadow = true;
  curveUpperMesh.receiveShadow = true;
  rightCurveGroup.add(curveLowerMesh, curveUpperMesh);

  const curvePts = rightTurnCurve.getSpacedPoints(18);
  for (const idxLight of [3, 7, 11, 15]) {
    const p0 = curvePts[idxLight];
    const p1 = curvePts[idxLight + 1];
    const mid = new THREE.Vector3().addVectors(p0, p1).multiplyScalar(0.5);
    const yaw = -Math.atan2(p1.z - p0.z, p1.x - p0.x);
    const lightHost = new THREE.Group();
    lightHost.position.set(mid.x, SW_Y - 1.72, mid.z);
    lightHost.rotation.y = yaw;
    addBox(lightHost, 0.15, 0.1, 0.06, 0, 0, -0.2, darkMetalMat);
    rightCurveGroup.add(lightHost);
  }
  basementTunnelGroup.add(rightCurveGroup);

  // Deep concrete basement transition floor & rear South wall behind the right-turn curve
  addBox(basementTunnelGroup, 15.2, 0.16, 2.84, -67.6, SW_Y - 2.73, -63.5, tunnelFloorMat);
  addBox(basementTunnelGroup, 11.8, 3.2, 0.22, -69.3, SW_Y - 1.15, -62.08, tunnelDarkMat);
  addBox(basementTunnelGroup, 0.28, 3.2, 2.88, -75.2, SW_Y - 1.15, -63.5, tunnelDarkMat);
  addBox(basementTunnelGroup, 14.8, 0.2, 2.38, -67.85, SW_Y + 0.48, -63.25, tunnelDarkMat);

  // Clean matte white concrete basement portal lintel beam spanning full widened alley between shifted Miracle (-61.30) & Smart Building (-64.40)
  addBox(basementTunnelGroup, 0.44, 0.34, 3.16, -60.22, SW_Y + 0.5, -62.85, brightWhiteTrimMat, undefined, true);
  // Deeply recessed interior tunnel ceiling lights (past the curve so the tunnel mouth stays realistically shadowed!)
  for (const lx of [-65.5, -69.8]) {
    addBox(basementTunnelGroup, 0.24, 0.07, 1.5, lx, SW_Y + 0.28, -63.4, tunnelLightMat);
  }
  landscapeGroup.add(basementTunnelGroup);

  // 7D. Iconic Tall Blue & Gold "PIQIE" Campus Banner RECESSED ~2.0m inside the widened alley between shifted Miracle (z = -61.30) & Smart Building (z = -64.40)!
  //     Centered at z = -62.84 with 2.96m backing / 2.90m poster width so both edges sit cleanly flush against both building walls!
  const piqieGroup = new THREE.Group();
  piqieGroup.name = 'UnikomMiraclePiqieBanner';
  addBox(piqieGroup, 0.18, 5.5, 2.96, -60.26, SW_Y + 3.42, -62.84, unikomBlueMat, undefined, true);
  const piqieFace = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(2.9, 5.46)),
    piqieMat
  );
  piqieFace.name = 'UnikomMiraclePiqiePoster';
  piqieFace.position.set(-60.16, SW_Y + 3.42, -62.84);
  piqieFace.rotation.y = Math.PI / 2;
  piqieGroup.add(piqieFace);
  landscapeGroup.add(piqieGroup);

  // Slim tan/rusty utility pole standing on the left curved planter crest (exact Image 2 spot, clear of PIQIE!)
  const lampPostGroup = new THREE.Group();
  lampPostGroup.name = 'UnikomMiraclePiqieLampPost';
  addBox(lampPostGroup, 0.065, 4.4, 0.065, -53.4, SW_Y + 2.65, -60.88, rustyPoleMat, undefined, true);
  const floodArm = addBox(lampPostGroup, 0.3, 0.045, 0.055, -53.25, SW_Y + 4.82, -60.88, rustyPoleMat);
  floodArm.rotation.z = 0.22;
  const floodHead = addBox(lampPostGroup, 0.22, 0.07, 0.3, -53.12, SW_Y + 4.88, -60.88, silverAluMat);
  floodHead.rotation.z = -0.32;
  landscapeGroup.add(lampPostGroup);

  // Bright Orange Traffic Cones on the deep white-grid cobble plaza (95 Jl. Dipati Ukur exact spots!)
  for (const [cx, cz] of [[-49.8, -30.2 + MZ]] as const) {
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
  // 8. GLB PARKED CARS (3 BLACK SUVs TO RIGHT OF BNI + 1 RED HATCHBACK + 1 GREY JAZZ)
  //    & 13 GLB SCOOTERS IN 2 DIAGONAL ROWS BESIDE BNI ATM (5 core + 8 extra!)
  // =========================================================================
  const carSlots: MiracleCarSlot[] = [];
  const bikeSlots: MiracleBikeSlot[] = [];
  const extraBikeSlots: MiracleBikeSlot[] = [];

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
    addBox(fallbackGroup, 1.78, 0.68, targetLength * 0.92, 0, 0.62, 0, paintMat, undefined, true);
    addBox(fallbackGroup, 1.56, 0.62, targetLength * 0.52, 0, 1.26, -0.18, paintMat, undefined, true);
    addBox(fallbackGroup, 1.6, 0.48, targetLength * 0.44, 0, 1.26, -0.18, lobbyDarkGlassMat);
    for (const wx of [-0.82, 0.82]) {
      for (const wz of [-targetLength * 0.3, targetLength * 0.3]) {
        const tire = new THREE.Mesh(
          trackGeo(new THREE.CylinderGeometry(0.33, 0.33, 0.22, 12)),
          rubberTireMat
        );
        tire.rotation.z = Math.PI / 2;
        tire.position.set(wx, 0.33, wz);
        fallbackGroup.add(tire);
      }
    }
    carRoot.add(fallbackGroup);
    miracleGroup.add(carRoot);
    carSlots.push({ carRoot, fallbackGroup, variant, bodyHex, targetLength });
  };

  // 95 Jl. Dipati Ukur exact car lineup: BNI doorway (z = -33.45) wide open!
  // 3 black SUVs/MPVs parked to the RIGHT of BNI in front of dark lounge bay + red hatchback + foreground grey Jazz!
  createCarSlot(-54.8, -38.4 + MZ, -Math.PI / 2, 'SUV', 0x16191f, 4.55);
  createCarSlot(-54.8, -40.6 + MZ, -Math.PI / 2, 'MPV', 0x242830, 4.4);
  createCarSlot(-54.8, -42.8 + MZ, -Math.PI / 2, 'SUV', 0x11151b, 4.5);
  createCarSlot(-55.4, -44.8 + MZ, -Math.PI * 0.62, 'HATCHBACK', 0xdc2626, 3.7);
  createCarSlot(-49.55, -43.4 + MZ, 0.14, 'HATCHBACK', 0x545a63, 3.95);

  const createBikeSlot = (
    x: number,
    z: number,
    rotY: number,
    variant: OpenSourceBikeVariant,
    bodyHex: number,
    leanZ: number,
    targetList: MiracleBikeSlot[]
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
    targetList.push({ bikeRoot, fallbackGroup, variant, bodyHex, leanZ });
  };

  // Inner row: 5 core student scooters tucked cleanly to the right of the wide BNI ATM storefront (z = -30.6 .. -33.8, bikeSlots.length === 5!)
  createBikeSlot(-52.2, -32.6 + MZ, -Math.PI * 0.42, 'MATIC', 0x181c22, 0.07, bikeSlots);
  createBikeSlot(-52.25, -33.4 + MZ, -Math.PI * 0.48, 'SCOOPY_RETRO', 0xe5e0d5, -0.07, bikeSlots);
  createBikeSlot(-52.15, -34.2 + MZ, -Math.PI * 0.44, 'MATIC', 0x1d4ed8, 0.07, bikeSlots);
  createBikeSlot(-52.3, -35.0 + MZ, -Math.PI * 0.52, 'MAXI', 0x14532d, -0.06, bikeSlots);
  createBikeSlot(-52.2, -35.8 + MZ, -Math.PI * 0.46, 'MATIC', 0x26292f, 0.07, bikeSlots);

  // Outer diagonal row: 8 foreground student scooters in front of BNI branch bay (clear of wide ATM glass facade & pylon!)
  createBikeSlot(-50.25, -31.6 + MZ, -Math.PI * 0.38, 'MATIC', 0x0f172a, 0.07, extraBikeSlots);
  createBikeSlot(-50.45, -32.4 + MZ, -Math.PI * 0.44, 'SCOOPY_RETRO', 0xd6d3d1, -0.06, extraBikeSlots);
  createBikeSlot(-50.65, -33.2 + MZ, -Math.PI * 0.42, 'MATIC', 0x0284c7, 0.07, extraBikeSlots);
  createBikeSlot(-50.85, -34.0 + MZ, -Math.PI * 0.46, 'SCOOPY_RETRO', 0xfafaf9, -0.07, extraBikeSlots);
  createBikeSlot(-51.1, -34.8 + MZ, -Math.PI * 0.48, 'MATIC', 0x1e293b, 0.06, extraBikeSlots);
  createBikeSlot(-51.35, -35.6 + MZ, -Math.PI * 0.44, 'MAXI', 0x27272a, -0.07, extraBikeSlots);
  createBikeSlot(-49.15, -32.6 + MZ, -Math.PI * 0.35, 'MATIC', 0x18181b, 0.07, extraBikeSlots);
  createBikeSlot(-49.4, -33.4 + MZ, -Math.PI * 0.38, 'MATIC', 0x334155, -0.06, extraBikeSlots);

  // =========================================================================
  // 9. PKD SECURITY GUARD (1.72m slender realistic proportions; students rendered as rigged GLBs in CourtyardLivingWorld!)
  // =========================================================================
  const peopleGroup = new THREE.Group();
  peopleGroup.name = 'UnikomMiracleCampusPeople';
  const handGeo = trackGeo(new THREE.SphereGeometry(0.038, 8, 8));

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

    // Natural slender legs (total person height ~1.72m!)
    for (const side of [-1, 1] as const) {
      const hip = new THREE.Vector3(0, 0.88, side * 0.095);
      const knee = new THREE.Vector3(side * 0.035, 0.46, side * 0.095);
      const ankle = new THREE.Vector3(side * 0.02, 0.065, side * 0.095);
      connectSegment(p, hip, knee, 0.066, 0.056, pantsMat, 8, true);
      connectSegment(p, knee, ankle, 0.052, 0.042, pantsMat, 8, true);
      addBox(p, 0.22, 0.07, 0.09, 0.04, 0.035, side * 0.095, darkMetalMat, undefined, true);
    }
    // Torso
    connectSegment(
      p,
      new THREE.Vector3(0, 0.88, 0),
      new THREE.Vector3(0, 1.42, 0),
      0.152,
      0.136,
      topMat,
      10,
      true
    );
    // Neck & head (top of helmet/head ~1.72m!)
    const neck = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.048, 0.054, 0.08, 8)), skinMat);
    neck.position.set(0, 1.47, 0);
    const head = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.112, 10, 8)), skinMat);
    head.position.set(0, 1.6, 0);
    p.add(neck, head);

    if (options?.isPkdGuard) {
      const helmet = new THREE.Mesh(
        trackGeo(new THREE.SphereGeometry(0.124, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.58)),
        brightWhiteTrimMat
      );
      helmet.position.set(0, 1.63, 0);
      addBox(p, 0.21, 0.03, 0.12, 0.095, 1.61, 0, brightWhiteTrimMat);
      addBox(p, 0.32, 0.06, 0.32, 0, 1.16, 0, silverAluMat);
      p.add(helmet);
    } else {
      const hair = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.116, 10, 8)), hairBlackMat);
      hair.scale.set(1.02, 0.72, 1.02);
      hair.position.set(-0.01, 1.65, 0);
      p.add(hair);
    }

    if (options?.hasBackpack) {
      addBox(p, 0.16, 0.38, 0.28, -0.19, 1.18, 0, darkMetalMat, undefined, true);
    }

    for (const side of [-1, 1] as const) {
      const sh = new THREE.Vector3(0, 1.38, side * 0.175);
      const el = new THREE.Vector3(
        options?.isPkdGuard && side === 1 ? 0.12 : -0.02,
        1.09,
        side * 0.195
      );
      const wr = new THREE.Vector3(
        options?.isPkdGuard && side === 1 ? 0.26 : 0.04,
        options?.isPkdGuard && side === 1 ? 1.0 : 0.82,
        side * 0.18
      );
      connectSegment(p, sh, el, 0.044, 0.038, topMat, 8, true);
      connectSegment(p, el, wr, 0.036, 0.03, skinMat, 8, true);
      const hand = new THREE.Mesh(handGeo, skinMat);
      hand.position.copy(wr);
      p.add(hand);

      if (options?.isPkdGuard && side === 1) {
        connectSegment(
          p,
          wr,
          new THREE.Vector3(wr.x + 0.25, wr.y - 0.18, wr.z + 0.06),
          0.022,
          0.022,
          redBatonMat,
          8
        );
      }
    }
    peopleGroup.add(p);
  };

  // UNIKOM PKD Security Guard stationed cleanly at Miracle's main entrance portico plaza (out of basement ramp mouth!)
  buildStandingPerson('MiraclePkdGuard', -53.8, -45.6 + MZ, 0.15, pkdVestMat, darkMetalMat, {
    isPkdGuard: true,
  });

  miracleGroup.add(peopleGroup);

  const dispose = () => {
    disposed = true;
    geometries.forEach((g) => g.dispose());
    materials.forEach((m) => m.dispose());
    textures.forEach((t) => t.dispose());
  };

  const update = (timeSec: number) => {
    if (disposed) return;
    updateFlagWave(timeSec);
  };

  return {
    group: miracleGroup,
    carSlots,
    bikeSlots,
    extraBikeSlots,
    update,
    dispose,
  };
}
