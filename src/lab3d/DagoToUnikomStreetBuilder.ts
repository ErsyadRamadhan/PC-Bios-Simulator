import * as THREE from 'three';
import { COURTYARD_UPPER_Y } from './labLayout';
import {
  attachFoliageWindSway,
  createBotanicalLeafClusterTexture,
  createReflectiveWindowTexture,
} from './CourtyardVisualAssets';
import { createOpenSourceCarManager, type OpenSourceCarVariant } from './OpenSourceCarLoader';

export interface DagoToUnikomStreetHandle {
  staticGroup: THREE.Group;
  dynamicGroup: THREE.Group;
  assetsReady: Promise<void>;
  update: (dtSec: number, timeSec: number, active: boolean) => void;
  dispose: () => void;
}

export interface DagoToUnikomStreetOptions {
  loadExternalModels?: boolean;
  windTimeUniform?: { value: number };
}

interface DipatiVehicle {
  root: THREE.Group;
  wheels: THREE.Mesh[];
  dirZ: 1 | -1;
  speed: number;
  minZ: number;
  maxZ: number;
}

function createRng(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 0xffffffff;
  };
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

function configureTex(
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

/**
 * Weathered Bandung hotmix asphalt diffuse + bump map with fine mineral grain,
 * tire-wear tracks, bitumen repair seams, and dusty curbside edges.
 */
function createRealisticAsphaltTextures(
  repeatX: number,
  repeatY: number
): { map: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture } | null {
  const diff = makeCanvas(512, 512);
  const bump = makeCanvas(512, 512);
  if (!diff || !bump) return null;

  const { ctx } = diff;
  const { ctx: bctx } = bump;
  const rng = createRng(4011);

  ctx.fillStyle = '#2d323a';
  ctx.fillRect(0, 0, 512, 512);
  bctx.fillStyle = '#787878';
  bctx.fillRect(0, 0, 512, 512);

  // Subtle longitudinal tire-wear polish tracks along North-South lanes
  const tireCols = [86, 166, 346, 426];
  for (const cx of tireCols) {
    const grad = ctx.createLinearGradient(cx - 38, 0, cx + 38, 0);
    grad.addColorStop(0, 'rgba(20, 24, 30, 0)');
    grad.addColorStop(0.5, 'rgba(18, 21, 27, 0.34)');
    grad.addColorStop(1, 'rgba(20, 24, 30, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(cx - 38, 0, 76, 512);
  }

  // Dusty sunlit Bandung curbside gutters
  for (const edgeX of [0, 470]) {
    const g = ctx.createLinearGradient(edgeX, 0, edgeX + 42, 0);
    if (edgeX === 0) {
      g.addColorStop(0, 'rgba(118, 114, 104, 0.36)');
      g.addColorStop(1, 'rgba(118, 114, 104, 0)');
    } else {
      g.addColorStop(0, 'rgba(118, 114, 104, 0)');
      g.addColorStop(1, 'rgba(118, 114, 104, 0.36)');
    }
    ctx.fillStyle = g;
    ctx.fillRect(edgeX, 0, 42, 512);
  }

  // Bitumen repair patches
  for (let p = 0; p < 5; p += 1) {
    const px = Math.floor(rng() * 380) + 40;
    const py = Math.floor(rng() * 400) + 30;
    const pw = 40 + Math.floor(rng() * 75);
    const ph = 28 + Math.floor(rng() * 68);
    ctx.fillStyle = rng() > 0.5 ? 'rgba(30, 34, 41, 0.55)' : 'rgba(58, 63, 72, 0.35)';
    ctx.fillRect(px, py, pw, ph);
    ctx.strokeStyle = 'rgba(14, 16, 20, 0.58)';
    ctx.lineWidth = 2;
    ctx.strokeRect(px, py, pw, ph);
  }

  // Fine mineral aggregate speckles + micro-bump
  for (let i = 0; i < 15000; i += 1) {
    const x = Math.floor(rng() * 512);
    const y = Math.floor(rng() * 512);
    const v = 34 + Math.floor(rng() * 44);
    const warm = rng() > 0.72 ? 6 : 0;
    ctx.fillStyle = `rgb(${v + warm}, ${v + warm * 0.6}, ${v})`;
    ctx.fillRect(x, y, rng() > 0.8 ? 2 : 1, 1);

    const bv = 72 + Math.floor(rng() * 98);
    bctx.fillStyle = `rgb(${bv},${bv},${bv})`;
    bctx.fillRect(x, y, 2, 2);
  }

  // Subtle hairline tar cracks
  ctx.strokeStyle = 'rgba(16, 18, 22, 0.52)';
  ctx.lineWidth = 1.4;
  for (let c = 0; c < 4; c += 1) {
    let cx = rng() * 460 + 25;
    let cy = rng() * 460 + 25;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    for (let s = 0; s < 8; s += 1) {
      cx += (rng() - 0.5) * 28;
      cy += (rng() - 0.5) * 28;
      ctx.lineTo(cx, cy);
    }
    ctx.stroke();
  }

  return {
    map: configureTex(diff.canvas, repeatX, repeatY, true),
    bumpMap: configureTex(bump.canvas, repeatX, repeatY, false),
  };
}

/**
 * Bandung concrete sidewalk paving tile diffuse + bump map.
 */
function createSidewalkPavingTextures(
  repeatX: number,
  repeatY: number
): { map: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture } | null {
  const diff = makeCanvas(512, 512);
  const bump = makeCanvas(512, 512);
  if (!diff || !bump) return null;

  const { ctx } = diff;
  const { ctx: bctx } = bump;
  const rng = createRng(5521);

  ctx.fillStyle = '#aeb4bc';
  ctx.fillRect(0, 0, 512, 512);
  bctx.fillStyle = '#989898';
  bctx.fillRect(0, 0, 512, 512);

  const tiles = 8;
  const step = 512 / tiles;
  for (let r = 0; r < tiles; r += 1) {
    for (let c = 0; c < tiles; c += 1) {
      const shade = 158 + Math.floor(rng() * 26);
      const warm = Math.floor(rng() * 8) - 2;
      ctx.fillStyle = `rgb(${shade + warm}, ${shade + Math.floor(warm * 0.7)}, ${shade - 4})`;
      ctx.fillRect(c * step + 2, r * step + 2, step - 4, step - 4);

      if (rng() > 0.74) {
        ctx.fillStyle = `rgba(74, 86, 62, ${0.08 + rng() * 0.1})`;
        ctx.fillRect(c * step + 3, r * step + 3, step - 6, step - 6);
      }

      const bVal = 155 + Math.floor(rng() * 28);
      bctx.fillStyle = `rgb(${bVal},${bVal},${bVal})`;
      bctx.fillRect(c * step + 3, r * step + 3, step - 6, step - 6);
    }
  }

  ctx.strokeStyle = 'rgba(62, 67, 74, 0.56)';
  ctx.lineWidth = 3;
  bctx.strokeStyle = '#363636';
  bctx.lineWidth = 4;
  for (let i = 0; i <= tiles; i += 1) {
    const pos = i * step;
    ctx.beginPath();
    ctx.moveTo(pos, 0);
    ctx.lineTo(pos, 512);
    ctx.moveTo(0, pos);
    ctx.lineTo(512, pos);
    ctx.stroke();

    bctx.beginPath();
    bctx.moveTo(pos, 0);
    bctx.lineTo(pos, 512);
    bctx.moveTo(0, pos);
    bctx.lineTo(512, pos);
    bctx.stroke();
  }

  for (let i = 0; i < 5200; i += 1) {
    const x = Math.floor(rng() * 512);
    const y = Math.floor(rng() * 512);
    ctx.fillStyle = rng() > 0.5 ? 'rgba(255,255,255,0.08)' : 'rgba(28,32,36,0.12)';
    ctx.fillRect(x, y, 2, 2);
  }

  return {
    map: configureTex(diff.canvas, repeatX, repeatY, true),
    bumpMap: configureTex(bump.canvas, repeatX, repeatY, false),
  };
}

/**
 * Authentic Bandung black-and-white painted curb (kanstin hitam-putih).
 */
function createBandungCurbTexture(repeatLength: number): THREE.CanvasTexture | null {
  const res = makeCanvas(512, 64);
  if (!res) return null;
  const { canvas, ctx } = res;
  const rng = createRng(6123);

  ctx.fillStyle = '#dde1e6';
  ctx.fillRect(0, 0, 256, 64);
  ctx.fillStyle = '#1c2026';
  ctx.fillRect(256, 0, 256, 64);

  // Road splash & scuffing along lower curb edge
  const dirt = ctx.createLinearGradient(0, 32, 0, 64);
  dirt.addColorStop(0, 'rgba(66, 62, 54, 0)');
  dirt.addColorStop(1, 'rgba(54, 50, 42, 0.52)');
  ctx.fillStyle = dirt;
  ctx.fillRect(0, 32, 512, 32);

  for (let i = 0; i < 800; i += 1) {
    ctx.fillStyle = rng() > 0.5 ? 'rgba(40,40,40,0.12)' : 'rgba(220,220,220,0.08)';
    ctx.fillRect(Math.floor(rng() * 512), Math.floor(rng() * 64), 3, 2);
  }

  return configureTex(canvas, repeatLength, 1, true);
}

/**
 * Weathered Bandung concrete/plaster facade texture with subtle tropical rain streaks.
 */
function createPlasterFacadeTexture(baseHex: string, seed: number): THREE.CanvasTexture | null {
  const res = makeCanvas(256, 256);
  if (!res) return null;
  const { canvas, ctx } = res;
  const rng = createRng(seed);

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 256, 256);

  // Subtle horizontal plaster joints & tropical rain drip stains
  for (let y = 0; y < 256; y += 64) {
    ctx.fillStyle = 'rgba(0,0,0,0.05)';
    ctx.fillRect(0, y, 256, 2);
  }
  for (let s = 0; s < 18; s += 1) {
    const sx = rng() * 256;
    const sh = 40 + rng() * 140;
    const g = ctx.createLinearGradient(sx, 0, sx, sh);
    g.addColorStop(0, 'rgba(38, 42, 36, 0.14)');
    g.addColorStop(1, 'rgba(38, 42, 36, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(sx, 0, 4 + rng() * 10, sh);
  }
  for (let i = 0; i < 1600; i += 1) {
    ctx.fillStyle = rng() > 0.5 ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.05)';
    ctx.fillRect(Math.floor(rng() * 256), Math.floor(rng() * 256), 2, 2);
  }

  return configureTex(canvas, 2, 2, true);
}

/**
 * Indonesian rolling-door / folding-gate shutter texture for Jl. Dipati Ukur ruko.
 */
function createRollingDoorTexture(baseHex: string): THREE.CanvasTexture | null {
  const res = makeCanvas(256, 256);
  if (!res) return null;
  const { canvas, ctx } = res;

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 256, 256);

  for (let y = 0; y < 256; y += 12) {
    ctx.fillStyle = 'rgba(255,255,255,0.14)';
    ctx.fillRect(0, y, 256, 3);
    ctx.fillStyle = 'rgba(0,0,0,0.22)';
    ctx.fillRect(0, y + 8, 256, 4);
  }
  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  ctx.fillRect(126, 0, 4, 256);
  ctx.fillStyle = 'rgba(24,28,34,0.38)';
  ctx.fillRect(0, 224, 256, 32);

  return configureTex(canvas, 1, 1, true);
}

/**
 * Indonesian clay roof tile (genteng Bandung) texture.
 */
