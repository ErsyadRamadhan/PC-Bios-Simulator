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
  if (typeof document === 'undefined') {
    throw new Error('document unavailable');
  }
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
  clamp = true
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
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

function safeMakeCanvas(
  width: number,
  height: number
): { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D } | null {
  if (typeof document === 'undefined') return null;
  const { canvas, ctx } = makeCanvas(width, height);
  if (!ctx) return null;
  return { canvas, ctx };
}

export interface BetuahPropTexturePack {
  sachetMaps: Array<THREE.CanvasTexture | null>;
  keripikBagMaps: Array<THREE.CanvasTexture | null>;
  kerupukJarLabelMaps: Array<THREE.CanvasTexture | null>;
  drinkLabelMaps: Array<THREE.CanvasTexture | null>;
  kecapLabelMap: THREE.CanvasTexture | null;
  sambalLabelMap: THREE.CanvasTexture | null;
  oilLabelMap: THREE.CanvasTexture | null;
  soapLabelMap: THREE.CanvasTexture | null;
  riceSackMap: THREE.CanvasTexture | null;
  keripikHeaderMap: THREE.CanvasTexture | null;
  etalaseMenuStripMap: THREE.CanvasTexture | null;
  qrisStandMap: THREE.CanvasTexture | null;
  dishSauceMaps: Array<THREE.CanvasTexture | null>;
  cuttingBoardMap: THREE.CanvasTexture | null;
  rattanWeaveMap: THREE.CanvasTexture | null;
  rattanWeaveBump: THREE.CanvasTexture | null;
  dispose: () => void;
}

