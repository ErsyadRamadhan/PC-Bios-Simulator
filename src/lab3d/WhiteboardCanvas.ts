import * as THREE from 'three';

export type WhiteboardTool = 'MARKER' | 'ERASER';
export type WhiteboardColor = '#111827' | '#1d4ed8' | '#dc2626' | '#15803d';
export type WhiteboardBrushSize = 'SM' | 'MD' | 'LG';

export const WHITEBOARD_BRUSH_PX: Record<WhiteboardBrushSize, number> = {
  SM: 4,
  MD: 7,
  LG: 12,
};

export const WHITEBOARD_WIDTH = 1024;
export const WHITEBOARD_HEIGHT = 384;

/**
 * Live interactive CanvasTexture surface mounted on the 3D classroom whiteboard.
 * Supports freehand marker strokes, eraser strokes, full board clear, and restoring lab notes.
 */
export class WhiteboardSurface {
  public readonly canvas: HTMLCanvasElement;
  public readonly ctx: CanvasRenderingContext2D | null;
  public readonly texture: THREE.CanvasTexture;

  public strokeCount = 0;
  public hasDefaultNotes = true;
  private dirty = false;

  constructor() {
    this.canvas = document.createElement('canvas');
    this.canvas.width = WHITEBOARD_WIDTH;
    this.canvas.height = WHITEBOARD_HEIGHT;

    let ctx: CanvasRenderingContext2D | null = null;
    try {
      ctx = this.canvas.getContext('2d');
    } catch {
      ctx = null;
    }
    this.ctx = ctx;

    this.texture = new THREE.CanvasTexture(this.canvas);
    this.texture.colorSpace = THREE.SRGBColorSpace;
    this.texture.wrapS = THREE.ClampToEdgeWrapping;
    this.texture.wrapT = THREE.ClampToEdgeWrapping;
    this.texture.generateMipmaps = false;
    this.texture.minFilter = THREE.LinearFilter;
    this.texture.magFilter = THREE.LinearFilter;
    this.texture.needsUpdate = true;

    this.resetDefaultNotes();
  }

  public flushTexture(): void {
    if (!this.dirty) return;
    this.texture.needsUpdate = true;
    this.dirty = false;
  }

  private commitTexture(uploadTexture: boolean): void {
    if (uploadTexture) {
      this.texture.needsUpdate = true;
      this.dirty = false;
    } else {
      this.dirty = true;
    }
  }

  public resetDefaultNotes(uploadTexture = true): void {
    this.hasDefaultNotes = true;
    this.strokeCount = 0;

    if (this.ctx) {
      const ctx = this.ctx;
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(0, 0, WHITEBOARD_WIDTH, WHITEBOARD_HEIGHT);

      ctx.fillStyle = '#0f172a';
      ctx.font = 'bold 26px Consolas, monospace';
      ctx.fillText('LAB-UNIKOM | PC HARDWARE & OS INSTALLATION', 38, 50);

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
      ctx.fillText('• POST Keys: [DEL / F1] Setup Utility  |  [F8 / F11] Boot Menu  |  [F10] Save & Exit', 54, 278);
      ctx.fillText('• UEFI Firmware -> GPT (EFI 100MB, MSR 16MB, Primary NTFS, Recovery)', 54, 308);
      ctx.fillText('• Legacy BIOS   -> MBR (System Reserved 500MB, Primary NTFS, Recovery)', 54, 338);
    }

    this.commitTexture(uploadTexture);
  }

  public clearAll(uploadTexture = true): void {
    this.hasDefaultNotes = false;
    this.strokeCount = 0;

    if (this.ctx) {
      this.ctx.fillStyle = '#f8fafc';
      this.ctx.fillRect(0, 0, WHITEBOARD_WIDTH, WHITEBOARD_HEIGHT);
    }

    this.commitTexture(uploadTexture);
  }

  public drawStroke(
    u0: number,
    v0: number,
    u1: number,
    v1: number,
    tool: WhiteboardTool,
    color: string,
    sizePx: number,
    uploadTexture = true
  ): void {
    this.strokeCount += 1;
    if (!this.ctx) return;

    const x0 = Math.max(0, Math.min(1, u0)) * WHITEBOARD_WIDTH;
    const y0 = (1 - Math.max(0, Math.min(1, v0))) * WHITEBOARD_HEIGHT;
    const x1 = Math.max(0, Math.min(1, u1)) * WHITEBOARD_WIDTH;
    const y1 = (1 - Math.max(0, Math.min(1, v1))) * WHITEBOARD_HEIGHT;

    const ctx = this.ctx;
    const strokeWidth = tool === 'ERASER' ? sizePx * 4.8 : sizePx;

    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = tool === 'ERASER' ? '#f8fafc' : color;
    ctx.fillStyle = tool === 'ERASER' ? '#f8fafc' : color;
    ctx.lineWidth = strokeWidth;

    if (Math.hypot(x1 - x0, y1 - y0) < 0.5) {
      ctx.beginPath();
      ctx.arc(x0, y0, strokeWidth / 2, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.lineTo(x1, y1);
      ctx.stroke();
    }
    ctx.restore();

    this.commitTexture(uploadTexture);
  }

  public drawPolyline(
    points: number[],
    tool: WhiteboardTool,
    color: string,
    sizePx: number,
    uploadTexture = true
  ): void {
    const pairCount = Math.floor(points.length / 2);
    if (pairCount <= 0) return;

    this.strokeCount += 1;
    if (!this.ctx) return;

    const toX = (u: number) => Math.max(0, Math.min(1, u)) * WHITEBOARD_WIDTH;
    const toY = (v: number) => (1 - Math.max(0, Math.min(1, v))) * WHITEBOARD_HEIGHT;

    const ctx = this.ctx;
    const strokeWidth = tool === 'ERASER' ? sizePx * 4.8 : sizePx;

    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = tool === 'ERASER' ? '#f8fafc' : color;
    ctx.fillStyle = tool === 'ERASER' ? '#f8fafc' : color;
    ctx.lineWidth = strokeWidth;

    const x0 = toX(points[0]);
    const y0 = toY(points[1]);
    if (pairCount === 1) {
      ctx.beginPath();
      ctx.arc(x0, y0, strokeWidth / 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      this.commitTexture(uploadTexture);
      return;
    }

    let maxSpan = 0;
    for (let i = 1; i < pairCount; i += 1) {
      const span = Math.hypot(toX(points[i * 2]) - x0, toY(points[i * 2 + 1]) - y0);
      if (span > maxSpan) maxSpan = span;
    }

    if (maxSpan < 0.5) {
      ctx.beginPath();
      ctx.arc(x0, y0, strokeWidth / 2, 0, Math.PI * 2);
      ctx.fill();
    } else if (pairCount === 2) {
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.lineTo(toX(points[2]), toY(points[3]));
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      for (let i = 1; i < pairCount - 1; i += 1) {
        const cx = toX(points[i * 2]);
        const cy = toY(points[i * 2 + 1]);
        const nx = toX(points[(i + 1) * 2]);
        const ny = toY(points[(i + 1) * 2 + 1]);
        ctx.quadraticCurveTo(cx, cy, (cx + nx) * 0.5, (cy + ny) * 0.5);
      }
      const lastX = toX(points[(pairCount - 1) * 2]);
      const lastY = toY(points[(pairCount - 1) * 2 + 1]);
      ctx.lineTo(lastX, lastY);
      ctx.stroke();
    }
    ctx.restore();

    this.commitTexture(uploadTexture);
  }

  public dispose(): void {
    this.texture.dispose();
  }
}
