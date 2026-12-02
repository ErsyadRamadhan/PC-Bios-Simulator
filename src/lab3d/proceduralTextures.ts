import * as THREE from 'three';
import type { WorkstationId } from '../store/workstationRegistry';

function makeCanvas(width: number, height: number): {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D | null;
} {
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

function finalizeTexture(
  canvas: HTMLCanvasElement,
  repeatX = 1,
  repeatY = 1,
  srgb = true
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  if (srgb) {
    tex.colorSpace = THREE.SRGBColorSpace;
  } else {
    tex.colorSpace = THREE.NoColorSpace;
  }
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tex;
}

export interface SharedLabTextures {
  floorColor: THREE.CanvasTexture;
  floorRoughness: THREE.CanvasTexture;
  floorBump: THREE.CanvasTexture;
  deskWood: THREE.CanvasTexture;
  deskWoodBump: THREE.CanvasTexture;
  ceilingGrid: THREE.CanvasTexture;
  whiteboard: THREE.CanvasTexture;
  keyboardKeys: THREE.CanvasTexture;
  caseMesh: THREE.CanvasTexture;
  wallPlaster: THREE.CanvasTexture;
  wallPlasterBump: THREE.CanvasTexture;
  pcBadges: Map<WorkstationId, THREE.CanvasTexture>;
  dispose: () => void;
}

export function createSharedLabTextures(pcIds: readonly WorkstationId[]): SharedLabTextures {
  const disposable: THREE.Texture[] = [];
  const track = <T extends THREE.Texture>(t: T): T => {
    disposable.push(t);
    return t;
  };

  // 1. Lab tiled floor (anti-static light neutral vinyl tiles)
  const floorC = makeCanvas(512, 512);
  if (floorC.ctx) {
    const ctx = floorC.ctx;
    ctx.fillStyle = '#c8ccd0';
    ctx.fillRect(0, 0, 512, 512);
    for (let ty = 0; ty < 4; ty += 1) {
      for (let tx = 0; tx < 4; tx += 1) {
        const shade = (tx + ty) % 2 === 0 ? '#cfd3d7' : '#c3c8cd';
        ctx.fillStyle = shade;
        ctx.fillRect(tx * 128 + 2, ty * 128 + 2, 124, 124);
        ctx.fillStyle = 'rgba(255,255,255,0.08)';
        for (let i = 0; i < 45; i += 1) {
          const sx = tx * 128 + ((i * 37) % 118) + 4;
          const sy = ty * 128 + ((i * 53) % 118) + 4;
          ctx.fillRect(sx, sy, 2, 2);
        }
      }
    }
    ctx.strokeStyle = '#9aa1a8';
    ctx.lineWidth = 3;
    for (let i = 0; i <= 512; i += 128) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i, 512);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, i);
      ctx.lineTo(512, i);
      ctx.stroke();
    }
  }
  const floorColor = track(finalizeTexture(floorC.canvas, 7, 7.5, true));

  const floorRoughC = makeCanvas(256, 256);
  if (floorRoughC.ctx) {
    const ctx = floorRoughC.ctx;
    ctx.fillStyle = '#a4a4a4';
    ctx.fillRect(0, 0, 256, 256);
    ctx.strokeStyle = '#dcdcdc';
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
  }
  const floorRoughness = track(finalizeTexture(floorRoughC.canvas, 7, 7.5, false));
  const floorBump = track(finalizeTexture(floorC.canvas, 7, 7.5, false));

  // 2. Dark walnut / classroom lab wood desk surface (matches reference photo)
  const woodC = makeCanvas(512, 256);
  if (woodC.ctx) {
    const ctx = woodC.ctx;
    ctx.fillStyle = '#4e3c2a';
    ctx.fillRect(0, 0, 512, 256);
    for (let y = 0; y < 256; y += 3) {
      const alpha = (Math.sin(y * 0.14) + 1) * 0.04;
      ctx.fillStyle = `rgba(22, 14, 8, ${alpha.toFixed(3)})`;
      ctx.fillRect(0, y, 512, 2);
    }
    for (let i = 0; i < 60; i += 1) {
      ctx.strokeStyle = i % 2 === 0 ? 'rgba(88, 68, 46, 0.25)' : 'rgba(30, 20, 12, 0.22)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      const baseY = (i * 19) % 256;
      ctx.moveTo(0, baseY);
      ctx.bezierCurveTo(160, baseY + ((i % 5) - 2) * 4, 340, baseY - ((i % 4) - 2) * 4, 512, baseY);
      ctx.stroke();
    }
  }
  const deskWood = track(finalizeTexture(woodC.canvas, 1, 1, true));
  const deskWoodBump = track(finalizeTexture(woodC.canvas, 1, 1, false));

  // 3. Acoustic ceiling grid
  const ceilC = makeCanvas(256, 256);
  if (ceilC.ctx) {
    const ctx = ceilC.ctx;
    ctx.fillStyle = '#eaedf0';
    ctx.fillRect(0, 0, 256, 256);
    ctx.strokeStyle = '#c4c9cf';
    ctx.lineWidth = 4;
    ctx.strokeRect(2, 2, 124, 124);
    ctx.strokeRect(130, 2, 124, 124);
    ctx.strokeRect(2, 130, 124, 124);
    ctx.strokeRect(130, 130, 124, 124);
  }
  const ceilingGrid = track(finalizeTexture(ceilC.canvas, 7, 7.5, true));

  // 4. Front classroom whiteboard
  const wbC = makeCanvas(1024, 384);
  if (wbC.ctx) {
    const ctx = wbC.ctx;
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(0, 0, 1024, 384);

    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 26px Consolas, monospace';
    ctx.fillText('PC HARDWARE & OS INSTALLATION LAB', 38, 50);

    ctx.fillStyle = '#334155';
    ctx.fillRect(38, 64, 948, 2);

    ctx.font = 'bold 19px Consolas, monospace';
    ctx.fillStyle = '#0369a1';
    ctx.fillText('WORKSTATION HARDWARE:', 38, 106);
    ctx.fillStyle = '#1e293b';
    ctx.font = '18px Consolas, monospace';
    ctx.fillText('• Motherboard: H61M-DS2 (American Megatrends BIOS v02.58)', 54, 138);
    ctx.fillText('• Internal Storage: MidasForce SSD 256 GB (SATA III ~238.4 GiB)', 54, 168);
    ctx.fillText('• Installation Media: SanDisk USB (Removable, on desk)', 54, 198);

    ctx.font = 'bold 19px Consolas, monospace';
    ctx.fillStyle = '#0369a1';
    ctx.fillText('BOOT & PARTITIONING NOTES:', 38, 246);
    ctx.fillStyle = '#1e293b';
    ctx.font = '18px Consolas, monospace';
    ctx.fillText('• POST Keys: [DEL] Setup Utility  |  [F8/F11] Boot Menu  |  [F10] Save & Exit', 54, 278);
    ctx.fillText('• UEFI Firmware -> GPT (EFI 100MB, MSR 16MB, Primary NTFS, Recovery)', 54, 308);
    ctx.fillText('• Legacy BIOS   -> MBR (System Reserved 500MB, Primary NTFS, Recovery)', 54, 338);
  }
  const whiteboard = track(finalizeTexture(wbC.canvas, 1, 1, true));
  whiteboard.wrapS = THREE.ClampToEdgeWrapping;
  whiteboard.wrapT = THREE.ClampToEdgeWrapping;

  // 5. Keyboard top-plate texture with keycap grid & legends
  const kbC = makeCanvas(512, 192);
  if (kbC.ctx) {
    const ctx = kbC.ctx;
    ctx.fillStyle = '#141619';
    ctx.fillRect(0, 0, 512, 192);
    const rows = [
      [14, 22, 18, 20],
      [44, 24, 14, 20],
      [72, 24, 14, 20],
      [100, 24, 14, 20],
      [128, 24, 14, 20],
      [156, 22, 12, 20],
    ];
    for (let r = 0; r < rows.length; r += 1) {
      const [y, h, cols, gap] = rows[r];
      const keyW = (360 - gap) / cols;
      for (let c = 0; c < cols; c += 1) {
        const kx = 14 + c * keyW;
        ctx.fillStyle = '#20242a';
        ctx.fillRect(kx + 1, y, keyW - 3, h);
        ctx.strokeStyle = '#0c0d10';
        ctx.strokeRect(kx + 1, y, keyW - 3, h);
      }
      // Numpad cluster on right
      for (let c = 0; c < 4; c += 1) {
        ctx.fillStyle = '#20242a';
        ctx.fillRect(408 + c * 22, y, 19, h);
      }
    }
  }
  const keyboardKeys = track(finalizeTexture(kbC.canvas, 1, 1, true));

  // 6. Perforated front bezel mesh for ATX case
  const meshC = makeCanvas(128, 128);
  if (meshC.ctx) {
    const ctx = meshC.ctx;
    ctx.fillStyle = '#1b1e23';
    ctx.fillRect(0, 0, 128, 128);
    ctx.fillStyle = '#0b0c0e';
    for (let y = 4; y < 128; y += 8) {
      for (let x = 4; x < 128; x += 8) {
        ctx.beginPath();
        ctx.arc(x + ((y / 8) % 2) * 3, y, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
  const caseMesh = track(finalizeTexture(meshC.canvas, 2, 4, true));

  // 7. Subtle wall plaster texture
  const wallC = makeCanvas(256, 256);
  if (wallC.ctx) {
    const ctx = wallC.ctx;
    ctx.fillStyle = '#e4e7eb';
    ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 400; i += 1) {
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.025)';
      ctx.fillRect((i * 47) % 256, (i * 89) % 256, 2, 2);
    }
  }
  const wallPlaster = track(finalizeTexture(wallC.canvas, 4, 2, true));
  const wallPlasterBump = track(finalizeTexture(wallC.canvas, 4, 2, false));

  // 8. Per-PC crisp metal asset tags (PC-01 .. PC-16)
  const pcBadges = new Map<WorkstationId, THREE.CanvasTexture>();
  for (const pcId of pcIds) {
    const badgeC = makeCanvas(192, 64);
    if (badgeC.ctx) {
      const ctx = badgeC.ctx;
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(0, 0, 192, 64);
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 3;
      ctx.strokeRect(3, 3, 186, 58);
      ctx.fillStyle = '#f8fafc';
      ctx.font = 'bold 34px Consolas, monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(pcId, 96, 34);
    }
    const tex = track(finalizeTexture(badgeC.canvas, 1, 1, true));
    tex.wrapS = THREE.ClampToEdgeWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    pcBadges.set(pcId, tex);
  }

  return {
    floorColor,
    floorRoughness,
    floorBump,
    deskWood,
    deskWoodBump,
    ceilingGrid,
    whiteboard,
    keyboardKeys,
    caseMesh,
    wallPlaster,
    wallPlasterBump,
    pcBadges,
    dispose: () => {
      disposable.forEach((t) => t.dispose());
    },
  };
}