function createTerracottaTileTexture(tintHex: string, seed: number): THREE.CanvasTexture | null {
  const res = makeCanvas(256, 256);
  if (!res) return null;
  const { canvas, ctx } = res;
  const rng = createRng(seed);

  ctx.fillStyle = tintHex;
  ctx.fillRect(0, 0, 256, 256);

  // Horizontal overlapping courses
  for (let y = 0; y < 256; y += 20) {
    ctx.fillStyle = 'rgba(25, 12, 8, 0.28)';
    ctx.fillRect(0, y + 16, 256, 4);
    ctx.fillStyle = 'rgba(255, 220, 190, 0.08)';
    ctx.fillRect(0, y, 256, 3);
    for (let x = 0; x < 256; x += 18) {
      ctx.fillStyle = rng() > 0.5 ? 'rgba(0,0,0,0.12)' : 'rgba(255,210,175,0.06)';
      ctx.fillRect(x, y, 16, 16);
      ctx.fillStyle = 'rgba(18, 10, 6, 0.22)';
      ctx.fillRect(x + 16, y, 2, 20);
    }
  }
  // Tropical weathering/moss variation
  for (let i = 0; i < 650; i += 1) {
    ctx.fillStyle = rng() > 0.65 ? 'rgba(35, 38, 24, 0.16)' : 'rgba(20, 10, 6, 0.12)';
    ctx.fillRect(Math.floor(rng() * 256), Math.floor(rng() * 256), 5, 5);
  }
  return configureTex(canvas, 3, 3, true);
}

/**
 * Furrowed tropical Angsana / Mahoni tree bark texture for Bandung roadside trees.
 */
function createTreeBarkTexture(): THREE.CanvasTexture | null {
  const res = makeCanvas(256, 256);
  if (!res) return null;
  const { canvas, ctx } = res;
  const rng = createRng(8841);

  ctx.fillStyle = '#5c4b3c';
  ctx.fillRect(0, 0, 256, 256);

  for (let x = 0; x < 256; x += 6) {
    const dark = rng() > 0.45;
    ctx.fillStyle = dark ? 'rgba(38, 28, 20, 0.45)' : 'rgba(128, 114, 94, 0.25)';
    ctx.fillRect(x, 0, 3 + rng() * 3, 256);
  }
  for (let i = 0; i < 900; i += 1) {
    ctx.fillStyle = rng() > 0.72 ? 'rgba(72, 92, 54, 0.18)' : 'rgba(28, 20, 14, 0.24)';
    ctx.fillRect(Math.floor(rng() * 256), Math.floor(rng() * 256), 2, 8 + Math.floor(rng() * 14));
  }
  return configureTex(canvas, 2, 3, true);
}

/**
 * Authentic Bandung green + orange stripe angkot side livery.
 */
function createBandungAngkotSideTexture(routeText: string): THREE.CanvasTexture | null {
  const res = makeCanvas(512, 192);
  if (!res) return null;
  const { canvas, ctx } = res;

  ctx.fillStyle = '#0d8a55';
  ctx.fillRect(0, 0, 512, 192);

  // Upper glass windows
  ctx.fillStyle = '#1b2938';
  ctx.fillRect(24, 18, 464, 62);
  ctx.fillStyle = 'rgba(148, 197, 245, 0.22)';
  ctx.fillRect(28, 22, 456, 20);
  ctx.fillStyle = '#0a7044';
  for (const px of [150, 290, 415]) {
    ctx.fillRect(px, 16, 14, 68);
  }

  // Bandung orange stripe with yellow accent
  ctx.fillStyle = '#f97316';
  ctx.fillRect(0, 98, 512, 34);
  ctx.fillStyle = '#facc15';
  ctx.fillRect(0, 94, 512, 5);
  ctx.fillRect(0, 132, 512, 4);

  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(routeText, 256, 115);

  ctx.fillStyle = '#075835';
  ctx.fillRect(0, 152, 512, 40);

  return configureTex(canvas, 1, 1, true);
}

