import * as THREE from 'three';
import type { BetuahFoodItemId } from '../store/useLabStore';

export interface HeldBetuahFoodHandle {
  group: THREE.Group;
  setItem: (item: BetuahFoodItemId | null) => void;
  dispose: () => void;
}

export interface HeldBetuahOrderSlipHandle {
  group: THREE.Group;
  setState: (visible: boolean, filled: boolean) => void;
  dispose: () => void;
}

export function createBetuahOrderSlipTexture(filled: boolean): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 360;
  let ctx: CanvasRenderingContext2D | null = null;
  try {
    ctx = canvas.getContext('2d');
  } catch {
    ctx = null;
  }
  if (!ctx) return null;

  // Warm lined notebook/nota paper base
  ctx.fillStyle = '#FFFDF4';
  ctx.fillRect(0, 0, 256, 360);

  // Subtle top red header bar ("WARMINDO BETUAH")
  ctx.fillStyle = '#991B1B';
  ctx.fillRect(0, 0, 256, 38);
  ctx.fillStyle = '#FDE68A';
  ctx.font = 'bold 14px "Segoe UI", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('NOTA PESANAN BETUAH', 128, 24);

  // Nama & No. Meja blank lines
  ctx.strokeStyle = '#64748B';
  ctx.lineWidth = 1.2;
  ctx.fillStyle = '#1E293B';
  ctx.font = 'bold 11px "Segoe UI", sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('Nama:', 14, 58);
  ctx.beginPath();
  ctx.moveTo(56, 60);
  ctx.lineTo(156, 60);
  ctx.stroke();

  ctx.fillText('Meja:', 164, 58);
  ctx.beginPath();
  ctx.moveTo(200, 60);
  ctx.lineTo(242, 60);
  ctx.stroke();

  // Outer ruled table frame
  const tableTop = 74;
  const tableLeft = 14;
  const tableW = 228;
  const rowH = 26;
  const rows = 9;
  const tableH = rowH * rows;

  ctx.fillStyle = '#FEF3C7';
  ctx.fillRect(tableLeft, tableTop, tableW, rowH);

  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(tableLeft, tableTop, tableW, tableH);

  // Vertical column dividers (No | Menu | Qty)
  const col1 = tableLeft + 26;
  const col2 = tableLeft + 182;
  ctx.beginPath();
  ctx.moveTo(col1, tableTop);
  ctx.lineTo(col1, tableTop + tableH);
  ctx.moveTo(col2, tableTop);
  ctx.lineTo(col2, tableTop + tableH);
  ctx.stroke();

  // Horizontal ruled table rows
  for (let r = 1; r < rows; r++) {
    const y = tableTop + r * rowH;
    ctx.strokeStyle = r === 1 ? '#334155' : '#94A3B8';
    ctx.lineWidth = r === 1 ? 1.4 : 1;
    ctx.beginPath();
    ctx.moveTo(tableLeft, y);
    ctx.lineTo(tableLeft + tableW, y);
    ctx.stroke();
  }

  // Table headers
  ctx.fillStyle = '#7F1D1D';
  ctx.font = 'bold 10px "Segoe UI", sans-serif';
  ctx.fillText('No', tableLeft + 6, tableTop + 17);
  ctx.fillText('Menu Pesanan', col1 + 8, tableTop + 17);
  ctx.fillText('Qty', col2 + 12, tableTop + 17);

  // Row numbers
  ctx.fillStyle = '#64748B';
  ctx.font = '10px "Segoe UI", sans-serif';
  for (let r = 1; r < rows; r++) {
    ctx.fillText(String(r), tableLeft + 9, tableTop + r * rowH + 17);
  }

  if (filled) {
    // Blue ballpoint handwritten entries when slip is filled
    ctx.fillStyle = '#1D4ED8';
    ctx.font = 'italic bold 11px "Segoe UI", sans-serif';
    ctx.fillText('Pelanggan', 59, 57);
    ctx.fillText('#04', 206, 57);
    const sampleRows = [
      ['Indomie Goreng', '1x'],
      ['Es Teh Manis', '1x'],
      ['Pedas / Telur', 'OK'],
    ];
    sampleRows.forEach(([label, qty], idx) => {
      const y = tableTop + (idx + 1) * rowH + 17;
      ctx.fillText(label, col1 + 7, y);
      ctx.fillText(qty, col2 + 12, y);
    });
    // Blue checkmark stamp at bottom right
    ctx.strokeStyle = '#1D4ED8';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(192, 330);
    ctx.lineTo(204, 342);
    ctx.lineTo(232, 316);
    ctx.stroke();
  }

  // Footer note line
  ctx.fillStyle = '#475569';
  ctx.font = '10px "Segoe UI", sans-serif';
  ctx.fillText('Serahkan ke Kasir · Diantar < 30 dtk', 14, 336);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}

