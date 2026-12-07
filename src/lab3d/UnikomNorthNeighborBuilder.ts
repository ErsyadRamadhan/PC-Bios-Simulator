import * as THREE from 'three';
import {
  createBotanicalFoliageMaterial,
  createBotanicalLeafClusterTexture,
  createCrossedBotanicalCardGeometry,
} from './CourtyardVisualAssets';

const ANEKA_DIMSUM_MENU_POSTER_URL = '/textures/unikom/poster_aneka_dimsum_menu.jpg';
const PAKET_KENYANG_POSTER_URL = '/textures/unikom/poster_paket_kenyang.jpg';
const CUANKI_FRONT_POSTER_URL = '/textures/unikom/poster_cuanki_front.jpg';
const CUANKI_SIDE_POSTER_URL = '/textures/unikom/poster_cuanki_side.jpg';
const BEBEK_REMPAH_POSTER_URL = '/textures/unikom/poster_bebek_rempah_kalio.jpg';
const WARKOP_SUKA_RASA_POSTER_URL = '/textures/unikom/poster_warkop_suka_rasa.jpg';
const HARALD_FACADE_LOGO_URL = '/textures/unikom/poster_harald_facade.jpg';

export interface UnikomNorthNeighborOptions {
  groundY: number;
}

export interface UnikomNorthNeighborHandle {
  group: THREE.Group;
  dispose: () => void;
}

function makeCanvas(w: number, h: number): { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D } | null {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  return { canvas, ctx };
}

function configureTexture(canvas: HTMLCanvasElement): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

function createHaraldMainFacadeTexture(): THREE.CanvasTexture | null {
  const res = makeCanvas(512, 384);
  if (!res) return null;
  const { canvas, ctx } = res;

  // Crisp matte-white ACP panel background with subtle seam grid
  ctx.fillStyle = '#eceff3';
  ctx.fillRect(0, 0, 512, 384);
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.45)';
  ctx.lineWidth = 2;
  for (const y of [96, 192, 288]) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(512, y);
    ctx.stroke();
  }
  for (const x of [128, 256, 384]) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 384);
    ctx.stroke();
  }

  // Glowing royal-blue stylized "H" crest
  ctx.save();
  ctx.shadowColor = 'rgba(37, 99, 235, 0.72)';
  ctx.shadowBlur = 18;
  ctx.fillStyle = '#1d4ed8';
  ctx.strokeStyle = '#60a5fa';
  ctx.lineWidth = 4;
  ctx.font = '900 132px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('H', 256, 128);
  ctx.strokeText('H', 256, 128);

  // Glowing royal-blue bold serif "HARALD"
  ctx.font = '900 80px Georgia, serif';
  ctx.fillText('HARALD', 256, 238);
  ctx.strokeText('HARALD', 256, 238);
  ctx.restore();

  // Crisp dark-navy ". BARBER SHOP ." subtitle
  ctx.fillStyle = '#0f172a';
  ctx.font = '700 22px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('•  B A R B E R   S H O P  •', 256, 296);

  return configureTexture(canvas);
}

