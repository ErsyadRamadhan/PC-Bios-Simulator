import * as THREE from 'three';

const HITS_RADIO_BILLBOARD_URL = '/textures/unikom/poster_hits_unikom_radio.jpg';

export interface HitsUnikomRadioBuildOptions {
  groundY: number;
}

export interface HitsUnikomRadioHandle {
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

function createExposedBrickTexture(
  trackTex: (t: THREE.CanvasTexture) => THREE.CanvasTexture
): THREE.CanvasTexture | null {
  const created = makeCanvas(512, 256);
  if (!created) return null;
  const { canvas, ctx } = created;

  // Sandy pale cement mortar base
  ctx.fillStyle = '#c8c0b4';
  ctx.fillRect(0, 0, 512, 256);

  const brickColors = ['#7c4a38', '#8d5642', '#6b4032', '#9c6650', '#5e3b2e'];
  const rows = 8;
  const cols = 6;
  const rowH = 256 / rows;
  const colW = 512 / cols;

  for (let r = 0; r < rows; r++) {
    const xOffset = (r % 2) * (colW * 0.5);
    for (let c = -1; c <= cols; c++) {
      const bx = c * colW + xOffset + 3;
      const by = r * rowH + 3;
      const bw = colW - 6;
      const bh = rowH - 6;

      ctx.fillStyle = brickColors[(r * 5 + c + 7) % brickColors.length];
      ctx.fillRect(bx, by, bw, bh);

      // Subtle weathered Bandung moss/soot shading
      ctx.fillStyle = (r + c) % 3 === 0 ? 'rgba(30, 41, 59, 0.14)' : 'rgba(255, 255, 255, 0.06)';
      ctx.fillRect(bx, by, bw, bh * 0.4);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 1);
  return trackTex(tex);
}

function createCorrugatedAsbestosTexture(
  trackTex: (t: THREE.CanvasTexture) => THREE.CanvasTexture
): THREE.CanvasTexture | null {
  const created = makeCanvas(512, 256);
  if (!created) return null;
  const { canvas, ctx } = created;

  ctx.fillStyle = '#9ca3af';
  ctx.fillRect(0, 0, 512, 256);

  // Corrugated vertical ribs (`asbes gelombang`)
  for (let x = 0; x < 512; x += 12) {
    ctx.fillStyle = '#737a84';
    ctx.fillRect(x, 0, 5, 256);
    ctx.fillStyle = '#bcc2ca';
    ctx.fillRect(x + 5, 0, 4, 256);
  }

  // Horizontal lap seams & light tropical rain-stain variation
  ctx.fillStyle = 'rgba(51, 65, 85, 0.16)';
  ctx.fillRect(0, 124, 512, 8);
  for (let i = 0; i < 180; i++) {
    const sx = (i * 197) % 512;
    const sy = (i * 131) % 256;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(63, 72, 60, 0.12)' : 'rgba(226, 232, 240, 0.08)';
    ctx.fillRect(sx, sy, 6, 18);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 2);
  return trackTex(tex);
}

function createConcreteApronTexture(
  trackTex: (t: THREE.CanvasTexture) => THREE.CanvasTexture
): THREE.CanvasTexture | null {
  const created = makeCanvas(512, 512);
  if (!created) return null;
  const { canvas, ctx } = created;

  ctx.fillStyle = '#bdb8ab';
  ctx.fillRect(0, 0, 512, 512);

  // Concrete aggregate speckle & tropical leaf-shadow weathering
  for (let i = 0; i < 650; i++) {
    const px = (i * 179) % 512;
    const py = (i * 271) % 512;
    ctx.fillStyle = i % 3 === 0 ? 'rgba(71, 85, 105, 0.12)' : 'rgba(255, 255, 255, 0.09)';
    ctx.fillRect(px, py, 2 + (i % 4), 2 + (i % 3));
  }

  // Slab expansion joints
  ctx.strokeStyle = 'rgba(71, 85, 105, 0.28)';
  ctx.lineWidth = 3;
  for (const pos of [128, 256, 384]) {
    ctx.beginPath();
    ctx.moveTo(pos, 0);
    ctx.lineTo(pos, 512);
    ctx.moveTo(0, pos);
    ctx.lineTo(512, pos);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  return trackTex(tex);
}

function createHitsRadioBillboardFallbackTexture(
  trackTex: (t: THREE.CanvasTexture) => THREE.CanvasTexture
): THREE.CanvasTexture | null {
  const created = makeCanvas(1024, 624);
  if (!created) return null;
  const { canvas, ctx } = created;

  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, 0, 1024, 624);

  // Pop-art grid panels mimicking the real Hits Unikom Radio 103.9 FM billboard
  const panels = [
    { x: 14, y: 14, w: 300, h: 185, bg: '#fbbf24', label: 'NIDDY AMBAR' },
    { x: 324, y: 14, w: 330, h: 185, bg: '#f472b6', label: 'CALYSTA AYU' },
    { x: 664, y: 14, w: 346, h: 185, bg: '#e2e8f0', label: 'GITA ANDRIANI' },
    { x: 14, y: 209, w: 300, h: 196, bg: '#84cc16', label: 'GALIH GIE' },
    { x: 324, y: 209, w: 330, h: 196, bg: '#f8fafc', label: 'HITS UNIKOM' },
    { x: 664, y: 209, w: 346, h: 196, bg: '#dc2626', label: 'ALE AULIA' },
    { x: 14, y: 415, w: 230, h: 170, bg: '#fde68a', label: 'SAFIRA PUTRI' },
    { x: 254, y: 415, w: 480, h: 170, bg: '#bef264', label: 'AYU & MIKE' },
    { x: 744, y: 415, w: 266, h: 170, bg: '#fca5a5', label: 'G PARERA' },
  ];

  for (const p of panels) {
    ctx.fillStyle = p.bg;
    ctx.fillRect(p.x, p.y, p.w, p.h);
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 5;
    ctx.strokeRect(p.x, p.y, p.w, p.h);
  }

  // Central bold "Hits Unikom RADIO 103.9 FM" badge
  ctx.fillStyle = '#ef4444';
  ctx.beginPath();
  ctx.ellipse(489, 307, 148, 76, -0.05, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 6;
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 42px "Segoe UI", Arial, sans-serif';
  ctx.fillText('Hits Unikom', 489, 286);

  ctx.fillStyle = '#0f172a';
  ctx.fillRect(388, 326, 202, 34);
  ctx.fillStyle = '#facc15';
  ctx.font = 'bold 22px "Segoe UI", Arial, sans-serif';
  ctx.fillText('RADIO 103.9 FM', 489, 344);

  // Bottom dark social ticker bar
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, 590, 1024, 34);
  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 17px "Segoe UI", Arial, sans-serif';
  ctx.fillText('@HITSUNIKOMRADIO   •   WWW.HITSUNIKOMRADIO.COM', 512, 608);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return trackTex(tex);
}

/**
 * Builds the photo-matched **Hits Unikom Radio 103.9 FM** streetfront annex,
 * shaded blue veranda, exposed brick parapet wall, and concrete parking apron
 * located immediately South of Unikommart (`z = +14.0 .. +22.8`, `x = -29.8 .. -20.35`).
 */
export function buildHitsUnikomRadioBuilding(
  options: HitsUnikomRadioBuildOptions
): HitsUnikomRadioHandle {
  const { groundY } = options;
  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];
  const textures: THREE.Texture[] = [];
  let disposed = false;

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
  group.name = 'HitsUnikomRadioBuilding';
  group.position.set(0, groundY, 0);

  // Calibrated materials matching Street View photos
  const creamWallMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xe6e1d5, roughness: 0.85, metalness: 0.03 })
  );
  const brightWhiteMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.72, metalness: 0.05 })
  );
  const royalBlueMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.42, metalness: 0.34 })
  );
  const darkWoodMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x3b2618, roughness: 0.76, metalness: 0.05 })
  );
  const darkSteelMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.5, metalness: 0.65 })
  );
  const studioGlassMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x162430, roughness: 0.14, metalness: 0.72 })
  );
  const porchFloorMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x9ca3af, roughness: 0.84 })
  );
  const doormatGreenMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.92 })
  );
  const curbStoneMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x878379, roughness: 0.92 })
  );
  const foliageMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x2f5f24, roughness: 0.88 })
  );
  const coneOrangeMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.45 })
  );

  const brickTex = createExposedBrickTexture(trackTex);
  const brickWallMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: brickTex ? 0xffffff : 0x7c4a38,
      map: brickTex ?? undefined,
      roughness: 0.9,
    })
  );

  const asbestosTex = createCorrugatedAsbestosTexture(trackTex);
  const asbestosRoofMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: asbestosTex ? 0xffffff : 0x9ca3af,
      map: asbestosTex ?? undefined,
      roughness: 0.84,
      metalness: 0.08,
    })
  );

  const apronTex = createConcreteApronTexture(trackTex);
  const concreteApronMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: apronTex ? 0xffffff : 0xbdb8ab,
      map: apronTex ?? undefined,
      roughness: 0.88,
    })
  );

  const billboardFallbackTex = createHitsRadioBillboardFallbackTexture(trackTex);
  const billboardMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: billboardFallbackTex ?? undefined,
      roughness: 0.36,
      metalness: 0.08,
    })
  );

  // Load real Street View billboard photo outside jsdom test runs
  const canLoadExternalBillboard =
    typeof window !== 'undefined' &&
    typeof navigator !== 'undefined' &&
    !/jsdom/i.test(navigator.userAgent || '');
  if (canLoadExternalBillboard) {
    const loader = new THREE.TextureLoader();
    loader.load(
      HITS_RADIO_BILLBOARD_URL,
      (loadedTex) => {
        if (disposed) {
          loadedTex.dispose();
          return;
        }
        loadedTex.wrapS = THREE.ClampToEdgeWrapping;
        loadedTex.wrapT = THREE.ClampToEdgeWrapping;
        loadedTex.colorSpace = THREE.SRGBColorSpace;
        loadedTex.anisotropy = 8;
        loadedTex.needsUpdate = true;
        textures.push(loadedTex);
        billboardMat.map = loadedTex;
        billboardMat.needsUpdate = true;
      },
      undefined,
      () => {
        // Keep generated canvas fallback if texture fails to load
      }
    );
  }

  // =========================================================================
  // 1. WEATHERED CONCRETE PARKING APRON + SOUTH RETAINING CURB + SAFETY CONE
  //    (x = -29.80 .. -24.10, z = +14.0 .. +22.75)
  // =========================================================================
  const apronGroup = new THREE.Group();
  apronGroup.name = 'HitsRadioParkingApron';

  addBox(apronGroup, 5.7, 0.06, 8.7, -26.95, 0.03, 18.35, concreteApronMat);
  // Subtle oil-stained / concrete wheel apron strips matching street view bays
  addBox(apronGroup, 4.4, 0.015, 0.1, -26.8, 0.065, 16.5, brightWhiteMat);
  addBox(apronGroup, 4.4, 0.015, 0.1, -26.8, 0.065, 19.6, brightWhiteMat);

  // Stepped low stone & concrete retaining curb dividing parking lot from higher driveway South
  addBox(apronGroup, 2.8, 0.22, 0.24, -28.2, 0.11, 22.63, curbStoneMat, undefined, true);
  addBox(apronGroup, 2.78, 0.55, 0.26, -25.44, 0.275, 22.63, curbStoneMat, undefined, true);
  // Low border coping lip
  addBox(apronGroup, 5.58, 0.06, 0.3, -26.82, 0.56, 22.63, brightWhiteMat);

  // Orange traffic safety cone on South-West corner of apron
  const coneGroup = new THREE.Group();
  coneGroup.position.set(-28.35, 0.04, 22.15);
  addBox(coneGroup, 0.32, 0.04, 0.32, 0, 0.02, 0, darkSteelMat);
  const coneBody = new THREE.Mesh(
    trackGeo(new THREE.ConeGeometry(0.11, 0.54, 12)),
    coneOrangeMat
  );
  coneBody.position.y = 0.29;
  coneBody.castShadow = true;
  const coneStripe = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.064, 0.082, 0.11, 12)),
    brightWhiteMat
  );
  coneStripe.position.y = 0.32;
  coneGroup.add(coneBody, coneStripe);
  apronGroup.add(coneGroup);

  group.add(apronGroup);

  // =========================================================================
  // 2. ENCLOSED 1-STORY ANNEX & SHADED ROYAL-BLUE VERANDA
  //    (x = -24.15 .. -20.35, z = +14.05 .. +22.55)
  // =========================================================================
  const verandaGroup = new THREE.Group();
  verandaGroup.name = 'HitsRadioBlueVeranda';

  // Main enclosed warm-cream masonry body (x = -22.90 .. -20.35)
  addBox(verandaGroup, 2.55, 3.45, 8.5, -21.625, 1.725, 18.3, creamWallMat, undefined, true);
  // Dark floor shadow interior depth recess
  addBox(verandaGroup, 0.1, 2.6, 8.2, -22.91, 1.5, 18.3, darkSteelMat);

  // Raised shaded concrete porch floor (x = -24.10 .. -22.90, y = 0.24)
  addBox(verandaGroup, 1.24, 0.24, 8.5, -23.5, 0.12, 18.3, porchFloorMat);
  // Green outdoor doormat in front of studio entry door
  addBox(verandaGroup, 0.72, 0.03, 1.25, -23.5, 0.255, 15.85, doormatGreenMat);

  // Continuous bright Royal-Blue Steel Fascia Beam along front veranda eave (y = 2.86 .. 3.22)
  addBox(verandaGroup, 0.14, 0.36, 8.52, -24.15, 3.04, 18.3, royalBlueMat, undefined, true);
  // White underside porch soffit behind fascia
  addBox(verandaGroup, 1.28, 0.08, 8.46, -23.5, 3.16, 18.3, brightWhiteMat);

  // Three royal-blue square steel veranda columns along x = -24.12
  for (const pz of [14.2, 17.45, 22.4]) {
    addBox(verandaGroup, 0.12, 3.04, 0.12, -24.12, 1.52, pz, royalBlueMat, undefined, true);
  }

  // Recessed studio entrance door + multi-pane colonial windows on North/Left open veranda bay (z = 14.2 .. 17.4)
  addBox(verandaGroup, 0.08, 2.24, 0.98, -22.88, 1.36, 15.85, darkWoodMat);
  for (const wz of [14.85, 16.75]) {
    addBox(verandaGroup, 0.08, 1.38, 0.86, -22.89, 1.62, wz, brightWhiteMat);
    addBox(verandaGroup, 0.1, 1.18, 0.68, -22.88, 1.62, wz, studioGlassMat);
    // Colonial white window muntins
    addBox(verandaGroup, 0.11, 1.2, 0.04, -22.87, 1.62, wz, brightWhiteMat);
    addBox(verandaGroup, 0.11, 0.04, 0.7, -22.87, 1.62, wz, brightWhiteMat);
  }

  // Dark aluminum-framed studio glass windows on South/Right bay behind brick parapet (z = 18.2 .. 22.0)
  for (const swz of [18.75, 20.1, 21.45]) {
    addBox(verandaGroup, 0.08, 1.48, 1.15, -22.89, 1.72, swz, darkSteelMat);
    addBox(verandaGroup, 0.1, 1.32, 1.0, -22.88, 1.72, swz, studioGlassMat);
  }

  group.add(verandaGroup);

  // =========================================================================
  // 3. LOW EXPOSED RED-BROWN BRICK PARAPET WALL + POTTED PLANTS
  //    (x = -24.22, z = +17.55 .. +22.55, y = 0 .. 1.01)
  // =========================================================================
  const brickWallGroup = new THREE.Group();
  brickWallGroup.name = 'HitsRadioBrickWall';

  addBox(brickWallGroup, 0.24, 0.95, 5.0, -24.22, 0.475, 20.05, brickWallMat, undefined, true);
  // Clean overhanging white concrete coping ledge atop brick wall
  addBox(brickWallGroup, 0.32, 0.08, 5.1, -24.22, 0.98, 20.05, brightWhiteMat, undefined, true);

  // Small ornamental green bushes/planters tucked inside brick wall edge
  for (const [px, pz, scale] of [
    [-23.68, 18.1, 0.85],
    [-23.62, 20.6, 0.95],
    [-23.65, 21.9, 0.75],
  ] as const) {
    const bush = new THREE.Mesh(
      trackGeo(new THREE.DodecahedronGeometry(0.28, 0)),
      foliageMat
    );
    bush.position.set(px, 0.46, pz);
    bush.scale.set(scale, scale * 1.3, scale);
    brickWallGroup.add(bush);
  }

  group.add(brickWallGroup);

  // =========================================================================
  // 4. LARGE "HITS UNIKOM RADIO 103.9 FM" BILLBOARD ON ROYAL-BLUE STEEL POSTS
  //    (x = -24.39, z = +17.75 .. +22.20, y = 1.68 .. 4.40)
  // =========================================================================
  const billboardGroup = new THREE.Group();
  billboardGroup.name = 'HitsRadioBillboard';

  // Two royal-blue square steel support legs grounded at apron edge (x = -24.34)
  for (const pz of [18.65, 21.3]) {
    addBox(billboardGroup, 0.1, 4.35, 0.1, -24.34, 2.175, pz, royalBlueMat, undefined, true);
  }

  // Dark-steel billboard cabinet backing frame (width 4.49m, height 2.76m)
  addBox(billboardGroup, 0.08, 2.76, 4.49, -24.34, 3.04, 19.975, darkSteelMat, undefined, true);

  // Front billboard artwork plane facing West (-X) toward Jl. Dipati Ukur
  const billboardFace = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(4.45, 2.72)),
    billboardMat
  );
  billboardFace.rotation.y = -Math.PI / 2;
  billboardFace.position.set(-24.39, 3.04, 19.975);
  billboardGroup.add(billboardFace);

  group.add(billboardGroup);

  // =========================================================================
  // 5. LOW-PITCHED WEATHERED GREY CORRUGATED ASBESTOS ROOF
  //    (x = -24.35 .. -20.35, z = +14.0 .. +22.60)
  // =========================================================================
  const roofGroup = new THREE.Group();
  roofGroup.name = 'HitsRadioAsbestosRoof';

  const roofSlope = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(4.14, 0.08, 8.6)),
    asbestosRoofMat
  );
  roofSlope.position.set(-22.35, 3.72, 18.3);
  roofSlope.rotation.z = -0.257;
  roofSlope.castShadow = true;
  roofSlope.receiveShadow = true;
  roofGroup.add(roofSlope);

  group.add(roofGroup);

  const dispose = () => {
    disposed = true;
    geometries.forEach((g) => g.dispose());
    materials.forEach((m) => m.dispose());
    textures.forEach((t) => t.dispose());
  };

  return { group, dispose };
}
