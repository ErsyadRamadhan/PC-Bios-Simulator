import * as THREE from 'three';
import type { OpenSourceCarVariant } from './OpenSourceCarLoader';
import type { OpenSourceBikeVariant } from './OpenSourceMotorcycleLoader';

export interface RicheeseCarSlot {
  carRoot: THREE.Group;
  fallbackGroup: THREE.Group;
  variant: OpenSourceCarVariant;
  bodyHex: number;
  targetLength: number;
}

export interface RicheeseBikeSlot {
  bikeRoot: THREE.Group;
  fallbackGroup: THREE.Group;
  variant: OpenSourceBikeVariant;
  bodyHex: number;
  leanZ: number;
}

export interface RicheeseFactoryOptions {
  groundY: number;
}

export interface RicheeseFactoryHandle {
  group: THREE.Group;
  carSlots: RicheeseCarSlot[];
  bikeSlots: RicheeseBikeSlot[];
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

function configureTexture(
  canvas: HTMLCanvasElement,
  repeatX = 1,
  repeatY = 1,
  repeat = false
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  if (repeat) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
  }
  tex.needsUpdate = true;
  return tex;
}

function createPavingBlockTexture(): THREE.CanvasTexture | null {
  const res = makeCanvas(512, 512);
  if (!res) return null;
  const { canvas, ctx } = res;

  ctx.fillStyle = '#a39f96';
  ctx.fillRect(0, 0, 512, 512);

  // Realistic interlocking Bandung parking paving blocks (conblock)
  const blockW = 32;
  const blockH = 16;
  for (let row = 0; row < 512 / blockH; row += 1) {
    const offsetX = (row % 2) * (blockW * 0.5);
    for (let col = -1; col <= 512 / blockW; col += 1) {
      const bx = col * blockW + offsetX;
      const by = row * blockH;
      const shade = 148 + (((row * 29 + col * 43) & 15) - 7) * 2;
      ctx.fillStyle = `rgb(${shade + 4}, ${shade}, ${shade - 7})`;
      ctx.fillRect(bx + 1, by + 1, blockW - 2, blockH - 2);
      ctx.strokeStyle = 'rgba(72, 68, 62, 0.42)';
      ctx.lineWidth = 1.2;
      ctx.strokeRect(bx + 0.5, by + 0.5, blockW - 1, blockH - 1);
    }
  }
  return configureTexture(canvas, 4, 9, true);
}

function createGreyAcpPanelTexture(): THREE.CanvasTexture | null {
  const res = makeCanvas(512, 512);
  if (!res) return null;
  const { canvas, ctx } = res;

  // Matte architectural silver-charcoal aluminum composite panels (Photos 1, 2, 3)
  const grad = ctx.createLinearGradient(0, 0, 512, 512);
  grad.addColorStop(0, '#787d85');
  grad.addColorStop(0.5, '#6e737b');
  grad.addColorStop(1, '#7d828a');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  // Subtle architectural panel grid grooves
  ctx.strokeStyle = 'rgba(34, 38, 44, 0.72)';
  ctx.lineWidth = 4;
  for (let y = 0; y <= 512; y += 128) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(512, y);
    ctx.stroke();
  }
  for (let x = 0; x <= 512; x += 256) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 512);
    ctx.stroke();
  }
  // Subtle light bevel edge beside each seam
  ctx.strokeStyle = 'rgba(210, 216, 224, 0.24)';
  ctx.lineWidth = 2;
  for (let y = 3; y <= 512; y += 128) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(512, y);
    ctx.stroke();
  }

  return configureTexture(canvas, 1, 2, true);
}

function createWoodSlatCladdingTexture(): THREE.CanvasTexture | null {
  const res = makeCanvas(512, 512);
  if (!res) return null;
  const { canvas, ctx } = res;

  // Rich warm-brown horizontal wood-slat architectural siding (Photos 1, 2, 3)
  ctx.fillStyle = '#5c402c';
  ctx.fillRect(0, 0, 512, 512);

  const slatH = 24;
  for (let y = 0; y < 512; y += slatH) {
    const idx = Math.floor(y / slatH);
    const tone = ((idx * 37) % 18) - 9;
    ctx.fillStyle = `rgb(${102 + tone}, ${72 + Math.round(tone * 0.7)}, ${50 + Math.round(tone * 0.5)})`;
    ctx.fillRect(0, y + 2, 512, slatH - 3);

    // Fine wood grain streaks along plank
    ctx.fillStyle = 'rgba(42, 26, 15, 0.16)';
    for (let g = 0; g < 4; g += 1) {
      const gy = y + 4 + ((idx * 11 + g * 5) % (slatH - 6));
      ctx.fillRect(0, gy, 512, 1.4);
    }
    // Crisp dark horizontal shadow groove between planks
    ctx.fillStyle = '#2b1b10';
    ctx.fillRect(0, y, 512, 2.4);
    // Warm top bevel highlight
    ctx.fillStyle = 'rgba(218, 178, 138, 0.14)';
    ctx.fillRect(0, y + 2.4, 512, 1.5);
  }

  return configureTexture(canvas, 2, 1, true);
}

