import * as THREE from 'three';
import { BETUAH_BOUNDS } from './betuahLayout';

export interface BetuahMenuPostersHandle {
  group: THREE.Group;
  dispose: () => void;
}

interface MenuEntry {
  name: string;
  price: string;
}

function safeMakeCanvas(
  width: number,
  height: number
): { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D } | null {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  let ctx: CanvasRenderingContext2D | null = null;
  try {
    ctx = canvas.getContext('2d');
  } catch {
    ctx = null;
  }
  if (!ctx) return null;
  return { canvas, ctx };
}

function toPosterTexture(canvas: HTMLCanvasElement): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tex;
}

function drawMenuColumn(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  title: string,
  items: readonly MenuEntry[],
  headerBg: string,
  rowHeight: number
): void {
  // Column category header pill
  ctx.fillStyle = headerBg;
  ctx.beginPath();
  ctx.roundRect(x, y, w, 40, 6);
  ctx.fill();

  ctx.fillStyle = '#fef08a';
  ctx.font = 'bold 21px "Segoe UI", Arial, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(title, x + 14, y + 27);

  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 17px "Segoe UI", Arial, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText('HARGA', x + w - 14, y + 26);

  let rowY = y + 48;
  for (const [idx, item] of items.entries()) {
    ctx.fillStyle = idx % 2 === 0 ? '#ffffff' : '#fef9c3';
    ctx.fillRect(x, rowY, w, rowHeight - 2);

    ctx.textAlign = 'left';
    ctx.fillStyle = '#18181b';
    ctx.font = '600 18px "Segoe UI", Arial, sans-serif';
    ctx.fillText(item.name, x + 12, rowY + rowHeight * 0.68);

    ctx.textAlign = 'right';
    ctx.fillStyle = '#b91c1c';
    ctx.font = 'bold 19px "Segoe UI", Arial, sans-serif';
    ctx.fillText(item.price, x + w - 12, rowY + rowHeight * 0.68);

    // Subtle dotted leader line between label and price
    const labelW = ctx.measureText(item.name).width;
    const priceW = ctx.measureText(item.price).width;
    const dotsStartX = x + 22 + labelW;
    const dotsEndX = x + w - 22 - priceW;
    if (dotsEndX - dotsStartX > 18) {
      ctx.strokeStyle = 'rgba(120, 113, 108, 0.35)';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([3, 5]);
      ctx.beginPath();
      ctx.moveTo(dotsStartX, rowY + rowHeight * 0.64);
      ctx.lineTo(dotsEndX, rowY + rowHeight * 0.64);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    rowY += rowHeight;
  }
}

export function buildBetuahL1MenuPosters(parent: THREE.Object3D): BetuahMenuPostersHandle {
  const root = new THREE.Group();
  root.name = 'BetuahL1MenuPosters';

  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];
  const textures: THREE.Texture[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(geo: T): T => {
    geometries.push(geo);
    return geo;
  };
  const trackMat = <T extends THREE.Material>(mat: T): T => {
    materials.push(mat);
    return mat;
  };
  const trackTex = <T extends THREE.Texture | null>(tex: T): T => {
    if (tex) textures.push(tex);
    return tex;
  };

  const frameDarkMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.48, metalness: 0.45 })
  );
  const pinChromeMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.25, metalness: 0.85 })
  );
  const backingBoardMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.72 })
  );

  // =========================================================================
  // 1. MENU WARMINDO BETUAH 88 (MAKANAN: NASI, NASI GORENG & INDOMIE)
  // =========================================================================
  const nasiItems: readonly MenuEntry[] = [
    { name: 'Nasi Telor Dadar', price: '10K' },
    { name: 'Nasi Goreng Original', price: '12K' },
    { name: 'Nasi Goreng Sosis', price: '14K' },
    { name: 'Nasi Goreng Mawut', price: '15K' },
    { name: 'Nasi Goreng Super Hot', price: '16K' },
    { name: 'Nasi Goreng Nugget', price: '16K' },
    { name: 'Nasi Goreng Telor Ceplok', price: '17K' },
    { name: 'Nasi Goreng Ceplok Sosis / Kornet', price: '16K' },
    { name: 'Nasi Goreng Omelet', price: '16K' },
    { name: 'Nasi Goreng Nugget Sosis', price: '16K' },
    { name: 'Nasi Goreng Nugget Sarden Sosis', price: '17K' },
    { name: 'Nasi Goreng Sarden', price: '20K' },
  ];

  const indomieItems: readonly MenuEntry[] = [
    { name: 'Indomie Goreng Special', price: '7K' },
    { name: 'Indomie Goreng Aceh', price: '7K' },
    { name: 'Indomie Goreng Rendang', price: '7K' },
    { name: 'Indomie Goreng Ayam Geprek', price: '7K' },
    { name: 'Indomie Goreng Rica-Rica', price: '7K' },
    { name: 'Indomie Goreng Ayam Pop', price: '7K' },
    { name: 'Indomie Rebus Ayam Bawang', price: '7K' },
    { name: 'Indomie Rebus Soto', price: '7K' },
    { name: 'Indomie Rebus Kari Ayam', price: '7K' },
    { name: 'Indomie Double (+Telor)', price: '14K' },
    { name: 'Topping Telor / Kornet / Sosis', price: '4K-6K' },
    { name: 'Lauk Orek Tempe / Ayam Suwir', price: '4K' },
  ];

  let mainPosterTex: THREE.CanvasTexture | null = null;
  const mc = safeMakeCanvas(1600, 720);
  if (mc) {
    const { canvas, ctx } = mc;
    ctx.fillStyle = '#fefce8';
    ctx.fillRect(0, 0, 1600, 720);

    // Outer Betuah tri-color banner border
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 14;
    ctx.strokeRect(7, 7, 1586, 706);

    // Top Red Header
    ctx.fillStyle = '#b91c1c';
    ctx.fillRect(14, 14, 1572, 86);
    ctx.fillStyle = '#15803d';
    ctx.fillRect(14, 100, 1572, 34);

    ctx.textAlign = 'center';
    ctx.fillStyle = '#fef08a';
    ctx.font = 'bold 46px "Segoe UI", Arial, sans-serif';
    ctx.fillText('WARMINDO BETUAH 88', 800, 68);

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 19px "Segoe UI", Arial, sans-serif';
    ctx.fillText('DAFTAR MENU MAKANAN  |  JL. DIPATI UKUR NO. 88 BANDUNG', 800, 124);

    // Two crisp menu columns
    drawMenuColumn(ctx, 36, 150, 742, 'ANEKA NASI & NASI GORENG', nasiItems, '#b91c1c', 40);
    drawMenuColumn(ctx, 822, 150, 742, 'ANEKA INDOMIE GORENG & REBUS', indomieItems, '#15803d', 40);

    // Bottom footer strip
    ctx.fillStyle = '#15803d';
    ctx.fillRect(14, 672, 1572, 34);
    ctx.fillStyle = '#fef08a';
    ctx.textAlign = 'center';
    ctx.font = 'bold 17px "Segoe UI", Arial, sans-serif';
    ctx.fillText(
      'BUKA SETIAP HARI   |   FREE WI-FI   |   TERIMA PEMBAYARAN QRIS & TUNAI',
      800,
      695
    );

    mainPosterTex = trackTex(toPosterTexture(canvas));
  }

  // =========================================================================
  // 2. MENU MINUMAN, ROTI BAKAR & TOPPING (WARMINDO BETUAH 88)
  // =========================================================================
  const coffeeItems: readonly MenuEntry[] = [
    { name: 'Kapal Api Hot', price: '5K' },
    { name: 'Good Day Moccacino / Choco', price: '6K' },
    { name: 'Good Day Cappucino', price: '7K' },
    { name: 'Luwak White Coffee', price: '6K' },
    { name: 'Torabika Cappucino', price: '7K' },
    { name: 'Creamy Latte / Indocafe Mix', price: '6K' },
    { name: 'ABC Susu Hot', price: '6K' },
    { name: 'Dancow Coklat / Putih (Hot/Ice)', price: '7K' },
    { name: 'Beng-Beng / Chocolatos Drink', price: '7K' },
    { name: 'Milo / Pop Ice / Extra Joss', price: '6K' },
  ];

  const teaBreadItems: readonly MenuEntry[] = [
    { name: 'Teh Manis / Es Teh', price: '4K' },
    { name: 'Teh Susu (Hot / Ice)', price: '7K' },
    { name: 'Lemon Tea Maxtea (Hot / Ice)', price: '6K' },
    { name: 'Nutrisari Jeruk Peras', price: '5K' },
    { name: 'Air Mineral / Teh Botol', price: '5K' },
    { name: 'Roti Bakar Coklat / Keju', price: '10K' },
    { name: 'Roti Bakar Coklat Keju Susu', price: '12K' },
    { name: 'Telor Dadar / Ceplok / Omelet', price: '5K' },
    { name: 'Extra Sosis / Kornet / Nugget', price: '4K' },
    { name: 'Extra Keju Parut / Sambal', price: '3K' },
  ];

  let drinksPosterTex: THREE.CanvasTexture | null = null;
  const dc = safeMakeCanvas(1400, 680);
  if (dc) {
    const { canvas, ctx } = dc;
    ctx.fillStyle = '#fefce8';
    ctx.fillRect(0, 0, 1400, 680);

    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 14;
    ctx.strokeRect(7, 7, 1386, 666);

    ctx.fillStyle = '#15803d';
    ctx.fillRect(14, 14, 1372, 80);
    ctx.fillStyle = '#b91c1c';
    ctx.fillRect(14, 94, 1372, 32);

    ctx.textAlign = 'center';
    ctx.fillStyle = '#fef08a';
    ctx.font = 'bold 42px "Segoe UI", Arial, sans-serif';
    ctx.fillText('MENU MINUMAN & ROTI BAKAR', 700, 64);

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 18px "Segoe UI", Arial, sans-serif';
    ctx.fillText('WARMINDO BETUAH 88   |   DINGIN & HANGAT TERSEDIA', 700, 117);

    drawMenuColumn(ctx, 34, 142, 648, 'KOPI & MINUMAN SEDUH (HOT/ICE)', coffeeItems, '#b91c1c', 43);
    drawMenuColumn(ctx, 718, 142, 648, 'TEH, SEGAR & ROTI BAKAR', teaBreadItems, '#15803d', 43);

    ctx.fillStyle = '#b91c1c';
    ctx.fillRect(14, 632, 1372, 34);
    ctx.fillStyle = '#fef08a';
    ctx.textAlign = 'center';
    ctx.font = 'bold 17px "Segoe UI", Arial, sans-serif';
    ctx.fillText('PESAN & BAYAR DI MEJA KASIR   |   TERIMA SCAN QRIS BETUAH 88', 700, 655);

    drinksPosterTex = trackTex(toPosterTexture(canvas));
  }

  // Helper to mount a physical framed wall banner flush against BetuahL1EastWall (x = 45.20, facing West -X)
  const addFramedEastWallPoster = (
    name: string,
    centerZ: number,
    centerY: number,
    width: number,
    height: number,
    tex: THREE.CanvasTexture | null
  ): void => {
    const posterGroup = new THREE.Group();
    posterGroup.name = name;

    const wallFaceX = BETUAH_BOUNDS.maxX; // 45.20
    const boardT = 0.018;
    const frameThick = 0.032;

    // Backing board
    const board = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(boardT, height, width)),
      backingBoardMat
    );
    board.position.set(wallFaceX - boardT / 2, centerY, centerZ);
    posterGroup.add(board);

    // 4-sided raised aluminum/dark perimeter frame
    const frameX = wallFaceX - boardT - 0.008;
    const topBar = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.02, frameThick, width + frameThick * 2)),
      frameDarkMat
    );
    topBar.position.set(frameX, centerY + height / 2 + frameThick / 2, centerZ);
    posterGroup.add(topBar);

    const botBar = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.02, frameThick, width + frameThick * 2)),
      frameDarkMat
    );
    botBar.position.set(frameX, centerY - height / 2 - frameThick / 2, centerZ);
    posterGroup.add(botBar);

    for (const sz of [-1, 1]) {
      const sideBar = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.02, height, frameThick)),
        frameDarkMat
      );
      sideBar.position.set(frameX, centerY, centerZ + sz * (width / 2 + frameThick / 2));
      posterGroup.add(sideBar);
    }

    // 4 metallic mounting corner pins
    const pinGeo = trackGeo(new THREE.CylinderGeometry(0.014, 0.014, 0.014, 10));
    for (const sy of [-1, 1]) {
      for (const sz of [-1, 1]) {
        const pin = new THREE.Mesh(pinGeo, pinChromeMat);
        pin.rotation.z = Math.PI / 2;
        pin.position.set(
          wallFaceX - boardT - 0.01,
          centerY + sy * (height / 2 - 0.045),
          centerZ + sz * (width / 2 - 0.045)
        );
        posterGroup.add(pin);
      }
    }

    // Printed vinyl poster surface facing West (-X)
    const faceMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: tex ? 0xffffff : 0xfefce8,
        map: tex ?? undefined,
        roughness: 0.42,
        metalness: 0.04,
      })
    );
    const face = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(width, height)), faceMat);
    face.position.set(wallFaceX - boardT - 0.004, centerY, centerZ);
    face.rotation.y = -Math.PI / 2;
    posterGroup.add(face);

    root.add(posterGroup);
  };

  // Poster 1: Bare red/yellow L1 East wall section left of East wall fan (z in [-2.40, +0.70], fan at z = 1.2)
  addFramedEastWallPoster('BetuahL1MenuPosterMain', -0.85, 2.34, 3.1, 1.24, mainPosterTex);

  // Poster 2: Right of East wall fan, above Keripik Rack & Meja Kasir (z in [2.445, 4.995], y in [1.80, 2.96])
  addFramedEastWallPoster('BetuahL1MenuPosterDrinks', 3.72, 2.38, 2.55, 1.16, drinksPosterTex);

  parent.add(root);

  return {
    group: root,
    dispose: () => {
      parent.remove(root);
      for (const geo of geometries) geo.dispose();
      for (const mat of materials) mat.dispose();
      for (const tex of textures) tex.dispose();
    },
  };
}
