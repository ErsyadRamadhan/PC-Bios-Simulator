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
  const forklikCarMaroonMat = trackMat(
    new THREE.MeshPhysicalMaterial({ color: 0x3b1218, roughness: 0.22, metalness: 0.45, clearcoat: 0.85 })
  );
  const forklikCarNavyMat = trackMat(
    new THREE.MeshPhysicalMaterial({ color: 0x162032, roughness: 0.22, metalness: 0.45, clearcoat: 0.85 })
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
  // 3. 1:1 PHOTO-MATCHED "Forklik" 3-STORY GLASS PAVILION ON ROUND PILOTIS
  //    (z = -78.2 .. -67.2, x = -29.6 .. -8.2, height ~11.65 m — ZERO PEOPLE!)
  // =========================================================================
  const forklikGroup = new THREE.Group();
  forklikGroup.name = 'DipatiUkurForklikGlassBuilding';

  // Weathered cobblestone driveway (left exit ramp + open undercroft garage + right entry driveway)
  addBox(forklikGroup, 21.4, 0.08, 11.0, -18.9, 0.04, -72.7, cobbleDriveMat);

  // Smooth round white concrete pilotis columns supporting cantilevered glass L2/L3 pavilion
  const pilotisGeo = trackGeo(new THREE.CylinderGeometry(0.24, 0.26, 3.65, 16));
  for (const px of [-22.1, -17.6, -13.1, -8.6]) {
    for (const pz of [-77.1, -72.8, -68.9]) {
      const col = new THREE.Mesh(pilotisGeo, brightWhiteMat);
      col.position.set(px, 1.825, pz);
      col.castShadow = true;
      col.receiveShadow = true;
      forklikGroup.add(col);
    }
  }
  // Exposed dark steel girder ceiling slab (y = 3.62..3.94) + warm undercroft parking downlights
  addBox(forklikGroup, 14.2, 0.34, 9.8, -15.4, 3.78, -73.0, darkSteelMat, undefined, true);
  for (const lx of [-21.2, -17.5, -13.8]) {
    for (const lz of [-75.4, -71.0]) {
      addBox(forklikGroup, 0.28, 0.03, 0.28, lx, 3.6, lz, forklikCeilingLightMat);
    }
  }

  // 3 Sculpted Parked Cars inside open stilt parking bay (dark maroon hatchback, dark navy SUV, white MPV on right — Photo 1!)
  const fTireGeo = trackGeo(new THREE.CylinderGeometry(0.28, 0.28, 0.2, 14));
  const addForklikCar = (cx: number, cz: number, rotY: number, bodyMat: THREE.Material, len: number) => {
    const car = new THREE.Group();
    car.position.set(cx, 0.08, cz);
    car.rotation.y = rotY;
    addBox(car, 1.72, 0.62, len, 0, 0.58, 0, bodyMat, undefined, true);
    addBox(car, 1.48, 0.56, len * 0.56, 0, 1.12, -0.15, bodyMat, undefined, true);
    addBox(car, 1.52, 0.44, len * 0.5, 0, 1.12, -0.15, darkWindowMat);
    addBox(car, 1.64, 0.14, 0.06, 0, 0.68, len * 0.5, brightWhiteMat);
    addBox(car, 1.64, 0.14, 0.06, 0, 0.68, -len * 0.5, circleKRedMat);
    for (const wx of [-0.78, 0.78]) {
      for (const wz of [-len * 0.31, len * 0.31]) {
        const t = new THREE.Mesh(fTireGeo, tireMat);
        t.rotation.z = Math.PI / 2;
        t.position.set(wx, 0.28, wz);
        car.add(t);
      }
    }
    forklikGroup.add(car);
  };
  addForklikCar(-20.4, -74.5, Math.PI / 2 + 0.06, forklikCarMaroonMat, 4.05);
  addForklikCar(-19.2, -72.4, Math.PI / 2 - 0.04, forklikCarNavyMat, 4.25);
  addForklikCar(-17.8, -69.9, Math.PI / 2 + 0.03, forklikCarWhiteMat, 4.35);

  // 2 Parked matic scooters tucked beside right garage wall
  for (const [sx, sz] of [
    [-19.8, -70.6],
    [-20.6, -70.4],
  ] as const) {
    addBox(forklikGroup, 0.42, 0.58, 1.45, sx, 0.46, sz, darkSteelMat);
    addBox(forklikGroup, 0.54, 0.06, 0.08, sx, 0.96, sz - 0.48, galvPoleMat);
  }

  // L2 & L3 TRULY TRANSLUCENT ARCHITECTURAL GLASS PAVILION (visible interior floors, columns, desks & bright fluorescent tube lights!)
  // Interior L2 & L3 floor slabs, back concrete wall, interior structural columns & seating/office tables
  addBox(forklikGroup, 13.8, 0.24, 9.4, -15.4, 3.96, -73.0, forklikInteriorWallMat);
  addBox(forklikGroup, 13.8, 0.26, 9.4, -15.4, 7.62, -73.0, forklikInteriorWallMat);
  addBox(forklikGroup, 14.0, 0.24, 9.6, -15.4, 11.42, -73.0, darkSteelMat, undefined, true);
  // Concrete rear & North structural shear walls (matching grey concrete side wing on Photo 1 & 2 left!)
  addBox(forklikGroup, 0.32, 7.5, 9.6, -8.55, 7.7, -73.0, forklikInteriorWallMat);
  addBox(forklikGroup, 13.8, 7.5, 0.32, -15.4, 7.7, -77.65, forklikPlanterMat);
  for (const ix of [-20.4, -15.4, -10.8]) {
    addBox(forklikGroup, 0.36, 7.4, 0.36, ix, 7.68, -73.0, brightWhiteMat);
  }
  // Subtle interior cafe/workspace tables inside L2 & L3
  for (const fy of [4.1, 7.76]) {
    for (const tz of [-75.2, -72.8, -70.4]) {
      addBox(forklikGroup, 1.15, 0.06, 1.35, -19.2, fy + 0.72, tz, darkWoodMat);
      addBox(forklikGroup, 0.12, 0.72, 0.12, -19.2, fy + 0.36, tz, darkSteelMat);
    }
  }
  // Iconic bright white linear fluorescent ceiling tube lights shining vividly through glass L2 & L3 (Photo 1 & 2!)
  for (const ly of [7.38, 11.16]) {
    for (const [lx, lz, rotY] of [
      [-20.6, -75.0, 0.18],
      [-20.6, -71.2, -0.18],
      [-17.2, -74.6, 0.0],
      [-17.2, -71.0, 0.0],
    ] as const) {
      const tube = addBox(forklikGroup, 2.2, 0.09, 0.26, lx, ly, lz, forklikCeilingLightMat);
      tube.rotation.y = rotY;
    }
  }

  // Translucent dark-tinted glass curtain wall wrapping West (-X) & South (+Z) facades
  addBox(forklikGroup, 0.08, 7.42, 9.5, -22.36, 7.7, -73.0, forklikGlassMat);
  addBox(forklikGroup, 13.9, 7.42, 0.08, -15.4, 7.7, -68.26, forklikGlassMat);
  // Crisp exterior dark aluminum curtain-wall horizontal spandrels & vertical mullions
  for (const my of [3.98, 5.8, 7.62, 9.52, 11.44]) {
    addBox(forklikGroup, 0.16, 0.14, 9.65, -22.4, my, -73.0, darkSteelMat);
    addBox(forklikGroup, 14.05, 0.14, 0.16, -15.4, my, -68.22, darkSteelMat);
  }
  for (let mz = -77.6; mz <= -68.3; mz += 1.55) {
    addBox(forklikGroup, 0.14, 7.5, 0.08, -22.4, 7.7, mz, darkSteelMat);
  }
  for (let mx = -22.2; mx <= -8.6; mx += 2.25) {
    addBox(forklikGroup, 0.08, 7.5, 0.14, mx, 7.7, -68.22, darkSteelMat);
  }
  // Signature slim vertical exterior steel louver fins along the South-West glass corner (Photo 1 & 2 right edge!)
  for (let fl = 0; fl < 5; fl += 1) {
    addBox(forklikGroup, 0.05, 7.6, 0.05, -22.52, 7.7, -69.5 + fl * 0.34, darkSteelMat);
  }

  // Left (North) concrete exit ramp retaining wall & short left-only black steel fence with red "OUT" sign (Photo 1 left!)
  addBox(forklikGroup, 6.2, 2.35, 0.26, -26.1, 1.175, -78.05, forklikPlanterMat, undefined, true);
  // Short dark iron fence ONLY on left/North side beside exit driveway (z = -76.5 .. -74.6, leaves yellow Forklik unobstructed!)
  addBox(forklikGroup, 0.06, 0.06, 1.95, -27.9, 2.02, -75.55, darkSteelMat);
  addBox(forklikGroup, 0.06, 0.06, 1.95, -27.9, 0.92, -75.55, darkSteelMat);
  for (let fz = -76.48; fz <= -74.6; fz += 0.22) {
    addBox(forklikGroup, 0.032, 1.12, 0.032, -27.9, 1.48, fz, darkSteelMat);
  }
  const outSign = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.42, 0.42)), outRedSignMat);
  outSign.position.set(-28.02, 1.58, -76.56);
  outSign.rotation.y = -Math.PI / 2;
  forklikGroup.add(outSign);

  // Low Smooth Grey Concrete Front Planter Wall (x = -27.9, z = -76.5 .. -69.6, h = 0.88m — Photo 1 foreground!)
  addBox(forklikGroup, 0.72, 0.86, 6.95, -27.9, 0.43, -73.02, forklikPlanterMat, undefined, true);
  addBox(forklikGroup, 0.78, 0.06, 7.02, -27.9, 0.88, -73.02, brightWhiteMat);
  addBox(forklikGroup, 0.56, 0.08, 6.75, -27.9, 0.87, -73.02, forklikSoilMat);

  // Ornamental tropical plants (spiky agave tufts & slim potted fan palm) growing cleanly inside the planter behind Forklik letters
  const agaveBladeGeo = trackGeo(new THREE.PlaneGeometry(0.11, 0.65));
  for (const pz of [-75.6, -74.1, -72.8, -71.5, -70.2]) {
    for (let b = 0; b < 6; b += 1) {
      const ang = (b / 6) * Math.PI * 2;
      const blade = new THREE.Mesh(agaveBladeGeo, b % 2 === 0 ? forklikAgaveMat : shrubGreenMat);
      blade.position.set(-27.76 + Math.cos(ang) * 0.12, 1.15, pz + Math.sin(ang) * 0.12);
      blade.rotation.y = -ang;
      blade.rotation.z = 0.42;
      forklikGroup.add(blade);
    }
  }
  // Slender ornamental center palm rising behind the Forklik emblem (Photo 1 center)
  const centerPalmTrunk = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.055, 0.08, 2.3, 8)),
    darkWoodMat
  );
  centerPalmTrunk.position.set(-26.8, 1.15, -72.9);
  forklikGroup.add(centerPalmTrunk);
  for (let f = 0; f < 6; f += 1) {
    const ang = (f / 6) * Math.PI * 2;
    const frond = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.18, 0.03, 1.15)), shrubGreenMat);
    frond.position.set(-26.8 + Math.sin(ang) * 0.48, 2.28, -72.9 + Math.cos(ang) * 0.48);
    frond.rotation.y = ang;
    frond.rotation.x = 0.35;
    forklikGroup.add(frond);
  }

  // Freestanding Bright Illuminated Yellow "Forklik" + Circular Emblem Sign rising cleanly on slim dark steel legs above planter!
  for (const lz of [-74.7, -73.4, -71.8, -70.4]) {
    addBox(forklikGroup, 0.045, 0.45, 0.045, -27.85, 1.06, lz, darkSteelMat);
  }
  const forklikSign = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(5.35, 1.35)),
    forklikMat
  );
  forklikSign.rotation.y = -Math.PI / 2;
  forklikSign.position.set(-27.94, 1.66, -72.55);
  forklikGroup.add(forklikSign);

  // Two clean grey concrete sidewalk seating cubes in front of planter (ZERO people — "TIDAK USH ADA ORANG"!)
  for (const [cx, cz] of [
    [-28.68, -73.3],
    [-28.68, -72.0],
  ] as const) {
    addBox(forklikGroup, 0.46, 0.46, 0.46, cx, 0.23, cz, darkConcreteMat, undefined, true);
  }

  // Right (South) Entry Driveway flanked by White Flat-Roofed Clinic/Notaris Corner + 2-Tier Institutional Signboard + Red Awning (Photo 1 right!)
  addBox(forklikGroup, 3.2, 3.05, 1.6, -26.0, 1.525, -67.95, brightWhiteMat, undefined, true);
  addBox(forklikGroup, 3.6, 0.28, 1.85, -26.15, 3.16, -67.95, brightWhiteMat, undefined, true);
  // Two dark poles + crisp 2-tier institutional signboard facing West
  for (const sz of [-68.45, -67.45]) {
    addBox(forklikGroup, 0.05, 3.15, 0.05, -27.85, 1.575, sz, darkSteelMat);
  }
  addBox(forklikGroup, 0.06, 1.48, 1.24, -27.88, 2.55, -67.95, darkSteelMat);
  const notarisFace = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(1.18, 1.42)),
    notarisSignMat
  );
  notarisFace.position.set(-27.92, 2.55, -67.95);
  notarisFace.rotation.y = -Math.PI / 2;
  forklikGroup.add(notarisFace);
  // Red market/parking canopy tent tucked behind the white corner wall (Photo 1 far-right detail!)
  const redCanopy = new THREE.Mesh(
    trackGeo(new THREE.ConeGeometry(1.05, 0.54, 4)),
    circleKRedMat
  );
  redCanopy.position.set(-24.8, 2.65, -68.8);
  redCanopy.rotation.y = Math.PI / 4;
  forklikGroup.add(redCanopy);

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
    geometries.forEach((g) => g.dispose());
    materials.forEach((m) => m.dispose());
    textures.forEach((t) => t.dispose());
  };

  return { group, dispose };
}
