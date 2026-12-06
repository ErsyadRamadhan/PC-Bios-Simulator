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

  ctx.fillStyle = '#b91c1c';
  ctx.fillRect(0, 0, 384, 288);
  ctx.strokeStyle = '#fef3c7';
  ctx.lineWidth = 10;
  ctx.strokeRect(10, 10, 364, 268);

  ctx.fillStyle = '#ffffff';
  ctx.font = '900 42px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('WARUNG NASI', 192, 74);

  ctx.fillStyle = '#fde047';
  ctx.font = '900 40px system-ui, sans-serif';
  ctx.fillText('KURNIA BABEH', 192, 130);

  ctx.fillStyle = '#fef3c7';
  ctx.font = '700 22px Georgia, serif';
  ctx.fillText('Since 1998', 192, 178);

  // Direction arrow bar into the small alley
  ctx.fillStyle = '#7f1d1d';
  ctx.fillRect(28, 206, 328, 54);
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 28px system-ui, sans-serif';
  ctx.fillText('← 10M MASUK GANG', 192, 242);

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
  const alleyConcreteMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x8f8d87, roughness: 0.94 }));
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
      emissive: 0x1d4ed8,
      emissiveIntensity: 0.12,
      roughness: 0.42,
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
  // =========================================================================
  const alleyGroup = new THREE.Group();
  alleyGroup.name = 'UnikomNorthSmallAlley';
  // Continuous concrete paved alley lane going West (-X) into gang
  addBox(alleyGroup, 14.8, 0.12, 2.95, -54.6, SW_Y - 0.06, -124.62, alleyConcreteMat);
  // Subtle dark drainage gutter curbs on both edges of open alley lane
  addBox(alleyGroup, 13.6, 0.06, 0.14, -54.5, SW_Y + 0.02, -123.28, darkCharcoalMat);
  addBox(alleyGroup, 13.6, 0.06, 0.14, -54.5, SW_Y + 0.02, -125.18, darkCharcoalMat);

  // Tall weathered corrugated-concrete South alley wall (h = 4.2m, z = -123.28) + dark-green vertical I-beam steel posts
  addBox(alleyGroup, 12.6, 4.2, 0.2, -54.8, SW_Y + 2.1, -123.28, weatheredWallMat, true);
  for (let wx = -49.0; wx >= -58.6; wx -= 1.6) {
    addBox(alleyGroup, 0.08, 4.22, 0.24, wx, SW_Y + 2.1, -123.3, darkGreenSteelMat);
  }
  // Small white "DILARANG PARKIR" notice plaque mounted on left/South alley wall facing North into gang
  const parkirFace = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.62, 0.38)), dilarangParkirMat);
  parkirFace.position.set(-52.2, SW_Y + 2.05, -123.4);
  parkirFace.rotation.y = Math.PI;
  alleyGroup.add(parkirFace);

  // Front-left sculpted dark volcanic stone retaining planter beside UNIKOM blue OUT totem + colorful sunburst mural
  addBox(alleyGroup, 0.92, 0.96, 0.42, -48.02, SW_Y + 0.48, -123.34, darkVolcanicStoneMat, true);
  addBox(alleyGroup, 0.44, 2.85, 0.34, -48.36, SW_Y + 1.425, -123.32, darkVolcanicStoneMat, true);
  const muralFace = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.68, 0.72)), alleySunburstMat);
  muralFace.position.set(-48.02, SW_Y + 0.5, -123.56);
  muralFace.rotation.y = Math.PI;
  alleyGroup.add(muralFace);

  // Tall narrow white-painted concrete portal archway framing the wide-open gang mouth (z = -123.42..-125.15)
  addBox(alleyGroup, 0.26, 3.28, 0.26, -48.5, SW_Y + 1.64, -123.44, crispWhiteMat, true);
  addBox(alleyGroup, 0.26, 3.28, 0.26, -48.5, SW_Y + 1.64, -125.16, crispWhiteMat, true);
  addBox(alleyGroup, 0.28, 0.24, 2.02, -48.5, SW_Y + 3.22, -124.3, crispWhiteMat, true);
  // Overhead dark-green steel billboard support truss beams crossing cleanly above the gang (y = 3.45..4.35m)
  for (let tx = -48.6; tx >= -55.8; tx -= 1.8) {
    addBox(alleyGroup, 0.1, 0.12, 2.2, tx, SW_Y + 3.55, -124.25, darkGreenSteelMat);
    addBox(alleyGroup, 0.08, 0.08, 2.2, tx, SW_Y + 4.18, -124.25, darkGreenSteelMat);
  }
  for (const tz of [-123.42, -125.12]) {
    addBox(alleyGroup, 7.6, 0.12, 0.1, -52.2, SW_Y + 3.55, tz, darkGreenSteelMat);
    addBox(alleyGroup, 7.6, 0.1, 0.08, -52.2, SW_Y + 4.18, tz, darkGreenSteelMat);
  }

  // Right/North pillar vertical white PVC plumbing/drain pipes + low edge curb (exact gang photo right side!)
  const pvcPipeGeo = trackGeo(new THREE.CylinderGeometry(0.032, 0.032, 2.75, 8));
  for (const px of [-48.68, -48.88]) {
    const pipe = new THREE.Mesh(pvcPipeGeo, crispWhiteMat);
    pipe.position.set(px, SW_Y + 1.38, -125.12);
    alleyGroup.add(pipe);
  }
  addBox(alleyGroup, 0.26, 0.92, 0.28, -48.35, SW_Y + 0.46, -125.22, weatheredWallMat, true);

  // 4-pin steel electrical insulator wire rack jutting from top of right concrete pillar
  addBox(alleyGroup, 0.06, 0.95, 0.06, -48.24, SW_Y + 3.45, -125.18, darkMetalMat);
  addBox(alleyGroup, 0.14, 0.05, 0.62, -48.2, SW_Y + 3.85, -125.32, darkMetalMat);
  for (let pin = 0; pin < 4; pin += 1) {
    const ins = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.032, 0.032, 0.09, 6)), crispWhiteMat);
    ins.position.set(-48.14, SW_Y + 3.92, -125.08 - pin * 0.15);
    alleyGroup.add(ins);
  }
  // Trailing leafy botanical vine clusters cascading along the UNIKOM stone wall edge beside the gang portal
  const vineGeo = trackGeo(createCrossedBotanicalCardGeometry(0.56));
  for (const [vx, vy, vz, sc] of [
    [-48.4, 2.92, -123.25, 1.05],
    [-48.95, 2.74, -123.28, 0.9],
    [-48.12, 1.15, -123.32, 0.72],
  ] as const) {
    const vine = new THREE.Mesh(vineGeo, darkFoliageMat);
    vine.position.set(vx, SW_Y + vy, vz);
    vine.scale.set(sc * 1.2, sc * 0.85, sc * 0.75);
    vine.rotation.y = vy * 1.4;
    alleyGroup.add(vine);
  }

  // 2 dark matte scooters parked snugly along the left/South alley wall (leaving z = -124.05..-124.95 wide open!)
  const alleyWheelGeo = trackGeo(new THREE.CylinderGeometry(0.21, 0.21, 0.09, 10));
  for (const [sx, syaw] of [
    [-50.55, 0.18],
    [-52.35, 0.12],
  ] as const) {
    const scoot = new THREE.Group();
    scoot.position.set(sx, SW_Y, -123.66);
    scoot.rotation.y = syaw;
    for (const wx of [-0.48, 0.48]) {
      const wh = new THREE.Mesh(alleyWheelGeo, darkCharcoalMat);
      wh.rotation.x = Math.PI / 2;
      wh.position.set(wx, 0.21, 0);
      scoot.add(wh);
    }
    addBox(scoot, 1.12, 0.34, 0.34, 0, 0.5, 0, darkCharcoalMat, true);
    addBox(scoot, 0.56, 0.1, 0.3, -0.14, 0.7, 0, darkMetalMat);
    addBox(scoot, 0.12, 0.44, 0.24, 0.42, 0.82, 0, darkCharcoalMat);
    addBox(scoot, 0.05, 0.05, 0.58, 0.44, 0.98, 0, darkMetalMat);
    alleyGroup.add(scoot);
  }

  // Back alley pale-grey wall & iron door with dark handle (~10m inside gang)
  addBox(alleyGroup, 0.28, 3.85, 2.95, -59.5, SW_Y + 1.925, -124.62, weatheredWallMat, true);
  addBox(alleyGroup, 0.08, 2.35, 1.12, -59.32, SW_Y + 1.175, -124.42, lightAluShutterMat);
  addBox(alleyGroup, 0.06, 0.05, 0.24, -59.26, SW_Y + 1.15, -124.08, darkCharcoalMat);
  // Overhead alley utility lamp mounted along gang wall
  addBox(alleyGroup, 0.08, 0.08, 0.72, -53.2, SW_Y + 3.25, -123.62, darkMetalMat);
  addBox(alleyGroup, 0.28, 0.09, 0.28, -53.2, SW_Y + 3.18, -123.96, warmGlowMat);

  // Red/white "WARUNG NASI KURNIA BABEH (Since 1998) <- 10M" signboard mounted on RIGHT/North side pillar (never blocking gang mouth!)
  addBox(alleyGroup, 0.08, 1.18, 1.18, -48.22, SW_Y + 1.98, -125.58, darkMetalMat);
  const kurniaFace = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(1.1, 1.1)), kurniaSignMat);
  kurniaFace.position.set(-48.17, SW_Y + 1.98, -125.58);
  kurniaFace.rotation.y = Math.PI / 2;
  alleyGroup.add(kurniaFace);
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
  const haraldFace = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(4.92, 3.72)), haraldFacadeMat);
  haraldFace.position.set(-49.54, SW_Y + 5.45, -132.18);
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

  // 5D. Neat row of parked scooters + 1 lime-green sportbike in front of Harald Barbershop (strictly maxX <= -47.1)
  const scooterWheelGeo = trackGeo(new THREE.CylinderGeometry(0.22, 0.22, 0.1, 10));
  const seatMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.78 }));
  const bikeColors = [0x1f2937, 0x991b1b, 0x334155, 0xe5e7eb, 0x1e293b, 0x65a30d];
  const bikePositions: Array<[number, number, number, boolean]> = [
    [-48.55, -128.4, -0.18, false],
    [-48.45, -130.1, -0.22, false],
    [-48.5, -131.05, -0.16, false],
    [-48.45, -131.95, -0.25, false],
    [-48.55, -132.85, -0.2, false],
    [-47.95, -132.45, -0.42, true], // Lime-green sportbike in foreground (Photo 2!)
  ];
  bikePositions.forEach(([bx, bz, yaw, isSport], idx) => {
    const bodyMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: bikeColors[idx % bikeColors.length],
        roughness: isSport ? 0.28 : 0.42,
        metalness: isSport ? 0.55 : 0.35,
      })
    );
    const bike = new THREE.Group();
    bike.position.set(bx, SW_Y, bz);
    bike.rotation.y = yaw;

    for (const wx of [-0.52, 0.52]) {
      const wh = new THREE.Mesh(scooterWheelGeo, darkCharcoalMat);
      wh.rotation.x = Math.PI / 2;
      wh.position.set(wx, 0.22, 0);
      bike.add(wh);
    }
    addBox(bike, isSport ? 1.38 : 1.18, isSport ? 0.44 : 0.36, 0.38, 0, 0.52, 0, bodyMat, true);
    addBox(bike, 0.62, 0.12, 0.32, -0.15, 0.74, 0, seatMat);
    addBox(bike, 0.14, 0.48, 0.26, 0.44, 0.84, 0, bodyMat);
    addBox(bike, 0.06, 0.06, 0.64, 0.46, 1.02, 0, darkMetalMat);
    group.add(bike);
  });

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

  // Concrete apron beneath Kost NSP tower & North gang entrance (x = -49.8..-47.2, z = -134.9..-139.2)
  addBox(nspGroup, 2.6, 0.12, 4.35, -48.5, SW_Y - 0.06, -137.08, concreteFloorMat);
  // Concrete back building extension wall behind NSP staircase tower (x = -54.5..-49.8, z = -134.9..-137.45)
  addBox(nspGroup, 4.7, 14.1, 2.55, -52.15, SW_Y + 7.05, -136.18, whiteStuccoMat, true);
  addBox(nspGroup, 4.8, 2.45, 2.6, -52.1, SW_Y + 12.92, -136.18, silverAcpMat, true);

  // Yellow/white "realme" smartphone poster mounted right beside Harald's North edge & NSP staircase (Photos 1, 2, 4!)
  addBox(nspGroup, 0.08, 1.88, 1.28, -49.72, SW_Y + 4.95, -135.42, darkMetalMat);
  const realmeFace = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(1.22, 1.82)), realmePosterMat);
  realmeFace.position.set(-49.66, SW_Y + 4.95, -135.42);
  realmeFace.rotation.y = Math.PI / 2;
  nspGroup.add(realmeFace);

  // 3-Story Matte-Black Steel Switchback Staircase (x = -49.75..-48.18, z = -134.95..-137.42)
  // 4 full-height matte-black corner structural H-columns of the stair shaft
  for (const [cx, cz] of [
    [-48.18, -134.98],
    [-48.18, -137.38],
    [-49.68, -134.98],
    [-49.68, -137.38],
  ] as const) {
    addBox(nspGroup, 0.09, 12.0, 0.09, cx, SW_Y + 6.0, cz, darkCharcoalMat, true);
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
      addBox(nspGroup, 1.44, 0.06, 0.24, -48.92, sy, sz, darkCharcoalMat, true);
      // Stepped outer jagged steel stringer profile on East face (Photo 3 & 4 trademark!)
      addBox(nspGroup, 0.08, 0.34, 0.26, -48.2, sy - 0.14, sz, darkMetalMat);
    }
    // Horizontal intermediate floor landing slab & fascia channel
    addBox(nspGroup, 1.58, 0.14, 2.48, -48.92, baseY + 3.38, -136.18, darkMetalMat, true);
  }

  // Full-height vertical matte-black iron security bar cage enclosing East, North & South faces (y = 2.35..11.8m)
  for (const ty of [2.4, 4.15, 5.95, 7.75, 9.55, 11.75]) {
    addBox(nspGroup, 0.05, 0.06, 2.44, -48.16, SW_Y + ty, -136.18, darkCharcoalMat);
    addBox(nspGroup, 1.54, 0.06, 0.05, -48.92, SW_Y + ty, -137.4, darkCharcoalMat);
    addBox(nspGroup, 1.54, 0.06, 0.05, -48.92, SW_Y + ty, -134.96, darkCharcoalMat);
  }
  // Vertical iron cage bars on East face (open below y = 2.35m for stair entry)
  for (let bz = -137.32; bz <= -135.04; bz += 0.18) {
    addBox(nspGroup, 0.024, 9.4, 0.024, -48.16, SW_Y + 7.08, bz, darkCharcoalMat);
  }
  // Vertical iron cage bars on North & South faces
  for (let bx = -49.58; bx <= -48.26; bx += 0.22) {
    addBox(nspGroup, 0.024, 9.4, 0.024, bx, SW_Y + 7.08, -137.4, darkCharcoalMat);
    addBox(nspGroup, 0.024, 9.4, 0.024, bx, SW_Y + 7.08, -134.96, darkCharcoalMat);
  }

  // 2 Stacked White AC Outdoor Condensers tucked inside the Floor 2 steel cage (Photo 4!)
  for (const acY of [5.35, 6.22]) {
    addBox(nspGroup, 0.36, 0.56, 0.72, -49.32, SW_Y + acY, -136.98, acBodyMat);
    const nspAcFace = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.68, 0.52)), acFrontMat);
    nspAcFace.position.set(-49.13, SW_Y + acY, -136.98);
    nspAcFace.rotation.y = Math.PI / 2;
    nspGroup.add(nspAcFace);
  }

  // Empty rectangular cantilevered steel roof truss frame jutting from top of NSP staircase (Photos 1, 2, 5!)
  addBox(nspGroup, 1.95, 0.06, 2.55, -48.95, SW_Y + 12.15, -136.18, darkMetalMat);
  for (const fz of [-137.42, -136.18, -134.94]) {
    addBox(nspGroup, 1.95, 0.07, 0.07, -48.95, SW_Y + 12.18, fz, darkCharcoalMat);
  }
  for (const fx of [-49.9, -48.95, -48.02]) {
    addBox(nspGroup, 0.07, 0.07, 2.55, fx, SW_Y + 12.18, -136.18, darkCharcoalMat);
  }

  // Bold "KOST PREMIUM / NSP / TLP (022) 2500482 / WA 081221006554" mounted on Floor 2 East steel cage!
  const nspSignFace = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(2.18, 1.64)), kostNspSignMat);
  nspSignFace.position.set(-48.08, SW_Y + 5.15, -136.18);
  nspSignFace.rotation.y = Math.PI / 2;
  nspGroup.add(nspSignFace);

  // Stepped White Tubular Steel Gang Archway ("Gapura Gang Utara") directly North of NSP staircase base (z = -137.45..-139.25)
  addBox(nspGroup, 10.2, 0.12, 1.85, -53.2, SW_Y - 0.06, -138.35, alleyConcreteMat);
  addBox(nspGroup, 9.5, 2.6, 0.18, -53.4, SW_Y + 1.3, -137.48, weatheredWallMat);
  // Twin vertical white steel archway posts + stepped horizontal top profile
  addBox(nspGroup, 0.07, 2.55, 0.07, -48.22, SW_Y + 1.275, -137.55, crispWhiteMat);
  addBox(nspGroup, 0.07, 2.55, 0.07, -48.22, SW_Y + 1.275, -139.15, crispWhiteMat);
  addBox(nspGroup, 0.07, 0.07, 1.66, -48.22, SW_Y + 2.55, -138.35, crispWhiteMat);
  addBox(nspGroup, 0.07, 0.24, 0.07, -48.22, SW_Y + 2.67, -137.92, crispWhiteMat);
  addBox(nspGroup, 0.07, 0.24, 0.07, -48.22, SW_Y + 2.67, -138.78, crispWhiteMat);
  addBox(nspGroup, 0.07, 0.07, 0.92, -48.22, SW_Y + 2.79, -138.35, crispWhiteMat);
  // Red-framed decorative center box with red-and-white fringe on archway crown (Photos 1, 2, 3!)
  addBox(nspGroup, 0.12, 0.72, 0.56, -48.22, SW_Y + 2.98, -138.35, darkCharcoalMat);
  addBox(nspGroup, 0.14, 0.08, 0.62, -48.22, SW_Y + 3.34, -138.35, redTrimMat);
  addBox(nspGroup, 0.14, 0.08, 0.62, -48.22, SW_Y + 2.62, -138.35, redTrimMat);
  addBox(nspGroup, 0.14, 0.76, 0.07, -48.22, SW_Y + 2.98, -138.07, redTrimMat);
  addBox(nspGroup, 0.14, 0.76, 0.07, -48.22, SW_Y + 2.98, -138.63, redTrimMat);
  addBox(nspGroup, 0.15, 0.18, 0.5, -48.22, SW_Y + 3.22, -138.35, crispWhiteMat);
  // Small red-white independence pennant beside North archway post (Photo 2 far right)
  addBox(nspGroup, 0.04, 1.9, 0.04, -48.18, SW_Y + 1.65, -139.22, crispWhiteMat);
  addBox(nspGroup, 0.03, 0.24, 0.36, -48.18, SW_Y + 2.48, -139.38, redTrimMat);
  addBox(nspGroup, 0.03, 0.24, 0.36, -48.18, SW_Y + 2.24, -139.38, crispWhiteMat);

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
  }

  const dispose = () => {
    disposed = true;
    geometries.forEach((g) => g.dispose());
    materials.forEach((m) => m.dispose());
    textures.forEach((t) => t.dispose());
  };

  return { group, dispose };
}
