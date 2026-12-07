import * as THREE from 'three';
import {
  createBotanicalFoliageMaterial,
  createBotanicalLeafClusterTexture,
  createCrossedBotanicalCardGeometry,
} from './CourtyardVisualAssets';
import { DIPATI_UKUR_SHIFT_X } from './labLayout';
import type { OpenSourceCarVariant } from './OpenSourceCarLoader';

const HITS_RADIO_BILLBOARD_POSTER_URL = '/textures/unikom/poster_hits_radio_billboard.jpg';

export interface HitsRadioCarSlot {
  carRoot: THREE.Group;
  fallbackGroup: THREE.Group;
  variant: OpenSourceCarVariant;
  bodyHex: number;
  targetLength: number;
}

export interface HitsUnikomRadioBuildOptions {
  groundY: number;
}

export interface HitsUnikomRadioHandle {
  group: THREE.Group;
  carSlots: HitsRadioCarSlot[];
  dispose: () => void;
}

function makeCanvas(width: number, height: number): {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
} | null {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  return { canvas, ctx };
}

function createExposedBrickTexture(
  trackTex: (t: THREE.CanvasTexture) => THREE.CanvasTexture
): THREE.CanvasTexture | null {
  const created = makeCanvas(512, 256);
  if (!created) return null;
  const { canvas, ctx } = created;

  // Sandy pale cement mortar base
  ctx.fillStyle = '#c8c0b4';
  ctx.fillRect(0, 0, 512, 256);

  const brickColors = ['#7c4a38', '#8d5642', '#6b4032', '#9c6650', '#5e3b2e'];
  const rows = 8;
  const cols = 6;
  const rowH = 256 / rows;
  const colW = 512 / cols;

  for (let r = 0; r < rows; r++) {
    const xOffset = (r % 2) * (colW * 0.5);
    for (let c = -1; c <= cols; c++) {
      const bx = c * colW + xOffset + 3;
      const by = r * rowH + 3;
      const bw = colW - 6;
      const bh = rowH - 6;

      ctx.fillStyle = brickColors[(r * 5 + c + 7) % brickColors.length];
      ctx.fillRect(bx, by, bw, bh);

      // Subtle weathered Bandung moss/soot shading
      ctx.fillStyle = (r + c) % 3 === 0 ? 'rgba(30, 41, 59, 0.14)' : 'rgba(255, 255, 255, 0.06)';
      ctx.fillRect(bx, by, bw, bh * 0.4);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 1);
  return trackTex(tex);
}

function createCorrugatedAsbestosTexture(
  trackTex: (t: THREE.CanvasTexture) => THREE.CanvasTexture
): THREE.CanvasTexture | null {
  const created = makeCanvas(512, 256);
  if (!created) return null;
  const { canvas, ctx } = created;

  ctx.fillStyle = '#9ca3af';
  ctx.fillRect(0, 0, 512, 256);

  // Corrugated ribs (`asbes gelombang`)
  for (let x = 0; x < 512; x += 12) {
    ctx.fillStyle = '#737a84';
    ctx.fillRect(x, 0, 5, 256);
    ctx.fillStyle = '#bcc2ca';
    ctx.fillRect(x + 5, 0, 4, 256);
  }

  // Horizontal lap seams & tropical rain-stain variation
  ctx.fillStyle = 'rgba(51, 65, 85, 0.16)';
  ctx.fillRect(0, 124, 512, 8);
  for (let i = 0; i < 180; i++) {
    const sx = (i * 197) % 512;
    const sy = (i * 131) % 256;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(63, 72, 60, 0.12)' : 'rgba(226, 232, 240, 0.08)';
    ctx.fillRect(sx, sy, 6, 18);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 2);
  return trackTex(tex);
}

function createConcreteApronTexture(
  trackTex: (t: THREE.CanvasTexture) => THREE.CanvasTexture
): THREE.CanvasTexture | null {
  const created = makeCanvas(512, 512);
  if (!created) return null;
  const { canvas, ctx } = created;

  ctx.fillStyle = '#c4bfb2';
  ctx.fillRect(0, 0, 512, 512);

  // Aggregate speckle & tire wear shading
  for (let i = 0; i < 650; i++) {
    const px = (i * 179) % 512;
    const py = (i * 271) % 512;
    ctx.fillStyle = i % 3 === 0 ? 'rgba(71, 85, 105, 0.12)' : 'rgba(255, 255, 255, 0.09)';
    ctx.fillRect(px, py, 2 + (i % 4), 2 + (i % 3));
  }

  // Concrete expansion slab joints
  ctx.strokeStyle = 'rgba(71, 85, 105, 0.28)';
  ctx.lineWidth = 3;
  for (const pos of [128, 256, 384]) {
    ctx.beginPath();
    ctx.moveTo(pos, 0);
    ctx.lineTo(pos, 512);
    ctx.moveTo(0, pos);
    ctx.lineTo(512, pos);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  return trackTex(tex);
}

function createWeatheredPlasterTexture(
  trackTex: (t: THREE.CanvasTexture) => THREE.CanvasTexture
): THREE.CanvasTexture | null {
  const created = makeCanvas(512, 512);
  if (!created) return null;
  const { canvas, ctx } = created;

  ctx.fillStyle = '#e7e2d7';
  ctx.fillRect(0, 0, 512, 512);

  // Faint tropical rain-wash under eaves
  const topGrad = ctx.createLinearGradient(0, 0, 0, 120);
  topGrad.addColorStop(0, 'rgba(95, 92, 82, 0.16)');
  topGrad.addColorStop(1, 'rgba(95, 92, 82, 0)');
  ctx.fillStyle = topGrad;
  ctx.fillRect(0, 0, 512, 120);

  for (let i = 0; i < 1200; i++) {
    const gx = (i * 193 + 11) % 512;
    const gy = (i * 257 + 23) % 512;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(85, 80, 72, 0.055)' : 'rgba(255, 255, 255, 0.08)';
    ctx.fillRect(gx, gy, 2, 2);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 1);
  tex.anisotropy = 4;
  return trackTex(tex);
}

function createReflectiveStudioGlassTexture(
  trackTex: (t: THREE.CanvasTexture) => THREE.CanvasTexture
): THREE.CanvasTexture | null {
  const created = makeCanvas(256, 256);
  if (!created) return null;
  const { canvas, ctx } = created;

  const base = ctx.createLinearGradient(0, 0, 0, 256);
  base.addColorStop(0, '#1f3b54');
  base.addColorStop(0.45, '#152938');
  base.addColorStop(1, '#0c1822');
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, 256, 256);

  // Subtle interior room glow behind glass
  const glow = ctx.createRadialGradient(128, 175, 12, 128, 175, 96);
  glow.addColorStop(0, 'rgba(254, 215, 170, 0.18)');
  glow.addColorStop(1, 'rgba(254, 215, 170, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 50, 256, 206);

  // Diagonal sky & canopy reflections
  ctx.fillStyle = 'rgba(186, 230, 253, 0.24)';
  ctx.beginPath();
  ctx.moveTo(0, 48);
  ctx.lineTo(124, 0);
  ctx.lineTo(166, 0);
  ctx.lineTo(0, 92);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = 'rgba(224, 242, 254, 0.13)';
  ctx.beginPath();
  ctx.moveTo(80, 256);
  ctx.lineTo(256, 92);
  ctx.lineTo(256, 134);
  ctx.lineTo(124, 256);
  ctx.closePath();
  ctx.fill();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return trackTex(tex);
}

function createPorchTileTexture(
  trackTex: (t: THREE.CanvasTexture) => THREE.CanvasTexture
): THREE.CanvasTexture | null {
  const created = makeCanvas(256, 256);
  if (!created) return null;
  const { canvas, ctx } = created;

  ctx.fillStyle = '#aeb5be';
  ctx.fillRect(0, 0, 256, 256);
  const step = 32;
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const v = 172 + ((r * 3 + c * 5) % 12);
      ctx.fillStyle = `rgb(${v}, ${v + 3}, ${v + 6})`;
      ctx.fillRect(c * step + 1, r * step + 1, step - 2, step - 2);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 8);
  tex.anisotropy = 4;
  return trackTex(tex);
}

function createInkubatorBillboardTexture(
  trackTex: (t: THREE.CanvasTexture) => THREE.CanvasTexture
): THREE.CanvasTexture | null {
  const created = makeCanvas(1024, 588);
  if (!created) return null;
  const { canvas, ctx } = created;

  // Polished dark broadcast studio backdrop
  ctx.fillStyle = '#0b1324';
  ctx.fillRect(0, 0, 1024, 588);

  // Crisp metallic white inner border frame
  ctx.strokeStyle = '#f8fafc';
  ctx.lineWidth = 8;
  ctx.strokeRect(8, 8, 1008, 572);

  // Studio-lit radio program collage panels (gradients, equalizer bars, broadcast mics & announcer portraits)
  const djCards = [
    { x: 18, y: 18, w: 230, h: 256, c1: '#f59e0b', c2: '#b45309', jacket: '#1e293b', accent: '#fef08a', tag: 'MORNING SHOW' },
    { x: 776, y: 18, w: 230, h: 256, c1: '#ef4444', c2: '#991b1b', jacket: '#0f172a', accent: '#fecaca', tag: 'HITS DRIVE' },
    { x: 18, y: 286, w: 230, h: 234, c1: '#e11d48', c2: '#881337', jacket: '#f8fafc', accent: '#fde047', tag: 'REQUEST 103.9' },
    { x: 262, y: 318, w: 244, h: 202, c1: '#eab308', c2: '#a16207', jacket: '#0f172a', accent: '#ffffff', tag: 'KAMPUS TALK' },
    { x: 518, y: 318, w: 244, h: 202, c1: '#2563eb', c2: '#1e3a8a', jacket: '#f97316', accent: '#bae6fd', tag: 'LIVE BANDUNG' },
    { x: 776, y: 286, w: 230, h: 234, c1: '#f97316', c2: '#9a3412', jacket: '#1e293b', accent: '#fef3c7', tag: 'NIGHT GROOVE' },
  ];
  for (let idx = 0; idx < djCards.length; idx++) {
    const p = djCards[idx];
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(p.x - 3, p.y - 3, p.w + 6, p.h + 6);

    const cardGrad = ctx.createLinearGradient(p.x, p.y, p.x, p.y + p.h);
    cardGrad.addColorStop(0, p.c1);
    cardGrad.addColorStop(1, p.c2);
    ctx.fillStyle = cardGrad;
    ctx.fillRect(p.x, p.y, p.w, p.h);

    // Soft radial studio key-light glow behind presenter
    const spot = ctx.createRadialGradient(
      p.x + p.w * 0.5,
      p.y + p.h * 0.36,
      10,
      p.x + p.w * 0.5,
      p.y + p.h * 0.36,
      p.w * 0.52
    );
    spot.addColorStop(0, 'rgba(255, 255, 255, 0.34)');
    spot.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = spot;
    ctx.fillRect(p.x, p.y, p.w, p.h);

    // Subtle graphic audio equalizer bars along background bottom
    ctx.fillStyle = 'rgba(255, 255, 255, 0.16)';
    for (let b = 0; b < 11; b++) {
      const bh = 18 + ((idx * 17 + b * 23) % 52);
      ctx.fillRect(p.x + 12 + b * ((p.w - 24) / 11), p.y + p.h - 42 - bh, 10, bh);
    }

    // Polished presenter bust silhouette (hair, warm skin, headphones, rounded shoulders & studio mic)
    const cx = p.x + p.w * 0.5;
    const headY = p.y + p.h * 0.36;
    // Rounded shoulders & jacket
    ctx.fillStyle = p.jacket;
    ctx.beginPath();
    ctx.ellipse(cx, p.y + p.h * 0.78, p.w * 0.31, p.h * 0.25, 0, Math.PI, 0);
    ctx.fill();
    // Neck + head
    ctx.fillStyle = '#e6b89c';
    ctx.fillRect(cx - 11, headY + 24, 22, 22);
    ctx.beginPath();
    ctx.ellipse(cx, headY, 29, 34, 0, 0, Math.PI * 2);
    ctx.fill();
    // Hair cap
    ctx.fillStyle = '#18181b';
    ctx.beginPath();
    ctx.ellipse(cx, headY - 12, 31, 24, 0, Math.PI, 0);
    ctx.fill();
    // Studio headphones band + earcups
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(cx, headY - 2, 36, Math.PI * 1.06, -Math.PI * 0.06);
    ctx.stroke();
    ctx.fillStyle = '#334155';
    ctx.fillRect(cx - 38, headY - 10, 10, 24);
    ctx.fillRect(cx + 28, headY - 10, 10, 24);
    // Broadcast boom mic beside presenter
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(p.x + p.w * 0.14, p.y + p.h - 38);
    ctx.lineTo(cx - 20, headY + 24);
    ctx.stroke();
    ctx.fillStyle = '#1e293b';
    ctx.beginPath();
    ctx.arc(cx - 18, headY + 22, 9, 0, Math.PI * 2);
    ctx.fill();

    // Crisp lower program title ribbon
    ctx.fillStyle = 'rgba(11, 19, 36, 0.9)';
    ctx.fillRect(p.x, p.y + p.h - 38, p.w, 38);
    ctx.fillStyle = p.accent;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '900 18px "Segoe UI", Arial, sans-serif';
    ctx.fillText(p.tag, cx, p.y + p.h - 19);
  }

  // Central bright lime-green & sunny-yellow sunburst "Hits Unikom RADIO 103.9 FM" hero logo panel
  const centerGrad = ctx.createRadialGradient(512, 148, 24, 512, 162, 280);
  centerGrad.addColorStop(0, '#fef08a');
  centerGrad.addColorStop(0.55, '#84cc16');
  centerGrad.addColorStop(1, '#15803d');
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(257, 15, 510, 294);
  ctx.fillStyle = centerGrad;
  ctx.fillRect(262, 20, 500, 284);

  // Subtle radio wave rings behind hero wordmark
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.22)';
  ctx.lineWidth = 3;
  for (const r of [72, 118, 168]) {
    ctx.beginPath();
    ctx.arc(512, 140, r, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Bold stylized red-outlined white "Hits Unikom" script emblem + "RADIO 103.9 FM" pill
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  ctx.lineWidth = 12;
  ctx.strokeStyle = '#991b1b';
  ctx.font = 'italic 900 76px "Segoe UI", Arial, sans-serif';
  ctx.strokeText('Hits Unikom', 512, 134);
  ctx.fillStyle = '#ffffff';
  ctx.fillText('Hits Unikom', 512, 134);

  ctx.fillStyle = '#1d4ed8';
  ctx.fillRect(320, 198, 384, 58);
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 4;
  ctx.strokeRect(320, 198, 384, 58);
  ctx.fillStyle = '#fef08a';
  ctx.font = '900 32px "Segoe UI", Arial, sans-serif';
  ctx.fillText('RADIO 103.9 FM', 512, 228);

  // Bottom dark footer strip
  ctx.fillStyle = '#0b1324';
  ctx.fillRect(0, 530, 1024, 58);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 24px "Segoe UI", Arial, sans-serif';
  ctx.fillText('www.hitsunikomradio.com  ·  TEMPAT HIMA & STUDIO UNIKOM BANDUNG', 512, 559);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return trackTex(tex);
}

/**
 * Builds the 1:1 photo-matched **Inkubator Bisnis Teknologi UNIKOM / Blue-Veranda Annex**
 * sandwiched cleanly between Unikommart Dining Pavilion (`z = +14.0`) and HITS UNIKOM (`z = +22.8`),
 * featuring a deep 7.85m concrete 3-car parking apron, royal-blue veranda fascia, exposed brick parapet,
 * large sky-blue billboard, and 3 nose-in parked passenger cars matching Images 2, 3, and 4.
 */
export function buildHitsUnikomRadioBuilding(
  options: HitsUnikomRadioBuildOptions
): HitsUnikomRadioHandle {
  const { groundY } = options;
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
  const trackTex = <T extends THREE.Texture>(t: T): T => {
    textures.push(t);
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
    mesh.castShadow = castShadow;
    mesh.receiveShadow = true;
    if (name) mesh.name = name;
    parent.add(mesh);
    return mesh;
  };

  const group = new THREE.Group();
  group.name = 'HitsUnikomRadioBuilding';
  // Shifted -3.6m North so Tempat HIMA veranda & billboard join flush with the shortened 6.8m pergola (z = 10.35..19.15)
  group.position.set(0, groundY, -3.6);

  // Calibrated Street View PBR materials with realistic procedural textures
  const creamPlasterTex = createWeatheredPlasterTexture(trackTex);
  const creamWallMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: creamPlasterTex ? 0xffffff : 0xe6e1d5,
      map: creamPlasterTex ?? undefined,
      roughness: 0.85,
      metalness: 0.03,
    })
  );
  const brightWhiteMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.72, metalness: 0.05 })
  );
  const royalBlueMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.38, metalness: 0.38 })
  );
  const darkWoodMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x4e3220, roughness: 0.72, metalness: 0.06 })
  );
  const brassMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xd4af37, roughness: 0.28, metalness: 0.85 })
  );
  const darkSteelMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.48, metalness: 0.65 })
  );
  const foundationSkirtMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.92 })
  );
  const studioGlassTex = createReflectiveStudioGlassTexture(trackTex);
  const studioGlassMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: studioGlassTex ? 0xffffff : 0x162430,
      map: studioGlassTex ?? undefined,
      roughness: 0.12,
      metalness: 0.66,
    })
  );
  const carGlassMat = trackMat(
    new THREE.MeshPhysicalMaterial({ color: 0x132635, roughness: 0.08, metalness: 0.35, clearcoat: 0.95 })
  );
  const porchTileTex = createPorchTileTexture(trackTex);
  const porchFloorMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: porchTileTex ? 0xffffff : 0x9ca3af,
      map: porchTileTex ?? undefined,
      roughness: 0.72,
    })
  );
  const porchLightMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xfffbeb, emissive: 0xfef3c7, emissiveIntensity: 0.8, roughness: 0.25 })
  );
  const doormatGreenMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.92 })
  );
  const curbStoneMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x878379, roughness: 0.92 })
  );
  const hrBotanicalLeafTex = createBotanicalLeafClusterTexture();
  if (hrBotanicalLeafTex) trackTex(hrBotanicalLeafTex);
  const foliageMat = trackMat(createBotanicalFoliageMaterial(hrBotanicalLeafTex, 0x6ea454, 0.84));
  const paintLineMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xdcd8cc, roughness: 0.88 })
  );
  const rubberTireMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.9 })
  );
  const silverRimMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.2, metalness: 0.88 })
  );
  const headlightMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xfefce8, emissive: 0xfef9c3, emissiveIntensity: 0.32, roughness: 0.16 })
  );
  const taillightMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xdc2626, emissive: 0x991b1b, emissiveIntensity: 0.25, roughness: 0.22 })
  );

  const brickTex = createExposedBrickTexture(trackTex);
  const brickWallMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: brickTex ? 0xffffff : 0x7c4a38,
      map: brickTex ?? undefined,
      roughness: 0.9,
    })
  );

  const asbestosTex = createCorrugatedAsbestosTexture(trackTex);
  const asbestosRoofMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: asbestosTex ? 0xffffff : 0x9ca3af,
      map: asbestosTex ?? undefined,
      roughness: 0.84,
      metalness: 0.08,
    })
  );

  const apronTex = createConcreteApronTexture(trackTex);
  const concreteApronMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: apronTex ? 0xffffff : 0xc4bfb2,
      map: apronTex ?? undefined,
      roughness: 0.88,
    })
  );

  const billboardTex = createInkubatorBillboardTexture(trackTex);
  const billboardMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: billboardTex ?? undefined,
      roughness: 0.34,
      metalness: 0.06,
    })
  );

  // =========================================================================
  // 1. DEEP 10.85m LIGHT-GREY CONCRETE APRON, SLOPED CURB & 3 PARKED CARS
  //    (x = -32.80 .. -21.95, z = +14.02 .. +22.77)
  // =========================================================================
  const apronGroup = new THREE.Group();
  apronGroup.name = 'HitsRadioParkingApron';

  const apronWestX = -29.8 + DIPATI_UKUR_SHIFT_X;
  const apronEastX = -23.25;
  const apronW = apronEastX - apronWestX;
  const apronCenterX = (apronWestX + apronEastX) * 0.5;

  // Concrete apron deck flush to sidewalk edge x = -32.80
  addBox(apronGroup, apronW, 0.06, 8.75, apronCenterX, 0.03, 18.395, concreteApronMat);
  // Solid lower stone foundation skirt dropping smoothly to y = -1.32 (closes courtyard step gap!)
  addBox(
    apronGroup,
    9.45 - DIPATI_UKUR_SHIFT_X,
    1.32,
    8.75,
    -25.05 + DIPATI_UKUR_SHIFT_X * 0.5,
    -0.66,
    18.395,
    foundationSkirtMat
  );

  // Subtle cream-white parking bay lines (2.5m-2.7m wide bays matching Image 3 & 4)
  for (const lz of [14.3, 17.0, 19.75, 22.4]) {
    addBox(apronGroup, 3.7, 0.012, 0.09, -25.25, 0.064, lz, paintLineMat);
  }

  // Sloped concrete transition curb separating apron from HITS UNIKOM cobblestone on right (z = 22.68)
  addBox(apronGroup, apronW - 0.1, 0.18, 0.24, apronCenterX, 0.09, 22.68, curbStoneMat, undefined, true);
  addBox(apronGroup, apronW - 0.1, 0.04, 0.28, apronCenterX, 0.19, 22.68, brightWhiteMat);

  // 2 sculpted 1:1 nose-in parked passenger vehicles (ExtrudeGeometry smooth MPV & crossover, nose facing West -X!)
  // Centered at x = -25.32 -> spanning x = -27.36 .. -23.28 (leaves x = -32.80 .. -27.36 open driveway)
  const sharedTireGeo = trackGeo(new THREE.CylinderGeometry(0.3, 0.3, 0.21, 20));
  const sharedRimGeo = trackGeo(new THREE.CylinderGeometry(0.18, 0.18, 0.225, 16));
  const sharedHubGeo = trackGeo(new THREE.CylinderGeometry(0.055, 0.055, 0.235, 10));

  const carSlots: HitsRadioCarSlot[] = [];

  const addParkedCar = (cz: number, bodyHex: number, isMpv: boolean) => {
    const carRoot = new THREE.Group();
    carRoot.position.set(-25.32, 0.06, cz);
    carRoot.rotation.y = -Math.PI / 2; // GLB nose faces +Z -> rotated -90 deg faces West (-X)
    const car = new THREE.Group();
    car.rotation.y = Math.PI / 2; // Keep procedural fallback aligned West (-X) before GLB swaps in
    const paintMat = trackMat(
      new THREE.MeshPhysicalMaterial({
        color: bodyHex,
        roughness: 0.2,
        metalness: 0.42,
        clearcoat: 0.86,
        clearcoatRoughness: 0.12,
      })
    );
    // Smooth sculpted side silhouette via ExtrudeGeometry (nose at -X, rear at +X)
    const bodyShape = new THREE.Shape();
    if (isMpv) {
      // Realistic Indonesian MPV (Suzuki APV / Avanza silhouette)
      bodyShape.moveTo(-1.98, 0.3);
      bodyShape.lineTo(-1.96, 0.72);
      bodyShape.quadraticCurveTo(-1.82, 0.94, -1.32, 1.02); // short MPV hood
      bodyShape.lineTo(-0.82, 1.62); // raked windshield
      bodyShape.quadraticCurveTo(0.28, 1.68, 1.64, 1.58); // tall MPV roofline
      bodyShape.lineTo(1.94, 0.96); // steep rear tailgate
      bodyShape.lineTo(1.98, 0.34);
      bodyShape.closePath();
    } else {
      // Realistic compact crossover SUV (Honda WR-V / Raize silhouette)
      bodyShape.moveTo(-1.98, 0.32);
      bodyShape.lineTo(-1.96, 0.72);
      bodyShape.quadraticCurveTo(-1.76, 0.92, -1.02, 0.96); // longer crossover hood
      bodyShape.lineTo(-0.42, 1.48); // raked windshield
      bodyShape.quadraticCurveTo(0.35, 1.54, 1.24, 1.46); // sleek roof
      bodyShape.lineTo(1.82, 0.96); // sloped rear hatch
      bodyShape.lineTo(1.96, 0.72);
      bodyShape.lineTo(1.94, 0.32);
      bodyShape.closePath();
    }
    const bodyGeo = trackGeo(
      new THREE.ExtrudeGeometry(bodyShape, {
        depth: 1.56,
        bevelEnabled: true,
        bevelThickness: 0.07,
        bevelSize: 0.06,
        bevelSegments: 3,
      })
    );
    bodyGeo.translate(0, 0, -0.78);
    const bodyMesh = new THREE.Mesh(bodyGeo, paintMat);
    bodyMesh.castShadow = true;
    bodyMesh.receiveShadow = true;
    car.add(bodyMesh);

    // Sculpted recessed tinted cabin greenhouse
    const glassShape = new THREE.Shape();
    if (isMpv) {
      glassShape.moveTo(-1.22, 1.02);
      glassShape.lineTo(-0.76, 1.56);
      glassShape.lineTo(1.56, 1.52);
      glassShape.lineTo(1.82, 1.02);
    } else {
      glassShape.moveTo(-0.92, 0.98);
      glassShape.lineTo(-0.36, 1.42);
      glassShape.lineTo(1.18, 1.4);
      glassShape.lineTo(1.66, 0.98);
    }
    glassShape.closePath();
    const glassGeo = trackGeo(
      new THREE.ExtrudeGeometry(glassShape, {
        depth: 1.44,
        bevelEnabled: true,
        bevelThickness: 0.03,
        bevelSize: 0.02,
        bevelSegments: 2,
      })
    );
    glassGeo.translate(0, 0, -0.72);
    car.add(new THREE.Mesh(glassGeo, carGlassMat));

    // Lower dark cladding skirt, chrome front grille, headlights, taillights, mirrors, roof rails & license plates
    addBox(car, 3.86, 0.14, 1.66, 0, 0.34, 0, darkSteelMat);
    addBox(car, 0.08, 0.22, 0.9, -2.0, 0.56, 0, darkSteelMat);
    addBox(car, 0.06, 0.045, 0.84, -2.02, 0.68, 0, silverRimMat);
    addBox(car, 0.04, 0.11, 0.38, -2.03, 0.4, 0, darkSteelMat);
    addBox(car, 0.04, 0.11, 0.38, 1.99, 0.46, 0, darkSteelMat);
    for (const hz of [-0.58, 0.58]) {
      addBox(car, 0.08, 0.14, 0.32, -1.98, 0.68, hz, headlightMat);
      addBox(car, 0.08, 0.18, 0.28, 1.96, 0.72, hz, taillightMat);
    }
    for (const mz of [-0.9, 0.9]) {
      addBox(car, 0.15, 0.1, 0.18, isMpv ? -0.92 : -0.58, 1.04, mz, paintMat);
    }
    if (!isMpv) {
      // Sleek crossover roof rails
      for (const rz of [-0.56, 0.56]) {
        addBox(car, 1.45, 0.04, 0.045, 0.35, 1.56, rz, silverRimMat);
      }
    }
    // 4 smooth 20-segment wheels with multi-ring alloy rims
    for (const wx of [-1.26, 1.24]) {
      for (const wz of [-0.77, 0.77]) {
        const tire = new THREE.Mesh(sharedTireGeo, rubberTireMat);
        tire.rotation.x = Math.PI / 2;
        tire.position.set(wx, 0.3, wz);
        tire.add(new THREE.Mesh(sharedRimGeo, silverRimMat), new THREE.Mesh(sharedHubGeo, darkSteelMat));
        car.add(tire);
      }
    }
    carRoot.add(car);
    apronGroup.add(carRoot);
    carSlots.push({
      carRoot,
      fallbackGroup: car,
      variant: isMpv ? 'MPV' : 'HATCHBACK',
      bodyHex,
      targetLength: isMpv ? 4.2 : 4.05,
    });
  };
  addParkedCar(21.1, 0xe2e8f0, false); // Crisp silver/white crossover in front of billboard (real textured 3D GLB!)

  group.add(apronGroup);

  // =========================================================================
  // 2. ENCLOSED 1-STORY TEMPAT HIMA ANNEX & SHADED ROYAL-BLUE VERANDA
  //    (x = -23.25 .. -20.30, z = +13.95 .. +22.65 — flush with Unikommart vine pergola!)
  // =========================================================================
  const verandaGroup = new THREE.Group();
  verandaGroup.name = 'HitsRadioBlueVeranda';

  // Enclosed warm-cream masonry body:
  // - North section starts at localZ = 14.80 (worldZ = 11.20) right where OldTerracottaBuilding ends, kept slim (x = -22.45..-21.60) so Lorong HIMA stays open!
  // - South section (localZ 17.20..22.65 -> worldZ 13.60..19.05) runs full depth (x = -22.45..-20.30) flush to GedungHitsRadio
  addBox(verandaGroup, 0.85, 3.35, 2.4, -22.025, 1.675, 16.0, creamWallMat, undefined, true);
  addBox(verandaGroup, 2.15, 3.35, 5.45, -21.375, 1.675, 19.925, creamWallMat, undefined, true);
  // Solid North return fascia trim at localZ = 14.04 (worldZ = 10.44) sealing junction with UnikommartDiningPavilion without clipping OldTerracottaBuilding
  addBox(verandaGroup, 0.85, 0.36, 0.14, -22.85, 3.04, 14.04, royalBlueMat, undefined, true);
  // Warm cream plastered veranda rear wall + pale plinth dado (no flat black void!)
  addBox(verandaGroup, 0.08, 0.52, 8.5, -22.45, 0.48, 18.3, curbStoneMat);

  // Raised shaded tiled porch floor (x = -23.27 .. -22.43, y = 0 .. 0.24)
  addBox(verandaGroup, 0.84, 0.24, 8.7, -22.85, 0.12, 18.3, porchFloorMat);
  // Green outdoor doormat in front of recessed studio entrance door
  addBox(verandaGroup, 0.62, 0.03, 1.15, -22.85, 0.255, 15.85, doormatGreenMat);

  // Continuous Royal-Blue Steel Fascia Beam along front veranda eave (y = 2.86 .. 3.22, flush with pergola blue beam!)
  addBox(verandaGroup, 0.14, 0.36, 8.72, -23.25, 3.04, 18.3, royalBlueMat, undefined, true);
  // Crisp white underside porch soffit + warm recessed fluorescent ceiling lamp
  addBox(verandaGroup, 0.84, 0.08, 8.66, -22.85, 3.16, 18.3, brightWhiteMat);
  addBox(verandaGroup, 0.1, 0.04, 1.35, -22.84, 3.1, 15.85, porchLightMat);

  // Three royal-blue square steel veranda columns along x = -23.22 with base plinth shoes
  for (const pz of [14.1, 18.0, 22.45]) {
    addBox(verandaGroup, 0.12, 3.04, 0.12, -23.22, 1.52, pz, royalBlueMat, undefined, true);
    addBox(verandaGroup, 0.2, 0.16, 0.2, -23.22, 0.3, pz, curbStoneMat);
  }

  // Human-scale 0.92m x 2.10m paneled wooden entrance door with brass handle & glass transom + colonial windows + HIMA benches
  addBox(verandaGroup, 0.1, 2.22, 1.04, -22.44, 1.35, 15.85, brightWhiteMat);
  addBox(verandaGroup, 0.09, 2.08, 0.92, -22.46, 1.28, 15.85, darkWoodMat);
  addBox(verandaGroup, 0.1, 0.44, 0.72, -22.47, 1.98, 15.85, studioGlassMat);
  addBox(verandaGroup, 0.05, 0.18, 0.035, -22.52, 1.15, 16.22, brassMat);
  for (const wz of [14.85, 16.95]) {
    addBox(verandaGroup, 0.1, 1.38, 0.86, -22.45, 1.62, wz, brightWhiteMat);
    addBox(verandaGroup, 0.12, 1.18, 0.68, -22.46, 1.62, wz, studioGlassMat);
    addBox(verandaGroup, 0.13, 1.2, 0.04, -22.465, 1.62, wz, brightWhiteMat);
    addBox(verandaGroup, 0.13, 0.04, 0.7, -22.465, 1.62, wz, brightWhiteMat);
    addBox(verandaGroup, 0.16, 0.06, 0.94, -22.48, 0.91, wz, brightWhiteMat);
  }
  // Wooden student hangout benches on the shaded Tempat HIMA porch (Image 3)
  for (const bz of [14.95, 17.05]) {
    addBox(verandaGroup, 0.36, 0.05, 0.92, -22.78, 0.68, bz, darkWoodMat, undefined, true);
    addBox(verandaGroup, 0.32, 0.42, 0.84, -22.78, 0.45, bz, darkSteelMat);
  }
  // Crisp "SEKRETARIAT HIMA UNIKOM" header board mounted inside royal-blue veranda
  const himaSignCanvas = makeCanvas(512, 112);
  if (himaSignCanvas) {
    const { canvas, ctx } = himaSignCanvas;
    ctx.fillStyle = '#0284c7';
    ctx.fillRect(0, 0, 512, 112);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 6;
    ctx.strokeRect(5, 5, 502, 102);
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '900 30px "Segoe UI", Arial, sans-serif';
    ctx.fillText('SEKRETARIAT HIMA UNIKOM', 256, 44);
    ctx.fillStyle = '#fef08a';
    ctx.font = 'bold 18px "Segoe UI", Arial, sans-serif';
    ctx.fillText('HIMPUNAN MAHASISWA · KAMPUS DAGO', 256, 82);
    const himaTex = trackTex(new THREE.CanvasTexture(canvas));
    himaTex.colorSpace = THREE.SRGBColorSpace;
    const himaSignMat = trackMat(new THREE.MeshStandardMaterial({ map: himaTex, roughness: 0.35 }));
    const himaSign = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(2.4, 0.52)), himaSignMat);
    himaSign.rotation.y = -Math.PI / 2;
    himaSign.position.set(-22.48, 2.52, 15.85);
    verandaGroup.add(himaSign);
  }

  // Dark aluminum-framed studio glass windows on right bay behind brick parapet (z = 18.4 .. 22.2)
  for (const swz of [19.0, 20.4, 21.8]) {
    addBox(verandaGroup, 0.08, 1.48, 1.12, -22.44, 1.72, swz, darkSteelMat);
    addBox(verandaGroup, 0.1, 1.32, 0.96, -22.43, 1.72, swz, studioGlassMat);
  }

  group.add(verandaGroup);

  // =========================================================================
  // 3. LOW EXPOSED RED-BROWN BRICK PARAPET WALL + POTTED PLANTS
  //    (x = -23.32, z = +18.00 .. +22.55, y = 0 .. 1.01)
  // =========================================================================
  const brickWallGroup = new THREE.Group();
  brickWallGroup.name = 'HitsRadioBrickWall';

  addBox(brickWallGroup, 0.24, 0.95, 4.55, -23.32, 0.475, 20.275, brickWallMat, undefined, true);
  addBox(brickWallGroup, 0.32, 0.08, 4.65, -23.32, 0.98, 20.275, brightWhiteMat, undefined, true);
  // Returning weathered exposed-brick South boundary wall separating Tempat HIMA from recessed HITS Radio alcove (Image 4 far-left)
  addBox(brickWallGroup, 3.07, 2.45, 0.24, -21.785, 1.225, 22.62, brickWallMat, undefined, true);
  addBox(brickWallGroup, 3.1, 0.08, 0.3, -21.79, 2.48, 22.62, brightWhiteMat);
  // Orange safety traffic cone perched flush on top of concrete curb corner (curb top = y 0.21, cone height 0.54)
  const curbConeMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.45 }));
  const curbCone = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.12, 0.54, 10)), curbConeMat);
  curbCone.position.set(-26.5, 0.48, 22.66);
  curbCone.castShadow = true;
  brickWallGroup.add(curbCone);

  const hrBushGeo = trackGeo(createCrossedBotanicalCardGeometry(0.6));
  for (const [px, pz, scale] of [
    [-22.95, 18.5, 0.8],
    [-22.92, 20.4, 0.9],
    [-22.95, 22.0, 0.75],
  ] as const) {
    const bush = new THREE.Mesh(hrBushGeo, foliageMat);
    bush.position.set(px, 0.46, pz);
    bush.scale.set(scale, scale * 1.15, scale);
    bush.rotation.y = pz * 1.1;
    brickWallGroup.add(bush);
  }

  group.add(brickWallGroup);

  // =========================================================================
  // 4. LARGE "HITS UNIKOM RADIO 103.9 FM" MULTI-PANEL BILLBOARD
  //    (Support posts cleanly BEHIND frame at x = -23.24; face at x = -23.39 + brushed aluminum trim & floodlight arms!)
  // =========================================================================
  const billboardGroup = new THREE.Group();
  billboardGroup.name = 'HitsRadioBillboard';

  for (const pz of [18.9, 21.5]) {
    addBox(billboardGroup, 0.1, 4.16, 0.1, -23.1, 2.32, pz, royalBlueMat, undefined, true);
    addBox(billboardGroup, 0.28, 0.08, 0.08, -23.22, 2.35, pz, royalBlueMat);
    addBox(billboardGroup, 0.28, 0.08, 0.08, -23.22, 3.85, pz, royalBlueMat);
  }

  addBox(billboardGroup, 0.08, 2.56, 4.46, -23.42, 3.12, 20.25, darkSteelMat, undefined, true);
  // Crisp thin brushed-aluminum outer bezel molding around billboard (shifted cleanly in front of royal-blue veranda fascia!)
  addBox(billboardGroup, 0.11, 0.05, 4.52, -23.43, 4.41, 20.25, silverRimMat);
  addBox(billboardGroup, 0.11, 0.05, 4.52, -23.43, 1.83, 20.25, silverRimMat);
  // Two overhead spotlight bracket arms illuminating the billboard
  for (const lz of [19.15, 21.35]) {
    addBox(billboardGroup, 0.42, 0.035, 0.035, -23.64, 4.43, lz, darkSteelMat);
    addBox(billboardGroup, 0.12, 0.06, 0.16, -23.84, 4.4, lz, darkSteelMat);
    addBox(billboardGroup, 0.1, 0.02, 0.14, -23.84, 4.365, lz, porchLightMat);
  }

  const billboardFace = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(4.42, 2.52)),
    billboardMat
  );
  billboardFace.rotation.y = -Math.PI / 2;
  billboardFace.position.set(-23.47, 3.12, 20.25);
  billboardGroup.add(billboardFace);

  group.add(billboardGroup);

  // =========================================================================
  // 5. LOW-PITCHED WEATHERED GREY CORRUGATED ASBESTOS ROOF
  //    (porch overhang covers z = 10.35..19.05 at x = -23.40..-22.40; rear section covers z = 11.20..19.05 so zero overlap with OldTerracotta roof!)
  // =========================================================================
  const roofGroup = new THREE.Group();
  roofGroup.name = 'HitsRadioAsbestosRoof';

  const porchRoofSlope = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(1.08, 0.08, 8.7)),
    asbestosRoofMat
  );
  porchRoofSlope.position.set(-22.86, 3.48, 18.3);
  porchRoofSlope.rotation.z = 0.14;
  porchRoofSlope.castShadow = true;
  porchRoofSlope.receiveShadow = true;
  const rearRoofSlope = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(2.1, 0.08, 7.85)),
    asbestosRoofMat
  );
  rearRoofSlope.position.set(-21.35, 3.69, 18.725);
  rearRoofSlope.rotation.z = 0.14;
  rearRoofSlope.castShadow = true;
  rearRoofSlope.receiveShadow = true;
  // Clean royal-blue eave listplank fascia lip along front edge of corrugated veranda roof
  addBox(roofGroup, 0.06, 0.09, 8.72, -23.38, 3.38, 18.3, royalBlueMat);
  roofGroup.add(porchRoofSlope, rearRoofSlope);

  group.add(roofGroup);

  // Load real high-res Hits Unikom Radio 103.9 FM billboard poster texture (keeping procedural canvas as instant fallback)
  let disposed = false;
  const canLoadExternalPoster =
    typeof window !== 'undefined' &&
    typeof document !== 'undefined' &&
    !/jsdom/i.test(navigator.userAgent || '');
  if (canLoadExternalPoster) {
    const posterLoader = new THREE.TextureLoader();
    posterLoader.load(
      HITS_RADIO_BILLBOARD_POSTER_URL,
      (loadedTex) => {
        if (disposed) {
          loadedTex.dispose();
          return;
        }
        loadedTex.colorSpace = THREE.SRGBColorSpace;
        loadedTex.anisotropy = 8;
        loadedTex.needsUpdate = true;
        trackTex(loadedTex);
        billboardMat.map = loadedTex;
        billboardMat.needsUpdate = true;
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

  return { group, carSlots, dispose };
}