function disposeObjectTree(root: THREE.Object3D): void {
  const geometries = new Set<THREE.BufferGeometry>();
  const materials = new Set<THREE.Material>();
  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (mesh.geometry) geometries.add(mesh.geometry);
    if (mesh.material) {
      if (Array.isArray(mesh.material)) {
        mesh.material.forEach((m) => materials.add(m));
      } else {
        materials.add(mesh.material);
      }
    }
  });
  geometries.forEach((g) => g.dispose());
  materials.forEach((m) => m.dispose());
}

function buildColdBottleMesh(
  root: THREE.Group,
  spec: {
    liquidColor: number;
    liquidOpacity: number;
    capColor: number;
    labelColor: number;
    labelStripeColor: number;
    tall?: boolean;
  }
): THREE.Group {
  const bodyH = spec.tall ? 0.135 : 0.115;
  const radius = spec.tall ? 0.032 : 0.03;

  const bottleShellMat = new THREE.MeshStandardMaterial({
    color: 0xf0f9ff,
    transparent: true,
    opacity: 0.34,
    roughness: 0.1,
    metalness: 0.08,
  });
  const liquidMat = new THREE.MeshStandardMaterial({
    color: spec.liquidColor,
    transparent: spec.liquidOpacity < 1,
    opacity: spec.liquidOpacity,
    roughness: 0.22,
    metalness: 0.04,
  });
  const capMat = new THREE.MeshStandardMaterial({
    color: spec.capColor,
    roughness: 0.38,
  });
  const labelMat = new THREE.MeshStandardMaterial({
    color: spec.labelColor,
    roughness: 0.42,
  });
  const stripeMat = new THREE.MeshStandardMaterial({
    color: spec.labelStripeColor,
    roughness: 0.4,
  });

  // Lower bottle body
  const shell = new THREE.Mesh(
    new THREE.CylinderGeometry(radius, radius * 0.96, bodyH, 18),
    bottleShellMat
  );
  shell.position.y = bodyH / 2;
  root.add(shell);

  // Chilled beverage fill inside bottle
  const liquid = new THREE.Mesh(
    new THREE.CylinderGeometry(radius - 0.0025, radius * 0.92, bodyH * 0.88, 16),
    liquidMat
  );
  liquid.position.y = (bodyH * 0.88) / 2 + 0.004;
  root.add(liquid);

  // Tapered bottle shoulder
  const shoulder = new THREE.Mesh(
    new THREE.CylinderGeometry(radius * 0.42, radius, 0.042, 18),
    bottleShellMat
  );
  shoulder.position.y = bodyH + 0.021;
  root.add(shoulder);

  // Neck + screw cap
  const neck = new THREE.Mesh(
    new THREE.CylinderGeometry(radius * 0.42, radius * 0.42, 0.014, 14),
    bottleShellMat
  );
  neck.position.y = bodyH + 0.049;
  root.add(neck);

  const cap = new THREE.Mesh(
    new THREE.CylinderGeometry(radius * 0.46, radius * 0.46, 0.018, 14),
    capMat
  );
  cap.position.y = bodyH + 0.062;
  root.add(cap);

  // Wrap-around beverage brand label + accent stripe
  const label = new THREE.Mesh(
    new THREE.CylinderGeometry(radius + 0.001, radius + 0.001, bodyH * 0.44, 18, 1, true),
    labelMat
  );
  label.position.y = bodyH * 0.54;
  root.add(label);

  const stripe = new THREE.Mesh(
    new THREE.CylinderGeometry(radius + 0.0014, radius + 0.0014, bodyH * 0.12, 18, 1, true),
    stripeMat
  );
  stripe.position.y = bodyH * 0.68;
  root.add(stripe);

  return root;
}

/**
 * Builds a realistic procedural 3D Warmindo Betuah food or chilled fridge drink prop.
 * Origin (0, 0, 0) rests cleanly at the bottom center of the bowl, plate, glass, or bottle.
 */
