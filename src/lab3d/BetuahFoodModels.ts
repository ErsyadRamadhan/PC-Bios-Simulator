import * as THREE from 'three';
import type { BetuahFoodItemId } from '../store/useLabStore';

export interface HeldBetuahFoodHandle {
  group: THREE.Group;
  setItem: (item: BetuahFoodItemId | null) => void;
  dispose: () => void;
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

/**
 * Builds a realistic procedural 3D Warmindo Betuah food or drink prop
 * (Indomie Goreng Telur, Indomie Rebus Kuah Telur, or Es Teh Manis Jumbo).
 * Origin (0, 0, 0) rests cleanly at the bottom center of the bowl or glass.
 */
export function createBetuahFoodMesh(item: BetuahFoodItemId): THREE.Group {
  const root = new THREE.Group();
  root.name = `BetuahFood_${item}`;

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

    // Clear tall warmindo glass (bottom at y=0, height=0.145m)
    const glassOuter = new THREE.Mesh(
      new THREE.CylinderGeometry(0.043, 0.032, 0.145, 20, 1, false),
      glassMat
    );
    glassOuter.position.y = 0.0725;
    root.add(glassOuter);

    // Amber-brown sweet iced tea fill
    const teaFill = new THREE.Mesh(
      new THREE.CylinderGeometry(0.039, 0.03, 0.112, 18),
      teaMat
    );
    teaFill.position.y = 0.06;
    root.add(teaFill);

    // Translucent ice cubes floating near surface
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

    // Angled red-white drinking straw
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

  // Outer ceramic bowl wall
  const bowlBody = new THREE.Mesh(
    new THREE.CylinderGeometry(topRadius, bottomRadius, bowlH, 24),
    ceramicMat
  );
  bowlBody.position.y = bowlH / 2;
  root.add(bowlBody);

  // Authentic warmindo decorative rim stripe
  const rimRing = new THREE.Mesh(
    new THREE.TorusGeometry(topRadius - 0.001, 0.0045, 8, 28),
    rimStripeMat
  );
  rimRing.rotation.x = Math.PI / 2;
  rimRing.position.y = bowlH - 0.004;
  root.add(rimRing);

  // Noodle bed + broth (for Rebus)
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

  // Mound of wavy yellow Indomie noodles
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

  // Fried egg (Telur mata sapi) or poached egg on top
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

  // Sawi hijau / scallion greens + red chili slices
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

  // Stainless fork (and spoon for Indomie Rebus) resting on the bowl rim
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
 * their ordered Indomie bowl or Es Teh Manis glass in hand while roaming or seated.
 */
export function createHeldBetuahFood(): HeldBetuahFoodHandle {
  const group = new THREE.Group();
  group.name = 'HeldBetuahFoodGroup';
  group.visible = false;

  const variants: Record<BetuahFoodItemId, THREE.Group> = {
    INDOMIE_GORENG: createBetuahFoodMesh('INDOMIE_GORENG'),
    INDOMIE_REBUS: createBetuahFoodMesh('INDOMIE_REBUS'),
    ES_TEH: createBetuahFoodMesh('ES_TEH'),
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
