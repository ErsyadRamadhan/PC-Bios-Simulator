import * as THREE from 'three';

export interface KebabMonsterOptions {
  groundY: number;
}

export interface KebabMonsterHandle {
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
 * 1:1 Photo-faithful 2-story walk-in "KEBAB MONSTER" + left L2 staircase + L2 DIKONTRAKAN & NBA 2K24 Lounge
 * (Jl. Dipati Ukur West side, z = -147.2 .. -154.6, flush North of Warkop Suka Rasa).
 */
export function buildKebabMonsterBuilding(options: KebabMonsterOptions): KebabMonsterHandle {
  const SW_Y = options.groundY;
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
        roughness: opts?.roughness ?? 0.52,
        emissive: opts?.emissiveHex ?? 0x000000,
        emissiveIntensity: opts?.emissiveIntensity ?? 0,
        side: opts?.doubleSide ? THREE.DoubleSide : THREE.FrontSide,
      })
    );
  };

  // Shared architectural base materials for Kebab Monster
  const whiteWallMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xe9e6df, roughness: 0.84 }));
  const warmInteriorMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xdfd3be, roughness: 0.86 }));
  const darkConcreteMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x4b5058, roughness: 0.88 }));
  const darkSteelMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x1e2228, roughness: 0.58, metalness: 0.42 }));
  const zincMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x9ba3ac, roughness: 0.68, metalness: 0.35 }));
  const redShutterMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x8f1d24, roughness: 0.64, metalness: 0.2 }));
  const brightRedMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xc81e2b, roughness: 0.48 }));
  const kebabWrapMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xd9b37c, roughness: 0.74 }));
  const yellowRailMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xdca514, roughness: 0.52, metalness: 0.2 }));
  const acpWhiteMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xdce1e7, roughness: 0.42, metalness: 0.25 }));
  const leafDarkMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x234f24, roughness: 0.78 }));
  const leafMidMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x3a7331, roughness: 0.74 }));
  const warmGlowMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfff8e7,
      emissive: 0xfde68a,
      emissiveIntensity: 1.35,
      roughness: 0.25,
    })
  );

  const kebabMonsterGroup = new THREE.Group();
  kebabMonsterGroup.name = 'KebabMonsterBuilding';

  // Dedicated Kebab Monster materials & procedural textures
  const kmCoralWallMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xc94c4c, roughness: 0.78 }));
  const kmGreenFacadeMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x1b7a52, roughness: 0.74 }));
  const kmOrangeArchMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xcf6b24, roughness: 0.52 }));
  const kmSignOrangeMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xea4c1f, roughness: 0.42 }));
  const kmToothMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xf3eedd, roughness: 0.34, metalness: 0.05 }));
  const kmGrassTuftMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x2ea043, roughness: 0.62 }));
  const kmLettuceMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x1e6b34, roughness: 0.72 }));
  const kmMeatMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x7a3420, roughness: 0.52 }));
  const kmMayoMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xfef9c3, roughness: 0.35 }));
  const kmRagOrangeMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xe85d22, roughness: 0.85 }));
  const kmHelmetWhiteMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xe5e7eb, roughness: 0.24, metalness: 0.16 }));
  const kmTrashBlackMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.36, metalness: 0.12 }));
  const kmInteriorFloorMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x3b4a42, roughness: 0.78 }));
  const kmOrangeWoodMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x9c4a1a, roughness: 0.7 }));
  const kmLedWhiteMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfff7ed, emissiveIntensity: 1.3, roughness: 0.2 })
  );
  const kmBurnerGlowMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xffedd5, emissive: 0xf97316, emissiveIntensity: 1.4, roughness: 0.25 })
  );
  const kmTortillaMat = makeBannerMat(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#d9c394';
    ctx.fillRect(0, 0, w, h);
    // Authentic toasted tortilla blister spots
    for (let i = 0; i < 42; i += 1) {
      const sx = ((i * 67 + 19) % 230) + 12;
      const sy = ((i * 93 + 31) % 230) + 12;
      const rx = 6 + (i % 9);
      const ry = 4 + ((i * 3) % 7);
      ctx.fillStyle = i % 3 === 0 ? 'rgba(138, 92, 42, 0.52)' : 'rgba(168, 122, 62, 0.36)';
      ctx.beginPath();
      ctx.ellipse(sx, sy, rx, ry, (i % 5) * 0.4, 0, Math.PI * 2);
      ctx.fill();
    }
    // Subtle tortilla wrap diagonal fold seam
    ctx.strokeStyle = 'rgba(105, 70, 32, 0.42)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(40, 0);
    ctx.lineTo(180, 256);
    ctx.stroke();
  });

  // A. LEFT EXTERIOR TILED STAIRCASE TO L2 (z = -147.35 .. -148.65, Photos 1 & 2 left)
  for (let st = 0; st < 12; st += 1) {
    const stepX = -47.75 - st * 0.43;
    const stepY = SW_Y + 0.14 + st * 0.295;
    addBox(kebabMonsterGroup, 0.46, 0.28, 1.12, stepX, stepY, -148.0, whiteWallMat, true);
    addBox(kebabMonsterGroup, 0.04, 0.04, 1.13, stepX + 0.22, stepY + 0.13, -148.0, darkConcreteMat);
  }
  // Sloped coral-red left retaining wall (ExtrudeGeometry right-trapezoid profile along Z) + concrete coping + top vine
  const stairWallShape = new THREE.Shape();
  stairWallShape.moveTo(0, 0);
  stairWallShape.lineTo(5.1, 0);
  stairWallShape.lineTo(5.1, 3.85);
  stairWallShape.lineTo(4.2, 3.85);
  stairWallShape.lineTo(0, 0.72);
  stairWallShape.closePath();
  const stairWallGeo = trackGeo(
    new THREE.ExtrudeGeometry(stairWallShape, { depth: 0.18, bevelEnabled: false })
  );
  const coralRetainingWall = new THREE.Mesh(stairWallGeo, kmCoralWallMat);
  coralRetainingWall.position.set(-47.65, SW_Y, -147.48);
  coralRetainingWall.rotation.y = Math.PI;
  coralRetainingWall.castShadow = true;
  coralRetainingWall.receiveShadow = true;
  kebabMonsterGroup.add(coralRetainingWall);
  // Sloped dark concrete coping rail + small wild vine cluster near top of coral wall
  const coralCoping = addBox(kebabMonsterGroup, 5.25, 0.1, 0.24, -49.85, SW_Y + 2.34, -147.42, darkConcreteMat);
  coralCoping.rotation.z = -0.62;
  for (let vi = 0; vi < 4; vi += 1) {
    const vineLeaf = new THREE.Mesh(trackGeo(new THREE.DodecahedronGeometry(0.14, 0)), vi % 2 === 0 ? leafDarkMat : leafMidMat);
    vineLeaf.position.set(-51.6 + vi * 0.26, SW_Y + 3.72 - vi * 0.1, -147.42);
    kebabMonsterGroup.add(vineLeaf);
  }
  // Open matte-black vertical-bar iron gate swinging outward on South stair edge + dark iron stair fence along North cheek
  const stairGateGroup = new THREE.Group();
  stairGateGroup.position.set(-49.1, SW_Y + 1.12, -147.54);
  stairGateGroup.rotation.y = 0.24;
  addBox(stairGateGroup, 0.045, 2.05, 0.045, 0, 1.02, 0, darkSteelMat);
  addBox(stairGateGroup, 0.045, 2.05, 0.045, 0.72, 1.02, 0, darkSteelMat);
  addBox(stairGateGroup, 0.76, 0.045, 0.045, 0.36, 2.04, 0, darkSteelMat);
  addBox(stairGateGroup, 0.76, 0.045, 0.045, 0.36, 0.06, 0, darkSteelMat);
  addBox(stairGateGroup, 0.76, 0.04, 0.04, 0.36, 1.02, 0, darkSteelMat);
  for (let bi = 1; bi <= 5; bi += 1) {
    addBox(stairGateGroup, 0.02, 1.96, 0.02, bi * 0.12, 1.02, 0, darkSteelMat);
  }
  kebabMonsterGroup.add(stairGateGroup);
  // Sloped North cheek dark iron rail separating stairs from Kebab Monster green facade
  const northStairRail = addBox(kebabMonsterGroup, 4.9, 0.045, 0.045, -50.15, SW_Y + 2.38, -148.6, darkSteelMat);
  northStairRail.rotation.z = -0.62;
  for (let pi = 0; pi < 7; pi += 1) {
    addBox(kebabMonsterGroup, 0.03, 1.02, 0.03, -48.35 - pi * 0.62, SW_Y + 0.72 + pi * 0.44, -148.6, darkSteelMat);
  }

  // B. FOREST-GREEN STOREFRONT & ICONIC SCULPTED ORANGE MONSTER-MOUTH ARCHWAY (center z = -151.6, Photos 1, 2, 3!)
  addBox(kebabMonsterGroup, 0.34, 3.25, 2.05, -48.35, SW_Y + 1.625, -149.68, kmGreenFacadeMat, true);
  addBox(kebabMonsterGroup, 0.34, 3.25, 2.0, -48.35, SW_Y + 1.625, -153.5, kmGreenFacadeMat, true);
  addBox(kebabMonsterGroup, 0.34, 0.94, 1.85, -48.35, SW_Y + 2.78, -151.6, kmGreenFacadeMat, true);

  const archwayGroup = new THREE.Group();
  archwayGroup.name = 'KebabMonsterArchway';
  // Solid sculpted orange rounded-dome arch hood with clean rounded-corner rectangular mouth cutout (ZERO hollow hole!)
  const archShape = new THREE.Shape();
  archShape.moveTo(-1.46, 0);
  archShape.lineTo(-1.46, 1.78);
  archShape.absarc(0, 1.78, 1.46, Math.PI, 0, true);
  archShape.lineTo(1.46, 0);
  archShape.lineTo(0.89, 0);
  archShape.lineTo(0.89, 2.08);
  archShape.quadraticCurveTo(0.89, 2.32, 0.65, 2.32);
  archShape.lineTo(-0.65, 2.32);
  archShape.quadraticCurveTo(-0.89, 2.32, -0.89, 2.08);
  archShape.lineTo(-0.89, 0);
  archShape.closePath();
  const archGeo = trackGeo(
    new THREE.ExtrudeGeometry(archShape, {
      depth: 0.34,
      bevelEnabled: true,
      bevelThickness: 0.06,
      bevelSize: 0.05,
      bevelSegments: 3,
      curveSegments: 20,
    })
  );
  const archMesh = new THREE.Mesh(archGeo, kmOrangeArchMat);
  archMesh.rotation.y = Math.PI / 2;
  archMesh.position.set(-48.24, SW_Y, -151.6);
  archMesh.castShadow = true;
  archMesh.receiveShadow = true;
  archwayGroup.add(archMesh);

  // Raised inner rounded doorway molding frame lip (Photo 3!)
  const lipShape = new THREE.Shape();
  lipShape.moveTo(-1.02, 0);
  lipShape.lineTo(-1.02, 2.12);
  lipShape.quadraticCurveTo(-1.02, 2.45, -0.68, 2.45);
  lipShape.lineTo(0.68, 2.45);
  lipShape.quadraticCurveTo(1.02, 2.45, 1.02, 2.12);
  lipShape.lineTo(1.02, 0);
  lipShape.lineTo(0.88, 0);
  lipShape.lineTo(0.88, 2.08);
  lipShape.quadraticCurveTo(0.88, 2.31, 0.64, 2.31);
  lipShape.lineTo(-0.64, 2.31);
  lipShape.quadraticCurveTo(-0.88, 2.31, -0.88, 2.08);
  lipShape.lineTo(-0.88, 0);
  lipShape.closePath();
  const lipGeo = trackGeo(
    new THREE.ExtrudeGeometry(lipShape, {
      depth: 0.08,
      bevelEnabled: true,
      bevelThickness: 0.025,
      bevelSize: 0.025,
      bevelSegments: 2,
    })
  );
  const lipMesh = new THREE.Mesh(lipGeo, kmOrangeArchMat);
  lipMesh.rotation.y = Math.PI / 2;
  lipMesh.position.set(-47.92, SW_Y, -151.6);
  archwayGroup.add(lipMesh);

  // 8 Sculpted plump glossy off-white rounded monster teeth hanging inside upper mouth lip (Photo 3!)
  const toothGeo = trackGeo(new THREE.SphereGeometry(0.115, 10, 8));
  for (let ti = 0; ti < 8; ti += 1) {
    const tNorm = (ti - 3.5) / 3.5;
    const tz = -151.6 + tNorm * 0.72;
    const widthScale = 1.05 - Math.abs(tNorm) * 0.25;
    const heightScale = 1.25 - Math.abs(tNorm) * 0.16;
    const tooth = new THREE.Mesh(toothGeo, kmToothMat);
    tooth.position.set(-48.0, SW_Y + 2.23, tz);
    tooth.scale.set(0.75, heightScale, widthScale);
    archwayGroup.add(tooth);
  }

  // Sculpted bright-green flame/grass tufts at bottom outer base of BOTH left & right orange arch jambs (Photo 3!)
  const bladeGeo = trackGeo(new THREE.ConeGeometry(0.065, 0.36, 7));
  for (const side of [-1, 1] as const) {
    for (let bi = 0; bi < 3; bi += 1) {
      const blade = new THREE.Mesh(bladeGeo, kmGrassTuftMat);
      blade.position.set(-47.95 + (bi % 2) * 0.03, SW_Y + 0.18 + (bi === 1 ? 0.05 : 0), -151.6 + side * (1.42 + bi * 0.08));
      blade.rotation.x = side * (0.08 + bi * 0.06);
      archwayGroup.add(blade);
    }
  }

  // LEFT SCULPTED MONSTER HAND GRIPPING GIANT 3D KEBAB WRAP (South jamb z ≈ -150.25, Photo 3!)
  const giantWrapGroup = new THREE.Group();
  giantWrapGroup.name = 'KebabMonsterGiantWrap';
  const wrapCone = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.24, 0.085, 1.05, 16)),
    kmTortillaMat
  );
  wrapCone.position.set(-47.78, SW_Y + 1.28, -150.25);
  wrapCone.rotation.set(0.16, 0.25, -0.1);
  wrapCone.castShadow = true;
  giantWrapGroup.add(wrapCone);
  // Overflowing ruffled dark-green lettuce collar + glossy seared beef meat chunks + creamy mayo drizzle at wrap mouth!
  const lettuceGeo = trackGeo(new THREE.DodecahedronGeometry(0.11, 0));
  for (let li = 0; li < 9; li += 1) {
    const ang = (li / 9) * Math.PI * 2;
    const leaf = new THREE.Mesh(lettuceGeo, li % 2 === 0 ? kmLettuceMat : kmGrassTuftMat);
    leaf.position.set(
      -47.74 + Math.cos(ang) * 0.18,
      SW_Y + 1.78 + (li % 2) * 0.05,
      -150.16 + Math.sin(ang) * 0.18
    );
    leaf.scale.set(0.95, 1.25, 0.85);
    giantWrapGroup.add(leaf);
  }
  const meatGeo = trackGeo(new THREE.DodecahedronGeometry(0.085, 0));
  for (let mi = 0; mi < 7; mi += 1) {
    const ang = (mi / 7) * Math.PI * 2;
    const r = mi === 0 ? 0.02 : 0.1;
    const chunk = new THREE.Mesh(meatGeo, kmMeatMat);
    chunk.position.set(-47.72 + Math.cos(ang) * r, SW_Y + 1.76 + (mi % 3) * 0.03, -150.16 + Math.sin(ang) * r);
    chunk.scale.set(1.1, 0.8, 0.9);
    giantWrapGroup.add(chunk);
  }
  for (const [mx, my, mz] of [
    [-47.7, 1.81, -150.18],
    [-47.75, 1.79, -150.12],
    [-47.68, 1.77, -150.14],
  ] as const) {
    const mayo = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.042, 6, 6)), kmMayoMat);
    mayo.position.set(mx, SW_Y + my, mz);
    mayo.scale.set(1.2, 0.6, 1.2);
    giantWrapGroup.add(mayo);
  }
  // 3 plump sculpted orange fingers wrapping outer left + 1 thumb gripping inner right
  const fingerGeo = trackGeo(new THREE.SphereGeometry(0.11, 10, 8));
  for (let f = 0; f < 3; f += 1) {
    const finger = new THREE.Mesh(fingerGeo, kmOrangeArchMat);
    finger.position.set(-47.74, SW_Y + 0.98 + f * 0.18, -149.94);
    finger.scale.set(1.15, 0.78, 1.38);
    giantWrapGroup.add(finger);
  }
  const leftThumb = new THREE.Mesh(fingerGeo, kmOrangeArchMat);
  leftThumb.position.set(-47.72, SW_Y + 1.32, -150.56);
  leftThumb.scale.set(1.05, 0.85, 1.2);
  giantWrapGroup.add(leftThumb);
  archwayGroup.add(giantWrapGroup);

  // RIGHT SCULPTED MONSTER HAND WITH CRUMPLED ORANGE RAG & WHITE HALF-FACE HELMET PERCHED ON TOP (North jamb z ≈ -152.95, Photo 3!)
  const rightHandGroup = new THREE.Group();
  rightHandGroup.name = 'KebabMonsterRightHandHelmet';
  // Vertical orange sculpted grip stub + 3 plump curled orange fingers
  const handStub = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.12, 0.14, 0.62, 10)), kmOrangeArchMat);
  handStub.position.set(-47.76, SW_Y + 1.28, -152.95);
  rightHandGroup.add(handStub);
  for (let f = 0; f < 3; f += 1) {
    const rf = new THREE.Mesh(fingerGeo, kmOrangeArchMat);
    rf.position.set(-47.68, SW_Y + 1.02 + f * 0.18, -152.95);
    rf.scale.set(1.18, 0.78, 1.48);
    rightHandGroup.add(rf);
  }
  // Crumpled bright-orange cloth rag wrapped around upper grip
  const ragMesh = new THREE.Mesh(trackGeo(new THREE.DodecahedronGeometry(0.18, 1)), kmRagOrangeMat);
  ragMesh.position.set(-47.74, SW_Y + 1.54, -152.95);
  ragMesh.scale.set(1.05, 0.85, 1.15);
  rightHandGroup.add(ragMesh);
  // Real glossy white half-face motorcycle helmet perched on top of the monster thumb (Photo 3!)
  const perchedHelmetShell = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(0.155, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.66)),
    kmHelmetWhiteMat
  );
  perchedHelmetShell.position.set(-47.74, SW_Y + 1.77, -152.95);
  perchedHelmetShell.rotation.z = -0.14;
  const perchedHelmetRim = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.145, 0.02, 8, 14)),
    darkSteelMat
  );
  perchedHelmetRim.position.set(-47.74, SW_Y + 1.73, -152.95);
  perchedHelmetRim.rotation.x = Math.PI / 2;
  // Twin dark oval air vents on white helmet crown
  for (const vz of [-152.9, -153.0]) {
    addBox(rightHandGroup, 0.03, 0.05, 0.022, -47.6, SW_Y + 1.83, vz, darkSteelMat);
  }
  rightHandGroup.add(perchedHelmetShell, perchedHelmetRim);
  archwayGroup.add(rightHandGroup);

  // Foreground street props: tied glossy black trash bag + diagonal wooden broomstick at left foot + tall green sign pole on right (Photos 1, 2, 3)
  const kmTrashBag = new THREE.Mesh(trackGeo(new THREE.IcosahedronGeometry(0.32, 1)), kmTrashBlackMat);
  kmTrashBag.position.set(-47.82, SW_Y + 0.28, -149.45);
  kmTrashBag.scale.set(1.0, 1.12, 0.92);
  archwayGroup.add(kmTrashBag);
  const broomStick = addBox(archwayGroup, 0.03, 1.25, 0.03, -47.92, SW_Y + 0.62, -149.18, kebabWrapMat);
  broomStick.rotation.x = 0.22;
  // Tall forest-green round steel sign pole stopping cleanly at bottom rim of circular housing (ZERO pole poking through face!)
  const greenSignPole = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.085, 0.095, 4.18, 12)),
    kmGreenFacadeMat
  );
  greenSignPole.position.set(-47.55, SW_Y + 2.09, -153.65);
  greenSignPole.castShadow = true;
  archwayGroup.add(greenSignPole);
  const greenPoleDisc = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.56, 0.56, 0.14, 24)),
    kmGreenFacadeMat
  );
  greenPoleDisc.position.set(-47.55, SW_Y + 4.72, -153.65);
  greenPoleDisc.rotation.x = Math.PI / 2;
  const greenPoleFaceMat = makeBannerMat(
    192,
    192,
    (ctx, w, h) => {
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = '#1b7a52';
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.arc(w / 2, h / 2, w * 0.43, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#1b7a52';
      ctx.font = '900 32px Arial, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('KEBAB', w / 2, h * 0.45);
      ctx.fillStyle = '#ea4c1f';
      ctx.font = '900 24px Arial, sans-serif';
      ctx.fillText('MONSTER', w / 2, h * 0.63);
    },
    { doubleSide: true }
  );
  const greenPoleFaceGeo = trackGeo(new THREE.CircleGeometry(0.49, 24));
  const greenPoleFaceS = new THREE.Mesh(greenPoleFaceGeo, greenPoleFaceMat);
  greenPoleFaceS.position.set(-47.55, SW_Y + 4.72, -153.65 + 0.082);
  const greenPoleFaceN = new THREE.Mesh(greenPoleFaceGeo, greenPoleFaceMat);
  greenPoleFaceN.position.set(-47.55, SW_Y + 4.72, -153.65 - 0.082);
  greenPoleFaceN.rotation.y = Math.PI;
  archwayGroup.add(greenPoleDisc, greenPoleFaceS, greenPoleFaceN);

  kebabMonsterGroup.add(archwayGroup);

  // C. SMOOTH CORRUGATED EAVE + OPEN-FRAME SEE-THROUGH 3D ORANGE "KEBAB MONSTER" LETTERS + TWIN EYE RINGS + 2 LED FLOODLIGHTS (Photos 1, 2, 4!)
  const kmRoofSignGroup = new THREE.Group();
  kmRoofSignGroup.name = 'KebabMonsterRoofSign';
  const kmCorrugRoofMat = makeBannerMat(256, 64, (ctx, w, h) => {
    ctx.fillStyle = '#8b939b';
    ctx.fillRect(0, 0, w, h);
    for (let x = 0; x < w; x += 10) {
      ctx.fillStyle = x % 20 === 0 ? 'rgba(30, 35, 42, 0.34)' : 'rgba(235, 242, 248, 0.32)';
      ctx.fillRect(x, 0, 5, h);
    }
  }, { roughness: 0.55 });
  const kmRoof = addBox(kmRoofSignGroup, 1.15, 0.06, 5.82, -48.18, SW_Y + 3.28, -151.6, kmCorrugRoofMat);
  kmRoof.rotation.z = -0.08;
  // Open-frame thin tubular steel mounting rails (100% see-through behind letters to yellow L2 railing!)
  for (const ry of [3.56, 3.88]) {
    addBox(kmRoofSignGroup, 0.03, 0.03, 5.2, -48.08, SW_Y + ry, -151.55, zincMat);
  }
  for (const pz of [-149.25, -151.55, -153.65]) {
    addBox(kmRoofSignGroup, 0.038, 0.88, 0.038, -48.1, SW_Y + 3.68, pz, darkSteelMat);
  }
  // Cut-out bright-orange "KEBAB MONSTER" letters (unclipped full width with maxWidth=920 + crisp dark outline!)
  const kmCutoutTex = (() => {
    const res = makeCanvas(1024, 200);
    if (!res) return null;
    const { canvas, ctx } = res;
    ctx.clearRect(0, 0, 1024, 200);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '900 94px "Arial Black", Impact, Arial, sans-serif';
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#6b1d0a';
    ctx.strokeText('KEBAB MONSTER', 512, 108, 920);
    ctx.fillStyle = '#ea4c1f';
    ctx.fillText('KEBAB MONSTER', 512, 108, 920);
    return trackTex(makeTex(canvas));
  })();
  const kmCutoutMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: kmCutoutTex ?? undefined,
      alphaTest: 0.45,
      roughness: 0.38,
      emissive: 0x3a1004,
      emissiveIntensity: 0.22,
      side: THREE.DoubleSide,
    })
  );
  const kmLetterGeo = trackGeo(new THREE.PlaneGeometry(5.1, 0.94));
  for (const lx of [-48.01, -48.04, -48.07]) {
    const letterLayer = new THREE.Mesh(kmLetterGeo, kmCutoutMat);
    letterLayer.position.set(lx, SW_Y + 3.74, -151.55);
    letterLayer.rotation.y = Math.PI / 2;
    kmRoofSignGroup.add(letterLayer);
  }
  // Twin 3D circular orange monster eye rings on stems perched above "MONSTER" with crisp inner highlight (Photos 2 & 4!)
  const eyeRingGeo = trackGeo(new THREE.TorusGeometry(0.155, 0.042, 10, 20));
  const eyePupilGeo = trackGeo(new THREE.SphereGeometry(0.042, 8, 8));
  const eyeGlintGeo = trackGeo(new THREE.SphereGeometry(0.022, 6, 6));
  for (const ez of [-150.95, -151.85]) {
    addBox(kmRoofSignGroup, 0.025, 0.28, 0.025, -48.06, SW_Y + 4.1, ez, darkSteelMat);
    const eyeRing = new THREE.Mesh(eyeRingGeo, kmSignOrangeMat);
    eyeRing.position.set(-48.04, SW_Y + 4.3, ez);
    eyeRing.rotation.y = Math.PI / 2;
    const pupil = new THREE.Mesh(eyePupilGeo, kmSignOrangeMat);
    pupil.position.set(-48.03, SW_Y + 4.3, ez - 0.025);
    const glint = new THREE.Mesh(eyeGlintGeo, whiteWallMat);
    glint.position.set(-48.01, SW_Y + 4.32, ez + 0.02);
    kmRoofSignGroup.add(eyeRing, pupil, glint);
  }
  // 2 Angled dark-grey rectangular LED floodlights on diagonal brackets pointing up at "KEBAB MONSTER" (Photo 4!)
  for (const fz of [-149.45, -153.25]) {
    const arm = addBox(kmRoofSignGroup, 0.48, 0.035, 0.035, -47.82, SW_Y + 3.38, fz, darkSteelMat);
    arm.rotation.z = 0.42;
    const lampBody = addBox(kmRoofSignGroup, 0.16, 0.18, 0.28, -47.62, SW_Y + 3.52, fz, darkSteelMat);
    lampBody.rotation.z = 0.48;
    const lampLens = addBox(kmRoofSignGroup, 0.03, 0.13, 0.22, -47.69, SW_Y + 3.56, fz, kmLedWhiteMat);
    lampLens.rotation.z = 0.48;
  }
  kebabMonsterGroup.add(kmRoofSignGroup);

  // D. WALK-IN KEBAB MONSTER INTERIOR (x = -48.35 .. -53.6, z = -148.8 .. -154.4, visible right through the monster mouth in Photos 1, 2, 3!)
  const kmInteriorGroup = new THREE.Group();
  kmInteriorGroup.name = 'KebabMonsterInterior';
  addBox(kmInteriorGroup, 5.4, 0.12, 5.65, -51.0, SW_Y - 0.05, -151.6, kmInteriorFloorMat);
  addBox(kmInteriorGroup, 5.4, 0.12, 5.65, -51.0, SW_Y + 3.12, -151.6, whiteWallMat);
  for (const cx of [-49.8, -51.9]) {
    addBox(kmInteriorGroup, 0.22, 0.04, 1.35, cx, SW_Y + 3.04, -151.6, kmLedWhiteMat);
  }
  // Rear wall + vertical orange-wood slatted paneling along South entrance wall + indoor trash bin (Photo 3!)
  addBox(kmInteriorGroup, 0.2, 3.2, 5.6, -53.6, SW_Y + 1.6, -151.6, warmInteriorMat);
  addBox(kmInteriorGroup, 5.3, 3.2, 0.16, -51.0, SW_Y + 1.6, -154.42, whiteWallMat);
  addBox(kmInteriorGroup, 5.3, 3.2, 0.16, -51.0, SW_Y + 1.6, -148.82, kmOrangeWoodMat);
  for (let sl = 0; sl < 8; sl += 1) {
    addBox(kmInteriorGroup, 0.06, 2.85, 0.06, -48.7 - sl * 0.24, SW_Y + 1.45, -150.25, kmOrangeWoodMat);
  }
  const indoorBin = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.16, 0.13, 0.46, 10)), darkSteelMat);
  indoorBin.position.set(-49.08, SW_Y + 0.23, -150.45);
  kmInteriorGroup.add(indoorBin);
  // Crisp White-and-Orange Kebab Service Counter + Vertical Rotating Doner Shawarma Grill + Glowing Menu Lightbox (Photo 3!)
  addBox(kmInteriorGroup, 2.35, 0.96, 2.25, -52.05, SW_Y + 0.48, -153.05, whiteWallMat, true);
  addBox(kmInteriorGroup, 2.42, 0.06, 2.32, -52.05, SW_Y + 0.98, -153.05, acpWhiteMat);
  addBox(kmInteriorGroup, 2.38, 0.18, 0.05, -52.05, SW_Y + 0.82, -151.91, kmOrangeArchMat);
  addBox(kmInteriorGroup, 0.05, 0.18, 2.28, -50.86, SW_Y + 0.82, -153.05, kmOrangeArchMat);
  addBox(kmInteriorGroup, 2.25, 0.04, 0.06, -52.05, SW_Y + 0.93, -151.9, warmGlowMat);
  // Vertical stainless shawarma grill housing + seared brown Doner kebab meat cone + glowing orange heating element
  addBox(kmInteriorGroup, 0.46, 0.84, 0.48, -51.55, SW_Y + 1.42, -152.45, acpWhiteMat);
  addBox(kmInteriorGroup, 0.06, 0.62, 0.34, -51.72, SW_Y + 1.42, -152.45, kmBurnerGlowMat);
  const donerMeat = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.16, 0.09, 0.56, 12)),
    kmMeatMat
  );
  donerMeat.position.set(-51.48, SW_Y + 1.42, -152.45);
  const spitRod = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.015, 0.015, 0.78, 8)), zincMat);
  spitRod.position.set(-51.48, SW_Y + 1.44, -152.45);
  kmInteriorGroup.add(donerMeat, spitRod);
  // Squeeze sauce bottles (mayo, chili, cheese) on counter
  for (const [bz, mat] of [
    [-152.95, kmMayoMat],
    [-153.08, brightRedMat],
    [-153.21, yellowRailMat],
  ] as const) {
    const sBottle = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.028, 0.032, 0.18, 8)), mat);
    sBottle.position.set(-51.18, SW_Y + 1.09, bz);
    kmInteriorGroup.add(sBottle);
  }
  const kmMenuBoardMat = makeBannerMat(
    512,
    192,
    (ctx, w, h) => {
      ctx.fillStyle = '#14532d';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#ea4c1f';
      ctx.fillRect(0, 0, w, 58);
      ctx.textAlign = 'center';
      ctx.fillStyle = '#ffffff';
      ctx.font = '900 34px Arial, sans-serif';
      ctx.fillText('KEBAB MONSTER MENU', w / 2, 41);
      ctx.font = '800 22px Arial, sans-serif';
      ctx.fillStyle = '#fef08a';
      ctx.fillText('ORIGINAL • MOZZARELLA • BLACK • MONSTER XL', w / 2, 108);
      ctx.fillStyle = '#ffffff';
      ctx.font = '700 20px Arial, sans-serif';
      ctx.fillText('15K  •  19K  •  22K  •  28K', w / 2, 154);
    },
    { emissiveHex: 0x261508, emissiveIntensity: 0.45 }
  );
  addSignPlane(kmInteriorGroup, 2.8, 1.05, -53.46, SW_Y + 2.25, -152.6, kmMenuBoardMat);
  kebabMonsterGroup.add(kmInteriorGroup);

  // E. L2 UPPER FLOOR ABOVE KEBAB MONSTER: Stepped landing + uphill yellow 4-bar stair & balcony railing + black-white striped column + yellow-framed "DIKONTRAKAN" window + vent slits + red shutter + "NBA 2K24" 4-panel collage banner + utility cables (Photos 1 & 2 top!)
  addBox(kebabMonsterGroup, 1.5, 0.52, 4.1, -50.25, SW_Y + 3.88, -152.35, darkConcreteMat);
  addBox(kebabMonsterGroup, 1.1, 0.36, 1.8, -50.1, SW_Y + 3.68, -150.2, darkConcreteMat);
  // Iconic black-and-white horizontal-striped square stairhead column standing between the two orange eyes (Photos 2 & 4!)
  addBox(kebabMonsterGroup, 0.26, 1.16, 0.26, -49.35, SW_Y + 4.55, -151.45, darkSteelMat);
  for (let si = 0; si < 5; si += 1) {
    addBox(kebabMonsterGroup, 0.28, 0.035, 0.28, -49.35, SW_Y + 4.14 + si * 0.21, -151.45, whiteWallMat);
  }
  // Uphill 4-bar bright-yellow staircase railing (LOW on left -149.15 -> HIGH on right -151.35, connected flush into horizontal balcony rail!)
  const stairRailAngle = Math.atan2(0.86, 2.2);
  for (let rb = 0; rb < 4; rb += 1) {
    const topY = SW_Y + 4.78 + rb * 0.2;
    const sBar = addBox(kebabMonsterGroup, 0.04, 0.04, 2.362, -49.12, topY - 0.43, -150.25, yellowRailMat);
    sBar.rotation.x = stairRailAngle;
    addBox(kebabMonsterGroup, 0.04, 0.04, 3.05, -49.12, topY, -152.875, yellowRailMat);
  }
  addBox(kebabMonsterGroup, 0.045, 0.92, 0.045, -49.12, SW_Y + 4.18, -149.2, yellowRailMat);
  for (const rz of [-151.35, -152.35, -153.35, -154.35]) {
    addBox(kebabMonsterGroup, 0.045, 1.04, 0.045, -49.12, SW_Y + 4.98, rz, yellowRailMat);
  }
  // White recessed L2 facade wall + crisp white ceiling soffit + 5 dark horizontal vent slots (Photo 2!)
  addBox(kebabMonsterGroup, 0.16, 3.4, 7.1, -52.75, SW_Y + 5.6, -150.95, whiteWallMat);
  addBox(kebabMonsterGroup, 4.6, 0.16, 7.1, -50.5, SW_Y + 6.76, -150.95, whiteWallMat);
  for (const vz of [-149.4, -150.3, -151.2, -152.1, -153.1]) {
    addBox(kebabMonsterGroup, 0.08, 0.08, 0.26, -52.66, SW_Y + 6.62, vz, darkSteelMat);
  }
  // Left yellow-framed tinted dark-glass window + unclipped "DIKONTRAKAN" yellow/red rental notice (Photos 1 & 2!)
  const kmWindowGlassMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x282f36, roughness: 0.18, metalness: 0.3 })
  );
  addBox(kebabMonsterGroup, 0.14, 1.88, 2.75, -52.64, SW_Y + 5.65, -150.35, yellowRailMat);
  addBox(kebabMonsterGroup, 0.16, 1.72, 2.58, -52.62, SW_Y + 5.65, -150.35, kmWindowGlassMat);
  const dikontrakanMat = makeBannerMat(256, 96, (ctx, w, h) => {
    ctx.fillStyle = '#eab308';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#991b1b';
    ctx.fillRect(8, 8, w - 16, h - 16);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#fef08a';
    ctx.font = '900 24px Arial, sans-serif';
    ctx.fillText('DIKONTRAKAN', w / 2, 50, 222);
    ctx.font = '700 14px Arial, sans-serif';
    ctx.fillStyle = '#ffffff';
    ctx.fillText('HUB. 0857-2112-XXXX', w / 2, 76, 220);
  });
  addSignPlane(kebabMonsterGroup, 1.15, 0.44, -52.52, SW_Y + 5.92, -150.85, dikontrakanMat);
  addBox(kebabMonsterGroup, 0.02, 0.24, 0.34, -52.52, SW_Y + 5.38, -150.05, whiteWallMat);
  // Right dark-crimson corrugated rolling shutter door
  addBox(kebabMonsterGroup, 0.16, 2.5, 2.35, -52.64, SW_Y + 5.35, -153.2, redShutterMat);
  for (let ri = 0; ri < 9; ri += 1) {
    addBox(kebabMonsterGroup, 0.18, 0.03, 2.32, -52.62, SW_Y + 4.35 + ri * 0.25, -153.2, darkSteelMat);
  }
  // Top wide "NBA 2K24" 4-panel Gaming Lounge collage banner (FIFA + NBA 2K24 + LEVEL UP PS5 + GTA Online, Photo 2 top!)
  const nbaHeaderMat = makeBannerMat(768, 160, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, w, h);
    g.addColorStop(0, '#334155');
    g.addColorStop(0.32, '#1d4ed8');
    g.addColorStop(0.65, '#0f172a');
    g.addColorStop(1, '#1e293b');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    // 4 vertical gaming collage panels
    ctx.fillStyle = 'rgba(226, 232, 240, 0.18)';
    ctx.fillRect(10, 10, 170, 140);
    ctx.fillStyle = 'rgba(59, 130, 246, 0.24)';
    ctx.fillRect(190, 10, 195, 140);
    ctx.fillStyle = 'rgba(248, 250, 252, 0.16)';
    ctx.fillRect(395, 10, 190, 140);
    ctx.fillStyle = 'rgba(15, 23, 42, 0.52)';
    ctx.fillRect(595, 10, 162, 140);
    // Left soccer & basketball accents
    ctx.fillStyle = '#e2e8f0';
    ctx.font = 'italic 900 22px Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('EA FC 24', 95, 134);
    // Bold NBA 2K24 graphic wordmark
    ctx.font = 'italic 900 50px Arial, sans-serif';
    ctx.fillStyle = '#ffffff';
    ctx.fillText('NBA', 240, 136);
    ctx.fillStyle = '#ef4444';
    ctx.fillText('2K', 318, 136);
    ctx.fillStyle = '#38bdf8';
    ctx.fillText('24', 376, 136);
    // Center circular dark "LEVEL UP • PLAYSTATION 5" crest
    ctx.beginPath();
    ctx.arc(388, 66, 40, 0, Math.PI * 2);
    ctx.fillStyle = '#09090b';
    ctx.fill();
    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 13px Arial, sans-serif';
    ctx.fillText('LEVEL UP', 388, 56);
    ctx.font = '700 11px Arial, sans-serif';
    ctx.fillStyle = '#93c5fd';
    ctx.fillText('PLAYSTATION 5', 388, 76);
    // Right GTA Online typography
    ctx.fillStyle = '#f8fafc';
    ctx.font = '900 24px Impact, Arial, sans-serif';
    ctx.fillText('GRAND THEFT', 520, 48);
    ctx.fillText('AUTO', 520, 74);
    ctx.fillStyle = '#ef4444';
    ctx.font = '900 18px Arial, sans-serif';
    ctx.fillText('ONLINE', 520, 96);
    ctx.fillStyle = '#cbd5e1';
    ctx.font = '700 15px Arial, sans-serif';
    ctx.fillText('GAME LOUNGE', 676, 132);
  });
  addBox(kebabMonsterGroup, 0.22, 1.38, 6.95, -48.12, SW_Y + 7.52, -150.95, darkSteelMat);
  addSignPlane(kebabMonsterGroup, 6.82, 1.28, -48.0, SW_Y + 7.52, -150.95, nbaHeaderMat);
  // 4 crisscrossing black Bandung overhead utility cables across L2
  for (const [cy, tilt] of [
    [5.1, 0.08],
    [5.55, 0.14],
    [6.1, -0.06],
    [6.55, 0.11],
  ] as const) {
    const cable = addBox(kebabMonsterGroup, 0.015, 0.015, 7.1, -47.95, SW_Y + cy, -150.95, darkSteelMat);
    cable.rotation.x = tilt;
  }


  const dispose = () => {
    geometries.forEach((g) => g.dispose());
    materials.forEach((m) => m.dispose());
    textures.forEach((t) => t.dispose());
  };

  return { group: kebabMonsterGroup, dispose };
}
