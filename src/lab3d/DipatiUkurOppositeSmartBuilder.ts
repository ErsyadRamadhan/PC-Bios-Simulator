import * as THREE from 'three';

const CIRCLE_K_FASCIA_URL = '/textures/unikom/circlek_fascia_banner.jpg';
const CIRCLE_K_PYLON_K_URL = '/textures/unikom/circlek_pylon_k.webp';
const CIRCLE_K_KORNER_URL = '/textures/unikom/circlek_korner_sign.jpg';

export interface OppositeSmartBlockBuildOptions {
  groundY: number;
}

export interface OppositeSmartBlockHandle {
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

function createSilverAcpGridTexture(
  trackTex: (t: THREE.CanvasTexture) => THREE.CanvasTexture
): THREE.CanvasTexture | null {
  const created = makeCanvas(512, 512);
  if (!created) return null;
  const { canvas, ctx } = created;

  const grad = ctx.createLinearGradient(0, 0, 512, 512);
  grad.addColorStop(0, '#dbe2ea');
  grad.addColorStop(0.5, '#cbd5e1');
  grad.addColorStop(1, '#bcc6d4');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  // Subtle architectural ACP panel seams
  ctx.strokeStyle = 'rgba(71, 85, 105, 0.36)';
  ctx.lineWidth = 3;
  for (let i = 0; i <= 512; i += 64) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 512);
    ctx.moveTo(0, i);
    ctx.lineTo(512, i);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 2);
  return trackTex(tex);
}

