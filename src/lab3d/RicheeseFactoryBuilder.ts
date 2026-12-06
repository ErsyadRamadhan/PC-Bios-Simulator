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
  return configureTexture(canvas, 3, 8, true);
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
  const soilMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x3b2f24, roughness: 0.96 }));
  const leafDarkMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x1f4d27, roughness: 0.72, side: THREE.DoubleSide }));
  const leafMidMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x2f6e33, roughness: 0.68, side: THREE.DoubleSide }));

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
  // 1. DEEP INTERLOCKING PAVING-BLOCK PARKING LOT (x = -29.8..-22.0, z = -139.0..-121.5)
  // =========================================================================
  addBox(group, 7.8, 0.12, 17.5, -25.9, SW_Y - 0.06, -130.25, pavingMat);
  // Subtle perimeter garden/boundary wall on South & North edges
  addBox(group, 11.4, 2.35, 0.24, -18.2, SW_Y + 1.175, -121.65, concreteCurbMat, true);
  addBox(group, 11.4, 2.35, 0.24, -18.2, SW_Y + 1.175, -138.85, concreteCurbMat, true);

  // =========================================================================
  // 2. MAIN 2-STORY STRUCTURAL SHELL & ROOF PARAPET (x = -23.4..-12.6, z = -138.4..-122.4)
  // =========================================================================
  // Deep rear building body (x = -20.8..-12.6, h = 8.35m)
  addBox(group, 8.2, 8.35, 16.0, -16.7, SW_Y + 4.175, -130.4, darkInteriorMat, true);
  // Dark roof slab & parapet coping (y = 7.85..8.45m)
  addBox(group, 11.1, 0.62, 16.2, -18.0, SW_Y + 8.14, -130.4, darkFasciaMat, true);
  // L2 concrete floor slab spanning full building width
  addBox(group, 10.9, 0.34, 15.9, -18.0, SW_Y + 3.92, -130.4, darkFasciaMat);

  // =========================================================================
  // 3. LEFT / NORTH GREY ACP WING: CHEF MEDALLION, ENTRANCE & L2 BALCONY (z = -138.4..-129.4)
  // =========================================================================
  // 3A. Left Grey ACP Tower Pier (z = -138.4..-135.4, 3.0m wide, x = -23.45..-21.0)
  addBox(group, 2.5, 8.35, 3.05, -22.2, SW_Y + 4.175, -136.88, greyAcpMat, true);

  // Smooth 48-segment 3D Circular Gold-Rimmed Richeese Chef Mascot Medallion (y = SW_Y + 5.95m — Photos 2 & 3!)
  const chefGroup = new THREE.Group();
  chefGroup.position.set(-23.52, SW_Y + 5.95, -136.88);
  const chefDrum = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(1.18, 1.18, 0.16, 48)),
    goldBezelMat
  );
  chefDrum.rotation.z = Math.PI / 2;
  const chefBezel = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(1.18, 0.085, 16, 48)),
    goldBezelMat
  );
  chefBezel.rotation.y = Math.PI / 2;
  chefBezel.position.x = -0.05;
  const chefDisc = new THREE.Mesh(
    trackGeo(new THREE.CircleGeometry(1.12, 48)),
    chefMedallionMat
  );
  chefDisc.rotation.y = -Math.PI / 2;
  chefDisc.position.x = -0.095;
  chefGroup.add(chefDrum, chefBezel, chefDisc);
  group.add(chefGroup);

  // Ground-floor "ICE CREAM" showcase window + green/white checkered tile wainscot (Photo 2 & 3 left!)
  addBox(group, 0.14, 1.62, 1.66, -23.46, SW_Y + 2.15, -136.88, darkFasciaMat);
  const iceWinFace = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(1.52, 1.48)), iceCreamWinMat);
  iceWinFace.position.set(-23.54, SW_Y + 2.15, -136.88);
  iceWinFace.rotation.y = -Math.PI / 2;
  group.add(iceWinFace);
  const tileFace = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(2.75, 1.05)), greenTileMat);
  tileFace.position.set(-23.47, SW_Y + 0.56, -136.88);
  tileFace.rotation.y = -Math.PI / 2;
  group.add(tileFace);

  // 3B. Center-Left Recessed Entrance Porch + 3 Wide Concrete Steps (z = -135.35..-131.05)
  for (let step = 0; step < 3; step += 1) {
    addBox(
      group,
      0.38,
      0.12,
      4.32,
      -23.62 + step * 0.34,
      SW_Y + 0.06 + step * 0.12,
      -133.2,
      concreteStepMat
    );
  }
  addBox(group, 2.35, 0.36, 4.32, -21.75, SW_Y + 0.18, -133.2, concreteStepMat);
  // Recessed entrance glass double-door storefront (x = -21.05)
  addBox(group, 0.08, 3.28, 4.24, -21.05, SW_Y + 2.0, -133.2, glassCurtainMat);
  for (const mz of [-135.25, -134.15, -133.2, -132.25, -131.15]) {
    addBox(group, 0.1, 3.3, 0.08, -21.06, SW_Y + 2.0, mz, darkFasciaMat);
  }
  // Brushed chrome double-door push/pull handles
  for (const hz of [-133.36, -133.04]) {
    const handle = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.018, 0.018, 0.62, 12)), chromeMat);
    handle.position.set(-21.14, SW_Y + 1.48, hz);
    group.add(handle);
  }
  // Glowing red/yellow Richeese counter menu boards visible inside glass entrance!
  const menuFace = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(3.6, 1.05)), interiorMenuMat);
  menuFace.position.set(-19.2, SW_Y + 2.55, -133.2);
  menuFace.rotation.y = -Math.PI / 2;
  group.add(menuFace);
  // Warm porch ceiling downlights + outdoor cafe table & stainless trash bin
  for (const lz of [-134.3, -133.2, -132.1]) {
    const dl = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.11, 0.11, 0.04, 16)), warmGlowMat);
    dl.position.set(-22.15, SW_Y + 3.74, lz);
    group.add(dl);
  }
  const binMesh = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.18, 0.16, 0.72, 18)), chromeMat);
  binMesh.position.set(-21.45, SW_Y + 0.72, -131.65);
  group.add(binMesh);
  addBox(group, 0.72, 0.05, 0.72, -22.25, SW_Y + 1.08, -134.55, tableWoodMat);
  addBox(group, 0.06, 0.7, 0.06, -22.25, SW_Y + 0.71, -134.55, darkFasciaMat);

  // 3C. Floor 2 Open Covered Balcony Terrace (z = -135.35..-131.05, y = SW_Y + 4.1..7.8m — Photos 2 & 3!)
  addBox(group, 2.35, 0.22, 4.3, -21.85, SW_Y + 4.02, -133.2, concreteStepMat);
  // Smooth cylindrical steel top handrail + smoked glass railing infill
  const l2Rail = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.032, 0.032, 4.3, 16)), darkFasciaMat);
  l2Rail.rotation.x = Math.PI / 2;
  l2Rail.position.set(-22.92, SW_Y + 5.15, -133.2);
  group.add(l2Rail);
  addBox(group, 0.04, 0.94, 4.24, -22.92, SW_Y + 4.62, -133.2, smokedGlassRailMat);
  for (const rz of [-135.15, -133.85, -132.55, -131.25]) {
    addBox(group, 0.05, 1.06, 0.05, -22.92, SW_Y + 4.64, rz, darkFasciaMat);
  }
  // L2 balcony dining tables, chairs & warm recessed ceiling lights visible from street
  for (const tz of [-134.2, -132.2]) {
    addBox(group, 0.78, 0.05, 0.78, -21.95, SW_Y + 4.86, tz, tableWoodMat);
    addBox(group, 0.06, 0.72, 0.06, -21.95, SW_Y + 4.48, tz, darkFasciaMat);
    for (const side of [-1, 1] as const) {
      addBox(group, 0.36, 0.44, 0.36, -21.95, SW_Y + 4.35, tz + side * 0.56, darkFasciaMat);
    }
    const l2Lamp = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.12, 0.12, 0.04, 16)), warmGlowMat);
    l2Lamp.position.set(-21.95, SW_Y + 7.72, tz);
    group.add(l2Lamp);
  }
  // Upper dark fascia header spanning over L2 balcony
  addBox(group, 2.55, 0.85, 4.36, -22.15, SW_Y + 7.92, -133.2, greyAcpMat, true);

  // 3D. Center Structural Grey ACP Pier separating Left & Right wings (z = -131.05..-129.35, h = 8.35m)
  addBox(group, 2.55, 8.35, 1.72, -22.2, SW_Y + 4.175, -130.2, greyAcpMat, true);

  // =========================================================================
  // 4. RIGHT / SOUTH WOOD-SLAT WING: "Richeese Factory" + CURVED PLANTER & SLANTED MULLIONS (z = -129.35..-122.4)
  // =========================================================================
  // 4A. Upper Warm Horizontal Wood-Slat Cladding Box wrapping South-West corner (y = SW_Y + 4.02..7.86m)
  addBox(group, 4.6, 3.84, 6.95, -21.15, SW_Y + 5.94, -125.88, woodSlatMat, true);
  // Crisp matte-black horizontal cornice band below wood cladding (y = SW_Y + 3.74..4.04m)
  addBox(group, 4.75, 0.3, 7.1, -21.18, SW_Y + 3.88, -125.88, darkFasciaMat, true);
  // Warm soffit downlights tucked beneath black overhang
  for (const lz of [-128.4, -126.7, -125.0, -123.3]) {
    const dl = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.1, 0.1, 0.04, 16)), warmGlowMat);
    dl.position.set(-23.02, SW_Y + 3.71, lz);
    group.add(dl);
  }

  // Prominent Illuminated "Richeese Factory" Sign on West-facing wood cladding (facing Harald Barbershop!)
  const wordmarkFace = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(5.65, 2.2)), wordmarkMat);
  wordmarkFace.position.set(-23.48, SW_Y + 6.08, -126.05);
  wordmarkFace.rotation.y = -Math.PI / 2;
  group.add(wordmarkFace);

  // 4B. Ground-Floor Signature Curved Dining Hall with Slanted Black Steel Mullions (Photo 1!)
  // Warm interior dining hall visible behind glossy glass
  addBox(group, 3.6, 3.72, 6.4, -20.6, SW_Y + 1.86, -125.88, warmWallMat);
  addBox(group, 0.1, 1.5, 4.2, -18.9, SW_Y + 2.15, -125.88, redAccentMat);
  for (const tz of [-127.8, -126.0, -124.2]) {
    addBox(group, 0.85, 0.05, 0.85, -21.35, SW_Y + 0.78, tz, tableWoodMat);
    addBox(group, 0.06, 0.74, 0.06, -21.35, SW_Y + 0.38, tz, darkFasciaMat);
    const pendant = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.18, 0.22, 18)), darkFasciaMat);
    pendant.position.set(-21.35, SW_Y + 2.95, tz);
    const pGlow = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.08, 12, 10)), warmGlowMat);
    pGlow.position.set(-21.35, SW_Y + 2.82, tz);
    group.add(pendant, pGlow);
  }

  // Glossy dark-tinted glass curtain wall recessed cleanly behind slanted mullions
  addBox(group, 0.08, 3.45, 5.85, -22.58, SW_Y + 1.98, -125.85, glassCurtainMat);
  addBox(group, 2.4, 3.45, 0.08, -21.38, SW_Y + 1.98, -122.92, glassCurtainMat);

  // 4 Signature Slanted / Tilted Black Steel Structural Mullions ("mullion miring" — Photo 1!)
  const slantSpecs: Array<[number, number, number]> = [
    [-22.96, -128.45, -0.09],
    [-23.1, -126.95, 0.08],
    [-23.1, -125.15, -0.08],
    [-22.92, -123.45, 0.09],
  ];
  for (const [mx, mz, tiltX] of slantSpecs) {
    const mullion = addBox(group, 0.14, 3.76, 0.16, mx, SW_Y + 1.9, mz, darkFasciaMat, true);
    mullion.rotation.x = tiltX;
  }

  // Smooth 36-segment Curved Grey Concrete Planter Curb wrapping front dining alcove (Photo 1!)
  const planterCurvePts = [
    new THREE.Vector3(-22.85, SW_Y, -129.15),
    new THREE.Vector3(-23.22, SW_Y, -127.6),
    new THREE.Vector3(-23.36, SW_Y, -125.85),
    new THREE.Vector3(-23.22, SW_Y, -124.1),
    new THREE.Vector3(-22.72, SW_Y, -122.72),
    new THREE.Vector3(-21.4, SW_Y, -122.58),
  ];
  const planterCurve = new THREE.CatmullRomCurve3(planterCurvePts);
  const curbSegs = 28;
  const curbSamples = planterCurve.getSpacedPoints(curbSegs);
  for (let i = 0; i < curbSegs; i += 1) {
    const p0 = curbSamples[i];
    const p1 = curbSamples[i + 1];
    const dx = p1.x - p0.x;
    const dz = p1.z - p0.z;
    const len = Math.hypot(dx, dz) + 0.03;
    const midX = (p0.x + p1.x) * 0.5;
    const midZ = (p0.z + p1.z) * 0.5;
    const seg = addBox(group, 0.34, 0.42, len, midX, SW_Y + 0.21, midZ, concreteCurbMat, true);
    seg.rotation.y = Math.atan2(dx, dz);
  }
  // Soil bed inside curved planter + sleek multi-blade ornamental tropical spear-leaves (NO low-poly blobs!)
  addBox(group, 0.68, 0.34, 6.2, -22.85, SW_Y + 0.19, -125.88, soilMat);
  const bladeGeo = trackGeo(new THREE.ConeGeometry(0.045, 0.68, 5));
  for (let b = 0; b < 34; b += 1) {
    const t = b / 33;
    const pt = planterCurve.getPoint(t);
    const tuftCenterX = pt.x + 0.22;
    const tuftCenterZ = pt.z;
    for (let k = 0; k < 4; k += 1) {
      const ang = (k / 4) * Math.PI * 2 + b * 0.7;
      const blade = new THREE.Mesh(bladeGeo, (b + k) % 2 === 0 ? leafDarkMat : leafMidMat);
      blade.position.set(
        tuftCenterX + Math.cos(ang) * 0.07,
        SW_Y + 0.56 + ((b + k) % 3) * 0.06,
        tuftCenterZ + Math.sin(ang) * 0.07
      );
      blade.rotation.z = Math.cos(ang) * 0.26;
      blade.rotation.x = Math.sin(ang) * 0.26;
      blade.scale.set(0.9, 0.8 + ((b * 7 + k) % 5) * 0.1, 0.45);
      group.add(blade);
    }
  }

  // 4C. South Corner Grey ACP Pier & Side L2 Balcony (Photo 1 far-right!)
  addBox(group, 1.35, 8.35, 1.25, -18.5, SW_Y + 4.175, -122.4, greyAcpMat, true);
  addBox(group, 1.25, 8.35, 1.1, -14.2, SW_Y + 4.175, -122.4, greyAcpMat, true);
  addBox(group, 3.1, 0.06, 0.06, -16.35, SW_Y + 5.15, -122.45, darkFasciaMat);
  addBox(group, 3.05, 0.9, 0.04, -16.35, SW_Y + 4.65, -122.45, smokedGlassRailMat);

  // =========================================================================
  // 5. REALISTIC GLB VEHICLE SLOTS ON PAVING PARKING LOT (ZERO LOW-POLY BOX CARS!)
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
    // Photo 3 exact lineup: White MPV + Red compact hatchback + Dark charcoal minivan parked nose-in!
    { x: -26.75, z: -136.75, rotY: Math.PI / 2 - 0.04, variant: 'MPV', bodyHex: 0xf1f5f9, targetLength: 4.35 },
    { x: -26.85, z: -134.1, rotY: Math.PI / 2 + 0.03, variant: 'HATCHBACK', bodyHex: 0xb91c1c, targetLength: 3.95 },
    { x: -26.7, z: -131.35, rotY: Math.PI / 2 - 0.05, variant: 'VAN', bodyHex: 0x26292e, targetLength: 4.4 },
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
    // Photo 1 exact scooters parked neatly along the curved planter & South corner
    { x: -24.75, z: -128.45, rotY: -Math.PI / 2 + 0.32, variant: 'MATIC', bodyHex: 0x18181b, leanZ: 0.08 },
    { x: -24.85, z: -123.45, rotY: -Math.PI / 2 - 0.15, variant: 'MAXI', bodyHex: 0x1e293b, leanZ: -0.07 },
    { x: -24.25, z: -122.85, rotY: -Math.PI / 2 - 0.08, variant: 'SCOOPY_RETRO', bodyHex: 0x991b1b, leanZ: 0.08 },
    { x: -22.25, z: -122.15, rotY: Math.PI / 2 + 0.12, variant: 'STREET', bodyHex: 0x1d4ed8, leanZ: -0.08 },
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
