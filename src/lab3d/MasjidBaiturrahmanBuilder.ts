import * as THREE from 'three';
import {
  createBotanicalFoliageMaterial,
  createBotanicalLeafClusterTexture,
  createCrossedBotanicalCardGeometry,
} from './CourtyardVisualAssets';

export interface MasjidBaiturrahmanBuildOptions {
  groundY: number;
}

export interface MasjidBaiturrahmanHandle {
  group: THREE.Group;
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

function createBaiturrahmanNameplateTexture(
  trackTex: (t: THREE.CanvasTexture) => THREE.CanvasTexture
): THREE.CanvasTexture | null {
  const created = makeCanvas(1024, 512);
  if (!created) return null;
  const { canvas, ctx } = created;

  // Glossy deep black granite slab with subtle mineral speckle
  const bgGrad = ctx.createLinearGradient(0, 0, 1024, 512);
  bgGrad.addColorStop(0, '#0b0e12');
  bgGrad.addColorStop(0.45, '#141920');
  bgGrad.addColorStop(1, '#080b0f');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, 1024, 512);

  // Subtle granite grain + sky diagonal reflection sheen
  for (let i = 0; i < 420; i++) {
    const gx = (i * 173) % 1024;
    const gy = (i * 293) % 512;
    ctx.fillStyle = i % 3 === 0 ? 'rgba(148, 163, 184, 0.08)' : 'rgba(255, 255, 255, 0.04)';
    ctx.fillRect(gx, gy, 2 + (i % 3), 2);
  }
  ctx.fillStyle = 'rgba(226, 232, 240, 0.08)';
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(540, 0);
  ctx.lineTo(220, 512);
  ctx.lineTo(0, 512);
  ctx.closePath();
  ctx.fill();

  // Engraved metallic gold lettering matching photo proportions
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.shadowColor = 'rgba(0, 0, 0, 0.9)';
  ctx.shadowBlur = 4;
  ctx.shadowOffsetY = 2;

  const goldGrad = ctx.createLinearGradient(0, 120, 0, 410);
  goldGrad.addColorStop(0, '#fde047');
  goldGrad.addColorStop(0.5, '#eab308');
  goldGrad.addColorStop(1, '#ca8a04');
  ctx.fillStyle = goldGrad;

  ctx.font = 'bold 74px Georgia, "Times New Roman", serif';
  ctx.fillText('MASJID', 512, 168);

  ctx.font = 'bold 82px Georgia, "Times New Roman", serif';
  ctx.fillText('BAITURRAHMAN', 512, 268);

  ctx.font = 'bold 34px "Segoe UI", Arial, sans-serif';
  ctx.fillStyle = '#facc15';
  ctx.fillText('JL. DIPATIUKUR NO. 120. BANDUNG', 512, 366);

  ctx.shadowBlur = 0;

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return trackTex(tex);
}

