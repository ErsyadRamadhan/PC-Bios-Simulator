import * as THREE from 'three';

export interface KuePukisKotaBaruOptions {
  groundY: number;
}

export interface KuePukisKotaBaruHandle {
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

function drawPukisPlateIcon(ctx: CanvasRenderingContext2D, cx: number, cy: number, scale: number): void {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);

  // Subtle pale-gold 5-point stars arching above the plate
  const drawStar = (sx: number, sy: number, r: number) => {
    ctx.fillStyle = '#e7cc7e';
    ctx.beginPath();
    for (let i = 0; i < 10; i += 1) {
      const ang = (Math.PI / 5) * i - Math.PI / 2;
      const rad = i % 2 === 0 ? r : r * 0.44;
      const px = sx + Math.cos(ang) * rad;
      const py = sy + Math.sin(ang) * rad;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
  };
  drawStar(-78, -32, 9);
  drawStar(-46, -56, 11);
  drawStar(46, -52, 10);
  drawStar(78, -26, 8);

  // White double-rim ceramic plate
  ctx.fillStyle = '#f5f4f0';
  ctx.strokeStyle = '#332014';
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.ellipse(0, 14, 62, 42, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.strokeStyle = '#6f5c4e';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(0, 14, 52, 34, 0, 0, Math.PI * 2);
  ctx.stroke();

  // Golden-brown rounded pukis bottoms resting on plate
  ctx.fillStyle = '#c07a42';
  ctx.strokeStyle = '#5c3318';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(18, 18, 30, 18, 0.12, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.beginPath();
  ctx.ellipse(-12, 22, 32, 19, -0.06, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Rear pukis slice (with dark chocolate meses topping along top ridge)
  ctx.save();
  ctx.translate(10, -8);
  ctx.rotate(0.42);
  ctx.fillStyle = '#e8dfc4';
  ctx.strokeStyle = '#6e5a3e';
  ctx.lineWidth = 2;
  ctx.fillRect(-38, -14, 76, 26);
  ctx.strokeRect(-38, -14, 76, 26);
  ctx.fillStyle = '#2d1c13';
  ctx.fillRect(-38, -17, 76, 9);
  ctx.restore();

  // Front fluffy cream-yellow pukis slice
  ctx.save();
  ctx.translate(-14, 4);
  ctx.rotate(0.32);
  ctx.fillStyle = '#efe7ca';
  ctx.strokeStyle = '#8b7752';
  ctx.lineWidth = 2;
  ctx.fillRect(-38, -13, 76, 26);
  ctx.strokeRect(-38, -13, 76, 26);
  ctx.fillStyle = '#faf5df';
  ctx.fillRect(-36, -11, 72, 8);
  ctx.restore();

  ctx.restore();
}

/**
 * 1:1 Photo-faithful walk-in "KUE PUKIS KOTA BARU — CABANG ASLI YOGYAKARTA" kiosk
 * immediately North of LaundryDay (Jl. Dipati Ukur West side, z = -206.0 .. -211.6, center z = -208.8).
 */
export function buildKuePukisKotaBaruBuilding(options: KuePukisKotaBaruOptions): KuePukisKotaBaruHandle {
  const SW_Y = options.groundY;
  const CZ = -208.8;
  const group = new THREE.Group();
  group.name = 'KuePukisKotaBaruBuilding';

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

  // =========================================================================
  // SHARED MATERIALS
  // =========================================================================
  const darkSteelMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x202329, roughness: 0.56, metalness: 0.48 }));
  const rustedSteelMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x4b3b32, roughness: 0.82, metalness: 0.3 }));
  const aluminumMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xb0b8c0, roughness: 0.34, metalness: 0.65 }));
  const whitePvcMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xd9dde0, roughness: 0.52 }));
  const weatheredConcreteMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x7e807d, roughness: 0.92 }));
  const darkConcreteMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x3b3e42, roughness: 0.9 }));
  const creamInteriorWallMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xdfcea8, roughness: 0.86 }));
  const yellowJambMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xcfa032, roughness: 0.72 }));
  const shutterGoldMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xb78529, roughness: 0.68, metalness: 0.25 }));
  const cartYellowMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xd8a428, roughness: 0.52 }));
  const cartOrangeTrimMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xb95724, roughness: 0.55 }));
  const lightboxCasingMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xa96234, roughness: 0.56, metalness: 0.2 }));
  const paleZincPanelMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xd2d5cf, roughness: 0.66, metalness: 0.25 }));
  const darkWoodMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x3f2718, roughness: 0.8 }));
  const castIronMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x1c1e22, roughness: 0.62, metalness: 0.65 }));
  const stainlessMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xc4ccd2, roughness: 0.28, metalness: 0.75 }));
  const pukisGoldenMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xc57d36, roughness: 0.72 }));
  const pukisCreamTopMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xf4e4a8, roughness: 0.68 }));
  const pukisChocoTopMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x382015, roughness: 0.62 }));
  const pukisCheeseTopMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xf4c430, roughness: 0.64 }));
  const kraftBoxMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xe6ad3e, roughness: 0.68 }));
  const blueJarMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x2563eb, roughness: 0.38 }));
  const leafDarkMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x2a5426, roughness: 0.8 }));
  const leafLightMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x4a7f38, roughness: 0.76 }));
  const glassVitrineMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xdbeafe,
      roughness: 0.1,
      metalness: 0.18,
      transparent: true,
      opacity: 0.24,
      side: THREE.DoubleSide,
    })
  );
  const plasticTubMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xe2e8f0,
      roughness: 0.25,
      transparent: true,
      opacity: 0.42,
    })
  );
  const warmGlowMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfff8e7,
      emissive: 0xfde68a,
      emissiveIntensity: 1.45,
      roughness: 0.22,
    })
  );

  // Corrugated weathered galvanized zinc texture (for L2 roof canopy & front awning)
  const corrugatedZincMat = (() => {
    const res = makeCanvas(256, 256);
    let tex: THREE.CanvasTexture | null = null;
    if (res) {
      const { canvas, ctx } = res;
      ctx.fillStyle = '#79766f';
      ctx.fillRect(0, 0, 256, 256);
      for (let x = 0; x < 256; x += 14) {
        ctx.fillStyle = '#9b9891';
        ctx.fillRect(x, 0, 6, 256);
        ctx.fillStyle = '#534f49';
        ctx.fillRect(x + 6, 0, 4, 256);
      }
      // Rust streaks along front lip
      ctx.fillStyle = 'rgba(116, 62, 34, 0.35)';
      ctx.fillRect(0, 195, 256, 61);
      for (let i = 0; i < 35; i += 1) {
        ctx.fillStyle = i % 2 === 0 ? 'rgba(92,50,28,0.28)' : 'rgba(40,42,46,0.2)';
        ctx.fillRect((i * 29) % 240, (i * 41) % 240, 18, 22);
      }
      tex = trackTex(makeTex(canvas, 3, 2, true));
    }
    return trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        map: tex ?? undefined,
        roughness: 0.78,
        metalness: 0.32,
      })
    );
  })();

  // Mottled weathered concrete apron texture
  const concreteApronMat = (() => {
    const res = makeCanvas(256, 256);
    let tex: THREE.CanvasTexture | null = null;
    if (res) {
      const { canvas, ctx } = res;
      ctx.fillStyle = '#8b8c87';
      ctx.fillRect(0, 0, 256, 256);
      for (let i = 0; i < 60; i += 1) {
        ctx.fillStyle = i % 2 === 0 ? 'rgba(58,56,52,0.22)' : 'rgba(182,180,174,0.2)';
        ctx.beginPath();
        ctx.arc((i * 47) % 256, (i * 63) % 256, 8 + (i % 16), 0, Math.PI * 2);
        ctx.fill();
      }
      tex = trackTex(makeTex(canvas, 2, 2, true));
    }
    return trackMat(new THREE.MeshStandardMaterial({ color: 0xffffff, map: tex ?? undefined, roughness: 0.92 }));
  })();

  // Dark checkered tile floor texture for walk-in interior
  const darkTileFloorMat = (() => {
    const res = makeCanvas(256, 256);
    let tex: THREE.CanvasTexture | null = null;
    if (res) {
      const { canvas, ctx } = res;
      ctx.fillStyle = '#2d2622';
      ctx.fillRect(0, 0, 256, 256);
      const cell = 32;
      for (let r = 0; r < 8; r += 1) {
        for (let c = 0; c < 8; c += 1) {
          ctx.fillStyle = (r + c) % 2 === 0 ? '#362d28' : '#26201d';
          ctx.fillRect(c * cell + 1, r * cell + 1, cell - 2, cell - 2);
        }
      }
      tex = trackTex(makeTex(canvas, 3, 3, true));
    }
    return trackMat(new THREE.MeshStandardMaterial({ color: 0xffffff, map: tex ?? undefined, roughness: 0.72 }));
  })();

  // =========================================================================
  // SUB-GROUP 1: SIGNBOARDS, PROJECTING LIGHTBOX & L2 OPEN STEEL BALCONY
  // =========================================================================
  const signBalconyGroup = new THREE.Group();
  signBalconyGroup.name = 'KuePukisSignboardsAndBalcony';
  group.add(signBalconyGroup);

  // 1A. Main Horizontal Front Signboard (x = -48.55, y = SW_Y + 3.68, z = -208.35)
  const mainSignMat = makeBannerMat(
    1024,
    320,
    (ctx, w, h) => {
      // Crisp outer white rim
      ctx.fillStyle = '#f8f7f3';
      ctx.fillRect(0, 0, w, h);
      // Thick espresso-black frame
      ctx.fillStyle = '#1f1a17';
      ctx.fillRect(8, 8, w - 16, h - 16);
      // Thin white inner pinstripe
      ctx.fillStyle = '#f8f7f3';
      ctx.fillRect(18, 18, w - 36, h - 36);
      // Inner dark-brown border
      ctx.fillStyle = '#2c2019';
      ctx.fillRect(24, 24, w - 48, h - 48);
      // Warm ochre-gold signboard field
      const grad = ctx.createLinearGradient(0, 30, 0, h - 30);
      grad.addColorStop(0, '#d8b25c');
      grad.addColorStop(0.5, '#cfa652');
      grad.addColorStop(1, '#c59b49');
      ctx.fillStyle = grad;
      ctx.fillRect(30, 30, w - 60, h - 60);

      // Left pukis-on-plate illustration
      drawPukisPlateIcon(ctx, 186, 162, 1.25);

      // Subtle decorative flanking dashes beside "KUE PUKIS"
      ctx.strokeStyle = '#e5c97a';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(410, 92);
      ctx.lineTo(485, 92);
      ctx.moveTo(790, 92);
      ctx.lineTo(865, 92);
      ctx.stroke();

      // Chunky dark-brown typography
      ctx.fillStyle = '#4a291a';
      ctx.textAlign = 'center';
      ctx.font = '900 48px "Arial Black", Arial, sans-serif';
      ctx.fillText('KUE PUKIS', 638, 108);

      ctx.font = '900 102px "Arial Black", Arial, sans-serif';
      ctx.fillText('KOTA BARU', 638, 212, 620);

      ctx.fillStyle = '#2c1910';
      ctx.font = '900 34px "Arial Black", Arial, sans-serif';
      ctx.fillText('CABANG ASLI YOGYAKARTA', 638, 266, 610);
    },
    { roughness: 0.42 }
  );

  addBox(signBalconyGroup, 0.16, 1.3, 4.18, -48.62, SW_Y + 3.68, -208.35, darkSteelMat, true);
  addSignPlane(signBalconyGroup, 4.15, 1.28, -48.53, SW_Y + 3.68, -208.35, mainSignMat);

  // 2 Overhead black steel spotlight arms + LED floodlights above main signboard
  for (const lz of [-207.2, -209.45]) {
    const arm = addBox(signBalconyGroup, 0.52, 0.04, 0.04, -48.35, SW_Y + 4.48, lz, darkSteelMat);
    arm.rotation.z = -0.35;
    addBox(signBalconyGroup, 0.18, 0.1, 0.16, -48.12, SW_Y + 4.55, lz, darkSteelMat);
    addBox(signBalconyGroup, 0.06, 0.04, 0.12, -48.1, SW_Y + 4.49, lz, warmGlowMat);
  }

  // 1B. Upper Double-Sided Projecting Lightbox on Tall Black Steel Mast (z = -210.45)
  const lightboxFaceMat = makeBannerMat(
    512,
    320,
    (ctx, w, h) => {
      const grad = ctx.createLinearGradient(0, 0, 0, h);
      grad.addColorStop(0, '#dcbb70');
      grad.addColorStop(1, '#cfa652');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);

      ctx.strokeStyle = '#e7cf91';
      ctx.lineWidth = 6;
      ctx.strokeRect(18, 18, w - 36, h - 36);

      drawPukisPlateIcon(ctx, w / 2, 102, 0.78);

      ctx.fillStyle = '#4a291a';
      ctx.textAlign = 'center';
      ctx.font = '900 36px "Arial Black", Arial, sans-serif';
      ctx.fillText('PUKIS', w / 2, 188);

      ctx.font = '900 66px "Arial Black", Arial, sans-serif';
      ctx.fillText('KOTA BARU', w / 2, 248, w - 56);

      ctx.fillStyle = '#2d1a11';
      ctx.font = '900 22px "Arial Black", Arial, sans-serif';
      ctx.fillText('CABANG ASLI YOGYAKARTA', w / 2, 282, w - 64);
    },
    { roughness: 0.36, emissiveHex: 0x3b2610, emissiveIntensity: 0.2 }
  );

  // Vertical black hollow-steel mast at North end of main sign
  addBox(signBalconyGroup, 0.08, 3.5, 0.08, -48.58, SW_Y + 4.65, -210.48, darkSteelMat, true);
  // Upper & lower horizontal cantilever steel arms extending East toward street (clears West catenary wires)
  addBox(signBalconyGroup, 1.54, 0.06, 0.06, -47.8, SW_Y + 6.18, -210.48, darkSteelMat);
  addBox(signBalconyGroup, 1.54, 0.06, 0.06, -47.8, SW_Y + 4.9, -210.48, darkSteelMat);
  const lbBrace = addBox(signBalconyGroup, 1.25, 0.04, 0.04, -48.1, SW_Y + 4.55, -210.48, darkSteelMat);
  lbBrace.rotation.z = 0.58;
  // Small black LED floodlight under lower bracket
  addBox(signBalconyGroup, 0.16, 0.1, 0.14, -47.75, SW_Y + 4.82, -210.48, darkSteelMat);
  // Warm burnt-sienna projecting lightbox body + North (-Z) and South (+Z) illuminated faces
  addBox(signBalconyGroup, 1.62, 1.18, 0.24, -47.76, SW_Y + 5.55, -210.48, lightboxCasingMat, true);
  addSignPlane(signBalconyGroup, 1.56, 1.12, -47.76, SW_Y + 5.55, -210.35, lightboxFaceMat, 0);
  addSignPlane(signBalconyGroup, 1.56, 1.12, -47.76, SW_Y + 5.55, -210.61, lightboxFaceMat, Math.PI);

  // 1C. 2nd-Floor Open Steel Mezzanine Balcony & Pitched Corrugated Roof Canopy
  // Weathered concrete L2 slab edge
  addBox(signBalconyGroup, 5.4, 0.24, 5.3, -52.1, SW_Y + 4.08, CZ, weatheredConcreteMat, true);
  // Trailing green vine clusters draped over the North L2 slab edge (Photo 1)
  const vineSpecs: [number, number, number, number][] = [
    [-49.38, 4.18, -210.9, 0.22],
    [-49.35, 3.85, -211.08, 0.19],
    [-49.32, 3.55, -211.2, 0.16],
    [-49.42, 4.35, -211.22, 0.2],
  ];
  vineSpecs.forEach(([vx, vy, vz, r], idx) => {
    const v = new THREE.Mesh(
      trackGeo(new THREE.DodecahedronGeometry(r, 0)),
      idx % 2 === 0 ? leafDarkMat : leafLightMat
    );
    v.position.set(vx, SW_Y + vy, vz);
    v.scale.set(0.75, 1.25, 0.9);
    signBalconyGroup.add(v);
  });

  // L2 balustrade horizontal dark-steel rails + pale corrugated lower wind-screen sheets
  for (const ry of [4.38, 4.68, 4.98, 5.22]) {
    addBox(signBalconyGroup, 0.05, 0.05, 5.15, -49.48, SW_Y + ry, CZ, darkSteelMat);
  }
  // Diagonal cross-bracing on L2 front railing
  const l2Diag1 = addBox(signBalconyGroup, 0.04, 0.04, 2.55, -49.46, SW_Y + 4.72, -207.5, darkSteelMat);
  l2Diag1.rotation.x = 0.38;
  const l2Diag2 = addBox(signBalconyGroup, 0.04, 0.04, 2.55, -49.46, SW_Y + 4.72, -210.05, darkSteelMat);
  l2Diag2.rotation.x = -0.38;
  // Side railings (South & North edges of L2 balcony)
  for (const sz of [-206.22, -211.32]) {
    for (const ry of [4.55, 5.05]) {
      addBox(signBalconyGroup, 3.6, 0.05, 0.05, -51.3, SW_Y + ry, sz, darkSteelMat);
    }
  }
  // Pale corrugated wind-screen lower panels behind front & South L2 rails
  addBox(signBalconyGroup, 0.06, 0.88, 4.95, -49.56, SW_Y + 4.66, CZ, paleZincPanelMat);
  addBox(signBalconyGroup, 2.4, 1.65, 0.06, -50.8, SW_Y + 5.1, -206.26, paleZincPanelMat);

  // 4 Tall dark-steel L2 canopy support posts + pitched corrugated galvanized canopy roof
  for (const [px, pz] of [
    [-49.5, -206.25],
    [-49.5, -211.3],
    [-53.8, -206.25],
    [-53.8, -211.3],
  ] as const) {
    addBox(signBalconyGroup, 0.09, 2.95, 0.09, px, SW_Y + 5.6, pz, darkSteelMat, true);
  }
  const l2Canopy = addBox(signBalconyGroup, 5.4, 0.08, 5.45, -51.45, SW_Y + 7.05, CZ, corrugatedZincMat, true);
  l2Canopy.rotation.z = 0.14;
  // Exposed black rafters/purlins under L2 canopy
  for (const rz of [-206.4, -208.0, -209.6, -211.2]) {
    const raf = addBox(signBalconyGroup, 5.2, 0.06, 0.05, -51.45, SW_Y + 6.96, rz, darkSteelMat);
    raf.rotation.z = 0.14;
  }
  // Warm hanging bulb underneath L2 canopy (visible in Photo 3)
  addBox(signBalconyGroup, 0.02, 0.45, 0.02, -50.8, SW_Y + 6.75, -207.4, darkSteelMat);
  const l2Bulb = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.08, 10, 10)), warmGlowMat);
  l2Bulb.position.set(-50.8, SW_Y + 6.5, -207.4);
  signBalconyGroup.add(l2Bulb);

  // Vintage weathered "PURNAMA • KURSUS MENGEMUDI MOBIL" banner on rear L2 wall (Photo 1)
  const purnamaMat = makeBannerMat(
    512,
    192,
    (ctx, w, h) => {
      ctx.fillStyle = '#c9b98b';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = 'rgba(72, 62, 46, 0.25)';
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = '#5c4b34';
      ctx.lineWidth = 6;
      ctx.strokeRect(8, 8, w - 16, h - 16);
      ctx.fillStyle = '#8b261d';
      ctx.textAlign = 'center';
      ctx.font = '900 42px Arial, sans-serif';
      ctx.fillText('PURNAMA', w / 2, 58);
      ctx.fillStyle = '#23201b';
      ctx.font = '900 32px Arial, sans-serif';
      ctx.fillText('KURSUS MENGEMUDI MOBIL', w / 2, 108, w - 36);
      ctx.font = '700 20px Arial, sans-serif';
      ctx.fillText('JL. DIPATI UKUR NO. 92 BANDUNG', w / 2, 152, w - 40);
    },
    { roughness: 0.82 }
  );
  addBox(signBalconyGroup, 0.24, 3.0, 5.4, -55.0, SW_Y + 5.6, CZ, weatheredConcreteMat);
  addSignPlane(signBalconyGroup, 3.4, 1.25, -54.85, SW_Y + 5.85, -209.1, purnamaMat);

  // Overhead crisscrossing black utility cables
  for (let wi = 0; wi < 4; wi += 1) {
    const wire = addBox(
      signBalconyGroup,
      0.018,
      0.018,
      5.55,
      -48.2 + wi * 0.14,
      SW_Y + 4.35 + wi * 0.42,
      CZ,
      darkSteelMat
    );
    wire.rotation.x = (wi % 2 === 0 ? 1 : -1) * 0.06;
  }

  // =========================================================================
  // SUB-GROUP 2: CORRUGATED FRONT AWNING, STEPS & NORTH "90" PILLAR
  // =========================================================================
  const awningFrontageGroup = new THREE.Group();
  awningFrontageGroup.name = 'KuePukisAwningAndFrontage';
  group.add(awningFrontageGroup);

  // Flush mottled concrete apron slab (-50.4 .. -47.2, never overlapping dark checkered tile interior)
  addBox(awningFrontageGroup, 3.2, 0.016, 5.55, -48.8, SW_Y + 0.005, CZ, concreteApronMat);

  // Corrugated front awning sloping gently toward street
  const frontAwning = addBox(
    awningFrontageGroup,
    3.85,
    0.07,
    5.55,
    -49.15,
    SW_Y + 2.86,
    CZ,
    corrugatedZincMat,
    true
  );
  frontAwning.rotation.z = -0.1;
  // Front rusted fascia lip & diagonal corner gusset brackets
  addBox(awningFrontageGroup, 0.06, 0.1, 5.55, -47.26, SW_Y + 2.66, CZ, rustedSteelMat);
  for (const bz of [-206.15, -210.35, -211.42]) {
    const strut = addBox(awningFrontageGroup, 0.95, 0.05, 0.05, -49.95, SW_Y + 2.55, bz, darkSteelMat);
    strut.rotation.z = 0.52;
  }
  // 2 slender vertical dark-grey front awning support posts (Photo 1 & 3)
  addBox(awningFrontageGroup, 0.065, 2.7, 0.065, -47.42, SW_Y + 1.35, -210.35, darkSteelMat, true);
  addBox(awningFrontageGroup, 0.065, 2.7, 0.065, -47.42, SW_Y + 1.35, -211.45, darkSteelMat, true);

  // North 2-step soot-stained concrete stairs with white graffiti tag (Photo 1)
  const stepGraffitiMat = makeBannerMat(
    256,
    128,
    (ctx, w, h) => {
      ctx.fillStyle = '#484a48';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#2c2e30';
      ctx.fillRect(0, h * 0.45, w, h * 0.55);
      // Gritty white spray tag
      ctx.strokeStyle = '#d4d6d2';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(26, 78);
      ctx.bezierCurveTo(46, 28, 72, 92, 96, 44);
      ctx.bezierCurveTo(118, 88, 152, 26, 186, 68);
      ctx.lineTo(224, 52);
      ctx.stroke();
    },
    { roughness: 0.92 }
  );
  // Step 1 (lower tread)
  addBox(awningFrontageGroup, 0.85, 0.22, 1.15, -48.35, SW_Y + 0.11, -210.82, weatheredConcreteMat, true);
  addSignPlane(awningFrontageGroup, 1.12, 0.2, -47.92, SW_Y + 0.11, -210.82, stepGraffitiMat);
  // Step 2 (upper landing)
  addBox(awningFrontageGroup, 1.45, 0.44, 1.2, -49.5, SW_Y + 0.22, -210.82, weatheredConcreteMat, true);
  addSignPlane(awningFrontageGroup, 1.16, 0.4, -48.77, SW_Y + 0.22, -210.82, stepGraffitiMat);

  // Vertical white PVC rainwater downpipe flush against North wall corner above Step 2 landing (Photo 1)
  const pvcPipe = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.055, 0.055, 2.6, 10)), whitePvcMat);
  pvcPipe.position.set(-50.42, SW_Y + 1.74, -211.28);
  awningFrontageGroup.add(pvcPipe);

  // Weathered dark-grey concrete boundary gate pillar with yellow "90" plaque (Photo 1 & 4)
  const pillar90Mat = makeBannerMat(
    192,
    256,
    (ctx, w, h) => {
      ctx.fillStyle = '#33363a';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#56595d';
      ctx.fillRect(0, 0, w, 26);
      // Yellow "90" house number near top
      ctx.fillStyle = '#facc15';
      ctx.textAlign = 'center';
      ctx.font = '900 72px Arial, sans-serif';
      ctx.fillText('90', w / 2, 106);
      // White street graffiti swirls on lower pillar
      ctx.strokeStyle = 'rgba(225, 228, 224, 0.72)';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(28, 185);
      ctx.bezierCurveTo(60, 140, 120, 220, 162, 165);
      ctx.stroke();
    },
    { roughness: 0.9 }
  );
  addBox(awningFrontageGroup, 0.52, 1.02, 0.44, -48.1, SW_Y + 0.51, -211.35, darkConcreteMat, true);
  addSignPlane(awningFrontageGroup, 0.42, 0.98, -47.83, SW_Y + 0.51, -211.35, pillar90Mat);
  addSignPlane(awningFrontageGroup, 0.48, 0.98, -48.1, SW_Y + 0.51, -211.12, pillar90Mat, 0);

  // Short black vertical-bar iron fence + lush green shrubs cleanly above Step 2 North curb (Photo 3 & 4)
  addBox(awningFrontageGroup, 1.65, 0.04, 0.04, -49.36, SW_Y + 1.24, -211.44, darkSteelMat);
  addBox(awningFrontageGroup, 1.65, 0.04, 0.04, -49.36, SW_Y + 0.65, -211.44, darkSteelMat);
  for (let fi = 0; fi < 10; fi += 1) {
    addBox(awningFrontageGroup, 0.025, 0.8, 0.025, -48.55 - fi * 0.18, SW_Y + 0.84, -211.44, darkSteelMat);
  }
  for (const [bx, by, bz, r] of [
    [-49.55, 0.88, -211.32, 0.26],
    [-49.95, 1.02, -211.32, 0.28],
    [-50.25, 0.82, -211.32, 0.24],
  ] as const) {
    const bush = new THREE.Mesh(trackGeo(new THREE.DodecahedronGeometry(r, 1)), leafDarkMat);
    bush.position.set(bx, SW_Y + by, bz);
    awningFrontageGroup.add(bush);
  }

  // =========================================================================
  // SUB-GROUP 3: HERO MOBILE YELLOW & GLASS "KUE PUKIS KOTA BARU" CART
  // =========================================================================
  const cartGroup = new THREE.Group();
  cartGroup.name = 'KuePukisShowcaseCart';
  group.add(cartGroup);

  const CART_X = -48.25;
  const CART_Z = -208.65;
  const CART_D = 1.0; // along X (-48.75 .. -47.75)
  const CART_W = 2.6; // along Z (-207.35 .. -209.95)

  // 4 small steel caster wheels under the cart
  for (const [wx, wz] of [
    [CART_X - 0.42, CART_Z - 1.18],
    [CART_X + 0.42, CART_Z - 1.18],
    [CART_X - 0.42, CART_Z + 1.18],
    [CART_X + 0.42, CART_Z + 1.18],
  ] as const) {
    const wheel = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.04, 0.04, 0.035, 10)), castIronMat);
    wheel.rotation.x = Math.PI / 2;
    wheel.position.set(wx, SW_Y + 0.04, wz);
    cartGroup.add(wheel);
  }

  // Lower yellow cabinet core (y = SW_Y + 0.08 .. 0.98)
  addBox(cartGroup, CART_D, 0.9, CART_W, CART_X, SW_Y + 0.53, CART_Z, cartYellowMat, true);
  // Burnt-orange perimeter corner trim rails (Photo 1 & 4)
  for (const cz of [CART_Z - CART_W / 2, CART_Z + CART_W / 2]) {
    addBox(cartGroup, CART_D + 0.03, 0.92, 0.045, CART_X, SW_Y + 0.53, cz, cartOrangeTrimMat);
  }
  addBox(cartGroup, CART_D + 0.03, 0.045, CART_W + 0.03, CART_X, SW_Y + 0.09, CART_Z, cartOrangeTrimMat);
  addBox(cartGroup, CART_D + 0.03, 0.045, CART_W + 0.03, CART_X, SW_Y + 0.97, CART_Z, cartOrangeTrimMat);

  // Front East Cart Banner (1024x384 matching Photo 4: logo, START 7RB badge, 4 pukis platters)
  const cartFrontBannerMat = makeBannerMat(
    1024,
    384,
    (ctx, w, h) => {
      // Mustard-ochre gradient background
      const bg = ctx.createLinearGradient(0, 0, 0, h);
      bg.addColorStop(0, '#e3b63d');
      bg.addColorStop(0.55, '#d69d2c');
      bg.addColorStop(1, '#c48322');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);

      // Burnt-orange frame
      ctx.strokeStyle = '#b44d1d';
      ctx.lineWidth = 14;
      ctx.strokeRect(7, 7, w - 14, h - 14);

      // Header logo at top-left-center
      drawPukisPlateIcon(ctx, 130, 108, 0.62);
      ctx.fillStyle = '#4a2614';
      ctx.textAlign = 'center';
      ctx.font = '900 28px "Arial Black", Arial, sans-serif';
      ctx.fillText('KUE PUKIS', 392, 60);
      ctx.font = '900 58px "Arial Black", Arial, sans-serif';
      ctx.fillText('KOTA BARU', 392, 118);
      ctx.font = '800 20px Arial, sans-serif';
      ctx.fillText('CABANG ASLI YOGYAKARTA', 392, 146);

      // Right circular dark-brown "START 7RB" badge
      ctx.fillStyle = '#3d2213';
      ctx.beginPath();
      ctx.arc(875, 132, 86, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#f6cc46';
      ctx.lineWidth = 6;
      ctx.stroke();
      ctx.fillStyle = '#f6cc46';
      ctx.font = '900 28px "Arial Black", Arial, sans-serif';
      ctx.fillText('START', 875, 114);
      ctx.font = '900 54px "Arial Black", Arial, sans-serif';
      ctx.fillText('7RB', 875, 168);

      // 4 Illustrated Wooden Serving Platters with Thick Kue Pukis & Price Badges
      const platters: { x: number; label: string; price: string; topColor: string; accent: string }[] = [
        { x: 145, label: 'COKLAT', price: '7RB', topColor: '#3a1f12', accent: '#5a321e' },
        { x: 380, label: 'KEJU', price: '7RB', topColor: '#f6cb3c', accent: '#fde68a' },
        { x: 615, label: 'COKLAT KEJU', price: '8RB', topColor: '#482616', accent: '#f6cb3c' },
        { x: 850, label: 'ORIGINAL', price: '7RB', topColor: '#f3e1a2', accent: '#d89b44' },
      ];
      platters.forEach((p) => {
        // Wooden platter oval
        ctx.fillStyle = '#7c4825';
        ctx.strokeStyle = '#472511';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.ellipse(p.x, 286, 98, 36, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // 3 stacked golden pukis pieces on platter
        for (let pi = -1; pi <= 1; pi += 1) {
          const px = p.x + pi * 34;
          const py = 252 - Math.abs(pi) * 6;
          ctx.fillStyle = '#c97e32';
          ctx.fillRect(px - 22, py, 44, 34);
          ctx.fillStyle = p.topColor;
          ctx.fillRect(px - 22, py - 10, 44, 14);
          ctx.fillStyle = p.accent;
          ctx.fillRect(px - 18, py - 8, 16, 8);
        }

        // Price oval badge
        ctx.fillStyle = '#5c2a12';
        ctx.beginPath();
        ctx.ellipse(p.x + 62, 236, 36, 22, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#fde047';
        ctx.font = '900 22px "Arial Black", Arial, sans-serif';
        ctx.fillText(p.price, p.x + 62, 244);

        // Flavor label
        ctx.fillStyle = '#2d170c';
        ctx.font = '900 24px "Arial Black", Arial, sans-serif';
        ctx.fillText(p.label, p.x, 354);
      });
    },
    { roughness: 0.44 }
  );
  addSignPlane(cartGroup, CART_W - 0.1, 0.8, CART_X + CART_D / 2 + 0.022, SW_Y + 0.53, CART_Z, cartFrontBannerMat);

  // South Side Cart Panel with authentic dark-grey hand-sprayed street graffiti swirls (Photo 4)
  const cartSouthGraffitiMat = makeBannerMat(
    512,
    512,
    (ctx, w, h) => {
      ctx.fillStyle = '#d8a428';
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = '#b95724';
      ctx.lineWidth = 22;
      ctx.strokeRect(11, 11, w - 22, h - 22);

      // Charcoal swirling graffiti tag lines
      ctx.strokeStyle = 'rgba(62, 68, 66, 0.72)';
      ctx.lineWidth = 10;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(64, 140);
      ctx.bezierCurveTo(140, 60, 210, 250, 120, 310);
      ctx.bezierCurveTo(60, 350, 180, 120, 260, 180);
      ctx.bezierCurveTo(330, 230, 220, 380, 340, 340);
      ctx.bezierCurveTo(420, 310, 350, 130, 445, 220);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(46, 52, 50, 0.52)';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(90, 380);
      ctx.quadraticCurveTo(256, 440, 420, 350);
      ctx.stroke();
    },
    { roughness: 0.54 }
  );
  addSignPlane(
    cartGroup,
    CART_D - 0.08,
    0.8,
    CART_X,
    SW_Y + 0.53,
    CART_Z + CART_W / 2 + 0.028,
    cartSouthGraffitiMat,
    0
  );

  // Upper Glass & Brushed-Aluminum Showcase Vitrine (y = SW_Y + 0.98 .. 1.92)
  const VIT_Y = SW_Y + 1.45;
  const VIT_H = 0.94;
  // Brushed aluminum vertical corner posts + mid dividers
  for (const [mx, mz] of [
    [CART_X - CART_D / 2 + 0.02, CART_Z - CART_W / 2 + 0.02],
    [CART_X + CART_D / 2 - 0.02, CART_Z - CART_W / 2 + 0.02],
    [CART_X - CART_D / 2 + 0.02, CART_Z + CART_W / 2 - 0.02],
    [CART_X + CART_D / 2 - 0.02, CART_Z + CART_W / 2 - 0.02],
    [CART_X + CART_D / 2 - 0.02, CART_Z - 0.42],
    [CART_X + CART_D / 2 - 0.02, CART_Z + 0.42],
  ] as const) {
    addBox(cartGroup, 0.04, VIT_H, 0.04, mx, VIT_Y, mz, aluminumMat);
  }
  // Top & bottom aluminum frame rails
  for (const ry of [SW_Y + 0.99, SW_Y + 1.91]) {
    addBox(cartGroup, CART_D, 0.035, 0.035, CART_X, ry, CART_Z - CART_W / 2 + 0.02, aluminumMat);
    addBox(cartGroup, CART_D, 0.035, 0.035, CART_X, ry, CART_Z + CART_W / 2 - 0.02, aluminumMat);
    addBox(cartGroup, 0.035, 0.035, CART_W, CART_X + CART_D / 2 - 0.02, ry, CART_Z, aluminumMat);
    addBox(cartGroup, 0.035, 0.035, CART_W, CART_X - CART_D / 2 + 0.02, ry, CART_Z, aluminumMat);
  }
  // Clear glass front, top, South, and North vitrine panes
  addSignPlane(cartGroup, CART_W - 0.06, VIT_H - 0.06, CART_X + CART_D / 2 - 0.01, VIT_Y, CART_Z, glassVitrineMat);
  addSignPlane(
    cartGroup,
    CART_D - 0.06,
    VIT_H - 0.06,
    CART_X,
    VIT_Y,
    CART_Z + CART_W / 2 - 0.01,
    glassVitrineMat,
    0
  );
  addSignPlane(
    cartGroup,
    CART_D - 0.06,
    VIT_H - 0.06,
    CART_X,
    VIT_Y,
    CART_Z - CART_W / 2 + 0.01,
    glassVitrineMat,
    Math.PI
  );
  addBox(cartGroup, CART_D - 0.04, 0.015, CART_W - 0.04, CART_X, SW_Y + 1.92, CART_Z, glassVitrineMat);

  // Stainless counter bed + 2 interior glass/aluminum display shelves
  addBox(cartGroup, CART_D - 0.08, 0.025, CART_W - 0.08, CART_X, SW_Y + 0.99, CART_Z, stainlessMat);
  addBox(cartGroup, 0.56, 0.02, CART_W - 0.14, CART_X + 0.14, SW_Y + 1.32, CART_Z, aluminumMat);
  addBox(cartGroup, 0.52, 0.02, CART_W - 0.14, CART_X + 0.14, SW_Y + 1.6, CART_Z, aluminumMat);

  // Aluminum baking trays stocked with 3D golden-brown Kue Pukis loaves (plain, choco, cheese)
  const toppingMats = [pukisCreamTopMat, pukisChocoTopMat, pukisCheeseTopMat];
  for (let ti = 0; ti < 3; ti += 1) {
    const tz = CART_Z - 0.65 + ti * 0.65;
    addBox(cartGroup, 0.4, 0.025, 0.52, CART_X + 0.14, SW_Y + 1.34, tz, stainlessMat);
    for (let pi = 0; pi < 5; pi += 1) {
      const pz = tz - 0.18 + pi * 0.09;
      addBox(cartGroup, 0.14, 0.055, 0.06, CART_X + 0.14, SW_Y + 1.38, pz, pukisGoldenMat);
      addBox(cartGroup, 0.14, 0.022, 0.06, CART_X + 0.14, SW_Y + 1.415, pz, toppingMats[(ti + pi) % 3]);
    }
  }
  // Stacked yellow/kraft takeaway boxes on North upper shelf + clear plastic tub on South deck (Photo 4)
  for (let bi = 0; bi < 3; bi += 1) {
    addBox(cartGroup, 0.24, 0.075, 0.34, CART_X + 0.14, SW_Y + 1.65 + bi * 0.078, CART_Z - 0.88, kraftBoxMat);
  }
  addBox(cartGroup, 0.36, 0.2, 0.42, CART_X + 0.1, SW_Y + 1.1, CART_Z + 0.88, plasticTubMat);

  // Authentic Taped Glass Menu Posters & Notices (Photo 3 & 4)
  const menuListPosterMat = makeBannerMat(192, 256, (ctx, w, h) => {
    ctx.fillStyle = '#faf8f2';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#4a2614';
    ctx.textAlign = 'center';
    ctx.font = '900 18px Arial, sans-serif';
    ctx.fillText('MENU KOTA BARU', w / 2, 28);
    for (let r = 0; r < 4; r += 1) {
      for (let c = 0; c < 3; c += 1) {
        ctx.fillStyle = (r + c) % 2 === 0 ? '#d99b38' : '#7a4522';
        ctx.fillRect(18 + c * 56, 44 + r * 48, 44, 34);
      }
    }
  });
  const promoOrangePosterMat = makeBannerMat(192, 256, (ctx, w, h) => {
    ctx.fillStyle = '#e86f34';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#fef08a';
    ctx.textAlign = 'center';
    ctx.font = '900 22px Arial, sans-serif';
    ctx.fillText('PUKIS', w / 2, 42);
    ctx.fillText('MATCHA', w / 2, 68);
    ctx.fillStyle = '#4d7c0f';
    ctx.beginPath();
    ctx.arc(w / 2, 165, 52, 0, Math.PI * 2);
    ctx.fill();
  });
  const promoRasaBaruMat = makeBannerMat(192, 256, (ctx, w, h) => {
    ctx.fillStyle = '#d94826';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.font = '900 26px Arial, sans-serif';
    ctx.fillText('RASA', w / 2, 44);
    ctx.fillText('BARU!', w / 2, 74);
    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.arc(w / 2, 168, 48, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#7c2d12';
    ctx.font = '900 32px Arial, sans-serif';
    ctx.fillText('9rb', w / 2, 180);
  });
  const noticeSheetMat = makeBannerMat(224, 160, (ctx, w, h) => {
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 4;
    ctx.strokeRect(8, 8, w - 16, h - 16);
    ctx.fillStyle = '#0f172a';
    ctx.textAlign = 'center';
    ctx.font = '700 18px Arial, sans-serif';
    ctx.fillText('JAM BUKA', w / 2, 48);
    ctx.font = '600 15px Arial, sans-serif';
    ctx.fillText('07.00 - 21.00 WIB', w / 2, 86);
    ctx.fillText('FRESH EVERY DAY', w / 2, 118);
  });
  const qrisStickerMat = makeBannerMat(128, 160, (ctx, w, h) => {
    ctx.fillStyle = '#e0f2fe';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#0369a1';
    ctx.fillRect(0, 0, w, 32);
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.font = '900 20px Arial, sans-serif';
    ctx.fillText('QRIS', w / 2, 23);
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(26, 46, 76, 76);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(36, 56, 20, 20);
    ctx.fillRect(72, 56, 20, 20);
    ctx.fillRect(36, 92, 20, 20);
  });

  // 3 upper-South front glass posters + lower notice + QRIS sticker
  const frontGlassX = CART_X + CART_D / 2 + 0.008;
  addSignPlane(cartGroup, 0.28, 0.36, frontGlassX, SW_Y + 1.66, CART_Z + 1.06, menuListPosterMat);
  addSignPlane(cartGroup, 0.28, 0.36, frontGlassX, SW_Y + 1.66, CART_Z + 0.74, promoOrangePosterMat);
  addSignPlane(cartGroup, 0.28, 0.36, frontGlassX, SW_Y + 1.66, CART_Z + 0.42, promoRasaBaruMat);
  addSignPlane(cartGroup, 0.36, 0.26, frontGlassX, SW_Y + 1.24, CART_Z + 1.02, noticeSheetMat);
  addSignPlane(cartGroup, 0.22, 0.28, frontGlassX, SW_Y + 1.2, CART_Z - 0.96, qrisStickerMat);
  // 2 vertical menu sheets taped to the South glass side (Photo 4)
  addSignPlane(cartGroup, 0.28, 0.36, CART_X + 0.2, SW_Y + 1.66, CART_Z + CART_W / 2 + 0.008, menuListPosterMat, 0);
  addSignPlane(cartGroup, 0.28, 0.36, CART_X + 0.2, SW_Y + 1.24, CART_Z + CART_W / 2 + 0.008, menuListPosterMat, 0);

  // =========================================================================
  // SUB-GROUP 4: WALK-IN YELLOW-FRAMED STOREFRONT & PUKIS BAKING INTERIOR
  // =========================================================================
  const interiorGroup = new THREE.Group();
  interiorGroup.name = 'KuePukisWalkInInterior';
  group.add(interiorGroup);

  // Dark checkered tiled floor inside walk-in shop (x = -50.4 .. -55.1, z = -206.1 .. -211.45)
  addBox(interiorGroup, 4.7, 0.032, 5.4, -52.75, SW_Y + 0.016, CZ, darkTileFloorMat);

  // Open walk-in yellow-painted doorway jambs + lintel + rolled-up golden rolling shutter slats (x = -50.6)
  // Doorway spans z = -206.35 .. -209.95 (100% open for walk-in past South end of cart!)
  addBox(interiorGroup, 0.28, 3.0, 0.28, -50.6, SW_Y + 1.5, -206.18, yellowJambMat, true);
  addBox(interiorGroup, 0.28, 3.0, 0.32, -50.6, SW_Y + 1.5, -210.12, yellowJambMat, true);
  addBox(interiorGroup, 0.28, 0.42, 4.24, -50.6, SW_Y + 2.78, -208.15, yellowJambMat, true);
  // Rolled-up corrugated golden-brown shutter slats tucked under lintel
  for (let si = 0; si < 4; si += 1) {
    addBox(interiorGroup, 0.14, 0.06, 3.7, -50.65, SW_Y + 2.54 - si * 0.065, -208.15, shutterGoldMat);
  }
  // North front solid wall beside steps (z = -210.28 .. -211.45)
  addBox(interiorGroup, 0.3, 3.0, 1.22, -50.6, SW_Y + 1.5, -210.88, weatheredConcreteMat, true);

  // Walk-in room perimeter walls (South & North flush up to L2 slab at SW_Y + 4.02, Rear) & ceiling slab
  addBox(interiorGroup, 4.6, 4.02, 0.16, -52.8, SW_Y + 2.01, -206.08, creamInteriorWallMat);
  addBox(interiorGroup, 4.6, 4.02, 0.18, -52.8, SW_Y + 2.01, -211.48, creamInteriorWallMat);
  addBox(interiorGroup, 0.24, 4.02, 5.5, -55.05, SW_Y + 2.01, CZ, creamInteriorWallMat, true);
  addBox(interiorGroup, 4.7, 0.16, 5.45, -52.75, SW_Y + 3.12, CZ, creamInteriorWallMat);

  // Subtle pinkish-magenta painted wall accent on South interior wall (glimpsed in Photo 1)
  const wallAccentMat = makeBannerMat(
    256,
    128,
    (ctx, w, h) => {
      ctx.fillStyle = '#dfcea8';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#c0266a';
      ctx.textAlign = 'center';
      ctx.font = '900 38px Arial, sans-serif';
      ctx.fillText('PUKIS', w / 2, 56);
      ctx.font = '900 28px Arial, sans-serif';
      ctx.fillText('KOTA BARU', w / 2, 98);
    },
    { roughness: 0.85 }
  );
  addSignPlane(interiorGroup, 1.8, 0.9, -52.2, SW_Y + 1.85, -206.17, wallAccentMat, Math.PI);

  // Overhead warm interior ceiling lamp
  addBox(interiorGroup, 0.14, 0.06, 0.9, -52.0, SW_Y + 3.02, -208.2, warmGlowMat);

  // Small South-inside shelf tucked flush against South wall holding orange/yellow takeaway cake boxes (Photo 4)
  addBox(interiorGroup, 1.35, 0.72, 0.26, -51.55, SW_Y + 0.36, -206.3, darkWoodMat);
  for (let bx = 0; bx < 4; bx += 1) {
    addBox(interiorGroup, 0.26, 0.14, 0.2, -51.05 - bx * 0.3, SW_Y + 0.79, -206.3, kraftBoxMat);
  }

  // Rear Pukis Baking Station & Prep Table (x = -53.45, z = -207.2 .. -209.9)
  addBox(interiorGroup, 0.82, 0.06, 2.7, -53.45, SW_Y + 0.86, -208.55, stainlessMat, true);
  addBox(interiorGroup, 0.76, 0.05, 2.6, -53.45, SW_Y + 0.32, -208.55, darkSteelMat);
  for (const [lx, lz] of [
    [-53.8, -207.28],
    [-53.1, -207.28],
    [-53.8, -209.82],
    [-53.1, -209.82],
  ] as const) {
    addBox(interiorGroup, 0.06, 0.86, 0.06, lx, SW_Y + 0.43, lz, darkSteelMat);
  }

  // Dual cast-iron multi-slot cetakan kue pukis baking molds over gas burner
  for (const mz of [-208.05, -208.75]) {
    addBox(interiorGroup, 0.44, 0.12, 0.56, -53.45, SW_Y + 0.95, mz, castIronMat);
    for (let slot = 0; slot < 4; slot += 1) {
      addBox(interiorGroup, 0.26, 0.03, 0.075, -53.45, SW_Y + 1.02, mz - 0.18 + slot * 0.12, pukisCreamTopMat);
    }
  }
  // Stainless batter pitcher, topping jars (blue/yellow), and rear stacked takeaway boxes
  const pitcher = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.11, 0.13, 0.26, 12)), stainlessMat);
  pitcher.position.set(-53.42, SW_Y + 1.02, -207.45);
  interiorGroup.add(pitcher);

  const blueJar = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.08, 0.08, 0.2, 10)), blueJarMat);
  blueJar.position.set(-53.32, SW_Y + 0.99, -209.25);
  interiorGroup.add(blueJar);

  const yellowJar = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.08, 0.08, 0.2, 10)), cartYellowMat);
  yellowJar.position.set(-53.55, SW_Y + 0.99, -209.42);
  interiorGroup.add(yellowJar);

  for (let sb = 0; sb < 4; sb += 1) {
    addBox(interiorGroup, 0.28, 0.08, 0.34, -53.45, SW_Y + 0.93 + sb * 0.085, -209.72, kraftBoxMat);
  }

  const dispose = () => {
    geometries.forEach((g) => g.dispose());
    materials.forEach((m) => m.dispose());
    textures.forEach((t) => t.dispose());
  };

  return { group, dispose };
}
