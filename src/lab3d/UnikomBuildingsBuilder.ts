import * as THREE from 'three';
import {
  buildUnikomMiracleBuilding,
  type MiracleBikeSlot,
  type MiracleCarSlot,
} from './UnikomMiracleBuilder';

export interface UnikomBuildingsOptions {
  groundY: number;
  plazaTileMat?: THREE.Material;
  grassMat?: THREE.Material;
}

export interface UnikomBuildingsHandle {
  group: THREE.Group;
  miracleGroup: THREE.Group;
  smartBuildingGroup: THREE.Group;
  miracleCarSlots: MiracleCarSlot[];
  miracleBikeSlots: MiracleBikeSlot[];
  dispose: () => void;
}

/**
 * Builds 1:1 photo-matched UNIKOM Jl. Dipati Ukur landmark buildings:
 * 1. Gedung Miracle UNIKOM (UnikomMiracleWing, z = -26..-63) — 4-story white
 *    neoclassical campus building with "The MIRACLE" projecting center tower,
 *    vertical dark-glass spine flanked by frosted glass-block columns,
 *    2-column portico with "UNIK[crest]M" 3D sign, 3-square clerestory 4th-floor
 *    windows, and ground-floor BNI / UTV / PASCASARJANA / NO SMOKING AREA signage.
 * 2. Gedung Baru UNIKOM / Smart Building (GedungBaruUnikomSmartBuilding, z = -64..-106) —
 *    polished black-granite base, bowed reflective cyan-teal curtain wall flanked
 *    by 8-story classical white window towers (paired beige pilasters + arched
 *    eyebrow cornices), bowed porte-cochere canopy, rooftop curved teal-glass
 *    pavilion, tiered bonsai topiaries, and blue "IN <<<" totem pylon.
 */