function createIslamicMashrabiyaGateTexture(
  trackTex: (t: THREE.CanvasTexture) => THREE.CanvasTexture,
  withStickerNotice = false
): THREE.CanvasTexture | null {
  const created = makeCanvas(512, 1024);
  if (!created) return null;
  const { canvas, ctx } = created;

  // Transparent background so alphaTest punches clean laser-cut Islamic star-lattice openings
  ctx.clearRect(0, 0, 512, 1024);

  // Outer gate perimeter & lock stile
  ctx.fillStyle = '#f1f5f9';
  ctx.fillRect(0, 0, 512, 32);
  ctx.fillRect(0, 992, 512, 32);
  ctx.fillRect(0, 0, 30, 1024);
  ctx.fillRect(482, 0, 30, 1024);
  ctx.fillRect(24, 498, 464, 24);

  // Draw crisp 8-point Islamic geometric star lattice grid (2 cols x 4 rows)
  const cols = 2;
  const rows = 4;
  const cellW = (512 - 60) / cols;
  const cellH = (1024 - 64) / rows;
  ctx.strokeStyle = '#f8fafc';
  ctx.lineJoin = 'miter';

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const cx = 30 + (c + 0.5) * cellW;
      const cy = 32 + (r + 0.5) * cellH;
      const rx = cellW * 0.44;
      const ry = cellH * 0.44;

      // Diagonal diamond frame
      ctx.lineWidth = 14;
      ctx.beginPath();
      ctx.moveTo(cx, cy - ry);
      ctx.lineTo(cx + rx, cy);
      ctx.lineTo(cx, cy + ry);
      ctx.lineTo(cx - rx, cy);
      ctx.closePath();
      ctx.stroke();

      // Rotated interlocking square + orthogonal square -> 8-pointed Khatam star
      ctx.lineWidth = 12;
      const s1 = Math.min(rx, ry) * 0.62;
      ctx.strokeRect(cx - s1, cy - s1, s1 * 2, s1 * 2);

      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(Math.PI / 4);
      ctx.strokeRect(-s1, -s1, s1 * 2, s1 * 2);
      ctx.restore();

      // Inner octagonal spokes
      ctx.lineWidth = 9;
      ctx.beginPath();
      ctx.moveTo(cx - rx, cy);
      ctx.lineTo(cx + rx, cy);
      ctx.moveTo(cx, cy - ry);
      ctx.lineTo(cx, cy + ry);
      ctx.stroke();

      // Corner web connectors
      ctx.lineWidth = 10;
      const x0 = 30 + c * cellW;
      const y0 = 32 + r * cellH;
      ctx.strokeRect(x0, y0, cellW, cellH);
    }
  }

  // Dark steel lock box + handle on latch stile
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(422, 430, 56, 152);
  ctx.fillStyle = '#94a3b8';
  ctx.fillRect(436, 486, 36, 14);

  if (withStickerNotice) {
    // Small white notice sticker on upper center like in Street View photo
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(216, 224, 80, 102);
    ctx.strokeStyle = '#dc2626';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(256, 266, 20, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(242, 252);
    ctx.lineTo(270, 280);
    ctx.stroke();
    ctx.fillStyle = '#334155';
    ctx.fillRect(230, 298, 52, 8);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return trackTex(tex);
}

function createKrawanganArchTexture(
  trackTex: (t: THREE.CanvasTexture) => THREE.CanvasTexture
): THREE.CanvasTexture | null {
  const created = makeCanvas(512, 256);
  if (!created) return null;
  const { canvas, ctx } = created;

  ctx.clearRect(0, 0, 512, 256);

  // Fill whole rectangle then punch pointed ogee Islamic arch cavity
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(22, 244);
  ctx.lineTo(22, 184);
  ctx.quadraticCurveTo(72, 92, 256, 18);
  ctx.quadraticCurveTo(440, 92, 490, 184);
  ctx.lineTo(490, 244);
  ctx.closePath();
  ctx.clip();

  // Dark shadowy interior behind delicate white arabesque tracery
  ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
  ctx.fillRect(0, 0, 512, 256);

  // Delicate white geometric scrollwork inside arch
  ctx.strokeStyle = '#f8fafc';
  ctx.lineWidth = 9;
  for (const sx of [136, 256, 376]) {
    const sy = sx === 256 ? 130 : 186;
    const rad = sx === 256 ? 56 : 42;
    ctx.beginPath();
    ctx.arc(sx, sy, rad, 0, Math.PI * 2);
    ctx.stroke();

    ctx.save();
    ctx.translate(sx, sy);
    for (let a = 0; a < 8; a++) {
      ctx.rotate(Math.PI / 4);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(0, -rad);
      ctx.stroke();
    }
    ctx.restore();
  }

  // Secondary lower arches & diamond filigree
  ctx.lineWidth = 7;
  for (let x = 58; x <= 454; x += 66) {
    ctx.beginPath();
    ctx.moveTo(x - 28, 244);
    ctx.lineTo(x, 198);
    ctx.lineTo(x + 28, 244);
    ctx.stroke();
  }
  ctx.restore();

  // Crisp white molded ogee arch border around transom
  ctx.strokeStyle = '#e2e8f0';
  ctx.lineWidth = 16;
  ctx.beginPath();
  ctx.moveTo(18, 248);
  ctx.lineTo(18, 184);
  ctx.quadraticCurveTo(70, 90, 256, 14);
  ctx.quadraticCurveTo(442, 90, 494, 184);
  ctx.lineTo(494, 248);
  ctx.closePath();
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return trackTex(tex);
}

function createGlassBlockTexture(
  trackTex: (t: THREE.CanvasTexture) => THREE.CanvasTexture,
  cols = 2,
  rows = 6
): THREE.CanvasTexture | null {
  const created = makeCanvas(cols * 96, rows * 96);
  if (!created) return null;
  const { canvas, ctx } = created;

  // Pale mortar grid base
  ctx.fillStyle = '#cbd5e1';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const bx = c * 96 + 5;
      const by = r * 96 + 5;
      const bw = 86;
      const bh = 86;

      // Translucent rippled glass block tile
      const g = ctx.createRadialGradient(
        bx + bw * 0.42,
        by + bh * 0.38,
        8,
        bx + bw * 0.5,
        by + bh * 0.5,
        bw * 0.72
      );
      g.addColorStop(0, '#eef6fb');
      g.addColorStop(0.55, '#b8cbd8');
      g.addColorStop(1, '#7c93a6');
      ctx.fillStyle = g;
      ctx.fillRect(bx, by, bw, bh);

      // Inner bevel + wavy glass refraction ring
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
      ctx.lineWidth = 3;
      ctx.strokeRect(bx + 7, by + 7, bw - 14, bh - 14);

      ctx.strokeStyle = 'rgba(15, 23, 42, 0.22)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(bx + bw / 2, by + bh / 2, 22, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return trackTex(tex);
}

function createBaiturrahmanDomeTexture(
  trackTex: (t: THREE.CanvasTexture) => THREE.CanvasTexture
): THREE.CanvasTexture | null {
  const created = makeCanvas(1024, 512);
  if (!created) return null;
  const { canvas, ctx } = created;

  // Glossy white dome base
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(0, 0, 1024, 512);

  // Top solid emerald-green cap near spire
  ctx.fillStyle = '#15803d';
  ctx.fillRect(0, 0, 1024, 88);
  ctx.fillStyle = '#16a34a';
  ctx.fillRect(0, 88, 1024, 16);

  // Scalloped white+emerald border transition
  ctx.fillStyle = '#15803d';
  for (let x = 0; x < 1024; x += 64) {
    ctx.beginPath();
    ctx.arc(x + 32, 104, 24, 0, Math.PI);
    ctx.fill();
  }

  // Signature Bandung emerald-green & white interlocking diamond/lozenge mosaic
  const diamondCols = 16;
  const colW = 1024 / diamondCols;
  for (let row = 0; row < 5; row++) {
    const yCenter = 148 + row * 62;
    const xShift = (row % 2) * (colW * 0.5);
    for (let col = -1; col <= diamondCols; col++) {
      const xCenter = col * colW + xShift;
      ctx.beginPath();
      ctx.moveTo(xCenter, yCenter - 26);
      ctx.lineTo(xCenter + colW * 0.44, yCenter);
      ctx.lineTo(xCenter, yCenter + 26);
      ctx.lineTo(xCenter - colW * 0.44, yCenter);
      ctx.closePath();
      ctx.fillStyle = row % 2 === 0 ? '#16a34a' : '#15803d';
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = '#ffffff';
      ctx.stroke();
    }
  }

  // Bottom purple zigzag chevron frieze & gold/white rim
  ctx.fillStyle = '#6b21a8';
  ctx.fillRect(0, 444, 1024, 68);
  ctx.fillStyle = '#f8fafc';
  ctx.beginPath();
  ctx.moveTo(0, 468);
  for (let x = 0; x <= 1024; x += 32) {
    ctx.lineTo(x, (x / 32) % 2 === 0 ? 452 : 478);
  }
  ctx.lineTo(1024, 494);
  for (let x = 1024; x >= 0; x -= 32) {
    ctx.lineTo(x, (x / 32) % 2 === 0 ? 464 : 490);
  }
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#eab308';
  ctx.fillRect(0, 434, 1024, 10);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  return trackTex(tex);
}

function createMosqueSignboardTexture(
  trackTex: (t: THREE.CanvasTexture) => THREE.CanvasTexture
): THREE.CanvasTexture | null {
  const created = makeCanvas(512, 320);
  if (!created) return null;
  const { canvas, ctx } = created;

  // Clean sunlit off-white illuminated sign box
  ctx.fillStyle = '#f1f5f9';
  ctx.fillRect(0, 0, 512, 320);

  // Subtle metallic frame border
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 10;
  ctx.strokeRect(5, 5, 502, 310);

  // Stylized mosque silhouette icon on left
  ctx.fillStyle = '#334155';
  ctx.beginPath();
  ctx.arc(98, 126, 36, Math.PI, 0);
  ctx.fill();
  ctx.fillRect(94, 72, 8, 22);
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(50, 128, 96, 98);
  // Arched portal & windows on silhouette
  ctx.fillStyle = '#f1f5f9';
  for (const wx of [66, 98, 130]) {
    ctx.fillRect(wx - 7, 144, 14, 24);
    ctx.beginPath();
    ctx.arc(wx, 144, 7, Math.PI, 0);
    ctx.fill();
  }
  ctx.fillRect(82, 184, 32, 42);
  ctx.beginPath();
  ctx.arc(98, 184, 16, Math.PI, 0);
  ctx.fill();

  // "Masjid" & bold "BAITURRAHMAN"
  ctx.fillStyle = '#1e293b';
  ctx.textAlign = 'left';
  ctx.font = 'bold 46px Georgia, "Times New Roman", serif';
  ctx.fillText('Masjid', 176, 130);

  ctx.font = 'bold 40px "Segoe UI", Arial, sans-serif';
  ctx.fillStyle = '#0f172a';
  ctx.fillText('BAITURRAHMAN', 174, 190);

  ctx.fillStyle = '#15803d';
  ctx.fillRect(174, 212, 294, 6);

  ctx.font = 'bold 20px "Segoe UI", Arial, sans-serif';
  ctx.fillStyle = '#475569';
  ctx.fillText('JL. DIPATIUKUR NO. 120 BANDUNG', 174, 246);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return trackTex(tex);
}

/**
 * Builds the 3D landmark **Masjid Baiturrahman** (Jl. Dipatiukur No. 120, Bandung)
 * positioned immediately South (`+Z`) of the open UNIKOM north concrete parking lot.
 * Footprints stay strictly within `maxX <= -47.1` and `z = +2.1 .. +8.9` (`height ~12.6 m`).
 */
export function buildMasjidBaiturrahman(
  options: MasjidBaiturrahmanBuildOptions
): MasjidBaiturrahmanHandle {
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
  group.name = 'MasjidBaiturrahman';
  group.position.set(0, groundY, 0);

  // Calibrated Bandung mosque palette
  const whiteWallMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xf4f6f8, roughness: 0.78, metalness: 0.04 })
  );
  const brightWhiteMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.58, metalness: 0.06 })
  );
  const creamInteriorMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xe8edf2, roughness: 0.82 })
  );
  const emeraldGreenMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.36, metalness: 0.24 })
  );
  const deepEmeraldMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x065f46, roughness: 0.38, metalness: 0.28 })
  );
  const purpleAccentMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x6b21a8, roughness: 0.45, metalness: 0.14 })
  );
  const goldFinialMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.24, metalness: 0.82 })
  );
  const graniteTileMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x3f4752, roughness: 0.65, metalness: 0.08 })
  );
  const greenDadoMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x6b7c74, roughness: 0.55, metalness: 0.06 })
  );
  const teakDoorMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x7c4a26, roughness: 0.52, metalness: 0.06 })
  );
  const darkMetalMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.48, metalness: 0.65 })
  );
  const canopyRoofMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x262f3b, roughness: 0.56, metalness: 0.52 })
  );
  const silverHornMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.28, metalness: 0.72 })
  );
  const frostedPolyMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xdbeafe,
      roughness: 0.32,
      metalness: 0.05,
      transparent: true,
      opacity: 0.72,
    })
  );
  const tintedGlassMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x1e3a4c,
      roughness: 0.14,
      metalness: 0.68,
    })
  );
  const masjidLeafTex = createBotanicalLeafClusterTexture();
  if (masjidLeafTex) trackTex(masjidLeafTex);
  const leafPlantMat = trackMat(createBotanicalFoliageMaterial(masjidLeafTex, 0x5ea256, 0.84));
  const potMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.82 })
  );
  const porchFloorMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xcfd6de, roughness: 0.62 })
  );

  // Canvas Textures
  const nameplateTex = createBaiturrahmanNameplateTexture(trackTex);
  const nameplateMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: nameplateTex ? 0xffffff : 0x0b0e12,
      map: nameplateTex ?? undefined,
      roughness: 0.22,
      metalness: 0.16,
    })
  );

  const gatePanelTex = createIslamicMashrabiyaGateTexture(trackTex, false);
  const gatePanelWithStickerTex = createIslamicMashrabiyaGateTexture(trackTex, true);
  const gatePanelMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: gatePanelTex ?? undefined,
      alphaTest: 0.45,
      transparent: false,
      side: THREE.DoubleSide,
      roughness: 0.38,
      metalness: 0.25,
    })
  );
  const gateSingleMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: gatePanelWithStickerTex ?? undefined,
      alphaTest: 0.45,
      transparent: false,
      side: THREE.DoubleSide,
      roughness: 0.38,
      metalness: 0.25,
    })
  );

  const krawanganTex = createKrawanganArchTexture(trackTex);
  const krawanganMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: krawanganTex ?? undefined,
      alphaTest: 0.35,
      side: THREE.DoubleSide,
      roughness: 0.55,
    })
  );

  const glassBlock2x6Tex = createGlassBlockTexture(trackTex, 2, 6);
  const glassBlockMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: glassBlock2x6Tex ?? undefined,
      roughness: 0.24,
      metalness: 0.18,
    })
  );

  const domeTex = createBaiturrahmanDomeTexture(trackTex);
  const domePatternMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: domeTex ? 0xffffff : 0x15803d,
      map: domeTex ?? undefined,
      roughness: 0.32,
      metalness: 0.18,
    })
  );

  const signboardTex = createMosqueSignboardTexture(trackTex);
  const signboardMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: signboardTex ? 0xffffff : 0xf1f5f9,
      map: signboardTex ?? undefined,
      roughness: 0.32,
      metalness: 0.12,
    })
  );

  // =========================================================================
  // COORDINATE SYSTEM:
  // Center Z = 5.50  (spans z = +2.25 .. +8.75; awnings/sign reach z = +2.10 .. +8.88)
  // East Frontage (Jl. Dipatiukur side): fence at x = -47.45, recessed facade x = -50.10
  // Rear West end: x = -63.05  (Total body length: 12.95 m enclosed + 2.55 m porch = 15.5 m)
  // Strictly maxX <= -47.18 (keeps Jl. Dipati Ukur sidewalk clear!)
  // =========================================================================
  const Z_CENTER = 5.5;
  const Z_NORTH = 2.25;
  const Z_SOUTH = 8.75;
  const Z_WIDTH = 6.5;

  // 1. SIDEWALK APRON, PORCH TERRACE & 3 GRANITE ENTRY STEPS (x = -50.15 .. -47.40)
  addBox(group, 2.78, 0.48, Z_WIDTH, -48.79, 0.24, Z_CENTER, porchFloorMat);
  // Concrete street approach lip at gate threshold
  addBox(group, 0.36, 0.08, 1.32, -47.42, 0.04, 2.86, graniteTileMat);
  // 3 dark grey granite steps ascending at North entry (z = 2.28 .. 3.45)
  addBox(group, 0.42, 0.16, 1.15, -47.82, 0.08, 2.88, graniteTileMat);
  addBox(group, 0.42, 0.32, 1.15, -48.22, 0.16, 2.88, graniteTileMat);
  addBox(group, 0.42, 0.48, 1.15, -48.62, 0.24, 2.88, graniteTileMat);

  // 2. MAIN ENCLOSED 2-STORY MOSQUE HALL (x = -63.05 .. -50.10, y = 0 .. 7.98)
  // Enclosed hall box sits recessed from x = -50.10 back to -63.05
  addBox(group, 12.95, 7.98, Z_WIDTH, -56.575, 3.99, Z_CENTER, whiteWallMat, 'MasjidMainMass', true);

  // L2 overhanging front balcony ceiling + roof beam extending forward to x = -47.72
  // Balcony floor slab (y = 3.72 .. 4.35, x = -50.10 .. -47.72)
  addBox(group, 2.40, 0.62, Z_WIDTH + 0.04, -48.92, 4.04, Z_CENTER, brightWhiteMat, undefined, true);
  // Green soffit rim strip under L2 balcony slab
  addBox(group, 2.44, 0.09, Z_WIDTH + 0.08, -48.92, 3.73, Z_CENTER, emeraldGreenMat);

  // L2 Balcony ceiling slab + thick white parapet beam (y = 7.12 .. 7.98, x = -50.10 .. -47.56)
  addBox(group, 2.54, 0.86, Z_WIDTH + 0.04, -48.83, 7.55, Z_CENTER, brightWhiteMat, undefined, true);
  // Recessed L2 side wing piers framing the balcony
  addBox(group, 2.38, 2.82, 0.22, -48.91, 5.74, Z_NORTH + 0.11, whiteWallMat);
  addBox(group, 2.38, 2.82, 0.22, -48.91, 5.74, Z_SOUTH - 0.11, whiteWallMat);

  // Triple-stepped Emerald Green & White Cornice molding crowning the entire roof (y = 7.98 .. 8.46)
  addBox(group, 15.65, 0.16, Z_WIDTH + 0.20, -55.34, 8.06, Z_CENTER, emeraldGreenMat);
  addBox(group, 15.76, 0.15, Z_WIDTH + 0.28, -55.28, 8.21, Z_CENTER, brightWhiteMat);
  addBox(group, 15.86, 0.14, Z_WIDTH + 0.34, -55.22, 8.35, Z_CENTER, emeraldGreenMat);
  // Flat roof slab with low waterproof parapet
  addBox(group, 15.50, 0.16, Z_WIDTH - 0.10, -55.35, 8.45, Z_CENTER, creamInteriorMat);

  // =========================================================================
  // 3. EAST STREET FRONTAGE: BLACK GRANITE NAMEPLATE + MASHRABIYA GATES
  // =========================================================================
  const frontFeatureGroup = new THREE.Group();
  frontFeatureGroup.name = 'MasjidBaiturrahmanNameplate';

  // White plaster framed left-side monument wall (z = 5.58 .. 8.62, x = -47.58)
  addBox(frontFeatureGroup, 0.26, 2.32, 3.04, -47.58, 1.16, 7.1, brightWhiteMat, undefined, true);
  // Top white coping cap
  addBox(frontFeatureGroup, 0.32, 0.12, 3.12, -47.58, 2.36, 7.1, whiteWallMat);
  // Grey-green ceramic dado along bottom of wall (y = 0 .. 0.44)
  addBox(frontFeatureGroup, 0.28, 0.44, 2.98, -47.55, 0.22, 7.1, greenDadoMat);
  // Polished black granite plaque with engraved gold text facing East (+X)
  const plaque = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.06, 1.54, 2.58)),
    nameplateMat
  );
  plaque.position.set(-47.43, 1.32, 7.1);
  frontFeatureGroup.add(plaque);

  // 3 small potted ornamental green botanical plants lined neatly along base of nameplate
  const masjidPlantGeo = trackGeo(createCrossedBotanicalCardGeometry(0.28));
  for (const pz of [6.39, 7.1, 7.86]) {
    const pot = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.11, 0.08, 0.18, 10)),
      potMat
    );
    pot.position.set(-47.3, 0.09, pz);
    const shrub = new THREE.Mesh(masjidPlantGeo, leafPlantMat);
    shrub.position.set(-47.3, 0.27, pz);
    shrub.rotation.y = pz * 1.3;
    frontFeatureGroup.add(pot, shrub);
  }
  group.add(frontFeatureGroup);

  // Islamic Mashrabiya Laser-Cut Iron Gates (MasjidBaiturrahmanMashrabiyaGates)
  const gatesGroup = new THREE.Group();
  gatesGroup.name = 'MasjidBaiturrahmanMashrabiyaGates';

  // Square white gate pillars flanking left wall (5.58..8.62), center gates (3.44..5.58) & North gate (2.28..3.44)
  addBox(gatesGroup, 0.26, 2.38, 0.26, -47.56, 1.19, 8.62, brightWhiteMat);
  addBox(gatesGroup, 0.26, 2.38, 0.26, -47.56, 1.19, 5.58, brightWhiteMat);
  addBox(gatesGroup, 0.26, 2.38, 0.26, -47.56, 1.19, 3.44, brightWhiteMat);
  addBox(gatesGroup, 0.22, 2.38, 0.22, -47.56, 1.19, 2.28, darkMetalMat);

  // Twin closed Mashrabiya panels in center bay (z = 3.44 .. 5.58)
  for (const gz of [3.98, 5.02]) {
    const panel = new THREE.Mesh(
      trackGeo(new THREE.PlaneGeometry(0.96, 2.02)),
      gatePanelMat
    );
    panel.rotation.y = Math.PI / 2;
    panel.position.set(-47.48, 1.18, gz);
    panel.castShadow = true;
    gatesGroup.add(panel);
  }

  // Single hinged white Mashrabiya gate leaf at North entry (z = 2.36 .. 3.30)
  // Rests parallel/slightly ajar showing staircase entry (matching photo 1 & 3)
  const northLeaf = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(0.92, 1.98)),
    gateSingleMat
  );
  northLeaf.rotation.y = Math.PI / 2;
  northLeaf.position.set(-47.48, 1.15, 2.82);
  northLeaf.castShadow = true;
  gatesGroup.add(northLeaf);

  // Vertical dark-green iron security grille (teralis) above nameplate/steps up to canopy
  for (let i = 0; i <= 7; i++) {
    addBox(gatesGroup, 0.03, 1.18, 0.03, -48.32, 2.95, 2.40 + i * 0.17, deepEmeraldMat);
  }
  addBox(gatesGroup, 0.04, 0.04, 1.30, -48.32, 2.38, 3.00, deepEmeraldMat);
  addBox(gatesGroup, 0.04, 0.04, 1.30, -48.32, 3.52, 3.00, deepEmeraldMat);

  // Translucent polycarbonate side screen + notice board along North inner porch wall (z = 2.28)
  addBox(gatesGroup, 2.24, 1.72, 0.04, -48.72, 2.22, 2.30, frostedPolyMat);
  addBox(gatesGroup, 2.28, 0.05, 0.06, -48.72, 3.08, 2.30, darkMetalMat);
  addBox(gatesGroup, 0.92, 0.56, 0.05, -48.62, 1.48, 2.34, darkMetalMat);
  addBox(gatesGroup, 0.84, 0.48, 0.06, -48.62, 1.48, 2.35, tintedGlassMat);

  group.add(gatesGroup);

  // Sloped East Porch Canopy (x = -50.10 .. -47.26, y ~ 3.50 .. 3.74)
  const porchCanopy = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(2.86, 0.06, Z_WIDTH + 0.16)),
    canopyRoofMat
  );
  porchCanopy.position.set(-48.68, 3.58, Z_CENTER);
  porchCanopy.rotation.z = -0.045;
  porchCanopy.castShadow = true;
  group.add(porchCanopy);
  // Slim porch support posts
  addBox(group, 0.08, 3.45, 0.08, -47.52, 1.72, 2.32, darkMetalMat);
  addBox(group, 0.08, 3.45, 0.08, -47.52, 1.72, 8.68, darkMetalMat);

  // =========================================================================
  // 4. PROJECTING NE CORNER SIGNBOARD ("Masjid BAITURRAHMAN")
  // =========================================================================
  const signGroup = new THREE.Group();
  signGroup.name = 'MasjidBaiturrahmanSignboard';

  // Vertical emerald steel post at NE corner (x = -47.36, z = 2.20)
  addBox(signGroup, 0.08, 3.65, 0.08, -47.36, 1.82, 2.20, emeraldGreenMat, undefined, true);
  // Projecting horizontal bracket arms
  addBox(signGroup, 1.24, 0.06, 0.06, -47.92, 3.22, 2.20, emeraldGreenMat);
  addBox(signGroup, 1.24, 0.06, 0.06, -47.92, 2.28, 2.20, emeraldGreenMat);

  // Double-sided illuminated lightbox facing North & South along Dipatiukur view
  const signBox = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(1.18, 0.88, 0.14)),
    signboardMat
  );
  signBox.position.set(-47.94, 2.75, 2.20);
  signBox.castShadow = true;
  signGroup.add(signBox);
  group.add(signGroup);

  // =========================================================================
  // 5. L1 RECESSED EAST ENTRANCE FACADE (x = -50.10, y = 0.48 .. 3.72)
  // =========================================================================
  // Double warm teak wood main entrance doors (z = 3.85 .. 5.55)
  addBox(group, 0.10, 2.22, 1.72, -50.06, 1.59, 4.70, darkMetalMat);
  addBox(group, 0.12, 2.12, 0.78, -50.04, 1.56, 4.29, teakDoorMat);
  addBox(group, 0.12, 2.12, 0.78, -50.04, 1.56, 5.11, teakDoorMat);
  // Twin brass door handles
  addBox(group, 0.04, 0.34, 0.03, -49.96, 1.52, 4.63, goldFinialMat);
  addBox(group, 0.04, 0.34, 0.03, -49.96, 1.52, 4.77, goldFinialMat);

  // White Islamic krawangan ogival arch transom over L1 entrance door (y = 2.70 .. 3.55)
  const l1Transom = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(1.74, 0.86)),
    krawanganMat
  );
  l1Transom.rotation.y = Math.PI / 2;
  l1Transom.position.set(-50.02, 3.12, 4.70);
  group.add(l1Transom);

  // L1 South bay: Narrow teak arched door/window + X-grille + circular fanlight + flanking glass-block columns (z = 6.05 .. 8.35)
  addBox(group, 0.10, 2.20, 0.78, -50.05, 1.58, 7.20, teakDoorMat);
  addBox(group, 0.12, 1.65, 0.62, -50.02, 1.75, 7.20, deepEmeraldMat);
  // Circular dark fanlight above L1 South bay
  const l1Circle = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.32, 0.32, 0.10, 16)),
    tintedGlassMat
  );
  l1Circle.rotation.z = Math.PI / 2;
  l1Circle.position.set(-50.04, 2.98, 7.20);
  group.add(l1Circle);

  // Translucent 2x6 square glass-block grids flanking L1 South bay (z = 6.32 and z = 8.08)
  for (const gbz of [6.36, 8.04]) {
    addBox(group, 0.12, 2.15, 0.68, -50.05, 2.25, gbz, glassBlockMat);
  }

  // =========================================================================
  // 6. L2 RECESSED BALCONY, GLASS BLOCKS & EMERALD RAILING (y = 4.35 .. 7.12)
  // =========================================================================
  // Center-North arched emerald window with white krawangan arch transom (z = 3.85 .. 5.55)
  addBox(group, 0.10, 1.48, 1.70, -50.05, 5.12, 4.70, tintedGlassMat);
  addBox(group, 0.12, 1.52, 0.08, -50.02, 5.12, 3.87, emeraldGreenMat);
  addBox(group, 0.12, 1.52, 0.08, -50.02, 5.12, 4.70, emeraldGreenMat);
  addBox(group, 0.12, 1.52, 0.08, -50.02, 5.12, 5.53, emeraldGreenMat);
  addBox(group, 0.12, 0.08, 1.74, -50.02, 5.86, 4.70, emeraldGreenMat);

  const l2Transom = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(1.74, 0.88)),
    krawanganMat
  );
  l2Transom.rotation.y = Math.PI / 2;
  l2Transom.position.set(-50.00, 6.28, 4.70);
  group.add(l2Transom);

  // L2 South bay: Arched X-grilled emerald window + top circle + 2x6 glass-block grids (z = 6.05 .. 8.35)
  addBox(group, 0.10, 1.92, 0.78, -50.05, 5.42, 7.20, tintedGlassMat);
  addBox(group, 0.12, 1.94, 0.07, -50.01, 5.42, 6.84, emeraldGreenMat);
  addBox(group, 0.12, 1.94, 0.07, -50.01, 5.42, 7.56, emeraldGreenMat);
  addBox(group, 0.12, 0.07, 0.78, -50.01, 5.20, 7.20, emeraldGreenMat);
  const l2Circle = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.32, 0.32, 0.10, 16)),
    tintedGlassMat
  );
  l2Circle.rotation.z = Math.PI / 2;
  l2Circle.position.set(-50.04, 6.62, 7.20);
  group.add(l2Circle);

  for (const gbz of [6.36, 8.04]) {
    addBox(group, 0.12, 2.15, 0.68, -50.05, 5.95, gbz, glassBlockMat);
  }

  // Stepped Emerald-Green Balcony Railing (MasjidBaiturrahmanBalconyRailing)
  const railGroup = new THREE.Group();
  railGroup.name = 'MasjidBaiturrahmanBalconyRailing';

  // Top & bottom horizontal rails (stepped higher on South wing z = 6.8..8.6 like photo 3)
  addBox(railGroup, 0.05, 0.05, 4.30, -47.78, 5.14, 4.52, emeraldGreenMat); // North-Center top rail
  addBox(railGroup, 0.05, 0.05, 1.92, -47.78, 5.40, 7.62, emeraldGreenMat); // South wing stepped higher rail
  addBox(railGroup, 0.05, 0.28, 0.05, -47.78, 5.27, 6.68, emeraldGreenMat); // Vertical step connector
  addBox(railGroup, 0.05, 0.05, 6.18, -47.78, 4.44, 5.52, emeraldGreenMat); // Bottom rail

  // Vertical railing balusters + two Islamic star/ring medallions in railing
  for (let bz = 2.48; bz <= 8.58; bz += 0.24) {
    const isHigherSouth = bz >= 6.68;
    const rh = isHigherSouth ? 0.96 : 0.72;
    const ry = 4.42 + rh / 2;
    addBox(railGroup, 0.026, rh, 0.026, -47.78, ry, bz, emeraldGreenMat);
  }
  for (const mz of [4.85, 7.15]) {
    const ring = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.24, 0.032, 8, 16)),
      emeraldGreenMat
    );
    ring.rotation.y = Math.PI / 2;
    ring.position.set(-47.76, 4.80, mz);
    railGroup.add(ring);
  }
  group.add(railGroup);

  // =========================================================================
  // 7. NORTH SIDE FACADE (z = 2.25, Facing Open Concrete Parking Lot!)
  // =========================================================================
  // Emerald horizontal drip molding above upper clerestory along North face
  addBox(group, 12.95, 0.14, 0.14, -56.58, 7.52, Z_NORTH - 0.06, emeraldGreenMat);

  // Two sets of 3 tall arched upper clerestory windows under sloped green metal awnings
  const northWindowSets = [
    [-49.35, -50.65, -51.95],
    [-54.45, -55.75, -57.05],
  ];
  for (const setXs of northWindowSets) {
    const groupCenterX = setXs[1];
    // Sloped emerald green rain awning above each 3-window cluster (stays z >= 2.04!)
    const awning = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(3.88, 0.06, 0.28)),
      emeraldGreenMat
    );
    awning.position.set(groupCenterX, 7.04, Z_NORTH - 0.04);
    awning.rotation.x = 0.26;
    group.add(awning);

    for (const wx of setXs) {
      // Rectangular dark window glass + arched header
      addBox(group, 0.62, 1.32, 0.08, wx, 5.78, Z_NORTH - 0.02, tintedGlassMat);
      addBox(group, 0.72, 1.42, 0.04, wx, 5.78, Z_NORTH, brightWhiteMat);
      const archCap = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.31, 0.31, 0.08, 12)),
        tintedGlassMat
      );
      archCap.rotation.x = Math.PI / 2;
      archCap.position.set(wx, 6.44, Z_NORTH - 0.02);
      group.add(archCap);
    }
  }

  // Lower North facade: 3 vertical slit windows near NE corner + wide louver window further West
  for (const sx of [-49.55, -50.35, -51.15]) {
    addBox(group, 0.22, 0.96, 0.08, sx, 2.25, Z_NORTH - 0.02, tintedGlassMat);
  }
  // Wide shaded horizontal louver window facing open parking lot
  addBox(group, 4.25, 1.56, 0.08, -55.75, 2.48, Z_NORTH - 0.02, canopyRoofMat);
  addBox(group, 4.35, 1.66, 0.04, -55.75, 2.48, Z_NORTH, darkMetalMat);

  // =========================================================================
  // 8. ROOFTOP CROWN: TOA HORN SPEAKER, FLOODLIGHT & PATTERNED DOMES TRIO
  // =========================================================================
  // Silver TOA Paging Horn Loudspeaker at NE cornice corner (z = 2.42, x = -47.62 -> horn maxX ~ -47.18)
  const toaGroup = new THREE.Group();
  toaGroup.name = 'MasjidBaiturrahmanToaHorn';
  toaGroup.position.set(-47.62, 8.64, 2.42);
  toaGroup.rotation.y = -0.35; // Aimed slightly ENE toward Jl. Dipati Ukur
  const hornBell = new THREE.Mesh(
    trackGeo(new THREE.ConeGeometry(0.24, 0.44, 14, 1, true)),
    silverHornMat
  );
  hornBell.rotation.z = -Math.PI / 2;
  hornBell.position.set(0.16, 0.08, 0);
  const hornDriver = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.10, 0.12, 0.20, 10)),
    darkMetalMat
  );
  hornDriver.rotation.z = -Math.PI / 2;
  hornDriver.position.set(-0.08, 0.08, 0);
  const hornBracket = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.06, 0.26, 0.06)),
    darkMetalMat
  );
  hornBracket.position.set(-0.10, -0.08, 0);
  toaGroup.add(hornBell, hornDriver, hornBracket);
  group.add(toaGroup);

  // Rooftop Black LED Floodlight centered near cornice edge
  const floodlight = new THREE.Group();
  floodlight.position.set(-47.52, 8.56, 5.85);
  addBox(floodlight, 0.28, 0.20, 0.34, 0, 0.12, 0, darkMetalMat);
  group.add(floodlight);

  // Central Main Green-White-Purple-Gold Onion Dome (height ~12.6 m)
  const mainDomeGroup = new THREE.Group();
  mainDomeGroup.name = 'MasjidBaiturrahmanMainDome';
  mainDomeGroup.position.set(-51.65, 8.48, Z_CENTER);

  const mainDrum = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(2.08, 2.18, 0.88, 24)),
    brightWhiteMat
  );
  mainDrum.position.y = 0.44;
  const mainPurpleBand = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(2.14, 2.14, 0.24, 24)),
    purpleAccentMat
  );
  mainPurpleBand.position.y = 0.72;
  const mainCupola = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(2.20, 28, 18, 0, Math.PI * 2, 0, Math.PI * 0.66)),
    domePatternMat
  );
  mainCupola.position.y = 0.96;
  mainCupola.scale.set(1.0, 1.18, 1.0);
  mainCupola.castShadow = true;

  // Gold lotus crown + tall slender spire + star/crescent finial (reaches y ~ 8.48 + 4.18 = 12.66 m!)
  const mainCap = new THREE.Mesh(
    trackGeo(new THREE.ConeGeometry(0.46, 0.56, 16)),
    brightWhiteMat
  );
  mainCap.position.y = 3.24;
  const mainSpireRod = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.035, 0.06, 0.82, 10)),
    goldFinialMat
  );
  mainSpireRod.position.y = 3.74;
  const mainOrb = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(0.11, 10, 10)),
    goldFinialMat
  );
  mainOrb.position.y = 3.68;
  const mainCrescent = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.16, 0.032, 8, 16, Math.PI * 1.35)),
    goldFinialMat
  );
  mainCrescent.rotation.y = Math.PI / 2;
  mainCrescent.rotation.z = Math.PI * 0.35;
  mainCrescent.position.y = 4.12;

  mainDomeGroup.add(
    mainDrum,
    mainPurpleBand,
    mainCupola,
    mainCap,
    mainSpireRod,
    mainOrb,
    mainCrescent
  );
  group.add(mainDomeGroup);

  // Twin Flanking Minaret Onion Domes at Front East Cornice (z = 3.28 and z = 7.72)
  const twinMinaretsGroup = new THREE.Group();
  twinMinaretsGroup.name = 'MasjidBaiturrahmanTwinMinarets';

  for (const mz of [3.32, 7.68]) {
    const mini = new THREE.Group();
    mini.position.set(-49.25, 8.48, mz);

    const drum = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.88, 0.94, 0.92, 20)),
      brightWhiteMat
    );
    drum.position.y = 0.46;
    const purpleCollar = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.95, 0.95, 0.18, 20)),
      purpleAccentMat
    );
    purpleCollar.position.y = 0.82;
    const rimRing = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.94, 0.06, 8, 20)),
      brightWhiteMat
    );
    rimRing.rotation.x = Math.PI / 2;
    rimRing.position.y = 0.96;

    const miniDome = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.94, 22, 16, 0, Math.PI * 2, 0, Math.PI * 0.65)),
      domePatternMat
    );
    miniDome.position.y = 1.10;
    miniDome.scale.set(1.0, 1.32, 1.0);
    miniDome.castShadow = true;

    const miniSpire = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.025, 0.045, 0.72, 8)),
      goldFinialMat
    );
    miniSpire.position.y = 2.66;
    const miniCrescent = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.11, 0.025, 8, 12, Math.PI * 1.35)),
      goldFinialMat
    );
    miniCrescent.rotation.y = Math.PI / 2;
    miniCrescent.rotation.z = Math.PI * 0.35;
    miniCrescent.position.y = 2.98;

    mini.add(drum, purpleCollar, rimRing, miniDome, miniSpire, miniCrescent);
    twinMinaretsGroup.add(mini);
  }
  group.add(twinMinaretsGroup);

  const dispose = () => {
    geometries.forEach((g) => g.dispose());
    materials.forEach((m) => m.dispose());
    textures.forEach((t) => t.dispose());
  };

  return { group, dispose };
}