function createBhinnekaEmblemTexture(
  trackTex: (t: THREE.CanvasTexture) => THREE.CanvasTexture
): THREE.CanvasTexture | null {
  const created = makeCanvas(512, 256);
  if (!created) return null;
  const { canvas, ctx } = created;

  ctx.clearRect(0, 0, 512, 256);

  // Oval royal-blue badge ringed with warm gold border
  ctx.fillStyle = '#0f3075';
  ctx.beginPath();
  ctx.ellipse(256, 128, 224, 96, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.lineWidth = 14;
  ctx.strokeStyle = '#facc15';
  ctx.stroke();

  ctx.fillStyle = '#eab308';
  ctx.beginPath();
  ctx.ellipse(256, 128, 174, 42, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#0f172a';
  ctx.font = '900 32px "Segoe UI", Arial, sans-serif';
  ctx.fillText('BHINNEKA', 256, 118);
  ctx.font = 'bold 20px "Segoe UI", Arial, sans-serif';
  ctx.fillStyle = '#1e3a8a';
  ctx.fillText('SHUTTLE • DIPATI UKUR', 256, 146);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return trackTex(tex);
}

function createCircleKFasciaTexture(
  trackTex: (t: THREE.CanvasTexture) => THREE.CanvasTexture
): THREE.CanvasTexture | null {
  const created = makeCanvas(512, 128);
  if (!created) return null;
  const { canvas, ctx } = created;

  // Classic Circle K red upper band + white middle + orange bottom accent
  ctx.fillStyle = '#c8102e';
  ctx.fillRect(0, 0, 512, 92);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 92, 512, 18);
  ctx.fillStyle = '#f97316';
  ctx.fillRect(0, 110, 512, 18);

  // Bold white CIRCLE K text + circled K emblem
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(92, 46, 30, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#c8102e';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '900 42px "Arial Black", sans-serif';
  ctx.fillText('K', 92, 48);

  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'left';
  ctx.font = '900 48px "Arial Black", "Segoe UI", sans-serif';
  ctx.fillText('CIRCLE K', 142, 48);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return trackTex(tex);
}

function createCircleKPylonTexture(
  trackTex: (t: THREE.CanvasTexture) => THREE.CanvasTexture,
  variant: 'K' | 'KORNER'
): THREE.CanvasTexture | null {
  const created = makeCanvas(256, variant === 'K' ? 256 : 128);
  if (!created) return null;
  const { canvas, ctx } = created;

  if (variant === 'K') {
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(0, 0, 256, 256);
    ctx.strokeStyle = '#c8102e';
    ctx.lineWidth = 20;
    ctx.strokeRect(10, 10, 236, 236);

    ctx.strokeStyle = '#c8102e';
    ctx.lineWidth = 18;
    ctx.beginPath();
    ctx.arc(128, 128, 82, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = '#c8102e';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '900 128px "Arial Black", sans-serif';
    ctx.fillText('K', 128, 134);
  } else {
    ctx.fillStyle = '#14332a';
    ctx.fillRect(0, 0, 256, 128);
    ctx.strokeStyle = '#d97706';
    ctx.lineWidth = 8;
    ctx.strokeRect(4, 4, 248, 120);

    ctx.fillStyle = '#fef3c7';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = 'bold 46px "Segoe UI", Arial, sans-serif';
    ctx.fillText('KORNER', 128, 66);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return trackTex(tex);
}

function createOutRedSignTexture(
  trackTex: (t: THREE.CanvasTexture) => THREE.CanvasTexture
): THREE.CanvasTexture | null {
  const created = makeCanvas(128, 128);
  if (!created) return null;
  const { canvas, ctx } = created;
  ctx.clearRect(0, 0, 128, 128);
  ctx.fillStyle = '#dc2626';
  ctx.beginPath();
  ctx.arc(64, 64, 58, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 6;
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 40px "Segoe UI", Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('OUT', 64, 66);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return trackTex(tex);
}

function createNotarisClinicSignTexture(
  trackTex: (t: THREE.CanvasTexture) => THREE.CanvasTexture
): THREE.CanvasTexture | null {
  const created = makeCanvas(256, 256);
  if (!created) return null;
  const { canvas, ctx } = created;
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(0, 0, 256, 256);
  // Top panel border + text (Notaris / PPAT)
  ctx.strokeStyle = '#1e293b';
  ctx.lineWidth = 6;
  ctx.strokeRect(8, 10, 240, 108);
  ctx.fillStyle = '#14532d';
  ctx.fillRect(14, 16, 228, 22);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 14px Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('KANTOR NOTARIS & PPAT', 128, 32);
  ctx.fillStyle = '#1e293b';
  ctx.font = 'bold 15px Arial, sans-serif';
  ctx.fillText('JL. DIPATI UKUR NO. 91', 128, 68);
  ctx.font = '13px Arial, sans-serif';
  ctx.fillText('BANDUNG • JAWA BARAT', 128, 94);

  // Bottom panel border + text (Praktek Dokter / Klinik)
  ctx.strokeRect(8, 134, 240, 112);
  ctx.fillStyle = '#15803d';
  ctx.fillRect(14, 140, 228, 22);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 14px Arial, sans-serif';
  ctx.fillText('PRAKTEK DOKTER UMUM', 128, 156);
  ctx.fillStyle = '#1e293b';
  ctx.font = 'bold 14px Arial, sans-serif';
  ctx.fillText('BUKA SENIN - SABTU', 128, 194);
  ctx.font = '13px Arial, sans-serif';
  ctx.fillText('08.00 - 20.00 WIB', 128, 220);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return trackTex(tex);
}

function createForklikSignTexture(
  trackTex: (t: THREE.CanvasTexture) => THREE.CanvasTexture
): THREE.CanvasTexture | null {
  const created = makeCanvas(1024, 256);
  if (!created) return null;
  const { canvas, ctx } = created;

  ctx.clearRect(0, 0, 1024, 256);

  // Photo 1 exact large bright-yellow circular emblem with dark-charcoal megaphone/cursor cutout + two tiny yellow pixel squares
  const cx = 132;
  const cy = 128;
  const r = 98;
  ctx.fillStyle = '#facc15';
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fill();

  // Dark charcoal 3D geometric fork/megaphone cutout inside the yellow circle
  ctx.fillStyle = '#1e293b';
  ctx.beginPath();
  ctx.moveTo(cx - 40, cy - 18);
  ctx.lineTo(cx + 46, cy - 58);
  ctx.lineTo(cx + 46, cy + 32);
  ctx.lineTo(cx - 40, cy + 8);
  ctx.closePath();
  ctx.fill();
  // Diagonal handle/stand stem downward-left
  ctx.fillRect(cx - 26, cy + 4, 24, 58);
  // Subtle light bevel edge inside cutout
  ctx.fillStyle = '#64748b';
  ctx.beginPath();
  ctx.moveTo(cx + 46, cy - 58);
  ctx.lineTo(cx + 58, cy - 46);
  ctx.lineTo(cx + 58, cy + 40);
  ctx.lineTo(cx + 46, cy + 32);
  ctx.closePath();
  ctx.fill();

  // Two crisp tiny glowing yellow pixel squares on the right rim of the circular emblem
  ctx.fillStyle = '#fef08a';
  ctx.fillRect(cx + 68, cy - 28, 24, 22);
  ctx.fillRect(cx + 62, cy + 4, 22, 22);

  // Clean bold modern geometric sans-serif "Forklik" lettering (no accent on 'o', bright glowing yellow!)
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.font = '900 182px "Segoe UI", Arial, sans-serif';
  ctx.lineWidth = 10;
  ctx.strokeStyle = 'rgba(24, 24, 27, 0.72)';
  ctx.strokeText('Forklik', 268, 138);
  ctx.fillStyle = '#fde047';
  ctx.fillText('Forklik', 268, 138);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return trackTex(tex);
}

function createGerobakBannerTexture(
  trackTex: (t: THREE.CanvasTexture) => THREE.CanvasTexture,
  title: string,
  subtitle: string,
  bg: string,
  fg: string
): THREE.CanvasTexture | null {
  const created = makeCanvas(512, 256);
  if (!created) return null;
  const { canvas, ctx } = created;

  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 512, 256);
  ctx.strokeStyle = fg;
  ctx.lineWidth = 12;
  ctx.strokeRect(8, 8, 496, 240);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = fg;
  ctx.font = '900 54px "Segoe UI", Arial, sans-serif';
  ctx.fillText(title, 256, 98);

  ctx.font = 'bold 34px "Segoe UI", Arial, sans-serif';
  ctx.fillStyle = bg === '#ffffff' ? '#1e293b' : '#fef08a';
  ctx.fillText(subtitle, 256, 174);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return trackTex(tex);
}

function createTravelokaTotemTexture(
  trackTex: (t: THREE.CanvasTexture) => THREE.CanvasTexture
): THREE.CanvasTexture | null {
  const created = makeCanvas(256, 512);
  if (!created) return null;
  const { canvas, ctx } = created;

  ctx.fillStyle = '#0284c7';
  ctx.fillRect(0, 0, 256, 512);

  // LED screen panel in top half
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(24, 28, 208, 224);
  ctx.fillStyle = '#38bdf8';
  for (let y = 52; y < 236; y += 22) {
    ctx.fillRect(42, y, 172, 8);
  }

  // Vertical "traveloka" branding below
  ctx.save();
  ctx.translate(128, 388);
  ctx.rotate(-Math.PI / 2);
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 42px "Segoe UI", Arial, sans-serif';
  ctx.fillText('traveloka', 0, 0);
  ctx.restore();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return trackTex(tex);
}

/**
 * Photo 5 exact bottom-left vertical black-and-yellow "MASUK" entry sign on South planter post.
 */
function createMasukSignTexture(
  trackTex: (t: THREE.CanvasTexture) => THREE.CanvasTexture
): THREE.CanvasTexture | null {
  const created = makeCanvas(128, 256);
  if (!created) return null;
  const { canvas, ctx } = created;

  ctx.fillStyle = '#111827';
  ctx.fillRect(0, 0, 128, 256);
  ctx.strokeStyle = '#facc15';
  ctx.lineWidth = 8;
  ctx.strokeRect(6, 6, 116, 244);

  ctx.fillStyle = '#facc15';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '900 28px "Segoe UI", Arial, sans-serif';
  ['M', 'A', 'S', 'U', 'K'].forEach((ch, idx) => {
    ctx.fillText(ch, 64, 38 + idx * 32);
  });
  // Right-pointing entry arrow at bottom
  ctx.beginPath();
  ctx.moveTo(30, 214);
  ctx.lineTo(76, 214);
  ctx.lineTo(76, 200);
  ctx.lineTo(104, 222);
  ctx.lineTo(76, 244);
  ctx.lineTo(76, 230);
  ctx.lineTo(30, 230);
  ctx.closePath();
  ctx.fill();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return trackTex(tex);
}

/**
 * Photo 5 exact undercroft rear white lobby wall circular black "B" crest logo.
 */
function createLobbyEmblemTexture(
  trackTex: (t: THREE.CanvasTexture) => THREE.CanvasTexture
): THREE.CanvasTexture | null {
  const created = makeCanvas(256, 256);
  if (!created) return null;
  const { canvas, ctx } = created;

  ctx.clearRect(0, 0, 256, 256);
  ctx.strokeStyle = '#111827';
  ctx.lineWidth = 14;
  ctx.beginPath();
  ctx.arc(128, 128, 102, 0, Math.PI * 2);
  ctx.stroke();

  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(128, 128, 86, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = '#111827';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '900 112px Georgia, serif';
  ctx.fillText('B', 128, 134);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return trackTex(tex);
}

/**
 * Photo 1 & 2 exact warm terracotta running-bond exposed brick piers flanking Circle K's glass entrance.
 */
function createTerracottaBrickWallTexture(
  trackTex: (t: THREE.CanvasTexture) => THREE.CanvasTexture
): THREE.CanvasTexture | null {
  const created = makeCanvas(256, 512);
  if (!created) return null;
  const { canvas, ctx } = created;

  ctx.fillStyle = '#a86538';
  ctx.fillRect(0, 0, 256, 512);

  const rows = 24;
  const cols = 4;
  const rowH = 512 / rows;
  const colW = 256 / cols;

  for (let r = 0; r < rows; r += 1) {
    const offset = r % 2 === 0 ? 0 : colW * 0.5;
    for (let c = -1; c <= cols; c += 1) {
      const bx = c * colW + offset;
      const by = r * rowH;
      const hash = ((r * 31 + c * 17) & 15) / 15;
      const red = Math.round(166 + hash * 34);
      const grn = Math.round(92 + hash * 24);
      const blu = Math.round(48 + hash * 16);
      ctx.fillStyle = `rgb(${red},${grn},${blu})`;
      ctx.fillRect(bx + 2, by + 2, colW - 4, rowH - 4);
      // Warm top highlight edge
      ctx.fillStyle = 'rgba(255, 224, 185, 0.14)';
      ctx.fillRect(bx + 2, by + 2, colW - 4, 2);
    }
  }

  // Subtle recessed mortar horizontal lines
  ctx.fillStyle = 'rgba(72, 42, 24, 0.42)';
  for (let r = 0; r <= rows; r += 1) {
    ctx.fillRect(0, r * rowH, 256, 2);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1.5, 1.8);
  return trackTex(tex);
}

/**
 * Photo 1 & 2 exact dark-red & gold vertical "COMBO Hemat" standing poster on Circle K terrace.
 */
function createCircleKComboPosterTexture(
  trackTex: (t: THREE.CanvasTexture) => THREE.CanvasTexture
): THREE.CanvasTexture | null {
  const created = makeCanvas(256, 512);
  if (!created) return null;
  const { canvas, ctx } = created;

  const grad = ctx.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0, '#9a6835');
  grad.addColorStop(0.32, '#7f1d1d');
  grad.addColorStop(0.54, '#ca8a04');
  grad.addColorStop(0.85, '#7f1d1d');
  grad.addColorStop(1, '#450a0a');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 512);

  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 16px "Segoe UI", Arial, sans-serif';
  ctx.fillText('CIRCLE K  •  PROMO', 128, 30);

  ctx.fillStyle = '#fef08a';
  ctx.font = '900 44px "Segoe UI", Arial, sans-serif';
  ctx.fillText('COMBO', 128, 80);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'italic bold 22px Georgia, serif';
  ctx.fillText('Hemat', 128, 108);

  // Upper combo graphic: iced cup + snack bun
  ctx.fillStyle = '#f59e0b';
  ctx.fillRect(66, 136, 48, 72);
  ctx.fillStyle = '#fef3c7';
  ctx.fillRect(62, 130, 56, 12);
  ctx.fillStyle = '#d97706';
  ctx.beginPath();
  ctx.arc(164, 184, 34, 0, Math.PI * 2);
  ctx.fill();
  // Price badge 1
  ctx.fillStyle = '#dc2626';
  ctx.beginPath();
  ctx.arc(54, 198, 24, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 18px "Segoe UI", Arial, sans-serif';
  ctx.fillText('20K', 54, 204);

  // Lower combo graphic: iced drink + rice bowl
  ctx.fillStyle = '#fde047';
  ctx.fillRect(58, 302, 46, 74);
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(166, 360, 38, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#92400e';
  ctx.beginPath();
  ctx.arc(166, 360, 28, 0, Math.PI * 2);
  ctx.fill();
  // Price badge 2
  ctx.fillStyle = '#ea580c';
  ctx.beginPath();
  ctx.arc(52, 376, 24, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 18px "Segoe UI", Arial, sans-serif';
  ctx.fillText('27K', 52, 382);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return trackTex(tex);
}

/**
 * Photo 2 & 3 exact yellow-bordered "ES KOPI SUSU" iced coffee poster on Circle K's white North wall.
 */
function createCircleKKopiSusuPosterTexture(
  trackTex: (t: THREE.CanvasTexture) => THREE.CanvasTexture
): THREE.CanvasTexture | null {
  const created = makeCanvas(256, 448);
  if (!created) return null;
  const { canvas, ctx } = created;

  ctx.fillStyle = '#eab308';
  ctx.fillRect(0, 0, 256, 448);
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 10;
  ctx.strokeRect(6, 6, 244, 436);

  ctx.textAlign = 'center';
  ctx.fillStyle = '#14532d';
  ctx.beginPath();
  ctx.arc(128, 44, 18, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 26px "Segoe UI", Arial, sans-serif';
  ctx.fillText('ES KOPI SUSU', 128, 92);

  // Tall iced coffee cup graphic
  ctx.fillStyle = '#78350f';
  ctx.beginPath();
  ctx.moveTo(76, 134);
  ctx.lineTo(180, 134);
  ctx.lineTo(164, 344);
  ctx.lineTo(92, 344);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#fef3c7';
  ctx.fillRect(88, 134, 80, 28);
  ctx.fillStyle = '#166534';
  ctx.fillRect(92, 214, 72, 58);
  ctx.fillStyle = '#fef08a';
  ctx.font = '900 18px "Segoe UI", Arial, sans-serif';
  ctx.fillText('K-COFFEE', 128, 250);

  ctx.fillStyle = '#dc2626';
  ctx.fillRect(42, 370, 172, 42);
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 22px "Segoe UI", Arial, sans-serif';
  ctx.fillText('ONLY 15K!', 128, 398);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return trackTex(tex);
}

/**
 * Photo 2 & 3 exact white curved-top vertical snack/beverage menu standee on North-West terrace corner.
 */
function createCircleKMenuStandTexture(
  trackTex: (t: THREE.CanvasTexture) => THREE.CanvasTexture
): THREE.CanvasTexture | null {
  const created = makeCanvas(256, 512);
  if (!created) return null;
  const { canvas, ctx } = created;

  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(0, 0, 256, 512);
  ctx.fillStyle = '#ea580c';
  ctx.fillRect(10, 14, 236, 62);
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.font = '900 28px "Segoe UI", Arial, sans-serif';
  ctx.fillText('HOT SNACKS', 128, 54);

  // 3 rows of warm food menu thumbnails
  for (let r = 0; r < 3; r += 1) {
    const ry = 104 + r * 110;
    ctx.fillStyle = '#fef3c7';
    ctx.fillRect(20, ry, 96, 86);
    ctx.fillStyle = '#fed7aa';
    ctx.fillRect(138, ry, 96, 86);
    ctx.fillStyle = '#b45309';
    ctx.beginPath();
    ctx.arc(68, ry + 42, 24, 0, Math.PI * 2);
    ctx.arc(186, ry + 42, 24, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#c8102e';
  ctx.fillRect(10, 444, 236, 54);
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 24px "Segoe UI", Arial, sans-serif';
  ctx.fillText('CIRCLE K FRESH', 128, 478);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return trackTex(tex);
}

/**
 * Photo 1 exact Indonesian "DILARANG PARKIR" red circle with diagonal slash over bold black P.
 */
function createCircleKNoParkingTexture(
  trackTex: (t: THREE.CanvasTexture) => THREE.CanvasTexture
): THREE.CanvasTexture | null {
  const created = makeCanvas(256, 256);
  if (!created) return null;
  const { canvas, ctx } = created;

  ctx.clearRect(0, 0, 256, 256);
  ctx.beginPath();
  ctx.arc(128, 128, 120, 0, Math.PI * 2);
  ctx.fillStyle = '#f8fafc';
  ctx.fill();

  ctx.lineWidth = 26;
  ctx.strokeStyle = '#dc2626';
  ctx.beginPath();
  ctx.arc(128, 128, 106, 0, Math.PI * 2);
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#111827';
  ctx.font = '900 144px "Segoe UI", Arial, sans-serif';
  ctx.fillText('P', 132, 136);

  ctx.beginPath();
  ctx.moveTo(52, 52);
  ctx.lineTo(204, 204);
  ctx.lineWidth = 22;
  ctx.strokeStyle = '#dc2626';
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return trackTex(tex);
}

/**
 * Builds the 1:1 photo-matched commercial block directly across Jl. Dipati Ukur
 * from **UNIKOM Smart Building** (`z = -104.2 .. -67.2`, `x = -29.75 .. -7.5`):
 * - **Bhinneka Shuttle Blue Diagonal Building + White Shuttle Van** (`DipatiUkurBlueCommercialBuilding`)
 * - **Circle K Dipati Ukur & K-Korner Street Pylon** (`DipatiUkurCircleK`)
 * - **Forklik 4-Story Glass & Steel Building on White Columns (~19.25m, matching Miracle!)** (`DipatiUkurForklikGlassBuilding`)
 * - **Street-Food & Coffee Gerobaks** (`DipatiUkurSmartOppositeGerobaks`)
 */
export function buildDipatiUkurOppositeSmartBlock(
  options: OppositeSmartBlockBuildOptions
): OppositeSmartBlockHandle {
  const { groundY } = options;
  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];
  const textures: THREE.Texture[] = [];
  let blockDisposed = false;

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
  group.name = 'DipatiUkurOppositeWhiteHall';
  group.position.set(0, groundY, 0);

  // Calibrated Bandung commercial materials
  const forecourtMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xa1a098, roughness: 0.9 })
  );
  const cobbleDriveMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x9b9384, roughness: 0.88 })
  );
  const brightWhiteMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.55, metalness: 0.08 })
  );
  const concretePlasterMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xb0b5ba, roughness: 0.86 })
  );
  const darkConcreteMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x52565c, roughness: 0.9 })
  );
  const royalBlueMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x1649b8, roughness: 0.36, metalness: 0.24 })
  );
  const circleKRedMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xc8102e, roughness: 0.38, metalness: 0.14 })
  );
  const warmTeakWoodMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x9c5a2c, roughness: 0.65, metalness: 0.04 })
  );
  const darkWoodMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x3b2618, roughness: 0.78 })
  );
  const darkSteelMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.48, metalness: 0.68 })
  );
  const galvPoleMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.42, metalness: 0.62 })
  );
  const darkWindowMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x13222e, roughness: 0.14, metalness: 0.74 })
  );
  const shrubGreenMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x265c24, roughness: 0.86 })
  );
  const vanWhiteMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.32, metalness: 0.22 })
  );
  const vanOrangeMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.38 })
  );
  const tireMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.85 })
  );

  const acpTex = createSilverAcpGridTexture(trackTex);
  const acpSilverMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: acpTex ? 0xffffff : 0xcbd5e1,
      map: acpTex ?? undefined,
      roughness: 0.34,
      metalness: 0.36,
    })
  );

  const bhinnekaEmblemTex = createBhinnekaEmblemTexture(trackTex);
  const bhinnekaEmblemMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: bhinnekaEmblemTex ?? undefined,
      alphaTest: 0.35,
      side: THREE.DoubleSide,
      roughness: 0.32,
    })
  );

  const ckFasciaTex = createCircleKFasciaTexture(trackTex);
  const ckFasciaMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: ckFasciaTex ? 0xffffff : 0xc8102e,
      map: ckFasciaTex ?? undefined,
      roughness: 0.34,
    })
  );

  const ckLogoTex = createCircleKPylonTexture(trackTex, 'K');
  const ckLogoMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: ckLogoTex ?? undefined,
      roughness: 0.28,
    })
  );

  const kornerTex = createCircleKPylonTexture(trackTex, 'KORNER');
  const kornerMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: kornerTex ? 0xffffff : 0x4b5d33,
      map: kornerTex ?? undefined,
      roughness: 0.36,
    })
  );

  const ckBrickTex = createTerracottaBrickWallTexture(trackTex);
  const ckBrickMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: ckBrickTex ? 0xffffff : 0xb5693a,
      map: ckBrickTex ?? undefined,
      roughness: 0.86,
      metalness: 0.02,
    })
  );
  const ckComboPosterTex = createCircleKComboPosterTexture(trackTex);
  const ckComboPosterMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: ckComboPosterTex ? 0xffffff : 0x7f1d1d,
      map: ckComboPosterTex ?? undefined,
      roughness: 0.36,
      side: THREE.DoubleSide,
    })
  );
  const ckKopiPosterTex = createCircleKKopiSusuPosterTexture(trackTex);
  const ckKopiPosterMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: ckKopiPosterTex ? 0xffffff : 0xeab308,
      map: ckKopiPosterTex ?? undefined,
      roughness: 0.38,
    })
  );
  const ckMenuStandTex = createCircleKMenuStandTexture(trackTex);
  const ckMenuStandMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: ckMenuStandTex ? 0xffffff : 0xf8fafc,
      map: ckMenuStandTex ?? undefined,
      roughness: 0.38,
      side: THREE.DoubleSide,
    })
  );
  const ckNoParkTex = createCircleKNoParkingTexture(trackTex);
  const ckNoParkMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: ckNoParkTex ?? undefined,
      transparent: true,
      alphaTest: 0.25,
      roughness: 0.36,
      side: THREE.DoubleSide,
    })
  );
  const ckStoreGlassMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0x1a2832,
      roughness: 0.12,
      metalness: 0.26,
      clearcoat: 0.85,
      transparent: true,
      opacity: 0.38,
      side: THREE.DoubleSide,
    })
  );
  const ckInteriorFloorMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.55 })
  );
  const ckChillerBlueMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0284c7,
      emissiveIntensity: 0.65,
      roughness: 0.28,
    })
  );
  const ckSoffitLightMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfffbeb,
      emissive: 0xfef08a,
      emissiveIntensity: 1.5,
      roughness: 0.2,
    })
  );
  const ckCorrugatedEaveMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xcbd2d9, roughness: 0.62, metalness: 0.28 })
  );
  const ckKornerBoxMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x4b5d33, roughness: 0.45, metalness: 0.12 })
  );

  // Load the 3 official user-provided Circle K signage textures in browser runtime (jsdom-safe!)
  const canLoadExternalCircleK =
    typeof window !== 'undefined' && !/jsdom/i.test(window.navigator?.userAgent ?? '');
  if (canLoadExternalCircleK) {
    const ckLoader = new THREE.TextureLoader();
    const bindOfficialTex = (url: string, targetMat: THREE.MeshStandardMaterial) => {
      ckLoader.load(
        url,
        (loadedTex) => {
          if (blockDisposed) {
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
    bindOfficialTex(CIRCLE_K_FASCIA_URL, ckFasciaMat);
    bindOfficialTex(CIRCLE_K_PYLON_K_URL, ckLogoMat);
    bindOfficialTex(CIRCLE_K_KORNER_URL, kornerMat);
  }

  const outRedSignTex = createOutRedSignTexture(trackTex);
  const outRedSignMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: outRedSignTex ?? undefined,
      alphaTest: 0.35,
      side: THREE.DoubleSide,
      roughness: 0.34,
    })
  );

  const notarisSignTex = createNotarisClinicSignTexture(trackTex);
  const notarisSignMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: notarisSignTex ?? undefined,
      roughness: 0.42,
    })
  );

  const forklikTex = createForklikSignTexture(trackTex);
  const forklikMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: forklikTex ?? undefined,
      emissive: 0xfacc15,
      emissiveMap: forklikTex ?? undefined,
      emissiveIntensity: 0.32,
      alphaTest: 0.35,
      side: THREE.DoubleSide,
      roughness: 0.3,
    })
  );

  const forklikGlassMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0x1c3139,
      roughness: 0.12,
      metalness: 0.32,
      clearcoat: 0.9,
      clearcoatRoughness: 0.08,
      transparent: true,
      opacity: 0.44,
      side: THREE.DoubleSide,
    })
  );
  const forklikCeilingLightMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: 0xf0f9ff,
      emissiveIntensity: 1.9,
      roughness: 0.18,
    })
  );
  const forklikPlanterMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x7b8188, roughness: 0.88, metalness: 0.02 })
  );
  const forklikInteriorWallMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xd4d9dd, roughness: 0.85, metalness: 0.02 })
  );
  const forklikCarMaroonMat = trackMat(
    new THREE.MeshPhysicalMaterial({ color: 0x3b1218, roughness: 0.22, metalness: 0.45, clearcoat: 0.85 })
  );
  const forklikCarWhiteMat = trackMat(
    new THREE.MeshPhysicalMaterial({ color: 0xf1f5f9, roughness: 0.2, metalness: 0.3, clearcoat: 0.85 })
  );
  const forklikSoilMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x2d241c, roughness: 0.96 })
  );
  const forklikAgaveMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x365b25, roughness: 0.72, side: THREE.DoubleSide })
  );
  const forklikCarBlackMat = trackMat(
    new THREE.MeshPhysicalMaterial({ color: 0x0f1218, roughness: 0.18, metalness: 0.52, clearcoat: 0.92 })
  );
  const warmUplightMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfde68a,
      emissive: 0xf59e0b,
      emissiveIntensity: 1.45,
      roughness: 0.25,
    })
  );
  const corrugatedFenceMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x9aa2aa, roughness: 0.56, metalness: 0.42 })
  );
  const masukSignTex = createMasukSignTexture(trackTex);
  const masukSignMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: masukSignTex ? 0xffffff : 0x111827,
      map: masukSignTex ?? undefined,
      roughness: 0.42,
      side: THREE.DoubleSide,
    })
  );
  const lobbyEmblemTex = createLobbyEmblemTexture(trackTex);
  const lobbyEmblemMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: lobbyEmblemTex ?? undefined,
      transparent: true,
      alphaTest: 0.25,
      roughness: 0.4,
    })
  );

  const travelokaTex = createTravelokaTotemTexture(trackTex);
  const travelokaMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: travelokaTex ? 0xffffff : 0x0284c7,
      map: travelokaTex ?? undefined,
      roughness: 0.28,
    })
  );

  const sempolTex = createGerobakBannerTexture(trackTex, 'SEMPOL AYAM', 'Rp 1.000 • HOT', '#c2410c', '#ffffff');
  const sempolMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: sempolTex ? 0xffffff : 0xc2410c,
      map: sempolTex ?? undefined,
      roughness: 0.55,
    })
  );

  const kpapsTex = createGerobakBannerTexture(trackTex, 'K-PAPS', 'COFFEE & SNACK', '#ffffff', '#dc2626');
  const kpapsMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: kpapsTex ? 0xffffff : 0xffffff,
      map: kpapsTex ?? undefined,
      roughness: 0.45,
    })
  );

  const brewTex = createGerobakBannerTexture(trackTex, "LET'S BREW", 'ICED COFFEE Rp 8.000', '#0284c7', '#ffffff');
  const brewMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: brewTex ? 0xffffff : 0x0284c7,
      map: brewTex ?? undefined,
      roughness: 0.45,
    })
  );

  // =========================================================================
  // 1. BHINNEKA SHUTTLE BLUE DIAGONAL BUILDING (z = -103.5 .. -87.2)
  // =========================================================================
  const blueBldg = new THREE.Group();
  blueBldg.name = 'DipatiUkurBlueCommercialBuilding';

  // Forecourt apron & shuttle driveway (x = -29.60 .. -8.0, z = -103.5 .. -87.2)
  addBox(blueBldg, 21.55, 0.08, 16.3, -18.825, 0.04, -95.35, forecourtMat);
  // Subtle perimeter low retaining wall between shuttle drive & Circle K north
  addBox(blueBldg, 5.2, 0.72, 0.26, -24.2, 0.36, -87.3, concretePlasterMat, undefined, true);

  // 3-story ACP silver commercial building mass (x = -19.5 .. -8.0, z = -101.8 .. -87.5, y = 0 .. 11.2)
  // Open recessed L1 shuttle boarding bay (columns + rear dark ticketing hall)
  addBox(blueBldg, 8.6, 3.6, 13.8, -12.3, 1.8, -94.65, concretePlasterMat, undefined, true);
  addBox(blueBldg, 0.2, 3.2, 12.6, -16.65, 1.7, -94.65, darkWindowMat);
  for (const colZ of [-101.0, -96.8, -92.5, -88.2]) {
    addBox(blueBldg, 0.56, 3.7, 0.56, -19.1, 1.85, colZ, darkSteelMat, undefined, true);
  }

  // Upper L2–L3 silver ACP volume overhanging shuttle boarding bay (y = 3.6 .. 11.2, x = -19.5 .. -8.0)
  addBox(blueBldg, 11.5, 7.6, 14.3, -13.75, 7.4, -94.65, acpSilverMat, undefined, true);

  // Signature Horizontal Blue Fascia Crown Band + Swept Blue Diagonal Ribbon Wing (Photo 1 & 2!)
  addBox(blueBldg, 11.9, 1.15, 14.7, -13.85, 10.72, -94.65, royalBlueMat, undefined, true);
  addBox(blueBldg, 0.42, 2.35, 14.4, -19.62, 4.9, -94.65, royalBlueMat, undefined, true);
  // Iconic diagonal royal-blue cladding panel sweeping up-South across front face
  const blueDiagSlab = addBox(blueBldg, 0.48, 7.6, 4.2, -19.68, 7.2, -93.6, royalBlueMat, undefined, true);
  blueDiagSlab.rotation.x = 0.34;
  // South chamfered blue corner tower cheek
  addBox(blueBldg, 3.6, 7.6, 0.45, -17.8, 7.4, -87.35, royalBlueMat, undefined, true);

  // Upper L3 horizontal aluminum strip windows across both front & angled bays
  for (const wz of [-99.4, -97.0, -90.2]) {
    addBox(blueBldg, 0.14, 1.55, 2.0, -19.56, 8.8, wz, darkWindowMat);
  }
  // Golden-yellow & blue oval BHINNEKA SHUTTLE emblem on blue diagonal
  const emblemFace = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(3.2, 1.6)),
    bhinnekaEmblemMat
  );
  emblemFace.rotation.y = -Math.PI / 2;
  emblemFace.position.set(-19.96, 5.4, -93.4);
  blueBldg.add(emblemFace);

  // Realistic White Bhinneka HiAce Shuttle Van parked angled in shuttle driveway (x = -24.2, z = -90.5)
  const vanGroup = new THREE.Group();
  vanGroup.name = 'BhinnekaShuttleVan';
  vanGroup.position.set(-24.2, 0.08, -90.5);
  vanGroup.rotation.y = 0.48;
  // Chassis & cabin body
  addBox(vanGroup, 1.88, 1.72, 4.65, 0, 1.18, 0, vanWhiteMat, undefined, true);
  addBox(vanGroup, 1.82, 0.42, 0.9, 0, 0.56, 1.95, vanWhiteMat, undefined, true);
  // Windshield & passenger cabin dark tint strip
  addBox(vanGroup, 1.76, 0.72, 0.12, 0, 1.58, 2.34, darkWindowMat);
  for (const side of [-0.95, 0.95]) {
    addBox(vanGroup, 0.04, 0.68, 3.25, side, 1.56, -0.35, darkWindowMat);
    // Colorful sweeping livery stripes along van sides
    addBox(vanGroup, 0.05, 0.22, 3.2, side, 0.92, -0.35, royalBlueMat);
    addBox(vanGroup, 0.05, 0.14, 2.8, side, 0.72, -0.5, vanOrangeMat);
  }
  // Wheels
  const vanWheelGeo = trackGeo(new THREE.CylinderGeometry(0.34, 0.34, 0.24, 14));
  for (const [wx, wz] of [
    [-0.9, 1.45],
    [0.9, 1.45],
    [-0.9, -1.45],
    [0.9, -1.45],
  ] as const) {
    const wMesh = new THREE.Mesh(vanWheelGeo, tireMat);
    wMesh.rotation.z = Math.PI / 2;
    wMesh.position.set(wx, 0.34, wz);
    vanGroup.add(wMesh);
  }
  blueBldg.add(vanGroup);

  // Blue "traveloka" LED departure totem pylon near curb (x = -28.4, z = -96.5)
  addBox(blueBldg, 0.36, 2.75, 0.72, -28.4, 1.375, -96.5, travelokaMat, undefined, true);

  group.add(blueBldg);

  // =========================================================================
  // 2. 1:1 PHOTO-MATCHED CIRCLE K DIPATI UKUR & OFFICIAL K + KÖRNER PYLON
  //    (z = -87.0 .. -80.2, x = -29.4 .. -20.8 — uses official Circle K assets!)
  // =========================================================================
  const ckGroup = new THREE.Group();
  ckGroup.name = 'DipatiUkurCircleK';

  // Concrete forecourt apron around Circle K + South plaster divider meeting Forklik
  addBox(ckGroup, 8.2, 0.08, 6.8, -24.9, 0.04, -83.6, forecourtMat);
  addBox(ckGroup, 10.6, 1.85, 0.32, -21.8, 0.925, -80.2, concretePlasterMat, undefined, true);

  // Main Circle K Storefront Shell (hollow translucent front & North glass corner revealing lit interior!)
  // Solid rear (+X), South (+Z), ceiling slab, and bright tiled interior floor
  addBox(ckGroup, 0.28, 4.42, 6.0, -21.14, 2.21, -83.6, brightWhiteMat, undefined, true); // East back wall
  addBox(ckGroup, 6.2, 4.42, 0.28, -24.1, 2.21, -80.74, brightWhiteMat, undefined, true); // South wall
  addBox(ckGroup, 6.2, 0.28, 6.0, -24.1, 4.28, -83.6, brightWhiteMat, undefined, true); // Roof slab
  addBox(ckGroup, 5.9, 0.22, 5.7, -24.1, 0.14, -83.6, ckInteriorFloorMat, undefined, true); // Interior tile floor

  // North wall white corner pier + rear warm timber slat strip (exact Photo 2 & 3 left!)
  addBox(ckGroup, 1.35, 3.65, 0.28, -26.52, 1.825, -86.46, brightWhiteMat, undefined, true);
  addBox(ckGroup, 1.15, 3.65, 0.28, -21.65, 1.825, -86.46, warmTeakWoodMat, undefined, true);
  addBox(ckGroup, 3.65, 0.72, 0.28, -24.05, 0.36, -86.46, brightWhiteMat); // Low sill under North glass
  addBox(ckGroup, 3.65, 0.56, 0.28, -24.05, 3.38, -86.46, brightWhiteMat); // Transom above North glass

  // West front exposed warm terracotta brick piers flanking the glass entrance (exact Photo 1 & 2!)
  addBox(ckGroup, 0.32, 3.62, 1.82, -27.08, 1.81, -85.64, ckBrickMat, undefined, true); // Left/North brick pier
  addBox(ckGroup, 0.32, 3.62, 1.48, -27.08, 1.81, -81.36, ckBrickMat, undefined, true); // Right/South brick pier
  addBox(ckGroup, 0.32, 0.52, 2.74, -27.08, 3.36, -83.42, ckBrickMat); // Brick header lintel above glass
  // Photo 1 right brick pier details: electrical meter box + small drink poster
  addBox(ckGroup, 0.16, 0.34, 0.24, -27.3, 2.75, -81.65, darkConcreteMat);
  const sideDrinkPoster = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.46, 0.64)), ckMenuStandMat);
  sideDrinkPoster.position.set(-27.25, 2.28, -81.02);
  sideDrinkPoster.rotation.y = -Math.PI / 2;
  ckGroup.add(sideDrinkPoster);

  // Lit Convenience Store Interior visible right through the West & North black-framed glass!
  for (const lz of [-85.0, -82.4]) {
    addBox(ckGroup, 3.8, 0.06, 0.22, -24.2, 3.45, lz, forklikCeilingLightMat); // Bright fluorescent ceiling tubes
  }
  // Illuminated blue/red beverage chiller coolers along East back wall + stocked middle snack gondola
  addBox(ckGroup, 0.68, 2.25, 3.8, -21.75, 1.35, -83.4, darkSteelMat);
  for (let c = 0; c < 4; c += 1) {
    const cz = -84.8 + c * 0.92;
    addBox(ckGroup, 0.08, 1.82, 0.78, -22.12, 1.42, cz, c % 2 === 0 ? ckChillerBlueMat : brightWhiteMat);
  }
  addBox(ckGroup, 0.72, 1.55, 2.5, -24.4, 1.0, -83.4, darkSteelMat);
  for (const sy of [0.65, 1.05, 1.42]) {
    addBox(ckGroup, 0.76, 0.16, 2.38, -24.4, sy, -83.4, sy === 1.05 ? vanOrangeMat : circleKRedMat);
  }

  // Black Aluminum Multi-Pane Storefront Glass (West front & North side) + Red Safety Stripe + Door Handle
  addBox(ckGroup, 0.06, 2.86, 2.74, -27.14, 1.72, -83.42, ckStoreGlassMat);
  addBox(ckGroup, 0.08, 0.09, 2.72, -27.18, 1.32, -83.42, circleKRedMat); // Iconic red glass safety band!
  for (const mz of [-84.74, -83.85, -82.96, -82.08]) {
    addBox(ckGroup, 0.1, 2.9, 0.08, -27.15, 1.72, mz, darkSteelMat);
  }
  for (const my of [0.34, 2.52, 3.12]) {
    addBox(ckGroup, 0.1, 0.08, 2.78, -27.15, my, -83.42, darkSteelMat);
  }
  addBox(ckGroup, 0.06, 0.42, 0.04, -27.22, 1.45, -83.95, galvPoleMat); // Vertical silver door pull handle
  // Slim white vertical rainwater downspout pipe right beside front glass (exact Photo 1 & 2!)
  const ckPipe = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.045, 0.045, 3.05, 8)), brightWhiteMat);
  ckPipe.position.set(-27.32, 1.98, -84.28);
  ckGroup.add(ckPipe);

  // North multi-pane black-framed glass window bay + red stripe (exact Photo 2 & 3 left!)
  addBox(ckGroup, 3.65, 2.36, 0.06, -24.05, 1.9, -86.48, ckStoreGlassMat);
  addBox(ckGroup, 3.6, 0.09, 0.08, -24.05, 1.32, -86.52, circleKRedMat);
  for (const mx of [-25.82, -24.64, -23.46, -22.28]) {
    addBox(ckGroup, 0.08, 2.42, 0.1, mx, 1.9, -86.48, darkSteelMat);
  }
  for (const my of [0.74, 2.62, 3.08]) {
    addBox(ckGroup, 3.68, 0.08, 0.1, -24.05, my, -86.48, darkSteelMat);
  }

  // Yellow-bordered "ES KOPI SUSU" wall poster mounted cleanly on white North corner wall (exact Photo 2 & 3!)
  addBox(ckGroup, 0.84, 1.44, 0.04, -26.52, 2.02, -86.62, brightWhiteMat);
  const kopiWallPoster = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.78, 1.38)), ckKopiPosterMat);
  kopiWallPoster.position.set(-26.52, 2.02, -86.65);
  kopiWallPoster.rotation.y = Math.PI;
  ckGroup.add(kopiWallPoster);

  // Corrugated Overhanging Terrace Eave Canopy + 4 Warm Recessed Downlights (exact Photo 1 & 2!)
  const ckEave = addBox(ckGroup, 1.56, 0.08, 6.28, -27.85, 3.48, -83.6, ckCorrugatedEaveMat, undefined, true);
  ckEave.rotation.z = 0.08;
  addBox(ckGroup, 1.48, 0.08, 6.22, -27.82, 3.42, -83.6, brightWhiteMat);
  for (const lz of [-85.6, -84.2, -82.8, -81.4]) {
    addBox(ckGroup, 0.18, 0.03, 0.18, -27.78, 3.37, lz, ckSoffitLightMat);
  }

  // OFFICIAL 3-PANEL CIRCLE K RED-WHITE-ORANGE FASCIA BANNER (loaded from circlek_fascia_banner.jpg!)
  addBox(ckGroup, 1.72, 0.94, 6.38, -27.68, 4.04, -83.6, brightWhiteMat, undefined, true);
  addBox(ckGroup, 6.18, 0.94, 0.24, -24.1, 4.04, -86.58, brightWhiteMat, undefined, true);
  const ckFrontSign = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(6.28, 0.88)),
    ckFasciaMat
  );
  ckFrontSign.rotation.y = -Math.PI / 2;
  ckFrontSign.position.set(-28.56, 4.04, -83.6);
  ckGroup.add(ckFrontSign);

  const ckNorthSign = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(6.1, 0.88)),
    ckFasciaMat
  );
  ckNorthSign.rotation.y = Math.PI;
  ckNorthSign.position.set(-24.85, 4.04, -86.72);
  ckGroup.add(ckNorthSign);

  // Elevated Two-Tone Concrete Outdoor Terrace (black lower splash band + white upper band, exact Photo 2 & 3!)
  addBox(ckGroup, 1.44, 0.34, 5.45, -27.82, 0.17, -83.52, darkSteelMat, undefined, true);
  addBox(ckGroup, 1.44, 0.28, 5.45, -27.82, 0.48, -83.52, brightWhiteMat, undefined, true);
  // White end pier on South terrace edge (Photo 1 far right!)
  addBox(ckGroup, 0.44, 1.42, 0.42, -28.32, 0.71, -80.92, brightWhiteMat, undefined, true);

  // Dark-Brown Wooden 4-Bay Terrace Guardrail + Warm Wood Bar Counter + Bar Stools (exact Photo 1 & 2!)
  addBox(ckGroup, 0.08, 0.82, 4.92, -28.48, 1.03, -83.58, darkWoodMat, undefined, true);
  addBox(ckGroup, 0.42, 0.07, 4.92, -28.28, 1.46, -83.58, warmTeakWoodMat);
  for (let pz = -86.0; pz <= -81.1; pz += 1.22) {
    addBox(ckGroup, 0.09, 0.9, 0.07, -28.48, 1.05, pz, darkSteelMat);
  }
  for (const sz of [-85.2, -83.9, -82.6, -81.5]) {
    addBox(ckGroup, 0.34, 0.05, 0.34, -27.78, 1.12, sz, warmTeakWoodMat);
    addBox(ckGroup, 0.06, 0.5, 0.06, -27.78, 0.86, sz, darkSteelMat);
  }

  // Photo 1 & 2 Standing "COMBO Hemat" Black-Framed Poster Display on Terrace (z = -85.15)
  addBox(ckGroup, 0.08, 1.62, 0.78, -28.54, 1.44, -85.15, darkSteelMat, undefined, true);
  const comboFace = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.7, 1.52)), ckComboPosterMat);
  comboFace.position.set(-28.59, 1.44, -85.15);
  comboFace.rotation.y = -Math.PI / 2;
  ckGroup.add(comboFace);

  // Photo 2 & 3 White Curved-Top Vertical Menu Standee on North-West Terrace Corner (z = -86.18)
  addBox(ckGroup, 0.08, 1.52, 0.58, -28.54, 1.38, -86.18, brightWhiteMat, undefined, true);
  const menuStandFace = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.52, 1.42)), ckMenuStandMat);
  menuStandFace.position.set(-28.59, 1.38, -86.18);
  menuStandFace.rotation.y = -Math.PI / 2;
  ckGroup.add(menuStandFace);

  // Lush green hedge bushes along South-West terrace front edge (Photo 1 & 2!)
  for (const [bx, bz, sc] of [
    [-28.76, -82.5, 0.44],
    [-28.78, -81.8, 0.52],
    [-28.72, -81.1, 0.48],
  ] as const) {
    const bush = new THREE.Mesh(trackGeo(new THREE.DodecahedronGeometry(sc, 1)), shrubGreenMat);
    bush.position.set(bx, 0.42, bz);
    bush.scale.set(0.92, 1.1, 1.15);
    ckGroup.add(bush);
  }

  // 2 Parked Matic Scooters tucked beside Circle K North-West terrace (exact Photo 2 & 3 — ZERO people!)
  for (const [sx, sz, rotY, scMat] of [
    [-28.98, -84.6, -0.42, forklikCarBlackMat],
    [-27.8, -86.82, 1.35, brightWhiteMat],
  ] as const) {
    const sc = new THREE.Group();
    sc.position.set(sx, 0.04, sz);
    sc.rotation.y = rotY;
    addBox(sc, 0.46, 0.54, 1.42, 0, 0.48, 0, scMat, undefined, true);
    addBox(sc, 0.42, 0.28, 0.36, 0, 0.84, -0.45, scMat);
    addBox(sc, 0.58, 0.05, 0.06, 0, 0.96, -0.42, darkSteelMat);
    for (const wz of [-0.52, 0.52]) {
      const tw = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.22, 0.22, 0.12, 10)), tireMat);
      tw.rotation.z = Math.PI / 2;
      tw.position.set(0, 0.22, wz);
      sc.add(tw);
    }
    ckGroup.add(sc);
  }

  // OFFICIAL DOUBLE-SIDED CIRCLE K "K" + "KÖRNER" STREET PYLON (loaded from circlek_pylon_k.webp & circlek_korner_sign.jpg!)
  const pylonX = -27.55;
  const pylonZ = -85.85;
  const kPole = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.11, 0.13, 8.45, 10)),
    darkSteelMat
  );
  kPole.position.set(pylonX, 4.225, pylonZ);
  ckGroup.add(kPole);
  // Horizontal steel mounting brackets matching Photo 3 pylon pole
  for (const by of [5.65, 6.25, 6.85, 7.95]) {
    addBox(ckGroup, 0.16, 0.08, 0.95, pylonX, by, pylonZ, darkSteelMat);
  }
  // Upper Square Illuminated "K" Lightbox (y = 7.45, official circlek_pylon_k.webp on BOTH sides!)
  addBox(ckGroup, 0.32, 1.62, 1.58, pylonX, 7.45, pylonZ, brightWhiteMat, undefined, true);
  const kFaceWest = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(1.52, 1.56)), ckLogoMat);
  kFaceWest.position.set(pylonX - 0.168, 7.45, pylonZ);
  kFaceWest.rotation.y = -Math.PI / 2;
  const kFaceEast = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(1.52, 1.56)), ckLogoMat);
  kFaceEast.position.set(pylonX + 0.168, 7.45, pylonZ);
  kFaceEast.rotation.y = Math.PI / 2;
  ckGroup.add(kFaceWest, kFaceEast);

  // Lower Olive-Green "KÖRNER — SIMPLY GREAT TASTE" Signbox (y = 5.95, official circlek_korner_sign.jpg on BOTH sides!)
  addBox(ckGroup, 0.28, 0.66, 1.6, pylonX, 5.95, pylonZ, ckKornerBoxMat, undefined, true);
  const kornerFaceWest = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(1.54, 0.62)), kornerMat);
  kornerFaceWest.position.set(pylonX - 0.148, 5.95, pylonZ);
  kornerFaceWest.rotation.y = -Math.PI / 2;
  const kornerFaceEast = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(1.54, 0.62)), kornerMat);
  kornerFaceEast.position.set(pylonX + 0.148, 5.95, pylonZ);
  kornerFaceEast.rotation.y = Math.PI / 2;
  ckGroup.add(kornerFaceWest, kornerFaceEast);

  // Photo 1 exact galvanized pole with readable "DILARANG PARKIR (P dicoret merah)" circular road sign near terrace
  const noParkPole = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.038, 0.044, 3.35, 8)),
    galvPoleMat
  );
  noParkPole.position.set(-29.1, 1.675, -82.2);
  const noParkSign = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(0.64, 0.64)),
    ckNoParkMat
  );
  noParkSign.rotation.y = -Math.PI / 2;
  noParkSign.position.set(-29.15, 2.95, -82.2);
  ckGroup.add(noParkPole, noParkSign);

  group.add(ckGroup);

  // =========================================================================
  // 3. 1:1 PHOTO-MATCHED "Forklik" 4-STORY GLASS & STEEL TOWER ON WHITE COLUMNS
  //    (z = -78.2 .. -67.2, x = -29.6 .. -8.2, height ~19.25 m matching Gedung Miracle!)
  // =========================================================================
  const forklikGroup = new THREE.Group();
  forklikGroup.name = 'DipatiUkurForklikGlassBuilding';

  // Weathered cobblestone driveway (left exit ramp + open undercroft garage + right entry driveway)
  addBox(forklikGroup, 21.4, 0.08, 11.0, -18.9, 0.04, -72.7, cobbleDriveMat);

  // FLOOR 1 (y = 0 .. 4.26m): Crisp square white columns with chamfered plinth bases (exact Photo 4 & 5!)
  for (const px of [-22.1, -18.5, -14.9, -11.3, -8.6]) {
    for (const pz of [-77.1, -72.8, -68.9]) {
      addBox(forklikGroup, 0.4, 3.92, 0.4, px, 1.96, pz, brightWhiteMat, undefined, true);
      addBox(forklikGroup, 0.54, 0.14, 0.54, px, 0.11, pz, brightWhiteMat);
      addBox(forklikGroup, 0.48, 0.12, 0.48, px, 3.86, pz, brightWhiteMat);
    }
  }
  // Exposed dark steel girder ceiling slab & overhanging soffit (y = 3.92 .. 4.26m) + exposed beams + linear undercroft lights
  addBox(forklikGroup, 14.5, 0.34, 10.05, -15.45, 4.09, -73.0, darkSteelMat, undefined, true);
  for (const bx of [-22.1, -18.5, -14.9, -11.3]) {
    addBox(forklikGroup, 0.18, 0.22, 9.8, bx, 3.88, -73.0, darkSteelMat);
  }
  for (const lx of [-21.1, -17.6, -14.1]) {
    for (const lz of [-75.4, -71.0]) {
      addBox(forklikGroup, 1.65, 0.05, 0.16, lx, 3.9, lz, forklikCeilingLightMat);
    }
  }

  // Photo 5 exact recessed white ground-floor lobby reception wall with circular black "B" crest logo!
  addBox(forklikGroup, 0.28, 3.92, 4.4, -15.55, 1.96, -72.6, brightWhiteMat, undefined, true);
  addBox(forklikGroup, 0.4, 0.12, 4.44, -15.62, 3.82, -72.6, darkSteelMat);
  const lobbyEmblem = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(1.15, 1.15)), lobbyEmblemMat);
  lobbyEmblem.position.set(-15.72, 2.52, -72.6);
  lobbyEmblem.rotation.y = -Math.PI / 2;
  forklikGroup.add(lobbyEmblem);

  // Corrugated silver-grey metal privacy fence along right/South inner driveway (Photo 1 & 3 right!)
  addBox(forklikGroup, 6.2, 2.55, 0.14, -13.6, 1.275, -67.82, corrugatedFenceMat, undefined, true);
  for (let fx = -16.5; fx <= -10.5; fx += 1.5) {
    addBox(forklikGroup, 0.08, 2.6, 0.18, fx, 1.3, -67.82, darkSteelMat);
  }

  // Row of 7 warm golden wall-washer uplights glowing along North exit concrete wall (Photo 1, 2, 3 left!)
  for (let u = 0; u < 7; u += 1) {
    const ux = -24.5 + u * 0.56;
    addBox(forklikGroup, 0.14, 0.08, 0.12, ux, 0.12, -77.45, darkSteelMat);
    addBox(forklikGroup, 0.22, 0.52, 0.04, ux, 0.42, -77.5, warmUplightMat);
  }

  // 3 Sculpted Parked Cars inside open stilt parking bay (Photo 1, 4, 5: maroon hatchback, luxury black Alphard MPV, white MPV!)
  const fTireGeo = trackGeo(new THREE.CylinderGeometry(0.28, 0.28, 0.2, 14));
  const addForklikCar = (
    cx: number,
    cz: number,
    rotY: number,
    bodyMat: THREE.Material,
    len: number,
    tallMpv = false
  ) => {
    const car = new THREE.Group();
    car.position.set(cx, 0.08, cz);
    car.rotation.y = rotY;
    const lowerH = tallMpv ? 0.78 : 0.62;
    const cabinH = tallMpv ? 0.72 : 0.56;
    const cabinLen = tallMpv ? len * 0.74 : len * 0.56;
    addBox(car, 1.78, lowerH, len, 0, 0.28 + lowerH * 0.5, 0, bodyMat, undefined, true);
    addBox(car, 1.62, cabinH, cabinLen, 0, 0.28 + lowerH + cabinH * 0.44, tallMpv ? -0.06 : -0.15, bodyMat, undefined, true);
    addBox(car, 1.66, cabinH * 0.74, cabinLen * 0.9, 0, 0.28 + lowerH + cabinH * 0.44, tallMpv ? -0.06 : -0.15, darkWindowMat);
    addBox(car, 1.66, 0.22, 0.06, 0, 0.68, len * 0.5, tallMpv ? galvPoleMat : brightWhiteMat);
    addBox(car, 1.66, 0.16, 0.06, 0, 0.72, -len * 0.5, circleKRedMat);
    for (const wx of [-0.8, 0.8]) {
      for (const wz of [-len * 0.31, len * 0.31]) {
        const t = new THREE.Mesh(fTireGeo, tireMat);
        t.rotation.z = Math.PI / 2;
        t.position.set(wx, 0.28, wz);
        car.add(t);
      }
    }
    forklikGroup.add(car);
  };
  addForklikCar(-20.4, -74.8, Math.PI / 2 + 0.05, forklikCarMaroonMat, 4.05, false);
  addForklikCar(-19.6, -72.2, Math.PI / 2 - 0.03, forklikCarBlackMat, 4.75, true);
  addForklikCar(-16.8, -69.8, Math.PI / 2 + 0.02, forklikCarWhiteMat, 4.35, true);

  // 2 Parked matic scooters tucked beside right garage wall
  for (const [sx, sz] of [
    [-19.8, -70.6],
    [-20.6, -70.4],
  ] as const) {
    addBox(forklikGroup, 0.42, 0.58, 1.45, sx, 0.46, sz, darkSteelMat);
    addBox(forklikGroup, 0.54, 0.06, 0.08, sx, 0.96, sz - 0.48, galvPoleMat);
  }

  // FLOORS 2, 3 & 4 (y = 4.26 .. 19.25m — EXACT 4-STORY HEIGHT MATCHING GEDUNG MIRACLE ~19.2m!)
  // Interior L2 (4.26), L3 (8.80), L4 (13.35) floor slabs & cantilevered roof crown (18.95..19.25)
  addBox(forklikGroup, 13.9, 0.26, 9.5, -15.4, 4.39, -73.0, forklikInteriorWallMat);
  addBox(forklikGroup, 13.9, 0.28, 9.5, -15.4, 8.8, -73.0, forklikInteriorWallMat);
  addBox(forklikGroup, 13.9, 0.28, 9.5, -15.4, 13.35, -73.0, forklikInteriorWallMat);
  // Roof deck + overhanging dark-steel canopy + crisp white top parapet crown (maxY = 19.25m!)
  addBox(forklikGroup, 14.3, 0.3, 9.85, -15.4, 18.82, -73.0, darkSteelMat, undefined, true);
  addBox(forklikGroup, 14.45, 0.28, 9.95, -15.4, 19.11, -73.0, brightWhiteMat, undefined, true);

  // Full-height structural concrete shear walls on Rear (-8.55) & North (-77.65) rising to y = 19.1m (Photo 3 & 4!)
  addBox(forklikGroup, 0.34, 19.05, 9.65, -8.55, 9.525, -73.0, forklikInteriorWallMat);
  addBox(forklikGroup, 13.9, 19.05, 0.34, -15.4, 9.525, -77.65, forklikPlanterMat);

  // Continuous interior white structural columns rising cleanly through L2, L3, L4 (Photo 4 & 5!)
  for (const ix of [-20.5, -15.4, -10.8]) {
    for (const iz of [-75.6, -70.4]) {
      addBox(forklikGroup, 0.38, 14.4, 0.38, ix, 11.55, iz, brightWhiteMat);
    }
  }

  // Interior cafe/office tables across L2, L3, L4 + Photo 5 white potted indoor plants lined along L2 front glass sill!
  for (const fy of [4.52, 8.94, 13.49]) {
    for (const tz of [-75.2, -72.8, -70.4]) {
      addBox(forklikGroup, 1.15, 0.06, 1.35, -19.2, fy + 0.72, tz, darkWoodMat);
      addBox(forklikGroup, 0.12, 0.72, 0.12, -19.2, fy + 0.36, tz, darkSteelMat);
    }
  }
  for (let pz = -76.5; pz <= -69.5; pz += 1.4) {
    addBox(forklikGroup, 0.26, 0.28, 0.26, -21.95, 4.66, pz, brightWhiteMat);
    const leaf = new THREE.Mesh(trackGeo(new THREE.DodecahedronGeometry(0.24, 0)), shrubGreenMat);
    leaf.position.set(-21.95, 5.02, pz);
    forklikGroup.add(leaf);
  }

  // Iconic bright white linear fluorescent ceiling tubes shining vividly through glass L2, L3 & L4 (Photo 3 & 4!)
  for (const ly of [8.54, 13.08, 17.65]) {
    for (const [lx, lz, rotY] of [
      [-20.6, -75.0, 0.18],
      [-20.6, -71.2, -0.18],
      [-17.2, -74.6, 0.0],
      [-17.2, -71.0, 0.0],
    ] as const) {
      const tube = addBox(forklikGroup, 2.3, 0.1, 0.26, lx, ly, lz, forklikCeilingLightMat);
      tube.rotation.y = rotY;
    }
  }

  // Translucent dark-tinted glass curtain wall wrapping West (-X) & South (+Z) facades across L2, L3 & L4 (y = 4.26..17.95)
  addBox(forklikGroup, 0.08, 13.7, 9.5, -22.36, 11.1, -73.0, forklikGlassMat);
  addBox(forklikGroup, 13.9, 13.7, 0.08, -15.4, 11.1, -68.26, forklikGlassMat);

  // Photo 4 exact upper L4 bright-white concrete clerestory spandrel band & recessed dark penthouse windows (y = 17.45..18.7)
  addBox(forklikGroup, 0.26, 0.42, 9.68, -22.32, 17.65, -73.0, brightWhiteMat);
  addBox(forklikGroup, 14.0, 0.42, 0.26, -15.4, 17.65, -68.24, brightWhiteMat);
  addBox(forklikGroup, 0.22, 0.92, 9.6, -22.15, 18.28, -73.0, darkWindowMat);
  for (let pz = -77.4; pz <= -68.4; pz += 1.8) {
    addBox(forklikGroup, 0.28, 1.0, 0.34, -22.32, 18.28, pz, brightWhiteMat);
  }

  // Crisp exterior dark-steel curtain-wall horizontal floor spandrels, balcony ledges & safety handrails (Photo 3, 4, 5!)
  for (const my of [4.26, 6.55, 8.8, 11.08, 13.35, 15.65, 17.45, 18.82]) {
    addBox(forklikGroup, 0.2, 0.16, 9.7, -22.42, my, -73.0, darkSteelMat);
    addBox(forklikGroup, 14.12, 0.16, 0.2, -15.4, my, -68.22, darkSteelMat);
  }
  // Photo 5 sleek dark exterior balcony guardrail on L2 & L3 front edge
  for (const railY of [5.32, 9.86, 14.42]) {
    addBox(forklikGroup, 0.05, 0.05, 9.68, -22.5, railY, -73.0, darkSteelMat);
    addBox(forklikGroup, 14.1, 0.05, 0.05, -15.4, railY, -68.18, darkSteelMat);
  }
  // Full-height vertical aluminum mullions wrapping West & South curtain walls (y = 4.26..18.82)
  for (let mz = -77.6; mz <= -68.3; mz += 1.55) {
    addBox(forklikGroup, 0.14, 14.6, 0.08, -22.42, 11.55, mz, darkSteelMat);
  }
  for (let mx = -22.2; mx <= -8.6; mx += 2.25) {
    addBox(forklikGroup, 0.08, 14.6, 0.14, mx, 11.55, -68.22, darkSteelMat);
  }
  // Signature slim vertical exterior steel louver fins wrapping South-West corner & South edge across all 3 upper glass floors (Photo 3, 4, 5!)
  for (let fl = 0; fl < 6; fl += 1) {
    addBox(forklikGroup, 0.05, 14.6, 0.05, -22.56, 11.55, -69.85 + fl * 0.34, darkSteelMat);
  }
  for (let sl = 0; sl < 5; sl += 1) {
    addBox(forklikGroup, 0.05, 14.6, 0.05, -22.3 + sl * 0.45, 11.55, -68.12, darkSteelMat);
  }

  // Left (North) concrete exit ramp retaining wall, folded iron gate, street electrical box & short black steel fence with red "OUT" sign (Photo 1 & 4!)
  addBox(forklikGroup, 6.2, 2.35, 0.26, -26.1, 1.175, -78.05, forklikPlanterMat, undefined, true);
  // Folded dark iron exit gate leaf resting flat against North wall + street-side electrical cabinet (Photo 1 far left!)
  addBox(forklikGroup, 1.85, 1.95, 0.06, -27.95, 1.02, -77.88, darkSteelMat);
  addBox(forklikGroup, 0.42, 1.48, 0.36, -29.22, 0.74, -77.96, darkConcreteMat, undefined, true);
  addBox(forklikGroup, 0.32, 0.92, 0.04, -29.22, 0.88, -77.77, galvPoleMat);
  // Short dark iron welded-mesh fence ONLY on left/North side beside exit driveway (z = -76.5 .. -74.6, leaves yellow Forklik unobstructed!)
  addBox(forklikGroup, 0.06, 0.06, 1.95, -27.9, 2.02, -75.55, darkSteelMat);
  addBox(forklikGroup, 0.06, 0.06, 1.95, -27.9, 1.48, -75.55, darkSteelMat);
  addBox(forklikGroup, 0.06, 0.06, 1.95, -27.9, 0.92, -75.55, darkSteelMat);
  for (let fz = -76.48; fz <= -74.6; fz += 0.22) {
    addBox(forklikGroup, 0.032, 1.12, 0.032, -27.9, 1.48, fz, darkSteelMat);
  }
  const outSign = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.42, 0.42)), outRedSignMat);
  outSign.position.set(-28.02, 1.58, -76.56);
  outSign.rotation.y = -Math.PI / 2;
  forklikGroup.add(outSign);

  // Low Smooth Grey Concrete Front Planter Wall (x = -27.9, z = -76.5 .. -69.6, h = 0.88m — Photo 1 & 2 foreground!)
  addBox(forklikGroup, 0.72, 0.86, 6.95, -27.9, 0.43, -73.02, forklikPlanterMat, undefined, true);
  addBox(forklikGroup, 0.78, 0.06, 7.02, -27.9, 0.88, -73.02, brightWhiteMat);
  addBox(forklikGroup, 0.56, 0.08, 6.75, -27.9, 0.87, -73.02, forklikSoilMat);

  // Photo 5 exact vertical black-and-yellow "MASUK ->" sign on South planter entry post (z = -69.56!)
  addBox(forklikGroup, 0.06, 1.35, 0.06, -27.9, 0.68, -69.54, darkSteelMat);
  const masukFace = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.26, 0.52)), masukSignMat);
  masukFace.position.set(-27.96, 1.04, -69.54);
  masukFace.rotation.y = -Math.PI / 2;
  forklikGroup.add(masukFace);

  // Ornamental tropical plants (spiky agave tufts & slim potted fan palm) growing cleanly inside the planter behind Forklik letters
  const agaveBladeGeo = trackGeo(new THREE.PlaneGeometry(0.11, 0.65));
  for (const pz of [-75.6, -74.1, -72.8, -71.5, -70.2]) {
    for (let b = 0; b < 6; b += 1) {
      const ang = (b / 6) * Math.PI * 2;
      const blade = new THREE.Mesh(agaveBladeGeo, b % 2 === 0 ? forklikAgaveMat : shrubGreenMat);
      blade.position.set(-27.76 + Math.cos(ang) * 0.12, 1.15, pz + Math.sin(ang) * 0.12);
      blade.rotation.y = -ang;
      blade.rotation.z = 0.42;
      forklikGroup.add(blade);
    }
  }
  // Slender ornamental center palm rising behind the Forklik emblem (Photo 1 & 3 center)
  const centerPalmTrunk = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.055, 0.08, 2.3, 8)),
    darkWoodMat
  );
  centerPalmTrunk.position.set(-26.8, 1.15, -72.9);
  forklikGroup.add(centerPalmTrunk);
  for (let f = 0; f < 6; f += 1) {
    const ang = (f / 6) * Math.PI * 2;
    const frond = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.18, 0.03, 1.15)), shrubGreenMat);
    frond.position.set(-26.8 + Math.sin(ang) * 0.48, 2.28, -72.9 + Math.cos(ang) * 0.48);
    frond.rotation.y = ang;
    frond.rotation.x = 0.35;
    forklikGroup.add(frond);
  }

  // Freestanding Bright Illuminated Yellow "Forklik" + Circular Emblem Sign rising cleanly on slim dark steel legs above planter!
  for (const lz of [-74.7, -73.4, -71.8, -70.4]) {
    addBox(forklikGroup, 0.045, 0.45, 0.045, -27.85, 1.06, lz, darkSteelMat);
  }
  const forklikSign = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(5.35, 1.35)),
    forklikMat
  );
  forklikSign.rotation.y = -Math.PI / 2;
  forklikSign.position.set(-27.94, 1.66, -72.55);
  forklikGroup.add(forklikSign);

  // Two clean grey concrete sidewalk seating cubes + parked NMAX-style scooter on right (Photo 1 foreground — ZERO people!)
  for (const [cx, cz] of [
    [-28.68, -73.3],
    [-28.68, -72.0],
  ] as const) {
    addBox(forklikGroup, 0.46, 0.46, 0.46, cx, 0.23, cz, darkConcreteMat, undefined, true);
  }
  // Parked dark-grey/silver maxi-scooter (NMAX-style) angled near South seating cube (exact Photo 1 right!)
  const nmaxGroup = new THREE.Group();
  nmaxGroup.position.set(-28.75, 0.04, -70.65);
  nmaxGroup.rotation.y = -0.35;
  addBox(nmaxGroup, 0.56, 0.58, 1.72, 0, 0.54, 0, forklikCarBlackMat, undefined, true);
  addBox(nmaxGroup, 0.48, 0.32, 0.55, 0, 0.92, -0.52, galvPoleMat); // Front cowl & silver trim
  addBox(nmaxGroup, 0.42, 0.28, 0.06, 0, 1.18, -0.58, darkWindowMat); // Windscreen
  addBox(nmaxGroup, 0.66, 0.05, 0.06, 0, 1.04, -0.44, darkSteelMat); // Handlebars
  addBox(nmaxGroup, 0.28, 0.24, 0.28, 0, 0.95, 0.46, brightWhiteMat); // White helmet resting on seat!
  for (const wz of [-0.62, 0.62]) {
    const sw = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.24, 0.24, 0.14, 12)), tireMat);
    sw.rotation.z = Math.PI / 2;
    sw.position.set(0, 0.24, wz);
    nmaxGroup.add(sw);
  }
  forklikGroup.add(nmaxGroup);

  // Right (South) Entry Driveway flanked by White Flat-Roofed Clinic/Notaris Corner + 2-Tier Institutional Signboard + Red Awning (Photo 1 right!)
  addBox(forklikGroup, 3.2, 3.05, 1.6, -26.0, 1.525, -67.95, brightWhiteMat, undefined, true);
  addBox(forklikGroup, 3.6, 0.28, 1.85, -26.15, 3.16, -67.95, brightWhiteMat, undefined, true);
  // Two dark poles + crisp 2-tier institutional signboard facing West
  for (const sz of [-68.45, -67.45]) {
    addBox(forklikGroup, 0.05, 3.15, 0.05, -27.85, 1.575, sz, darkSteelMat);
  }
  addBox(forklikGroup, 0.06, 1.48, 1.24, -27.88, 2.55, -67.95, darkSteelMat);
  const notarisFace = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(1.18, 1.42)),
    notarisSignMat
  );
  notarisFace.position.set(-27.92, 2.55, -67.95);
  notarisFace.rotation.y = -Math.PI / 2;
  forklikGroup.add(notarisFace);
  // Red market/parking canopy tent tucked behind the white corner wall (Photo 1 far-right detail!)
  const redCanopy = new THREE.Mesh(
    trackGeo(new THREE.ConeGeometry(1.05, 0.54, 4)),
    circleKRedMat
  );
  redCanopy.position.set(-24.8, 2.65, -68.8);
  redCanopy.rotation.y = Math.PI / 4;
  forklikGroup.add(redCanopy);

  group.add(forklikGroup);

  // =========================================================================
  // 4. STREET-FOOD & COFFEE GEROBACKS FLANKING BHINNEKA & FÓRKLIK
  //    (All strictly >= -29.75 minX!)
  // =========================================================================
  const gerobaksGroup = new THREE.Group();
  gerobaksGroup.name = 'DipatiUkurSmartOppositeGerobaks';

  const addStreetCart = (
    cx: number,
    cz: number,
    bannerMat: THREE.Material,
    accentMat: THREE.Material,
    hasUmbrella = false
  ) => {
    const cart = new THREE.Group();
    cart.position.set(cx, 0, cz);
    // Wooden/metal counter chassis
    addBox(cart, 0.78, 0.88, 1.68, 0, 0.62, 0, accentMat, undefined, true);
    // Glass upper display vitrine + corrugated silver roof canopy
    addBox(cart, 0.72, 0.68, 1.32, 0, 1.4, 0.08, darkWindowMat);
    addBox(cart, 0.98, 0.08, 1.84, 0, 1.84, 0, brightWhiteMat, undefined, true);
    // Graphic poster facing Jl. Dipati Ukur (-X)
    const banner = new THREE.Mesh(
      trackGeo(new THREE.PlaneGeometry(1.56, 0.74)),
      bannerMat
    );
    banner.rotation.y = -Math.PI / 2;
    banner.position.set(-0.4, 0.64, 0);
    cart.add(banner);
    // Wheels (max protrusion: -0.45)
    for (const wz of [-0.54, 0.54]) {
      const w = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.2, 0.2, 0.07, 10)), tireMat);
      w.rotation.z = Math.PI / 2;
      w.position.set(-0.36, 0.2, wz);
      cart.add(w);
    }
    if (hasUmbrella) {
      const pole = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.03, 0.03, 2.3, 8)), galvPoleMat);
      pole.position.set(0.22, 1.2, -0.55);
      const canopy = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.75, 0.36, 10)), travelokaMat);
      canopy.position.set(0.22, 2.38, -0.55);
      cart.add(pole, canopy);
    }
    gerobaksGroup.add(cart);
  };

  // North curb street-food & K-PAPS Coffee carts (x = -29.15 -> minX ~ -29.68!)
  addStreetCart(-29.15, -102.5, sempolMat, darkWoodMat, true);
  addStreetCart(-29.15, -100.2, brewMat, royalBlueMat, false);
  addStreetCart(-29.15, -97.8, kpapsMat, circleKRedMat, false);

  // Small street-side coffee trike cart tucked on North edge beside Forklik (clear of yellow Forklik sign & right entry driveway!)
  addStreetCart(-29.1, -75.6, brewMat, brightWhiteMat, false);

  group.add(gerobaksGroup);

  const dispose = () => {
    blockDisposed = true;
    geometries.forEach((g) => g.dispose());
    materials.forEach((m) => m.dispose());
    textures.forEach((t) => t.dispose());
  };

  return { group, dispose };
}
