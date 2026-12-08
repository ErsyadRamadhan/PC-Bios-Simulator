import * as THREE from 'three';

export interface AragonNusaKameraOptions {
  groundY: number;
}

export interface AragonNusaKameraHandle {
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

function makeTex(canvas: HTMLCanvasElement, repeatX = 1, repeatY = 1, repeat = false): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  if (repeat) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
  }
  tex.needsUpdate = true;
  return tex;
}

/**
 * 1:1 Photo-faithful 2-story "NUSA KAMERA" (L2) + "ARAGON TRANSPORT" (L1) shuttle garage +
 * adjacent Stacked Sign Tower ("ARS / PAHLAWAN GADGET / NUSA KAMERA / ARAGON") & Blue-Umbrella Snack Cart
 * immediately North of Hannara (Jl. Dipati Ukur West side, z = -166.6 .. -174.6, main bay center z = -169.6).
 */
export function buildAragonNusaKameraBuilding(options: AragonNusaKameraOptions): AragonNusaKameraHandle {
  const SW_Y = options.groundY;
  const CZ = -169.6;
  const group = new THREE.Group();
  group.name = 'AragonNusaKameraBuilding';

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

  const addSignPlane = (
    parent: THREE.Object3D,
    w: number,
    h: number,
    x: number,
    y: number,
    z: number,
    mat: THREE.Material,
    rotY = Math.PI / 2
  ): THREE.Mesh => {
    const mesh = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(w, h)), mat);
    mesh.position.set(x, y, z);
    mesh.rotation.y = rotY;
    parent.add(mesh);
    return mesh;
  };

  const makeBannerMat = (
    w: number,
    h: number,
    drawFn: (ctx: CanvasRenderingContext2D, w: number, h: number) => void,
    opts?: { roughness?: number; emissiveHex?: number; emissiveIntensity?: number; doubleSide?: boolean }
  ): THREE.MeshStandardMaterial => {
    const res = makeCanvas(w, h);
    let tex: THREE.CanvasTexture | null = null;
    if (res) {
      drawFn(res.ctx, w, h);
      tex = trackTex(makeTex(res.canvas));
    }
    return trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        map: tex ?? undefined,
        roughness: opts?.roughness ?? 0.48,
        emissive: opts?.emissiveHex ?? 0x000000,
        emissiveIntensity: opts?.emissiveIntensity ?? 0,
        side: opts?.doubleSide ? THREE.DoubleSide : THREE.FrontSide,
      })
    );
  };

  // Shared materials calibrated to the 6 reference photos
  const matteBlackMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x22262b, roughness: 0.52, metalness: 0.24 }));
  const darkSteelMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x1b1f24, roughness: 0.48, metalness: 0.5 }));
  const whiteWallMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xe9ebee, roughness: 0.8 }));
  const concreteFloorMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x9aa0a6, roughness: 0.88 }));
  const darkConcreteMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x3f444c, roughness: 0.86 }));
  const maroonShutterMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x7b1d24, roughness: 0.64, metalness: 0.22 }));
  const brownTileMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x6b5344, roughness: 0.78 }));
  const rustyWhitePoleMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xc9c4b8, roughness: 0.78, metalness: 0.28 }));
  const rustPatchMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x854d27, roughness: 0.86, metalness: 0.25 }));
  const aragonRedMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xdc3535, roughness: 0.46 }));
  const darkGreenRailMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x264134, roughness: 0.56, metalness: 0.42 }));
  const silverPipeMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.34, metalness: 0.68 }));
  const trashBlackMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.36, metalness: 0.12 }));
  const greenBroomMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.72 }));
  const vanWhiteMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xf4f6f8, roughness: 0.3, metalness: 0.24 }));
  const vanGlassMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.18, metalness: 0.55 }));
  const blueUmbrellaMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x3b66c4, roughness: 0.58, side: THREE.DoubleSide })
  );
  const cartGlassMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xdbeafe, transparent: true, opacity: 0.38, roughness: 0.14, metalness: 0.3 })
  );
  const ledWhiteMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xf8fafc, emissiveIntensity: 1.3, roughness: 0.18 })
  );
  const sachetMats = [
    trackMat(new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.42 })),
    trackMat(new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.42 })),
    trackMat(new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.42 })),
    trackMat(new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.42 })),
  ];

  // =========================================================================
  // 1. L2 TOP MATTE-BLACK "NUSA KAMERA" SIGNBOARD (Photos 1, 4, 6)
  // =========================================================================
  const nusaTopSign = new THREE.Group();
  nusaTopSign.name = 'NusaKameraTopSign';

  const nusaHeaderMat = makeBannerMat(1024, 280, (ctx, w, h) => {
    ctx.fillStyle = '#22262b';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#111418';
    ctx.lineWidth = 6;
    ctx.strokeRect(3, 3, w - 6, h - 6);

    ctx.save();
    ctx.shadowColor = 'rgba(0, 0, 0, 0.6)';
    ctx.shadowBlur = 10;
    ctx.shadowOffsetX = 4;
    ctx.shadowOffsetY = 6;

    // Tilted coral-orange rounded-square camera icon on left (Photo 1!)
    ctx.save();
    ctx.translate(158, 132);
    ctx.rotate(-0.2);
    ctx.fillStyle = '#e45735';
    ctx.beginPath();
    ctx.roundRect(-64, -56, 128, 112, 24);
    ctx.fill();
    // Dark camera outline inside orange badge
    ctx.strokeStyle = '#22262b';
    ctx.lineWidth = 9;
    ctx.strokeRect(-42, -22, 84, 52);
    ctx.beginPath();
    ctx.moveTo(-20, -22);
    ctx.lineTo(-10, -38);
    ctx.lineTo(14, -38);
    ctx.lineTo(24, -22);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(4, 4, 17, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    // Bold 3D-feel white "NUSA" + coral-orange "KAMERA"
    ctx.textAlign = 'left';
    ctx.font = '900 104px "Arial Black", Arial, sans-serif';
    ctx.fillStyle = '#f1f5f9';
    ctx.fillText('NUSA', 260, 152, 290);
    ctx.fillStyle = '#e45735';
    ctx.fillText('KAMERA', 546, 152, 430);

    // Sleek raised white horizontal pill bar underneath KAMERA: "SEWA · JUAL-BELI · SERVICE"
    ctx.fillStyle = '#e2e8f0';
    ctx.beginPath();
    ctx.roundRect(458, 184, 444, 42, 10);
    ctx.fill();
    ctx.restore();

    ctx.fillStyle = '#334155';
    ctx.textAlign = 'center';
    ctx.font = '800 21px Arial, sans-serif';
    ctx.fillText('SEWA   ·   JUAL-BELI   ·   SERVICE', 680, 212, 420);
  });
  addBox(nusaTopSign, 0.24, 1.62, 5.72, -48.12, SW_Y + 7.52, CZ, matteBlackMat, true);
  addSignPlane(nusaTopSign, 5.62, 1.54, -47.99, SW_Y + 7.52, CZ, nusaHeaderMat);
  group.add(nusaTopSign);

  // =========================================================================
  // 2. L2 RECESSED BALCONY, AC COMPRESSOR, MAROON SHUTTER & GEAR PROMO (Photos 1, 2, 4, 6)
  // =========================================================================
  const nusaBalcony = new THREE.Group();
  nusaBalcony.name = 'NusaKameraBalconyAndPromo';

  addBox(nusaBalcony, 4.6, 0.16, 5.72, -50.45, SW_Y + 6.66, CZ, whiteWallMat);
  addBox(nusaBalcony, 0.24, 2.2, 0.26, -48.18, SW_Y + 5.6, -166.84, whiteWallMat);
  addBox(nusaBalcony, 0.24, 2.2, 0.26, -48.18, SW_Y + 5.6, -172.36, whiteWallMat);
  // Decorative stacked brown stone tiles on lower North column edge (Photo 1 & 2 right!)
  for (let ti = 0; ti < 5; ti += 1) {
    addBox(nusaBalcony, 0.27, 0.14, 0.28, -48.18, SW_Y + 4.62 + ti * 0.18, -172.36, brownTileMat);
  }
  // Recessed dark-maroon corrugated rolling shutter + 3 vent slits + suspended brown linear lamp
  addBox(nusaBalcony, 0.16, 2.1, 5.5, -52.45, SW_Y + 5.55, CZ, maroonShutterMat);
  for (let ri = 0; ri < 8; ri += 1) {
    addBox(nusaBalcony, 0.18, 0.03, 5.42, -52.42, SW_Y + 4.68 + ri * 0.24, CZ, darkSteelMat);
  }
  for (const vz of [-167.5, -168.1, -168.7]) {
    addBox(nusaBalcony, 0.08, 0.08, 0.22, -52.38, SW_Y + 6.42, vz, darkSteelMat);
  }
  // Suspended linear lamp housing hanging on 2 rods (Photo 1 center!)
  addBox(nusaBalcony, 0.14, 0.1, 1.35, -50.1, SW_Y + 6.18, -169.15, brownTileMat);
  addBox(nusaBalcony, 0.02, 0.42, 0.02, -50.1, SW_Y + 6.42, -168.6, darkSteelMat);
  addBox(nusaBalcony, 0.02, 0.42, 0.02, -50.1, SW_Y + 6.42, -169.7, darkSteelMat);

  // Outdoor split-AC compressor unit mounted on L-brackets at upper-right (Photo 1!)
  addBox(nusaBalcony, 0.34, 0.56, 0.78, -51.9, SW_Y + 6.18, -171.65, whiteWallMat, true);
  const acFan = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.2, 0.2, 0.04, 14)), darkSteelMat);
  acFan.rotation.z = Math.PI / 2;
  acFan.position.set(-51.72, SW_Y + 6.18, -171.55);
  nusaBalcony.add(acFan);
  for (const bz of [-171.35, -171.95]) {
    addBox(nusaBalcony, 0.42, 0.04, 0.04, -52.0, SW_Y + 5.88, bz, whiteWallMat);
  }

  // Dark charcoal "PHOTOGRAPHY VIDEOGRAPHY & RENTAL EQUIPMENT" promo banner (Photos 1 & 2)
  const nusaPromoMat = makeBannerMat(1024, 208, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, w, 0);
    g.addColorStop(0, '#1e2228');
    g.addColorStop(0.5, '#2b313a');
    g.addColorStop(1, '#1b1f25');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);

    // Top-left mini orange Nusa Kamera badge & top-right orange corner tab
    ctx.fillStyle = '#e45735';
    ctx.fillRect(28, 16, 22, 18);
    ctx.fillStyle = '#f8fafc';
    ctx.font = '800 12px Arial, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('NUSA KAMERA', 56, 30);
    ctx.fillStyle = '#e45735';
    ctx.fillRect(w - 58, 0, 26, 36);

    // Left text block
    ctx.fillStyle = '#f8fafc';
    ctx.font = '900 30px Arial, sans-serif';
    ctx.fillText('PHOTOGRAPHY', 34, 96, 240);
    ctx.fillText('VIDEOGRAPHY &', 34, 130, 240);
    ctx.fillStyle = '#94a3b8';
    ctx.font = '700 13px Arial, sans-serif';
    ctx.fillText('SUPPORT LOCAL CREATOR', 34, 154);

    // Center 4 illustrated rental gear icons (DSLR Camera, Lens, Studio Light + Boom Mic, Monitor)
    // 1. DSLR Camera
    ctx.fillStyle = '#475569';
    ctx.fillRect(298, 66, 94, 68);
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(352, 102, 26, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 4;
    ctx.stroke();
    // 2. Telephoto Lens
    ctx.fillStyle = '#334155';
    ctx.fillRect(408, 48, 54, 118);
    ctx.fillStyle = '#94a3b8';
    ctx.fillRect(412, 74, 46, 12);
    // 3. Studio LED + Boom Mic
    ctx.fillStyle = '#e2e8f0';
    ctx.beginPath();
    ctx.moveTo(486, 86);
    ctx.lineTo(568, 52);
    ctx.lineTo(568, 152);
    ctx.lineTo(486, 114);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#64748b';
    ctx.fillRect(584, 72, 16, 86);
    // 4. Field Monitor
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(622, 64, 94, 66);
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(630, 72, 78, 50);

    // Labels under gear
    ctx.fillStyle = '#cbd5e1';
    ctx.textAlign = 'center';
    ctx.font = '800 13px Arial, sans-serif';
    ctx.fillText('KAMERA', 345, 166);
    ctx.fillText('LENSA', 435, 184);
    ctx.fillText('LIGHTING & AUDIO', 540, 178);
    ctx.fillText('MONITOR', 669, 166);

    // Right text block
    ctx.textAlign = 'left';
    ctx.fillStyle = '#f8fafc';
    ctx.font = '900 32px Arial, sans-serif';
    ctx.fillText('RENTAL', 762, 102, 220);
    ctx.fillText('EQUIPMENT', 762, 138, 220);
    ctx.fillStyle = '#94a3b8';
    ctx.font = '700 13px Arial, sans-serif';
    ctx.fillText('ALL ITEM PROFESSIONAL', 762, 162);
  });
  addBox(nusaBalcony, 0.12, 1.12, 5.56, -48.22, SW_Y + 4.94, CZ, matteBlackMat);
  addSignPlane(nusaBalcony, 5.48, 1.06, -48.15, SW_Y + 4.94, CZ, nusaPromoMat);

  // 5 crisscrossing black Bandung overhead utility wires across L2
  for (const [cy, tilt] of [
    [5.65, 0.03],
    [5.8, -0.02],
    [5.94, 0.04],
    [6.1, -0.03],
    [6.25, 0.02],
  ] as const) {
    const cable = addBox(nusaBalcony, 0.015, 0.015, 6.2, -47.92, SW_Y + cy, CZ, darkSteelMat);
    cable.rotation.x = tilt;
  }
  group.add(nusaBalcony);

  // =========================================================================
  // 3. L1 SPLIT WHITE/RED "ARAGON TRANSPORT" FASCIA & RED ROUTE VALANCE (Photos 2, 3, 4, 6)
  // =========================================================================
  const aragonFascia = new THREE.Group();
  aragonFascia.name = 'AragonMainFasciaAndRouteValance';

  const aragonMainMat = makeBannerMat(1024, 240, (ctx, w, h) => {
    const splitX = Math.round(w * 0.52);
    // Left 52%: glossy white panel with iconic slanted red ARAGON + 5 speed-stripes + TRANSPORT
    ctx.fillStyle = '#f4f6f8';
    ctx.fillRect(0, 0, splitX, h);

    // Giant slanted red "A" + bold italic "RAGON"
    ctx.fillStyle = '#dc3535';
    ctx.textAlign = 'left';
    ctx.font = 'italic 900 128px Impact, "Arial Black", sans-serif';
    ctx.fillText('A', 28, 152);
    ctx.font = 'italic 900 84px Impact, "Arial Black", sans-serif';
    ctx.fillText('RAGON', 122, 126, 286);
    // Sleek red underline bar
    ctx.fillRect(108, 136, 354, 10);
    // 5 black tapered speed-stripes beside N
    ctx.fillStyle = '#1f2937';
    for (let si = 0; si < 5; si += 1) {
      ctx.fillRect(422 - si * 4, 64 + si * 13, 56 - si * 4, 7);
    }
    // Spaced dark-charcoal "T R A N S P O R T"
    ctx.fillStyle = '#1f2937';
    ctx.textAlign = 'center';
    ctx.font = '700 32px Arial, sans-serif';
    ctx.fillText('T  R  A  N  S  P  O  R  T', splitX * 0.52, 186, 380);

    // Right 48%: vibrant crimson-red contact & app panel
    ctx.fillStyle = '#dc3535';
    ctx.fillRect(splitX, 0, w - splitX, h);
    const rCx = splitX + (w - splitX) / 2;
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.font = '800 20px Arial, sans-serif';
    ctx.fillText('SHUTTLE • TRAVEL • CHARTER • PAKET & DOKUMEN', rCx, 54, w - splitX - 28);

    // Green circular WhatsApp badge + bold white phone number
    ctx.fillStyle = '#22c55e';
    ctx.beginPath();
    ctx.arc(splitX + 54, 114, 26, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 24px Arial, sans-serif';
    ctx.fillText('☎', splitX + 54, 122);

    ctx.textAlign = 'left';
    ctx.font = '900 54px "Arial Black", Arial, sans-serif';
    ctx.fillText('0811 2222 9600', splitX + 92, 132, w - splitX - 110);

    // Website + Google Play & App Store badges
    ctx.font = '700 24px Arial, sans-serif';
    ctx.fillText('www.aragontrans.com', splitX + 26, 192, 230);
    for (const [bx, label] of [
      [splitX + 270, 'Google Play'],
      [splitX + 380, 'App Store'],
    ] as const) {
      ctx.fillStyle = '#f8fafc';
      ctx.beginPath();
      ctx.roundRect(bx, 166, 98, 36, 6);
      ctx.fill();
      ctx.fillStyle = '#1e293b';
      ctx.textAlign = 'center';
      ctx.font = '800 14px Arial, sans-serif';
      ctx.fillText(label, bx + 49, 190);
    }
  });
  addBox(aragonFascia, 0.24, 1.32, 5.72, -48.12, SW_Y + 3.74, CZ, aragonRedMat, true);
  addSignPlane(aragonFascia, 5.64, 1.26, -47.99, SW_Y + 3.74, CZ, aragonMainMat);

  // Hanging Crimson-Red Route Valance Banner (bottom at SW_Y + 2.38m -> clears HiAce van roof cleanly!)
  const routeValanceMat = makeBannerMat(
    1024,
    176,
    (ctx, w, h) => {
      const g = ctx.createLinearGradient(0, 0, w, 0);
      g.addColorStop(0, '#c8232c');
      g.addColorStop(0.6, '#b91c1c');
      g.addColorStop(1, '#991b1b');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);

      // Left: angled white Toyota HiAce shuttle illustration with red Aragon A decal
      ctx.fillStyle = '#f8fafc';
      ctx.beginPath();
      ctx.roundRect(22, 34, 174, 108, 18);
      ctx.fill();
      ctx.fillStyle = '#334155';
      ctx.fillRect(36, 52, 62, 38);
      ctx.fillRect(108, 52, 76, 36);
      ctx.fillStyle = '#111827';
      ctx.beginPath();
      ctx.arc(64, 142, 16, 0, Math.PI * 2);
      ctx.arc(160, 142, 16, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#dc2626';
      ctx.font = 'italic 900 28px Arial, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('A', 142, 122);

      // Center: 2 columns of white destination routes with arrow bullets
      ctx.fillStyle = '#ffffff';
      ctx.textAlign = 'left';
      ctx.font = '900 24px Arial, sans-serif';
      const col1 = ['⇨ BOGOR', '⇨ DEPOK', '⇨ BSD SERPONG'];
      const col2 = ['⇨ PULOMAS', '⇨ TASIKMALAYA', '⇨ PURWOKERTO'];
      col1.forEach((t, idx) => ctx.fillText(t, 224, 56 + idx * 46, 185));
      col2.forEach((t, idx) => ctx.fillText(t, 422, 56 + idx * 46, 185));

      // Right: rounded dark-charcoal bulleted info box + circular "24 HOURS" seal
      ctx.fillStyle = '#1f242b';
      ctx.strokeStyle = '#e2e8f0';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(628, 22, 372, 134, 14);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#f8fafc';
      ctx.font = '700 14px Arial, sans-serif';
      ctx.fillText('• PERJALANAN LANGSUNG KE OUTLET TUJUAN', 644, 52, 290);
      ctx.fillText('• PHYSICAL DISTANCING - JARAK ANTAR KURSI', 644, 80, 290);
      ctx.fillText('• MUDAH BOOKING ONLINE VIA APLIKASI', 644, 108, 290);
      ctx.fillText('• DAFTAR MEMBER - BANYAK KEUNTUNGAN', 644, 136, 290);

      // 24 HOURS badge top-right of info box
      ctx.fillStyle = '#dc2626';
      ctx.beginPath();
      ctx.arc(964, 52, 26, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.textAlign = 'center';
      ctx.font = '900 16px Arial, sans-serif';
      ctx.fillText('24', 964, 50);
      ctx.font = '700 9px Arial, sans-serif';
      ctx.fillText('HOURS', 964, 64);
    },
    { doubleSide: true }
  );
  addSignPlane(aragonFascia, 5.64, 0.72, -47.94, SW_Y + 2.74, CZ, routeValanceMat);
  group.add(aragonFascia);

  // =========================================================================
  // 4. OPEN SHUTTLE GARAGE, 2ND REAR VAN, "PARKIR KHUSUS" STAND & BROOM (Photos 3, 4, 6)
  // =========================================================================
  const garageGroup = new THREE.Group();
  garageGroup.name = 'AragonShuttleGarageAndForecourt';

  addBox(garageGroup, 8.8, 0.08, 5.72, -51.6, SW_Y + 0.02, CZ, concreteFloorMat);
  addBox(garageGroup, 6.8, 0.12, 5.72, -52.4, SW_Y + 3.12, CZ, whiteWallMat);
  for (const lz of [-168.3, -170.9]) {
    addBox(garageGroup, 3.4, 0.04, 0.18, -52.2, SW_Y + 3.04, lz, ledWhiteMat);
  }
  addBox(garageGroup, 6.8, 3.1, 0.14, -52.4, SW_Y + 1.55, -166.74, maroonShutterMat);
  addBox(garageGroup, 6.8, 3.1, 0.14, -52.4, SW_Y + 1.55, -172.46, darkConcreteMat);
  // Rear dispatch office glass wall + glowing Aragon timetable lightbox + reception counter
  addBox(garageGroup, 0.18, 3.2, 5.72, -55.85, SW_Y + 1.6, CZ, darkConcreteMat);
  addBox(garageGroup, 0.9, 1.0, 2.2, -54.8, SW_Y + 0.5, -170.6, whiteWallMat, true);
  addBox(garageGroup, 0.05, 0.24, 2.2, -54.34, SW_Y + 0.85, -170.6, aragonRedMat);
  const dispatchMat = makeBannerMat(
    512,
    160,
    (ctx, w, h) => {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#dc3535';
      ctx.fillRect(0, 0, w, 54);
      ctx.textAlign = 'center';
      ctx.fillStyle = '#ffffff';
      ctx.font = '900 30px Arial, sans-serif';
      ctx.fillText('ARAGON SHUTTLE', w / 2, 38);
      ctx.fillStyle = '#1e293b';
      ctx.font = '800 22px Arial, sans-serif';
      ctx.fillText('COUNTER DIPATI UKUR • BANDUNG', w / 2, 102);
      ctx.fillStyle = '#dc3535';
      ctx.fillText('0811 2222 9600 • 24 JAM', w / 2, 138);
    },
    { emissiveHex: 0x2b1212, emissiveIntensity: 0.45 }
  );
  addSignPlane(garageGroup, 2.8, 0.92, -55.7, SW_Y + 2.25, -170.6, dispatchMat);

  // Second white Aragon shuttle van parked deeper inside the dark South-rear garage bay (Photo 3 left!)
  addBox(garageGroup, 2.4, 1.88, 1.72, -54.0, SW_Y + 1.15, -168.4, vanWhiteMat, true);
  addBox(garageGroup, 0.12, 0.72, 1.56, -52.78, SW_Y + 1.56, -168.4, vanGlassMat);
  addBox(garageGroup, 0.06, 0.12, 1.2, -52.78, SW_Y + 1.98, -168.4, aragonRedMat);

  // Small red-and-white "PARKIR KHUSUS" metal pole stand sign (Photo 3 & 4 left beside HiAce!)
  const parkirMat = makeBannerMat(
    192,
    256,
    (ctx, w, h) => {
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(0, 0, w, 92);
      ctx.textAlign = 'center';
      ctx.fillStyle = '#ffffff';
      ctx.font = '900 32px Arial, sans-serif';
      ctx.fillText('PARKIR', w / 2, 42);
      ctx.fillText('KHUSUS', w / 2, 78);
      ctx.fillStyle = '#dc3535';
      ctx.fillRect(10, 102, w - 20, h - 114);
      ctx.fillStyle = '#ffffff';
      ctx.font = '800 22px Arial, sans-serif';
      ctx.fillText('ARAGON', w / 2, 165);
      ctx.fillText('SHUTTLE', w / 2, 200);
    },
    { doubleSide: true }
  );
  addBox(garageGroup, 0.36, 0.03, 0.04, -47.65, SW_Y + 0.02, -167.25, silverPipeMat);
  addBox(garageGroup, 0.04, 0.03, 0.36, -47.65, SW_Y + 0.02, -167.25, silverPipeMat);
  addBox(garageGroup, 0.03, 0.78, 0.03, -47.65, SW_Y + 0.4, -167.25, silverPipeMat);
  addSignPlane(garageGroup, 0.34, 0.44, -47.65, SW_Y + 0.62, -167.25, parkirMat, Math.PI / 2 - 0.18);

  // Glossy black tied trash sack beside PARKIR KHUSUS stand + green broom leaning at North jamb
  const southTrashBag = new THREE.Mesh(trackGeo(new THREE.IcosahedronGeometry(0.32, 1)), trashBlackMat);
  southTrashBag.position.set(-47.65, SW_Y + 0.28, -166.92);
  garageGroup.add(southTrashBag);
  const broomHandle = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.014, 0.014, 1.15, 6)), silverPipeMat);
  broomHandle.position.set(-48.2, SW_Y + 0.62, -172.28);
  broomHandle.rotation.z = 0.08;
  garageGroup.add(broomHandle);
  addBox(garageGroup, 0.06, 0.14, 0.24, -48.24, SW_Y + 0.08, -172.28, greenBroomMat);

  // Vertical grey utility/drainage pipes along North jamb
  const northPipe = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.055, 0.055, 6.2, 8)), darkConcreteMat);
  northPipe.position.set(-47.95, SW_Y + 3.1, -172.48);
  garageGroup.add(northPipe);
  group.add(garageGroup);

  // =========================================================================
  // 5. STACKED SIGN TOWER (ARS / PAHLAWAN GADGET / NUSA KAMERA / ARAGON) + BLUE-UMBRELLA SNACK CART (Photos 5 & 6)
  // =========================================================================
  const towerAndCart = new THREE.Group();
  towerAndCart.name = 'AragonStackedSignTowerAndSnackCart';

  // Rear L2/L3 white balconies with dark-green iron balustrades set back (x = -54.8) so front gang mouth has 100% open sky!
  for (const by of [4.4, 7.2]) {
    addBox(towerAndCart, 2.2, 0.22, 1.95, -54.8, SW_Y + by, -173.6, whiteWallMat);
    addBox(towerAndCart, 0.04, 0.04, 1.9, -53.75, SW_Y + by + 0.96, -173.6, darkGreenRailMat);
    for (let rz = -172.75; rz >= -174.45; rz -= 0.18) {
      addBox(towerAndCart, 0.03, 0.92, 0.03, -53.75, SW_Y + by + 0.5, rz, darkGreenRailMat);
    }
  }

  // Tall weathered rusty-white steel vertical pipe pole on South mouth of gang (Photo 5, 6 & Gang Photo!)
  const mainPole = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.095, 0.105, 8.4, 12)), rustyWhitePoleMat);
  mainPole.position.set(-47.38, SW_Y + 4.2, -173.02);
  mainPole.castShadow = true;
  towerAndCart.add(mainPole);
  // Rusty weld rings & horizontal mounting brackets
  for (const ry of [1.8, 2.88, 4.22, 5.75, 7.25]) {
    const collar = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.115, 0.115, 0.16, 10)), rustPatchMat);
    collar.position.set(-47.38, SW_Y + ry, -173.02);
    towerAndCart.add(collar);
  }

  // 4 Double-Sided Photo-Faithful Stacked Lightboxes (bottom clears SW_Y + 2.34m above gang walkway!)
  const addStackedLightbox = (
    yCenter: number,
    height: number,
    cw: number,
    ch: number,
    drawFn: (ctx: CanvasRenderingContext2D, w: number, h: number) => void
  ) => {
    addBox(towerAndCart, 0.06, 0.06, 0.22, -47.38, SW_Y + yCenter, -173.08, rustyWhitePoleMat);
    addBox(towerAndCart, 1.34, height, 0.18, -48.03, SW_Y + yCenter, -173.12, darkSteelMat, true);
    const mat = makeBannerMat(cw, ch, drawFn);
    addSignPlane(towerAndCart, 1.28, height - 0.06, -48.03, SW_Y + yCenter, -173.02, mat, 0);
    addSignPlane(towerAndCart, 1.28, height - 0.06, -48.03, SW_Y + yCenter, -173.22, mat, Math.PI);
  };

  // Box 1 (Top): ARS COMMUNICATION (silver-grey)
  addStackedLightbox(7.25, 1.05, 384, 256, (ctx, w, h) => {
    ctx.fillStyle = '#d4d8dd';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 8;
    ctx.strokeRect(4, 4, w - 8, h - 8);
    ctx.fillStyle = '#475569';
    ctx.textAlign = 'center';
    ctx.font = '900 108px Arial, sans-serif';
    ctx.fillText('ARS', w / 2, 140);
    ctx.font = '800 32px Arial, sans-serif';
    ctx.fillText('COMMUNICATION', w / 2, 198, 340);
  });

  // Box 2: PAHLAWAN GADGET DI LANTAI 2 + SAMEDAY SERVICE SPECIALIST* (Photo 5!)
  addStackedLightbox(5.75, 1.52, 384, 384, (ctx, w, h) => {
    // Upper 58%: matte dark charcoal
    ctx.fillStyle = '#22262b';
    ctx.fillRect(0, 0, w, h * 0.58);
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'left';
    ctx.font = '900 50px "Arial Black", Arial, sans-serif';
    ctx.fillText('PAHLAWAN', 22, 82, 236);
    ctx.fillText('GADGET', 22, 134, 210);
    // Yellow highlight pill "DI LANTAI 2"
    ctx.fillStyle = '#facc15';
    ctx.fillRect(22, 152, 196, 48);
    ctx.fillStyle = '#111827';
    ctx.textAlign = 'center';
    ctx.font = '900 30px Arial, sans-serif';
    ctx.fillText('DI LANTAI 2', 120, 186);
    // Bold red upward-left arrow on right
    ctx.fillStyle = '#dc2626';
    ctx.font = '900 108px Arial, sans-serif';
    ctx.fillText('↖', 318, 154);

    // Lower 42%: crisp white SAMEDAY SERVICE SPECIALIST*
    ctx.fillStyle = '#f1f5f9';
    ctx.fillRect(0, h * 0.58, w, h * 0.42);
    ctx.textAlign = 'left';
    ctx.fillStyle = '#1e293b';
    ctx.font = '900 30px Arial, sans-serif';
    ctx.fillText('SAMEDAY', 22, 272);
    ctx.fillStyle = '#dc2626';
    ctx.fillText('SERVICE', 22, 308);
    ctx.fillStyle = '#1e293b';
    ctx.fillText('SPECIALIST*', 22, 344);
    // Red circular rating badge on right
    ctx.fillStyle = '#dc2626';
    ctx.beginPath();
    ctx.arc(308, 286, 30, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.font = '900 18px Arial, sans-serif';
    ctx.fillText('★ 4.9', 308, 293);
  });

  // Box 3: NUSA KAMERA • KAMI ADA DI LANTAI 2 (Photo 5!)
  addStackedLightbox(4.22, 1.08, 384, 224, (ctx, w, h) => {
    ctx.fillStyle = '#22262b';
    ctx.fillRect(0, 0, w, h);
    // Right off-white angled panel
    ctx.fillStyle = '#e5e7eb';
    ctx.beginPath();
    ctx.moveTo(w * 0.65, 0);
    ctx.lineTo(w, 0);
    ctx.lineTo(w, h);
    ctx.lineTo(w * 0.6, h);
    ctx.closePath();
    ctx.fill();
    // Left: white camera icon + NUSA KAMERA + subtitle
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 5;
    ctx.strokeRect(22, 76, 48, 36);
    ctx.beginPath();
    ctx.arc(46, 94, 10, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'left';
    ctx.font = '900 36px Arial, sans-serif';
    ctx.fillText('NUSA', 82, 92);
    ctx.fillText('KAMERA', 82, 130, 146);
    ctx.fillStyle = '#cbd5e1';
    ctx.font = '700 12px Arial, sans-serif';
    ctx.fillText('SEWA · JUAL-BELI · SERVICE', 22, 168);
    // Right text: KAMI ADA DI LANTAI 2
    ctx.fillStyle = '#1e293b';
    ctx.textAlign = 'center';
    ctx.font = '900 22px Arial, sans-serif';
    ctx.fillText('KAMI', 316, 78);
    ctx.fillText('ADA DI', 316, 106);
    ctx.fillStyle = '#94a3b8';
    ctx.font = '900 26px Arial, sans-serif';
    ctx.fillText('LANTAI 2', 316, 142);
  });

  // Box 4 (Bottom): ARAGON TRANSPORT • 0811 2222 9600 (Photo 5!)
  addStackedLightbox(2.88, 1.08, 384, 224, (ctx, w, h) => {
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#dc3535';
    ctx.textAlign = 'left';
    ctx.font = 'italic 900 58px Impact, Arial, sans-serif';
    ctx.fillText('ARAGON', 34, 78, 260);
    ctx.fillRect(34, 84, 268, 5);
    ctx.fillStyle = '#1e293b';
    for (let si = 0; si < 4; si += 1) {
      ctx.fillRect(306 - si * 3, 38 + si * 11, 42, 6);
    }
    ctx.textAlign = 'center';
    ctx.font = '700 20px Arial, sans-serif';
    ctx.fillText('T R A N S P O R T', w / 2, 112);
    // Green WA icon + bold dark phone number
    ctx.fillStyle = '#22c55e';
    ctx.beginPath();
    ctx.arc(46, 150, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#111827';
    ctx.font = '900 32px Arial, sans-serif';
    ctx.fillText('0811 2222 9600', w / 2 + 16, 160, 290);
    ctx.fillStyle = '#475569';
    ctx.font = '700 16px Arial, sans-serif';
    ctx.fillText('www.aragontrans.com', w / 2, 198);
  });

  // Blue-Umbrella Street Sachet/Snack Cart tucked cleanly on South mouth edge (leaves z = -173.4 .. -174.38 open!)
  const cartX = -47.92;
  const cartZ = -173.02;
  addBox(towerAndCart, 0.62, 0.56, 0.68, cartX, SW_Y + 0.42, cartZ, silverPipeMat, true);
  addBox(towerAndCart, 0.58, 0.48, 0.64, cartX, SW_Y + 0.94, cartZ, cartGlassMat);
  // 4 dark rubber caster wheels
  for (const [wx, wz] of [
    [-0.24, -0.28],
    [0.24, -0.28],
    [-0.24, 0.28],
    [0.24, 0.28],
  ] as const) {
    const wheel = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.08, 0.08, 0.05, 8)), darkSteelMat);
    wheel.rotation.x = Math.PI / 2;
    wheel.position.set(cartX + wx, SW_Y + 0.08, cartZ + wz);
    towerAndCart.add(wheel);
  }
  // Colorful hanging instant-coffee/snack sachet rows draped across front of cart
  for (let row = 0; row < 2; row += 1) {
    for (let si = 0; si < 5; si += 1) {
      addBox(
        towerAndCart,
        0.025,
        0.13,
        0.095,
        cartX + 0.32,
        SW_Y + 1.06 - row * 0.16,
        cartZ - 0.22 + si * 0.11,
        sachetMats[(si + row) % sachetMats.length]
      );
    }
  }
  // 2 glass snack jars on top of cart
  for (const jz of [cartZ - 0.14, cartZ + 0.14]) {
    const jar = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.085, 0.085, 0.24, 10)), cartGlassMat);
    jar.position.set(cartX - 0.06, SW_Y + 1.3, jz);
    towerAndCart.add(jar);
  }
  // Bright royal-blue 8-ribbed octagonal street umbrella tilted slightly over cart
  const umbPole = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.025, 0.025, 2.05, 8)), darkSteelMat);
  umbPole.position.set(cartX, SW_Y + 1.15, cartZ);
  towerAndCart.add(umbPole);
  const umbCanopy = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.85, 0.32, 8)), blueUmbrellaMat);
  umbCanopy.position.set(cartX + 0.04, SW_Y + 2.15, cartZ);
  umbCanopy.rotation.z = -0.06;
  umbCanopy.castShadow = true;
  towerAndCart.add(umbCanopy);

  group.add(towerAndCart);

  // =========================================================================
  // 6. WALKABLE OPEN-SKY GANG KECIL BESIDE NUSA KAMERA (z = -172.6 .. -174.6, x = -47.2 .. -58.6)
  // =========================================================================
  const gangKecil = new THREE.Group();
  gangKecil.name = 'NusaKameraGangKecil';

  // Weathered concrete alley floor + slab seam joints + shallow South gutter trim
  addBox(gangKecil, 11.6, 0.06, 2.0, -53.0, SW_Y + 0.01, -173.6, concreteFloorMat);
  for (let gx = -48.4; gx >= -58.0; gx -= 1.6) {
    addBox(gangKecil, 0.03, 0.065, 1.92, gx, SW_Y + 0.012, -173.6, darkConcreteMat);
  }
  addBox(gangKecil, 11.2, 0.05, 0.12, -53.2, SW_Y + 0.025, -172.76, darkConcreteMat);

  // Weathered mossy/stained South alley wall with dark graffiti tags near base (Gang Photo!)
  const mossyAlleyWallMat = (() => {
    const res = makeCanvas(512, 256);
    let tex: THREE.CanvasTexture | null = null;
    if (res) {
      const { ctx } = res;
      ctx.fillStyle = '#8b8d87';
      ctx.fillRect(0, 0, 512, 256);
      // Moss & water-stain vertical streaks
      for (let i = 0; i < 28; i += 1) {
        const x = (i * 41) % 500;
        ctx.fillStyle = i % 3 === 0 ? 'rgba(65, 78, 52, 0.28)' : 'rgba(42, 44, 40, 0.22)';
        ctx.fillRect(x, 0, 14 + (i % 18), 180 + (i % 76));
      }
      // Subtle lower-wall black spray-paint street graffiti scrawl (Gang Photo!)
      ctx.strokeStyle = 'rgba(20, 22, 26, 0.72)';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(46, 214);
      ctx.bezierCurveTo(68, 182, 92, 234, 118, 198);
      ctx.bezierCurveTo(138, 174, 162, 228, 192, 206);
      ctx.stroke();
      ctx.font = 'italic 900 26px Arial, sans-serif';
      ctx.fillStyle = 'rgba(22, 24, 28, 0.65)';
      ctx.fillText('DKR', 228, 218);
      tex = trackTex(makeTex(res.canvas, 3, 1, true));
    }
    return trackMat(new THREE.MeshStandardMaterial({ color: 0xffffff, map: tex ?? undefined, roughness: 0.92 }));
  })();
  addBox(gangKecil, 11.0, 3.2, 0.14, -53.15, SW_Y + 1.6, -172.72, mossyAlleyWallMat);
  // Weathered North alley wall (x = -48.0 .. -58.6)
  addBox(gangKecil, 10.6, 3.2, 0.14, -53.3, SW_Y + 1.6, -174.54, mossyAlleyWallMat);

  // Vendor white plastic stool (kursi bakso plastik putih) + white bucket + hanging black bag on South wall (Gang Photo!)
  const stoolX = -48.58;
  const stoolZ = -173.02;
  addBox(gangKecil, 0.3, 0.04, 0.3, stoolX, SW_Y + 0.44, stoolZ, whiteWallMat);
  for (const [lx, lz] of [
    [-0.12, -0.12],
    [0.12, -0.12],
    [-0.12, 0.12],
    [0.12, 0.12],
  ] as const) {
    addBox(gangKecil, 0.032, 0.44, 0.032, stoolX + lx, SW_Y + 0.22, stoolZ + lz, whiteWallMat);
  }
  const smallBucket = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.1, 0.085, 0.24, 10)), whiteWallMat);
  smallBucket.position.set(-48.92, SW_Y + 0.12, -172.96);
  gangKecil.add(smallBucket);
  const hangingBag = new THREE.Mesh(trackGeo(new THREE.IcosahedronGeometry(0.14, 1)), trashBlackMat);
  hangingBag.position.set(-48.28, SW_Y + 1.05, -172.84);
  hangingBag.scale.set(0.85, 1.25, 0.65);
  gangKecil.add(hangingBag);

  // Faded pale-cream mini metal signboard + faded blue "CANTIK" hanging alley banner on South wall (Gang Photo!)
  const paleAlleySignMat = makeBannerMat(256, 144, (ctx, w, h) => {
    ctx.fillStyle = '#d6d2bc';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 8;
    ctx.strokeRect(4, 4, w - 8, h - 8);
    ctx.fillStyle = '#9a8f6a';
    ctx.textAlign = 'center';
    ctx.font = '800 28px Arial, sans-serif';
    ctx.fillText('SALON & KOST', w / 2, 68);
    ctx.font = '700 22px Arial, sans-serif';
    ctx.fillText('← MASUK GANG', w / 2, 108);
  });
  addBox(gangKecil, 0.74, 0.46, 0.05, -49.55, SW_Y + 2.48, -172.82, darkSteelMat);
  addSignPlane(gangKecil, 0.7, 0.42, -49.55, SW_Y + 2.48, -172.85, paleAlleySignMat, Math.PI);

  const cantikBannerMat = makeBannerMat(
    256,
    192,
    (ctx, w, h) => {
      const g = ctx.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, '#1e3a5f');
      g.addColorStop(1, '#2b6cb0');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#e2e8f0';
      ctx.textAlign = 'center';
      ctx.font = '900 44px Arial, sans-serif';
      ctx.fillText('CANTIK', w / 2, 74);
      ctx.fillStyle = '#bae6fd';
      ctx.font = '700 20px Arial, sans-serif';
      ctx.fillText('SALON & LAUNDRY', w / 2, 118);
      ctx.fillStyle = '#fde68a';
      ctx.font = '800 18px Arial, sans-serif';
      ctx.fillText('DI DALAM GANG 30M', w / 2, 158);
    },
    { doubleSide: true }
  );
  addSignPlane(gangKecil, 0.68, 0.54, -49.55, SW_Y + 1.9, -172.84, cantikBannerMat, Math.PI);

  // North alley mouth: weathered square concrete utility-pole plinth + twin galvanized poles + overhead cable spiderweb (Gang Photo bottom-right!)
  addBox(gangKecil, 0.42, 0.46, 0.42, -47.46, SW_Y + 0.23, -174.52, darkConcreteMat, true);
  for (const px of [-47.42, -47.52]) {
    const uPole = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.052, 0.06, 7.4, 8)), silverPipeMat);
    uPole.position.set(px, SW_Y + 4.0, -174.52);
    gangKecil.add(uPole);
  }
  for (let wi = 0; wi < 8; wi += 1) {
    const wire = addBox(
      gangKecil,
      0.014,
      0.014,
      2.15,
      -47.65 - wi * 0.85,
      SW_Y + 3.65 + (wi % 4) * 0.48,
      -173.6,
      darkSteelMat
    );
    wire.rotation.y = (wi % 2 === 0 ? 1 : -1) * 0.24;
  }

  // North wall residential wooden side-door, white PLN kWh meter box & warm kampung alley wall lantern
  addBox(gangKecil, 0.92, 2.08, 0.1, -53.8, SW_Y + 1.04, -174.45, brownTileMat);
  addBox(gangKecil, 0.24, 0.34, 0.14, -51.2, SW_Y + 1.75, -174.44, whiteWallMat);
  addBox(gangKecil, 0.22, 0.14, 0.22, -55.0, SW_Y + 2.55, -174.38, darkSteelMat);
  addBox(gangKecil, 0.16, 0.1, 0.16, -55.0, SW_Y + 2.46, -174.38, ledWhiteMat);

  // Far-West alley end dark-green iron lattice gate & "GANG KOST" mini sign (x = -58.6)
  addBox(gangKecil, 0.2, 2.6, 0.2, -58.6, SW_Y + 1.3, -172.72, concreteFloorMat);
  addBox(gangKecil, 0.2, 2.6, 0.2, -58.6, SW_Y + 1.3, -174.48, concreteFloorMat);
  addBox(gangKecil, 0.08, 0.08, 1.85, -58.6, SW_Y + 2.35, -173.6, darkGreenRailMat);
  addBox(gangKecil, 0.08, 0.08, 1.85, -58.6, SW_Y + 0.18, -173.6, darkGreenRailMat);
  for (let gz = -172.85; gz >= -174.35; gz -= 0.19) {
    addBox(gangKecil, 0.04, 2.2, 0.04, -58.6, SW_Y + 1.26, gz, darkGreenRailMat);
  }
  const gangGateSignMat = makeBannerMat(256, 96, (ctx, w, h) => {
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#1e3a8a';
    ctx.fillRect(0, 0, w, 46);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 26px Arial, sans-serif';
    ctx.fillText('GANG KOST', w / 2, 32);
    ctx.fillStyle = '#1e293b';
    ctx.font = '800 18px Arial, sans-serif';
    ctx.fillText('TAMU HARAP LAPOR', w / 2, 76);
  });
  addSignPlane(gangKecil, 0.92, 0.34, -58.52, SW_Y + 2.58, -173.6, gangGateSignMat);

  group.add(gangKecil);

  const dispose = () => {
    geometries.forEach((g) => g.dispose());
    materials.forEach((m) => m.dispose());
    textures.forEach((t) => t.dispose());
  };

  return { group, dispose };
}