export function createBetuahFoodMesh(item: BetuahFoodItemId): THREE.Group {
  const root = new THREE.Group();
  root.name = `BetuahFood_${item}`;

  if (item === 'TEH_PUCUK') {
    return buildColdBottleMesh(root, {
      liquidColor: 0x7c2d12,
      liquidOpacity: 0.9,
      capColor: 0x451a03,
      labelColor: 0x16a34a,
      labelStripeColor: 0xfacc15,
    });
  }

  if (item === 'AIR_MINERAL') {
    return buildColdBottleMesh(root, {
      liquidColor: 0xbae6fd,
      liquidOpacity: 0.48,
      capColor: 0x0284c7,
      labelColor: 0x0369a1,
      labelStripeColor: 0xf8fafc,
      tall: true,
    });
  }

  if (item === 'FLORIDINA') {
    return buildColdBottleMesh(root, {
      liquidColor: 0xf97316,
      liquidOpacity: 0.92,
      capColor: 0xea580c,
      labelColor: 0xf59e0b,
      labelStripeColor: 0xfef08a,
    });
  }

  if (item === 'KOPI_BOTOL') {
    return buildColdBottleMesh(root, {
      liquidColor: 0x4b2c20,
      liquidOpacity: 0.96,
      capColor: 0x1c1917,
      labelColor: 0xd6b88e,
      labelStripeColor: 0x78350f,
    });
  }

  if (item === 'ES_TEH') {
    const glassMat = new THREE.MeshStandardMaterial({
      color: 0xe8f4fd,
      transparent: true,
      opacity: 0.42,
      roughness: 0.12,
      metalness: 0.06,
    });
    const teaMat = new THREE.MeshStandardMaterial({
      color: 0x8f3f0c,
      transparent: true,
      opacity: 0.88,
      roughness: 0.18,
      metalness: 0.04,
    });
    const iceMat = new THREE.MeshStandardMaterial({
      color: 0xe0f2fe,
      transparent: true,
      opacity: 0.72,
      roughness: 0.08,
      metalness: 0.05,
    });
    const strawMat = new THREE.MeshStandardMaterial({
      color: 0xdc2626,
      roughness: 0.42,
    });
    const strawStripeMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.42,
    });

    const glassOuter = new THREE.Mesh(
      new THREE.CylinderGeometry(0.043, 0.032, 0.145, 20, 1, false),
      glassMat
    );
    glassOuter.position.y = 0.0725;
    root.add(glassOuter);

    const teaFill = new THREE.Mesh(
      new THREE.CylinderGeometry(0.039, 0.03, 0.112, 18),
      teaMat
    );
    teaFill.position.y = 0.06;
    root.add(teaFill);

    const iceGeo = new THREE.BoxGeometry(0.019, 0.018, 0.019);
    const iceOffsets: Array<[number, number, number, number]> = [
      [-0.012, 0.112, 0.006, 0.35],
      [0.013, 0.115, -0.008, -0.45],
      [0.0, 0.109, -0.013, 0.8],
    ];
    for (const [ix, iy, iz, rot] of iceOffsets) {
      const cube = new THREE.Mesh(iceGeo, iceMat);
      cube.position.set(ix, iy, iz);
      cube.rotation.set(rot * 0.4, rot, rot * 0.3);
      root.add(cube);
    }

    const strawGroup = new THREE.Group();
    strawGroup.position.set(0.012, 0.02, -0.004);
    strawGroup.rotation.z = -0.18;
    const strawBody = new THREE.Mesh(
      new THREE.CylinderGeometry(0.0036, 0.0036, 0.185, 10),
      strawMat
    );
    strawBody.position.y = 0.0925;
    strawGroup.add(strawBody);
    const strawBand = new THREE.Mesh(
      new THREE.CylinderGeometry(0.0039, 0.0039, 0.018, 10),
      strawStripeMat
    );
    strawBand.position.y = 0.155;
    strawGroup.add(strawBand);
    root.add(strawGroup);

    return root;
  }

  if (item === 'NASI_GORENG') {
    const plateMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.24 });
    const rimMat = new THREE.MeshStandardMaterial({ color: 0x991b1b, roughness: 0.3 });
    const riceMat = new THREE.MeshStandardMaterial({ color: 0xc2782e, roughness: 0.78 });
    const eggWhiteMat = new THREE.MeshStandardMaterial({ color: 0xfffbeb, roughness: 0.35 });
    const eggYolkMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.24 });
    const cucumberMat = new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.45 });
    const tomatoMat = new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.35 });
    const kerupukMat = new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.72 });
    const metalMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.26, metalness: 0.85 });

    const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.116, 0.072, 0.024, 24), plateMat);
    plate.position.y = 0.012;
    root.add(plate);

    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.114, 0.004, 8, 28), rimMat);
    rim.rotation.x = Math.PI / 2;
    rim.position.y = 0.023;
    root.add(rim);

    // Golden-brown fried rice dome
    const rice = new THREE.Mesh(new THREE.SphereGeometry(0.074, 16, 12), riceMat);
    rice.scale.set(1.12, 0.52, 1.05);
    rice.position.set(-0.006, 0.026, 0);
    root.add(rice);

    // Sunny fried egg on top
    const eggW = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.035, 0.006, 16), eggWhiteMat);
    eggW.position.set(0.012, 0.06, -0.004);
    root.add(eggW);
    const eggY = new THREE.Mesh(new THREE.SphereGeometry(0.014, 12, 10), eggYolkMat);
    eggY.scale.set(1, 0.55, 1);
    eggY.position.set(0.014, 0.064, -0.004);
    root.add(eggY);

    // Cucumber slices, tomato wedges & kerupuk
    for (const [cx, cz] of [
      [-0.065, 0.036],
      [-0.052, 0.052],
    ] as const) {
      const cuc = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.005, 12), cucumberMat);
      cuc.position.set(cx, 0.028, cz);
      root.add(cuc);
    }
    const tom = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.008, 0.014), tomatoMat);
    tom.position.set(-0.066, 0.029, -0.028);
    root.add(tom);

    const kerupuk = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.024, 0.005, 10), kerupukMat);
    kerupuk.position.set(0.068, 0.034, 0.024);
    kerupuk.rotation.z = -0.32;
    root.add(kerupuk);

    const spoon = new THREE.Mesh(new THREE.BoxGeometry(0.01, 0.003, 0.145), metalMat);
    spoon.position.set(0.058, 0.03, 0.032);
    spoon.rotation.set(0.16, -0.35, 0);
    root.add(spoon);

    return root;
  }

  // Indomie Goreng (shallower wide ceramic plate/bowl) or Indomie Rebus (deeper warmindo rooster bowl)
  const isRebus = item === 'INDOMIE_REBUS';
  const bowlH = isRebus ? 0.072 : 0.052;
  const topRadius = isRebus ? 0.092 : 0.104;
  const bottomRadius = isRebus ? 0.05 : 0.058;

  const ceramicMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    roughness: 0.25,
    metalness: 0.05,
  });
  const rimStripeMat = new THREE.MeshStandardMaterial({
    color: isRebus ? 0xb91c1c : 0x0046a8,
    roughness: 0.3,
  });
  const noodleMat = new THREE.MeshStandardMaterial({
    color: isRebus ? 0xfacc15 : 0xd99b26,
    roughness: 0.62,
  });
  const eggWhiteMat = new THREE.MeshStandardMaterial({
    color: 0xfffbeb,
    roughness: 0.35,
  });
  const eggYolkMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    roughness: 0.24,
  });
  const greenMat = new THREE.MeshStandardMaterial({
    color: 0x16a34a,
    roughness: 0.55,
  });
  const chiliMat = new THREE.MeshStandardMaterial({
    color: 0xdc2626,
    roughness: 0.4,
  });
  const metalMat = new THREE.MeshStandardMaterial({
    color: 0xcbd5e1,
    roughness: 0.26,
    metalness: 0.85,
  });

  const bowlBody = new THREE.Mesh(
    new THREE.CylinderGeometry(topRadius, bottomRadius, bowlH, 24),
    ceramicMat
  );
  bowlBody.position.y = bowlH / 2;
  root.add(bowlBody);

  const rimRing = new THREE.Mesh(
    new THREE.TorusGeometry(topRadius - 0.001, 0.0045, 8, 28),
    rimStripeMat
  );
  rimRing.rotation.x = Math.PI / 2;
  rimRing.position.y = bowlH - 0.004;
  root.add(rimRing);

  const contentY = bowlH - 0.008;
  if (isRebus) {
    const brothMat = new THREE.MeshStandardMaterial({
      color: 0xd97706,
      transparent: true,
      opacity: 0.84,
      roughness: 0.16,
    });
    const broth = new THREE.Mesh(
      new THREE.CylinderGeometry(topRadius - 0.008, topRadius - 0.012, 0.01, 22),
      brothMat
    );
    broth.position.y = contentY - 0.002;
    root.add(broth);
  }

  const noodleBase = new THREE.Mesh(
    new THREE.CylinderGeometry(topRadius - 0.014, topRadius - 0.022, 0.016, 18),
    noodleMat
  );
  noodleBase.position.y = contentY;
  root.add(noodleBase);

  const strandGeo = new THREE.TorusGeometry(0.022, 0.0048, 6, 14);
  const strandCoords: Array<[number, number, number]> = [
    [-0.028, 0.008, -0.015],
    [0.024, 0.009, 0.012],
    [0.002, 0.011, -0.026],
    [-0.016, 0.01, 0.024],
    [0.032, 0.007, -0.018],
    [-0.034, 0.007, 0.012],
  ];
  for (const [sx, sy, sz] of strandCoords) {
    const strand = new THREE.Mesh(strandGeo, noodleMat);
    strand.position.set(sx, contentY + sy, sz);
    strand.rotation.set(Math.PI / 2 + sy * 8, sx * 12, sz * 15);
    root.add(strand);
  }

  const eggWhite = new THREE.Mesh(
    new THREE.CylinderGeometry(0.032, 0.034, 0.006, 16),
    eggWhiteMat
  );
  eggWhite.position.set(0.018, contentY + 0.013, -0.008);
  eggWhite.scale.set(1.12, 1, 0.92);
  root.add(eggWhite);

  const eggYolk = new THREE.Mesh(
    new THREE.SphereGeometry(0.0145, 14, 10),
    eggYolkMat
  );
  eggYolk.position.set(0.02, contentY + 0.017, -0.008);
  eggYolk.scale.set(1, 0.55, 1);
  root.add(eggYolk);

  const leafGeo = new THREE.BoxGeometry(0.022, 0.004, 0.014);
  const greenOffsets: Array<[number, number, number]> = isRebus
    ? [
        [-0.032, contentY + 0.014, 0.014],
        [-0.018, contentY + 0.014, -0.026],
        [-0.04, contentY + 0.013, -0.006],
      ]
    : [
        [-0.026, contentY + 0.015, 0.018],
        [-0.01, contentY + 0.015, 0.028],
      ];
  for (const [gx, gy, gz] of greenOffsets) {
    const leaf = new THREE.Mesh(leafGeo, greenMat);
    leaf.position.set(gx, gy, gz);
    leaf.rotation.y = gx * 24;
    root.add(leaf);
  }

  const chiliGeo = new THREE.CylinderGeometry(0.0055, 0.0055, 0.003, 8);
  const chiliOffsets: Array<[number, number, number]> = [
    [-0.012, contentY + 0.016, 0.006],
    [0.005, contentY + 0.016, 0.024],
    [-0.028, contentY + 0.015, -0.012],
  ];
  for (const [cx, cy, cz] of chiliOffsets) {
    const chili = new THREE.Mesh(chiliGeo, chiliMat);
    chili.position.set(cx, cy, cz);
    root.add(chili);
  }

  const fork = new THREE.Mesh(
    new THREE.BoxGeometry(0.009, 0.003, 0.145),
    metalMat
  );
  fork.position.set(-0.045, bowlH + 0.008, 0.028);
  fork.rotation.set(0.24, 0.36, 0);
  root.add(fork);

  if (isRebus) {
    const spoonHandle = new THREE.Mesh(
      new THREE.BoxGeometry(0.008, 0.003, 0.135),
      metalMat
    );
    spoonHandle.position.set(0.052, bowlH + 0.008, 0.022);
    spoonHandle.rotation.set(0.26, -0.34, 0);
    root.add(spoonHandle);
  }

  return root;
}

