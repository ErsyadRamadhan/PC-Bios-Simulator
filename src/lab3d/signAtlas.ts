import * as THREE from 'three';

export interface SignAtlasTile {
  u0: number;
  v0: number;
  u1: number;
  v1: number;
  doubleSide: boolean;
}

export interface SignAtlasHandle {
  addTile: (
    w: number,
    h: number,
    draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void,
    opts?: { doubleSide?: boolean }
  ) => SignAtlasTile;
  createSignMesh: (
    planeW: number,
    planeH: number,
    tile: SignAtlasTile,
    trackGeo?: <T extends THREE.BufferGeometry>(g: T) => T
  ) => THREE.Mesh;
  finalize: () => void;
  dispose: () => void;
  getTileCount: () => number;
  hasOverflowed: () => boolean;
}

/**
 * Packs multiple 2D sign/banner canvases onto one shared CanvasTexture atlas so
 * static signs share a single material and merge cleanly into 1-2 draw calls.
 */
export function createSignAtlas(atlasW = 2048, atlasH = 2048, pad = 6): SignAtlasHandle {
  const maxTileW = 384;
  const maxTileH = 192;

  let atlasCanvas: HTMLCanvasElement | null = null;
  let atlasCtx: CanvasRenderingContext2D | null = null;
  let tmpCanvas: HTMLCanvasElement | null = null;
  let tmpCtx: CanvasRenderingContext2D | null = null;
  let atlasTex: THREE.CanvasTexture | null = null;

  if (typeof document !== 'undefined') {
    atlasCanvas = document.createElement('canvas');
    atlasCanvas.width = atlasW;
    atlasCanvas.height = atlasH;
    atlasCtx = atlasCanvas.getContext('2d');
    if (atlasCtx) {
      atlasCtx.clearRect(0, 0, atlasW, atlasH);
      atlasTex = new THREE.CanvasTexture(atlasCanvas);
      atlasTex.colorSpace = THREE.SRGBColorSpace;
      atlasTex.anisotropy = 4;
    }
    tmpCanvas = document.createElement('canvas');
    tmpCtx = tmpCanvas.getContext('2d');
  }

  let frontMat: THREE.MeshStandardMaterial | null = null;
  let doubleMat: THREE.MeshStandardMaterial | null = null;

  const getMaterial = (doubleSide: boolean): THREE.MeshStandardMaterial => {
    if (doubleSide) {
      if (!doubleMat) {
        doubleMat = new THREE.MeshStandardMaterial({
          color: 0xffffff,
          ...(atlasTex ? { map: atlasTex } : {}),
          roughness: 0.48,
          metalness: 0.05,
          side: THREE.DoubleSide,
        });
      }
      return doubleMat;
    }
    if (!frontMat) {
      frontMat = new THREE.MeshStandardMaterial({
        color: 0xffffff,
        ...(atlasTex ? { map: atlasTex } : {}),
        roughness: 0.48,
        metalness: 0.05,
      });
    }
    return frontMat;
  };

  let curX = pad;
  let curY = pad;
  let rowH = 0;
  let tileCount = 0;
  let overflowed = false;

  const addTile: SignAtlasHandle['addTile'] = (w, h, draw, opts) => {
    const srcW = Math.max(1, Math.round(w));
    const srcH = Math.max(1, Math.round(h));
    const scale = Math.min(1, maxTileW / srcW, maxTileH / srcH);
    const cellW = Math.max(16, Math.round(srcW * scale));
    const cellH = Math.max(16, Math.round(srcH * scale));

    if (curX + cellW + pad > atlasW) {
      curX = pad;
      curY += rowH + pad;
      rowH = 0;
    }
    if (curY + cellH + pad > atlasH) {
      overflowed = true;
    }

    const drawX = curX;
    const drawY = Math.min(curY, Math.max(0, atlasH - cellH));

    if (atlasCtx && tmpCanvas && tmpCtx && !overflowed) {
      if (tmpCanvas.width !== srcW) tmpCanvas.width = srcW;
      if (tmpCanvas.height !== srcH) tmpCanvas.height = srcH;
      tmpCtx.setTransform(1, 0, 0, 1, 0, 0);
      tmpCtx.clearRect(0, 0, srcW, srcH);
      draw(tmpCtx, srcW, srcH);
      atlasCtx.drawImage(tmpCanvas, 0, 0, srcW, srcH, drawX, drawY, cellW, cellH);
    }

    const u0 = (drawX + 0.5) / atlasW;
    const u1 = (drawX + cellW - 0.5) / atlasW;
    const v1 = 1 - (drawY + 0.5) / atlasH;
    const v0 = 1 - (drawY + cellH - 0.5) / atlasH;

    curX += cellW + pad;
    if (cellH > rowH) rowH = cellH;
    tileCount += 1;

    return {
      u0,
      v0,
      u1,
      v1,
      doubleSide: Boolean(opts?.doubleSide),
    };
  };

  const createSignMesh: SignAtlasHandle['createSignMesh'] = (planeW, planeH, tile, trackGeo) => {
    const rawGeo = new THREE.PlaneGeometry(planeW, planeH);
    const geo = trackGeo ? trackGeo(rawGeo) : rawGeo;
    const uvAttr = geo.attributes.uv as THREE.BufferAttribute | undefined;
    if (uvAttr) {
      const du = tile.u1 - tile.u0;
      const dv = tile.v1 - tile.v0;
      for (let i = 0; i < uvAttr.count; i++) {
        const u = uvAttr.getX(i);
        const v = uvAttr.getY(i);
        uvAttr.setXY(i, tile.u0 + u * du, tile.v0 + v * dv);
      }
      uvAttr.needsUpdate = true;
    }
    return new THREE.Mesh(geo, getMaterial(tile.doubleSide));
  };

  const finalize = () => {
    if (atlasTex) {
      atlasTex.needsUpdate = true;
    }
  };

  const dispose = () => {
    atlasTex?.dispose();
    frontMat?.dispose();
    doubleMat?.dispose();
    atlasTex = null;
    frontMat = null;
    doubleMat = null;
  };

  return {
    addTile,
    createSignMesh,
    finalize,
    dispose,
    getTileCount: () => tileCount,
    hasOverflowed: () => overflowed,
  };
}