export function createBetuahPropTextures(): BetuahPropTexturePack {
  const disposable: THREE.Texture[] = [];
  const track = <T extends THREE.Texture | null>(tex: T): T => {
    if (tex) disposable.push(tex);
    return tex;
  };

  // 1. Eight realistic Indonesian minuman sachet wrapper textures
  const sachetSpecs: Array<{
    bgTop: string;
    bgBottom: string;
    accent: string;
    badgeBg: string;
    title: string;
    subtitle: string;
    motif: 'citrus' | 'coffee' | 'mocha' | 'malt' | 'berry' | 'bolt' | 'tea' | 'cream';
    textColor: string;
  }> = [
    {
      bgTop: '#fb923c',
      bgBottom: '#ea580c',
      accent: '#fef08a',
      badgeBg: '#ffffff',
      title: 'NUTRISARI',
      subtitle: 'JERUK PERAS',
      motif: 'citrus',
      textColor: '#15803d',
    },
    {
      bgTop: '#29150b',
      bgBottom: '#0f0703',
      accent: '#dc2626',
      badgeBg: '#dc2626',
      title: 'KAPAL API',
      subtitle: 'KOPI HITAM',
      motif: 'coffee',
      textColor: '#ffffff',
    },
    {
      bgTop: '#b91c1c',
      bgBottom: '#7f1d1d',
      accent: '#fef3c7',
      badgeBg: '#ffffff',
      title: 'GOOD DAY',
      subtitle: 'MOCACINO',
      motif: 'mocha',
      textColor: '#7f1d1d',
    },
    {
      bgTop: '#16a34a',
      bgBottom: '#14532d',
      accent: '#facc15',
      badgeBg: '#14532d',
      title: 'MILO',
      subtitle: 'COKELAT MALT',
      motif: 'malt',
      textColor: '#ffffff',
    },
    {
      bgTop: '#9333ea',
      bgBottom: '#581c87',
      accent: '#f9a8d4',
      badgeBg: '#fdf2f8',
      title: 'POP ICE',
      subtitle: 'ES BLENDER',
      motif: 'berry',
      textColor: '#7e22ce',
    },
    {
      bgTop: '#fde047',
      bgBottom: '#eab308',
      accent: '#18181b',
      badgeBg: '#dc2626',
      title: 'EXTRA JOSS',
      subtitle: 'STAMINA',
      motif: 'bolt',
      textColor: '#fef08a',
    },
    {
      bgTop: '#f59e0b',
      bgBottom: '#92400e',
      accent: '#fef3c7',
      badgeBg: '#78350f',
      title: 'TEH SISRI',
      subtitle: 'GULA BATU',
      motif: 'tea',
      textColor: '#fef08a',
    },
    {
      bgTop: '#f8fafc',
      bgBottom: '#cbd5e1',
      accent: '#1e3a8a',
      badgeBg: '#1e3a8a',
      title: 'WHITE',
      subtitle: 'KOFFIE LUWAK',
      motif: 'cream',
      textColor: '#ffffff',
    },
  ];

  const sachetMaps = sachetSpecs.map((spec) => {
    const c = safeMakeCanvas(256, 256);
    if (!c) return null;
    const { canvas, ctx } = c;
    const grad = ctx.createLinearGradient(0, 0, 256, 256);
    grad.addColorStop(0, spec.bgTop);
    grad.addColorStop(1, spec.bgBottom);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);

    // Metallic foil highlight sheen
    const sheen = ctx.createLinearGradient(0, 0, 256, 0);
    sheen.addColorStop(0, 'rgba(255,255,255,0.18)');
    sheen.addColorStop(0.28, 'rgba(255,255,255,0.42)');
    sheen.addColorStop(0.55, 'rgba(255,255,255,0.03)');
    sheen.addColorStop(1, 'rgba(0,0,0,0.22)');
    ctx.fillStyle = sheen;
    ctx.fillRect(0, 0, 256, 256);

    // Diagonal stripe motif
    ctx.fillStyle = spec.accent;
    ctx.globalAlpha = 0.28;
    ctx.beginPath();
    ctx.moveTo(0, 175);
    ctx.lineTo(256, 120);
    ctx.lineTo(256, 256);
    ctx.lineTo(0, 256);
    ctx.closePath();
    ctx.fill();
    ctx.globalAlpha = 1;

    // Product artwork graphic in lower half
    if (spec.motif === 'citrus' || spec.motif === 'berry') {
      ctx.fillStyle = spec.motif === 'citrus' ? '#fde047' : '#ec4899';
      ctx.beginPath();
      ctx.arc(178, 186, 42, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = spec.motif === 'citrus' ? '#f97316' : '#fce7f3';
      ctx.beginPath();
      ctx.arc(178, 186, 34, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#16a34a';
      ctx.beginPath();
      ctx.ellipse(144, 154, 16, 8, -0.5, 0, Math.PI * 2);
      ctx.fill();
    } else if (spec.motif === 'coffee' || spec.motif === 'mocha' || spec.motif === 'cream') {
      ctx.fillStyle = '#f8fafc';
      ctx.beginPath();
      ctx.ellipse(178, 196, 40, 28, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = spec.motif === 'cream' ? '#a16207' : '#3b1c0a';
      ctx.beginPath();
      ctx.ellipse(178, 184, 34, 14, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.65)';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(168, 162);
      ctx.quadraticCurveTo(160, 142, 174, 130);
      ctx.moveTo(188, 164);
      ctx.quadraticCurveTo(196, 144, 184, 130);
      ctx.stroke();
    } else if (spec.motif === 'bolt') {
      ctx.fillStyle = '#18181b';
      for (let i = -30; i < 260; i += 36) {
        ctx.fillRect(i, 154, 14, 96);
      }
      ctx.fillStyle = '#dc2626';
      ctx.beginPath();
      ctx.moveTo(190, 136);
      ctx.lineTo(162, 182);
      ctx.lineTo(184, 182);
      ctx.lineTo(166, 232);
      ctx.lineTo(208, 174);
      ctx.lineTo(186, 174);
      ctx.closePath();
      ctx.fill();
    } else {
      // Mug / malt splash
      ctx.fillStyle = '#451a03';
      ctx.beginPath();
      ctx.arc(178, 188, 38, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fef3c7';
      ctx.beginPath();
      ctx.arc(178, 184, 24, 0, Math.PI * 2);
      ctx.fill();
    }

    // Center crisp brand ribbon badge
    ctx.fillStyle = spec.badgeBg;
    ctx.beginPath();
    ctx.roundRect(18, 44, 220, 82, 12);
    ctx.fill();
    ctx.strokeStyle = spec.accent;
    ctx.lineWidth = 4;
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.fillStyle = spec.textColor;
    ctx.font = 'bold 30px "Segoe UI", Arial, sans-serif';
    ctx.fillText(spec.title, 128, 86);
    ctx.font = 'bold 16px "Segoe UI", Arial, sans-serif';
    ctx.fillText(spec.subtitle, 128, 112);

    // Top & bottom metallic crimp ridges + side tear notch
    ctx.fillStyle = 'rgba(226, 232, 240, 0.85)';
    ctx.fillRect(0, 0, 256, 16);
    ctx.fillRect(0, 240, 256, 16);
    ctx.fillStyle = 'rgba(71, 85, 105, 0.45)';
    for (let x = 4; x < 256; x += 10) {
      ctx.fillRect(x, 0, 4, 16);
      ctx.fillRect(x, 240, 4, 16);
    }
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 32, 8, 5);
    ctx.fillRect(248, 32, 8, 5);

    return track(toTexture(canvas, 1, 1, true, true));
  });

  // 2. Six Keripik & Snack bag textures
  const keripikSpecs = [
    { top: '#dc2626', bot: '#991b1b', band: '#facc15', title: 'KERIPIK', sub: 'SINGKONG BALADO', chip: '#fde047' },
    { top: '#facc15', bot: '#ca8a04', band: '#15803d', title: 'KERIPIK', sub: 'PISANG MANIS', chip: '#fef08a' },
    { top: '#b91c1c', bot: '#450a0a', band: '#fef08a', title: 'POTATO', sub: 'CHIPS GURIH', chip: '#fbbf24' },
    { top: '#15803d', bot: '#14532d', band: '#facc15', title: 'EMPING', sub: 'MELINJO ASLI', chip: '#fde68a' },
    { top: '#ea580c', bot: '#18181b', band: '#facc15', title: 'MAKARONI', sub: 'PEDAS DAUN JERUK', chip: '#fb923c' },
    { top: '#1d4ed8', bot: '#1e3a8a', band: '#facc15', title: 'KACANG', sub: 'GARING GURIH', chip: '#fcd34d' },
  ];

  const keripikBagMaps = keripikSpecs.map((spec, idx) => {
    const c = safeMakeCanvas(256, 320);
    if (!c) return null;
    const { canvas, ctx } = c;
    const rng = createSeededRng(7000 + idx * 97);
    const grad = ctx.createLinearGradient(0, 0, 0, 320);
    grad.addColorStop(0, spec.top);
    grad.addColorStop(1, spec.bot);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 320);

    // Glossy crinkle highlights
    const sheen = ctx.createLinearGradient(0, 0, 256, 0);
    sheen.addColorStop(0, 'rgba(0,0,0,0.2)');
    sheen.addColorStop(0.25, 'rgba(255,255,255,0.34)');
    sheen.addColorStop(0.65, 'rgba(255,255,255,0.04)');
    sheen.addColorStop(1, 'rgba(0,0,0,0.24)');
    ctx.fillStyle = sheen;
    ctx.fillRect(0, 0, 256, 320);

    // Ribbon banner
    ctx.fillStyle = spec.band;
    ctx.fillRect(0, 44, 256, 92);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 40, 256, 6);
    ctx.fillRect(0, 134, 256, 6);

    ctx.textAlign = 'center';
    ctx.fillStyle = idx === 1 || idx === 3 || idx === 5 ? '#ffffff' : '#7f1d1d';
    ctx.font = 'bold 34px "Segoe UI", Arial, sans-serif';
    ctx.fillText(spec.title, 128, 90);
    ctx.font = 'bold 17px "Segoe UI", Arial, sans-serif';
    ctx.fillText(spec.sub, 128, 120);

    // Drawn cluster of crispy chips/snacks
    for (let k = 0; k < 11; k++) {
      const cx = 46 + rng() * 164;
      const cy = 182 + rng() * 96;
      const rx = 18 + rng() * 14;
      const ry = 12 + rng() * 10;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(rng() * Math.PI);
      ctx.fillStyle = spec.chip;
      ctx.beginPath();
      ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#92400e';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.restore();
    }

    // Price badge
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(204, 268, 28, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#dc2626';
    ctx.font = 'bold 13px Arial, sans-serif';
    ctx.fillText('Rp 2.000', 204, 273);

    // Foil crimp bars
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(0, 0, 256, 18);
    ctx.fillRect(0, 302, 256, 18);

    return track(toTexture(canvas, 1, 1, true, true));
  });

  // 3. Four Kerupuk jar warung labels
  const jarLabels = ['KERUPUK PUTIH', 'KERUPUK UDANG', 'EMPING MELINJO', 'PEYEK KACANG'];
  const kerupukJarLabelMaps = jarLabels.map((label, i) => {
    const c = safeMakeCanvas(256, 96);
    if (!c) return null;
    const { canvas, ctx } = c;
    ctx.fillStyle = '#fffbeb';
    ctx.fillRect(0, 0, 256, 96);
    const bandColor = i % 2 === 0 ? '#dc2626' : '#15803d';
    ctx.fillStyle = bandColor;
    ctx.fillRect(0, 0, 256, 22);
    ctx.fillRect(0, 76, 256, 20);
    ctx.fillStyle = '#1e293b';
    ctx.font = 'bold 21px "Segoe UI", Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(label, 128, 56);
    return track(toTexture(canvas, 1, 1, true, true));
  });

  // 4. Five Beverage bottle/can wraparound labels
  const drinkSpecs = [
    { bg: '#0284c7', band: '#e0f2fe', title: 'AIR MINERAL', text: '#0369a1' },
    { bg: '#78350f', band: '#fef3c7', title: 'TEH BOTOL', text: '#b91c1c' },
    { bg: '#15803d', band: '#dcfce7', title: 'LEMON SODA', text: '#166534' },
    { bg: '#dc2626', band: '#ffffff', title: 'COLA DINGIN', text: '#991b1b' },
    { bg: '#ea580c', band: '#fef08a', title: 'JERUK PULP', text: '#9a3412' },
  ];
  const drinkLabelMaps = drinkSpecs.map((d) => {
    const c = safeMakeCanvas(256, 128);
    if (!c) return null;
    const { canvas, ctx } = c;
    ctx.fillStyle = d.bg;
    ctx.fillRect(0, 0, 256, 128);
    ctx.fillStyle = d.band;
    ctx.fillRect(0, 28, 256, 72);
    ctx.fillStyle = d.text;
    ctx.font = 'bold 26px "Segoe UI", Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(d.title, 128, 74);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 12px Arial, sans-serif';
    ctx.fillText('SEGAR  •  DINGIN', 128, 114);
    return track(toTexture(canvas, 1, 1, true, true));
  });

  // 5. Pantry / condiment / rice sack / signage textures
  const makeLabelTex = (
    bg: string,
    stripe: string,
    title: string,
    sub: string,
    fg: string
  ): THREE.CanvasTexture | null => {
    const c = safeMakeCanvas(256, 128);
    if (!c) return null;
    const { canvas, ctx } = c;
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 256, 128);
    ctx.fillStyle = stripe;
    ctx.fillRect(0, 14, 256, 16);
    ctx.fillRect(0, 98, 256, 16);
    ctx.fillStyle = fg;
    ctx.textAlign = 'center';
    ctx.font = 'bold 26px "Segoe UI", Arial, sans-serif';
    ctx.fillText(title, 128, 66);
    ctx.font = 'bold 14px Arial, sans-serif';
    ctx.fillText(sub, 128, 88);
    return track(toTexture(canvas, 1, 1, true, true));
  };

  const kecapLabelMap = makeLabelTex('#1c1917', '#eab308', 'KECAP MANIS', 'KEDELAI HITAM', '#fef08a');
  const sambalLabelMap = makeLabelTex('#dc2626', '#16a34a', 'SAUS SAMBAL', 'EXTRA PEDAS', '#ffffff');
  const oilLabelMap = makeLabelTex('#facc15', '#15803d', 'MINYAK', 'GORENG 1L', '#713f12');
  const soapLabelMap = makeLabelTex('#16a34a', '#fde047', 'CUCI PIRING', 'JERUK NIPIS', '#ffffff');

  // Woven 25kg rice sack
  let riceSackMap: THREE.CanvasTexture | null = null;
  const sackC = safeMakeCanvas(256, 256);
  if (sackC) {
    const { canvas, ctx } = sackC;
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(0, 0, 256, 256);
    // Woven polypropylene grid lines
    ctx.fillStyle = 'rgba(148, 163, 184, 0.22)';
    for (let i = 0; i < 256; i += 8) {
      ctx.fillRect(i, 0, 2, 256);
      ctx.fillRect(0, i, 256, 2);
    }
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(0, 18, 256, 12);
    ctx.fillStyle = '#15803d';
    ctx.fillRect(0, 224, 256, 12);
    ctx.fillStyle = '#15803d';
    ctx.beginPath();
    ctx.arc(128, 118, 52, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fef08a';
    ctx.textAlign = 'center';
    ctx.font = 'bold 26px "Segoe UI", Arial, sans-serif';
    ctx.fillText('BERAS', 128, 112);
    ctx.font = 'bold 18px Arial, sans-serif';
    ctx.fillText('PULEN 25KG', 128, 138);
    riceSackMap = track(toTexture(canvas, 1, 1, true, true));
  }

  // Keripik Rack Header
  let keripikHeaderMap: THREE.CanvasTexture | null = null;
  const khC = safeMakeCanvas(512, 128);
  if (khC) {
    const { canvas, ctx } = khC;
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(0, 0, 512, 128);
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 8;
    ctx.strokeRect(8, 8, 496, 112);
    ctx.fillStyle = '#fef08a';
    ctx.textAlign = 'center';
    ctx.font = 'bold 34px "Segoe UI", Arial, sans-serif';
    ctx.fillText('ANEKA KERIPIK & KERUPUK', 256, 60);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 20px Arial, sans-serif';
    ctx.fillText('GURIH  •  RENYAH  •  BETUAH', 256, 98);
    keripikHeaderMap = track(toTexture(canvas, 1, 1, true, true));
  }

  // Etalase front menu strip
  let etalaseMenuStripMap: THREE.CanvasTexture | null = null;
  const emC = safeMakeCanvas(1024, 128);
  if (emC) {
    const { canvas, ctx } = emC;
    ctx.fillStyle = '#15803d';
    ctx.fillRect(0, 0, 1024, 128);
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(0, 0, 1024, 22);
    ctx.fillStyle = '#facc15';
    ctx.fillRect(0, 106, 1024, 22);
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.font = 'bold 36px "Segoe UI", Arial, sans-serif';
    ctx.fillText('LAUK HANGAT:  AYAM  •  RENDANG  •  TELUR BALADO  •  IKAN  •  SAYUR', 512, 74);
    etalaseMenuStripMap = track(toTexture(canvas, 1, 1, true, true));
  }

  // Cashier QRIS Stand
  let qrisStandMap: THREE.CanvasTexture | null = null;
  const qrC = safeMakeCanvas(256, 320);
  if (qrC) {
    const { canvas, ctx } = qrC;
    const rng = createSeededRng(99123);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, 256, 320);
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(0, 0, 256, 56);
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.font = 'bold 26px "Segoe UI", Arial, sans-serif';
    ctx.fillText('SCAN QRIS', 128, 38);
    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 16px Arial, sans-serif';
    ctx.fillText('RM BETUAH BANDUNG', 128, 80);

    // Crisp deterministic QR pattern
    const cell = 10;
    const startX = 48;
    const startY = 96;
    ctx.fillStyle = '#0f172a';
    for (let r = 0; r < 16; r++) {
      for (let col = 0; col < 16; col++) {
        const isCorner =
          (r < 4 && col < 4) || (r < 4 && col >= 12) || (r >= 12 && col < 4);
        if (isCorner || rng() > 0.48) {
          ctx.fillRect(startX + col * cell, startY + r * cell, cell - 1, cell - 1);
        }
      }
    }
    ctx.fillStyle = '#334155';
    ctx.font = 'bold 13px Arial, sans-serif';
    ctx.fillText('BAYAR NON-TUNAI', 128, 294);
    qrisStandMap = track(toTexture(canvas, 1, 1, true, true));
  }

  // 6. Five cooked Indonesian dish sauce textures for etalase trays
  const dishSauceSpecs = [
    { base: '#4a1d0d', oil: '#7c2d12', speck: '#dc2626', herb: '#14532d' }, // rendang
    { base: '#b91c1c', oil: '#ef4444', speck: '#fca5a5', herb: '#991b1b' }, // balado
    { base: '#d97706', oil: '#fbbf24', speck: '#dc2626', herb: '#15803d' }, // gulai/kare
    { base: '#15803d', oil: '#4ade80', speck: '#fef08a', herb: '#166534' }, // sayur daun singkong
    { base: '#78350f', oil: '#b45309', speck: '#facc15', herb: '#dc2626' }, // orek/semur
  ];
  const dishSauceMaps = dishSauceSpecs.map((s, idx) => {
    const c = safeMakeCanvas(256, 256);
    if (!c) return null;
    const { canvas, ctx } = c;
    const rng = createSeededRng(4400 + idx * 53);
    ctx.fillStyle = s.base;
    ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 40; i++) {
      ctx.fillStyle = s.oil;
      ctx.globalAlpha = 0.25 + rng() * 0.25;
      ctx.beginPath();
      ctx.arc(rng() * 256, rng() * 256, 8 + rng() * 24, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 0.85;
    for (let i = 0; i < 90; i++) {
      ctx.fillStyle = i % 3 === 0 ? s.herb : s.speck;
      ctx.fillRect(rng() * 252, rng() * 252, 3 + rng() * 5, 3 + rng() * 5);
    }
    ctx.globalAlpha = 1;
    return track(toTexture(canvas, 1, 1, true, true));
  });

  // 7. Cutting board textured grain + knife score marks
  let cuttingBoardMap: THREE.CanvasTexture | null = null;
  const cbC = safeMakeCanvas(256, 256);
  if (cbC) {
    const { canvas, ctx } = cbC;
    const rng = createSeededRng(81234);
    ctx.fillStyle = '#c49563';
    ctx.fillRect(0, 0, 256, 256);
    for (let y = 0; y < 256; y += 4) {
      ctx.fillStyle = rng() > 0.45 ? 'rgba(92, 54, 24, 0.14)' : 'rgba(222, 184, 135, 0.12)';
      ctx.fillRect(0, y, 256, 2);
    }
    ctx.strokeStyle = 'rgba(66, 36, 16, 0.34)';
    ctx.lineWidth = 1.4;
    for (let i = 0; i < 24; i++) {
      const sx = 54 + rng() * 148;
      const sy = 56 + rng() * 144;
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(sx + (rng() - 0.5) * 44, sy + (rng() - 0.5) * 28);
      ctx.stroke();
    }
    cuttingBoardMap = track(toTexture(canvas, 1, 1, true, true));
  }

  // 8. Molded cocoa-brown plastic rattan basketweave texture + bump map (SINBAK stool style)
  let rattanWeaveMap: THREE.CanvasTexture | null = null;
  let rattanWeaveBump: THREE.CanvasTexture | null = null;
  const ratAlbedo = safeMakeCanvas(256, 256);
  const ratBump = safeMakeCanvas(256, 256);
  if (ratAlbedo && ratBump) {
    const { canvas: cA, ctx } = ratAlbedo;
    const { canvas: cB, ctx: bctx } = ratBump;
    const rng = createSeededRng(90421);

    // Recessed weave groove background
    ctx.fillStyle = '#472a1c';
    ctx.fillRect(0, 0, 256, 256);
    bctx.fillStyle = '#242424';
    bctx.fillRect(0, 0, 256, 256);

    const rowH = 16;
    const colW = 32;
    for (let row = 0; row < 16; row++) {
      const y = row * rowH;
      const offset = (row % 2) * (colW / 2);
      for (let x = -colW; x < 256 + colW; x += colW) {
        const sx = x + offset;
        const jitter = Math.round((rng() - 0.5) * 10);
        // Horizontal woven rattan slat with convex rounded lighting
        const grad = ctx.createLinearGradient(0, y + 1, 0, y + rowH - 1);
        grad.addColorStop(0, `rgb(${156 + jitter}, ${108 + Math.round(jitter * 0.7)}, ${82 + Math.round(jitter * 0.5)})`);
        grad.addColorStop(0.45, `rgb(${132 + jitter}, ${88 + Math.round(jitter * 0.7)}, ${66 + Math.round(jitter * 0.5)})`);
        grad.addColorStop(1, `rgb(${94 + jitter}, ${60 + Math.round(jitter * 0.6)}, ${43 + Math.round(jitter * 0.5)})`);
        ctx.fillStyle = grad;
        ctx.fillRect(sx + 2, y + 1.5, colW - 6, rowH - 3);

        // Subtle longitudinal fiber highlight along the horizontal slat
        ctx.fillStyle = 'rgba(218, 174, 144, 0.18)';
        ctx.fillRect(sx + 3, y + 4, colW - 8, 2);

        // Vertical woven binder strip separating horizontal slats
        const vGrad = ctx.createLinearGradient(sx + colW - 5, 0, sx + colW + 1, 0);
        vGrad.addColorStop(0, '#5a3625');
        vGrad.addColorStop(0.5, '#96664e');
        vGrad.addColorStop(1, '#4c2c1d');
        ctx.fillStyle = vGrad;
        ctx.fillRect(sx + colW - 5, y, 6, rowH);

        // Bump map convex slat profile
        const bGrad = bctx.createLinearGradient(0, y + 1, 0, y + rowH - 1);
        bGrad.addColorStop(0, '#a8a8a8');
        bGrad.addColorStop(0.45, '#e8e8e8');
        bGrad.addColorStop(1, '#707070');
        bctx.fillStyle = bGrad;
        bctx.fillRect(sx + 2, y + 1.5, colW - 6, rowH - 3);
        bctx.fillStyle = '#cfcfcf';
        bctx.fillRect(sx + colW - 4, y + 1, 4, rowH - 2);
      }
    }

    rattanWeaveMap = track(toTexture(cA, 5.5, 5.5, true, false));
    rattanWeaveBump = track(toTexture(cB, 5.5, 5.5, false, false));
  }

  return {
    sachetMaps,
    keripikBagMaps,
    kerupukJarLabelMaps,
    drinkLabelMaps,
    kecapLabelMap,
    sambalLabelMap,
    oilLabelMap,
    soapLabelMap,
    riceSackMap,
    keripikHeaderMap,
    etalaseMenuStripMap,
    qrisStandMap,
    dishSauceMaps,
    cuttingBoardMap,
    rattanWeaveMap,
    rattanWeaveBump,
    dispose: () => {
      for (const tex of disposable) {
        tex.dispose();
      }
    },
  };
}
