import * as THREE from 'three';

export interface MixuePahlawanGadgetOptions {
  groundY: number;
}

export interface MixuePahlawanGadgetHandle {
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
 * 1:1 Photo-faithful 2-story walk-in "MIXUE (Since 1997 · Ice Cream & Tea)" (L1) + "PAHLAWAN GADGET" (L2)
 * immediately North of Kebab Monster (Jl. Dipati Ukur West side, z = -154.6 .. -160.6, center z = -157.6).
 */
export function buildMixuePahlawanGadgetBuilding(
  options: MixuePahlawanGadgetOptions
): MixuePahlawanGadgetHandle {
  const SW_Y = options.groundY;
  const CZ = -157.6;
  const group = new THREE.Group();
  group.name = 'MixuePahlawanGadgetBuilding';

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

  // Shared materials
  const whiteWallMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xf1f3f5, roughness: 0.78 }));
  const glossyTileMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xe6e8eb, roughness: 0.36, metalness: 0.05 }));
  const porchFloorMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x9aa0a6, roughness: 0.86 }));
  const mixueRedMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xcf2929, roughness: 0.44 }));
  const darkRedMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x8f1d24, roughness: 0.64, metalness: 0.2 }));
  const creamTopMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xf0e6d2, roughness: 0.46 }));
  const yellowAccentMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xeab308, roughness: 0.52 }));
  const darkSteelMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x1e2228, roughness: 0.52, metalness: 0.48 }));
  const silverSteelMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.3, metalness: 0.72 }));
  const acpGreyMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x7d868f, roughness: 0.42, metalness: 0.32 }));
  const coneRubberMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.72 }));
  const trashBlackMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.36, metalness: 0.12 }));
  const waffleConeMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xd99b52, roughness: 0.78 }));
  const ledWhiteMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xf8fafc, emissiveIntensity: 1.35, roughness: 0.16 })
  );

  // =========================================================================
  // 1. L2 UPPER FLOOR — PAHLAWAN GADGET + RUKO INI DIKONTRAKAN (Photos 1, 3, 5)
  // =========================================================================
  const pahlawanTopSign = new THREE.Group();
  pahlawanTopSign.name = 'PahlawanGadgetTopSign';

  const pahlawanMainMat = makeBannerMat(768, 240, (ctx, w, h) => {
    ctx.fillStyle = '#7d868f';
    ctx.fillRect(0, 0, w, h);
    // Subtle dark drop shadow helper
    ctx.save();
    ctx.shadowColor = 'rgba(15, 23, 42, 0.55)';
    ctx.shadowBlur = 8;
    ctx.shadowOffsetX = 4;
    ctx.shadowOffsetY = 5;
    // Iconic White "7" upper wing + Crimson-Red Lightning Bolt underneath (Photo 1!)
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.moveTo(58, 38);
    ctx.lineTo(182, 38);
    ctx.lineTo(150, 122);
    ctx.lineTo(118, 122);
    ctx.lineTo(138, 68);
    ctx.lineTo(74, 68);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#c81e2b';
    ctx.beginPath();
    ctx.moveTo(92, 80);
    ctx.lineTo(134, 80);
    ctx.lineTo(108, 124);
    ctx.lineTo(144, 124);
    ctx.lineTo(66, 208);
    ctx.lineTo(94, 144);
    ctx.lineTo(64, 144);
    ctx.closePath();
    ctx.fill();
    // Bold White "PAHLAWAN", Crimson-Red "GADGET", Crisp White subtitle (Photo 1!)
    ctx.textAlign = 'left';
    ctx.fillStyle = '#f8fafc';
    ctx.font = '900 74px "Arial Black", Arial, sans-serif';
    ctx.fillText('PAHLAWAN', 206, 104, 520);
    ctx.fillStyle = '#c81e2b';
    ctx.font = '900 68px "Arial Black", Arial, sans-serif';
    ctx.fillText('GADGET', 206, 164, 480);
    ctx.fillStyle = '#f8fafc';
    ctx.font = '800 22px Arial, sans-serif';
    ctx.fillText('SERVICE | REPAIR | UPGRADE | SPAREPARTS', 206, 208, 530);
    ctx.restore();
  });
  addBox(pahlawanTopSign, 0.24, 1.72, 5.56, -48.12, SW_Y + 7.56, CZ, acpGreyMat, true);
  addSignPlane(pahlawanTopSign, 5.44, 1.64, -47.99, SW_Y + 7.56, CZ, pahlawanMainMat);
  // 2 angled overhead LED floodlight arms perched above the Pahlawan Gadget sign (Photo 1 top!)
  for (const [fz, tiltX] of [
    [-156.25, -0.25],
    [-158.95, -0.45],
  ] as const) {
    const arm = addBox(pahlawanTopSign, 0.04, 0.62, 0.04, -48.02, SW_Y + 8.66, fz, darkSteelMat);
    arm.rotation.x = tiltX;
    const lamp = addBox(pahlawanTopSign, 0.16, 0.12, 0.24, -47.92, SW_Y + 8.92, fz - 0.18, darkSteelMat);
    lamp.rotation.z = -0.35;
    const lens = addBox(pahlawanTopSign, 0.12, 0.03, 0.18, -47.9, SW_Y + 8.86, fz - 0.18, ledWhiteMat);
    lens.rotation.z = -0.35;
  }
  group.add(pahlawanTopSign);

  // L2 Recessed Balcony: white ceiling soffit, dark-crimson corrugated rolling shutter, 5 vent slits, AC brackets & "RUKO INI DIKONTRAKAN" banner (Photos 1 & 5)
  addBox(group, 4.6, 0.16, 5.72, -50.45, SW_Y + 6.66, CZ, whiteWallMat);
  addBox(group, 0.16, 2.65, 5.6, -52.65, SW_Y + 5.32, CZ, darkRedMat);
  for (let ri = 0; ri < 9; ri += 1) {
    addBox(group, 0.18, 0.03, 5.52, -52.62, SW_Y + 4.2 + ri * 0.26, CZ, darkSteelMat);
  }
  for (const vz of [CZ + 2.1, CZ + 1.1, CZ + 0.1, CZ - 1.0, CZ - 2.0]) {
    addBox(group, 0.08, 0.08, 0.28, -52.58, SW_Y + 6.46, vz, darkSteelMat);
  }
  // Left wall AC metal brackets visible in Photo 1
  for (const bz of [CZ + 2.25, CZ + 1.75]) {
    addBox(group, 0.04, 0.65, 0.04, -52.52, SW_Y + 6.08, bz, darkSteelMat);
    addBox(group, 0.36, 0.04, 0.04, -52.36, SW_Y + 5.78, bz, darkSteelMat);
  }
  const kontrakBanner = new THREE.Group();
  kontrakBanner.name = 'PahlawanGadgetKontrakBanner';
  const kontrakMat = makeBannerMat(
    256,
    280,
    (ctx, w, h) => {
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(0, 0, w, h);
      // Small dark badge icon top-left + navy "RUKO INI"
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(16, 24, 34, 42);
      ctx.fillStyle = '#94a3b8';
      ctx.fillRect(22, 32, 22, 26);
      ctx.textAlign = 'center';
      ctx.fillStyle = '#1e293b';
      ctx.font = '900 32px Arial, sans-serif';
      ctx.fillText('RUKO INI', 148, 58, 175);
      // Bright yellow center highlight band with bold black "DIKONTRAKAN" (Photo 1 & 5!)
      ctx.fillStyle = '#facc15';
      ctx.fillRect(0, 92, w, 74);
      ctx.fillStyle = '#111827';
      ctx.font = '900 32px Arial, sans-serif';
      ctx.fillText('DIKONTRAKAN', w / 2, 140, 232);
      ctx.fillStyle = '#1e293b';
      ctx.font = '800 24px Arial, sans-serif';
      ctx.fillText('HUBUNGI', w / 2, 206);
      ctx.font = '900 22px Arial, sans-serif';
      ctx.fillText('0895356340580', w / 2, 244, 230);
    },
    { doubleSide: true }
  );
  addSignPlane(kontrakBanner, 1.38, 1.46, -48.62, SW_Y + 5.95, CZ, kontrakMat);
  group.add(kontrakBanner);

  // Lower White Horizontal "7 PAHLAWAN GADGET • SERVICE · UPGRADE · MAINTENANCE" Banner Strip right above Mixue red sign (Photos 2, 3, 5!)
  const pahlawanLowerMat = makeBannerMat(768, 96, (ctx, w, h) => {
    ctx.fillStyle = '#f1f5f9';
    ctx.fillRect(0, 0, w, h);
    // Dark angled laptop corners on left & right edges (Photo 5!)
    ctx.fillStyle = '#334155';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(118, 0);
    ctx.lineTo(86, 48);
    ctx.lineTo(0, 26);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(w, 0);
    ctx.lineTo(w - 130, 0);
    ctx.lineTo(w - 94, 52);
    ctx.lineTo(w, 30);
    ctx.closePath();
    ctx.fill();
    // Small lightning-7 logo + navy "PAHLAWAN GADGET"
    ctx.fillStyle = '#dc2626';
    ctx.font = '900 30px Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('7', 210, 40);
    ctx.fillStyle = '#1e3a5f';
    ctx.font = '900 32px Arial, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('PAHLAWAN GADGET', 236, 42, 340);
    // Coral-pink pill bar "SERVICE · UPGRADE · MAINTENANCE"
    ctx.fillStyle = '#e58a8a';
    ctx.beginPath();
    ctx.roundRect(222, 54, 326, 32, 16);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.font = '800 16px Arial, sans-serif';
    ctx.fillText('SERVICE · UPGRADE · MAINTENANCE', 385, 76, 305);
  });
  addBox(group, 0.08, 0.62, 5.66, -48.16, SW_Y + 5.28, CZ, whiteWallMat);
  addSignPlane(group, 5.58, 0.58, -48.11, SW_Y + 5.28, CZ, pahlawanLowerMat);

  // 4 crisscrossing black Bandung overhead utility cables across L2
  for (const [cy, tilt] of [
    [5.32, 0.03],
    [5.48, -0.02],
    [5.64, 0.04],
    [6.42, -0.03],
  ] as const) {
    const cable = addBox(group, 0.015, 0.015, 6.0, -47.92, SW_Y + cy, CZ, darkSteelMat);
    cable.rotation.x = tilt;
  }

  // =========================================================================
  // 2. MAIN RED "MIXUE • SINCE 1997 · ICE CREAM & TEA" FASCIA (Photos 2, 3, 5)
  // =========================================================================
  const mixueFasciaGroup = new THREE.Group();
  mixueFasciaGroup.name = 'MixueMainFascia';
  const mixueFasciaMat = makeBannerMat(1024, 352, (ctx, w, h) => {
    ctx.fillStyle = '#cf2929';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#7f1d1d';
    ctx.lineWidth = 8;
    ctx.strokeRect(4, 4, w - 8, h - 8);

    // Authentic Snow King Mascot on left (Photo 5!)
    const sx = 172;
    // Golden scepter staff + swirled white soft-serve ice cream top
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 6;
    ctx.fillStyle = '#eab308';
    ctx.fillRect(sx - 102, 142, 14, 152);
    ctx.strokeRect(sx - 102, 142, 14, 152);
    // Waffle cone cup on top of staff
    ctx.beginPath();
    ctx.moveTo(sx - 118, 98);
    ctx.lineTo(sx - 72, 98);
    ctx.lineTo(sx - 95, 156);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Swirled white ice cream scoop on cone
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.arc(sx - 95, 84, 24, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(sx - 95, 62, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Red royal cape behind Snow King body
    ctx.fillStyle = '#b91c1c';
    ctx.beginPath();
    ctx.moveTo(sx - 56, 174);
    ctx.lineTo(sx + 60, 174);
    ctx.lineTo(sx + 84, 286);
    ctx.lineTo(sx - 80, 286);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Plump white snowman body & head with bold navy cartoon outline
    ctx.fillStyle = '#f8fafc';
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.ellipse(sx, 236, 72, 62, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(sx, 134, 52, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Red collar arc
    ctx.fillStyle = '#dc2626';
    ctx.beginPath();
    ctx.ellipse(sx, 178, 44, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Silver-grey 3-point royal crown (Photo 5!)
    ctx.fillStyle = '#cbd5e1';
    ctx.beginPath();
    ctx.moveTo(sx - 26, 84);
    ctx.lineTo(sx - 32, 56);
    ctx.lineTo(sx - 13, 70);
    ctx.lineTo(sx, 48);
    ctx.lineTo(sx + 13, 70);
    ctx.lineTo(sx + 32, 56);
    ctx.lineTo(sx + 26, 84);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Cute navy eyes, orange carrot nose, cheerful smile with tiny red tongue
    ctx.fillStyle = '#1d4ed8';
    ctx.beginPath();
    ctx.ellipse(sx - 17, 126, 6.5, 9, 0, 0, Math.PI * 2);
    ctx.ellipse(sx + 17, 126, 6.5, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f97316';
    ctx.beginPath();
    ctx.moveTo(sx, 132);
    ctx.lineTo(sx + 24, 140);
    ctx.lineTo(sx, 146);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.arc(sx, 142, 21, 0.25, Math.PI - 0.25);
    ctx.stroke();
    ctx.fillStyle = '#ef4444';
    ctx.beginPath();
    ctx.arc(sx - 15, 152, 6.5, 0, Math.PI * 2);
    ctx.fill();

    // Bold Rounded White "MIXUE" wordmark + "SINCE 1997 · ICE CREAM & TEA"
    ctx.fillStyle = '#f1f5f9';
    ctx.textAlign = 'left';
    ctx.font = '900 172px "Arial Rounded MT Bold", "Segoe UI", Arial, sans-serif';
    ctx.fillText('MIXUE', 302, 212, 680);
    ctx.font = '700 38px "Segoe UI", Arial, sans-serif';
    ctx.fillText('SINCE 1997 · ICE CREAM & TEA', 308, 282, 670);
  });
  addBox(mixueFasciaGroup, 0.22, 1.98, 5.72, -48.12, SW_Y + 3.98, CZ, mixueRedMat, true);
  addSignPlane(mixueFasciaGroup, 5.62, 1.9, -48.0, SW_Y + 3.98, CZ, mixueFasciaMat);
  group.add(mixueFasciaGroup);

  // =========================================================================
  // 3. CORRUGATED CANOPY, BUNTING FLAGS & "MIXUE Matcha BOOYAH!" BANNER (Photos 2, 3, 4, 6)
  // =========================================================================
  const canopyGroup = new THREE.Group();
  canopyGroup.name = 'MixueCanopyAndBooyah';
  const corrugCanopyMat = makeBannerMat(
    256,
    64,
    (ctx, w, h) => {
      ctx.fillStyle = '#c4c9ce';
      ctx.fillRect(0, 0, w, h);
      for (let x = 0; x < w; x += 12) {
        ctx.fillStyle = x % 24 === 0 ? 'rgba(40, 45, 52, 0.34)' : 'rgba(255, 255, 255, 0.42)';
        ctx.fillRect(x, 0, 6, h);
      }
    },
    { roughness: 0.56 }
  );
  const mixueCanopy = addBox(canopyGroup, 1.45, 0.06, 5.88, -48.12, SW_Y + 3.0, CZ, corrugCanopyMat);
  mixueCanopy.rotation.z = -0.08;
  // Red tubular steel front canopy frame & slim vertical corner posts
  addBox(canopyGroup, 0.055, 0.055, 5.82, -47.56, SW_Y + 2.92, CZ, mixueRedMat);
  addBox(canopyGroup, 0.06, 2.94, 0.06, -47.56, SW_Y + 1.47, -154.78, mixueRedMat);
  addBox(canopyGroup, 0.06, 2.94, 0.06, -47.56, SW_Y + 1.47, -160.42, mixueRedMat);
  // Festive alternating RED & WHITE triangular bunting pennant flags along front canopy edge (Photos 4 & 6!)
  const flagTriGeo = trackGeo(new THREE.ConeGeometry(0.095, 0.2, 3));
  for (let fi = 0; fi < 10; fi += 1) {
    const fz = -155.17 - fi * 0.54;
    const flag = new THREE.Mesh(flagTriGeo, fi % 2 === 0 ? mixueRedMat : whiteWallMat);
    flag.position.set(-47.52, SW_Y + 2.82, fz);
    flag.rotation.z = Math.PI;
    flag.rotation.y = Math.PI / 2;
    canopyGroup.add(flag);
  }
  // Vibrant double-sided "MIXUE Matcha BOOYAH! • FREE FIRE" hanging promo banner (Photos 4 & 6!)
  const booyahMat = makeBannerMat(
    1024,
    256,
    (ctx, w, h) => {
      const g = ctx.createLinearGradient(0, 0, w, h);
      g.addColorStop(0, '#0ea5e9');
      g.addColorStop(0.55, '#38bdf8');
      g.addColorStop(1, '#22c55e');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
      // Top mini Free Fire collab header
      ctx.fillStyle = '#ffffff';
      ctx.font = '800 18px Arial, sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText('MIXUE  ×  FREE FIRE', 26, 30);

      // 3 Matcha product illustrations + white circular price badges (10k, 18k, 18k)
      const items: Array<{ cx: number; price: string; label1: string; label2: string; isCone?: boolean }> = [
        { cx: 118, price: '10k', label1: 'Matcha Booyah', label2: 'Ice Cream', isCone: true },
        { cx: 286, price: '18k', label1: 'Matcha Booyah', label2: 'Cookies Sundae' },
        { cx: 454, price: '18k', label1: 'Matcha Booyah', label2: 'Boba Milk' },
      ];
      for (const it of items) {
        if (it.isCone) {
          ctx.fillStyle = '#d99b52';
          ctx.beginPath();
          ctx.moveTo(it.cx - 32, 166);
          ctx.lineTo(it.cx + 32, 166);
          ctx.lineTo(it.cx, 248);
          ctx.closePath();
          ctx.fill();
          ctx.fillStyle = '#84cc16';
          ctx.beginPath();
          ctx.arc(it.cx, 134, 42, 0, Math.PI * 2);
          ctx.arc(it.cx, 96, 28, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.fillStyle = '#84cc16';
          ctx.beginPath();
          ctx.moveTo(it.cx - 46, 102);
          ctx.lineTo(it.cx + 46, 102);
          ctx.lineTo(it.cx + 32, 244);
          ctx.lineTo(it.cx - 32, 244);
          ctx.closePath();
          ctx.fill();
          ctx.fillStyle = '#3f2e21';
          ctx.beginPath();
          ctx.ellipse(it.cx, 102, 46, 14, 0, 0, Math.PI * 2);
          ctx.fill();
        }
        // White circular price badge
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(it.cx - 46, 148, 30, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#0369a1';
        ctx.font = '900 24px Arial, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(it.price, it.cx - 46, 156);
        ctx.fillStyle = '#0f172a';
        ctx.font = '800 13px Arial, sans-serif';
        ctx.fillText(it.label1, it.cx - 42, 198);
        ctx.fillText(it.label2, it.cx - 42, 214);
      }

      // Bold "MIXUE Matcha BOOYAH!" center-right promo typography
      ctx.textAlign = 'center';
      ctx.font = 'italic 900 44px Impact, Arial, sans-serif';
      ctx.lineWidth = 6;
      ctx.strokeStyle = '#14532d';
      ctx.strokeText('MIXUE Matcha', 666, 108);
      ctx.fillStyle = '#fef08a';
      ctx.fillText('MIXUE Matcha', 666, 108);
      ctx.font = 'italic 900 64px Impact, Arial, sans-serif';
      ctx.strokeText('BOOYAH!', 666, 174);
      ctx.fillStyle = '#ffffff';
      ctx.fillText('BOOYAH!', 666, 174);

      // Right-side cheering Snow King + yellow-jacket character accent
      ctx.fillStyle = '#f8fafc';
      ctx.beginPath();
      ctx.arc(788, 214, 34, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#facc15';
      ctx.beginPath();
      ctx.ellipse(904, 148, 44, 72, 0.14, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#1e293b';
      ctx.beginPath();
      ctx.arc(900, 68, 24, 0, Math.PI * 2);
      ctx.fill();
    },
    { doubleSide: true }
  );
  addSignPlane(canopyGroup, 4.68, 0.96, -47.5, SW_Y + 2.42, CZ, booyahMat);
  group.add(canopyGroup);

  // =========================================================================
  // 4. OPEN WALK-IN PORCH: BAR TABLES, BLACK BAR STOOLS, CONE STANDEE, NO PARKING CONES & CHAIN (Photos 2, 3, 4, 6)
  // =========================================================================
  addBox(group, 4.1, 0.06, 5.72, -49.65, SW_Y + 0.01, CZ, porchFloorMat);
  // Low tiled front step threshold + dark-red "WELCOME" doormat in front of center door (Photo 6!)
  addBox(group, 0.45, 0.08, 5.66, -51.42, SW_Y + 0.04, CZ, glossyTileMat);
  addBox(group, 0.56, 0.025, 1.25, -51.05, SW_Y + 0.055, CZ, darkRedMat);

  // Left (South, z = -155.06) & Right (North, z = -160.14) Red-Frame High Bar Tables + 6 tall matte-black metal bar stools (Photos 4 & 6!)
  const addBarStool = (sx: number, sz: number, faceSign: 1 | -1) => {
    addBox(group, 0.32, 0.04, 0.32, sx, SW_Y + 0.72, sz, darkSteelMat);
    for (const [lx, lz] of [
      [-0.13, -0.13],
      [0.13, -0.13],
      [-0.13, 0.13],
      [0.13, 0.13],
    ] as const) {
      addBox(group, 0.028, 0.72, 0.028, sx + lx, SW_Y + 0.36, sz + lz, darkSteelMat);
    }
    addBox(group, 0.28, 0.024, 0.024, sx, SW_Y + 0.24, sz + 0.13, darkSteelMat);
    addBox(group, 0.28, 0.024, 0.024, sx, SW_Y + 0.24, sz - 0.13, darkSteelMat);
    // Low curved wire backrest
    addBox(group, 0.3, 0.22, 0.025, sx, SW_Y + 0.85, sz + faceSign * 0.14, darkSteelMat);
  };
  for (const [sideZ, stoolOffset, faceSign] of [
    [-155.06, -0.44, -1],
    [-160.14, 0.44, 1],
  ] as const) {
    // Cream laminated tabletop on red tubular steel frame
    addBox(group, 3.05, 0.05, 0.52, -49.85, SW_Y + 1.0, sideZ, creamTopMat, true);
    addBox(group, 3.06, 0.05, 0.54, -49.85, SW_Y + 0.96, sideZ, mixueRedMat);
    for (const lx of [-48.37, -49.85, -51.33]) {
      for (const dz of [-0.23, 0.23]) {
        addBox(group, 0.045, 0.96, 0.045, lx, SW_Y + 0.48, sideZ + dz, mixueRedMat);
      }
      addBox(group, 0.04, 0.04, 0.46, lx, SW_Y + 0.16, sideZ, mixueRedMat);
    }
    addBox(group, 2.96, 0.04, 0.04, -49.85, SW_Y + 0.16, sideZ, mixueRedMat);
    for (const sx of [-48.85, -49.85, -50.85]) {
      addBarStool(sx, sideZ + stoolOffset, faceSign);
    }
  }

  // Giant White Swirled Soft-Serve Ice Cream Cone Standee tucked in South-West porch corner (Photo 6 left!)
  const coneStandee = new THREE.Group();
  coneStandee.position.set(-51.15, SW_Y, -155.15);
  const coneBase = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.24, 0.14, 0.72, 14)), waffleConeMat);
  coneBase.position.y = 0.36;
  const swirl1 = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.27, 14, 10)), whiteWallMat);
  swirl1.position.y = 0.82;
  swirl1.scale.set(1, 0.78, 1);
  const swirl2 = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.21, 14, 10)), whiteWallMat);
  swirl2.position.y = 1.08;
  swirl2.scale.set(1, 0.82, 1);
  const swirlTip = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.14, 0.34, 12)), whiteWallMat);
  swirlTip.position.y = 1.36;
  coneStandee.add(coneBase, swirl1, swirl2, swirlTip);
  group.add(coneStandee);

  // 3 Iconic Yellow-and-Black "NO PARKING" Weighted Traffic Cones + drooping red-and-white plastic link chain (Photos 2, 3, 4!)
  const coneZs = [-158.65, -159.35, -160.05] as const;
  const coneBodyGeo = trackGeo(new THREE.CylinderGeometry(0.055, 0.17, 0.62, 10));
  const coneBandGeo = trackGeo(new THREE.CylinderGeometry(0.095, 0.14, 0.24, 10));
  for (const cz of coneZs) {
    addBox(group, 0.36, 0.06, 0.36, -47.62, SW_Y + 0.03, cz, coneRubberMat);
    const cBody = new THREE.Mesh(coneBodyGeo, coneRubberMat);
    cBody.position.set(-47.62, SW_Y + 0.36, cz);
    const cBand = new THREE.Mesh(coneBandGeo, yellowAccentMat);
    cBand.position.set(-47.62, SW_Y + 0.38, cz);
    group.add(cBody, cBand);
  }
  for (let ci = 0; ci < coneZs.length - 1; ci += 1) {
    const zA = coneZs[ci];
    const zB = coneZs[ci + 1];
    for (let li = 0; li < 5; li += 1) {
      const t = (li + 0.5) / 5;
      const lz = zA + (zB - zA) * t;
      const sag = Math.sin(t * Math.PI) * 0.14;
      addBox(group, 0.03, 0.03, 0.12, -47.62, SW_Y + 0.62 - sag, lz, li % 2 === 0 ? mixueRedMat : whiteWallMat);
    }
  }
  // Tied glossy black plastic trash sack at far-North corner beside right bar table (Photo 4 bottom-right!)
  const northTrashBag = new THREE.Mesh(trackGeo(new THREE.IcosahedronGeometry(0.32, 1)), trashBlackMat);
  northTrashBag.position.set(-48.05, SW_Y + 0.28, -160.22);
  northTrashBag.scale.set(1.05, 0.95, 1.0);
  group.add(northTrashBag);

  // =========================================================================
  // 5. GLAZED MIXUE STOREFRONT & WALK-IN ORDERING INTERIOR (Photos 4 & 6)
  // =========================================================================
  const interiorGroup = new THREE.Group();
  interiorGroup.name = 'MixueStoreInterior';
  // Red aluminum storefront wall at x = -51.65 split around open 1.70m center doorway (z = -158.45 .. -156.75)
  addBox(interiorGroup, 0.14, 3.1, 2.02, -51.65, SW_Y + 1.55, -155.74, mixueRedMat);
  addBox(interiorGroup, 0.14, 3.1, 2.02, -51.65, SW_Y + 1.55, -159.46, mixueRedMat);
  addBox(interiorGroup, 0.14, 0.72, 1.76, -51.65, SW_Y + 2.74, CZ, mixueRedMat);
  // Warm yellow vertical accent pillar on North porch side (visible right behind delivery rider in Photo 4!)
  addBox(interiorGroup, 0.22, 3.1, 0.26, -51.55, SW_Y + 1.55, -160.25, yellowAccentMat);

  // South storefront poster: "OVER 46,000+ STORES WORLDWIDE" + iced sundae graphic (Photo 6!)
  const storesPosterMat = makeBannerMat(384, 384, (ctx, w, h) => {
    ctx.fillStyle = '#b91c1c';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#fef3c7';
    ctx.fillRect(24, 24, w - 48, 175);
    ctx.fillStyle = '#d97706';
    ctx.beginPath();
    ctx.arc(w / 2, 114, 64, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.font = '800 24px Arial, sans-serif';
    ctx.fillText('OVER', w / 2, 244);
    ctx.font = '900 58px Arial, sans-serif';
    ctx.fillText('46,000+', w / 2, 304);
    ctx.font = '800 22px Arial, sans-serif';
    ctx.fillText('STORES WORLDWIDE', w / 2, 344);
  });
  addSignPlane(interiorGroup, 1.72, 2.25, -51.56, SW_Y + 1.38, -155.76, storesPosterMat);

  // North storefront poster: Snow King waving beside giant iced tea cup (Photo 4!)
  const snowKingPosterMat = makeBannerMat(384, 384, (ctx, w, h) => {
    ctx.fillStyle = '#fef2f2';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(36, 56, 130, 260);
    ctx.fillStyle = '#f8fafc';
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(262, 265, 70, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(262, 162, 50, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(0, 326, w, 58);
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.font = '900 26px Arial, sans-serif';
    ctx.fillText('FRESH ICE CREAM & TEA', w / 2, 364);
  });
  addSignPlane(interiorGroup, 1.72, 2.25, -51.56, SW_Y + 1.38, -159.44, snowKingPosterMat);

  // Bright glossy white walk-in Mixue ordering interior (x = -51.7 .. -55.8, z = -154.74 .. -160.46)
  addBox(interiorGroup, 4.2, 0.08, 5.72, -53.75, SW_Y + 0.03, CZ, glossyTileMat);
  addBox(interiorGroup, 4.2, 0.12, 5.72, -53.75, SW_Y + 3.12, CZ, whiteWallMat);
  for (const lz of [-156.4, -158.8]) {
    addBox(interiorGroup, 2.4, 0.04, 0.22, -53.4, SW_Y + 3.04, lz, ledWhiteMat);
  }
  addBox(interiorGroup, 0.18, 3.2, 5.72, -55.72, SW_Y + 1.6, CZ, whiteWallMat);
  // Crisp red-and-white Mixue ordering counter + 2 stainless twin-spout soft-serve ice cream machines + cup sealer + glowing menu lightbox
  addBox(interiorGroup, 1.15, 0.96, 4.4, -54.15, SW_Y + 0.48, CZ, whiteWallMat, true);
  addBox(interiorGroup, 1.22, 0.06, 4.48, -54.15, SW_Y + 0.98, CZ, glossyTileMat);
  addBox(interiorGroup, 0.05, 0.26, 4.42, -53.56, SW_Y + 0.82, CZ, mixueRedMat);
  // 2 stainless soft-serve ice cream machines
  for (const mz of [-156.45, -158.65]) {
    addBox(interiorGroup, 0.58, 0.82, 0.54, -54.35, SW_Y + 1.42, mz, silverSteelMat, true);
    addBox(interiorGroup, 0.06, 0.22, 0.34, -54.04, SW_Y + 1.56, mz, darkSteelMat);
  }
  // Cup sealing machine + POS monitor
  addBox(interiorGroup, 0.34, 0.48, 0.32, -54.1, SW_Y + 1.24, -157.55, darkSteelMat);
  addBox(interiorGroup, 0.06, 0.26, 0.36, -53.88, SW_Y + 1.18, -157.05, darkSteelMat);
  // Glowing red/white back-wall Mixue menu lightbox
  const interiorMenuMat = makeBannerMat(
    512,
    192,
    (ctx, w, h) => {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#cf2929';
      ctx.fillRect(0, 0, w, 58);
      ctx.textAlign = 'center';
      ctx.fillStyle = '#ffffff';
      ctx.font = '900 34px Arial, sans-serif';
      ctx.fillText('MIXUE MENU', w / 2, 42);
      ctx.fillStyle = '#1e293b';
      ctx.font = '800 22px Arial, sans-serif';
      ctx.fillText('ICE CREAM CONE 8K  •  BOBA SUNDAE 16K', w / 2, 108);
      ctx.fillStyle = '#cf2929';
      ctx.fillText('FRESH LEMONADE 10K  •  MATCHA BOOYAH 18K', w / 2, 154);
    },
    { emissiveHex: 0x331212, emissiveIntensity: 0.4 }
  );
  addSignPlane(interiorGroup, 3.6, 1.25, -55.56, SW_Y + 2.25, CZ, interiorMenuMat);
  group.add(interiorGroup);

  // =========================================================================
  // 6. TALL RED ROADSIDE POLE SIGN ON NORTH CORNER (z = -160.48, ZERO z-fighting)
  // =========================================================================
  addBox(group, 0.11, 5.8, 0.11, -47.32, SW_Y + 2.9, -160.48, mixueRedMat, true);
  addBox(group, 0.12, 1.15, 1.85, -47.32, SW_Y + 5.15, -159.65, mixueRedMat, true);
  const mixueBladeMat = makeBannerMat(
    384,
    192,
    (ctx, w, h) => {
      ctx.fillStyle = '#cf2929';
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 6;
      ctx.strokeRect(8, 8, w - 16, h - 16);
      ctx.fillStyle = '#ffffff';
      ctx.font = '900 72px Arial, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('MIXUE', w / 2, 102);
      ctx.font = '700 28px Arial, sans-serif';
      ctx.fillText('← ICE CREAM & TEA', w / 2, 152);
    },
    { doubleSide: true }
  );
  addSignPlane(group, 1.75, 1.05, -47.25, SW_Y + 5.15, -159.65, mixueBladeMat);
  addSignPlane(group, 1.75, 1.05, -47.39, SW_Y + 5.15, -159.65, mixueBladeMat, -Math.PI / 2);

  const dispose = () => {
    geometries.forEach((g) => g.dispose());
    materials.forEach((m) => m.dispose());
    textures.forEach((t) => t.dispose());
  };

  return { group, dispose };
}
