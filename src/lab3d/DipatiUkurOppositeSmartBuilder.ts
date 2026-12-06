import * as THREE from 'three';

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

function createCafeBilliardSignTexture(
  trackTex: (t: THREE.CanvasTexture) => THREE.CanvasTexture
): THREE.CanvasTexture | null {
  const created = makeCanvas(512, 256);
  if (!created) return null;
  const { canvas, ctx } = created;

  ctx.clearRect(0, 0, 512, 256);

  // Dark shield plate with golden emblem ring
  ctx.fillStyle = '#18181b';
  ctx.beginPath();
  ctx.roundRect(24, 20, 464, 216, 28);
  ctx.fill();
  ctx.lineWidth = 8;
  ctx.strokeStyle = '#eab308';
  ctx.stroke();

  // Crossed cue ball motif
  ctx.fillStyle = '#facc15';
  ctx.beginPath();
  ctx.arc(256, 62, 24, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#18181b';
  ctx.font = 'bold 22px Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('8', 256, 63);

  ctx.fillStyle = '#ffffff';
  ctx.font = '900 50px "Arial Black", "Segoe UI", sans-serif';
  ctx.fillText('CAFE &', 256, 124);
  ctx.fillStyle = '#fde047';
  ctx.fillText('BILLIARD', 256, 184);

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

  // Vibrant yellow badge / forklift emblem on left (Photo 3 & 4!)
  ctx.fillStyle = '#eab308';
  ctx.beginPath();
  ctx.roundRect(28, 28, 176, 196, 26);
  ctx.fill();
  ctx.strokeStyle = '#18181b';
  ctx.lineWidth = 10;
  ctx.stroke();

  // Simplified forklift/mug glyph inside left yellow badge
  ctx.fillStyle = '#18181b';
  ctx.fillRect(68, 72, 74, 86);
  ctx.fillRect(142, 92, 26, 48);
  ctx.fillStyle = '#eab308';
  ctx.fillRect(82, 86, 46, 36);

  // Giant bold dark-outlined yellow "Fórklik" lettering mounted across fence bars
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.font = '900 178px "Segoe UI", Arial, sans-serif';
  ctx.lineWidth = 18;
  ctx.strokeStyle = '#18181b';
  ctx.strokeText('Fórklik', 238, 134);
  ctx.fillStyle = '#facc15';
  ctx.fillText('Fórklik', 238, 134);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return trackTex(tex);
}

function createCurtainWallGlassTexture(
  trackTex: (t: THREE.CanvasTexture) => THREE.CanvasTexture
): THREE.CanvasTexture | null {
  const created = makeCanvas(512, 512);
  if (!created) return null;
  const { canvas, ctx } = created;

  // Deep reflective dark green-blue glass base
  const grad = ctx.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0, '#0f2027');
  grad.addColorStop(0.45, '#192d36');
  grad.addColorStop(1, '#0b161c');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  // Subtle warm interior ceiling pendant lights glowing inside L2/L3 café & billiard floor
  for (let row = 0; row < 2; row++) {
    const baseY = row * 256 + 44;
    for (let lx = 52; lx < 480; lx += 108) {
      const glow = ctx.createRadialGradient(lx, baseY, 4, lx, baseY, 42);
      glow.addColorStop(0, 'rgba(253, 224, 71, 0.34)');
      glow.addColorStop(1, 'rgba(253, 224, 71, 0)');
      ctx.fillStyle = glow;
      ctx.fillRect(lx - 42, baseY - 42, 84, 84);
    }
  }

  // Diagonal foliage/sky reflection sheen
  ctx.fillStyle = 'rgba(186, 230, 253, 0.08)';
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(290, 0);
  ctx.lineTo(90, 512);
  ctx.lineTo(0, 512);
  ctx.closePath();
  ctx.fill();

  // Crisp black aluminum curtain-wall mullions (4 cols x 4 rows)
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 10;
  for (let x = 0; x <= 512; x += 128) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 512);
    ctx.stroke();
  }
  for (let y = 0; y <= 512; y += 128) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(512, y);
    ctx.stroke();
  }
  // Heavier horizontal spandrel floor beam at center
  ctx.fillStyle = '#090d12';
  ctx.fillRect(0, 240, 512, 26);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.repeat.set(2, 1);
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
 * Builds the 1:1 photo-matched commercial block directly across Jl. Dipati Ukur
 * from **UNIKOM Smart Building** (`z = -104.2 .. -67.2`, `x = -29.75 .. -7.5`):
 * - **Bhinneka Shuttle Blue Diagonal Building + White Shuttle Van** (`DipatiUkurBlueCommercialBuilding`)
 * - **Circle K Dipati Ukur & K-Korner Street Pylon** (`DipatiUkurCircleK`)
 * - **CAFE & BILLIARD / Fórklik 3-Story Glass Pavilion on White Pilotis** (`DipatiUkurForklikGlassBuilding`)
 * - **Street-Food & Coffee Gerobaks** (`DipatiUkurSmartOppositeGerobaks`)
 */
