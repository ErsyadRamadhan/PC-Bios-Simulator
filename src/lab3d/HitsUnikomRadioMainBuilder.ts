import * as THREE from 'three';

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
  const created = makeCanvas(1024, 256);
  if (!created) return null;
  const { canvas, ctx } = created;

  // Transparent background so alphaTest renders sculpted 3D rooftop channel letters
  ctx.clearRect(0, 0, 1024, 256);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';

  // Top row: bold orange-gold "HITS" + cobalt-blue "UNIKOM"
  ctx.font = '900 102px "Arial Black", "Segoe UI", sans-serif';

  // "HITS" on left
  ctx.lineWidth = 14;
  ctx.strokeStyle = '#ffffff';
  ctx.strokeText('HITS', 210, 92);
  const hitsGrad = ctx.createLinearGradient(0, 40, 0, 140);
  hitsGrad.addColorStop(0, '#fbbf24');
  hitsGrad.addColorStop(1, '#ea580c');
  ctx.fillStyle = hitsGrad;
  ctx.fillText('HITS', 210, 92);

  // "UNIKOM" on right
  ctx.strokeStyle = '#ffffff';
  ctx.strokeText('UNIKOM', 688, 92);
  const unikomGrad = ctx.createLinearGradient(0, 40, 0, 140);
  unikomGrad.addColorStop(0, '#2563eb');
  unikomGrad.addColorStop(1, '#1d4ed8');
  ctx.fillStyle = unikomGrad;
  ctx.fillText('UNIKOM', 688, 92);

  // Bottom row: crisp bold "RADIO 103.9 FM"
  ctx.font = '900 66px "Segoe UI", Arial, sans-serif';
  ctx.lineWidth = 11;
  ctx.strokeStyle = '#ffffff';
  ctx.strokeText('RADIO 103.9 FM', 512, 198);
  ctx.fillStyle = '#1d4ed8';
  ctx.fillText('RADIO 103.9 FM', 512, 198);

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

      // Curved bottom lip shadow of Bandung clay tile (`genteng`)
      ctx.fillStyle = 'rgba(20, 12, 8, 0.34)';
      ctx.fillRect(tx, ty + rowH - 5, colW, 5);
    }
  }

  // Subtle tropical weathering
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
  tex.repeat.set(3, 2);
  return trackTex(tex);
}

function createRedWhiteBuntingTexture(
  trackTex: (t: THREE.CanvasTexture) => THREE.CanvasTexture
): THREE.CanvasTexture | null {
  const created = makeCanvas(1024, 160);
  if (!created) return null;
  const { canvas, ctx } = created;

  ctx.clearRect(0, 0, 1024, 160);

  // Scalloped red-and-white (`merah putih`) bunting swags across 8 loops
  const swags = 8;
  const swW = 1024 / swags;
  for (let i = 0; i < swags; i++) {
    const x0 = i * swW;
    const cx = x0 + swW * 0.5;

    // Top red half swag
    ctx.fillStyle = '#dc2626';
    ctx.beginPath();
    ctx.moveTo(x0, 0);
    ctx.lineTo(x0 + swW, 0);
    ctx.quadraticCurveTo(cx, 120, x0, 0);
    ctx.fill();

    // Lower billowing white half swag
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.moveTo(x0 + 8, 42);
    ctx.quadraticCurveTo(cx, 152, x0 + swW - 8, 42);
    ctx.quadraticCurveTo(cx, 108, x0 + 8, 42);
    ctx.fill();
  }

  // Top binding cord
  ctx.fillStyle = '#b91c1c';
  ctx.fillRect(0, 0, 1024, 12);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.repeat.set(2, 1);
  return trackTex(tex);
}

