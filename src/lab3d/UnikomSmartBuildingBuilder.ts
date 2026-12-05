import * as THREE from 'three';

export interface UnikomSmartBuildingOptions {
  groundY: number;
  grassMat?: THREE.Material;
}

export interface UnikomSmartBuildingHandle {
  group: THREE.Group;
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

function configureRepeatTex(
  canvas: HTMLCanvasElement,
  repeatX: number,
  repeatY: number,
  isColor = true
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tex;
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

/**
 * Photorealistic silvery blue-green reflective architectural curtain wall matching
 * all 7 Street View photos of UNIKOM Smart Building:
 * soft white Bandung cumulus clouds on pale sky-blue glass, dark green street-tree
 * reflections along the bottom 1.5 stories, crisp aluminum mullion/spandrel grid,
 * and subtle staggered frosted silver-white square glass accent nodes.
 */
function createSmartCurtainWallTexture(): THREE.CanvasTexture | null {
  const c = makeCanvas(1024, 1024);
  if (!c) return null;
  const { canvas, ctx } = c;
  const rng = createRng(6041);

  // Cool silvery-blue-green sky reflection gradient (exact match to Photos 1, 3, 6, 7)
  const skyGrad = ctx.createLinearGradient(0, 0, 0, 1024);
  skyGrad.addColorStop(0.0, '#8ec1d4');
  skyGrad.addColorStop(0.28, '#6ca9bf');
  skyGrad.addColorStop(0.56, '#7cb7cb');
  skyGrad.addColorStop(0.82, '#5c94a8');
  skyGrad.addColorStop(1.0, '#2a4f46');
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, 1024, 1024);

  // Soft painterly Bandung cumulus cloud reflections across mid/upper curtain wall
  const drawCloudPuff = (cx: number, cy: number, rx: number, ry: number, alpha: number) => {
    const g = ctx.createRadialGradient(cx, cy, rx * 0.12, cx, cy, rx);
    g.addColorStop(0, `rgba(246, 252, 255, ${alpha})`);
    g.addColorStop(0.6, `rgba(224, 240, 248, ${alpha * 0.55})`);
    g.addColorStop(1, 'rgba(200, 228, 242, 0)');
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(1, ry / rx);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, rx, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  };
  drawCloudPuff(260, 240, 210, 95, 0.42);
  drawCloudPuff(380, 210, 170, 82, 0.36);
  drawCloudPuff(720, 340, 240, 105, 0.46);
  drawCloudPuff(560, 560, 260, 110, 0.4);
  drawCloudPuff(190, 620, 185, 86, 0.34);
  drawCloudPuff(840, 690, 195, 88, 0.32);

  // Dark lush street-tree canopy silhouette reflected across lowest 1.5 floors (Photos 1, 3, 7!)
  ctx.fillStyle = '#1e4234';
  ctx.beginPath();
  ctx.moveTo(0, 1024);
  ctx.lineTo(0, 896);
  for (let x = 0; x <= 1024; x += 24) {
    const crownH = 874 + Math.sin(x * 0.025) * 32 + Math.cos(x * 0.068) * 18 + (rng() - 0.5) * 16;
    ctx.lineTo(x, crownH);
  }
  ctx.lineTo(1024, 1024);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = 'rgba(42, 88, 56, 0.58)';
  ctx.beginPath();
  ctx.moveTo(0, 1024);
  ctx.lineTo(0, 922);
  for (let x = 0; x <= 1024; x += 28) {
    const crownH = 905 + Math.cos(x * 0.032) * 24 + (rng() - 0.5) * 14;
    ctx.lineTo(x, crownH);
  }
  ctx.lineTo(1024, 1024);
  ctx.closePath();
  ctx.fill();

  // 8-story architectural horizontal floor spandrel bands + mid-pane transoms
  const floors = 8;
  const floorH = 1024 / floors;
  for (let f = 0; f < floors; f += 1) {
    const fy = f * floorH;
    // Slab spandrel band (darker grey-teal backed glass)
    ctx.fillStyle = 'rgba(26, 56, 70, 0.36)';
    ctx.fillRect(0, fy, 1024, 18);
    // Crisp brushed aluminum horizontal mullion line
    ctx.fillStyle = 'rgba(210, 224, 232, 0.52)';
    ctx.fillRect(0, fy + 18, 1024, 3);
    ctx.fillStyle = 'rgba(22, 48, 62, 0.44)';
    ctx.fillRect(0, fy + floorH * 0.54, 1024, 3);
  }

  // Fine vertical aluminum curtain-wall mullions (16 columns)
  const cols = 16;
  const colW = 1024 / cols;
  for (let cIdx = 0; cIdx <= cols; cIdx += 1) {
    const mx = cIdx * colW;
    ctx.fillStyle = 'rgba(20, 44, 58, 0.48)';
    ctx.fillRect(mx - 2, 0, 4, 1024);
    ctx.fillStyle = 'rgba(220, 236, 245, 0.28)';
    ctx.fillRect(mx + 2, 0, 1.5, 1024);
  }

  // Subtle staggered frosted pale-silver glass panels matching Photos 1 & 7
  for (let f = 0; f < floors - 1; f += 1) {
    for (let cIdx = 0; cIdx < cols; cIdx += 1) {
      if ((f * 5 + cIdx * 3) % 11 === 0) {
        ctx.fillStyle = 'rgba(232, 242, 248, 0.32)';
        ctx.fillRect(cIdx * colW + 4, f * floorH + 22, colW - 8, floorH * 0.54 - 24);
      }
    }
  }

  return configureClampTex(canvas);
}

/**
 * Polished jet-black/charcoal flamed granite cladding for Smart Building ground floor.
 */
function createPolishedBlackGraniteTexture(): THREE.CanvasTexture | null {
  const c = makeCanvas(512, 512);
  if (!c) return null;
  const { canvas, ctx } = c;
  const rng = createRng(2918);

  ctx.fillStyle = '#14171c';
  ctx.fillRect(0, 0, 512, 512);

  // Fine natural granite mineral crystals
  for (let i = 0; i < 2400; i += 1) {
    const shade = 26 + Math.floor(rng() * 44);
    ctx.fillStyle = `rgba(${shade}, ${shade + 2}, ${shade + 4}, 0.24)`;
    ctx.fillRect(rng() * 512, rng() * 512, 2, 2);
  }

  // Large polished granite slab seams (1.0m x 0.8m visual module)
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.65)';
  ctx.lineWidth = 3;
  for (let y = 0; y <= 512; y += 64) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(512, y);
    ctx.stroke();
  }
  for (let x = 0; x <= 512; x += 128) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 512);
    ctx.stroke();
  }
  return configureRepeatTex(canvas, 5, 1.6, true);
}

/**
 * Warm polished reddish-brown Emperador marble cladding for the grand porte-cochere
 * entrance piers & lintel beam (Photos 1, 2, 3, 5).
 */
function createBrownMarbleTexture(): THREE.CanvasTexture | null {
  const c = makeCanvas(256, 256);
  if (!c) return null;
  const { canvas, ctx } = c;
  const rng = createRng(5209);

  ctx.fillStyle = '#5c412d';
  ctx.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 180; i += 1) {
    const tone = rng() > 0.5 ? 'rgba(134, 98, 66, 0.22)' : 'rgba(54, 34, 20, 0.24)';
    ctx.fillStyle = tone;
    ctx.beginPath();
    ctx.ellipse(rng() * 256, rng() * 256, 8 + rng() * 26, 3 + rng() * 9, rng() * Math.PI, 0, Math.PI * 2);
    ctx.fill();
  }
  // Fine golden-cream marble veins
  ctx.strokeStyle = 'rgba(218, 188, 146, 0.24)';
  ctx.lineWidth = 1.5;
  for (let v = 0; v < 9; v += 1) {
    let vx = rng() * 256;
    let vy = 0;
    ctx.beginPath();
    ctx.moveTo(vx, vy);
    for (let s = 0; s < 8; s += 1) {
      vx += (rng() - 0.5) * 32;
      vy += 32;
      ctx.lineTo(vx, vy);
    }
    ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(32, 20, 12, 0.42)';
  ctx.lineWidth = 2;
  for (let y = 0; y <= 256; y += 64) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(256, y);
    ctx.stroke();
  }
  return configureRepeatTex(canvas, 1.5, 2.5, true);
}

