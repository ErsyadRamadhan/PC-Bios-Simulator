import * as THREE from 'three';

export interface RezHaircutOptions {
  groundY: number;
}

export interface RezHaircutHandle {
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

function drawRezLogo(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  bgHex: string,
  textHex: string,
  scissorHex: string
): void {
  ctx.fillStyle = bgHex;
  ctx.fillRect(0, 0, w, h);

  // Arched bold serif "REZ"
  ctx.fillStyle = textHex;
  ctx.textAlign = 'center';
  ctx.font = '900 112px Georgia, "Times New Roman", serif';
  ctx.fillText('REZ', w / 2, 132);

  // Crossed vintage barber scissors (blades + pivot screw + finger loops + tang tails)
  ctx.save();
  ctx.translate(w / 2, 266);
  ctx.strokeStyle = scissorHex;
  ctx.fillStyle = scissorHex;
  ctx.lineWidth = 14;
  ctx.lineCap = 'round';
  for (const dir of [-1, 1] as const) {
    ctx.save();
    ctx.rotate(dir * 0.68);
    // Blade tapering upward
    ctx.beginPath();
    ctx.moveTo(-6, 48);
    ctx.lineTo(6, 48);
    ctx.lineTo(2, -108);
    ctx.lineTo(-2, -108);
    ctx.closePath();
    ctx.fill();
    // Finger ring loop
    ctx.beginPath();
    ctx.arc(0, 74, 28, 0, Math.PI * 2);
    ctx.lineWidth = 12;
    ctx.stroke();
    // Tang tail
    ctx.beginPath();
    ctx.moveTo(dir * 26, 86);
    ctx.quadraticCurveTo(dir * 44, 102, dir * 32, 118);
    ctx.lineWidth = 8;
    ctx.stroke();
    ctx.restore();
  }
  // Center pivot screw
  ctx.fillStyle = bgHex;
  ctx.beginPath();
  ctx.arc(0, 0, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Serif "Haircut & Shaves"
  ctx.fillStyle = textHex;
  ctx.textAlign = 'center';
  ctx.font = '700 46px Georgia, "Times New Roman", serif';
  ctx.fillText('Haircut & Shaves', w / 2, h - 54, w - 48);
}

/**
 * 1:1 Photo-faithful walk-in "REZ Haircut & Shaves" barbershop
 * immediately North of the KABOBS/RedDoorz LED Pylon (Jl. Dipati Ukur West side, z = -194.6 .. -200.4, center z = -197.5).
 */
export function buildRezHaircutBuilding(options: RezHaircutOptions): RezHaircutHandle {
  const SW_Y = options.groundY;
  const CZ = -197.5;
  const group = new THREE.Group();
  group.name = 'RezHaircutBuilding';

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

  // Shared materials calibrated to both close-up photos
  const darkSteelMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x1c1f24, roughness: 0.5, metalness: 0.48 }));
  const hunterGreenMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x265239, roughness: 0.62, metalness: 0.25 }));
  const whitePostMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xeef1f4, roughness: 0.48, metalness: 0.22 }));
  const chromeMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xd8dee6, roughness: 0.22, metalness: 0.82 }));
  const leatherBlackMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.42, metalness: 0.12 }));
  const concreteFloorMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x9ca1a6, roughness: 0.88 }));
  const darkTileMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x3a3e45, roughness: 0.38, metalness: 0.08 }));
  const creamWallMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xe6e1d6, roughness: 0.8 }));
  const darkWoodMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x4b3626, roughness: 0.72 }));
  const weedGreenMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x3b6e28, roughness: 0.82 }));
  const mirrorMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.08, metalness: 0.9 }));
  const warmGlowMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xfff8e7, emissive: 0xfde68a, emissiveIntensity: 1.45, roughness: 0.2 })
  );
  const darkGlassMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x1b2430,
      transparent: true,
      opacity: 0.48,
      roughness: 0.12,
      metalness: 0.46,
    })
  );

  // Procedural matte dark-charcoal corrugated zinc fascia texture (Photos 1 & 2)
  const darkCorrugZincMat = (() => {
    const res = makeCanvas(256, 128);
    let tex: THREE.CanvasTexture | null = null;
    if (res) {
      const { ctx } = res;
      ctx.fillStyle = '#26282b';
      ctx.fillRect(0, 0, 256, 128);
      for (let x = 0; x < 256; x += 16) {
        ctx.fillStyle = 'rgba(255, 255, 255, 0.09)';
        ctx.fillRect(x, 0, 5, 128);
        ctx.fillStyle = 'rgba(0, 0, 0, 0.28)';
        ctx.fillRect(x + 8, 0, 6, 128);
      }
      tex = trackTex(makeTex(res.canvas, 3, 1, true));
    }
    return trackMat(
      new THREE.MeshStandardMaterial({ color: 0xffffff, map: tex ?? undefined, roughness: 0.64, metalness: 0.34 })
    );
  })();

  // Procedural weathered galvanized corrugated awning texture
  const weatheredAwningMat = (() => {
    const res = makeCanvas(256, 64);
    let tex: THREE.CanvasTexture | null = null;
    if (res) {
      const { ctx } = res;
      ctx.fillStyle = '#9aa0a4';
      ctx.fillRect(0, 0, 256, 64);
      for (let x = 0; x < 256; x += 14) {
        ctx.fillStyle = x % 28 === 0 ? 'rgba(62, 54, 42, 0.34)' : 'rgba(255, 255, 255, 0.28)';
        ctx.fillRect(x, 0, 6, 64);
      }
      tex = trackTex(makeTex(res.canvas, 2, 1, true));
    }
    return trackMat(
      new THREE.MeshStandardMaterial({ color: 0xffffff, map: tex ?? undefined, roughness: 0.72, metalness: 0.28 })
    );
  })();

  // =========================================================================
  // 1. DARK CORRUGATED ZINC FASCIA + HUNTER-GREEN "REZ" BOARD + WHITE SIDE LIGHTBOX (Photos 1 & 2)
  // =========================================================================
  const fasciaGroup = new THREE.Group();
  fasciaGroup.name = 'RezCorrugatedFasciaAndLightbox';

  // Corrugated dark-charcoal zinc upper parapet box (flush back to storefront x = -50.65)
  addBox(fasciaGroup, 2.15, 2.35, 5.65, -49.62, SW_Y + 4.18, CZ, darkCorrugZincMat, true);

  // Main matte hunter-green "REZ / Haircut & Shaves" front signboard
  const mainRezMat = makeBannerMat(512, 512, (ctx, w, h) => {
    drawRezLogo(ctx, w, h, '#3a4d42', '#eef2ef', '#e4cd5b');
  });
  addBox(fasciaGroup, 0.08, 2.18, 2.88, -48.55, SW_Y + 4.18, CZ, darkSteelMat, true);
  addSignPlane(fasciaGroup, 2.82, 2.12, -48.495, SW_Y + 4.18, CZ, mainRezMat);

  // Protruding rounded-square white double-sided side lightbox at South-East corner (Photos 1 & 2!)
  const sideLightboxMat = makeBannerMat(
    512,
    512,
    (ctx, w, h) => {
      drawRezLogo(ctx, w, h, '#f4f6f5', '#233b2e', '#233b2e');
      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 10;
      ctx.strokeRect(5, 5, w - 10, h - 10);
    },
    { emissiveHex: 0x1c211e, emissiveIntensity: 0.25 }
  );
  addBox(fasciaGroup, 1.24, 1.24, 0.24, -47.92, SW_Y + 4.18, -195.25, whitePostMat, true);
  addSignPlane(fasciaGroup, 1.18, 1.18, -47.92, SW_Y + 4.18, -195.12, sideLightboxMat, 0);
  addSignPlane(fasciaGroup, 1.18, 1.18, -47.92, SW_Y + 4.18, -195.38, sideLightboxMat, Math.PI);

  // 2 small angled silver-grey LED floodlights seated cleanly on front awning lip shining up at REZ board (Photo 1!)
  for (const fz of [-196.6, -198.4]) {
    const lamp = addBox(fasciaGroup, 0.14, 0.1, 0.18, -47.42, SW_Y + 2.89, fz, chromeMat);
    lamp.rotation.z = 0.42;
    const lens = addBox(fasciaGroup, 0.1, 0.03, 0.14, -47.48, SW_Y + 2.93, fz, warmGlowMat);
    lens.rotation.z = 0.42;
  }
  group.add(fasciaGroup);

  // =========================================================================
  // 2. CORRUGATED AWNING, BARBER POLE, "40K" CHECKERED BANNER & GREEN BENCH (Photos 1 & 2)
  // =========================================================================
  const awningProps = new THREE.Group();
  awningProps.name = 'RezCorrugatedAwningAndBarberProps';

  // Weathered corrugated galvanized awning extending flush to storefront (-50.65) with zero sky gap or RedDoorz Pylon clip
  const awning = addBox(awningProps, 3.55, 0.06, 5.7, -48.92, SW_Y + 2.94, -197.52, weatheredAwningMat, true);
  awning.rotation.z = -0.09;
  // South dark-green tubular support posts + North crisp white tubular corner post (Photo 1 & 2!)
  addBox(awningProps, 0.055, 2.75, 0.055, -47.32, SW_Y + 1.38, -195.18, hunterGreenMat);
  addBox(awningProps, 0.055, 2.75, 0.055, -48.18, SW_Y + 1.38, -195.18, hunterGreenMat);
  addBox(awningProps, 0.055, 2.75, 0.055, -48.95, SW_Y + 1.38, -195.18, hunterGreenMat);
  addBox(awningProps, 0.06, 2.76, 0.06, -47.32, SW_Y + 1.38, -200.15, whitePostMat);

  // Classic Red-White-Blue Diagonal-Striped Barber Pole mounted on front-South post (Photos 1 & 2!)
  const barberPoleMat = (() => {
    const res = makeCanvas(128, 128);
    let tex: THREE.CanvasTexture | null = null;
    if (res) {
      const { ctx } = res;
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, 128, 128);
      ctx.lineWidth = 22;
      for (let i = -128; i < 256; i += 64) {
        ctx.strokeStyle = '#dc2626';
        ctx.beginPath();
        ctx.moveTo(i, 0);
        ctx.lineTo(i + 128, 128);
        ctx.stroke();
        ctx.strokeStyle = '#1d4ed8';
        ctx.beginPath();
        ctx.moveTo(i + 32, 0);
        ctx.lineTo(i + 160, 128);
        ctx.stroke();
      }
      tex = trackTex(makeTex(res.canvas, 1, 2, true));
    }
    return trackMat(new THREE.MeshStandardMaterial({ color: 0xffffff, map: tex ?? undefined, roughness: 0.24 }));
  })();
  const bPoleCyl = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.085, 0.085, 0.54, 14)), barberPoleMat);
  bPoleCyl.position.set(-47.2, SW_Y + 2.28, -195.18);
  const bCapTop = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.095, 0.095, 0.06, 12)), chromeMat);
  bCapTop.position.set(-47.2, SW_Y + 2.57, -195.18);
  const bCapBot = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.095, 0.095, 0.06, 12)), chromeMat);
  bCapBot.position.set(-47.2, SW_Y + 1.99, -195.18);
  addBox(awningProps, 0.1, 0.03, 0.03, -47.26, SW_Y + 2.52, -195.18, chromeMat);
  addBox(awningProps, 0.1, 0.03, 0.03, -47.26, SW_Y + 2.04, -195.18, chromeMat);
  awningProps.add(bPoleCyl, bCapTop, bCapBot);

  // South-side "40K" price banner with black-and-white checkered barber border & scissors icon (Photos 1 & 2!)
  const price40kMat = makeBannerMat(
    384,
    224,
    (ctx, w, h) => {
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#b91c1c';
      ctx.textAlign = 'left';
      ctx.font = '900 108px "Arial Black", Arial, sans-serif';
      ctx.fillText('40K', 26, 124, 240);
      // Stylized scissors icon on right
      ctx.strokeStyle = '#1e293b';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(300, 44);
      ctx.lineTo(352, 118);
      ctx.moveTo(352, 44);
      ctx.lineTo(300, 118);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(304, 128, 12, 0, Math.PI * 2);
      ctx.arc(346, 128, 12, 0, Math.PI * 2);
      ctx.stroke();

      // Dark green trim + black-and-white checkered barber stripe along bottom
      ctx.fillStyle = '#265239';
      ctx.fillRect(0, h - 54, w, 24);
      for (let x = 0; x < w; x += 20) {
        for (let r = 0; r < 2; r += 1) {
          ctx.fillStyle = ((x / 20) + r) % 2 === 0 ? '#111827' : '#ffffff';
          ctx.fillRect(x, h - 30 + r * 15, 20, 15);
        }
      }
    },
    { doubleSide: true }
  );
  addSignPlane(awningProps, 1.45, 0.92, -48.2, SW_Y + 2.22, -195.135, price40kMat, 0);

  // Wild green sidewalk weed bush sprouting at base of front South post (Photos 1 & 2 bottom!)
  const weedBush = new THREE.Mesh(trackGeo(new THREE.DodecahedronGeometry(0.24, 0)), weedGreenMat);
  weedBush.position.set(-47.32, SW_Y + 0.16, -195.18);
  weedBush.scale.set(1.2, 0.78, 1.15);
  awningProps.add(weedBush);

  // Long dark-green tubular steel slatted waiting bench along South porch side (clear of parked scooters!)
  for (let si = 0; si < 6; si += 1) {
    addBox(awningProps, 0.04, 0.04, 2.05, -49.25 - si * 0.085, SW_Y + 0.44, -196.25, hunterGreenMat);
  }
  for (const lz of [-195.35, -196.25, -197.15]) {
    addBox(awningProps, 0.5, 0.04, 0.04, -49.47, SW_Y + 0.4, lz, hunterGreenMat);
    addBox(awningProps, 0.04, 0.42, 0.04, -49.25, SW_Y + 0.21, lz, hunterGreenMat);
    addBox(awningProps, 0.04, 0.42, 0.04, -49.69, SW_Y + 0.21, lz, hunterGreenMat);
  }
  group.add(awningProps);

  // =========================================================================
  // 3. WALK-IN BARBERSHOP INTERIOR: GLASS FRONT, "BUKA / OPEN", 2 BARBER CHAIRS & MIRRORS (Photo 1 right)
  // =========================================================================
  const interiorGroup = new THREE.Group();
  interiorGroup.name = 'RezWalkInBarbershopInterior';

  // Flush concrete porch pad (-50.6 .. -47.2) + dark-tiled interior floor (-55.4 .. -50.6) + ceiling + walls
  addBox(interiorGroup, 3.4, 0.016, 5.65, -48.9, SW_Y + 0.004, CZ, concreteFloorMat);
  addBox(interiorGroup, 4.8, 0.08, 5.5, -53.0, SW_Y + 0.04, CZ, darkTileMat);
  addBox(interiorGroup, 4.8, 0.12, 5.5, -53.0, SW_Y + 3.05, CZ, darkWoodMat);
  for (const lz of [-195.8, -197.5, -199.2]) {
    const dl = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.1, 0.1, 0.04, 10)), warmGlowMat);
    dl.position.set(-53.0, SW_Y + 2.98, lz);
    interiorGroup.add(dl);
  }
  addBox(interiorGroup, 0.18, 3.1, 5.5, -55.35, SW_Y + 1.55, CZ, creamWallMat);
  addBox(interiorGroup, 4.8, 3.1, 0.14, -53.0, SW_Y + 1.55, -194.75, creamWallMat);
  addBox(interiorGroup, 4.8, 3.1, 0.14, -53.0, SW_Y + 1.55, -200.25, creamWallMat);

  // Dark-aluminum framed glass storefront at x = -50.65 split around wide open doorway (z = -199.6 .. -197.8)
  addBox(interiorGroup, 0.14, 0.72, 3.05, -50.65, SW_Y + 0.36, -196.28, creamWallMat);
  addBox(interiorGroup, 0.08, 2.3, 3.0, -50.65, SW_Y + 1.88, -196.28, darkGlassMat);
  addBox(interiorGroup, 0.12, 3.05, 0.08, -50.65, SW_Y + 1.52, -197.8, darkSteelMat);
  addBox(interiorGroup, 0.12, 3.05, 0.08, -50.65, SW_Y + 1.52, -199.6, darkSteelMat);
  addBox(interiorGroup, 0.12, 0.62, 1.84, -50.65, SW_Y + 2.74, -198.7, darkGlassMat);
  addBox(interiorGroup, 0.12, 0.08, 1.84, -50.65, SW_Y + 2.42, -198.7, darkSteelMat);

  // Gold-on-black "BUKA / OPEN • OPENING HOURS 10:00 - 21:00" glass door sign (Photo 1 right!)
  const bukaOpenMat = makeBannerMat(192, 224, (ctx, w, h) => {
    ctx.fillStyle = '#18181b';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#d4af37';
    ctx.lineWidth = 6;
    ctx.strokeRect(6, 6, w - 12, h - 12);
    ctx.fillStyle = '#facc15';
    ctx.textAlign = 'center';
    ctx.font = '900 38px Arial, sans-serif';
    ctx.fillText('BUKA', w / 2, 64);
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 28px Arial, sans-serif';
    ctx.fillText('OPEN', w / 2, 102);
    ctx.fillStyle = '#d4af37';
    ctx.font = '700 18px Arial, sans-serif';
    ctx.fillText('OPENING HOURS', w / 2, 148);
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 22px Arial, sans-serif';
    ctx.fillText('10:00 - 21:00', w / 2, 184);
  });
  addSignPlane(interiorGroup, 0.36, 0.44, -50.56, SW_Y + 1.52, -197.35, bukaOpenMat);

  // 2 Vintage Hydraulic Barber Chairs + 2 Framed Backlit Wall Mirrors + Dark-Wood Grooming Counter
  addBox(interiorGroup, 0.56, 0.86, 4.6, -54.85, SW_Y + 0.43, CZ, darkWoodMat, true);
  addBox(interiorGroup, 0.6, 0.05, 4.64, -54.85, SW_Y + 0.88, CZ, darkSteelMat);
  for (const cz of [-196.3, -198.6]) {
    // Hydraulic chrome base & stem
    const base = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.28, 0.3, 0.06, 12)), chromeMat);
    base.position.set(-53.2, SW_Y + 0.09, cz);
    const stem = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.05, 0.05, 0.44, 10)), chromeMat);
    stem.position.set(-53.2, SW_Y + 0.34, cz);
    interiorGroup.add(base, stem);
    // Padded black leather seat, reclining backrest & headrest
    addBox(interiorGroup, 0.54, 0.12, 0.52, -53.2, SW_Y + 0.58, cz, leatherBlackMat, true);
    addBox(interiorGroup, 0.12, 0.58, 0.5, -52.96, SW_Y + 0.88, cz, leatherBlackMat, true);
    addBox(interiorGroup, 0.1, 0.18, 0.28, -52.95, SW_Y + 1.26, cz, leatherBlackMat);
    // Chrome armrests & footrest bar
    addBox(interiorGroup, 0.48, 0.04, 0.04, -53.18, SW_Y + 0.78, cz - 0.28, chromeMat);
    addBox(interiorGroup, 0.48, 0.04, 0.04, -53.18, SW_Y + 0.78, cz + 0.28, chromeMat);
    addBox(interiorGroup, 0.18, 0.03, 0.34, -53.52, SW_Y + 0.24, cz, chromeMat);

    // Tall framed backlit wall mirror behind counter
    addBox(interiorGroup, 0.06, 1.48, 0.96, -55.22, SW_Y + 1.72, cz, darkSteelMat);
    addSignPlane(interiorGroup, 0.88, 1.4, -55.18, SW_Y + 1.72, cz, mirrorMat);
    // Grooming bottles & folded white towel on counter
    addBox(interiorGroup, 0.16, 0.08, 0.24, -54.82, SW_Y + 0.94, cz - 0.32, whitePostMat);
    const spray = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.03, 0.035, 0.18, 8)), chromeMat);
    spray.position.set(-54.82, SW_Y + 1.0, cz + 0.28);
    interiorGroup.add(spray);
  }

  group.add(interiorGroup);

  const dispose = () => {
    geometries.forEach((g) => g.dispose());
    materials.forEach((m) => m.dispose());
    textures.forEach((t) => t.dispose());
  };

  return { group, dispose };
}
