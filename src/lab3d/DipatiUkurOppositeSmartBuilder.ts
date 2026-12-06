import * as THREE from 'three';
import { createBotanicalLeafClusterTexture } from './CourtyardVisualAssets';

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

function createJackalEmblemTexture(
  trackTex: (t: THREE.CanvasTexture) => THREE.CanvasTexture
): THREE.CanvasTexture | null {
  const created = makeCanvas(512, 256);
  if (!created) return null;
  const { canvas, ctx } = created;

  ctx.clearRect(0, 0, 512, 256);

  // Iconic Jackal Holidays oval royal-blue badge with red top crest & bright gold wave ribbon (Photos 1, 2, 3!)
  ctx.fillStyle = '#0f3685';
  ctx.beginPath();
  ctx.ellipse(256, 134, 212, 92, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.lineWidth = 12;
  ctx.strokeStyle = '#dc2626';
  ctx.stroke();

  // Golden sun/wave banner across center
  ctx.fillStyle = '#facc15';
  ctx.beginPath();
  ctx.ellipse(256, 136, 188, 38, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#0f172a';
  ctx.font = 'italic 900 38px Georgia, serif';
  ctx.fillText('Jackal Holidays', 256, 132);
  ctx.font = 'bold 18px "Segoe UI", Arial, sans-serif';
  ctx.fillStyle = '#fef08a';
  ctx.fillText('LUXURY SHUTTLE • DIPATI UKUR', 256, 188);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return trackTex(tex);
}

/**
 * Photos 3 & 5 exact bold freestanding golden-yellow "JACKAL HOLIDAYS" cutout lettering above front wall.
 */
function createJackalLettersTexture(
  trackTex: (t: THREE.CanvasTexture) => THREE.CanvasTexture
): THREE.CanvasTexture | null {
  const created = makeCanvas(1024, 192);
  if (!created) return null;
  const { canvas, ctx } = created;

  ctx.clearRect(0, 0, 1024, 192);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '900 108px "Segoe UI", Arial, sans-serif';
  // Crisp dark 3D bevel drop-shadow behind yellow letters
  ctx.fillStyle = '#1e293b';
  ctx.fillText('JACKAL HOLIDAYS', 518, 106);
  ctx.lineWidth = 10;
  ctx.strokeStyle = '#92400e';
  ctx.strokeText('JACKAL HOLIDAYS', 512, 98);
  ctx.fillStyle = '#facc15';
  ctx.fillText('JACKAL HOLIDAYS', 512, 98);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return trackTex(tex);
}

/**
 * Photo 2 far-left iconic red vertical street billboard ("Selalu ada YOGYA di antara kita").
 */
function createYogyaBillboardTexture(
  trackTex: (t: THREE.CanvasTexture) => THREE.CanvasTexture
): THREE.CanvasTexture | null {
  const created = makeCanvas(320, 448);
  if (!created) return null;
  const { canvas, ctx } = created;

  ctx.fillStyle = '#dc2626';
  ctx.fillRect(0, 0, 320, 448);
  ctx.strokeStyle = '#14532d';
  ctx.lineWidth = 12;
  ctx.strokeRect(6, 6, 308, 436);

  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 26px "Segoe UI", Arial, sans-serif';
  ctx.fillText('Selalu ada', 160, 68);
  ctx.font = '900 66px "Segoe UI", Arial, sans-serif';
  ctx.fillText('YOGYA', 160, 134);
  ctx.font = 'bold 24px "Segoe UI", Arial, sans-serif';
  ctx.fillText('di antara kita', 160, 178);

  // Stylized warm family shopping graphic silhouette
  ctx.fillStyle = '#2563eb';
  ctx.fillRect(92, 260, 52, 94);
  ctx.fillStyle = '#f97316';
  ctx.fillRect(172, 272, 48, 82);
  ctx.fillStyle = '#fde68a';
  ctx.beginPath();
  ctx.arc(118, 236, 22, 0, Math.PI * 2);
  ctx.arc(196, 248, 20, 0, Math.PI * 2);
  ctx.fill();

  // White bottom footer with YOGYA & GRIYA badges
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(12, 368, 296, 68);
  ctx.fillStyle = '#dc2626';
  ctx.font = '900 22px "Segoe UI", Arial, sans-serif';
  ctx.fillText('YOGYA', 92, 410);
  ctx.fillStyle = '#15803d';
  ctx.fillText('GRIYA', 226, 410);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return trackTex(tex);
}

/**
 * Photos 1, 2, 3, 5 exact Jackal Holidays HiAce side livery (white van with sweeping diagonal
 * golden-yellow, orange, crimson, purple & royal-blue wave stripes + fleet code JH-289).
 */
function createJackalVanLiveryTexture(
  trackTex: (t: THREE.CanvasTexture) => THREE.CanvasTexture
): THREE.CanvasTexture | null {
  const created = makeCanvas(512, 256);
  if (!created) return null;
  const { canvas, ctx } = created;

  ctx.fillStyle = '#f1f5f9';
  ctx.fillRect(0, 0, 512, 256);

  // Dark tinted upper passenger cabin window band
  ctx.fillStyle = '#111827';
  ctx.fillRect(42, 28, 418, 86);

  // Signature Jackal Holidays sweeping multi-color diagonal stripes across rear/mid body
  const stripeColors = ['#eab308', '#ea580c', '#be185d', '#6d28d9', '#1d4ed8'];
  stripeColors.forEach((col, idx) => {
    ctx.strokeStyle = col;
    ctx.lineWidth = 18;
    ctx.beginPath();
    const ox = 168 + idx * 24;
    ctx.moveTo(ox, 242);
    ctx.quadraticCurveTo(ox + 56, 152, ox + 118, 12);
    ctx.stroke();
  });

  // Top rear navy header band & crisp fleet ID
  ctx.fillStyle = '#1e3a8a';
  ctx.fillRect(368, 24, 134, 40);
  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 18px "Segoe UI", Arial, sans-serif';
  ctx.fillText('JH-289', 152, 66);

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
 * Photo 2 exact iconic black-and-yellow diamond/shield pole sign ("CAFE & BILLIARD")
 * standing tall on the North side of Forklik's planter!
 */
function createCafeBilliardSignTexture(
  trackTex: (t: THREE.CanvasTexture) => THREE.CanvasTexture
): THREE.CanvasTexture | null {
  const created = makeCanvas(512, 512);
  if (!created) return null;
  const { canvas, ctx } = created;

  ctx.clearRect(0, 0, 512, 512);

  // Classic pentagon/shield shape with bold yellow border and deep matte charcoal fill
  ctx.beginPath();
  ctx.moveTo(72, 26);
  ctx.lineTo(440, 26);
  ctx.lineTo(486, 224);
  ctx.lineTo(256, 488);
  ctx.lineTo(26, 224);
  ctx.closePath();
  ctx.fillStyle = '#181c22';
  ctx.fill();
  ctx.lineWidth = 22;
  ctx.strokeStyle = '#facc15';
  ctx.stroke();

  // Top yellow coffee/billiard emblem circle
  ctx.fillStyle = '#facc15';
  ctx.beginPath();
  ctx.arc(256, 98, 42, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#181c22';
  ctx.beginPath();
  ctx.moveTo(234, 82);
  ctx.lineTo(278, 82);
  ctx.lineTo(268, 122);
  ctx.lineTo(244, 122);
  ctx.closePath();
  ctx.fill();

  // Bold italicized white "CAFE &" and "BILLIARD" typography with crisp black outline
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.strokeStyle = '#090b0f';
  ctx.lineWidth = 12;
  ctx.fillStyle = '#f8fafc';
  ctx.font = 'italic 900 84px "Segoe UI", Arial, sans-serif';
  ctx.strokeText('CAFE &', 256, 206);
  ctx.fillText('CAFE &', 256, 206);

  ctx.font = 'italic 900 82px "Segoe UI", Arial, sans-serif';
  ctx.strokeText('BILLIARD', 256, 294);
  ctx.fillText('BILLIARD', 256, 294);

  // Subtle yellow accent swoosh below text
  ctx.fillStyle = '#facc15';
  ctx.fillRect(156, 356, 200, 12);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return trackTex(tex);
}

/**
 * Photos 1, 3, 4, 5 exact golden-yellow vertical "IN" sign with white circle mounted on South end of Forklik's mesh fence.
 */
function createYellowInSignTexture(
  trackTex: (t: THREE.CanvasTexture) => THREE.CanvasTexture
): THREE.CanvasTexture | null {
  const created = makeCanvas(128, 256);
  if (!created) return null;
  const { canvas, ctx } = created;

  ctx.fillStyle = '#eab308';
  ctx.fillRect(0, 0, 128, 256);
  ctx.strokeStyle = '#fef08a';
  ctx.lineWidth = 6;
  ctx.strokeRect(4, 4, 120, 248);

  // White circle badge with crisp grey/black "IN" lettering
  ctx.fillStyle = '#f8fafc';
  ctx.beginPath();
  ctx.arc(64, 128, 42, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#64748b';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '900 36px "Segoe UI", Arial, sans-serif';
  ctx.fillText('IN', 64, 130);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return trackTex(tex);
}

/**
 * Photo 4 exact Bandung striped granite sidewalk driveway apron (alternating weathered grey & muted terracotta-red bands).
 */
function createStripedDrivewayApronTexture(
  trackTex: (t: THREE.CanvasTexture) => THREE.CanvasTexture
): THREE.CanvasTexture | null {
  const created = makeCanvas(256, 256);
  if (!created) return null;
  const { canvas, ctx } = created;

  ctx.fillStyle = '#929699';
  ctx.fillRect(0, 0, 256, 256);

  // Alternating Bandung sidewalk red-terracotta and grey paving stripes across driveway mouth
  const stripes: Array<[number, number, string]> = [
    [0, 34, '#9a9d9e'],
    [34, 46, '#8f5d57'],
    [80, 44, '#888b8d'],
    [124, 42, '#9fa2a3'],
    [166, 46, '#8b5a54'],
    [212, 44, '#8a8d8f'],
  ];
  for (const [sy, sh, col] of stripes) {
    ctx.fillStyle = col;
    ctx.fillRect(0, sy, 256, sh);
  }
  // Subtle paving block mortar grid lines
  ctx.strokeStyle = 'rgba(42, 45, 48, 0.35)';
  ctx.lineWidth = 2;
  for (let x = 0; x <= 256; x += 32) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 256);
    ctx.stroke();
  }
  for (let y = 0; y <= 256; y += 24) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(256, y);
    ctx.stroke();
  }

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
  const rawOppLeafTex = createBotanicalLeafClusterTexture();
  const oppBotanicalLeafTex = rawOppLeafTex ? trackTex(rawOppLeafTex) : null;
  const oppBotanicalLeafMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: oppBotanicalLeafTex ?? undefined,
      alphaTest: 0.42,
      side: THREE.DoubleSide,
      roughness: 0.86,
    })
  );
  // Reusable 3-plane crossed botanical leaf cluster geometry (zero low-poly dodecahedron balls!)
  const buildOppCrossedLeafGeo = (): THREE.BufferGeometry => {
    const p1 = new THREE.PlaneGeometry(1, 1);
    const p2 = new THREE.PlaneGeometry(1, 1);
    p2.rotateY(Math.PI * 0.5);
    const p3 = new THREE.PlaneGeometry(1, 1);
    p3.rotateX(Math.PI * 0.42);
    p3.rotateY(Math.PI * 0.25);
    const merged = new THREE.BufferGeometry();
    const posArr: number[] = [];
    const normArr: number[] = [];
    const uvArr: number[] = [];
    const idxArr: number[] = [];
    let vOff = 0;
    for (const part of [p1, p2, p3]) {
      const p = part.attributes.position;
      const n = part.attributes.normal;
      const u = part.attributes.uv;
      for (let i = 0; i < p.count; i += 1) {
        posArr.push(p.getX(i), p.getY(i), p.getZ(i));
        normArr.push(n.getX(i), n.getY(i), n.getZ(i));
        uvArr.push(u.getX(i), u.getY(i));
      }
      if (part.index) {
        for (let i = 0; i < part.index.count; i += 1) idxArr.push(part.index.getX(i) + vOff);
      }
      vOff += p.count;
      part.dispose();
    }
    merged.setAttribute('position', new THREE.Float32BufferAttribute(posArr, 3));
    merged.setAttribute('normal', new THREE.Float32BufferAttribute(normArr, 3));
    merged.setAttribute('uv', new THREE.Float32BufferAttribute(uvArr, 2));
    merged.setIndex(idxArr);
    return trackGeo(merged);
  };
  const oppCrossedLeafGeo = buildOppCrossedLeafGeo();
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

  const jackalEmblemTex = createJackalEmblemTexture(trackTex);
  const jackalEmblemMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: jackalEmblemTex ?? undefined,
      alphaTest: 0.35,
      side: THREE.DoubleSide,
      roughness: 0.32,
    })
  );
  const jackalLettersTex = createJackalLettersTexture(trackTex);
  const jackalLettersMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: jackalLettersTex ?? undefined,
      emissive: 0xfacc15,
      emissiveMap: jackalLettersTex ?? undefined,
      emissiveIntensity: 0.25,
      alphaTest: 0.35,
      side: THREE.DoubleSide,
      roughness: 0.34,
    })
  );
  const yogyaBillboardTex = createYogyaBillboardTexture(trackTex);
  const yogyaBillboardMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: yogyaBillboardTex ? 0xffffff : 0xdc2626,
      map: yogyaBillboardTex ?? undefined,
      roughness: 0.38,
      side: THREE.DoubleSide,
    })
  );
  const jackalVanLiveryTex = createJackalVanLiveryTexture(trackTex);
  const jackalVanLiveryMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: jackalVanLiveryTex ? 0xffffff : 0xf1f5f9,
      map: jackalVanLiveryTex ?? undefined,
      roughness: 0.3,
      metalness: 0.16,
    })
  );
  const jackalRoofMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xe2e6ea, roughness: 0.68, metalness: 0.16 })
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
    const bindOfficialTex = (
      url: string,
      targetMat: THREE.MeshStandardMaterial,
      cropRightMargin = false
    ) => {
      ckLoader.load(
        url,
        (loadedTex) => {
          if (blockDisposed) {
            loadedTex.dispose();
            return;
          }
          loadedTex.colorSpace = THREE.SRGBColorSpace;
          if (cropRightMargin) {
            loadedTex.repeat.set(0.84, 1);
            loadedTex.offset.set(0.01, 0);
          }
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
    bindOfficialTex(CIRCLE_K_PYLON_K_URL, ckLogoMat, true);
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
  const jeepBeigeMat = trackMat(
    new THREE.MeshPhysicalMaterial({ color: 0xd6cab0, roughness: 0.36, metalness: 0.22, clearcoat: 0.55 })
  );
  const cherryRedCarMat = trackMat(
    new THREE.MeshPhysicalMaterial({ color: 0xb91c1c, roughness: 0.2, metalness: 0.42, clearcoat: 0.9 })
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
  const meshFenceGreyMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x525a62, roughness: 0.52, metalness: 0.55 })
  );
  const limeChairMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x84cc16, roughness: 0.48, metalness: 0.06 })
  );
  const vendingCyanMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0369a1,
      emissiveIntensity: 0.55,
      roughness: 0.28,
    })
  );
  const cafeBilliardTex = createCafeBilliardSignTexture(trackTex);
  const cafeBilliardMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: cafeBilliardTex ?? undefined,
      transparent: true,
      alphaTest: 0.35,
      roughness: 0.38,
      side: THREE.DoubleSide,
    })
  );
  const yellowInTex = createYellowInSignTexture(trackTex);
  const yellowInSignMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: yellowInTex ? 0xffffff : 0xeab308,
      map: yellowInTex ?? undefined,
      roughness: 0.4,
      side: THREE.DoubleSide,
    })
  );
  const stripedApronTex = createStripedDrivewayApronTexture(trackTex);
  const stripedApronMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: stripedApronTex ? 0xffffff : 0x8f8e8c,
      map: stripedApronTex ?? undefined,
      roughness: 0.9,
      metalness: 0.02,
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
  // 1. MASSIVE 1:1 "JACKAL HOLIDAYS" 3-STORY SHUTTLE HUB BEHIND CIRCLE K
  //    (z = -103.8 .. -80.5, x = -29.5 .. -7.2, height ~15.8m — exact Satellite & 4 Street View Photos!)
  // =========================================================================
  const blueBldg = new THREE.Group();
  blueBldg.name = 'DipatiUkurBlueCommercialBuilding';

  // Wide elevated shuttle forecourt apron (x = -29.5 .. -7.2, z = -103.8 .. -86.8)
  addBox(blueBldg, 22.3, 0.08, 17.0, -18.35, 0.04, -95.3, forecourtMat);
  // Subtle perimeter low retaining divider between Jackal South driveway & Circle K north
  addBox(blueBldg, 5.2, 0.72, 0.26, -24.2, 0.36, -87.0, concretePlasterMat, undefined, true);

  // FLOOR 1 (y = 0 .. 4.4m): Massive open recessed shuttle boarding terminal + rear hall extending right behind Circle K!
  // Rear ticketing & boarding building core (x = -15.8 .. -7.2, z = -103.6 .. -80.5)
  addBox(blueBldg, 8.6, 4.4, 23.1, -11.5, 2.2, -92.05, concretePlasterMat, undefined, true);
  // Dark recessed ticketing & waiting lounge glass wall along boarding bay (z = -102.5 .. -87.4)
  addBox(blueBldg, 0.18, 3.6, 15.1, -15.85, 1.95, -94.95, darkWindowMat);
  // Rear ground-floor enclosure tucked cleanly behind Circle K (x = -20.4 .. -15.8, z = -86.6 .. -80.5)
  addBox(blueBldg, 4.6, 4.4, 6.1, -18.1, 2.2, -83.55, concretePlasterMat, undefined, true);
  // 5 sturdy square structural columns supporting massive overhanging L2/L3 terminal (exact Photos 1, 3, 5!)
  for (const colZ of [-102.5, -98.0, -93.5, -89.0, -86.8]) {
    addBox(blueBldg, 0.62, 4.4, 0.62, -20.0, 2.2, colZ, concretePlasterMat, undefined, true);
  }
  // Hanging boarding bay directional gate signs ("JALUR 1 .. JALUR 4", exact Photos 3 & 5!)
  for (const gz of [-100.2, -95.8, -91.2, -87.8]) {
    addBox(blueBldg, 0.12, 0.34, 1.05, -20.1, 3.85, gz, darkSteelMat);
    addBox(blueBldg, 0.14, 0.08, 0.85, -20.14, 3.85, gz, brightWhiteMat);
  }

  // FLOORS 2 & 3 (y = 4.4 .. 13.55m): Massive 23.3m-wide silver-white ACP volume extending behind Circle K (-80.5) to -103.8!
  addBox(blueBldg, 13.2, 9.1, 23.3, -13.8, 8.95, -92.15, acpSilverMat, undefined, true);

  // Projecting Royal-Blue L1 Canopy Fascia (y = 4.15 .. 4.58m) + Dark Charcoal Corrugated Mezzanine Band (y = 4.58 .. 6.45m, Photos 1, 3, 5!)
  addBox(blueBldg, 13.6, 0.44, 23.6, -13.9, 4.36, -92.15, royalBlueMat, undefined, true);
  addBox(blueBldg, 0.34, 1.88, 15.8, -20.52, 5.52, -95.6, darkSteelMat, undefined, true);

  // Iconic Sweeping Royal-Blue ACP Facade Zone & Diagonal Ribbon Wing (exact Photos 1, 2, 3, 5!)
  // Bold projecting royal-blue roof eaves cornice wrapping entire massive roofline (y = 12.85 .. 13.6m)
  addBox(blueBldg, 13.75, 0.76, 23.75, -13.92, 13.22, -92.15, royalBlueMat, undefined, true);
  // Wide royal-blue central ACP block (z = -99.8 .. -92.4, y = 6.45 .. 12.85)
  addBox(blueBldg, 0.38, 6.4, 7.4, -20.54, 9.65, -96.1, royalBlueMat, undefined, true);
  // Signature sweeping diagonal royal-blue cladding panel angling down-South toward Circle K!
  const blueDiagSlab = addBox(blueBldg, 0.44, 8.8, 4.6, -20.6, 8.75, -90.6, royalBlueMat, undefined, true);
  blueDiagSlab.rotation.x = 0.36;
  // Crisp horizontal blue lower trim band running South above Circle K
  addBox(blueBldg, 0.34, 0.56, 9.8, -20.52, 4.82, -85.4, royalBlueMat, undefined, true);

  // Continuous Horizontal L3 Aluminum Strip Windows across BOTH North wing & South wing directly above Circle K (Photo 1 & 2!)
  for (const [wz, wd] of [
    [-101.6, 3.2],
    [-87.2, 3.4],
    [-83.0, 3.4],
  ] as const) {
    addBox(blueBldg, 0.16, 1.85, wd, -20.46, 11.2, wz, darkWindowMat);
    // Crisp horizontal window frame & vertical mullions
    addBox(blueBldg, 0.2, 0.08, wd + 0.12, -20.48, 12.14, wz, darkSteelMat);
    addBox(blueBldg, 0.2, 0.08, wd + 0.12, -20.48, 10.26, wz, darkSteelMat);
    addBox(blueBldg, 0.2, 1.88, 0.08, -20.48, 11.2, wz, darkSteelMat);
  }
  // North side L2 & L3 strip windows visible on far left of Photo 3 & 5
  for (const wy of [7.8, 11.2]) {
    for (const wx of [-18.2, -14.8, -11.4]) {
      addBox(blueBldg, 2.4, 1.55, 0.16, wx, wy, -103.85, darkWindowMat);
    }
  }

  // Iconic Oval Blue-and-Gold "JACKAL HOLIDAYS" Emblem Crest mounted on the sweeping blue diagonal (Photos 1, 2, 3!)
  const emblemFace = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(3.4, 1.7)),
    jackalEmblemMat
  );
  emblemFace.rotation.y = -Math.PI / 2;
  emblemFace.position.set(-20.86, 7.2, -89.8);
  blueBldg.add(emblemFace);

  // Large Pale-White 4-Sided Rectangular Hipped Roof matching Satellite Photo 4 (x = -20.5 .. -7.2, z = -103.8 .. -80.5, y = 13.6 .. 15.8m)
  const buildHippedRoofGeo = (xMin: number, xMax: number, zMin: number, zMax: number, yBase: number, yPeak: number): THREE.BufferGeometry => {
    const zMid = (zMin + zMax) * 0.5;
    const xMid = (xMin + xMax) * 0.5;
    const zR0 = zMin + 5.2;
    const zR1 = zMax - 5.2;
    const pos: number[] = [];
    const pushTri = (a: [number, number, number], b: [number, number, number], c: [number, number, number]) => {
      pos.push(...a, ...b, ...c);
    };
    const bl: [number, number, number] = [xMin, yBase, zMin];
    const br: [number, number, number] = [xMin, yBase, zMax];
    const fr: [number, number, number] = [xMax, yBase, zMax];
    const fl: [number, number, number] = [xMax, yBase, zMin];
    const r0: [number, number, number] = [xMid, yPeak, zR0];
    const r1: [number, number, number] = [xMid, yPeak, zR1];
    // West slope, East slope, North hip triangle, South hip triangle
    pushTri(bl, br, r1);
    pushTri(bl, r1, r0);
    pushTri(fr, fl, r0);
    pushTri(fr, r0, r1);
    pushTri(fl, bl, r0);
    pushTri(br, fr, r1);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.computeVertexNormals();
    void zMid;
    return trackGeo(geo);
  };
  const jackalHippedRoof = new THREE.Mesh(
    buildHippedRoofGeo(-20.5, -7.2, -103.8, -80.5, 13.58, 15.85),
    jackalRoofMat
  );
  jackalHippedRoof.receiveShadow = true;
  blueBldg.add(jackalHippedRoof);

  // FORECOURT STREETFRONT: Low Retaining Wall + Twin Steel Pipe Railings + Bold Yellow "JACKAL HOLIDAYS" Letters (Photos 1, 3, 5!)
  addBox(blueBldg, 0.32, 0.92, 11.4, -28.45, 0.46, -95.2, concretePlasterMat, undefined, true);
  addBox(blueBldg, 0.36, 0.08, 11.44, -28.45, 0.94, -95.2, darkConcreteMat);
  for (let pz = -100.6; pz <= -89.6; pz += 2.75) {
    addBox(blueBldg, 0.44, 1.56, 0.44, -28.45, 0.78, pz, concretePlasterMat, undefined, true);
    addBox(blueBldg, 0.5, 0.08, 0.5, -28.45, 1.58, pz, darkConcreteMat);
  }
  for (const ry of [1.2, 1.48]) {
    addBox(blueBldg, 0.05, 0.05, 11.2, -28.45, ry, -95.2, galvPoleMat);
  }
  // Iconic Giant Bold Golden-Yellow "JACKAL HOLIDAYS" Cutout Letters mounted above retaining wall (Photos 3 & 5!)
  const jackalLettersFace = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(5.9, 1.05)),
    jackalLettersMat
  );
  jackalLettersFace.rotation.y = -Math.PI / 2;
  jackalLettersFace.position.set(-28.66, 1.62, -95.2);
  blueBldg.add(jackalLettersFace);

  // Photo 3 & 5 far-left Small White Concrete "POS SATPAM" Guard Booth at North-West exit corner (z = -102.6)
  addBox(blueBldg, 2.35, 2.38, 2.55, -27.45, 1.19, -102.55, concretePlasterMat, undefined, true);
  addBox(blueBldg, 2.75, 0.16, 2.95, -27.55, 2.44, -102.55, brightWhiteMat, undefined, true);
  addBox(blueBldg, 0.08, 1.85, 0.82, -28.64, 0.96, -102.45, darkWoodMat); // Dark wood guard door
  addBox(blueBldg, 0.08, 0.82, 0.76, -28.64, 1.55, -103.35, darkWindowMat); // Guard booth side window

  // 3 Realistic White Jackal Holidays HiAce Shuttle Vans with Signature Colorful Diagonal Wave Livery (Photos 1, 2, 3, 5!)
  const vanWheelGeo = trackGeo(new THREE.CylinderGeometry(0.34, 0.34, 0.24, 14));
  const addJackalHiAceVan = (vx: number, vz: number, rotY: number) => {
    const vanGroup = new THREE.Group();
    vanGroup.position.set(vx, 0.08, vz);
    vanGroup.rotation.y = rotY;
    // Main HiAce van body + front nose + windshield
    addBox(vanGroup, 1.9, 1.78, 4.95, 0, 1.2, 0, vanWhiteMat, undefined, true);
    addBox(vanGroup, 1.84, 0.48, 0.82, 0, 0.58, 2.15, vanWhiteMat, undefined, true);
    addBox(vanGroup, 1.78, 0.74, 0.12, 0, 1.62, 2.48, darkWindowMat);
    // Colorful sweeping Jackal Holidays livery panels on BOTH sides
    for (const side of [-0.965, 0.965]) {
      const sidePanel = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(4.65, 1.68)), jackalVanLiveryMat);
      sidePanel.position.set(side, 1.2, -0.05);
      sidePanel.rotation.y = side > 0 ? Math.PI / 2 : -Math.PI / 2;
      vanGroup.add(sidePanel);
    }
    // Rear taillights & front headlights
    addBox(vanGroup, 1.74, 0.22, 0.06, 0, 0.78, 2.52, brightWhiteMat);
    addBox(vanGroup, 1.74, 0.26, 0.06, 0, 0.88, -2.5, circleKRedMat);
    for (const [wx, wz] of [
      [-0.9, 1.55],
      [0.9, 1.55],
      [-0.9, -1.55],
      [0.9, -1.55],
    ] as const) {
      const wMesh = new THREE.Mesh(vanWheelGeo, tireMat);
      wMesh.rotation.z = Math.PI / 2;
      wMesh.position.set(wx, 0.34, wz);
      vanGroup.add(wMesh);
    }
    blueBldg.add(vanGroup);
  };
  // Van 1: angled exiting South driveway right beside Circle K (exact Photo 1 & 2!)
  addJackalHiAceVan(-24.2, -89.8, 0.52);
  // Van 2: parked parallel right behind yellow "JACKAL HOLIDAYS" letters (exact Photo 3 & 5!)
  addJackalHiAceVan(-24.8, -94.6, 0.0);
  // Van 3: parked in North shuttle bay behind Pos Satpam (exact Photo 3 & 5!)
  addJackalHiAceVan(-24.8, -100.2, 0.0);

  // Photo 2 exact Red "Selalu ada YOGYA di antara kita" vertical street billboard (x = -29.2, z = -98.6)
  const yogyaPole = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.08, 0.1, 3.2, 8)), shrubGreenMat);
  yogyaPole.position.set(-29.2, 1.6, -98.6);
  blueBldg.add(yogyaPole);
  addBox(blueBldg, 0.14, 2.24, 1.62, -29.2, 3.65, -98.6, shrubGreenMat, undefined, true);
  const yogyaFace = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(1.56, 2.16)), yogyaBillboardMat);
  yogyaFace.position.set(-29.28, 3.65, -98.6);
  yogyaFace.rotation.y = -Math.PI / 2;
  blueBldg.add(yogyaFace);

  // Blue "traveloka" LED departure totem pylon right beside South shuttle exit (exact Photo 2 right!)
  addBox(blueBldg, 0.36, 2.75, 0.72, -28.35, 1.375, -88.35, travelokaMat, undefined, true);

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

  // Lush alpha-cutout botanical hedge bushes along South-West terrace front edge (Photo 1 & 2 — zero low-poly balls!)
  const ckBushDummy = new THREE.Object3D();
  const ckBushCards: Array<{ matrix: THREE.Matrix4; colorHex: number }> = [];
  const ckBushColors = [0x265424, 0x386e2e, 0x4f8a39, 0x67a047] as const;
  for (let i = 0; i < 18; i += 1) {
    const t = i / 17;
    const bx = -28.68 + ((i % 3) - 1) * 0.12;
    const by = 0.36 + (i % 4) * 0.14;
    const bz = -82.55 + t * 1.6;
    const sc = 0.56 + (i % 3) * 0.14;
    ckBushDummy.position.set(bx, by, bz);
    ckBushDummy.rotation.set(((i % 5) - 2) * 0.14, i * 1.15, ((i % 3) - 1) * 0.14);
    ckBushDummy.scale.set(sc, sc * 0.92, sc);
    ckBushDummy.updateMatrix();
    ckBushCards.push({ matrix: ckBushDummy.matrix.clone(), colorHex: ckBushColors[i % ckBushColors.length] });
  }
  const ckBushInst = new THREE.InstancedMesh(oppCrossedLeafGeo, oppBotanicalLeafMat, ckBushCards.length);
  const ckBushColor = new THREE.Color();
  for (let i = 0; i < ckBushCards.length; i += 1) {
    ckBushInst.setMatrixAt(i, ckBushCards[i].matrix);
    ckBushColor.setHex(ckBushCards[i].colorHex);
    ckBushInst.setColorAt(i, ckBushColor);
  }
  ckBushInst.instanceMatrix.needsUpdate = true;
  if (ckBushInst.instanceColor) ckBushInst.instanceColor.needsUpdate = true;
  ckGroup.add(ckBushInst);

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

  // OFFICIAL DOUBLE-SIDED CIRCLE K "K" + "KÖRNER" STREET PYLON (rotated 90° left facing North/South Jl. Dipati Ukur traffic!)
  const pylonX = -27.55;
  const pylonZ = -85.85;
  const kPole = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.11, 0.13, 8.45, 10)),
    darkSteelMat
  );
  kPole.position.set(pylonX, 4.225, pylonZ);
  ckGroup.add(kPole);

  const pylonSignGroup = new THREE.Group();
  pylonSignGroup.position.set(pylonX, 0, pylonZ);
  pylonSignGroup.rotation.y = Math.PI / 2;
  // Horizontal steel mounting brackets matching Photo 3 pylon pole
  for (const by of [5.65, 6.25, 6.85, 7.95]) {
    addBox(pylonSignGroup, 0.16, 0.08, 0.95, 0, by, 0, darkSteelMat);
  }
  // Upper Square Illuminated "K" Lightbox (y = 7.45, official circlek_pylon_k.webp on BOTH sides!)
  addBox(pylonSignGroup, 0.32, 1.62, 1.58, 0, 7.45, 0, brightWhiteMat, undefined, true);
  const kFaceFront = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(1.52, 1.56)), ckLogoMat);
  kFaceFront.position.set(-0.168, 7.45, 0);
  kFaceFront.rotation.y = -Math.PI / 2;
  const kFaceBack = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(1.52, 1.56)), ckLogoMat);
  kFaceBack.position.set(0.168, 7.45, 0);
  kFaceBack.rotation.y = Math.PI / 2;
  pylonSignGroup.add(kFaceFront, kFaceBack);

  // Lower Olive-Green "KÖRNER — SIMPLY GREAT TASTE" Signbox (y = 5.95, official circlek_korner_sign.jpg on BOTH sides!)
  addBox(pylonSignGroup, 0.28, 0.66, 1.6, 0, 5.95, 0, ckKornerBoxMat, undefined, true);
  const kornerFaceFront = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(1.54, 0.62)), kornerMat);
  kornerFaceFront.position.set(-0.148, 5.95, 0);
  kornerFaceFront.rotation.y = -Math.PI / 2;
  const kornerFaceBack = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(1.54, 0.62)), kornerMat);
  kornerFaceBack.position.set(0.148, 5.95, 0);
  kornerFaceBack.rotation.y = Math.PI / 2;
  pylonSignGroup.add(kornerFaceFront, kornerFaceBack);
  ckGroup.add(pylonSignGroup);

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

  // Tall dark-grey concrete South driveway perimeter wall + upper silver corrugated zinc extension (exact Photo 1 & 3 right!)
  addBox(forklikGroup, 13.0, 2.6, 0.24, -16.5, 1.3, -67.55, darkConcreteMat, undefined, true);
  addBox(forklikGroup, 12.6, 1.55, 0.14, -16.3, 3.38, -67.55, corrugatedFenceMat, undefined, true);
  for (let fx = -22.6; fx <= -10.2; fx += 2.05) {
    addBox(forklikGroup, 0.08, 4.18, 0.26, fx, 2.09, -67.55, darkSteelMat);
  }
  // Gnarled mature garden tree rising cleanly beside South driveway wall (exact Photo 1 & 3, strictly <= -67.0 maxZ!)
  const southWallTrunk = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.18, 0.3, 4.2, 8)), darkWoodMat);
  southWallTrunk.position.set(-23.5, 2.1, -68.55);
  southWallTrunk.rotation.z = 0.08;
  forklikGroup.add(southWallTrunk);
  const swTreeDummy = new THREE.Object3D();
  const swTreeCards: Array<{ matrix: THREE.Matrix4; colorHex: number }> = [];
  const swTreeColors = [0x1f4720, 0x32642a, 0x4b8236, 0x5d963f] as const;
  for (let c = 0; c < 16; c += 1) {
    const a = (c / 16) * Math.PI * 2;
    const r = 0.28 + (c % 3) * 0.34;
    const cz = Math.min(-67.9, -68.65 + Math.sin(a) * r * 0.52);
    swTreeDummy.position.set(-23.4 + Math.cos(a) * r, 4.35 + (c % 4) * 0.38, cz);
    swTreeDummy.rotation.set(((c % 3) - 1) * 0.2, c * 1.1, ((c % 5) - 2) * 0.12);
    const sc = 0.72 + (c % 3) * 0.18;
    swTreeDummy.scale.set(sc, sc * 0.9, sc);
    swTreeDummy.updateMatrix();
    swTreeCards.push({ matrix: swTreeDummy.matrix.clone(), colorHex: swTreeColors[c % swTreeColors.length] });
  }
  const swTreeInst = new THREE.InstancedMesh(oppCrossedLeafGeo, oppBotanicalLeafMat, swTreeCards.length);
  const swTreeCol = new THREE.Color();
  for (let i = 0; i < swTreeCards.length; i += 1) {
    swTreeInst.setMatrixAt(i, swTreeCards[i].matrix);
    swTreeCol.setHex(swTreeCards[i].colorHex);
    swTreeInst.setColorAt(i, swTreeCol);
  }
  swTreeInst.instanceMatrix.needsUpdate = true;
  if (swTreeInst.instanceColor) swTreeInst.instanceColor.needsUpdate = true;
  forklikGroup.add(swTreeInst);

  // Row of 7 warm golden wall-washer uplights glowing along North exit concrete wall (Photo 1, 2, 3 left!)
  for (let u = 0; u < 7; u += 1) {
    const ux = -24.5 + u * 0.56;
    addBox(forklikGroup, 0.14, 0.08, 0.12, ux, 0.12, -77.45, darkSteelMat);
    addBox(forklikGroup, 0.22, 0.52, 0.04, ux, 0.42, -77.5, warmUplightMat);
  }

  // Sculpted Parked Vehicles matching all 5 Forklik Photos:
  // 1) Classic Vintage Beige Land Rover Defender / Jeep (exact Photos 1, 2, 4, 5 — boxy beige body + white flat roof!)
  const fTireGeo = trackGeo(new THREE.CylinderGeometry(0.28, 0.28, 0.2, 14));
  const vintageJeep = new THREE.Group();
  vintageJeep.name = 'ForklikVintageBeigeJeep';
  vintageJeep.position.set(-20.45, 0.08, -74.2);
  vintageJeep.rotation.y = Math.PI / 2;
  addBox(vintageJeep, 1.76, 0.72, 4.15, 0, 0.72, 0, jeepBeigeMat, undefined, true); // Boxy beige lower body & long hood
  addBox(vintageJeep, 1.68, 0.76, 2.75, 0, 1.44, -0.52, jeepBeigeMat, undefined, true); // Upright square cabin walls
  addBox(vintageJeep, 1.74, 0.1, 2.84, 0, 1.85, -0.52, brightWhiteMat, undefined, true); // Iconic white Defender flat roof!
  addBox(vintageJeep, 1.72, 0.52, 2.38, 0, 1.46, -0.52, darkWindowMat); // Side & front boxy glass
  addBox(vintageJeep, 1.78, 0.18, 0.14, 0, 0.48, 2.12, darkSteelMat); // Heavy steel front bumper
  addBox(vintageJeep, 1.12, 0.36, 0.06, 0, 0.8, 2.08, darkSteelMat); // Classic square radiator grille
  for (const hx of [-0.66, 0.66]) {
    addBox(vintageJeep, 0.22, 0.22, 0.08, hx, 0.82, 2.08, brightWhiteMat); // Classic round/square headlights
  }
  const jeepWheelGeo = trackGeo(new THREE.CylinderGeometry(0.36, 0.36, 0.24, 14));
  for (const [wx, wz] of [
    [-0.86, 1.28],
    [0.86, 1.28],
    [-0.86, -1.28],
    [0.86, -1.28],
  ] as const) {
    const jt = new THREE.Mesh(jeepWheelGeo, tireMat);
    jt.rotation.z = Math.PI / 2;
    jt.position.set(wx, 0.36, wz);
    vintageJeep.add(jt);
    addBox(vintageJeep, 0.12, 0.16, 0.72, wx * 1.02, 0.76, wz, darkSteelMat); // Black off-road wheel arch flares
  }
  forklikGroup.add(vintageJeep);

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
  // 2) Bright Cherry-Red Compact Hatchback parked beside the Vintage Jeep (exact Photo 4!)
  addForklikCar(-19.0, -71.55, Math.PI / 2 - 0.04, cherryRedCarMat, 3.85, false);
  // 3) Luxury Black Alphard MPV tucked deeper inside undercroft + White MPV along right bay
  addForklikCar(-13.8, -73.6, Math.PI / 2, forklikCarBlackMat, 4.75, true);
  addForklikCar(-16.2, -69.5, Math.PI / 2 + 0.02, forklikCarWhiteMat, 4.35, true);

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
  const fkPlantDummy = new THREE.Object3D();
  const fkPlantCards: THREE.Matrix4[] = [];
  for (let pz = -76.5; pz <= -69.5; pz += 1.4) {
    addBox(forklikGroup, 0.26, 0.28, 0.26, -21.95, 4.66, pz, brightWhiteMat);
    for (let k = 0; k < 2; k += 1) {
      fkPlantDummy.position.set(-21.95, 4.98 + k * 0.14, pz);
      fkPlantDummy.rotation.set(0.1 * k, pz * 1.3 + k, -0.08 * k);
      fkPlantDummy.scale.set(0.46, 0.48, 0.46);
      fkPlantDummy.updateMatrix();
      fkPlantCards.push(fkPlantDummy.matrix.clone());
    }
  }
  const fkPlantInst = new THREE.InstancedMesh(oppCrossedLeafGeo, oppBotanicalLeafMat, fkPlantCards.length);
  const fkLeafColor = new THREE.Color(0x3a702e);
  for (let i = 0; i < fkPlantCards.length; i += 1) {
    fkPlantInst.setMatrixAt(i, fkPlantCards[i]);
    fkPlantInst.setColorAt(i, fkLeafColor);
  }
  fkPlantInst.instanceMatrix.needsUpdate = true;
  if (fkPlantInst.instanceColor) fkPlantInst.instanceColor.needsUpdate = true;
  forklikGroup.add(fkPlantInst);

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

  // Left (North) concrete exit ramp retaining wall, street electrical cabinet & iconic "CAFE & BILLIARD" shield pole sign (Photo 2!)
  addBox(forklikGroup, 6.2, 2.35, 0.26, -26.1, 1.175, -78.05, forklikPlanterMat, undefined, true);
  addBox(forklikGroup, 0.42, 1.48, 0.36, -29.22, 0.74, -77.96, darkConcreteMat, undefined, true);
  addBox(forklikGroup, 0.32, 0.92, 0.04, -29.22, 0.88, -77.77, galvPoleMat);

  // Photo 2 exact tall black steel pole + black-and-yellow "CAFE & BILLIARD" shield sign!
  const cbPole = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.06, 0.075, 4.3, 10)), darkSteelMat);
  cbPole.position.set(-27.45, 2.15, -76.25);
  forklikGroup.add(cbPole);
  const cbSign = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(1.42, 1.52)), cafeBilliardMat);
  cbSign.position.set(-27.54, 4.42, -76.25);
  cbSign.rotation.y = -Math.PI / 2;
  forklikGroup.add(cbSign);

  // Low Smooth Grey Concrete Front Planter Wall (x = -27.9, z = -76.5 .. -69.6, h = 0.88m — Photos 1, 2, 5!)
  addBox(forklikGroup, 0.72, 0.86, 6.95, -27.9, 0.43, -73.02, forklikPlanterMat, undefined, true);
  addBox(forklikGroup, 0.78, 0.06, 7.02, -27.9, 0.88, -73.02, brightWhiteMat);
  addBox(forklikGroup, 0.56, 0.08, 6.75, -27.9, 0.87, -73.02, forklikSoilMat);

  // FULL-WIDTH GREY STEEL WELDED-MESH FENCE & MATCHING NORTH/SOUTH DRIVEWAY GATES (exact Photos 1, 2, 3, 5!)
  // Uses ONE InstancedMesh for all slim steel wire-grid bars so the yellow "Forklik" letters shine cleanly behind the mesh!
  const fkFenceX = -28.08;
  const fkMeshBars: THREE.Matrix4[] = [];
  const fkBarDummy = new THREE.Object3D();
  const pushMeshPanel = (zMin: number, zMax: number, yMin: number, yMax: number, xPos = fkFenceX) => {
    const span = zMax - zMin;
    const zMid = (zMin + zMax) * 0.5;
    const h = yMax - yMin;
    const yMid = (yMin + yMax) * 0.5;
    // Crisp grey tubular perimeter frame + mid rail
    addBox(forklikGroup, 0.05, 0.05, span, xPos, yMax, zMid, meshFenceGreyMat);
    addBox(forklikGroup, 0.05, 0.05, span, xPos, yMid, zMid, meshFenceGreyMat);
    addBox(forklikGroup, 0.05, 0.05, span, xPos, yMin, zMid, meshFenceGreyMat);
    addBox(forklikGroup, 0.055, h + 0.04, 0.055, xPos, yMid, zMin, meshFenceGreyMat);
    addBox(forklikGroup, 0.055, h + 0.04, 0.055, xPos, yMid, zMax, meshFenceGreyMat);
    // Fine vertical & horizontal welded-mesh wire grid
    for (let wz = zMin + 0.16; wz < zMax - 0.08; wz += 0.16) {
      fkBarDummy.position.set(xPos, yMid, wz);
      fkBarDummy.rotation.set(0, 0, 0);
      fkBarDummy.scale.set(0.014, h, 0.014);
      fkBarDummy.updateMatrix();
      fkMeshBars.push(fkBarDummy.matrix.clone());
    }
    for (let wy = yMin + 0.18; wy < yMax - 0.08; wy += 0.18) {
      fkBarDummy.position.set(xPos, wy, zMid);
      fkBarDummy.rotation.set(0, 0, 0);
      fkBarDummy.scale.set(0.014, 0.014, span);
      fkBarDummy.updateMatrix();
      fkMeshBars.push(fkBarDummy.matrix.clone());
    }
  };
  // 1) Continuous full-width planter mesh fence divided into 4 bays right in front of yellow "Forklik" (z = -76.5 .. -69.6)
  for (let bay = 0; bay < 4; bay += 1) {
    const z0 = -76.5 + bay * 1.725;
    pushMeshPanel(z0, z0 + 1.725, 0.9, 2.24);
  }
  // 2) North exit ramp steel mesh gate (solid grey bottom skirt + upper mesh, z = -78.0 .. -76.5, Photo 2 & 5 left!)
  addBox(forklikGroup, 0.06, 0.78, 1.48, fkFenceX, 0.48, -77.25, meshFenceGreyMat, undefined, true);
  pushMeshPanel(-77.98, -76.52, 0.88, 2.22);
  // 3) South entry driveway open steel mesh gate leaf (solid grey bottom skirt + upper mesh, z = -68.45 .. -67.25, Photo 1, 3, 5 right!)
  addBox(forklikGroup, 0.06, 0.56, 1.2, fkFenceX, 0.36, -67.85, meshFenceGreyMat, undefined, true);
  pushMeshPanel(-68.45, -67.25, 0.64, 2.16);

  const fkMeshInst = new THREE.InstancedMesh(trackGeo(new THREE.BoxGeometry(1, 1, 1)), meshFenceGreyMat, fkMeshBars.length);
  for (let i = 0; i < fkMeshBars.length; i += 1) {
    fkMeshInst.setMatrixAt(i, fkMeshBars[i]);
  }
  fkMeshInst.instanceMatrix.needsUpdate = true;
  forklikGroup.add(fkMeshInst);

  // Red "OUT" sign on North corner + Photo 1, 3, 4, 5 exact golden-yellow "IN" vertical sign on South corner of mesh fence!
  const outSign = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.38, 0.38)), outRedSignMat);
  outSign.position.set(fkFenceX - 0.045, 1.56, -76.54);
  outSign.rotation.y = -Math.PI / 2;
  forklikGroup.add(outSign);

  const inSignFace = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.3, 0.62)), yellowInSignMat);
  inSignFace.position.set(fkFenceX - 0.045, 1.24, -69.68);
  inSignFace.rotation.y = -Math.PI / 2;
  forklikGroup.add(inSignFace);

  // Lush botanical planter hedge + ornamental palms growing cleanly behind the grey mesh fence & Forklik letters!
  const agaveBladeGeo = trackGeo(new THREE.PlaneGeometry(0.11, 0.68));
  for (const pz of [-75.6, -74.1, -72.8, -71.5, -70.2]) {
    for (let b = 0; b < 6; b += 1) {
      const ang = (b / 6) * Math.PI * 2;
      const blade = new THREE.Mesh(agaveBladeGeo, b % 2 === 0 ? forklikAgaveMat : shrubGreenMat);
      blade.position.set(-27.68 + Math.cos(ang) * 0.12, 1.15, pz + Math.sin(ang) * 0.12);
      blade.rotation.y = -ang;
      blade.rotation.z = 0.42;
      forklikGroup.add(blade);
    }
  }
  // Slender ornamental center palm rising behind the Forklik emblem (Photo 1 & 2 center)
  const centerPalmTrunk = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.06, 0.085, 2.55, 8)),
    darkWoodMat
  );
  centerPalmTrunk.position.set(-26.95, 1.28, -73.45);
  forklikGroup.add(centerPalmTrunk);
  for (let f = 0; f < 7; f += 1) {
    const ang = (f / 7) * Math.PI * 2;
    const frond = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.2, 0.03, 1.25)), shrubGreenMat);
    frond.position.set(-26.95 + Math.sin(ang) * 0.52, 2.54, -73.45 + Math.cos(ang) * 0.52);
    frond.rotation.y = ang;
    frond.rotation.x = 0.38;
    forklikGroup.add(frond);
  }

  // Freestanding Bright Illuminated Yellow "Forklik" + Circular Emblem Sign seated directly behind the grey welded-mesh fence!
  for (const lz of [-74.7, -73.4, -71.8, -70.4]) {
    addBox(forklikGroup, 0.045, 0.45, 0.045, -27.78, 1.06, lz, darkSteelMat);
  }
  const forklikSign = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(5.35, 1.35)),
    forklikMat
  );
  forklikSign.rotation.y = -Math.PI / 2;
  forklikSign.position.set(-27.82, 1.56, -72.62);
  forklikGroup.add(forklikSign);

  // FOREGROUND SIDEWALK: 3 Concrete Seating Cubes (Photo 5 cluster), 2 Raised Botanical Tree Planters & Striped Driveway Apron (Photo 4!) — ZERO people!
  for (const [cx, cz] of [
    [-28.72, -73.55],
    [-28.72, -72.52],
    [-28.32, -73.02],
  ] as const) {
    addBox(forklikGroup, 0.46, 0.46, 0.46, cx, 0.23, cz, darkConcreteMat, undefined, true);
  }

  // 2 Raised stone-curbed sidewalk tree planters with lush alpha-cutout botanical groundcover (exact Photo 1 & 5!)
  const swPlanterCards: Array<{ matrix: THREE.Matrix4; colorHex: number }> = [];
  const swPlanterDummy = new THREE.Object3D();
  const swPlanterColors = [0x3b702c, 0x528c38, 0x6ba645, 0x2a5422] as const;
  for (const pz of [-76.35, -70.7]) {
    addBox(forklikGroup, 1.14, 0.16, 2.04, -28.74, 0.08, pz, forklikPlanterMat, undefined, true);
    addBox(forklikGroup, 0.92, 0.14, 1.82, -28.74, 0.1, pz, forklikSoilMat);
    for (let k = 0; k < 10; k += 1) {
      const a = (k / 10) * Math.PI * 2;
      swPlanterDummy.position.set(-28.74 + Math.cos(a) * 0.32, 0.34 + (k % 3) * 0.06, pz + Math.sin(a) * 0.68);
      swPlanterDummy.rotation.set(((k % 3) - 1) * 0.18, k * 0.9, ((k % 5) - 2) * 0.12);
      const sc = 0.42 + (k % 3) * 0.1;
      swPlanterDummy.scale.set(sc, sc * 0.78, sc);
      swPlanterDummy.updateMatrix();
      swPlanterCards.push({ matrix: swPlanterDummy.matrix.clone(), colorHex: swPlanterColors[k % swPlanterColors.length] });
    }
  }
  const swPlanterInst = new THREE.InstancedMesh(oppCrossedLeafGeo, oppBotanicalLeafMat, swPlanterCards.length);
  const swPCol = new THREE.Color();
  for (let i = 0; i < swPlanterCards.length; i += 1) {
    swPlanterInst.setMatrixAt(i, swPlanterCards[i].matrix);
    swPCol.setHex(swPlanterCards[i].colorHex);
    swPlanterInst.setColorAt(i, swPCol);
  }
  swPlanterInst.instanceMatrix.needsUpdate = true;
  if (swPlanterInst.instanceColor) swPlanterInst.instanceColor.needsUpdate = true;
  forklikGroup.add(swPlanterInst);

  // Photo 4 exact Bandung striped terracotta-red & grey granite sidewalk driveway apron (minX = -29.72 >= -29.85!)
  const stripedApron = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(1.36, 2.35)), stripedApronMat);
  stripedApron.rotation.x = -Math.PI / 2;
  stripedApron.position.set(-29.04, 0.085, -68.45);
  forklikGroup.add(stripedApron);

  // Right (South) Entry Driveway: Black-Steel Covered Guard/Kiosk Booth + Vending Cabinet + Lime Chair + White Notaris Corner + 2-Tier Signboard + Red Awning (Photo 1 & 3!)
  // Small black-steel kiosk/guard booth directly behind South mesh gate (x = -26.4, z = -68.18)
  addBox(forklikGroup, 1.85, 0.08, 1.45, -26.42, 2.42, -68.18, darkSteelMat, undefined, true); // Flat dark steel roof
  for (const [bx, bz] of [
    [-27.28, -68.84],
    [-25.56, -68.84],
    [-27.28, -67.52],
    [-25.56, -67.52],
  ] as const) {
    addBox(forklikGroup, 0.06, 2.42, 0.06, bx, 1.21, bz, darkSteelMat);
  }
  // Illuminated blue/cyan glass vending/display cabinet + bright lime-green plastic chair inside booth (exact Photo 1 & 3!)
  addBox(forklikGroup, 0.65, 1.48, 0.88, -26.1, 0.82, -68.38, darkSteelMat);
  addBox(forklikGroup, 0.05, 1.22, 0.76, -26.45, 0.88, -68.38, vendingCyanMat);
  addBox(forklikGroup, 0.42, 0.44, 0.42, -26.68, 0.28, -67.82, limeChairMat); // Lime chair base
  addBox(forklikGroup, 0.06, 0.46, 0.42, -26.48, 0.68, -67.82, limeChairMat); // Lime chair backrest

  // White flat-roofed Notaris office corner + crisp 2-tier "NOTARIS / PPAT" signboard on twin dark posts + red slanted awning
  addBox(forklikGroup, 2.6, 3.05, 1.45, -25.1, 1.525, -67.95, brightWhiteMat, undefined, true);
  addBox(forklikGroup, 3.1, 0.28, 1.65, -25.35, 3.16, -67.95, brightWhiteMat, undefined, true);
  for (const sz of [-68.2, -67.44]) {
    addBox(forklikGroup, 0.05, 3.35, 0.05, -27.85, 1.675, sz, darkSteelMat);
  }
  addBox(forklikGroup, 0.06, 1.56, 1.18, -27.88, 2.68, -67.82, darkSteelMat);
  const notarisFace = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(1.12, 1.5)),
    notarisSignMat
  );
  notarisFace.position.set(-27.92, 2.68, -67.82);
  notarisFace.rotation.y = -Math.PI / 2;
  forklikGroup.add(notarisFace);
  // Slanted red fabric canopy awning tucked behind guard booth (exact Photo 1 & 3 right!)
  const redAwning = addBox(forklikGroup, 1.75, 0.06, 1.35, -25.6, 2.62, -68.32, circleKRedMat, undefined, true);
  redAwning.rotation.z = 0.24;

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
