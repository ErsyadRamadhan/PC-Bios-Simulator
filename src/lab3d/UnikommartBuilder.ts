import * as THREE from 'three';

export interface UnikommartOptions {
  y?: number;
  anchorX?: number;
  anchorZ?: number;
}

export interface UnikommartHandle {
  group: THREE.Group;
  suvSlot: {
    carRoot: THREE.Group;
    fallbackGroup: THREE.Group;
  };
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

/**
 * Weathered Bandung terracotta-brown genteng clay tile texture with moss,
 * soot weathering, and interlocking tile overlap shadow lines.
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

  ctx.fillStyle = '#7e4d34';
  ctx.fillRect(0, 0, 512, 512);
  bctx.fillStyle = '#707070';
  bctx.fillRect(0, 0, 512, 512);

  const cols = 16;
  const rows = 14;
  const cw = 512 / cols;
  const rh = 512 / rows;

  const tilePalette = ['#8d573b', '#7a4830', '#9e6547', '#6f422b', '#875138'];

  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < cols; c += 1) {
      const x = c * cw;
      const y = r * rh;
      const baseHex = tilePalette[Math.floor(rng() * tilePalette.length)];
      ctx.fillStyle = baseHex;
      ctx.fillRect(x, y, cw + 0.5, rh + 0.5);

      // Curved barrel-tile highlight & groove shading
      const grad = ctx.createLinearGradient(x, y, x + cw, y);
      grad.addColorStop(0, 'rgba(32, 18, 11, 0.36)');
      grad.addColorStop(0.32, 'rgba(224, 165, 130, 0.22)');
      grad.addColorStop(0.68, 'rgba(35, 19, 12, 0.14)');
      grad.addColorStop(1, 'rgba(20, 12, 8, 0.42)');
      ctx.fillStyle = grad;
      ctx.fillRect(x, y, cw, rh);

      // Row overlap shadow
      ctx.fillStyle = 'rgba(24, 14, 9, 0.44)';
      ctx.fillRect(x, y + rh - 5, cw, 5);

      // Subtle weathered dark soot or pale lichen speck
      if (rng() > 0.55) {
        ctx.fillStyle = rng() > 0.35 ? 'rgba(38, 32, 26, 0.24)' : 'rgba(130, 142, 108, 0.2)';
        ctx.beginPath();
        ctx.ellipse(
          x + rng() * cw,
          y + rng() * rh,
          4 + rng() * 9,
          3 + rng() * 7,
          rng() * Math.PI,
          0,
          Math.PI * 2
        );
        ctx.fill();
      }

      // Matching bump relief
      const bGrad = bctx.createLinearGradient(x, y, x + cw, y);
      bGrad.addColorStop(0, '#3a3a3a');
      bGrad.addColorStop(0.38, '#d4d4d4');
      bGrad.addColorStop(0.75, '#7c7c7c');
      bGrad.addColorStop(1, '#323232');
      bctx.fillStyle = bGrad;
      bctx.fillRect(x, y, cw, rh);
      bctx.fillStyle = '#242424';
      bctx.fillRect(x, y + rh - 5, cw, 5);
    }
  }

  return {
    map: configureRepeatTexture(diff.canvas, 3.5, 2.2, true),
    bumpMap: configureRepeatTexture(bump.canvas, 3.5, 2.2, false),
  };
}

/**
 * Alfamart-style Unikommart signboard texture: crimson-red outer housing, crisp
 * white rounded pill card, bold royal-blue "Unikom" + crimson-red "mart", and
 * signature red + yellow underline swoop.
 */
function createUnikommartLogoTexture(): THREE.CanvasTexture | null {
  const c = makeCanvas(1024, 384);
  if (!c) return null;
  const { canvas, ctx } = c;

  // Alfamart signature crimson red frame
  ctx.fillStyle = '#c8161d';
  ctx.fillRect(0, 0, 1024, 384);

  // Subtle top highlight & outer trim
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 10;
  ctx.strokeRect(10, 10, 1004, 364);

  // Centered white rounded pill card
  const rx = 56;
  const ry = 46;
  const rw = 912;
  const rh = 292;
  const radius = 58;
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(rx + radius, ry);
  ctx.lineTo(rx + rw - radius, ry);
  ctx.quadraticCurveTo(rx + rw, ry, rx + rw, ry + radius);
  ctx.lineTo(rx + rw, ry + rh - radius);
  ctx.quadraticCurveTo(rx + rw, ry + rh, rx + rw - radius, ry + rh);
  ctx.lineTo(rx + radius, ry + rh);
  ctx.quadraticCurveTo(rx, ry + rh, rx, ry + rh - radius);
  ctx.lineTo(rx, ry + radius);
  ctx.quadraticCurveTo(rx, ry, rx + radius, ry);
  ctx.closePath();
  ctx.fill();

  // Blue inner pill border glow
  ctx.strokeStyle = '#e2e8f0';
  ctx.lineWidth = 5;
  ctx.stroke();

  // Seamless "Unikom" (Alfamart royal blue) + "mart" (Alfamart crimson red) wordmark
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  const fontBlue = '900 124px "Segoe UI", Arial, sans-serif';
  const fontRed = 'italic 900 124px "Segoe UI", Arial, sans-serif';

  ctx.font = fontBlue;
  const wBlue = ctx.measureText('Unikom').width;
  ctx.font = fontRed;
  const wRed = ctx.measureText('mart').width;
  const startX = (1024 - (wBlue + wRed)) * 0.5 - 6;
  const textY = 178;

  ctx.font = fontBlue;
  ctx.fillStyle = '#0f4fa8';
  ctx.fillText('Unikom', startX, textY);

  ctx.font = fontRed;
  ctx.fillStyle = '#d91820';
  ctx.fillText('mart', startX + wBlue + 2, textY);

  // Signature horizontal red + yellow swoop stripes under the wordmark
  ctx.fillStyle = '#d91820';
  ctx.beginPath();
  ctx.moveTo(116, 266);
  ctx.quadraticCurveTo(512, 250, 908, 266);
  ctx.lineTo(896, 282);
  ctx.quadraticCurveTo(512, 268, 128, 282);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#facc15';
  ctx.beginPath();
  ctx.moveTo(132, 288);
  ctx.quadraticCurveTo(512, 274, 892, 288);
  ctx.lineTo(882, 302);
  ctx.quadraticCurveTo(512, 290, 142, 302);
  ctx.closePath();
  ctx.fill();

  return configureClampTexture(canvas);
}

/**
 * Twin hanging front promo banner over left glass bay matching photo:
 * colorful product collage left + crisp "SEMUA BISA DI ALFAMART" right panel.
 */
function createAlfamartPromoBannerTexture(): THREE.CanvasTexture | null {
  const c = makeCanvas(512, 224);
  if (!c) return null;
  const { canvas, ctx } = c;

  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(0, 0, 512, 224);

  // Left promo panel (snack & drink artwork blocks)
  ctx.fillStyle = '#fff1f2';
  ctx.fillRect(8, 8, 240, 208);
  ctx.fillStyle = '#dc2626';
  ctx.fillRect(8, 8, 240, 42);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 20px Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('HEMAT MINGGU INI!', 128, 36);

  const items = [
    { x: 26, y: 74, w: 54, h: 98, color: '#2563eb' },
    { x: 96, y: 66, w: 60, h: 106, color: '#ea580c' },
    { x: 172, y: 80, w: 56, h: 92, color: '#16a34a' },
  ];
  for (const it of items) {
    ctx.fillStyle = it.color;
    ctx.fillRect(it.x, it.y, it.w, it.h);
    ctx.fillStyle = '#facc15';
    ctx.fillRect(it.x + 6, it.y + 18, it.w - 12, 22);
  }
  ctx.fillStyle = '#dc2626';
  ctx.fillRect(18, 178, 220, 28);
  ctx.fillStyle = '#fde047';
  ctx.font = 'bold 17px Arial, sans-serif';
  ctx.fillText('RP 9.900 • TEBUS MURAH', 128, 198);

  // Right twin promo panel ("SEMUA BISA DI ALFAMART")
  ctx.fillStyle = '#c8161d';
  ctx.fillRect(256, 8, 248, 208);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(268, 20, 224, 184);

  ctx.fillStyle = '#c8161d';
  ctx.font = '900 26px Arial, sans-serif';
  ctx.fillText('SEMUA BISA', 380, 68);
  ctx.fillStyle = '#0f4fa8';
  ctx.font = '900 24px Arial, sans-serif';
  ctx.fillText('DI ALFAMART', 380, 102);

  ctx.fillStyle = '#facc15';
  ctx.fillRect(292, 118, 176, 8);
  ctx.fillStyle = '#334155';
  ctx.font = 'bold 16px Arial, sans-serif';
  ctx.fillText('BELANJA DEKAT KAMPUS', 380, 148);
  ctx.fillStyle = '#dc2626';
  ctx.font = 'bold 15px Arial, sans-serif';
  ctx.fillText('PULSA • E-WALLET • SNACK', 380, 176);

  // Clean center divider frame
  ctx.fillStyle = '#cbd5e1';
  ctx.fillRect(248, 0, 8, 224);

  return configureClampTexture(canvas);
}

/**
 * Vertical glass door promo poster + BUKA / PUSH decal.
 */
function createDoorPosterTexture(): THREE.CanvasTexture | null {
  const c = makeCanvas(256, 384);
  if (!c) return null;
  const { canvas, ctx } = c;

  ctx.fillStyle = '#fef08a';
  ctx.fillRect(0, 0, 256, 384);

  ctx.fillStyle = '#c8161d';
  ctx.fillRect(0, 0, 256, 94);
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.font = '900 32px Arial, sans-serif';
  ctx.fillText('BUKA / PUSH', 128, 56);

  ctx.fillStyle = '#0f4fa8';
  ctx.font = '900 28px Arial, sans-serif';
  ctx.fillText('PROMO', 128, 148);
  ctx.fillStyle = '#dc2626';
  ctx.font = '900 30px Arial, sans-serif';
  ctx.fillText('UNIKOMMART', 128, 190);

  ctx.fillStyle = '#ffffff';
  ctx.fillRect(26, 220, 204, 128);
  ctx.fillStyle = '#1e293b';
  ctx.font = 'bold 20px Arial, sans-serif';
  ctx.fillText('AIR MINERAL 19L', 128, 266);
  ctx.fillStyle = '#dc2626';
  ctx.font = '900 28px Arial, sans-serif';
  ctx.fillText('TERSEDIA', 128, 314);

  return configureClampTexture(canvas);
}

/**
 * Weathered Bandung concrete/paving apron texture with fine aggregate & subtle tire scuffs.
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

  ctx.fillStyle = '#6c7075';
  ctx.fillRect(0, 0, 512, 512);
  bctx.fillStyle = '#808080';
  bctx.fillRect(0, 0, 512, 512);

  // Subtle paving seam grid + patchy Bandung concrete tones
  for (let i = 0; i < 650; i += 1) {
    const x = rng() * 512;
    const y = rng() * 512;
    const w = 10 + rng() * 24;
    const h = 8 + rng() * 18;
    const shade = 88 + Math.floor(rng() * 38);
    ctx.fillStyle = `rgba(${shade}, ${shade + 2}, ${shade + 4}, 0.18)`;
    ctx.fillRect(x, y, w, h);

    const bShade = 95 + Math.floor(rng() * 65);
    bctx.fillStyle = `rgba(${bShade}, ${bShade}, ${bShade}, 0.25)`;
    bctx.fillRect(x, y, w, h);
  }

  // Scattered dappled dried leaf specks under nearby street tree
  for (let i = 0; i < 180; i += 1) {
    const x = rng() * 512;
    const y = rng() * 512;
    ctx.fillStyle = rng() > 0.5 ? 'rgba(65, 58, 42, 0.28)' : 'rgba(136, 132, 122, 0.25)';
    ctx.fillRect(x, y, 3, 2);
  }

  return {
    map: configureRepeatTexture(diff.canvas, 3.0, 4.0, true),
    bumpMap: configureRepeatTexture(bump.canvas, 3.0, 4.0, false),
  };
}

/**
 * Interior white floor ceramic tiles visible behind storefront glass.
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
 * Builds the realistic **Unikommart (Alfamart)** convenience store right beside Gedung Hits Radio
 * along Jl. Dipati Ukur, matching the user's photo reference (`media_1796424563151_162ec579.jpg`).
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

  // Textures
  const gentengTex = createWeatheredGentengTexture();
  if (gentengTex) {
    trackTex(gentengTex.map);
    trackTex(gentengTex.bumpMap);
  }
  const logoTex = trackTex(createUnikommartLogoTexture());
  const promoBannerTex = trackTex(createAlfamartPromoBannerTexture());
  const doorPosterTex = trackTex(createDoorPosterTexture());
  const apronTex = createApronPavingTexture();
  if (apronTex) {
    trackTex(apronTex.map);
    trackTex(apronTex.bumpMap);
  }
  const interiorTileTex = trackTex(createInteriorTileTexture());

  // Materials
  const whiteWallMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xeeeae2, roughness: 0.84, metalness: 0.02 })
  );
  const creamColumnMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xd6ccb6, roughness: 0.78, metalness: 0.03 })
  );
  const plinthMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xd8dee6, roughness: 0.86, metalness: 0.02 })
  );
  const darkBaseMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x525860, roughness: 0.9, metalness: 0.04 })
  );
  const porchTileMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xcbd2da, roughness: 0.72, metalness: 0.04 })
  );
  const apronMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: apronTex?.map ?? undefined,
      bumpMap: apronTex?.bumpMap ?? undefined,
      bumpScale: 0.02,
      roughness: 0.92,
      metalness: 0.02,
    })
  );
  const roofMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: gentengTex?.map ?? undefined,
      bumpMap: gentengTex?.bumpMap ?? undefined,
      bumpScale: 0.045,
      roughness: 0.88,
      metalness: 0.03,
    })
  );
  const darkRoofRidgeMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x6f402a, roughness: 0.9, metalness: 0.02 })
  );
  const alfamartRedMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xc8161d, roughness: 0.36, metalness: 0.14 })
  );
  const alfamartYellowMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.42, metalness: 0.1 })
  );
  const fasciaCreamMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xf4f1ea, roughness: 0.48, metalness: 0.06 })
  );
  const soffitWhiteMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.68, metalness: 0.04 })
  );
  const ledStripMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: 0xfefce8,
      emissiveIntensity: 0.95,
      roughness: 0.25,
    })
  );
  const signHousingMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.35, metalness: 0.18 })
  );
  const logoFaceMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: logoTex ?? undefined,
      emissive: new THREE.Color(0xffffff),
      emissiveMap: logoTex ?? undefined,
      emissiveIntensity: 0.14,
      roughness: 0.3,
      metalness: 0.06,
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
  const doorPosterMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: doorPosterTex ?? undefined,
      roughness: 0.4,
    })
  );
  const silverAluMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xcfd6df, roughness: 0.28, metalness: 0.72 })
  );
  const darkMetalMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.6, metalness: 0.45 })
  );
  const glassPaneMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xbfe2f5,
      roughness: 0.08,
      metalness: 0.18,
      transparent: true,
      opacity: 0.34,
    })
  );
  const gallonBlueMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x1d7ed8,
      roughness: 0.18,
      metalness: 0.08,
      transparent: true,
      opacity: 0.86,
    })
  );
  const interiorTileMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: interiorTileTex ?? undefined,
      roughness: 0.55,
      metalness: 0.05,
    })
  );
  const doormatRedMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x991b1b, roughness: 0.94 })
  );
  const acUnitMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xe5e7eb, roughness: 0.52, metalness: 0.18 })
  );
  const paintLineYellowMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xd9a825, roughness: 0.88, metalness: 0.02 })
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
  const cableBlackMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x14171c, roughness: 0.72, metalness: 0.22 })
  );
  const rubberTireMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x17191d, roughness: 0.92 })
  );
  const scooterBlackMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x1a1e24, roughness: 0.36, metalness: 0.34 })
  );
  const maroonPaintMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x5c1922, roughness: 0.38, metalness: 0.28 })
  );
  const skinMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xc6936b, roughness: 0.75 })
  );
  const blackPlasticMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x14161a, roughness: 0.65 })
  );
  const fernShieldMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x7a4e2a, roughness: 0.92 })
  );
  const fernLeafMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x5d8d36,
      roughness: 0.72,
      side: THREE.DoubleSide,
    })
  );

  // =========================================================================
  // 1. SOLID FOUNDATION SKIRT & WEATHERED PARKING APRON (-6.8 .. +9.4 along X)
  // =========================================================================
  // Extends down to localY = -1.28 so lower campus courtyard (y = 0) sees clean masonry retaining base
  addBox(group, 10.6, 1.32, 14.5, 4.1, -0.64, 0, darkBaseMat, false, true);
  addBox(group, 5.7, 1.3, 14.8, -4.05, -0.65, 0.1, darkBaseMat, false, true);

  // Parking apron paved top (localX = -6.8 .. -1.2, localZ = -7.3 .. +7.5)
  addBox(group, 5.65, 0.04, 14.8, -4.0, 0.015, 0.1, apronMat, false, true);

  // 3 faded yellow parking bay lines & 2 short yellow metal bollards
  for (const lz of [-5.2, -1.2, 2.8]) {
    addBox(group, 4.0, 0.012, 0.11, -3.6, 0.04, lz, paintLineYellowMat, false, true);
  }
  for (const bz of [-2.4, 2.7]) {
    const post = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.05, 0.06, 0.62, 10)),
      alfamartYellowMat
    );
    post.position.set(-4.35, 0.34, bz);
    post.castShadow = true;
    group.add(post);
  }

  // =========================================================================
  // 2. ELEVATED WHITE CONCRETE PORCH ("TERAS") & STEPS
  // =========================================================================
  addBox(group, 1.32, 0.62, 14.4, -0.55, 0.31, 0, plinthMat, true, true);
  addBox(group, 1.36, 0.04, 14.44, -0.55, 0.63, 0, porchTileMat, false, true);
  // Entry concrete steps in front of center entrance doors & right corner
  addBox(group, 0.42, 0.22, 2.1, -1.35, 0.11, -0.25, plinthMat, false, true);
  addBox(group, 0.36, 0.42, 2.1, -1.24, 0.21, -0.25, plinthMat, false, true);
  addBox(group, 0.36, 0.22, 1.4, -1.35, 0.11, 5.25, plinthMat, false, true);
  // Red rubber welcome doormat
  addBox(group, 0.62, 0.025, 1.56, -0.68, 0.66, -0.25, doormatRedMat, false, true);

  // =========================================================================
  // 3. MAIN STORE SHELL & LIT RECESSED 3D MINIMARKET INTERIOR
  // =========================================================================
  // Main rear & side building shell behind interior room (localX = +3.8 .. +9.4, full depth 14.4m)
  addBox(group, 5.6, 3.82, 14.4, 6.6, 1.91, 0, whiteWallMat, true, true);
  // Side enclosing North & South outer walls for the recessed 3.8m glazed showroom bay
  addBox(group, 3.8, 3.82, 0.26, 1.9, 1.91, -7.07, whiteWallMat, true, true);
  addBox(group, 3.8, 3.82, 0.26, 1.9, 1.91, 7.07, whiteWallMat, true, true);
  // Back wall facing Jl. Dipati Ukur inside the recessed interior (localX = +3.85)
  addBox(group, 0.18, 2.65, 14.0, 3.85, 1.92, 0, soffitWhiteMat, false, true);
  // Interior tiled floor & bright ceiling soffit
  addBox(group, 3.9, 0.06, 14.0, 1.95, 0.62, 0, interiorTileMat, false, true);
  addBox(group, 3.9, 0.16, 14.0, 1.95, 3.16, 0, soffitWhiteMat, false, true);

  // Overhead interior LED fluorescent light bars
  for (const lz of [-4.6, -0.25, 4.4]) {
    addBox(group, 0.26, 0.05, 3.0, 1.85, 3.05, lz, ledStripMat, false, false);
    addBox(group, 0.26, 0.05, 3.0, 3.05, 3.05, lz, ledStripMat, false, false);
  }

  // Interior colorful gondola shelves (clearly visible through front windows!)
  const shelfColors = [0xdc2626, 0x2563eb, 0xfacc15, 0x16a34a, 0xf97316, 0xe11d48];
  const shelfRng = createRng(1945);
  for (const sx of [2.15, 3.45]) {
    for (const sz of [-5.0, -3.3, 3.6, 5.4]) {
      addBox(group, 0.62, 1.68, 1.4, sx, 1.48, sz, creamColumnMat, false, true);
      for (let tier = 0; tier < 3; tier += 1) {
        const sy = 1.05 + tier * 0.42;
        for (let b = 0; b < 3; b += 1) {
          const bHex = shelfColors[Math.floor(shelfRng() * shelfColors.length)];
          const packMat = trackMat(new THREE.MeshStandardMaterial({ color: bHex, roughness: 0.45 }));
          addBox(group, 0.52, 0.24, 0.36, sx - 0.06, sy, sz - 0.42 + b * 0.42, packMat);
        }
      }
    }
  }

  // Illuminated glass-door beverage chiller coolers along right/South interior back wall
  const chillerGlowMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xe0f2fe,
      emissive: 0x7dd3fc,
      emissiveIntensity: 0.55,
      roughness: 0.2,
    })
  );
  addBox(group, 0.65, 2.05, 2.8, 3.4, 1.66, 0.0, darkMetalMat);
  addBox(group, 0.1, 1.72, 2.52, 3.06, 1.72, 0.0, chillerGlowMat);
  addBox(group, 0.56, 1.6, 1.1, 1.15, 1.42, 4.95, darkMetalMat); // Wire snack rack inside right bay

  // Stacks of blue 19L Aqua water gallons right behind left glass window & flanking doorway (photo match!)
  const addGallonStack = (gx: number, gz: number, stackHeight: number) => {
    for (let h = 0; h < stackHeight; h += 1) {
      const cyl = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.155, 0.16, 0.44, 12)),
        gallonBlueMat
      );
      cyl.position.set(gx, 0.86 + h * 0.44, gz);
      group.add(cyl);
      const cap = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.045, 0.05, 0.06, 8)),
        ledStripMat
      );
      cap.position.set(gx, 1.09 + h * 0.44, gz);
      group.add(cap);
    }
  };
  for (const gz of [-6.3, -5.85, -5.4, -4.95, -4.5, -2.0, 1.45, 1.9]) {
    addGallonStack(0.36, gz, gz < -4.0 ? 3 : 2);
  }
  for (const gz of [-6.1, -5.65, -5.2]) {
    addGallonStack(0.74, gz, 2);
  }

  // =========================================================================
  // 4. THREE STOREFRONT BAYS, CREAM COLUMNS, RED STRIPE & DOUBLE GLASS DOORS
  // =========================================================================
  // 4 warm cream structural pillars along storefront line (localX = 0)
  for (const pz of [-7.0, -2.55, 2.05, 7.0]) {
    addBox(group, 0.42, 2.48, 0.44, -0.02, 1.88, pz, creamColumnMat, true, true);
  }

  // Left bay window (z = -6.78 .. -2.77) + aluminum mullions + horizontal red stripe
  addBox(group, 0.04, 2.38, 4.02, -0.04, 1.86, -4.775, glassPaneMat, false, false);
  for (const mz of [-5.45, -4.1]) {
    addBox(group, 0.06, 2.4, 0.05, -0.04, 1.86, mz, silverAluMat);
  }
  addBox(group, 0.06, 0.12, 4.02, -0.055, 1.56, -4.775, alfamartRedMat);

  // Center bay sidelights (z = -2.33 .. -1.15 and z = +0.65 .. +1.83)
  addBox(group, 0.04, 2.38, 1.18, -0.04, 1.86, -1.74, glassPaneMat, false, false);
  addBox(group, 0.04, 2.38, 1.18, -0.04, 1.86, 1.24, glassPaneMat, false, false);
  addBox(group, 0.06, 0.12, 1.18, -0.055, 1.56, -1.74, alfamartRedMat);
  addBox(group, 0.06, 0.12, 1.18, -0.055, 1.56, 1.24, alfamartRedMat);

  // Center double aluminum-framed glass entrance doors (z = -1.12 .. +0.62)
  addBox(group, 0.08, 2.44, 0.06, -0.03, 1.86, -1.12, silverAluMat);
  addBox(group, 0.08, 2.44, 0.06, -0.03, 1.86, 0.62, silverAluMat);
  addBox(group, 0.08, 0.06, 1.8, -0.03, 3.06, -0.25, silverAluMat);
  addBox(group, 0.04, 2.28, 1.68, -0.02, 1.82, -0.25, glassPaneMat, false, false);
  // Center vertical door seam + horizontal aluminum push-bars
  addBox(group, 0.07, 2.28, 0.05, -0.02, 1.82, -0.25, silverAluMat);
  addBox(group, 0.08, 0.06, 1.56, -0.06, 1.62, -0.25, silverAluMat);
  // Door promo decal on left door leaf
  const doorSticker = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.02, 0.56, 0.36)),
    doorPosterMat
  );
  doorSticker.position.set(-0.06, 2.15, -0.68);
  group.add(doorSticker);

  // Right bay showcase windows (z = +2.27 .. +6.78) + mullions + horizontal red stripe
  addBox(group, 0.04, 2.38, 4.52, -0.04, 1.86, 4.525, glassPaneMat, false, false);
  for (const mz of [3.75, 5.25]) {
    addBox(group, 0.06, 2.4, 0.05, -0.04, 1.86, mz, silverAluMat);
  }
  addBox(group, 0.06, 0.12, 4.52, -0.055, 1.56, 4.525, alfamartRedMat);

  // Upper horizontal aluminum storefront transom header
  addBox(group, 0.08, 0.08, 13.7, -0.03, 3.05, 0, silverAluMat);

  // =========================================================================
  // 5. ALFAMART RED/YELLOW/WHITE FASCIA CANOPY, UNIKOMMART SIGN & PROMO BANNER
  // =========================================================================
  // Cantilevered canopy structure (localX = -1.38 .. +0.2)
  addBox(group, 1.58, 0.4, 14.6, -0.59, 3.56, 0, alfamartRedMat, true, true);
  addBox(group, 1.6, 0.045, 14.62, -0.6, 3.34, 0, alfamartYellowMat, false, false);
  addBox(group, 1.56, 0.24, 14.58, -0.58, 3.2, 0, fasciaCreamMat, true, true);
  // Canopy soffit + 3 recessed warm-white downlight panels
  addBox(group, 1.48, 0.04, 14.5, -0.6, 3.07, 0, soffitWhiteMat, false, false);
  for (const lz of [-4.6, -0.25, 4.5]) {
    addBox(group, 0.24, 0.03, 0.62, -0.68, 3.045, lz, ledStripMat, false, false);
  }

  // Prominent protruding "Unikommart" acrylic lightbox signboard (centered above entrance/apron)
  addBox(group, 0.22, 1.02, 2.95, -1.48, 3.44, -0.25, signHousingMat, true, false);
  const logoFront = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(2.86, 0.94)),
    logoFaceMat
  );
  logoFront.position.set(-1.605, 3.44, -0.25);
  logoFront.rotation.y = -Math.PI / 2;
  group.add(logoFront);

  // Suspended twin hanging promo banner ("SEMUA BISA DI ALFAMART") over left bay
  addBox(group, 0.05, 0.96, 2.68, -1.16, 2.48, -4.25, soffitWhiteMat, true, false);
  const bannerFace = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(2.6, 0.9)),
    promoBannerMat
  );
  bannerFace.position.set(-1.195, 2.48, -4.25);
  bannerFace.rotation.y = -Math.PI / 2;
  group.add(bannerFace);
  for (const rz of [-5.2, -3.3]) {
    const brace = addBox(group, 0.03, 0.72, 0.03, -0.82, 2.72, rz, silverAluMat);
    brace.rotation.z = -0.68;
  }

  // =========================================================================
  // 6. WEATHERED TERRACOTTA HIPPED ROOF ("ATAP LIMASAN") + GABLE + AC UNIT
  // =========================================================================
  // Triangular/sloped upper wall infill above ceiling soffit supporting the hipped roof
  addBox(group, 9.2, 0.85, 13.8, 4.6, 4.18, 0, whiteWallMat, true, true);
  // Outdoor AC condenser unit mounted high on right/South upper facade (photo detail!)
  addBox(group, 0.3, 0.54, 0.78, 0.25, 4.05, 5.1, acUnitMat, true, false);
  const acFan = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.19, 0.19, 0.04, 12)),
    darkMetalMat
  );
  acFan.rotation.z = Math.PI / 2;
  acFan.position.set(0.08, 4.05, 4.94);
  group.add(acFan);

  // Main weathered terracotta hipped roof (atap limasan): y = 3.78 .. 6.35
  // 4-sided pyramid cone rotated 45 deg and scaled to cover store + canopy overhang cleanly (maxZ <= 3.45 world)
  const hipRoof = new THREE.Mesh(
    trackGeo(new THREE.ConeGeometry(1.0, 2.55, 4)),
    roofMat
  );
  hipRoof.rotation.y = Math.PI / 4;
  hipRoof.scale.set(11.2 / Math.SQRT2, 1.0, 15.4 / Math.SQRT2);
  hipRoof.position.set(4.25, 3.78 + 1.275, 0);
  hipRoof.castShadow = true;
  hipRoof.receiveShadow = true;
  group.add(hipRoof);

  // Horizontal terracotta ridge cap ("bubungan genteng") along Z crown
  const ridgeCap = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.38, 0.24, 5.8)),
    darkRoofRidgeMat
  );
  ridgeCap.position.set(4.25, 6.26, 0);
  ridgeCap.castShadow = true;
  group.add(ridgeCap);

  // Left/North adjacent lean-to tiled side roof awning extending slightly left of Unikommart fascia
  const leftAnnexRoof = addBox(group, 7.6, 0.14, 2.4, 3.2, 4.05, -6.2, roofMat, true, true);
  leftAnnexRoof.rotation.z = 0.22;

  // =========================================================================
  // 7. TWO PARKED BLACK MATIC SCOOTERS + BLACK SUV SLOT + STAFF + TRASH BIN
  // =========================================================================
  const buildBlackScooter = (sx: number, sz: number, rotY: number) => {
    const sGroup = new THREE.Group();
    sGroup.position.set(sx, 0.035, sz);
    sGroup.rotation.y = rotY;

    // Front & rear tires
    for (const tz of [-0.52, 0.56]) {
      const wheel = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.21, 0.21, 0.11, 12)),
        rubberTireMat
      );
      wheel.rotation.z = Math.PI / 2;
      wheel.position.set(0, 0.21, tz);
      wheel.castShadow = true;
      sGroup.add(wheel);
    }
    // Main matic lower floorboard, rear body cowl, front shield & dark saddle
    addBox(sGroup, 0.34, 0.14, 0.64, 0, 0.32, 0.04, scooterBlackMat, true);
    addBox(sGroup, 0.42, 0.34, 0.68, 0, 0.58, -0.34, scooterBlackMat, true);
    addBox(sGroup, 0.36, 0.13, 0.66, 0, 0.79, -0.3, darkMetalMat, true);
    addBox(sGroup, 0.36, 0.56, 0.28, 0, 0.64, 0.38, scooterBlackMat, true);
    // Handlebars, mirrors & rear license plate
    addBox(sGroup, 0.58, 0.06, 0.12, 0, 0.96, 0.36, darkMetalMat);
    addBox(sGroup, 0.18, 0.11, 0.02, 0, 0.42, -0.7, silverAluMat);
    group.add(sGroup);
  };
  buildBlackScooter(-2.4, -4.1, Math.PI / 2 - 0.06);
  buildBlackScooter(-2.4, -1.8, Math.PI / 2 + 0.05);

  // Black SUV (Fortuner style) parked nose-in on right edge of apron — upgraded via curbsideCarManager!
  const suvRoot = new THREE.Group();
  suvRoot.name = 'UnikommartParkedSuv';
  suvRoot.position.set(-3.2, 0.035, 5.75);
  suvRoot.rotation.y = Math.PI / 2;

  const suvFallback = new THREE.Group();
  const suvBodyMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.28, metalness: 0.42 })
  );
  addBox(suvFallback, 1.88, 0.72, 4.45, 0, 0.64, 0, suvBodyMat, true, true);
  addBox(suvFallback, 1.66, 0.62, 2.55, 0, 1.3, -0.35, suvBodyMat, true, true);
  addBox(suvFallback, 1.7, 0.46, 2.3, 0, 1.3, -0.35, glassPaneMat, false, false);
  // Taillights & silver plate facing street (-Z local)
  addBox(suvFallback, 0.34, 0.15, 0.05, -0.68, 0.84, -2.23, alfamartRedMat);
  addBox(suvFallback, 0.34, 0.15, 0.05, 0.68, 0.84, -2.23, alfamartRedMat);
  addBox(suvFallback, 0.44, 0.14, 0.04, 0, 0.68, -2.23, silverAluMat);
  for (const wx of [-0.88, 0.88]) {
    for (const wz of [-1.42, 1.42]) {
      const tire = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.36, 0.36, 0.24, 14)),
        rubberTireMat
      );
      tire.rotation.z = Math.PI / 2;
      tire.position.set(wx, 0.36, wz);
      suvFallback.add(tire);
    }
  }
  suvRoot.add(suvFallback);
  group.add(suvRoot);

  // Red-shirt Alfamart/Unikommart staff bending beside black trash bag/bin on right apron corner (photo detail!)
  const staffGroup = new THREE.Group();
  staffGroup.name = 'UnikommartStaffProp';
  staffGroup.position.set(-1.38, 0.035, 5.25);
  addBox(staffGroup, 0.38, 0.68, 0.26, 0, 0.34, 0, darkMetalMat, true);
  const torso = addBox(staffGroup, 0.44, 0.56, 0.28, -0.1, 0.88, -0.05, alfamartRedMat, true);
  torso.rotation.z = 0.28;
  const head = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.13, 10, 10)), skinMat);
  head.position.set(-0.24, 1.24, -0.05);
  staffGroup.add(head);
  // Black plastic trash bin + tied black trash bag beside staff
  const binCyl = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.24, 0.2, 0.58, 12)),
    blackPlasticMat
  );
  binCyl.position.set(-0.56, 0.3, -0.18);
  const trashBag = new THREE.Mesh(trackGeo(new THREE.DodecahedronGeometry(0.22, 1)), blackPlasticMat);
  trashBag.position.set(-0.58, 0.58, 0.15);
  trashBag.scale.set(1.1, 0.85, 1.0);
  staffGroup.add(binCyl, trashBag);
  group.add(staffGroup);

  // =========================================================================
  // 8. BUNDLED BANDUNG UTILITY POLES (NORTH CORNER) & STAGHORN FERN ON TREE
  // =========================================================================
  const polesGroup = new THREE.Group();
  polesGroup.name = 'UnikommartBundledUtilityPoles';
  const poleSpecs: Array<{ x: number; z: number; r: number; h: number; mat: THREE.Material }> = [
    { x: -7.15, z: -6.55, r: 0.085, h: 7.7, mat: poleRustMat },
    { x: -7.32, z: -6.32, r: 0.072, h: 7.5, mat: poleDarkSteelMat },
    { x: -7.08, z: -6.82, r: 0.068, h: 7.3, mat: woodPoleMat },
    { x: -7.42, z: -6.68, r: 0.075, h: 7.6, mat: poleRustMat },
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
  // Telecom junction box + street-name metal bracket on front pole
  addBox(polesGroup, 0.24, 0.38, 0.22, -7.28, 3.85, -6.5, silverAluMat);
  addBox(polesGroup, 0.18, 0.44, 0.26, -7.15, 4.9, -6.62, poleDarkSteelMat);
  // Sagging overhead black cables fanning cleanly from bundled poles across utility plane
  for (const targetZ of [2.5, 6.4]) {
    const curve = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(-7.22, 6.85, -6.52),
      new THREE.Vector3(-7.3, 5.95, (-6.52 + targetZ) * 0.5),
      new THREE.Vector3(-7.35, 6.75, targetZ)
    );
    const wire = new THREE.Mesh(
      trackGeo(new THREE.TubeGeometry(curve, 8, 0.016, 4, false)),
      cableBlackMat
    );
    polesGroup.add(wire);
  }
  group.add(polesGroup);

  // Iconic Staghorn Fern ("Simbar Menjangan") growing on East sidewalk tree trunk at world (-30.25, y+2.15, +1.8)
  const fernGroup = new THREE.Group();
  fernGroup.name = 'UnikommartStaghornFern';
  fernGroup.position.set(-7.52, 2.15, 6.1);
  // Brown papery basal shield hugging trunk
  const shield = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.28, 8, 7)), fernShieldMat);
  shield.scale.set(0.45, 1.1, 0.95);
  fernGroup.add(shield);
  // Hanging forked green antler fronds
  for (let i = 0; i < 6; i += 1) {
    const angZ = -0.35 + (i % 3) * 0.35;
    const frond = addBox(fernGroup, 0.04, 0.72, 0.16, -0.14 - (i % 2) * 0.08, -0.25, -0.24 + i * 0.095, fernLeafMat);
    frond.rotation.x = angZ * 0.65;
    frond.rotation.z = 0.28;
  }
  group.add(fernGroup);

  // Extra red Bandung maroon accent stripe along lower wall return on corner edge
  addBox(group, 0.08, 0.18, 0.44, -0.02, 0.72, -7.0, maroonPaintMat);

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
    dispose,
  };
}