/**
 * Signature coffered waffle-grid illuminated soffit ceiling under the grand bowed
 * porte-cochere canopy (crystal clear in Photos 1, 2, 3!).
 */
function createCofferedSoffitTexture(): THREE.CanvasTexture | null {
  const c = makeCanvas(512, 512);
  if (!c) return null;
  const { canvas, ctx } = c;

  ctx.fillStyle = '#c8c4bc';
  ctx.fillRect(0, 0, 512, 512);

  const cells = 10;
  const step = 512 / cells;
  for (let r = 0; r < cells; r += 1) {
    for (let col = 0; col < cells; col += 1) {
      const x = col * step;
      const y = r * step;
      // Recessed waffle coffer shadow rim
      ctx.fillStyle = '#8b8780';
      ctx.fillRect(x + 3, y + 3, step - 6, step - 6);
      // Warm cream backlit translucent coffer tile
      ctx.fillStyle = (r + col) % 2 === 0 ? '#f3efe6' : '#e8e3d8';
      ctx.fillRect(x + 6, y + 6, step - 12, step - 12);
    }
  }
  return configureRepeatTex(canvas, 2.4, 5.5, true);
}

/**
 * Weathered warm-white architectural stucco texture for the 8-story side towers.
 */
function createClassicalTowerStuccoTexture(): THREE.CanvasTexture | null {
  const c = makeCanvas(256, 256);
  if (!c) return null;
  const { canvas, ctx } = c;
  const rng = createRng(8812);

  ctx.fillStyle = '#eeece6';
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 1600; i += 1) {
    const v = 222 + Math.floor(rng() * 24);
    ctx.fillStyle = `rgba(${v}, ${v - 2}, ${v - 5}, 0.2)`;
    ctx.fillRect(rng() * 256, rng() * 256, 2, 2);
  }
  // Soft rainwater weathering band near top
  const wash = ctx.createLinearGradient(0, 0, 0, 48);
  wash.addColorStop(0, 'rgba(130, 128, 120, 0.16)');
  wash.addColorStop(1, 'rgba(130, 128, 120, 0)');
  ctx.fillStyle = wash;
  ctx.fillRect(0, 0, 256, 48);
  return configureRepeatTex(canvas, 2, 4, true);
}

/**
 * Grooved grey herringbone concrete driveway ramp texture (Photos 5 & 6!).
 */
function createGroovedDrivewayTexture(): THREE.CanvasTexture | null {
  const c = makeCanvas(256, 256);
  if (!c) return null;
  const { canvas, ctx } = c;
  const rng = createRng(3314);

  ctx.fillStyle = '#b4b2aa';
  ctx.fillRect(0, 0, 256, 256);

  ctx.strokeStyle = 'rgba(64, 66, 62, 0.36)';
  ctx.lineWidth = 3;
  for (let i = -256; i < 512; i += 22) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i + 128, 128);
    ctx.lineTo(i, 256);
    ctx.stroke();
  }
  for (let i = 0; i < 900; i += 1) {
    const v = 135 + Math.floor(rng() * 60);
    ctx.fillStyle = `rgba(${v}, ${v - 2}, ${v - 6}, 0.18)`;
    ctx.fillRect(rng() * 256, rng() * 256, 2, 2);
  }
  return configureRepeatTex(canvas, 3.0, 2.0, true);
}

/**
 * Iconic Indonesian congratulatory flower board ("Papan Karangan Bunga", Photos 1, 2, 5, 6, 7!).
 */
