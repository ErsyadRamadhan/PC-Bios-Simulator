import * as THREE from 'three';
import {
  BETUAH_BOUNDS,
  BETUAH_L1_ETALASE_SIDE,
  BETUAH_L1_HEIGHT,
  BETUAH_L2_CENTER_PILLAR,
  BETUAH_L2_FLOOR_Y,
  BETUAH_ORIGIN,
  BETUAH_ROOF_Y,
  BETUAH_WIDTH,
} from './betuahLayout';

export interface BetuahInteriorPhotoDetailsHandle {
  group: THREE.Group;
  dispose: () => void;
}

function safeCanvas(
  w: number,
  h: number
): { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D | null } {
  if (typeof document === 'undefined') {
    return { canvas: {} as HTMLCanvasElement, ctx: null };
  }
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  let ctx: CanvasRenderingContext2D | null = null;
  try {
    ctx = canvas.getContext('2d');
  } catch {
    ctx = null;
  }
  return { canvas, ctx };
}

function makeQuotePosterTexture(
  lines: string[],
  mandarinSub: string,
  motif: 'SKYLINE' | 'COUPLE' | 'BIKE' | 'COFFEE'
): THREE.CanvasTexture | null {
  const { canvas, ctx } = safeCanvas(256, 340);
  if (!ctx) return null;

  // Vintage off-white slightly weathered paper
  ctx.fillStyle = '#f5f2ea';
  ctx.fillRect(0, 0, 256, 340);
  ctx.strokeStyle = '#1f2937';
  ctx.lineWidth = 4;
  ctx.strokeRect(8, 8, 240, 324);

  // Bold condensed black Indonesian quote text
  ctx.fillStyle = '#111827';
  ctx.textAlign = 'center';
  const fontSize = lines.length >= 5 ? 20 : 23;
  ctx.font = `900 ${fontSize}px "Arial Narrow", "Segoe UI", sans-serif`;
  let y = 38;
  for (const line of lines) {
    ctx.fillText(line, 128, y, 224);
    y += fontSize + 5;
  }

  // Red retro Chinese-Indonesian subtitle line (signature warmindo poster style!)
  ctx.fillStyle = '#b91c1c';
  ctx.font = 'bold 14px "Segoe UI", sans-serif';
  ctx.fillText(mandarinSub, 128, y + 6, 224);

  // Simple bold woodblock/comic ink illustration in lower half
  const illTop = Math.max(y + 18, 178);
  const illH = 318 - illTop;
  ctx.strokeStyle = '#111827';
  ctx.fillStyle = '#111827';
  ctx.lineWidth = 2.5;
  ctx.strokeRect(20, illTop, 216, illH);

  if (motif === 'SKYLINE') {
    for (let i = 0; i < 9; i++) {
      const bw = 18 + (i % 3) * 6;
      const bh = 30 + ((i * 29) % Math.max(36, illH - 22));
      ctx.fillStyle = i % 2 === 0 ? '#1f2937' : '#4b5563';
      ctx.fillRect(28 + i * 22, illTop + illH - bh - 4, bw, bh);
    }
  } else if (motif === 'COUPLE') {
    // Two smiling retro comic silhouettes holding breakfast plates
    for (const cx of [86, 170]) {
      ctx.beginPath();
      ctx.arc(cx, illTop + 34, 18, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(cx - 24, illTop + illH - 6);
      ctx.quadraticCurveTo(cx, illTop + 56, cx + 24, illTop + illH - 6);
      ctx.stroke();
    }
  } else if (motif === 'BIKE') {
    // Classic bicycle wheels + rider silhouette
    for (const wx of [76, 168]) {
      ctx.beginPath();
      ctx.arc(wx, illTop + illH - 26, 20, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.moveTo(76, illTop + illH - 26);
    ctx.lineTo(122, illTop + illH - 54);
    ctx.lineTo(168, illTop + illH - 26);
    ctx.moveTo(122, illTop + illH - 54);
    ctx.lineTo(114, illTop + 26);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(114, illTop + 18, 10, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Woman sipping steaming coffee cup (Photo 8 pillar poster!)
    ctx.beginPath();
    ctx.arc(128, illTop + 38, 22, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#111827';
    ctx.fillRect(102, illTop + 68, 52, 46);
    // Coffee cup + steam lines
    ctx.fillStyle = '#f5f2ea';
    ctx.fillRect(114, illTop + 82, 28, 20);
    ctx.strokeRect(114, illTop + 82, 28, 20);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

function makeDanglerTexture(): THREE.CanvasTexture | null {
  const { canvas, ctx } = safeCanvas(128, 128);
  if (!ctx) return null;
  ctx.fillStyle = '#facc15';
  ctx.beginPath();
  ctx.arc(64, 64, 60, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#dc2626';
  ctx.lineWidth = 5;
  ctx.stroke();
  ctx.fillStyle = '#dc2626';
  ctx.font = '900 18px "Segoe UI", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('EXTRAJOSS', 64, 58);
  ctx.fillStyle = '#111827';
  ctx.font = 'bold 13px "Segoe UI", sans-serif';
  ctx.fillText('LAKI BERANI!', 64, 80);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function makeWifiStickerTexture(): THREE.CanvasTexture | null {
  const { canvas, ctx } = safeCanvas(128, 128);
  if (!ctx) return null;
  ctx.clearRect(0, 0, 128, 128);
  ctx.strokeStyle = '#27272a';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(64, 64, 52, 0, Math.PI * 2);
  ctx.stroke();
  for (const r of [18, 30, 42]) {
    ctx.beginPath();
    ctx.arc(64, 78, r, -Math.PI * 0.78, -Math.PI * 0.22);
    ctx.stroke();
  }
  ctx.fillStyle = '#27272a';
  ctx.beginPath();
  ctx.arc(64, 86, 6, 0, Math.PI * 2);
  ctx.fill();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function makeEtalaseCollageTexture(): THREE.CanvasTexture | null {
  const { canvas, ctx } = safeCanvas(512, 128);
  if (!ctx) return null;
  ctx.fillStyle = '#d6d3d1';
  ctx.fillRect(0, 0, 512, 128);
  const colors = ['#facc15', '#dc2626', '#15803d', '#fef08a', '#ea580c', '#1d4ed8'];
  const titles = ['EXTRAJOSS', 'INDOMIE', 'ES TEH', 'KOPI SUSU', 'NASI GORENG', 'WARMINDO'];
  for (let i = 0; i < 6; i++) {
    const x = 6 + i * 84;
    ctx.fillStyle = colors[i];
    ctx.fillRect(x, 10, 76, 108);
    ctx.strokeStyle = '#1f2937';
    ctx.lineWidth = 2;
    ctx.strokeRect(x, 10, 76, 108);
    ctx.fillStyle = i === 0 || i === 3 ? '#991b1b' : '#ffffff';
    ctx.font = 'bold 11px "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(titles[i], x + 38, 66);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function makeToiletSignTexture(): THREE.CanvasTexture | null {
  const { canvas, ctx } = safeCanvas(256, 128);
  if (!ctx) return null;
  ctx.clearRect(0, 0, 256, 128);
  // White rectangular TOILET label plaque (Photo 12)
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(66, 18, 124, 42);
  ctx.strokeStyle = '#1f2937';
  ctx.lineWidth = 3;
  ctx.strokeRect(66, 18, 124, 42);
  ctx.fillStyle = '#111827';
  ctx.font = '900 28px "Segoe UI", Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('TOILET', 128, 49);
  // Crisp white left-pointing arrow below plaque
  ctx.strokeStyle = '#f8fafc';
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(156, 88);
  ctx.lineTo(100, 88);
  ctx.moveTo(118, 72);
  ctx.lineTo(100, 88);
  ctx.lineTo(118, 104);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function makeRiverStoneTexture(): THREE.CanvasTexture | null {
  const { canvas, ctx } = safeCanvas(256, 512);
  if (!ctx) return null;
  ctx.fillStyle = '#27272a';
  ctx.fillRect(0, 0, 256, 512);
  const tones = ['#3f3f46', '#52525b', '#334155', '#475569', '#2e3238'];
  for (let row = 0; row < 16; row++) {
    const y = row * 32;
    const offset = (row % 2) * 28;
    for (let col = -1; col < 6; col++) {
      const x = col * 52 + offset;
      const tone = tones[(row * 5 + col * 3 + 17) % tones.length];
      ctx.fillStyle = tone;
      ctx.fillRect(x + 3, y + 3, 46, 26);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Adds authentic lived-in interior details matching the 8 real-world photos of
 * Warmindo Betuah Lantai 2 (retro quote posters, Wi-Fi router & wall cables,
 * RSA chest freezer decals, grey wash basin & blue WC bucket, downlight trim rings)
 * and Lantai 1 (row of blue 19L water gallons, front pillar quote poster, hanging
 * circular ExtraJoss danglers, PLN electricity meters, etalase poster strip).
 */
export function buildBetuahInteriorPhotoDetails(
  parent: THREE.Object3D
): BetuahInteriorPhotoDetailsHandle {
  const group = new THREE.Group();
  group.name = 'BetuahInteriorPhotoDetails';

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
    target: THREE.Object3D,
    w: number,
    h: number,
    d: number,
    x: number,
    y: number,
    z: number,
    mat: THREE.Material
  ): THREE.Mesh => {
    const m = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w, h, d)), mat);
    m.position.set(x, y, z);
    target.add(m);
    return m;
  };

  const whitePlasticMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.4 })
  );
  const darkCableMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.65 })
  );
  const greyBasinMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.42 })
  );
  const cardboardMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xb08968, roughness: 0.85 })
  );
  const blueBucketMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.38 })
  );
  const bronzeTrimMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xa18054, roughness: 0.35, metalness: 0.65 })
  );
  const gallonBlueMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.72,
      roughness: 0.14,
      metalness: 0.08,
    })
  );
  const gallonCapMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x1e3a8a, roughness: 0.4 })
  );
  const plnBoxMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xd6d3d1, roughness: 0.52 })
  );
  const plnGlassMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.15, metalness: 0.3 })
  );
  const trayBlackMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x1f2937, roughness: 0.46 })
  );
  const stainlessMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xd1d5db, roughness: 0.28, metalness: 0.78 })
  );
  const pillarRedMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.85, metalness: 0.02 })
  );
  const pillarYellowMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.85, metalness: 0.02 })
  );
  const pillarGreenMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.85, metalness: 0.02 })
  );
  const maroonPlinthMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x7f1d1d, roughness: 0.82 })
  );
  const posterBackMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xe7e5e4, roughness: 0.86 })
  );
  const ceilingBattenMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xf1eee8, roughness: 0.88 })
  );
  const riverStoneTex = trackTex(makeRiverStoneTexture());
  const riverStoneMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: riverStoneTex ? 0xffffff : 0x3f3f46,
      map: riverStoneTex ?? undefined,
      roughness: 0.9,
      metalness: 0.06,
    })
  );

  // =========================================================================
  // 1. LANTAI 2: 3 ICONIC RETRO MOTIVATIONAL QUOTE POSTERS (FLUSH ON WALLS, ZERO GAP)
  // =========================================================================
  const l2Group = new THREE.Group();
  l2Group.name = 'BetuahL2InteriorPhotoDetails';

  const posterSpecs: Array<{
    name: string;
    lines: string[];
    sub: string;
    motif: 'SKYLINE' | 'COUPLE' | 'BIKE';
    x: number;
    y: number;
    z: number;
    rotY: number;
    wallAxis: 'X' | 'Z';
  }> = [
    {
      name: 'BetuahL2PosterLangit',
      lines: ['LANGIT TAK PERLU', 'MENJELASKAN', 'BAHWA DIRINYA', 'TINGGI'],
      sub: '天空不需要解釋它的高度',
      motif: 'SKYLINE',
      x: 45.197,
      y: BETUAH_L2_FLOOR_Y + 2.02,
      z: -16.62,
      rotY: -Math.PI / 2,
      wallAxis: 'X',
    },
    {
      name: 'BetuahL2PosterSarapan',
      lines: ['UTAMAKAN', 'SARAPAN BUKAN', 'HARAPAN'],
      sub: '優先考慮早餐而不是希望',
      motif: 'COUPLE',
      x: 45.197,
      y: BETUAH_L2_FLOOR_Y + 2.02,
      z: -14.08,
      rotY: -Math.PI / 2,
      wallAxis: 'X',
    },
    {
      name: 'BetuahL2PosterSukai',
      lines: ['JIKA KAMU BELUM', 'MEMILIKI APA YANG', 'KAMU SUKA, MULAILAH', 'SUKAI APA YANG', 'SUDAH KAMU MILIKI'],
      sub: '如果你還沒有得到你喜歡的',
      motif: 'BIKE',
      x: 38.88,
      y: BETUAH_L2_FLOOR_Y + 1.98,
      z: -6.043,
      rotY: Math.PI,
      wallAxis: 'Z',
    },
  ];

  for (const p of posterSpecs) {
    const tex = trackTex(makeQuotePosterTexture(p.lines, p.sub, p.motif));
    const mat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        map: tex ?? undefined,
        roughness: 0.78,
      })
    );
    const posterHolder = new THREE.Group();
    posterHolder.name = p.name;
    // Thin 6mm physical backing card seated flush against wall plane (x = 45.20 or z = -6.04)
    if (p.wallAxis === 'X') {
      addBox(posterHolder, 0.006, 0.62, 0.46, p.x, p.y, p.z, posterBackMat);
    } else {
      addBox(posterHolder, 0.46, 0.62, 0.006, p.x, p.y, p.z, posterBackMat);
    }
    const face = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.46, 0.62)), mat);
    face.position.set(
      p.wallAxis === 'X' ? p.x - 0.004 : p.x,
      p.y,
      p.wallAxis === 'Z' ? p.z - 0.004 : p.z
    );
    face.rotation.y = p.rotY;
    posterHolder.add(face);
    l2Group.add(posterHolder);
  }

  // =========================================================================
  // 2. LANTAI 2: SOUTH WALL WI-FI ROUTER + ANTENNAS + STICKER + CABLES (FLUSH AT z = -6.04)
  // =========================================================================
  const wifiGroup = new THREE.Group();
  wifiGroup.name = 'BetuahL2WifiAndCables';
  // White dual-antenna Wi-Fi router box mounted flush on red South wall (back at z = -6.04)
  addBox(wifiGroup, 0.24, 0.14, 0.05, 37.98, BETUAH_L2_FLOOR_Y + 1.96, -6.065, whitePlasticMat);
  for (const ax of [-0.08, 0.08]) {
    const ant = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.005, 0.006, 0.16, 6)),
      whitePlasticMat
    );
    ant.position.set(37.98 + ax, BETUAH_L2_FLOOR_Y + 2.1, -6.065);
    ant.rotation.z = ax * 2.2;
    wifiGroup.add(ant);
  }
  // Wall power outlet + twin light switches + circular Wi-Fi logo decal (flush at z = -6.04)
  addBox(wifiGroup, 0.09, 0.13, 0.024, 38.28, BETUAH_L2_FLOOR_Y + 1.62, -6.052, plnBoxMat);
  addBox(wifiGroup, 0.14, 0.075, 0.02, 38.86, BETUAH_L2_FLOOR_Y + 1.36, -6.05, whitePlasticMat);
  const wifiStickerTex = trackTex(makeWifiStickerTexture());
  if (wifiStickerTex) {
    const wifiStickerMat = trackMat(
      new THREE.MeshBasicMaterial({ map: wifiStickerTex, transparent: true })
    );
    const wifiDecal = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.18, 0.18)), wifiStickerMat);
    wifiDecal.position.set(38.52, BETUAH_L2_FLOOR_Y + 1.78, -6.045);
    wifiDecal.rotation.y = Math.PI;
    wifiGroup.add(wifiDecal);
  }
  // Organic drooping black router & power cables routed neatly down to the chest freezer
  const cablePaths: Array<Array<[number, number, number]>> = [
    [
      [37.98, BETUAH_L2_FLOOR_Y + 1.9, -6.06],
      [38.14, BETUAH_L2_FLOOR_Y + 1.72, -6.07],
      [38.28, BETUAH_L2_FLOOR_Y + 1.62, -6.06],
    ],
    [
      [38.28, BETUAH_L2_FLOOR_Y + 2.95, -6.055],
      [38.26, BETUAH_L2_FLOOR_Y + 2.25, -6.058],
      [38.28, BETUAH_L2_FLOOR_Y + 1.62, -6.055],
    ],
    [
      [38.28, BETUAH_L2_FLOOR_Y + 1.56, -6.06],
      [38.34, BETUAH_L2_FLOOR_Y + 1.15, -6.07],
      [38.26, BETUAH_L2_FLOOR_Y + 0.72, -6.09],
    ],
  ];
  for (const pts of cablePaths) {
    const curve = new THREE.CatmullRomCurve3(pts.map(([cx, cy, cz]) => new THREE.Vector3(cx, cy, cz)));
    wifiGroup.add(new THREE.Mesh(trackGeo(new THREE.TubeGeometry(curve, 12, 0.006, 5, false)), darkCableMat));
  }
  l2Group.add(wifiGroup);

  // =========================================================================
  // 3. LANTAI 2: TOILET CORNER HOLLOW BASIN + CARDBOARD BOX + WC SIGN + BLUE BARREL (PHOTO 12!)
  // =========================================================================
  const toiletProps = new THREE.Group();
  toiletProps.name = 'BetuahL2ToiletFloorProps';
  // Hollow open-top grey plastic wash basin resting cleanly on L2 floor (clear of box & partition)
  const basinProfile = [
    new THREE.Vector2(0, 0.002),
    new THREE.Vector2(0.165, 0.002),
    new THREE.Vector2(0.215, 0.155),
    new THREE.Vector2(0.228, 0.16),
    new THREE.Vector2(0.228, 0.145),
    new THREE.Vector2(0.204, 0.145),
    new THREE.Vector2(0.156, 0.014),
    new THREE.Vector2(0, 0.014),
  ];
  const basin = new THREE.Mesh(
    trackGeo(new THREE.LatheGeometry(basinProfile, 20)),
    greyBasinMat
  );
  basin.name = 'BetuahL2ToiletBasin';
  basin.position.set(43.96, BETUAH_L2_FLOOR_Y + 0.014, -7.24);
  // Small open cardboard box tucked neatly beside TOILET partition (z in [-7.06, -6.86], 2cm clear of z = -6.84)
  const boxGroup = new THREE.Group();
  boxGroup.name = 'BetuahL2ToiletCardboardBox';
  boxGroup.position.set(44.32, BETUAH_L2_FLOOR_Y + 0.014, -6.96);
  addBox(boxGroup, 0.26, 0.015, 0.2, 0, 0.0075, 0, cardboardMat);
  addBox(boxGroup, 0.26, 0.2, 0.014, 0, 0.1, -0.093, cardboardMat);
  addBox(boxGroup, 0.26, 0.2, 0.014, 0, 0.1, 0.093, cardboardMat);
  addBox(boxGroup, 0.014, 0.2, 0.2, -0.123, 0.1, 0, cardboardMat);
  addBox(boxGroup, 0.014, 0.2, 0.2, 0.123, 0.1, 0, cardboardMat);
  // Tall blue water barrel positioned cleanly INSIDE WC stall (clear of closed door at doorX = 46.20!)
  const blueBin = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.17, 0.14, 0.44, 16)),
    blueBucketMat
  );
  blueBin.name = 'BetuahL2WcBlueBarrel';
  blueBin.position.set(47.05, BETUAH_L2_FLOOR_Y + 0.234, -6.85);
  toiletProps.add(basin, boxGroup, blueBin);
  l2Group.add(toiletProps);

  // TOILET + left-arrow sign plaque on North red band + dark maroon lower kickplate trim (Photo 12!)
  const toiletSignTex = trackTex(makeToiletSignTexture());
  const toiletSignMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: toiletSignTex ?? undefined,
      transparent: true,
      roughness: 0.45,
    })
  );
  const toiletSignMesh = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.46, 0.23)), toiletSignMat);
  toiletSignMesh.name = 'BetuahL2ToiletSignPlaque';
  toiletSignMesh.position.set(44.52, BETUAH_L2_FLOOR_Y + 1.62, -6.844);
  toiletSignMesh.rotation.y = Math.PI;
  l2Group.add(toiletSignMesh);
  // Dark maroon painted lower kickplate band on West face of TOILET partition (Photo 12 bottom-right)
  addBox(
    l2Group,
    0.012,
    0.36,
    0.83,
    43.94,
    BETUAH_L2_FLOOR_Y + 0.18,
    -6.425,
    maroonPlinthMat
  );

  // White painted wooden ceiling batten strips covering gypsum panel seams (Photos 6 & 9!)
  const ceilingBattensGroup = new THREE.Group();
  ceilingBattensGroup.name = 'BetuahL2CeilingBattens';
  for (const bz of [-15.9, -13.1, -10.3]) {
    addBox(ceilingBattensGroup, 5.2, 0.014, 0.045, 42.3, BETUAH_ROOF_Y - 0.007, bz, ceilingBattenMat);
  }
  for (const bx of [41.2, 43.4]) {
    addBox(ceilingBattensGroup, 0.045, 0.014, 6.2, bx, BETUAH_ROOF_Y - 0.007, -13.2, ceilingBattenMat);
  }
  l2Group.add(ceilingBattensGroup);

  // Black electrical-tape accent bands on center tri-color pillar (Photos 2 & 3!)
  for (const bandY of [BETUAH_L2_FLOOR_Y + 1.66, BETUAH_L2_FLOOR_Y + 1.78]) {
    addBox(
      l2Group,
      BETUAH_L2_CENTER_PILLAR.size + 0.012,
      0.032,
      BETUAH_L2_CENTER_PILLAR.size + 0.012,
      BETUAH_L2_CENTER_PILLAR.x,
      bandY,
      BETUAH_L2_CENTER_PILLAR.z,
      darkCableMat
    );
  }

  // Recessed ceiling downlight bronze trim rings matching Photos 1, 4, 5
  const downlightRingGeo = trackGeo(new THREE.TorusGeometry(0.095, 0.014, 8, 20));
  for (const [dx, dz] of [
    [37.4, -9.8],
    [41.8, -11.4],
    [42.6, -15.2],
    [43.8, -7.8],
  ] as const) {
    const ring = new THREE.Mesh(downlightRingGeo, bronzeTrimMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.set(dx, BETUAH_ROOF_Y - 0.01, dz);
    l2Group.add(ring);
  }
  group.add(l2Group);

  // =========================================================================
  // 4. LANTAI 1: WATER GALLONS, STRUCTURAL FRONT PILLAR + RED BEAM, DANGLERS, PLN METERS & ETALASE OVERSHELF
  // =========================================================================
  const l1Group = new THREE.Group();
  l1Group.name = 'BetuahL1InteriorPhotoDetails';

  // 4A. Row of 6 Blue 19L Water Gallons tucked snugly against L1 East wall (Photo 7 left!)
  const gallonGroup = new THREE.Group();
  gallonGroup.name = 'BetuahL1WaterGallons';
  const gallonBodyGeo = trackGeo(new THREE.CylinderGeometry(0.135, 0.135, 0.34, 14));
  const gallonShoulderGeo = trackGeo(new THREE.CylinderGeometry(0.042, 0.135, 0.09, 14));
  const gallonCapGeo = trackGeo(new THREE.CylinderGeometry(0.034, 0.034, 0.045, 10));
  const gallonLabelGeo = trackGeo(new THREE.CylinderGeometry(0.138, 0.138, 0.11, 14, 1, true));
  for (let i = 0; i < 6; i++) {
    const gz = -2.1 + i * 0.44;
    const gx = BETUAH_BOUNDS.maxX - 0.17;
    const jug = new THREE.Group();
    jug.position.set(gx, 0, gz);
    const body = new THREE.Mesh(gallonBodyGeo, gallonBlueMat);
    body.position.y = 0.17;
    const shoulder = new THREE.Mesh(gallonShoulderGeo, gallonBlueMat);
    shoulder.position.y = 0.385;
    const cap = new THREE.Mesh(gallonCapGeo, gallonCapMat);
    cap.position.y = 0.445;
    const label = new THREE.Mesh(gallonLabelGeo, whitePlasticMat);
    label.position.y = 0.2;
    jug.add(body, shoulder, cap, label);
    gallonGroup.add(jug);
  }
  l1Group.add(gallonGroup);

  // 4B. Structural Front-Right Tri-Color Storefront Pillar + Dropped Red Entrance Beam (Photo 8!)
  const frontPillarGroup = new THREE.Group();
  frontPillarGroup.name = 'BetuahL1FrontPillar';
  const pillarX = 42.18;
  const pillarZ = 5.94;
  addBox(frontPillarGroup, 0.26, 1.14, 0.26, pillarX, 0.57, pillarZ, pillarGreenMat);
  addBox(frontPillarGroup, 0.26, 0.3, 0.26, pillarX, 1.29, pillarZ, pillarYellowMat);
  addBox(frontPillarGroup, 0.26, BETUAH_L1_HEIGHT - 1.44, 0.26, pillarX, 1.44 + (BETUAH_L1_HEIGHT - 1.44) / 2, pillarZ, pillarRedMat);
  l1Group.add(frontPillarGroup);

  const frontBeam = addBox(
    l1Group,
    BETUAH_WIDTH,
    0.22,
    0.22,
    BETUAH_ORIGIN.x,
    BETUAH_L1_HEIGHT - 0.11,
    pillarZ,
    pillarRedMat
  );
  frontBeam.name = 'BetuahL1FrontRedBeam';

  // Front Storefront Pillar Poster: "JANGAN MENGELUH KOPIMU DINGIN..." mounted FLUSH on North (-Z) face of pillar (Photo 8!)
  const kopiPosterTex = trackTex(
    makeQuotePosterTexture(
      ['JANGAN MENGELUH', 'KOPIMU DINGIN,', 'DIA PERNAH HANGAT,', 'TAPI KAU DIAMKAN'],
      '不要抱怨你的咖啡冷了',
      'COFFEE'
    )
  );
  const kopiPosterMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: kopiPosterTex ?? undefined,
      roughness: 0.78,
    })
  );
  const l1PosterHolder = new THREE.Group();
  l1PosterHolder.name = 'BetuahL1PosterKopiDingin';
  // Pillar North face is at z = 5.94 - 0.13 = 5.81; 6mm backing card touches z = 5.81 flush!
  addBox(l1PosterHolder, 0.25, 0.36, 0.006, pillarX, 1.88, 5.807, posterBackMat);
  const l1PillarPosterFace = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.246, 0.356)), kopiPosterMat);
  l1PillarPosterFace.position.set(pillarX, 1.88, 5.803);
  l1PillarPosterFace.rotation.y = Math.PI;
  l1PosterHolder.add(l1PillarPosterFace);
  // Small white-and-green mushola sticker plaque directly above the quote poster (Photo 8)
  addBox(l1PosterHolder, 0.22, 0.16, 0.005, pillarX, 2.26, 5.807, whitePlasticMat);
  addBox(l1PosterHolder, 0.14, 0.08, 0.006, pillarX, 2.26, 5.804, pillarGreenMat);
  l1Group.add(l1PosterHolder);

  // 4C. 5 Hanging Circular Yellow ExtraJoss Promo Danglers anchored DIRECTLY into BetuahL1FrontRedBeam (ZERO floating!)
  const danglerGroup = new THREE.Group();
  danglerGroup.name = 'BetuahL1HangingDanglers';
  const danglerTex = trackTex(makeDanglerTexture());
  const danglerFaceMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: danglerTex ?? undefined,
      roughness: 0.35,
      side: THREE.DoubleSide,
    })
  );
  const danglerEdgeMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.45 })
  );
  const danglerDiscGeo = trackGeo(new THREE.CylinderGeometry(0.11, 0.11, 0.006, 20));
  const stringGeo = trackGeo(new THREE.CylinderGeometry(0.0028, 0.0028, 0.34, 5));
  const eyeletGeo = trackGeo(new THREE.CylinderGeometry(0.01, 0.01, 0.016, 8));
  for (const [idx, dx] of [36.1, 37.6, 39.2, 40.9, 43.2].entries()) {
    const disc = new THREE.Mesh(danglerDiscGeo, [danglerEdgeMat, danglerFaceMat, danglerFaceMat]);
    disc.position.set(dx, 2.56, pillarZ);
    disc.rotation.x = Math.PI / 2;
    disc.rotation.z = idx % 2 === 0 ? 0.22 : -0.25;
    // Vertical string spans exact y = 2.655..2.995 -> embedded directly into beam underside y = 2.98!
    const str = new THREE.Mesh(stringGeo, darkCableMat);
    str.position.set(dx, 2.825, pillarZ);
    const eyelet = new THREE.Mesh(eyeletGeo, stainlessMat);
    eyelet.position.set(dx, 2.98, pillarZ);
    danglerGroup.add(disc, str, eyelet);
  }
  l1Group.add(danglerGroup);

  // 4D. Front-Right Natural River-Stone Accent Panel + Twin PLN Electricity Meters + Vertical Conduits (Photo 8 right!)
  const stonePanel = addBox(
    l1Group,
    0.012,
    2.98,
    1.18,
    BETUAH_BOUNDS.maxX - 0.006,
    1.49,
    5.36,
    riverStoneMat
  );
  stonePanel.name = 'BetuahL1StoneAccentWall';

  const plnGroup = new THREE.Group();
  plnGroup.name = 'BetuahL1PlnMeters';
  for (const mz of [5.42, 5.02]) {
    // Meter box width = 0.09 centered at maxX - 0.045 -> back face flush at x = 45.20
    addBox(plnGroup, 0.09, 0.28, 0.18, BETUAH_BOUNDS.maxX - 0.045, 2.24, mz, plnBoxMat);
    addBox(plnGroup, 0.016, 0.1, 0.11, BETUAH_BOUNDS.maxX - 0.094, 2.28, mz, plnGlassMat);
    // Vertical black PVC conduit pipe running from top of meter box straight into L1 ceiling (y = 3.20)
    const conduitH = BETUAH_L1_HEIGHT - 2.38;
    addBox(plnGroup, 0.022, conduitH, 0.022, BETUAH_BOUNDS.maxX - 0.032, 2.38 + conduitH / 2, mz, darkCableMat);
  }
  l1Group.add(plnGroup);

  // 4E. Vintage Promo Poster Strip flush along L1 Etalase Side Apron + Grounded 2-Tier Stainless Overshelf (Photo 7!)
  const collageTex = trackTex(makeEtalaseCollageTexture());
  const collageMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: collageTex ?? undefined,
      roughness: 0.55,
    })
  );
  const apronPoster = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(BETUAH_L1_ETALASE_SIDE.depth - 0.2, 0.52)),
    collageMat
  );
  apronPoster.name = 'BetuahL1EtalaseApronPosters';
  apronPoster.rotation.y = Math.PI / 2;
  apronPoster.position.set(
    BETUAH_L1_ETALASE_SIDE.x + BETUAH_L1_ETALASE_SIDE.width / 2 + 0.003,
    0.46,
    BETUAH_L1_ETALASE_SIDE.z
  );
  l1Group.add(apronPoster);

  // 2-tier stainless hollow-pipe overshelf standing solidly on etalase deck (y = 0.90..1.33) supporting black tray & teapot
  const overshelfGroup = new THREE.Group();
  overshelfGroup.name = 'BetuahL1EtalaseOvershelf';
  const shelfX = BETUAH_L1_ETALASE_SIDE.x;
  const shelfMinZ = -3.85;
  const shelfMaxZ = -1.25;
  const shelfCz = (shelfMinZ + shelfMaxZ) / 2;
  const shelfLen = shelfMaxZ - shelfMinZ;
  const shelfW = 0.56;
  const legBottomY = 0.9;
  const shelfTopY = 1.33;
  const legH = shelfTopY - legBottomY;
  for (const lx of [shelfX - shelfW / 2 + 0.025, shelfX + shelfW / 2 - 0.025]) {
    for (const lz of [shelfMinZ + 0.03, shelfCz, shelfMaxZ - 0.03]) {
      addBox(overshelfGroup, 0.024, legH, 0.024, lx, legBottomY + legH / 2, lz, stainlessMat);
    }
  }
  // Middle stainless shelf (y = 1.12) & top stainless shelf (y = 1.33, top face at y = 1.339)
  addBox(overshelfGroup, shelfW, 0.018, shelfLen, shelfX, 1.12, shelfCz, stainlessMat);
  addBox(overshelfGroup, shelfW, 0.018, shelfLen, shelfX, shelfTopY, shelfCz, stainlessMat);
  // Matte black serving tray resting flush at y = 1.339 + 0.011 = 1.35 on the top stainless shelf (Photo 7!)
  addBox(overshelfGroup, 0.36, 0.022, 0.48, shelfX + 0.04, 1.35, -1.65, trayBlackMat);
  // Gleaming stainless-steel teapot (teko) + white serving bowl resting flush on top stainless shelf
  const teapotBody = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.068, 0.088, 0.14, 14)),
    stainlessMat
  );
  teapotBody.position.set(shelfX - 0.02, 1.409, -2.85);
  const teapotLid = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.056, 0.068, 0.022, 14)),
    stainlessMat
  );
  teapotLid.position.set(shelfX - 0.02, 1.49, -2.85);
  const bowlMesh = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.095, 0.065, 0.07, 14)),
    whitePlasticMat
  );
  bowlMesh.position.set(shelfX + 0.02, 1.374, -2.42);
  overshelfGroup.add(teapotBody, teapotLid, bowlMesh);
  l1Group.add(overshelfGroup);

  group.add(l1Group);
  parent.add(group);

  return {
    group,
    dispose: () => {
      parent.remove(group);
      for (const g of geometries) g.dispose();
      for (const m of materials) m.dispose();
      for (const t of textures) t.dispose();
    },
  };
}
