import * as THREE from 'three';
import { DIPATI_UKUR_SHIFT_X } from './labLayout';

export interface HitsUnikomRadioMainBuildOptions {
  groundY: number;
}

export interface HitsUnikomRadioMainHandle {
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

function createHitsUnikomRoofSignTexture(
  trackTex: (t: THREE.CanvasTexture) => THREE.CanvasTexture
): THREE.CanvasTexture | null {
  const created = makeCanvas(1280, 288);
  if (!created) return null;
  const { canvas, ctx } = created;

  // Transparent background so alphaTest renders sculpted 3D rooftop channel letters
  ctx.clearRect(0, 0, 1280, 288);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';

  // Top row: bold golden-yellow "HITS" + cobalt-blue "UNIKOM"
  ctx.font = '900 118px "Arial Black", "Segoe UI", sans-serif';

  ctx.lineWidth = 14;
  ctx.strokeStyle = '#ffffff';
  ctx.strokeText('HITS', 255, 102);
  const hitsGrad = ctx.createLinearGradient(0, 42, 0, 166);
  hitsGrad.addColorStop(0, '#facc15');
  hitsGrad.addColorStop(1, '#ea580c');
  ctx.fillStyle = hitsGrad;
  ctx.fillText('HITS', 255, 102);

  ctx.strokeStyle = '#ffffff';
  ctx.strokeText('UNIKOM', 835, 102);
  const unikomGrad = ctx.createLinearGradient(0, 42, 0, 166);
  unikomGrad.addColorStop(0, '#2563eb');
  unikomGrad.addColorStop(1, '#1d4ed8');
  ctx.fillStyle = unikomGrad;
  ctx.fillText('UNIKOM', 835, 102);

  // Subtle radio-globe emblem accent inside the 'O' of UNIKOM
  const emblemX = 955;
  const emblemY = 98;
  ctx.fillStyle = '#0f172a';
  ctx.beginPath();
  ctx.arc(emblemX, emblemY, 32, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#e2e8f0';
  ctx.lineWidth = 6;
  ctx.stroke();
  ctx.fillStyle = '#38bdf8';
  ctx.beginPath();
  ctx.arc(emblemX, emblemY, 17, 0, Math.PI * 2);
  ctx.fill();

  // Bottom row: crisp bold "RADIO 103.9 FM"
  ctx.font = '900 72px "Segoe UI", Arial, sans-serif';
  ctx.lineWidth = 12;
  ctx.strokeStyle = '#ffffff';
  ctx.strokeText('RADIO 103.9 FM', 640, 224);
  ctx.fillStyle = '#1d4ed8';
  ctx.fillText('RADIO 103.9 FM', 640, 224);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return trackTex(tex);
}

function createTerracottaTileRoofTexture(
  trackTex: (t: THREE.CanvasTexture) => THREE.CanvasTexture
): THREE.CanvasTexture | null {
  const created = makeCanvas(512, 512);
  if (!created) return null;
  const { canvas, ctx } = created;

  ctx.fillStyle = '#8b4528';
  ctx.fillRect(0, 0, 512, 512);

  const tileShades = ['#9a4e2e', '#7f3c22', '#a85a38', '#6e341e', '#8d482a'];
  const rows = 14;
  const cols = 12;
  const rowH = 512 / rows;
  const colW = 512 / cols;

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const tx = c * colW;
      const ty = r * rowH;
      ctx.fillStyle = tileShades[(r * 7 + c * 3) % tileShades.length];
      ctx.fillRect(tx + 2, ty + 2, colW - 4, rowH - 3);
      ctx.fillStyle = 'rgba(20, 12, 8, 0.34)';
      ctx.fillRect(tx, ty + rowH - 5, colW, 5);
    }
  }