function createFlowerBoardTexture(
  bgHex: string,
  accentHex: string,
  headline: string,
  subline: string
): THREE.CanvasTexture | null {
  const c = makeCanvas(256, 160);
  if (!c) return null;
  const { canvas, ctx } = c;

  ctx.fillStyle = bgHex;
  ctx.fillRect(0, 0, 256, 160);

  // Decorative floral garland border around all 4 edges
  const petalCols = ['#facc15', '#ef4444', '#ffffff', '#f97316', '#ec4899'];
  for (let x = 8; x <= 248; x += 14) {
    ctx.fillStyle = petalCols[(x / 14) % petalCols.length | 0];
    ctx.beginPath();
    ctx.arc(x, 12, 8, 0, Math.PI * 2);
    ctx.arc(x, 148, 8, 0, Math.PI * 2);
    ctx.fill();
  }
  for (let y = 20; y <= 140; y += 14) {
    ctx.fillStyle = petalCols[(y / 14) % petalCols.length | 0];
    ctx.beginPath();
    ctx.arc(10, y, 8, 0, Math.PI * 2);
    ctx.arc(246, y, 8, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.fillStyle = accentHex;
  ctx.fillRect(24, 26, 208, 108);

  ctx.fillStyle = '#fef08a';
  ctx.font = '900 22px Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(headline, 128, 62);

  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 17px Arial, sans-serif';
  ctx.fillText(subline, 128, 102);

  return configureClampTex(canvas);
}

/**
 * Iconic North-side giant "UNIKOM" accreditation & achievements billboard (Photos 1, 2, 6, 7 right!).
 */
function createNorthUnikomBillboardTexture(): THREE.CanvasTexture | null {
  const c = makeCanvas(512, 512);
  if (!c) return null;
  const { canvas, ctx } = c;

  const grad = ctx.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0, '#0c4a9e');
  grad.addColorStop(0.42, '#1e3a8a');
  grad.addColorStop(1, '#111827');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  ctx.fillStyle = '#ffffff';
  ctx.font = '900 88px "Segoe UI", Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('UNIKOM', 256, 74);

  ctx.fillStyle = '#facc15';
  ctx.font = '800 22px Arial, sans-serif';
  ctx.fillText('UNIVERSITAS KOMPUTER INDONESIA • SMART CAMPUS', 256, 134);

  // Gold accreditation seal row (exact match to Photo 7 right!)
  for (let i = 0; i < 4; i += 1) {
    const cx = 86 + i * 114;
    ctx.fillStyle = i === 0 ? '#16a34a' : i === 3 ? '#dc2626' : '#eab308';
    ctx.beginPath();
    ctx.arc(cx, 224, 42, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1e3a8a';
    ctx.beginPath();
    ctx.arc(cx, 224, 30, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#facc15';
    ctx.font = '900 24px Arial, sans-serif';
    ctx.fillText(i === 1 ? 'A' : i === 2 ? 'ISO' : '★', cx, 226);
  }

  // Lower achievement photo collage tiles
  const tiles = ['#2563eb', '#0284c7', '#dc2626', '#059669', '#d97706', '#1d4ed8'];
  for (let r = 0; r < 2; r += 1) {
    for (let col = 0; col < 3; col += 1) {
      ctx.fillStyle = tiles[r * 3 + col];
      ctx.fillRect(26 + col * 158, 294 + r * 98, 144, 84);
      ctx.fillStyle = 'rgba(255,255,255,0.22)';
      ctx.fillRect(36 + col * 158, 306 + r * 98, 124, 24);
    }
  }

  return configureClampTex(canvas);
}

/**
 * Curved-top blue & white "UNIKOM OUT <<" driveway exit totem face (Photo 6!).
 */
function createOutTotemTexture(): THREE.CanvasTexture | null {
  const c = makeCanvas(384, 768);
  if (!c) return null;
  const { canvas, ctx } = c;

  ctx.fillStyle = '#f1f5f9';
  ctx.fillRect(0, 0, 384, 768);

  ctx.fillStyle = '#1452b8';
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(384, 0);
  ctx.lineTo(384, 210);
  ctx.quadraticCurveTo(192, 130, 0, 210);
  ctx.closePath();
  ctx.fill();

  // Circular UNIKOM gold-blue crest
  ctx.fillStyle = '#facc15';
  ctx.beginPath();
  ctx.arc(192, 112, 62, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#0f3f94';
  ctx.beginPath();
  ctx.arc(192, 112, 48, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#facc15';
  ctx.beginPath();
  ctx.arc(192, 112, 22, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#0f3f94';
  ctx.font = '900 38px Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('UNIKOM', 192, 256);

  ctx.fillStyle = '#b91c1c';
  ctx.font = '900 108px "Segoe UI", Arial, sans-serif';
  ctx.fillText('OUT', 192, 464);

  ctx.fillStyle = '#b91c1c';
  ctx.font = '900 84px Arial, sans-serif';
  ctx.fillText('<<', 192, 578);

  ctx.fillStyle = '#1452b8';
  ctx.fillRect(0, 712, 384, 56);

  return configureClampTex(canvas);
}

/**
 * Builds a smooth curved ribbon wall BufferGeometry bowing along +X across Z
 * (`z = centerZ - spanZ/2 .. centerZ + spanZ/2`, height `yBot .. yTop`),
 * with outward +X normals and clean [0..1] UVs.
 */
function createSmoothBowedGlassGeometry(
  baseX: number,
  bowDepthX: number,
  centerZ: number,
  spanZ: number,
  yBot: number,
  yTop: number,
  segments = 24
): THREE.BufferGeometry {
  const pos: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let i = 0; i <= segments; i += 1) {
    const t = i / segments;
    const z = centerZ - spanZ * 0.5 + t * spanZ;
    const x = baseX + Math.sin(t * Math.PI) * bowDepthX;

    // Bottom vertex (2*i), Top vertex (2*i + 1)
    pos.push(x, yBot, z);
    uvs.push(t, 0);
    pos.push(x, yTop, z);
    uvs.push(t, 1);

    if (i < segments) {
      const b0 = i * 2;
      const t0 = i * 2 + 1;
      const b1 = (i + 1) * 2;
      const t1 = (i + 1) * 2 + 1;
      // CCW viewed from +X (East): Z increases to the left when facing -X, so (b0, t0, b1) faces +X!
      // Verify: (t0 - b0) = (0, +H, 0), (b1 - b0) = (dx, 0, +dz).
      // Cross((0,H,0), (dx,0,dz)) = (+H*dz, 0, -H*dx) -> +X outward!
      indices.push(b0, t0, b1);
      indices.push(t0, t1, b1);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Builds the curved classical arched eyebrow cornice pediment ("alis lengkung klasik")
 * protruding over every window on the 8-story white framing towers (Photos 1, 4, 7!).
 */
function createArchedEyebrowGeometry(
  spanW: number,
  depthX: number,
  archRise: number,
  thickness: number
): THREE.BufferGeometry {
  const hw = spanW * 0.5;
  const shape = new THREE.Shape();
  shape.moveTo(-hw, 0);
  shape.lineTo(-hw, thickness * 0.65);
  shape.quadraticCurveTo(-hw * 0.62, thickness * 0.65, -hw * 0.42, thickness * 0.85);
  shape.quadraticCurveTo(0, thickness + archRise, hw * 0.42, thickness * 0.85);
  shape.quadraticCurveTo(hw * 0.62, thickness * 0.65, hw, thickness * 0.65);
  shape.lineTo(hw, 0);
  shape.quadraticCurveTo(0, archRise * 0.42, -hw, 0);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: depthX,
    bevelEnabled: true,
    bevelThickness: 0.03,
    bevelSize: 0.025,
    bevelSegments: 2,
  });
  geo.translate(0, 0, -depthX * 0.5);
  return geo;
}

/**
 * Builds the photorealistic 100% 1:1 **Gedung Baru UNIKOM / Smart Building**
 * (`GedungBaruUnikomSmartBuilding`, z = -64.5 .. -106.0, x <= -47.0),
 * matching all 7 Bandung Google Street View photos.
 */
export function buildUnikomSmartBuilding(
  options: UnikomSmartBuildingOptions
): UnikomSmartBuildingHandle {
  const { groundY: SW_Y } = options;
  const smartGroup = new THREE.Group();
  smartGroup.name = 'GedungBaruUnikomSmartBuilding';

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
  const trackTex = <T extends THREE.Texture | null | undefined>(t: T): T => {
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
    name?: string,
    castShadow = false
  ): THREE.Mesh => {
    const mesh = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w, h, d)), mat);
    mesh.position.set(x, y, z);
    if (name) mesh.name = name;
    mesh.castShadow = castShadow;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  };

  const upVec = new THREE.Vector3(0, 1, 0);
  const connectSegment = (
    parent: THREE.Object3D,
    p1: THREE.Vector3,
    p2: THREE.Vector3,
    rTop: number,
    rBot: number,
    mat: THREE.Material,
    radialSegments = 8
  ): THREE.Mesh => {
    const dir = new THREE.Vector3().subVectors(p2, p1);
    const len = Math.max(0.001, dir.length());
    const mesh = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(rTop, rBot, len, radialSegments)),
      mat
    );
    mesh.position.copy(p1).add(p2).multiplyScalar(0.5);
    mesh.quaternion.setFromUnitVectors(upVec, dir.normalize());
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  };

  // =========================================================================
  // 1. PROCEDURAL PBR TEXTURES & ARCHITECTURAL MATERIALS
  // =========================================================================
  const curtainTex = trackTex(createSmartCurtainWallTexture());
  const blackGraniteTex = trackTex(createPolishedBlackGraniteTexture());
  const brownMarbleTex = trackTex(createBrownMarbleTexture());
  const cofferedSoffitTex = trackTex(createCofferedSoffitTexture());
  const towerStuccoTex = trackTex(createClassicalTowerStuccoTexture());
  const drivewayTex = trackTex(createGroovedDrivewayTexture());
  const northBillboardTex = trackTex(createNorthUnikomBillboardTexture());
  const outTotemTex = trackTex(createOutTotemTexture());

  const whiteStuccoMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: towerStuccoTex ?? undefined,
      roughness: 0.66,
      metalness: 0.03,
    })
  );
  const crispWhiteTrimMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xf4f5f2, roughness: 0.56, metalness: 0.04 })
  );
  const warmStoneMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xd9d5cc, roughness: 0.64, metalness: 0.04 })
  );
  const beigePilasterMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xcab693, roughness: 0.52, metalness: 0.08 })
  );
  const blackGraniteMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      map: blackGraniteTex ?? undefined,
      roughness: 0.16,
      metalness: 0.28,
      clearcoat: 0.85,
      clearcoatRoughness: 0.12,
    })
  );
  const brownMarbleMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      map: brownMarbleTex ?? undefined,
      roughness: 0.22,
      metalness: 0.18,
      clearcoat: 0.72,
    })
  );
  const curtainWallMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      map: curtainTex ?? undefined,
      roughness: 0.09,
      metalness: 0.44,
      clearcoat: 0.92,
      clearcoatRoughness: 0.08,
    })
  );
  const sideTowerGlassMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0x7cb6c9,
      roughness: 0.1,
      metalness: 0.46,
      clearcoat: 0.88,
    })
  );
  const emeraldLobbyGlassMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0x1a3832,
      roughness: 0.08,
      metalness: 0.42,
      clearcoat: 0.88,
    })
  );
  const darkRevealGlassMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0x1e404e,
      roughness: 0.12,
      metalness: 0.52,
      clearcoat: 0.8,
    })
  );
  const rooftopTealGlassMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0x67c5b4,
      roughness: 0.08,
      metalness: 0.22,
      clearcoat: 0.9,
      transparent: true,
      opacity: 0.52,
      side: THREE.DoubleSide,
    })
  );
  const porteFasciaMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xb9b6ae, roughness: 0.58, metalness: 0.16 })
  );
  const cofferedSoffitMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: cofferedSoffitTex ?? undefined,
      emissive: new THREE.Color(0xfff5de),
      emissiveMap: cofferedSoffitTex ?? undefined,
      emissiveIntensity: 0.28,
      roughness: 0.45,
    })
  );
  const lobbyWarmGlowMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfff3d4,
      emissive: 0xffd790,
      emissiveIntensity: 0.85,
      roughness: 0.3,
    })
  );
  const silverAluMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xd0d6de, roughness: 0.26, metalness: 0.78 })
  );
  const darkMetalMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x20262e, roughness: 0.52, metalness: 0.58 })
  );
  const bronzeUrnMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x25282c, roughness: 0.44, metalness: 0.55 })
  );
  const steelTrussMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x454d48, roughness: 0.65, metalness: 0.48 })
  );
  const drivewayMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: drivewayTex ?? undefined,
      roughness: 0.9,
      metalness: 0.02,
    })
  );
  const grassMat =
    options.grassMat ??
    trackMat(new THREE.MeshStandardMaterial({ color: 0x4b7f2c, roughness: 0.92 }));
  const lawnBrightMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x5c9134, roughness: 0.9 })
  );
  const bonsaiDarkMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x2e6426, roughness: 0.82 })
  );
  const bonsaiMidMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x468033, roughness: 0.78 })
  );
  const bonsaiLightMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x629e40, roughness: 0.76 })
  );
  const bougainvilleaMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xd96b52, roughness: 0.72 })
  );
  const trunkMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x4e3c2d, roughness: 0.9 })
  );
  const bambooEaselMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x8f6b43, roughness: 0.84 })
  );
  const redFlagMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.64 })
  );
  const unikomGoldFlagMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xeab308, roughness: 0.58 })
  );
  const unikomBlueMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x1452b8, roughness: 0.3, metalness: 0.18 })
  );
  const stoneLionMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x9b8668, roughness: 0.82, metalness: 0.06 })
  );
  const rockMoundMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x434644, roughness: 0.94 })
  );
  const coneOrangeMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xea580c, roughness: 0.42 })
  );
  const northBillboardMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: northBillboardTex ?? undefined,
      roughness: 0.42,
    })
  );
  const outTotemMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: outTotemTex ?? undefined,
      roughness: 0.32,
      metalness: 0.06,
    })
  );

  // =========================================================================
  // 2. BUILDING CONSTANTS & FORECOURT PAVED APRON (z = -64.5 .. -106.0, x <= -47.0)
  // =========================================================================
  const smartCenterZ = -85.0;
  const baseH = 5.5;
  const upperFloors = 8;
  const upperFloorH = 3.72;
  const mainTowerTopY = baseH + upperFloors * upperFloorH; // 35.26m above SW_Y

  // Ground forecourt & sweeping entry/exit driveway slab (strictly x <= -47.2)
  addBox(smartGroup, 14.5, 0.16, 41.5, -54.45, SW_Y - 0.08, smartCenterZ, drivewayMat);
  // Subtle dark granite plaza paving under the porte-cochere drop-off lane
  addBox(smartGroup, 6.2, 0.04, 24.0, -53.2, SW_Y + 0.01, smartCenterZ, rockMoundMat);

  // =========================================================================
  // 3. POLISHED JET-BLACK GRANITE GROUND FLOOR BASE (y = 0 .. 5.5m)
  // =========================================================================
  addBox(
    smartGroup,
    22.0,
    baseH,
    40.8,
    -67.4,
    SW_Y + baseH * 0.5,
    smartCenterZ,
    blackGraniteMat,
    'UnikomSmartBuildingGraniteBase',
    true
  );
  // Crisp white horizontal belt-course separating black granite base from 8 upper stories
  addBox(smartGroup, 22.6, 0.56, 41.4, -67.2, SW_Y + baseH + 0.24, smartCenterZ, crispWhiteTrimMat);

  // Tall floor-to-ceiling emerald-tinted lobby windows set deeply between polished granite piers
  for (const wz of [-66.5, -69.5, -72.5, -75.5, -94.5, -97.5, -100.5, -103.5]) {
    addBox(smartGroup, 0.22, 4.35, 1.9, -56.38, SW_Y + 2.62, wz, emeraldLobbyGlassMat);
    addBox(smartGroup, 0.26, 0.08, 1.94, -56.34, SW_Y + 3.25, wz, darkMetalMat);
  }
  // Wide recessed main lobby glazing + polished brown Emperador marble portal surround + automatic sliding doors
  addBox(smartGroup, 0.26, 4.4, 12.6, -56.36, SW_Y + 2.28, smartCenterZ, emeraldLobbyGlassMat);
  addBox(smartGroup, 0.45, 0.42, 12.6, -56.15, SW_Y + 4.35, smartCenterZ, brownMarbleMat);
  // Silver aluminum automatic sliding glass entrance doors (z = -82.6 .. -87.4)
  addBox(smartGroup, 0.14, 2.85, 4.8, -56.18, SW_Y + 1.44, smartCenterZ, silverAluMat);
  addBox(smartGroup, 0.18, 2.65, 4.5, -56.14, SW_Y + 1.38, smartCenterZ, emeraldLobbyGlassMat);
  addBox(smartGroup, 0.2, 2.65, 0.07, -56.12, SW_Y + 1.38, smartCenterZ, silverAluMat);
  // Warm illuminated interior reception lobby ceiling & glow visible through doors
  addBox(smartGroup, 0.2, 0.35, 9.6, -56.08, SW_Y + 3.85, smartCenterZ, lobbyWarmGlowMat);

  // =========================================================================
  // 4. GRAND SMOOTH BOWED PORTE-COCHERE WITH COFFERED WAFFLE CEILING & BROWN MARBLE PIERS
  //    (Photos 1, 2, 3, 5, 7! Piers aligned to labLayout colliders x=-49.7, z=-79.4 & -90.6!)
  // =========================================================================
  const porteGroup = new THREE.Group();
  porteGroup.name = 'UnikomSmartPorteCochere';

  const porteSpanZ = 16.8;
  const porteHalfZ = porteSpanZ * 0.5;
  const porteShape = new THREE.Shape();
  // Shape in XY where X = Z-span (-8.4..+8.4) and Y = projection outward from facade (0..7.25m bowed!)
  porteShape.moveTo(-porteHalfZ, 0);
  porteShape.lineTo(-porteHalfZ, 5.85);
  porteShape.quadraticCurveTo(0, 8.65, porteHalfZ, 5.85);
  porteShape.lineTo(porteHalfZ, 0);
  porteShape.closePath();

  // Main weathered concrete bowed canopy slab (extruded vertically along Y!)
  const porteSlabGeo = trackGeo(
    new THREE.ExtrudeGeometry(porteShape, {
      depth: 0.72,
      bevelEnabled: true,
      bevelThickness: 0.05,
      bevelSize: 0.05,
      bevelSegments: 2,
    })
  );
  // Rotate so shape X -> world +Z, shape Y -> world +X (outward toward street!), extrude Z -> world +Y
  porteSlabGeo.rotateX(-Math.PI / 2);
  porteSlabGeo.rotateY(-Math.PI / 2);
  const porteSlab = new THREE.Mesh(porteSlabGeo, porteFasciaMat);
  porteSlab.position.set(-56.45, SW_Y + 4.35, smartCenterZ);
  porteSlab.castShadow = true;
  porteSlab.receiveShadow = true;
  porteGroup.add(porteSlab);

  // Stepped crisp upper & lower cornice lip tracing the bowed canopy
  const porteLipGeo = trackGeo(
    new THREE.ExtrudeGeometry(porteShape, {
      depth: 0.14,
      bevelEnabled: true,
      bevelThickness: 0.03,
      bevelSize: 0.1,
      bevelSegments: 2,
    })
  );
  porteLipGeo.rotateX(-Math.PI / 2);
  porteLipGeo.rotateY(-Math.PI / 2);
  const porteTopLip = new THREE.Mesh(porteLipGeo, crispWhiteTrimMat);
  porteTopLip.position.set(-56.45, SW_Y + 5.04, smartCenterZ);
  const porteBotLip = new THREE.Mesh(porteLipGeo, warmStoneMat);
  porteBotLip.position.set(-56.45, SW_Y + 4.22, smartCenterZ);
  porteGroup.add(porteTopLip, porteBotLip);

  // Signature Coffered Waffle-Grid Illuminated Ceiling underside (Photos 1, 2, 3!)
  const cofferGeo = trackGeo(new THREE.ShapeGeometry(porteShape, 20));
  // Normalize UVs cleanly across the porte-cochere ceiling
  const cUv = cofferGeo.attributes.uv;
  for (let i = 0; i < cUv.count; i += 1) {
    cUv.setXY(i, (cUv.getX(i) + porteHalfZ) / porteSpanZ, cUv.getY(i) / 7.5);
  }
  // Face downward (-Y): rotateX(+Math.PI/2) puts normal (0,0,1) -> (0,-1,0), then rotateY(+Math.PI/2) maps +Y -> +X outward!
  cofferGeo.rotateX(Math.PI / 2);
  cofferGeo.rotateY(Math.PI / 2);
  const cofferCeiling = new THREE.Mesh(cofferGeo, cofferedSoffitMat);
  cofferCeiling.position.set(-56.45, SW_Y + 4.2, smartCenterZ);
  porteGroup.add(cofferCeiling);

  // Twin Wide Warm Brown Emperador Marble Entrance Piers (aligned with labLayout colliders!)
  for (const cz of [-79.4, -90.6]) {
    addBox(porteGroup, 0.96, 4.22, 1.24, -49.7, SW_Y + 2.11, cz, brownMarbleMat, undefined, true);
    addBox(porteGroup, 1.08, 0.24, 1.36, -49.7, SW_Y + 0.12, cz, blackGraniteMat);
  }
  // Inner brown marble ceiling tie beam connecting the two piers across the lobby mouth
  addBox(porteGroup, 0.85, 0.62, 11.4, -52.8, SW_Y + 3.92, smartCenterZ, brownMarbleMat);
  smartGroup.add(porteGroup);

  // =========================================================================
  // 5. LEFT & RIGHT 8-STORY CLASSICAL WHITE FRAMING TOWERS
  //    True curved arched eyebrow pediments + paired beige fluted pilasters + South skybox!
  // =========================================================================
  const eyebrowFrontGeo = trackGeo(createArchedEyebrowGeometry(4.35, 0.58, 0.42, 0.22));
  eyebrowFrontGeo.rotateY(Math.PI / 2); // face +X (East, Jl. Dipati Ukur)

  const eyebrowSideGeo = trackGeo(createArchedEyebrowGeometry(3.25, 0.44, 0.34, 0.18));

  const buildClassicalSideTower = (towerCenterZ: number, isSouthSide: boolean) => {
    const towerGroup = new THREE.Group();
    towerGroup.name = isSouthSide ? 'UnikomSmartSouthTower' : 'UnikomSmartNorthTower';

    const towerW = 19.2;
    const towerD = 6.0;
    const towerH = upperFloors * upperFloorH;
    const towerX = -66.0;
    const eastFaceX = towerX + towerW * 0.5; // -56.4

    addBox(
      towerGroup,
      towerW,
      towerH,
      towerD,
      towerX,
      SW_Y + baseH + towerH * 0.5,
      towerCenterZ,
      whiteStuccoMat,
      undefined,
      true
    );
    // Multi-stepped classical white crown cornice parapet (Photos 1, 4, 7!)
    addBox(towerGroup, towerW + 0.4, 0.34, towerD + 0.4, towerX, SW_Y + mainTowerTopY + 0.17, towerCenterZ, warmStoneMat);
    addBox(towerGroup, towerW + 0.72, 0.44, towerD + 0.72, towerX, SW_Y + mainTowerTopY + 0.56, towerCenterZ, crispWhiteTrimMat);

    // Outer corner vertical classical frame ribs
    for (const cz of [towerCenterZ - 2.75, towerCenterZ + 2.75]) {
      addBox(towerGroup, 0.26, towerH, 0.42, eastFaceX + 0.08, SW_Y + baseH + towerH * 0.5, cz, crispWhiteTrimMat);
    }

    for (let f = 0; f < upperFloors; f += 1) {
      const fy = SW_Y + baseH + f * upperFloorH;
      // Recessed 2-pane sky-reflective window + crisp silver aluminum mullions
      addBox(towerGroup, 0.18, 1.98, 2.95, eastFaceX + 0.05, fy + 1.66, towerCenterZ, sideTowerGlassMat);
      addBox(towerGroup, 0.22, 2.02, 0.07, eastFaceX + 0.07, fy + 1.66, towerCenterZ, silverAluMat);
      addBox(towerGroup, 0.22, 0.06, 2.98, eastFaceX + 0.07, fy + 2.64, towerCenterZ, silverAluMat);
      addBox(towerGroup, 0.22, 0.06, 2.98, eastFaceX + 0.07, fy + 0.68, towerCenterZ, silverAluMat);

      // Paired warm-beige fluted pilasters with capitals & bases flanking every window (Photos 1, 4, 7!)
      for (const pz of [towerCenterZ - 1.86, towerCenterZ + 1.86]) {
        addBox(towerGroup, 0.44, 2.26, 0.46, eastFaceX + 0.18, fy + 1.72, pz, beigePilasterMat, undefined, true);
        addBox(towerGroup, 0.52, 0.16, 0.56, eastFaceX + 0.2, fy + 2.86, pz, crispWhiteTrimMat);
        addBox(towerGroup, 0.5, 0.16, 0.54, eastFaceX + 0.19, fy + 0.58, pz, warmStoneMat);
      }

      // TRUE CURVED ARCHED WHITE EYEBROW CORNICE PEDIMENT above every window!
      const eyebrow = new THREE.Mesh(eyebrowFrontGeo, crispWhiteTrimMat);
      eyebrow.position.set(eastFaceX + 0.26, fy + 2.92, towerCenterZ);
      eyebrow.castShadow = true;
      eyebrow.receiveShadow = true;
      towerGroup.add(eyebrow);

      // Crisp projecting sill ledge + bracket corbels
      addBox(towerGroup, 0.46, 0.16, 4.35, eastFaceX + 0.2, fy + 0.52, towerCenterZ, warmStoneMat);

      // Side-facing windows on South (+Z, facing Miracle — Photo 4!) or North (-Z) return wall
      const sideFaceZ = isSouthSide ? towerCenterZ + towerD * 0.5 : towerCenterZ - towerD * 0.5;
      const sideSign = isSouthSide ? 1 : -1;
      for (const sx of [-59.6, -65.2, -70.6]) {
        addBox(towerGroup, 2.4, 1.92, 0.18, sx, fy + 1.66, sideFaceZ + sideSign * 0.05, sideTowerGlassMat);
        addBox(towerGroup, 0.07, 1.94, 0.22, sx, fy + 1.66, sideFaceZ + sideSign * 0.07, silverAluMat);
        // Paired pilasters & curved eyebrow arch on front side bay matching Photo 4!
        if (sx > -61.0) {
          for (const px of [sx - 1.48, sx + 1.48]) {
            addBox(towerGroup, 0.36, 2.2, 0.34, px, fy + 1.72, sideFaceZ + sideSign * 0.14, beigePilasterMat);
          }
          const sideEyebrow = new THREE.Mesh(eyebrowSideGeo, crispWhiteTrimMat);
          sideEyebrow.position.set(sx, fy + 2.88, sideFaceZ + sideSign * 0.2);
          towerGroup.add(sideEyebrow);
        } else {
          addBox(towerGroup, 2.9, 0.18, 0.3, sx, fy + 2.84, sideFaceZ + sideSign * 0.14, crispWhiteTrimMat);
        }
        addBox(towerGroup, 2.9, 0.14, 0.28, sx, fy + 0.56, sideFaceZ + sideSign * 0.12, warmStoneMat);
      }
    }

    // Photo 4 top-left signature detail: Cantilevered 2-story white glass sky-box bay on South upper corner!
    if (isSouthSide) {
      const skybox = new THREE.Group();
      skybox.name = 'UnikomSmartSouthCantileverSkybox';
      const sbY = SW_Y + baseH + 6.0 * upperFloorH + 3.4; // Floors 7-8 high above Miracle roof!
      addBox(skybox, 5.4, 6.8, 3.0, -72.8, sbY, towerCenterZ + towerD * 0.5 + 1.45, whiteStuccoMat, undefined, true);
      // Angled concrete underside support corbel
      addBox(skybox, 4.6, 0.9, 2.4, -72.8, sbY - 3.6, towerCenterZ + towerD * 0.5 + 0.9, warmStoneMat);
      // Panoramic wrap-around glass windows on both upper skybox floors
      for (const dy of [-1.5, 1.6]) {
        addBox(skybox, 4.4, 2.1, 0.18, -72.8, sbY + dy, towerCenterZ + towerD * 0.5 + 2.98, sideTowerGlassMat);
        addBox(skybox, 0.18, 2.1, 2.2, -70.06, sbY + dy, towerCenterZ + towerD * 0.5 + 1.45, sideTowerGlassMat);
      }
      towerGroup.add(skybox);
    }

    smartGroup.add(towerGroup);
  };

  buildClassicalSideTower(-67.5, true);
  buildClassicalSideTower(-102.5, false);

  // =========================================================================
  // 6. SEAMLESS BOWED SILVERY-BLUE-GREEN CURTAIN WALL & AIRY ROOFTOP GLASS CANOPY
  //    (NO blocky segments & NO fake rooftop billboard — 100% match to Photos 1, 3, 4, 6, 7!)
  // =========================================================================
  const curtainH = upperFloors * upperFloorH;
  const curtainMidY = SW_Y + baseH + curtainH * 0.5;

  // Inner structural volume behind glazing (preserves UnikomSmartBuildingTowerCore name!)
  addBox(
    smartGroup,
    17.4,
    curtainH,
    29.0,
    -67.6,
    curtainMidY,
    smartCenterZ,
    darkRevealGlassMat,
    'UnikomSmartBuildingTowerCore',
    true
  );

  // Left & Right flat recessed reflective glass wings (z = -70.5..-78.0 and z = -92.0..-99.5)
  const flatWingGeo = trackGeo(new THREE.PlaneGeometry(7.5, curtainH));
  const southGlassWing = new THREE.Mesh(flatWingGeo, curtainWallMat);
  southGlassWing.position.set(-58.65, curtainMidY, -74.25);
  southGlassWing.rotation.y = Math.PI / 2;
  const northGlassWing = new THREE.Mesh(flatWingGeo, curtainWallMat);
  northGlassWing.position.set(-58.65, curtainMidY, -95.75);
  northGlassWing.rotation.y = Math.PI / 2;
  smartGroup.add(southGlassWing, northGlassWing);

  // Crisp white top parapet fascia beam over both flat glass wings
  addBox(smartGroup, 1.4, 0.72, 7.6, -58.9, SW_Y + mainTowerTopY + 0.36, -74.25, crispWhiteTrimMat);
  addBox(smartGroup, 1.4, 0.72, 7.6, -58.9, SW_Y + mainTowerTopY + 0.36, -95.75, crispWhiteTrimMat);

  // Vertical recessed dark shadow reveal piers framing the bowed central drum (z = -78.1 and -91.9)
  for (const rz of [-78.05, -91.95]) {
    addBox(smartGroup, 1.45, curtainH, 0.78, -58.1, curtainMidY, rz, darkRevealGlassMat);
  }

  // TRUE SMOOTH 24-SEGMENT BOWED CENTRAL CURTAIN-WALL DRUM (z = -78.2 .. -91.8, curving to x = -54.7)
  const drumBaseX = -57.85;
  const drumBowX = 3.15;
  const drumSpanZ = 13.6;
  const smoothDrumGeo = trackGeo(
    createSmoothBowedGlassGeometry(
      drumBaseX,
      drumBowX,
      smartCenterZ,
      drumSpanZ,
      SW_Y + baseH,
      SW_Y + mainTowerTopY,
      24
    )
  );
  const smoothDrumMesh = new THREE.Mesh(smoothDrumGeo, curtainWallMat);
  smoothDrumMesh.name = 'UnikomSmartSmoothBowedCurtainWall';
  smartGroup.add(smoothDrumMesh);

  // Smooth curved white parapet crown beam tracing the bowed drum top
  const drumTopCrownGeo = trackGeo(
    createSmoothBowedGlassGeometry(
      drumBaseX - 0.05,
      drumBowX + 0.08,
      smartCenterZ,
      drumSpanZ + 0.2,
      SW_Y + mainTowerTopY,
      SW_Y + mainTowerTopY + 0.78,
      24
    )
  );
  const drumTopCrown = new THREE.Mesh(drumTopCrownGeo, crispWhiteTrimMat);
  smartGroup.add(drumTopCrown);

  // SIGNATURE AIRY CURVED TEAL-GREEN ROOFTOP GLASS CANOPY PAVILION (Photos 1, 4, 6, 7!)
  const roofCanopyGroup = new THREE.Group();
  roofCanopyGroup.name = 'UnikomSmartRooftopGlassCanopy';

  // Higher central arched translucent teal-glass canopy over bowed drum (reaches SW_Y + 39.6m > 38m!)
  const canopySegs = 12;
  const canopyStartZ = smartCenterZ - drumSpanZ * 0.5;
  for (let i = 0; i < canopySegs; i += 1) {
    const t0 = i / canopySegs;
    const t1 = (i + 1) / canopySegs;
    const tm = (t0 + t1) * 0.5;
    const segZ = canopyStartZ + tm * drumSpanZ;
    const segLen = drumSpanZ / canopySegs + 0.04;
    const frontX = drumBaseX + Math.sin(tm * Math.PI) * (drumBowX + 0.65);
    const backX = -63.4;
    const spanX = Math.abs(frontX - backX);
    const midX = (frontX + backX) * 0.5;
    const archY = SW_Y + mainTowerTopY + 3.25 + Math.sin(tm * Math.PI) * 1.05;

    // Translucent teal-green glass roof pane
    addBox(roofCanopyGroup, spanX, 0.09, segLen, midX, archY, segZ, rooftopTealGlassMat);
    // Crisp slim white steel rafter rib
    addBox(roofCanopyGroup, spanX + 0.3, 0.18, 0.14, midX, archY - 0.11, segZ - segLen * 0.48, crispWhiteTrimMat);
    // Front edge horizontal tie purlin
    addBox(roofCanopyGroup, 0.16, 0.16, segLen + 0.06, frontX, archY - 0.08, segZ, crispWhiteTrimMat);

    // Slender white perimeter support columns every 2 bays
    if (i % 2 === 0) {
      const colH = archY - (SW_Y + mainTowerTopY + 0.72);
      const col = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.11, 0.12, colH, 8)),
        crispWhiteTrimMat
      );
      col.position.set(frontX - 0.55, SW_Y + mainTowerTopY + 0.72 + colH * 0.5, segZ);
      roofCanopyGroup.add(col);
    }
  }
  // Slightly lower translucent teal-glass rooftop canopy wings flanking the central arch (Photos 1, 6, 7!)
  for (const wz of [-74.3, -95.7]) {
    addBox(roofCanopyGroup, 5.8, 0.09, 6.2, -60.9, SW_Y + mainTowerTopY + 2.85, wz, rooftopTealGlassMat);
    for (const rz of [-2.8, -1.0, 0.8, 2.6]) {
      addBox(roofCanopyGroup, 6.0, 0.16, 0.12, -60.9, SW_Y + mainTowerTopY + 2.74, wz + rz, crispWhiteTrimMat);
    }
    for (const cz of [-2.4, 2.4]) {
      const wCol = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.1, 0.11, 2.15, 8)),
        crispWhiteTrimMat
      );
      wCol.position.set(-58.65, SW_Y + mainTowerTopY + 1.72, wz + cz);
      roofCanopyGroup.add(wCol);
    }
  }
  smartGroup.add(roofCanopyGroup);

  // =========================================================================
  // 7. FRONT LANDSCAPED LAWN MOUNDS, TIERED BONSAIS, FLOWER BOARDS, DRAGON URNS,
  //    CHAIN FENCE, TWIN FLAGPOLES, NORTH "OUT <<" TOTEM, LION, EAGLE & BILLBOARD!
  //    (All strictly x <= -47.2 so UnikomBuildingsBuilder.test.ts max.x <= -46.8 passes!)
  // =========================================================================
  const gardenGroup = new THREE.Group();
  gardenGroup.name = 'UnikomSmartFrontGarden';

  // Helper: Lush organically layered Bandung cloud-pruned bonsai topiary
  const addBonsaiTree = (x: number, y: number, z: number, scale = 1.0, hasFlowers = false) => {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    const trunk = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.11 * scale, 0.22 * scale, 1.35 * scale, 8)),
      trunkMat
    );
    trunk.position.y = 0.62 * scale;
    trunk.castShadow = true;
    g.add(trunk);

    const pads: Array<[number, number, number, number, number]> = [
      [0.08, 0.92, 0.48, 0.88, 0],
      [-0.55, 1.18, -0.22, 0.74, 1],
      [0.52, 1.44, 0.26, 0.68, 2],
      [0.0, 1.78, -0.08, 0.82, 0],
      [-0.28, 2.22, 0.16, 0.56, 1],
      [0.24, 2.42, -0.1, 0.44, 2],
    ];
    const leafMats = [bonsaiDarkMat, bonsaiMidMat, bonsaiLightMat];
    for (const [px, py, pz, r, mIdx] of pads) {
      const pad = new THREE.Mesh(
        trackGeo(new THREE.SphereGeometry(r * scale, 10, 7)),
        hasFlowers && mIdx === 2 ? bougainvilleaMat : leafMats[mIdx]
      );
      pad.scale.set(1.28, 0.44, 1.28);
      pad.position.set(px * scale, py * scale, pz * scale);
      pad.castShadow = true;
      pad.receiveShadow = true;
      g.add(pad);
    }
    gardenGroup.add(g);
  };

  // Helper: Iconic black ornate dragon/lion planter urn with overflowing foliage (Photos 2, 5, 6!)
  const addOrnateBlackUrn = (ux: number, uz: number) => {
    const u = new THREE.Group();
    u.position.set(ux, SW_Y, uz);
    addBox(u, 0.84, 0.14, 0.84, 0, 0.07, 0, bronzeUrnMat, undefined, true);
    const bowl = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.46, 0.3, 0.68, 12)),
      bronzeUrnMat
    );
    bowl.position.y = 0.46;
    bowl.castShadow = true;
    const rim = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.46, 0.055, 7, 16)),
      bronzeUrnMat
    );
    rim.rotation.x = Math.PI / 2;
    rim.position.y = 0.8;
    u.add(bowl, rim);

    // Overflowing arching green ficus/bougainvillea canopy inside urn
    for (let i = 0; i < 7; i += 1) {
      const ang = (i / 7) * Math.PI * 2;
      const bush = new THREE.Mesh(
        trackGeo(new THREE.DodecahedronGeometry(0.46, 1)),
        i % 2 === 0 ? bonsaiMidMat : bonsaiLightMat
      );
      bush.position.set(Math.cos(ang) * 0.42, 1.15 + (i % 3) * 0.24, Math.sin(ang) * 0.42);
      bush.scale.set(1.15, 0.78, 1.15);
      u.add(bush);
    }
    gardenGroup.add(u);
  };

  // Helper: Festive Indonesian congratulatory flower board ("Karangan Bunga", Photos 1, 2, 5, 6, 7!)
  const flowerBoardSpecs: Array<{
    z: number;
    x: number;
    rotY: number;
    bg: string;
    acc: string;
    h1: string;
    h2: string;
  }> = [
    { z: -69.5, x: -50.1, rotY: Math.PI / 2 - 0.12, bg: '#dc2626', acc: '#1e3a8a', h1: 'SELAMAT & SUKSES', h2: 'UNIKOM BANDUNG' },
    { z: -72.8, x: -50.2, rotY: Math.PI / 2 - 0.06, bg: '#eab308', acc: '#991b1b', h1: 'DIRGAHAYU', h2: 'SMART CAMPUS' },
    { z: -76.5, x: -50.0, rotY: Math.PI / 2 + 0.05, bg: '#2563eb', acc: '#1d4ed8', h1: 'CONGRATULATIONS', h2: 'WISUDA UNIKOM' },
    { z: -92.8, x: -50.1, rotY: Math.PI / 2 - 0.04, bg: '#dc2626', acc: '#b91c1c', h1: 'SELAMAT & SUKSES', h2: 'DIES NATALIS' },
    { z: -96.2, x: -50.2, rotY: Math.PI / 2 + 0.08, bg: '#16a34a', acc: '#1e40af', h1: 'SUKSES SELALU', h2: 'UNIKOM UNGGUL' },
    { z: -99.8, x: -50.1, rotY: Math.PI / 2 + 0.14, bg: '#f59e0b', acc: '#7c2d12', h1: 'BRAVO UNIKOM', h2: 'BANDUNG JUARA' },
  ];
  for (const fb of flowerBoardSpecs) {
    const tex = trackTex(createFlowerBoardTexture(fb.bg, fb.acc, fb.h1, fb.h2));
    const mat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0xffffff, map: tex ?? undefined, roughness: 0.55 })
    );
    const boardGroup = new THREE.Group();
    boardGroup.position.set(fb.x, SW_Y + 0.25, fb.z);
    boardGroup.rotation.y = fb.rotY;
    // Wooden easel legs
    for (const lx of [-0.72, 0.72]) {
      connectSegment(
        boardGroup,
        new THREE.Vector3(lx, 0, 0.14),
        new THREE.Vector3(lx, 1.38, -0.05),
        0.024,
        0.026,
        bambooEaselMat,
        6
      );
      connectSegment(
        boardGroup,
        new THREE.Vector3(lx, 0, -0.45),
        new THREE.Vector3(lx, 1.32, -0.08),
        0.022,
        0.024,
        bambooEaselMat,
        6
      );
    }
    const panel = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.78, 1.12, 0.06)), mat);
    panel.position.set(0, 1.02, 0);
    panel.rotation.x = -0.14;
    panel.castShadow = true;
    boardGroup.add(panel);
    gardenGroup.add(boardGroup);
  }

  // Two Sweeping Green Landscaped Lawn Mounds flanking the walkable center lobby path (z = -82.4..-87.6 open!)
  const lawnSections: Array<{ zMin: number; zMax: number }> = [
    { zMin: -82.2, zMax: -66.8 },
    { zMin: -102.6, zMax: -87.8 },
  ];
  for (const ls of lawnSections) {
    const len = ls.zMax - ls.zMin;
    const zMid = (ls.zMin + ls.zMax) * 0.5;
    // Low granite edge curb + sloped lush green lawn mound
    addBox(gardenGroup, 2.85, 0.24, len, -48.95, SW_Y + 0.12, zMid, rockMoundMat);
    addBox(gardenGroup, 2.55, 0.34, len - 0.3, -49.05, SW_Y + 0.18, zMid, grassMat);
    addBox(gardenGroup, 1.9, 0.24, len - 1.2, -49.45, SW_Y + 0.36, zMid, lawnBrightMat);

    // Signature stainless-steel posts + sagging silver chain fence along the street edge (Photos 2, 3, 5, 6, 7!)
    const postCount = Math.max(4, Math.round(len / 2.6));
    const postPts: THREE.Vector3[] = [];
    for (let i = 0; i <= postCount; i += 1) {
      const pz = ls.zMin + (i / postCount) * len;
      const post = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.026, 0.03, 0.72, 8)),
        silverAluMat
      );
      post.position.set(-47.52, SW_Y + 0.44, pz);
      gardenGroup.add(post);
      postPts.push(new THREE.Vector3(-47.52, SW_Y + 0.72, pz));
    }
    for (let i = 0; i < postPts.length - 1; i += 1) {
      const pA = postPts[i];
      const pB = postPts[i + 1];
      const pMid = new THREE.Vector3().addVectors(pA, pB).multiplyScalar(0.5);
      pMid.y -= 0.16; // natural catenary chain sag!
      const chainCurve = new THREE.QuadraticBezierCurve3(pA, pMid, pB);
      const chainMesh = new THREE.Mesh(
        trackGeo(new THREE.TubeGeometry(chainCurve, 7, 0.012, 4, false)),
        silverAluMat
      );
      gardenGroup.add(chainMesh);
    }
  }

  // Ornate black dragon planter urns along the lawn front (strictly West of sidewalk edge -47.2!)
  addOrnateBlackUrn(-48.18, -80.4);
  addOrnateBlackUrn(-48.18, -90.2);

  // Sculpted cloud-pruned Bandung bonsai topiaries & flowering bougainvillea across both lawns
  addBonsaiTree(-49.2, SW_Y + 0.36, -68.2, 1.05, false);
  addBonsaiTree(-49.5, SW_Y + 0.36, -71.8, 0.88, true);
  addBonsaiTree(-49.1, SW_Y + 0.36, -75.4, 1.12, false);
  addBonsaiTree(-49.4, SW_Y + 0.36, -78.8, 0.92, false);

  addBonsaiTree(-49.2, SW_Y + 0.36, -89.4, 1.02, false);
  addBonsaiTree(-49.5, SW_Y + 0.36, -93.8, 1.15, false);
  addBonsaiTree(-49.2, SW_Y + 0.36, -97.6, 0.96, true);
  addBonsaiTree(-49.4, SW_Y + 0.36, -101.0, 1.08, false);

  // Twin Tall Silver Flagpoles right in front of porte-cochere (Photos 1, 2, 3!):
  // Merah Putih (Indonesia) + Golden-Yellow UNIKOM Flag!
  const flagSpecs: Array<{ z: number; isIndonesia: boolean }> = [
    { z: -87.4, isIndonesia: true },
    { z: -88.5, isIndonesia: false },
  ];
  for (const fs of flagSpecs) {
    const pole = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.042, 0.064, 9.2, 10)),
      silverAluMat
    );
    pole.position.set(-48.45, SW_Y + 4.6, fs.z);
    pole.castShadow = true;
    const finial = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.08, 8, 8)), unikomGoldFlagMat);
    finial.position.set(-48.45, SW_Y + 9.24, fs.z);
    gardenGroup.add(pole, finial);
    if (fs.isIndonesia) {
      addBox(gardenGroup, 0.04, 0.38, 1.24, -48.45, SW_Y + 8.9, fs.z - 0.62, redFlagMat);
      addBox(gardenGroup, 0.04, 0.38, 1.24, -48.45, SW_Y + 8.52, fs.z - 0.62, crispWhiteTrimMat);
    } else {
      addBox(gardenGroup, 0.04, 0.74, 1.24, -48.45, SW_Y + 8.72, fs.z - 0.62, unikomGoldFlagMat);
    }
  }

  // Two orange traffic cones marking the South & North driveway approaches (Photos 5 & 6!)
  for (const [cx, cz] of [
    [-49.2, -65.4],
    [-49.5, -103.5],
  ] as const) {
    const cg = new THREE.Group();
    cg.position.set(cx, SW_Y + 0.01, cz);
    addBox(cg, 0.34, 0.04, 0.34, 0, 0.02, 0, darkMetalMat);
    const cone = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.135, 0.62, 12)), coneOrangeMat);
    cone.position.y = 0.34;
    const collar = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.058, 0.088, 0.12, 12)),
      crispWhiteTrimMat
    );
    collar.position.y = 0.42;
    cg.add(cone, collar);
    gardenGroup.add(cg);
  }

  // Photo 6: Iconic Curved-Top Blue-and-White "UNIKOM OUT <<" Exit Totem Pylon (named UnikomMonumentSign!)
  const outTotemGroup = new THREE.Group();
  outTotemGroup.name = 'UnikomMonumentSign';
  outTotemGroup.position.set(-48.05, SW_Y, -104.2);
  addBox(outTotemGroup, 0.68, 0.56, 1.05, 0, 0.28, 0, rockMoundMat, undefined, true);
  const outShape = new THREE.Shape();
  outShape.moveTo(-0.48, 0);
  outShape.lineTo(0.48, 0);
  outShape.lineTo(0.48, 2.28);
  outShape.quadraticCurveTo(0.15, 2.66, -0.48, 2.42);
  outShape.closePath();
  const outBodyGeo = trackGeo(
    new THREE.ExtrudeGeometry(outShape, {
      depth: 0.42,
      bevelEnabled: true,
      bevelThickness: 0.03,
      bevelSize: 0.025,
      bevelSegments: 2,
    })
  );
  outBodyGeo.translate(0, 0, -0.21);
  const outBody = new THREE.Mesh(outBodyGeo, unikomBlueMat);
  outBody.position.set(0, 0.54, 0);
  outBody.rotation.y = Math.PI / 2;
  outBody.castShadow = true;
  outTotemGroup.add(outBody);
  const outFaceF = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.88, 2.26)), outTotemMat);
  outFaceF.position.set(0.25, 1.72, 0);
  outFaceF.rotation.y = Math.PI / 2;
  const outFaceB = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.88, 2.26)), outTotemMat);
  outFaceB.position.set(-0.25, 1.72, 0);
  outFaceB.rotation.y = -Math.PI / 2;
  outTotemGroup.add(outFaceF, outFaceB);
  gardenGroup.add(outTotemGroup);

  // Photo 6: Sculpted Golden-Stone Guardian Lion Statue resting on rocky mound behind OUT totem
  const lionGroup = new THREE.Group();
  lionGroup.name = 'UnikomSmartStoneLionStatue';
  lionGroup.position.set(-49.8, SW_Y, -102.6);
  // Dark rock garden mound
  for (let i = 0; i < 4; i += 1) {
    const rk = new THREE.Mesh(trackGeo(new THREE.DodecahedronGeometry(0.55, 0)), rockMoundMat);
    rk.position.set((i - 1.5) * 0.35, 0.32, (i % 2) * 0.25);
    rk.scale.set(1.2, 0.72, 1.0);
    lionGroup.add(rk);
  }
  // Seated lion torso, mane, head & front paws
  addBox(lionGroup, 0.64, 0.55, 0.92, 0, 0.85, 0, stoneLionMat, undefined, true);
  const mane = new THREE.Mesh(trackGeo(new THREE.DodecahedronGeometry(0.36, 1)), stoneLionMat);
  mane.position.set(0.24, 1.24, 0);
  const lionHead = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.22, 10, 8)), stoneLionMat);
  lionHead.position.set(0.42, 1.24, 0);
  lionGroup.add(mane, lionHead);
  gardenGroup.add(lionGroup);

  // Photo 7 right: Sculpted Dark-Bronze Spread-Winged Eagle Statue perched on North garden pedestal
  const eagleGroup = new THREE.Group();
  eagleGroup.name = 'UnikomSmartEagleStatue';
  eagleGroup.position.set(-52.2, SW_Y, -105.0);
  addBox(eagleGroup, 1.05, 1.35, 1.05, 0, 0.675, 0, rockMoundMat, undefined, true);
  const eBody = new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(0.24, 0.62, 6, 8)), bronzeUrnMat);
  eBody.position.set(0.08, 1.82, 0);
  eBody.rotation.z = -0.32;
  const eHead = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.18, 8, 8)), silverAluMat);
  eHead.position.set(0.28, 2.24, 0);
  eagleGroup.add(eBody, eHead);
  for (const side of [-1, 1] as const) {
    const wing = addBox(eagleGroup, 0.16, 0.82, 1.75, -0.08, 2.25, side * 0.92, bronzeUrnMat, undefined, true);
    wing.rotation.x = side * 0.44;
    wing.rotation.y = side * 0.28;
  }
  gardenGroup.add(eagleGroup);

  // Photos 1, 2, 6, 7 right: Giant North-Side UNIKOM Accreditation Billboard clear of North Tower with Exposed Steel Truss Frame!
  const northBillboardGroup = new THREE.Group();
  northBillboardGroup.name = 'UnikomSmartNorthBillboard';
  northBillboardGroup.position.set(-56.8, SW_Y + 9.4, -109.2);
  northBillboardGroup.rotation.y = 0.24;
  addBox(northBillboardGroup, 10.4, 10.0, 0.24, 0, 0, 0, steelTrussMat, undefined, true);
  const nbFace = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(10.15, 9.75)),
    northBillboardMat
  );
  nbFace.position.set(0, 0, 0.14);
  northBillboardGroup.add(nbFace);
  // Exposed structural steel truss columns & horizontals on North rear side (iconic in Photo 6!)
  for (let tx = -4.4; tx <= 4.4; tx += 2.2) {
    addBox(northBillboardGroup, 0.14, 10.2, 0.95, tx, 0, -0.5, steelTrussMat);
  }
  for (const ty of [-3.8, -1.2, 1.4, 4.0]) {
    addBox(northBillboardGroup, 10.4, 0.14, 0.95, 0, ty, -0.5, steelTrussMat);
  }
  gardenGroup.add(northBillboardGroup);

  smartGroup.add(gardenGroup);

  const dispose = () => {
    geometries.forEach((g) => g.dispose());
    materials.forEach((m) => m.dispose());
    textures.forEach((t) => t.dispose());
  };

  return {
    group: smartGroup,
    dispose,
  };
}
