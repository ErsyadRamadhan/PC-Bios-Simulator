import * as THREE from 'three';
import { DIPATI_UKUR_SHIFT_X } from './labLayout';

const SPPG_MAIN_SIGNBOARD_URL = '/textures/unikom/sppg_main_signboard.jpg';
const SPPG_MAKAN_BERGIZI_BANNER_URL = '/textures/unikom/sppg_makan_bergizi_banner.jpg';

export interface SppgLebakGedeOptions {
  groundY: number;
}

export interface SppgLebakGedeHandle {
  group: THREE.Group;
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

function drawBgnCrest(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number): void {
  // Outer dark navy emblem circle + gold inner ring
  ctx.save();
  ctx.fillStyle = '#0f294a';
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#d4af37';
  ctx.lineWidth = Math.max(2, r * 0.11);
  ctx.beginPath();
  ctx.arc(cx, cy, r * 0.82, 0, Math.PI * 2);
  ctx.stroke();

  // Stylized gold Garuda/crest wing silhouette inside circle
  ctx.fillStyle = '#eab308';
  ctx.beginPath();
  ctx.moveTo(cx, cy - r * 0.52);
  ctx.lineTo(cx + r * 0.44, cy - r * 0.1);
  ctx.lineTo(cx + r * 0.24, cy + r * 0.42);
  ctx.lineTo(cx, cy + r * 0.24);
  ctx.lineTo(cx - r * 0.24, cy + r * 0.42);
  ctx.lineTo(cx - r * 0.44, cy - r * 0.1);
  ctx.closePath();
  ctx.fill();

  // Subtle green-white inner shield
  ctx.fillStyle = '#15803d';
  ctx.beginPath();
  ctx.arc(cx, cy + r * 0.04, r * 0.22, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function createSppgMainSignTexture(
  trackTex: (t: THREE.CanvasTexture) => THREE.CanvasTexture
): THREE.CanvasTexture | null {
  const c = makeCanvas(1024, 192);
  if (!c) return null;
  const { canvas, ctx } = c;

  // Pale off-white/mint ACP signboard matching the real-life photo
  const bg = ctx.createLinearGradient(0, 0, 0, 192);
  bg.addColorStop(0, '#dde6e3');
  bg.addColorStop(0.5, '#e6eeeb');
  bg.addColorStop(1, '#d3deda');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 1024, 192);

  // Subtle weathered top grime wash & vertical panel seam lines
  const topWash = ctx.createLinearGradient(0, 0, 0, 34);
  topWash.addColorStop(0, 'rgba(30, 41, 59, 0.14)');
  topWash.addColorStop(1, 'rgba(30, 41, 59, 0)');
  ctx.fillStyle = topWash;
  ctx.fillRect(0, 0, 1024, 34);

  ctx.strokeStyle = 'rgba(71, 85, 105, 0.16)';
  ctx.lineWidth = 1.5;
  for (const sx of [256, 512, 768]) {
    ctx.beginPath();
    ctx.moveTo(sx, 0);
    ctx.lineTo(sx, 192);
    ctx.stroke();
  }

  // Subtle dark-teal traditional vertical border motif on left & right edges
  ctx.strokeStyle = '#1e3a5f';
  ctx.lineWidth = 2.5;
  for (const sideX of [14, 1010]) {
    ctx.beginPath();
    for (let y = 10; y <= 182; y += 16) {
      const dir = sideX < 512 ? 1 : -1;
      ctx.moveTo(sideX, y);
      ctx.quadraticCurveTo(sideX + dir * 11, y + 8, sideX, y + 16);
    }
    ctx.stroke();
  }

  // Outer crisp border
  ctx.strokeStyle = '#94a3b8';
  ctx.lineWidth = 4;
  ctx.strokeRect(2, 2, 1020, 188);

  // Twin circular Badan Gizi Nasional emblems at top-left & top-right
  drawBgnCrest(ctx, 56, 42, 24);
  drawBgnCrest(ctx, 968, 42, 24);

  // Authentic dark-navy typography matching the reference photo line by line
  ctx.fillStyle = '#162c46';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  ctx.font = '700 22px "Segoe UI", Arial, sans-serif';
  ctx.fillText('BADAN GIZI NASIONAL', 512, 28);

  ctx.font = '900 41px "Segoe UI", Arial, sans-serif';
  ctx.fillText('SATUAN PELAYANAN PEMENUHAN GIZI', 512, 74);

  ctx.font = '900 44px "Segoe UI", Arial, sans-serif';
  ctx.fillText('SPPG LEBAK GEDE', 512, 122);

  ctx.fillStyle = '#334155';
  ctx.font = '600 13px "Segoe UI", Arial, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('No. Reg : 32.73.02.1004', 360, 152);

  ctx.textAlign = 'center';
  ctx.font = '700 13px "Segoe UI", Arial, sans-serif';
  ctx.fillText('Bandung - Jawa Barat', 512, 166);
  ctx.font = '600 12px "Segoe UI", Arial, sans-serif';
  ctx.fillText('Jl. Dipatiukur No. 93a, Coblong, Kota Bandung', 512, 181);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return trackTex(tex);
}

function createMakanBergiziBannerTexture(
  trackTex: (t: THREE.CanvasTexture) => THREE.CanvasTexture
): THREE.CanvasTexture | null {
  const c = makeCanvas(320, 448);
  if (!c) return null;
  const { canvas, ctx } = c;

  // Pale sky-white campaign banner background
  const bg = ctx.createLinearGradient(0, 0, 0, 448);
  bg.addColorStop(0, '#dbeafe');
  bg.addColorStop(0.55, '#eff6ff');
  bg.addColorStop(1, '#bae6fd');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 320, 448);

  ctx.strokeStyle = '#93c5fd';
  ctx.lineWidth = 6;
  ctx.strokeRect(4, 4, 312, 440);

  // Top BGN crest
  drawBgnCrest(ctx, 160, 44, 24);

  // Campaign headline text matching photo
  ctx.fillStyle = '#0f294a';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '900 34px "Segoe UI", Arial, sans-serif';
  ctx.fillText('Makan', 160, 108);
  ctx.fillText('Bergizi', 160, 146);
  ctx.font = '800 30px "Segoe UI", Arial, sans-serif';
  ctx.fillText('Hak Anak', 160, 186);
  ctx.fillText('Indonesia', 160, 222);

  // Stylized graphic of two smiling Indonesian students + stainless-steel meal tray (ompreng)
  // Left student (white-navy uniform)
  ctx.fillStyle = '#1e293b';
  ctx.beginPath();
  ctx.arc(118, 282, 22, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e6b89c';
  ctx.beginPath();
  ctx.arc(118, 286, 17, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(94, 304, 48, 56);
  ctx.fillStyle = '#1e3a8a';
  ctx.fillRect(112, 306, 12, 36);

  // Right student (white hijab/uniform)
  ctx.fillStyle = '#f8fafc';
  ctx.beginPath();
  ctx.arc(204, 284, 23, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e8bda2';
  ctx.beginPath();
  ctx.arc(204, 286, 16, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(180, 304, 48, 56);

  // Stainless steel nutritious school meal tray foreground
  ctx.fillStyle = '#cbd5e1';
  ctx.strokeStyle = '#64748b';
  ctx.lineWidth = 4;
  ctx.fillRect(58, 344, 204, 82);
  ctx.strokeRect(58, 344, 204, 82);
  // Compartments: rice, protein, veggies, banana/orange, milk box
  ctx.fillStyle = '#fefce8';
  ctx.fillRect(68, 354, 62, 62);
  ctx.fillStyle = '#d97706';
  ctx.fillRect(138, 354, 52, 28);
  ctx.fillStyle = '#16a34a';
  ctx.fillRect(138, 388, 52, 28);
  ctx.fillStyle = '#facc15';
  ctx.fillRect(198, 354, 54, 28);
  ctx.fillStyle = '#38bdf8';
  ctx.fillRect(198, 388, 54, 28);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return trackTex(tex);
}

function createBlueGeometricGatePanelTexture(
  trackTex: (t: THREE.CanvasTexture) => THREE.CanvasTexture
): THREE.CanvasTexture | null {
  const c = makeCanvas(256, 512);
  if (!c) return null;
  const { canvas, ctx } = c;

  // Semi-frosted grey-blue polycarbonate backing in upper 68% so interior shadows hint through
  const frost = ctx.createLinearGradient(0, 0, 256, 350);
  frost.addColorStop(0, '#5a6e82');
  frost.addColorStop(0.5, '#6d8296');
  frost.addColorStop(1, '#4b5f73');
  ctx.fillStyle = frost;
  ctx.fillRect(0, 0, 256, 352);

  // Subtle vertical translucent polycarbonate flute ribs
  ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
  for (let x = 8; x < 256; x += 12) {
    ctx.fillRect(x, 0, 4, 352);
  }

  // Solid bright-blue lower steel kickplate (68%..100%)
  const lowerBlue = ctx.createLinearGradient(0, 348, 0, 512);
  lowerBlue.addColorStop(0, '#1e6fd6');
  lowerBlue.addColorStop(1, '#1453a8');
  ctx.fillStyle = lowerBlue;
  ctx.fillRect(0, 348, 256, 164);

  // Distinctive bright-blue geometric angular branching/Voronoi steel lattice bars
  ctx.strokeStyle = '#1b67c9';
  ctx.lineWidth = 13;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'miter';

  const segments: Array<[number, number, number, number]> = [
    [16, 14, 118, 96],
    [118, 96, 240, 26],
    [118, 96, 72, 186],
    [118, 96, 188, 178],
    [18, 128, 72, 186],
    [240, 120, 188, 178],
    [72, 186, 146, 254],
    [188, 178, 146, 254],
    [72, 186, 24, 286],
    [188, 178, 236, 294],
    [146, 254, 88, 348],
    [146, 254, 202, 348],
    [24, 286, 88, 348],
    [236, 294, 202, 348],
    [184, 14, 152, 68],
    [72, 14, 92, 64],
  ];

  // Subtle shadow edge behind lattice bars for 3D steel depth
  ctx.save();
  ctx.strokeStyle = 'rgba(10, 28, 56, 0.45)';
  ctx.lineWidth = 15;
  for (const [x1, y1, x2, y2] of segments) {
    ctx.beginPath();
    ctx.moveTo(x1 + 3, y1 + 3);
    ctx.lineTo(x2 + 3, y2 + 3);
    ctx.stroke();
  }
  ctx.restore();

  // Primary bright-blue painted steel bars
  for (const [x1, y1, x2, y2] of segments) {
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
  }

  // Highlight sheen on steel lattice
  ctx.strokeStyle = 'rgba(147, 197, 253, 0.32)';
  ctx.lineWidth = 3;
  for (const [x1, y1, x2, y2] of segments) {
    ctx.beginPath();
    ctx.moveTo(x1 - 2, y1 - 2);
    ctx.lineTo(x2 - 2, y2 - 2);
    ctx.stroke();
  }

  // Perimeter blue steel panel frame & mid horizontal rail
  ctx.strokeStyle = '#185eb8';
  ctx.lineWidth = 18;
  ctx.strokeRect(6, 6, 244, 500);
  ctx.fillStyle = '#185eb8';
  ctx.fillRect(0, 340, 256, 16);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return trackTex(tex);
}

function createRightWallPlaqueTexture(
  trackTex: (t: THREE.CanvasTexture) => THREE.CanvasTexture
): THREE.CanvasTexture | null {
  const c = makeCanvas(256, 320);
  if (!c) return null;
  const { canvas, ctx } = c;

  ctx.fillStyle = '#d8e7ef';
  ctx.fillRect(0, 0, 256, 320);
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 8;
  ctx.strokeRect(4, 4, 248, 312);

  drawBgnCrest(ctx, 128, 66, 26);

  ctx.fillStyle = '#0f294a';
  ctx.textAlign = 'center';
  ctx.font = '800 18px "Segoe UI", Arial, sans-serif';
  ctx.fillText('BADAN GIZI NASIONAL', 128, 128);
  ctx.font = '700 15px "Segoe UI", Arial, sans-serif';
  ctx.fillText('SATUAN PELAYANAN', 128, 162);
  ctx.fillText('PEMENUHAN GIZI', 128, 184);
  ctx.font = '900 18px "Segoe UI", Arial, sans-serif';
  ctx.fillText('SPPG LEBAK GEDE', 128, 220);
  ctx.fillStyle = '#475569';
  ctx.font = '600 12px "Segoe UI", Arial, sans-serif';
  ctx.fillText('Jl. Dipatiukur No. 93A', 128, 266);
  ctx.fillText('Coblong • Kota Bandung', 128, 286);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return trackTex(tex);
}

function createWeatheredPlasterTexture(
  trackTex: (t: THREE.CanvasTexture) => THREE.CanvasTexture
): THREE.CanvasTexture | null {
  const c = makeCanvas(256, 256);
  if (!c) return null;
  const { canvas, ctx } = c;

  ctx.fillStyle = '#d8ddd8';
  ctx.fillRect(0, 0, 256, 256);

  // Faint vertical rain-wash streaks under eaves
  for (let i = 0; i < 28; i += 1) {
    const sx = (i * 37 + 9) % 256;
    const sh = 35 + (i * 23) % 110;
    const g = ctx.createLinearGradient(0, 0, 0, sh);
    g.addColorStop(0, 'rgba(75, 85, 80, 0.14)');
    g.addColorStop(1, 'rgba(75, 85, 80, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(sx, 0, 4 + (i % 5), sh);
  }
  for (let i = 0; i < 700; i += 1) {
    const gx = (i * 151 + 17) % 256;
    const gy = (i * 227 + 29) % 256;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(60, 68, 64, 0.06)' : 'rgba(255, 255, 255, 0.07)';
    ctx.fillRect(gx, gy, 2, 2);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  return trackTex(tex);
}

/**
 * Builds the photorealistic 1:1 **Badan Gizi Nasional — Satuan Pelayanan Pemenuhan Gizi
 * (SPPG Lebak Gede, Jl. Dipatiukur No. 93A)** 2-story building on the East side of
 * Jl. Dipati Ukur (`z = -59.0 .. -46.8`, centered at `z = -52.9`), directly aligned 1:1
 * across from UNIKOM Miracle's "BEBAS ASAP ROKOK / NO SMOKING" poster (`z = -52.9`).
 */
export function buildSppgLebakGedeBuilding(
  options: SppgLebakGedeOptions
): SppgLebakGedeHandle {
  const { groundY } = options;
  // Local geometry is centered at z = -59.3; shift +6.4m South so world center lands at z = -52.9
  // (exact 1:1 alignment with UnikomMiracleNoSmokingPoster at -55.7 + MZ(2.8) = -52.9).
  const SPPG_SHIFT_Z = 6.4;
  const group = new THREE.Group();
  group.name = 'SppgLebakGedeBuilding';
  group.position.set(DIPATI_UKUR_SHIFT_X, groundY, SPPG_SHIFT_Z);

  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];
  const textures: THREE.Texture[] = [];
  let disposed = false;

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    materials.push(m);
    return m;
  };
  const trackTex = <T extends THREE.CanvasTexture>(t: T): T => {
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
    castShadow = false,
    receiveShadow = true
  ): THREE.Mesh => {
    const m = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w, h, d)), mat);
    m.position.set(x, y, z);
    m.castShadow = castShadow;
    m.receiveShadow = receiveShadow;
    parent.add(m);
    return m;
  };

  const plasterTex = createWeatheredPlasterTexture(trackTex);
  const mainSignTex = createSppgMainSignTexture(trackTex);
  const bannerTex = createMakanBergiziBannerTexture(trackTex);
  const gatePanelTex = createBlueGeometricGatePanelTexture(trackTex);
  const plaqueTex = createRightWallPlaqueTexture(trackTex);

  const plasterMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: plasterTex ? 0xffffff : 0xd8ddd8,
      map: plasterTex ?? undefined,
      roughness: 0.88,
      metalness: 0.02,
    })
  );
  const brightWhiteMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.65, metalness: 0.04 })
  );
  const gateBlueMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x1d68c4, roughness: 0.42, metalness: 0.34 })
  );
  const gatePanelMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: gatePanelTex ? 0xffffff : 0x1d68c4,
      map: gatePanelTex ?? undefined,
      roughness: 0.44,
      metalness: 0.28,
      side: THREE.DoubleSide,
    })
  );
  const darkSteelMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x222831, roughness: 0.46, metalness: 0.56 })
  );
  const stairGreenMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x166534, roughness: 0.52, metalness: 0.4 })
  );
  const stainlessMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xd1d8e0, roughness: 0.24, metalness: 0.82 })
  );
  const spandekRoofMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x8a929a, roughness: 0.54, metalness: 0.36 })
  );
  const concreteFloorMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x9ca3af, roughness: 0.9, metalness: 0.02 })
  );
  const foundationSkirtMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x525860, roughness: 0.94, metalness: 0.02 })
  );
  const darkInteriorMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x262c34, roughness: 0.88, metalness: 0.05 })
  );
  const windowGlassMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0x1e3547,
      roughness: 0.12,
      metalness: 0.28,
      clearcoat: 0.85,
    })
  );
  const clearCanopyMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xe2e8f0,
      roughness: 0.18,
      metalness: 0.08,
      transparent: true,
      opacity: 0.42,
      side: THREE.DoubleSide,
    })
  );
  const warmLedMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfffbeb,
      emissive: 0xfef3c7,
      emissiveIntensity: 1.25,
      roughness: 0.22,
    })
  );
  const cableBlackMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x111318, roughness: 0.72, metalness: 0.14 })
  );
  const mainSignMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: mainSignTex ?? undefined,
      roughness: 0.36,
      metalness: 0.08,
    })
  );
  const bannerMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: bannerTex ?? undefined,
      roughness: 0.45,
      side: THREE.DoubleSide,
    })
  );

  // Load official user-provided SPPG signboard & gate banner assets in browser runtime (jsdom-safe!)
  const canLoadExternalSppg =
    typeof window !== 'undefined' && !/jsdom/i.test(window.navigator?.userAgent ?? '');
  if (canLoadExternalSppg) {
    const sppgLoader = new THREE.TextureLoader();
    const bindOfficialSppgTex = (url: string, targetMat: THREE.MeshStandardMaterial) => {
      sppgLoader.load(
        url,
        (loadedTex) => {
          if (disposed) {
            loadedTex.dispose();
            return;
          }
          loadedTex.colorSpace = THREE.SRGBColorSpace;
          loadedTex.needsUpdate = true;
          textures.push(loadedTex);
          targetMat.color.setHex(0xffffff);
          targetMat.map = loadedTex;
          targetMat.needsUpdate = true;
        },
        undefined,
        () => {
          // Keep procedural fallback if offline/missing
        }
      );
    };
    bindOfficialSppgTex(SPPG_MAIN_SIGNBOARD_URL, mainSignMat);
    bindOfficialSppgTex(SPPG_MAKAN_BERGIZI_BANNER_URL, bannerMat);
  }
  const plaqueMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: plaqueTex ?? undefined,
      roughness: 0.38,
    })
  );

  // Coordinates centered at z = -59.3 (spanning z = -65.3 .. -53.3, facing West -X toward UNIKOM Miracle)
  const zCenter = -59.3;

  // =========================================================================
  // 1. CONCRETE APRON, GROUNDED FOUNDATION SKIRT & PERIMETER BLUE PILLARS
  // =========================================================================
  addBox(group, 11.8, 0.08, 12.2, -23.9, 0.04, zCenter, concreteFloorMat, false, true);
  addBox(group, 11.8, 1.32, 12.2, -23.9, -0.66, zCenter, foundationSkirtMat, false, true);

  // Flanking bright-blue gate pillars + weathered grey outer stub walls
  for (const pz of [-65.1, -53.5]) {
    addBox(group, 0.42, 2.75, 0.42, -29.48, 1.375, pz, gateBlueMat, true, true);
    addBox(group, 0.48, 0.1, 0.48, -29.48, 2.78, pz, brightWhiteMat);
  }
  addBox(group, 0.32, 2.55, 0.34, -29.48, 1.275, -65.36, plasterMat);
  addBox(group, 0.32, 2.55, 0.34, -29.48, 1.275, -53.24, plasterMat);

  // =========================================================================
  // 2. 10-PANEL BRIGHT-BLUE GEOMETRIC FOLDING IRON GATE & CAMPAIGN BANNER
  // =========================================================================
  const gateGroup = new THREE.Group();
  gateGroup.name = 'SppgBlueGeometricFoldingGate';
  const gateMinZ = -64.86;
  const gateMaxZ = -53.74;
  const panelCount = 10;
  const panelWidth = (gateMaxZ - gateMinZ) / panelCount; // ~1.112m per panel
  const panelHeight = 2.44;

  // Steel bottom floor track rail
  addBox(gateGroup, 0.1, 0.05, gateMaxZ - gateMinZ + 0.1, -29.46, 0.065, zCenter, darkSteelMat);

  for (let i = 0; i < panelCount; i += 1) {
    const pz = gateMinZ + (i + 0.5) * panelWidth;
    const panelHolder = new THREE.Group();
    panelHolder.position.set(-29.46, 0.08 + panelHeight * 0.5, pz);
    // Subtle authentic accordion fold angles on folding gate leaves
    panelHolder.rotation.y = (i % 2 === 0 ? 1 : -1) * 0.045;

    // Slim steel perimeter frame + geometric blue lattice panel with frosted polycarbonate backing
    addBox(panelHolder, 0.05, panelHeight, panelWidth - 0.03, 0, 0, 0, gatePanelMat, true, true);
    addBox(panelHolder, 0.065, panelHeight + 0.02, 0.045, 0, 0, -(panelWidth * 0.5 - 0.02), gateBlueMat);
    addBox(panelHolder, 0.065, panelHeight + 0.02, 0.045, 0, 0, panelWidth * 0.5 - 0.02, gateBlueMat);
    addBox(panelHolder, 0.065, 0.05, panelWidth, 0, panelHeight * 0.5, 0, gateBlueMat);
    addBox(panelHolder, 0.065, 0.05, panelWidth, 0, -panelHeight * 0.5, 0, gateBlueMat);
    gateGroup.add(panelHolder);
  }

  // Hanging "Makan Bergizi Hak Anak Indonesia" campaign banner on center-left gate panel
  const bannerPlane = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(0.94, 1.58)),
    bannerMat
  );
  bannerPlane.position.set(-29.58, 1.52, -59.75);
  bannerPlane.rotation.y = -Math.PI / 2;
  gateGroup.add(bannerPlane);
  // Subtle banner top/bottom dowel rods
  addBox(gateGroup, 0.03, 0.03, 1.0, -29.56, 2.31, -59.75, darkSteelMat);
  addBox(gateGroup, 0.03, 0.03, 1.0, -29.56, 0.73, -59.75, darkSteelMat);
  group.add(gateGroup);

  // =========================================================================
  // 3. FULL-WIDTH "BADAN GIZI NASIONAL — SPPG LEBAK GEDE" SIGNBOARD FASCIA
  // =========================================================================
  const signGroup = new THREE.Group();
  signGroup.name = 'SppgMainSignboard';
  addBox(signGroup, 0.14, 1.56, 11.86, -29.46, 4.02, zCenter, stainlessMat, true, true);
  const signFace = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(11.78, 1.5)),
    mainSignMat
  );
  signFace.position.set(-29.54, 4.02, zCenter);
  signFace.rotation.y = -Math.PI / 2;
  signGroup.add(signFace);

  // Dark steel vertical support columns & rear struts anchoring signboard to main building
  for (const sz of [-64.9, -61.8, -56.8, -53.7]) {
    addBox(signGroup, 0.1, 4.8, 0.1, -29.32, 2.4, sz, darkSteelMat, true);
    addBox(signGroup, 3.1, 0.08, 0.08, -27.8, 4.55, sz, darkSteelMat);
    addBox(signGroup, 3.1, 0.08, 0.08, -27.8, 3.38, sz, darkSteelMat);
  }
  group.add(signGroup);

  // =========================================================================
  // 4. SHADED GROUND-FLOOR PORCH, GREEN STEEL STAIRS, PLAQUE & KITCHEN BAY
  // =========================================================================
  // Left & right weathered plastered masonry wing walls behind the gate
  addBox(group, 1.8, 3.45, 2.55, -28.0, 1.725, -63.65, plasterMat, true, true);
  addBox(group, 1.8, 3.45, 2.55, -28.0, 1.725, -54.95, plasterMat, true, true);

  // Right inner wall light-blue framed institutional notice plaque (clearly visible over right gate!)
  addBox(group, 0.06, 1.18, 0.88, -28.25, 2.55, -55.45, darkSteelMat);
  const plaqueFace = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(0.82, 1.12)),
    plaqueMat
  );
  plaqueFace.position.set(-28.3, 2.55, -55.45);
  plaqueFace.rotation.y = -Math.PI / 2;
  group.add(plaqueFace);

  // Ground-floor dark steel portico beam + recessed kitchen service bay walls & ceiling
  addBox(group, 0.24, 0.28, 6.4, -27.1, 3.24, zCenter, darkSteelMat);
  addBox(group, 8.8, 0.2, 10.6, -22.6, 3.42, zCenter, brightWhiteMat, false, true);
  // Recessed interior back & side enclosure walls
  addBox(group, 0.28, 3.45, 10.8, -18.0, 1.725, zCenter, darkInteriorMat, false, true);
  addBox(group, 9.2, 3.45, 0.28, -22.6, 1.725, -64.65, plasterMat, false, true);
  addBox(group, 9.2, 3.45, 0.28, -22.6, 1.725, -53.95, plasterMat, false, true);

  // Dark-green exterior steel staircase climbing diagonally on left side behind gate (z = -62.2 .. -61.3)
  const stairGroup = new THREE.Group();
  stairGroup.name = 'SppgGreenExteriorStairs';
  for (let s = 0; s < 11; s += 1) {
    const sx = -28.2 + s * 0.26;
    const sy = 0.28 + s * 0.29;
    addBox(stairGroup, 0.28, 0.05, 0.92, sx, sy, -61.8, stairGreenMat, true);
  }
  // Sloped green stringers & handrails
  for (const rz of [-62.24, -61.36]) {
    const rail = addBox(stairGroup, 3.9, 0.05, 0.05, -26.9, 2.45, rz, stairGreenMat);
    rail.rotation.z = 0.84;
    const stringer = addBox(stairGroup, 3.9, 0.14, 0.06, -26.9, 1.72, rz, stairGreenMat);
    stringer.rotation.z = 0.84;
  }
  // Small overhead corrugated canopy above left stairs
  const stairCanopy = addBox(stairGroup, 2.4, 0.06, 1.45, -27.9, 3.16, -62.0, darkSteelMat);
  stairCanopy.rotation.z = 0.16;
  group.add(stairGroup);

  // Visible interior reception/pass-through white booth (left-center) & stainless kitchen racks (right-center)
  addBox(group, 1.35, 1.12, 1.9, -25.4, 0.56, -60.5, brightWhiteMat, false, true);
  addBox(group, 1.48, 0.12, 2.05, -25.4, 2.42, -60.5, brightWhiteMat);
  addBox(group, 0.06, 1.22, 1.6, -26.05, 1.76, -60.5, windowGlassMat);
  // Stainless-steel commercial catering shelf racks & stacked metallic trays glinting inside
  for (const rz of [-58.4, -57.1]) {
    addBox(group, 0.8, 2.1, 1.15, -23.5, 1.05, rz, darkSteelMat);
    for (const sy of [0.45, 0.95, 1.45, 1.92]) {
      addBox(group, 0.84, 0.04, 1.18, -23.5, sy, rz, stainlessMat);
      addBox(group, 0.36, 0.14, 0.42, -23.5, sy + 0.09, rz - 0.22, stainlessMat);
      addBox(group, 0.36, 0.14, 0.42, -23.5, sy + 0.09, rz + 0.22, stainlessMat);
    }
  }
  // Warm interior fluorescent ceiling tubes lighting up the shaded service bay
  for (const lz of [-60.5, -58.0]) {
    addBox(group, 0.14, 0.04, 1.4, -25.0, 3.3, lz, warmLedMat, false, false);
  }

  // =========================================================================
  // 5. SECOND FLOOR, CLEAR RIGHT BALCONY CANOPY, LOW GABLE ROOF & CABLES
  // =========================================================================
  // Recessed L2 plastered masonry block (x = -26.2 .. -17.8, z = -64.5 .. -54.1, y = 3.45 .. 6.75)
  addBox(group, 8.4, 3.3, 10.4, -22.0, 5.1, zCenter, plasterMat, true, true);

  // Center-left white-framed L2 window with glass reflection & small signage stickers
  addBox(group, 0.12, 1.38, 1.46, -26.22, 5.18, -60.05, brightWhiteMat);
  addBox(group, 0.14, 1.22, 1.3, -26.24, 5.18, -60.05, windowGlassMat);
  addBox(group, 0.15, 1.24, 0.045, -26.245, 5.18, -60.05, brightWhiteMat);
  addBox(group, 0.16, 0.22, 0.2, -26.26, 5.38, -60.35, brightWhiteMat);

  // Right L2 recessed balcony doorway + lightweight dark-steel clear polycarbonate roof canopy
  addBox(group, 0.16, 2.35, 2.1, -26.2, 4.78, -56.9, darkInteriorMat);
  addBox(group, 0.08, 2.4, 0.08, -26.42, 4.82, -58.1, darkSteelMat);
  addBox(group, 0.08, 2.4, 0.08, -26.42, 4.82, -55.7, darkSteelMat);
  const l2Canopy = addBox(group, 1.9, 0.05, 3.6, -26.4, 6.86, -57.2, clearCanopyMat);
  l2Canopy.rotation.z = 0.08;
  // Crisp white steel canopy border frame
  addBox(group, 1.94, 0.07, 0.06, -26.4, 6.88, -59.0, brightWhiteMat);
  addBox(group, 1.94, 0.07, 0.06, -26.4, 6.88, -55.4, brightWhiteMat);
  addBox(group, 0.06, 0.07, 3.64, -27.34, 6.81, -57.2, brightWhiteMat);

  // Authentic shallow-pitched gable roof (sealed triangular masonry gable + spandek metal slopes)
  const gableShape = new THREE.Shape();
  gableShape.moveTo(-5.25, 6.74);
  gableShape.lineTo(0, 7.82);
  gableShape.lineTo(5.25, 6.74);
  gableShape.closePath();
  const gableGeo = trackGeo(
    new THREE.ExtrudeGeometry(gableShape, { depth: 8.4, bevelEnabled: false })
  );
  gableGeo.rotateY(Math.PI / 2);
  gableGeo.translate(-26.2, 0, zCenter);
  const gableMesh = new THREE.Mesh(gableGeo, plasterMat);
  gableMesh.castShadow = true;
  gableMesh.receiveShadow = true;
  group.add(gableMesh);

  // Left (North) and Right (South) shallow corrugated metal roof slopes
  const slopeN = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(8.9, 0.12, 5.75)),
    spandekRoofMat
  );
  slopeN.position.set(-22.05, 7.32, zCenter - 2.75);
  slopeN.rotation.x = -0.2;
  slopeN.castShadow = true;
  slopeN.receiveShadow = true;

  const slopeS = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(8.9, 0.12, 5.75)),
    spandekRoofMat
  );
  slopeS.position.set(-22.05, 7.32, zCenter + 2.75);
  slopeS.rotation.x = 0.2;
  slopeS.castShadow = true;
  slopeS.receiveShadow = true;

  const ridge = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(8.96, 0.14, 0.28)),
    brightWhiteMat
  );
  ridge.position.set(-22.05, 7.9, zCenter);
  // Crisp white bargeboard fascia trims along West-facing gable eaves
  const bargeN = addBox(group, 0.12, 0.16, 5.78, -26.48, 7.3, zCenter - 2.75, brightWhiteMat);
  bargeN.rotation.x = -0.2;
  const bargeS = addBox(group, 0.12, 0.16, 5.78, -26.48, 7.3, zCenter + 2.75, brightWhiteMat);
  bargeS.rotation.x = 0.2;
  group.add(slopeN, slopeS, ridge);

  // Dense bundled black Bandung overhead utility cables running directly above signboard
  for (let ci = 0; ci < 6; ci += 1) {
    const cy = 5.14 + ci * 0.065;
    const cx = -29.72 + (ci % 3) * 0.035;
    const cableCurve = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(cx, cy, -65.4),
      new THREE.Vector3(cx - 0.03, cy - 0.08 - (ci % 2) * 0.04, zCenter),
      new THREE.Vector3(cx, cy, -53.2)
    );
    group.add(
      new THREE.Mesh(
        trackGeo(new THREE.TubeGeometry(cableCurve, 10, 0.018, 4, false)),
        cableBlackMat
      )
    );
  }

  const dispose = () => {
    disposed = true;
    geometries.forEach((g) => g.dispose());
    materials.forEach((m) => m.dispose());
    textures.forEach((t) => t.dispose());
  };

  return { group, dispose };
}