function createRicheeseWordmarkTexture(): THREE.CanvasTexture | null {
  const res = makeCanvas(1024, 384);
  if (!res) return null;
  const { canvas, ctx } = res;

  // Transparent background so wood slats behind remain crisp & real
  ctx.clearRect(0, 0, 1024, 384);

  // Subtle drop shadow + 3D crisp white "Richeese" bold italic script
  ctx.save();
  ctx.translate(470, 158);
  ctx.rotate(-0.045);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = 'italic 900 148px Georgia, "Times New Roman", serif';
  ctx.fillStyle = 'rgba(20, 12, 6, 0.78)';
  ctx.fillText('Richeese', 8, 10);
  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 7;
  ctx.strokeText('Richeese', 0, 0);
  ctx.fillStyle = '#f8fafc';
  ctx.fillText('Richeese', 0, 0);

  // Crisp curved underline swoosh beneath "Richeese"
  ctx.strokeStyle = '#f8fafc';
  ctx.lineWidth = 10;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-290, 56);
  ctx.quadraticCurveTo(0, 22, 300, 42);
  ctx.stroke();

  // TM badge at top-right
  ctx.font = '700 24px system-ui, sans-serif';
  ctx.fillStyle = '#e2e8f0';
  ctx.fillText('TM', 330, -48);
  ctx.restore();

  // Warm glowing golden-amber "Factory" script below right (Photos 1 & 2)
  ctx.save();
  ctx.translate(650, 272);
  ctx.rotate(-0.03);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = 'italic 900 108px Georgia, "Times New Roman", serif';
  ctx.shadowColor = 'rgba(245, 158, 11, 0.55)';
  ctx.shadowBlur = 14;
  ctx.fillStyle = 'rgba(30, 14, 4, 0.72)';
  ctx.fillText('Factory', 6, 8);
  ctx.strokeStyle = '#d97706';
  ctx.lineWidth = 5;
  ctx.strokeText('Factory', 0, 0);
  ctx.fillStyle = '#fbbf24';
  ctx.fillText('Factory', 0, 0);
  ctx.restore();

  return configureTexture(canvas);
}

