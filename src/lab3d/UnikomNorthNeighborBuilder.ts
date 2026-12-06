import * as THREE from 'three';

export interface UnikomNorthNeighborOptions {
  groundY: number;
}

export interface UnikomNorthNeighborHandle {
  group: THREE.Group;
  dispose: () => void;
}

function makeCanvas(w: number, h: number): { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D } | null {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  return { canvas, ctx };
}

function configureTexture(canvas: HTMLCanvasElement): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

function createHaraldMainFacadeTexture(): THREE.CanvasTexture | null {
  const res = makeCanvas(512, 384);
  if (!res) return null;
  const { canvas, ctx } = res;

  // Crisp matte-white ACP panel background with subtle seam grid
  ctx.fillStyle = '#eceff3';
  ctx.fillRect(0, 0, 512, 384);
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.45)';
  ctx.lineWidth = 2;
  for (const y of [96, 192, 288]) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(512, y);
    ctx.stroke();
  }
  for (const x of [128, 256, 384]) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 384);
    ctx.stroke();
  }

  // Glowing royal-blue stylized "H" crest
  ctx.save();
  ctx.shadowColor = 'rgba(37, 99, 235, 0.72)';
  ctx.shadowBlur = 18;
  ctx.fillStyle = '#1d4ed8';
  ctx.strokeStyle = '#60a5fa';
  ctx.lineWidth = 4;
  ctx.font = '900 132px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('H', 256, 128);
  ctx.strokeText('H', 256, 128);

  // Glowing royal-blue bold serif "HARALD"
  ctx.font = '900 80px Georgia, serif';
  ctx.fillText('HARALD', 256, 238);
  ctx.strokeText('HARALD', 256, 238);
  ctx.restore();

  // Crisp dark-navy ". BARBER SHOP ." subtitle
  ctx.fillStyle = '#0f172a';
  ctx.font = '700 22px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('•  B A R B E R   S H O P  •', 256, 296);

  return configureTexture(canvas);
}

