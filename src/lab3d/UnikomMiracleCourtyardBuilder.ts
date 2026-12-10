import * as THREE from 'three';
import {
  MIRACLE_COURTYARD_BOUNDS,
  MIRACLE_COURTYARD_FLOOR_OFFSET,
  MIRACLE_MOSSY_RAMP_BOUNDS,
  MIRACLE_UNDERPASS_BOUNDS,
  UNIKOM_BASEMENT_FLOOR_OFFSET,
} from './labLayout';

export interface UnikomMiracleCourtyardOptions {
  groundY: number;
}

export interface UnikomMiracleCourtyardHandle {
  group: THREE.Group;
  dispose: () => void;
}

function createRng(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(1664525, s) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function makeCanvas(
  w: number,
  h: number
): { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D } | null {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  return { canvas, ctx };
}

function configureRepeatTex(
  canvas: HTMLCanvasElement,
  repX: number,
  repY: number
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repX, repY);
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

function configureClampTex(canvas: HTMLCanvasElement): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Real-life Miracle paving module (measured against students ~1.65–1.70m and the 0.56m-pitch UNIKOM bench
 * in the reference photos): one 0.30m cream ceramic tile strip + ~1.05m crazy-paving slate panel = 1.35m.
 */
const MIRACLE_PAVING_MODULE_M = 1.35;
const MIRACLE_PAVING_STRIP_M = 0.3;
const MIRACLE_PAVING_BAND_FRAC = MIRACLE_PAVING_STRIP_M / MIRACLE_PAVING_MODULE_M;

/**
 * Writes world-space planar UVs (1 UV unit = 1 paving module) onto a floor slab so every slab shares one
 * continuous, undistorted 1.35m grid. `phaseX`/`phaseZ` are world positions where a tile strip is centered.
 */
function applyWorldPavingUv(
  geo: THREE.BufferGeometry,
  posX: number,
  posZ: number,
  phaseX: number,
  phaseZ: number
): void {
  const pos = geo.getAttribute('position');
  const uv = geo.getAttribute('uv');
  if (!pos || !uv) return;
  const m = MIRACLE_PAVING_MODULE_M;
  const halfBand = MIRACLE_PAVING_BAND_FRAC * 0.5;
  for (let i = 0; i < pos.count; i += 1) {
    const wx = pos.getX(i) + posX;
    const wz = pos.getZ(i) + posZ;
    // Canvas band sits at u = 0..band (left) and v = 1-band..1 (top, flipY) of each cell
    uv.setXY(i, (wx - phaseX) / m + halfBand, (wz - phaseZ) / m + 1 - halfBand);
  }
  uv.needsUpdate = true;
}

/**
 * Signature UNIKOM Miracle paving (Photos 1, 2, 3, 9, 10, 11, 12, 15):
 * Cream-white ceramic tile bands with dark-charcoal square corner intersections
 * framing square panels of dark gray-black irregular crazy-paving natural slate stone.
 * One canvas cell = one 1.35m real-world module (UVs come from applyWorldPavingUv).
 */
function createUnikomCheckeredSlateTexture(): THREE.CanvasTexture | null {
  const c = makeCanvas(512, 512);
  if (!c) return null;
  const { canvas, ctx } = c;
  const rng = createRng(8611);

  // Mortar bed under irregular dark slate stones
  ctx.fillStyle = '#383b3f';
  ctx.fillRect(0, 0, 512, 512);

  // Cream-white 30x30cm ceramic tile border strips (left & top band of repeating 512x512 cell)
  const band = Math.round(512 * MIRACLE_PAVING_BAND_FRAC);
  ctx.fillStyle = '#ddd7ce';
  ctx.fillRect(0, 0, band, 512);
  ctx.fillRect(0, 0, 512, band);

  // Subtle tile grout lines along cream bands (square 30cm tiles)
  ctx.strokeStyle = 'rgba(72, 74, 78, 0.45)';
  ctx.lineWidth = 2;
  for (let p = band; p <= 512; p += band) {
    ctx.beginPath();
    ctx.moveTo(0, p);
    ctx.lineTo(band, p);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(p, 0);
    ctx.lineTo(p, band);
    ctx.stroke();
  }

  // Dark charcoal square ceramic accent tile at band intersection (0..band, 0..band)
  ctx.fillStyle = '#484c52';
  ctx.fillRect(2, 2, band - 4, band - 4);
  ctx.strokeStyle = '#2d3035';
  ctx.lineWidth = 3;
  ctx.strokeRect(2, 2, band - 4, band - 4);

  // Irregular crazy-paving natural slate stone slabs inside (band..512, band..512)
  const cols = 4;
  const rows = 4;
  const cellW = (512 - band - 8) / cols;
  const cellH = (512 - band - 8) / rows;
  for (let r = 0; r < rows; r += 1) {
    for (let col = 0; col < cols; col += 1) {
      const cx = band + 4 + (col + 0.5) * cellW;
      const cy = band + 4 + (r + 0.5) * cellH;
      const shade = 64 + Math.floor(rng() * 34);
      ctx.fillStyle = `rgb(${shade + 2}, ${shade + 3}, ${shade})`;
      ctx.beginPath();
      const pts = 6;
      for (let k = 0; k < pts; k += 1) {
        const ang = (k / pts) * Math.PI * 2 + (rng() - 0.5) * 0.25;
        const rx = cellW * (0.4 + rng() * 0.12);
        const ry = cellH * (0.4 + rng() * 0.12);
        const px = cx + Math.cos(ang) * rx;
        const py = cy + Math.sin(ang) * ry;
        if (k === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = 'rgba(26, 28, 30, 0.72)';
      ctx.lineWidth = 3;
      ctx.stroke();
    }
  }

  // Subtle surface weathering & damp stain speckle
  for (let i = 0; i < 2200; i += 1) {
    const v = 50 + Math.floor(rng() * 140);
    ctx.fillStyle = `rgba(${v}, ${v + 2}, ${v}, 0.12)`;
    ctx.fillRect(rng() * 512, rng() * 512, 2.5, 2.5);
  }
  return configureRepeatTex(canvas, 1, 1);
}

/** Glossy turquoise fiberglass seat back with yellow "UNIKOM" stencil text (Photo 3). */
function createTurquoiseSeatTextTexture(): THREE.CanvasTexture | null {
  const c = makeCanvas(256, 256);
  if (!c) return null;
  const { canvas, ctx } = c;
  ctx.fillStyle = '#0d9488';
  ctx.fillRect(0, 0, 256, 256);
  ctx.fillStyle = '#eab308';
  ctx.font = '900 44px "Segoe UI", Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('UNIKOM', 128, 92);
  return configureClampTex(canvas);
}

/** Weathered cream-and-teal "Listrik Pintar / Area Bandung" PLN kWh box (Photo 4). */
function createListrikPintarBoxTexture(): THREE.CanvasTexture | null {
  const c = makeCanvas(256, 384);
  if (!c) return null;
  const { canvas, ctx } = c;
  ctx.fillStyle = '#e7e4d8';
  ctx.fillRect(0, 0, 256, 224);
  ctx.fillStyle = '#0f5e76';
  ctx.fillRect(0, 224, 256, 160);
  // Digital meter viewing window
  ctx.fillStyle = '#334155';
  ctx.fillRect(46, 28, 164, 58);
  ctx.fillStyle = '#94a3b8';
  ctx.fillRect(58, 38, 140, 38);
  // "Listrik Pintar" emblem
  ctx.fillStyle = '#0f4c64';
  ctx.font = '800 32px Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('Listrik', 138, 142);
  ctx.fillText('Pintar', 138, 178);
  ctx.fillStyle = '#e2e8f0';
  ctx.font = '700 22px Arial, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('Area Bandung', 18, 358);
  // Lower latch box
  ctx.strokeStyle = '#083344';
  ctx.lineWidth = 4;
  ctx.strokeRect(52, 248, 152, 86);
  return configureClampTex(canvas);
}

/** Royal-blue heavy steel PLN utility door with safety placards (Photo 5). */
function createPlnBlueDoorTexture(): THREE.CanvasTexture | null {
  const c = makeCanvas(512, 768);
  if (!c) return null;
  const { canvas, ctx } = c;
  ctx.fillStyle = '#143c96';
  ctx.fillRect(0, 0, 512, 768);
  ctx.strokeStyle = '#0b2564';
  ctx.lineWidth = 14;
  ctx.strokeRect(10, 10, 492, 748);

  // Top weathered yellow/red plate: "UKINOM / PT. PLN (PERSERO) CAB. BANDUNG"
  ctx.fillStyle = '#e6c57a';
  ctx.fillRect(112, 166, 288, 96);
  ctx.fillStyle = '#facc15';
  ctx.fillRect(126, 180, 52, 68);
  ctx.fillStyle = '#b91c1c';
  ctx.font = '900 26px Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('UKINOM', 286, 198);
  ctx.font = '800 18px Arial, sans-serif';
  ctx.fillText('PT. PLN (PERSERO)', 286, 224);
  ctx.fillText('CAB. BANDUNG', 286, 248);

  // White "MEMASUKI AREA TERBATAS" safety poster
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(142, 272, 228, 112);
  ctx.fillStyle = '#1e293b';
  ctx.font = '800 15px Arial, sans-serif';
  ctx.fillText('MEMASUKI AREA TERBATAS', 256, 294);
  for (let i = 0; i < 5; i += 1) {
    ctx.fillStyle = i % 2 === 0 ? '#1d4ed8' : '#dc2626';
    ctx.beginPath();
    ctx.arc(174 + i * 41, 356, 14, 0, Math.PI * 2);
    ctx.fill();
  }

  // Bottom-left yellow high-voltage triangle placard
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(142, 396, 110, 118);
  ctx.fillStyle = '#facc15';
  ctx.beginPath();
  ctx.moveTo(197, 408);
  ctx.lineTo(240, 474);
  ctx.lineTo(154, 474);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#111827';
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.fillStyle = '#111827';
  ctx.font = '900 32px Arial, sans-serif';
  ctx.fillText('⚡', 197, 456);
  ctx.font = '800 10px Arial, sans-serif';
  ctx.fillText('TEGANGAN LISTRIK', 197, 498);

  // Bottom-right red-crossed "DILARANG BEKERJA SEORANG DIRI" placard
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(260, 396, 110, 118);
  ctx.strokeStyle = '#dc2626';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.arc(315, 442, 30, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(294, 421);
  ctx.lineTo(336, 463);
  ctx.stroke();
  ctx.fillStyle = '#111827';
  ctx.font = '800 10px Arial, sans-serif';
  ctx.fillText('DILARANG BEKERJA', 315, 488);
  ctx.fillText('SEORANG DIRI', 315, 502);

  return configureClampTex(canvas);
}

/** White PLN digital metering cabinet face (Photo 6). */
function createPlnMeterCabinetTexture(): THREE.CanvasTexture | null {
  const c = makeCanvas(256, 384);
  if (!c) return null;
  const { canvas, ctx } = c;
  ctx.fillStyle = '#eef2f6';
  ctx.fillRect(0, 0, 256, 384);
  ctx.fillStyle = '#0284c7';
  ctx.fillRect(0, 348, 256, 36);
  ctx.fillStyle = '#334155';
  ctx.fillRect(62, 46, 132, 54);
  ctx.fillStyle = '#cbd5e1';
  ctx.fillRect(72, 54, 112, 38);
  ctx.fillStyle = '#facc15';
  ctx.fillRect(42, 138, 66, 66);
  ctx.fillStyle = '#0369a1';
  ctx.font = '900 44px Arial, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('PLN', 120, 186);
  return configureClampTex(canvas);
}

/** Large gray double-leaf steel "TRANSFORMER ROOM" door (Photo 7). */
function createTransformerDoorTexture(): THREE.CanvasTexture | null {
  const c = makeCanvas(512, 768);
  if (!c) return null;
  const { canvas, ctx } = c;
  ctx.fillStyle = '#8b939b';
  ctx.fillRect(0, 0, 512, 768);
  ctx.strokeStyle = '#4b5563';
  ctx.lineWidth = 8;
  ctx.strokeRect(4, 4, 504, 760);
  // Center vertical door split seam
  ctx.fillStyle = '#475569';
  ctx.fillRect(253, 0, 6, 768);

  // Blue "TRANSFORMER ROOM" nameplate
  ctx.fillStyle = '#1d4ed8';
  ctx.fillRect(284, 76, 178, 36);
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 16px Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('TRANSFORMER ROOM', 373, 100);

  // Yellow warning triangles + DANGER 20.000 VOLTS
  for (const tx of [120, 316]) {
    ctx.fillStyle = '#fde047';
    ctx.fillRect(tx - 38, 128, 76, 68);
    ctx.strokeStyle = '#111827';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(tx, 138);
    ctx.lineTo(tx + 24, 184);
    ctx.lineTo(tx - 24, 184);
    ctx.closePath();
    ctx.stroke();
  }
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(366, 134, 96, 60);
  ctx.fillStyle = '#111827';
  ctx.fillRect(374, 140, 80, 18);
  ctx.fillStyle = '#facc15';
  ctx.font = '800 12px Arial, sans-serif';
  ctx.fillText('DANGER', 414, 153);
  ctx.fillStyle = '#111827';
  ctx.font = '900 13px Arial, sans-serif';
  ctx.fillText('20.000 VOLTS', 414, 182);

  // Twin dark narrow vertical vision slits
  ctx.fillStyle = '#1e242b';
  ctx.fillRect(156, 260, 44, 140);
  ctx.fillRect(312, 260, 44, 140);

  // Silver door lever handle
  ctx.fillStyle = '#e2e8f0';
  ctx.fillRect(204, 444, 46, 10);

  // Bottom horizontal ventilation louvers on both leaves
  for (const lx of [56, 304]) {
    ctx.fillStyle = '#64748b';
    ctx.fillRect(lx, 560, 152, 148);
    ctx.fillStyle = '#1f2937';
    for (let y = 572; y < 702; y += 16) {
      ctx.fillRect(lx + 10, y, 132, 8);
    }
  }
  return configureClampTex(canvas);
}

/** Wooden-framed UNIKOM campus bulletin board ("MADING UNIKOM", Photos 10 & 15). */
function createMadingBoardTexture(): THREE.CanvasTexture | null {
  const c = makeCanvas(512, 320);
  if (!c) return null;
  const { canvas, ctx } = c;
  ctx.fillStyle = '#1e3a5f';
  ctx.fillRect(0, 0, 512, 320);
  const flyers: Array<[number, number, number, number, string]> = [
    [28, 30, 112, 138, '#f8fafc'],
    [160, 26, 136, 154, '#fef3c7'],
    [318, 34, 158, 128, '#e0f2fe'],
    [40, 184, 144, 108, '#dcfce7'],
    [212, 192, 124, 102, '#fee2e2'],
    [356, 178, 126, 114, '#f8fafc'],
  ];
  for (const [fx, fy, fw, fh, col] of flyers) {
    ctx.fillStyle = col;
    ctx.fillRect(fx, fy, fw, fh);
    ctx.fillStyle = '#475569';
    ctx.fillRect(fx + 10, fy + 14, fw - 20, 10);
    ctx.fillStyle = '#94a3b8';
    ctx.fillRect(fx + 10, fy + 34, fw - 28, 6);
    ctx.fillRect(fx + 10, fy + 48, fw - 24, 6);
  }
  return configureClampTex(canvas);
}

/** Weathered mossy concrete tread texture for the Curved Mossy Stepped Ramp (Photo 12). */
function createMossySteppedConcreteTexture(): THREE.CanvasTexture | null {
  const c = makeCanvas(512, 256);
  if (!c) return null;
  const { canvas, ctx } = c;
  const rng = createRng(5193);
  ctx.fillStyle = '#9b968c';
  ctx.fillRect(0, 0, 512, 256);
  // Damp dark-green moss patches hugging concrete step edges (Photo 12)
  const mossBand = ctx.createLinearGradient(0, 0, 0, 88);
  mossBand.addColorStop(0, 'rgba(42, 64, 24, 0.78)');
  mossBand.addColorStop(1, 'rgba(42, 64, 24, 0)');
  ctx.fillStyle = mossBand;
  ctx.fillRect(0, 0, 512, 88);
  for (let i = 0; i < 3200; i += 1) {
    const x = rng() * 512;
    const y = rng() * 256;
    const isMoss = y < 110 && rng() > 0.52;
    ctx.fillStyle = isMoss
      ? `rgba(${34 + Math.floor(rng() * 34)}, ${58 + Math.floor(rng() * 40)}, 22, 0.36)`
      : `rgba(${110 + Math.floor(rng() * 74)}, ${106 + Math.floor(rng() * 70)}, ${96 + Math.floor(rng() * 64)}, 0.34)`;
    ctx.fillRect(x, y, 2.5 + rng() * 3.5, 2.5 + rng() * 3.5);
  }
  return configureRepeatTex(canvas, 1.5, 1.0);
}

/**
 * Builds the 1:1 photo-matched **Gedung Miracle Underpass Tunnel, Sunlit Open-Air Miracle Inner Courtyard,
 * Iconic Royal-Blue Balcony Wing & Curved Mossy Stepped Concrete Ramp** behind `UnikomMiracleBasementIronGate`,
 * connecting Ramp #1 directly into Smart Building B1 Basement & UNIKOM Canteen.
 */
export function buildUnikomMiracleCourtyard(
  options: UnikomMiracleCourtyardOptions
): UnikomMiracleCourtyardHandle {
  const SW_Y = options.groundY;
  const mcFloorY = SW_Y + MIRACLE_COURTYARD_FLOOR_OFFSET; // SW_Y - 1.75
  const bmFloorY = SW_Y + UNIKOM_BASEMENT_FLOOR_OFFSET; // SW_Y - 2.65
  const underCeilY = SW_Y + 1.12;
  const underH = underCeilY - mcFloorY; // 2.87m
  const underMidY = (mcFloorY + underCeilY) * 0.5;

  const group = new THREE.Group();
  group.name = 'UnikomMiracleWhiteCorridorBehindGate';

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
    name?: string
  ): THREE.Mesh => {
    const mesh = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w, h, d)), mat);
    mesh.position.set(x, y, z);
    if (name) mesh.name = name;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  };

  // =========================================================================
  // 1. PROCEDURAL PBR TEXTURES & MATERIALS
  // =========================================================================
  // One shared 1.35m-module paving texture; per-slab world UVs keep the grid continuous from the gate through the courtyard
  const pavingFloorTex = trackTex(createUnikomCheckeredSlateTexture());
  const seatTex = trackTex(createTurquoiseSeatTextTexture());
  const listrikTex = trackTex(createListrikPintarBoxTexture());
  const plnBlueDoorTex = trackTex(createPlnBlueDoorTexture());
  const plnMeterTex = trackTex(createPlnMeterCabinetTexture());
  const transformerTex = trackTex(createTransformerDoorTexture());
  const madingTex = trackTex(createMadingBoardTexture());
  const mossyRampTex = trackTex(createMossySteppedConcreteTexture());

  const underpassFloorMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: pavingFloorTex ?? undefined,
      roughness: 0.72,
      metalness: 0.04,
    })
  );
  const courtyardFloorMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: pavingFloorTex ?? undefined,
      roughness: 0.74,
      metalness: 0.04,
    })
  );
  const whiteStuccoMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xf1f3f5, roughness: 0.78, metalness: 0.02 })
  );
  const warmWhiteTrimMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xe6e4de, roughness: 0.68, metalness: 0.03 })
  );
  const royalBlueBalconyMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x1e56b5, roughness: 0.48, metalness: 0.12 })
  );
  const darkBlueVentMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x172554, roughness: 0.56, metalness: 0.35 })
  );
  const turquoiseSeatMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x0d9488, roughness: 0.24, metalness: 0.06 })
  );
  const turquoiseBackMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: seatTex ?? undefined,
      roughness: 0.24,
      metalness: 0.06,
    })
  );
  const darkMetalMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x1f252c, roughness: 0.48, metalness: 0.62 })
  );
  const silverAluMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xd0d6de, roughness: 0.28, metalness: 0.76 })
  );
  const darkWoodMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x5c3a21, roughness: 0.68, metalness: 0.04 })
  );
  const glassOfficeMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0x94b8c8,
      roughness: 0.1,
      metalness: 0.22,
      transparent: true,
      opacity: 0.46,
    })
  );
  const darkGlassMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0x16222c,
      roughness: 0.12,
      metalness: 0.42,
    })
  );
  const frostedBandMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xe2e8f0,
      roughness: 0.42,
      transparent: true,
      opacity: 0.72,
    })
  );
  const acUnitMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xd8d3c8, roughness: 0.58, metalness: 0.18 })
  );
  const foliageDarkMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x26521d, roughness: 0.86 })
  );
  const foliageLightMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x457d2c, roughness: 0.84 })
  );
  const mintTileMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xd8ebe5, roughness: 0.36, metalness: 0.04 })
  );
  const listrikMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: listrikTex ?? undefined,
      roughness: 0.55,
      metalness: 0.16,
    })
  );
  const plnBlueDoorMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: plnBlueDoorTex ?? undefined,
      roughness: 0.42,
      metalness: 0.32,
    })
  );
  const plnMeterMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: plnMeterTex ?? undefined,
      roughness: 0.46,
      metalness: 0.2,
    })
  );
  const transformerMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: transformerTex ?? undefined,
      roughness: 0.44,
      metalness: 0.36,
    })
  );
  const madingMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: madingTex ?? undefined,
      roughness: 0.6,
    })
  );
  const mossyRampMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: mossyRampTex ?? undefined,
      roughness: 0.92,
      metalness: 0.02,
    })
  );
  const fluorescentTubeMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xf8fafc,
      emissive: 0xf1f5f9,
      emissiveIntensity: 0.9,
      roughness: 0.3,
    })
  );
  const ledRedMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xef4444,
      emissive: 0xff2222,
      emissiveIntensity: 1.4,
      roughness: 0.2,
    })
  );

  // =========================================================================
  // 2. COVERED MIRACLE UNDERPASS TUNNEL (Photos 1–7 & 9: sx = -74.4..-60.15, z = -61.1..-56.2)
  // =========================================================================
  const ub = MIRACLE_UNDERPASS_BOUNDS;
  const underLen = ub.maxSx - ub.minSx; // 14.25m
  const underMidX = (ub.minSx + ub.maxSx) * 0.5; // -67.275
  const underW = ub.maxZ - ub.minZ; // 4.9m
  const underMidZ = (ub.minZ + ub.maxZ) * 0.5; // -58.65

  const underpassGroup = new THREE.Group();
  underpassGroup.name = 'UnikomMiracleUnderpassTunnel';

  // Signature UNIKOM checkered slate + cream-tile floor on the real 1.35m module (Photos 2, 3, 9):
  // a lengthwise tile strip runs down the passage centerline and a cross strip sits just inside the gate.
  const pavingPhaseX = ub.maxSx - 0.15 - MIRACLE_PAVING_STRIP_M * 0.5;
  const pavingPhaseZ = underMidZ;
  const underFloor = addBox(underpassGroup, underLen + 0.3, 0.14, underW + 0.2, underMidX, mcFloorY - 0.07, underMidZ, underpassFloorMat);
  applyWorldPavingUv(underFloor.geometry, underMidX, underMidZ, pavingPhaseX, pavingPhaseZ);

  // Crisp white ceiling slab (soffit 2.87m above passage floor)
  addBox(underpassGroup, underLen + 0.2, 0.14, underW + 0.3, underMidX, underCeilY + 0.07, underMidZ, whiteStuccoMat);
  // Ribbed one-way ceiling as photographed (Photos 1, 2, 9): slim LONGITUDINAL joists ~0.98m apart converging toward the gate,
  // carried by deeper TRANSVERSE girders on a ~4.2m structural grid (aligned with the South-wall pilaster at sx = -66.8).
  // Girder soffit stays at 2.63m clear (unchanged headroom & camera ceiling clamp).
  const joistDepth = 0.2;
  const girderDepth = 0.24;
  for (const jz of [-1.47, -0.49, 0.49, 1.47]) {
    addBox(underpassGroup, underLen, joistDepth, 0.16, underMidX, underCeilY - joistDepth * 0.5, underMidZ + jz, warmWhiteTrimMat);
  }
  const girderXs = [-62.6, -66.8, -71.0, ub.minSx + 0.18];
  for (const gx of girderXs) {
    addBox(underpassGroup, 0.3, girderDepth, underW, gx, underCeilY - girderDepth * 0.5, underMidZ, whiteStuccoMat);
  }
  // Surface-mounted 1.2m fluorescent tube fittings under the interior girders (Photo 9: tube on the cross beam)
  for (const gx of girderXs.slice(0, 3)) {
    addBox(underpassGroup, 0.08, 0.035, 1.22, gx, underCeilY - girderDepth - 0.02, underMidZ, warmWhiteTrimMat);
    addBox(underpassGroup, 0.045, 0.03, 1.18, gx, underCeilY - girderDepth - 0.05, underMidZ, fluorescentTubeMat);
  }

  // Matte white South & North side walls + pilasters + small blue KAMPUS DAGO UNIKOM plaque
  addBox(underpassGroup, underLen, underH, 0.22, underMidX, underMidY, ub.maxZ + 0.08, whiteStuccoMat);
  addBox(underpassGroup, underLen, underH, 0.22, underMidX, underMidY, ub.minZ - 0.08, whiteStuccoMat);
  addBox(underpassGroup, 0.42, underH, 0.28, -66.8, underMidY, ub.maxZ - 0.04, warmWhiteTrimMat);
  addBox(underpassGroup, 0.58, 0.22, 0.03, -63.2, underCeilY - 0.55, ub.maxZ - 0.04, royalBlueBalconyMat);

  // 5-Seater Glossy Turquoise-Green Fiberglass "UNIKOM" Waiting Bench on South wall (Photo 3!)
  const addTurquoiseBench = (
    parent: THREE.Object3D,
    bx: number,
    bz: number,
    rotY: number,
    seatCount = 5,
    name?: string
  ) => {
    const bg = new THREE.Group();
    if (name) bg.name = name;
    bg.position.set(bx, mcFloorY, bz);
    bg.rotation.y = rotY;
    const spacing = 0.56;
    const totalW = seatCount * spacing;
    // Black steel horizontal beam & 3 T-legs
    addBox(bg, totalW - 0.12, 0.055, 0.08, 0, 0.4, 0, darkMetalMat);
    for (const lx of [-totalW * 0.42, 0, totalW * 0.42]) {
      addBox(bg, 0.05, 0.4, 0.05, lx, 0.2, 0, darkMetalMat);
      addBox(bg, 0.06, 0.03, 0.46, lx, 0.015, 0.04, darkMetalMat);
    }
    for (let i = 0; i < seatCount; i += 1) {
      const sx = -totalW * 0.5 + (i + 0.5) * spacing;
      // Molded seat pan + curved backrest with yellow UNIKOM stencil
      addBox(bg, 0.48, 0.05, 0.44, sx, 0.44, 0.06, turquoiseSeatMat);
      const back = addBox(bg, 0.48, 0.44, 0.05, sx, 0.67, -0.15, turquoiseBackMat);
      back.rotation.x = -0.12;
    }
    parent.add(bg);
  };
  addTurquoiseBench(underpassGroup, -62.8, ub.maxZ - 0.36, Math.PI, 5, 'UnikomMiracleTurquoiseBench');

  // North Wall Utility Row: Listrik Pintar + Blue PLN Door + Twin PLN Metering Cabinets + Transformer Room (Photos 4–7!)
  const plnWallGroup = new THREE.Group();
  plnWallGroup.name = 'UnikomMiraclePlnWall';
  const northFaceZ = ub.minZ + 0.04;

  // 1. Dark-blue louvered exhaust vent + weathered "Listrik Pintar / Area Bandung" kWh box (Photo 4)
  addBox(plnWallGroup, 0.96, 0.48, 0.1, -62.2, mcFloorY + 2.24, northFaceZ + 0.04, darkBlueVentMat);
  addBox(plnWallGroup, 0.56, 0.86, 0.26, -62.2, mcFloorY + 1.54, northFaceZ + 0.13, acUnitMat);
  const lpFace = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.54, 0.84)), listrikMat);
  lpFace.position.set(-62.2, mcFloorY + 1.54, northFaceZ + 0.265);
  plnWallGroup.add(lpFace);

  // 2. Royal-Blue Heavy Steel PLN Utility Door with safety placards (Photo 5)
  addBox(plnWallGroup, 1.38, 2.22, 0.08, -64.4, mcFloorY + 1.11, northFaceZ + 0.03, darkBlueVentMat);
  const blueDoorFace = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(1.34, 2.18)), plnBlueDoorMat);
  blueDoorFace.position.set(-64.4, mcFloorY + 1.11, northFaceZ + 0.075);
  plnWallGroup.add(blueDoorFace);

  // 3. Twin PLN Metering Cabinets + glowing red LED + beige tall box (Photo 6)
  addBox(plnWallGroup, 0.62, 0.72, 0.24, -66.85, mcFloorY + 1.66, northFaceZ + 0.12, warmWhiteTrimMat);
  const meterFace = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.6, 0.7)), plnMeterMat);
  meterFace.position.set(-66.85, mcFloorY + 1.66, northFaceZ + 0.245);
  plnWallGroup.add(meterFace);
  // Lower dark lightning-bolt meter box with red LED
  addBox(plnWallGroup, 0.56, 0.54, 0.24, -66.85, mcFloorY + 0.98, northFaceZ + 0.12, darkMetalMat);
  addBox(plnWallGroup, 0.05, 0.05, 0.04, -66.85, mcFloorY + 1.1, northFaceZ + 0.25, ledRedMat);
  // Adjacent tall beige PLN meter cabinet
  addBox(plnWallGroup, 0.68, 1.36, 0.28, -65.95, mcFloorY + 1.36, northFaceZ + 0.14, acUnitMat);

  // 4. Large Gray Double-Leaf Steel "TRANSFORMER ROOM" Door + amber top label (Photo 7)
  addBox(plnWallGroup, 1.96, 2.38, 0.1, -70.6, mcFloorY + 1.19, northFaceZ + 0.04, darkMetalMat);
  const transFace = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(1.92, 2.34)), transformerMat);
  transFace.position.set(-70.6, mcFloorY + 1.19, northFaceZ + 0.095);
  plnWallGroup.add(transFace);
  // Small amber "ALARM TEMPERATURE TRANSFORMER OIL" header plate above door
  addBox(plnWallGroup, 0.56, 0.12, 0.04, -70.6, mcFloorY + 2.54, northFaceZ + 0.04, darkWoodMat);

  underpassGroup.add(plnWallGroup);
  group.add(underpassGroup);

  // =========================================================================
  // 3. SUNLIT OPEN-AIR MIRACLE INNER COURTYARD (Photos 8, 10, 11, 13, 14, 15)
  //    sx = -86.0 .. -73.8, z = -63.8 .. -47.2, floor = SW_Y - 1.75m (OPEN SKY ABOVE!)
  // =========================================================================
  const cb = MIRACLE_COURTYARD_BOUNDS;
  const courtW = cb.maxSx - cb.minSx; // 12.2m
  const courtMidX = (cb.minSx + cb.maxSx) * 0.5; // -79.9
  const courtD = cb.maxZ - cb.minZ; // 16.6m
  const courtMidZ = (cb.minZ + cb.maxZ) * 0.5; // -55.5

  const courtyardGroup = new THREE.Group();
  courtyardGroup.name = 'UnikomMiracleInnerCourtyard';

  // Continuous checkered crazy-paving slate + cream-tile courtyard floor (notched cleanly around mossy ramp)
  // Same world-aligned 1.35m grid as the underpass so the strips run continuously out of the passage (Photo 10)
  const courtFloorA = addBox(courtyardGroup, courtW, 0.14, 13.2, courtMidX, mcFloorY - 0.07, -53.8, courtyardFloorMat);
  applyWorldPavingUv(courtFloorA.geometry, courtMidX, -53.8, pavingPhaseX, pavingPhaseZ);
  const courtFloorB = addBox(courtyardGroup, 6.6, 0.14, 3.6, -82.7, mcFloorY - 0.07, -62.2, courtyardFloorMat);
  applyWorldPavingUv(courtFloorB.geometry, -82.7, -62.2, pavingPhaseX, pavingPhaseZ);

  // Helper: Stacked Beige Split-AC Outdoor Condenser Units (Photos 8, 10, 11, 14, 15)
  const addAcUnit = (parent: THREE.Object3D, x: number, y: number, z: number, rotY = 0) => {
    const ac = new THREE.Group();
    ac.position.set(x, y, z);
    ac.rotation.y = rotY;
    addBox(ac, 0.72, 0.52, 0.3, 0, 0, 0, acUnitMat);
    const fan = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.18, 0.18, 0.04, 12)), darkMetalMat);
    fan.rotation.x = Math.PI / 2;
    fan.position.set(-0.1, 0, 0.15);
    ac.add(fan);
    parent.add(ac);
  };

  // Helper: Lush Green Planter Bed along courtyard perimeter (Photos 10, 11, 15)
  const bushGeo = trackGeo(new THREE.IcosahedronGeometry(0.32, 1));
  const addPlanterStrip = (
    parent: THREE.Object3D,
    x0: number,
    z0: number,
    x1: number,
    z1: number,
    count: number
  ) => {
    const len = Math.hypot(x1 - x0, z1 - z0);
    const mx = (x0 + x1) * 0.5;
    const mz = (z0 + z1) * 0.5;
    const isAlongZ = Math.abs(z1 - z0) > Math.abs(x1 - x0);
    addBox(
      parent,
      isAlongZ ? 0.62 : len,
      0.24,
      isAlongZ ? len : 0.62,
      mx,
      mcFloorY + 0.12,
      mz,
      warmWhiteTrimMat
    );
    for (let i = 0; i < count; i += 1) {
      const t = (i + 0.5) / count;
      const b = new THREE.Mesh(bushGeo, i % 2 === 0 ? foliageDarkMat : foliageLightMat);
      b.position.set(
        THREE.MathUtils.lerp(x0, x1, t),
        mcFloorY + 0.42 + (i % 3) * 0.07,
        THREE.MathUtils.lerp(z0, z1, t)
      );
      b.scale.set(1.05, 0.78, 1.05);
      parent.add(b);
    }
  };

  // 3A. WEST GLASS OFFICE FACADE + 4-STORY WHITE ACADEMIC BUILDING (Photo 11 & 14: sx = -85.8)
  const westFacadeGroup = new THREE.Group();
  westFacadeGroup.name = 'UnikomMiracleWestGlassFacade';
  // Levels measured by perspective from the annotated reference photo (students 1.68m, camera eye 1.55m on the
  // photo's horizon row): storefront glass 2.6m, projecting canopy soffit 4.2m, canopy fascia top 5.0m,
  // then ~3.6m upper floors.
  const westH = 16.4;
  addBox(westFacadeGroup, 0.4, westH, courtD + 0.4, cb.minSx, mcFloorY + westH * 0.5, courtMidZ, whiteStuccoMat);
  // Tall ground-floor projecting concrete canopy slab with deep white fascia (soffit 4.20m, top 5.00m, 1.2m deep)
  addBox(westFacadeGroup, 1.2, 0.8, courtD, cb.minSx + 0.8, mcFloorY + 4.6, courtMidZ, whiteStuccoMat);
  addBox(westFacadeGroup, 1.24, 0.08, courtD + 0.04, cb.minSx + 0.8, mcFloorY + 5.04, courtMidZ, warmWhiteTrimMat);
  // Horizontal floor cornice ledges between the upper stories
  for (const fy of [8.1, 11.7, 15.3]) {
    addBox(westFacadeGroup, 0.75, 0.24, courtD + 0.2, cb.minSx + 0.35, mcFloorY + fy, courtMidZ, warmWhiteTrimMat);
  }
  // 2 Wide Ground-Floor Aluminum-Framed Glass Office Storefronts with frosted privacy stripes (Photo 11!)
  // 2.30m glass door leaves + transom = 2.60m storefront, plain white stucco wall above up to the canopy soffit.
  const storeH = 2.6;
  for (const gz of [-59.4, -53.8]) {
    addBox(westFacadeGroup, 0.12, storeH, 4.4, cb.minSx + 0.24, mcFloorY + storeH * 0.5 + 0.015, gz, glassOfficeMat);
    addBox(westFacadeGroup, 0.16, 0.1, 4.5, cb.minSx + 0.26, mcFloorY + storeH + 0.03, gz, warmWhiteTrimMat);
    // Transom bar over the 2.30m door leaves
    addBox(westFacadeGroup, 0.15, 0.06, 4.36, cb.minSx + 0.27, mcFloorY + 2.3, gz, silverAluMat);
    addBox(westFacadeGroup, 0.14, 0.32, 4.32, cb.minSx + 0.28, mcFloorY + 1.24, gz, frostedBandMat);
    for (const mz of [-2.18, -0.72, 0.72, 2.18]) {
      addBox(westFacadeGroup, 0.16, storeH + 0.01, 0.07, cb.minSx + 0.28, mcFloorY + storeH * 0.5 + 0.015, gz + mz, silverAluMat);
    }
    // Blue UNIKOM round sticker on glass door panel
    const sticker = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(0.11, 12)), royalBlueBalconyMat);
    sticker.position.set(cb.minSx + 0.34, mcFloorY + 1.85, gz + 0.15);
    sticker.rotation.y = Math.PI / 2;
    westFacadeGroup.add(sticker);
  }
  // Dark tinted window bay on South-West corner + lush planter bed below it (Photo 11 left!)
  // Head height aligned with the storefronts (2.62m), sill hidden behind the planter bed
  addBox(westFacadeGroup, 0.14, 2.435, 3.6, cb.minSx + 0.24, mcFloorY + 1.4, -49.2, darkGlassMat);
  addPlanterStrip(westFacadeGroup, cb.minSx + 0.56, -51.4, cb.minSx + 0.56, -47.6, 8);
  // Stacked pairs of beige AC outdoor units beside the glass storefronts (Photo 11!)
  addAcUnit(westFacadeGroup, cb.minSx + 0.36, mcFloorY + 1.98, -51.6, Math.PI / 2);
  addAcUnit(westFacadeGroup, cb.minSx + 0.36, mcFloorY + 1.05, -51.6, Math.PI / 2);
  addAcUnit(westFacadeGroup, cb.minSx + 0.36, mcFloorY + 1.05, -56.6, Math.PI / 2);
  // Upper-story dark aluminum windows + dark iron pipe railings + AC condensers (Photos 8, 11, 14)
  for (const wy of [6.3, 9.9, 13.5]) {
    for (const wz of [-59.4, -53.8, -49.2]) {
      addBox(westFacadeGroup, 0.12, 2.1, 3.6, cb.minSx + 0.24, mcFloorY + wy, wz, darkGlassMat);
      addBox(westFacadeGroup, 0.16, 2.16, 0.07, cb.minSx + 0.26, mcFloorY + wy, wz, silverAluMat);
    }
    // Exterior dark iron maintenance catwalk railing bars
    addBox(westFacadeGroup, 0.05, 0.05, courtD - 0.8, cb.minSx + 0.65, mcFloorY + wy - 0.15, courtMidZ, darkMetalMat);
    addBox(westFacadeGroup, 0.05, 0.05, courtD - 0.8, cb.minSx + 0.65, mcFloorY + wy - 0.65, courtMidZ, darkMetalMat);
    addAcUnit(westFacadeGroup, cb.minSx + 0.42, mcFloorY + wy - 0.8, -56.8, Math.PI / 2);
  }
  courtyardGroup.add(westFacadeGroup);

  // 3B. SOUTH SHADED WAITING LOUNGE, MADING BOARD & 4-STORY ROYAL-BLUE BALCONY WING (Photos 10, 14, 15)
  const southWingGroup = new THREE.Group();
  southWingGroup.name = 'UnikomMiracleSouthBlueBalconyWing';
  // Covered ground-floor lounge alcove floor, rear wall, ceiling & dark-brown square structural columns
  addBox(southWingGroup, 11.8, 0.05, 3.6, courtMidX, mcFloorY + 0.025, cb.maxZ + 1.6, mintTileMat);
  addBox(southWingGroup, 12.2, 16.2, 0.4, courtMidX, mcFloorY + 8.1, cb.maxZ + 3.4, whiteStuccoMat);
  addBox(southWingGroup, 12.0, 0.28, 3.8, courtMidX, mcFloorY + 3.25, cb.maxZ + 1.6, whiteStuccoMat);
  // Dark-brown square columns carry the lounge front under the white tower (Photo 10: none under the blue wing)
  for (const colX of [-78.0, -84.0]) {
    addBox(southWingGroup, 0.44, 3.2, 0.44, colX, mcFloorY + 1.6, cb.maxZ + 0.1, darkWoodMat);
  }
  // Turquoise-green UNIKOM waiting chairs inside shaded South lounge (Photos 10 & 15)
  addTurquoiseBench(southWingGroup, -79.8, cb.maxZ + 1.35, 0, 5);
  // Real-life composition above the lounge (annotated reference photos): the ROYAL-BLUE open balcony corridors
  // form a narrow ~4.0m bay on the EAST side (sx -77.8..-73.8); the remaining ~8.0m to the West building is a
  // solid white tower with ribbed pilasters and tall narrow windows.
  const blueMinSx = -77.8;
  const blueW = cb.maxSx - blueMinSx; // 4.0m
  const blueMidX = (blueMinSx + cb.maxSx) * 0.5;
  for (let floor = 1; floor <= 3; floor += 1) {
    const by = mcFloorY + 3.2 + (floor - 1) * 3.4;
    // Royal-blue horizontal balcony parapet band
    addBox(southWingGroup, blueW - 0.1, 1.05, 0.24, blueMidX, by + 0.52, cb.maxZ + 0.15, royalBlueBalconyMat);
    // White coping cap + corridor floor soffit
    addBox(southWingGroup, blueW, 0.12, 0.32, blueMidX, by + 1.08, cb.maxZ + 0.15, warmWhiteTrimMat);
    addBox(southWingGroup, blueW - 0.1, 0.22, 3.2, blueMidX, by + 3.2, cb.maxZ + 1.65, whiteStuccoMat);
  }
  // White tower face (sx -85.8..-77.8) rising from the lounge canopy to the roofline
  const towerMinSx = cb.minSx + 0.2;
  const towerW = blueMinSx - towerMinSx; // 8.0m
  const towerMidX = (towerMinSx + blueMinSx) * 0.5;
  const towerBaseY = mcFloorY + 3.39;
  const towerH = 16.2 - 3.39;
  addBox(southWingGroup, towerW, towerH, 0.3, towerMidX, towerBaseY + towerH * 0.5, cb.maxZ + 0.3, whiteStuccoMat);
  // Projecting white pier separating the tower from the blue balcony bay (Photo 15 right edge of the balconies)
  addBox(southWingGroup, 0.5, towerH, 0.55, blueMinSx - 0.25, towerBaseY + towerH * 0.5, cb.maxZ + 0.2, warmWhiteTrimMat);
  for (let fl = 0; fl < 4; fl += 1) {
    // Floor-line band (same 3.4m rhythm as the blue balcony floors)
    addBox(southWingGroup, towerW, 0.18, 0.4, towerMidX, towerBaseY + fl * 3.4 + 0.09, cb.maxZ + 0.12, warmWhiteTrimMat);
    if (fl === 3) break; // top band; parapet zone above stays blank
    const wy = towerBaseY + 1.55 + fl * 3.4;
    // Two tall narrow dark windows per floor flanked by vertical ribbed pilasters (Photo 10)
    for (const wx of [towerMidX - 1.3, towerMidX + 1.3]) {
      addBox(southWingGroup, 0.7, 2.1, 0.1, wx, wy, cb.maxZ + 0.13, darkGlassMat);
      addBox(southWingGroup, 0.86, 0.1, 0.16, wx, wy - 1.1, cb.maxZ + 0.11, warmWhiteTrimMat);
    }
    for (const px of [towerMidX - 2.4, towerMidX, towerMidX + 2.4]) {
      addBox(southWingGroup, 0.24, 3.0, 0.12, px, towerBaseY + fl * 3.4 + 0.18 + 1.5, cb.maxZ + 0.1, warmWhiteTrimMat);
    }
    // Split-AC condenser beside the windows, fan facing the courtyard (North, -Z)
    addAcUnit(southWingGroup, towerMidX + 3.1, wy - 0.6, cb.maxZ + 0.02, Math.PI);
  }
  // Wooden-framed campus MADING UNIKOM bulletin board + green planter + stacked AC units on East courtyard wall (Photos 10 & 15!)
  addBox(southWingGroup, 0.12, 1.48, 2.25, cb.maxSx - 0.08, mcFloorY + 1.68, -51.4, darkWoodMat);
  const madingPlane = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(2.12, 1.34)), madingMat);
  madingPlane.position.set(cb.maxSx - 0.15, mcFloorY + 1.68, -51.4);
  madingPlane.rotation.y = -Math.PI / 2;
  southWingGroup.add(madingPlane);
  addPlanterStrip(southWingGroup, cb.maxSx - 0.42, -54.8, cb.maxSx - 0.42, -48.0, 10);
  addAcUnit(southWingGroup, cb.maxSx - 0.36, mcFloorY + 2.15, -53.8, -Math.PI / 2);
  addAcUnit(southWingGroup, cb.maxSx - 0.36, mcFloorY + 1.32, -53.8, -Math.PI / 2);
  courtyardGroup.add(southWingGroup);

  // 3C. NORTH TALL WHITE LOUVERED-WINDOW TOWER BACKDROP (Photo 13: rising along z = -64.4)
  const northTowerGroup = new THREE.Group();
  northTowerGroup.name = 'UnikomMiracleNorthLouverTower';
  // Starts cleanly above B1 ceiling (SW_Y + 0.45) up to SW_Y + 26.0 so B1 portal stays wide open below!
  const ntBaseY = SW_Y + 0.45;
  const ntH = 24.5;
  addBox(northTowerGroup, 11.8, ntH, 0.4, -80.0, ntBaseY + ntH * 0.5, -64.45, whiteStuccoMat);
  for (let fl = 0; fl < 7; fl += 1) {
    const wy = ntBaseY + 2.2 + fl * 3.3;
    addBox(northTowerGroup, 2.2, 1.68, 0.16, -80.0, wy, -64.22, darkGlassMat);
    addBox(northTowerGroup, 2.45, 0.14, 0.28, -80.0, wy - 0.9, -64.18, warmWhiteTrimMat);
    // Horizontal aluminum louver slats flanking center glass pane (Photo 13!)
    for (let sl = -0.65; sl <= 0.65; sl += 0.22) {
      addBox(northTowerGroup, 0.55, 0.05, 0.18, -80.82, wy + sl, -64.2, silverAluMat);
      addBox(northTowerGroup, 0.55, 0.05, 0.18, -79.18, wy + sl, -64.2, silverAluMat);
    }
  }
  courtyardGroup.add(northTowerGroup);
  group.add(courtyardGroup);

  // =========================================================================
  // 4. CURVED MOSSY STEPPED CONCRETE RAMP CONNECTING TO SMART BUILDING B1 (Photo 12 & 15)
  //    sx = -79.4 .. -75.8, z = -64.4 .. -60.4, descending smoothly SW_Y - 1.75 -> SW_Y - 2.65
  // =========================================================================
  const mr = MIRACLE_MOSSY_RAMP_BOUNDS;
  const rampW = mr.maxSx - mr.minSx; // 3.6m
  const rampMidX = (mr.minSx + mr.maxSx) * 0.5; // -77.6
  const rampLenZ = mr.maxZ - mr.minZ; // 4.0m

  const mossyRampGroup = new THREE.Group();
  mossyRampGroup.name = 'UnikomMiracleMossySteppedRamp';

  // 13 weathered mossy concrete stepped treads descending North (-Z) into Smart Building B1
  // (B1 floor is 2.19m below the courtyard at real-life scale: 16.8cm risers on 30.8cm treads)
  const steps = 13;
  const stepD = rampLenZ / steps;
  const totalDrop = mcFloorY - bmFloorY; // 0.90m
  for (let i = 0; i < steps; i += 1) {
    const zCenter = mr.maxZ - (i + 0.5) * stepD;
    const stepTopY = mcFloorY - ((i + 0.5) / steps) * totalDrop;
    const h = Math.max(0.14, stepTopY - bmFloorY + 0.14);
    addBox(
      mossyRampGroup,
      rampW,
      h,
      stepD + 0.04,
      rampMidX,
      stepTopY - h * 0.5,
      zCenter,
      mossyRampMat
    );
  }

  // Crisp white low stepped concrete side parapets framing the mossy ramp (Photo 12 & 15!)
  // 3 stepped segments following the 2.19m descent; each is solid down to the B1 floor so the stair pit has closed sides.
  const parapetZ0 = mr.maxZ + 0.15;
  const parapetSegLen = (rampLenZ + 0.3) / 3;
  const parapetBotY = bmFloorY - 0.1;
  for (let s = 0; s < 3; s += 1) {
    const segMaxZ = parapetZ0 - s * parapetSegLen;
    const dropAtTop = Math.max(0, Math.min(1, (mr.maxZ - segMaxZ) / rampLenZ)) * totalDrop;
    const segTopY = mcFloorY - dropAtTop + 0.855;
    for (const px of [mr.minSx - 0.14, mr.maxSx + 0.14]) {
      addBox(
        mossyRampGroup,
        0.28,
        segTopY - parapetBotY,
        parapetSegLen,
        px,
        (segTopY + parapetBotY) * 0.5,
        segMaxZ - parapetSegLen * 0.5,
        whiteStuccoMat
      );
    }
  }
  // Raised white planter retaining bed East of mossy ramp overflowing with tropical dracaena/pandan foliage (Photo 12!)
  addBox(mossyRampGroup, 1.8, 1.25, 3.2, mr.maxSx + 1.05, mcFloorY + 0.15, -62.6, whiteStuccoMat);
  for (let i = 0; i < 12; i += 1) {
    const leaf = new THREE.Mesh(bushGeo, i % 2 === 0 ? foliageLightMat : foliageDarkMat);
    leaf.position.set(
      mr.maxSx + 0.5 + (i % 3) * 0.52,
      mcFloorY + 0.96 + (i % 2) * 0.14,
      -61.3 - Math.floor(i / 3) * 0.72
    );
    leaf.scale.set(1.1, 0.92, 1.05);
    mossyRampGroup.add(leaf);
  }

  group.add(mossyRampGroup);

  const dispose = () => {
    geometries.forEach((g) => g.dispose());
    materials.forEach((m) => m.dispose());
    textures.forEach((t) => t.dispose());
  };

  return { group, dispose };
}
