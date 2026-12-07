import * as THREE from 'three';

export interface IndomaretDipatiUkurOptions {
  groundY: number;
  pavingMat?: THREE.Material;
}

export interface IndomaretBikeSlot {
  bikeRoot: THREE.Group;
  fallbackGroup: THREE.Group;
  variant: 'MATIC' | 'MAXI' | 'SCOOPY_RETRO';
  bodyHex: number;
  leanZ: number;
}

export interface IndomaretDipatiUkurHandle {
  group: THREE.Group;
  bikeSlots: IndomaretBikeSlot[];
  dispose: () => void;
}

function makeCanvas(w: number, h: number): {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
} | null {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  return { canvas, ctx };
}

function createRng(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 0xffffffff;
  };
}

function configureClampTex(canvas: HTMLCanvasElement): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tex;
}

function configureRepeatTex(
  canvas: HTMLCanvasElement,
  repeatX: number,
  repeatY: number
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tex;
}

function drawIndomaretOvalBadge(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rx: number,
  ry: number
): void {
  // White outer pill-oval badge with crisp red border
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(cx, cy, rx, ry, -0.05, 0, Math.PI * 2);
  ctx.fillStyle = '#ffffff';
  ctx.fill();
  ctx.lineWidth = Math.max(4, ry * 0.14);
  ctx.strokeStyle = '#d92128';
  ctx.stroke();

  // Subtle blue inner hairline
  ctx.beginPath();
  ctx.ellipse(cx, cy, rx - ry * 0.1, ry - ry * 0.1, -0.05, 0, Math.PI * 2);
  ctx.lineWidth = Math.max(2, ry * 0.05);
  ctx.strokeStyle = '#0055a5';
  ctx.stroke();

  // Iconic italic Indomaret script wordmark
  ctx.fillStyle = '#0055a5';
  ctx.font = `italic 900 ${Math.round(ry * 0.92)}px Georgia, "Times New Roman", serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('Indomaret', cx, cy + ry * 0.04);
  ctx.restore();
}

/**
 * Full-width Indomaret Dipati Ukur 95 front fascia (Photo 2):
 * Red top band + Royal Blue middle band + Thin Yellow accent + Crisp White lower strip +
 * "DIPATI UKUR 95" left label + prominent right-aligned oval Indomaret badge!
 */
function createIndomaretFasciaTexture(): THREE.CanvasTexture | null {
  const res = makeCanvas(1024, 256);
  if (!res) return null;
  const { canvas, ctx } = res;

  // Crisp off-white fascia base
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(0, 0, 1024, 256);

  // Iconic Indomaret red / blue / yellow horizontal stripes
  ctx.fillStyle = '#d92128';
  ctx.fillRect(0, 0, 1024, 72);
  ctx.fillStyle = '#0055a5';
  ctx.fillRect(0, 72, 1024, 76);
  ctx.fillStyle = '#f5c400';
  ctx.fillRect(0, 148, 1024, 24);
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(0, 172, 1024, 84);

  // Subtle vertical fascia panel seams
  ctx.fillStyle = 'rgba(15, 23, 42, 0.14)';
  for (let x = 128; x < 1024; x += 128) {
    ctx.fillRect(x, 0, 2, 256);
  }

  // Subtle store branch text on left red band (Photo 2!)
  ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
  ctx.font = '700 18px "Segoe UI", Arial, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('DIPATI UKUR 95', 38, 44);

  // Prominent right-side oval Indomaret logo badge spanning across the stripes
  drawIndomaretOvalBadge(ctx, 842, 118, 142, 64);

  return configureClampTex(canvas);
}

/**
 * Top roadside Indomaret lightbox face (Photo 1):
 * Bold red / royal-blue / golden-yellow horizontal stripes + large centered oval Indomaret badge.
 */
function createIndomaretPoleLogoTexture(): THREE.CanvasTexture | null {
  const res = makeCanvas(512, 256);
  if (!res) return null;
  const { canvas, ctx } = res;

  ctx.fillStyle = '#d92128';
  ctx.fillRect(0, 0, 512, 86);
  ctx.fillStyle = '#0055a5';
  ctx.fillRect(0, 86, 512, 86);
  ctx.fillStyle = '#f5c400';
  ctx.fillRect(0, 172, 512, 84);

  drawIndomaretOvalBadge(ctx, 256, 128, 198, 76);
  return configureClampTex(canvas);
}

/**
 * Middle roadside royal-blue facility icon bar (Photo 1):
 * 4 crisp white pictograms left-to-right: Wi-Fi, Table & Chairs, Fork & Spoon, Soft-Serve Ice Cream!
 */
function createIndomaretFacilityBarTexture(): THREE.CanvasTexture | null {
  const res = makeCanvas(512, 160);
  if (!res) return null;
  const { canvas, ctx } = res;

  ctx.fillStyle = '#0055a5';
  ctx.fillRect(0, 0, 512, 160);
  ctx.strokeStyle = '#ffffff';
  ctx.fillStyle = '#ffffff';
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // 1) Wi-Fi signal arcs (x = 76)
  ctx.lineWidth = 8;
  for (const r of [24, 42, 60]) {
    ctx.beginPath();
    ctx.arc(76, 118, r, Math.PI * 1.22, Math.PI * 1.78);
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.arc(76, 118, 8, 0, Math.PI * 2);
  ctx.fill();

  // 2) Dining table & 2 chairs (x = 198)
  ctx.lineWidth = 7;
  ctx.beginPath();
  // Table top & center pedestal
  ctx.moveTo(176, 78);
  ctx.lineTo(220, 78);
  ctx.moveTo(198, 78);
  ctx.lineTo(198, 124);
  ctx.moveTo(186, 124);
  ctx.lineTo(210, 124);
  // Left chair
  ctx.moveTo(156, 58);
  ctx.lineTo(156, 124);
  ctx.moveTo(156, 94);
  ctx.lineTo(174, 94);
  ctx.lineTo(174, 124);
  // Right chair
  ctx.moveTo(240, 58);
  ctx.lineTo(240, 124);
  ctx.moveTo(240, 94);
  ctx.lineTo(222, 94);
  ctx.lineTo(222, 124);
  ctx.stroke();

  // 3) Fork & Spoon (x = 322)
  ctx.lineWidth = 7;
  // Fork (left)
  ctx.beginPath();
  ctx.moveTo(306, 40);
  ctx.lineTo(306, 74);
  ctx.moveTo(296, 40);
  ctx.lineTo(296, 68);
  ctx.quadraticCurveTo(296, 78, 306, 78);
  ctx.moveTo(316, 40);
  ctx.lineTo(316, 68);
  ctx.quadraticCurveTo(316, 78, 306, 78);
  ctx.moveTo(306, 76);
  ctx.lineTo(306, 126);
  ctx.stroke();
  // Spoon (right)
  ctx.beginPath();
  ctx.ellipse(340, 56, 11, 18, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(340, 72);
  ctx.lineTo(340, 126);
  ctx.stroke();

  // 4) Soft-serve ice cream cone (x = 440)
  ctx.beginPath();
  ctx.moveTo(422, 86);
  ctx.lineTo(458, 86);
  ctx.lineTo(440, 132);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.arc(440, 74, 18, 0, Math.PI * 2);
  ctx.arc(440, 54, 13, 0, Math.PI * 2);
  ctx.arc(440, 38, 7, 0, Math.PI * 2);
  ctx.fill();

  return configureClampTex(canvas);
}

/**
 * Lower green "point" Coffee square lightbox badge (Photo 1).
 */
function createPointCoffeeBadgeTexture(): THREE.CanvasTexture | null {
  const res = makeCanvas(256, 256);
  if (!res) return null;
  const { canvas, ctx } = res;

  ctx.fillStyle = '#4e8c32';
  ctx.fillRect(0, 0, 256, 256);
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 10;
  ctx.strokeRect(10, 10, 236, 236);

  // White map-pin / coffee bean drop emblem
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(128, 92, 34, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(98, 104);
  ctx.lineTo(158, 104);
  ctx.lineTo(128, 152);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#4e8c32';
  ctx.beginPath();
  ctx.arc(128, 92, 14, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#ffffff';
  ctx.font = '800 44px "Segoe UI", Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('point', 128, 212);

  return configureClampTex(canvas);
}

/**
 * Vertical "Yummy Choice Fried Chicken Rp 9.900" promo banner strapped to pole back (Photo 1).
 */
function createYummyChoiceBannerTexture(): THREE.CanvasTexture | null {
  const res = makeCanvas(256, 512);
  if (!res) return null;
  const { canvas, ctx } = res;

  const bg = ctx.createLinearGradient(0, 0, 0, 512);
  bg.addColorStop(0, '#f5ead6');
  bg.addColorStop(1, '#e6d3b3');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 256, 512);

  ctx.fillStyle = '#b91c1c';
  ctx.font = '900 28px "Segoe UI", Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('Yummy Choice', 128, 62);
  ctx.fillStyle = '#78350f';
  ctx.font = '800 22px "Segoe UI", Arial, sans-serif';
  ctx.fillText('FRIED CHICKEN', 128, 98);

  ctx.fillStyle = '#dc2626';
  ctx.font = '900 48px "Segoe UI", Arial, sans-serif';
  ctx.fillText('Rp 9.900', 128, 166);

  // Stylized crispy golden fried chicken illustration
  ctx.fillStyle = '#c27824';
  ctx.beginPath();
  ctx.ellipse(128, 305, 76, 56, -0.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#d99334';
  ctx.beginPath();
  ctx.ellipse(112, 290, 44, 34, 0.15, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#0055a5';
  ctx.fillRect(18, 434, 220, 52);
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 24px "Segoe UI", Arial, sans-serif';
  ctx.fillText('INDOMARET', 128, 468);

  return configureClampTex(canvas);
}

/**
 * Brightly lit Indomaret interior shelves, cold drink chillers & fluorescent ceiling tubes
 * seen through the wide clear glass storefront (Photo 2!).
 */
function createIndomaretInteriorShelvesTexture(): THREE.CanvasTexture | null {
  const res = makeCanvas(1024, 512);
  if (!res) return null;
  const { canvas, ctx } = res;
  const rng = createRng(4117);

  // Bright indoor ceiling & warm-white store interior
  const bg = ctx.createLinearGradient(0, 0, 0, 512);
  bg.addColorStop(0, '#e5eef5');
  bg.addColorStop(0.28, '#cbd5e1');
  bg.addColorStop(1, '#94a3b8');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 1024, 512);

  // Bright cool-white fluorescent ceiling light rows
  ctx.fillStyle = '#ffffff';
  for (const lx of [90, 290, 510, 730, 910]) {
    ctx.fillRect(lx - 45, 22, 90, 16);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.22)';
    ctx.fillRect(lx - 65, 38, 130, 52);
    ctx.fillStyle = '#ffffff';
  }

  // Indomaret blue-red-yellow interior wall header band
  ctx.fillStyle = '#0055a5';
  ctx.fillRect(0, 118, 1024, 22);
  ctx.fillStyle = '#d92128';
  ctx.fillRect(0, 140, 1024, 12);
  ctx.fillStyle = '#f5c400';
  ctx.fillRect(0, 152, 1024, 8);

  // Gondola shelving racks packed with colorful snack/drink products
  const prodColors = ['#ef4444', '#f59e0b', '#22c55e', '#3b82f6', '#eab308', '#ec4899', '#f8fafc', '#14b8a6'];
  for (let bay = 0; bay < 6; bay += 1) {
    const bx = 26 + bay * 164;
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(bx, 178, 142, 286);
    for (let row = 0; row < 5; row += 1) {
      const ry = 192 + row * 52;
      ctx.fillStyle = '#64748b';
      ctx.fillRect(bx + 4, ry + 36, 134, 5);
      for (let px = bx + 8; px < bx + 126; px += 18) {
        ctx.fillStyle = prodColors[Math.floor(rng() * prodColors.length)];
        const ph = 20 + Math.floor(rng() * 14);
        ctx.fillRect(px, ry + 36 - ph, 14, ph);
      }
    }
  }

  // Subtle vertical glass door reflection sheen
  const sheen = ctx.createLinearGradient(0, 0, 1024, 512);
  sheen.addColorStop(0, 'rgba(255, 255, 255, 0.14)');
  sheen.addColorStop(0.5, 'rgba(15, 23, 42, 0.08)');
  sheen.addColorStop(1, 'rgba(255, 255, 255, 0.12)');
  ctx.fillStyle = sheen;
  ctx.fillRect(0, 0, 1024, 512);

  return configureClampTex(canvas);
}

/**
 * Interlocking grey-tan Bandung concrete paving blocks for Indomaret's spacious parking forecourt (Photos 2 & 3).
 */
function createIndomaretPavingTexture(): THREE.CanvasTexture | null {
  const res = makeCanvas(512, 512);
  if (!res) return null;
  const { canvas, ctx } = res;
  const rng = createRng(6319);

  ctx.fillStyle = '#9e978e';
  ctx.fillRect(0, 0, 512, 512);

  const bw = 32;
  const bh = 16;
  for (let row = 0; row < 32; row += 1) {
    const offset = (row % 2) * (bw * 0.5);
    for (let col = -1; col < 17; col += 1) {
      const shade = 136 + Math.floor((rng() - 0.5) * 32);
      ctx.fillStyle = `rgb(${shade + 4}, ${shade}, ${shade - 6})`;
      ctx.fillRect(col * bw + offset + 1, row * bh + 1, bw - 2, bh - 2);
    }
  }

  // Subtle motor oil & tire grime speckles
  for (let i = 0; i < 1400; i += 1) {
    ctx.fillStyle = rng() > 0.5 ? 'rgba(52, 48, 44, 0.14)' : 'rgba(214, 208, 198, 0.12)';
    ctx.fillRect(rng() * 512, rng() * 512, 2 + rng() * 3, 2 + rng() * 3);
  }

  return configureRepeatTex(canvas, 5, 7);
}

/**
 * Weathered white-patched concrete & red/grey sidewalk tile curb ramp apron (Photo 3!).
 */
function createDamagedCurbApronTexture(): THREE.CanvasTexture | null {
  const res = makeCanvas(512, 256);
  if (!res) return null;
  const { canvas, ctx } = res;
  const rng = createRng(7213);

  // Base Bandung sidewalk grey + muted terracotta tile bands
  ctx.fillStyle = '#b4ada4';
  ctx.fillRect(0, 0, 512, 256);
  for (let x = 0; x < 512; x += 64) {
    ctx.fillStyle = x % 128 === 0 ? '#a66d62' : '#c0b9b0';
    ctx.fillRect(x + 2, 16, 60, 190);
  }
  // Worn pale-white patched cement apron in the center driveway mouth (Photo 3!)
  ctx.fillStyle = 'rgba(226, 224, 218, 0.78)';
  ctx.beginPath();
  ctx.ellipse(256, 138, 164, 72, 0.04, 0, Math.PI * 2);
  ctx.fill();
  for (let i = 0; i < 650; i += 1) {
    ctx.fillStyle = rng() > 0.5 ? 'rgba(92, 84, 76, 0.22)' : 'rgba(240, 238, 232, 0.28)';
    ctx.fillRect(rng() * 512, rng() * 256, 3 + rng() * 7, 2 + rng() * 5);
  }

  return configureClampTex(canvas);
}

/**
 * Builds 1:1 2-story Indomaret Point Dipati Ukur 95 immediately North of Richeese Factory
 * (East side of Jl. Dipati Ukur: x = -29.8 .. -12.2, world z = -161.2 .. -145.2).
 */
export function buildIndomaretDipatiUkurBuilding(
  options: IndomaretDipatiUkurOptions
): IndomaretDipatiUkurHandle {
  const SW_Y = options.groundY;
  const group = new THREE.Group();
  group.name = 'IndomaretDipatiUkur';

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
    castShadow = false,
    name?: string
  ) => {
    const mesh = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w, h, d)), mat);
    mesh.position.set(x, y, z);
    mesh.castShadow = castShadow;
    mesh.receiveShadow = true;
    if (name) mesh.name = name;
    parent.add(mesh);
    return mesh;
  };

  // Shared PBR materials
  const pavingMat =
    options.pavingMat ??
    trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        map: trackTex(createIndomaretPavingTexture()) ?? undefined,
        roughness: 0.9,
        metalness: 0.02,
      })
    );
  const curbApronMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: trackTex(createDamagedCurbApronTexture()) ?? undefined,
      roughness: 0.92,
      metalness: 0.02,
    })
  );
  const crispWhiteMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xf1f3f5, roughness: 0.62, metalness: 0.06 })
  );
  const weatheredPlasterMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xc8c5be, roughness: 0.88 })
  );
  const porchTileMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xd9d6ce, roughness: 0.72 })
  );
  const whiteAcpMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xe6eaef, roughness: 0.42, metalness: 0.24 })
  );
  const darkSteelMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x24282e, roughness: 0.48, metalness: 0.56 })
  );
  const stairRoofMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x564840, roughness: 0.78, metalness: 0.34 })
  );
  const weatheredWoodMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x5c4c3e, roughness: 0.88 })
  );
  const poleCreamMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xe5e2d8, roughness: 0.54, metalness: 0.22 })
  );
  const silverAluMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xb8c0ca, roughness: 0.34, metalness: 0.62 })
  );
  const glassFrontMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xcce4f5,
      roughness: 0.12,
      metalness: 0.15,
      transparent: true,
      opacity: 0.34,
    })
  );
  const darkWindowMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x1d2530, roughness: 0.22, metalness: 0.48 })
  );
  const redCrateMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.58 })
  );
  const coneOrangeMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.46 })
  );
  const yellowCurbMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xeab308, roughness: 0.65 })
  );
  const lampGlowMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xf8fafc,
      emissive: 0xe0f2fe,
      emissiveIntensity: 1.5,
      roughness: 0.2,
    })
  );

  // Signage & interior materials
  const fasciaMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: trackTex(createIndomaretFasciaTexture()) ?? undefined,
      roughness: 0.36,
    })
  );
  const poleLogoMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: trackTex(createIndomaretPoleLogoTexture()) ?? undefined,
      emissive: 0x1e293b,
      emissiveIntensity: 0.1,
      roughness: 0.32,
    })
  );
  const facilityBarMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: trackTex(createIndomaretFacilityBarTexture()) ?? undefined,
      emissive: 0x0c4a6e,
      emissiveIntensity: 0.12,
      roughness: 0.34,
    })
  );
  const pointBadgeMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: trackTex(createPointCoffeeBadgeTexture()) ?? undefined,
      roughness: 0.36,
    })
  );
  const yummyBannerMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: trackTex(createYummyChoiceBannerTexture()) ?? undefined,
      roughness: 0.48,
    })
  );
  const interiorShelvesMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: trackTex(createIndomaretInteriorShelvesTexture()) ?? undefined,
      emissive: 0xfffbeb,
      emissiveIntensity: 0.36,
      roughness: 0.44,
    })
  );

  // =========================================================================
  // 1. SPACIOUS WALKABLE PAVING-BLOCK PARKING FORECOURT & CURB APRON (Photos 1–3)
  //    x = -29.8 .. -19.4, world z = -161.2 .. -145.2 (flush North of Richeese Factory!)
  // =========================================================================
  const forecourtGroup = new THREE.Group();
  forecourtGroup.name = 'IndomaretPavingForecourt';
  addBox(forecourtGroup, 10.4, 0.12, 16.0, -24.6, SW_Y - 0.06, -153.2, pavingMat);
  // Weathered white-patched curb transition apron along sidewalk mouth (Photo 3!)
  const curbOverlay = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(1.15, 12.2)), curbApronMat);
  curbOverlay.rotation.x = -Math.PI / 2;
  curbOverlay.position.set(-29.75, SW_Y + 0.012, -152.8);
  curbOverlay.receiveShadow = true;
  forecourtGroup.add(curbOverlay);

  // 2 bright orange safety traffic cones beside the North shade tree trunk (Photo 3!)
  const coneGeo = trackGeo(new THREE.ConeGeometry(0.14, 0.56, 10));
  const coneBaseGeo = trackGeo(new THREE.BoxGeometry(0.32, 0.04, 0.32));
  for (const cz of [-157.35, -156.85]) {
    const cBase = new THREE.Mesh(coneBaseGeo, darkSteelMat);
    cBase.position.set(-29.45, SW_Y + 0.02, cz);
    const cBody = new THREE.Mesh(coneGeo, coneOrangeMat);
    cBody.position.set(-29.45, SW_Y + 0.3, cz);
    cBody.castShadow = true;
    forecourtGroup.add(cBase, cBody);
  }

  // Shared South concrete boundary wall separating Indomaret & Richeese Factory (z = -145.35, Photo 1!)
  addBox(forecourtGroup, 7.8, 1.55, 0.22, -23.3, SW_Y + 0.775, -145.35, weatheredPlasterMat, true);
  addBox(forecourtGroup, 0.24, 0.62, 0.24, -27.55, SW_Y + 0.31, -145.35, yellowCurbMat);
  addBox(forecourtGroup, 0.26, 0.16, 0.26, -27.55, SW_Y + 0.14, -145.35, darkSteelMat);

  // North boundary weathered stone/wood perimeter fence (z = -161.1, Photo 2 far-left!)
  addBox(forecourtGroup, 9.4, 1.85, 0.22, -24.1, SW_Y + 0.925, -161.1, weatheredPlasterMat, true);
  for (let fx = -28.2; fx <= -20.0; fx += 0.95) {
    addBox(forecourtGroup, 0.08, 1.78, 0.26, fx, SW_Y + 0.92, -161.1, weatheredWoodMat);
  }

  // Low dark steel wheel-stopper bar in front of raised porch (Photo 2)
  addBox(forecourtGroup, 0.08, 0.12, 8.6, -21.15, SW_Y + 0.06, -153.0, darkSteelMat);
  group.add(forecourtGroup);

  // =========================================================================
  // 2. ICONIC ROADSIDE TALL "Indomaret" + BLUE 4-ICON BAR + GREEN "point" POLE SIGN (Photo 1!)
  // =========================================================================
  const poleGroup = new THREE.Group();
  poleGroup.name = 'IndomaretRoadsidePoleSign';
  poleGroup.position.set(-28.85, SW_Y, -145.65);

  // Main cream-white painted steel pole + companion weathered post right beside it (Photo 1)
  const mainPole = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.095, 0.115, 5.65, 10)),
    poleCreamMat
  );
  mainPole.position.set(0, 2.825, 0);
  mainPole.castShadow = true;
  poleGroup.add(mainPole);

  const woodPost = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.06, 0.075, 4.1, 8)),
    weatheredWoodMat
  );
  woodPost.position.set(0.18, 2.05, 0.28);
  poleGroup.add(woodPost);

  // Top illuminated double-sided Indomaret lightbox (y = 4.55..5.55, spanning x = -29.95..-27.75!)
  addBox(poleGroup, 2.24, 1.02, 0.24, -0.02, 5.06, 0, crispWhiteMat, true);
  const poleLogoN = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(2.14, 0.92)), poleLogoMat);
  poleLogoN.position.set(-0.02, 5.06, -0.128);
  poleLogoN.rotation.y = Math.PI;
  const poleLogoS = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(2.14, 0.92)), poleLogoMat);
  poleLogoS.position.set(-0.02, 5.06, 0.128);
  poleGroup.add(poleLogoN, poleLogoS);

  // Middle illuminated double-sided royal-blue 4-icon facility bar (Wi-Fi / Dine-in / Cutlery / Ice Cream)
  addBox(poleGroup, 2.24, 0.68, 0.22, -0.02, 3.96, 0, crispWhiteMat, true);
  const facBarN = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(2.14, 0.58)), facilityBarMat);
  facBarN.position.set(-0.02, 3.96, -0.118);
  facBarN.rotation.y = Math.PI;
  const facBarS = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(2.14, 0.58)), facilityBarMat);
  facBarS.position.set(-0.02, 3.96, 0.118);
  poleGroup.add(facBarN, facBarS);

  // Lower small green "point" Coffee square lightbox (Photo 1)
  addBox(poleGroup, 0.54, 0.54, 0.14, -0.12, 3.18, 0, crispWhiteMat, true);
  const pointN = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.48, 0.48)), pointBadgeMat);
  pointN.position.set(-0.12, 3.18, -0.078);
  pointN.rotation.y = Math.PI;
  const pointS = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.48, 0.48)), pointBadgeMat);
  pointS.position.set(-0.12, 3.18, 0.078);
  poleGroup.add(pointN, pointS);

  // Vertical "Yummy Choice Fried Chicken Rp 9.900" promo banner on East/back of pole (Photo 1)
  addBox(poleGroup, 0.06, 1.75, 0.72, 0.62, 2.75, 0.02, crispWhiteMat, true);
  const yummyFace = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.68, 1.68)), yummyBannerMat);
  yummyFace.position.set(0.58, 2.75, 0.02);
  yummyFace.rotation.y = -Math.PI / 2;
  poleGroup.add(yummyFace);
  group.add(poleGroup);

  // =========================================================================
  // 3. 2-STORY INDOMARET BUILDING, GLAZED STOREFRONT & SHADED PORCH (Photo 2!)
  //    x = -19.4 .. -12.2, world z = -161.2 .. -145.2, height = 8.2m
  // =========================================================================
  const storeGroup = new THREE.Group();
  storeGroup.name = 'IndomaretGlazedStorefront';

  // Main rear structural volume (recessed behind glazed porch)
  addBox(storeGroup, 6.2, 8.2, 16.0, -15.3, SW_Y + 4.1, -153.2, crispWhiteMat, true);
  // Side wing walls bounding North (-161.1) & South (-145.3)
  addBox(storeGroup, 1.6, 8.2, 0.24, -19.0, SW_Y + 4.1, -161.08, crispWhiteMat, true);
  addBox(storeGroup, 1.6, 7.2, 0.24, -19.0, SW_Y + 3.6, -145.32, weatheredPlasterMat, true);

  // Raised tiled porch deck & single entry step (x = -20.8 .. -18.4, y = 0.22m)
  addBox(storeGroup, 2.4, 0.22, 15.8, -19.6, SW_Y + 0.11, -153.2, porchTileMat);
  addBox(storeGroup, 0.34, 0.11, 15.8, -20.92, SW_Y + 0.055, -153.2, porchTileMat);

  // White ground-floor structural porch columns dividing bays (Photo 2)
  for (const cz of [-160.6, -156.55, -149.75, -148.35, -145.45]) {
    addBox(storeGroup, 0.36, 3.38, 0.36, -19.65, SW_Y + 1.91, cz, crispWhiteMat, true);
  }

  // Brightly lit recessed interior shelves backdrop visible through glass storefront (z = -160.2 .. -148.5)
  const interiorPlane = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(11.4, 3.15)), interiorShelvesMat);
  interiorPlane.position.set(-18.45, SW_Y + 1.82, -154.35);
  interiorPlane.rotation.y = -Math.PI / 2;
  storeGroup.add(interiorPlane);

  // Clear floor-to-ceiling storefront glass panes + silver aluminum door/window mullions
  const glassPane = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(11.4, 3.1)), glassFrontMat);
  glassPane.position.set(-19.22, SW_Y + 1.8, -154.35);
  glassPane.rotation.y = -Math.PI / 2;
  storeGroup.add(glassPane);
  // Top transom & bottom kickplate aluminum rails
  addBox(storeGroup, 0.08, 0.09, 11.4, -19.22, SW_Y + 3.32, -154.35, silverAluMat);
  addBox(storeGroup, 0.08, 0.14, 11.4, -19.22, SW_Y + 0.29, -154.35, silverAluMat);
  for (const mz of [-159.4, -156.55, -154.4, -152.2, -149.75, -148.55]) {
    addBox(storeGroup, 0.08, 3.12, 0.07, -19.22, SW_Y + 1.8, mz, silverAluMat);
  }
  // Double glass entrance door vertical chrome push handles
  for (const hz of [-153.45, -153.15]) {
    addBox(storeGroup, 0.06, 0.56, 0.035, -19.3, SW_Y + 1.32, hz, silverAluMat);
  }

  // Shaded porch bistro tables & stools in left/right nooks (Photo 2!)
  const tableTopGeo = trackGeo(new THREE.CylinderGeometry(0.32, 0.32, 0.04, 12));
  const tableLegGeo = trackGeo(new THREE.CylinderGeometry(0.03, 0.035, 0.72, 8));
  for (const tz of [-158.1, -150.7, -147.2]) {
    const tTop = new THREE.Mesh(tableTopGeo, darkSteelMat);
    tTop.position.set(-19.95, SW_Y + 0.96, tz);
    const tLeg = new THREE.Mesh(tableLegGeo, darkSteelMat);
    tLeg.position.set(-19.95, SW_Y + 0.58, tz);
    storeGroup.add(tTop, tLeg);
    for (const sz of [-0.45, 0.45]) {
      addBox(storeGroup, 0.3, 0.48, 0.3, -19.95, SW_Y + 0.46, tz + sz, darkSteelMat);
    }
  }

  // Right-side (South) open utility/storage bay with bright cool-white ceiling tubes & red crates (z = -148.3..-145.5, Photo 2!)
  addBox(storeGroup, 0.08, 0.08, 2.2, -18.8, SW_Y + 3.22, -146.9, lampGlowMat);
  addBox(storeGroup, 0.08, 0.08, 2.2, -17.6, SW_Y + 3.22, -146.9, lampGlowMat);
  for (let cr = 0; cr < 3; cr += 1) {
    addBox(storeGroup, 0.42, 0.32, 0.48, -18.6, SW_Y + 0.38 + cr * 0.33, -146.15, redCrateMat, true);
  }

  // Corrugated white metal rain awning over front porch (x = -20.85 .. -19.25, z = -160.6 .. -148.2, Photo 2!)
  const awning = addBox(storeGroup, 1.65, 0.08, 12.4, -20.02, SW_Y + 3.48, -154.4, crispWhiteMat, true);
  awning.rotation.z = 0.14;
  for (let az = -160.2; az <= -148.6; az += 1.95) {
    const brace = addBox(storeGroup, 1.25, 0.04, 0.04, -19.85, SW_Y + 3.26, az, darkSteelMat);
    brace.rotation.z = 0.24;
  }

  // Iconic Full-Width Red/Blue/Yellow Indomaret Fascia Board (y = 3.68..4.72m, z = -160.6..-148.2, Photo 2!)
  addBox(storeGroup, 0.24, 1.06, 12.45, -19.48, SW_Y + 4.2, -154.4, crispWhiteMat, true);
  const fasciaFace = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(12.38, 1.02)), fasciaMat);
  fasciaFace.position.set(-19.62, SW_Y + 4.2, -154.4);
  fasciaFace.rotation.y = -Math.PI / 2;
  storeGroup.add(fasciaFace);

  // 2nd Floor Continuous Multi-Pane White-Framed Ribbon Window Gallery (y = 4.82..6.28m, Photo 2!)
  addBox(storeGroup, 1.15, 0.24, 12.5, -19.05, SW_Y + 4.78, -154.4, crispWhiteMat);
  addBox(storeGroup, 0.14, 1.48, 12.1, -18.85, SW_Y + 5.56, -154.4, darkWindowMat);
  addBox(storeGroup, 0.18, 0.08, 12.2, -18.92, SW_Y + 6.3, -154.4, crispWhiteMat);
  addBox(storeGroup, 0.18, 0.08, 12.2, -18.92, SW_Y + 4.86, -154.4, crispWhiteMat);
  for (let wz = -160.2; wz <= -148.4; wz += 1.48) {
    addBox(storeGroup, 0.18, 1.48, 0.08, -18.92, SW_Y + 5.56, wz, crispWhiteMat);
  }

  // Upper White Horizontal-Seamed ACP Parapet Fascia (y = 6.38..8.2m, Photo 2!)
  addBox(storeGroup, 1.35, 1.84, 12.55, -18.98, SW_Y + 7.28, -154.4, whiteAcpMat, true);
  for (const py of [6.95, 7.58]) {
    addBox(storeGroup, 0.04, 0.03, 12.56, -19.67, SW_Y + py, -154.4, darkSteelMat);
  }
  for (let pz = -159.2; pz <= -149.4; pz += 2.45) {
    addBox(storeGroup, 0.04, 1.84, 0.03, -19.67, SW_Y + 7.28, pz, darkSteelMat);
  }

  // Right-side (South) L2 recessed storage balcony + iron security grille (z = -148.2 .. -145.4, Photo 2 right!)
  addBox(storeGroup, 1.25, 0.22, 2.9, -19.0, SW_Y + 3.68, -146.85, crispWhiteMat);
  addBox(storeGroup, 0.12, 2.85, 2.7, -18.65, SW_Y + 5.18, -146.85, darkWindowMat);
  addBox(storeGroup, 1.45, 0.16, 3.05, -19.1, SW_Y + 6.72, -146.85, stairRoofMat, true);
  group.add(storeGroup);

  // =========================================================================
  // 4. ICONIC COVERED EXTERIOR STEEL STAIRCASE ON SOUTH/RIGHT BAY (Photos 1 & 2!)
  // =========================================================================
  const stairGroup = new THREE.Group();
  stairGroup.name = 'IndomaretCoveredStaircase';
  const steps = 12;
  for (let i = 0; i < steps; i += 1) {
    const t = i / (steps - 1);
    const sx = THREE.MathUtils.lerp(-20.85, -18.65, t);
    const sy = SW_Y + 0.34 + t * 3.25;
    addBox(stairGroup, 0.24, 0.05, 0.96, sx, sy, -146.05, darkSteelMat, true);
  }
  // Twin sloped steel stair stringers & handrails
  const sDx = 2.2;
  const sDy = 3.25;
  const sLen = Math.hypot(sDx, sDy);
  const sAng = Math.atan2(sDy, sDx);
  for (const sz of [-145.58, -146.52]) {
    const stringer = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(sLen + 0.2, 0.12, 0.05)), darkSteelMat);
    stringer.position.set(-19.75, SW_Y + 1.92, sz);
    stringer.rotation.z = sAng;
    stairGroup.add(stringer);
    const rail = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(sLen + 0.2, 0.045, 0.045)), darkSteelMat);
    rail.position.set(-19.75, SW_Y + 2.75, sz);
    rail.rotation.z = sAng;
    stairGroup.add(rail);
  }
  // Signature sloped weathered corrugated brown-grey metal stair roof canopy (Photos 1 & 2!)
  const stairCanopy = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(sLen + 0.55, 0.08, 1.38)), stairRoofMat);
  stairCanopy.position.set(-19.92, SW_Y + 4.35, -146.05);
  stairCanopy.rotation.z = sAng * 0.92;
  stairCanopy.castShadow = true;
  stairCanopy.receiveShadow = true;
  stairGroup.add(stairCanopy);
  group.add(stairGroup);

  // =========================================================================
  // 5. 10 PARKED TEXTURED 3D GLB SCOOTER SLOTS (flanking open central entrance walkway!)
  // =========================================================================
  const bikeSlots: IndomaretBikeSlot[] = [];
  const bikePlacements: Array<{
    x: number;
    z: number;
    rotY: number;
    variant: 'MATIC' | 'MAXI' | 'SCOOPY_RETRO';
    bodyHex: number;
    leanZ: number;
  }> = [
    // North/Left parking cluster (z = -158.6 .. -154.6)
    { x: -25.2, z: -158.4, rotY: Math.PI * 0.5 + 0.12, variant: 'MATIC', bodyHex: 0x18181b, leanZ: 0.08 },
    { x: -24.4, z: -157.2, rotY: Math.PI * 0.5 - 0.1, variant: 'SCOOPY_RETRO', bodyHex: 0x991b1b, leanZ: -0.07 },
    { x: -23.9, z: -156.0, rotY: Math.PI * 0.5 + 0.08, variant: 'MAXI', bodyHex: 0x1e293b, leanZ: 0.08 },
    { x: -23.4, z: -154.8, rotY: Math.PI * 0.5 - 0.14, variant: 'MATIC', bodyHex: 0x334155, leanZ: 0.07 },
    // South/Right parking cluster (z = -150.6 .. -146.2, leaving -153.8..-151.4 wide open!)
    { x: -23.4, z: -150.4, rotY: Math.PI * 0.5 + 0.12, variant: 'SCOOPY_RETRO', bodyHex: 0xe2e8f0, leanZ: -0.07 },
    { x: -23.6, z: -149.3, rotY: Math.PI * 0.5 - 0.08, variant: 'MATIC', bodyHex: 0x111827, leanZ: 0.08 },
    { x: -23.8, z: -148.2, rotY: Math.PI * 0.5 + 0.16, variant: 'MAXI', bodyHex: 0x1f2937, leanZ: 0.08 },
    { x: -24.2, z: -147.0, rotY: Math.PI * 0.5 - 0.12, variant: 'MATIC', bodyHex: 0xb91c1c, leanZ: -0.08 },
    // 2 scooters parked right beside the Indomaret pole sign (Photo 1 foreground!)
    { x: -27.55, z: -146.35, rotY: Math.PI * 0.5 + 0.28, variant: 'MATIC', bodyHex: 0x18181b, leanZ: 0.08 },
    { x: -27.4, z: -147.35, rotY: Math.PI * 0.5 + 0.22, variant: 'SCOOPY_RETRO', bodyHex: 0xf1f5f9, leanZ: -0.07 },
  ];

  for (const bp of bikePlacements) {
    const bikeRoot = new THREE.Group();
    bikeRoot.position.set(bp.x, SW_Y + 0.02, bp.z);
    bikeRoot.rotation.y = bp.rotY;
    const fallbackGroup = new THREE.Group();
    const bMat = trackMat(
      new THREE.MeshStandardMaterial({ color: bp.bodyHex, roughness: 0.42, metalness: 0.22 })
    );
    addBox(fallbackGroup, 0.42, 0.5, 1.5, 0, 0.54, 0, bMat);
    addBox(fallbackGroup, 0.52, 0.07, 0.1, 0, 0.98, 0.44, darkSteelMat);
    bikeRoot.add(fallbackGroup);
    group.add(bikeRoot);
    bikeSlots.push({
      bikeRoot,
      fallbackGroup,
      variant: bp.variant,
      bodyHex: bp.bodyHex,
      leanZ: bp.leanZ,
    });
  }

  const dispose = () => {
    geometries.forEach((g) => g.dispose());
    materials.forEach((m) => m.dispose());
    textures.forEach((t) => t.dispose());
  };

  return { group, bikeSlots, dispose };
}
