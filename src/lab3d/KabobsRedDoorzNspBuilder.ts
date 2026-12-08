import * as THREE from 'three';

export interface KabobsRedDoorzNspOptions {
  groundY: number;
}

export interface KabobsRedDoorzNspHandle {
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
 * 1:1 Photo-faithful 4-story walk-in "KABOBS Premium Kebab" (L1-L2) + "RedDoorz Plus @ Dipati Ukur" (L3-L4) +
 * Iconic Cobalt-Blue ACP Tower ("KOST PREMIUM NSP") & RedDoorz 6-Icon Amenity Pylon
 * immediately North of the Gang Kecil (Jl. Dipati Ukur West side, z = -174.6 .. -194.6).
 */
export function buildKabobsRedDoorzNspBuilding(options: KabobsRedDoorzNspOptions): KabobsRedDoorzNspHandle {
  const SW_Y = options.groundY;
  const group = new THREE.Group();
  group.name = 'KabobsRedDoorzNspBuilding';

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

  // Shared materials calibrated to the 8 reference photos
  const concretePoleMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xa6aab0, roughness: 0.88 }));
  const darkConcreteMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x454a52, roughness: 0.88 }));
  const darkSteelMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x1d2127, roughness: 0.5, metalness: 0.48 }));
  const acpGreyMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x9aa4af, roughness: 0.44, metalness: 0.34 }));
  const whiteColumnMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xe6e8eb, roughness: 0.72 }));
  const marblePierMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xcfd2d5, roughness: 0.38, metalness: 0.08 }));
  const creamWallMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xd8d3c8, roughness: 0.82 }));
  const paleYellowSlabMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xe4d58c, roughness: 0.62 }));
  const peachSlabMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xd9b399, roughness: 0.72 }));
  const mintSlabMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x9ecdc9, roughness: 0.68 }));
  const darkMarbleFloorMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x4a382c, roughness: 0.34, metalness: 0.08 }));
  const woodSlatMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x9c8268, roughness: 0.68 }));
  const darkWoodMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x4a3728, roughness: 0.74 }));
  const creamStoolMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xe8e3d5, roughness: 0.44, metalness: 0.2 }));
  const redDoorzPinkMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xd95367, roughness: 0.46 }));
  const yellowChainMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xeab308, roughness: 0.48 }));
  const palmGreenMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x3b7a2a, roughness: 0.72 }));
  const cordylineRedMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xa32638, roughness: 0.68 }));
  const sofaBeigeMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xbeb5a5, roughness: 0.82 }));
  const doormatBlueMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x254878, roughness: 0.88 }));
  const greenBackMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x2d6a4f, roughness: 0.8 }));
  const warmGlowMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xfff8e7, emissive: 0xfde68a, emissiveIntensity: 1.5, roughness: 0.2 })
  );
  const darkGlassMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      transparent: true,
      opacity: 0.56,
      roughness: 0.14,
      metalness: 0.48,
    })
  );
  const frostedGlassMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xcbd5e1,
      transparent: true,
      opacity: 0.52,
      roughness: 0.26,
      metalness: 0.22,
    })
  );

  // Procedural flagstone forecourt texture (Photos 2, 3, 4)
  const flagstoneMat = (() => {
    const res = makeCanvas(256, 256);
    let tex: THREE.CanvasTexture | null = null;
    if (res) {
      const { ctx } = res;
      ctx.fillStyle = '#5c6066';
      ctx.fillRect(0, 0, 256, 256);
      ctx.strokeStyle = '#8b9098';
      ctx.lineWidth = 4;
      for (let y = 0; y < 256; y += 64) {
        for (let x = 0; x < 256; x += 64) {
          ctx.fillStyle = (x + y) % 128 === 0 ? '#676b72' : '#55595f';
          ctx.fillRect(x + 3, y + 3, 58, 58);
          ctx.strokeRect(x + 2, y + 2, 60, 60);
        }
      }
      tex = trackTex(makeTex(res.canvas, 4, 12, true));
    }
    return trackMat(new THREE.MeshStandardMaterial({ color: 0xffffff, map: tex ?? undefined, roughness: 0.88 }));
  })();

  // Procedural translucent ribbed polycarbonate skylight texture (Photos 1, 2, 6)
  const polyCanopyMat = (() => {
    const res = makeCanvas(128, 128);
    let tex: THREE.CanvasTexture | null = null;
    if (res) {
      const { ctx } = res;
      ctx.fillStyle = '#d8dde2';
      ctx.fillRect(0, 0, 128, 128);
      ctx.fillStyle = 'rgba(100, 108, 118, 0.36)';
      for (let x = 0; x < 128; x += 8) ctx.fillRect(x, 0, 2, 128);
      ctx.fillStyle = 'rgba(82, 74, 58, 0.28)';
      ctx.fillRect(0, 0, 128, 14);
      tex = trackTex(makeTex(res.canvas, 10, 2, true));
    }
    return trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        map: tex ?? undefined,
        transparent: true,
        opacity: 0.72,
        roughness: 0.36,
        side: THREE.DoubleSide,
      })
    );
  })();

  // Procedural silver-white grooved ACP parapet texture (Photo 1 top)
  const silverAcpParapetMat = (() => {
    const res = makeCanvas(256, 128);
    let tex: THREE.CanvasTexture | null = null;
    if (res) {
      const { ctx } = res;
      ctx.fillStyle = '#d3d7dc';
      ctx.fillRect(0, 0, 256, 128);
      ctx.fillStyle = '#9aa1aa';
      for (let x = 0; x < 256; x += 32) ctx.fillRect(x, 0, 2, 128);
      ctx.fillStyle = 'rgba(85, 88, 92, 0.16)';
      ctx.fillRect(0, 0, 256, 22);
      tex = trackTex(makeTex(res.canvas, 4, 1, true));
    }
    return trackMat(
      new THREE.MeshStandardMaterial({ color: 0xffffff, map: tex ?? undefined, roughness: 0.44, metalness: 0.26 })
    );
  })();

  // Procedural cobalt-blue ACP grid tower texture (Photos 1, 7, 8)
  const blueAcpTowerMat = (() => {
    const res = makeCanvas(256, 512);
    let tex: THREE.CanvasTexture | null = null;
    if (res) {
      const { ctx } = res;
      ctx.fillStyle = '#1769aa';
      ctx.fillRect(0, 0, 256, 512);
      ctx.strokeStyle = '#d8e8f5';
      ctx.lineWidth = 4;
      for (let x = 0; x <= 256; x += 128) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, 512);
        ctx.stroke();
      }
      for (let y = 0; y <= 512; y += 64) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(256, y);
        ctx.stroke();
      }
      tex = trackTex(makeTex(res.canvas, 1, 2, true));
    }
    return trackMat(
      new THREE.MeshStandardMaterial({ color: 0xffffff, map: tex ?? undefined, roughness: 0.28, metalness: 0.36 })
    );
  })();

  // =========================================================================
  // 1. PLN TRANSFORMER BAY + WIRE-MESH GATE + VERTICAL "KABOBS CHICKEN KEBAB" BANNER (z = -174.6 .. -177.8)
  // =========================================================================
  const transformerGroup = new THREE.Group();
  transformerGroup.name = 'KabobsTransformerAndBanner';

  for (const [px, pz] of [
    [-47.95, -175.35],
    [-48.55, -177.25],
  ] as const) {
    const pole = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.14, 0.18, 10.6, 10)), concretePoleMat);
    pole.position.set(px, SW_Y + 5.3, pz);
    pole.castShadow = true;
    transformerGroup.add(pole);
  }
  // Elevated ribbed grey PLN transformer box ("trafo tiang") + steel platform & ceramic insulators
  addBox(transformerGroup, 1.15, 0.12, 2.5, -48.25, SW_Y + 5.15, -176.3, darkSteelMat);
  addBox(transformerGroup, 0.96, 1.16, 1.48, -48.25, SW_Y + 5.82, -176.3, acpGreyMat, true);
  for (let rf = -0.62; rf <= 0.62; rf += 0.16) {
    addBox(transformerGroup, 1.04, 0.96, 0.05, -48.25, SW_Y + 5.82, -176.3 + rf, darkConcreteMat);
  }
  for (const iz of [-175.95, -176.3, -176.65]) {
    const ins = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.05, 0.06, 0.34, 8)), whiteColumnMat);
    ins.position.set(-48.25, SW_Y + 6.56, iz);
    transformerGroup.add(ins);
  }

  // Wire-mesh security enclosure gate + backing wall + small gate wall sconce lamp (Photos 2 & 3 left!)
  addBox(transformerGroup, 0.14, 3.0, 3.0, -50.2, SW_Y + 1.5, -176.2, greenBackMat);
  addBox(transformerGroup, 0.06, 2.8, 0.06, -49.1, SW_Y + 1.4, -174.85, darkSteelMat);
  addBox(transformerGroup, 0.06, 2.8, 0.06, -49.1, SW_Y + 1.4, -177.55, darkSteelMat);
  for (let gy = 0.35; gy <= 2.75; gy += 0.45) {
    addBox(transformerGroup, 0.03, 0.03, 2.72, -49.1, SW_Y + gy, -176.2, darkSteelMat);
  }
  for (let gz = -175.05; gz >= -177.35; gz -= 0.32) {
    addBox(transformerGroup, 0.03, 2.76, 0.03, -49.1, SW_Y + 1.4, gz, darkSteelMat);
  }
  addBox(transformerGroup, 0.16, 0.22, 0.16, -49.02, SW_Y + 2.35, -177.45, darkSteelMat);

  // Tall vertical hanging yellow-orange-red "KABOBS • BARU! CHICKEN KEBAB" street banner (Photos 2, 3, 6!)
  const kabobsVertMat = makeBannerMat(
    320,
    768,
    (ctx, w, h) => {
      const g = ctx.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, '#f4d35e');
      g.addColorStop(0.55, '#f59e0b');
      g.addColorStop(1, '#b91c1c');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);

      // Top KABOBS badge + red "BARU!" pill
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.roundRect(92, 26, 136, 46, 10);
      ctx.fill();
      ctx.fillStyle = '#b91c1c';
      ctx.textAlign = 'center';
      ctx.font = '900 24px Arial, sans-serif';
      ctx.fillText('KABOBS', w / 2, 56);
      ctx.fillStyle = '#dc2626';
      ctx.beginPath();
      ctx.roundRect(198, 78, 86, 30, 8);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.font = '900 18px Arial, sans-serif';
      ctx.fillText('BARU!', 241, 100);

      // Bold brown-outlined "CHICKEN KEBAB"
      ctx.font = '900 56px "Arial Black", Arial, sans-serif';
      ctx.lineWidth = 8;
      ctx.strokeStyle = '#78350f';
      ctx.strokeText('CHICKEN', w / 2, 154, 290);
      ctx.fillStyle = '#ffffff';
      ctx.fillText('CHICKEN', w / 2, 154, 290);
      ctx.strokeText('KEBAB', w / 2, 208, 260);
      ctx.fillText('KEBAB', w / 2, 208, 260);

      // Two appetizing diagonal kebab wraps
      for (const [cx, cy, ang] of [
        [108, 360, -0.22],
        [218, 326, 0.18],
      ] as const) {
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(ang);
        ctx.fillStyle = '#fef3c7';
        ctx.fillRect(-46, -90, 92, 185);
        ctx.fillStyle = '#d97706';
        ctx.beginPath();
        ctx.ellipse(0, -82, 46, 34, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#16a34a';
        ctx.beginPath();
        ctx.ellipse(-18, -94, 18, 12, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#facc15';
        ctx.beginPath();
        ctx.ellipse(12, -78, 22, 14, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Flavor callout pills
      ctx.fillStyle = '#16a34a';
      ctx.beginPath();
      ctx.roundRect(166, 442, 134, 52, 10);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.font = '800 15px Arial, sans-serif';
      ctx.fillText('Big Chicken', 233, 464);
      ctx.fillText('Gyro Kebab', 233, 484);

      ctx.fillStyle = '#dc2626';
      ctx.beginPath();
      ctx.roundRect(22, 514, 148, 62, 10);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.fillText('Big Triple', 96, 540);
      ctx.fillText('Cheese Chicken', 96, 562);

      // Bottom delivery strip
      ctx.fillStyle = '#7f1d1d';
      ctx.fillRect(0, h - 64, w, 64);
      ctx.fillStyle = '#fef3c7';
      ctx.font = '800 18px Arial, sans-serif';
      ctx.fillText('AVAILABLE ON GOFOOD • GRABFOOD', w / 2, h - 26, 290);
    },
    { doubleSide: true }
  );
  addSignPlane(transformerGroup, 1.45, 3.55, -47.65, SW_Y + 2.35, -175.55, kabobsVertMat, Math.PI / 2 - 0.14);
  group.add(transformerGroup);

  // =========================================================================
  // 2. WALK-IN GROUND-FLOOR KABOBS SHOPFRONT + BAR STOOLS + NSP LOBBY (z = -177.8 .. -190.4)
  // =========================================================================
  const shopAndLobby = new THREE.Group();
  shopAndLobby.name = 'KabobsGroundFloorShopAndLobby';

  // Flagstone paved parking forecourt (-174.6 .. -194.6) + raised warm marble interior floor
  addBox(shopAndLobby, 6.8, 0.08, 20.0, -50.6, SW_Y - 0.02, -184.6, flagstoneMat);
  addBox(shopAndLobby, 6.0, 0.08, 12.6, -53.4, SW_Y + 0.04, -184.1, darkMarbleFloorMat);
  addBox(shopAndLobby, 6.0, 0.12, 12.6, -53.4, SW_Y + 3.45, -184.1, whiteColumnMat);
  for (const lz of [-179.6, -182.7, -185.8, -188.9]) {
    const dl = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.11, 0.11, 0.04, 10)), warmGlowMat);
    dl.position.set(-51.8, SW_Y + 3.38, lz);
    shopAndLobby.add(dl);
  }

  // Polished light-grey marble piers dividing the 4 L1 bays (Photo 4!)
  for (const pz of [-178.1, -181.2, -184.2, -187.4, -190.2]) {
    addBox(shopAndLobby, 0.44, 3.45, 0.42, -50.55, SW_Y + 1.73, pz, marblePierMat, true);
  }
  // Pale buttery-yellow L2 slab fascia band spanning L1..L2 transition
  addBox(shopAndLobby, 5.2, 0.62, 12.8, -50.8, SW_Y + 3.68, -184.1, paleYellowSlabMat, true);

  // Bay 1 (Left, -178.1 .. -181.2): Open Kitchen Prep Window + Wood Slat Wall + "PILIH RASA FAVORITMU!" Poster
  addBox(shopAndLobby, 0.24, 1.15, 2.75, -50.65, SW_Y + 0.58, -179.65, woodSlatMat, true);
  addBox(shopAndLobby, 0.48, 0.06, 2.78, -50.65, SW_Y + 1.18, -179.65, darkSteelMat);
  addBox(shopAndLobby, 0.06, 0.48, 2.68, -50.55, SW_Y + 1.44, -179.65, darkGlassMat);
  // Stainless kebab grill & prep counter inside kitchen
  addBox(shopAndLobby, 0.9, 1.0, 2.5, -52.5, SW_Y + 0.5, -179.65, darkConcreteMat);
  addBox(shopAndLobby, 0.48, 0.52, 0.85, -52.4, SW_Y + 1.26, -179.65, acpGreyMat);
  const pilihRasaMat = makeBannerMat(256, 384, (ctx, w, h) => {
    ctx.fillStyle = '#d4b895';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#991b1b';
    ctx.textAlign = 'center';
    ctx.font = '900 30px Arial, sans-serif';
    ctx.fillText('PILIH RASA', w / 2, 72);
    ctx.fillText('FAVORITMU!', w / 2, 108);
    ctx.fillStyle = '#d97706';
    ctx.beginPath();
    ctx.arc(88, 224, 52, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#7f1d1d';
    ctx.beginPath();
    ctx.arc(178, 294, 48, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1e293b';
    ctx.font = '800 18px Arial, sans-serif';
    ctx.fillText('Triple Cheese', 184, 178);
    ctx.fillText('Meat Lover', 78, 336);
  });
  addSignPlane(shopAndLobby, 0.72, 1.12, -50.32, SW_Y + 1.82, -180.92, pilihRasaMat);

  // Bay 2 (Center, -181.2 .. -184.2, center -182.7): Walk-In Main Entrance + Raised Red "KABOBS" Lintel + Order Counter
  const kabobsLintelMat = makeBannerMat(384, 96, (ctx, w, h) => {
    ctx.fillStyle = '#d8d3c8';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#b91c1c';
    ctx.textAlign = 'center';
    ctx.font = '900 68px "Arial Black", Arial, sans-serif';
    ctx.fillText('KABOBS', w / 2, 72);
  });
  addBox(shopAndLobby, 0.24, 0.56, 2.75, -50.55, SW_Y + 3.04, -182.7, creamWallMat);
  addSignPlane(shopAndLobby, 2.66, 0.5, -50.42, SW_Y + 3.04, -182.7, kabobsLintelMat);

  // Walk-in dark-wood chevron-braced ordering counter (x = -53.8) + menu TV screen + warmer box (Photo 4!)
  addBox(shopAndLobby, 1.05, 1.05, 5.4, -53.8, SW_Y + 0.53, -182.7, darkWoodMat, true);
  addBox(shopAndLobby, 1.12, 0.06, 5.46, -53.8, SW_Y + 1.07, -182.7, woodSlatMat);
  for (let cz = -184.8; cz <= -180.6; cz += 0.84) {
    addBox(shopAndLobby, 0.04, 0.96, 0.04, -53.26, SW_Y + 0.54, cz, darkSteelMat);
  }
  const tvMenuMat = makeBannerMat(
    256,
    144,
    (ctx, w, h) => {
      ctx.fillStyle = '#1e1b4b';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#facc15';
      ctx.textAlign = 'center';
      ctx.font = '900 28px Arial, sans-serif';
      ctx.fillText('KABOBS MENU', w / 2, 52);
      ctx.fillStyle = '#ffffff';
      ctx.font = '700 18px Arial, sans-serif';
      ctx.fillText('BEEF • CHICKEN • CHEESE', w / 2, 98);
    },
    { emissiveHex: 0x2a1f4a, emissiveIntensity: 0.7 }
  );
  addBox(shopAndLobby, 0.08, 0.62, 1.06, -54.6, SW_Y + 2.48, -183.35, darkSteelMat);
  addSignPlane(shopAndLobby, 0.98, 0.54, -54.55, SW_Y + 2.48, -183.35, tvMenuMat);
  addBox(shopAndLobby, 0.54, 0.56, 0.52, -53.95, SW_Y + 1.38, -183.75, paleYellowSlabMat);

  // Bay 3 (Right-Center, -184.2 .. -187.4): Cantilevered Light-Wood Bar Counter + 4 Cream-White Tolix Bar Stools (Photo 4!)
  addBox(shopAndLobby, 0.58, 0.06, 2.85, -50.85, SW_Y + 1.05, -185.8, woodSlatMat, true);
  addBox(shopAndLobby, 0.1, 3.3, 2.85, -51.45, SW_Y + 1.65, -185.8, darkGlassMat);
  for (const sz of [-184.8, -185.5, -186.2, -186.9]) {
    addBox(shopAndLobby, 0.34, 0.04, 0.34, -50.72, SW_Y + 0.74, sz, woodSlatMat);
    for (const [lx, lz] of [
      [-0.14, -0.14],
      [0.14, -0.14],
      [-0.14, 0.14],
      [0.14, 0.14],
    ] as const) {
      addBox(shopAndLobby, 0.032, 0.74, 0.032, -50.72 + lx, SW_Y + 0.37, sz + lz, creamStoolMat);
    }
    addBox(shopAndLobby, 0.28, 0.025, 0.28, -50.72, SW_Y + 0.24, sz, creamStoolMat);
  }

  // Bay 4 (Far-Right, -187.4 .. -190.4): KOST PREMIUM NSP / RedDoorz Glazed Lobby Entrance (Photos 1 & 7)
  addBox(shopAndLobby, 0.12, 3.25, 2.75, -51.4, SW_Y + 1.65, -188.85, darkGlassMat);
  for (const sy of [1.2, 1.55, 1.9]) {
    addBox(shopAndLobby, 0.14, 0.08, 2.65, -51.38, SW_Y + sy, -188.85, frostedGlassMat);
  }
  addBox(shopAndLobby, 0.75, 0.65, 1.75, -52.85, SW_Y + 0.36, -188.85, sofaBeigeMat);
  addBox(shopAndLobby, 0.56, 0.025, 0.96, -50.85, SW_Y + 0.06, -188.85, doormatBlueMat);

  group.add(shopAndLobby);

  // =========================================================================
  // 3. L2 GIANT SQUARE YELLOW "KABOBS PREMIUM KEBAB" BILLBOARD & POLYCARBONATE SKYLIGHT (Photos 1, 2, 5, 6, 7)
  // =========================================================================
  const billboardAndCanopy = new THREE.Group();
  billboardAndCanopy.name = 'KabobsGiantBillboardAndPolyCanopy';

  // L2 recessed glass windows, frosted railings & white columns
  addBox(billboardAndCanopy, 0.14, 2.75, 12.4, -52.2, SW_Y + 5.45, -184.1, darkGlassMat);
  addBox(billboardAndCanopy, 0.06, 0.95, 12.4, -48.6, SW_Y + 4.48, -184.1, frostedGlassMat);
  addBox(billboardAndCanopy, 0.08, 0.06, 12.6, -48.58, SW_Y + 4.96, -184.1, whiteColumnMat);
  for (const cz of [-178.1, -181.2, -186.4, -190.1]) {
    addBox(billboardAndCanopy, 0.34, 3.4, 0.34, -48.6, SW_Y + 5.55, cz, whiteColumnMat, true);
  }

  // Giant square golden-yellow "KABOBS PREMIUM KEBAB" billboard (Photo 5 close-up!)
  const kabobsBigMat = makeBannerMat(768, 640, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, w, h);
    g.addColorStop(0, '#ecc552');
    g.addColorStop(1, '#e3b336');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);

    // Top-right KABOBS wrap mascot + rounded white badge box
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.roundRect(410, 48, 290, 96, 14);
    ctx.fill();
    ctx.stroke();
    // Wrap mascot icon on left of badge
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(342, 46, 76, 102);
    ctx.strokeRect(342, 46, 76, 102);
    ctx.fillStyle = '#16a34a';
    ctx.beginPath();
    ctx.arc(380, 52, 26, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#dc2626';
    ctx.beginPath();
    ctx.arc(380, 62, 16, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#b91c1c';
    ctx.textAlign = 'center';
    ctx.font = '900 46px "Arial Black", Arial, sans-serif';
    ctx.fillText('KABOBS', 555, 96);
    ctx.fillStyle = '#1e293b';
    ctx.font = '800 22px Arial, sans-serif';
    ctx.fillText('PREMIUM KEBAB', 555, 130);

    // Huge appetizing diagonal kebab wrap bursting with juicy beef & melted cheddar cheese (Photo 5!)
    ctx.save();
    ctx.translate(220, 382);
    ctx.rotate(-0.32);
    // Crisp white printed wrapper paper on left
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.roundRect(-210, -110, 210, 220, 12);
    ctx.fill();
    ctx.fillStyle = '#64748b';
    ctx.font = '900 26px Arial, sans-serif';
    ctx.fillText('PREMIUM', -120, -10);
    ctx.fillText('KEBAB', -120, 24);
    // Warm toasted tortilla & bursting beef + melted cheese filling
    ctx.fillStyle = '#d9a45b';
    ctx.beginPath();
    ctx.ellipse(65, 0, 150, 122, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#8b2635';
    ctx.beginPath();
    ctx.ellipse(72, -8, 118, 92, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fbbf24';
    ctx.beginPath();
    ctx.ellipse(84, 4, 96, 68, 0.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#991b1b';
    ctx.beginPath();
    ctx.ellipse(48, -32, 36, 22, -0.3, 0, Math.PI * 2);
    ctx.ellipse(115, 36, 38, 22, 0.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fde68a';
    ctx.beginPath();
    ctx.ellipse(78, 12, 54, 28, -0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // 3 crisp circular callout badges on right: MORE MEAT / MORE VEGGIES / MORE FUN
    const badges: Array<{ t1: string; t2: string; color: string }> = [
      { t1: 'MORE', t2: 'MEAT', color: '#991b1b' },
      { t1: 'MORE', t2: 'VEGGIES', color: '#15803d' },
      { t1: 'MORE', t2: 'FUN', color: '#c2410c' },
    ];
    badges.forEach((b, idx) => {
      const cy = 248 + idx * 144;
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(624, cy, 56, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#1e293b';
      ctx.lineWidth = 6;
      ctx.stroke();
      ctx.fillStyle = b.color;
      ctx.textAlign = 'center';
      ctx.font = '900 22px "Arial Black", Arial, sans-serif';
      ctx.fillText(b.t1, 624, cy - 4);
      ctx.fillText(b.t2, 624, cy + 24);
    });
  });
  addBox(billboardAndCanopy, 0.16, 2.94, 5.2, -48.08, SW_Y + 5.48, -182.7, paleYellowSlabMat, true);
  addSignPlane(billboardAndCanopy, 5.12, 2.86, -47.985, SW_Y + 5.48, -182.7, kabobsBigMat);

  // Projecting translucent ribbed polycarbonate skylight awning on white steel grid truss (Photos 1, 2, 6, 7!)
  const polyCanopy = addBox(billboardAndCanopy, 2.25, 0.08, 12.8, -47.275, SW_Y + 7.22, -184.0, polyCanopyMat);
  polyCanopy.rotation.z = -0.12;
  for (let tz = -190.2; tz <= -177.8; tz += 1.55) {
    const rib = addBox(billboardAndCanopy, 2.27, 0.09, 0.06, -47.275, SW_Y + 7.16, tz, whiteColumnMat);
    rib.rotation.z = -0.12;
  }
  addBox(billboardAndCanopy, 0.08, 0.12, 12.84, -46.16, SW_Y + 7.08, -184.0, darkConcreteMat);
  group.add(billboardAndCanopy);

  // =========================================================================
  // 4. L3 & L4 REDDOORZ UPPER FLOORS, MINT SLAB, DOWNLIGHTS & SILVER ACP PARAPET (Photos 1, 6, 7)
  // =========================================================================
  const upperRedDoorz = new THREE.Group();
  upperRedDoorz.name = 'RedDoorzUpperFloorsAndParapet';

  // 4-story rear structural shell
  addBox(upperRedDoorz, 6.2, 14.4, 12.8, -56.4, SW_Y + 7.2, -184.0, creamWallMat);
  // Peach-beige L3 slab + signature pastel mint-aqua L4 slab + silver-white grooved ACP roof parapet crown
  addBox(upperRedDoorz, 5.0, 0.36, 12.8, -50.9, SW_Y + 7.15, -184.0, peachSlabMat);
  addBox(upperRedDoorz, 5.0, 0.48, 12.8, -50.9, SW_Y + 10.35, -184.0, mintSlabMat);
  addBox(upperRedDoorz, 5.4, 1.45, 13.0, -50.7, SW_Y + 13.9, -184.0, silverAcpParapetMat, true);

  // Slender white structural columns spanning L3..L4
  for (const cz of [-178.1, -181.2, -184.2, -187.4, -190.1]) {
    addBox(upperRedDoorz, 0.32, 6.4, 0.32, -48.6, SW_Y + 10.3, cz, whiteColumnMat, true);
  }
  // L3 & L4 recessed glass corridor walls, dark iron vertical railings & warm soffit downlights
  for (const by of [7.35, 10.6]) {
    addBox(upperRedDoorz, 0.14, 2.65, 12.4, -52.6, SW_Y + by + 1.32, -184.0, darkGlassMat);
    addBox(upperRedDoorz, 0.06, 0.06, 12.6, -48.55, SW_Y + by + 0.98, -184.0, darkSteelMat);
    for (let rz = -190.0; rz <= -178.0; rz += 0.52) {
      addBox(upperRedDoorz, 0.035, 0.95, 0.035, -48.55, SW_Y + by + 0.5, rz, darkSteelMat);
    }
    for (const lz of [-188.6, -185.6, -182.6, -179.6]) {
      const dl = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.1, 0.1, 0.04, 10)), warmGlowMat);
      dl.position.set(-49.8, SW_Y + by + 2.75, lz);
      upperRedDoorz.add(dl);
    }
  }

  // Centered coral-pink "RedDoorz" rounded signboard on L4 railing (Photos 1, 6, 7!)
  const redDoorzUpperMat = makeBannerMat(512, 144, (ctx, w, h) => {
    ctx.fillStyle = '#d95367';
    ctx.beginPath();
    ctx.roundRect(0, 0, w, h, 18);
    ctx.fill();
    // White open-door icon on left
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(36, 30, 44, 84);
    ctx.fillStyle = '#d95367';
    ctx.fillRect(46, 38, 22, 68);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(64, 30);
    ctx.lineTo(94, 42);
    ctx.lineTo(94, 102);
    ctx.lineTo(64, 114);
    ctx.closePath();
    ctx.fill();

    ctx.textAlign = 'left';
    ctx.font = '800 72px Arial, sans-serif';
    ctx.fillText('RedDoorz', 112, 98, 375);
  });
  addBox(upperRedDoorz, 0.14, 0.92, 3.28, -48.32, SW_Y + 11.05, -183.8, redDoorzPinkMat);
  addSignPlane(upperRedDoorz, 3.2, 0.86, -48.235, SW_Y + 11.05, -183.8, redDoorzUpperMat);
  group.add(upperRedDoorz);

  // =========================================================================
  // 5. ICONIC 4-STORY COBALT-BLUE ACP TOWER ("KOST PREMIUM NSP") + REDDOORZ 6-ICON LED PYLON (Photos 1, 7, 8)
  // =========================================================================
  const blueTowerAndPylon = new THREE.Group();
  blueTowerAndPylon.name = 'NspBlueAcpTowerAndRedDoorzPylon';

  // Projecting 4-story cobalt-blue ACP grid tower (-190.4 .. -193.6)
  addBox(blueTowerAndPylon, 4.6, 14.3, 3.2, -50.0, SW_Y + 7.15, -192.0, blueAcpTowerMat, true);
  // Horizontal dark metallic trim stripe at y = 2.45 + recessed blue utility door outline at base (Photo 8!)
  addBox(blueTowerAndPylon, 4.64, 0.08, 3.24, -50.0, SW_Y + 2.45, -192.0, darkSteelMat);
  addBox(blueTowerAndPylon, 0.04, 1.85, 1.05, -47.69, SW_Y + 0.94, -192.45, darkSteelMat);

  // Raised 3D-style "KOST PREMIUM NSP • TLP (022) 2500482 • WA 081221006554" sign (Photo 8 close-up!)
  const nspSignMat = makeBannerMat(384, 288, (ctx, w, h) => {
    ctx.fillStyle = '#1769aa';
    ctx.fillRect(0, 0, w, h);
    ctx.save();
    ctx.shadowColor = 'rgba(0, 0, 0, 0.55)';
    ctx.shadowBlur = 8;
    ctx.shadowOffsetX = 3;
    ctx.shadowOffsetY = 4;

    ctx.fillStyle = '#f8fafc';
    ctx.textAlign = 'center';
    ctx.font = '900 40px "Arial Black", Arial, sans-serif';
    ctx.fillText('KOST PREMIUM', w / 2, 54, 350);

    // Bold 3D red "NSP"
    ctx.fillStyle = '#dc2626';
    ctx.font = 'italic 900 104px "Arial Black", Arial, sans-serif';
    ctx.fillText('NSP', w / 2, 148, 300);

    // 2 crisp rounded white contact pills
    for (const [py, txt] of [
      [172, 'TLP (022) 2500482'],
      [226, 'WA 081221006554'],
    ] as const) {
      ctx.fillStyle = '#f1f5f9';
      ctx.beginPath();
      ctx.roundRect(38, py, w - 76, 42, 21);
      ctx.fill();
      ctx.fillStyle = '#1e293b';
      ctx.font = '900 24px Arial, sans-serif';
      ctx.fillText(txt, w / 2, py + 30, 290);
    }
    ctx.restore();
  });
  addSignPlane(blueTowerAndPylon, 1.55, 1.25, -47.66, SW_Y + 3.25, -191.6, nspSignMat);

  // Red "RedDoorz PLUS @ DIPATI UKUR" 6-Icon Amenity Vertical Pylon Sign + Red-Dot LED Running-Text Header (Photo 7 & 8!)
  const redDoorzPylonMat = makeBannerMat(
    256,
    512,
    (ctx, w, h) => {
      // Top dark-charcoal LED dot-matrix running-text header
      ctx.fillStyle = '#14171c';
      ctx.fillRect(0, 0, w, 58);
      ctx.fillStyle = '#ef4444';
      for (let dx = 18; dx < w - 18; dx += 18) {
        if ((dx / 18) % 3 !== 0) {
          ctx.fillRect(dx, 18, 6, 6);
          ctx.fillRect(dx + 6, 32, 6, 6);
        }
      }

      // Main crimson-red amenity panel
      ctx.fillStyle = '#c82333';
      ctx.fillRect(0, 58, w, h - 58);
      ctx.strokeStyle = '#f8fafc';
      ctx.lineWidth = 4;
      ctx.strokeRect(8, 66, w - 16, h - 74);

      // Header: white open-door icon + "RedDoorz" + "PLUS @ DIPATI UKUR"
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(24, 88, 22, 42);
      ctx.textAlign = 'left';
      ctx.font = '900 38px Arial, sans-serif';
      ctx.fillText('RedDoorz', 54, 120, 184);
      ctx.textAlign = 'center';
      ctx.font = '700 12px Arial, sans-serif';
      ctx.fillText('PLUS @ DIPATI UKUR', w / 2 + 12, 140);

      // 2x3 grid of crisp white amenity icons + labels
      const items = [
        { cx: 74, cy: 204, icon: '📶', label: 'FREE WIFI' },
        { cx: 184, cy: 204, icon: '🧴', label: 'MINERAL WATER' },
        { cx: 74, cy: 312, icon: '📺', label: 'TELEVISION' },
        { cx: 184, cy: 312, icon: '🚿', label: 'BATHROOM' },
        { cx: 74, cy: 420, icon: '🛏', label: 'SPOTLESS LINEN' },
        { cx: 184, cy: 420, icon: '🧼', label: 'AMENITIES' },
      ];
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 3;
      for (const it of items) {
        ctx.strokeRect(it.cx - 24, it.cy - 28, 48, 38);
        ctx.fillStyle = '#ffffff';
        ctx.font = '700 12px Arial, sans-serif';
        ctx.fillText(it.label, it.cx, it.cy + 30, 102);
      }
    },
    { emissiveHex: 0x2a0c10, emissiveIntensity: 0.35 }
  );
  addBox(blueTowerAndPylon, 0.22, 2.45, 1.15, -47.65, SW_Y + 2.65, -193.98, darkSteelMat, true);
  addSignPlane(blueTowerAndPylon, 1.08, 2.36, -47.53, SW_Y + 2.65, -193.98, redDoorzPylonMat);
  // Pylon support legs (clear of REZ Haircut awning at -194.67)
  addBox(blueTowerAndPylon, 0.14, 1.5, 0.14, -47.65, SW_Y + 0.75, -193.78, concretePoleMat);
  addBox(blueTowerAndPylon, 0.14, 1.5, 0.14, -47.65, SW_Y + 0.75, -194.18, concretePoleMat);

  // Lush potted tropical palms & red Cordyline/Hanjuang plants + yellow caution chain at forecourt base (Photos 2, 7, 8!)
  for (const [pz, isRed] of [
    [-188.6, false],
    [-189.8, false],
    [-191.2, true],
    [-192.6, false],
  ] as const) {
    addBox(blueTowerAndPylon, 0.52, 0.38, 0.52, -47.55, SW_Y + 0.19, pz, darkConcreteMat);
    const bush = new THREE.Mesh(
      trackGeo(new THREE.DodecahedronGeometry(0.42, 0)),
      isRed ? cordylineRedMat : palmGreenMat
    );
    bush.position.set(-47.55, SW_Y + 0.68, pz);
    bush.scale.set(1.0, 1.25, 1.0);
    blueTowerAndPylon.add(bush);
  }
  addBox(blueTowerAndPylon, 0.04, 0.04, 3.8, -47.35, SW_Y + 0.62, -190.6, yellowChainMat);

  group.add(blueTowerAndPylon);

  const dispose = () => {
    geometries.forEach((g) => g.dispose());
    materials.forEach((m) => m.dispose());
    textures.forEach((t) => t.dispose());
  };

  return { group, dispose };
}