  for (let i = 0; i < 240; i++) {
    const px = (i * 199) % 512;
    const py = (i * 283) % 512;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(30, 41, 20, 0.14)' : 'rgba(255, 220, 190, 0.06)';
    ctx.fillRect(px, py, 6, 4);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return trackTex(tex);
}

function createCobbleCourtyardTexture(
  trackTex: (t: THREE.CanvasTexture) => THREE.CanvasTexture
): THREE.CanvasTexture | null {
  const created = makeCanvas(512, 512);
  if (!created) return null;
  const { canvas, ctx } = created;

  ctx.fillStyle = '#97938b';
  ctx.fillRect(0, 0, 512, 512);

  const brickW = 32;
  const brickH = 16;
  const palette = ['#a4a097', '#908c83', '#848078', '#aca89f'];

  for (let row = 0; row < 512 / brickH; row++) {
    const shift = (row % 2) * (brickW * 0.5);
    for (let col = -1; col <= 512 / brickW; col++) {
      ctx.fillStyle = palette[(row * 5 + col + 3) % palette.length];
      ctx.fillRect(col * brickW + shift + 1, row * brickH + 1, brickW - 2, brickH - 2);
    }
  }

  for (let i = 0; i < 320; i++) {
    const sx = (i * 157) % 512;
    const sy = (i * 263) % 512;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(30, 41, 59, 0.08)' : 'rgba(255, 255, 255, 0.05)';
    ctx.fillRect(sx, sy, 8, 8);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 8);
  return trackTex(tex);
}

function createCampusNoticeBoardTexture(
  trackTex: (t: THREE.CanvasTexture) => THREE.CanvasTexture,
  variant: 'blue' | 'orange'
): THREE.CanvasTexture | null {
  const created = makeCanvas(512, 320);
  if (!created) return null;
  const { canvas, ctx } = created;

  if (variant === 'blue') {
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(0, 0, 512, 320);
    ctx.fillStyle = '#1d4ed8';
    ctx.fillRect(0, 0, 512, 58);
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 8;
    ctx.strokeRect(4, 4, 504, 312);

    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.font = 'bold 26px "Segoe UI", Arial, sans-serif';
    ctx.fillText('UNIVERSITAS KOMPUTER INDONESIA', 256, 38);

    ctx.fillStyle = '#1e3a8a';
    ctx.fillRect(46, 92, 420, 14);
    ctx.fillRect(46, 128, 340, 12);
    ctx.fillStyle = '#0284c7';
    ctx.fillRect(46, 176, 180, 92);
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(246, 176, 220, 92);
  } else {
    ctx.fillStyle = '#fef3c7';
    ctx.fillRect(0, 0, 512, 320);
    ctx.fillStyle = '#ea580c';
    ctx.fillRect(0, 0, 512, 68);
    ctx.strokeStyle = '#15803d';
    ctx.lineWidth = 10;
    ctx.strokeRect(5, 5, 502, 310);

    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.font = 'bold 28px "Segoe UI", Arial, sans-serif';
    ctx.fillText('HITS UNIKOM 103.9 FM', 256, 44);
    ctx.fillStyle = '#14532d';
    ctx.font = 'bold 24px "Segoe UI", Arial, sans-serif';
    ctx.fillText('AREA KAWASAN STUDIO', 256, 152);
    ctx.fillStyle = '#1e293b';
    ctx.font = '20px "Segoe UI", Arial, sans-serif';
    ctx.fillText('JL. DIPATI UKUR BANDUNG', 256, 222);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return trackTex(tex);
}

/**
 * Builds a true 4-sided Indonesian hipped roof ("atap limasan") BufferGeometry
 * with outward-facing CCW winding on all 4 slopes and meter-scaled horizontal tile UVs.
 */
function createHippedRoofGeometry(
  xMin: number,
  xMax: number,
  zMin: number,
  zMax: number,
  yBase: number,
  yTop: number,
  ridgeHalfZ: number
): THREE.BufferGeometry {
  const xMid = (xMin + xMax) * 0.5;
  const zMid = (zMin + zMax) * 0.5;

  const NW: [number, number, number] = [xMin, yBase, zMin];
  const SW: [number, number, number] = [xMin, yBase, zMax];
  const SE: [number, number, number] = [xMax, yBase, zMax];
  const NE: [number, number, number] = [xMax, yBase, zMin];
  const RN: [number, number, number] = [xMid, yTop, zMid - ridgeHalfZ];
  const RS: [number, number, number] = [xMid, yTop, zMid + ridgeHalfZ];

  const pos: number[] = [];
  const uvs: number[] = [];

  const pushTri = (
    a: [number, number, number],
    b: [number, number, number],
    c: [number, number, number],
    uvFn: (p: [number, number, number]) => [number, number]
  ) => {
    pos.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]);
    const uva = uvFn(a);
    const uvb = uvFn(b);
    const uvc = uvFn(c);
    uvs.push(uva[0], uva[1], uvb[0], uvb[1], uvc[0], uvc[1]);
  };