/**
 * First-person handheld rig attached to the player camera so the user sees
 * their ordered meal or chilled fridge drink in hand while roaming or seated.
 */
export function createHeldBetuahFood(): HeldBetuahFoodHandle {
  const group = new THREE.Group();
  group.name = 'HeldBetuahFoodGroup';
  group.visible = false;

  const variants: Record<BetuahFoodItemId, THREE.Group> = {
    INDOMIE_GORENG: createBetuahFoodMesh('INDOMIE_GORENG'),
    INDOMIE_REBUS: createBetuahFoodMesh('INDOMIE_REBUS'),
    NASI_GORENG: createBetuahFoodMesh('NASI_GORENG'),
    ES_TEH: createBetuahFoodMesh('ES_TEH'),
    TEH_PUCUK: createBetuahFoodMesh('TEH_PUCUK'),
    AIR_MINERAL: createBetuahFoodMesh('AIR_MINERAL'),
    FLORIDINA: createBetuahFoodMesh('FLORIDINA'),
    KOPI_BOTOL: createBetuahFoodMesh('KOPI_BOTOL'),
  };

  for (const mesh of Object.values(variants)) {
    mesh.visible = false;
    group.add(mesh);
  }

  const setItem = (item: BetuahFoodItemId | null) => {
    group.visible = item !== null;
    (Object.keys(variants) as BetuahFoodItemId[]).forEach((key) => {
      variants[key].visible = key === item;
    });
  };

  return {
    group,
    setItem,
    dispose: () => {
      for (const mesh of Object.values(variants)) {
        disposeObjectTree(mesh);
      }
    },
  };
}