function createCobbleCourtyardTexture(
  trackTex: (t: THREE.CanvasTexture) => THREE.CanvasTexture
): THREE.CanvasTexture | null {
  const created = makeCanvas(512, 512);
  if (!created) return null;
  const { canvas, ctx } = created;

  ctx.fillStyle = '#9e9b93';
  ctx.fillRect(0, 0, 512, 512);

  const brickW = 32;
  const brickH = 16;
  const palette = ['#a8a49c', '#949188', '#86837a', '#b0aca3'];

  for (let row = 0; row < 512 / brickH; row++) {
    const shift = (row % 2) * (brickW * 0.5);
    for (let col = -1; col <= 512 / brickW; col++) {
      ctx.fillStyle = palette[(row * 5 + col + 3) % palette.length];
      ctx.fillRect(col * brickW + shift + 1, row * brickH + 1, brickW - 2, brickH - 2);
    }
  }

  // Subtle dappled leaf shade patina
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
  tex.repeat.set(3, 5);
  return trackTex(tex);
}

function createCampusNoticeBoardTexture(
  trackTex: (t: THREE.CanvasTexture) => THREE.CanvasTexture,
  variant: 'green' | 'blue'
): THREE.CanvasTexture | null {
  const created = makeCanvas(512, 320);
  if (!created) return null;
  const { canvas, ctx } = created;

  if (variant === 'green') {
    ctx.fillStyle = '#9ca84c';
    ctx.fillRect(0, 0, 512, 320);
    ctx.strokeStyle = '#3f6212';
    ctx.lineWidth = 10;
    ctx.strokeRect(5, 5, 502, 310);

    ctx.fillStyle = '#1e293b';
    ctx.font = 'bold 26px "Segoe UI", Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('UNIVERSITAS KOMPUTER INDONESIA', 256, 62);
    ctx.fillStyle = '#14532d';
    ctx.font = 'bold 24px "Segoe UI", Arial, sans-serif';
    ctx.fillText('GEDUNG HITS UNIKOM RADIO 103.9 FM', 256, 118);
    ctx.fillStyle = '#1e293b';
    ctx.font = '18px "Segoe UI", Arial, sans-serif';
    ctx.fillText('AREA PARKIR KHUSUS TAMU & PENYIAR', 256, 178);
    ctx.fillText('JL. DIPATI UKUR BANDUNG', 256, 224);
  } else {
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(0, 0, 512, 320);
    ctx.fillStyle = '#2563eb';
    ctx.fillRect(0, 0, 512, 54);
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 8;
    ctx.strokeRect(4, 4, 504, 312);

    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.font = 'bold 24px "Segoe UI", Arial, sans-serif';
    ctx.fillText('INFORMASI STUDI & STUDIO', 256, 35);

    ctx.fillStyle = '#334155';
    ctx.fillRect(46, 86, 420, 12);
    ctx.fillRect(46, 122, 340, 12);
    ctx.fillRect(46, 158, 380, 12);
    ctx.fillStyle = '#1d4ed8';
    ctx.fillRect(46, 206, 160, 72);
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(226, 206, 240, 72);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return trackTex(tex);
}

function createSmokingAreaSignTexture(
  trackTex: (t: THREE.CanvasTexture) => THREE.CanvasTexture
): THREE.CanvasTexture | null {
  const created = makeCanvas(128, 512);
  if (!created) return null;
  const { canvas, ctx } = created;

  // Lower dark black stem & top vibrant orange "SMOKING AREA" cap matching Photo 2
  ctx.fillStyle = '#18181b';
  ctx.fillRect(0, 0, 128, 512);
  ctx.fillStyle = '#ea580c';
  ctx.fillRect(0, 0, 128, 220);

  ctx.save();
  ctx.translate(64, 118);
  ctx.rotate(-Math.PI / 2);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#18181b';
  ctx.font = 'bold 26px "Segoe UI", Arial, sans-serif';
  ctx.fillText('SMOKING AREA', 0, 0);
  ctx.restore();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return trackTex(tex);
}

/**
 * Builds the 1:1 photo-matched colonial **HITS UNIKOM RADIO 103.9 FM Main Station**
 * connecting the Hits Unikom Radio billboard annex (`z = +22.8`) straight into Kampus Dago (`z = +33.8`),
 * overlooking a weathered paving-block parking courtyard along Jl. Dipati Ukur.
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
  const studioGlassMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x111c24, roughness: 0.14, metalness: 0.74 })
  );
  const darkRidgeMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x573426, roughness: 0.82 })
  );
  const concreteCubeMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x78746c, roughness: 0.9 })
  );
  const coneOrangeMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.45 })
  );
  const bushGreenMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x2f5f24, roughness: 0.88 })
  );

  const cobbleTex = createCobbleCourtyardTexture(trackTex);
  const cobbleMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: cobbleTex ? 0xffffff : 0x9e9b93,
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

  const buntingTex = createRedWhiteBuntingTexture(trackTex);
  const buntingMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: buntingTex ?? undefined,
      alphaTest: 0.35,
      side: THREE.DoubleSide,
      roughness: 0.68,
    })
  );

  const greenBoardTex = createCampusNoticeBoardTexture(trackTex, 'green');
  const greenBoardMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: greenBoardTex ?? undefined,
      roughness: 0.5,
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

  const smokingSignTex = createSmokingAreaSignTexture(trackTex);
  const smokingSignMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: smokingSignTex ? 0xffffff : 0xea580c,
      map: smokingSignTex ?? undefined,
      roughness: 0.45,
    })
  );

  // =========================================================================
  // 1. WEATHERED PAVING-BLOCK COURTYARD + FOUNDATION SKIRT (z = +22.8 .. +33.8)
  // =========================================================================
  const courtyardGroup = new THREE.Group();
  courtyardGroup.name = 'HitsRadioMainCourtyard';

  addBox(courtyardGroup, 4.65, 0.06, 11.0, -27.475, 0.03, 28.3, cobbleMat);
  // Solid lower stone skirt beneath building footprint dropping smoothly to y = -1.30 (closes lower courtyard gap!)
  addBox(courtyardGroup, 5.4, 1.32, 8.0, -22.7, -0.66, 26.8, foundationSkirtMat);

  group.add(courtyardGroup);

  // =========================================================================
  // 2. COLONIAL STATION BODY, NORTH SIDE WING & WHITE ROUND COLUMNS VERANDA
  //    (x = -25.40 .. -20.0, z = +22.85 .. +30.80)
  // =========================================================================
  const verandaGroup = new THREE.Group();
  verandaGroup.name = 'HitsRadioMainColonialVeranda';

  // North stepped side wing connecting back to the Hits Radio billboard annex (z = 22.85 .. 25.05)
  addBox(verandaGroup, 4.18, 3.25, 2.2, -22.1, 1.625, 23.95, colonialWhiteMat, undefined, true);
  // Colonial multi-pane white glass entry door & transom at z = 23.65
  addBox(verandaGroup, 0.08, 2.25, 1.15, -24.2, 1.15, 23.65, brightWhiteMat);
  addBox(verandaGroup, 0.1, 1.95, 0.96, -24.21, 1.15, 23.65, studioGlassMat);
  for (const mz of [23.42, 23.88]) {
    addBox(verandaGroup, 0.11, 1.96, 0.04, -24.215, 1.15, mz, brightWhiteMat);
  }
  for (const my of [0.85, 1.35, 1.85]) {
    addBox(verandaGroup, 0.11, 0.04, 0.98, -24.215, my, 23.65, brightWhiteMat);
  }
  // Blue-and-white notice signboard mounted beside North door (z = 24.55)
  addBox(verandaGroup, 0.05, 0.72, 0.86, -24.22, 1.48, 24.55, blueBoardMat);

  // Main Colonial Station House Mass (x = -23.90 .. -20.0, z = 25.05 .. 30.80, y = 0 .. 3.35)
  addBox(verandaGroup, 3.88, 3.35, 5.75, -21.95, 1.675, 27.925, colonialWhiteMat, undefined, true);
  // Pale grey tiled lower wall dado
  addBox(verandaGroup, 3.92, 0.68, 5.77, -21.96, 0.34, 27.925, plinthDadoMat);

  // Raised Pale Ceramic Front Veranda Floor & Step (x = -25.40 .. -23.90, z = 25.05 .. 30.80)
  addBox(verandaGroup, 1.54, 0.22, 5.75, -24.64, 0.11, 27.925, porchFloorMat);
  addBox(verandaGroup, 0.24, 0.11, 5.55, -25.44, 0.055, 27.925, plinthDadoMat);

  // Veranda Roof Beam Soffit & Ceiling (y = 3.06 .. 3.24)
  addBox(verandaGroup, 1.66, 0.18, 5.82, -24.68, 3.15, 27.925, colonialWhiteMat, undefined, true);

  // Three Classic White Colonial Round Columns with Square Molded Bases & Capitals
  for (const cz of [25.55, 27.925, 30.3]) {
    const colBase = addBox(verandaGroup, 0.38, 0.28, 0.38, -25.24, 0.36, cz, brightWhiteMat);
    colBase.castShadow = true;
    const shaft = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.13, 0.155, 2.52, 14)),
      colonialWhiteMat
    );
    shaft.position.set(-25.24, 1.72, cz);
    shaft.castShadow = true;
    verandaGroup.add(shaft);
    addBox(verandaGroup, 0.36, 0.16, 0.36, -25.24, 3.0, cz, brightWhiteMat);
  }

  // Double dark-glass station entrance doors (z = 26.45)
  addBox(verandaGroup, 0.08, 2.28, 1.32, -23.9, 1.36, 26.45, darkMetalMat);
  addBox(verandaGroup, 0.1, 2.12, 1.18, -23.91, 1.34, 26.45, studioGlassMat);
  addBox(verandaGroup, 0.11, 2.14, 0.05, -23.92, 1.34, 26.45, darkMetalMat);

  // Iconic Wide Dark-Glass Broadcast Studio Viewing Window (z = 27.95)
  addBox(verandaGroup, 0.08, 1.62, 1.68, -23.9, 1.72, 27.95, darkMetalMat);
  addBox(verandaGroup, 0.1, 1.48, 1.54, -23.91, 1.72, 27.95, studioGlassMat);

  // Single narrow dark service door + colonial South mullioned window (z = 29.40)
  addBox(verandaGroup, 0.08, 2.18, 0.78, -23.9, 1.31, 29.4, plinthDadoMat);

  // Green & Yellow UNIKOM Campus Info Notice Board on South Corner Wall (z = 30.25, facing -X)
  addBox(verandaGroup, 0.05, 0.72, 0.96, -23.94, 1.78, 30.25, greenBoardMat);

  // Potted green ornamental bush tucked cleanly beside South veranda edge (z = 30.50)
  const southPot = new THREE.Mesh(
    trackGeo(new THREE.DodecahedronGeometry(0.32, 0)),
    bushGreenMat
  );
  southPot.position.set(-25.18, 0.42, 30.5);
  southPot.scale.set(0.95, 1.25, 0.95);
  verandaGroup.add(southPot);

  group.add(verandaGroup);

  // =========================================================================
  // 3. TERRACOTTA GENTENG ROOFS, ROOFTOP "HITS UNIKOM RADIO 103.9 FM" SIGN & MERAH-PUTIH BUNTING
  // =========================================================================
  const roofAndSignGroup = new THREE.Group();
  roofAndSignGroup.name = 'HitsRadioMainRoofAndSign';

  // North side wing pitched terracotta roof (z = 22.82 .. 25.08, x = -24.34 .. -20.02)
  const wingRoofW = addBox(
    roofAndSignGroup,
    2.45,
    0.14,
    2.26,
    -23.2,
    3.92,
    23.95,
    terracottaRoofMat,
    undefined,
    true
  );
  wingRoofW.rotation.z = 0.62;
  const wingRoofE = addBox(
    roofAndSignGroup,
    2.45,
    0.14,
    2.26,
    -21.14,
    3.92,
    23.95,
    terracottaRoofMat,
    undefined,
    true
  );
  wingRoofE.rotation.z = -0.62;
  addBox(roofAndSignGroup, 0.24, 0.2, 2.28, -22.17, 4.64, 23.95, darkRidgeMat);

  // Main Station Pitched Terracotta Roof (z = 25.00 .. 30.92, x = -25.56 .. -20.02, ridge y = 5.45)
  const mainRoofW = addBox(
    roofAndSignGroup,
    3.52,
    0.14,
    5.92,
    -24.16,
    4.32,
    27.96,
    terracottaRoofMat,
    undefined,
    true
  );
  mainRoofW.rotation.z = 0.68;
  const mainRoofE = addBox(
    roofAndSignGroup,
    3.52,
    0.14,
    5.92,
    -21.44,
    4.32,
    27.96,
    terracottaRoofMat,
    undefined,
    true
  );
  mainRoofE.rotation.z = -0.68;
  addBox(roofAndSignGroup, 0.26, 0.22, 5.94, -22.8, 5.42, 27.96, darkRidgeMat);

  // White plaster gable infill triangles sealing North & South attic ends under terracotta roof
  for (const gz of [25.08, 30.78]) {
    addBox(roofAndSignGroup, 3.6, 1.08, 0.14, -22.8, 3.85, gz, colonialWhiteMat);
    addBox(roofAndSignGroup, 1.95, 0.85, 0.14, -22.8, 4.68, gz, colonialWhiteMat);
  }

  // Prominent Rooftop "HITS UNIKOM RADIO 103.9 FM" Channel-Letter Signboard
  const signPlane = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(4.8, 1.2)),
    roofSignMat
  );
  signPlane.rotation.y = -Math.PI / 2;
  signPlane.position.set(-25.18, 4.02, 27.95);
  roofAndSignGroup.add(signPlane);
  // Slim rear steel mounting struts anchoring rooftop lettering into terracotta roof
  for (const sz of [26.2, 27.95, 29.7]) {
    addBox(roofAndSignGroup, 0.65, 0.05, 0.05, -24.85, 3.65, sz, darkMetalMat);
  }

  // Festive Indonesian Red-and-White Scalloped Bunting (`Rumbai Merah-Putih`) along Veranda Eaves
  const mainBunting = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(5.75, 0.44)),
    buntingMat
  );
  mainBunting.rotation.y = -Math.PI / 2;
  mainBunting.position.set(-25.48, 3.04, 27.925);
  roofAndSignGroup.add(mainBunting);

  const wingBunting = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(2.2, 0.4)),
    buntingMat
  );
  wingBunting.rotation.y = -Math.PI / 2;
  wingBunting.position.set(-24.28, 2.98, 23.95);
  roofAndSignGroup.add(wingBunting);

  group.add(roofAndSignGroup);

  // =========================================================================
  // 4. STREET FRONTAGE PROPS: ROPE BARRIER, SMOKING AREA SIGN, CONES & CUBES
  // =========================================================================
  const propsGroup = new THREE.Group();
  propsGroup.name = 'HitsRadioMainStreetProps';

  // Galvanized steel rope-and-post parking barrier along East sidewalk edge (x = -29.65, z = 24.0 .. 32.6)
  const postZs = [24.0, 26.15, 28.3, 30.45, 32.6];
  for (const pz of postZs) {
    const post = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.032, 0.036, 0.72, 8)),
      galvanizedSteelMat
    );
    post.position.set(-29.65, 0.36, pz);
    propsGroup.add(post);
  }
  addBox(propsGroup, 0.025, 0.025, 8.6, -29.65, 0.62, 28.3, galvanizedSteelMat);

  // Vertical Orange-and-Black "SMOKING AREA" Standing Pillar at (-29.70, 0, 28.4)
  addBox(propsGroup, 0.16, 1.38, 0.24, -29.7, 0.69, 28.4, smokingSignMat, undefined, true);

  // Two bright orange-and-white safety traffic cones on parking courtyard
  for (const [cx, cz] of [
    [-27.2, 31.8],
    [-28.4, 33.0],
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

  // Two weathered concrete seating cubes near South-West apron corner (Photo 3 bottom foreground)
  for (const cz of [31.4, 32.1]) {
    addBox(propsGroup, 0.44, 0.46, 0.44, -29.55, 0.23, cz, concreteCubeMat, undefined, true);
  }

  group.add(propsGroup);

  const dispose = () => {
    geometries.forEach((g) => g.dispose());
    materials.forEach((m) => m.dispose());
    textures.forEach((t) => t.dispose());
  };

  return { group, dispose };
}
