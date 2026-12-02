import * as THREE from 'three';
import {
  BETUAH_BOUNDS,
  BETUAH_L1_ETALASE_SIDE,
  BETUAH_L2_CENTER_PILLAR,
  BETUAH_L2_FLOOR_Y,
  BETUAH_ROOF_Y,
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

  // =========================================================================
  // 1. LANTAI 2: 3 ICONIC RETRO MOTIVATIONAL QUOTE POSTERS (PHOTOS 1, 2, 3, 4, 6!)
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
  }> = [
    {
      name: 'BetuahL2PosterLangit',
      lines: ['LANGIT TAK PERLU', 'MENJELASKAN', 'BAHWA DIRINYA', 'TINGGI'],
      sub: '天空不需要解釋它的高度',
      motif: 'SKYLINE',
      x: 45.175,
      y: BETUAH_L2_FLOOR_Y + 2.02,
      z: -16.62,
      rotY: -Math.PI / 2,
    },
    {
      name: 'BetuahL2PosterSarapan',
      lines: ['UTAMAKAN', 'SARAPAN BUKAN', 'HARAPAN'],
      sub: '優先考慮早餐而不是希望',
      motif: 'COUPLE',
      x: 45.175,
      y: BETUAH_L2_FLOOR_Y + 2.02,
      z: -14.12,
      rotY: -Math.PI / 2,
    },
    {
      name: 'BetuahL2PosterSukai',
      lines: ['JIKA KAMU BELUM', 'MEMILIKI APA YANG', 'KAMU SUKA, MULAILAH', 'SUKAI APA YANG', 'SUDAH KAMU MILIKI'],
      sub: '如果你還沒有得到你喜歡的',
      motif: 'BIKE',
      x: 38.84,
      y: BETUAH_L2_FLOOR_Y + 1.98,
      z: -6.068,
      rotY: Math.PI,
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
    const mesh = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.46, 0.62)), mat);
    mesh.name = p.name;
    mesh.position.set(p.x, p.y, p.z);
    mesh.rotation.y = p.rotY;
    l2Group.add(mesh);
  }

  // =========================================================================
  // 2. LANTAI 2: SOUTH WALL WI-FI ROUTER + ANTENNAS + STICKER + CABLES + VENT (PHOTO 6!)
  // =========================================================================
  const wifiGroup = new THREE.Group();
  wifiGroup.name = 'BetuahL2WifiAndCables';
  // White dual-antenna Wi-Fi router box mounted on red South wall
  addBox(wifiGroup, 0.24, 0.14, 0.05, 37.65, BETUAH_L2_FLOOR_Y + 1.96, -6.08, whitePlasticMat);
  for (const ax of [-0.08, 0.08]) {
    const ant = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.005, 0.006, 0.16, 6)),
      whitePlasticMat
    );
    ant.position.set(37.65 + ax, BETUAH_L2_FLOOR_Y + 2.1, -6.08);
    ant.rotation.z = ax * 2.2;
    wifiGroup.add(ant);
  }
  // Wall power outlet + twin light switches + circular Wi-Fi logo decal
  addBox(wifiGroup, 0.09, 0.13, 0.025, 38.18, BETUAH_L2_FLOOR_Y + 1.62, -6.065, plnBoxMat);
  addBox(wifiGroup, 0.14, 0.075, 0.02, 38.76, BETUAH_L2_FLOOR_Y + 1.36, -6.065, whitePlasticMat);
  const wifiStickerTex = trackTex(makeWifiStickerTexture());
  if (wifiStickerTex) {
    const wifiStickerMat = trackMat(
      new THREE.MeshBasicMaterial({ map: wifiStickerTex, transparent: true })
    );
    const wifiDecal = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.18, 0.18)), wifiStickerMat);
    wifiDecal.position.set(38.48, BETUAH_L2_FLOOR_Y + 1.78, -6.062);
    wifiDecal.rotation.y = Math.PI;
    wifiGroup.add(wifiDecal);
  }
  // Organic drooping black router & power cables on South wall
  const cablePaths: Array<Array<[number, number, number]>> = [
    [
      [37.65, BETUAH_L2_FLOOR_Y + 1.9, -6.09],
      [37.92, BETUAH_L2_FLOOR_Y + 1.72, -6.1],
      [38.18, BETUAH_L2_FLOOR_Y + 1.62, -6.09],
    ],
    [
      [38.18, BETUAH_L2_FLOOR_Y + 2.95, -6.08],
      [38.16, BETUAH_L2_FLOOR_Y + 2.25, -6.08],
      [38.18, BETUAH_L2_FLOOR_Y + 1.62, -6.08],
    ],
    [
      [38.18, BETUAH_L2_FLOOR_Y + 1.56, -6.09],
      [38.35, BETUAH_L2_FLOOR_Y + 1.15, -6.1],
      [38.22, BETUAH_L2_FLOOR_Y + 0.62, -6.12],
    ],
  ];
  for (const pts of cablePaths) {
    const curve = new THREE.CatmullRomCurve3(pts.map(([cx, cy, cz]) => new THREE.Vector3(cx, cy, cz)));
    wifiGroup.add(new THREE.Mesh(trackGeo(new THREE.TubeGeometry(curve, 12, 0.006, 5, false)), darkCableMat));
  }
  // Perforated dark floor-level stairwell vent grille (Photo 6 bottom!)
  addBox(wifiGroup, 0.88, 0.28, 0.02, 38.68, BETUAH_L2_FLOOR_Y + 0.16, -6.06, darkCableMat);
  l2Group.add(wifiGroup);

  // =========================================================================
  // 3. LANTAI 2: TOILET CORNER GREY BASIN + CARDBOARD BOX + BLUE WC BUCKET (PHOTO 5!)
  // =========================================================================
  const toiletProps = new THREE.Group();
  toiletProps.name = 'BetuahL2ToiletFloorProps';
  // Grey round plastic wash basin resting on terracotta floor in front of TOILET partition
  const basin = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.22, 0.17, 0.16, 16)),
    greyBasinMat
  );
  basin.position.set(43.92, BETUAH_L2_FLOOR_Y + 0.08, -7.08);
  const basinInner = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.19, 0.15, 0.04, 16)),
    darkCableMat
  );
  basinInner.position.set(43.92, BETUAH_L2_FLOOR_Y + 0.145, -7.08);
  // Small open cardboard box tucked beside the green TOILET wall
  addBox(toiletProps, 0.28, 0.22, 0.24, 44.08, BETUAH_L2_FLOOR_Y + 0.11, -6.86, cardboardMat);
  // Blue plastic tall bin visible inside WC doorway (Photo 5!)
  const blueBin = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.17, 0.14, 0.44, 14)),
    blueBucketMat
  );
  blueBin.position.set(46.22, BETUAH_L2_FLOOR_Y + 0.26, -7.25);
  toiletProps.add(basin, basinInner, blueBin);
  l2Group.add(toiletProps);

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
  // 4. LANTAI 1: ROW OF BLUE 19L WATER GALLONS, FRONT PILLAR POSTER, DANGLERS & PLN METERS (PHOTOS 7 & 8!)
  // =========================================================================
  const l1Group = new THREE.Group();
  l1Group.name = 'BetuahL1InteriorPhotoDetails';

  // 4A. Row of 6 Blue 19L Water Gallons lined neatly against L1 East wall corridor (Photo 7 left!)
  const gallonGroup = new THREE.Group();
  gallonGroup.name = 'BetuahL1WaterGallons';
  const gallonBodyGeo = trackGeo(new THREE.CylinderGeometry(0.135, 0.135, 0.34, 14));
  const gallonShoulderGeo = trackGeo(new THREE.CylinderGeometry(0.042, 0.135, 0.09, 14));
  const gallonCapGeo = trackGeo(new THREE.CylinderGeometry(0.034, 0.034, 0.045, 10));
  const gallonLabelGeo = trackGeo(new THREE.CylinderGeometry(0.138, 0.138, 0.11, 14, 1, true));
  for (let i = 0; i < 6; i++) {
    const gz = -2.1 + i * 0.44;
    const gx = BETUAH_BOUNDS.maxX - 0.28;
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

  // 4B. Front Storefront Pillar Poster: "JANGAN MENGELUH KOPIMU DINGIN..." (Photo 8 center!)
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
  const l1PillarPoster = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.42, 0.56)), kopiPosterMat);
  l1PillarPoster.name = 'BetuahL1PosterKopiDingin';
  // Mounted prominently on the front-right storefront pillar beside entrance looking inward (-Z)
  l1PillarPoster.position.set(41.92, 1.92, BETUAH_BOUNDS.maxZ - 0.12);
  l1PillarPoster.rotation.y = Math.PI;
  l1Group.add(l1PillarPoster);

  // 4C. 5 Hanging Circular Yellow ExtraJoss Promo Danglers along L1 front entrance beam (Photo 8!)
  const danglerGroup = new THREE.Group();
  danglerGroup.name = 'BetuahL1HangingDanglers';
  const danglerTex = trackTex(makeDanglerTexture());
  const danglerMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: danglerTex ?? undefined,
      roughness: 0.35,
      side: THREE.DoubleSide,
    })
  );
  const danglerDiscGeo = trackGeo(new THREE.CircleGeometry(0.11, 18));
  const stringGeo = trackGeo(new THREE.CylinderGeometry(0.0025, 0.0025, 0.42, 4));
  for (const [idx, dx] of [36.2, 37.8, 39.5, 41.3, 43.1].entries()) {
    const disc = new THREE.Mesh(danglerDiscGeo, danglerMat);
    disc.position.set(dx, 2.58, BETUAH_BOUNDS.maxZ - 0.16);
    disc.rotation.y = (idx % 2 === 0 ? 0.25 : -0.28);
    const str = new THREE.Mesh(stringGeo, darkCableMat);
    str.position.set(dx, 2.86, BETUAH_BOUNDS.maxZ - 0.16);
    danglerGroup.add(disc, str);
  }
  l1Group.add(danglerGroup);

  // 4D. Twin PLN Electricity Meter Boxes on Front-Right East Wall (Photo 8 right!)
  const plnGroup = new THREE.Group();
  plnGroup.name = 'BetuahL1PlnMeters';
  for (const mz of [5.38, 4.98]) {
    addBox(plnGroup, 0.09, 0.28, 0.18, BETUAH_BOUNDS.maxX - 0.06, 2.24, mz, plnBoxMat);
    addBox(plnGroup, 0.02, 0.1, 0.11, BETUAH_BOUNDS.maxX - 0.11, 2.28, mz, plnGlassMat);
  }
  l1Group.add(plnGroup);

  // 4E. Vintage Promo Poster Strip along L1 Etalase Side Apron + Black Serving Tray (Photo 7!)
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
    BETUAH_L1_ETALASE_SIDE.x + BETUAH_L1_ETALASE_SIDE.width / 2 + 0.012,
    0.46,
    BETUAH_L1_ETALASE_SIDE.z
  );
  l1Group.add(apronPoster);

  // Matte black serving tray resting on upper etalase shelf (Photo 7!)
  addBox(
    l1Group,
    0.34,
    0.022,
    0.46,
    BETUAH_L1_ETALASE_SIDE.x + 0.05,
    1.34,
    BETUAH_L1_ETALASE_SIDE.z - 1.4,
    trayBlackMat
  );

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