function createAnekaDimsumBannerTexture(): THREE.CanvasTexture | null {
  const res = makeCanvas(768, 256);
  if (!res) return null;
  const { canvas, ctx } = res;

  // Deep red menu board background with 3 columns
  ctx.fillStyle = '#b91c1c';
  ctx.fillRect(0, 0, 768, 256);

  // Subtle column dividers
  ctx.strokeStyle = '#facc15';
  ctx.lineWidth = 4;
  ctx.strokeRect(4, 4, 760, 248);
  ctx.beginPath();
  ctx.moveTo(256, 8);
  ctx.lineTo(256, 248);
  ctx.moveTo(512, 8);
  ctx.lineTo(512, 248);
  ctx.stroke();

  // Column 1: ANEKA DIMSUM + 6 dimsum plate thumbnails
  ctx.fillStyle = '#fde047';
  ctx.font = '900 28px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('ANEKA DIMSUM', 128, 38);
  const thumbColors = ['#fef3c7', '#fde68a', '#fed7aa', '#fca5a5', '#fef08a', '#fed7aa'];
  for (let r = 0; r < 2; r += 1) {
    for (let c = 0; c < 3; c += 1) {
      const cx = 56 + c * 72;
      const cy = 104 + r * 84;
      ctx.fillStyle = '#f8fafc';
      ctx.beginPath();
      ctx.arc(cx, cy, 28, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = thumbColors[(r * 3 + c) % thumbColors.length];
      ctx.beginPath();
      ctx.arc(cx, cy, 21, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#b45309';
      ctx.beginPath();
      ctx.arc(cx - 5, cy - 4, 6, 0, Math.PI * 2);
      ctx.arc(cx + 7, cy + 4, 6, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Column 2: NASI GORENG menu list
  ctx.fillStyle = '#fde047';
  ctx.font = '900 28px system-ui, sans-serif';
  ctx.fillText('NASI GORENG', 384, 38);
  ctx.fillStyle = '#ffffff';
  ctx.font = '700 18px system-ui, sans-serif';
  ctx.textAlign = 'left';
  const nasgorItems = [
    ['NASI GORENG BIASA', '15K'],
    ['NASI GORENG AYAM', '18K'],
    ['NASI GORENG SOSIS', '17K'],
    ['NASI GORENG SPESIAL', '22K'],
    ['NASI GORENG SEAFOOD', '24K'],
    ['NASI GORENG KAMPUNG', '18K'],
  ];
  nasgorItems.forEach(([name, price], i) => {
    const y = 78 + i * 28;
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'left';
    ctx.fillText(name, 272, y);
    ctx.fillStyle = '#fde047';
    ctx.textAlign = 'right';
    ctx.fillText(price, 498, y);
  });

  // Column 3: CEMILAN menu list
  ctx.fillStyle = '#fde047';
  ctx.font = '900 28px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('CEMILAN', 640, 38);
  const snackItems = [
    ['ROTI BAKAR', '12K'],
    ['PISANG KEJU', '13K'],
    ['KENTANG GORENG', '14K'],
    ['CIRENG RUJAK', '12K'],
    ['TAHU CRISPY', '12K'],
    ['MIE NYEMEK', '15K'],
  ];
  ctx.font = '700 18px system-ui, sans-serif';
  snackItems.forEach(([name, price], i) => {
    const y = 78 + i * 28;
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'left';
    ctx.fillText(name, 528, y);
    ctx.fillStyle = '#fde047';
    ctx.textAlign = 'right';
    ctx.fillText(price, 750, y);
  });

  return configureTexture(canvas);
}

function createPaketKenyangBannerTexture(): THREE.CanvasTexture | null {
  const res = makeCanvas(512, 192);
  if (!res) return null;
  const { canvas, ctx } = res;

  const grad = ctx.createLinearGradient(0, 0, 512, 192);
  grad.addColorStop(0, '#991b1b');
  grad.addColorStop(0.5, '#dc2626');
  grad.addColorStop(1, '#991b1b');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 192);

  ctx.strokeStyle = '#facc15';
  ctx.lineWidth = 4;
  ctx.strokeRect(4, 4, 504, 184);

  ctx.fillStyle = '#ffffff';
  ctx.font = '900 30px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('PAKET KENYANG', 256, 34);

  const dishes = [
    { x: 74, price: '20K', fill: '#f59e0b', label: 'AYAM PENYET' },
    { x: 196, price: '16K', fill: '#ef4444', label: 'NASI KATSU' },
    { x: 318, price: '18K', fill: '#d97706', label: 'MIE GORENG' },
    { x: 438, price: '15K', fill: '#eab308', label: 'NASI TELOR' },
  ];
  for (const d of dishes) {
    // White plate card
    ctx.fillStyle = '#fef3c7';
    ctx.fillRect(d.x - 48, 50, 96, 108);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(d.x, 100, 38, 0, Math.PI * 2);
    ctx.fill();
    // Rice + main dish garnish
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.arc(d.x - 10, 102, 18, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = d.fill;
    ctx.beginPath();
    ctx.arc(d.x + 12, 98, 17, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#16a34a';
    ctx.beginPath();
    ctx.arc(d.x + 2, 118, 8, 0, Math.PI * 2);
    ctx.fill();
    // Yellow price badge
    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.arc(d.x + 34, 64, 15, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#991b1b';
    ctx.font = '900 13px system-ui, sans-serif';
    ctx.fillText(d.price, d.x + 34, 68);
    // Label
    ctx.fillStyle = '#fde047';
    ctx.font = '800 12px system-ui, sans-serif';
    ctx.fillText(d.label, d.x, 176);
  }

  return configureTexture(canvas);
}

function createBebekRempahSignTexture(): THREE.CanvasTexture | null {
  const res = makeCanvas(512, 320);
  if (!res) return null;
  const { canvas, ctx } = res;

  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(0, 0, 512, 320);
  ctx.strokeStyle = '#dc2626';
  ctx.lineWidth = 8;
  ctx.strokeRect(8, 8, 496, 304);

  // Curved top title "BEBEK REMPAH KALIO"
  ctx.fillStyle = '#b91c1c';
  ctx.font = '900 38px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('BEBEK REMPAH KALIO', 256, 62);

  // Stylized twin rooster/duck silhouettes facing each other
  for (const dir of [-1, 1] as const) {
    const cx = 256 + dir * 72;
    ctx.fillStyle = '#1f2937';
    ctx.beginPath();
    ctx.ellipse(cx, 154, 38, 28, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(cx - dir * 24, 120, 16, 0, Math.PI * 2);
    ctx.fill();
    // Red comb
    ctx.fillStyle = '#dc2626';
    ctx.beginPath();
    ctx.arc(cx - dir * 24, 102, 8, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.fillStyle = '#dc2626';
  ctx.font = '900 32px Georgia, serif';
  ctx.fillText('JOHEN', 256, 228);

  // Red bottom address strip
  ctx.fillStyle = '#b91c1c';
  ctx.fillRect(12, 250, 488, 56);
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 24px system-ui, sans-serif';
  ctx.fillText('Jl. Dipatiukur No. 100 A', 256, 286);

  return configureTexture(canvas);
}

function createKurniaBabehSignTexture(): THREE.CanvasTexture | null {
  const res = makeCanvas(384, 288);
  if (!res) return null;
  const { canvas, ctx } = res;

  // Weathered pale off-white signboard matching Photo 5 ("WARUNG NASI KURNIA BABEH <- 10M [BUKA]")
  const bg = ctx.createLinearGradient(0, 0, 0, 288);
  bg.addColorStop(0, '#dde1e5');
  bg.addColorStop(0.55, '#cfd4da');
  bg.addColorStop(1, '#bcc3cb');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 384, 288);
  ctx.strokeStyle = '#64748b';
  ctx.lineWidth = 6;
  ctx.strokeRect(3, 3, 378, 282);

  // Subtle vertical weathered water streaks
  ctx.fillStyle = 'rgba(71, 85, 105, 0.08)';
  for (let x = 24; x < 368; x += 38) {
    ctx.fillRect(x, 6, 8, 276);
  }

  ctx.fillStyle = '#475569';
  ctx.font = '800 38px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('WARUNG NASI', 192, 58);

  ctx.fillStyle = '#334155';
  ctx.font = '900 54px system-ui, sans-serif';
  ctx.fillText('KURNIA', 192, 134);

  ctx.fillStyle = '#475569';
  ctx.font = '800 44px system-ui, sans-serif';
  ctx.fillText('BABEH', 192, 194);

  // Bottom-left arrow "<- 10M"
  ctx.fillStyle = '#475569';
  ctx.font = '800 30px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('← 10M', 18, 256);

  // Bottom-right dark navy "BUKA" badge (exact Photo 5!)
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(228, 214, 146, 62);
  ctx.fillStyle = '#f8fafc';
  ctx.font = '900 36px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('BUKA', 301, 258);

  return configureTexture(canvas);
}

function createKurniaGraffitiWallTexture(): THREE.CanvasTexture | null {
  const res = makeCanvas(512, 256);
  if (!res) return null;
  const { canvas, ctx } = res;

  // Weathered grey concrete parapet base
  ctx.fillStyle = '#8b8e92';
  ctx.fillRect(0, 0, 512, 256);

  // Colorful blue / cyan / yellow / red Bandung street mural panels (Photo 5!)
  ctx.fillStyle = '#2563eb';
  ctx.fillRect(140, 22, 148, 212);
  ctx.fillStyle = '#38bdf8';
  ctx.beginPath();
  ctx.arc(210, 142, 62, 0, Math.PI * 2);
  ctx.fill();

  // Yellow-gold & crimson floral/sunburst graffiti on left & right bays
  for (const [cx, cy, r] of [
    [76, 146, 54],
    [392, 142, 66],
  ] as const) {
    for (let i = 0; i < 10; i += 1) {
      const ang = (i / 10) * Math.PI * 2;
      ctx.fillStyle = i % 3 === 0 ? '#facc15' : i % 3 === 1 ? '#38bdf8' : '#dc2626';
      ctx.beginPath();
      ctx.ellipse(
        cx + Math.cos(ang) * r * 0.55,
        cy + Math.sin(ang) * r * 0.55,
        r * 0.34,
        r * 0.16,
        ang,
        0,
        Math.PI * 2
      );
      ctx.fill();
    }
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(cx, cy, r * 0.32, 0, Math.PI * 2);
    ctx.fill();
  }

  // Bold black spray-paint outlines
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(28, 180);
  ctx.quadraticCurveTo(96, 48, 172, 168);
  ctx.quadraticCurveTo(234, 62, 314, 184);
  ctx.quadraticCurveTo(392, 54, 484, 178);
  ctx.stroke();

  // Gritty bottom sidewalk splash grime
  const grime = ctx.createLinearGradient(0, 200, 0, 256);
  grime.addColorStop(0, 'rgba(30, 32, 36, 0)');
  grime.addColorStop(1, 'rgba(24, 26, 30, 0.55)');
  ctx.fillStyle = grime;
  ctx.fillRect(0, 200, 512, 56);

  return configureTexture(canvas);
}

function createCuankiHeaderTexture(): THREE.CanvasTexture | null {
  const res = makeCanvas(512, 128);
  if (!res) return null;
  const { canvas, ctx } = res;

  ctx.fillStyle = '#fff7ed';
  ctx.fillRect(0, 0, 512, 128);
  ctx.strokeStyle = '#ea580c';
  ctx.lineWidth = 8;
  ctx.strokeRect(4, 4, 504, 120);

  ctx.fillStyle = '#7c2d12';
  ctx.font = '900 54px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('CUANKI CUAIN', 256, 72);

  ctx.fillStyle = '#ea580c';
  ctx.font = '800 22px system-ui, sans-serif';
  ctx.fillText('BAKSO CUANKI • SIOMAY • BATAGOR KUAH', 256, 108);

  return configureTexture(canvas);
}

function createCakueSignTexture(): THREE.CanvasTexture | null {
  const res = makeCanvas(256, 256);
  if (!res) return null;
  const { canvas, ctx } = res;

  ctx.fillStyle = 'rgba(255, 251, 235, 0.92)';
  ctx.fillRect(0, 0, 256, 256);
  ctx.strokeStyle = '#dc2626';
  ctx.lineWidth = 8;
  ctx.strokeRect(8, 8, 240, 240);

  ctx.fillStyle = '#b91c1c';
  ctx.font = '900 44px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('CAKUE', 128, 88);
  ctx.fillStyle = '#ea580c';
  ctx.font = '900 40px system-ui, sans-serif';
  ctx.fillText('CILOK', 128, 146);
  ctx.fillStyle = '#1e293b';
  ctx.font = '800 24px system-ui, sans-serif';
  ctx.fillText('HANGAT • 5K', 128, 206);

  return configureTexture(canvas);
}

/**
 * Vertical corrugated weathered off-white/grey zinc & asbestos wall texture for Gang Kecil left wall (Photos 1 & 2).
 */
function createAlleyCorrugatedZincWallTexture(): THREE.CanvasTexture | null {
  const res = makeCanvas(512, 512);
  if (!res) return null;
  const { canvas, ctx } = res;

  ctx.fillStyle = '#a2a5a2';
  ctx.fillRect(0, 0, 512, 512);

  // Closely spaced vertical corrugated sheet ribs
  for (let x = 0; x < 512; x += 12) {
    ctx.fillStyle = 'rgba(255, 255, 255, 0.16)';
    ctx.fillRect(x, 0, 4, 512);
    ctx.fillStyle = 'rgba(24, 28, 30, 0.24)';
    ctx.fillRect(x + 6, 0, 5, 512);
  }
  // Vertical panel seam lines
  ctx.fillStyle = 'rgba(18, 22, 24, 0.45)';
  for (const sx of [128, 256, 384]) {
    ctx.fillRect(sx, 0, 4, 512);
  }
  // Rainwater streaks & faint green spray-paint smudges (Photo 2!)
  for (let x = 10; x < 500; x += 28) {
    const h = 160 + ((x * 53) % 240);
    const g = ctx.createLinearGradient(x, 0, x, h);
    g.addColorStop(0, 'rgba(32, 36, 34, 0.34)');
    g.addColorStop(1, 'rgba(32, 36, 34, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(x, 0, 10, h);
  }
  ctx.fillStyle = 'rgba(34, 118, 58, 0.18)';
  ctx.fillRect(145, 230, 62, 110);
  ctx.fillRect(320, 255, 48, 86);
  // Damp dark base splashback
  const damp = ctx.createLinearGradient(0, 380, 0, 512);
  damp.addColorStop(0, 'rgba(26, 28, 26, 0)');
  damp.addColorStop(1, 'rgba(22, 25, 22, 0.62)');
  ctx.fillStyle = damp;
  ctx.fillRect(0, 380, 512, 132);

  const tex = configureTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.repeat.set(2.5, 1);
  return tex;
}

/**
 * Gritty damp stained dark-grey concrete/asphalt floor texture for Gang Kecil (Photos 1 & 2).
 */
function createDirtyAlleyFloorTexture(): THREE.CanvasTexture | null {
  const res = makeCanvas(512, 512);
  if (!res) return null;
  const { canvas, ctx } = res;

  ctx.fillStyle = '#5e6164';
  ctx.fillRect(0, 0, 512, 512);
  let s = 9183;
  const rand = () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
  for (let i = 0; i < 140; i += 1) {
    ctx.fillStyle = i % 3 === 0 ? 'rgba(32, 34, 38, 0.24)' : 'rgba(138, 140, 136, 0.16)';
    ctx.fillRect(rand() * 512, rand() * 512, 22 + rand() * 64, 18 + rand() * 54);
  }
  // Damp dark central drainage track + dusty side edges
  const wet = ctx.createLinearGradient(0, 180, 0, 340);
  wet.addColorStop(0, 'rgba(24, 26, 30, 0)');
  wet.addColorStop(0.5, 'rgba(22, 24, 28, 0.34)');
  wet.addColorStop(1, 'rgba(24, 26, 30, 0)');
  ctx.fillStyle = wet;
  ctx.fillRect(0, 180, 512, 160);
  for (let i = 0; i < 2400; i += 1) {
    ctx.fillStyle = rand() > 0.5 ? 'rgba(24, 26, 28, 0.18)' : 'rgba(195, 195, 190, 0.12)';
    ctx.fillRect(Math.floor(rand() * 512), Math.floor(rand() * 512), 2, 2);
  }
  const tex = configureTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 1);
  return tex;
}

/**
 * Red-framed NSP gang gapura center box with tattered red-and-white 17 Agustusan decorative fringe (Photos 1, 2, 3).
 */
function createNspGapuraFringeTexture(): THREE.CanvasTexture | null {
  const res = makeCanvas(128, 192);
  if (!res) return null;
  const { canvas, ctx } = res;
  ctx.fillStyle = '#0e0f12';
  ctx.fillRect(0, 0, 128, 192);
  // Tattered red & white 17 Agustusan ribbon fringe tassels dangling across top third
  for (let x = 4; x < 124; x += 8) {
    const isRed = (x / 8) % 2 === 0;
    const len = 46 + ((x * 17) % 22);
    ctx.fillStyle = isRed ? '#dc2626' : '#f1f5f9';
    ctx.fillRect(x, 4, 6, len);
    ctx.fillStyle = isRed ? '#f1f5f9' : '#b91c1c';
    ctx.fillRect(x + 1, 4, 3, Math.floor(len * 0.45));
  }
  return configureTexture(canvas);
}

/**
 * Dark kampung warung awning fascia with crisp repeating scalloped white trim along bottom (Photo 2 inside gang).
 */
function createNspGangScallopedAwningTexture(): THREE.CanvasTexture | null {
  const res = makeCanvas(256, 64);
  if (!res) return null;
  const { canvas, ctx } = res;
  ctx.clearRect(0, 0, 256, 64);
  ctx.fillStyle = '#252926';
  ctx.fillRect(0, 0, 256, 44);
  ctx.fillStyle = '#e5e7eb';
  for (let x = 16; x < 256; x += 32) {
    ctx.beginPath();
    ctx.arc(x, 44, 15, 0, Math.PI);
    ctx.fill();
  }
  return configureTexture(canvas);
}

/**
 * Dark mossy Bandung river-stone masonry ("batu kali") for the sloping left retaining wall under NSP stairs (Photos 1 & 2).
 */
function createDarkRiverStoneWallTexture(): THREE.CanvasTexture | null {
  const res = makeCanvas(256, 256);
  if (!res) return null;
  const { canvas, ctx } = res;
  ctx.fillStyle = '#5c5e5a';
  ctx.fillRect(0, 0, 256, 256);
  let s = 5147;
  const rand = () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
  for (let row = 0; row < 10; row += 1) {
    const y = row * 26;
    for (let col = 0; col < 7; col += 1) {
      const x = col * 38 + (row % 2) * 18;
      ctx.fillStyle = rand() > 0.4 ? '#2b2d2b' : '#3a3d38';
      ctx.beginPath();
      ctx.ellipse(x + 16, y + 12, 15 + rand() * 4, 10 + rand() * 3, (rand() - 0.5) * 0.25, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  const tex = configureTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 1.5);
  return tex;
}

/**
 * Procedural fallback matching Image 1 "WARKOP SUKA RASA" green/yellow/red banner (replaced at runtime by poster_warkop_suka_rasa.jpg).
 */
function createWarkopSukaRasaBannerTexture(): THREE.CanvasTexture | null {
  const res = makeCanvas(1024, 256);
  if (!res) return null;
  const { canvas, ctx } = res;
  ctx.fillStyle = '#1d8a38';
  ctx.fillRect(0, 0, 1024, 256);
  // Bright yellow middle tagline bar
  ctx.fillStyle = '#facc15';
  ctx.fillRect(0, 108, 1024, 34);

  // Huge red-with-white-and-dark-green-outline header "WARKOP SUKA RASA"
  ctx.textAlign = 'center';
  ctx.font = '900 84px "Segoe UI", Arial, sans-serif';
  ctx.lineWidth = 12;
  ctx.strokeStyle = '#0f3f1d';
  ctx.strokeText('WARKOP SUKA RASA', 512, 86);
  ctx.lineWidth = 6;
  ctx.strokeStyle = '#ffffff';
  ctx.strokeText('WARKOP SUKA RASA', 512, 86);
  ctx.fillStyle = '#dc2626';
  ctx.fillText('WARKOP SUKA RASA', 512, 86);

  // Yellow bar texts
  ctx.font = '900 22px "Segoe UI", Arial, sans-serif';
  ctx.fillStyle = '#14532d';
  ctx.textAlign = 'left';
  ctx.fillText('BUKA 24 JAM', 28, 132);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#dc2626';
  ctx.fillText('HARGA HEMAT RASA NIKMAT', 512, 132);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#14532d';
  ctx.fillText('DIPATIUKUR 01', 996, 132);

  // 4 crisp white bulleted menu columns
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 18px "Segoe UI", Arial, sans-serif';
  const cols = [
    ['• INDOMIE', '• MIE TEK - TEK', '• MIE DOK - DOK', '• MAGELANGAN'],
    ['• NASI TELUR', '• NASI OMLET', '• NASI KORNET', '• NASI ORAK ARIK'],
    ['• NASI SARDEN', '• NASI GORENG', '• AYAM GEPREK', '• PAKET HEMAT'],
    ['• ANEKA KOPI, SUSU', '• MILO, BENGBENG', '• NUTRISARI, JOSSU', '• MINUMAN DINGIN LAINNYA'],
  ];
  const colXs = [28, 232, 444, 650];
  cols.forEach((items, ci) => {
    items.forEach((txt, ri) => {
      ctx.fillText(txt, colXs[ci], 170 + ri * 23);
    });
  });
  return configureTexture(canvas);
}

/**
 * Square crimson-red hanging sign with white inner border ("WARKOP / SUKA RASA", Photos 2 & 3).
 */
function createWarkopRedHangingSignTexture(): THREE.CanvasTexture | null {
  const res = makeCanvas(256, 192);
  if (!res) return null;
  const { canvas, ctx } = res;
  ctx.fillStyle = '#9b2c2c';
  ctx.fillRect(0, 0, 256, 192);
  ctx.strokeStyle = '#f8fafc';
  ctx.lineWidth = 6;
  ctx.strokeRect(10, 10, 236, 172);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#f8fafc';
  ctx.font = '900 42px "Segoe UI", Arial, sans-serif';
  ctx.fillText('WARKOP', 128, 76);
  ctx.fillRect(36, 98, 184, 4);
  ctx.font = '800 34px "Segoe UI", Arial, sans-serif';
  ctx.fillText('SUKA RASA', 128, 148);
  return configureTexture(canvas);
}

function createWeatheredAlleyConcreteTexture(): THREE.CanvasTexture | null {
  const res = makeCanvas(512, 256);
  if (!res) return null;
  const { canvas, ctx } = res;

  // Base aged Bandung street concrete plaster
  ctx.fillStyle = '#97948c';
  ctx.fillRect(0, 0, 512, 256);

  // Subtle vertical rainwater streaks & grime
  for (let x = 0; x < 512; x += 14) {
    const alpha = 0.05 + ((x * 37) % 10) * 0.012;
    ctx.fillStyle = `rgba(42, 44, 38, ${alpha.toFixed(3)})`;
    ctx.fillRect(x, 0, 6 + (x % 5), 140 + ((x * 19) % 116));
  }
  // Damp mossy lower splash zone
  const damp = ctx.createLinearGradient(0, 165, 0, 256);
  damp.addColorStop(0, 'rgba(54, 62, 46, 0)');
  damp.addColorStop(1, 'rgba(42, 50, 36, 0.55)');
  ctx.fillStyle = damp;
  ctx.fillRect(0, 165, 512, 91);

  // Subtle street tags / faded stencil graffiti on lower concrete wall (Photos 1 & 2)
  ctx.save();
  ctx.strokeStyle = 'rgba(24, 24, 27, 0.55)';
  ctx.lineWidth = 4;
  ctx.font = 'italic 900 28px Georgia, serif';
  ctx.fillStyle = 'rgba(30, 30, 34, 0.48)';
  ctx.fillText('DU-100', 44, 152);
  ctx.fillStyle = 'rgba(202, 138, 4, 0.35)';
  ctx.fillText('BDG', 210, 178);
  ctx.fillStyle = 'rgba(24, 24, 27, 0.45)';
  ctx.fillText('KRN', 355, 148);
  ctx.restore();

  return configureTexture(canvas);
}

function createSpesialSambalBannerTexture(): THREE.CanvasTexture | null {
  const res = makeCanvas(512, 384);
  if (!res) return null;
  const { canvas, ctx } = res;

  // Vibrant deep red background with yellow trim (Photo 3 right banner!)
  ctx.fillStyle = '#c81e1e';
  ctx.fillRect(0, 0, 512, 384);
  ctx.strokeStyle = '#facc15';
  ctx.lineWidth = 6;
  ctx.strokeRect(5, 5, 502, 374);

  // Top 3 plated dishes: IGA BAKAR KALIO | CUMI BAKAR | UDANG CRISPY
  const dishes = [
    { cx: 90, title: 'IGA BAKAR KALIO', fill: '#7c2d12' },
    { cx: 256, title: 'CUMI BAKAR', fill: '#9a3412' },
    { cx: 422, title: 'UDANG CRISPY', fill: '#d97706' },
  ];
  for (const d of dishes) {
    ctx.fillStyle = '#fef3c7';
    ctx.fillRect(d.cx - 72, 20, 144, 118);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(d.cx, 78, 46, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.arc(d.cx - 14, 78, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = d.fill;
    ctx.beginPath();
    ctx.arc(d.cx + 16, 76, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#16a34a';
    ctx.beginPath();
    ctx.arc(d.cx + 4, 102, 10, 0, Math.PI * 2);
    ctx.fill();

    // Red-gold ribbon label
    ctx.fillStyle = '#991b1b';
    ctx.fillRect(d.cx - 72, 134, 144, 24);
    ctx.fillStyle = '#fde047';
    ctx.font = '900 13px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(d.title, d.cx, 151);
  }

  // "SPESIAL SAMBAL" heading
  ctx.fillStyle = '#fde047';
  ctx.font = '900 32px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('SPESIAL SAMBAL', 256, 204);

  // 2-column sambal menu list
  const leftSambals = ['• SAMBAL MERAH', '• SAMBAL IJO', '• KAREDOK LEUNCA', '• SAMBAL TOMAT'];
  const rightSambals = ['• SAMBAL TERASI', '• SAMBAL GURIH', '• SAMBAL TEMPE'];
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 22px system-ui, sans-serif';
  ctx.textAlign = 'left';
  leftSambals.forEach((s, i) => {
    ctx.fillText(s, 30, 246 + i * 32);
  });
  rightSambals.forEach((s, i) => {
    ctx.fillText(s, 274, 246 + i * 32);
  });

  return configureTexture(canvas);
}

function createAcCondenserFrontTexture(): THREE.CanvasTexture | null {
  const res = makeCanvas(256, 192);
  if (!res) return null;
  const { canvas, ctx } = res;

  ctx.fillStyle = '#e7e5e0';
  ctx.fillRect(0, 0, 256, 192);
  ctx.strokeStyle = '#94a3b8';
  ctx.lineWidth = 4;
  ctx.strokeRect(4, 4, 248, 184);

  // Circular dark fan grille (left 2/3)
  ctx.fillStyle = '#27272a';
  ctx.beginPath();
  ctx.arc(96, 98, 66, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#d4d4d8';
  ctx.lineWidth = 3;
  for (let r = 18; r <= 62; r += 11) {
    ctx.beginPath();
    ctx.arc(96, 98, r, 0, Math.PI * 2);
    ctx.stroke();
  }
  // Horizontal grille louvers across fan
  ctx.strokeStyle = '#52525b';
  ctx.lineWidth = 2;
  for (let y = 38; y <= 158; y += 12) {
    ctx.beginPath();
    ctx.moveTo(32, y);
    ctx.lineTo(160, y);
    ctx.stroke();
  }

  // Right-side brand badge & service panel seam
  ctx.strokeStyle = '#a1a1aa';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(176, 12);
  ctx.lineTo(176, 180);
  ctx.stroke();
  ctx.fillStyle = '#334155';
  ctx.fillRect(194, 34, 42, 12);
  ctx.fillStyle = '#9ca3af';
  for (let y = 96; y <= 156; y += 10) {
    ctx.fillRect(190, y, 48, 4);
  }

  return configureTexture(canvas);
}

function createOpenSignTexture(): THREE.CanvasTexture | null {
  const res = makeCanvas(256, 96);
  if (!res) return null;
  const { canvas, ctx } = res;

  ctx.fillStyle = '#18181b';
  ctx.fillRect(0, 0, 256, 96);
  ctx.strokeStyle = '#52525b';
  ctx.lineWidth = 4;
  ctx.strokeRect(4, 4, 248, 88);
  ctx.fillStyle = '#f8fafc';
  ctx.font = '800 38px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('O P E N', 128, 50);

  return configureTexture(canvas);
}

function createAlleySunburstMuralTexture(): THREE.CanvasTexture | null {
  const res = makeCanvas(256, 256);
  if (!res) return null;
  const { canvas, ctx } = res;

  // Dark weathered volcanic stone backing
  ctx.fillStyle = '#36393d';
  ctx.fillRect(0, 0, 256, 256);

  // Colorful blue / cyan / orange sunburst floral street mural on lower stone cheek (exact gang photo!)
  const cx = 128;
  const cy = 148;
  for (let i = 0; i < 12; i += 1) {
    const ang = (i / 12) * Math.PI * 2;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(ang);
    ctx.fillStyle = i % 2 === 0 ? '#38bdf8' : '#f97316';
    ctx.beginPath();
    ctx.ellipse(0, -64, 18, 36, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.restore();
  }
  ctx.fillStyle = '#fde047';
  ctx.beginPath();
  ctx.arc(cx, cy, 38, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 5;
  ctx.stroke();
  ctx.fillStyle = '#0284c7';
  ctx.beginPath();
  ctx.arc(cx, cy, 18, 0, Math.PI * 2);
  ctx.fill();

  return configureTexture(canvas);
}

function createDilarangParkirPlaqueTexture(): THREE.CanvasTexture | null {
  const res = makeCanvas(256, 160);
  if (!res) return null;
  const { canvas, ctx } = res;

  ctx.fillStyle = '#d6d4ce';
  ctx.fillRect(0, 0, 256, 160);
  ctx.strokeStyle = '#52525b';
  ctx.lineWidth = 5;
  ctx.strokeRect(6, 6, 244, 148);
  ctx.fillStyle = '#1f2937';
  ctx.font = '900 26px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('DILARANG PARKIR', 128, 68);
  ctx.fillStyle = '#991b1b';
  ctx.font = '800 18px system-ui, sans-serif';
  ctx.fillText('AKSES GANG WARGA', 128, 114);

  return configureTexture(canvas);
}

function createKostNspSignTexture(): THREE.CanvasTexture | null {
  const res = makeCanvas(512, 384);
  if (!res) return null;
  const { canvas, ctx } = res;

  // Transparent background so the black vertical steel security bars show cleanly behind the signage!
  ctx.clearRect(0, 0, 512, 384);

  // Bold crisp white "KOST PREMIUM" header with dark drop shadow
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '900 46px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(10, 12, 16, 0.88)';
  ctx.fillText('KOST PREMIUM', 260, 74);
  ctx.strokeStyle = '#111827';
  ctx.lineWidth = 6;
  ctx.strokeText('KOST PREMIUM', 256, 70);
  ctx.fillStyle = '#f8fafc';
  ctx.fillText('KOST PREMIUM', 256, 70);

  // Giant bold crimson-red stylized "NSP" monogram logo (Photos 1, 2, 4, 5!)
  ctx.font = 'italic 900 132px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(12, 10, 10, 0.82)';
  ctx.fillText('NSP', 262, 174);
  ctx.strokeStyle = '#7f1d1d';
  ctx.lineWidth = 8;
  ctx.strokeText('NSP', 256, 168);
  ctx.fillStyle = '#dc2626';
  ctx.fillText('NSP', 256, 168);

  // Two crisp rounded white horizontal pill badges below: TLP & WA
  const pills = [
    { y: 258, text: 'TLP (022) 2500482' },
    { y: 318, text: 'WA 081221006554' },
  ];
  for (const p of pills) {
    ctx.fillStyle = '#f1f5f9';
    ctx.beginPath();
    ctx.roundRect(62, p.y - 24, 388, 48, 22);
    ctx.fill();
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = '#0f172a';
    ctx.font = '900 30px system-ui, sans-serif';
    ctx.fillText(p.text, 256, p.y + 2);
  }

  return configureTexture(canvas);
}

function createRealmePosterTexture(): THREE.CanvasTexture | null {
  const res = makeCanvas(256, 384);
  if (!res) return null;
  const { canvas, ctx } = res;

  // Light cool-grey studio background
  ctx.fillStyle = '#e5e7eb';
  ctx.fillRect(0, 0, 256, 384);
  // Signature realme yellow top bar
  ctx.fillStyle = '#facc15';
  ctx.fillRect(0, 0, 256, 56);
  ctx.fillStyle = '#111827';
  ctx.font = '900 36px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('realme', 128, 40);

  // Stylized dark-green jacket portrait silhouette holding phone (Photos 1, 2, 4!)
  ctx.fillStyle = '#1f2937';
  ctx.beginPath();
  ctx.arc(134, 152, 42, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f3d2b3';
  ctx.beginPath();
  ctx.arc(134, 158, 34, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#1e3a2f';
  ctx.beginPath();
  ctx.roundRect(52, 200, 164, 122, 28);
  ctx.fill();
  // Smartphone held up in center
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(102, 212, 42, 74);
  ctx.strokeStyle = '#facc15';
  ctx.lineWidth = 3;
  ctx.strokeRect(102, 212, 42, 74);

  // Bottom model caption strip
  ctx.fillStyle = '#d1d5db';
  ctx.fillRect(0, 326, 256, 58);
  ctx.fillStyle = '#1f2937';
  ctx.font = '800 22px system-ui, sans-serif';
  ctx.fillText('realme 11 Pro', 128, 362);

  return configureTexture(canvas);
}

export function buildUnikomNorthNeighborBlock(
  options: UnikomNorthNeighborOptions
): UnikomNorthNeighborHandle {
  const SW_Y = options.groundY;
  const group = new THREE.Group();
  group.name = 'UnikomSmartNorthNeighborBlock';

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
    castShadow = false
  ): THREE.Mesh => {
    const mesh = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w, h, d)), mat);
    mesh.position.set(x, y, z);
    mesh.castShadow = castShadow;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  };

  // Materials
  const concreteFloorMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xa8a59e, roughness: 0.92 }));
  const weatheredAlleyTex = trackTex(createWeatheredAlleyConcreteTexture());
  const weatheredWallMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: weatheredAlleyTex ?? undefined,
      roughness: 0.94,
    })
  );
  const polycarbCanopyMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0x334155,
      roughness: 0.22,
      metalness: 0.1,
      transparent: true,
      opacity: 0.44,
    })
  );
  const smokedMeshMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0x18181b,
      roughness: 0.55,
      metalness: 0.18,
      transparent: true,
      opacity: 0.52,
    })
  );
  const nnBotanicalLeafTex = createBotanicalLeafClusterTexture();
  if (nnBotanicalLeafTex) trackTex(nnBotanicalLeafTex);
  const darkFoliageMat = trackMat(createBotanicalFoliageMaterial(nnBotanicalLeafTex, 0x628c50, 0.86));
  const lightAluShutterMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x9ca3af, roughness: 0.42, metalness: 0.52 })
  );
  const acBodyMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xe6e4df, roughness: 0.58 }));
  const acFrontMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: trackTex(createAcCondenserFrontTexture()) ?? undefined,
      roughness: 0.48,
    })
  );
  const spesialSambalMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: trackTex(createSpesialSambalBannerTexture()) ?? undefined,
      roughness: 0.46,
    })
  );
  const whiteStuccoMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xedece8, roughness: 0.78 }));
  const crispWhiteMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xf4f6f8, roughness: 0.62 }));
  const beigeTileWallMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xd6d1c6, roughness: 0.74 }));
  const silverAcpMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xa7aeb8, roughness: 0.36, metalness: 0.42 })
  );
  const darkMetalMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x262a30, roughness: 0.48, metalness: 0.58 })
  );
  const darkCharcoalMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x1e2228, roughness: 0.62, metalness: 0.25 })
  );
  const navyShutterMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x1e3a5f, roughness: 0.52, metalness: 0.48 })
  );
  const orangeSteelMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xea580c, roughness: 0.46, metalness: 0.36 })
  );
  const royalBluePoleMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.42, metalness: 0.45 })
  );
  const woodWarmMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x9a6434, roughness: 0.78 }));
  const woodLightMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xd4a373, roughness: 0.72 }));
  const zincRoofMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.42, metalness: 0.55 })
  );
  const glassPaneMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0x1e293b,
      roughness: 0.14,
      metalness: 0.18,
      transparent: true,
      opacity: 0.46,
    })
  );
  const mirrorMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.12, metalness: 0.85 })
  );
  const warmGlowMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfff7ed,
      emissive: 0xfef08a,
      emissiveIntensity: 1.5,
      roughness: 0.25,
    })
  );
  const haraldPierMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x35373b, roughness: 0.82 }));
  const haraldDarkInteriorMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x141518, roughness: 0.85 }));
  const haraldSlateFloorMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x2a2d32, roughness: 0.78 }));
  const haraldGlossyGlassMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0x0b0f17,
      roughness: 0.08,
      metalness: 0.35,
      transparent: true,
      opacity: 0.56,
    })
  );
  const haraldHaloGlowMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: 0xf8fafc,
      emissiveIntensity: 2.2,
      roughness: 0.2,
    })
  );
  const chromeHandleMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.16, metalness: 0.92 })
  );
  const openSignMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: trackTex(createOpenSignTexture()) ?? undefined,
      roughness: 0.42,
    })
  );
  const darkGreenSteelMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x2d3e2e, roughness: 0.56, metalness: 0.42 })
  );
  const darkVolcanicStoneMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x3b3e42, roughness: 0.94 })
  );
  const alleySunburstMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: trackTex(createAlleySunburstMuralTexture()) ?? undefined,
      roughness: 0.88,
    })
  );
  const dilarangParkirMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: trackTex(createDilarangParkirPlaqueTexture()) ?? undefined,
      roughness: 0.72,
    })
  );

  // Signage materials
  const haraldFacadeTex = trackTex(createHaraldMainFacadeTexture());
  const haraldFacadeMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: haraldFacadeTex ?? undefined,
      roughness: 0.48,
    })
  );
  const dimsumBannerMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: trackTex(createAnekaDimsumBannerTexture()) ?? undefined,
      roughness: 0.46,
    })
  );
  const paketKenyangMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: trackTex(createPaketKenyangBannerTexture()) ?? undefined,
      roughness: 0.48,
    })
  );
  const bebekSignMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: trackTex(createBebekRempahSignTexture()) ?? undefined,
      roughness: 0.44,
    })
  );
  const kurniaSignMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: trackTex(createKurniaBabehSignTexture()) ?? undefined,
      roughness: 0.48,
    })
  );
  const kurniaGraffitiWallMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: trackTex(createKurniaGraffitiWallTexture()) ?? undefined,
      roughness: 0.86,
    })
  );
  const cuankiFallbackTex = trackTex(createCuankiHeaderTexture());
  const cuankiHeaderMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: cuankiFallbackTex ?? undefined,
      roughness: 0.48,
    })
  );
  const cuankiSideMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: cuankiFallbackTex ?? undefined,
      roughness: 0.48,
    })
  );
  const cakueSignMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: trackTex(createCakueSignTexture()) ?? undefined,
      roughness: 0.48,
    })
  );

  // =========================================================================
  // 1. GANG KECIL BESIDE UNIKOM SMART BUILDING (z = -123.15 .. -126.10, wide open mouth at z = -123.40..-125.00!)
  //    1:1 Photo-matched: corrugated weathered zinc left wall, organic volcanic-rock planter + double CCTV +
  //    sunburst mural, rusted portal lintel, diagonal steel truss, open right shutter, & streaky white dead-end door!
  // =========================================================================
  const alleyGroup = new THREE.Group();
  alleyGroup.name = 'UnikomNorthSmallAlley';

  const corrugatedZincTex = trackTex(createAlleyCorrugatedZincWallTexture());
  const corrugatedZincWallMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: corrugatedZincTex ?? undefined,
      roughness: 0.78,
      metalness: 0.24,
    })
  );
  const dirtyAlleyFloorTex = trackTex(createDirtyAlleyFloorTexture());
  const dirtyAlleyFloorMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: dirtyAlleyFloorTex ?? undefined,
      roughness: 0.94,
      metalness: 0.02,
    })
  );
  const rustedLintelMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x5c3622, roughness: 0.86, metalness: 0.35 })
  );

  // Gritty stained concrete/asphalt alley lane going West (-X) into gang
  addBox(alleyGroup, 10.6, 0.12, 2.95, -52.5, SW_Y - 0.06, -124.62, dirtyAlleyFloorMat);
  // Subtle dark drainage gutter curbs on both edges of open alley lane
  addBox(alleyGroup, 9.6, 0.06, 0.14, -52.4, SW_Y + 0.02, -123.28, darkCharcoalMat);
  addBox(alleyGroup, 9.6, 0.06, 0.14, -52.4, SW_Y + 0.02, -125.18, darkCharcoalMat);

  // Tall weathered vertical corrugated zinc/asbestos South alley wall (h = 4.2m, z = -123.28) + dark-green vertical I-beam posts
  addBox(alleyGroup, 8.2, 4.2, 0.2, -52.5, SW_Y + 2.1, -123.28, corrugatedZincWallMat, true);
  for (const wx of [-48.65, -50.6, -52.8, -55.0]) {
    addBox(alleyGroup, 0.09, 4.22, 0.24, wx, SW_Y + 2.1, -123.3, darkGreenSteelMat);
  }
  // Small white "DILARANG PARKIR" notice plaque mounted on left/South alley wall facing North into gang
  const parkirFace = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.62, 0.38)), dilarangParkirMat);
  parkirFace.position.set(-50.6, SW_Y + 2.05, -123.4);
  parkirFace.rotation.y = Math.PI;
  alleyGroup.add(parkirFace);

  // Front-left sculpted organic dark volcanic-rock retaining pillar & curved flowerbed planter + colorful sunburst mural + double CCTV (Photos 4 & 5!)
  // Extended smoothly South to local z = -122.30 (world z = -123.70) so it hugs flush behind the UNIKOM OUT totem with ZERO gap!
  addBox(alleyGroup, 0.88, 0.86, 1.28, -47.92, SW_Y + 0.43, -122.94, darkVolcanicStoneMat, true);
  addBox(alleyGroup, 0.44, 2.92, 0.36, -48.32, SW_Y + 1.46, -123.34, darkVolcanicStoneMat, true);
  const boulderGeo = trackGeo(new THREE.DodecahedronGeometry(0.26, 0));
  for (const [bx, by, bz, sx, sy, sz] of [
    [-47.64, 0.32, -123.24, 1.15, 0.85, 0.9],
    [-47.88, 0.62, -123.16, 1.05, 0.8, 0.85],
    [-48.12, 0.96, -123.22, 1.1, 0.95, 0.85],
    [-48.26, 1.45, -123.2, 1.0, 1.1, 0.82],
    [-48.28, 1.98, -123.18, 0.95, 1.05, 0.8],
    [-48.26, 2.48, -123.22, 0.92, 1.0, 0.78],
    [-48.22, 2.86, -123.24, 0.85, 0.88, 0.75],
    [-47.72, 0.48, -123.54, 0.9, 0.82, 0.72],
    [-47.66, 0.44, -122.74, 1.08, 0.86, 0.96],
    [-47.88, 0.62, -122.46, 1.02, 0.82, 0.92],
    [-48.16, 0.72, -122.62, 0.98, 0.85, 0.88],
    [-47.62, 0.36, -122.42, 0.92, 0.74, 0.84],
  ] as const) {
    const bld = new THREE.Mesh(boulderGeo, darkVolcanicStoneMat);
    bld.position.set(bx, SW_Y + by, bz);
    bld.scale.set(sx, sy, sz);
    bld.rotation.set(by * 0.7, bx * 0.5, bz * 0.3);
    alleyGroup.add(bld);
  }
  const muralFace = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.68, 0.72)), alleySunburstMat);
  muralFace.position.set(-47.98, SW_Y + 0.5, -123.58);
  muralFace.rotation.y = Math.PI;
  alleyGroup.add(muralFace);

  // Double white bullet CCTV security cameras on pipe arm jutting from top of volcanic-rock pillar (Photo 1 top-left!)
  addBox(alleyGroup, 0.55, 0.035, 0.035, -48.18, SW_Y + 3.16, -123.28, crispWhiteMat);
  const cctvGeo = trackGeo(new THREE.CylinderGeometry(0.042, 0.045, 0.16, 8));
  for (const [cy, ry] of [
    [3.12, 0.35],
    [2.98, -0.25],
  ] as const) {
    const cam = new THREE.Mesh(cctvGeo, crispWhiteMat);
    cam.position.set(-47.92, SW_Y + cy, -123.28);
    cam.rotation.set(0, ry, Math.PI / 2 - 0.18);
    alleyGroup.add(cam);
  }

  // Tall narrow weathered concrete portal archway + rusted top-left lintel bracket framing gang mouth (z = -123.42..-125.16)
  addBox(alleyGroup, 0.26, 3.28, 0.26, -48.5, SW_Y + 1.64, -123.44, weatheredWallMat, true);
  addBox(alleyGroup, 0.26, 3.28, 0.26, -48.5, SW_Y + 1.64, -125.16, weatheredWallMat, true);
  addBox(alleyGroup, 0.28, 0.24, 2.02, -48.5, SW_Y + 3.22, -124.3, weatheredWallMat, true);
  addBox(alleyGroup, 0.3, 0.12, 0.36, -48.46, SW_Y + 3.2, -123.48, rustedLintelMat);

  // Overhead dark-green steel billboard support truss beams + diagonal bracing crossing above the gang (y = 3.55..4.18m)
  for (let tx = -48.6; tx >= -55.8; tx -= 1.8) {
    addBox(alleyGroup, 0.1, 0.12, 2.2, tx, SW_Y + 3.55, -124.25, darkGreenSteelMat);
    addBox(alleyGroup, 0.08, 0.08, 2.2, tx, SW_Y + 4.18, -124.25, darkGreenSteelMat);
    if (tx > -55.5) {
      const brace = addBox(alleyGroup, 0.06, 0.85, 0.06, tx - 0.9, SW_Y + 3.86, -123.42, darkGreenSteelMat);
      brace.rotation.z = 0.72;
    }
  }
  for (const tz of [-123.42, -125.12]) {
    addBox(alleyGroup, 7.6, 0.12, 0.1, -52.2, SW_Y + 3.55, tz, darkGreenSteelMat);
    addBox(alleyGroup, 7.6, 0.1, 0.08, -52.2, SW_Y + 4.18, tz, darkGreenSteelMat);
  }

  // Right/North pillar vertical white PVC drain pipes + bottom elbows + protruding open dark window shutter (Photos 1 & 2!)
  const pvcPipeGeo = trackGeo(new THREE.CylinderGeometry(0.032, 0.032, 2.75, 8));
  for (const px of [-48.68, -48.88]) {
    const pipe = new THREE.Mesh(pvcPipeGeo, crispWhiteMat);
    pipe.position.set(px, SW_Y + 1.38, -125.12);
    alleyGroup.add(pipe);
    addBox(alleyGroup, 0.07, 0.07, 0.14, px, SW_Y + 0.24, -125.08, crispWhiteMat);
  }
  addBox(alleyGroup, 0.26, 0.92, 0.28, -48.35, SW_Y + 0.46, -125.22, weatheredWallMat, true);
  // Open weathered shutter frame jutting slightly from right concrete wall (Photo 2 right edge)
  addBox(alleyGroup, 0.54, 0.96, 0.1, -48.92, SW_Y + 1.68, -125.08, weatheredWallMat);
  addBox(alleyGroup, 0.44, 0.84, 0.12, -48.92, SW_Y + 1.68, -125.08, darkCharcoalMat);

  // 4-pin steel electrical insulator wire rack jutting from top of right concrete pillar
  addBox(alleyGroup, 0.06, 0.95, 0.06, -48.24, SW_Y + 3.45, -125.18, darkMetalMat);
  addBox(alleyGroup, 0.14, 0.05, 0.62, -48.2, SW_Y + 3.85, -125.32, darkMetalMat);
  for (let pin = 0; pin < 4; pin += 1) {
    const ins = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.032, 0.032, 0.09, 6)), crispWhiteMat);
    ins.position.set(-48.14, SW_Y + 3.92, -125.08 - pin * 0.15);
    alleyGroup.add(ins);
  }
  // Trailing leafy botanical vine clusters cascading along the UNIKOM volcanic-rock planter & gang portal
  const vineGeo = trackGeo(createCrossedBotanicalCardGeometry(0.56));
  for (const [vx, vy, vz, sc] of [
    [-48.4, 2.92, -123.25, 1.05],
    [-48.95, 2.74, -123.28, 0.9],
    [-47.88, 1.05, -123.36, 0.78],
    [-48.12, 1.65, -123.24, 0.72],
    [-47.82, 0.96, -122.88, 0.74],
    [-47.96, 0.94, -122.58, 0.68],
  ] as const) {
    const vine = new THREE.Mesh(vineGeo, darkFoliageMat);
    vine.position.set(vx, SW_Y + vy, vz);
    vine.scale.set(sc * 1.2, sc * 0.85, sc * 0.75);
    vine.rotation.y = vy * 1.4;
    alleyGroup.add(vine);
  }

  // Back alley weathered streaky off-white metal dead-end gate door + signature black T-bar latch handle (x = -55.8, Photos 1 & 2!)
  addBox(alleyGroup, 0.24, 3.85, 2.95, -55.9, SW_Y + 1.925, -124.62, weatheredWallMat, true);
  addBox(alleyGroup, 0.08, 2.65, 1.28, -55.74, SW_Y + 1.325, -124.38, corrugatedZincWallMat);
  addBox(alleyGroup, 0.09, 2.68, 0.06, -55.72, SW_Y + 1.34, -125.02, darkCharcoalMat);
  addBox(alleyGroup, 0.09, 2.68, 0.06, -55.72, SW_Y + 1.34, -123.74, darkCharcoalMat);
  // Signature black horizontal T-bar latch handle visible straight down the gang (Photos 1 & 2!)
  addBox(alleyGroup, 0.06, 0.05, 0.34, -55.66, SW_Y + 1.28, -124.22, darkCharcoalMat);
  addBox(alleyGroup, 0.06, 0.24, 0.04, -55.66, SW_Y + 1.16, -124.16, darkCharcoalMat);
  // Overhead alley utility lamp mounted along gang wall
  addBox(alleyGroup, 0.08, 0.08, 0.72, -52.2, SW_Y + 3.25, -123.62, darkMetalMat);
  addBox(alleyGroup, 0.28, 0.09, 0.28, -52.2, SW_Y + 3.18, -123.96, warmGlowMat);

  // Weathered white "WARUNG NASI KURNIA BABEH <- 10M [BUKA]" signboard mounted on RIGHT/North side pillar (Photo 5!)
  addBox(alleyGroup, 0.08, 1.18, 1.18, -48.22, SW_Y + 1.98, -125.58, darkMetalMat);
  const kurniaFace = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(1.1, 1.1)), kurniaSignMat);
  kurniaFace.position.set(-48.17, SW_Y + 1.98, -125.58);
  kurniaFace.rotation.y = Math.PI / 2;
  alleyGroup.add(kurniaFace);
  // Iconic colorful street-graffiti low concrete parapet wall right beneath Kurnia Babeh sign (Photo 5!)
  addBox(alleyGroup, 0.24, 0.86, 1.14, -48.24, SW_Y + 0.43, -125.8, weatheredWallMat, true);
  const kurniaGraffitiFace = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(1.12, 0.82)), kurniaGraffitiWallMat);
  kurniaGraffitiFace.position.set(-48.11, SW_Y + 0.43, -125.8);
  kurniaGraffitiFace.rotation.y = Math.PI / 2;
  alleyGroup.add(kurniaGraffitiFace);
  group.add(alleyGroup);

  // =========================================================================
  // 2. CONCRETE FORECOURT APRON & 3-STORY COMMERCIAL BUILDING (z = -126.1..-134.9)
  // =========================================================================
  // Concrete parking apron in front of Eatery & Harald Barbershop (x = -49.8..-47.2)
  addBox(group, 2.6, 0.12, 8.85, -48.5, SW_Y - 0.06, -130.5, concreteFloorMat);

  // Main 3-story structural mass (x = -62.4..-49.8, z = -126.1..-134.9, h = 14.1m)
  // Set back wall slightly at x = -51.45 on Floors 2 & 3 to form authentic recessed open balconies
  addBox(group, 11.0, 14.1, 8.8, -56.9, SW_Y + 7.05, -130.5, whiteStuccoMat, true);
  // Side wing walls bounding South (-126.15) & North (-134.85) edges out to x = -49.75
  addBox(group, 1.85, 14.1, 0.28, -50.62, SW_Y + 7.05, -126.24, whiteStuccoMat, true);
  addBox(group, 1.85, 14.1, 0.28, -50.62, SW_Y + 7.05, -134.76, whiteStuccoMat, true);

  // Top silver-grey vertical-seamed ACP parapet fascia (y = 11.7..14.1m — Photos 1 & 3!)
  addBox(group, 1.92, 2.45, 8.88, -50.56, SW_Y + 12.92, -130.5, silverAcpMat, true);
  for (let sz = -134.4; sz <= -126.5; sz += 1.12) {
    addBox(group, 0.05, 2.46, 0.04, -49.59, SW_Y + 12.92, sz, darkCharcoalMat);
  }
  addBox(group, 0.18, 0.12, 8.92, -49.64, SW_Y + 11.72, -130.5, darkMetalMat);

  // 4 Vertical white concrete architectural pilasters framing the 3 facade bays
  for (const pz of [-126.28, -129.58, -132.55, -134.72]) {
    addBox(group, 0.38, 11.75, 0.34, -49.74, SW_Y + 5.88, pz, crispWhiteMat, true);
  }

  // Floors 2 & 3 Recessed Balcony Slabs, Beige Tiled Walls, Sliding Windows & Steel Railings
  for (const floorY of [4.95, 8.35]) {
    // Balcony concrete floor slab extending to front plane
    addBox(group, 1.85, 0.28, 8.6, -50.6, SW_Y + floorY, -130.5, crispWhiteMat);
    // Warm recessed soffit lights under ceiling slab
    for (const lz of [-127.9, -131.05, -133.65]) {
      addBox(group, 0.32, 0.04, 0.32, -50.45, SW_Y + floorY + 3.12, lz, warmGlowMat);
    }
    // Recessed beige-tiled gallery wall
    addBox(group, 0.12, 3.05, 8.4, -51.4, SW_Y + floorY + 1.65, -130.5, beigeTileWallMat);

    // 3 Balcony bays: sliding glass windows + concrete sunhoods
    const bayCenters = floorY > 7 ? [-127.9, -131.05, -133.65] : [-131.05, -133.65];
    for (const bz of bayCenters) {
      const bayW = bz < -132.5 ? 1.65 : 2.35;
      addBox(group, 0.08, 1.55, bayW, -51.32, SW_Y + floorY + 1.58, bz, crispWhiteMat);
      addBox(group, 0.1, 1.38, bayW - 0.16, -51.28, SW_Y + floorY + 1.58, bz, glassPaneMat);
      addBox(group, 0.38, 0.12, bayW + 0.16, -51.14, SW_Y + floorY + 2.42, bz, crispWhiteMat);
    }

    // Dark-grey vertical-bar steel balcony railings (all 3 bays on Floor 3; Center/Right on Floor 2)
    const railBays: Array<[number, number]> =
      floorY > 7
        ? [
            [-129.38, -126.48],
            [-132.35, -129.78],
            [-134.52, -132.75],
          ]
        : [
            [-132.35, -129.78],
            [-134.52, -132.75],
          ];
    for (const [zMin, zMax] of railBays) {
      const rLen = zMax - zMin;
      const rMid = (zMin + zMax) * 0.5;
      addBox(group, 0.05, 0.05, rLen, -49.74, SW_Y + floorY + 1.06, rMid, darkMetalMat);
      addBox(group, 0.04, 0.04, rLen, -49.74, SW_Y + floorY + 0.22, rMid, darkMetalMat);
      for (let rz = zMin + 0.14; rz <= zMax - 0.1; rz += 0.22) {
        addBox(group, 0.025, 0.86, 0.025, -49.74, SW_Y + floorY + 0.64, rz, darkMetalMat);
      }
    }
  }

  // External black steel rooftop maintenance ladder ("tangga monyet") along South-East corner (Photo 1!)
  for (const lz of [-126.18, -126.52]) {
    addBox(group, 0.04, 8.1, 0.04, -49.58, SW_Y + 9.85, lz, darkMetalMat);
  }
  for (let ly = 6.0; ly <= 13.7; ly += 0.42) {
    addBox(group, 0.03, 0.03, 0.34, -49.58, SW_Y + ly, -126.35, darkMetalMat);
  }
  // North-East Floor 3 overhanging dark-steel canopy truss (Photo 1 top-right!)
  addBox(group, 1.35, 0.06, 1.75, -49.12, SW_Y + 11.48, -133.9, darkMetalMat);
  for (const tz of [-133.1, -133.9, -134.7]) {
    const brace = addBox(group, 1.1, 0.04, 0.04, -49.25, SW_Y + 11.15, tz, darkMetalMat);
    brace.rotation.z = 0.42;
  }
  // 2 compact split-AC outdoor condensers mounted under Floor 3 balcony ceiling soffit (Photo 1)
  for (const acz of [-128.4, -131.6]) {
    addBox(group, 0.32, 0.52, 0.72, -51.1, SW_Y + 10.65, acz, acBodyMat);
    const acf = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.68, 0.48)), acFrontMat);
    acf.position.set(-50.93, SW_Y + 10.65, acz);
    acf.rotation.y = Math.PI / 2;
    group.add(acf);
  }

  // =========================================================================
  // 3. LEFT BAY: 2-STORY EATERY + ORANGE STEEL STAIRCASE (z = -126.15..-129.55)
  // =========================================================================
  const eateryGroup = new THREE.Group();
  eateryGroup.name = 'UnikomNorthEateryBay';

  // Ground-floor recessed dark-navy rolling shutter door
  addBox(eateryGroup, 0.14, 2.65, 2.75, -51.25, SW_Y + 1.325, -128.05, navyShutterMat);
  for (let sy = 0.25; sy <= 2.45; sy += 0.22) {
    addBox(eateryGroup, 0.16, 0.02, 2.72, -51.22, SW_Y + sy, -128.05, darkCharcoalMat);
  }

  // Crisp white structural steel corner post dividing ground-floor PAKET KENYANG & SPESIAL SAMBAL bays (Photo 3!)
  addBox(eateryGroup, 0.12, 3.22, 0.12, -49.5, SW_Y + 1.61, -128.3, crispWhiteMat, true);

  // Vibrant red/yellow "PAKET KENYANG" banner above orange stair / left bay (Photo 3 left)
  addBox(eateryGroup, 0.08, 0.68, 1.98, -49.68, SW_Y + 2.74, -127.24, darkMetalMat);
  const paketFace = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(1.92, 0.62)), paketKenyangMat);
  paketFace.position.set(-49.62, SW_Y + 2.74, -127.24);
  paketFace.rotation.y = Math.PI / 2;
  eateryGroup.add(paketFace);

  // Second red/yellow banner: "IGA BAKAR KALIO / CUMI BAKAR / UDANG CRISPY — SPESIAL SAMBAL" (Photo 3 right!)
  addBox(eateryGroup, 0.08, 0.94, 1.18, -49.68, SW_Y + 2.58, -128.94, darkMetalMat);
  const sambalFace = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(1.12, 0.88)), spesialSambalMat);
  sambalFace.position.set(-49.62, SW_Y + 2.58, -128.94);
  sambalFace.rotation.y = Math.PI / 2;
  eateryGroup.add(sambalFace);

  // 2nd-floor projecting steel mezzanine dining deck (y = 3.2..5.55m)
  addBox(eateryGroup, 2.15, 0.16, 3.35, -50.45, SW_Y + 3.24, -127.88, darkMetalMat);
  // Ribbed silver-grey aluminum rolling shutter behind mezzanine dining deck (Photo 3 center!)
  addBox(eateryGroup, 0.12, 2.35, 3.1, -51.28, SW_Y + 4.48, -127.88, lightAluShutterMat);
  for (let sy = 3.45; sy <= 5.55; sy += 0.18) {
    addBox(eateryGroup, 0.14, 0.02, 3.08, -51.25, SW_Y + sy, -127.88, darkCharcoalMat);
  }
  // Steel front corner columns supporting mezzanine canopy
  for (const cz of [-126.32, -129.44]) {
    addBox(eateryGroup, 0.1, 2.6, 0.1, -49.45, SW_Y + 4.5, cz, darkMetalMat);
  }
  // Mezzanine front steel railing + smoked translucent mesh infill panels + 2 angled LED floodlights (Photo 3!)
  addBox(eateryGroup, 0.05, 0.05, 3.12, -49.45, SW_Y + 4.22, -127.88, darkMetalMat);
  addBox(eateryGroup, 0.03, 0.86, 3.04, -49.46, SW_Y + 3.74, -127.88, smokedMeshMat);
  for (let rz = -129.32; rz <= -126.44; rz += 0.58) {
    addBox(eateryGroup, 0.04, 0.92, 0.04, -49.45, SW_Y + 3.74, rz, darkMetalMat);
  }
  for (const lz of [-127.15, -128.7]) {
    const lampArm = addBox(eateryGroup, 0.24, 0.04, 0.04, -49.35, SW_Y + 4.28, lz, darkMetalMat);
    lampArm.rotation.z = 0.35;
    addBox(eateryGroup, 0.08, 0.14, 0.22, -49.25, SW_Y + 4.35, lz, darkMetalMat);
    addBox(eateryGroup, 0.04, 0.1, 0.18, -49.28, SW_Y + 4.35, lz, warmGlowMat);
  }
  // Warm interior mezzanine dining tables, stools & warm lamp
  for (const tz of [-127.2, -128.55]) {
    addBox(eateryGroup, 0.72, 0.05, 0.85, -50.45, SW_Y + 3.98, tz, woodWarmMat);
    addBox(eateryGroup, 0.06, 0.66, 0.06, -50.45, SW_Y + 3.64, tz, darkMetalMat);
    addBox(eateryGroup, 0.32, 0.44, 0.32, -49.95, SW_Y + 3.54, tz, woodLightMat);
  }
  addBox(eateryGroup, 0.22, 0.06, 1.8, -50.4, SW_Y + 5.45, -127.88, warmGlowMat);

  // Translucent smoked polycarbonate canopy roof + dark steel purlin rafters + wide "ANEKA DIMSUM" header (Photo 3!)
  addBox(eateryGroup, 2.38, 0.06, 3.58, -50.36, SW_Y + 5.84, -127.88, polycarbCanopyMat);
  addBox(eateryGroup, 0.1, 0.12, 3.6, -49.22, SW_Y + 5.8, -127.88, darkMetalMat, true);
  for (let pz = -129.55; pz <= -126.2; pz += 0.83) {
    addBox(eateryGroup, 2.36, 0.07, 0.06, -50.36, SW_Y + 5.77, pz, darkMetalMat);
  }
  addBox(eateryGroup, 0.1, 1.26, 3.36, -49.42, SW_Y + 5.18, -127.88, darkMetalMat);
  const dimsumFace = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(3.26, 1.18)), dimsumBannerMat);
  dimsumFace.position.set(-49.36, SW_Y + 5.18, -127.88);
  dimsumFace.rotation.y = Math.PI / 2;
  eateryGroup.add(dimsumFace);

  // Terracotta-orange exterior steel staircase + vertical-bar metal security gate enclosing lower landing (Photo 3!)
  const stairSteps = 10;
  for (let i = 0; i < stairSteps; i += 1) {
    const t = i / (stairSteps - 1);
    const sx = THREE.MathUtils.lerp(-48.72, -50.42, t);
    const sy = SW_Y + 0.2 + t * 2.96;
    addBox(eateryGroup, 0.26, 0.06, 0.72, sx, sy, -126.52, orangeSteelMat, true);
  }
  // Vertical-bar terracotta-orange steel security gate at foot of staircase (z = -126.18..-126.92, x = -48.72)
  addBox(eateryGroup, 0.06, 2.2, 0.06, -48.72, SW_Y + 1.1, -126.18, orangeSteelMat);
  addBox(eateryGroup, 0.06, 2.2, 0.06, -48.72, SW_Y + 1.1, -126.9, orangeSteelMat);
  addBox(eateryGroup, 0.06, 0.06, 0.76, -48.72, SW_Y + 2.18, -126.54, orangeSteelMat);
  addBox(eateryGroup, 0.06, 0.06, 0.76, -48.72, SW_Y + 1.08, -126.54, orangeSteelMat);
  for (let gz = -126.82; gz <= -126.26; gz += 0.11) {
    addBox(eateryGroup, 0.025, 2.12, 0.025, -48.72, SW_Y + 1.1, gz, orangeSteelMat);
  }
  // Sloped orange steel stair stringers & balustrade frame
  const stairDx = -50.42 - -48.72;
  const stairDy = 2.96;
  const stairLen = Math.hypot(stairDx, stairDy);
  const stairAngle = Math.atan2(stairDy, -stairDx);
  for (const sz of [-126.18, -126.86]) {
    const stringer = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(stairLen + 0.2, 0.14, 0.06)), orangeSteelMat);
    stringer.position.set(-49.57, SW_Y + 1.68, sz);
    stringer.rotation.z = -stairAngle;
    eateryGroup.add(stringer);
    const rail = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(stairLen + 0.2, 0.05, 0.05)), orangeSteelMat);
    rail.position.set(-49.57, SW_Y + 2.55, sz);
    rail.rotation.z = -stairAngle;
    eateryGroup.add(rail);
  }
  // Vertical orange stair posts on outer South edge
  for (let i = 0; i < 5; i += 1) {
    const t = i / 4;
    const px = THREE.MathUtils.lerp(-48.78, -50.35, t);
    const py = SW_Y + 0.65 + t * 2.92;
    addBox(eateryGroup, 0.045, 0.9, 0.045, px, py, -126.18, orangeSteelMat);
  }
  group.add(eateryGroup);

  // =========================================================================
  // 4. RIGHT BAY: "HARALD BARBERSHOP" (z = -129.60 .. -134.85)
  // =========================================================================
  const haraldGroup = new THREE.Group();
  haraldGroup.name = 'UnikomNorthHaraldBarbershop';

  // Crisp matte-white upper facade cladding with glowing royal-blue H + HARALD lettering
  addBox(haraldGroup, 0.28, 3.85, 5.05, -49.7, SW_Y + 5.45, -132.18, crispWhiteMat, true);
  // Dark leafy vertical-garden accent strip on South edge beside mezzanine (Photo 2 center!)
  addBox(haraldGroup, 0.14, 2.25, 0.56, -49.52, SW_Y + 4.7, -129.88, darkFoliageMat);
  const haraldFace = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(3.68, 3.68)), haraldFacadeMat);
  haraldFace.position.set(-49.54, SW_Y + 5.45, -132.32);
  haraldFace.rotation.y = Math.PI / 2;
  haraldGroup.add(haraldFace);
  // 2 angled black LED floodlight projectors below HARALD fascia (Photo 3 right!)
  for (const lz of [-130.7, -133.6]) {
    const arm = addBox(haraldGroup, 0.42, 0.04, 0.04, -49.36, SW_Y + 3.68, lz, darkMetalMat);
    arm.rotation.z = 0.25;
    addBox(haraldGroup, 0.1, 0.14, 0.22, -49.18, SW_Y + 3.75, lz, darkMetalMat);
  }

  // Twin stacked white split-AC outdoor condenser units on steel wall brackets on South recess wall (far-left of pintu harald!)
  for (const acY of [1.32, 2.22]) {
    addBox(haraldGroup, 0.42, 0.62, 0.58, -49.95, SW_Y + acY, -129.86, acBodyMat, true);
    const acFace = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.54, 0.56)), acFrontMat);
    acFace.position.set(-49.73, SW_Y + acY, -129.86);
    acFace.rotation.y = Math.PI / 2;
    haraldGroup.add(acFace);
    for (const bz of [-129.66, -130.06]) {
      addBox(haraldGroup, 0.46, 0.04, 0.04, -49.95, SW_Y + acY - 0.33, bz, darkMetalMat);
    }
  }
  // Vertical insulated copper AC refrigerant pipe running down recess corner
  addBox(haraldGroup, 0.06, 2.6, 0.06, -50.16, SW_Y + 1.4, -129.58, darkCharcoalMat);

  // Dark slate-tiled front porch & ceiling soffit
  addBox(haraldGroup, 1.05, 0.06, 4.95, -49.92, SW_Y + 0.03, -132.22, haraldSlateFloorMat);
  addBox(haraldGroup, 0.82, 0.16, 4.98, -49.95, SW_Y + 3.52, -132.22, haraldPierMat);

  // Deep moody charcoal-black luxury barbershop interior (x = -50.25 .. -53.2)
  addBox(haraldGroup, 3.0, 3.5, 4.9, -51.75, SW_Y + 1.75, -132.22, haraldDarkInteriorMat);
  // 4 signature glowing white circular halo/ring pendant ceiling lamps + mini globe bulbs visible through dark glass
  const haloRingGeo = trackGeo(new THREE.TorusGeometry(0.18, 0.018, 8, 20));
  const haloStemGeo = trackGeo(new THREE.CylinderGeometry(0.012, 0.012, 0.58, 6));
  const haloBulbGeo = trackGeo(new THREE.SphereGeometry(0.048, 8, 6));
  for (const hz of [-130.95, -132.45, -133.15, -134.15]) {
    const ring = new THREE.Mesh(haloRingGeo, haraldHaloGlowMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.set(-50.85, SW_Y + 2.86, hz);
    const stem = new THREE.Mesh(haloStemGeo, darkMetalMat);
    stem.position.set(-50.85, SW_Y + 3.18, hz);
    const bulb = new THREE.Mesh(haloBulbGeo, haraldHaloGlowMat);
    bulb.position.set(-51.1, SW_Y + 2.52, hz);
    haraldGroup.add(ring, stem, bulb);
  }
  // Dark mirrors & 3 black leather barber chairs inside
  for (const cz of [-130.9, -132.35, -133.9]) {
    addBox(haraldGroup, 0.06, 1.45, 0.82, -52.95, SW_Y + 1.65, cz, mirrorMat);
    addBox(haraldGroup, 0.56, 0.14, 0.56, -51.85, SW_Y + 0.55, cz, darkCharcoalMat);
    addBox(haraldGroup, 0.14, 0.65, 0.52, -51.6, SW_Y + 0.92, cz, darkCharcoalMat);
    const base = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.24, 0.28, 0.45, 10)), silverAcpMat);
    base.position.set(-51.85, SW_Y + 0.24, cz);
    haraldGroup.add(base);
  }

  // Recessed glossy dark-tinted frameless glass storefront (x = -50.22) + center swing door
  addBox(haraldGroup, 0.06, 3.46, 4.82, -50.22, SW_Y + 1.74, -132.22, haraldGlossyGlassMat);
  // Subtle frameless door perimeter seam lines around center swing door (z = -132.22..-133.24)
  addBox(haraldGroup, 0.08, 2.38, 0.025, -50.2, SW_Y + 1.2, -132.24, darkMetalMat);
  addBox(haraldGroup, 0.08, 2.38, 0.025, -50.2, SW_Y + 1.2, -133.22, darkMetalMat);
  addBox(haraldGroup, 0.08, 0.025, 1.0, -50.2, SW_Y + 2.39, -132.73, darkMetalMat);
  // Brushed-chrome vertical tubular C-pull handle on center frameless glass door
  const pullBar = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.018, 0.018, 0.58, 10)), chromeHandleMat);
  pullBar.position.set(-50.11, SW_Y + 1.12, -133.08);
  haraldGroup.add(pullBar);
  for (const hy of [0.88, 1.36]) {
    addBox(haraldGroup, 0.12, 0.028, 0.028, -50.17, SW_Y + hy, -133.08, chromeHandleMat);
  }
  // Small hanging "OPEN" plaque inside center glass door
  addBox(haraldGroup, 0.03, 0.14, 0.34, -50.17, SW_Y + 1.9, -132.54, darkCharcoalMat);
  const openFace = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.32, 0.12)), openSignMat);
  openFace.position.set(-50.15, SW_Y + 1.9, -132.54);
  openFace.rotation.y = Math.PI / 2;
  haraldGroup.add(openFace);

  // 3 wide matte charcoal-grey concrete storefront piers in front of recessed glass (z = -130.42, -132.00, -133.46)
  for (const [pz, hasSconce] of [
    [-130.42, false],
    [-132.0, true],
    [-133.46, true],
  ] as const) {
    addBox(haraldGroup, 0.46, 3.52, 0.44, -49.88, SW_Y + 1.76, pz, haraldPierMat, true);
    if (hasSconce) {
      addBox(haraldGroup, 0.08, 0.11, 0.18, -49.62, SW_Y + 1.98, pz, darkCharcoalMat);
      addBox(haraldGroup, 0.06, 0.02, 0.14, -49.62, SW_Y + 2.04, pz, warmGlowMat);
      addBox(haraldGroup, 0.06, 0.02, 0.14, -49.62, SW_Y + 1.92, pz, warmGlowMat);
    }
  }

  // Outdoor black metal cafe side tables & slim waiting chairs on dark slate porch (ZERO people, clear of scooters!)
  const cafeTableTopGeo = trackGeo(new THREE.CylinderGeometry(0.24, 0.24, 0.025, 14));
  const cafeTableLegGeo = trackGeo(new THREE.CylinderGeometry(0.018, 0.022, 0.48, 8));
  for (const tz of [-131.22, -134.16]) {
    const top = new THREE.Mesh(cafeTableTopGeo, darkCharcoalMat);
    top.position.set(-49.68, SW_Y + 0.52, tz);
    const leg = new THREE.Mesh(cafeTableLegGeo, darkMetalMat);
    leg.position.set(-49.68, SW_Y + 0.28, tz);
    haraldGroup.add(top, leg);
    // Pair of slim black metal waiting chairs flanking each small round side table
    for (const side of [-1, 1] as const) {
      const chZ = tz + side * 0.34;
      addBox(haraldGroup, 0.38, 0.03, 0.36, -49.76, SW_Y + 0.46, chZ, darkCharcoalMat);
      addBox(haraldGroup, 0.03, 0.4, 0.34, -49.93, SW_Y + 0.67, chZ, darkCharcoalMat);
      for (const [lx, lz] of [
        [-49.92, chZ - 0.15],
        [-49.6, chZ - 0.15],
        [-49.92, chZ + 0.15],
        [-49.6, chZ + 0.15],
      ] as const) {
        addBox(haraldGroup, 0.022, 0.44, 0.022, lx, SW_Y + 0.24, lz, darkMetalMat);
      }
    }
  }
  group.add(haraldGroup);

  // =========================================================================
  // 5. STREET-FRONT CARTS, BEBEK REMPAH KALIO POLE & PARKED SCOOTERS (maxX <= -46.8)
  // =========================================================================
  // 5A. "CUANKI CUAIN" street-food cart (x = -48.35, z = -126.75 — clear of open gang mouth!) + corrugated zinc awning
  const cuankiCart = new THREE.Group();
  cuankiCart.name = 'UnikomNorthCuankiCart';
  cuankiCart.position.set(-48.35, SW_Y, -126.75);
  // Wooden cart lower body
  addBox(cuankiCart, 0.78, 0.78, 1.56, 0, 0.62, 0, woodLightMat, true);
  addBox(cuankiCart, 0.8, 0.08, 1.58, 0, 1.02, 0, woodWarmMat);
  // Glass display case with 2 interior wooden shelves
  addBox(cuankiCart, 0.72, 0.68, 1.46, 0, 1.4, 0, glassPaneMat);
  addBox(cuankiCart, 0.64, 0.04, 1.38, 0, 1.24, 0, woodWarmMat);
  addBox(cuankiCart, 0.64, 0.04, 1.38, 0, 1.5, 0, woodWarmMat);
  for (const [cx, cz] of [
    [-0.35, -0.72],
    [0.35, -0.72],
    [-0.35, 0.72],
    [0.35, 0.72],
  ] as const) {
    addBox(cuankiCart, 0.05, 0.74, 0.05, cx, 1.4, cz, crispWhiteMat);
  }
  // "CUANKI CUAIN" front/back long header fascia + "CUANKI CUAN" South/North side header fascias
  addBox(cuankiCart, 0.82, 0.3, 1.62, 0, 1.88, 0, crispWhiteMat);
  for (const [fx, ry] of [
    [0.42, Math.PI / 2],
    [-0.42, -Math.PI / 2],
  ] as const) {
    const cuankiFrontFace = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(1.58, 0.28)), cuankiHeaderMat);
    cuankiFrontFace.position.set(fx, 1.88, 0);
    cuankiFrontFace.rotation.y = ry;
    cuankiCart.add(cuankiFrontFace);
  }
  for (const [fz, ry] of [
    [0.82, 0],
    [-0.82, Math.PI],
  ] as const) {
    const cuankiSideFace = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.8, 0.26)), cuankiSideMat);
    cuankiSideFace.position.set(0, 1.88, fz);
    cuankiSideFace.rotation.y = ry;
    cuankiCart.add(cuankiSideFace);
  }
  // Spoked bicycle wheels on East & West sides
  const wheelRingGeo = trackGeo(new THREE.TorusGeometry(0.32, 0.03, 6, 16));
  for (const wx of [-0.42, 0.42]) {
    const wheel = new THREE.Mesh(wheelRingGeo, darkMetalMat);
    wheel.rotation.y = Math.PI / 2;
    wheel.position.set(wx, 0.34, 0);
    cuankiCart.add(wheel);
  }
  // Corrugated-zinc rain lean-to roof above Cuanki cart
  const cuankiRoof = addBox(cuankiCart, 1.12, 0.06, 1.92, 0.04, 2.26, 0, zincRoofMat, true);
  cuankiRoof.rotation.z = -0.14;
  group.add(cuankiCart);

  // 5B. "CAKUE / CILOK" smaller cart tucked beside Cuanki cart North of open gang mouth (z = -125.48, leaving z = -123.4..-125.0 wide open!)
  const cakueCart = new THREE.Group();
  cakueCart.position.set(-48.35, SW_Y, -125.48);
  addBox(cakueCart, 0.72, 0.74, 0.94, 0, 0.58, 0, woodWarmMat, true);
  addBox(cakueCart, 0.68, 0.66, 0.88, 0, 1.28, 0, glassPaneMat);
  const cakueFace = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.84, 0.6)), cakueSignMat);
  cakueFace.position.set(0.35, 1.28, 0);
  cakueFace.rotation.y = Math.PI / 2;
  cakueCart.add(cakueFace);
  const cakueRoof = addBox(cakueCart, 0.92, 0.06, 1.06, 0.02, 1.72, 0, zincRoofMat);
  cakueRoof.rotation.z = -0.1;
  group.add(cakueCart);

  // 5C. Royal-blue steel pole + double-sided "BEBEK REMPAH KALIO — JOHEN" projecting sign (4:3 real poster, maxX <= -47.2)
  const bebekPole = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.055, 0.065, 4.9, 8)), royalBluePoleMat);
  bebekPole.position.set(-47.95, SW_Y + 2.45, -125.55);
  group.add(bebekPole);
  addBox(group, 1.48, 1.12, 0.12, -48.05, SW_Y + 4.3, -125.55, darkMetalMat, true);
  for (const [dz, ry] of [
    [0.068, 0],
    [-0.068, Math.PI],
  ] as const) {
    const face = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(1.4, 1.04)), bebekSignMat);
    face.position.set(-48.05, SW_Y + 4.3, -125.55 + dz);
    face.rotation.y = ry;
    group.add(face);
  }

  // 5D. Parked motorcycles in front of Harald Barbershop & Eatery Bay are spawned as textured 3D GLB slots in DagoToUnikomStreetBuilder.ts (curbsideBikeManager).

  // =========================================================================
  // 6. "KOST PREMIUM NSP" 3-STORY BLACK STEEL SWITCHBACK STAIRCASE TOWER + NORTH GANG ARCHWAY
  //    Directly North of Harald Barbershop (z = -134.9..-139.2, strictly maxX <= -46.8 — Photos 1-5!)
  // =========================================================================
  const nspGroup = new THREE.Group();
  nspGroup.name = 'UnikomNorthKostNspTower';

  const kostNspSignMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: trackTex(createKostNspSignTexture()) ?? undefined,
      transparent: true,
      alphaTest: 0.08,
      emissive: 0xef4444,
      emissiveIntensity: 0.14,
      roughness: 0.36,
    })
  );
  const realmePosterMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: trackTex(createRealmePosterTexture()) ?? undefined,
      roughness: 0.54,
    })
  );
  const redTrimMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.52 }));

  // Concrete apron beneath Realme open bay, Kost NSP tower & North gang entrance (x = -49.8..-47.2, z = -134.9..-140.4)
  addBox(nspGroup, 2.6, 0.12, 5.55, -48.5, SW_Y - 0.06, -137.65, concreteFloorMat);
  // Concrete back building extension wall behind Realme bay & NSP staircase tower (x = -54.5..-49.8, z = -134.9..-138.7)
  addBox(nspGroup, 4.7, 14.1, 3.8, -52.15, SW_Y + 7.05, -136.8, whiteStuccoMat, true);
  addBox(nspGroup, 4.8, 2.45, 3.85, -52.1, SW_Y + 12.92, -136.8, silverAcpMat, true);

  // Open 1.40m bay between Harald Barbershop (-134.85) & NSP staircase (-136.26): visible yellow/white "realme 11 Pro" poster + glass shopfront below (Photos 1, 2, 3!)
  addBox(nspGroup, 0.14, 3.15, 1.32, -49.74, SW_Y + 1.58, -135.56, darkCharcoalMat);
  addBox(nspGroup, 0.08, 1.88, 1.28, -49.72, SW_Y + 4.95, -135.56, darkMetalMat);
  const realmeFace = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(1.22, 1.82)), realmePosterMat);
  realmeFace.position.set(-49.66, SW_Y + 4.95, -135.56);
  realmeFace.rotation.y = Math.PI / 2;
  nspGroup.add(realmeFace);

  // 3-Story Matte-Black Steel Switchback Staircase shifted -1.28m North (local z = -136.26..-138.66) so the realme poster & messy utility pole sit cleanly between Harald & NSP!
  const nspStairSubGroup = new THREE.Group();
  nspStairSubGroup.position.z = -1.28;
  // 4 full-height matte-black corner structural H-columns of the stair shaft
  for (const [cx, cz] of [
    [-48.18, -134.98],
    [-48.18, -137.38],
    [-49.68, -134.98],
    [-49.68, -137.38],
  ] as const) {
    addBox(nspStairSubGroup, 0.09, 12.0, 0.09, cx, SW_Y + 6.0, cz, darkCharcoalMat, true);
  }
  // Alternating zig-zag stepped flights across 3 stories (open stairs visible from below, stepped jagged outer stringers!)
  for (let level = 0; level < 3; level += 1) {
    const baseY = SW_Y + level * 3.45;
    const goNorth = level % 2 === 0;
    const stepsPerFlight = 9;
    for (let s = 0; s < stepsPerFlight; s += 1) {
      const t = s / (stepsPerFlight - 1);
      const sz = goNorth
        ? THREE.MathUtils.lerp(-135.2, -137.1, t)
        : THREE.MathUtils.lerp(-137.1, -135.2, t);
      const sy = baseY + 0.32 + t * 2.95;
      addBox(nspStairSubGroup, 1.44, 0.06, 0.24, -48.92, sy, sz, darkCharcoalMat, true);
      // Stepped outer jagged steel stringer profile on East face (Photo 3 & 4 trademark!)
      addBox(nspStairSubGroup, 0.08, 0.34, 0.26, -48.2, sy - 0.14, sz, darkMetalMat);
    }
    // Horizontal intermediate floor landing slab & fascia channel
    addBox(nspStairSubGroup, 1.58, 0.14, 2.48, -48.92, baseY + 3.38, -136.18, darkMetalMat, true);
  }

  // Full-height vertical matte-black iron security bar cage enclosing East, North & South faces (y = 2.35..11.8m)
  for (const ty of [2.4, 4.15, 5.95, 7.75, 9.55, 11.75]) {
    addBox(nspStairSubGroup, 0.05, 0.06, 2.44, -48.16, SW_Y + ty, -136.18, darkCharcoalMat);
    addBox(nspStairSubGroup, 1.54, 0.06, 0.05, -48.92, SW_Y + ty, -137.4, darkCharcoalMat);
    addBox(nspStairSubGroup, 1.54, 0.06, 0.05, -48.92, SW_Y + ty, -134.96, darkCharcoalMat);
  }
  // Vertical iron cage bars on East face (open below y = 2.35m for stair entry)
  for (let bz = -137.32; bz <= -135.04; bz += 0.18) {
    addBox(nspStairSubGroup, 0.024, 9.4, 0.024, -48.16, SW_Y + 7.08, bz, darkCharcoalMat);
  }
  // Vertical iron cage bars on North & South faces
  for (let bx = -49.58; bx <= -48.26; bx += 0.22) {
    addBox(nspStairSubGroup, 0.024, 9.4, 0.024, bx, SW_Y + 7.08, -137.4, darkCharcoalMat);
    addBox(nspStairSubGroup, 0.024, 9.4, 0.024, bx, SW_Y + 7.08, -134.96, darkCharcoalMat);
  }

  // 2 Stacked White AC Outdoor Condensers tucked inside the Floor 2 steel cage (Photo 4!)
  for (const acY of [5.35, 6.22]) {
    addBox(nspStairSubGroup, 0.36, 0.56, 0.72, -49.32, SW_Y + acY, -136.98, acBodyMat);
    const nspAcFace = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.68, 0.52)), acFrontMat);
    nspAcFace.position.set(-49.13, SW_Y + acY, -136.98);
    nspAcFace.rotation.y = Math.PI / 2;
    nspStairSubGroup.add(nspAcFace);
  }

  // Empty rectangular cantilevered steel roof truss frame jutting from top of NSP staircase (Photos 1, 2, 5!)
  addBox(nspStairSubGroup, 1.95, 0.06, 2.55, -48.95, SW_Y + 12.15, -136.18, darkMetalMat);
  for (const fz of [-137.42, -136.18, -134.94]) {
    addBox(nspStairSubGroup, 1.95, 0.07, 0.07, -48.95, SW_Y + 12.18, fz, darkCharcoalMat);
  }
  for (const fx of [-49.9, -48.95, -48.02]) {
    addBox(nspStairSubGroup, 0.07, 0.07, 2.55, fx, SW_Y + 12.18, -136.18, darkCharcoalMat);
  }

  // Bold "KOST PREMIUM / NSP / TLP (022) 2500482 / WA 081221006554" mounted on Floor 2 East steel cage!
  const nspSignFace = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(2.18, 1.64)), kostNspSignMat);
  nspSignFace.position.set(-48.08, SW_Y + 5.15, -136.18);
  nspSignFace.rotation.y = Math.PI / 2;
  nspStairSubGroup.add(nspSignFace);
  nspGroup.add(nspStairSubGroup);

  // 1:1 Photo-exact Narrow Kampung Gang ("Gapura Gang Utara") directly North of KOST PREMIUM NSP (shifted -1.18m North with NSP staircase!)
  const nspGangGroup = new THREE.Group();
  nspGangGroup.name = 'NspNorthSmallGang';
  nspGangGroup.position.z = -1.18;

  const nspFringeMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: trackTex(createNspGapuraFringeTexture()) ?? undefined,
      roughness: 0.72,
      side: THREE.DoubleSide,
    })
  );
  const nspScallopMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: trackTex(createNspGangScallopedAwningTexture()) ?? undefined,
      transparent: true,
      alphaTest: 0.3,
      roughness: 0.78,
      side: THREE.DoubleSide,
    })
  );
  const riverStoneWallMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: trackTex(createDarkRiverStoneWallTexture()) ?? undefined,
      roughness: 0.94,
      metalness: 0.02,
    })
  );
  const kampungRoofMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x8b442a, roughness: 0.86, metalness: 0.04 })
  );
  const stoolWoodMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x9c7b5c, roughness: 0.82 }));
  const warkopBannerMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: trackTex(createWarkopSukaRasaBannerTexture()) ?? undefined,
      roughness: 0.44,
    })
  );
  const warkopRedHangMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: trackTex(createWarkopRedHangingSignTexture()) ?? undefined,
      roughness: 0.42,
      side: THREE.DoubleSide,
    })
  );
  const warkopGreenWallMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x2f7d24, roughness: 0.84, metalness: 0.02 })
  );
  const warkopBrightGreenMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x43a047, roughness: 0.78, metalness: 0.02 })
  );
  const warkopUpperStuccoMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xcbc2ad, roughness: 0.86, metalness: 0.02 })
  );
  const warkopRoofFasciaMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x526470, roughness: 0.68, metalness: 0.22 })
  );
  const warkopGateBlueGreyMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x78909c, roughness: 0.65, metalness: 0.35 })
  );
  const warkopYellowTableMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xeab308, roughness: 0.48, metalness: 0.06 })
  );
  const warkopEggTrayMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xb89f7d, roughness: 0.94 })
  );
  const warkopCurtainMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xd6ccb8, roughness: 0.9 })
  );
  const warkopBulbGlowMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfef3c7,
      emissive: 0xf59e0b,
      emissiveIntensity: 1.15,
      roughness: 0.2,
    })
  );

  // Gritty damp stained concrete floor leading straight West into the shadowed kampung gang
  addBox(nspGangGroup, 9.6, 0.12, 1.9, -52.8, SW_Y - 0.06, -138.35, dirtyAlleyFloorMat);
  // Dark weathered river-stone ("batu kali") left retaining wall + sloping concrete coping rail under NSP stairs (Photos 1 & 2!)
  addBox(nspGangGroup, 8.2, 4.2, 0.2, -52.3, SW_Y + 2.1, -137.45, weatheredWallMat, true);
  addBox(nspGangGroup, 7.8, 1.55, 0.24, -52.1, SW_Y + 0.78, -137.52, riverStoneWallMat);
  const slopedCoping = addBox(nspGangGroup, 7.6, 0.12, 0.28, -51.85, SW_Y + 1.66, -137.54, weatheredWallMat);
  slopedCoping.rotation.z = -0.21;
  // Low wooden stool tucked under NSP black stairs behind left white post + 2 horizontal guardrail bars (Photo 1 & 2)
  addBox(nspGangGroup, 0.34, 0.42, 0.34, -48.55, SW_Y + 0.21, -137.12, stoolWoodMat);
  for (const gy of [0.46, 0.86]) {
    addBox(nspGangGroup, 0.48, 0.04, 0.04, -48.44, SW_Y + gy, -137.54, crispWhiteMat);
  }

  // Photo-exact 3-tier stepped white tubular steel archway ("Gapura Gang Utara", x = -48.22, z = -137.55 .. -139.15)
  addBox(nspGangGroup, 0.065, 2.52, 0.065, -48.22, SW_Y + 1.26, -137.55, crispWhiteMat);
  addBox(nspGangGroup, 0.065, 2.52, 0.065, -48.22, SW_Y + 1.26, -139.15, crispWhiteMat);
  addBox(nspGangGroup, 0.06, 0.06, 1.66, -48.22, SW_Y + 2.42, -138.35, crispWhiteMat);
  // Symmetrical 3-tier stepped zigzag crown rising into the red-framed center box (Photos 1, 2, 3!)
  for (const side of [-1, 1] as const) {
    // Tier 1 horizontal + riser
    addBox(nspGangGroup, 0.06, 0.06, 0.22, -48.22, SW_Y + 2.52, -138.35 + side * 0.72, crispWhiteMat);
    addBox(nspGangGroup, 0.06, 0.22, 0.06, -48.22, SW_Y + 2.62, -138.35 + side * 0.62, crispWhiteMat);
    // Tier 2 horizontal + riser
    addBox(nspGangGroup, 0.06, 0.06, 0.2, -48.22, SW_Y + 2.72, -138.35 + side * 0.53, crispWhiteMat);
    addBox(nspGangGroup, 0.06, 0.22, 0.06, -48.22, SW_Y + 2.82, -138.35 + side * 0.44, crispWhiteMat);
    // Tier 3 horizontal meeting red box
    addBox(nspGangGroup, 0.06, 0.06, 0.18, -48.22, SW_Y + 2.92, -138.35 + side * 0.36, crispWhiteMat);
  }
  // Red-framed central box with dark interior & tattered red-white 17 Agustusan fringe (Photos 1, 2, 3!)
  addBox(nspGangGroup, 0.1, 0.78, 0.56, -48.22, SW_Y + 2.94, -138.35, darkCharcoalMat);
  addBox(nspGangGroup, 0.14, 0.07, 0.62, -48.22, SW_Y + 3.32, -138.35, redTrimMat);
  addBox(nspGangGroup, 0.14, 0.07, 0.62, -48.22, SW_Y + 2.56, -138.35, redTrimMat);
  addBox(nspGangGroup, 0.14, 0.8, 0.065, -48.22, SW_Y + 2.94, -138.07, redTrimMat);
  addBox(nspGangGroup, 0.14, 0.8, 0.065, -48.22, SW_Y + 2.94, -138.63, redTrimMat);
  const fringeFaceF = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.5, 0.7)), nspFringeMat);
  fringeFaceF.position.set(-48.16, SW_Y + 2.94, -138.35);
  fringeFaceF.rotation.y = Math.PI / 2;
  const fringeFaceB = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.5, 0.7)), nspFringeMat);
  fringeFaceB.position.set(-48.28, SW_Y + 2.94, -138.35);
  fringeFaceB.rotation.y = -Math.PI / 2;
  nspGangGroup.add(fringeFaceF, fringeFaceB);

  // Indonesian Red-and-White Flag ("Bendera Merah Putih") draping diagonally from right archway corner (Photos 1, 2, 3!)
  const flagGrp = new THREE.Group();
  flagGrp.position.set(-48.16, SW_Y + 2.65, -139.2);
  const flagPole = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.018, 0.022, 1.55, 6)), stoolWoodMat);
  flagPole.position.set(0.14, 0.52, -0.02);
  flagPole.rotation.z = -0.34;
  flagGrp.add(flagPole);
  const redCloth = addBox(flagGrp, 0.025, 0.36, 0.56, 0.28, 0.62, 0.06, redTrimMat);
  redCloth.rotation.set(0.28, 0.22, -0.18);
  const whiteCloth = addBox(flagGrp, 0.025, 0.36, 0.56, 0.24, 0.3, 0.14, crispWhiteMat);
  whiteCloth.rotation.set(0.28, 0.22, -0.18);
  nspGangGroup.add(flagGrp);

  // Enclosing right (-Z) alley wall + 1:1 Photo-exact 2-story "WARKOP SUKA RASA" building (local z = -139.22 .. -144.60, world z = -140.62 .. -146.00)
  addBox(nspGangGroup, 8.4, 4.2, 0.2, -52.4, SW_Y + 2.1, -139.25, weatheredWallMat, true);

  const warkopGroup = new THREE.Group();
  warkopGroup.name = 'WarkopSukaRasaBuilding';

  // FLOOR 2 (y = 3.85..7.15): Recessed weathered beige stucco + slate-blue overhanging flat fascia roof + 2 dark knee brackets + 3-pane curtain window + louver window (Photos 2 & 4!)
  addBox(warkopGroup, 9.8, 3.2, 5.36, -54.45, SW_Y + 5.25, -141.91, warkopUpperStuccoMat, true);
  addBox(warkopGroup, 2.6, 0.62, 5.65, -49.15, SW_Y + 6.92, -141.91, warkopRoofFasciaMat, true);
  addBox(warkopGroup, 2.4, 0.08, 5.5, -49.15, SW_Y + 6.58, -141.91, crispWhiteMat);
  // 2 dark angled triangular knee brackets supporting overhanging fascia canopy + white vertical PVC downspout (Photo 4!)
  for (const bz of [-142.35, -144.15]) {
    addBox(warkopGroup, 0.12, 0.92, 0.1, -49.48, SW_Y + 6.08, bz, darkCharcoalMat);
    const strut = addBox(warkopGroup, 0.96, 0.1, 0.09, -49.02, SW_Y + 6.18, bz, darkCharcoalMat);
    strut.rotation.z = 0.68;
  }
  const warkopDownspout = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.042, 0.042, 6.6, 8)),
    crispWhiteMat
  );
  warkopDownspout.position.set(-48.32, SW_Y + 3.3, -144.38);
  warkopGroup.add(warkopDownspout);

  // Left wide 3-pane sliding glass window with beige hanging curtain on right third + balcony rail (Photo 4!)
  addBox(warkopGroup, 0.12, 1.82, 2.38, -49.52, SW_Y + 5.24, -141.0, darkCharcoalMat);
  addBox(warkopGroup, 0.14, 1.7, 2.26, -49.5, SW_Y + 5.24, -141.0, darkMetalMat);
  addBox(warkopGroup, 0.16, 1.66, 0.66, -49.48, SW_Y + 5.24, -141.78, warkopCurtainMat);
  for (const mz of [-140.58, -141.36]) {
    addBox(warkopGroup, 0.18, 1.74, 0.045, -49.48, SW_Y + 5.24, mz, darkCharcoalMat);
  }
  addBox(warkopGroup, 0.04, 0.04, 2.45, -48.65, SW_Y + 4.46, -142.85, darkMetalMat);
  // Right vertical dark louvered window with 7 horizontal louvre slats (Photo 4!)
  addBox(warkopGroup, 0.12, 1.76, 1.12, -49.52, SW_Y + 5.2, -143.4, darkCharcoalMat);
  for (let li = 0; li < 7; li += 1) {
    addBox(warkopGroup, 0.16, 0.05, 1.0, -49.48, SW_Y + 4.48 + li * 0.22, -143.4, darkMetalMat);
  }

  // MAIN WIDE "WARKOP SUKA RASA" FACADE BANNER (real Image 1 poster!) + 4 angled black LED floodlights (Photos 1, 2, 4!)
  addBox(warkopGroup, 0.08, 1.3, 5.3, -48.12, SW_Y + 3.55, -141.91, darkCharcoalMat, true);
  const warkopBannerFace = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(5.26, 1.26)), warkopBannerMat);
  warkopBannerFace.position.set(-48.06, SW_Y + 3.55, -141.91);
  warkopBannerFace.rotation.y = Math.PI / 2;
  warkopGroup.add(warkopBannerFace);
  for (const lz of [-140.0, -141.3, -142.6, -143.8]) {
    addBox(warkopGroup, 0.28, 0.04, 0.04, -48.02, SW_Y + 4.24, lz, darkCharcoalMat);
    const fl = addBox(warkopGroup, 0.16, 0.12, 0.22, -47.88, SW_Y + 4.24, lz, darkCharcoalMat);
    fl.rotation.z = -0.35;
  }

  // GROUND FLOOR LEFT BAY (z = -139.26 .. -140.42): Concrete/steel stairs + pale blue-grey double iron gate + stacked egg trays & trash bags (Photos 2, 3, 5!)
  for (let st = 0; st < 8; st += 1) {
    addBox(warkopGroup, 0.34, 0.12, 1.12, -48.62 - st * 0.34, SW_Y + 0.24 + st * 0.28, -139.84, darkCharcoalMat);
  }
  // Double pale blue-grey vertical-bar iron security gate (Photo 5!)
  addBox(warkopGroup, 0.05, 0.05, 1.14, -48.22, SW_Y + 2.7, -139.84, warkopGateBlueGreyMat);
  addBox(warkopGroup, 0.05, 0.05, 1.14, -48.22, SW_Y + 1.38, -139.84, warkopGateBlueGreyMat);
  addBox(warkopGroup, 0.05, 0.05, 1.14, -48.22, SW_Y + 0.08, -139.84, warkopGateBlueGreyMat);
  for (const gz of [-139.28, -139.82, -139.88, -140.4]) {
    addBox(warkopGroup, 0.055, 2.66, 0.055, -48.22, SW_Y + 1.39, gz, warkopGateBlueGreyMat);
  }
  for (let bi = 1; bi <= 9; bi += 1) {
    const bz = -139.28 - (bi / 10) * 1.12;
    if (Math.abs(bz - -139.85) < 0.06) continue;
    addBox(warkopGroup, 0.022, 2.6, 0.022, -48.22, SW_Y + 1.39, bz, warkopGateBlueGreyMat);
  }
  // Stacked tan molded cardboard egg trays ("rak telur bertumpuk") + black & white trash sacks right outside the stair gate (Photos 2, 3, 5!)
  for (let et = 0; et < 8; et += 1) {
    const tray = addBox(
      warkopGroup,
      0.34,
      0.065,
      0.34,
      -47.92 + (et % 2) * 0.02,
      SW_Y + 0.16 + et * 0.072,
      -139.56 + ((et % 3) - 1) * 0.025,
      warkopEggTrayMat
    );
    tray.rotation.y = (et - 3.5) * 0.07;
  }
  const warkopTrashGeo = trackGeo(new THREE.IcosahedronGeometry(0.24, 1));
  for (const [tx, ty, tz, sc, isWhite] of [
    [-47.92, 0.2, -139.96, 1.05, false],
    [-47.88, 0.22, -140.22, 1.12, true],
    [-47.96, 0.44, -140.06, 0.85, false],
  ] as const) {
    const bag = new THREE.Mesh(warkopTrashGeo, isWhite ? crispWhiteMat : darkCharcoalMat);
    bag.position.set(tx, SW_Y + ty, tz);
    bag.scale.set(sc * 1.1, sc * 0.85, sc);
    warkopGroup.add(bag);
  }

  // GROUND FLOOR CENTER OPEN DINING BAY (z = -140.45 .. -143.65, Photos 2 & 3!)
  addBox(warkopGroup, 7.4, 0.12, 3.25, -51.9, SW_Y - 0.05, -142.05, dirtyAlleyFloorMat);
  addBox(warkopGroup, 0.22, 3.6, 5.36, -55.55, SW_Y + 1.8, -141.91, darkCharcoalMat);
  // White right interior wall painted with 2 bold bright-green horizontal racing stripes (Photo 3!)
  addBox(warkopGroup, 7.2, 3.2, 0.16, -52.0, SW_Y + 1.6, -143.65, crispWhiteMat);
  addBox(warkopGroup, 7.1, 0.28, 0.18, -52.0, SW_Y + 1.08, -143.64, warkopGreenWallMat);
  addBox(warkopGroup, 7.1, 0.28, 0.18, -52.0, SW_Y + 1.72, -143.64, warkopGreenWallMat);
  // Bright green upper entry header valance + 6 warm dangling Edison string-light bulbs (Photos 2 & 3!)
  addBox(warkopGroup, 0.24, 0.42, 3.22, -48.36, SW_Y + 2.74, -142.05, warkopBrightGreenMat);
  const bulbGeo = trackGeo(new THREE.SphereGeometry(0.042, 8, 6));
  for (let li = 0; li < 6; li += 1) {
    const bz = -140.82 - li * 0.5;
    const cordLen = 0.22 + (li % 3) * 0.09;
    addBox(warkopGroup, 0.01, cordLen, 0.01, -48.32, SW_Y + 2.72 - cordLen * 0.5, bz, darkCharcoalMat);
    const bulb = new THREE.Mesh(bulbGeo, warkopBulbGlowMat);
    bulb.position.set(-48.32, SW_Y + 2.72 - cordLen, bz);
    warkopGroup.add(bulb);
  }
  // Square crimson-red hanging "WARKOP / SUKA RASA" box sign (Photos 2 & 3!)
  addBox(warkopGroup, 0.08, 0.64, 0.84, -48.34, SW_Y + 2.34, -142.88, redTrimMat);
  const redHangFace = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.8, 0.6)), warkopRedHangMat);
  redHangFace.position.set(-48.29, SW_Y + 2.34, -142.88);
  redHangFace.rotation.y = Math.PI / 2;
  warkopGroup.add(redHangFace);

  // 4 Iconic bright-yellow laminated warkop tables with wooden benches & stools (Photos 2 & 3!)
  for (const [tx, tz] of [
    [-48.92, -141.18],
    [-48.92, -143.05],
    [-50.45, -141.18],
    [-50.45, -142.95],
  ] as const) {
    addBox(warkopGroup, 0.68, 0.05, 1.05, tx, SW_Y + 0.72, tz, warkopYellowTableMat);
    for (const [lx, lz] of [
      [-0.28, -0.45],
      [0.28, -0.45],
      [-0.28, 0.45],
      [0.28, 0.45],
    ] as const) {
      addBox(warkopGroup, 0.04, 0.72, 0.04, tx + lx, SW_Y + 0.36, tz + lz, darkCharcoalMat);
    }
    // Small tabletop table-number stand ("8", "26", "28")
    addBox(warkopGroup, 0.06, 0.14, 0.09, tx + 0.24, SW_Y + 0.81, tz - 0.18, darkCharcoalMat);
    // Wooden bench & dark plastic stool
    addBox(warkopGroup, 0.28, 0.05, 0.92, tx + 0.46, SW_Y + 0.44, tz, stoolWoodMat);
    addBox(warkopGroup, 0.28, 0.42, 0.28, tx - 0.48, SW_Y + 0.21, tz, darkCharcoalMat);
  }

  // GROUND FLOOR RIGHT BAY (z = -143.65 .. -144.60): Vibrant grass-green side wall + angled pipe + yellow corner post + side blade sign (Photos 2 & 3!)
  addBox(warkopGroup, 0.85, 2.95, 0.96, -48.62, SW_Y + 1.48, -144.12, warkopGreenWallMat, true);
  addBox(warkopGroup, 0.07, 3.1, 0.07, -48.12, SW_Y + 1.55, -144.56, warkopYellowTableMat);
  const diagPipe = addBox(warkopGroup, 0.06, 2.15, 0.06, -48.16, SW_Y + 1.95, -144.15, darkCharcoalMat);
  diagPipe.rotation.x = -0.34;
  // Small projecting green/red side blade sign on North corner (Photo 2 far right)
  addBox(warkopGroup, 0.62, 0.86, 0.08, -47.92, SW_Y + 3.68, -144.62, warkopGreenWallMat);
  const sideBladeFace = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.56, 0.78)), warkopRedHangMat);
  sideBladeFace.position.set(-47.92, SW_Y + 3.68, -144.67);
  sideBladeFace.rotation.y = Math.PI;
  warkopGroup.add(sideBladeFace);

  nspGangGroup.add(warkopGroup);

  // Deep Bandung kampung house & cozy dimly lit warung vista at back of gang (x = -55.8 .. -58.2, Photo 2!)
  addBox(nspGangGroup, 2.4, 5.2, 2.2, -57.1, SW_Y + 2.6, -138.35, weatheredWallMat, true);
  addBox(nspGangGroup, 0.14, 1.35, 0.82, -55.88, SW_Y + 3.45, -138.35, darkCharcoalMat);
  const backHouseRoof = addBox(nspGangGroup, 2.8, 0.16, 2.6, -56.9, SW_Y + 4.95, -138.35, kampungRoofMat);
  backHouseRoof.rotation.z = -0.32;
  // Projecting dark shop awning + scalloped white trim ("kanopi bergelombang putih") & warm glowing glass drink cabinet (Photo 2!)
  const gangAwning = addBox(nspGangGroup, 1.15, 0.08, 1.95, -55.45, SW_Y + 2.38, -138.35, darkCharcoalMat);
  gangAwning.rotation.z = -0.22;
  const scallopTrim = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(1.9, 0.34)), nspScallopMat);
  scallopTrim.position.set(-54.88, SW_Y + 2.18, -138.35);
  scallopTrim.rotation.y = Math.PI / 2;
  nspGangGroup.add(scallopTrim);
  addBox(nspGangGroup, 0.12, 2.1, 1.85, -55.86, SW_Y + 1.05, -138.35, darkCharcoalMat);
  addBox(nspGangGroup, 0.45, 1.18, 0.56, -55.62, SW_Y + 0.62, -138.48, warmGlowMat);
  // Thin black overhead kampung cables crossing behind the archway
  for (const wy of [2.75, 3.12, 3.48]) {
    addBox(nspGangGroup, 0.02, 0.02, 1.85, -49.1, SW_Y + wy, -138.35, darkCharcoalMat);
  }

  nspGroup.add(nspGangGroup);
  group.add(nspGroup);

  let disposed = false;
  const canLoadExternalPoster =
    typeof window !== 'undefined' &&
    typeof document !== 'undefined' &&
    !/jsdom/i.test(navigator.userAgent || '');
  if (canLoadExternalPoster) {
    const posterLoader = new THREE.TextureLoader();
    const bindPoster = (url: string, targetMat: THREE.MeshStandardMaterial) => {
      posterLoader.load(
        url,
        (loadedTex) => {
          if (disposed) {
            loadedTex.dispose();
            return;
          }
          loadedTex.colorSpace = THREE.SRGBColorSpace;
          loadedTex.anisotropy = 8;
          loadedTex.needsUpdate = true;
          trackTex(loadedTex);
          targetMat.map = loadedTex;
          targetMat.needsUpdate = true;
        },
        undefined,
        () => {
          // Keep procedural fallback texture on network error
        }
      );
    };
    bindPoster(ANEKA_DIMSUM_MENU_POSTER_URL, dimsumBannerMat);
    bindPoster(PAKET_KENYANG_POSTER_URL, paketKenyangMat);
    bindPoster(CUANKI_FRONT_POSTER_URL, cuankiHeaderMat);
    bindPoster(CUANKI_SIDE_POSTER_URL, cuankiSideMat);
    bindPoster(BEBEK_REMPAH_POSTER_URL, bebekSignMat);
    bindPoster(WARKOP_SUKA_RASA_POSTER_URL, warkopBannerMat);
    bindPoster(HARALD_FACADE_LOGO_URL, haraldFacadeMat);
  }

  const dispose = () => {
    disposed = true;
    geometries.forEach((g) => g.dispose());
    materials.forEach((m) => m.dispose());
    textures.forEach((t) => t.dispose());
  };

  return { group, dispose };
}
