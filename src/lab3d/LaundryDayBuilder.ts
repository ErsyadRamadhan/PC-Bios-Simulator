import * as THREE from 'three';

export interface LaundryDayOptions {
  groundY: number;
}

export interface LaundryDayHandle {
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
 * 1:1 Photo-faithful walk-in "LaundryDay • PICK UP DELIVERY SERVICE" shop
 * immediately North of REZ Haircut & Shaves (Jl. Dipati Ukur West side, z = -200.4 .. -206.0, center z = -203.2).
 */
export function buildLaundryDayBuilding(options: LaundryDayOptions): LaundryDayHandle {
  const SW_Y = options.groundY;
  const CZ = -203.2;
  const group = new THREE.Group();
  group.name = 'LaundryDayBuilding';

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

  // Shared materials calibrated to all 3 reference photos
  const whiteSignMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xf1f5f8, roughness: 0.36, metalness: 0.12 }));
  const cobaltRimMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x164194, roughness: 0.34, metalness: 0.22 }));
  const washerSkyBlueMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x62a8e5, roughness: 0.32, metalness: 0.14 }));
  const washerLimeMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x7cb342, roughness: 0.38 }));
  const darkSteelMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x1d2228, roughness: 0.52, metalness: 0.46 }));
  const silverSteelMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.32, metalness: 0.7 }));
  const tealGateMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x2b6b78, roughness: 0.56, metalness: 0.34 }));
  const slateBlueStoolMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x3b6588, roughness: 0.46 }));
  const creamPanelMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xd6c7a9, roughness: 0.72 }));
  const terracottaFloorMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x7a5742, roughness: 0.62 }));
  const whiteBagMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xe2e8f0, transparent: true, opacity: 0.86, roughness: 0.42 })
  );
  const ledWhiteMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xf8fafc, emissiveIntensity: 1.35, roughness: 0.18 })
  );

  // Procedural corrugated zinc roof & awning textures
  const corrugZincMat = (() => {
    const res = makeCanvas(256, 64);
    let tex: THREE.CanvasTexture | null = null;
    if (res) {
      const { ctx } = res;
      ctx.fillStyle = '#a4aab0';
      ctx.fillRect(0, 0, 256, 64);
      for (let x = 0; x < 256; x += 14) {
        ctx.fillStyle = x % 28 === 0 ? 'rgba(48, 52, 58, 0.32)' : 'rgba(255, 255, 255, 0.34)';
        ctx.fillRect(x, 0, 6, 64);
      }
      tex = trackTex(makeTex(res.canvas, 3, 1, true));
    }
    return trackMat(
      new THREE.MeshStandardMaterial({ color: 0xffffff, map: tex ?? undefined, roughness: 0.66, metalness: 0.32 })
    );
  })();

  // Procedural mottled weathered concrete apron texture (Photo 3!)
  const mottledConcreteMat = (() => {
    const res = makeCanvas(256, 256);
    let tex: THREE.CanvasTexture | null = null;
    if (res) {
      const { ctx } = res;
      ctx.fillStyle = '#8b8f94';
      ctx.fillRect(0, 0, 256, 256);
      for (let i = 0; i < 18; i += 1) {
        ctx.fillStyle = i % 2 === 0 ? 'rgba(65, 68, 72, 0.22)' : 'rgba(185, 188, 192, 0.24)';
        ctx.beginPath();
        ctx.arc((i * 53) % 240, (i * 71) % 240, 18 + (i % 24), 0, Math.PI * 2);
        ctx.fill();
      }
      tex = trackTex(makeTex(res.canvas, 2, 2, true));
    }
    return trackMat(new THREE.MeshStandardMaterial({ color: 0xffffff, map: tex ?? undefined, roughness: 0.9 }));
  })();

  // =========================================================================
  // 1. 3D STADIUM/PILL "LaundryDay" SIGNBOARD + 3D WASHING MACHINE MASCOT + SLOPED ROOF (Photos 1 & 2)
  // =========================================================================
  const pillSignGroup = new THREE.Group();
  pillSignGroup.name = 'LaundryDayPillSignAndRoof';

  // Iconic 3D stadium/pill signboard: center white box + 2 semicircular end caps + raised cobalt-blue trim bands
  addBox(pillSignGroup, 0.28, 1.12, 4.12, -48.25, SW_Y + 3.68, CZ, whiteSignMat, true);
  addBox(pillSignGroup, 0.32, 0.08, 4.12, -48.24, SW_Y + 4.22, CZ, cobaltRimMat);
  addBox(pillSignGroup, 0.32, 0.08, 4.12, -48.24, SW_Y + 3.14, CZ, cobaltRimMat);
  for (const capZ of [-201.14, -205.26]) {
    const capOuter = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.58, 0.58, 0.28, 18)), cobaltRimMat);
    capOuter.rotation.z = Math.PI / 2;
    capOuter.position.set(-48.26, SW_Y + 3.68, capZ);
    const capInner = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.5, 0.5, 0.28, 18)), whiteSignMat);
    capInner.rotation.z = Math.PI / 2;
    capInner.position.set(-48.25, SW_Y + 3.68, capZ);
    pillSignGroup.add(capOuter, capInner);
  }

  // 3D Protruding Sky-Blue Washing Machine Icon with Bright Lime-Green Top Control Panel & Drum Porthole (Photo 1 & 2!)
  const wmZ = -201.55;
  addBox(pillSignGroup, 0.14, 0.88, 0.82, -48.06, SW_Y + 3.68, wmZ, washerSkyBlueMat, true);
  addBox(pillSignGroup, 0.15, 0.24, 0.82, -48.06, SW_Y + 4.2, wmZ, washerLimeMat, true);
  for (const bz of [wmZ - 0.26, wmZ - 0.14, wmZ + 0.22]) {
    addBox(pillSignGroup, 0.17, 0.07, 0.07, -48.05, SW_Y + 4.22, bz, whiteSignMat);
  }
  const wmRing = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.24, 0.045, 8, 18)), cobaltRimMat);
  wmRing.rotation.y = Math.PI / 2;
  wmRing.position.set(-47.98, SW_Y + 3.66, wmZ);
  const wmDrum = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.22, 0.22, 0.04, 16)), silverSteelMat);
  wmDrum.rotation.z = Math.PI / 2;
  wmDrum.position.set(-48.0, SW_Y + 3.66, wmZ);
  pillSignGroup.add(wmRing, wmDrum);

  // Main front wordmark canvas beside the 3D washing machine icon
  const wordmarkMat = makeBannerMat(768, 192, (ctx, w, h) => {
    ctx.fillStyle = '#f1f5f8';
    ctx.fillRect(0, 0, w, h);
    ctx.save();
    ctx.shadowColor = 'rgba(22, 65, 148, 0.42)';
    ctx.shadowBlur = 6;
    ctx.shadowOffsetX = 3;
    ctx.shadowOffsetY = 4;
    ctx.textAlign = 'center';
    ctx.fillStyle = '#62a8e5';
    ctx.strokeStyle = '#1e40af';
    ctx.lineWidth = 4;
    ctx.font = '900 104px "Arial Rounded MT Bold", "Arial Black", sans-serif';
    ctx.strokeText('LaundryDay', w / 2, 114, w - 36);
    ctx.fillText('LaundryDay', w / 2, 114, w - 36);
    ctx.restore();

    ctx.fillStyle = '#1d4ed8';
    ctx.textAlign = 'center';
    ctx.font = '900 40px "Arial Black", Arial, sans-serif';
    ctx.fillText('PICK UP DELIVERY SERVICE', w / 2, 168, w - 42);
  });
  addSignPlane(pillSignGroup, 3.05, 0.92, -48.095, SW_Y + 3.68, -203.65, wordmarkMat);

  // Sloped corrugated galvanized zinc roof behind sign + rear upper parapet wall + mounted AC compressor + overhead wires
  const slopedRoof = addBox(pillSignGroup, 5.8, 0.12, 5.6, -51.6, SW_Y + 4.35, CZ, corrugZincMat, true);
  slopedRoof.rotation.z = -0.22;
  addBox(pillSignGroup, 0.24, 2.4, 5.5, -54.55, SW_Y + 4.2, CZ, whiteSignMat);
  addBox(pillSignGroup, 0.34, 0.56, 0.78, -54.24, SW_Y + 4.95, -204.2, whiteSignMat);
  for (const abz of [-203.9, -204.5]) {
    addBox(pillSignGroup, 0.32, 0.05, 0.05, -54.32, SW_Y + 4.64, abz, darkSteelMat);
  }
  const acFan = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.18, 0.18, 0.04, 12)), darkSteelMat);
  acFan.rotation.z = Math.PI / 2;
  acFan.position.set(-54.06, SW_Y + 4.95, -204.1);
  pillSignGroup.add(acFan);
  for (const [cy, tilt] of [
    [4.45, 0.04],
    [4.72, -0.03],
    [5.05, 0.02],
  ] as const) {
    const wire = addBox(pillSignGroup, 0.014, 0.014, 5.56, -48.4, SW_Y + cy, CZ, darkSteelMat);
    wire.rotation.x = tilt;
  }
  group.add(pillSignGroup);

  // =========================================================================
  // 2. CORRUGATED AWNING & FULL-WIDTH "LAUNDRY KILOAN 5000/kg" PROMO BANNER (Photos 1 & 3)
  // =========================================================================
  const awningAndBanner = new THREE.Group();
  awningAndBanner.name = 'LaundryDayAwningAndPromoBanner';

  const awning = addBox(awningAndBanner, 3.25, 0.06, 5.58, -48.77, SW_Y + 2.96, CZ, corrugZincMat, true);
  awning.rotation.z = -0.08;

  // Full-width hanging double-sided "Satukan Semangat Jaga Kebersihan • Laundry Kiloan 5000/kg" promo banner (Photo 3!)
  const promoBannerMat = makeBannerMat(
    1024,
    256,
    (ctx, w, h) => {
      // Sky-blue upper gradient + bright green sunny grass meadow lower half
      const sky = ctx.createLinearGradient(0, 0, 0, h * 0.55);
      sky.addColorStop(0, '#dbeafe');
      sky.addColorStop(1, '#bae6fd');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, w, h * 0.55);
      const grass = ctx.createLinearGradient(0, h * 0.48, 0, h - 34);
      grass.addColorStop(0, '#84cc16');
      grass.addColorStop(1, '#15803d');
      ctx.fillStyle = grass;
      ctx.fillRect(0, h * 0.48, w, h * 0.52 - 34);

      // Left: 2 cheerful illustrated Indonesian kids + "Satukan Semangat Jaga Kebersihan"
      for (const [kx, shirt] of [
        [34, '#b45309'],
        [88, '#ef4444'],
      ] as const) {
        ctx.fillStyle = '#fed7aa';
        ctx.beginPath();
        ctx.arc(kx, 68, 16, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = shirt;
        ctx.fillRect(kx - 14, 86, 28, 56);
        ctx.fillStyle = '#f8fafc';
        ctx.fillRect(kx - 14, 142, 28, 34);
      }
      ctx.textAlign = 'left';
      ctx.fillStyle = '#15803d';
      ctx.font = '900 24px Arial, sans-serif';
      ctx.fillText('Satukan Semangat', 124, 72, 210);
      ctx.fillText('Jaga Kebersihan', 124, 100, 210);
      ctx.fillStyle = '#0284c7';
      ctx.font = '800 14px Arial, sans-serif';
      ctx.fillText('DIRGAHAYU INDONESIA KE-81', 124, 124, 210);

      // Center-Left Hero Green Box: "Laundry Kiloan / Start From / 5000/kg / 1 Mesin 1 Customer"
      ctx.fillStyle = '#65a30d';
      ctx.beginPath();
      ctx.roundRect(350, 24, 174, 152, 14);
      ctx.fill();
      ctx.fillStyle = '#3f6212';
      ctx.beginPath();
      ctx.roundRect(362, 18, 150, 28, 8);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.textAlign = 'center';
      ctx.font = '800 16px Arial, sans-serif';
      ctx.fillText('Laundry Kiloan', 437, 38);
      ctx.font = '700 13px Arial, sans-serif';
      ctx.fillText('Start From', 437, 68);
      ctx.font = '900 46px "Arial Black", Arial, sans-serif';
      ctx.fillText('5000', 424, 118);
      ctx.font = '800 18px Arial, sans-serif';
      ctx.fillText('/kg', 498, 118);
      // White pill "1 Mesin 1 Customer"
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.roundRect(356, 150, 162, 28, 8);
      ctx.fill();
      ctx.fillStyle = '#15803d';
      ctx.font = '900 15px Arial, sans-serif';
      ctx.fillText('1 Mesin 1 Customer', 437, 170);

      // Center-Right 4 Green-Header Price Cards: Bed Cover 30k | Alat Ibadah 10k | Karpet 25k/m2 | Atasan 15k
      const cards = [
        { cx: 582, title: 'Bed Cover', price: '30k', iconColor: '#64748b' },
        { cx: 682, title: 'Alat Ibadah', price: '10k', iconColor: '#1d4ed8' },
        { cx: 782, title: 'Karpet', price: '25k/m²', iconColor: '#dc2626' },
        { cx: 882, title: 'Atasan', price: '15k', iconColor: '#1e3a5f' },
      ];
      for (const c of cards) {
        ctx.fillStyle = '#4d7c0f';
        ctx.beginPath();
        ctx.roundRect(c.cx - 42, 34, 84, 24, 6);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.font = '800 13px Arial, sans-serif';
        ctx.fillText(c.title, c.cx, 51, 78);
        // Product card icon
        ctx.fillStyle = c.iconColor;
        ctx.beginPath();
        ctx.roundRect(c.cx - 34, 66, 68, 62, 8);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.font = '900 26px "Arial Black", Arial, sans-serif';
        ctx.fillText(c.price, c.cx, 168, 86);
      }

      // Far-Right "Gratis" bottled water promo
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(934, 24, 80, 162);
      ctx.fillStyle = '#dc2626';
      ctx.font = '900 20px Arial, sans-serif';
      ctx.fillText('Gratis', 974, 56);
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(962, 88, 24, 72);

      // Crisp white bottom contact strip
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, h - 34, w, 34);
      ctx.fillStyle = '#1e293b';
      ctx.font = '700 14px Arial, sans-serif';
      ctx.fillText(
        'LaundryDay Dipatiukur   •   0811-2029-9977   •   laundrydayid   •   www.laundryday.id   •   Jl. Dipati Ukur No.92, Bandung',
        w / 2,
        h - 12,
        w - 24
      );
    },
    { doubleSide: true }
  );
  addSignPlane(awningAndBanner, 5.42, 0.94, -47.38, SW_Y + 2.38, CZ, promoBannerMat);
  group.add(awningAndBanner);

  // =========================================================================
  // 3. WALK-IN LAUNDRYDAY INTERIOR: TEAL FOLDING GATE, 3 SLATE-BLUE STOOLS & WASHERS (Photos 1 & 3)
  // =========================================================================
  const interiorGroup = new THREE.Group();
  interiorGroup.name = 'LaundryDayWalkInShopInterior';

  // Flush mottled concrete apron (-50.2 .. -47.2) + terracotta-brown interior tile floor (-55.4 .. -50.2) + ceiling + LED tube
  addBox(interiorGroup, 3.0, 0.016, 5.58, -48.7, SW_Y + 0.005, CZ, mottledConcreteMat);
  addBox(interiorGroup, 5.2, 0.03, 5.4, -52.8, SW_Y + 0.015, CZ, terracottaFloorMat);
  addBox(interiorGroup, 5.2, 0.12, 5.4, -52.8, SW_Y + 3.0, CZ, whiteSignMat);
  addBox(interiorGroup, 2.8, 0.04, 0.18, -52.4, SW_Y + 2.93, CZ, ledWhiteMat);
  addBox(interiorGroup, 0.18, 3.05, 5.4, -55.35, SW_Y + 1.52, CZ, whiteSignMat);
  addBox(interiorGroup, 5.2, 3.05, 0.14, -52.8, SW_Y + 1.52, -200.5, whiteSignMat);
  addBox(interiorGroup, 5.2, 3.05, 0.14, -52.8, SW_Y + 1.52, -205.9, whiteSignMat);

  // Open teal folding harmonika iron gate leaves stacked at South (-201.25) & North (-205.15) jambs (Photo 3!)
  for (const [baseZ, dir] of [
    [-201.05, -1],
    [-205.35, 1],
  ] as const) {
    for (let gi = 0; gi < 5; gi += 1) {
      addBox(
        interiorGroup,
        0.16,
        2.88,
        0.045,
        -50.25 + (gi % 2 === 0 ? 0.03 : -0.03),
        SW_Y + 1.44,
        baseZ + dir * gi * 0.065,
        tealGateMat
      );
    }
  }

  // Horizontal cream-wood paneled reception wall (South half) + flat white panel (North half) (exact match to Photo 3!)
  for (let pi = 0; pi < 5; pi += 1) {
    addBox(interiorGroup, 0.12, 0.24, 2.35, -52.25, SW_Y + 0.18 + pi * 0.27, -202.58, creamPanelMat);
  }
  addBox(interiorGroup, 0.12, 1.38, 1.25, -52.25, SW_Y + 0.72, -204.38, whiteSignMat);
  addBox(interiorGroup, 0.65, 0.06, 3.65, -52.52, SW_Y + 1.4, -203.2, creamPanelMat);

  // 3 Iconic Slate-Blue Woven-Pattern Plastic Stools (Kursi Bakso Plastik Biru) lined up neatly (Photo 3!)
  for (const sz of [-201.95, -202.65, -203.45]) {
    addBox(interiorGroup, 0.34, 0.045, 0.34, -51.75, SW_Y + 0.46, sz, slateBlueStoolMat, true);
    for (const [lx, lz] of [
      [-0.14, -0.14],
      [0.14, -0.14],
      [-0.14, 0.14],
      [0.14, 0.14],
    ] as const) {
      addBox(interiorGroup, 0.042, 0.46, 0.042, -51.75 + lx, SW_Y + 0.23, sz + lz, slateBlueStoolMat);
    }
    addBox(interiorGroup, 0.28, 0.03, 0.28, -51.75, SW_Y + 0.2, sz, slateBlueStoolMat);
  }

  // Rear laundry equipment visible behind counter: 2 stacked front-loading commercial washers/dryers + laundry bags
  for (const wz of [-202.2, -203.8]) {
    for (const wy of [0.5, 1.42]) {
      addBox(interiorGroup, 0.78, 0.86, 0.74, -54.4, SW_Y + wy, wz, whiteSignMat, true);
      const doorRing = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.24, 0.035, 8, 14)), silverSteelMat);
      doorRing.rotation.y = Math.PI / 2;
      doorRing.position.set(-54.0, SW_Y + wy, wz);
      interiorGroup.add(doorRing);
    }
  }
  // Tied translucent-white plastic laundry/trash bag resting beside North teal folding gate jamb (Photos 1 & 3 bottom-right!)
  const northPlasticBag = new THREE.Mesh(trackGeo(new THREE.IcosahedronGeometry(0.26, 1)), whiteBagMat);
  northPlasticBag.position.set(-50.0, SW_Y + 0.24, -205.18);
  northPlasticBag.scale.set(1.0, 1.15, 0.92);
  interiorGroup.add(northPlasticBag);

  group.add(interiorGroup);

  const dispose = () => {
    geometries.forEach((g) => g.dispose());
    materials.forEach((m) => m.dispose());
    textures.forEach((t) => t.dispose());
  };

  return { group, dispose };
}
