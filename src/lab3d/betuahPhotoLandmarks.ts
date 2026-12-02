import * as THREE from 'three';

const FOUNDATION_BOTTOM_Y = -2.65;

export interface BetuahPhotoLandmarksHandle {
  dispose: () => void;
}

export interface BetuahPhotoLandmarksOptions {
  housesGroup: THREE.Group;
  treesGroup: THREE.Group;
  sharedMats: {
    brickMat: THREE.Material;
    cementMat: THREE.Material;
    gentengMat: THREE.Material;
    asbesMat: THREE.Material;
    sengKaratMat: THREE.Material;
    darkWindowMat: THREE.Material;
    darkIronMat: THREE.Material;
    terracottaRidgeMat: THREE.Material;
    tankOrangeMat: THREE.Material;
    treeTrunkMat: THREE.Material;
    laundryMats: THREE.Material[];
  };
}

function makeCanvas(
  width: number,
  height: number
): { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D | null } {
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

function toTexture(
  canvas: HTMLCanvasElement,
  repeatX = 1,
  repeatY = 1,
  wrapS: THREE.Wrapping = THREE.RepeatWrapping,
  wrapT: THREE.Wrapping = THREE.RepeatWrapping
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = wrapS;
  tex.wrapT = wrapT;
  tex.repeat.set(repeatX, repeatY);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Adds exact photo-referenced landmarks visible from Warmindo Betuah Lantai 2's
 * North (-Z) and West (-X) open balconies (Bandung / Dipati Ukur hillside):
 * - North immediate foreground: wide silver corrugated spandek roof right below the railing
 * - North-West foreground: dual stainless-steel water tank tower + Yagi TV antenna + brown clay roof
 * - North mid-ground: white house with rooftop black toren & laundry, dark-green-trim house,
 *   Bandung neighborhood mosque with tiered terracotta pyramid roof & silver onion dome,
 *   unfinished concrete building with rooftop rebar, and NE white multi-story building
 * - West view: tall grey unpainted concrete kost wall with white vertical windows, AC units & glass blocks,
 *   wooden 2nd-floor balcony with bright orange water tank, terracotta roofs, and vibrant lime-green foliage.
 */
export function buildBetuahPhotoLandmarks({
  housesGroup,
  treesGroup,
  sharedMats,
}: BetuahPhotoLandmarksOptions): BetuahPhotoLandmarksHandle {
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
    mat: THREE.Material
  ): THREE.Mesh => {
    const mesh = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w, h, d)), mat);
    mesh.position.set(x, y, z);
    parent.add(mesh);
    return mesh;
  };

  // =========================================================================
  // 1. PROCEDURAL PHOTO-MATCHED TEXTURES
  // =========================================================================

  // 1A. Bright sunlit silver corrugated spandek roof (Photos 6 & 7 foreground!)
  const spandekC = makeCanvas(512, 256);
  let spandekTex: THREE.CanvasTexture | null = null;
  if (spandekC.ctx) {
    const ctx = spandekC.ctx;
    ctx.fillStyle = '#c8d1da';
    ctx.fillRect(0, 0, 512, 256);
    for (let x = 0; x < 512; x += 16) {
      // Bright sun-catching ridge rib
      ctx.fillStyle = '#eef4fa';
      ctx.fillRect(x, 0, 4, 256);
      // Mid slope
      ctx.fillStyle = '#cfd7e0';
      ctx.fillRect(x + 4, 0, 5, 256);
      // Deep valley shadow
      ctx.fillStyle = '#8b95a1';
      ctx.fillRect(x + 9, 0, 4, 256);
      // Soft return slope
      ctx.fillStyle = '#b6c0ca';
      ctx.fillRect(x + 13, 0, 3, 256);
    }
    // Horizontal sheet overlap seams & subtle dust blotches
    for (const sy of [85, 170]) {
      ctx.fillStyle = 'rgba(55, 65, 81, 0.28)';
      ctx.fillRect(0, sy, 512, 3);
    }
    spandekTex = trackTex(toTexture(spandekC.canvas, 6, 3));
  }

  // 1B. Grey concrete kost wall with white vertical windows & glass-block vents (Photo 1!)
  const westKostC = makeCanvas(1024, 512);
  let westKostTex: THREE.CanvasTexture | null = null;
  if (westKostC.ctx) {
    const ctx = westKostC.ctx;
    // Weathered unpainted cement plaster grey
    const grad = ctx.createLinearGradient(0, 0, 0, 512);
    grad.addColorStop(0, '#c7cdd4');
    grad.addColorStop(0.55, '#b6bdc5');
    grad.addColorStop(1, '#9ca4ae');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 1024, 512);

    // Horizontal slab joints & realistic rainwater streaks
    ctx.fillStyle = 'rgba(71, 85, 105, 0.22)';
    ctx.fillRect(0, 215, 1024, 6);
    ctx.fillRect(0, 390, 1024, 5);
    for (let s = 0; s < 42; s++) {
      const sx = (s * 97) % 1024;
      const sh = 60 + ((s * 53) % 180);
      ctx.fillStyle = 'rgba(82, 92, 104, 0.14)';
      ctx.fillRect(sx, 0, 6 + (s % 8), sh);
    }

    // Repeating pattern of narrow white-framed vertical windows + square glass-block vents
    const windowXs = [72, 232, 316, 488, 572, 744, 828, 950];
    for (const wx of windowXs) {
      // White frame border
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(wx - 22, 36, 44, 96);
      // Dark blue-grey recessed window glass
      ctx.fillStyle = '#334155';
      ctx.fillRect(wx - 15, 44, 30, 74);
      // Sky glint in upper pane
      ctx.fillStyle = 'rgba(186, 230, 253, 0.45)';
      ctx.fillRect(wx - 13, 46, 26, 26);
    }
    // Small frosted square glass-block vents between windows (exact Photo 1 detail!)
    const ventXs = [132, 178, 382, 428, 638, 684, 885];
    for (const vx of ventXs) {
      ctx.fillStyle = '#e2e8f0';
      ctx.fillRect(vx - 15, 48, 30, 26);
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 2;
      ctx.strokeRect(vx - 15, 48, 30, 26);
      ctx.beginPath();
      ctx.moveTo(vx, 48);
      ctx.lineTo(vx, 74);
      ctx.moveTo(vx - 15, 61);
      ctx.lineTo(vx + 15, 61);
      ctx.stroke();
    }
    // Lower ventilation roster slots
    for (let rx = 95; rx < 960; rx += 130) {
      ctx.fillStyle = '#cbd5e1';
      ctx.fillRect(rx, 245, 36, 16);
      ctx.fillStyle = '#475569';
      ctx.fillRect(rx + 4, 249, 28, 3);
      ctx.fillRect(rx + 4, 255, 28, 3);
    }

    westKostTex = trackTex(
      toTexture(westKostC.canvas, 1, 1, THREE.ClampToEdgeWrapping, THREE.ClampToEdgeWrapping)
    );
  }

  // Shared materials for photo landmarks (lightweight Lambert for smooth GPU performance)
  const spandekMat = trackMat(
    new THREE.MeshLambertMaterial({
      color: 0xffffff,
      map: spandekTex ?? undefined,
      side: THREE.DoubleSide,
    })
  );
  const stainlessMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xdbe4ee,
      roughness: 0.24,
      metalness: 0.82,
    })
  );
  const galvanizedSteelMat = trackMat(
    new THREE.MeshLambertMaterial({ color: 0x6b7280 })
  );
  const whitePlasterMat = trackMat(
    new THREE.MeshLambertMaterial({ color: 0xedf2f7 })
  );
  const lightBlueWhiteMat = trackMat(
    new THREE.MeshLambertMaterial({ color: 0xdbeafe })
  );
  const acWhiteMat = trackMat(
    new THREE.MeshLambertMaterial({ color: 0xf1f5f9 })
  );
  const acGrilleMat = trackMat(
    new THREE.MeshLambertMaterial({ color: 0x334155 })
  );
  const darkBrownTileMat = trackMat(
    new THREE.MeshLambertMaterial({ color: 0x5c3828, side: THREE.DoubleSide })
  );
  const redOxideRoofMat = trackMat(
    new THREE.MeshLambertMaterial({ color: 0x8f3a32, side: THREE.DoubleSide })
  );
  const warmWoodBalconyMat = trackMat(
    new THREE.MeshLambertMaterial({ color: 0x9a5b32 })
  );
  const darkGreenHouseMat = trackMat(
    new THREE.MeshLambertMaterial({ color: 0x1e4d3b })
  );
  const limeShutterMat = trackMat(
    new THREE.MeshLambertMaterial({ color: 0x4ade80 })
  );
  const blackTankMat = trackMat(
    new THREE.MeshLambertMaterial({ color: 0x1e293b })
  );
  const mosqueCreamMat = trackMat(
    new THREE.MeshLambertMaterial({ color: 0xd6c3a5 })
  );
  const mosqueRoofMat = trackMat(
    new THREE.MeshLambertMaterial({ color: 0x7c3f26, side: THREE.DoubleSide })
  );
  const westKostMat = trackMat(
    new THREE.MeshLambertMaterial({
      color: 0xffffff,
      map: westKostTex ?? undefined,
    })
  );
  const brightLimeFoliageMat = trackMat(
    new THREE.MeshLambertMaterial({ color: 0x84cc16 })
  );
  const lushGreenFoliageMat = trackMat(
    new THREE.MeshLambertMaterial({ color: 0x4d9c2a })
  );
  const deepBanyanFoliageMat = trackMat(
    new THREE.MeshLambertMaterial({ color: 0x2d5e29 })
  );

  // =========================================================================
  // 2. NORTH FOREGROUND: WIDE CORRUGATED SILVER SPANDEK ROOF (PHOTOS 6 & 7!)
  // =========================================================================
  // Sits directly outside the L2 North balcony railing (z = -18.2..-25.8), sloping gently downward!
  const northSpandekGroup = new THREE.Group();
  northSpandekGroup.name = 'BetuahNorthSpandekRoof';
  const spandekW = 13.8;
  const spandekD = 7.6;
  const spandekX = 41.2;
  const spandekZ = -22.05;
  const spandekWallTop = 2.95;
  const spandekWallH = spandekWallTop - FOUNDATION_BOTTOM_Y;
  // Grounded supporting building below the spandek roof (reaches FOUNDATION_BOTTOM_Y)
  addBox(
    northSpandekGroup,
    spandekW - 0.4,
    spandekWallH,
    spandekD - 0.5,
    spandekX,
    FOUNDATION_BOTTOM_Y + spandekWallH / 2,
    spandekZ,
    sharedMats.cementMat
  );
  // Sloped gleaming silver corrugated spandek roof sheet directly visible below railing
  const mainSpandekSheet = addBox(
    northSpandekGroup,
    spandekW,
    0.09,
    spandekD,
    spandekX,
    3.28,
    spandekZ,
    spandekMat
  );
  mainSpandekSheet.rotation.x = -0.095; // slopes gently down toward North (-Z)
  // Secondary adjacent lower spandek roof wing extending slightly North-East (Photo 5 & 7)
  const sideSpandekSheet = addBox(
    northSpandekGroup,
    6.4,
    0.08,
    4.8,
    45.4,
    2.62,
    -26.2,
    spandekMat
  );
  sideSpandekSheet.rotation.x = -0.07;
  // Coiled black cable resting near SW edge of spandek roof (cute detail from Photo 6!)
  const cableCoil = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.24, 0.025, 6, 16)),
    sharedMats.darkIronMat
  );
  cableCoil.rotation.x = Math.PI / 2;
  cableCoil.position.set(35.8, 3.65, -19.2);
  northSpandekGroup.add(cableCoil);
  housesGroup.add(northSpandekGroup);

  // =========================================================================
  // 3. NORTH-WEST FOREGROUND: DUAL STAINLESS WATER-TANK TOWER + PARAPET + BROWN ROOF (PHOTOS 2 & 6!)
  // =========================================================================
  const waterTowerGroup = new THREE.Group();
  waterTowerGroup.name = 'BetuahWaterTankTower';
  const twX = 33.15;
  const twZ = -22.2;
  const twBaseTop = 3.55;
  const twBaseH = twBaseTop - FOUNDATION_BOTTOM_Y;
  // Grounded concrete-block terrace & parapet wall next to the spandek roof (Photo 2 & 6)
  addBox(
    waterTowerGroup,
    3.4,
    twBaseH,
    5.4,
    twX - 0.5,
    FOUNDATION_BOTTOM_Y + twBaseH / 2,
    twZ + 0.6,
    sharedMats.cementMat
  );
  // Concrete divider parapet wall running North along left edge of spandek roof
  addBox(waterTowerGroup, 0.26, 1.35, 5.6, twX + 1.18, twBaseTop + 0.55, twZ + 0.6, sharedMats.cementMat);
  // Dark brown ceramic tiled gable roof on the immediate left foreground (Photo 2 & 6!)
  const leftBrownRoof = addBox(
    waterTowerGroup,
    3.6,
    0.12,
    4.6,
    twX - 2.35,
    4.22,
    twZ + 1.4,
    darkBrownTileMat
  );
  leftBrownRoof.rotation.z = 0.42;

  // Tall angle-iron steel scaffold tower frame (from terrace y = 3.55 up to y = 6.25)
  const frameTopY = 6.18;
  const legH = frameTopY - twBaseTop;
  const halfSpan = 0.72;
  for (const sx of [-halfSpan, halfSpan]) {
    for (const sz of [-halfSpan, halfSpan]) {
      addBox(
        waterTowerGroup,
        0.085,
        legH,
        0.085,
        twX + sx,
        twBaseTop + legH / 2,
        twZ + sz,
        galvanizedSteelMat
      );
    }
  }
  for (const by of [3.75, 4.95, 6.12]) {
    addBox(waterTowerGroup, halfSpan * 2 + 0.1, 0.065, 0.065, twX, by, twZ - halfSpan, galvanizedSteelMat);
    addBox(waterTowerGroup, halfSpan * 2 + 0.1, 0.065, 0.065, twX, by, twZ + halfSpan, galvanizedSteelMat);
    addBox(waterTowerGroup, 0.065, 0.065, halfSpan * 2 + 0.1, twX - halfSpan, by, twZ, galvanizedSteelMat);
    addBox(waterTowerGroup, 0.065, 0.065, halfSpan * 2 + 0.1, twX + halfSpan, by, twZ, galvanizedSteelMat);
  }
  // Diagonal X-bracing struts
  for (const dir of [-1, 1]) {
    const brace = addBox(waterTowerGroup, 0.04, 1.85, 0.04, twX, 4.95, twZ + halfSpan, galvanizedSteelMat);
    brace.rotation.z = dir * 0.68;
  }

  // Lower gleaming stainless steel cylindrical tank (inside tower frame, Photo 2!)
  const lowerTank = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.56, 0.56, 1.48, 18)),
    stainlessMat
  );
  lowerTank.position.set(twX, 4.55, twZ);
  waterTowerGroup.add(lowerTank);

  // Upper gleaming stainless steel cylindrical tank (on top platform, Photo 2 & 6!)
  const upperTank = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.62, 0.62, 1.42, 18)),
    stainlessMat
  );
  upperTank.position.set(twX, 6.9, twZ);
  const upperCap = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(0.62, 16, 8, 0, Math.PI * 2, 0, Math.PI * 0.45)),
    stainlessMat
  );
  upperCap.scale.y = 0.35;
  upperCap.position.set(twX, 7.6, twZ);
  waterTowerGroup.add(upperTank, upperCap);

  // Iconic side-mounted aluminum Yagi TV antenna sticking out to the West of the water tower (Photo 2!)
  addBox(waterTowerGroup, 0.035, 2.35, 0.035, twX - 0.92, 6.45, twZ + 0.4, galvanizedSteelMat);
  addBox(waterTowerGroup, 1.65, 0.03, 0.03, twX - 1.55, 6.72, twZ + 0.4, galvanizedSteelMat);
  for (let i = 0; i < 6; i++) {
    const elLen = 0.72 - i * 0.07;
    addBox(
      waterTowerGroup,
      0.025,
      0.025,
      elLen,
      twX - 1.05 - i * 0.22,
      6.72,
      twZ + 0.4,
      galvanizedSteelMat
    );
  }
  housesGroup.add(waterTowerGroup);

  // =========================================================================
  // 4. NORTH MID-GROUND BANDUNG VALLEY LANDMARKS (PHOTOS 2, 3, 4, 5, 7!)
  // =========================================================================

  // 4A. White/Light-Blue Concrete House + Ribbed Roof + Rooftop Black Tank + Laundry (Photo 2 & 3!)
  const whiteHouse = new THREE.Group();
  whiteHouse.name = 'BetuahNorthWhiteHouseLaundry';
  const whX = 36.4;
  const whZ = -30.5;
  const whTop = 4.6;
  const whH = whTop - FOUNDATION_BOTTOM_Y;
  addBox(whiteHouse, 6.4, whH, 4.8, whX, FOUNDATION_BOTTOM_Y + whH / 2, whZ, lightBlueWhiteMat);
  // Ribbed silver roof behind white front parapet
  const whRoof = addBox(whiteHouse, 6.0, 0.12, 4.4, whX, whTop + 0.65, whZ - 0.2, spandekMat);
  whRoof.rotation.x = 0.28;
  addBox(whiteHouse, 6.5, 0.48, 0.22, whX, whTop + 0.24, whZ + 2.3, lightBlueWhiteMat);
  // Concrete roof deck in front with black toren & hanging laundry (exact Photo 2 & 3!)
  const deckH = 3.55 - FOUNDATION_BOTTOM_Y;
  addBox(whiteHouse, 5.2, deckH, 2.8, whX - 0.3, FOUNDATION_BOTTOM_Y + deckH / 2, whZ + 3.4, sharedMats.cementMat);
  const blackToren = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.38, 0.4, 0.92, 12)),
    blackTankMat
  );
  blackToren.position.set(whX + 1.45, 4.02, whZ + 3.4);
  whiteHouse.add(blackToren);
  // Hanging white sheet & colorful laundry on rooftop line
  addBox(whiteHouse, 0.95, 0.82, 0.05, whX - 0.6, 4.15, whZ + 3.6, whitePlasterMat);
  for (let c = 0; c < 4; c++) {
    addBox(
      whiteHouse,
      0.26,
      0.52,
      0.04,
      whX + 0.12 + c * 0.24,
      4.18,
      whZ + 3.62,
      sharedMats.laundryMats[c % sharedMats.laundryMats.length]
    );
  }
  housesGroup.add(whiteHouse);

  // 4B. 2-Story Dark-Green-Trim House with Rusted Zinc Roof & Lime Window Shutter (Photos 2, 3, 4, 5!)
  const greenHouse = new THREE.Group();
  greenHouse.name = 'BetuahNorthGreenTrimHouse';
  const ghX = 42.6;
  const ghZ = -29.8;
  const ghTop = 4.65;
  const ghH = ghTop - FOUNDATION_BOTTOM_Y;
  addBox(greenHouse, 4.2, ghH, 4.4, ghX, FOUNDATION_BOTTOM_Y + ghH / 2, ghZ, darkGreenHouseMat);
  // Exposed brick left flank wall + lime-green window shutter on lower story
  addBox(greenHouse, 0.28, ghH, 4.42, ghX - 2.15, FOUNDATION_BOTTOM_Y + ghH / 2, ghZ, sharedMats.brickMat);
  addBox(greenHouse, 0.9, 1.1, 0.08, ghX - 0.72, 2.55, ghZ + 2.22, limeShutterMat);
  addBox(greenHouse, 1.15, 1.1, 0.08, ghX + 0.78, 2.55, ghZ + 2.22, whitePlasterMat);
  // Rusty corrugated shed roof
  const ghRoof = addBox(greenHouse, 4.5, 0.1, 4.7, ghX, ghTop + 0.22, ghZ, sharedMats.sengKaratMat);
  ghRoof.rotation.x = 0.14;
  housesGroup.add(greenHouse);

  // 4C. Bandung Neighborhood Mosque / Mushola with Tiered Pyramid Roof & Gleaming Silver Onion Dome (Photos 3, 4, 5, 7!)
  const mosque = new THREE.Group();
  mosque.name = 'BetuahNorthNeighborhoodMosque';
  const mqX = 47.4;
  const mqZ = -31.8;
  const mqWallTop = 3.85;
  const mqH = mqWallTop - FOUNDATION_BOTTOM_Y;
  addBox(mosque, 6.2, mqH, 6.0, mqX, FOUNDATION_BOTTOM_Y + mqH / 2, mqZ, mosqueCreamMat);
  // Decorative cream/white corner minaret pillars with tiny stainless finials
  for (const [ox, oz] of [
    [-2.85, 2.75],
    [2.85, 2.75],
  ] as const) {
    addBox(mosque, 0.72, 1.35, 0.72, mqX + ox, mqWallTop + 0.65, mqZ + oz, whitePlasterMat);
    const miniDome = new THREE.Mesh(
      trackGeo(new THREE.ConeGeometry(0.3, 0.55, 10)),
      stainlessMat
    );
    miniDome.position.set(mqX + ox, mqWallTop + 1.58, mqZ + oz);
    mosque.add(miniDome);
  }
  // Tiered brown terracotta pyramid roof (Atap Tajug)
  const lowerPyramid = new THREE.Mesh(
    trackGeo(new THREE.ConeGeometry(4.5, 1.45, 4)),
    mosqueRoofMat
  );
  lowerPyramid.rotation.y = Math.PI / 4;
  lowerPyramid.position.set(mqX, mqWallTop + 0.72, mqZ);
  const upperPyramid = new THREE.Mesh(
    trackGeo(new THREE.ConeGeometry(2.35, 0.95, 4)),
    mosqueRoofMat
  );
  upperPyramid.rotation.y = Math.PI / 4;
  upperPyramid.position.set(mqX, mqWallTop + 1.72, mqZ);
  // Iconic gleaming silver stainless onion dome finial (Kubah Perak)
  const mainDomeBulb = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(0.54, 14, 10)),
    stainlessMat
  );
  mainDomeBulb.scale.y = 1.15;
  mainDomeBulb.position.set(mqX, mqWallTop + 2.38, mqZ);
  const mainDomeSpire = new THREE.Mesh(
    trackGeo(new THREE.ConeGeometry(0.24, 0.95, 10)),
    stainlessMat
  );
  mainDomeSpire.position.set(mqX, mqWallTop + 3.02, mqZ);
  mosque.add(lowerPyramid, upperPyramid, mainDomeBulb, mainDomeSpire);
  housesGroup.add(mosque);

  // 4D. Unfinished 3-Story Concrete Frame Building with Rooftop Rebar Columns (Photos 4 & 5 skyline!)
  const unfinished = new THREE.Group();
  unfinished.name = 'BetuahNorthUnfinishedConcrete';
  const ufX = 52.8;
  const ufZ = -42.5;
  const ufTop = 8.4;
  const ufH = ufTop - FOUNDATION_BOTTOM_Y;
  addBox(unfinished, 6.2, ufH, 5.4, ufX, FOUNDATION_BOTTOM_Y + ufH / 2, ufZ, sharedMats.cementMat);
  for (let col = -2.6; col <= 2.61; col += 1.72) {
    addBox(unfinished, 0.34, 1.55, 0.34, ufX + col, ufTop + 0.75, ufZ + 2.4, sharedMats.cementMat);
    addBox(unfinished, 0.34, 1.55, 0.34, ufX + col, ufTop + 0.75, ufZ - 2.4, sharedMats.cementMat);
    addBox(unfinished, 0.05, 0.65, 0.05, ufX + col, ufTop + 1.82, ufZ + 2.4, sharedMats.darkIronMat);
  }
  housesGroup.add(unfinished);

  // 4E. North-East White Multi-Story Building with Dark Horizontal Windows (Photo 7 far right!)
  const neWhiteBldg = new THREE.Group();
  neWhiteBldg.name = 'BetuahNorthEastWhiteBuilding';
  const neX = 53.5;
  const neZ = -21.2;
  const neTop = 8.9;
  const neH = neTop - FOUNDATION_BOTTOM_Y;
  addBox(neWhiteBldg, 6.2, neH, 6.8, neX, FOUNDATION_BOTTOM_Y + neH / 2, neZ, whitePlasterMat);
  for (let fy = 3.2; fy <= 8.0; fy += 1.6) {
    addBox(neWhiteBldg, 0.12, 0.78, 5.4, neX - 3.12, fy, neZ, sharedMats.darkWindowMat);
    addBox(neWhiteBldg, 5.2, 0.78, 0.12, neX, fy, neZ + 3.42, sharedMats.darkWindowMat);
  }
  housesGroup.add(neWhiteBldg);

  // =========================================================================
  // 5. WEST BALCONY VIEW LANDMARKS (PHOTO 1!)
  // =========================================================================

  // 5A. Tall Grey Unpainted Concrete Kost Building Wall with Uniform White Windows & AC Units (Photo 1!)
  const westKost = new THREE.Group();
  westKost.name = 'BetuahWestKostWallBuilding';
  const wkX = 21.8;
  const wkZ = -11.6;
  const wkW = 6.2;
  const wkD = 20.6; // spans the entire West balcony sightline!
  const wkTop = 9.4;
  const wkH = wkTop - FOUNDATION_BOTTOM_Y;
  addBox(westKost, wkW, wkH, wkD, wkX, FOUNDATION_BOTTOM_Y + wkH / 2, wkZ, sharedMats.cementMat);

  // East-facing textured facade (+X facing Betuah West balcony!)
  const kostFacade = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(wkD - 0.1, wkTop - 1.2)),
    westKostMat
  );
  kostFacade.rotation.y = Math.PI / 2;
  kostFacade.position.set(wkX + wkW / 2 + 0.02, (wkTop + 1.2) / 2, wkZ);
  westKost.add(kostFacade);

  // Protruding 3D white outdoor AC condenser units mounted directly below every window (exact Photo 1!)
  const acWindowZs = [-18.9, -15.7, -14.0, -10.5, -8.8, -5.4, -3.7, -1.6];
  for (const az of acWindowZs) {
    // White AC outdoor casing
    addBox(westKost, 0.34, 0.56, 0.76, wkX + wkW / 2 + 0.18, 6.98, az, acWhiteMat);
    // Dark circular fan grille on front of AC unit
    const grille = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.19, 0.19, 0.04, 12)),
      acGrilleMat
    );
    grille.rotation.z = Math.PI / 2;
    grille.position.set(wkX + wkW / 2 + 0.35, 6.98, az - 0.12);
    westKost.add(grille);
  }
  housesGroup.add(westKost);

  // 5B. Wooden 2nd-Floor Balcony Deck with Bright Orange Water Tank (Toren Oranye — Photo 1 center-left!)
  const orangeTankHouse = new THREE.Group();
  orangeTankHouse.name = 'BetuahWestOrangeTankBalcony';
  const otX = 28.4;
  const otZ = -9.8;
  const otBaseTop = 3.85;
  const otH = otBaseTop - FOUNDATION_BOTTOM_Y;
  addBox(orangeTankHouse, 3.6, otH, 3.8, otX, FOUNDATION_BOTTOM_Y + otH / 2, otZ, sharedMats.brickMat);
  // Wooden balcony railing & posts facing East toward Betuah
  addBox(orangeTankHouse, 1.4, 0.14, 3.5, otX + 1.6, otBaseTop, otZ, warmWoodBalconyMat);
  addBox(orangeTankHouse, 0.1, 0.08, 3.5, otX + 2.25, otBaseTop + 0.92, otZ, warmWoodBalconyMat);
  for (const pz of [-1.65, 0, 1.65]) {
    addBox(orangeTankHouse, 0.12, 2.05, 0.12, otX + 2.25, otBaseTop + 1.02, otZ + pz, warmWoodBalconyMat);
  }
  // Slanted wooden roof over balcony
  const otRoof = addBox(orangeTankHouse, 2.2, 0.08, 3.7, otX + 1.55, otBaseTop + 2.15, otZ, redOxideRoofMat);
  otRoof.rotation.z = -0.18;
  // Bright orange polyethylene water tank sitting clearly on the wooden balcony (Photo 1!)
  const orangeTank = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.56, 0.6, 1.28, 16)),
    sharedMats.tankOrangeMat
  );
  orangeTank.position.set(otX + 1.45, otBaseTop + 0.72, otZ - 0.35);
  orangeTankHouse.add(orangeTank);

  // Foreground red-oxide shed roof & bright orange terracotta roof framing the left of Photo 1
  const fgLeftRoof = addBox(orangeTankHouse, 4.4, 0.1, 5.2, 30.8, 3.55, -6.2, redOxideRoofMat);
  fgLeftRoof.rotation.z = -0.22;
  const fgRightBrownRoof = addBox(orangeTankHouse, 4.2, 0.1, 4.6, 30.8, 3.65, -16.8, darkBrownTileMat);
  fgRightBrownRoof.rotation.z = -0.34;
  housesGroup.add(orangeTankHouse);

  // =========================================================================
  // 6. FOREGROUND BRIGHT LIME-GREEN FOLIAGE (PHOTO 1) & GIANT BANYAN TREE (PHOTOS 2-4)
  // =========================================================================
  const photoFoliageGroup = new THREE.Group();
  photoFoliageGroup.name = 'BetuahPhotoMatchedFoliage';
  const blobGeo = trackGeo(new THREE.SphereGeometry(1.0, 10, 8));

  // Bright lime-green sunlit shrub crown rising right outside West balcony center-bottom (Photo 1!)
  const limeBlobs: Array<[number, number, number, number]> = [
    [31.8, 3.45, -10.8, 1.25],
    [31.5, 3.75, -11.8, 1.15],
    [32.1, 3.35, -9.8, 0.95],
    [31.6, 4.55, -8.5, 1.05], // feathery kelor/lamtoro tree crown left of balcony
    [31.9, 5.45, -8.2, 0.92],
  ];
  limeBlobs.forEach(([bx, by, bz, r], idx) => {
    const m = new THREE.Mesh(blobGeo, idx < 3 ? brightLimeFoliageMat : lushGreenFoliageMat);
    m.scale.set(r * 1.15, r * 0.9, r * 1.1);
    m.position.set(bx, by, bz);
    photoFoliageGroup.add(m);
  });

  // Giant dense dark-green Banyan / Rain Tree towering directly behind the NW Water Tower (Photos 2, 3, 4!)
  const banyanX = 34.4;
  const banyanZ = -28.6;
  const banyanTrunkH = 8.4 - FOUNDATION_BOTTOM_Y;
  const banyanTrunk = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.42, 0.65, banyanTrunkH, 8)),
    sharedMats.treeTrunkMat
  );
  banyanTrunk.position.set(banyanX, FOUNDATION_BOTTOM_Y + banyanTrunkH / 2, banyanZ);
  photoFoliageGroup.add(banyanTrunk);

  const banyanBlobs: Array<[number, number, number, number]> = [
    [0, 8.8, 0, 3.6],
    [-2.4, 8.0, 0.8, 2.9],
    [2.5, 8.2, -0.6, 2.8],
    [-1.2, 9.8, -0.8, 2.6],
    [1.6, 9.6, 0.7, 2.5],
    [-3.4, 6.8, 1.2, 2.2],
  ];
  banyanBlobs.forEach(([ox, oy, oz, r], idx) => {
    const b = new THREE.Mesh(blobGeo, idx % 2 === 0 ? deepBanyanFoliageMat : lushGreenFoliageMat);
    b.scale.set(r * 1.15, r * 0.84, r * 1.05);
    b.position.set(banyanX + ox, oy, banyanZ + oz);
    photoFoliageGroup.add(b);
  });

  // Small bushy green shrub climbing beside the spandek roof & concrete parapet wall (Photos 2, 3, 6!)
  const wallShrub = new THREE.Mesh(blobGeo, lushGreenFoliageMat);
  wallShrub.scale.set(0.95, 1.25, 0.85);
  wallShrub.position.set(34.7, 4.1, -24.4);
  photoFoliageGroup.add(wallShrub);

  treesGroup.add(photoFoliageGroup);

  return {
    dispose: () => {
      for (const g of geometries) g.dispose();
      for (const m of materials) m.dispose();
      for (const t of textures) t.dispose();
    },
  };
}