function createAnekaDimsumBannerTexture(): THREE.CanvasTexture | null {
  const res = makeCanvas(768, 256);
  if (!res) return null;
  const { canvas, ctx } = res;

  // Deep red menu board background with 3 columns
  ctx.fillStyle = '#b91c1c';
  ctx.fillRect(0, 0, 768, 256);

  // Subtle column dividers
  ctx.strokeStyle = '#facc15';
  ctx.lineWidth = 4;
  ctx.strokeRect(4, 4, 760, 248);
  ctx.beginPath();
  ctx.moveTo(256, 8);
  ctx.lineTo(256, 248);
  ctx.moveTo(512, 8);
  ctx.lineTo(512, 248);
  ctx.stroke();

  // Column 1: ANEKA DIMSUM + 6 dimsum plate thumbnails
  ctx.fillStyle = '#fde047';
  ctx.font = '900 28px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('ANEKA DIMSUM', 128, 38);
  const thumbColors = ['#fef3c7', '#fde68a', '#fed7aa', '#fca5a5', '#fef08a', '#fed7aa'];
  for (let r = 0; r < 2; r += 1) {
    for (let c = 0; c < 3; c += 1) {
      const cx = 56 + c * 72;
      const cy = 104 + r * 84;
      ctx.fillStyle = '#f8fafc';
      ctx.beginPath();
      ctx.arc(cx, cy, 28, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = thumbColors[(r * 3 + c) % thumbColors.length];
      ctx.beginPath();
      ctx.arc(cx, cy, 21, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#b45309';
      ctx.beginPath();
      ctx.arc(cx - 5, cy - 4, 6, 0, Math.PI * 2);
      ctx.arc(cx + 7, cy + 4, 6, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Column 2: NASI GORENG menu list
  ctx.fillStyle = '#fde047';
  ctx.font = '900 28px system-ui, sans-serif';
  ctx.fillText('NASI GORENG', 384, 38);
  ctx.fillStyle = '#ffffff';
  ctx.font = '700 18px system-ui, sans-serif';
  ctx.textAlign = 'left';
  const nasgorItems = [
    ['NASI GORENG BIASA', '15K'],
    ['NASI GORENG AYAM', '18K'],
    ['NASI GORENG SOSIS', '17K'],
    ['NASI GORENG SPESIAL', '22K'],
    ['NASI GORENG SEAFOOD', '24K'],
    ['NASI GORENG KAMPUNG', '18K'],
  ];
  nasgorItems.forEach(([name, price], i) => {
    const y = 78 + i * 28;
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'left';
    ctx.fillText(name, 272, y);
    ctx.fillStyle = '#fde047';
    ctx.textAlign = 'right';
    ctx.fillText(price, 498, y);
  });

  // Column 3: CEMILAN menu list
  ctx.fillStyle = '#fde047';
  ctx.font = '900 28px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('CEMILAN', 640, 38);
  const snackItems = [
    ['ROTI BAKAR', '12K'],
    ['PISANG KEJU', '13K'],
    ['KENTANG GORENG', '14K'],
    ['CIRENG RUJAK', '12K'],
    ['TAHU CRISPY', '12K'],
    ['MIE NYEMEK', '15K'],
  ];
  ctx.font = '700 18px system-ui, sans-serif';
  snackItems.forEach(([name, price], i) => {
    const y = 78 + i * 28;
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'left';
    ctx.fillText(name, 528, y);
    ctx.fillStyle = '#fde047';
    ctx.textAlign = 'right';
    ctx.fillText(price, 750, y);
  });

  return configureTexture(canvas);
}

function createPaketKenyangBannerTexture(): THREE.CanvasTexture | null {
  const res = makeCanvas(512, 192);
  if (!res) return null;
  const { canvas, ctx } = res;

  const grad = ctx.createLinearGradient(0, 0, 512, 192);
  grad.addColorStop(0, '#991b1b');
  grad.addColorStop(0.5, '#dc2626');
  grad.addColorStop(1, '#991b1b');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 192);

  ctx.strokeStyle = '#facc15';
  ctx.lineWidth = 4;
  ctx.strokeRect(4, 4, 504, 184);

  ctx.fillStyle = '#ffffff';
  ctx.font = '900 30px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('PAKET KENYANG', 256, 34);

  const dishes = [
    { x: 74, price: '20K', fill: '#f59e0b', label: 'AYAM PENYET' },
    { x: 196, price: '16K', fill: '#ef4444', label: 'NASI KATSU' },
    { x: 318, price: '18K', fill: '#d97706', label: 'MIE GORENG' },
    { x: 438, price: '15K', fill: '#eab308', label: 'NASI TELOR' },
  ];
  for (const d of dishes) {
    // White plate card
    ctx.fillStyle = '#fef3c7';
    ctx.fillRect(d.x - 48, 50, 96, 108);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(d.x, 100, 38, 0, Math.PI * 2);
    ctx.fill();
    // Rice + main dish garnish
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.arc(d.x - 10, 102, 18, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = d.fill;
    ctx.beginPath();
    ctx.arc(d.x + 12, 98, 17, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#16a34a';
    ctx.beginPath();
    ctx.arc(d.x + 2, 118, 8, 0, Math.PI * 2);
    ctx.fill();
    // Yellow price badge
    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.arc(d.x + 34, 64, 15, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#991b1b';
    ctx.font = '900 13px system-ui, sans-serif';
    ctx.fillText(d.price, d.x + 34, 68);
    // Label
    ctx.fillStyle = '#fde047';
    ctx.font = '800 12px system-ui, sans-serif';
    ctx.fillText(d.label, d.x, 176);
  }

  return configureTexture(canvas);
}

function createBebekRempahSignTexture(): THREE.CanvasTexture | null {
  const res = makeCanvas(512, 320);
  if (!res) return null;
  const { canvas, ctx } = res;

  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(0, 0, 512, 320);
  ctx.strokeStyle = '#dc2626';
  ctx.lineWidth = 8;
  ctx.strokeRect(8, 8, 496, 304);

  // Curved top title "BEBEK REMPAH KALIO"
  ctx.fillStyle = '#b91c1c';
  ctx.font = '900 38px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('BEBEK REMPAH KALIO', 256, 62);

  // Stylized twin rooster/duck silhouettes facing each other
  for (const dir of [-1, 1] as const) {
    const cx = 256 + dir * 72;
    ctx.fillStyle = '#1f2937';
    ctx.beginPath();
    ctx.ellipse(cx, 154, 38, 28, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(cx - dir * 24, 120, 16, 0, Math.PI * 2);
    ctx.fill();
    // Red comb
    ctx.fillStyle = '#dc2626';
    ctx.beginPath();
    ctx.arc(cx - dir * 24, 102, 8, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.fillStyle = '#dc2626';
  ctx.font = '900 32px Georgia, serif';
  ctx.fillText('JOHEN', 256, 228);

  // Red bottom address strip
  ctx.fillStyle = '#b91c1c';
  ctx.fillRect(12, 250, 488, 56);
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 24px system-ui, sans-serif';
  ctx.fillText('Jl. Dipatiukur No. 100 A', 256, 286);

  return configureTexture(canvas);
}

function createKurniaBabehSignTexture(): THREE.CanvasTexture | null {
  const res = makeCanvas(384, 288);
  if (!res) return null;
  const { canvas, ctx } = res;

  ctx.fillStyle = '#b91c1c';
  ctx.fillRect(0, 0, 384, 288);
  ctx.strokeStyle = '#fef3c7';
  ctx.lineWidth = 10;
  ctx.strokeRect(10, 10, 364, 268);

  ctx.fillStyle = '#ffffff';
  ctx.font = '900 42px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('WARUNG NASI', 192, 74);

  ctx.fillStyle = '#fde047';
  ctx.font = '900 40px system-ui, sans-serif';
  ctx.fillText('KURNIA BABEH', 192, 130);

  ctx.fillStyle = '#fef3c7';
  ctx.font = '700 22px Georgia, serif';
  ctx.fillText('Since 1998', 192, 178);

  // Direction arrow bar into the small alley
  ctx.fillStyle = '#7f1d1d';
  ctx.fillRect(28, 206, 328, 54);
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 28px system-ui, sans-serif';
  ctx.fillText('← 10M MASUK GANG', 192, 242);

  return configureTexture(canvas);
}

function createCuankiHeaderTexture(): THREE.CanvasTexture | null {
  const res = makeCanvas(512, 128);
  if (!res) return null;
  const { canvas, ctx } = res;

  ctx.fillStyle = '#fff7ed';
  ctx.fillRect(0, 0, 512, 128);
  ctx.strokeStyle = '#ea580c';
  ctx.lineWidth = 8;
  ctx.strokeRect(4, 4, 504, 120);

  ctx.fillStyle = '#7c2d12';
  ctx.font = '900 54px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('CUANKI CUAIN', 256, 72);

  ctx.fillStyle = '#ea580c';
  ctx.font = '800 22px system-ui, sans-serif';
  ctx.fillText('BAKSO CUANKI • SIOMAY • BATAGOR KUAH', 256, 108);

  return configureTexture(canvas);
}

function createCakueSignTexture(): THREE.CanvasTexture | null {
  const res = makeCanvas(256, 256);
  if (!res) return null;
  const { canvas, ctx } = res;

  ctx.fillStyle = 'rgba(255, 251, 235, 0.92)';
  ctx.fillRect(0, 0, 256, 256);
  ctx.strokeStyle = '#dc2626';
  ctx.lineWidth = 8;
  ctx.strokeRect(8, 8, 240, 240);

  ctx.fillStyle = '#b91c1c';
  ctx.font = '900 44px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('CAKUE', 128, 88);
  ctx.fillStyle = '#ea580c';
  ctx.font = '900 40px system-ui, sans-serif';
  ctx.fillText('CILOK', 128, 146);
  ctx.fillStyle = '#1e293b';
  ctx.font = '800 24px system-ui, sans-serif';
  ctx.fillText('HANGAT • 5K', 128, 206);

  return configureTexture(canvas);
}

export function buildUnikomNorthNeighborBlock(
  options: UnikomNorthNeighborOptions
): UnikomNorthNeighborHandle {
  const SW_Y = options.groundY;
  const group = new THREE.Group();
  group.name = 'UnikomSmartNorthNeighborBlock';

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
    mat: THREE.Material,
    castShadow = false
  ): THREE.Mesh => {
    const mesh = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w, h, d)), mat);
    mesh.position.set(x, y, z);
    mesh.castShadow = castShadow;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  };

  // Materials
  const concreteFloorMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xa8a59e, roughness: 0.92 }));
  const alleyConcreteMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x8f8d87, roughness: 0.94 }));
  const weatheredWallMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x9b9890, roughness: 0.92 }));
  const whiteStuccoMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xedece8, roughness: 0.78 }));
  const crispWhiteMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xf4f6f8, roughness: 0.62 }));
  const beigeTileWallMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xd6d1c6, roughness: 0.74 }));
  const silverAcpMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xa7aeb8, roughness: 0.36, metalness: 0.42 })
  );
  const darkMetalMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x262a30, roughness: 0.48, metalness: 0.58 })
  );
  const darkCharcoalMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x1e2228, roughness: 0.62, metalness: 0.25 })
  );
  const navyShutterMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x1e3a5f, roughness: 0.52, metalness: 0.48 })
  );
  const orangeSteelMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xea580c, roughness: 0.46, metalness: 0.36 })
  );
  const royalBluePoleMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.42, metalness: 0.45 })
  );
  const woodWarmMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x9a6434, roughness: 0.78 }));
  const woodLightMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xd4a373, roughness: 0.72 }));
  const zincRoofMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.42, metalness: 0.55 })
  );
  const glassPaneMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0x1e293b,
      roughness: 0.14,
      metalness: 0.18,
      transparent: true,
      opacity: 0.46,
    })
  );
  const mirrorMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.12, metalness: 0.85 })
  );
  const warmGlowMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfff7ed,
      emissive: 0xfef08a,
      emissiveIntensity: 1.5,
      roughness: 0.25,
    })
  );
  const interiorWarmWallMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xd6cfc2, roughness: 0.8 }));

  // Signage materials
  const haraldFacadeTex = trackTex(createHaraldMainFacadeTexture());
  const haraldFacadeMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: haraldFacadeTex ?? undefined,
      emissive: 0x1d4ed8,
      emissiveIntensity: 0.12,
      roughness: 0.42,
    })
  );
  const dimsumBannerMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: trackTex(createAnekaDimsumBannerTexture()) ?? undefined,
      roughness: 0.46,
    })
  );
  const paketKenyangMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: trackTex(createPaketKenyangBannerTexture()) ?? undefined,
      roughness: 0.48,
    })
  );
  const bebekSignMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: trackTex(createBebekRempahSignTexture()) ?? undefined,
      roughness: 0.44,
    })
  );
  const kurniaSignMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: trackTex(createKurniaBabehSignTexture()) ?? undefined,
      roughness: 0.48,
    })
  );
  const cuankiHeaderMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: trackTex(createCuankiHeaderTexture()) ?? undefined,
      roughness: 0.48,
    })
  );
  const cakueSignMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: trackTex(createCakueSignTexture()) ?? undefined,
      roughness: 0.48,
    })
  );

  // =========================================================================
  // 1. GANG KECIL BESIDE UNIKOM SMART BUILDING (z = -123.15 .. -126.10)
  // =========================================================================
  const alleyGroup = new THREE.Group();
  alleyGroup.name = 'UnikomNorthSmallAlley';
  // Continuous concrete paved alley lane going West (-X) into gang
  addBox(alleyGroup, 14.8, 0.12, 2.95, -54.6, SW_Y - 0.06, -124.62, alleyConcreteMat);
  // Subtle dark drainage gutter curbs on both edges of alley
  addBox(alleyGroup, 13.6, 0.06, 0.14, -54.5, SW_Y + 0.02, -123.28, darkCharcoalMat);
  addBox(alleyGroup, 13.6, 0.06, 0.14, -54.5, SW_Y + 0.02, -125.98, darkCharcoalMat);
  // Weathered concrete South retaining/boundary wall hugging UNIKOM's North edge
  addBox(alleyGroup, 13.6, 2.75, 0.22, -54.6, SW_Y + 1.375, -123.26, weatheredWallMat, true);
  // Alley mouth concrete gate pillar + electricity meter box
  addBox(alleyGroup, 0.36, 2.65, 0.36, -48.35, SW_Y + 1.325, -123.48, weatheredWallMat, true);
  addBox(alleyGroup, 0.24, 0.42, 0.3, -49.6, SW_Y + 1.65, -123.45, darkMetalMat);
  // Back alley wall & iron gate (~10m inside gang toward Warung Nasi Kurnia Babeh)
  addBox(alleyGroup, 0.28, 3.1, 2.95, -59.7, SW_Y + 1.55, -124.62, weatheredWallMat, true);
  addBox(alleyGroup, 0.1, 2.25, 1.5, -59.52, SW_Y + 1.125, -124.62, darkMetalMat);
  // Overhead alley utility lamp mounted along gang wall
  addBox(alleyGroup, 0.08, 0.08, 0.72, -53.2, SW_Y + 3.25, -123.62, darkMetalMat);
  addBox(alleyGroup, 0.28, 0.09, 0.28, -53.2, SW_Y + 3.18, -123.96, warmGlowMat);

  // Red/white "WARUNG NASI KURNIA BABEH (Since 1998) <- 10M" wall signboard at alley mouth
  addBox(alleyGroup, 0.08, 1.18, 1.48, -48.22, SW_Y + 1.98, -123.95, darkMetalMat);
  const kurniaFace = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(1.4, 1.1)), kurniaSignMat);
  kurniaFace.position.set(-48.17, SW_Y + 1.98, -123.95);
  kurniaFace.rotation.y = Math.PI / 2;
  alleyGroup.add(kurniaFace);
  group.add(alleyGroup);

  // =========================================================================
  // 2. CONCRETE FORECOURT APRON & 3-STORY COMMERCIAL BUILDING (z = -126.1..-134.9)
  // =========================================================================
  // Concrete parking apron in front of Eatery & Harald Barbershop (x = -49.8..-47.2)
  addBox(group, 2.6, 0.12, 8.85, -48.5, SW_Y - 0.06, -130.5, concreteFloorMat);

  // Main 3-story structural mass (x = -62.4..-49.8, z = -126.1..-134.9, h = 14.1m)
  // Set back wall slightly at x = -51.45 on Floors 2 & 3 to form authentic recessed open balconies
  addBox(group, 11.0, 14.1, 8.8, -56.9, SW_Y + 7.05, -130.5, whiteStuccoMat, true);
  // Side wing walls bounding South (-126.15) & North (-134.85) edges out to x = -49.75
  addBox(group, 1.85, 14.1, 0.28, -50.62, SW_Y + 7.05, -126.24, whiteStuccoMat, true);
  addBox(group, 1.85, 14.1, 0.28, -50.62, SW_Y + 7.05, -134.76, whiteStuccoMat, true);

  // Top silver-grey vertical-seamed ACP parapet fascia (y = 11.7..14.1m — Photos 1 & 3!)
  addBox(group, 1.92, 2.45, 8.88, -50.56, SW_Y + 12.92, -130.5, silverAcpMat, true);
  for (let sz = -134.4; sz <= -126.5; sz += 1.12) {
    addBox(group, 0.05, 2.46, 0.04, -49.59, SW_Y + 12.92, sz, darkCharcoalMat);
  }
  addBox(group, 0.18, 0.12, 8.92, -49.64, SW_Y + 11.72, -130.5, darkMetalMat);

  // 4 Vertical white concrete architectural pilasters framing the 3 facade bays
  for (const pz of [-126.28, -129.58, -132.55, -134.72]) {
    addBox(group, 0.38, 11.75, 0.34, -49.74, SW_Y + 5.88, pz, crispWhiteMat, true);
  }

  // Floors 2 & 3 Recessed Balcony Slabs, Beige Tiled Walls, Sliding Windows & Steel Railings
  for (const floorY of [4.95, 8.35]) {
    // Balcony concrete floor slab extending to front plane
    addBox(group, 1.85, 0.28, 8.6, -50.6, SW_Y + floorY, -130.5, crispWhiteMat);
    // Warm recessed soffit lights under ceiling slab
    for (const lz of [-127.9, -131.05, -133.65]) {
      addBox(group, 0.32, 0.04, 0.32, -50.45, SW_Y + floorY + 3.12, lz, warmGlowMat);
    }
    // Recessed beige-tiled gallery wall
    addBox(group, 0.12, 3.05, 8.4, -51.4, SW_Y + floorY + 1.65, -130.5, beigeTileWallMat);

    // 3 Balcony bays: sliding glass windows + concrete sunhoods
    const bayCenters = floorY > 7 ? [-127.9, -131.05, -133.65] : [-131.05, -133.65];
    for (const bz of bayCenters) {
      const bayW = bz < -132.5 ? 1.65 : 2.35;
      addBox(group, 0.08, 1.55, bayW, -51.32, SW_Y + floorY + 1.58, bz, crispWhiteMat);
      addBox(group, 0.1, 1.38, bayW - 0.16, -51.28, SW_Y + floorY + 1.58, bz, glassPaneMat);
      addBox(group, 0.38, 0.12, bayW + 0.16, -51.14, SW_Y + floorY + 2.42, bz, crispWhiteMat);
    }

    // Dark-grey vertical-bar steel balcony railings (all 3 bays on Floor 3; Center/Right on Floor 2)
    const railBays: Array<[number, number]> =
      floorY > 7
        ? [
            [-129.38, -126.48],
            [-132.35, -129.78],
            [-134.52, -132.75],
          ]
        : [
            [-132.35, -129.78],
            [-134.52, -132.75],
          ];
    for (const [zMin, zMax] of railBays) {
      const rLen = zMax - zMin;
      const rMid = (zMin + zMax) * 0.5;
      addBox(group, 0.05, 0.05, rLen, -49.74, SW_Y + floorY + 1.06, rMid, darkMetalMat);
      addBox(group, 0.04, 0.04, rLen, -49.74, SW_Y + floorY + 0.22, rMid, darkMetalMat);
      for (let rz = zMin + 0.14; rz <= zMax - 0.1; rz += 0.22) {
        addBox(group, 0.025, 0.86, 0.025, -49.74, SW_Y + floorY + 0.64, rz, darkMetalMat);
      }
    }
  }

  // =========================================================================
  // 3. LEFT BAY: 2-STORY EATERY + ORANGE STEEL STAIRCASE (z = -126.15..-129.55)
  // =========================================================================
  const eateryGroup = new THREE.Group();
  eateryGroup.name = 'UnikomNorthEateryBay';

  // Ground-floor recessed dark-navy rolling shutter door
  addBox(eateryGroup, 0.14, 2.65, 2.75, -51.25, SW_Y + 1.325, -128.05, navyShutterMat);
  for (let sy = 0.25; sy <= 2.45; sy += 0.22) {
    addBox(eateryGroup, 0.16, 0.02, 2.72, -51.22, SW_Y + sy, -128.05, darkCharcoalMat);
  }

  // Vibrant red/yellow "PAKET KENYANG" banner above ground shutter
  addBox(eateryGroup, 0.08, 0.92, 2.86, -49.7, SW_Y + 2.74, -128.05, darkMetalMat);
  const paketFace = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(2.78, 0.84)), paketKenyangMat);
  paketFace.position.set(-49.64, SW_Y + 2.74, -128.05);
  paketFace.rotation.y = Math.PI / 2;
  eateryGroup.add(paketFace);

  // 2nd-floor projecting steel mezzanine dining deck (y = 3.2..5.55m)
  addBox(eateryGroup, 2.15, 0.16, 3.35, -50.45, SW_Y + 3.24, -127.88, darkMetalMat);
  // Steel front corner columns supporting mezzanine canopy
  for (const cz of [-126.32, -129.44]) {
    addBox(eateryGroup, 0.1, 2.6, 0.1, -49.45, SW_Y + 4.5, cz, darkMetalMat);
  }
  // Mezzanine front steel railing
  addBox(eateryGroup, 0.05, 0.05, 3.12, -49.45, SW_Y + 4.22, -127.88, darkMetalMat);
  for (let rz = -129.32; rz <= -126.44; rz += 0.24) {
    addBox(eateryGroup, 0.025, 0.92, 0.025, -49.45, SW_Y + 3.74, rz, darkMetalMat);
  }
  // Warm interior mezzanine dining tables, stools & warm lamp
  for (const tz of [-127.2, -128.55]) {
    addBox(eateryGroup, 0.72, 0.05, 0.85, -50.45, SW_Y + 3.98, tz, woodWarmMat);
    addBox(eateryGroup, 0.06, 0.66, 0.06, -50.45, SW_Y + 3.64, tz, darkMetalMat);
    addBox(eateryGroup, 0.32, 0.44, 0.32, -49.95, SW_Y + 3.54, tz, woodLightMat);
  }
  addBox(eateryGroup, 0.22, 0.06, 1.8, -50.4, SW_Y + 5.45, -127.88, warmGlowMat);

  // Corrugated steel roof overhang + wide "ANEKA DIMSUM | NASI GORENG | CEMILAN" header board
  addBox(eateryGroup, 2.35, 0.1, 3.55, -50.38, SW_Y + 5.82, -127.88, darkMetalMat, true);
  addBox(eateryGroup, 0.1, 1.02, 3.36, -49.42, SW_Y + 5.26, -127.88, darkMetalMat);
  const dimsumFace = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(3.26, 0.94)), dimsumBannerMat);
  dimsumFace.position.set(-49.36, SW_Y + 5.26, -127.88);
  dimsumFace.rotation.y = Math.PI / 2;
  eateryGroup.add(dimsumFace);

  // Terracotta-orange exterior steel staircase climbing up South edge (z = -126.42) to mezzanine
  const stairSteps = 10;
  for (let i = 0; i < stairSteps; i += 1) {
    const t = i / (stairSteps - 1);
    const sx = THREE.MathUtils.lerp(-48.72, -50.42, t);
    const sy = SW_Y + 0.2 + t * 2.96;
    addBox(eateryGroup, 0.26, 0.06, 0.72, sx, sy, -126.52, orangeSteelMat, true);
  }
  // Sloped orange steel stair stringers & balustrade frame
  const stairDx = -50.42 - -48.72;
  const stairDy = 2.96;
  const stairLen = Math.hypot(stairDx, stairDy);
  const stairAngle = Math.atan2(stairDy, -stairDx);
  for (const sz of [-126.18, -126.86]) {
    const stringer = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(stairLen + 0.2, 0.14, 0.06)), orangeSteelMat);
    stringer.position.set(-49.57, SW_Y + 1.68, sz);
    stringer.rotation.z = -stairAngle;
    eateryGroup.add(stringer);
    const rail = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(stairLen + 0.2, 0.05, 0.05)), orangeSteelMat);
    rail.position.set(-49.57, SW_Y + 2.55, sz);
    rail.rotation.z = -stairAngle;
    eateryGroup.add(rail);
  }
  // Vertical orange stair posts on outer South edge
  for (let i = 0; i < 5; i += 1) {
    const t = i / 4;
    const px = THREE.MathUtils.lerp(-48.78, -50.35, t);
    const py = SW_Y + 0.65 + t * 2.92;
    addBox(eateryGroup, 0.045, 0.9, 0.045, px, py, -126.18, orangeSteelMat);
  }
  group.add(eateryGroup);

  // =========================================================================
  // 4. RIGHT BAY: "HARALD BARBERSHOP" (z = -129.60 .. -134.85)
  // =========================================================================
  const haraldGroup = new THREE.Group();
  haraldGroup.name = 'UnikomNorthHaraldBarbershop';

  // Crisp matte-white upper facade cladding with glowing royal-blue H + HARALD lettering
  addBox(haraldGroup, 0.28, 3.85, 5.05, -49.7, SW_Y + 5.45, -132.18, crispWhiteMat, true);
  const haraldFace = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(4.92, 3.72)), haraldFacadeMat);
  haraldFace.position.set(-49.54, SW_Y + 5.45, -132.18);
  haraldFace.rotation.y = Math.PI / 2;
  haraldGroup.add(haraldFace);

  // Ground-floor recessed glass barbershop interior (y = 0..3.52m)
  addBox(haraldGroup, 3.2, 3.52, 4.9, -51.45, SW_Y + 1.76, -132.18, interiorWarmWallMat);
  // Bright barbershop ceiling strip lights
  for (const lz of [-130.8, -132.2, -133.6]) {
    addBox(haraldGroup, 1.8, 0.05, 0.22, -51.1, SW_Y + 3.42, lz, warmGlowMat);
  }
  // Wall mirrors & 3 dark barber chairs inside
  for (const cz of [-130.65, -132.15, -133.65]) {
    addBox(haraldGroup, 0.06, 1.45, 0.85, -52.85, SW_Y + 1.65, cz, mirrorMat);
    addBox(haraldGroup, 0.56, 0.14, 0.56, -51.75, SW_Y + 0.55, cz, darkCharcoalMat);
    addBox(haraldGroup, 0.14, 0.65, 0.52, -51.5, SW_Y + 0.92, cz, darkCharcoalMat);
    const base = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.24, 0.28, 0.45, 10)), silverAcpMat);
    base.position.set(-51.75, SW_Y + 0.24, cz);
    haraldGroup.add(base);
  }
  // Translucent dark-framed storefront glass & mullions
  addBox(haraldGroup, 0.08, 3.48, 4.85, -49.82, SW_Y + 1.74, -132.18, glassPaneMat);
  for (const mz of [-134.55, -133.1, -131.25, -129.8]) {
    addBox(haraldGroup, 0.1, 3.52, 0.08, -49.8, SW_Y + 1.76, mz, darkMetalMat);
  }
  addBox(haraldGroup, 0.12, 0.14, 4.92, -49.78, SW_Y + 3.52, -132.18, darkMetalMat);
  group.add(haraldGroup);

  // =========================================================================
  // 5. STREET-FRONT CARTS, BEBEK REMPAH KALIO POLE & PARKED SCOOTERS (maxX <= -46.8)
  // =========================================================================
  // 5A. "CUANKI CUAIN" street-food cart (x = -48.35, z = -126.15) + corrugated zinc awning
  const cuankiCart = new THREE.Group();
  cuankiCart.name = 'UnikomNorthCuankiCart';
  cuankiCart.position.set(-48.35, SW_Y, -126.15);
  // Wooden cart lower body
  addBox(cuankiCart, 0.78, 0.78, 1.56, 0, 0.62, 0, woodLightMat, true);
  addBox(cuankiCart, 0.8, 0.08, 1.58, 0, 1.02, 0, woodWarmMat);
  // Glass display case with 2 interior wooden shelves
  addBox(cuankiCart, 0.72, 0.68, 1.46, 0, 1.4, 0, glassPaneMat);
  addBox(cuankiCart, 0.64, 0.04, 1.38, 0, 1.24, 0, woodWarmMat);
  addBox(cuankiCart, 0.64, 0.04, 1.38, 0, 1.5, 0, woodWarmMat);
  for (const [cx, cz] of [
    [-0.35, -0.72],
    [0.35, -0.72],
    [-0.35, 0.72],
    [0.35, 0.72],
  ] as const) {
    addBox(cuankiCart, 0.05, 0.74, 0.05, cx, 1.4, cz, crispWhiteMat);
  }
  // "CUANKI CUAIN" cream/orange header fascia
  addBox(cuankiCart, 0.82, 0.3, 1.62, 0, 1.88, 0, crispWhiteMat);
  const cuankiFace = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(1.56, 0.26)), cuankiHeaderMat);
  cuankiFace.position.set(0.42, 1.88, 0);
  cuankiFace.rotation.y = Math.PI / 2;
  cuankiCart.add(cuankiFace);
  // Spoked bicycle wheels on East & West sides
  const wheelRingGeo = trackGeo(new THREE.TorusGeometry(0.32, 0.03, 6, 16));
  for (const wx of [-0.42, 0.42]) {
    const wheel = new THREE.Mesh(wheelRingGeo, darkMetalMat);
    wheel.rotation.y = Math.PI / 2;
    wheel.position.set(wx, 0.34, 0);
    cuankiCart.add(wheel);
  }
  // Corrugated-zinc rain lean-to roof above Cuanki cart
  const cuankiRoof = addBox(cuankiCart, 1.12, 0.06, 1.92, 0.04, 2.26, 0, zincRoofMat, true);
  cuankiRoof.rotation.z = -0.14;
  group.add(cuankiCart);

  // 5B. "CAKUE / CILOK" smaller cart right beside Cuanki cart at gang mouth (x = -48.35, z = -124.25)
  const cakueCart = new THREE.Group();
  cakueCart.position.set(-48.35, SW_Y, -124.25);
  addBox(cakueCart, 0.72, 0.74, 1.18, 0, 0.58, 0, woodWarmMat, true);
  addBox(cakueCart, 0.68, 0.66, 1.12, 0, 1.28, 0, glassPaneMat);
  const cakueFace = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(1.06, 0.6)), cakueSignMat);
  cakueFace.position.set(0.35, 1.28, 0);
  cakueFace.rotation.y = Math.PI / 2;
  cakueCart.add(cakueFace);
  const cakueRoof = addBox(cakueCart, 0.92, 0.06, 1.34, 0.02, 1.72, 0, zincRoofMat);
  cakueRoof.rotation.z = -0.1;
  group.add(cakueCart);

  // 5C. Royal-blue steel pole + double-sided "BEBEK REMPAH KALIO — JOHEN" projecting sign (maxX <= -47.2)
  const bebekPole = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.055, 0.065, 4.9, 8)), royalBluePoleMat);
  bebekPole.position.set(-47.95, SW_Y + 2.45, -125.55);
  group.add(bebekPole);
  addBox(group, 1.48, 0.96, 0.12, -48.05, SW_Y + 4.25, -125.55, darkMetalMat, true);
  for (const [dz, ry] of [
    [0.068, 0],
    [-0.068, Math.PI],
  ] as const) {
    const face = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(1.4, 0.88)), bebekSignMat);
    face.position.set(-48.05, SW_Y + 4.25, -125.55 + dz);
    face.rotation.y = ry;
    group.add(face);
  }

  // 5D. Neat row of parked scooters + 1 lime-green sportbike in front of Harald Barbershop (strictly maxX <= -47.1)
  const scooterWheelGeo = trackGeo(new THREE.CylinderGeometry(0.22, 0.22, 0.1, 10));
  const seatMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.78 }));
  const bikeColors = [0x1f2937, 0x991b1b, 0x334155, 0xe5e7eb, 0x1e293b, 0x65a30d];
  const bikePositions: Array<[number, number, number, boolean]> = [
    [-48.55, -128.4, -0.18, false],
    [-48.45, -130.1, -0.22, false],
    [-48.5, -131.05, -0.16, false],
    [-48.45, -131.95, -0.25, false],
    [-48.55, -132.85, -0.2, false],
    [-47.95, -132.45, -0.42, true], // Lime-green sportbike in foreground (Photo 2!)
  ];
  bikePositions.forEach(([bx, bz, yaw, isSport], idx) => {
    const bodyMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: bikeColors[idx % bikeColors.length],
        roughness: isSport ? 0.28 : 0.42,
        metalness: isSport ? 0.55 : 0.35,
      })
    );
    const bike = new THREE.Group();
    bike.position.set(bx, SW_Y, bz);
    bike.rotation.y = yaw;

    for (const wx of [-0.52, 0.52]) {
      const wh = new THREE.Mesh(scooterWheelGeo, darkCharcoalMat);
      wh.rotation.x = Math.PI / 2;
      wh.position.set(wx, 0.22, 0);
      bike.add(wh);
    }
    addBox(bike, isSport ? 1.38 : 1.18, isSport ? 0.44 : 0.36, 0.38, 0, 0.52, 0, bodyMat, true);
    addBox(bike, 0.62, 0.12, 0.32, -0.15, 0.74, 0, seatMat);
    addBox(bike, 0.14, 0.48, 0.26, 0.44, 0.84, 0, bodyMat);
    addBox(bike, 0.06, 0.06, 0.64, 0.46, 1.02, 0, darkMetalMat);
    group.add(bike);
  });

  const dispose = () => {
    geometries.forEach((g) => g.dispose());
    materials.forEach((m) => m.dispose());
    textures.forEach((t) => t.dispose());
  };

  return { group, dispose };
}