export function buildDipatiUkurOppositeSmartBlock(
  options: OppositeSmartBlockBuildOptions
): OppositeSmartBlockHandle {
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
      roughness: 0.35,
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
      color: kornerTex ? 0xffffff : 0x14332a,
      map: kornerTex ?? undefined,
      roughness: 0.36,
    })
  );

  const cafeBilliardTex = createCafeBilliardSignTexture(trackTex);
  const cafeBilliardMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: cafeBilliardTex ?? undefined,
      alphaTest: 0.3,
      side: THREE.DoubleSide,
      roughness: 0.3,
    })
  );

  const forklikTex = createForklikSignTexture(trackTex);
  const forklikMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: forklikTex ?? undefined,
      alphaTest: 0.35,
      side: THREE.DoubleSide,
      roughness: 0.36,
    })
  );

  const curtainGlassTex = createCurtainWallGlassTexture(trackTex);
  const curtainGlassMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: curtainGlassTex ? 0xffffff : 0x192d36,
      map: curtainGlassTex ?? undefined,
      roughness: 0.16,
      metalness: 0.72,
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
  // 2. CIRCLE K DIPATI UKUR & K-KORNER STREET PYLON (z = -87.0 .. -80.2)
  // =========================================================================
  const ckGroup = new THREE.Group();
  ckGroup.name = 'DipatiUkurCircleK';

  // Concrete apron around Circle K (x = -28.8 .. -20.8, z = -87.0 .. -80.2)
  addBox(ckGroup, 8.0, 0.08, 6.8, -24.8, 0.04, -83.6, forecourtMat);
  // Sloped grey plaster ramp / retaining divider South of Circle K (z = -80.2 .. -77.6)
  addBox(ckGroup, 10.6, 1.85, 0.32, -21.8, 0.925, -80.2, concretePlasterMat, undefined, true);

  // Main Circle K Convenience Kiosk (x = -27.2 .. -21.0, z = -86.6 .. -80.6, y = 0 .. 4.4)
  addBox(ckGroup, 6.2, 4.4, 6.0, -24.1, 2.2, -83.6, brightWhiteMat, undefined, true);
  // Warm vertical teak wood-slat cladding across front West storefront (x = -27.22)
  addBox(ckGroup, 0.08, 3.65, 5.9, -27.22, 1.825, -83.6, warmTeakWoodMat);
  // North entrance glass facade facing Bhinneka driveway + lit interior window bay on West
  addBox(ckGroup, 3.4, 2.75, 0.08, -24.6, 1.5, -86.62, darkWindowMat);
  addBox(ckGroup, 0.1, 2.25, 2.4, -27.26, 1.85, -82.8, darkWindowMat);

  // Covered Outdoor Wooden Seating Terrace (x = -28.2 .. -27.0, z = -85.6 .. -81.0)
  addBox(ckGroup, 1.25, 0.24, 4.6, -27.82, 0.12, -83.3, brightWhiteMat);
  addBox(ckGroup, 0.08, 0.92, 4.5, -28.4, 0.58, -83.3, darkWoodMat);
  addBox(ckGroup, 0.55, 0.08, 4.2, -28.05, 0.96, -83.3, warmTeakWoodMat);
  // Lush green hedge planter bushes bordering terrace sidewalk edge (x = -28.7)
  for (const bz of [-85.2, -84.0, -82.8, -81.6]) {
    const bush = new THREE.Mesh(trackGeo(new THREE.DodecahedronGeometry(0.46, 0)), shrubGreenMat);
    bush.position.set(-28.72, 0.42, bz);
    bush.scale.set(0.95, 1.15, 1.15);
    ckGroup.add(bush);
  }

  // Signature Circle K Overhanging Red-Orange-White Fascia Canopy (y = 3.65 .. 4.35)
  addBox(ckGroup, 1.65, 0.72, 6.4, -27.6, 3.98, -83.6, circleKRedMat, undefined, true);
  addBox(ckGroup, 1.66, 0.1, 6.42, -27.6, 3.58, -83.6, brightWhiteMat);
  // Signage planes on both West (-X) and North (-Z) fascia
  const ckFrontSign = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(5.6, 0.7)),
    ckFasciaMat
  );
  ckFrontSign.rotation.y = -Math.PI / 2;
  ckFrontSign.position.set(-28.44, 3.98, -83.6);
  ckGroup.add(ckFrontSign);

  const ckNorthSign = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(4.2, 0.7)),
    ckFasciaMat
  );
  ckNorthSign.rotation.y = Math.PI;
  ckNorthSign.position.set(-24.6, 3.98, -86.68);
  ckGroup.add(ckNorthSign);

  // Tall Iconic Circle K "K" + "KORNER" Street Pylon (x = -27.4, z = -86.2, height = 8.4m)
  const kPole = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.11, 0.13, 8.4, 10)),
    darkSteelMat
  );
  kPole.position.set(-27.4, 4.2, -86.2);
  ckGroup.add(kPole);
  addBox(ckGroup, 0.34, 1.65, 1.65, -27.4, 7.4, -86.2, ckLogoMat, undefined, true);
  addBox(ckGroup, 0.3, 0.76, 1.56, -27.4, 6.0, -86.2, kornerMat, undefined, true);

  // Galvanized pole with Red "No Parking (P)" circular road sign near terrace
  const noParkPole = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.035, 0.04, 3.2, 8)),
    galvPoleMat
  );
  noParkPole.position.set(-29.1, 1.6, -82.2);
  const noParkDisc = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.3, 0.3, 0.04, 16)),
    circleKRedMat
  );
  noParkDisc.rotation.z = Math.PI / 2;
  noParkDisc.position.set(-29.1, 2.95, -82.2);
  ckGroup.add(noParkPole, noParkDisc);

  group.add(ckGroup);

  // =========================================================================
  // 3. CAFE & BILLIARD / FÓRKLIK 3-STORY GLASS PAVILION ON WHITE PILOTIS
  //    (z = -78.2 .. -67.4, x = -29.6 .. -8.2, height ~11.65 m)
  // =========================================================================
  const forklikGroup = new THREE.Group();
  forklikGroup.name = 'DipatiUkurForklikGlassBuilding';

  // Weathered cobblestone open driveway & stilt undercroft parking bay
  addBox(forklikGroup, 21.4, 0.08, 10.8, -18.9, 0.04, -72.8, cobbleDriveMat);

  // Ground-floor Structural White Pilotis Columns (2 rows x 4 columns, y = 0 .. 3.65m)
  for (const px of [-22.1, -17.6, -13.1, -8.6]) {
    for (const pz of [-77.3, -68.7]) {
      addBox(forklikGroup, 0.48, 3.65, 0.48, px, 1.825, pz, brightWhiteMat, undefined, true);
    }
  }
  // Recessed dark SUV silhouette parked inside open pilotis stilt garage
  addBox(forklikGroup, 4.3, 1.45, 1.85, -16.5, 0.92, -73.0, darkSteelMat, undefined, true);
  addBox(forklikGroup, 2.3, 0.65, 1.72, -16.3, 1.82, -73.0, darkWindowMat);

  // Exposed horizontal cantilever steel girder slab supporting L2 & L3 Glass Box (y = 3.60 .. 3.95)
  addBox(forklikGroup, 14.1, 0.36, 9.7, -15.4, 3.78, -73.0, darkSteelMat, undefined, true);

  // L2 & L3 Full-Height Dark Curtain-Wall Glass Box (x = -22.4 .. -8.4, z = -77.8 .. -68.2, y = 3.95 .. 11.45)
  addBox(forklikGroup, 14.0, 7.5, 9.6, -15.4, 7.7, -73.0, curtainGlassMat, undefined, true);
  // Crisp Top Steel Roof Parapet Trim Crown (y = 11.45 .. 11.65)
  addBox(forklikGroup, 14.2, 0.22, 9.8, -15.4, 11.55, -73.0, darkSteelMat, undefined, true);

  // Prominent "CAFE & BILLIARD" Black-and-Gold Marquee Sign on Pole at (-25.6, 0, -78.0)
  const billiardPole = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.08, 0.1, 4.9, 10)),
    darkSteelMat
  );
  billiardPole.position.set(-25.6, 2.45, -78.0);
  forklikGroup.add(billiardPole);
  const billiardSign = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(2.3, 1.15)),
    cafeBilliardMat
  );
  billiardSign.rotation.y = -Math.PI / 2;
  billiardSign.position.set(-25.68, 4.6, -78.0);
  forklikGroup.add(billiardSign);

  // Dark Wrought-Iron Street Fence + Retaining Wall + Giant Yellow "Fórklik" Sign (x = -27.5, z = -77.0 .. -69.8)
  addBox(forklikGroup, 0.34, 0.56, 7.2, -27.5, 0.28, -73.4, darkConcreteMat, undefined, true);
  addBox(forklikGroup, 0.06, 0.06, 7.2, -27.5, 2.35, -73.4, darkSteelMat);
  addBox(forklikGroup, 0.06, 0.06, 7.2, -27.5, 0.65, -73.4, darkSteelMat);
  for (let fz = -76.8; fz <= -70.0; fz += 0.45) {
    addBox(forklikGroup, 0.04, 1.75, 0.04, -27.5, 1.48, fz, darkSteelMat);
  }
  // Tropical palm/dracaena bushes behind iron fence
  for (const bz of [-76.0, -73.6, -71.2]) {
    const shrub = new THREE.Mesh(trackGeo(new THREE.DodecahedronGeometry(0.55, 0)), shrubGreenMat);
    shrub.position.set(-26.85, 0.85, bz);
    shrub.scale.set(0.95, 1.55, 0.95);
    forklikGroup.add(shrub);
  }
  // Large bold yellow "Fórklik" banner mounted prominently on West face of iron fence
  const forklikBanner = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(5.6, 1.45)),
    forklikMat
  );
  forklikBanner.rotation.y = -Math.PI / 2;
  forklikBanner.position.set(-27.58, 1.5, -73.4);
  forklikGroup.add(forklikBanner);

  // Student hangout terrace in front of fence with 4 grey concrete seating cubes (z = -75.0 .. -71.5)
  for (const [cx, cz] of [
    [-28.9, -74.3],
    [-28.9, -72.8],
    [-28.1, -74.0],
    [-28.1, -72.4],
  ] as const) {
    addBox(forklikGroup, 0.46, 0.46, 0.46, cx, 0.23, cz, darkConcreteMat, undefined, true);
  }

  // South Corner "NOTARIS" White Signboard on Concrete Gate Pillar (x = -27.6, z = -67.8)
  addBox(forklikGroup, 0.55, 2.35, 0.55, -27.6, 1.175, -67.8, concretePlasterMat, undefined, true);
  addBox(forklikGroup, 0.08, 0.72, 1.25, -27.6, 1.75, -68.3, brightWhiteMat);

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

  // South turquoise/white "LET'S BREW Rp 8.000" coffee trike cart beside Fórklik (x = -29.1, z = -69.3)
  addStreetCart(-29.1, -69.3, brewMat, brightWhiteMat, false);

  group.add(gerobaksGroup);

  const dispose = () => {
    geometries.forEach((g) => g.dispose());
    materials.forEach((m) => m.dispose());
    textures.forEach((t) => t.dispose());
  };

  return { group, dispose };
}
