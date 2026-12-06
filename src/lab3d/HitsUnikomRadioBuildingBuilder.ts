import * as THREE from 'three';
import { DIPATI_UKUR_SHIFT_X } from './labLayout';

export interface HitsUnikomRadioBuildOptions {
  groundY: number;
}

export interface HitsUnikomRadioHandle {
  group: THREE.Group;
  dispose: () => void;
}

function makeCanvas(width: number, height: number): {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
} | null {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  return { canvas, ctx };
}

function createExposedBrickTexture(
  trackTex: (t: THREE.CanvasTexture) => THREE.CanvasTexture
): THREE.CanvasTexture | null {
  const created = makeCanvas(512, 256);
  if (!created) return null;
  const { canvas, ctx } = created;

  // Sandy pale cement mortar base
  ctx.fillStyle = '#c8c0b4';
  ctx.fillRect(0, 0, 512, 256);

  const brickColors = ['#7c4a38', '#8d5642', '#6b4032', '#9c6650', '#5e3b2e'];
  const rows = 8;
  const cols = 6;
  const rowH = 256 / rows;
  const colW = 512 / cols;

  for (let r = 0; r < rows; r++) {
    const xOffset = (r % 2) * (colW * 0.5);
    for (let c = -1; c <= cols; c++) {
      const bx = c * colW + xOffset + 3;
      const by = r * rowH + 3;
      const bw = colW - 6;
      const bh = rowH - 6;

      ctx.fillStyle = brickColors[(r * 5 + c + 7) % brickColors.length];
      ctx.fillRect(bx, by, bw, bh);

      // Subtle weathered Bandung moss/soot shading
      ctx.fillStyle = (r + c) % 3 === 0 ? 'rgba(30, 41, 59, 0.14)' : 'rgba(255, 255, 255, 0.06)';
      ctx.fillRect(bx, by, bw, bh * 0.4);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 1);
  return trackTex(tex);
}

function createCorrugatedAsbestosTexture(
  trackTex: (t: THREE.CanvasTexture) => THREE.CanvasTexture
): THREE.CanvasTexture | null {
  const created = makeCanvas(512, 256);
  if (!created) return null;
  const { canvas, ctx } = created;

  ctx.fillStyle = '#9ca3af';
  ctx.fillRect(0, 0, 512, 256);

  // Corrugated ribs (`asbes gelombang`)
  for (let x = 0; x < 512; x += 12) {
    ctx.fillStyle = '#737a84';
    ctx.fillRect(x, 0, 5, 256);
    ctx.fillStyle = '#bcc2ca';
    ctx.fillRect(x + 5, 0, 4, 256);
  }

  // Horizontal lap seams & tropical rain-stain variation
  ctx.fillStyle = 'rgba(51, 65, 85, 0.16)';
  ctx.fillRect(0, 124, 512, 8);
  for (let i = 0; i < 180; i++) {
    const sx = (i * 197) % 512;
    const sy = (i * 131) % 256;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(63, 72, 60, 0.12)' : 'rgba(226, 232, 240, 0.08)';
    ctx.fillRect(sx, sy, 6, 18);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 2);
  return trackTex(tex);
}

function createConcreteApronTexture(
  trackTex: (t: THREE.CanvasTexture) => THREE.CanvasTexture
): THREE.CanvasTexture | null {
  const created = makeCanvas(512, 512);
  if (!created) return null;
  const { canvas, ctx } = created;

  ctx.fillStyle = '#c4bfb2';
  ctx.fillRect(0, 0, 512, 512);

  // Aggregate speckle & tire wear shading
  for (let i = 0; i < 650; i++) {
    const px = (i * 179) % 512;
    const py = (i * 271) % 512;
    ctx.fillStyle = i % 3 === 0 ? 'rgba(71, 85, 105, 0.12)' : 'rgba(255, 255, 255, 0.09)';
    ctx.fillRect(px, py, 2 + (i % 4), 2 + (i % 3));
  }

  // Concrete expansion slab joints
  ctx.strokeStyle = 'rgba(71, 85, 105, 0.28)';
  ctx.lineWidth = 3;
  for (const pos of [128, 256, 384]) {
    ctx.beginPath();
    ctx.moveTo(pos, 0);
    ctx.lineTo(pos, 512);
    ctx.moveTo(0, pos);
    ctx.lineTo(512, pos);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  return trackTex(tex);
}

function createInkubatorBillboardTexture(
  trackTex: (t: THREE.CanvasTexture) => THREE.CanvasTexture
): THREE.CanvasTexture | null {
  const created = makeCanvas(1024, 588);
  if (!created) return null;
  const { canvas, ctx } = created;

  // Sky-blue & crisp white gradient matching Images 3 & 4 Inkubator Bisnis Teknologi UNIKOM billboard
  const bgGrad = ctx.createLinearGradient(0, 0, 1024, 588);
  bgGrad.addColorStop(0, '#0284c7');
  bgGrad.addColorStop(0.55, '#38bdf8');
  bgGrad.addColorStop(1, '#e0f2fe');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, 1024, 588);

  // Clean white border frame
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 10;
  ctx.strokeRect(10, 10, 1004, 568);

  // Diagonal light geometric header shapes
  ctx.fillStyle = 'rgba(255, 255, 255, 0.88)';
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(660, 0);
  ctx.lineTo(560, 148);
  ctx.lineTo(0, 148);
  ctx.closePath();
  ctx.fill();

  // Header text on white card
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#0f4fa8';
  ctx.font = '900 44px "Segoe UI", Arial, sans-serif';
  ctx.fillText('INKUBATOR', 36, 48);
  ctx.fillStyle = '#0369a1';
  ctx.font = '800 32px "Segoe UI", Arial, sans-serif';
  ctx.fillText('BISNIS TEKNOLOGI', 36, 98);

  // Top-right UNIKOM circular crest
  ctx.fillStyle = '#1d4ed8';
  ctx.beginPath();
  ctx.arc(926, 74, 46, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#facc15';
  ctx.lineWidth = 5;
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.font = 'bold 20px Arial, sans-serif';
  ctx.fillText('UNIKOM', 926, 74);

  // Photo showcase collage panels matching Image 3 & 4
  const photoPanels = [
    { x: 34, y: 174, w: 300, h: 320, bg: '#1e3a8a', accent: '#60a5fa', label: 'STARTUP TECH' },
    { x: 356, y: 174, w: 312, h: 320, bg: '#0c4a6e', accent: '#38bdf8', label: 'STUDIO & RISET' },
    { x: 690, y: 174, w: 300, h: 320, bg: '#1e293b', accent: '#facc15', label: 'KOLABORASI' },
  ];
  for (const p of photoPanels) {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(p.x - 4, p.y - 4, p.w + 8, p.h + 8);
    ctx.fillStyle = p.bg;
    ctx.fillRect(p.x, p.y, p.w, p.h);
    // Stylized silhouette figure inside photo frame
    ctx.fillStyle = p.accent;
    ctx.beginPath();
    ctx.arc(p.x + p.w * 0.5, p.y + 105, 42, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(p.x + p.w * 0.25, p.y + 160, p.w * 0.5, 110);
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(p.x, p.y + p.h - 46, p.w, 46);
    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 22px Arial, sans-serif';
    ctx.fillText(p.label, p.x + p.w * 0.5, p.y + p.h - 22);
  }

  // Bottom dark blue institution strip
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, 524, 1024, 64);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 24px "Segoe UI", Arial, sans-serif';
  ctx.fillText('UNIVERSITAS KOMPUTER INDONESIA · JL. DIPATI UKUR 101 BANDUNG', 512, 556);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return trackTex(tex);
}

/**
 * Builds the 1:1 photo-matched **Inkubator Bisnis Teknologi UNIKOM / Blue-Veranda Annex**
 * sandwiched cleanly between Unikommart Dining Pavilion (`z = +14.0`) and HITS UNIKOM (`z = +22.8`),
 * featuring a deep 7.85m concrete 3-car parking apron, royal-blue veranda fascia, exposed brick parapet,
 * large sky-blue billboard, and 3 nose-in parked passenger cars matching Images 2, 3, and 4.
 */
export function buildHitsUnikomRadioBuilding(
  options: HitsUnikomRadioBuildOptions
): HitsUnikomRadioHandle {
  const { groundY } = options;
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
  const trackTex = <T extends THREE.Texture>(t: T): T => {
    textures.push(t);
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
    name?: string,
    castShadow = false
  ): THREE.Mesh => {
    const mesh = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w, h, d)), mat);
    mesh.position.set(x, y, z);
    mesh.castShadow = castShadow;
    mesh.receiveShadow = true;
    if (name) mesh.name = name;
    parent.add(mesh);
    return mesh;
  };

  const group = new THREE.Group();
  group.name = 'HitsUnikomRadioBuilding';
  group.position.set(0, groundY, 0);

  // Calibrated Street View materials
  const creamWallMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xe6e1d5, roughness: 0.85, metalness: 0.03 })
  );
  const brightWhiteMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.72, metalness: 0.05 })
  );
  const royalBlueMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.42, metalness: 0.34 })
  );
  const darkWoodMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x3b2618, roughness: 0.76, metalness: 0.05 })
  );
  const darkSteelMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.5, metalness: 0.65 })
  );
  const foundationSkirtMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.92 })
  );
  const studioGlassMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x162430, roughness: 0.14, metalness: 0.72 })
  );
  const porchFloorMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x9ca3af, roughness: 0.84 })
  );
  const doormatGreenMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.92 })
  );
  const curbStoneMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x878379, roughness: 0.92 })
  );
  const foliageMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x2f5f24, roughness: 0.88 })
  );
  const paintLineMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xdcd8cc, roughness: 0.88 })
  );
  const rubberTireMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.9 })
  );
  const silverRimMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xd4d8de, roughness: 0.28, metalness: 0.72 })
  );
  const headlightMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xfefce8, roughness: 0.2, metalness: 0.2 })
  );

  const brickTex = createExposedBrickTexture(trackTex);
  const brickWallMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: brickTex ? 0xffffff : 0x7c4a38,
      map: brickTex ?? undefined,
      roughness: 0.9,
    })
  );

  const asbestosTex = createCorrugatedAsbestosTexture(trackTex);
  const asbestosRoofMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: asbestosTex ? 0xffffff : 0x9ca3af,
      map: asbestosTex ?? undefined,
      roughness: 0.84,
      metalness: 0.08,
    })
  );

  const apronTex = createConcreteApronTexture(trackTex);
  const concreteApronMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: apronTex ? 0xffffff : 0xc4bfb2,
      map: apronTex ?? undefined,
      roughness: 0.88,
    })
  );

  const billboardTex = createInkubatorBillboardTexture(trackTex);
  const billboardMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: billboardTex ?? undefined,
      roughness: 0.34,
      metalness: 0.06,
    })
  );

  // =========================================================================
  // 1. DEEP 10.85m LIGHT-GREY CONCRETE APRON, SLOPED CURB & 3 PARKED CARS
  //    (x = -32.80 .. -21.95, z = +14.02 .. +22.77)
  // =========================================================================
  const apronGroup = new THREE.Group();
  apronGroup.name = 'HitsRadioParkingApron';

  const apronWestX = -29.8 + DIPATI_UKUR_SHIFT_X;
  const apronEastX = -21.95;
  const apronW = apronEastX - apronWestX;
  const apronCenterX = (apronWestX + apronEastX) * 0.5;

  // Concrete apron deck flush to sidewalk edge x = -32.80
  addBox(apronGroup, apronW, 0.06, 8.75, apronCenterX, 0.03, 18.395, concreteApronMat);
  // Solid lower stone foundation skirt dropping smoothly to y = -1.32 (closes courtyard step gap!)
  addBox(
    apronGroup,
    9.45 - DIPATI_UKUR_SHIFT_X,
    1.32,
    8.75,
    -25.05 + DIPATI_UKUR_SHIFT_X * 0.5,
    -0.66,
    18.395,
    foundationSkirtMat
  );

  // Subtle cream-white parking bay lines (2.5m-2.7m wide bays matching Image 3 & 4)
  for (const lz of [14.3, 17.0, 19.75, 22.4]) {
    addBox(apronGroup, 3.7, 0.012, 0.09, -23.95, 0.064, lz, paintLineMat);
  }

  // Sloped concrete transition curb separating apron from HITS UNIKOM cobblestone on right (z = 22.68)
  addBox(apronGroup, apronW - 0.1, 0.18, 0.24, apronCenterX, 0.09, 22.68, curbStoneMat, undefined, true);
  addBox(apronGroup, apronW - 0.1, 0.04, 0.28, apronCenterX, 0.19, 22.68, brightWhiteMat);

  // 3 realistic 1:1 nose-in parked passenger cars (4.20m long x 1.74m wide, nose facing West -X!)
  // Centered at x = -24.02 -> spanning x = -26.12 .. -21.92 (leaves x = -32.80 .. -26.12 open driveway)
  const addParkedCar = (cz: number, bodyHex: number, isSuv: boolean) => {
    const car = new THREE.Group();
    car.position.set(-24.02, 0.06, cz);
    const paintMat = trackMat(
      new THREE.MeshPhysicalMaterial({
        color: bodyHex,
        roughness: 0.26,
        metalness: 0.45,
        clearcoat: 0.72,
      })
    );
    const bodyH = isSuv ? 0.64 : 0.56;
    const cabinH = isSuv ? 0.58 : 0.48;
    // Main chassis body (4.20m along X, 1.74m along Z)
    addBox(car, 4.16, bodyH, 1.74, 0, 0.3 + bodyH * 0.5, 0, paintMat, undefined, true);
    // Upper greenhouse cabin (1.56m wide)
    addBox(
      car,
      isSuv ? 2.55 : 2.15,
      cabinH,
      1.54,
      0.22,
      0.3 + bodyH + cabinH * 0.46,
      0,
      paintMat,
      undefined,
      true
    );
    // Tinted glass wrap
    addBox(
      car,
      isSuv ? 2.3 : 1.92,
      cabinH * 0.76,
      1.58,
      0.2,
      0.3 + bodyH + cabinH * 0.46,
      0,
      studioGlassMat
    );
    // Front grille, bumper & headlights facing -X (Jl. Dipati Ukur)
    addBox(car, 0.05, 0.2, 0.88, -2.09, 0.48, 0, darkSteelMat);
    for (const hz of [-0.66, 0.66]) {
      addBox(car, 0.05, 0.14, 0.3, -2.09, 0.56, hz, headlightMat);
    }
    // 4 wheels with silver alloy rims
    const tireGeo = trackGeo(new THREE.CylinderGeometry(0.3, 0.3, 0.2, 12));
    const rimGeo = trackGeo(new THREE.CylinderGeometry(0.16, 0.16, 0.22, 10));
    for (const wx of [-1.28, 1.28]) {
      for (const wz of [-0.82, 0.82]) {
        const tire = new THREE.Mesh(tireGeo, rubberTireMat);
        tire.rotation.x = Math.PI / 2;
        tire.position.set(wx, 0.3, wz);
        const rim = new THREE.Mesh(rimGeo, silverRimMat);
        tire.add(rim);
        car.add(tire);
      }
    }
    apronGroup.add(car);
  };
  addParkedCar(15.6, 0xcad0d8, false); // Left silver hatchback
  addParkedCar(18.4, 0xf1f5f9, true); // Center crisp white SUV
  addParkedCar(21.15, 0xc2c8d0, false); // Right silver hatchback

  group.add(apronGroup);

  // =========================================================================
  // 2. ENCLOSED 1-STORY ANNEX & SHADED ROYAL-BLUE VERANDA
  //    (x = -21.95 .. -20.35, z = +14.05 .. +22.65)
  // =========================================================================
  const verandaGroup = new THREE.Group();
  verandaGroup.name = 'HitsRadioBlueVeranda';

  // Enclosed warm-cream masonry body (x = -21.15 .. -20.35)
  addBox(verandaGroup, 0.8, 3.35, 8.6, -20.75, 1.675, 18.35, creamWallMat, undefined, true);
  addBox(verandaGroup, 0.1, 2.55, 8.3, -21.16, 1.48, 18.35, darkSteelMat);

  // Raised shaded concrete porch floor (x = -21.95 .. -21.15, y = 0 .. 0.24)
  addBox(verandaGroup, 0.84, 0.24, 8.6, -21.55, 0.12, 18.35, porchFloorMat);
  // Green outdoor doormat in front of recessed studio entrance door
  addBox(verandaGroup, 0.62, 0.03, 1.15, -21.55, 0.255, 15.85, doormatGreenMat);

  // Continuous Royal-Blue Steel Fascia Beam along front veranda eave (y = 2.86 .. 3.22)
  addBox(verandaGroup, 0.14, 0.36, 8.62, -21.95, 3.04, 18.35, royalBlueMat, undefined, true);
  // Crisp white underside porch soffit behind fascia
  addBox(verandaGroup, 0.84, 0.08, 8.56, -21.55, 3.16, 18.35, brightWhiteMat);

  // Three royal-blue square steel veranda columns along x = -21.92
  for (const pz of [14.25, 18.0, 22.45]) {
    addBox(verandaGroup, 0.12, 3.04, 0.12, -21.92, 1.52, pz, royalBlueMat, undefined, true);
  }

  // Human-scale 0.92m x 2.10m recessed entrance door + colonial windows (z = 14.25 .. 17.8)
  addBox(verandaGroup, 0.08, 2.1, 0.92, -21.13, 1.29, 15.85, darkWoodMat);
  for (const wz of [14.85, 16.95]) {
    addBox(verandaGroup, 0.08, 1.38, 0.86, -21.14, 1.62, wz, brightWhiteMat);
    addBox(verandaGroup, 0.1, 1.18, 0.68, -21.13, 1.62, wz, studioGlassMat);
    addBox(verandaGroup, 0.11, 1.2, 0.04, -21.12, 1.62, wz, brightWhiteMat);
    addBox(verandaGroup, 0.11, 0.04, 0.7, -21.12, 1.62, wz, brightWhiteMat);
  }

  // Dark aluminum-framed studio glass windows on right bay behind brick parapet (z = 18.4 .. 22.2)
  for (const swz of [19.0, 20.4, 21.8]) {
    addBox(verandaGroup, 0.08, 1.48, 1.12, -21.14, 1.72, swz, darkSteelMat);
    addBox(verandaGroup, 0.1, 1.32, 0.96, -21.13, 1.72, swz, studioGlassMat);
  }

  group.add(verandaGroup);

  // =========================================================================
  // 3. LOW EXPOSED RED-BROWN BRICK PARAPET WALL + POTTED PLANTS
  //    (x = -22.02, z = +18.00 .. +22.55, y = 0 .. 1.01)
  // =========================================================================
  const brickWallGroup = new THREE.Group();
  brickWallGroup.name = 'HitsRadioBrickWall';

  addBox(brickWallGroup, 0.24, 0.95, 4.55, -22.02, 0.475, 20.275, brickWallMat, undefined, true);
  addBox(brickWallGroup, 0.32, 0.08, 4.65, -22.02, 0.98, 20.275, brightWhiteMat, undefined, true);

  for (const [px, pz, scale] of [
    [-21.65, 18.5, 0.8],
    [-21.62, 20.4, 0.9],
    [-21.65, 22.0, 0.75],
  ] as const) {
    const bush = new THREE.Mesh(
      trackGeo(new THREE.DodecahedronGeometry(0.26, 0)),
      foliageMat
    );
    bush.position.set(px, 0.46, pz);
    bush.scale.set(scale, scale * 1.3, scale);
    brickWallGroup.add(bush);
  }

  group.add(brickWallGroup);

  // =========================================================================
  // 4. LARGE SKY-BLUE "INKUBATOR BISNIS TEKNOLOGI UNIKOM" BILLBOARD
  //    (x = -22.08, z = +18.0 .. +22.5, y = 1.84 .. 4.40)
  // =========================================================================
  const billboardGroup = new THREE.Group();
  billboardGroup.name = 'HitsRadioBillboard';

  for (const pz of [18.9, 21.5]) {
    addBox(billboardGroup, 0.1, 4.35, 0.1, -22.04, 2.175, pz, royalBlueMat, undefined, true);
  }

  addBox(billboardGroup, 0.08, 2.56, 4.46, -22.04, 3.12, 20.25, darkSteelMat, undefined, true);

  const billboardFace = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(4.42, 2.52)),
    billboardMat
  );
  billboardFace.rotation.y = -Math.PI / 2;
  billboardFace.position.set(-22.09, 3.12, 20.25);
  billboardGroup.add(billboardFace);

  group.add(billboardGroup);

  // =========================================================================
  // 5. LOW-PITCHED WEATHERED GREY CORRUGATED ASBESTOS ROOF
  //    (x = -22.10 .. -20.30, z = +14.00 .. +22.65)
  // =========================================================================
  const roofGroup = new THREE.Group();
  roofGroup.name = 'HitsRadioAsbestosRoof';

  const roofSlope = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(1.85, 0.08, 8.65)),
    asbestosRoofMat
  );
  roofSlope.position.set(-21.2, 3.65, 18.325);
  roofSlope.rotation.z = -0.25;
  roofSlope.castShadow = true;
  roofSlope.receiveShadow = true;
  roofGroup.add(roofSlope);

  group.add(roofGroup);

  const dispose = () => {
    geometries.forEach((g) => g.dispose());
    materials.forEach((m) => m.dispose());
    textures.forEach((t) => t.dispose());
  };

  return { group, dispose };
}