function createSignTexture(
  bg: string,
  border: string,
  line1: string,
  line2: string,
  textColor1 = '#ffffff',
  textColor2 = '#fde047',
  width = 512,
  height = 160
): THREE.CanvasTexture | null {
  const res = makeCanvas(width, height);
  if (!res) return null;
  const { canvas, ctx } = res;

  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);
  ctx.strokeStyle = border;
  ctx.lineWidth = 8;
  ctx.strokeRect(5, 5, width - 10, height - 10);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = textColor1;
  ctx.font = `bold ${line2 ? Math.round(height * 0.29) : Math.round(height * 0.38)}px system-ui, sans-serif`;
  ctx.fillText(line1, width / 2, line2 ? height * 0.37 : height * 0.52);

  if (line2) {
    ctx.fillStyle = textColor2;
    ctx.font = `700 ${Math.round(height * 0.175)}px system-ui, sans-serif`;
    ctx.fillText(line2, width / 2, height * 0.72);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Builds the REAL-LIFE straight Jl. Dipati Ukur corridor matching the Bandung Google Earth
 * satellite layout between Kampus Dago UNIKOM and Gedung UNIKOM (Miracle + Smart Building):
 *
 * - Straight Jl. Dipati Ukur corridor (x = -38.5, z = 4 .. 212) right outside Kampus Dago gate (z = 45.6).
 * - Realistic 1:1 distance: UNIKOM Gedung complex starts ~70m straight down Jl. Dipati Ukur (z = 116 .. 196)
 *   directly on the OPPOSITE side of the street (West side x < -47), immediately visible from Kampus Dago gate!
 * - Kampus Dago side (East side x > -30): dense continuous corridor of tall Bandung shade trees (Angsana/Mahoni)
 *   shading the sidewalk, behind which sit classic Bandung terracotta-roofed houses, student cafes/shops,
 *   gerobak jajanan, and the distinctive white hipped-roof hall right across from UNIKOM Smart Building.
 * - UNIKOM side (West side x < -47): dense Bandung ruko/warung/kosan across from Kampus Dago (z = 8..96),
 *   the real-life open lot + white-roofed hall gap (z = 96..114), then the colossal UNIKOM Miracle Building
 *   (z = 116..154) seamlessly joined to UNIKOM Gedung Baru / Smart Building 16 Lantai (z = 154..196) with
 *   its signature curved glass-ribbed front atrium facing Jl. Dipati Ukur!
 */
export function buildDagoToUnikomStreetCorridor(
  options: DagoToUnikomStreetOptions = {}
): DagoToUnikomStreetHandle {
  const { loadExternalModels = false, windTimeUniform = { value: 0 } } = options;
  const staticGroup = new THREE.Group();
  staticGroup.name = 'DagoToUnikomStreetCorridor';
  const dynamicGroup = new THREE.Group();
  dynamicGroup.name = 'DagoToUnikomStreetDynamic';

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

  const Y = COURTYARD_UPPER_Y; // 1.18m road datum
  const SW_Y = Y + 0.08; // 1.26m raised sidewalk datum

  // =========================================================================
  // 1. REALISTIC PROCEDURAL TEXTURES & PBR MATERIALS
  // =========================================================================
  const asphaltNS = createRealisticAsphaltTextures(1.6, 26);
  const pavingSidewalk = createSidewalkPavingTextures(1.2, 54);
  const pavingPlaza = createSidewalkPavingTextures(4.2, 24);
  const curbTex = trackTex(createBandungCurbTexture(68));
  const barkTex = trackTex(createTreeBarkTexture());
  const leafClusterTex = trackTex(createBotanicalLeafClusterTexture());
  const reflWindowTex = trackTex(createReflectiveWindowTexture());

  const plasterCreamTex = trackTex(createPlasterFacadeTexture('#ede5d6', 701));
  const plasterWarmTex = trackTex(createPlasterFacadeTexture('#e2ccb0', 702));
  const plasterSageTex = trackTex(createPlasterFacadeTexture('#d7e1d4', 703));
  const plasterTerracottaTex = trackTex(createPlasterFacadeTexture('#d9b69a', 704));
  const plasterWhiteTex = trackTex(createPlasterFacadeTexture('#eef1f5', 705));

  const roofTileRedTex = trackTex(createTerracottaTileTexture('#9b4528', 811));
  const roofTileDarkTex = trackTex(createTerracottaTileTexture('#733320', 812));
  const roofTileBrownTex = trackTex(createTerracottaTileTexture('#834a2e', 813));

  const rollBlueTex = trackTex(createRollingDoorTexture('#3c6288'));
  const rollGrayTex = trackTex(createRollingDoorTexture('#6b7480'));
  const rollGreenTex = trackTex(createRollingDoorTexture('#2e6c53'));
  const rollCreamTex = trackTex(createRollingDoorTexture('#948a78'));
  const angkotSideTex = trackTex(createBandungAngkotSideTexture('DIPATI UKUR - DAGO'));

  if (asphaltNS) {
    textures.push(asphaltNS.map, asphaltNS.bumpMap);
  }
  if (pavingSidewalk) {
    textures.push(pavingSidewalk.map, pavingSidewalk.bumpMap);
  }
  if (pavingPlaza) {
    textures.push(pavingPlaza.map, pavingPlaza.bumpMap);
  }

  const asphaltMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: asphaltNS?.map ?? undefined,
      bumpMap: asphaltNS?.bumpMap ?? undefined,
      bumpScale: 0.032,
      roughness: 0.88,
      metalness: 0.04,
    })
  );
  const sidewalkMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: pavingSidewalk?.map ?? undefined,
      bumpMap: pavingSidewalk?.bumpMap ?? undefined,
      bumpScale: 0.026,
      roughness: 0.85,
      metalness: 0.03,
    })
  );
  const plazaTileMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xf1f5f9,
      map: pavingPlaza?.map ?? undefined,
      bumpMap: pavingPlaza?.bumpMap ?? undefined,
      bumpScale: 0.02,
      roughness: 0.72,
      metalness: 0.06,
    })
  );
  const curbMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: curbTex ?? undefined,
      roughness: 0.86,
      metalness: 0.03,
    })
  );
  const plainConcreteMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xb6bec8, roughness: 0.9, metalness: 0.03 })
  );
  const gravelLotMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x9c988e, roughness: 0.96, metalness: 0.01 })
  );
  const redZoneMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x9f2929, roughness: 0.84, metalness: 0.04 })
  );
  const whiteLineMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.72, metalness: 0.03 })
  );
  const yellowLineMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xf5c518, roughness: 0.65, metalness: 0.05 })
  );
  const tactileYellowMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xeab308, roughness: 0.78, metalness: 0.04 })
  );
  const grassMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x3b6e2f, roughness: 0.94, metalness: 0.01 })
  );
  const soilMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x4b3c2d, roughness: 0.98, metalness: 0 })
  );
  const whiteMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xf8fafc,
      map: plasterWhiteTex ?? undefined,
      roughness: 0.64,
      metalness: 0.05,
    })
  );
  const creamFacadeMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: plasterCreamTex ?? undefined,
      roughness: 0.78,
      metalness: 0.03,
    })
  );
  const warmFacadeMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: plasterWarmTex ?? undefined,
      roughness: 0.8,
      metalness: 0.03,
    })
  );
  const sageFacadeMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: plasterSageTex ?? undefined,
      roughness: 0.8,
      metalness: 0.03,
    })
  );
  const terraFacadeMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: plasterTerracottaTex ?? undefined,
      roughness: 0.82,
      metalness: 0.03,
    })
  );
  const darkSlateMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x242c38, roughness: 0.62, metalness: 0.24 })
  );
  const grateIronMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x313842, roughness: 0.56, metalness: 0.62 })
  );
  const goldAccentMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xe6b422, roughness: 0.34, metalness: 0.72 })
  );
  const roofRedMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: roofTileRedTex ?? undefined,
      roughness: 0.86,
      metalness: 0.04,
    })
  );
  const roofDarkMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: roofTileDarkTex ?? undefined,
      roughness: 0.88,
      metalness: 0.04,
    })
  );
  const roofBrownMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: roofTileBrownTex ?? undefined,
      roughness: 0.86,
      metalness: 0.04,
    })
  );
  const zincRoofMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x8e99a6, roughness: 0.56, metalness: 0.42 })
  );
  const whiteRoofHallMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xe8edf2, roughness: 0.52, metalness: 0.16 })
  );
  const unikomBlueMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x0b4da2, roughness: 0.38, metalness: 0.22 })
  );
  const unikomDeepBlueMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x072c64, roughness: 0.42, metalness: 0.26 })
  );
  const unikomSilverRoofMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xc2cbd6, roughness: 0.48, metalness: 0.34 })
  );
  const unikomGlassMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x3b78b8,
      map: reflWindowTex ?? undefined,
      roughness: 0.14,
      metalness: 0.56,
    })
  );
  const unikomAtriumGlassMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x5ca4b8,
      map: reflWindowTex ?? undefined,
      roughness: 0.12,
      metalness: 0.44,
    })
  );
  const glassShopMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x5a7f9e,
      map: reflWindowTex ?? undefined,
      roughness: 0.16,
      metalness: 0.45,
    })
  );
  const rollingDoorMats = [rollBlueTex, rollGrayTex, rollGreenTex, rollCreamTex].map((t) =>
    trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        map: t ?? undefined,
        roughness: 0.54,
        metalness: 0.46,
      })
    )
  );
  const redAccentMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xc81e1e, roughness: 0.48, metalness: 0.12 })
  );
  const tealAccentMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x0f766e, roughness: 0.52, metalness: 0.12 })
  );
  const orangeAccentMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.54, metalness: 0.1 })
  );
  const woodMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x7c4f2b, roughness: 0.84, metalness: 0.04 })
  );
  const trunkMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xc8bdb0,
      map: barkTex ?? undefined,
      roughness: 0.94,
      metalness: 0.02,
    })
  );
  const silverPoleMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x9aa4b2, roughness: 0.36, metalness: 0.68 })
  );
  const cableBlackMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x16191f, roughness: 0.72, metalness: 0.25 })
  );
  const acUnitMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xd9dee5, roughness: 0.58, metalness: 0.24 })
  );
  const lampGlowMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfef9c3,
      emissive: 0xfef08a,
      emissiveIntensity: 0.85,
    })
  );
  const botanicalLeafMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: leafClusterTex ?? undefined,
      alphaTest: 0.38,
      side: THREE.DoubleSide,
      roughness: 0.72,
      metalness: 0.02,
    })
  );
  attachFoliageWindSway(botanicalLeafMat, windTimeUniform, 0.075);

  const makeSignMat = (
    bg: string,
    border: string,
    line1: string,
    line2: string,
    c1 = '#ffffff',
    c2 = '#fde047',
    w = 512,
    h = 160,
    emissiveBoost = 0
  ): THREE.MeshStandardMaterial => {
    const tex = trackTex(createSignTexture(bg, border, line1, line2, c1, c2, w, h));
    return trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        map: tex ?? undefined,
        roughness: 0.44,
        metalness: 0.08,
        emissive: emissiveBoost > 0 ? new THREE.Color(0xffffff) : new THREE.Color(0x000000),
        emissiveMap: emissiveBoost > 0 ? (tex ?? undefined) : undefined,
        emissiveIntensity: emissiveBoost,
      })
    );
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
    const m = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w, h, d)), mat);
    m.position.set(x, y, z);
    if (name) m.name = name;
    m.castShadow = castShadow;
    m.receiveShadow = true;
    parent.add(m);
    return m;
  };

  // =========================================================================
  // 2. KAMPUS DAGO UNIKOM MAIN GATE (x = -25..-30, z = 42.0..49.2)
  // =========================================================================
  const gateGroup = new THREE.Group();
  gateGroup.name = 'KampusDagoMainGate';

  // Asphalt driveway linking Lapang Parkir to Jl. Dipati Ukur
  addBox(gateGroup, 8.8, 0.06, 7.6, -29.2, Y + 0.01, 45.6, asphaltMat);
  // Subtle speed bump at campus exit
  addBox(gateGroup, 0.55, 0.07, 6.8, -26.8, Y + 0.045, 45.6, yellowLineMat);
  addBox(gateGroup, 0.25, 0.072, 6.8, -26.8, Y + 0.046, 45.6, darkSlateMat);

  for (const pz of [42.0, 49.2]) {
    addBox(gateGroup, 1.05, 0.55, 1.05, -26.2, Y + 0.275, pz, darkSlateMat);
    addBox(gateGroup, 0.88, 3.6, 0.88, -26.2, Y + 2.35, pz, whiteMat, undefined, true);
    addBox(gateGroup, 0.94, 0.65, 0.94, -26.2, Y + 3.55, pz, unikomBlueMat);
    addBox(gateGroup, 1.06, 0.16, 1.06, -26.2, Y + 4.22, pz, unikomDeepBlueMat);
  }
  addBox(gateGroup, 0.72, 1.15, 8.2, -26.2, Y + 4.65, 45.6, unikomBlueMat, undefined, true);
  addBox(gateGroup, 0.82, 0.14, 8.38, -26.2, Y + 5.26, 45.6, whiteMat);

  const gateSignMat = makeSignMat(
    '#0b4da2',
    '#ffffff',
    'UNIKOM — KAMPUS DAGO',
    'JL. DIPATI UKUR • ← GEDUNG UNIKOM 70m',
    '#ffffff',
    '#fde047',
    768,
    176
  );
  const gateSignW = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(7.2, 0.96)), gateSignMat);
  gateSignW.position.set(-26.58, Y + 4.66, 45.6);
  gateSignW.rotation.y = -Math.PI / 2;
  gateGroup.add(gateSignW);

  const gateSignE = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(7.2, 0.96)), gateSignMat);
  gateSignE.position.set(-25.82, Y + 4.66, 45.6);
  gateSignE.rotation.y = Math.PI / 2;
  gateGroup.add(gateSignE);

  // Green Bandung street direction signpost at Kampus Dago corner
  const duCornerPole = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.055, 0.065, 3.8, 10)),
    silverPoleMat
  );
  duCornerPole.position.set(-30.5, SW_Y + 1.9, 50.6);
  gateGroup.add(duCornerPole);
  const duCornerSignMat = makeSignMat(
    '#14532d',
    '#ffffff',
    'JL. DIPATI UKUR',
    '← GEDUNG UNIKOM 70m',
    '#ffffff',
    '#fde047',
    512,
    144
  );
  const duCornerBoard = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.08, 0.78, 2.1)),
    [duCornerSignMat, duCornerSignMat, darkSlateMat, darkSlateMat, darkSlateMat, darkSlateMat]
  );
  duCornerBoard.position.set(-30.5, SW_Y + 3.45, 51.3);
  gateGroup.add(duCornerBoard);
  staticGroup.add(gateGroup);

  // =========================================================================
  // 3. STRAIGHT JL. DIPATI UKUR ROADWAY, SIDEWALKS, KANSTIN & ZEBRA CROSSINGS
  //    (x = -38.5 center, z = 4 .. 212 — EXACT 1:1 satellite layout!)
  // =========================================================================
  const roadGroup = new THREE.Group();
  roadGroup.name = 'JlDipatiUkurStraightCorridor';

  // Main straight Jl. Dipati Ukur asphalt (10.4m wide, 208m long)
  addBox(roadGroup, 10.4, 0.16, 208.0, -38.5, Y - 0.08, 108.0, asphaltMat);

  // Split earth/urban ground skirt strictly OUTSIDE Lab & Lower Courtyard (never overlaps x > -29.8, z < 62.5!)
  addBox(roadGroup, 75.2, 0.14, 220.0, -67.4, Y - 0.16, 110.0, plainConcreteMat);
  addBox(roadGroup, 47.8, 0.14, 157.5, -5.9, Y - 0.16, 141.25, plainConcreteMat);

  // West sidewalk (UNIKOM Gedung side: x = -47.2 .. -43.7)
  addBox(roadGroup, 3.5, 0.16, 204.0, -45.45, SW_Y - 0.08, 107.0, sidewalkMat);
  // East sidewalk (Kampus Dago side: x = -33.3 .. -29.8, split around gate z = 42.0..49.2)
  addBox(roadGroup, 3.5, 0.16, 36.2, -31.55, SW_Y - 0.08, 23.9, sidewalkMat);
  addBox(roadGroup, 3.5, 0.16, 159.8, -31.55, SW_Y - 0.08, 129.1, sidewalkMat);

  // Authentic Bandung black-and-white painted curbs (kanstin hitam-putih)
  addBox(roadGroup, 0.24, 0.18, 204.0, -43.7, SW_Y - 0.07, 107.0, curbMat);
  addBox(roadGroup, 0.24, 0.18, 36.2, -33.3, SW_Y - 0.07, 23.9, curbMat);
  addBox(roadGroup, 0.24, 0.18, 159.8, -33.3, SW_Y - 0.07, 129.1, curbMat);

  // Yellow tactile guiding blocks along both sidewalks
  addBox(roadGroup, 0.32, 0.014, 198.0, -45.2, SW_Y + 0.008, 107.0, tactileYellowMat);
  addBox(roadGroup, 0.32, 0.014, 34.0, -31.8, SW_Y + 0.008, 23.9, tactileYellowMat);
  addBox(roadGroup, 0.32, 0.014, 155.0, -31.8, SW_Y + 0.008, 129.1, tactileYellowMat);

  // Roadside steel drainage grates (selokan Bandung) every 14m
  for (let gz = 14; gz <= 200; gz += 14) {
    if (gz >= 41 && gz <= 50) continue;
    addBox(roadGroup, 0.44, 0.02, 0.88, -33.55, Y + 0.012, gz, grateIronMat);
    addBox(roadGroup, 0.44, 0.02, 0.88, -43.45, Y + 0.012, gz, grateIronMat);
  }

  // Cast-iron Bandung sidewalk bollards with gold ball tops
  const bollardPostGeo = trackGeo(new THREE.CylinderGeometry(0.055, 0.068, 0.78, 8));
  const bollardCapGeo = trackGeo(new THREE.SphereGeometry(0.072, 8, 6));
  const addBollard = (bx: number, bz: number) => {
    const post = new THREE.Mesh(bollardPostGeo, darkSlateMat);
    post.position.set(bx, SW_Y + 0.39, bz);
    const cap = new THREE.Mesh(bollardCapGeo, goldAccentMat);
    cap.position.set(bx, SW_Y + 0.81, bz);
    roadGroup.add(post, cap);
  };
  for (let bz = 18; bz <= 198; bz += 8.5) {
    if (bz >= 40 && bz <= 51) continue;
    addBollard(-33.0, bz);
    if (bz < 126 || bz > 186) {
      addBollard(-44.0, bz);
    }
  }

  // White edge lines & dashed/double-yellow centerline markings on Jl. Dipati Ukur
  addBox(roadGroup, 0.14, 0.008, 202.0, -43.05, Y + 0.006, 107.0, whiteLineMat);
  addBox(roadGroup, 0.14, 0.008, 202.0, -33.95, Y + 0.006, 107.0, whiteLineMat);
  for (let dz = 10; dz <= 112; dz += 6.2) {
    addBox(roadGroup, 0.16, 0.008, 3.0, -38.5, Y + 0.006, dz, whiteLineMat);
  }
  // Solid double yellow line in front of UNIKOM Gedung complex (no-overtaking campus zone)
  addBox(roadGroup, 0.13, 0.008, 84.0, -38.68, Y + 0.006, 158.0, yellowLineMat);
  addBox(roadGroup, 0.13, 0.008, 84.0, -38.32, Y + 0.006, 158.0, yellowLineMat);

  // Directional lane arrows painted on asphalt
  const addRoadArrow = (ax: number, az: number, dirZ: 1 | -1) => {
    addBox(roadGroup, 0.24, 0.008, 2.3, ax, Y + 0.006, az, whiteLineMat);
    const tip = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.46, 0.9, 3)), whiteLineMat);
    tip.rotation.x = dirZ === 1 ? Math.PI / 2 : -Math.PI / 2;
    tip.scale.set(1, 1, 0.04);
    tip.position.set(ax, Y + 0.007, az + dirZ * 1.45);
    roadGroup.add(tip);
  };
  for (const az of [32, 76, 114, 144, 186]) {
    addRoadArrow(-36.0, az, 1);
    addRoadArrow(-41.0, az + 6, -1);
  }

  // Zebra crossing #1 near Kampus Dago gate (z = 52..55.8)
  for (let i = -4; i <= 4; i += 1) {
    addBox(roadGroup, 0.54, 0.01, 3.4, -38.5 + i * 1.02, Y + 0.007, 53.8, whiteLineMat);
  }

  // Zebra crossing #2: Red-tinted ZONA SELAMAT KAMPUS right in front of UNIKOM Gedung (z = 152..159)
  addBox(roadGroup, 10.2, 0.008, 6.8, -38.5, Y + 0.005, 155.5, redZoneMat);
  for (let i = -4; i <= 4; i += 1) {
    addBox(roadGroup, 0.56, 0.011, 3.8, -38.5 + i * 1.02, Y + 0.008, 155.5, whiteLineMat);
  }
  const zonaSignMat = makeSignMat(
    '#b91c1c',
    '#ffffff',
    'ZONA SELAMAT KAMPUS',
    'UNIKOM • KURANGI KECEPATAN',
    '#ffffff',
    '#fde047',
    512,
    140
  );
  for (const [zx, zz] of [
    [-32.2, 148.5],
    [-44.8, 162.5],
  ] as const) {
    const zp = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.045, 0.055, 3.1, 8)), silverPoleMat);
    zp.position.set(zx, SW_Y + 1.55, zz);
    roadGroup.add(zp);
    const zBoard = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(1.45, 0.48, 0.06)),
      [darkSlateMat, darkSlateMat, darkSlateMat, darkSlateMat, zonaSignMat, zonaSignMat]
    );
    zBoard.position.set(zx, SW_Y + 2.95, zz);
    roadGroup.add(zBoard);
  }

  staticGroup.add(roadGroup);

  // =========================================================================
  // 4. HELPER BUILDERS: REALISTIC BANDUNG RUKO / WARUNG & HERITAGE HOUSES
  // =========================================================================
  interface BandungShophouseSpec {
    x: number;
    z: number;
    w: number; // footprint along X
    h: number;
    d: number; // frontage along Z
    facing: 'east' | 'west';
    facadeMat: THREE.Material;
    roofMat: THREE.Material;
    awningMat: THREE.Material;
    shutterIdx: number;
    signBg: string;
    signBorder: string;
    line1: string;
    line2: string;
    name?: string;
  }

  const buildBandungShophouse = (parent: THREE.Object3D, s: BandungShophouseSpec) => {
    const g = new THREE.Group();
    if (s.name) g.name = s.name;
    g.position.set(s.x, SW_Y, s.z);
    const dirX = s.facing === 'east' ? 1 : -1;
    const faceX = dirX * (s.w * 0.5);

    // Main masonry body + concrete plinth + floor slab ledges
    addBox(g, s.w, 0.35, s.d, 0, 0.175, 0, darkSlateMat);
    addBox(g, s.w, s.h, s.d, 0, s.h * 0.5, 0, s.facadeMat, undefined, true);
    addBox(g, s.w + 0.18, 0.24, s.d + 0.18, 0, 3.65, 0, plainConcreteMat);
    if (s.h > 6.4) {
      addBox(g, s.w + 0.18, 0.22, s.d + 0.18, 0, 6.75, 0, plainConcreteMat);
    }

    // Corner vertical pilasters along frontage
    for (const pz of [-s.d * 0.47, s.d * 0.47]) {
      addBox(g, 0.28, s.h, 0.32, faceX + dirX * 0.06, s.h * 0.5, pz, whiteMat);
    }

    // Pitched Bandung terracotta/zinc roof (matching satellite overhead roofs!)
    const roofPeak = new THREE.Mesh(
      trackGeo(new THREE.ConeGeometry(Math.max(s.w, s.d) * 0.68, 2.4, 4)),
      s.roofMat
    );
    roofPeak.rotation.y = Math.PI / 4;
    roofPeak.scale.set(
      (s.w * 1.06) / Math.max(s.w, s.d),
      1,
      (s.d * 1.04) / Math.max(s.w, s.d)
    );
    roofPeak.position.set(0, s.h + 1.15, 0);
    roofPeak.castShadow = true;
    g.add(roofPeak);

    // Ground-floor rolling door & glass vitrine
    const shutterMat = rollingDoorMats[s.shutterIdx % rollingDoorMats.length];
    addBox(g, 0.1, 2.7, s.d * 0.46, faceX + dirX * 0.05, 1.48, -s.d * 0.18, shutterMat);
    addBox(g, 0.1, 2.4, s.d * 0.32, faceX + dirX * 0.05, 1.4, s.d * 0.25, glassShopMat);
    addBox(g, 0.16, 2.52, 0.08, faceX + dirX * 0.08, 1.4, s.d * 0.09, darkSlateMat);

    // Sloped Bandung corrugated shop awning + steel support struts
    const awning = addBox(g, 1.5, 0.11, s.d * 0.94, faceX + dirX * 0.72, 3.22, 0, s.awningMat);
    awning.rotation.z = dirX * -0.18;
    for (const az of [-s.d * 0.4, s.d * 0.4]) {
      const strut = addBox(g, 1.35, 0.045, 0.045, faceX + dirX * 0.65, 2.86, az, darkSlateMat);
      strut.rotation.z = dirX * 0.36;
    }

    // Upper floor architectural windows + wall-mounted AC condenser units
    const floors = s.h >= 7.6 ? [5.1, 7.8] : [5.1];
    const winCount = Math.max(2, Math.floor(s.d / 2.8));
    for (const fy of floors) {
      for (let i = 0; i < winCount; i += 1) {
        const wz = -s.d * 0.32 + (winCount === 1 ? 0 : (i / (winCount - 1)) * s.d * 0.64);
        addBox(g, 0.14, 1.56, 1.36, faceX + dirX * 0.04, fy, wz, darkSlateMat);
        addBox(g, 0.17, 1.38, 1.18, faceX + dirX * 0.05, fy, wz, glassShopMat);
        addBox(g, 0.26, 0.09, 1.48, faceX + dirX * 0.11, fy - 0.82, wz, plainConcreteMat);
      }
      // Outdoor AC condenser unit
      const acZ = s.d * 0.38;
      addBox(g, 0.34, 0.52, 0.68, faceX + dirX * 0.2, fy - 0.5, acZ, acUnitMat);
      addBox(g, 0.05, 0.36, 0.36, faceX + dirX * 0.37, fy - 0.5, acZ - 0.1, darkSlateMat);
    }

    // Shopfront signboard facing Jl. Dipati Ukur
    const signMat = makeSignMat(s.signBg, s.signBorder, s.line1, s.line2);
    const signBoard = new THREE.Mesh(
      trackGeo(new THREE.PlaneGeometry(Math.min(s.d * 0.84, 6.2), 0.96)),
      signMat
    );
    signBoard.position.set(faceX + dirX * 1.42, 3.74, 0);
    signBoard.rotation.y = dirX === 1 ? Math.PI / 2 : -Math.PI / 2;
    g.add(signBoard);

    parent.add(g);
  };

  /**
   * Builds a classic Bandung tiled-roof colonial/residential house behind a low garden fence
   * (matches the terracotta-roofed houses along the Kampus Dago side of Jl. Dipati Ukur!).
   */
  const buildBandungHouse = (
    parent: THREE.Object3D,
    x: number,
    z: number,
    w: number,
    h: number,
    d: number,
    facadeMat: THREE.Material,
    roofMat: THREE.Material,
    facing: 'west' | 'east' = 'west'
  ) => {
    const g = new THREE.Group();
    g.position.set(x, SW_Y, z);
    const dirX = facing === 'west' ? -1 : 1;
    const frontX = dirX * (w * 0.5);

    // Front garden lawn & low Bandung stone wall fence facing the sidewalk
    addBox(g, w + 4.0, 0.08, d + 1.6, dirX * 1.5, 0.04, 0, grassMat);
    addBox(g, 0.26, 1.35, d * 0.58, frontX + dirX * 3.1, 0.68, -d * 0.2, plainConcreteMat);
    addBox(g, 0.26, 1.35, d * 0.16, frontX + dirX * 3.1, 0.68, d * 0.42, plainConcreteMat);
    // Iron gate bars
    addBox(g, 0.12, 1.3, d * 0.24, frontX + dirX * 3.1, 0.66, d * 0.22, darkSlateMat);

    // Main house masonry & veranda porch
    addBox(g, w, h, d, 0, h * 0.5, 0, facadeMat, undefined, true);
    addBox(g, 2.2, 0.22, d * 0.72, frontX + dirX * 1.0, 0.12, 0, plazaTileMat);
    for (const pz of [-d * 0.3, 0, d * 0.3]) {
      addBox(g, 0.24, 3.1, 0.24, frontX + dirX * 1.85, 1.55, pz, whiteMat);
    }
    const porchRoof = addBox(g, 2.6, 0.14, d * 0.78, frontX + dirX * 1.15, 3.25, 0, roofMat);
    porchRoof.rotation.z = dirX * 0.16;

    // Pitched Bandung hipped terracotta roof
    const hipRoof = new THREE.Mesh(
      trackGeo(new THREE.ConeGeometry(Math.max(w, d) * 0.74, 3.3, 4)),
      roofMat
    );
    hipRoof.rotation.y = Math.PI / 4;
    hipRoof.scale.set((w * 1.12) / Math.max(w, d), 1, (d * 1.08) / Math.max(w, d));
    hipRoof.position.set(0, h + 1.58, 0);
    hipRoof.castShadow = true;
    g.add(hipRoof);

    // Wooden door & mullioned windows
    addBox(g, 0.12, 2.2, 1.1, frontX + dirX * 0.05, 1.2, 0, woodMat);
    for (const wz of [-d * 0.26, d * 0.26]) {
      addBox(g, 0.14, 1.45, 1.2, frontX + dirX * 0.05, 1.85, wz, whiteMat);
      addBox(g, 0.17, 1.24, 1.0, frontX + dirX * 0.06, 1.85, wz, glassShopMat);
    }

    parent.add(g);
  };

  // =========================================================================
  // 5. WEST SIDE NORTH OF UNIKOM (z = 8 .. 114, x < -47.2)
  //    Directly across from Kampus Dago: tight row of Bandung ruko, warung,
  //    kosan, kampung rooftops behind them, + open parking lot & white shed
  //    right before UNIKOM Gedung (EXACTLY like the satellite photo!)
  // =========================================================================
  const westBuildings = new THREE.Group();
  westBuildings.name = 'DipatiUkurWestRukoRow';

  const westRukos: BandungShophouseSpec[] = [
    {
      x: -53.2,
      z: 14.5,
      w: 11.2,
      h: 7.4,
      d: 10.6,
      facing: 'east',
      facadeMat: creamFacadeMat,
      roofMat: roofRedMat,
      awningMat: unikomBlueMat,
      shutterIdx: 0,
      signBg: '#1e3a8a',
      signBorder: '#facc15',
      line1: 'FOTOKOPI & PRINT 24 JAM',
      line2: 'JILID SKRIPSI • PLOTTER A0',
    },
    {
      x: -53.0,
      z: 25.5,
      w: 10.8,
      h: 6.2,
      d: 10.4,
      facing: 'east',
      facadeMat: warmFacadeMat,
      roofMat: roofDarkMat,
      awningMat: redAccentMat,
      shutterIdx: 1,
      signBg: '#991b1b',
      signBorder: '#fde047',
      line1: 'WARUNG NASI & AYAM GEPREK',
      line2: 'PRASMANAN MAHASISWA DU',
    },
    {
      x: -53.2,
      z: 36.2,
      w: 11.2,
      h: 7.2,
      d: 10.2,
      facing: 'east',
      facadeMat: sageFacadeMat,
      roofMat: roofBrownMat,
      awningMat: tealAccentMat,
      shutterIdx: 2,
      signBg: '#065f46',
      signBorder: '#a7f3d0',
      line1: 'DU-MART & KIOS PULSA',
      line2: 'MINIMARKET • ATM • KOPI',
    },
    {
      x: -53.4,
      z: 47.0,
      w: 11.6,
      h: 8.2,
      d: 10.6,
      facing: 'east',
      facadeMat: creamFacadeMat,
      roofMat: roofRedMat,
      awningMat: orangeAccentMat,
      shutterIdx: 3,
      signBg: '#7c2d12',
      signBorder: '#fdba74',
      line1: 'KEDAI KOPI & WARMINDO DU',
      line2: 'SEBERANG KAMPUS DAGO UNIKOM',
    },
    {
      x: -53.0,
      z: 58.2,
      w: 10.8,
      h: 6.8,
      d: 10.8,
      facing: 'east',
      facadeMat: terraFacadeMat,
      roofMat: roofDarkMat,
      awningMat: unikomBlueMat,
      shutterIdx: 0,
      signBg: '#0f172a',
      signBorder: '#38bdf8',
      line1: 'SERVICE LAPTOP & HP',
      line2: 'AKSESORIS • INSTALL OS',
    },
    {
      x: -53.2,
      z: 69.2,
      w: 11.2,
      h: 7.8,
      d: 10.4,
      facing: 'east',
      facadeMat: warmFacadeMat,
      roofMat: zincRoofMat,
      awningMat: redAccentMat,
      shutterIdx: 1,
      signBg: '#b91c1c',
      signBorder: '#ffffff',
      line1: 'BAKSO MALANG & MIE AYAM',
      line2: 'JL. DIPATI UKUR BANDUNG',
    },
    {
      x: -53.0,
      z: 80.0,
      w: 10.8,
      h: 6.6,
      d: 10.4,
      facing: 'east',
      facadeMat: creamFacadeMat,
      roofMat: roofBrownMat,
      awningMat: tealAccentMat,
      shutterIdx: 2,
      signBg: '#1e293b',
      signBorder: '#facc15',
      line1: 'KOST PUTRA/PUTRI & LAUNDRY',
      line2: 'DEKAT GEDUNG UNIKOM',
    },
    {
      x: -53.2,
      z: 90.4,
      w: 11.2,
      h: 7.0,
      d: 9.6,
      facing: 'east',
      facadeMat: sageFacadeMat,
      roofMat: roofRedMat,
      awningMat: orangeAccentMat,
      shutterIdx: 3,
      signBg: '#14532d',
      signBorder: '#fef08a',
      line1: 'KANTIN & WARUNG PADANG DU',
      line2: 'SAMPING GEDUNG UNIKOM',
    },
  ];
  westRukos.forEach((spec) => buildBandungShophouse(westBuildings, spec));

  // Dense background Bandung residential terracotta-roofed houses behind the West ruko row (just like satellite photo!)
  const bgRng = createRng(9412);
  for (let bz = 14; bz <= 94; bz += 11.5) {
    for (const bx of [-68, -81]) {
      const h = 5.2 + bgRng() * 3.4;
      const w = 9.0 + bgRng() * 2.2;
      const d = 8.4 + bgRng() * 2.0;
      const rm = bgRng() > 0.5 ? roofRedMat : bgRng() > 0.5 ? roofDarkMat : roofBrownMat;
      const fm = bgRng() > 0.5 ? creamFacadeMat : warmFacadeMat;
      addBox(westBuildings, w, h, d, bx, SW_Y + h * 0.5, bz + (bgRng() - 0.5) * 2.5, fm);
      const rPeak = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(w * 0.72, 2.5, 4)), rm);
      rPeak.rotation.y = Math.PI / 4;
      rPeak.position.set(bx, SW_Y + h + 1.2, bz + (bgRng() - 0.5) * 2.5);
      westBuildings.add(rPeak);
    }
  }

  // Real-life open concrete/gravel lot + angled silver-white roof hall right north of UNIKOM (z = 96..115)!
  const openLotGroup = new THREE.Group();
  openLotGroup.name = 'UnikomNorthParkingGapLot';
  addBox(openLotGroup, 16.0, 0.14, 19.0, -55.4, SW_Y - 0.04, 105.5, gravelLotMat);
  // Low concrete wall & open chain-link gate along sidewalk
  addBox(openLotGroup, 0.3, 1.2, 6.2, -47.4, SW_Y + 0.6, 98.5, plainConcreteMat);
  addBox(openLotGroup, 0.3, 1.2, 5.2, -47.4, SW_Y + 0.6, 112.4, plainConcreteMat);
  // Long white-roofed warehouse/hall sitting diagonally behind the lot (clearly visible in satellite photo!)
  const whiteShed = new THREE.Group();
  whiteShed.position.set(-70.0, SW_Y, 104.5);
  whiteShed.rotation.y = 0.24;
  addBox(whiteShed, 9.5, 5.6, 22.0, 0, 2.8, 0, creamFacadeMat, undefined, true);
  const shedRoof = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.1, 6.8, 22.4, 4)),
    whiteRoofHallMat
  );
  shedRoof.rotation.x = Math.PI / 2;
  shedRoof.rotation.z = Math.PI / 4;
  shedRoof.scale.set(1.0, 1, 0.32);
  shedRoof.position.set(0, 6.4, 0);
  whiteShed.add(shedRoof);
  openLotGroup.add(whiteShed);
  westBuildings.add(openLotGroup);

  staticGroup.add(westBuildings);

  // =========================================================================
  // 6. MASSIVE UNIKOM GEDUNG COMPLEX ON WEST SIDE OF JL. DIPATI UKUR
  //    (z = 116 .. 196, x = -47.2 .. -94 — ONLY ~70m FROM KAMPUS DAGO GATE!)
  //    Matches the exact satellite footprint:
  //    - North Block (z = 116..154): UNIKOM Gedung Utama / Miracle Building
  //    - South Block (z = 154..196): UNIKOM Gedung Baru / Smart Building 16 Lantai
  //      with iconic curved glass-ribbed front atrium facing Jl. Dipati Ukur!
  // =========================================================================
  const unikomMainGroup = new THREE.Group();
  unikomMainGroup.name = 'GedungBaruUnikomSmartBuilding';

  // Wide elevated granite campus plaza along entire 80m UNIKOM street frontage
  addBox(unikomMainGroup, 14.0, 0.16, 82.0, -54.0, SW_Y - 0.08, 156.0, plazaTileMat);
  // Subtle perimeter campus planter & blue-white curb
  addBox(unikomMainGroup, 1.4, 0.44, 18.0, -48.2, SW_Y + 0.22, 125.0, whiteMat);
  addBox(unikomMainGroup, 1.1, 0.48, 17.6, -48.2, SW_Y + 0.25, 125.0, grassMat);
  addBox(unikomMainGroup, 1.4, 0.44, 14.0, -48.2, SW_Y + 0.22, 188.0, whiteMat);
  addBox(unikomMainGroup, 1.1, 0.48, 13.6, -48.2, SW_Y + 0.25, 188.0, grassMat);

  // -------------------------------------------------------------------------
  // 6A. NORTH BLOCK (z = 116 .. 154): UNIKOM GEDUNG UTAMA / MIRACLE BUILDING
  //     (Stepped silver-roofed 7-story academic wings + inner notch, matching top of satellite red box!)
  // -------------------------------------------------------------------------
  const miracleGroup = new THREE.Group();
  miracleGroup.name = 'UnikomMiracleWing';

  // Front street-facing 6-story academic wing (z = 117..152, x = -56..-70)
  addBox(miracleGroup, 14.0, 22.5, 34.0, -63.0, SW_Y + 11.25, 134.5, whiteMat, undefined, true);
  // Deep rear stepped wing behind lightwell notch (matching satellite stepped silver roof!)
  addBox(miracleGroup, 16.0, 26.5, 36.0, -82.0, SW_Y + 13.25, 135.5, whiteMat, undefined, true);
  // Connecting central skybridge core
  addBox(miracleGroup, 9.0, 20.5, 12.0, -72.0, SW_Y + 10.25, 128.0, unikomBlueMat);
  // Silver-grey terraced mechanical roofs
  addBox(miracleGroup, 14.6, 0.65, 34.6, -63.0, SW_Y + 22.8, 134.5, unikomSilverRoofMat);
  addBox(miracleGroup, 16.6, 0.75, 36.6, -82.0, SW_Y + 26.8, 135.5, unikomSilverRoofMat);
  // Stepped rooftop cooling units / penthouses
  for (let i = 0; i < 3; i += 1) {
    addBox(miracleGroup, 4.4, 2.2, 5.2, -82.0, SW_Y + 28.2, 124.0 + i * 11.0, unikomSilverRoofMat);
  }

  // Horizontal blue-glass ribbon windows & crisp white slab louvers facing Jl. Dipati Ukur (+X)
  for (let floor = 0; floor < 6; floor += 1) {
    const fy = SW_Y + 2.4 + floor * 3.45;
    addBox(miracleGroup, 0.22, 1.95, 31.2, -55.92, fy, 134.5, unikomGlassMat);
    addBox(miracleGroup, 0.42, 0.36, 33.4, -55.82, fy + 1.15, 134.5, whiteMat);
  }
  // Vertical UNIKOM blue accent columns along Miracle facade
  for (const mz of [118.2, 129.0, 140.0, 150.8]) {
    addBox(miracleGroup, 0.6, 22.6, 1.25, -55.75, SW_Y + 11.3, mz, unikomBlueMat);
  }
  // Miracle Building street-facing signage
  const miracleSignMat = makeSignMat(
    '#0b4da2',
    '#ffffff',
    'UNIKOM — KAMPUS I (MIRACLE)',
    'JL. DIPATI UKUR NO. 112 - 114',
    '#ffffff',
    '#fde047',
    768,
    160
  );
  const miracleSign = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(16.0, 2.3)), miracleSignMat);
  miracleSign.position.set(-55.4, SW_Y + 21.1, 134.5);
  miracleSign.rotation.y = Math.PI / 2;
  miracleGroup.add(miracleSign);

  // Ground-floor covered drop-off portico for Miracle entrance
  addBox(miracleGroup, 4.8, 0.35, 11.0, -53.6, SW_Y + 4.2, 136.0, unikomBlueMat);
  for (const pz of [131.0, 141.0]) {
    addBox(miracleGroup, 0.55, 4.2, 0.55, -51.5, SW_Y + 2.1, pz, whiteMat);
  }
  unikomMainGroup.add(miracleGroup);

  // -------------------------------------------------------------------------
  // 6B. SOUTH BLOCK (z = 154 .. 196): UNIKOM GEDUNG BARU (SMART BUILDING 16 LANTAI)
  //     Matches the iconic curved glass-ribbed front atrium + soaring 16-story blue glass tower
  //     seen in the bottom half of the user's satellite photo!
  // -------------------------------------------------------------------------
  const towerH = 54.0; // Authentic soaring 16-story Bandung skyline landmark!
  const towerCenterZ = 175.0;

  // Main 16-story Smart Building Tower Core (x = -65..-89, z = 157..193)
  addBox(
    unikomMainGroup,
    24.0,
    towerH,
    36.0,
    -77.0,
    SW_Y + towerH * 0.5,
    towerCenterZ,
    unikomGlassMat,
    'UnikomSmartBuildingTowerCore',
    true
  );

  // Crisp white architectural floor spandrels across all 16 stories
  for (let floor = 1; floor <= 16; floor += 1) {
    const fy = SW_Y + floor * 3.32;
    addBox(unikomMainGroup, 24.55, 0.36, 36.55, -77.0, fy, towerCenterZ, whiteMat);
  }

  // Deep UNIKOM-blue corner structural shear walls & bold white horizontal ribs
  for (const tz of [157.5, 192.5]) {
    addBox(unikomMainGroup, 25.0, towerH + 1.2, 1.8, -77.0, SW_Y + towerH * 0.5 + 0.6, tz, whiteMat);
    addBox(unikomMainGroup, 25.2, towerH + 0.6, 0.9, -77.0, SW_Y + towerH * 0.5 + 0.3, tz, unikomBlueMat);
  }
  // Vertical glass curtain mullions facing Jl. Dipati Ukur (+X)
  for (let mz = 161; mz <= 189; mz += 4.6) {
    addBox(unikomMainGroup, 0.45, towerH, 0.42, -64.85, SW_Y + towerH * 0.5, mz, whiteMat);
  }

  // Stepped rooftop crown, helipad/mechanical core & glowing UNIKOM SKY SIGN
  addBox(unikomMainGroup, 25.2, 1.6, 37.2, -77.0, SW_Y + towerH + 0.8, towerCenterZ, unikomDeepBlueMat);
  addBox(unikomMainGroup, 16.0, 3.8, 22.0, -79.0, SW_Y + towerH + 3.4, towerCenterZ, unikomSilverRoofMat);
  addBox(unikomMainGroup, 16.6, 0.7, 22.6, -79.0, SW_Y + towerH + 5.4, towerCenterZ, unikomBlueMat);

  // Iconic glowing rooftop 'UNIKOM' sign visible all the way from Kampus Dago gate!
  const skySignMat = makeSignMat(
    '#072c64',
    '#60a5fa',
    'UNIKOM',
    'UNIVERSITAS KOMPUTER INDONESIA • SMART BUILDING',
    '#ffffff',
    '#fde047',
    1024,
    240,
    0.26
  );
  const skySignEast = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(24.0, 4.8)), skySignMat);
  skySignEast.position.set(-64.3, SW_Y + towerH - 2.6, towerCenterZ);
  skySignEast.rotation.y = Math.PI / 2;
  unikomMainGroup.add(skySignEast);

  // North-facing tower crown sign so players walking DOWN Jl. Dipati Ukur from Kampus Dago
  // IMMEDIATELY see "UNIKOM" towering straight ahead down the street!!
  const skySignNorth = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(18.0, 4.2)), skySignMat);
  skySignNorth.position.set(-75.5, SW_Y + towerH - 2.4, 156.4);
  skySignNorth.rotation.y = Math.PI;
  unikomMainGroup.add(skySignNorth);

  // SIGNATURE CURVED GLASS-RIBBED FRONT ATRIUM WING (x = -54..-65, z = 158..192)
  // Matches the exact curved ribbed translucent glass structure along the street in the satellite photo!
  const atriumSegments = 9;
  const atriumSpanZ = 34.0;
  const atriumStartZ = 158.0;
  const atriumH = 15.8;
  for (let i = 0; i < atriumSegments; i += 1) {
    const t0 = i / atriumSegments;
    const t1 = (i + 1) / atriumSegments;
    const tm = (t0 + t1) * 0.5;
    const segZ = atriumStartZ + tm * atriumSpanZ;
    const segLen = atriumSpanZ / atriumSegments + 0.12;
    // Gentle outward bow toward Jl. Dipati Ukur (+X) peaking at center (exact satellite silhouette!)
    const bowX = Math.sin(tm * Math.PI) * 3.1;
    const frontX = -57.2 + bowX;

    // Glass curtain segment
    addBox(unikomMainGroup, 0.35, atriumH, segLen, frontX, SW_Y + atriumH * 0.5, segZ, unikomAtriumGlassMat);
    // White steel exterior structural rib fin (creating the distinctive ribbed glass look from street & air!)
    addBox(unikomMainGroup, 1.25, atriumH + 0.6, 0.34, frontX + 0.3, SW_Y + atriumH * 0.5 + 0.2, segZ - segLen * 0.48, whiteMat);
    // Curved ribbed glass roof deck bridging atrium back to tower
    const depthToTower = -frontX - 64.5;
    addBox(
      unikomMainGroup,
      Math.abs(depthToTower) + 1.2,
      0.38,
      segLen,
      (frontX - 64.5) * 0.5,
      SW_Y + atriumH + 0.1,
      segZ,
      unikomAtriumGlassMat
    );
    // White roof skylight ribs visible from above & street angle
    addBox(
      unikomMainGroup,
      Math.abs(depthToTower) + 1.5,
      0.52,
      0.28,
      (frontX - 64.5) * 0.5,
      SW_Y + atriumH + 0.22,
      segZ - segLen * 0.48,
      whiteMat
    );
  }
  // Horizontal atrium facade mullions
  for (let ay = 3.6; ay <= 14.4; ay += 3.6) {
    addBox(unikomMainGroup, 0.55, 0.24, 33.4, -55.4, SW_Y + ay, 175.0, whiteMat);
  }

  // Grand Smart Building Entrance Canopy & Double Glass Doors facing Jl. Dipati Ukur (+X)
  addBox(unikomMainGroup, 5.8, 0.42, 12.6, -52.2, SW_Y + 4.45, 175.0, unikomDeepBlueMat, undefined, true);
  addBox(unikomMainGroup, 5.95, 0.14, 12.8, -52.2, SW_Y + 4.72, 175.0, whiteMat);
  for (const cz of [169.4, 180.6]) {
    addBox(unikomMainGroup, 0.55, 4.45, 0.55, -49.7, SW_Y + 2.22, cz, whiteMat);
  }
  const lobbySignMat = makeSignMat(
    '#0b4da2',
    '#ffffff',
    'UNIKOM SMART BUILDING',
    'UNIVERSITAS KOMPUTER INDONESIA • JL. DIPATI UKUR 116',
    '#ffffff',
    '#fde047',
    768,
    144
  );
  const lobbySign = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(10.8, 1.15)), lobbySignMat);
  lobbySign.position.set(-49.28, SW_Y + 4.5, 175.0);
  lobbySign.rotation.y = Math.PI / 2;
  unikomMainGroup.add(lobbySign);

  // Iconic Granite Streetfront Monument Sign at UNIKOM Front Plaza (z = 148, x = -48.6)
  addBox(unikomMainGroup, 0.9, 0.42, 6.2, -48.6, SW_Y + 0.21, 148.0, darkSlateMat);
  addBox(unikomMainGroup, 0.62, 1.85, 5.6, -48.6, SW_Y + 1.32, 148.0, whiteMat, 'UnikomMonumentSign', true);
  const monSignMat = makeSignMat(
    '#0b4da2',
    '#fde047',
    'UNIKOM',
    'UNIVERSITAS KOMPUTER INDONESIA • DIPATI UKUR',
    '#ffffff',
    '#fde047',
    768,
    220
  );
  const monFaceE = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(5.1, 1.48)), monSignMat);
  monFaceE.position.set(-48.27, SW_Y + 1.34, 148.0);
  monFaceE.rotation.y = Math.PI / 2;
  unikomMainGroup.add(monFaceE);

  // Pos Satpam UNIKOM at South plaza edge (z = 186, x = -49.5)
  addBox(unikomMainGroup, 2.8, 2.75, 2.6, -49.6, SW_Y + 1.375, 186.5, whiteMat, undefined, true);
  addBox(unikomMainGroup, 3.2, 0.24, 3.0, -49.6, SW_Y + 2.86, 186.5, unikomBlueMat);
  addBox(unikomMainGroup, 0.14, 1.05, 1.75, -48.18, SW_Y + 1.68, 186.5, glassShopMat);

  // 3 Campus Flagpoles (Merah Putih + UNIKOM Blue)
  const poleGeo = trackGeo(new THREE.CylinderGeometry(0.04, 0.06, 8.6, 8));
  for (let i = 0; i < 3; i += 1) {
    const fz = 162.5 + i * 2.1;
    const pole = new THREE.Mesh(poleGeo, silverPoleMat);
    pole.position.set(-49.2, SW_Y + 4.3, fz);
    unikomMainGroup.add(pole);
    if (i === 1) {
      addBox(unikomMainGroup, 0.04, 0.36, 1.15, -49.2, SW_Y + 8.32, fz + 0.58, redAccentMat);
      addBox(unikomMainGroup, 0.04, 0.36, 1.15, -49.2, SW_Y + 7.96, fz + 0.58, whiteMat);
    } else {
      addBox(unikomMainGroup, 0.04, 0.68, 1.1, -49.2, SW_Y + 8.12, fz + 0.55, unikomBlueMat);
    }
  }

  staticGroup.add(unikomMainGroup);

  // =========================================================================
  // 7. EAST SIDE SOUTH OF KAMPUS DAGO (z = 64 .. 204, x > -29.8)
  //    EXACTLY matching the left side of the satellite photo below Kampus Dago:
  //    - Bandung heritage terracotta-roofed houses & student cafes (z = 64..152)
  //    - 2 authentic Bandung roadside gerobaks (Batagor & Es Campur)
  //    - Iconic LARGE WHITE HIPPED-ROOF BUILDING directly across from UNIKOM
  //      Smart Building (z = 160..192, bottom-left of satellite photo!)
  // =========================================================================
  const eastBuildings = new THREE.Group();
  eastBuildings.name = 'DipatiUkurEastKampusSide';

  // Classic Bandung heritage tiled-roof house right below Kampus Dago (z = 64..84)
  buildBandungHouse(eastBuildings, -19.5, 74.0, 12.8, 5.2, 16.0, creamFacadeMat, roofRedMat, 'west');
  // Second Bandung tiled-roof house & office compound (z = 86..108)
  buildBandungHouse(eastBuildings, -19.2, 97.5, 13.4, 5.6, 17.5, warmFacadeMat, roofBrownMat, 'west');

  // Student cafes, minimarket & kuliner Dipati Ukur across from UNIKOM Miracle (z = 112..154)
  const eastShops: BandungShophouseSpec[] = [
    {
      x: -23.6,
      z: 118.5,
      w: 11.4,
      h: 7.2,
      d: 12.0,
      facing: 'west',
      facadeMat: creamFacadeMat,
      roofMat: roofRedMat,
      awningMat: orangeAccentMat,
      shutterIdx: 0,
      signBg: '#7c2d12',
      signBorder: '#fde047',
      line1: 'KAFE & KOPI DIPATI UKUR',
      line2: 'WIFI KENCANG • NONGKRONG',
    },
    {
      x: -23.6,
      z: 132.0,
      w: 11.4,
      h: 7.8,
      d: 13.0,
      facing: 'west',
      facadeMat: sageFacadeMat,
      roofMat: roofDarkMat,
      awningMat: unikomBlueMat,
      shutterIdx: 1,
      signBg: '#0b4da2',
      signBorder: '#ffffff',
      line1: 'BANK & ATM CENTER DU',
      line2: 'SEBERANG UNIKOM MIRACLE',
      name: 'BankBriMandiriDipatiUkur',
    },
    {
      x: -23.6,
      z: 146.0,
      w: 11.4,
      h: 6.8,
      d: 12.4,
      facing: 'west',
      facadeMat: warmFacadeMat,
      roofMat: roofBrownMat,
      awningMat: tealAccentMat,
      shutterIdx: 2,
      signBg: '#065f46',
      signBorder: '#a7f3d0',
      line1: 'PRINTING & ALAT TULIS DU',
      line2: 'ATK • FOTOKOPI • LAMINATING',
    },
  ];
  eastShops.forEach((spec) => buildBandungShophouse(eastBuildings, spec));

  // Iconic LARGE WHITE HIPPED-ROOF BUILDING directly opposite UNIKOM Smart Building (bottom-left of satellite photo!)
  const whiteHall = new THREE.Group();
  whiteHall.name = 'DipatiUkurOppositeWhiteHall';
  whiteHall.position.set(-16.5, SW_Y, 176.0);
  // Landscaped front setback yard + low wall fence
  addBox(whiteHall, 25.0, 0.1, 34.0, 0, 0.05, 0, grassMat);
  addBox(whiteHall, 0.3, 1.5, 32.0, -12.6, 0.75, 0, plainConcreteMat);
  // Main building body (light cream-white plaster, 2 stories)
  addBox(whiteHall, 18.0, 7.6, 26.0, 2.2, 3.8, 0, whiteMat, undefined, true);
  // Tall vertical window bays facing Jl. Dipati Ukur (-X)
  for (let wz = -10.0; wz <= 10.0; wz += 4.0) {
    addBox(whiteHall, 0.18, 2.2, 2.0, -6.82, 2.3, wz, glassShopMat);
    addBox(whiteHall, 0.18, 2.2, 2.0, -6.82, 5.6, wz, glassShopMat);
    addBox(whiteHall, 0.3, 7.6, 0.45, -6.85, 3.8, wz + 2.0, whiteMat);
  }
  // Crisp white hipped/pyramidal roof (signature landmark in bottom-left of satellite photo!)
  const hallRoof = new THREE.Mesh(
    trackGeo(new THREE.ConeGeometry(18.5, 5.2, 4)),
    whiteRoofHallMat
  );
  hallRoof.rotation.y = Math.PI / 4;
  hallRoof.scale.set(0.86, 1, 1.15);
  hallRoof.position.set(2.2, 10.1, 0);
  hallRoof.castShadow = true;
  whiteHall.add(hallRoof);
  // Ridge cap trim
  addBox(whiteHall, 0.45, 0.3, 6.2, 2.2, 12.6, 0, plainConcreteMat);
  eastBuildings.add(whiteHall);

  // Rear Bandung terracotta-roofed houses behind East side for continuous horizon depth
  for (let hz = 72; hz <= 152; hz += 16) {
    buildBandungHouse(eastBuildings, -2.5, hz, 12.0, 5.2, 12.0, creamFacadeMat, roofRedMat, 'west');
  }

  // 2 Authentic Bandung Street-Food Gerobaks parked neatly along Jl. Dipati Ukur East sidewalk edge
  const addBandungGerobak = (gx: number, gz: number, title: string, accent: THREE.Material) => {
    const g = new THREE.Group();
    g.position.set(gx, SW_Y, gz);
    addBox(g, 0.92, 0.95, 1.95, 0, 0.72, 0, woodMat, undefined, true);
    addBox(g, 0.88, 0.72, 1.35, 0, 1.54, 0.2, glassShopMat);
    addBox(g, 1.28, 0.14, 2.25, 0, 2.02, 0, accent);
    const wGeo = trackGeo(new THREE.CylinderGeometry(0.24, 0.24, 0.08, 12));
    for (const wz of [-0.66, 0.66]) {
      const wh = new THREE.Mesh(wGeo, darkSlateMat);
      wh.rotation.z = Math.PI / 2;
      wh.position.set(-0.48, 0.24, wz);
      g.add(wh);
    }
    const gSign = makeSignMat('#fef08a', '#b91c1c', title, 'KHAS BANDUNG', '#991b1b', '#1e293b', 384, 112);
    const sp = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(1.75, 0.42)), gSign);
    sp.position.set(-0.48, 0.92, 0);
    sp.rotation.y = -Math.PI / 2;
    g.add(sp);
    eastBuildings.add(g);
  };
  addBandungGerobak(-30.5, 124.0, 'BATAGOR & CILOK', redAccentMat);
  addBandungGerobak(-30.5, 141.5, 'ES CAMPUR & BUBUR', tealAccentMat);

  staticGroup.add(eastBuildings);

  // =========================================================================
  // 8. DENSE BANDUNG SHADE TREE CORRIDOR (BOTANICAL ALPHA-CUTOUT INSTANCEDMESH!)
  //    Matches the signature thick lush green line of Angsana/Mahoni trees running
  //    along the Kampus Dago side of Jl. Dipati Ukur + accent trees on UNIKOM side!
  // =========================================================================
  const streetFurnGroup = new THREE.Group();
  streetFurnGroup.name = 'DipatiUkurBandungStreetFurniture';

  const trunkGeo = trackGeo(new THREE.CylinderGeometry(0.2, 0.34, 1, 9));
  const branchGeo = trackGeo(new THREE.CylinderGeometry(0.08, 0.16, 1, 7));

  const p1 = new THREE.PlaneGeometry(1, 1);
  const p2 = new THREE.PlaneGeometry(1, 1);
  p2.rotateY(Math.PI * 0.5);
  const p3 = new THREE.PlaneGeometry(1, 1);
  p3.rotateX(Math.PI * 0.42);
  p3.rotateY(Math.PI * 0.25);
  const cardParts = [p1, p2, p3];
  const mergedCardGeo = new THREE.BufferGeometry();
  const positions: number[] = [];
  const normals: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  let vertOffset = 0;
  for (const part of cardParts) {
    const pos = part.attributes.position;
    const norm = part.attributes.normal;
    const uv = part.attributes.uv;
    for (let i = 0; i < pos.count; i += 1) {
      positions.push(pos.getX(i), pos.getY(i), pos.getZ(i));
      normals.push(norm.getX(i), norm.getY(i), norm.getZ(i));
      uvs.push(uv.getX(i), uv.getY(i));
    }
    const idx = part.index;
    if (idx) {
      for (let i = 0; i < idx.count; i += 1) {
        indices.push(idx.getX(i) + vertOffset);
      }
    }
    vertOffset += pos.count;
    part.dispose();
  }
  mergedCardGeo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  mergedCardGeo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  mergedCardGeo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  mergedCardGeo.setIndex(indices);
  trackGeo(mergedCardGeo);

  const leafInstances: Array<{ matrix: THREE.Matrix4; colorHex: number }> = [];
  const dummyObj = new THREE.Object3D();

  const addRealisticBandungTree = (tx: number, tz: number, idx: number, large = false) => {
    const t = new THREE.Group();
    t.position.set(tx, SW_Y, tz);
    addBox(t, 1.04, 0.2, 1.04, 0, 0.1, 0, curbMat);
    addBox(t, 0.84, 0.18, 0.84, 0, 0.12, 0, soilMat);
    const th = (large ? 4.4 : 3.7) + (idx % 3) * 0.45;
    const trunk = new THREE.Mesh(trunkGeo, trunkMat);
    trunk.scale.set(large ? 1.15 : 0.95, th, large ? 1.15 : 0.95);
    trunk.position.y = th * 0.5;
    trunk.castShadow = true;
    t.add(trunk);

    for (let b = 0; b < 3; b += 1) {
      const ang = (b / 3) * Math.PI * 2 + idx * 0.9;
      const br = new THREE.Mesh(branchGeo, trunkMat);
      br.scale.set(1, large ? 2.7 : 2.1, 1);
      br.position.set(Math.cos(ang) * 0.85, th + 0.55, Math.sin(ang) * 0.85);
      br.rotation.z = -Math.cos(ang) * 0.62;
      br.rotation.x = Math.sin(ang) * 0.62;
      t.add(br);
    }
    streetFurnGroup.add(t);

    const rng = createRng(9200 + idx * 71);
    const cardCount = large ? 32 : 22;
    const crownRadius = large ? 3.55 : 2.55;
    const crownY = SW_Y + th + (large ? 2.15 : 1.7);
    for (let c = 0; c < cardCount; c += 1) {
      const theta = rng() * Math.PI * 2;
      const r = Math.pow(rng(), 0.5) * crownRadius;
      const dy = (rng() - 0.42) * (large ? 2.5 : 1.95);
      dummyObj.position.set(
        tx + Math.cos(theta) * r,
        crownY + dy,
        tz + Math.sin(theta) * r
      );
      dummyObj.rotation.set(
        (rng() - 0.5) * 0.55,
        rng() * Math.PI * 2,
        (rng() - 0.5) * 0.55
      );
      const sc = (large ? 1.85 : 1.55) + rng() * 1.15;
      dummyObj.scale.set(sc, sc * (0.85 + rng() * 0.25), sc);
      dummyObj.updateMatrix();

      const heightRatio = THREE.MathUtils.clamp((dy / 1.35 + 1) * 0.5, 0, 1);
      const colorHex =
        heightRatio > 0.66
          ? rng() > 0.45
            ? 0x98cc58
            : 0x7eb848
          : heightRatio > 0.34
            ? rng() > 0.5
              ? 0x629e3a
              : 0x4f842e
            : 0x356123;
      leafInstances.push({ matrix: dummyObj.matrix.clone(), colorHex });
    }
  };

  // Continuous lush green Angsana tree corridor tucked cleanly at East sidewalk edge (leaves wide walking lane & clear Kampus Dago gate!)
  const eastCorridorTrees: number[] = [
    18, 30, 61, 71, 81, 91, 101, 111, 120, 130, 149, 160, 170, 180, 190, 200,
  ];
  eastCorridorTrees.forEach((tz, i) => addRealisticBandungTree(-30.25, tz, i, true));

  // Lighter shade trees tucked cleanly at West sidewalk edge (leaves pedestrian walkway & UNIKOM facade clear!)
  const westSideTrees: number[] = [22, 42, 64, 84, 104, 196];
  westSideTrees.forEach((tz, i) => addRealisticBandungTree(-46.65, tz, 40 + i, false));

  const canopyInst = new THREE.InstancedMesh(mergedCardGeo, botanicalLeafMat, leafInstances.length);
  canopyInst.name = 'BandungStreetBotanicalCanopies';
  const tmpColor = new THREE.Color();
  for (let i = 0; i < leafInstances.length; i += 1) {
    canopyInst.setMatrixAt(i, leafInstances[i].matrix);
    tmpColor.setHex(leafInstances[i].colorHex);
    canopyInst.setColorAt(i, tmpColor);
  }
  canopyInst.instanceMatrix.needsUpdate = true;
  if (canopyInst.instanceColor) canopyInst.instanceColor.needsUpdate = true;
  canopyInst.receiveShadow = true;
  dynamicGroup.add(canopyInst);

  // =========================================================================
  // 9. BANDUNG PJU STREETLAMPS, OVERHEAD UTILITY CABLES & TRAFFIC SIGNS
  // =========================================================================
  const poleCylGeo = trackGeo(new THREE.CylinderGeometry(0.065, 0.1, 7.0, 10));
  const addStreetLamp = (lx: number, lz: number, armDx: number) => {
    const pole = new THREE.Mesh(poleCylGeo, silverPoleMat);
    pole.position.set(lx, SW_Y + 3.5, lz);
    streetFurnGroup.add(pole);
    addBox(streetFurnGroup, Math.abs(armDx), 0.08, 0.1, lx + armDx * 0.5, SW_Y + 6.95, lz, silverPoleMat);
    addBox(streetFurnGroup, 0.58, 0.11, 0.28, lx + armDx, SW_Y + 6.89, lz, darkSlateMat);
    addBox(streetFurnGroup, 0.44, 0.05, 0.2, lx + armDx, SW_Y + 6.82, lz, lampGlowMat);
  };
  for (let lz = 16; lz <= 198; lz += 22) {
    if (lz >= 40 && lz <= 50) continue;
    addStreetLamp(-32.8, lz, -1.9);
    addStreetLamp(-44.2, lz + 10, 1.9);
  }

  // Overhead Bandung sagging utility poles & multi-strand catenary wires along West curb
  const utilPoleGeo = trackGeo(new THREE.CylinderGeometry(0.09, 0.14, 7.6, 8));
  const addCatenaryRun = (pts: Array<[number, number]>) => {
    for (let i = 0; i < pts.length; i += 1) {
      const [px, pz] = pts[i];
      const up = new THREE.Mesh(utilPoleGeo, plainConcreteMat);
      up.position.set(px, SW_Y + 3.8, pz);
      streetFurnGroup.add(up);
      addBox(streetFurnGroup, 0.95, 0.09, 0.09, px, SW_Y + 7.25, pz, darkSlateMat);
      addBox(streetFurnGroup, 0.72, 0.07, 0.07, px, SW_Y + 6.55, pz, darkSlateMat);

      if (i < pts.length - 1) {
        const [nx, nz] = pts[i + 1];
        for (const [yH, sag, offX] of [
          [7.22, 0.62, -0.32],
          [7.22, 0.56, 0.32],
          [6.52, 0.76, 0.0],
        ] as const) {
          const curve = new THREE.QuadraticBezierCurve3(
            new THREE.Vector3(px + offX, SW_Y + yH, pz),
            new THREE.Vector3((px + nx) * 0.5 + offX, SW_Y + yH - sag, (pz + nz) * 0.5),
            new THREE.Vector3(nx + offX, SW_Y + yH, nz)
          );
          const wireMesh = new THREE.Mesh(
            trackGeo(new THREE.TubeGeometry(curve, 9, 0.018, 4, false)),
            cableBlackMat
          );
          streetFurnGroup.add(wireMesh);
        }
      }
    }
  };
  addCatenaryRun([
    [-46.4, 12],
    [-46.4, 38],
    [-46.4, 64],
    [-46.4, 90],
    [-46.4, 114],
    [-46.4, 146],
    [-46.4, 178],
    [-46.4, 202],
  ]);

  // Indonesian Red-Circle No-Parking signs along Jl. Dipati Ukur (upright readable faces!)
  const noParkMat = makeSignMat('#ffffff', '#dc2626', 'P', 'DILARANG PARKIR', '#dc2626', '#1e293b', 256, 256);
  const noParkDiscGeo = trackGeo(new THREE.CircleGeometry(0.28, 20));
  const noParkRimGeo = trackGeo(new THREE.CylinderGeometry(0.285, 0.285, 0.036, 20));
  const addNoParkSign = (sx: number, sz: number) => {
    const p = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.032, 0.038, 2.35, 8)), silverPoleMat);
    p.position.set(sx, SW_Y + 1.18, sz);
    const rim = new THREE.Mesh(noParkRimGeo, darkSlateMat);
    rim.rotation.x = Math.PI / 2;
    rim.position.set(sx, SW_Y + 2.38, sz);
    const faceFront = new THREE.Mesh(noParkDiscGeo, noParkMat);
    faceFront.position.set(sx, SW_Y + 2.38, sz + 0.02);
    const faceBack = new THREE.Mesh(noParkDiscGeo, noParkMat);
    faceBack.rotation.y = Math.PI;
    faceBack.position.set(sx, SW_Y + 2.38, sz - 0.02);
    streetFurnGroup.add(p, rim, faceFront, faceBack);
  };
  addNoParkSign(-33.0, 72.0);
  addNoParkSign(-44.0, 134.0);
  addNoParkSign(-33.0, 166.0);

  staticGroup.add(streetFurnGroup);

  // =========================================================================
  // 10. CURBSIDE PARKED REALISTIC 3D GLB CARS ALONG JL. DIPATI UKUR
  // =========================================================================
  const parkedCarsGroup = new THREE.Group();
  parkedCarsGroup.name = 'DipatiUkurParkedCars';
  const curbsideCarManager = createOpenSourceCarManager();
  const parkedSpecs: Array<{
    x: number;
    z: number;
    rotY: number;
    variant: OpenSourceCarVariant;
    bodyHex: number;
    targetLength: number;
  }> = [
    // Parked cleanly inside the real-life UNIKOM North open lot (z = 99..112, x = -51..-58) — zero active lane obstruction!
    { x: -51.4, z: 100.8, rotY: Math.PI / 2 + 0.06, variant: 'MPV', bodyHex: 0x475569, targetLength: 4.3 },
    { x: -51.4, z: 104.5, rotY: Math.PI / 2 - 0.04, variant: 'HATCHBACK', bodyHex: 0xeab308, targetLength: 3.8 },
    { x: -51.4, z: 108.4, rotY: Math.PI / 2 + 0.03, variant: 'SEDAN', bodyHex: 0x1e293b, targetLength: 4.35 },
    { x: -57.2, z: 103.5, rotY: Math.PI / 2, variant: 'SUV', bodyHex: 0xd1d5db, targetLength: 4.4 },
    // Parked neatly in UNIKOM front plaza drop-off bays (off-street, matched with player AABB colliders!)
    { x: -51.4, z: 123.5, rotY: Math.PI, variant: 'HATCHBACK', bodyHex: 0x0f766e, targetLength: 3.9 },
    { x: -51.4, z: 191.5, rotY: 0, variant: 'SUV', bodyHex: 0x1e293b, targetLength: 4.4 },
  ];
  for (const ps of parkedSpecs) {
    const carRoot = new THREE.Group();
    carRoot.position.set(ps.x, Y + 0.02, ps.z);
    carRoot.rotation.y = ps.rotY;

    const fallbackGroup = new THREE.Group();
    const fbPaint = trackMat(
      new THREE.MeshStandardMaterial({ color: ps.bodyHex, roughness: 0.35, metalness: 0.3 })
    );
    addBox(fallbackGroup, 1.72, 0.62, ps.targetLength * 0.92, 0, 0.56, 0, fbPaint);
    addBox(fallbackGroup, 1.5, 0.54, ps.targetLength * 0.5, 0, 1.12, -0.15, fbPaint);
    addBox(fallbackGroup, 1.54, 0.42, ps.targetLength * 0.44, 0, 1.12, -0.15, glassShopMat);
    carRoot.add(fallbackGroup);
    parkedCarsGroup.add(carRoot);

    curbsideCarManager.registerSlot({
      carRoot,
      fallbackGroup,
      variant: ps.variant,
      bodyHex: ps.bodyHex,
      targetLength: ps.targetLength,
      castShadow: false,
    });
  }
  const assetsReady = loadExternalModels ? curbsideCarManager.startLoading() : Promise.resolve();
  dynamicGroup.add(parkedCarsGroup);

  // =========================================================================
  // 11. ANIMATED JL. DIPATI UKUR TRAFFIC (BANDUNG ANGKOT & CARS)
  //     Flows continuously straight along Jl. Dipati Ukur past Kampus Dago & UNIKOM!
  // =========================================================================
  const duTrafficGroup = new THREE.Group();
  duTrafficGroup.name = 'DipatiUkurAnimatedTraffic';
  const dipatiVehicles: DipatiVehicle[] = [];
  const duTireGeo = trackGeo(new THREE.CylinderGeometry(0.3, 0.3, 0.2, 12));
  const duRimGeo = trackGeo(new THREE.CylinderGeometry(0.16, 0.16, 0.22, 10));
  const duTireMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x181a1f, roughness: 0.9 }));
  const duRimMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.3, metalness: 0.72 }));
  const duAngkotBodyMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x0d8a55, roughness: 0.44, metalness: 0.18 }));
  const duAngkotSideMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: angkotSideTex ?? undefined,
      roughness: 0.42,
      metalness: 0.16,
    })
  );
  const duPlateYellowMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.5 }));
  const duHeadlightMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xfef9c3, emissive: 0xfef08a, emissiveIntensity: 0.95 })
  );
  const duTaillightMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xdc2626, emissive: 0xef4444, emissiveIntensity: 0.85 })
  );

  const addDipatiVehicle = (
    x: number,
    z: number,
    dirZ: 1 | -1,
    speed: number,
    isAngkot: boolean,
    colorHex: number
  ) => {
    const v = new THREE.Group();
    v.position.set(x, Y + 0.02, z);
    v.rotation.y = dirZ === 1 ? 0 : Math.PI;
    const wheels: THREE.Mesh[] = [];

    if (isAngkot) {
      const boxMats = [
        duAngkotSideMat,
        duAngkotSideMat,
        duAngkotBodyMat,
        darkSlateMat,
        duAngkotBodyMat,
        duAngkotBodyMat,
      ];
      const body = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.66, 1.44, 3.65)), boxMats);
      body.position.set(0, 1.06, -0.08);
      v.add(body);
      addBox(v, 1.62, 0.72, 0.54, 0, 0.68, 1.92, duAngkotBodyMat);
      addBox(v, 1.66, 0.16, 0.14, 0, 0.44, 2.2, darkSlateMat);
      addBox(v, 0.44, 0.14, 0.05, 0, 0.44, 2.28, duPlateYellowMat);
      addBox(v, 1.48, 0.58, 0.08, 0, 1.38, 1.74, glassShopMat).rotation.x = -0.22;
      for (const lx of [-0.56, 0.56]) {
        addBox(v, 0.24, 0.14, 0.06, lx, 0.66, 2.2, duHeadlightMat);
        addBox(v, 0.22, 0.16, 0.06, lx, 0.72, -1.92, duTaillightMat);
      }
    } else {
      const bodyMat = trackMat(
        new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.34, metalness: 0.32 })
      );
      addBox(v, 1.78, 0.64, 4.18, 0, 0.6, 0, bodyMat);
      addBox(v, 1.56, 0.56, 2.15, 0, 1.18, -0.18, bodyMat);
      addBox(v, 1.6, 0.44, 1.9, 0, 1.18, -0.18, glassShopMat);
      addBox(v, 1.76, 0.16, 0.14, 0, 0.38, 2.1, darkSlateMat);
      for (const lx of [-0.62, 0.62]) {
        addBox(v, 0.28, 0.13, 0.06, lx, 0.64, 2.11, duHeadlightMat);
        addBox(v, 0.28, 0.14, 0.06, lx, 0.68, -2.11, duTaillightMat);
      }
    }

    for (const wz of [1.26, -1.2]) {
      for (const wx of [-0.84, 0.84]) {
        const w = new THREE.Mesh(duTireGeo, duTireMat);
        w.rotation.z = Math.PI / 2;
        w.position.set(wx, 0.3, wz);
        const rim = new THREE.Mesh(duRimGeo, duRimMat);
        w.add(rim);
        v.add(w);
        wheels.push(w);
      }
    }
    duTrafficGroup.add(v);
    dipatiVehicles.push({ root: v, wheels, dirZ, speed, minZ: 6, maxZ: 204 });
  };

  // Unified convoy speeds matched with CourtyardLivingWorld so same-lane vehicles NEVER ghost through each other!
  // Southbound lane (x = -36.5, speed 5.6 m/s) & Northbound lane (x = -40.5, speed 5.4 m/s)
  addDipatiVehicle(-36.5, 118, 1, 5.6, true, 0x0d8a55);
  addDipatiVehicle(-36.5, 168, 1, 5.6, false, 0xe2e8f0);
  addDipatiVehicle(-40.5, 184, -1, 5.4, true, 0x0d8a55);
  addDipatiVehicle(-40.5, 112, -1, 5.4, false, 0x1e293b);
  dynamicGroup.add(duTrafficGroup);

  // =========================================================================
  // 12. PER-FRAME UPDATE & CLEAN DISPOSAL
  // =========================================================================
  const update = (dtSec: number, _timeSec: number, active: boolean) => {
    if (!active) return;
    const clampedDt = Math.min(dtSec, 0.05);

    for (const v of dipatiVehicles) {
      v.root.position.z += v.dirZ * v.speed * clampedDt;
      if (v.dirZ === 1 && v.root.position.z > v.maxZ) {
        v.root.position.z = v.minZ;
      } else if (v.dirZ === -1 && v.root.position.z < v.minZ) {
        v.root.position.z = v.maxZ;
      }
      const spin = (v.speed * clampedDt) / 0.3;
      for (const w of v.wheels) {
        w.rotation.x += spin;
      }
    }
  };

  const dispose = () => {
    curbsideCarManager.dispose();
    geometries.forEach((g) => g.dispose());
    materials.forEach((m) => m.dispose());
    textures.forEach((t) => t.dispose());
  };

  return {
    staticGroup,
    dynamicGroup,
    assetsReady,
    update,
    dispose,
  };
}
