import * as THREE from 'three';

export interface HannaraUdaUjangOptions {
  groundY: number;
}

export interface HannaraUdaUjangHandle {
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
 * 1:1 Photo-faithful 2-story walk-in "Hannara 한나라" (L2) + "Galeri Pesta / webstation" (Mid) +
 * "SOTO PADANG UDA UJANG" (L1) immediately North of Mixue (Jl. Dipati Ukur West side, z = -160.6 .. -166.6, center z = -163.6).
 */
export function buildHannaraUdaUjangBuilding(options: HannaraUdaUjangOptions): HannaraUdaUjangHandle {
  const SW_Y = options.groundY;
  const CZ = -163.6;
  const group = new THREE.Group();
  group.name = 'HannaraUdaUjangBuilding';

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

  // Shared materials calibrated to the 5 reference photos
  const hannaraCreamGoldMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xd9c487, roughness: 0.56 }));
  const ochreOrangeMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xc98316, roughness: 0.72 }));
  const mustardWallMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xc59a2e, roughness: 0.78 }));
  const dadoGreyMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x6f747a, roughness: 0.76 }));
  const wainscotCreamMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xd6d3cb, roughness: 0.74 }));
  const glossyTileMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xe2e4e7, roughness: 0.34, metalness: 0.06 }));
  const concreteApronMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x9ea2a6, roughness: 0.88 }));
  const whiteTrimMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xf1f3f5, roughness: 0.44 }));
  const oakWoodMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xc49a6c, roughness: 0.58 }));
  const darkWoodMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x7c5836, roughness: 0.72 }));
  const harmonikaBrownMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x8a643b, roughness: 0.68, metalness: 0.16 }));
  const udaYellowMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xe8db8c, roughness: 0.54 }));
  const udaRedMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.48 }));
  const darkRedMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x7f1d1d, roughness: 0.66, metalness: 0.18 }));
  const darkSteelMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x1b1f24, roughness: 0.46, metalness: 0.52 }));
  const darkShutterMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x20242a, roughness: 0.64, metalness: 0.28 }));
  const silverPipeMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xc8cfd6, roughness: 0.34, metalness: 0.68 }));
  const limeConeMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x94b838, roughness: 0.54 }));
  const limeBowlMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x84cc16, roughness: 0.38 }));
  const yellowBottleMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xeab308, roughness: 0.42 }));
  const trashBlackMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.36, metalness: 0.12 }));
  const kerupukGlassMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xfef3c7, transparent: true, opacity: 0.46, roughness: 0.16, metalness: 0.1 })
  );
  const kerupukFillMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xe9b4a4, roughness: 0.82 }));
  const ledWarmMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xfff8e7, emissive: 0xfef3c7, emissiveIntensity: 1.25, roughness: 0.2 })
  );

  // =========================================================================
  // 1. L2 TOP CREAM-GOLD "Hannara 한나라" SIGNBOARD (Photos 1, 4, 5)
  // =========================================================================
  const hannaraTopSign = new THREE.Group();
  hannaraTopSign.name = 'HannaraTopSign';

  const hannaraMat = makeBannerMat(1024, 280, (ctx, w, h) => {
    ctx.fillStyle = '#d9c487';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#3f3b32';
    ctx.lineWidth = 6;
    ctx.strokeRect(3, 3, w - 6, h - 6);

    // Bold hand-brushed dark charcoal script "Hannara"
    ctx.fillStyle = '#2d3238';
    ctx.textAlign = 'left';
    ctx.font = 'italic 700 162px "Segoe Script", "Brush Script MT", Georgia, serif';
    ctx.fillText('Hannara', 44, 186, 620);

    // Rounded dark charcoal speech-bubble badge with cream Korean Hangul "한나라"
    ctx.fillStyle = '#2d3238';
    ctx.beginPath();
    ctx.roundRect(692, 34, 276, 178, 28);
    ctx.fill();
    // Speech-bubble downward pointer tail on bottom-right
    ctx.beginPath();
    ctx.moveTo(862, 208);
    ctx.lineTo(906, 208);
    ctx.lineTo(868, 246);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#e5d39b';
    ctx.textAlign = 'center';
    ctx.font = '900 84px "Malgun Gothic", "Apple SD Gothic Neo", sans-serif';
    ctx.fillText('한나라', 830, 152, 248);
  });
  addBox(hannaraTopSign, 0.24, 1.62, 5.72, -48.12, SW_Y + 7.52, CZ, hannaraCreamGoldMat, true);
  addSignPlane(hannaraTopSign, 5.62, 1.54, -47.99, SW_Y + 7.52, CZ, hannaraMat);
  // Subtle steel mounting struts rising behind top edge (Photo 1 & 4)
  for (const [sz, tiltX] of [
    [CZ + 1.65, 0.18],
    [CZ - 1.65, -0.14],
  ] as const) {
    const strut = addBox(hannaraTopSign, 0.04, 0.42, 0.04, -48.18, SW_Y + 8.46, sz, darkSteelMat);
    strut.rotation.x = tiltX;
  }
  group.add(hannaraTopSign);

  // =========================================================================
  // 2. L2 RECESSED GOLDEN-ORANGE BALCONY + "RUKO INI DIJUAL/DISEWAKAN" (Photos 1, 4, 5)
  // =========================================================================
  const kontrakBalcony = new THREE.Group();
  kontrakBalcony.name = 'HannaraKontrakBalcony';

  // Ochre-orange ceiling soffit & side columns
  addBox(kontrakBalcony, 4.6, 0.16, 5.72, -50.45, SW_Y + 6.66, CZ, ochreOrangeMat);
  addBox(kontrakBalcony, 0.22, 1.65, 0.24, -48.18, SW_Y + 5.88, -160.86, ochreOrangeMat);
  addBox(kontrakBalcony, 0.22, 1.65, 0.24, -48.18, SW_Y + 5.88, -166.34, ochreOrangeMat);
  // Dark-charcoal corrugated rolling shutter at rear + small dark-red South alcove panel
  addBox(kontrakBalcony, 0.16, 1.8, 5.5, -52.45, SW_Y + 5.75, CZ, darkShutterMat);
  for (let ri = 0; ri < 7; ri += 1) {
    addBox(kontrakBalcony, 0.18, 0.03, 5.42, -52.42, SW_Y + 5.02 + ri * 0.23, CZ, darkSteelMat);
  }
  addBox(kontrakBalcony, 0.16, 1.5, 0.85, -52.35, SW_Y + 5.7, -161.18, darkRedMat);
  // Coiled black cable loop & white junction box on left recessed wall (Photo 5 left!)
  const cableCoil = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.14, 0.025, 8, 16)), darkSteelMat);
  cableCoil.position.set(-49.2, SW_Y + 6.18, -160.82);
  kontrakBalcony.add(cableCoil);
  addBox(kontrakBalcony, 0.18, 0.22, 0.12, -49.55, SW_Y + 6.08, -160.84, whiteTrimMat);

  // Hanging pale-yellow "RUKO INI / DIJUAL/DISEWAKAN / HUBUNGI / 087822647671 / 08122244131" banner
  const kontrakMat = makeBannerMat(
    512,
    256,
    (ctx, w, h) => {
      ctx.fillStyle = '#e7e47d';
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 6;
      ctx.strokeRect(5, 5, w - 10, h - 10);
      ctx.lineWidth = 2;
      ctx.strokeRect(13, 13, w - 26, h - 26);

      ctx.textAlign = 'center';
      ctx.fillStyle = '#c83444';
      ctx.font = '900 66px "Arial Black", Arial, sans-serif';
      ctx.fillText('RUKO INI', w / 2, 74, 460);

      // Royal blue middle highlight bar
      ctx.fillStyle = '#47439c';
      ctx.fillRect(22, 88, w - 44, 52);
      ctx.fillStyle = '#ffffff';
      ctx.font = '900 40px "Arial Black", Arial, sans-serif';
      ctx.fillText('DIJUAL/DISEWAKAN', w / 2, 128, 444);

      ctx.fillStyle = '#1e293b';
      ctx.font = '800 20px Arial, sans-serif';
      ctx.fillText('HUBUNGI :', w / 2, 164);

      // Phone icon circle + 2 bold phone numbers
      ctx.fillStyle = '#1e293b';
      ctx.beginPath();
      ctx.arc(92, 204, 24, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#e7e47d';
      ctx.font = '900 24px Arial, sans-serif';
      ctx.fillText('☎', 92, 212);

      ctx.fillStyle = '#1e293b';
      ctx.textAlign = 'left';
      ctx.font = '900 32px "Arial Black", Arial, sans-serif';
      ctx.fillText('087822647671', 132, 198, 340);
      ctx.fillText('08122244131', 132, 232, 340);
    },
    { doubleSide: true }
  );
  addSignPlane(kontrakBalcony, 2.42, 1.18, -48.72, SW_Y + 6.02, CZ, kontrakMat);

  // 5 crisscrossing black Bandung overhead utility wires across L2
  for (const [cy, tilt] of [
    [5.58, 0.03],
    [5.74, -0.02],
    [5.88, 0.04],
    [6.06, -0.03],
    [6.22, 0.02],
  ] as const) {
    const cable = addBox(kontrakBalcony, 0.015, 0.015, 6.0, -47.92, SW_Y + cy, CZ, darkSteelMat);
    cable.rotation.x = tilt;
  }
  group.add(kontrakBalcony);

  // =========================================================================
  // 3. MID SPLIT SIGNBOARD — "Galeri Pesta" (Blue) + "webstation" (Silver/Dark) (Photos 1, 4, 5)
  // =========================================================================
  const galeriWebGroup = new THREE.Group();
  galeriWebGroup.name = 'GaleriPestaWebstationSign';

  const galeriWebMat = makeBannerMat(1024, 208, (ctx, w, h) => {
    const splitX = Math.round(w * 0.48);

    // Left half: sky-blue Galeri Pesta
    ctx.fillStyle = '#3694d4';
    ctx.fillRect(0, 0, splitX, h);
    // Diagonal coral-red HOTLINE corner ribbon top-left
    ctx.fillStyle = '#d9534f';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(174, 0);
    ctx.lineTo(0, 148);
    ctx.closePath();
    ctx.fill();
    ctx.save();
    ctx.translate(64, 52);
    ctx.rotate(-0.68);
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.font = '800 18px Arial, sans-serif';
    ctx.fillText('HOTLINE', 0, -6);
    ctx.font = '900 20px Arial, sans-serif';
    ctx.fillText('022 91884601', 0, 16);
    ctx.restore();

    // Script "Galeri Pesta ®"
    ctx.fillStyle = '#cde6f7';
    ctx.textAlign = 'center';
    ctx.font = 'italic 700 72px "Segoe Script", Georgia, serif';
    ctx.fillText('Galeri Pesta', splitX * 0.6, 108, 310);
    ctx.font = '700 20px Arial, sans-serif';
    ctx.fillText('®', splitX - 24, 62);
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 16px Arial, sans-serif';
    ctx.fillText('SPESIALIS PERSEWAAN ALAT - ALAT PESTA', splitX * 0.56, 142, 355);
    // Bottom lighter-blue ticker strip
    ctx.fillStyle = '#5eb0e5';
    ctx.fillRect(0, h - 34, splitX, 34);
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 13px Arial, sans-serif';
    ctx.fillText('KURSI • TENDA • PANGGUNG • AC • DEKORASI • SOUND SYSTEM • CATERING', splitX / 2, h - 12, splitX - 16);

    // Right half: silver-white webstation with dark charcoal swoosh silhouette
    ctx.fillStyle = '#dde1e6';
    ctx.fillRect(splitX, 0, w - splitX, h);
    ctx.fillStyle = '#3d4249';
    ctx.beginPath();
    ctx.moveTo(splitX + 135, 0);
    ctx.lineTo(w, 0);
    ctx.lineTo(w, h - 34);
    ctx.lineTo(w - 64, h - 34);
    ctx.quadraticCurveTo(w - 135, 86, splitX + 135, 0);
    ctx.closePath();
    ctx.fill();

    // Bold red "web" + dark charcoal "station" + stylized "cm"
    ctx.textAlign = 'left';
    ctx.font = '900 76px "Arial Black", Arial, sans-serif';
    ctx.fillStyle = '#d6453d';
    ctx.fillText('web', splitX + 36, 106, 180);
    ctx.fillStyle = '#2d3238';
    ctx.fillText('station', splitX + 216, 106, 250);
    ctx.fillStyle = '#f8fafc';
    ctx.font = '900 66px "Arial Black", Arial, sans-serif';
    ctx.fillText('m', w - 76, 106, 68);

    ctx.fillStyle = '#475569';
    ctx.font = '700 20px Arial, sans-serif';
    ctx.fillText('advanced web development', splitX + 218, 142, 260);

    // Solid charcoal bottom bar
    ctx.fillStyle = '#1f242b';
    ctx.fillRect(splitX, h - 34, w - splitX, 34);
    ctx.fillStyle = '#f8fafc';
    ctx.textAlign = 'center';
    ctx.font = '800 20px Arial, sans-serif';
    ctx.fillText('ONE STOP WEB DESIGN SOLUTIONS', splitX + (w - splitX) / 2, h - 10, w - splitX - 24);
  });
  addBox(galeriWebGroup, 0.2, 1.18, 5.72, -48.14, SW_Y + 4.74, CZ, darkSteelMat);
  addSignPlane(galeriWebGroup, 5.64, 1.12, -48.03, SW_Y + 4.74, CZ, galeriWebMat);
  group.add(galeriWebGroup);

  // =========================================================================
  // 4. L1 "SOTO PADANG UDA UJANG" FASCIA + 4-DISH FOOD PHOTO VALANCE (Photos 1, 2, 4)
  // =========================================================================
  const fasciaAndFood = new THREE.Group();
  fasciaAndFood.name = 'UdaUjangFasciaAndFoodBanner';

  const udaMainMat = makeBannerMat(1024, 224, (ctx, w, h) => {
    ctx.fillStyle = '#e8db8c';
    ctx.fillRect(0, 0, w, h);

    // Faint full-width watermark Minangkabau Rumah Gadang roof curve behind
    ctx.strokeStyle = 'rgba(180, 142, 54, 0.32)';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(40, 22);
    ctx.quadraticCurveTo(w * 0.25, 130, w * 0.5, 42);
    ctx.quadraticCurveTo(w * 0.75, 130, w - 40, 22);
    ctx.stroke();

    // Left tapered crimson ribbon: "RASO NAN KHAS"
    ctx.fillStyle = '#c8232c';
    ctx.beginPath();
    ctx.moveTo(64, 84);
    ctx.lineTo(356, 108);
    ctx.lineTo(344, 152);
    ctx.lineTo(82, 152);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#fef3c7';
    ctx.textAlign = 'center';
    ctx.font = '900 28px Arial, sans-serif';
    ctx.fillText('RASO NAN KHAS', 214, 134, 240);

    // Right tapered crimson ribbon: "SALERO NAN PAS"
    ctx.fillStyle = '#c8232c';
    ctx.beginPath();
    ctx.moveTo(w - 64, 84);
    ctx.lineTo(w - 356, 108);
    ctx.lineTo(w - 344, 152);
    ctx.lineTo(w - 82, 152);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#fef3c7';
    ctx.fillText('SALERO NAN PAS', w - 214, 134, 240);

    // Center red Minang gonjong roof crown emblem
    ctx.fillStyle = '#c8232c';
    ctx.beginPath();
    ctx.moveTo(w / 2 - 74, 48);
    ctx.quadraticCurveTo(w / 2 - 28, 78, w / 2, 24);
    ctx.quadraticCurveTo(w / 2 + 28, 78, w / 2 + 74, 48);
    ctx.lineTo(w / 2 + 54, 92);
    ctx.lineTo(w / 2 - 54, 92);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#f5e6a3';
    ctx.lineWidth = 3;
    ctx.stroke();

    ctx.fillStyle = '#b91c1c';
    ctx.font = '800 20px Arial, sans-serif';
    ctx.fillText('SOTO PADANG', w / 2, 114);
    ctx.font = '900 44px Georgia, serif';
    ctx.fillText('UDA UJANG', w / 2, 156, 260);
    ctx.fillStyle = '#78350f';
    ctx.font = '700 14px Arial, sans-serif';
    ctx.fillText('Est. 2002', w / 2, 178);
    ctx.font = '800 16px Arial, sans-serif';
    ctx.fillText('DIPATIUKUR', w / 2, 206);
  });
  addBox(fasciaAndFood, 0.22, 1.24, 5.72, -48.12, SW_Y + 3.54, CZ, udaYellowMat, true);
  addSignPlane(fasciaAndFood, 5.64, 1.18, -48.0, SW_Y + 3.54, CZ, udaMainMat);

  // Hanging 4-Dish Food Photo + Red Brand Valance (bottom at SW_Y + 2.08m — clear walk-under height)
  const foodBannerMat = makeBannerMat(
    1024,
    176,
    (ctx, w, h) => {
      const rightStart = Math.round(w * 0.67);
      // Left 67%: warm dark backdrop + 4 circular plated Minang dishes
      ctx.fillStyle = '#29211b';
      ctx.fillRect(0, 0, rightStart, h);

      const dishes = [
        { cx: 86, label: '▸ Lontong Gulai Cubadak', broth: '#eab308', accent: '#f472b6', herb: '#22c55e' },
        { cx: 256, label: '▸ Soto Padang Campur', broth: '#d97706', accent: '#fb7185', herb: '#16a34a' },
        { cx: 426, label: '▸ Mie Tahu', broth: '#facc15', accent: '#fed7aa', herb: '#4ade80' },
        { cx: 596, label: '▸ Lontong Gulai Tauco', broth: '#f59e0b', accent: '#f43f5e', herb: '#22c55e' },
      ];
      for (const d of dishes) {
        // White ceramic plate rim
        ctx.fillStyle = '#f8fafc';
        ctx.beginPath();
        ctx.ellipse(d.cx, 82, 76, 66, 0, 0, Math.PI * 2);
        ctx.fill();
        // Golden curry/broth base
        ctx.fillStyle = d.broth;
        ctx.beginPath();
        ctx.ellipse(d.cx, 82, 62, 52, 0, 0, Math.PI * 2);
        ctx.fill();
        // Pink kerupuk merah & crispy toppings
        ctx.fillStyle = d.accent;
        ctx.beginPath();
        ctx.ellipse(d.cx + 18, 56, 30, 18, -0.25, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#fde68a';
        ctx.beginPath();
        ctx.ellipse(d.cx - 16, 86, 26, 18, 0.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#78350f';
        ctx.beginPath();
        ctx.arc(d.cx + 6, 92, 12, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = d.herb;
        for (let gi = 0; gi < 5; gi += 1) {
          ctx.fillRect(d.cx - 24 + gi * 11, 70 + (gi % 2) * 14, 7, 5);
        }
        // Yellow dish label ribbon underneath
        ctx.fillStyle = '#f3d86b';
        ctx.fillRect(d.cx - 72, 134, 144, 26);
        ctx.fillStyle = '#7c2d12';
        ctx.textAlign = 'center';
        ctx.font = '800 13px Arial, sans-serif';
        ctx.fillText(d.label, d.cx, 152, 136);
      }

      // Right 33%: crimson-red UDA UJANG brand panel
      const rg = ctx.createLinearGradient(rightStart, 0, w, h);
      rg.addColorStop(0, '#c8232c');
      rg.addColorStop(1, '#8c141b');
      ctx.fillStyle = rg;
      ctx.fillRect(rightStart, 0, w - rightStart, h);

      // Tilted yellow oval stamp "TELAH DIBUKA!"
      ctx.save();
      ctx.translate(rightStart + 58, 42);
      ctx.rotate(-0.22);
      ctx.fillStyle = '#eab308';
      ctx.beginPath();
      ctx.ellipse(0, 0, 44, 18, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#7f1d1d';
      ctx.textAlign = 'center';
      ctx.font = '900 11px Arial, sans-serif';
      ctx.fillText('TELAH DIBUKA!', 0, 4);
      ctx.restore();

      const rCx = rightStart + (w - rightStart) / 2;
      ctx.fillStyle = '#fef3c7';
      ctx.textAlign = 'center';
      ctx.font = '800 22px Arial, sans-serif';
      ctx.fillText('SOTO PADANG', rCx + 16, 48);
      ctx.fillStyle = '#ffffff';
      ctx.font = '900 56px Georgia, serif';
      ctx.fillText('UDA UJANG', rCx, 114, w - rightStart - 28);
      ctx.fillStyle = '#fde68a';
      ctx.font = '700 15px Arial, sans-serif';
      ctx.fillText('RASO NAN KHAS, SALERO NAN PAS', rCx, 150, w - rightStart - 24);
    },
    { doubleSide: true }
  );
  addSignPlane(fasciaAndFood, 5.62, 0.84, -47.92, SW_Y + 2.5, CZ, foodBannerMat);

  // Silver vertical corner conduit pipe on North-front edge (Photo 1 & 4 right!)
  const cornerPipe = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.042, 0.042, 3.9, 10)), silverPipeMat);
  cornerPipe.position.set(-47.96, SW_Y + 1.95, -166.38);
  fasciaAndFood.add(cornerPipe);
  group.add(fasciaAndFood);

  // =========================================================================
  // 5. CONCRETE APRON, 2 OUTDOOR DINING SETS, DOORMAT, CONE & NORTH FENCE (Photos 1-4)
  // =========================================================================
  const apronAndOutdoor = new THREE.Group();
  apronAndOutdoor.name = 'UdaUjangApronAndOutdoorDining';

  addBox(apronAndOutdoor, 4.2, 0.06, 5.72, -49.3, SW_Y + 0.01, CZ, concreteApronMat);
  // Low white tiled entry step threshold + brown coir "WELCOME" doormat
  addBox(apronAndOutdoor, 0.38, 0.06, 5.66, -50.35, SW_Y + 0.03, CZ, glossyTileMat);
  const welcomeMat = makeBannerMat(256, 128, (ctx, w, h) => {
    ctx.fillStyle = '#8b5e34';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#5c3d20';
    ctx.lineWidth = 8;
    ctx.strokeRect(8, 8, w - 16, h - 16);
    ctx.fillStyle = '#3b2410';
    ctx.textAlign = 'center';
    ctx.font = '900 42px Arial, sans-serif';
    ctx.fillText('WELCOME', w / 2, 80, 220);
  });
  addBox(apronAndOutdoor, 0.52, 0.025, 1.12, -50.0, SW_Y + 0.045, CZ, darkWoodMat);
  const matTop = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(1.06, 0.48)), welcomeMat);
  matTop.position.set(-50.0, SW_Y + 0.06, CZ);
  matTop.rotation.x = -Math.PI / 2;
  matTop.rotation.z = Math.PI / 2;
  apronAndOutdoor.add(matTop);

  // Shared helper for Uda Ujang light-oak / white-edge / black-steel tables + condiment caddy
  const addCondimentCaddy = (parent: THREE.Object3D, tx: number, tz: number) => {
    // Acrylic menu standee
    addBox(parent, 0.04, 0.24, 0.14, tx, SW_Y + 0.89, tz - 0.08, whiteTrimMat);
    // Red/brown tissue box
    addBox(parent, 0.12, 0.08, 0.12, tx + 0.06, SW_Y + 0.81, tz + 0.06, udaRedMat);
    // Lime-green lidded sambal pot
    const sambalPot = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.045, 0.038, 0.075, 10)), limeBowlMat);
    sambalPot.position.set(tx - 0.05, SW_Y + 0.81, tz + 0.12);
    parent.add(sambalPot);
    // Yellow chili/mustard squeeze bottle
    const bottle = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.024, 0.028, 0.16, 8)), yellowBottleMat);
    bottle.position.set(tx - 0.07, SW_Y + 0.85, tz - 0.02);
    parent.add(bottle);
  };

  const addBlackTolixStool = (parent: THREE.Object3D, sx: number, sz: number, withBackrest = false, backDir = 1) => {
    // Seat
    addBox(parent, 0.3, 0.03, 0.3, sx, SW_Y + 0.46, sz, darkSteelMat);
    // 4 slightly tapered legs
    for (const [lx, lz] of [
      [-0.13, -0.13],
      [0.13, -0.13],
      [-0.13, 0.13],
      [0.13, 0.13],
    ] as const) {
      addBox(parent, 0.026, 0.46, 0.026, sx + lx, SW_Y + 0.23, sz + lz, darkSteelMat);
    }
    if (withBackrest) {
      addBox(parent, 0.026, 0.42, 0.28, sx + backDir * 0.14, SW_Y + 0.68, sz, darkSteelMat);
    }
  };

  const addDiningTableSet = (parent: THREE.Object3D, cx: number, cz: number, withBackrests: boolean) => {
    // Crisp white outer trim + light oak wood tabletop
    addBox(parent, 0.7, 0.038, 1.44, cx, SW_Y + 0.75, cz, whiteTrimMat, true);
    addBox(parent, 0.66, 0.042, 1.4, cx, SW_Y + 0.752, cz, oakWoodMat, true);
    // Matte-black square tubular steel frame legs + lower stretcher bars
    for (const lx of [cx - 0.31, cx + 0.31]) {
      for (const lz of [cz - 0.68, cz + 0.68]) {
        addBox(parent, 0.036, 0.74, 0.036, lx, SW_Y + 0.37, lz, darkSteelMat);
      }
      addBox(parent, 0.03, 0.03, 1.36, lx, SW_Y + 0.16, cz, darkSteelMat);
    }
    addBox(parent, 0.62, 0.03, 0.03, cx, SW_Y + 0.16, cz - 0.68, darkSteelMat);
    addBox(parent, 0.62, 0.03, 0.03, cx, SW_Y + 0.16, cz + 0.68, darkSteelMat);

    // 4 black Tolix stools / chairs (2 front + 2 back)
    for (const dz of [-0.36, 0.36]) {
      addBlackTolixStool(parent, cx + 0.42, cz + dz, withBackrests, 1);
      addBlackTolixStool(parent, cx - 0.42, cz + dz, withBackrests, -1);
    }
    addCondimentCaddy(parent, cx, cz);
  };

  // 2 Outdoor dining tables flanking the open central entrance (z = -164.45 .. -162.75 clear!)
  addDiningTableSet(apronAndOutdoor, -49.15, -161.85, false);
  addDiningTableSet(apronAndOutdoor, -49.15, -165.35, false);

  // Lime-green weighted traffic cone on South-East apron corner (Photo 4 bottom-left!)
  addBox(apronAndOutdoor, 0.34, 0.05, 0.34, -46.9, SW_Y + 0.025, -161.35, limeConeMat);
  const greenCone = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.14, 0.62, 12)), limeConeMat);
  greenCone.position.set(-46.9, SW_Y + 0.36, -161.35);
  apronAndOutdoor.add(greenCone);

  // North boundary low black iron fence + ball post cap + tied black trash bag + 2 brown wooden planks (Photo 4 bottom-right!)
  addBox(apronAndOutdoor, 1.65, 0.04, 0.04, -48.4, SW_Y + 0.92, -166.48, darkSteelMat);
  addBox(apronAndOutdoor, 1.65, 0.04, 0.04, -48.4, SW_Y + 0.18, -166.48, darkSteelMat);
  for (let fx = -47.62; fx >= -49.18; fx -= 0.22) {
    addBox(apronAndOutdoor, 0.03, 0.94, 0.03, fx, SW_Y + 0.47, -166.48, darkSteelMat);
  }
  const fenceCap = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.06, 10, 8)), darkSteelMat);
  fenceCap.position.set(-47.62, SW_Y + 0.98, -166.48);
  apronAndOutdoor.add(fenceCap);
  const northTrashBag = new THREE.Mesh(trackGeo(new THREE.IcosahedronGeometry(0.28, 1)), trashBlackMat);
  northTrashBag.position.set(-47.9, SW_Y + 0.24, -166.22);
  apronAndOutdoor.add(northTrashBag);
  for (const dz of [-166.3, -166.38]) {
    const plank = addBox(apronAndOutdoor, 1.05, 0.05, 0.07, -48.3, SW_Y + 0.05, dz, darkWoodMat);
    plank.rotation.y = 0.08;
  }
  group.add(apronAndOutdoor);

  // =========================================================================
  // 6. WALK-IN SOTO PADANG DINING INTERIOR & GLOWING REAR KITCHEN ETALASE (Photos 2 & 3)
  // =========================================================================
  const walkInInterior = new THREE.Group();
  walkInInterior.name = 'UdaUjangWalkInInterior';

  // Mustard-yellow jamb pillars & folded brown accordion harmonika doors at x = -50.45
  addBox(walkInInterior, 0.24, 3.1, 0.24, -50.45, SW_Y + 1.55, -160.86, mustardWallMat);
  addBox(walkInInterior, 0.24, 3.1, 0.24, -50.45, SW_Y + 1.55, -166.34, mustardWallMat);
  for (const baseZ of [-161.12, -166.08]) {
    for (let pi = 0; pi < 4; pi += 1) {
      addBox(
        walkInInterior,
        0.18,
        3.02,
        0.045,
        -50.45 + (pi % 2 === 0 ? 0.03 : -0.03),
        SW_Y + 1.51,
        baseZ + (baseZ > CZ ? -pi * 0.06 : pi * 0.06),
        harmonikaBrownMat
      );
    }
  }

  // Glossy off-white tiled floor, ceiling with 2 warm LED strip tubes, mustard-ochre side walls + grey dado stripe
  addBox(walkInInterior, 6.0, 0.08, 5.72, -53.45, SW_Y + 0.03, CZ, glossyTileMat);
  addBox(walkInInterior, 6.0, 0.12, 5.72, -53.45, SW_Y + 3.12, CZ, whiteTrimMat);
  for (const lz of [-162.2, -165.0]) {
    addBox(walkInInterior, 3.6, 0.04, 0.18, -53.2, SW_Y + 3.04, lz, ledWarmMat);
  }
  for (const sideZ of [-160.78, -166.42]) {
    addBox(walkInInterior, 6.0, 1.55, 0.14, -53.45, SW_Y + 2.34, sideZ, mustardWallMat);
    addBox(walkInInterior, 6.0, 0.14, 0.15, -53.45, SW_Y + 1.55, sideZ, dadoGreyMat);
    addBox(walkInInterior, 6.0, 1.48, 0.14, -53.45, SW_Y + 0.74, sideZ, wainscotCreamMat);
  }
  addBox(walkInInterior, 0.18, 3.2, 5.72, -56.35, SW_Y + 1.6, CZ, wainscotCreamMat);

  // 3 Interior dining table sets with high-back Tolix steel chairs (leaving central aisle z = -164.4 .. -162.8 clear)
  addDiningTableSet(walkInInterior, -51.75, -161.95, true);
  addDiningTableSet(walkInInterior, -53.15, -161.95, true);
  addDiningTableSet(walkInInterior, -52.25, -165.35, true);

  // Rear-left ornate carved cream folding divider screen (Partisi Krawangan) + big glass kerupuk jar on stand (Photo 3!)
  const latticeMat = makeBannerMat(256, 384, (ctx, w, h) => {
    ctx.fillStyle = '#c8bfb0';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#786e60';
    ctx.lineWidth = 8;
    ctx.strokeRect(8, 8, w - 16, h - 16);
    ctx.lineWidth = 2;
    for (let gx = 24; gx < w - 16; gx += 26) {
      for (let gy = 24; gy < h - 16; gy += 26) {
        ctx.strokeRect(gx, gy, 18, 18);
      }
    }
  });
  for (const pz of [-161.85, -162.85]) {
    addBox(walkInInterior, 0.08, 1.95, 0.92, -54.85, SW_Y + 0.98, pz, wainscotCreamMat);
    addSignPlane(walkInInterior, 0.88, 1.9, -54.8, SW_Y + 0.98, pz, latticeMat);
  }
  // Black steel kerupuk jar stand + translucent glass toples kerupuk with red lid
  addBox(walkInInterior, 0.44, 0.88, 0.44, -54.15, SW_Y + 0.44, -163.55, darkSteelMat);
  const jarFill = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.13, 0.13, 0.34, 12)), kerupukFillMat);
  jarFill.position.set(-54.15, SW_Y + 1.08, -163.55);
  const jarGlass = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.15, 0.15, 0.42, 12)), kerupukGlassMat);
  jarGlass.position.set(-54.15, SW_Y + 1.11, -163.55);
  const jarLid = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.155, 0.155, 0.05, 12)), udaRedMat);
  jarLid.position.set(-54.15, SW_Y + 1.34, -163.55);
  walkInInterior.add(jarFill, jarGlass, jarLid);

  // Rear-right illuminated glass Soto Padang kitchen etalase counter (Photo 3 rear-right!)
  addBox(walkInInterior, 0.95, 1.05, 2.15, -55.45, SW_Y + 0.53, -165.1, wainscotCreamMat, true);
  addBox(walkInInterior, 0.06, 0.24, 2.15, -54.96, SW_Y + 1.18, -165.1, udaRedMat);
  const etalaseMat = makeBannerMat(
    512,
    256,
    (ctx, w, h) => {
      ctx.fillStyle = '#3b2e26';
      ctx.fillRect(0, 0, w, h);
      // Warm interior kitchen glow top strip
      ctx.fillStyle = '#fef3c7';
      ctx.fillRect(16, 12, w - 32, 14);
      // Vivid red Minang gonjong roof sticker + bold yellow "SOTO PADANG"
      ctx.fillStyle = '#b91c1c';
      ctx.beginPath();
      ctx.moveTo(46, 54);
      ctx.quadraticCurveTo(w * 0.28, 126, w / 2, 38);
      ctx.quadraticCurveTo(w * 0.72, 126, w - 46, 54);
      ctx.lineTo(w - 72, 198);
      ctx.lineTo(72, 198);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 6;
      ctx.stroke();

      ctx.fillStyle = '#facc15';
      ctx.textAlign = 'center';
      ctx.font = '900 54px Georgia, serif';
      ctx.fillText('SOTO PADANG', w / 2, 166, 360);
      ctx.fillStyle = '#ffffff';
      ctx.font = '800 22px Arial, sans-serif';
      ctx.fillText('UDA UJANG • DIPATI UKUR', w / 2, 232);
    },
    { emissiveHex: 0x3b2a14, emissiveIntensity: 0.55 }
  );
  addBox(walkInInterior, 0.14, 1.18, 2.15, -55.02, SW_Y + 1.9, -165.1, silverPipeMat);
  addSignPlane(walkInInterior, 2.04, 1.08, -54.94, SW_Y + 1.9, -165.1, etalaseMat);
  // Stainless soup cauldron behind counter + white pantry shelf on far-North wall
  const cauldron = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.24, 0.22, 0.42, 12)), silverPipeMat);
  cauldron.position.set(-55.45, SW_Y + 1.32, -164.65);
  walkInInterior.add(cauldron);
  addBox(walkInInterior, 0.48, 2.35, 0.46, -55.25, SW_Y + 1.18, -166.12, whiteTrimMat);

  group.add(walkInInterior);

  const dispose = () => {
    geometries.forEach((g) => g.dispose());
    materials.forEach((m) => m.dispose());
    textures.forEach((t) => t.dispose());
  };

  return { group, dispose };
}