  const uvWest = (p: [number, number, number]): [number, number] => [
    (p[2] - zMin) / 2.2,
    (p[1] - yBase) / 1.4,
  ];
  pushTri(NW, SW, RS, uvWest);
  pushTri(NW, RS, RN, uvWest);

  const uvEast = (p: [number, number, number]): [number, number] => [
    (zMax - p[2]) / 2.2,
    (p[1] - yBase) / 1.4,
  ];
  pushTri(SE, NE, RN, uvEast);
  pushTri(SE, RN, RS, uvEast);

  const uvNorth = (p: [number, number, number]): [number, number] => [
    (xMax - p[0]) / 2.2,
    (p[1] - yBase) / 1.4,
  ];
  pushTri(NE, NW, RN, uvNorth);

  const uvSouth = (p: [number, number, number]): [number, number] => [
    (p[0] - xMin) / 2.2,
    (p[1] - yBase) / 1.4,
  ];
  pushTri(SW, SE, RS, uvSouth);

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.computeVertexNormals();
  return geo;
}

/**
 * Builds the 1:1 photo-matched colonial **HITS UNIKOM RADIO 103.9 FM Main Station**
 * (`z = +22.80 .. +37.00`, `14.20m` wide) with a `7.00m - 8.55m` deep conblock parking forecourt,
 * L-shaped white colonial house, 3-column symmetric covered front porch, true 4-sided terracotta
 * hipped `atap limasan` roofs, `"HITS UNIKOM RADIO 103.9 FM"` rooftop sign, and `1.70m` scale reference.
 */