export function buildUnikomCampusBuildings(
  options: UnikomBuildingsOptions
): UnikomBuildingsHandle {
  const { groundY: SW_Y } = options;
  const root = new THREE.Group();
  root.name = 'UnikomCampusBuildingsRoot';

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
    if (name) mesh.name = name;
    mesh.castShadow = castShadow;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  };

  const makeCanvasTex = (
    w: number,
    h: number,
    draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void,
    repeatX = 1,
    repeatY = 1
  ): THREE.CanvasTexture | null => {
    if (typeof document === 'undefined') return null;
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    draw(ctx, w, h);
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
    tex.needsUpdate = true;
    return trackTex(tex);
  };

  // =========================================================================
  // 1. PROCEDURAL ARCHITECTURAL TEXTURES & MATERIALS
  // =========================================================================

  // Cyan-teal reflective curtain wall with sky reflection, floor slabs, mullions & white accent tiles
  const curtainWallTex = makeCanvasTex(512, 1024, (ctx, w, h) => {
    const grad = ctx.createLinearGradient(0, 0, w, h);
    grad.addColorStop(0, '#5fd6ea');
    grad.addColorStop(0.28, '#28a9c8');
    grad.addColorStop(0.55, '#64d5ea');
    grad.addColorStop(0.78, '#1e89a8');
    grad.addColorStop(1, '#185f7a');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Soft diagonal cloud/sky sheen
    ctx.fillStyle = 'rgba(255, 255, 255, 0.16)';
    ctx.beginPath();
    ctx.moveTo(0, h * 0.12);
    ctx.lineTo(w, h * 0.02);
    ctx.lineTo(w, h * 0.24);
    ctx.lineTo(0, h * 0.38);
    ctx.closePath();
    ctx.fill();

    // Lower tree reflection band near ground floor
    const treeRefl = ctx.createLinearGradient(0, h * 0.86, 0, h);
    treeRefl.addColorStop(0, 'rgba(16, 74, 52, 0)');
    treeRefl.addColorStop(1, 'rgba(14, 62, 42, 0.58)');
    ctx.fillStyle = treeRefl;
    ctx.fillRect(0, h * 0.86, w, h * 0.14);

    // 8 floor horizontal spandrel bands + fine sub-mullions
    const floors = 8;
    const floorH = h / floors;
    for (let f = 0; f < floors; f += 1) {
      const fy = f * floorH;
      ctx.fillStyle = 'rgba(10, 48, 68, 0.42)';
      ctx.fillRect(0, fy, w, 12);
      ctx.fillStyle = 'rgba(180, 238, 250, 0.38)';
      ctx.fillRect(0, fy + 12, w, 3);
      // Mid-window transom line
      ctx.fillStyle = 'rgba(16, 68, 92, 0.28)';
      ctx.fillRect(0, fy + floorH * 0.52, w, 3);
    }

    // Vertical mullions
    const cols = 10;
    const colW = w / cols;
    for (let c = 0; c <= cols; c += 1) {
      ctx.fillStyle = 'rgba(12, 54, 76, 0.48)';
      ctx.fillRect(c * colW - 2, 0, 4, h);
    }

    // Subtle white square accent nodes at alternating floor/mullion intersections (Image 2 & 4)
    ctx.fillStyle = 'rgba(244, 249, 255, 0.72)';
    for (let f = 1; f < floors; f += 2) {
      for (let c = 1; c < cols; c += 3) {
        ctx.fillRect(c * colW - 5, f * floorH - 5, 10, 10);
      }
    }
  });

  // Polished dark black/charcoal granite texture for Gedung Baru ground floor
  const blackGraniteTex = makeCanvasTex(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#181c22';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = 'rgba(255,255,255,0.035)';
    for (let i = 0; i < 420; i += 1) {
      const px = (i * 73) % w;
      const py = (i * 137) % h;
      ctx.fillRect(px, py, 2, 2);
    }
    ctx.strokeStyle = 'rgba(0,0,0,0.45)';
    ctx.lineWidth = 2;
    for (let y = 0; y < h; y += 64) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }
    for (let x = 0; x < w; x += 64) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
      ctx.stroke();
    }
  }, 4, 1);

  // Materials
  const whiteStoneMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xf3f5f8, roughness: 0.62, metalness: 0.04 })
  );
  const warmWhiteMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xe9edf2, roughness: 0.66, metalness: 0.04 })
  );
  const beigePilasterMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xd2c3a8, roughness: 0.56, metalness: 0.06 })
  );
  const blackGraniteMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: blackGraniteTex ?? undefined,
      roughness: 0.24,
      metalness: 0.34,
    })
  );
  const cyanCurtainMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: curtainWallTex ?? undefined,
      roughness: 0.14,
      metalness: 0.6,
    })
  );
  const classicWindowMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x62bfd6, roughness: 0.16, metalness: 0.52 })
  );
  const darkMiracleGlassMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x1d2b3a, roughness: 0.14, metalness: 0.62 })
  );
  const rooftopTealGlassMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x4ad0e6,
      transparent: true,
      opacity: 0.58,
      roughness: 0.14,
      metalness: 0.34,
      side: THREE.DoubleSide,
    })
  );
  const canopyMetalMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x484d55, roughness: 0.38, metalness: 0.52 })
  );
  const soffitBronzeMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x6b4d37, roughness: 0.52, metalness: 0.22 })
  );
  const lobbyGlowMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffe4b5,
      emissive: 0xffd28a,
      emissiveIntensity: 0.42,
      roughness: 0.4,
    })
  );
  const unikomBlueMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x0b57b7, roughness: 0.34, metalness: 0.2 })
  );
  const unikomDeepBlueMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x072c64, roughness: 0.42, metalness: 0.26 })
  );
  const bonsaiLeafMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x2f7d32, roughness: 0.78, metalness: 0.02 })
  );
  const bonsaiLeafLightMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x439c46, roughness: 0.74, metalness: 0.02 })
  );
  const trunkMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x4e3c2d, roughness: 0.88, metalness: 0.02 })
  );
  const silverPoleMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xd1d5db, roughness: 0.32, metalness: 0.72 })
  );
  const redFlagMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.65 })
  );
  const plazaMat =
    options.plazaTileMat ??
    trackMat(new THREE.MeshStandardMaterial({ color: 0xdbe1e8, roughness: 0.78 }));
  const grassMat =
    options.grassMat ??
    trackMat(new THREE.MeshStandardMaterial({ color: 0x3f7d38, roughness: 0.88 }));

  const makeBannerMat = (
    bg: string,
    fg: string,
    title: string,
    subtitle?: string,
    subColor = '#fde047',
    w = 512,
    h = 128
  ): THREE.Material => {
    const tex = makeCanvasTex(w, h, (ctx, cw, ch) => {
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, cw, ch);
      ctx.fillStyle = fg;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = `900 ${Math.round(ch * (subtitle ? 0.38 : 0.5))}px sans-serif`;
      ctx.fillText(title, cw * 0.5, subtitle ? ch * 0.38 : ch * 0.5);
      if (subtitle) {
        ctx.fillStyle = subColor;
        ctx.font = `700 ${Math.round(ch * 0.22)}px sans-serif`;
        ctx.fillText(subtitle, cw * 0.5, ch * 0.74);
      }
    });
    return trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        map: tex ?? undefined,
        roughness: 0.42,
        metalness: 0.08,
      })
    );
  };

  // Sculpted tiered bonsai / topiary helper (Images 1, 2, 3, 4, 7, 8)
  const addTieredBonsai = (
    parent: THREE.Object3D,
    x: number,
    y: number,
    z: number,
    scale = 1.0
  ) => {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    const trunk = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.12 * scale, 0.22 * scale, 1.35 * scale, 7)),
      trunkMat
    );
    trunk.position.y = 0.65 * scale;
    trunk.castShadow = true;
    g.add(trunk);

    const pads: [number, number, number, number][] = [
      [0, 1.05, 0.42, 0.88],
      [-0.52, 1.35, -0.18, 0.66],
      [0.48, 1.55, 0.22, 0.62],
      [0.05, 1.95, -0.05, 0.74],
      [-0.22, 2.38, 0.1, 0.48],
    ];
    pads.forEach(([px, py, pz, r], idx) => {
      const pad = new THREE.Mesh(
        trackGeo(new THREE.SphereGeometry(r * scale, 10, 7)),
        idx % 2 === 0 ? bonsaiLeafMat : bonsaiLeafLightMat
      );
      pad.scale.set(1.25, 0.48, 1.25);
      pad.position.set(px * scale, py * scale, pz * scale);
      pad.castShadow = true;
      pad.receiveShadow = true;
      g.add(pad);
    });
    parent.add(g);
  };

  // =========================================================================
  // 2. GEDUNG MIRACLE UNIKOM (UnikomMiracleWing, z = -26.5 .. -63.8)
  //    Delegated to dedicated 1:1 photorealistic UnikomMiracleBuilder
  // =========================================================================
  const miracleHandle = buildUnikomMiracleBuilding({
    groundY: SW_Y,
    grassMat,
  });
  const miracleGroup = miracleHandle.group;
  root.add(miracleGroup);

  // =========================================================================
  // 3. GEDUNG BARU UNIKOM / SMART BUILDING (z = -64 .. -106)
  //    Photo-matched 1:1 to Images 1, 2, 3, 4, 5
  // =========================================================================
  const smartGroup = new THREE.Group();
  smartGroup.name = 'GedungBaruUnikomSmartBuilding';

  const smartCenterZ = -85.0;
  const baseH = 5.4;
  const upperFloors = 8;
  const upperFloorH = 3.625;
  const mainTowerTopY = baseH + upperFloors * upperFloorH; // 34.4m above SW_Y

  // Wide elevated front plaza & driveway apron
  addBox(smartGroup, 14.5, 0.16, 43.0, -54.2, SW_Y - 0.08, smartCenterZ, plazaMat);

  // --- 3A. BLACK POLISHED GRANITE GROUND FLOOR BASE (y = 0 .. 5.4, Images 1, 2, 4) ---
  addBox(
    smartGroup,
    22.0,
    baseH,
    41.0,
    -67.5,
    SW_Y + baseH * 0.5,
    smartCenterZ,
    blackGraniteMat,
    'UnikomSmartBuildingGraniteBase',
    true
  );
  // Crisp white horizontal belt-course separating black granite base from upper 8-floor tower
  addBox(smartGroup, 22.8, 0.48, 41.6, -67.3, SW_Y + baseH + 0.12, smartCenterZ, whiteStoneMat);

  // Tall vertical floor-to-ceiling tinted lobby windows in the black granite piers (Images 1, 2, 4)
  for (const wz of [-66.5, -69.5, -72.5, -75.5, -94.5, -97.5, -100.5, -103.5]) {
    addBox(smartGroup, 0.24, 4.15, 1.85, -56.45, SW_Y + 2.55, wz, darkMiracleGlassMat);
  }
  // Recessed central main lobby glass doors + warm golden lobby ceiling glow
  addBox(smartGroup, 0.28, 4.3, 12.4, -56.4, SW_Y + 2.25, smartCenterZ, darkMiracleGlassMat);
  addBox(smartGroup, 0.4, 0.4, 11.4, -56.2, SW_Y + 4.05, smartCenterZ, lobbyGlowMat);

  // --- 3B. GRAND BOWED PORTE-COCHERE ENTRANCE CANOPY (Images 1, 2, 3, 4) ---
  const porticoSegs = 8;
  const porticoSpanZ = 16.4;
  const porticoStartZ = smartCenterZ - porticoSpanZ * 0.5;
  for (let i = 0; i < porticoSegs; i += 1) {
    const tm = (i + 0.5) / porticoSegs;
    const pz = porticoStartZ + tm * porticoSpanZ;
    const segLen = porticoSpanZ / porticoSegs + 0.14;
    const bowX = Math.sin(tm * Math.PI) * 1.65;
    const frontEdgeX = -51.4 + bowX;
    const depth = Math.abs(frontEdgeX - -56.6);
    addBox(
      smartGroup,
      depth,
      0.72,
      segLen,
      (frontEdgeX + -56.6) * 0.5,
      SW_Y + 4.65,
      pz,
      canopyMetalMat,
      undefined,
      true
    );
    addBox(
      smartGroup,
      depth - 0.35,
      0.16,
      segLen - 0.04,
      (frontEdgeX + -56.6) * 0.5 - 0.1,
      SW_Y + 4.24,
      pz,
      soffitBronzeMat
    );
  }
  // Twin wide dark-granite/bronze porte-cochere support columns
  for (const cz of [-79.2, -90.8]) {
    addBox(smartGroup, 0.95, 4.25, 1.25, -51.6, SW_Y + 2.125, cz, soffitBronzeMat, undefined, true);
  }

  // --- 3C. LEFT & RIGHT 8-STORY CLASSICAL WHITE FRAMING TOWERS (Images 1, 2, 4, 5) ---
  const buildClassicalSideTower = (towerCenterZ: number, isSouthSide: boolean) => {
    const towerW = 19.0;
    const towerD = 6.0;
    const towerH = upperFloors * upperFloorH;
    const towerX = -66.0;
    addBox(
      smartGroup,
      towerW,
      towerH,
      towerD,
      towerX,
      SW_Y + baseH + towerH * 0.5,
      towerCenterZ,
      whiteStoneMat,
      undefined,
      true
    );
    // Crown parapet
    addBox(
      smartGroup,
      towerW + 0.5,
      0.75,
      towerD + 0.5,
      towerX,
      SW_Y + mainTowerTopY + 0.35,
      towerCenterZ,
      whiteStoneMat
    );

    const eastFaceX = towerX + towerW * 0.5; // -56.5
    for (let f = 0; f < upperFloors; f += 1) {
      const fy = SW_Y + baseH + f * upperFloorH;
      // Recessed sky-blue window
      addBox(smartGroup, 0.24, 1.95, 3.05, eastFaceX + 0.04, fy + 1.72, towerCenterZ, classicWindowMat);
      // Paired beige fluted pilasters flanking the window (Images 1, 2, 4)
      for (const pz of [towerCenterZ - 1.95, towerCenterZ + 1.95]) {
        addBox(smartGroup, 0.42, 2.35, 0.46, eastFaceX + 0.18, fy + 1.78, pz, beigePilasterMat);
      }
      // Curved / cambered white eyebrow cornice pediment above each window
      addBox(smartGroup, 0.52, 0.22, 4.45, eastFaceX + 0.22, fy + 2.98, towerCenterZ, whiteStoneMat);
      addBox(smartGroup, 0.56, 0.16, 2.6, eastFaceX + 0.24, fy + 3.16, towerCenterZ, warmWhiteMat);
      // Crisp sill
      addBox(smartGroup, 0.48, 0.18, 4.45, eastFaceX + 0.2, fy + 0.62, towerCenterZ, warmWhiteMat);

      // Side-facing windows on South (+Z) or North (-Z) return wall (Image 2)
      const sideFaceZ = isSouthSide ? towerCenterZ + towerD * 0.5 : towerCenterZ - towerD * 0.5;
      const sideSign = isSouthSide ? 1 : -1;
      for (const sx of [-60.5, -66.5]) {
        addBox(
          smartGroup,
          2.6,
          1.9,
          0.22,
          sx,
          fy + 1.72,
          sideFaceZ + sideSign * 0.04,
          classicWindowMat
        );
        addBox(
          smartGroup,
          3.4,
          0.2,
          0.38,
          sx,
          fy + 2.92,
          sideFaceZ + sideSign * 0.16,
          whiteStoneMat
        );
      }
    }
  };

  buildClassicalSideTower(-67.5, true);
  buildClassicalSideTower(-102.5, false);

  // --- 3D. CENTER BOWED CYAN-TEAL CURTAIN WALL (z = -70.5 .. -99.5, Images 1, 2, 4, 5) ---
  const curtainH = upperFloors * upperFloorH;
  // Core structural volume behind curtain wall (preserves UnikomSmartBuildingTowerCore name)
  addBox(
    smartGroup,
    18.0,
    curtainH,
    29.0,
    -68.0,
    SW_Y + baseH + curtainH * 0.5,
    smartCenterZ,
    cyanCurtainMat,
    'UnikomSmartBuildingTowerCore',
    true
  );

  // Left & Right flat recessed glass wings (z = -70.5..-77.5 and -92.5..-99.5)
  addBox(smartGroup, 0.35, curtainH, 7.0, -58.4, SW_Y + baseH + curtainH * 0.5, -74.0, cyanCurtainMat);
  addBox(smartGroup, 0.35, curtainH, 7.0, -58.4, SW_Y + baseH + curtainH * 0.5, -96.0, cyanCurtainMat);
  // Top white parapet beam above flat wings
  addBox(smartGroup, 1.2, 0.72, 7.2, -58.4, SW_Y + mainTowerTopY + 0.36, -74.0, whiteStoneMat);
  addBox(smartGroup, 1.2, 0.72, 7.2, -58.4, SW_Y + mainTowerTopY + 0.36, -96.0, whiteStoneMat);

  // Bowed Central Glass Drum (z = -77.5 .. -92.5, curving outward to x = -54.8)
  const bowSegs = 10;
  const bowSpanZ = 15.0;
  const bowStartZ = -92.5;
  for (let i = 0; i < bowSegs; i += 1) {
    const tm = (i + 0.5) / bowSegs;
    const segZ = bowStartZ + tm * bowSpanZ;
    const segLen = bowSpanZ / bowSegs + 0.16;
    const bowX = Math.sin(tm * Math.PI) * 3.5;
    const panelX = -58.3 + bowX;

    addBox(
      smartGroup,
      0.38,
      curtainH,
      segLen,
      panelX,
      SW_Y + baseH + curtainH * 0.5,
      segZ,
      cyanCurtainMat
    );
    // White roof parapet beam tracing the bowed arc
    addBox(
      smartGroup,
      1.1,
      0.72,
      segLen + 0.08,
      panelX - 0.3,
      SW_Y + mainTowerTopY + 0.36,
      segZ,
      whiteStoneMat
    );

    // Signature Rooftop Curved Teal-Glass Canopy Pavilion (Images 1, 2, 4, 5)
    const canopyDepth = Math.abs(panelX - -65.0) + 1.4;
    const canopyCenterX = (panelX + -65.0) * 0.5 + 0.4;
    const canopyY = SW_Y + mainTowerTopY + 3.6 + Math.sin(tm * Math.PI) * 0.65;
    addBox(
      smartGroup,
      canopyDepth,
      0.14,
      segLen + 0.1,
      canopyCenterX,
      canopyY,
      segZ,
      rooftopTealGlassMat
    );
    // White steel roof rib & slender perimeter column
    addBox(
      smartGroup,
      canopyDepth + 0.25,
      0.24,
      0.2,
      canopyCenterX,
      canopyY - 0.14,
      segZ - segLen * 0.46,
      whiteStoneMat
    );
    if (i % 2 === 0) {
      addBox(
        smartGroup,
        0.24,
        3.6,
        0.24,
        panelX - 0.35,
        SW_Y + mainTowerTopY + 1.85,
        segZ,
        whiteStoneMat
      );
    }
  }
  // Rooftop glass canopy wings extending over the flat glass sections too (Image 5)
  for (const wz of [-74.0, -96.0]) {
    addBox(smartGroup, 7.6, 0.14, 6.8, -62.0, SW_Y + mainTowerTopY + 3.55, wz, rooftopTealGlassMat);
    addBox(smartGroup, 0.24, 3.5, 0.24, -58.6, SW_Y + mainTowerTopY + 1.8, wz, whiteStoneMat);
  }

  // Setback Upper Penthouse / Auditorium behind rooftop glass canopy (Image 5)
  addBox(
    smartGroup,
    13.5,
    6.4,
    33.0,
    -71.5,
    SW_Y + mainTowerTopY + 3.2,
    smartCenterZ,
    whiteStoneMat,
    undefined,
    true
  );
  addBox(
    smartGroup,
    14.0,
    0.55,
    33.6,
    -71.5,
    SW_Y + mainTowerTopY + 6.5,
    smartCenterZ,
    warmWhiteMat
  );
  // Subtle rooftop crown UNIKOM sign facing Kampus Dago (+Z) & Jl. Dipati Ukur (+X)
  const smartCrownMat = makeBannerMat(
    '#072c64',
    '#ffffff',
    'UNIKOM',
    'SMART BUILDING • JL. DIPATI UKUR',
    '#fde047',
    768,
    192
  );
  const smartCrownEast = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(16.0, 3.6)), smartCrownMat);
  smartCrownEast.position.set(-64.65, SW_Y + mainTowerTopY + 4.4, smartCenterZ);
  smartCrownEast.rotation.y = Math.PI / 2;
  smartGroup.add(smartCrownEast);

  const smartCrownSouth = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(11.0, 2.8)), smartCrownMat);
  smartCrownSouth.position.set(-71.5, SW_Y + mainTowerTopY + 4.4, -68.4);
  smartGroup.add(smartCrownSouth);

  // --- 3E. STREETFRONT LANDSCAPING, BONSAI TOPIARIES, "IN <<<" PYLON & FLAGPOLES ---
  // Left & Right front garden beds with manicured tiered bonsai shrubs (Images 1, 2, 3, 4)
  for (const [bedZ, bedLen] of [
    [-70.5, 11.0],
    [-99.5, 11.0],
  ] as const) {
    addBox(smartGroup, 2.2, 0.36, bedLen, -49.8, SW_Y + 0.18, bedZ, blackGraniteMat);
    addBox(smartGroup, 1.85, 0.4, bedLen - 0.35, -49.8, SW_Y + 0.21, bedZ, grassMat);
  }
  for (const bz of [-66.5, -70.5, -74.2, -95.8, -99.5, -103.5]) {
    addTieredBonsai(smartGroup, -49.8, SW_Y + 0.38, bz, 0.92);
  }

  // Iconic Blue UNIKOM "IN <<<" Totem Pylon at driveway entrance (Image 3)
  addBox(smartGroup, 0.72, 0.42, 0.96, -47.9, SW_Y + 0.21, -76.2, canopyMetalMat);
  addBox(smartGroup, 0.52, 2.55, 0.86, -47.9, SW_Y + 1.65, -76.2, unikomBlueMat, 'UnikomMonumentSign', true);
  const inPylonMat = makeBannerMat('#0b57b7', '#ffffff', 'UNIKOM', 'IN <<<', '#fde047', 256, 512);
  const inPylonFace = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.82, 2.35)), inPylonMat);
  inPylonFace.position.set(-47.62, SW_Y + 1.65, -76.2);
  inPylonFace.rotation.y = Math.PI / 2;
  smartGroup.add(inPylonFace);

  // 2 Flagpoles on North side of entrance (Images 2 & 4)
  for (let i = 0; i < 2; i += 1) {
    const fz = -95.8 - i * 1.8;
    const pole = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.04, 0.06, 8.6, 8)),
      silverPoleMat
    );
    pole.position.set(-48.6, SW_Y + 4.3, fz);
    smartGroup.add(pole);
    if (i === 0) {
      addBox(smartGroup, 0.04, 0.36, 1.15, -48.6, SW_Y + 8.32, fz - 0.58, redFlagMat);
      addBox(smartGroup, 0.04, 0.36, 1.15, -48.6, SW_Y + 7.96, fz - 0.58, whiteStoneMat);
    } else {
      addBox(smartGroup, 0.04, 0.68, 1.1, -48.6, SW_Y + 8.12, fz - 0.55, unikomDeepBlueMat);
    }
  }

  root.add(smartGroup);

  return {
    group: root,
    miracleGroup,
    smartBuildingGroup: smartGroup,
    miracleCarSlots: miracleHandle.carSlots,
    miracleBikeSlots: miracleHandle.bikeSlots,
    dispose: () => {
      miracleHandle.dispose();
      for (const g of geometries) g.dispose();
      for (const m of materials) m.dispose();
      for (const t of textures) t.dispose();
    },
  };
}