function createRicheeseChefLogoTexture(): THREE.CanvasTexture | null {
  const res = makeCanvas(512, 512);
  if (!res) return null;
  const { canvas, ctx } = res;

  // Golden radial circular medallion backdrop (Photos 2 & 3!)
  const bg = ctx.createRadialGradient(256, 236, 40, 256, 256, 248);
  bg.addColorStop(0, '#fef08a');
  bg.addColorStop(0.7, '#eab308');
  bg.addColorStop(1, '#a16207');
  ctx.fillStyle = bg;
  ctx.beginPath();
  ctx.arc(256, 256, 250, 0, Math.PI * 2);
  ctx.fill();

  // Inner dark warm ring border
  ctx.strokeStyle = '#78350f';
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.arc(256, 256, 236, 0, Math.PI * 2);
  ctx.stroke();

  // White chef uniform shoulders
  ctx.fillStyle = '#f8fafc';
  ctx.beginPath();
  ctx.ellipse(256, 412, 142, 92, 0, Math.PI, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#94a3b8';
  ctx.lineWidth = 5;
  ctx.stroke();

  // Orange chef neckerchief
  ctx.fillStyle = '#ea580c';
  ctx.beginPath();
  ctx.moveTo(190, 326);
  ctx.quadraticCurveTo(256, 368, 322, 326);
  ctx.lineTo(306, 362);
  ctx.quadraticCurveTo(256, 392, 206, 362);
  ctx.closePath();
  ctx.fill();

  // Smiling chef face
  ctx.fillStyle = '#fcd5b5';
  ctx.beginPath();
  ctx.ellipse(256, 248, 78, 86, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#92400e';
  ctx.lineWidth = 4;
  ctx.stroke();

  // Tall puffy white chef toque hat
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(210, 126, 46, 0, Math.PI * 2);
  ctx.arc(256, 108, 54, 0, Math.PI * 2);
  ctx.arc(302, 126, 46, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(190, 134, 132, 46);
  ctx.strokeStyle = '#94a3b8';
  ctx.lineWidth = 4;
  ctx.strokeRect(190, 152, 132, 28);

  // Glasses, eyes, and wide joyful smile
  ctx.strokeStyle = '#1f2937';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(230, 232, 18, 0, Math.PI * 2);
  ctx.arc(282, 232, 18, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#1f2937';
  ctx.beginPath();
  ctx.arc(230, 232, 6, 0, Math.PI * 2);
  ctx.arc(282, 232, 6, 0, Math.PI * 2);
  ctx.fill();

  // Open laughing mouth
  ctx.fillStyle = '#7f1d1d';
  ctx.beginPath();
  ctx.arc(256, 272, 34, 0, Math.PI);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(228, 272, 56, 10);

  // Left raised hand giving "OK" sign
  ctx.fillStyle = '#fcd5b5';
  ctx.beginPath();
  ctx.arc(146, 278, 30, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#92400e';
  ctx.lineWidth = 4;
  ctx.stroke();

  return configureTexture(canvas);
}

function createRicheeseIceCreamWindowTexture(): THREE.CanvasTexture | null {
  const res = makeCanvas(256, 256);
  if (!res) return null;
  const { canvas, ctx } = res;

  ctx.fillStyle = '#1e293b';
  ctx.fillRect(0, 0, 256, 256);
  ctx.strokeStyle = '#e2e8f0';
  ctx.lineWidth = 6;
  ctx.strokeRect(8, 8, 240, 240);

  // Two stylized soft-serve ice cream cones (Photo 2 & 3!)
  for (const [cx, swirlCol] of [
    [92, '#fef9c3'],
    [164, '#fde047'],
  ] as const) {
    // Waffle cone
    ctx.fillStyle = '#d97706';
    ctx.beginPath();
    ctx.moveTo(cx - 26, 134);
    ctx.lineTo(cx + 26, 134);
    ctx.lineTo(cx, 212);
    ctx.closePath();
    ctx.fill();
    // Creamy swirl layers
    ctx.fillStyle = swirlCol;
    ctx.beginPath();
    ctx.ellipse(cx, 126, 30, 14, 0, 0, Math.PI * 2);
    ctx.ellipse(cx, 106, 24, 13, 0, 0, Math.PI * 2);
    ctx.ellipse(cx, 88, 16, 12, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.fillStyle = '#fef08a';
  ctx.font = '900 22px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('RICH ICE CREAM', 128, 48);

  return configureTexture(canvas);
}

function createGreenTileWainscotTexture(): THREE.CanvasTexture | null {
  const res = makeCanvas(256, 128);
  if (!res) return null;
  const { canvas, ctx } = res;

  const palette = ['#f8fafc', '#15803d', '#22c55e', '#1e293b', '#e2e8f0'];
  const sz = 32;
  for (let r = 0; r < 4; r += 1) {
    for (let c = 0; c < 8; c += 1) {
      ctx.fillStyle = palette[(r * 3 + c * 2) % palette.length];
      ctx.fillRect(c * sz, r * sz, sz - 2, sz - 2);
    }
  }
  return configureTexture(canvas, 1, 1, false);
}

function createRicheeseInteriorMenuTexture(): THREE.CanvasTexture | null {
  const res = makeCanvas(512, 160);
  if (!res) return null;
  const { canvas, ctx } = res;

  ctx.fillStyle = '#18181b';
  ctx.fillRect(0, 0, 512, 160);
  const panels = [
    { x: 10, bg: '#b91c1c', title: 'FIRE CHICKEN' },
    { x: 178, bg: '#d97706', title: 'COMBO FIRE' },
    { x: 346, bg: '#991b1b', title: 'PINK LAVA' },
  ];
  for (const p of panels) {
    ctx.fillStyle = p.bg;
    ctx.fillRect(p.x, 12, 156, 136);
    ctx.fillStyle = '#fef08a';
    ctx.font = '900 18px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(p.title, p.x + 78, 40);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(p.x + 18, 56, 120, 74);
    ctx.fillStyle = '#f59e0b';
    ctx.beginPath();
    ctx.arc(p.x + 78, 93, 26, 0, Math.PI * 2);
    ctx.fill();
  }
  return configureTexture(canvas);
}

export function buildRicheeseFactoryBuilding(
  options: RicheeseFactoryOptions
): RicheeseFactoryHandle {
  const SW_Y = options.groundY;
  const group = new THREE.Group();
  group.name = 'DipatiUkurRicheeseFactory';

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

  // High-quality PBR materials
  const pavingMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: trackTex(createPavingBlockTexture()) ?? undefined,
      roughness: 0.9,
    })
  );
  const greyAcpMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: trackTex(createGreyAcpPanelTexture()) ?? undefined,
      roughness: 0.42,
      metalness: 0.28,
    })
  );
  const woodSlatMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: trackTex(createWoodSlatCladdingTexture()) ?? undefined,
      roughness: 0.72,
      metalness: 0.06,
    })
  );
  const darkFasciaMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x1b1e24, roughness: 0.44, metalness: 0.48 })
  );
  const concreteCurbMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x8a8f96, roughness: 0.84 })
  );
  const concreteStepMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xb6b2a8, roughness: 0.86 })
  );
  const warmWallMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xd8d3c8, roughness: 0.78 })
  );
  const darkInteriorMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x26211e, roughness: 0.84 })
  );
  const goldBezelMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xeab308, roughness: 0.28, metalness: 0.72 })
  );
  const chromeMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.16, metalness: 0.9 })
  );
  const glassCurtainMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0x101826,
      roughness: 0.08,
      metalness: 0.28,
      transparent: true,
      opacity: 0.48,
    })
  );
  const smokedGlassRailMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0x1e293b,
      roughness: 0.14,
      metalness: 0.2,
      transparent: true,
      opacity: 0.52,
    })
  );
  const warmGlowMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfff7ed,
      emissive: 0xfde68a,
      emissiveIntensity: 1.65,
      roughness: 0.24,
    })
  );
  const redAccentMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.56 }));
  const tableWoodMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x9a6434, roughness: 0.72 }));
  const brickRearWallMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x8f5b43, roughness: 0.9 }));
  const greenBinMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.58 }));
  const safetyOrangeMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.42 }));
  const whiteReflectMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.3 }));
  const standeeBlackMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x14171c, roughness: 0.42, metalness: 0.25 }));

  const wordmarkMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: trackTex(createRicheeseWordmarkTexture()) ?? undefined,
      transparent: true,
      alphaTest: 0.08,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.16,
      roughness: 0.32,
    })
  );
  const chefMedallionMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: trackTex(createRicheeseChefLogoTexture()) ?? undefined,
      emissive: 0xfacc15,
      emissiveIntensity: 0.1,
      roughness: 0.34,
    })
  );
  const iceCreamWinMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: trackTex(createRicheeseIceCreamWindowTexture()) ?? undefined,
      emissive: 0xfef08a,
      emissiveIntensity: 0.14,
      roughness: 0.36,
    })
  );
  const greenTileMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: trackTex(createGreenTileWainscotTexture()) ?? undefined,
      roughness: 0.42,
    })
  );
  const interiorMenuMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: trackTex(createRicheeseInteriorMenuTexture()) ?? undefined,
      emissive: 0xfef08a,
      emissiveIntensity: 0.65,
      roughness: 0.34,
    })
  );

  // =========================================================================
  // 1. SPACIOUS INTERLOCKING PAVING-BLOCK PARKING LOT & SOUTH DRIVEWAY
  //    Main forecourt: x = -29.8..-19.2, local z = -141.0..-121.0 (world z = -145.2..-125.2, center -135.2)
  //    Open South driveway: x = -19.2..-11.4, local z = -123.6..-121.0 (world z = -127.8..-125.2)
  // =========================================================================
  addBox(group, 10.6, 0.12, 20.0, -24.5, SW_Y - 0.06, -131.0, pavingMat);
  addBox(group, 7.8, 0.12, 2.6, -15.3, SW_Y - 0.06, -122.3, pavingMat);
  // North boundary wall (leaves front sidewalk edge -29.8..-26.5 completely open)
  addBox(group, 15.1, 2.2, 0.24, -18.95, SW_Y + 1.1, -140.95, concreteCurbMat, true);
  // Subtle low South curb bordering Jl. Raden Patah North sidewalk (NO tall blocking wall!)
  addBox(group, 18.4, 0.14, 0.22, -20.6, SW_Y + 0.07, -121.05, concreteCurbMat);
  // Sunlit weathered brick rear yard wall + green municipal wheeled trash bin at far-right South driveway
  addBox(group, 0.28, 2.6, 2.6, -11.55, SW_Y + 1.3, -122.3, brickRearWallMat, true);
  addBox(group, 0.56, 0.86, 0.62, -12.35, SW_Y + 0.45, -122.15, greenBinMat, true);
  addBox(group, 0.6, 0.08, 0.66, -12.35, SW_Y + 0.91, -122.15, darkFasciaMat);

  // =========================================================================
  // 2. RECESSED 2-STORY STRUCTURAL SHELL & ROOF PARAPET (x = -19.65..-11.4, local z = -140.6..-123.6)
  // =========================================================================
  // Deep rear building body (x = -17.0..-11.4, h = 8.45m — 0.4m clear of rpConcreteNorthMat at x = -11.0!)
  addBox(group, 5.6, 8.45, 17.0, -14.2, SW_Y + 4.225, -132.1, darkInteriorMat, true);
  // Dark roof slab & parapet coping (y = 7.97..8.55m)
  addBox(group, 8.35, 0.58, 17.2, -15.525, SW_Y + 8.26, -132.1, darkFasciaMat, true);
  // L2 concrete floor slab spanning full building width
  addBox(group, 8.1, 0.34, 16.8, -15.45, SW_Y + 4.02, -132.1, darkFasciaMat);

  // =========================================================================
  // 3. LEFT / NORTH GREY ACP WING: CHEF MEDALLION, WIDE ENTRANCE & L2 BALCONY (local z = -140.6..-130.0)
  // =========================================================================
  // 3A. Left Grey ACP Tower Pier (local z = -140.6..-137.4, 3.2m wide, x = -19.65..-17.0)
  addBox(group, 2.65, 8.45, 3.2, -18.325, SW_Y + 4.225, -139.0, greyAcpMat, true);

  // Smooth 48-segment 3D Circular Gold-Rimmed Richeese Chef Mascot Medallion (y = SW_Y + 6.1m)
  const chefGroup = new THREE.Group();
  chefGroup.position.set(-19.72, SW_Y + 6.1, -139.0);
  const chefDrum = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(1.22, 1.22, 0.16, 48)),
    goldBezelMat
  );
  chefDrum.rotation.z = Math.PI / 2;
  const chefBezel = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(1.22, 0.085, 16, 48)),
    goldBezelMat
  );
  chefBezel.rotation.y = Math.PI / 2;
  chefBezel.position.x = -0.05;
  const chefDisc = new THREE.Mesh(
    trackGeo(new THREE.CircleGeometry(1.16, 48)),
    chefMedallionMat
  );
  chefDisc.rotation.y = -Math.PI / 2;
  chefDisc.position.x = -0.095;
  chefGroup.add(chefDrum, chefBezel, chefDisc);
  group.add(chefGroup);

  // Ground-floor "ICE CREAM" showcase window + green/white checkered tile wainscot
  addBox(group, 0.14, 1.62, 1.66, -19.66, SW_Y + 2.15, -139.0, darkFasciaMat);
  const iceWinFace = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(1.52, 1.48)), iceCreamWinMat);
  iceWinFace.position.set(-19.74, SW_Y + 2.15, -139.0);
  iceWinFace.rotation.y = -Math.PI / 2;
  group.add(iceWinFace);
  const tileFace = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(2.85, 1.05)), greenTileMat);
  tileFace.position.set(-19.7, SW_Y + 0.56, -139.0);
  tileFace.rotation.y = -Math.PI / 2;
  group.add(tileFace);

  // 3B. Wide Recessed Entrance Porch + 3 Wide Concrete Steps (local z = -137.4..-132.0, 5.4m wide)
  for (let step = 0; step < 3; step += 1) {
    addBox(
      group,
      0.38,
      0.12,
      5.36,
      -19.85 + step * 0.34,
      SW_Y + 0.06 + step * 0.12,
      -134.7,
      concreteStepMat
    );
  }
  addBox(group, 2.0, 0.36, 5.36, -17.95, SW_Y + 0.18, -134.7, concreteStepMat);
  // Recessed entrance glass double-door storefront (x = -17.15)
  addBox(group, 0.08, 3.38, 5.3, -17.15, SW_Y + 2.05, -134.7, glassCurtainMat);
  for (const mz of [-137.3, -136.0, -134.7, -133.4, -132.1]) {
    addBox(group, 0.1, 3.4, 0.08, -17.16, SW_Y + 2.05, mz, darkFasciaMat);
  }
  // Brushed chrome double-door push/pull handles
  for (const hz of [-134.86, -134.54]) {
    const handle = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.018, 0.018, 0.62, 12)), chromeMat);
    handle.position.set(-17.24, SW_Y + 1.48, hz);
    group.add(handle);
  }
  // Glowing red/yellow Richeese counter menu boards visible inside glass entrance
  const menuFace = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(4.2, 1.08)), interiorMenuMat);
  menuFace.position.set(-15.4, SW_Y + 2.58, -134.7);
  menuFace.rotation.y = -Math.PI / 2;
  group.add(menuFace);
  // Warm porch ceiling downlights + outdoor cafe table & stainless trash bin
  for (const lz of [-136.1, -134.7, -133.3]) {
    const dl = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.11, 0.11, 0.04, 16)), warmGlowMat);
    dl.position.set(-18.35, SW_Y + 3.84, lz);
    group.add(dl);
  }
  const binMesh = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.18, 0.16, 0.72, 18)), chromeMat);
  binMesh.position.set(-17.6, SW_Y + 0.72, -132.65);
  group.add(binMesh);
  addBox(group, 0.72, 0.05, 0.72, -18.35, SW_Y + 1.08, -136.45, tableWoodMat);
  addBox(group, 0.06, 0.7, 0.06, -18.35, SW_Y + 0.71, -136.45, darkFasciaMat);

  // 3C. Floor 2 Open Covered Balcony Terrace (local z = -137.4..-132.0, y = SW_Y + 4.18..7.95m)
  addBox(group, 2.3, 0.22, 5.36, -18.1, SW_Y + 4.12, -134.7, concreteStepMat);
  const l2Rail = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.032, 0.032, 5.36, 16)), darkFasciaMat);
  l2Rail.rotation.x = Math.PI / 2;
  l2Rail.position.set(-19.15, SW_Y + 5.25, -134.7);
  group.add(l2Rail);
  addBox(group, 0.04, 0.94, 5.28, -19.15, SW_Y + 4.72, -134.7, smokedGlassRailMat);
  for (const rz of [-137.2, -135.95, -134.7, -133.45, -132.2]) {
    addBox(group, 0.05, 1.06, 0.05, -19.15, SW_Y + 4.74, rz, darkFasciaMat);
  }
  // L2 balcony dining tables, chairs & warm recessed ceiling lights visible from street
  for (const tz of [-136.0, -133.4]) {
    addBox(group, 0.78, 0.05, 0.78, -18.15, SW_Y + 4.96, tz, tableWoodMat);
    addBox(group, 0.06, 0.72, 0.06, -18.15, SW_Y + 4.58, tz, darkFasciaMat);
    for (const side of [-1, 1] as const) {
      addBox(group, 0.36, 0.44, 0.36, -18.15, SW_Y + 4.45, tz + side * 0.56, darkFasciaMat);
    }
    const l2Lamp = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.12, 0.12, 0.04, 16)), warmGlowMat);
    l2Lamp.position.set(-18.15, SW_Y + 7.82, tz);
    group.add(l2Lamp);
  }
  // Upper grey ACP fascia header spanning over L2 balcony
  addBox(group, 2.65, 0.82, 5.42, -18.325, SW_Y + 8.05, -134.7, greyAcpMat, true);

  // 3D. Center Structural Grey ACP Pier separating Left & Right wings (local z = -132.0..-130.0, 2.0m wide)
  addBox(group, 2.65, 8.45, 2.0, -18.325, SW_Y + 4.225, -131.0, greyAcpMat, true);

  // =========================================================================
  // 4. RIGHT / SOUTH WOOD-SLAT WING: "Richeese Factory" + WIDE-OPEN RECESSED VERANDA (local z = -130.0..-123.6)
  // =========================================================================
  // 4A. Upper Warm Horizontal Wood-Slat Cladding Box (y = SW_Y + 4.08..8.02m, 6.4m wide)
  addBox(group, 4.25, 3.94, 6.4, -17.52, SW_Y + 6.05, -126.8, woodSlatMat, true);
  // Crisp matte-black horizontal cornice band below wood cladding (y = SW_Y + 3.80..4.08m)
  addBox(group, 4.35, 0.28, 6.5, -17.55, SW_Y + 3.94, -126.8, darkFasciaMat, true);
  // Warm soffit downlights tucked beneath black overhang
  for (const lz of [-129.0, -127.5, -126.0, -124.5]) {
    const dl = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.1, 0.1, 0.04, 16)), warmGlowMat);
    dl.position.set(-19.15, SW_Y + 3.78, lz);
    group.add(dl);
  }

  // Prominent Illuminated "Richeese Factory" Sign on West-facing wood cladding
  const wordmarkFace = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(5.8, 2.35)), wordmarkMat);
  wordmarkFace.position.set(-19.7, SW_Y + 6.18, -126.85);
  wordmarkFace.rotation.y = -Math.PI / 2;
  group.add(wordmarkFace);

  // 4B. Ground-Floor WIDE-OPEN Deep Recessed Veranda / Porch (NO bulky curved planter or slanted mullions!)
  // Warm interior dining hall visible behind recessed glass curtain wall at x = -16.8
  addBox(group, 3.2, 3.78, 6.1, -15.1, SW_Y + 1.89, -126.8, warmWallMat);
  addBox(group, 0.1, 1.5, 4.2, -13.6, SW_Y + 2.15, -126.8, redAccentMat);
  for (const tz of [-128.4, -126.8, -125.2]) {
    addBox(group, 0.85, 0.05, 0.85, -15.2, SW_Y + 0.78, tz, tableWoodMat);
    addBox(group, 0.06, 0.74, 0.06, -15.2, SW_Y + 0.38, tz, darkFasciaMat);
    const pendant = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.18, 0.22, 18)), darkFasciaMat);
    pendant.position.set(-15.2, SW_Y + 2.95, tz);
    const pGlow = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.08, 12, 10)), warmGlowMat);
    pGlow.position.set(-15.2, SW_Y + 2.82, tz);
    group.add(pendant, pGlow);
  }

  // Glossy dark-tinted glass dining-hall wall recessed cleanly at x = -16.8 (2.85m deep open shadowed veranda!)
  addBox(group, 0.08, 3.48, 6.0, -16.8, SW_Y + 2.02, -126.85, glassCurtainMat);
  for (const mz of [-129.8, -128.3, -126.85, -125.4, -123.9]) {
    addBox(group, 0.1, 3.5, 0.08, -16.82, SW_Y + 2.02, mz, darkFasciaMat);
  }
  addBox(group, 2.6, 3.48, 0.08, -15.5, SW_Y + 2.02, -123.85, glassCurtainMat);

  // 3 Slim matte-black square steel porch columns supporting the front overhang (airy & unobstructed!)
  for (const cz of [-128.4, -125.6, -123.85]) {
    addBox(group, 0.14, 3.82, 0.14, -19.25, SW_Y + 1.91, cz, darkFasciaMat, true);
  }

  // Low raised concrete waiting bench / porch step along the recessed veranda wall (customers sit here in Photos 1 & 3!)
  addBox(group, 0.85, 0.38, 5.9, -17.22, SW_Y + 0.19, -126.85, concreteStepMat, true);

  // =========================================================================
  // 4C. PHOTO-EXACT FORECOURT PROPS (Black directional parking standee + orange traffic cone)
  // =========================================================================
  // Sleek matte-black vertical directional parking standee near left forecourt edge (Photos 1 & 2)
  addBox(group, 0.12, 1.15, 0.42, -28.65, SW_Y + 0.575, -137.45, standeeBlackMat, true);
  addBox(group, 0.14, 0.24, 0.28, -28.65, SW_Y + 0.94, -137.45, redAccentMat);
  addBox(group, 0.14, 0.06, 0.24, -28.65, SW_Y + 0.32, -137.45, whiteReflectMat);

  // Bright orange safety cone with white reflective collar near center grey ACP pier (Photos 1 & 2)
  addBox(group, 0.34, 0.04, 0.34, -21.2, SW_Y + 0.02, -132.25, safetyOrangeMat);
  const coneBody = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.13, 0.68, 16)), safetyOrangeMat);
  coneBody.position.set(-21.2, SW_Y + 0.38, -132.25);
  const coneBand = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.06, 0.082, 0.12, 16)), whiteReflectMat);
  coneBand.position.set(-21.2, SW_Y + 0.46, -132.25);
  group.add(coneBody, coneBand);

  // =========================================================================
  // 5. REALISTIC GLB VEHICLE SLOTS ON SPACIOUS PAVING PARKING LOT (ZERO LOW-POLY BOX CARS!)
  // =========================================================================
  const carSlots: RicheeseCarSlot[] = [];
  const carSpecs: Array<{
    x: number;
    z: number;
    rotY: number;
    variant: OpenSourceCarVariant;
    bodyHex: number;
    targetLength: number;
  }> = [
    // Photos 1 & 2 lineup on left/North half with generous breathing room front & back!
    { x: -24.4, z: -139.2, rotY: Math.PI / 2 - 0.04, variant: 'MPV', bodyHex: 0xf1f5f9, targetLength: 4.35 },
    { x: -24.5, z: -136.4, rotY: Math.PI / 2 + 0.03, variant: 'HATCHBACK', bodyHex: 0xb91c1c, targetLength: 3.95 },
    { x: -24.3, z: -133.5, rotY: Math.PI / 2 - 0.05, variant: 'VAN', bodyHex: 0x26292e, targetLength: 4.4 },
  ];
  for (const cs of carSpecs) {
    const carRoot = new THREE.Group();
    carRoot.position.set(cs.x, SW_Y + 0.02, cs.z);
    carRoot.rotation.y = cs.rotY;
    const fallbackGroup = new THREE.Group();
    const fbMat = trackMat(new THREE.MeshStandardMaterial({ color: cs.bodyHex, roughness: 0.34, metalness: 0.35 }));
    addBox(fallbackGroup, 1.72, 0.62, cs.targetLength * 0.9, 0, 0.56, 0, fbMat);
    addBox(fallbackGroup, 1.5, 0.54, cs.targetLength * 0.5, 0, 1.12, -0.14, fbMat);
    carRoot.add(fallbackGroup);
    group.add(carRoot);
    carSlots.push({
      carRoot,
      fallbackGroup,
      variant: cs.variant,
      bodyHex: cs.bodyHex,
      targetLength: cs.targetLength,
    });
  }

  const bikeSlots: RicheeseBikeSlot[] = [];
  const bikeSpecs: Array<{
    x: number;
    z: number;
    rotY: number;
    variant: OpenSourceBikeVariant;
    bodyHex: number;
    leanZ: number;
  }> = [
    // Photos 1–3 scooters neatly grouped by center pier, veranda step, and open South driveway (central apron wide open!)
    { x: -21.85, z: -131.35, rotY: -Math.PI / 2 + 0.25, variant: 'MATIC', bodyHex: 0x18181b, leanZ: 0.08 },
    { x: -21.65, z: -129.35, rotY: -Math.PI / 2 + 0.12, variant: 'MAXI', bodyHex: 0x1e293b, leanZ: -0.07 },
    { x: -21.65, z: -128.35, rotY: -Math.PI / 2 - 0.08, variant: 'SCOOPY_RETRO', bodyHex: 0x991b1b, leanZ: 0.08 },
    { x: -19.8, z: -123.15, rotY: -Math.PI / 2 - 0.14, variant: 'MATIC', bodyHex: 0x111827, leanZ: -0.07 },
    { x: -18.5, z: -122.45, rotY: Math.PI / 2 + 0.12, variant: 'STREET', bodyHex: 0x1d4ed8, leanZ: 0.08 },
  ];
  for (const bs of bikeSpecs) {
    const bikeRoot = new THREE.Group();
    bikeRoot.position.set(bs.x, SW_Y + 0.02, bs.z);
    bikeRoot.rotation.y = bs.rotY;
    const fallbackGroup = new THREE.Group();
    const fbMat = trackMat(new THREE.MeshStandardMaterial({ color: bs.bodyHex, roughness: 0.42, metalness: 0.35 }));
    addBox(fallbackGroup, 0.42, 0.52, 1.45, 0, 0.54, 0, fbMat);
    bikeRoot.add(fallbackGroup);
    group.add(bikeRoot);
    bikeSlots.push({
      bikeRoot,
      fallbackGroup,
      variant: bs.variant,
      bodyHex: bs.bodyHex,
      leanZ: bs.leanZ,
    });
  }

  const dispose = () => {
    geometries.forEach((g) => g.dispose());
    materials.forEach((m) => m.dispose());
    textures.forEach((t) => t.dispose());
  };

  return { group, carSlots, bikeSlots, dispose };
}