export function buildHitsUnikomRadioMainStation(
  options: HitsUnikomRadioMainBuildOptions
): HitsUnikomRadioMainHandle {
  const { groundY } = options;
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

  const upVec = new THREE.Vector3(0, 1, 0);
  const connectSegment = (
    parent: THREE.Object3D,
    p1: THREE.Vector3,
    p2: THREE.Vector3,
    rTop: number,
    rBot: number,
    mat: THREE.Material
  ) => {
    const dir = new THREE.Vector3().subVectors(p2, p1);
    const len = Math.max(0.001, dir.length());
    const mesh = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(rTop, rBot, len, 8)),
      mat
    );
    mesh.position.copy(p1).add(p2).multiplyScalar(0.5);
    mesh.quaternion.setFromUnitVectors(upVec, dir.normalize());
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);
  };

  const group = new THREE.Group();
  group.name = 'HitsUnikomRadioMainStation';
  group.position.set(0, groundY, 0);

  // Calibrated Bandung heritage materials
  const colonialWhiteMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xf4f5f6, roughness: 0.78, metalness: 0.04 })
  );
  const brightWhiteMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.68, metalness: 0.05 })
  );
  const plinthDadoMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.72 })
  );
  const porchFloorMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xdbe0e5, roughness: 0.58 })
  );
  const foundationSkirtMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.92 })
  );
  const darkMetalMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.5, metalness: 0.65 })
  );
  const galvanizedSteelMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.44, metalness: 0.58 })
  );
  const woodBoxMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x7c5332, roughness: 0.84 })
  );
  const studioGlassMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x111c24, roughness: 0.14, metalness: 0.74 })
  );
  const darkRidgeMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x6b3a24, roughness: 0.84 })
  );
  const ropeMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xd6cbb5, roughness: 0.9 })
  );
  const parkingLineMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xd4b24c, roughness: 0.86 })
  );
  const coneOrangeMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.45 })
  );
  const blueBarrelMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.48, metalness: 0.12 })
  );
  const chairGreenMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.52 })
  );

  const cobbleTex = createCobbleCourtyardTexture(trackTex);
  const cobbleMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: cobbleTex ? 0xffffff : 0x97938b,
      map: cobbleTex ?? undefined,
      roughness: 0.9,
    })
  );

  const terracottaTex = createTerracottaTileRoofTexture(trackTex);
  const terracottaRoofMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: terracottaTex ? 0xffffff : 0x8b4528,
      map: terracottaTex ?? undefined,
      roughness: 0.78,
      metalness: 0.06,
    })
  );

  const roofSignTex = createHitsUnikomRoofSignTexture(trackTex);
  const roofSignMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: roofSignTex ?? undefined,
      alphaTest: 0.35,
      side: THREE.DoubleSide,
      roughness: 0.32,
      metalness: 0.14,
    })
  );

  const blueBoardTex = createCampusNoticeBoardTexture(trackTex, 'blue');
  const blueBoardMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: blueBoardTex ?? undefined,
      roughness: 0.45,
    })
  );

  const orangeBoardTex = createCampusNoticeBoardTexture(trackTex, 'orange');
  const orangeBoardMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: orangeBoardTex ?? undefined,
      roughness: 0.45,
    })
  );

  // =========================================================================
  // 1. DEEP 1:1 CONBLOCK PARKING FORECOURT + FOUNDATION SKIRT (z = +22.8 .. +37.0)
  // =========================================================================
  const courtyardGroup = new THREE.Group();
  courtyardGroup.name = 'HitsRadioMainCourtyard';

  const swInnerX = -29.8 + DIPATI_UKUR_SHIFT_X;

  // Left-wing deep bay (x = -32.80 .. -21.25, z = 22.80 .. 27.15 -> 11.55m deep)
  addBox(courtyardGroup, -21.25 - swInnerX, 0.06, 4.35, (swInnerX - 21.25) * 0.5, 0.03, 24.975, cobbleMat);
  // Main porch forecourt (x = -32.80 .. -22.80, z = 27.15 .. 37.00 -> 10.00m deep)
  addBox(courtyardGroup, -22.8 - swInnerX, 0.06, 9.85, (swInnerX - 22.8) * 0.5, 0.03, 32.075, cobbleMat);

  // Faded yellow nose-in parking bay lines (4.8m long x 2.5m wide bays matching Image 2)
  for (const [lx, lz, w] of [
    [-23.6, 23.4, 4.4],
    [-23.6, 25.9, 4.4],
    [-24.4, 28.4, 2.9],
  ] as const) {
    addBox(courtyardGroup, w, 0.008, 0.09, lx, 0.064, lz, parkingLineMat);
  }

  // Solid lower stone foundation skirt sealing smoothly to y = -1.32
  addBox(
    courtyardGroup,
    9.77 - DIPATI_UKUR_SHIFT_X,
    1.32,
    14.1,
    -24.865 + DIPATI_UKUR_SHIFT_X * 0.5,
    -0.66,
    29.85,
    foundationSkirtMat
  );

  group.add(courtyardGroup);

  // =========================================================================
  // 2. L-SHAPED COLONIAL STATION HOUSE & 3-COLUMN SYMMETRIC COVERED PORCH
  //    (x = -22.80 .. -20.00, z = +22.85 .. +36.85)
  // =========================================================================
  const verandaGroup = new THREE.Group();
  verandaGroup.name = 'HitsRadioMainColonialVeranda';

  // Recessed Left (North) Wing (x = -21.25 .. -20.00, z = 22.85 .. 27.15, height = 3.25m)
  addBox(verandaGroup, 1.25, 3.25, 4.3, -20.625, 1.625, 25.0, colonialWhiteMat, undefined, true);
  addBox(verandaGroup, 1.29, 0.62, 4.32, -20.635, 0.31, 25.0, plinthDadoMat);

  // Left wing threshold + human-scale doorway (0.95m x 2.10m at z = 23.85) + 2-pane window
  addBox(verandaGroup, 0.44, 0.1, 3.8, -21.46, 0.05, 25.05, porchFloorMat);
  addBox(verandaGroup, 0.08, 2.16, 1.04, -21.26, 1.13, 23.85, darkMetalMat);
  addBox(verandaGroup, 0.1, 2.02, 0.9, -21.27, 1.13, 23.85, studioGlassMat);
  // Blue-and-white UNIKOM info board beside door (z = 25.05)
  addBox(verandaGroup, 0.05, 0.72, 0.95, -21.28, 1.56, 25.05, blueBoardMat);
  // Left wing 2-pane window (z = 26.25)
  addBox(verandaGroup, 0.08, 1.24, 1.12, -21.26, 1.58, 26.25, darkMetalMat);
  addBox(verandaGroup, 0.1, 1.1, 0.98, -21.27, 1.58, 26.25, studioGlassMat);
  addBox(verandaGroup, 0.11, 1.12, 0.04, -21.275, 1.58, 26.25, brightWhiteMat);

  // Main Colonial Station Wing (x = -21.15 .. -20.00, z = 27.15 .. 36.85, height = 3.45m)
  addBox(verandaGroup, 1.15, 3.45, 9.7, -20.575, 1.725, 32.0, colonialWhiteMat, undefined, true);
  addBox(verandaGroup, 1.19, 0.65, 9.72, -20.585, 0.325, 32.0, plinthDadoMat);

  // Covered White Front Porch (x = -22.80 .. -21.15, z = 27.15 .. 35.15 -> 8.00m wide x 1.65m deep)
  addBox(verandaGroup, 1.68, 0.18, 8.0, -21.98, 0.09, 31.15, porchFloorMat);
  addBox(verandaGroup, 0.3, 0.09, 8.0, -22.96, 0.045, 31.15, plinthDadoMat);

  // Clean flat white fascia beam & soffit (y = 3.04 .. 3.32m, NO bunting)
  addBox(verandaGroup, 1.72, 0.28, 8.08, -22.0, 3.18, 31.15, brightWhiteMat, undefined, true);

  // THREE 1:1 Classic White Round Columns (0.28m shaft dia, 0.40m base, 0.38m capital, 2.86m clear height)
  // Positioned at z = 27.35 (Left), z = 31.15 (Center), and z = 34.95 (Right) -> symmetric 3.80m bays
  for (const cz of [27.35, 31.15, 34.95]) {
    const colBase = addBox(verandaGroup, 0.4, 0.16, 0.4, -22.62, 0.26, cz, brightWhiteMat);
    colBase.castShadow = true;
    const shaft = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.125, 0.14, 2.54, 14)),
      colonialWhiteMat
    );
    shaft.position.set(-22.62, 1.61, cz);
    shaft.castShadow = true;
    verandaGroup.add(shaft);
    addBox(verandaGroup, 0.38, 0.16, 0.38, -22.62, 2.96, cz, brightWhiteMat);
  }

  // Human-Scale Facade Openings along x = -21.15:
  // Bay 1 (z = 29.35): wide 3-pane grey-framed window (1.85m x 1.32m, sill y = 0.96m)
  addBox(verandaGroup, 0.08, 1.36, 1.88, -21.15, 1.62, 29.35, darkMetalMat);
  addBox(verandaGroup, 0.1, 1.24, 1.74, -21.16, 1.62, 29.35, studioGlassMat);
  for (const mz of [28.78, 29.92]) {
    addBox(verandaGroup, 0.11, 1.26, 0.04, -21.165, 1.62, mz, brightWhiteMat);
  }

  // Center-Right Entrance (z = 31.95): double dark-aluminum glass entrance doors (1.24m x 2.15m)
  addBox(verandaGroup, 0.08, 2.22, 1.28, -21.15, 1.29, 31.95, darkMetalMat);
  addBox(verandaGroup, 0.1, 2.1, 1.14, -21.16, 1.27, 31.95, studioGlassMat);
  addBox(verandaGroup, 0.11, 2.12, 0.045, -21.165, 1.27, 31.95, darkMetalMat);
  // Standing white/blue promo board beside entrance doors (z = 32.75)
  addBox(verandaGroup, 0.05, 1.42, 0.54, -21.45, 0.9, 32.75, blueBoardMat, undefined, true);

  // Bay 2 (z = 33.85): wide dark-tinted studio viewing window (1.68m x 1.44m, sill y = 0.96m)
  addBox(verandaGroup, 0.08, 1.48, 1.7, -21.15, 1.68, 33.85, darkMetalMat);
  addBox(verandaGroup, 0.1, 1.36, 1.56, -21.16, 1.68, 33.85, studioGlassMat);
  // Low wooden parcel/bench box tucked below right studio window (Image 2)
  addBox(verandaGroup, 0.48, 0.48, 0.82, -21.48, 0.42, 34.15, woodBoxMat, undefined, true);

  // Right Exposed Wall outside Column 3 (z = 35.15 .. 36.85): 2-pane window + notice plaque
  addBox(verandaGroup, 0.08, 1.32, 0.98, -21.15, 1.6, 35.95, darkMetalMat);
  addBox(verandaGroup, 0.1, 1.18, 0.84, -21.16, 1.6, 35.95, studioGlassMat);
  addBox(verandaGroup, 0.11, 1.2, 0.04, -21.165, 1.6, 35.95, darkMetalMat);
  addBox(verandaGroup, 0.05, 0.52, 0.42, -21.18, 1.65, 35.35, orangeBoardMat);

  // Hidden exact 1.70m Human Scale Reference at porch entrance for Stage 3 metric checks
  const humanRef = new THREE.Group();
  humanRef.name = 'HitsRadioHumanScaleRef';
  humanRef.position.set(-22.0, 0.18, 31.95);
  humanRef.visible = false;
  addBox(humanRef, 0.42, 1.7, 0.28, 0, 0.85, 0, colonialWhiteMat);
  verandaGroup.add(humanRef);

  group.add(verandaGroup);

  // =========================================================================
  // 3. TRUE 4-SIDED TERRACOTTA HIPPED ROOFS ("ATAP LIMASAN") & ROOFTOP SIGN
  // =========================================================================
  const roofAndSignGroup = new THREE.Group();
  roofAndSignGroup.name = 'HitsRadioMainRoofAndSign';

  // Left wing hipped terracotta roof (x = -21.55 .. -20.02, z = 22.80 .. 27.30, y = 3.25 .. 4.55)
  const wingRoofGeo = trackGeo(createHippedRoofGeometry(-21.55, -20.02, 22.8, 27.3, 3.25, 4.55, 1.4));
  const wingRoofMesh = new THREE.Mesh(wingRoofGeo, terracottaRoofMat);
  wingRoofMesh.castShadow = true;
  wingRoofMesh.receiveShadow = true;
  roofAndSignGroup.add(wingRoofMesh);
  connectSegment(
    roofAndSignGroup,
    new THREE.Vector3(-20.785, 4.57, 23.65),
    new THREE.Vector3(-20.785, 4.57, 26.45),
    0.1,
    0.1,
    darkRidgeMat
  );

  // Main station hipped terracotta roof (x = -21.65 .. -20.02, z = 27.05 .. 36.90, y = 3.45 .. 5.45)
  const mainRoofGeo = trackGeo(createHippedRoofGeometry(-21.65, -20.02, 27.05, 36.9, 3.45, 5.45, 3.4));
  const mainRoofMesh = new THREE.Mesh(mainRoofGeo, terracottaRoofMat);
  mainRoofMesh.castShadow = true;
  mainRoofMesh.receiveShadow = true;
  roofAndSignGroup.add(mainRoofMesh);
  // Subtle white attic soffit connecting porch roof beam (y = 3.32) seamlessly up into main roof eave (3.45)
  addBox(roofAndSignGroup, 0.45, 0.16, 8.0, -21.38, 3.38, 31.15, brightWhiteMat);

  // Molded clay ridge caps (`bubungan genteng`) along main crown & 4 hip diagonals
  const RN = new THREE.Vector3(-20.835, 5.47, 28.575);
  const RS = new THREE.Vector3(-20.835, 5.47, 35.375);
  const NW = new THREE.Vector3(-21.65, 3.47, 27.05);
  const SW = new THREE.Vector3(-21.65, 3.47, 36.9);
  const SE = new THREE.Vector3(-20.14, 3.63, 36.75);
  const NE = new THREE.Vector3(-20.14, 3.63, 27.2);
  connectSegment(roofAndSignGroup, RN, RS, 0.13, 0.13, darkRidgeMat);
  connectSegment(roofAndSignGroup, RN, NW, 0.1, 0.11, darkRidgeMat);
  connectSegment(roofAndSignGroup, RN, NE, 0.1, 0.11, darkRidgeMat);
  connectSegment(roofAndSignGroup, RS, SW, 0.1, 0.11, darkRidgeMat);
  connectSegment(roofAndSignGroup, RS, SE, 0.1, 0.11, darkRidgeMat);

  // Prominent 5.8m x 1.32m Rooftop "HITS UNIKOM RADIO 103.9 FM" Channel-Letter Sign
  const signPlane = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(5.8, 1.32)),
    roofSignMat
  );
  signPlane.rotation.y = -Math.PI / 2;
  signPlane.position.set(-22.58, 3.92, 31.15);
  roofAndSignGroup.add(signPlane);
  // Slim rear dark steel struts anchoring channel-letter frame into terracotta roof
  for (const sz of [29.0, 31.15, 33.3]) {
    addBox(roofAndSignGroup, 0.85, 0.05, 0.05, -22.15, 3.65, sz, darkMetalMat);
  }

  group.add(roofAndSignGroup);

  // =========================================================================
  // 4. COURTYARD PROPS: CONES, BLUE BIN, SOUTH CHAIRS & ROPE BARRIER
  // =========================================================================
  const propsGroup = new THREE.Group();
  propsGroup.name = 'HitsRadioMainStreetProps';

  // Orange safety traffic cones (left of Column 1 + courtyard foreground, Images 1-3)
  for (const [cx, cz] of [
    [-22.9, 26.6],
    [-26.4 + DIPATI_UKUR_SHIFT_X, 29.2],
  ] as const) {
    const cone = new THREE.Group();
    cone.position.set(cx, 0.04, cz);
    addBox(cone, 0.32, 0.04, 0.32, 0, 0.02, 0, darkMetalMat);
    const body = new THREE.Mesh(
      trackGeo(new THREE.ConeGeometry(0.11, 0.54, 12)),
      coneOrangeMat
    );
    body.position.y = 0.29;
    body.castShadow = true;
    const stripe = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.064, 0.082, 0.11, 12)),
      brightWhiteMat
    );
    stripe.position.y = 0.32;
    cone.add(body, stripe);
    propsGroup.add(cone);
  }

  // Blue plastic utility barrel on left porch edge (Image 1)
  const barrel = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.24, 0.22, 0.72, 12)),
    blueBarrelMat
  );
  barrel.position.set(-22.5, 0.42, 25.8);
  barrel.castShadow = true;
  propsGroup.add(barrel);

  // Row of 4 green plastic campus waiting chairs along South wall (Image 1 behind Tree #1)
  for (const cx of [-22.4, -21.8, -21.2, -20.6]) {
    addBox(propsGroup, 0.46, 0.06, 0.44, cx, 0.45, 36.74, chairGreenMat, undefined, true);
    addBox(propsGroup, 0.46, 0.44, 0.06, cx, 0.68, 36.54, chairGreenMat, undefined, true);
    addBox(propsGroup, 0.05, 0.44, 0.36, cx, 0.22, 36.74, darkMetalMat);
  }

  // Low galvanized steel rope-and-post barrier along sidewalk edge (z = 28.5 .. 36.8, leaves 22.8..28.5 open)
  const postZs = [28.5, 31.2, 34.0, 36.8];
  const barrierX = -29.62 + DIPATI_UKUR_SHIFT_X;
  for (let i = 0; i < postZs.length; i += 1) {
    const pz = postZs[i];
    const post = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.032, 0.038, 0.68, 8)),
      galvanizedSteelMat
    );
    post.position.set(barrierX, 0.34, pz);
    propsGroup.add(post);

    if (i < postZs.length - 1) {
      const nextZ = postZs[i + 1];
      const ropeCurve = new THREE.QuadraticBezierCurve3(
        new THREE.Vector3(barrierX, 0.56, pz),
        new THREE.Vector3(barrierX, 0.42, (pz + nextZ) * 0.5),
        new THREE.Vector3(barrierX, 0.56, nextZ)
      );
      propsGroup.add(
        new THREE.Mesh(
          trackGeo(new THREE.TubeGeometry(ropeCurve, 8, 0.015, 5, false)),
          ropeMat
        )
      );
    }
  }

  group.add(propsGroup);

  const dispose = () => {
    geometries.forEach((g) => g.dispose());
    materials.forEach((m) => m.dispose());
    textures.forEach((t) => t.dispose());
  };

  return { group, dispose };
}