/**
 * First-person handheld ruled-table order slip + mini wooden backing board + blue ballpoint pen.
 */
export function createHeldBetuahOrderSlip(): HeldBetuahOrderSlipHandle {
  const group = new THREE.Group();
  group.name = 'HeldBetuahOrderSlipGroup';
  group.visible = false;

  const boardMat = new THREE.MeshStandardMaterial({
    color: 0x8b5a2b,
    roughness: 0.72,
    metalness: 0.06,
  });
  const clipMat = new THREE.MeshStandardMaterial({
    color: 0x94a3b8,
    roughness: 0.28,
    metalness: 0.82,
  });
  const blankTex = createBetuahOrderSlipTexture(false);
  const filledTex = createBetuahOrderSlipTexture(true);

  const paperMat = new THREE.MeshStandardMaterial({
    color: 0xfffdf4,
    map: blankTex ?? undefined,
    roughness: 0.85,
    metalness: 0.02,
  });
  const penBodyMat = new THREE.MeshStandardMaterial({
    color: 0x1d4ed8,
    roughness: 0.35,
    metalness: 0.12,
  });
  const penTipMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    roughness: 0.25,
    metalness: 0.85,
  });

  // Compact warmindo clipboard backing
  const board = new THREE.Mesh(new THREE.BoxGeometry(0.148, 0.008, 0.205), boardMat);
  group.add(board);

  // Metal top clip
  const clip = new THREE.Mesh(new THREE.BoxGeometry(0.058, 0.012, 0.02), clipMat);
  clip.position.set(0, 0.008, -0.088);
  group.add(clip);

  // Lined-table paper sheet resting flat on top of clipboard
  const paper = new THREE.Mesh(new THREE.PlaneGeometry(0.132, 0.184), paperMat);
  paper.rotation.x = -Math.PI / 2;
  paper.position.set(0, 0.0052, 0.004);
  group.add(paper);

  // Blue ballpoint pen resting along the right edge
  const penGroup = new THREE.Group();
  penGroup.position.set(0.062, 0.012, 0.01);
  penGroup.rotation.y = -0.14;
  const penBarrel = new THREE.Mesh(
    new THREE.CylinderGeometry(0.0045, 0.0045, 0.138, 10),
    penBodyMat
  );
  penBarrel.rotation.x = Math.PI / 2;
  penGroup.add(penBarrel);
  const penTip = new THREE.Mesh(
    new THREE.ConeGeometry(0.0044, 0.018, 10),
    penTipMat
  );
  penTip.rotation.x = -Math.PI / 2;
  penTip.position.z = -0.078;
  penGroup.add(penTip);
  group.add(penGroup);

  let lastFilled = false;
  const setState = (visible: boolean, filled: boolean) => {
    group.visible = visible;
    if (filled !== lastFilled) {
      lastFilled = filled;
      paperMat.map = (filled ? filledTex : blankTex) ?? null;
      paperMat.needsUpdate = true;
    }
  };

  return {
    group,
    setState,
    dispose: () => {
      disposeObjectTree(group);
      blankTex?.dispose();
      filledTex?.dispose();
    },
  };
}
