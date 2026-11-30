import * as THREE from 'three';

function createSeededRng(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function makeCanvas(
  width: number,
  height: number
): { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D | null } {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  let ctx: CanvasRenderingContext2D | null = null;
  try {
    ctx = canvas.getContext('2d');
  } catch {
    ctx = null;
  }
  return { canvas, ctx };
}

function toTexture(
  canvas: HTMLCanvasElement,
  repeatX = 1,
  repeatY = 1,
  srgb = true,
  clamp = false
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = clamp ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping;
  tex.wrapT = clamp ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping;
  if (!clamp) {
    tex.repeat.set(repeatX, repeatY);
  }
  if (srgb) {
    tex.colorSpace = THREE.SRGBColorSpace;
  }
  tex.needsUpdate = true;
  return tex;
}

function drawBlotches(
  ctx: CanvasRenderingContext2D,
  rng: () => number,
  w: number,
  h: number,
  count: number,
  colorRgb: string,
  minR: number,
  maxR: number,
  minAlpha: number,
  maxAlpha: number
): void {
  for (let i = 0; i < count; i++) {
    const cx = rng() * w;
    const cy = rng() * h;
    const r = minR + rng() * (maxR - minR);
    const a = minAlpha + rng() * (maxAlpha - minAlpha);
    const grad = ctx.createRadialGradient(cx, cy, r * 0.1, cx, cy, r);
    grad.addColorStop(0, `rgba(${colorRgb}, ${a.toFixed(3)})`);
    grad.addColorStop(0.65, `rgba(${colorRgb}, ${(a * 0.45).toFixed(3)})`);
    grad.addColorStop(1, `rgba(${colorRgb}, 0)`);
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawSpeckles(
  ctx: CanvasRenderingContext2D,
  rng: () => number,
  w: number,
  h: number,
  count: number,
  fillStyle: string,
  maxSize = 3
): void {
  ctx.fillStyle = fillStyle;
  for (let i = 0; i < count; i++) {
    const x = rng() * w;
    const y = rng() * h;
    const s = 1 + rng() * (maxSize - 1);
    ctx.fillRect(x, y, s, s);
  }
}

export interface BetuahWeatheringTexturePack {
  l2CeilingMap: THREE.CanvasTexture | null;
  l2CeilingBump: THREE.CanvasTexture | null;
  l2CeilingRoughness: THREE.CanvasTexture | null;
  triColorWallMap: THREE.CanvasTexture | null;
  triColorWallBump: THREE.CanvasTexture | null;
  l2TerracottaMap: THREE.CanvasTexture | null;
  l2TerracottaRoughness: THREE.CanvasTexture | null;
  l2TerracottaBump: THREE.CanvasTexture | null;
  l1FloorMap: THREE.CanvasTexture | null;
  l1FloorRoughness: THREE.CanvasTexture | null;
  creamWallMap: THREE.CanvasTexture | null;
  creamWallBump: THREE.CanvasTexture | null;
  greenParapetMap: THREE.CanvasTexture | null;
  bambooBlindMap: THREE.CanvasTexture | null;
  balconyWireMeshMap: THREE.CanvasTexture | null;
  polycarbonateAwningMap: THREE.CanvasTexture | null;
  yellowTableMap: THREE.CanvasTexture | null;
  weatheredWoodMap: THREE.CanvasTexture | null;
  navyWallMap: THREE.CanvasTexture | null;
  wetTileMap: THREE.CanvasTexture | null;
  peelingCounterMap: THREE.CanvasTexture | null;
  fridgeStickersMap: THREE.CanvasTexture | null;
  weatheredServiceDoorMap: THREE.CanvasTexture | null;
  weatheredPosterMap: THREE.CanvasTexture | null;
  wallCalendarMap: THREE.CanvasTexture | null;
  weatheredStairTreadMap: THREE.CanvasTexture | null;
  weatheredSidewalkMap: THREE.CanvasTexture | null;
  grimeDecalMap: THREE.CanvasTexture | null;
  dispose: () => void;
}

export function createBetuahWeatheringTextures(): BetuahWeatheringTexturePack {
  const disposable: THREE.Texture[] = [];
  const track = <T extends THREE.Texture | null>(tex: T): T => {
    if (tex) disposable.push(tex);
    return tex;
  };

  // 1. L2 Gypsum Ceiling: rainwater damp stains, taped seams, blister rings, hairline cracks, flaked paint spots
  const ceilAlbedo = makeCanvas(512, 512);
  const ceilBump = makeCanvas(512, 512);
  const ceilRough = makeCanvas(512, 512);
  let l2CeilingMap: THREE.CanvasTexture | null = null;
  let l2CeilingBump: THREE.CanvasTexture | null = null;
  let l2CeilingRoughness: THREE.CanvasTexture | null = null;

  if (ceilAlbedo.ctx && ceilBump.ctx && ceilRough.ctx) {
    const rng = createSeededRng(104729);
    const ctx = ceilAlbedo.ctx;
    const bctx = ceilBump.ctx;
    const rctx = ceilRough.ctx;

    ctx.fillStyle = '#e7e1d5';
    ctx.fillRect(0, 0, 512, 512);
    bctx.fillStyle = '#808080';
    bctx.fillRect(0, 0, 512, 512);
    rctx.fillStyle = '#e2e2e2';
    rctx.fillRect(0, 0, 512, 512);

    // Subtle per-panel tone difference (2x2 gypsum boards)
    const panelShades = ['#eae4d8', '#e3dcd0', '#e5dfd3', '#e0d8ca'];
    for (let py = 0; py < 2; py++) {
      for (let px = 0; px < 2; px++) {
        ctx.fillStyle = panelShades[py * 2 + px];
        ctx.fillRect(px * 256 + 2, py * 256 + 2, 252, 252);
      }
    }

    // Large mottled brownish-grey rainwater damp stains (Photo 5)
    drawBlotches(ctx, rng, 512, 512, 18, '138, 118, 92', 36, 118, 0.08, 0.24);
    drawBlotches(ctx, rng, 512, 512, 10, '112, 96, 74', 22, 68, 0.06, 0.16);
    drawBlotches(rctx, rng, 512, 512, 16, '158, 158, 158', 32, 96, 0.18, 0.42);

    // Rectangular damp seepage rings matching gypsum joists
    for (let i = 0; i < 6; i++) {
      const rx = 24 + rng() * 320;
      const ry = 24 + rng() * 340;
      const rw = 65 + rng() * 110;
      const rh = 38 + rng() * 72;
      ctx.fillStyle = 'rgba(130, 115, 92, 0.12)';
      ctx.fillRect(rx, ry, rw, rh);
      ctx.strokeStyle = 'rgba(105, 86, 62, 0.16)';
      ctx.lineWidth = 3;
      ctx.strokeRect(rx, ry, rw, rh);
    }

    // Uneven taped gypsum seams & putty ridge bands
    for (const pos of [0, 256]) {
      ctx.fillStyle = 'rgba(218, 210, 196, 0.65)';
      ctx.fillRect(pos - 6, 0, 12, 512);
      ctx.fillRect(0, pos - 6, 512, 12);
      ctx.strokeStyle = 'rgba(92, 82, 68, 0.36)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(pos, 0);
      ctx.lineTo(pos, 512);
      ctx.moveTo(0, pos);
      ctx.lineTo(512, pos);
      ctx.stroke();

      bctx.fillStyle = '#9a9a9a';
      bctx.fillRect(pos - 5, 0, 10, 512);
      bctx.fillRect(0, pos - 5, 512, 10);
      bctx.strokeStyle = '#383838';
      bctx.lineWidth = 2;
      bctx.beginPath();
      bctx.moveTo(pos, 0);
      bctx.lineTo(pos, 512);
      bctx.moveTo(0, pos);
      bctx.lineTo(512, pos);
      bctx.stroke();
    }

    // Blistered damp plaster bubbles & small dark peeling spots (Photo 3)
    for (let i = 0; i < 16; i++) {
      const bx = 20 + rng() * 472;
      const by = 20 + rng() * 472;
      const br = 4 + rng() * 14;
      ctx.fillStyle = 'rgba(96, 86, 72, 0.28)';
      ctx.beginPath();
      ctx.arc(bx, by, br * 0.65, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(250, 246, 238, 0.55)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(bx - 1, by - 1, br, 0, Math.PI * 2);
      ctx.stroke();

      bctx.fillStyle = '#c4c4c4';
      bctx.beginPath();
      bctx.arc(bx, by, br, 0, Math.PI * 2);
      bctx.fill();
      bctx.fillStyle = '#404040';
      bctx.beginPath();
      bctx.arc(bx + 1, by + 1, br * 0.55, 0, Math.PI * 2);
      bctx.fill();
    }

    // Hairline dark plaster cracks
    ctx.strokeStyle = 'rgba(62, 54, 46, 0.42)';
    bctx.strokeStyle = '#242424';
    for (let c = 0; c < 7; c++) {
      let cx = rng() * 512;
      let cy = rng() * 512;
      ctx.lineWidth = 1 + rng() * 1.1;
      bctx.lineWidth = 2;
      ctx.beginPath();
      bctx.beginPath();
      ctx.moveTo(cx, cy);
      bctx.moveTo(cx, cy);
      for (let s = 0; s < 6; s++) {
        cx += (rng() - 0.5) * 44;
        cy += (rng() - 0.5) * 44;
        ctx.lineTo(cx, cy);
        bctx.lineTo(cx, cy);
      }
      ctx.stroke();
      bctx.stroke();
    }

    drawSpeckles(ctx, rng, 512, 512, 900, 'rgba(90, 78, 64, 0.06)', 2);
    drawSpeckles(bctx, rng, 512, 512, 1200, 'rgba(255, 255, 255, 0.08)', 2);

    l2CeilingMap = track(toTexture(ceilAlbedo.canvas, 2, 2, true));
    l2CeilingBump = track(toTexture(ceilBump.canvas, 2, 2, false));
    l2CeilingRoughness = track(toTexture(ceilRough.canvas, 2, 2, false));
  }

  // 2. Tri-Color Wall (Red 52% / Yellow 10% / Green 38%): clean crisp solid paint with ultra-subtle matte plaster bump
  const triAlbedo = makeCanvas(512, 512);
  const triBump = makeCanvas(512, 512);
  let triColorWallMap: THREE.CanvasTexture | null = null;
  let triColorWallBump: THREE.CanvasTexture | null = null;

  if (triAlbedo.ctx && triBump.ctx) {
    const rng = createSeededRng(203917);
    const ctx = triAlbedo.ctx;
    const bctx = triBump.ctx;

    // Clean, straight, uniform tri-color paint bands matching Betuah
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(0, 0, 512, 266);
    ctx.fillStyle = '#facc15';
    ctx.fillRect(0, 266, 512, 51);
    ctx.fillStyle = '#16a34a';
    ctx.fillRect(0, 317, 512, 195);

    // Subtle fine matte plaster micro-grain bump only (no blotches or messy marks)
    bctx.fillStyle = '#808080';
    bctx.fillRect(0, 0, 512, 512);
    drawSpeckles(bctx, rng, 512, 512, 1200, 'rgba(255,255,255,0.04)', 2);
    drawSpeckles(bctx, rng, 512, 512, 1200, 'rgba(0,0,0,0.04)', 2);

    triColorWallMap = track(toTexture(triAlbedo.canvas, 1, 1, true));
    triColorWallBump = track(toTexture(triBump.canvas, 1, 1, false));
  }

  // 3. L2 Terracotta Ceramic Floor Tiles (4x4 grid, tonal variation, dirty dark grout, foot scuffs)
  const terraAlbedo = makeCanvas(512, 512);
  const terraRough = makeCanvas(512, 512);
  const terraBump = makeCanvas(512, 512);
  let l2TerracottaMap: THREE.CanvasTexture | null = null;
  let l2TerracottaRoughness: THREE.CanvasTexture | null = null;
  let l2TerracottaBump: THREE.CanvasTexture | null = null;

  if (terraAlbedo.ctx && terraRough.ctx && terraBump.ctx) {
    const rng = createSeededRng(309123);
    const ctx = terraAlbedo.ctx;
    const rctx = terraRough.ctx;
    const bctx = terraBump.ctx;

    ctx.fillStyle = '#472519';
    ctx.fillRect(0, 0, 512, 512);
    rctx.fillStyle = '#e8e8e8';
    rctx.fillRect(0, 0, 512, 512);
    bctx.fillStyle = '#383838';
    bctx.fillRect(0, 0, 512, 512);

    const tileSize = 128;
    for (let ty = 0; ty < 4; ty++) {
      for (let tx = 0; tx < 4; tx++) {
        const delta = Math.round((rng() - 0.5) * 18);
        const r = Math.max(96, Math.min(168, 142 + delta));
        const g = Math.max(52, Math.min(98, 76 + Math.round(delta * 0.6)));
        const b = Math.max(36, Math.min(72, 52 + Math.round(delta * 0.45)));
        const ox = tx * tileSize;
        const oy = ty * tileSize;
        ctx.fillStyle = `rgb(${r}, ${g}, ${b})`;
        ctx.fillRect(ox + 3, oy + 3, tileSize - 6, tileSize - 6);

        // Glossy tile face in roughness map (darker = glossier), raised in bump map
        const roughShade = 128 + Math.round((rng() - 0.5) * 28);
        rctx.fillStyle = `rgb(${roughShade}, ${roughShade}, ${roughShade})`;
        rctx.fillRect(ox + 3, oy + 3, tileSize - 6, tileSize - 6);

        bctx.fillStyle = '#a8a8a8';
        bctx.fillRect(ox + 3, oy + 3, tileSize - 6, tileSize - 6);

        // Subtle dusty worn corner & scuff marks inside tile
        ctx.fillStyle = 'rgba(28, 16, 10, 0.14)';
        ctx.fillRect(ox + 3, oy + 3, tileSize - 6, 4);
        ctx.fillRect(ox + 3, oy + 3, 4, tileSize - 6);
        if (rng() > 0.55) {
          // Small chipped tile corner fleck
          ctx.fillStyle = '#6f5c4e';
          ctx.fillRect(ox + 3, oy + tileSize - 9, 6, 6);
        }
      }
    }

    drawBlotches(ctx, rng, 512, 512, 26, '44, 24, 14', 18, 66, 0.05, 0.14);
    drawBlotches(ctx, rng, 512, 512, 16, '196, 160, 134', 16, 52, 0.04, 0.1);
    drawBlotches(rctx, rng, 512, 512, 22, '210, 210, 210', 18, 62, 0.12, 0.3);
    drawSpeckles(ctx, rng, 512, 512, 1200, 'rgba(30, 16, 10, 0.08)', 2);

    l2TerracottaMap = track(toTexture(terraAlbedo.canvas, 5, 6, true));
    l2TerracottaRoughness = track(toTexture(terraRough.canvas, 5, 6, false));
    l2TerracottaBump = track(toTexture(terraBump.canvas, 5, 6, false));
  }

  // 4. L1 Aged Warm Cream Floor Tiles
  const l1Albedo = makeCanvas(512, 512);
  const l1Rough = makeCanvas(512, 512);
  let l1FloorMap: THREE.CanvasTexture | null = null;
  let l1FloorRoughness: THREE.CanvasTexture | null = null;

  if (l1Albedo.ctx && l1Rough.ctx) {
    const rng = createSeededRng(411223);
    const ctx = l1Albedo.ctx;
    const rctx = l1Rough.ctx;
    ctx.fillStyle = '#8f816d';
    ctx.fillRect(0, 0, 512, 512);
    rctx.fillStyle = '#e5e5e5';
    rctx.fillRect(0, 0, 512, 512);

    const tileSize = 128;
    for (let ty = 0; ty < 4; ty++) {
      for (let tx = 0; tx < 4; tx++) {
        const d = Math.round((rng() - 0.5) * 14);
        ctx.fillStyle = `rgb(${230 + d}, ${220 + d}, ${202 + d})`;
        ctx.fillRect(tx * tileSize + 3, ty * tileSize + 3, tileSize - 6, tileSize - 6);
        const rs = 148 + Math.round((rng() - 0.5) * 26);
        rctx.fillStyle = `rgb(${rs}, ${rs}, ${rs})`;
        rctx.fillRect(tx * tileSize + 3, ty * tileSize + 3, tileSize - 6, tileSize - 6);
      }
    }
    drawBlotches(ctx, rng, 512, 512, 24, '106, 92, 74', 20, 68, 0.04, 0.12);
    drawSpeckles(ctx, rng, 512, 512, 900, 'rgba(65, 55, 42, 0.06)', 2);

    l1FloorMap = track(toTexture(l1Albedo.canvas, 6, 7, true));
    l1FloorRoughness = track(toTexture(l1Rough.canvas, 6, 7, false));
  }

  // 5. Clean Uniform Warm Cream Plaster Walls (WC exterior, door casings, soffits)
  const creamAlbedo = makeCanvas(512, 512);
  const creamBump = makeCanvas(512, 512);
  let creamWallMap: THREE.CanvasTexture | null = null;
  let creamWallBump: THREE.CanvasTexture | null = null;

  if (creamAlbedo.ctx && creamBump.ctx) {
    const rng = createSeededRng(501887);
    const ctx = creamAlbedo.ctx;
    const bctx = creamBump.ctx;
    ctx.fillStyle = '#f2eadb';
    ctx.fillRect(0, 0, 512, 512);

    bctx.fillStyle = '#808080';
    bctx.fillRect(0, 0, 512, 512);
    drawSpeckles(bctx, rng, 512, 512, 1200, 'rgba(255,255,255,0.04)', 2);
    drawSpeckles(bctx, rng, 512, 512, 1200, 'rgba(0,0,0,0.04)', 2);

    creamWallMap = track(toTexture(creamAlbedo.canvas, 2, 1, true));
    creamWallBump = track(toTexture(creamBump.canvas, 2, 1, false));
  }

  // 6. Clean Crisp Green Balcony Parapet matching tri-color green band
  const parapetC = makeCanvas(256, 256);
  let greenParapetMap: THREE.CanvasTexture | null = null;
  if (parapetC.ctx) {
    const ctx = parapetC.ctx;
    ctx.fillStyle = '#16a34a';
    ctx.fillRect(0, 0, 256, 256);
    greenParapetMap = track(toTexture(parapetC.canvas, 4, 1, true));
  }

  // 7. Weathered Frayed Bamboo Krey Blinds (rain-darkened top, sun-bleached lower slats, gaps, frayed twine)
  const bambooC = makeCanvas(256, 512);
  let bambooBlindMap: THREE.CanvasTexture | null = null;
  if (bambooC.ctx) {
    const rng = createSeededRng(718921);
    const ctx = bambooC.ctx;
    ctx.clearRect(0, 0, 256, 512);

    for (let y = 0; y < 512; y += 6) {
      const topRainFactor = Math.max(0, 1 - y / 195);
      const baseR = Math.round(162 - topRainFactor * 52 + (rng() - 0.5) * 26);
      const baseG = Math.round(112 - topRainFactor * 38 + (rng() - 0.5) * 20);
      const baseB = Math.round(62 - topRainFactor * 26 + (rng() - 0.5) * 14);
      const slatH = 3.5 + rng() * 1.4;
      ctx.fillStyle = `rgb(${baseR}, ${baseG}, ${baseB})`;
      ctx.fillRect(0, y, 256, slatH);

      // Occasional sun-bleached or split bamboo variation along a slat
      if (rng() > 0.65) {
        const sx = rng() * 180;
        const sw = 24 + rng() * 75;
        ctx.fillStyle =
          rng() > 0.5 ? 'rgba(220, 180, 128, 0.24)' : 'rgba(54, 32, 16, 0.34)';
        ctx.fillRect(sx, y, sw, slatH);
      }
      // Subtle translucent gap between slats
      ctx.fillStyle = 'rgba(26, 16, 8, 0.26)';
      ctx.fillRect(0, y + slatH, 256, 6 - slatH);
    }

    // Frayed dark twine vertical bindings + knots
    for (const bx of [28, 86, 148, 212]) {
      ctx.strokeStyle = '#332010';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(bx, 0);
      for (let y = 16; y <= 512; y += 16) {
        ctx.lineTo(bx + (rng() - 0.5) * 2.4, y);
      }
      ctx.stroke();
      ctx.fillStyle = '#24150a';
      for (let y = 12; y < 512; y += 24) {
        ctx.fillRect(bx - 3, y, 6, 3);
      }
    }

    // Uneven frayed lower edge
    ctx.globalCompositeOperation = 'destination-out';
    for (let x = 0; x < 256; x += 8) {
      const cutH = rng() * 12;
      ctx.fillRect(x, 512 - cutH, 8, cutH);
    }
    ctx.globalCompositeOperation = 'source-over';

    bambooBlindMap = track(toTexture(bambooC.canvas, 1, 1, true, true));
  }

  // 8. Balcony Diamond Expanded Wire Mesh (kawat ram)
  const wireC = makeCanvas(128, 128);
  let balconyWireMeshMap: THREE.CanvasTexture | null = null;
  if (wireC.ctx) {
    const rng = createSeededRng(821009);
    const ctx = wireC.ctx;
    ctx.clearRect(0, 0, 128, 128);
    ctx.lineWidth = 4;
    const step = 32;
    for (let o = -128; o <= 256; o += step) {
      ctx.strokeStyle = rng() > 0.3 ? 'rgba(34, 38, 44, 0.88)' : 'rgba(72, 52, 38, 0.85)';
      ctx.beginPath();
      ctx.moveTo(o, 0);
      ctx.lineTo(o + 128, 128);
      ctx.stroke();

      ctx.strokeStyle = rng() > 0.3 ? 'rgba(30, 34, 40, 0.88)' : 'rgba(66, 48, 34, 0.82)';
      ctx.beginPath();
      ctx.moveTo(o, 128);
      ctx.lineTo(o + 128, 0);
      ctx.stroke();
    }
    balconyWireMeshMap = track(toTexture(wireC.canvas, 16, 2, true));
  }

  // 9. Sunlit Translucent Polycarbonate Canopy Sheet (bright sky-lit milky blue with subtle ribs)
  const polyC = makeCanvas(256, 256);
  let polycarbonateAwningMap: THREE.CanvasTexture | null = null;
  if (polyC.ctx) {
    const rng = createSeededRng(903412);
    const ctx = polyC.ctx;
    ctx.fillStyle = '#d8e7f5';
    ctx.fillRect(0, 0, 256, 256);
    for (let x = 0; x < 256; x += 8) {
      ctx.fillStyle = x % 16 === 0 ? 'rgba(115, 138, 165, 0.22)' : 'rgba(255, 255, 255, 0.42)';
      ctx.fillRect(x, 0, 3, 256);
    }
    drawBlotches(ctx, rng, 256, 256, 12, '170, 165, 152', 14, 44, 0.04, 0.09);
    polycarbonateAwningMap = track(toTexture(polyC.canvas, 6, 1, true));
  }

  // 10. Clean Plain Yellow Warung Tabletop (no printed logos or text)
  const tableC = makeCanvas(512, 256);
  let yellowTableMap: THREE.CanvasTexture | null = null;
  if (tableC.ctx) {
    const rng = createSeededRng(101234);
    const ctx = tableC.ctx;
    ctx.fillStyle = '#f2c21a';
    ctx.fillRect(0, 0, 512, 256);

    // Subtle laminate tonal variation & fine hairline scratches (zero text/logos)
    drawBlotches(ctx, rng, 512, 256, 12, '212, 160, 12', 18, 52, 0.04, 0.1);
    ctx.strokeStyle = 'rgba(255, 248, 210, 0.24)';
    ctx.lineWidth = 1;
    for (let i = 0; i < 28; i++) {
      const sx = rng() * 512;
      const sy = rng() * 256;
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(sx + (rng() - 0.5) * 32, sy + (rng() - 0.5) * 20);
      ctx.stroke();
    }

    yellowTableMap = track(toTexture(tableC.canvas, 1, 1, true, true));
  }

  // 11. Weathered Warung Wood Grain
  const woodC = makeCanvas(256, 256);
  let weatheredWoodMap: THREE.CanvasTexture | null = null;
  if (woodC.ctx) {
    const rng = createSeededRng(112345);
    const ctx = woodC.ctx;
    ctx.fillStyle = '#754120';
    ctx.fillRect(0, 0, 256, 256);
    for (let y = 0; y < 256; y += 3) {
      const a = 0.05 + rng() * 0.1;
      ctx.fillStyle = rng() > 0.4 ? `rgba(38, 18, 8, ${a.toFixed(3)})` : `rgba(148, 96, 52, ${a.toFixed(3)})`;
      ctx.fillRect(0, y, 256, 2);
    }
    drawBlotches(ctx, rng, 256, 256, 14, '34, 18, 10', 14, 46, 0.08, 0.2);
    // Scuffed foot-kick wear near lower edge
    const kick = ctx.createLinearGradient(0, 198, 0, 256);
    kick.addColorStop(0, 'rgba(180, 152, 120, 0)');
    kick.addColorStop(1, 'rgba(165, 138, 106, 0.24)');
    ctx.fillStyle = kick;
    ctx.fillRect(0, 198, 256, 58);
    weatheredWoodMap = track(toTexture(woodC.canvas, 1, 1, true));
  }

  // 12. Clean Uniform Dishwash Navy Wall & Wet Ceramic Tiles
  const navyC = makeCanvas(256, 256);
  let navyWallMap: THREE.CanvasTexture | null = null;
  if (navyC.ctx) {
    const ctx = navyC.ctx;
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(0, 0, 256, 256);
    navyWallMap = track(toTexture(navyC.canvas, 2, 1, true));
  }

  const wetC = makeCanvas(256, 256);
  let wetTileMap: THREE.CanvasTexture | null = null;
  if (wetC.ctx) {
    const rng = createSeededRng(136789);
    const ctx = wetC.ctx;
    ctx.fillStyle = '#8b97a0';
    ctx.fillRect(0, 0, 256, 256);
    const step = 64;
    for (let ty = 0; ty < 4; ty++) {
      for (let tx = 0; tx < 4; tx++) {
        const d = Math.round((rng() - 0.5) * 12);
        ctx.fillStyle = `rgb(${228 + d}, ${236 + d}, ${238 + d})`;
        ctx.fillRect(tx * step + 2, ty * step + 2, step - 4, step - 4);
      }
    }
    drawBlotches(ctx, rng, 256, 256, 18, '118, 114, 96', 12, 42, 0.06, 0.16);
    wetTileMap = track(toTexture(wetC.canvas, 4, 4, true));
  }

  // 13. Realistic Weathered Laminated Wood Dishwash Front Counter (Crop 3, subtle wear without cartoon spots)
  const peelC = makeCanvas(256, 256);
  let peelingCounterMap: THREE.CanvasTexture | null = null;
  if (peelC.ctx) {
    const rng = createSeededRng(148901);
    const ctx = peelC.ctx;
    ctx.fillStyle = '#cfc1ab';
    ctx.fillRect(0, 0, 256, 256);
    // Subtle vertical cabinet panel woodgrain & seams
    for (let x = 0; x < 256; x += 4) {
      ctx.fillStyle = rng() > 0.5 ? 'rgba(130, 108, 82, 0.06)' : 'rgba(255, 248, 236, 0.05)';
      ctx.fillRect(x, 0, 2, 256);
    }
    ctx.strokeStyle = 'rgba(104, 86, 66, 0.32)';
    ctx.lineWidth = 3;
    ctx.strokeRect(8, 8, 240, 240);
    ctx.beginPath();
    ctx.moveTo(128, 8);
    ctx.lineTo(128, 248);
    ctx.stroke();

    // Soft realistic wear & small wood-chip scuffs near bottom edge
    drawBlotches(ctx, rng, 256, 256, 12, '132, 112, 86', 18, 46, 0.05, 0.12);
    const bGrad = ctx.createLinearGradient(0, 214, 0, 256);
    bGrad.addColorStop(0, 'rgba(64, 48, 34, 0)');
    bGrad.addColorStop(1, 'rgba(64, 48, 34, 0.3)');
    ctx.fillStyle = bGrad;
    ctx.fillRect(0, 214, 256, 42);
    for (let i = 0; i < 6; i++) {
      ctx.fillStyle = 'rgba(108, 72, 46, 0.45)';
      ctx.fillRect(14 + rng() * 218, 224 + rng() * 22, 8 + rng() * 14, 4 + rng() * 6);
    }

    peelingCounterMap = track(toTexture(peelC.canvas, 1, 1, true, true));
  }

  // 14. Fridge Glass Showcase Stickers & Foggy Condensation (Crop 3)
  const fridgeC = makeCanvas(256, 512);
  let fridgeStickersMap: THREE.CanvasTexture | null = null;
  if (fridgeC.ctx) {
    const rng = createSeededRng(159012);
    const ctx = fridgeC.ctx;
    ctx.clearRect(0, 0, 256, 512);

    // Subtle cool condensation haze + interior shelf bars
    ctx.fillStyle = 'rgba(210, 232, 248, 0.18)';
    ctx.fillRect(0, 0, 256, 512);
    drawBlotches(ctx, rng, 256, 512, 14, '230, 244, 255', 22, 68, 0.08, 0.2);

    // Interior beverage shelf silhouettes + bottle rows
    for (const sy of [135, 245, 355, 455]) {
      ctx.fillStyle = 'rgba(30, 41, 59, 0.42)';
      ctx.fillRect(10, sy, 236, 8);
      for (let bx = 22; bx < 228; bx += 26) {
        const bottleColors = ['#dc2626', '#16a34a', '#2563eb', '#eab308', '#92400e'];
        ctx.fillStyle = bottleColors[(bx + sy) % bottleColors.length];
        ctx.fillRect(bx, sy - 44, 16, 42);
      }
    }

    // Colorful promo stickers & price tags stuck onto glass (Crop 3)
    ctx.fillStyle = '#f97316';
    ctx.beginPath();
    ctx.arc(46, 86, 24, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fef08a';
    ctx.font = 'bold 12px Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('DINGIN', 46, 90);

    ctx.fillStyle = '#dc2626';
    ctx.fillRect(154, 42, 78, 32);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 12px Arial, sans-serif';
    ctx.fillText('TEH BOTOL', 193, 62);

    ctx.fillStyle = '#facc15';
    ctx.fillRect(28, 162, 62, 22);
    ctx.fillStyle = '#1e293b';
    ctx.font = 'bold 11px Arial, sans-serif';
    ctx.fillText('Rp 5.000', 59, 177);

    fridgeStickersMap = track(toTexture(fridgeC.canvas, 1, 1, true, true));
  }

  // 15. Weathered Brown Service Door (Crop 4)
  const doorC = makeCanvas(256, 512);
  let weatheredServiceDoorMap: THREE.CanvasTexture | null = null;
  if (doorC.ctx) {
    const rng = createSeededRng(168421);
    const ctx = doorC.ctx;
    ctx.fillStyle = '#8b5a36';
    ctx.fillRect(0, 0, 256, 512);

    // Subtle wood grain & panel shading
    for (let x = 0; x < 256; x += 3) {
      ctx.fillStyle = rng() > 0.5 ? 'rgba(42, 22, 10, 0.08)' : 'rgba(176, 128, 86, 0.06)';
      ctx.fillRect(x, 0, 2, 512);
    }
    ctx.strokeStyle = 'rgba(48, 26, 12, 0.52)';
    ctx.lineWidth = 6;
    ctx.strokeRect(12, 12, 232, 488);

    // Inset horizontal louver slats (Crop 4)
    ctx.fillStyle = '#6c4224';
    ctx.fillRect(52, 126, 152, 92);
    for (let ly = 134; ly < 214; ly += 10) {
      ctx.fillStyle = '#472814';
      ctx.fillRect(58, ly, 140, 4);
      ctx.fillStyle = '#9c6b42';
      ctx.fillRect(58, ly + 4, 140, 3);
    }
    ctx.fillStyle = '#7e4f2d';
    ctx.fillRect(122, 126, 12, 92);

    // Dark hand grime around handle height & lower kick scuffs
    drawBlotches(ctx, rng, 256, 512, 12, '32, 18, 10', 18, 46, 0.08, 0.22);
    const kick = ctx.createLinearGradient(0, 412, 0, 512);
    kick.addColorStop(0, 'rgba(26, 16, 10, 0)');
    kick.addColorStop(1, 'rgba(26, 16, 10, 0.44)');
    ctx.fillStyle = kick;
    ctx.fillRect(0, 412, 256, 100);

    weatheredServiceDoorMap = track(toTexture(doorC.canvas, 1, 1, true, true));
  }

  // 16A. Weathered Poster ("UTAMAKAN SARAPAN BUKAN HARAPAN" with yellowed edges & taped corners)
  const posterC = makeCanvas(256, 320);
  let weatheredPosterMap: THREE.CanvasTexture | null = null;
  if (posterC.ctx) {
    const rng = createSeededRng(179234);
    const ctx = posterC.ctx;
    ctx.fillStyle = '#f2ede0';
    ctx.fillRect(0, 0, 256, 320);
    ctx.strokeStyle = '#c4bba8';
    ctx.lineWidth = 6;
    ctx.strokeRect(4, 4, 248, 312);

    // Aged dust & crease lines
    drawBlotches(ctx, rng, 256, 320, 10, '142, 126, 98', 18, 52, 0.06, 0.14);
    ctx.fillStyle = '#c81e1e';
    ctx.textAlign = 'center';
    ctx.font = 'bold 26px "Segoe UI", Arial, sans-serif';
    ctx.fillText('UTAMAKAN', 128, 52);
    ctx.fillText('SARAPAN', 128, 84);
    ctx.fillStyle = '#1e293b';
    ctx.font = 'bold 20px "Segoe UI", Arial, sans-serif';
    ctx.fillText('BUKAN HARAPAN', 128, 122);

    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 3;
    ctx.strokeRect(34, 152, 188, 108);
    ctx.fillStyle = '#334155';
    ctx.font = '600 16px "Segoe UI", Arial, sans-serif';
    ctx.fillText('RUMAH MAKAN', 128, 196);
    ctx.fillText('BETUAH L2', 128, 224);

    // Yellowed cellophane tape strips at corners
    ctx.fillStyle = 'rgba(218, 198, 140, 0.65)';
    ctx.fillRect(2, 2, 34, 14);
    ctx.fillRect(220, 2, 34, 14);
    ctx.fillRect(2, 304, 34, 14);
    ctx.fillRect(220, 304, 34, 14);

    weatheredPosterMap = track(toTexture(posterC.canvas, 1, 1, true, true));
  }

  // 16B. Hanging Indonesian Wall Calendar (South Wall, Photo 1 / Crop 2)
  const calC = makeCanvas(256, 320);
  let wallCalendarMap: THREE.CanvasTexture | null = null;
  if (calC.ctx) {
    const rng = createSeededRng(184512);
    const ctx = calC.ctx;
    ctx.fillStyle = '#f3eee2';
    ctx.fillRect(0, 0, 256, 320);
    // Blue/red top promo header
    ctx.fillStyle = '#1d4ed8';
    ctx.fillRect(0, 0, 256, 78);
    ctx.fillStyle = '#fef08a';
    ctx.font = 'bold 22px Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('KALENDER', 128, 36);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 14px Arial, sans-serif';
    ctx.fillText('RM BETUAH BANDUNG', 128, 60);

    // Month strip + date grid with red Sunday column
    ctx.fillStyle = '#b91c1c';
    ctx.fillRect(14, 92, 228, 24);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 13px Arial, sans-serif';
    ctx.fillText('M   S   S   R   K   J   S', 128, 108);

    ctx.font = 'bold 16px Arial, sans-serif';
    let day = 1;
    for (let row = 0; row < 5; row++) {
      for (let col = 0; col < 7; col++) {
        if (day > 31) break;
        const dx = 28 + col * 33;
        const dy = 144 + row * 32;
        ctx.fillStyle = col === 0 ? '#dc2626' : '#1f2937';
        ctx.fillText(String(day), dx, dy);
        day++;
      }
    }
    drawBlotches(ctx, rng, 256, 320, 8, '140, 124, 96', 16, 44, 0.06, 0.14);
    wallCalendarMap = track(toTexture(calC.canvas, 1, 1, true, true));
  }

  // 17A. Weathered Stair Treads (scuffed center walk lane + dusty edges)
  const stairC = makeCanvas(256, 256);
  let weatheredStairTreadMap: THREE.CanvasTexture | null = null;
  if (stairC.ctx) {
    const rng = createSeededRng(191203);
    const ctx = stairC.ctx;
    ctx.fillStyle = '#5a351e';
    ctx.fillRect(0, 0, 256, 256);
    // Lighter worn foot-traffic center patch
    const wear = ctx.createRadialGradient(128, 128, 16, 128, 128, 112);
    wear.addColorStop(0, 'rgba(148, 116, 86, 0.36)');
    wear.addColorStop(1, 'rgba(42, 24, 12, 0.12)');
    ctx.fillStyle = wear;
    ctx.fillRect(0, 0, 256, 256);
    drawSpeckles(ctx, rng, 256, 256, 700, 'rgba(28, 16, 8, 0.12)', 2.5);
    drawSpeckles(ctx, rng, 256, 256, 400, 'rgba(210, 190, 164, 0.09)', 2);
    weatheredStairTreadMap = track(toTexture(stairC.canvas, 1, 1, true));
  }

  // 17B. Cracked Mossy Concrete Entrance Sidewalk
  const sideC = makeCanvas(512, 512);
  let weatheredSidewalkMap: THREE.CanvasTexture | null = null;
  if (sideC.ctx) {
    const rng = createSeededRng(202881);
    const ctx = sideC.ctx;
    ctx.fillStyle = '#8b939c';
    ctx.fillRect(0, 0, 512, 512);
    drawBlotches(ctx, rng, 512, 512, 28, '58, 62, 52', 18, 72, 0.08, 0.22);
    drawBlotches(ctx, rng, 512, 512, 16, '72, 88, 56', 14, 48, 0.08, 0.18);
    ctx.strokeStyle = 'rgba(34, 38, 42, 0.58)';
    for (let c = 0; c < 8; c++) {
      let cx = rng() * 512;
      let cy = rng() * 512;
      ctx.lineWidth = 1.2 + rng() * 1.4;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      for (let s = 0; s < 6; s++) {
        cx += (rng() - 0.5) * 60;
        cy += (rng() - 0.5) * 60;
        ctx.lineTo(cx, cy);
      }
      ctx.stroke();
    }
    drawSpeckles(ctx, rng, 512, 512, 1800, 'rgba(30, 34, 38, 0.1)', 2.5);
    weatheredSidewalkMap = track(toTexture(sideC.canvas, 3, 1, true));
  }

  // 18. Feathered Grime & Water Stain Decal Map (transparent edges, zero harsh box borders)
  const grimeC = makeCanvas(256, 128);
  let grimeDecalMap: THREE.CanvasTexture | null = null;
  if (grimeC.ctx) {
    const rng = createSeededRng(214321);
    const ctx = grimeC.ctx;
    ctx.clearRect(0, 0, 256, 128);
    const grad = ctx.createLinearGradient(0, 0, 0, 128);
    grad.addColorStop(0, 'rgba(26, 20, 14, 0)');
    grad.addColorStop(0.55, 'rgba(26, 20, 14, 0.22)');
    grad.addColorStop(1, 'rgba(20, 14, 10, 0.52)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 128);
    drawBlotches(ctx, rng, 256, 128, 16, '24, 18, 12', 16, 46, 0.12, 0.28);
    grimeDecalMap = track(toTexture(grimeC.canvas, 1, 1, true, true));
  }

  return {
    l2CeilingMap,
    l2CeilingBump,
    l2CeilingRoughness,
    triColorWallMap,
    triColorWallBump,
    l2TerracottaMap,
    l2TerracottaRoughness,
    l2TerracottaBump,
    l1FloorMap,
    l1FloorRoughness,
    creamWallMap,
    creamWallBump,
    greenParapetMap,
    bambooBlindMap,
    balconyWireMeshMap,
    polycarbonateAwningMap,
    yellowTableMap,
    weatheredWoodMap,
    navyWallMap,
    wetTileMap,
    peelingCounterMap,
    fridgeStickersMap,
    weatheredServiceDoorMap,
    weatheredPosterMap,
    wallCalendarMap,
    weatheredStairTreadMap,
    weatheredSidewalkMap,
    grimeDecalMap,
    dispose: () => {
      for (const tex of disposable) {
        tex.dispose();
      }
    },
  };
}
