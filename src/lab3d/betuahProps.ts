import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {
  BETUAH_L1_ETALASE_FRONT,
  BETUAH_L1_ETALASE_SIDE,
  BETUAH_L1_HEIGHT,
  BETUAH_L1_KERIPIK_RACK,
  BETUAH_L1_KULKAS,
  BETUAH_L1_RIGHT_TABLE,
  BETUAH_L2_FLOOR_Y,
  type RectFurnitureSpec,
} from './betuahLayout';
import type { BetuahPropTexturePack } from './betuahPropTextures';

export interface BetuahPropContext {
  trackGeo: <T extends THREE.BufferGeometry>(geo: T) => T;
  trackMat: <T extends THREE.Material>(mat: T) => T;
  addBox: (
    parent: THREE.Object3D,
    w: number,
    h: number,
    d: number,
    x: number,
    y: number,
    z: number,
    mat: THREE.Material
  ) => THREE.Mesh;
  propTex: BetuahPropTexturePack;
  mats: {
    metalChromeMat: THREE.MeshStandardMaterial;
    darkMetalMat: THREE.MeshStandardMaterial;
    ceramicWhiteMat: THREE.MeshStandardMaterial;
    woodBrownMat: THREE.MeshStandardMaterial;
    darkWoodMat: THREE.MeshStandardMaterial;
    etalaseYellowMat: THREE.MeshStandardMaterial;
    kulkasBlueMat: THREE.MeshStandardMaterial;
    baksoPlasticMat: THREE.MeshStandardMaterial;
    yellowBandWallMat: THREE.MeshStandardMaterial;
    glassMat: THREE.MeshPhysicalMaterial;
  };
}

/**
 * Builds a closed 3D puffed pillow-pouch BufferGeometry centered at origin.
 * Top and bottom seams taper thin while the center bulges smoothly.
 */
export function createPillowPouchGeometry(
  width: number,
  height: number,
  maxDepth: number,
  segX = 6,
  segY = 8,
  flatBack = false
): THREE.BufferGeometry {
  const cols = segX + 1;
  const rows = segY + 1;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (const side of [1, -1]) {
    const baseVertex = positions.length / 3;
    for (let iy = 0; iy < rows; iy++) {
      const v = iy / segY;
      const y = (v - 0.5) * height;
      // Flat top/bottom seal bands (0..0.12 and 0.88..1.0)
      const vCore = Math.max(0, Math.min(1, (v - 0.08) / 0.84));
      const yBulge = Math.sin(vCore * Math.PI);
      for (let ix = 0; ix < cols; ix++) {
        const u = ix / segX;
        const x = (u - 0.5) * width;
        const xBulge = flatBack ? Math.sin(u * Math.PI) : 0.25 + 0.75 * Math.sin(u * Math.PI);
        const z = flatBack
          ? side > 0
            ? 0.002 + maxDepth * yBulge * xBulge
            : 0
          : side * (0.0018 + maxDepth * 0.5 * yBulge * xBulge);
        positions.push(x, y, z);
        uvs.push(side > 0 ? u : 1 - u, v);
      }
    }

    for (let iy = 0; iy < segY; iy++) {
      for (let ix = 0; ix < segX; ix++) {
        const a = baseVertex + iy * cols + ix;
        const b = a + 1;
        const c = a + cols;
        const d = c + 1;
        if (side > 0) {
          indices.push(a, b, c, b, d, c);
        } else {
          indices.push(a, c, b, b, c, d);
        }
      }
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Curved double-sided pillow overlay strip for sharp brand packaging prints.
 */
function createPouchFrontBackOverlayGeo(
  width: number,
  height: number,
  maxDepth: number,
  segX = 4,
  segY = 6
): THREE.BufferGeometry {
  const cols = segX + 1;
  const rows = segY + 1;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (const side of [1, -1]) {
    const baseVertex = positions.length / 3;
    for (let iy = 0; iy < rows; iy++) {
      const v = iy / segY;
      const y = (v - 0.5) * height;
      const vCore = Math.max(0, Math.min(1, (v - 0.08) / 0.84));
      const yBulge = Math.sin(vCore * Math.PI);
      for (let ix = 0; ix < cols; ix++) {
        const u = ix / segX;
        const x = (u - 0.5) * width;
        const xBulge = 0.25 + 0.75 * Math.sin(u * Math.PI);
        const z = side * (0.0028 + (maxDepth * 0.5) * yBulge * xBulge);
        positions.push(x, y, z);
        uvs.push(side > 0 ? u : 1 - u, v);
      }
    }
    for (let iy = 0; iy < segY; iy++) {
      for (let ix = 0; ix < segX; ix++) {
        const a = baseVertex + iy * cols + ix;
        const b = a + 1;
        const c = a + cols;
        const d = c + 1;
        if (side > 0) {
          indices.push(a, b, c, b, d, c);
        } else {
          indices.push(a, c, b, b, c, d);
        }
      }
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

export function createPetBottleGeometry(radius: number, height: number): THREE.LatheGeometry {
  const pts = [
    new THREE.Vector2(0, 0),
    new THREE.Vector2(radius * 0.88, 0),
    new THREE.Vector2(radius * 0.98, height * 0.06),
    new THREE.Vector2(radius, height * 0.22),
    new THREE.Vector2(radius * 0.92, height * 0.34),
    new THREE.Vector2(radius * 0.86, height * 0.44),
    new THREE.Vector2(radius * 0.98, height * 0.56),
    new THREE.Vector2(radius * 0.96, height * 0.7),
    new THREE.Vector2(radius * 0.65, height * 0.82),
    new THREE.Vector2(radius * 0.36, height * 0.9),
    new THREE.Vector2(radius * 0.4, height * 0.96),
    new THREE.Vector2(radius * 0.32, height),
    new THREE.Vector2(0, height),
  ];
  return new THREE.LatheGeometry(pts, 14);
}

export function createSodaCanGeometry(radius: number, height: number): THREE.LatheGeometry {
  const pts = [
    new THREE.Vector2(0, 0),
    new THREE.Vector2(radius * 0.78, 0),
    new THREE.Vector2(radius * 0.98, height * 0.08),
    new THREE.Vector2(radius, height * 0.86),
    new THREE.Vector2(radius * 0.84, height * 0.96),
    new THREE.Vector2(radius * 0.88, height),
    new THREE.Vector2(0, height),
  ];
  return new THREE.LatheGeometry(pts, 14);
}

export function createJarBodyGeometry(radius: number, height: number): THREE.LatheGeometry {
  const pts = [
    new THREE.Vector2(0, 0),
    new THREE.Vector2(radius * 0.92, 0),
    new THREE.Vector2(radius, height * 0.08),
    new THREE.Vector2(radius, height * 0.28),
    new THREE.Vector2(radius * 0.95, height * 0.32),
    new THREE.Vector2(radius, height * 0.36),
    new THREE.Vector2(radius, height * 0.62),
    new THREE.Vector2(radius * 0.95, height * 0.66),
    new THREE.Vector2(radius, height * 0.7),
    new THREE.Vector2(radius * 0.98, height * 0.86),
    new THREE.Vector2(radius * 0.84, height * 0.94),
    new THREE.Vector2(radius * 0.84, height),
  ];
  return new THREE.LatheGeometry(pts, 16);
}

export function createWokGeometry(radius: number, depth: number): THREE.LatheGeometry {
  const pts: THREE.Vector2[] = [new THREE.Vector2(0, 0)];
  const steps = 8;
  for (let i = 1; i <= steps; i++) {
    const t = i / steps;
    const r = radius * Math.sin(t * (Math.PI / 2));
    const y = depth * (1 - Math.cos(t * (Math.PI / 2)));
    pts.push(new THREE.Vector2(r, y));
  }
  pts.push(new THREE.Vector2(radius * 1.04, depth * 1.04));
  return new THREE.LatheGeometry(pts, 20);
}

export function createAshtrayGeometry(radius: number, height: number): THREE.LatheGeometry {
  const pts = [
    new THREE.Vector2(0, 0),
    new THREE.Vector2(radius * 0.88, 0),
    new THREE.Vector2(radius, height),
    new THREE.Vector2(radius * 0.82, height),
    new THREE.Vector2(radius * 0.72, height * 0.28),
    new THREE.Vector2(0, height * 0.28),
  ];
  return new THREE.LatheGeometry(pts, 14);
}

function createLpgCylinderGeometry(radius: number, height: number): THREE.LatheGeometry {
  const pts = [
    new THREE.Vector2(0, 0),
    new THREE.Vector2(radius * 0.72, 0),
    new THREE.Vector2(radius * 0.72, height * 0.14),
    new THREE.Vector2(radius * 0.96, height * 0.28),
    new THREE.Vector2(radius, height * 0.56),
    new THREE.Vector2(radius * 0.94, height * 0.8),
    new THREE.Vector2(radius * 0.55, height * 0.92),
    new THREE.Vector2(radius * 0.28, height * 0.96),
    new THREE.Vector2(radius * 0.28, height),
  ];
  return new THREE.LatheGeometry(pts, 16);
}

/**
 * 1. Overhead hanging drink sachets (rencengan minuman sachet realistis)
 */
export function buildRealisticHangingSachets(ctx: BetuahPropContext): THREE.Group {
  const { trackGeo, trackMat, addBox, propTex, mats } = ctx;
  const hangingSachetsGroup = new THREE.Group();
  hangingSachetsGroup.name = 'BetuahL1HangingSachets';

  const railY = 2.52;
  const frontRailZ = BETUAH_L1_ETALASE_FRONT.z + 0.14;
  const sideRailX = BETUAH_L1_ETALASE_SIDE.x + 0.14;

  // Tubular chrome rails + elbow joint + ceiling suspension rods
  const frontRail = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.012, 0.012, 5.2, 10)),
    mats.metalChromeMat
  );
  frontRail.rotation.z = Math.PI / 2;
  frontRail.position.set(37.52, railY, frontRailZ);
  hangingSachetsGroup.add(frontRail);

  const sideRail = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.012, 0.012, 5.42, 10)),
    mats.metalChromeMat
  );
  sideRail.rotation.x = Math.PI / 2;
  sideRail.position.set(sideRailX, railY, -2.31);
  hangingSachetsGroup.add(sideRail);

  const rodLen = BETUAH_L1_HEIGHT - railY;
  const rodCy = (BETUAH_L1_HEIGHT + railY) / 2;
  for (const [rx, rz] of [
    [35.1, frontRailZ],
    [37.55, frontRailZ],
    [sideRailX, frontRailZ],
    [sideRailX, -2.25],
    [sideRailX, -4.85],
  ]) {
    addBox(hangingSachetsGroup, 0.014, rodLen, 0.014, rx, rodCy, rz, mats.darkMetalMat);
  }

  interface SachetStripSlot {
    x: number;
    z: number;
    rotY: number;
    stripIdx: number;
  }
  const sachetStrips: SachetStripSlot[] = [];
  for (let i = 0; i < 24; i++) {
    sachetStrips.push({
      x: 35.12 + i * 0.2,
      z: frontRailZ,
      rotY: ((i % 5) - 2) * 0.032,
      stripIdx: i,
    });
  }
  for (let i = 0; i < 25; i++) {
    sachetStrips.push({
      x: sideRailX,
      z: -4.82 + i * 0.2,
      rotY: Math.PI / 2 + ((i % 5) - 2) * 0.032,
      stripIdx: i + 24,
    });
  }

  const brandPalette = [
    0xf97316, // Nutrisari
    0x27150c, // Kapal Api
    0xb91c1c, // Good Day
    0x15803d, // Milo
    0x9333ea, // Pop Ice
    0xfacc15, // Extra Joss
    0xd97706, // Teh Sisri
    0xf1f5f9, // White Koffie
  ];

  interface SachetInstancePlacement {
    x: number;
    y: number;
    z: number;
    rotY: number;
    brandIdx: number;
    bodyColor: number;
  }
  const sachetPlacements: SachetInstancePlacement[] = [];
  for (const strip of sachetStrips) {
    const sachetCount = 4 + ((strip.stripIdx * 7) % 3);
    const brandIdx = strip.stripIdx % brandPalette.length;
    for (let k = 0; k < sachetCount; k++) {
      sachetPlacements.push({
        x: strip.x,
        y: railY - 0.095 - k * 0.13,
        z: strip.z,
        rotY: strip.rotY,
        brandIdx,
        bodyColor: brandPalette[brandIdx],
      });
    }
  }

  const sachetClipGeo = trackGeo(new THREE.BoxGeometry(0.028, 0.044, 0.03));
  const sachetBodyGeo = trackGeo(createPillowPouchGeometry(0.118, 0.124, 0.024, 6, 8));
  const sachetPrintGeo = trackGeo(createPouchFrontBackOverlayGeo(0.114, 0.12, 0.0255, 4, 6));
  const sachetCrimpGeo = trackGeo(new THREE.BoxGeometry(0.12, 0.011, 0.008));

  const sachetBodyMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.22,
      metalness: 0.3,
    })
  );

  const sachetClipsMesh = new THREE.InstancedMesh(
    sachetClipGeo,
    mats.darkMetalMat,
    sachetStrips.length
  );
  sachetClipsMesh.name = 'BetuahSachetClips';

  const sachetBodyMesh = new THREE.InstancedMesh(
    sachetBodyGeo,
    sachetBodyMat,
    sachetPlacements.length
  );
  sachetBodyMesh.name = 'BetuahSachetPouches';

  const sachetCrimpMesh = new THREE.InstancedMesh(
    sachetCrimpGeo,
    mats.metalChromeMat,
    sachetPlacements.length * 2
  );
  sachetCrimpMesh.name = 'BetuahSachetCrimps';

  const dummy = new THREE.Object3D();
  const tempColor = new THREE.Color();

  for (const [idx, strip] of sachetStrips.entries()) {
    dummy.position.set(strip.x, railY - 0.015, strip.z);
    dummy.rotation.set(0, strip.rotY, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    sachetClipsMesh.setMatrixAt(idx, dummy.matrix);
  }
  sachetClipsMesh.instanceMatrix.needsUpdate = true;
  sachetClipsMesh.computeBoundingBox();
  sachetClipsMesh.computeBoundingSphere();

  const placementsByBrand: SachetInstancePlacement[][] = Array.from(
    { length: propTex.sachetMaps.length },
    () => []
  );

  for (const [idx, item] of sachetPlacements.entries()) {
    placementsByBrand[item.brandIdx].push(item);

    dummy.position.set(item.x, item.y, item.z);
    dummy.rotation.set(0, item.rotY, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    sachetBodyMesh.setMatrixAt(idx, dummy.matrix);
    sachetBodyMesh.setColorAt(idx, tempColor.setHex(item.bodyColor));

    // Top & bottom serrated heat-seal crimps
    dummy.position.set(item.x, item.y + 0.059, item.z);
    dummy.updateMatrix();
    sachetCrimpMesh.setMatrixAt(idx * 2, dummy.matrix);

    dummy.position.set(item.x, item.y - 0.059, item.z);
    dummy.updateMatrix();
    sachetCrimpMesh.setMatrixAt(idx * 2 + 1, dummy.matrix);
  }
  sachetBodyMesh.instanceMatrix.needsUpdate = true;
  if (sachetBodyMesh.instanceColor) sachetBodyMesh.instanceColor.needsUpdate = true;
  sachetBodyMesh.computeBoundingBox();
  sachetBodyMesh.computeBoundingSphere();

  sachetCrimpMesh.instanceMatrix.needsUpdate = true;
  sachetCrimpMesh.computeBoundingBox();
  sachetCrimpMesh.computeBoundingSphere();

  hangingSachetsGroup.add(sachetClipsMesh, sachetBodyMesh, sachetCrimpMesh);

  // Per-brand printed wrapper overlays
  for (let b = 0; b < placementsByBrand.length; b++) {
    const items = placementsByBrand[b];
    if (items.length === 0) continue;
    const tex = propTex.sachetMaps[b];
    const printMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: tex ? 0xffffff : brandPalette[b],
        map: tex ?? undefined,
        roughness: 0.24,
        metalness: 0.22,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1,
      })
    );
    const printMesh = new THREE.InstancedMesh(sachetPrintGeo, printMat, items.length);
    printMesh.name = `BetuahSachetPrint_${b}`;
    for (const [k, item] of items.entries()) {
      dummy.position.set(item.x, item.y, item.z);
      dummy.rotation.set(0, item.rotY, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      printMesh.setMatrixAt(k, dummy.matrix);
    }
    printMesh.instanceMatrix.needsUpdate = true;
    printMesh.computeBoundingBox();
    printMesh.computeBoundingSphere();
    hangingSachetsGroup.add(printMesh);
  }

  return hangingSachetsGroup;
}

/**
 * 2. Open L-shaped Etalase Makanan with 13 GN metal pans & sculpted Indonesian lauk
 */
export function buildRealisticEtalaseMakanan(ctx: BetuahPropContext): THREE.Group {
  const { trackGeo, trackMat, addBox, propTex, mats } = ctx;
  const etalaseGroup = new THREE.Group();
  etalaseGroup.name = 'BetuahL1EtalaseMakanan';

  const buildEtalaseCounter = (spec: RectFurnitureSpec, alongX: boolean): void => {
    addBox(etalaseGroup, spec.width, 0.86, spec.depth, spec.x, 0.43, spec.z, mats.etalaseYellowMat);
    addBox(etalaseGroup, spec.width, 0.04, spec.depth, spec.x, 0.88, spec.z, mats.metalChromeMat);

    if (alongX) {
      addBox(
        etalaseGroup,
        spec.width - 0.04,
        0.055,
        0.035,
        spec.x,
        0.928,
        spec.z - (spec.depth / 2 - 0.03),
        mats.metalChromeMat
      );
      addBox(
        etalaseGroup,
        spec.width - 0.04,
        0.055,
        0.035,
        spec.x,
        0.928,
        spec.z + (spec.depth / 2 - 0.03),
        mats.metalChromeMat
      );
    } else {
      addBox(
        etalaseGroup,
        0.035,
        0.055,
        spec.depth - 0.04,
        spec.x - (spec.width / 2 - 0.03),
        0.928,
        spec.z,
        mats.metalChromeMat
      );
      addBox(
        etalaseGroup,
        0.035,
        0.055,
        spec.depth - 0.04,
        spec.x + (spec.width / 2 - 0.03),
        0.928,
        spec.z,
        mats.metalChromeMat
      );
    }
  };
  buildEtalaseCounter(BETUAH_L1_ETALASE_FRONT, true);
  buildEtalaseCounter(BETUAH_L1_ETALASE_SIDE, false);

  // Crisp menu strip banner along the South yellow front fascia
  const menuStripMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: propTex.etalaseMenuStripMap ?? undefined,
      roughness: 0.48,
      metalness: 0.05,
    })
  );
  const frontStrip = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(4.4, 0.24)), menuStripMat);
  frontStrip.position.set(
    BETUAH_L1_ETALASE_FRONT.x,
    0.58,
    BETUAH_L1_ETALASE_FRONT.z + BETUAH_L1_ETALASE_FRONT.depth / 2 + 0.004
  );
  etalaseGroup.add(frontStrip);

  // Shared sculpted food geometries
  const chickenLegGeo = trackGeo(new THREE.ConeGeometry(0.048, 0.145, 9));
  const chickenBoneGeo = trackGeo(new THREE.CylinderGeometry(0.011, 0.012, 0.055, 8));
  const serundengGeo = trackGeo(new THREE.DodecahedronGeometry(0.022, 0));
  const rendangChunkGeo = trackGeo(new THREE.DodecahedronGeometry(0.046, 0));
  const chiliSliceGeo = trackGeo(new THREE.CylinderGeometry(0.012, 0.012, 0.008, 8));
  const eggWholeGeo = trackGeo(new THREE.SphereGeometry(0.042, 12, 10));
  const fishBodyGeo = trackGeo(new THREE.SphereGeometry(0.05, 10, 8));
  const fishTailGeo = trackGeo(new THREE.ConeGeometry(0.036, 0.06, 5));
  const perkedelGeo = trackGeo(new THREE.CylinderGeometry(0.044, 0.046, 0.028, 12));
  const tofuBlockGeo = trackGeo(new THREE.BoxGeometry(0.056, 0.036, 0.056));
  const leafyClusterGeo = trackGeo(new THREE.DodecahedronGeometry(0.038, 0));
  const carrotCoinGeo = trackGeo(new THREE.CylinderGeometry(0.018, 0.018, 0.01, 10));
  const orekBitGeo = trackGeo(new THREE.BoxGeometry(0.026, 0.018, 0.022));
  const peanutGeo = trackGeo(new THREE.SphereGeometry(0.011, 6, 5));
  const ladleBowlGeo = trackGeo(
    new THREE.SphereGeometry(0.038, 10, 8, 0, Math.PI * 2, Math.PI * 0.45, Math.PI * 0.55)
  );
  const handleBarGeo = trackGeo(new THREE.BoxGeometry(0.016, 0.006, 0.2));

  const sauceMats = propTex.dishSauceMaps.map((map, i) =>
    trackMat(
      new THREE.MeshStandardMaterial({
        color: map ? 0xffffff : [0x5c2c16, 0xb91c1c, 0xd97706, 0x15803d, 0x78350f][i],
        map: map ?? undefined,
        roughness: 0.28,
        metalness: 0.08,
      })
    )
  );

  const matChickenGold = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.52, metalness: 0.04 })
  );
  const matSerundeng = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.72 })
  );
  const matRendang = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x3b180b, roughness: 0.38, metalness: 0.08 })
  );
  const matBaladoRed = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.3, metalness: 0.08 })
  );
  const matEggWhite = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xfef9c3, roughness: 0.4 })
  );
  const matFishBrown = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x713f12, roughness: 0.46, metalness: 0.06 })
  );
  const matPerkedel = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.58 })
  );
  const matTofuGolden = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xfde047, roughness: 0.52 })
  );
  const matTempe = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.62 })
  );
  const matLeafDark = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x166534, roughness: 0.68 })
  );
  const matLeafBright = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.64 })
  );
  const matCarrot = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.48 })
  );

  const addMetalFoodTray = (
    cx: number,
    cz: number,
    panW: number,
    panD: number,
    dishIndex: number,
    spoonAlongX: boolean
  ): void => {
    const trayGroup = new THREE.Group();
    trayGroup.name = 'BetuahEtalaseMetalTray';

    const wallT = 0.022;
    const panH = 0.085;
    const panBaseY = 0.9;
    const panWallCy = panBaseY + panH / 2;
    const lipY = panBaseY + panH;

    addBox(trayGroup, panW - 0.03, 0.016, panD - 0.03, cx, panBaseY + 0.01, cz, mats.darkMetalMat);
    addBox(trayGroup, panW, panH, wallT, cx, panWallCy, cz - (panD - wallT) / 2, mats.metalChromeMat);
    addBox(trayGroup, panW, panH, wallT, cx, panWallCy, cz + (panD - wallT) / 2, mats.metalChromeMat);
    addBox(trayGroup, wallT, panH, panD - wallT * 2, cx - (panW - wallT) / 2, panWallCy, cz, mats.metalChromeMat);
    addBox(trayGroup, wallT, panH, panD - wallT * 2, cx + (panW - wallT) / 2, panWallCy, cz, mats.metalChromeMat);

    addBox(trayGroup, panW + 0.048, 0.012, 0.028, cx, lipY, cz - panD / 2 - 0.008, mats.metalChromeMat);
    addBox(trayGroup, panW + 0.048, 0.012, 0.028, cx, lipY, cz + panD / 2 + 0.008, mats.metalChromeMat);
    addBox(trayGroup, 0.028, 0.012, panD + 0.016, cx - panW / 2 - 0.008, lipY, cz, mats.metalChromeMat);
    addBox(trayGroup, 0.028, 0.012, panD + 0.016, cx + panW / 2 + 0.008, lipY, cz, mats.metalChromeMat);

    const dishType = dishIndex % 7;
    const sauceIdx = [2, 0, 1, 1, 2, 3, 4][dishType];
    addBox(trayGroup, panW - 0.06, 0.042, panD - 0.06, cx, 0.942, cz, sauceMats[sauceIdx]);

    const innerSpanX = panW - 0.14;
    const innerSpanZ = panD - 0.14;

    if (dishType === 0) {
      // Ayam Goreng Lengkuas + serundeng crumbs
      for (let i = 0; i < 6; i++) {
        const col = i % 3;
        const row = Math.floor(i / 3);
        const fx = cx - innerSpanX * 0.42 + col * innerSpanX * 0.42;
        const fz = cz - innerSpanZ * 0.28 + row * innerSpanZ * 0.54;
        const piece = new THREE.Group();
        piece.position.set(fx, 0.985, fz);
        piece.rotation.y = 0.45 + i * 0.55;
        const drum = new THREE.Mesh(chickenLegGeo, matChickenGold);
        drum.rotation.z = Math.PI / 2;
        piece.add(drum);
        const bone = new THREE.Mesh(chickenBoneGeo, mats.ceramicWhiteMat);
        bone.rotation.z = Math.PI / 2;
        bone.position.set(0.068, 0.006, 0);
        piece.add(bone);
        trayGroup.add(piece);

        const crumb = new THREE.Mesh(serundengGeo, matSerundeng);
        crumb.position.set(fx + 0.03, 0.972, fz - 0.03);
        trayGroup.add(crumb);
      }
    } else if (dishType === 1) {
      // Rendang Sapi + red chili slices + lime leaf bits
      for (let r = 0; r < 3; r++) {
        for (let c = 0; c < 3; c++) {
          const fx = cx - innerSpanX / 2 + (c / 2) * innerSpanX + ((r % 2) - 0.5) * 0.02;
          const fz = cz - innerSpanZ / 2 + (r / 2) * innerSpanZ;
          const chunk = new THREE.Mesh(rendangChunkGeo, matRendang);
          chunk.scale.set(1.15, 0.78, 0.95);
          chunk.rotation.y = r + c;
          chunk.position.set(fx, 0.986, fz);
          trayGroup.add(chunk);

          if ((r + c) % 2 === 0) {
            const chili = new THREE.Mesh(chiliSliceGeo, matBaladoRed);
            chili.position.set(fx + 0.02, 1.01, fz);
            trayGroup.add(chili);
          } else {
            const leaf = new THREE.Mesh(chiliSliceGeo, matLeafDark);
            leaf.scale.set(1.4, 0.6, 0.7);
            leaf.position.set(fx - 0.015, 1.01, fz + 0.01);
            trayGroup.add(leaf);
          }
        }
      }
    } else if (dishType === 2) {
      // Telur Balado
      for (let r = 0; r < 3; r++) {
        for (let c = 0; c < 3; c++) {
          const fx = cx - innerSpanX / 2 + (c / 2) * innerSpanX;
          const fz = cz - innerSpanZ / 2 + (r / 2) * innerSpanZ;
          const egg = new THREE.Mesh(eggWholeGeo, (r + c) % 3 === 0 ? matEggWhite : matBaladoRed);
          egg.scale.set(1.22, 0.74, 0.92);
          egg.rotation.y = (r + c) * 0.4;
          egg.position.set(fx, 0.988, fz);
          trayGroup.add(egg);
        }
      }
    } else if (dishType === 3) {
      // Ikan Goreng / Tongkol Balado
      for (let i = 0; i < 4; i++) {
        const col = i % 2;
        const row = Math.floor(i / 2);
        const fx = cx - innerSpanX * 0.25 + col * innerSpanX * 0.5;
        const fz = cz - innerSpanZ * 0.26 + row * innerSpanZ * 0.52;
        const fish = new THREE.Group();
        fish.position.set(fx, 0.985, fz);
        fish.rotation.y = col === 0 ? 0.25 : -0.35;
        const body = new THREE.Mesh(fishBodyGeo, matFishBrown);
        body.scale.set(1.75, 0.55, 0.72);
        fish.add(body);
        const tail = new THREE.Mesh(fishTailGeo, matFishBrown);
        tail.rotation.z = -Math.PI / 2;
        tail.scale.set(0.45, 1, 1.2);
        tail.position.set(0.095, 0, 0);
        fish.add(tail);
        const garnish = new THREE.Mesh(chiliSliceGeo, matBaladoRed);
        garnish.position.set(-0.02, 0.028, 0);
        fish.add(garnish);
        trayGroup.add(fish);
      }
    } else if (dishType === 4) {
      // Perkedel & Tahu / Tempe Goreng
      for (let r = 0; r < 3; r++) {
        for (let c = 0; c < 3; c++) {
          const fx = cx - innerSpanX / 2 + (c / 2) * innerSpanX;
          const fz = cz - innerSpanZ / 2 + (r / 2) * innerSpanZ;
          const isTofu = (r + c) % 2 === 1;
          const mesh = new THREE.Mesh(
            isTofu ? tofuBlockGeo : perkedelGeo,
            isTofu ? matTofuGolden : matPerkedel
          );
          mesh.rotation.y = (r + c) * 0.35;
          mesh.position.set(fx, 0.98, fz);
          trayGroup.add(mesh);
        }
      }
    } else if (dishType === 5) {
      // Sayur Daun Singkong & Capcay
      for (let r = 0; r < 3; r++) {
        for (let c = 0; c < 4; c++) {
          const fx = cx - innerSpanX / 2 + (c / 3) * innerSpanX;
          const fz = cz - innerSpanZ / 2 + (r / 2) * innerSpanZ;
          const leaf = new THREE.Mesh(leafyClusterGeo, (r + c) % 2 === 0 ? matLeafDark : matLeafBright);
          leaf.scale.set(1.2, 0.62, 1.1);
          leaf.position.set(fx, 0.98, fz);
          trayGroup.add(leaf);
          if (c % 2 === 0) {
            const carrot = new THREE.Mesh(carrotCoinGeo, matCarrot);
            carrot.position.set(fx + 0.02, 1.0, fz);
            trayGroup.add(carrot);
          }
        }
      }
    } else {
      // Orek Tempe & Teri Kacang
      for (let r = 0; r < 4; r++) {
        for (let c = 0; c < 4; c++) {
          const fx = cx - innerSpanX / 2 + (c / 3) * innerSpanX;
          const fz = cz - innerSpanZ / 2 + (r / 3) * innerSpanZ;
          const bit = new THREE.Mesh(orekBitGeo, (r + c) % 4 === 0 ? matBaladoRed : matTempe);
          bit.rotation.y = r + c;
          bit.position.set(fx, 0.974, fz);
          trayGroup.add(bit);
          if ((r + c) % 2 === 1) {
            const nut = new THREE.Mesh(peanutGeo, matSerundeng);
            nut.position.set(fx + 0.015, 0.985, fz - 0.01);
            trayGroup.add(nut);
          }
        }
      }
    }

    // Serving utensil (curved ladle or stainless tongs)
    if (dishIndex % 2 === 0) {
      const utensil = new THREE.Group();
      utensil.position.set(
        spoonAlongX ? cx + panW * 0.18 : cx,
        1.005,
        spoonAlongX ? cz + panD * 0.16 : cz - panD * 0.16
      );
      utensil.rotation.y = spoonAlongX ? 0.35 : 1.25;
      const handle = new THREE.Mesh(handleBarGeo, mats.metalChromeMat);
      handle.rotation.x = -0.18;
      utensil.add(handle);
      const bowl = new THREE.Mesh(ladleBowlGeo, mats.metalChromeMat);
      bowl.position.set(0, -0.014, -0.1);
      utensil.add(bowl);
      trayGroup.add(utensil);
    }

    etalaseGroup.add(trayGroup);
  };

  for (let i = 0; i < 7; i++) {
    const trayX = 35.34 + i * 0.72;
    addMetalFoodTray(trayX, BETUAH_L1_ETALASE_FRONT.z, 0.58, 0.56, i, false);
    if (i < 6) {
      addBox(
        etalaseGroup,
        0.025,
        0.055,
        BETUAH_L1_ETALASE_FRONT.depth - 0.1,
        trayX + 0.36,
        0.928,
        BETUAH_L1_ETALASE_FRONT.z,
        mats.metalChromeMat
      );
    }
  }

  for (let i = 0; i < 6; i++) {
    const trayZ = -4.65 + i * 0.8;
    addMetalFoodTray(BETUAH_L1_ETALASE_SIDE.x, trayZ, 0.56, 0.62, i + 7, true);
    if (i < 5) {
      addBox(
        etalaseGroup,
        BETUAH_L1_ETALASE_SIDE.width - 0.1,
        0.055,
        0.025,
        BETUAH_L1_ETALASE_SIDE.x,
        0.928,
        trayZ + 0.4,
        mats.metalChromeMat
      );
    }
  }

  return etalaseGroup;
}

/**
 * 3. Realistic 4-tier Rak Keripik & Toples Kerupuk
 */
export function buildRealisticKeripikRack(ctx: BetuahPropContext): THREE.Group {
  const { trackGeo, trackMat, addBox, propTex, mats } = ctx;
  const keripikRackGroup = new THREE.Group();
  keripikRackGroup.name = 'BetuahL1KeripikRack';
  keripikRackGroup.position.set(BETUAH_L1_KERIPIK_RACK.x, 0, BETUAH_L1_KERIPIK_RACK.z);

  const rackD = BETUAH_L1_KERIPIK_RACK.width;
  const rackW = BETUAH_L1_KERIPIK_RACK.depth;
  const rackH = 1.44;

  const rackFrameMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.34, metalness: 0.36 })
  );
  const jarGlassMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xf8fafc,
      transparent: true,
      opacity: 0.32,
      roughness: 0.12,
      metalness: 0.04,
      depthWrite: false,
    })
  );
  const kerupukWhiteMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xfef9c3, roughness: 0.68, metalness: 0.02 })
  );
  const kerupukOrangeMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xfdba74, roughness: 0.64, metalness: 0.02 })
  );
  const kerupukEmpingMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xfde047, roughness: 0.6, metalness: 0.02 })
  );

  // 4 tubular corner posts + dark leveling feet
  const postGeo = trackGeo(new THREE.CylinderGeometry(0.013, 0.013, rackH, 10));
  for (const px of [-rackD / 2 + 0.016, rackD / 2 - 0.016]) {
    for (const pz of [-rackW / 2 + 0.016, rackW / 2 - 0.016]) {
      const post = new THREE.Mesh(postGeo, rackFrameMat);
      post.position.set(px, rackH / 2, pz);
      keripikRackGroup.add(post);
      addBox(keripikRackGroup, 0.032, 0.028, 0.032, px, 0.014, pz, mats.darkMetalMat);
    }
  }
  addBox(keripikRackGroup, rackD - 0.02, 0.018, rackW - 0.02, 0, rackH - 0.01, 0, rackFrameMat);

  // Header sign plaque cleanly inside rack height bounds (max.y <= 1.58 <= 1.65)
  const headerMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: propTex.keripikHeaderMap ?? undefined,
      roughness: 0.42,
    })
  );
  addBox(keripikRackGroup, 0.022, 0.14, rackW - 0.14, 0, rackH + 0.07, 0, mats.baksoPlasticMat);
  const headerFront = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(rackW - 0.18, 0.12)), headerMat);
  headerFront.position.set(-0.013, rackH + 0.07, 0);
  headerFront.rotation.y = -Math.PI / 2;
  keripikRackGroup.add(headerFront);

  // 4 horizontal wire-deck tiers with guard rails
  const rackTierHeights = [0.22, 0.56, 0.9, 1.24];
  for (const sy of rackTierHeights) {
    addBox(keripikRackGroup, rackD - 0.02, 0.016, rackW - 0.02, 0, sy, 0, rackFrameMat);
    addBox(keripikRackGroup, 0.012, 0.022, rackW - 0.02, -rackD / 2 + 0.016, sy + 0.042, 0, rackFrameMat);
    addBox(keripikRackGroup, 0.012, 0.022, rackW - 0.02, rackD / 2 - 0.016, sy + 0.052, 0, rackFrameMat);
    addBox(keripikRackGroup, 0.012, 0.012, rackW - 0.02, rackD / 2 - 0.016, sy + 0.14, 0, rackFrameMat);
  }

  // Printed puffed chip bags for Tiers 3, 4 and Tier 1 jumbo packs
  const smallBagGeo = trackGeo(createPillowPouchGeometry(0.135, 0.21, 0.075, 6, 8));
  const jumboBagGeo = trackGeo(createPillowPouchGeometry(0.165, 0.24, 0.092, 6, 8));
  const bagMaterials = propTex.keripikBagMaps.map((map, idx) =>
    trackMat(
      new THREE.MeshStandardMaterial({
        color: map ? 0xffffff : [0xdc2626, 0xfacc15, 0xb91c1c, 0x16a34a, 0xea580c, 0x1d4ed8][idx],
        map: map ?? undefined,
        roughness: 0.26,
        metalness: 0.18,
      })
    )
  );
  const smallCrimpGeo = trackGeo(new THREE.BoxGeometry(0.138, 0.014, 0.008));
  const jumboCrimpGeo = trackGeo(new THREE.BoxGeometry(0.168, 0.016, 0.008));

  for (const [tierIdx, sy] of [0.9, 1.24].entries()) {
    for (let i = 0; i < 6; i++) {
      const bz = -0.39 + i * 0.156;
      const bagMat = bagMaterials[(i + tierIdx * 2) % bagMaterials.length];
      const bagHolder = new THREE.Group();
      bagHolder.position.set(0.018, sy + 0.115, bz);
      // Bag face oriented toward West (-X) dining floor with slight backward tilt
      bagHolder.rotation.y = -Math.PI / 2;
      bagHolder.rotation.x = -0.14;

      bagHolder.add(new THREE.Mesh(smallBagGeo, bagMat));
      const topCrimp = new THREE.Mesh(smallCrimpGeo, mats.metalChromeMat);
      topCrimp.position.y = 0.105;
      bagHolder.add(topCrimp);
      keripikRackGroup.add(bagHolder);
    }
  }

  // Tier 2: 4 sculpted transparent toples jars filled with individual wavy kerupuk discs
  const jarOuterGeo = trackGeo(createJarBodyGeometry(0.082, 0.22));
  const jarLidGeo = trackGeo(new THREE.CylinderGeometry(0.074, 0.078, 0.032, 16));
  const jarKnobGeo = trackGeo(new THREE.CylinderGeometry(0.022, 0.026, 0.018, 12));
  const kerupukDiscGeo = trackGeo(new THREE.CylinderGeometry(0.056, 0.056, 0.01, 10));
  const labelArcGeo = trackGeo(
    new THREE.CylinderGeometry(0.0835, 0.0835, 0.072, 16, 1, true, Math.PI * 0.72, Math.PI * 1.1)
  );

  for (let i = 0; i < 4; i++) {
    const jz = -0.345 + i * 0.23;
    const jarGroup = new THREE.Group();
    jarGroup.position.set(-0.01, 0.568, jz);

    // Individual stacked wavy kerupuk / emping pieces inside the clear jar
    const pieceMat =
      i === 0 ? kerupukWhiteMat : i === 1 ? kerupukOrangeMat : i === 2 ? kerupukEmpingMat : kerupukWhiteMat;
    for (let k = 0; k < 7; k++) {
      const disc = new THREE.Mesh(kerupukDiscGeo, pieceMat);
      disc.position.set(((k % 2) - 0.5) * 0.012, 0.024 + k * 0.022, ((k % 3) - 1) * 0.008);
      disc.rotation.set(((k % 3) - 1) * 0.12, k * 0.7, ((k % 2) - 0.5) * 0.14);
      jarGroup.add(disc);
    }

    const jarMesh = new THREE.Mesh(jarOuterGeo, jarGlassMat);
    jarGroup.add(jarMesh);

    const lblMap = propTex.kerupukJarLabelMaps[i % propTex.kerupukJarLabelMaps.length];
    const lblMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: lblMap ? 0xffffff : 0xfffbeb,
        map: lblMap ?? undefined,
        roughness: 0.45,
        side: THREE.DoubleSide,
      })
    );
    const labelWrap = new THREE.Mesh(labelArcGeo, lblMat);
    labelWrap.position.y = 0.105;
    labelWrap.rotation.y = Math.PI * 0.25;
    jarGroup.add(labelWrap);

    const lidMat = i % 2 === 0 ? mats.baksoPlasticMat : mats.kulkasBlueMat;
    const lid = new THREE.Mesh(jarLidGeo, lidMat);
    lid.position.y = 0.23;
    jarGroup.add(lid);
    const knob = new THREE.Mesh(jarKnobGeo, lidMat);
    knob.position.y = 0.252;
    jarGroup.add(knob);

    keripikRackGroup.add(jarGroup);
  }

  // Tier 1 (bottom): 5 jumbo puffed keripik/kerupuk packs
  for (let i = 0; i < 5; i++) {
    const bz = -0.37 + i * 0.185;
    const bagMat = bagMaterials[(i + 1) % bagMaterials.length];
    const bagHolder = new THREE.Group();
    bagHolder.position.set(0.015, 0.22 + 0.13, bz);
    bagHolder.rotation.y = -Math.PI / 2;
    bagHolder.rotation.x = -0.1;

    bagHolder.add(new THREE.Mesh(jumboBagGeo, bagMat));
    const topCrimp = new THREE.Mesh(jumboCrimpGeo, mats.metalChromeMat);
    topCrimp.position.y = 0.12;
    bagHolder.add(topCrimp);
    keripikRackGroup.add(bagHolder);
  }

  return keripikRackGroup;
}

/**
 * 4. Realistic Dapur L1 cookware, kompor, tabung gas LPG, karung beras, cobek & alat dapur
 *    (strictly within z <= -5.10 North counter, x <= 35.62 West counter, or y >= 1.45 shelves)
 */
export function buildRealisticKitchenProps(
  ctx: BetuahPropContext,
  kitchenGroup: THREE.Group
): void {
  const { trackGeo, trackMat, addBox, propTex, mats } = ctx;

  // Dual burner commercial stove details (cast-iron spider grates, burner brass, flame glow, front knobs)
  const brassMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.36, metalness: 0.72 })
  );
  const gasGreenMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.42, metalness: 0.32 })
  );
  const flameGlowMat = trackMat(
    new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.82 })
  );
  const stoneBasaltMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x3f3f46, roughness: 0.92, metalness: 0.04 })
  );
  const sambalPasteMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.32, metalness: 0.06 })
  );
  const riceSackMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: propTex.riceSackMap ? 0xffffff : 0xf8fafc,
      map: propTex.riceSackMap ?? undefined,
      roughness: 0.76,
    })
  );
  const cuttingBoardMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: propTex.cuttingBoardMap ? 0xffffff : 0xc49563,
      map: propTex.cuttingBoardMap ?? undefined,
      roughness: 0.68,
    })
  );
  const oilBottleMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: propTex.oilLabelMap ? 0xffffff : 0xfbbf24,
      map: propTex.oilLabelMap ?? undefined,
      roughness: 0.28,
    })
  );
  const kecapMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: propTex.kecapLabelMap ? 0xffffff : 0x1c1917,
      map: propTex.kecapLabelMap ?? undefined,
      roughness: 0.28,
    })
  );
  const soapMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: propTex.soapLabelMap ? 0xffffff : 0x16a34a,
      map: propTex.soapLabelMap ?? undefined,
      roughness: 0.32,
    })
  );

  // Burner rings + spider grates + front gas knobs
  for (const [idx, burnerX] of [38.15, 38.65].entries()) {
    const ring = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.11, 0.016, 8, 16)),
      mats.darkMetalMat
    );
    ring.rotation.x = Math.PI / 2;
    ring.position.set(burnerX, 0.896, -5.52);
    kitchenGroup.add(ring);

    const brassHead = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.055, 0.062, 0.022, 12)),
      brassMat
    );
    brassHead.position.set(burnerX, 0.895, -5.52);
    kitchenGroup.add(brassHead);

    const flameRing = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.058, 0.008, 6, 14)),
      flameGlowMat
    );
    flameRing.rotation.x = Math.PI / 2;
    flameRing.position.set(burnerX, 0.908, -5.52);
    kitchenGroup.add(flameRing);

    // Front gas valve control knob on South edge of North counter (z = -5.11)
    const knob = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.024, 0.024, 0.025, 10)),
      idx === 0 ? mats.baksoPlasticMat : mats.darkMetalMat
    );
    knob.rotation.x = Math.PI / 2;
    knob.position.set(burnerX, 0.78, -5.105);
    kitchenGroup.add(knob);
  }

  // Large seasoned carbon-steel wok (Wajan / Kuali Besar) on right burner
  const wokGroup = new THREE.Group();
  wokGroup.name = 'BetuahKitchenWok';
  wokGroup.position.set(38.65, 0.905, -5.52);
  const wokMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x334155,
      roughness: 0.34,
      metalness: 0.72,
      side: THREE.DoubleSide,
    })
  );
  const wokBowl = new THREE.Mesh(trackGeo(createWokGeometry(0.23, 0.11)), wokMat);
  wokGroup.add(wokBowl);
  for (const sx of [-1, 1]) {
    const handle = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.045, 0.009, 6, 10, Math.PI)),
      mats.metalChromeMat
    );
    handle.position.set(sx * 0.24, 0.115, 0);
    handle.rotation.z = sx * -Math.PI * 0.35;
    wokGroup.add(handle);
  }
  // Glossy oil & stir-fry ingredients inside the wok
  const wokSauce = new THREE.Mesh(
    trackGeo(new THREE.CircleGeometry(0.14, 14)),
    trackMat(new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.2, metalness: 0.08 }))
  );
  wokSauce.rotation.x = -Math.PI / 2;
  wokSauce.position.y = 0.036;
  wokGroup.add(wokSauce);
  for (let b = 0; b < 8; b++) {
    const piece = new THREE.Mesh(
      trackGeo(new THREE.DodecahedronGeometry(0.02, 0)),
      b % 3 === 0 ? sambalPasteMat : b % 2 === 0 ? brassMat : gasGreenMat
    );
    piece.position.set(((b % 3) - 1) * 0.055, 0.048, (Math.floor(b / 3) - 1) * 0.048);
    wokGroup.add(piece);
  }
  // Stainless spatula (sodet) resting in wok
  const sodetHandle = addBox(wokGroup, 0.016, 0.008, 0.3, 0.11, 0.12, 0.08, mats.woodBrownMat);
  sodetHandle.rotation.set(0.38, -0.4, 0.15);
  kitchenGroup.add(wokGroup);

  // Commercial Stainless Rice Cooker (Magic Jar) details
  const warmLedMat = trackMat(new THREE.MeshBasicMaterial({ color: 0xf59e0b }));
  addBox(kitchenGroup, 0.14, 0.08, 0.02, 36.6, 1.06, -5.255, mats.darkMetalMat);
  addBox(kitchenGroup, 0.02, 0.02, 0.022, 36.64, 1.07, -5.248, warmLedMat);
  addBox(kitchenGroup, 0.06, 0.03, 0.08, 36.6, 1.355, -5.5, mats.metalChromeMat); // steam vent
  addBox(kitchenGroup, 0.045, 0.012, 0.18, 36.96, 0.858, -5.38, mats.ceramicWhiteMat); // centong nasi

  // 3kg Green LPG Cylinder (Tabung Gas Melon) under the gas stove + black hose
  const lpgGroup = new THREE.Group();
  lpgGroup.name = 'BetuahKitchenLpgCylinder';
  lpgGroup.position.set(38.45, 0.072, -5.42);
  const lpgBody = new THREE.Mesh(trackGeo(createLpgCylinderGeometry(0.145, 0.44)), gasGreenMat);
  lpgGroup.add(lpgBody);
  const lpgCollar = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.085, 0.095, 0.075, 14, 1, true)),
    gasGreenMat
  );
  lpgCollar.position.y = 0.43;
  lpgGroup.add(lpgCollar);
  const regulator = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.036, 0.036, 0.045, 10)),
    mats.darkMetalMat
  );
  regulator.position.y = 0.455;
  lpgGroup.add(regulator);
  const hose = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.011, 0.011, 0.34, 8)),
    mats.darkMetalMat
  );
  hose.position.set(-0.04, 0.62, -0.1);
  lpgGroup.add(hose);
  kitchenGroup.add(lpgGroup);

  // 25kg Woven Rice Sack under North-West counter (flat-bottom sack flush at y = 0.074 on shelf)
  const sackMesh = new THREE.Mesh(
    trackGeo(createPillowPouchGeometry(0.46, 0.56, 0.14, 6, 8, true)),
    riceSackMat
  );
  sackMesh.rotation.x = -Math.PI / 2;
  sackMesh.position.set(36.15, 0.074, -5.44);
  kitchenGroup.add(sackMesh);

  // Yellow 5L oil jerrycan under West counter
  addBox(kitchenGroup, 0.2, 0.28, 0.16, 35.24, 0.212, -2.15, mats.etalaseYellowMat);
  addBox(kitchenGroup, 0.05, 0.04, 0.05, 35.24, 0.367, -2.18, mats.baksoPlasticMat);

  // Hanging utensil rail & pans along North backsplash (z = -5.88, y = 1.48)
  addBox(kitchenGroup, 2.4, 0.02, 0.02, 37.0, 1.48, -5.88, mats.metalChromeMat);
  for (let u = 0; u < 4; u++) {
    const ux = 36.1 + u * 0.56;
    addBox(kitchenGroup, 0.014, 0.032, 0.014, ux, 1.47, -5.87, mats.darkMetalMat);
    if (u < 2) {
      // Hanging skillet / frypan
      const pan = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.11, 0.1, 0.032, 14)),
        mats.darkMetalMat
      );
      pan.rotation.x = Math.PI / 2;
      pan.position.set(ux, 1.24, -5.85);
      kitchenGroup.add(pan);
      addBox(kitchenGroup, 0.022, 0.2, 0.016, ux, 1.39, -5.85, mats.darkWoodMat);
    } else {
      // Slotted ladle / skimmer (serok & irus)
      addBox(kitchenGroup, 0.016, 0.24, 0.01, ux, 1.35, -5.86, mats.metalChromeMat);
      const scoop = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.052, 0.052, 0.012, 12)),
        mats.metalChromeMat
      );
      scoop.rotation.x = Math.PI / 2;
      scoop.position.set(ux, 1.22, -5.86);
      kitchenGroup.add(scoop);
    }
  }

  // Stocked North Wall Shelf (y = 1.78, z = -5.8)
  const spiceColors = [0xfacc15, 0xdc2626, 0xf8fafc, 0xd97706, 0x3f3f46, 0x16a34a];
  const spiceJarGeo = trackGeo(new THREE.CylinderGeometry(0.044, 0.044, 0.13, 12));
  const spiceFillGeo = trackGeo(new THREE.CylinderGeometry(0.037, 0.037, 0.095, 10));
  for (let s = 0; s < 6; s++) {
    const sx = 35.65 + s * 0.18;
    const fillMat = trackMat(new THREE.MeshStandardMaterial({ color: spiceColors[s], roughness: 0.72 }));
    const fill = new THREE.Mesh(spiceFillGeo, fillMat);
    fill.position.set(sx, 1.855, -5.8);
    kitchenGroup.add(fill);
    const jar = new THREE.Mesh(spiceJarGeo, mats.glassMat);
    jar.position.set(sx, 1.865, -5.8);
    kitchenGroup.add(jar);
    const lid = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.046, 0.046, 0.02, 12)),
      s % 2 === 0 ? mats.baksoPlasticMat : mats.metalChromeMat
    );
    lid.position.set(sx, 1.938, -5.8);
    kitchenGroup.add(lid);
  }
  // Labeled Kecap & Minyak bottles + stainless mixing bowls on North shelf
  const shelfKecap = new THREE.Mesh(trackGeo(createPetBottleGeometry(0.038, 0.22)), kecapMat);
  shelfKecap.position.set(37.25, 1.8, -5.8);
  kitchenGroup.add(shelfKecap);
  const shelfOil = new THREE.Mesh(trackGeo(createPetBottleGeometry(0.044, 0.25)), oilBottleMat);
  shelfOil.position.set(37.45, 1.8, -5.8);
  kitchenGroup.add(shelfOil);
  for (const bx of [37.9, 38.22]) {
    const bowl = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.14, 0.095, 0.1, 14)),
      mats.metalChromeMat
    );
    bowl.position.set(bx, 1.85, -5.8);
    kitchenGroup.add(bowl);
  }

  // Stocked West Wall Shelf (x = 35.02, y = 1.72)
  const stackPlateGeo = trackGeo(new THREE.CylinderGeometry(0.125, 0.088, 0.018, 14));
  for (const pz of [-3.4, -2.8]) {
    for (let k = 0; k < 6; k++) {
      const p = new THREE.Mesh(stackPlateGeo, mats.ceramicWhiteMat);
      p.position.set(35.02, 1.75 + k * 0.02, pz);
      kitchenGroup.add(p);
    }
  }
  const cupGeo = trackGeo(new THREE.CylinderGeometry(0.036, 0.028, 0.095, 10));
  for (let c = 0; c < 4; c++) {
    const cup = new THREE.Mesh(cupGeo, c % 2 === 0 ? mats.ceramicWhiteMat : mats.kulkasBlueMat);
    cup.position.set(35.02, 1.79, -2.2 + c * 0.12);
    kitchenGroup.add(cup);
  }

  // West Prep Counter textured cutting board + knife + sliced veggies + stone cobek & ulekan
  addBox(kitchenGroup, 0.34, 0.035, 0.52, 35.3, 0.875, -1.75, cuttingBoardMat);
  // Chef knife blade + riveted wooden handle
  addBox(kitchenGroup, 0.055, 0.006, 0.18, 35.34, 0.896, -1.72, mats.metalChromeMat);
  addBox(kitchenGroup, 0.024, 0.016, 0.1, 35.34, 0.898, -1.58, mats.darkWoodMat);
  // Sliced carrots & scallions on cutting board
  for (let i = 0; i < 6; i++) {
    const coin = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.016, 0.016, 0.008, 8)),
      i % 2 === 0 ? brassMat : gasGreenMat
    );
    coin.position.set(35.24 + (i % 2) * 0.035, 0.896, -1.86 + Math.floor(i / 2) * 0.038);
    kitchenGroup.add(coin);
  }

  // Stone Mortar & Pestle (Cobek & Ulekan Batu)
  const cobekGroup = new THREE.Group();
  cobekGroup.name = 'BetuahKitchenCobek';
  cobekGroup.position.set(35.28, 0.85, -1.18);
  const cobekDish = new THREE.Mesh(
    trackGeo(createAshtrayGeometry(0.145, 0.055)),
    stoneBasaltMat
  );
  cobekGroup.add(cobekDish);
  const sambalBed = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.088, 0.088, 0.012, 12)),
    sambalPasteMat
  );
  sambalBed.position.y = 0.022;
  cobekGroup.add(sambalBed);
  const ulekan = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.022, 0.03, 0.14, 10)),
    stoneBasaltMat
  );
  ulekan.rotation.set(0.5, 0.3, Math.PI / 2 - 0.15);
  ulekan.position.set(0.02, 0.045, 0.01);
  cobekGroup.add(ulekan);
  kitchenGroup.add(cobekGroup);

  // Prep sink arched gooseneck faucet, labeled soap bottle & sponge (x = 35.06, z = -3.55)
  addBox(kitchenGroup, 0.032, 0.24, 0.032, 34.98, 0.97, -3.55, mats.metalChromeMat);
  addBox(kitchenGroup, 0.15, 0.024, 0.024, 35.05, 1.08, -3.55, mats.metalChromeMat);
  addBox(kitchenGroup, 0.024, 0.045, 0.024, 35.12, 1.055, -3.55, mats.metalChromeMat);
  const kitchenSoap = new THREE.Mesh(trackGeo(createPetBottleGeometry(0.036, 0.17)), soapMat);
  kitchenSoap.position.set(35.08, 0.85, -3.96);
  kitchenGroup.add(kitchenSoap);
  addBox(kitchenGroup, 0.085, 0.028, 0.055, 35.28, 0.864, -3.96, mats.yellowBandWallMat);
}

/**
 * 5. Realistic L2 Dishwash Prep Table (bahan makanan segar + tray telur + karung beras)
 */
export function buildRealisticDishwashPrepTable(
  ctx: BetuahPropContext,
  prepTableSpec: RectFurnitureSpec
): THREE.Group {
  const { trackGeo, trackMat, addBox, propTex, mats } = ctx;
  const prepGroup = new THREE.Group();
  prepGroup.name = 'BetuahL2DishwashPrepTable';
  prepGroup.position.set(prepTableSpec.x, BETUAH_L2_FLOOR_Y, prepTableSpec.z);

  const prepW = prepTableSpec.width;
  const prepD = prepTableSpec.depth;
  const prepH = 0.76;
  const prepTopT = 0.055;

  addBox(prepGroup, prepW, prepTopT, prepD, 0, prepH - prepTopT / 2, 0, mats.woodBrownMat);
  const pLegX = prepW / 2 - 0.07;
  const pLegZ = prepD / 2 - 0.07;
  const pLegH = prepH - prepTopT;
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      addBox(prepGroup, 0.06, pLegH, 0.06, sx * pLegX, pLegH / 2, sz * pLegZ, mats.darkWoodMat);
    }
  }
  const pApronY = prepH - prepTopT - 0.038;
  addBox(prepGroup, pLegX * 2 - 0.04, 0.075, 0.032, 0, pApronY, pLegZ, mats.darkWoodMat);
  addBox(prepGroup, pLegX * 2 - 0.04, 0.075, 0.032, 0, pApronY, -pLegZ, mats.darkWoodMat);
  addBox(prepGroup, 0.032, 0.075, pLegZ * 2 - 0.04, pLegX, pApronY, 0, mats.darkWoodMat);
  addBox(prepGroup, 0.032, 0.075, pLegZ * 2 - 0.04, -pLegX, pApronY, 0, mats.darkWoodMat);

  // Lower shelf: woven 25kg rice sack & slatted wooden potato/onion crate
  addBox(prepGroup, prepW - 0.1, 0.035, prepD - 0.1, 0, 0.2, 0, mats.woodBrownMat);
  const riceSackMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: propTex.riceSackMap ? 0xffffff : 0xf8fafc,
      map: propTex.riceSackMap ?? undefined,
      roughness: 0.76,
    })
  );
  const lowerSack = new THREE.Mesh(
    trackGeo(createPillowPouchGeometry(0.36, 0.42, 0.12, 6, 8, true)),
    riceSackMat
  );
  lowerSack.rotation.x = -Math.PI / 2;
  lowerSack.position.set(0.06, 0.22, 0.22);
  prepGroup.add(lowerSack);

  addBox(prepGroup, 0.36, 0.14, 0.38, -0.02, 0.29, -0.22, mats.darkWoodMat);
  const potatoMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xa16207, roughness: 0.78 }));
  const potatoGeo = trackGeo(new THREE.SphereGeometry(0.042, 8, 6));
  for (let p = 0; p < 6; p++) {
    const pot = new THREE.Mesh(potatoGeo, potatoMat);
    pot.scale.set(1.2, 0.85, 0.95);
    pot.position.set(-0.08 + (p % 2) * 0.11, 0.365, -0.32 + Math.floor(p / 2) * 0.095);
    prepGroup.add(pot);
  }

  // Tabletop realistic food ingredients
  const veggieGreenMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.62 }));
  const leafyDarkMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.68 }));
  const chiliRedMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.36 }));
  const shallotPurpleMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x9333ea, roughness: 0.48 }));
  const garlicWhiteMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xfef9c3, roughness: 0.56 }));
  const spiceOrangeMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.44 }));
  const eggBrownMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.62 }));
  const eggTrayMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.88 }));
  const cuttingBoardMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: propTex.cuttingBoardMap ? 0xffffff : 0xc49563,
      map: propTex.cuttingBoardMap ?? undefined,
      roughness: 0.68,
    })
  );

  // 1. Slotted green produce basket brimming with cabbages, leafy sawi stalks & cucumbers
  addBox(prepGroup, 0.32, 0.09, 0.28, 0.18, prepH + 0.045, -0.3, veggieGreenMat);
  const cabbageGeo = trackGeo(new THREE.DodecahedronGeometry(0.062, 1));
  for (let v = 0; v < 3; v++) {
    const cab = new THREE.Mesh(cabbageGeo, v % 2 === 0 ? leafyDarkMat : veggieGreenMat);
    cab.position.set(0.11 + v * 0.075, prepH + 0.115, -0.35 + (v % 2) * 0.06);
    prepGroup.add(cab);
  }
  const cucumberGeo = trackGeo(new THREE.CylinderGeometry(0.022, 0.02, 0.17, 8));
  for (let cu = 0; cu < 3; cu++) {
    const c = new THREE.Mesh(cucumberGeo, leafyDarkMat);
    c.rotation.set(Math.PI / 2 - 0.15, 0.2 * cu, 0.25);
    c.position.set(0.14 + cu * 0.045, prepH + 0.11, -0.22);
    prepGroup.add(c);
  }

  // 2. Red plastic tray with curved chilies, tomatoes & purple shallots
  addBox(prepGroup, 0.26, 0.055, 0.24, 0.18, prepH + 0.0275, 0.08, mats.baksoPlasticMat);
  const tomatoGeo = trackGeo(new THREE.SphereGeometry(0.032, 10, 8));
  const chiliGeo = trackGeo(new THREE.ConeGeometry(0.011, 0.065, 7));
  for (let p = 0; p < 9; p++) {
    const px = 0.1 + (p % 3) * 0.075;
    const pz = 0.0 + Math.floor(p / 3) * 0.075;
    if (p < 4) {
      const tom = new THREE.Mesh(tomatoGeo, chiliRedMat);
      tom.scale.set(1.1, 0.82, 1.1);
      tom.position.set(px, prepH + 0.072, pz);
      prepGroup.add(tom);
    } else if (p < 7) {
      const sh = new THREE.Mesh(tomatoGeo, shallotPurpleMat);
      sh.scale.set(0.75, 0.72, 0.75);
      sh.position.set(px, prepH + 0.068, pz);
      prepGroup.add(sh);
    } else {
      const ch = new THREE.Mesh(chiliGeo, chiliRedMat);
      ch.rotation.set(Math.PI * 0.48, p * 0.8, 0.4);
      ch.position.set(px, prepH + 0.064, pz);
      prepGroup.add(ch);
    }
  }

  // 3. Molded Cardboard Egg Tray with 12 realistic brown eggs
  const eggTrayGroup = new THREE.Group();
  eggTrayGroup.name = 'BetuahPrepEggTray';
  eggTrayGroup.position.set(-0.2, prepH, 0.28);
  addBox(eggTrayGroup, 0.26, 0.026, 0.2, 0, 0.013, 0, eggTrayMat);
  const eggGeo = trackGeo(new THREE.SphereGeometry(0.022, 10, 8));
  for (let row = 0; row < 3; row++) {
    for (let col = 0; col < 4; col++) {
      const egg = new THREE.Mesh(eggGeo, eggBrownMat);
      egg.scale.set(0.88, 1.24, 0.88);
      egg.position.set(-0.088 + col * 0.058, 0.034, -0.058 + row * 0.058);
      eggTrayGroup.add(egg);
    }
  }
  prepGroup.add(eggTrayGroup);

  // 4. Textured cutting board with diced tofu, tempe slices, carrots & riveted cleaver
  addBox(prepGroup, 0.28, 0.024, 0.22, -0.18, prepH + 0.012, -0.02, cuttingBoardMat);
  for (let c = 0; c < 6; c++) {
    addBox(
      prepGroup,
      0.032,
      0.022,
      0.032,
      -0.23 + (c % 3) * 0.042,
      prepH + 0.035,
      -0.06 + Math.floor(c / 3) * 0.048,
      c % 2 === 0 ? mats.ceramicWhiteMat : spiceOrangeMat
    );
  }
  addBox(prepGroup, 0.12, 0.007, 0.054, -0.12, prepH + 0.028, 0.04, mats.metalChromeMat);
  addBox(prepGroup, 0.09, 0.016, 0.024, -0.02, prepH + 0.032, 0.04, mats.darkWoodMat);

  // 5. Stainless mixing bowl filled with garlic/bumbu kuning
  const bowl = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.095, 0.072, 0.07, 14)),
    mats.metalChromeMat
  );
  bowl.position.set(-0.18, prepH + 0.035, -0.32);
  prepGroup.add(bowl);
  const bumbuFill = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.082, 0.082, 0.028, 14)),
    spiceOrangeMat
  );
  bumbuFill.position.set(-0.18, prepH + 0.058, -0.32);
  prepGroup.add(bumbuFill);
  const garlicBulb = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.026, 8, 6)), garlicWhiteMat);
  garlicBulb.position.set(-0.04, prepH + 0.022, -0.28);
  prepGroup.add(garlicBulb);

  // 6. Lathe-sculpted labeled cooking oil, kecap manis, saus sambal & spice jar
  const oilMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: propTex.oilLabelMap ? 0xffffff : 0xfbbf24,
      map: propTex.oilLabelMap ?? undefined,
      roughness: 0.24,
    })
  );
  const kecapMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: propTex.kecapLabelMap ? 0xffffff : 0x1c1917,
      map: propTex.kecapLabelMap ?? undefined,
      roughness: 0.26,
    })
  );
  const sambalMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: propTex.sambalLabelMap ? 0xffffff : 0xdc2626,
      map: propTex.sambalLabelMap ?? undefined,
      roughness: 0.28,
    })
  );

  const oilBottle = new THREE.Mesh(trackGeo(createPetBottleGeometry(0.04, 0.22)), oilMat);
  oilBottle.position.set(0.26, prepH, 0.36);
  prepGroup.add(oilBottle);
  const soyBottle = new THREE.Mesh(trackGeo(createPetBottleGeometry(0.035, 0.2)), kecapMat);
  soyBottle.position.set(0.14, prepH, 0.38);
  prepGroup.add(soyBottle);
  const sambalBottle = new THREE.Mesh(trackGeo(createPetBottleGeometry(0.03, 0.17)), sambalMat);
  sambalBottle.position.set(0.03, prepH, 0.38);
  prepGroup.add(sambalBottle);

  return prepGroup;
}

/**
 * 6A. Sculpted PET bottles & cans with labels inside White Glass Chiller Fridge
 */
export function populateRealisticFridgeDrinks(
  ctx: BetuahPropContext,
  fridgeGroup: THREE.Group,
  cavityBottomY: number
): void {
  const { trackGeo, trackMat, propTex, mats } = ctx;
  const petBottleGeo = trackGeo(createPetBottleGeometry(0.037, 0.21));
  const petCapGeo = trackGeo(new THREE.CylinderGeometry(0.015, 0.015, 0.018, 10));
  const sodaCanGeo = trackGeo(createSodaCanGeometry(0.032, 0.126));
  const canRimGeo = trackGeo(new THREE.CylinderGeometry(0.028, 0.03, 0.008, 12));

  const fallbackColors = [0x0284c7, 0x92400e, 0x16a34a, 0xdc2626, 0xea580c];
  const drinkMaterials = fallbackColors.map((hex, i) => {
    const labelMap = propTex.drinkLabelMaps[i];
    return trackMat(
      new THREE.MeshStandardMaterial({
        color: labelMap ? 0xffffff : hex,
        map: labelMap ?? undefined,
        roughness: 0.22,
        metalness: i === 2 || i === 3 ? 0.28 : 0.08,
      })
    );
  });
  const capMaterials = [
    mats.kulkasBlueMat,
    mats.baksoPlasticMat,
    trackMat(new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.35 })),
    mats.baksoPlasticMat,
    trackMat(new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.35 })),
  ];

  const stockLevels = [cavityBottomY + 0.01, 0.65, 0.95, 1.25, 1.55];
  const rowZOffsets = [0.16, -0.06];
  for (const [levelIdx, baseY] of stockLevels.entries()) {
    for (const [rowIdx, bz] of rowZOffsets.entries()) {
      for (let col = 0; col < 6; col++) {
        const bx = -0.35 + col * 0.14;
        const variantIdx = (levelIdx + col + rowIdx) % drinkMaterials.length;
        const drinkMat = drinkMaterials[variantIdx];
        if (levelIdx === 0 && col % 2 === 1) {
          const canMesh = new THREE.Mesh(sodaCanGeo, drinkMat);
          canMesh.position.set(bx, baseY, bz);
          canMesh.rotation.y = Math.PI * 0.75;
          fridgeGroup.add(canMesh);
          const canRim = new THREE.Mesh(canRimGeo, mats.metalChromeMat);
          canRim.position.set(bx, baseY + 0.125, bz);
          fridgeGroup.add(canRim);
        } else {
          const bottle = new THREE.Mesh(petBottleGeo, drinkMat);
          bottle.position.set(bx, baseY, bz);
          bottle.rotation.y = Math.PI * 0.75;
          fridgeGroup.add(bottle);
          const cap = new THREE.Mesh(petCapGeo, capMaterials[variantIdx]);
          cap.position.set(bx, baseY + 0.208, bz);
          fridgeGroup.add(cap);
        }
      }
    }
  }
}

/**
 * 6B. Realistic Cashier POS props on Meja Kasir (QRIS stand, thermal printer, cash box, calculator)
 */
export function buildRealisticCashierProps(
  ctx: BetuahPropContext,
  cashierGroup: THREE.Group
): void {
  const { trackGeo, trackMat, addBox, propTex, mats } = ctx;
  const surfY = 0.76;
  const cx = BETUAH_L1_RIGHT_TABLE.x;
  const cz = BETUAH_L1_RIGHT_TABLE.z;

  // 1. Upright Acrylic QRIS payment stand facing West (+X/-X customers)
  const qrisGroup = new THREE.Group();
  qrisGroup.name = 'BetuahCashierQrisStand';
  qrisGroup.position.set(cx - 0.2, surfY, cz + 0.44);
  qrisGroup.rotation.y = 0.25;
  addBox(qrisGroup, 0.065, 0.012, 0.11, 0, 0.006, 0, mats.ceramicWhiteMat);
  const qrisPanel = addBox(qrisGroup, 0.012, 0.165, 0.115, 0, 0.092, 0, mats.ceramicWhiteMat);
  qrisPanel.rotation.z = -0.14;
  const qrisMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xffffff,
      map: propTex.qrisStandMap ?? undefined,
    })
  );
  const qrisFace = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.105, 0.15)), qrisMat);
  qrisFace.position.set(-0.008, 0.092, 0);
  qrisFace.rotation.y = -Math.PI / 2;
  qrisFace.rotation.x = 0.14;
  qrisGroup.add(qrisFace);
  cashierGroup.add(qrisGroup);

  // 2. Thermal receipt printer with curled white receipt strip
  addBox(cashierGroup, 0.13, 0.1, 0.15, cx + 0.06, surfY + 0.05, cz + 0.48, mats.darkMetalMat);
  addBox(cashierGroup, 0.02, 0.06, 0.072, cx + 0.04, surfY + 0.12, cz + 0.48, mats.ceramicWhiteMat);

  // 3. Cash drawer / metal box & desk calculator + pen cup on North side of counter
  addBox(cashierGroup, 0.26, 0.085, 0.34, cx + 0.06, surfY + 0.0425, cz - 0.44, mats.darkMetalMat);
  addBox(cashierGroup, 0.11, 0.018, 0.15, cx - 0.18, surfY + 0.009, cz - 0.4, mats.darkMetalMat);
  const cup = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.036, 0.032, 0.09, 10)),
    mats.baksoPlasticMat
  );
  cup.position.set(cx - 0.18, surfY + 0.045, cz - 0.6);
  cashierGroup.add(cup);
  for (const [px, colMat] of [
    [-0.01, mats.kulkasBlueMat] as const,
    [0.012, mats.etalaseYellowMat] as const,
  ]) {
    const pen = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.004, 0.004, 0.13, 6)),
      colMat
    );
    pen.rotation.z = px * 8;
    pen.position.set(cx - 0.18 + px, surfY + 0.075, cz - 0.6);
    cashierGroup.add(pen);
  }
}

/**
 * 6C. Dishwash sink foam bubbles, labeled detergent bottle, dual scrub sponge & realistic jerrycans
 */
export function enhanceDishwashSinkProps(
  ctx: BetuahPropContext,
  sinkGroup: THREE.Group,
  sinkCz: number,
  sinkY: number,
  sinkH: number
): void {
  const { trackGeo, trackMat, addBox, propTex, mats } = ctx;
  const soapMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: propTex.soapLabelMap ? 0xffffff : 0x16a34a,
      map: propTex.soapLabelMap ?? undefined,
      roughness: 0.32,
    })
  );
  const foamGeo = trackGeo(new THREE.SphereGeometry(0.028, 7, 6));
  const foamMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.72 }));

  for (const basinX of [46.22, 47.02]) {
    for (let f = 0; f < 5; f++) {
      const bubble = new THREE.Mesh(foamGeo, foamMat);
      bubble.scale.set(1.2, 0.45, 1.1);
      bubble.position.set(
        basinX + ((f % 3) - 1) * 0.11,
        sinkY + sinkH + 0.01,
        sinkCz - 0.04 + (Math.floor(f / 3) - 0.5) * 0.1
      );
      sinkGroup.add(bubble);
    }
  }

  // Labeled pump soap bottle + dual green/yellow sponge
  const bottle = new THREE.Mesh(trackGeo(createPetBottleGeometry(0.042, 0.19)), soapMat);
  bottle.position.set(46.62, sinkY + sinkH, sinkCz + 0.22);
  sinkGroup.add(bottle);
  addBox(sinkGroup, 0.016, 0.032, 0.04, 46.62, sinkY + sinkH + 0.205, sinkCz + 0.21, mats.ceramicWhiteMat);
  addBox(sinkGroup, 0.1, 0.022, 0.065, 47.42, sinkY + sinkH + 0.011, sinkCz + 0.14, mats.yellowBandWallMat);
  addBox(sinkGroup, 0.1, 0.012, 0.065, 47.42, sinkY + sinkH + 0.028, sinkCz + 0.14, soapMat);
}

/**
 * 6D. Sculpted lived-in dining table clutter (es teh manis + ice cubes, mineral water, kecap/sambal, tissue/spoon caddy)
 */
export function populateRealisticTableClutter(
  ctx: BetuahPropContext,
  tableClutterGroup: THREE.Group,
  tables: readonly RectFurnitureSpec[],
  surfaceY: number,
  seedOffset: number
): void {
  const { trackGeo, trackMat, addBox, propTex, mats } = ctx;

  const ashtrayGeo = trackGeo(createAshtrayGeometry(0.056, 0.024));
  const teaGlassGeo = trackGeo(new THREE.CylinderGeometry(0.038, 0.028, 0.118, 12));
  const teaLiquidGeo = trackGeo(new THREE.CylinderGeometry(0.032, 0.025, 0.078, 10));
  const iceCubeGeo = trackGeo(new THREE.BoxGeometry(0.018, 0.016, 0.018));
  const strawGeo = trackGeo(new THREE.CylinderGeometry(0.004, 0.004, 0.165, 6));
  const bottleGeo = trackGeo(createPetBottleGeometry(0.034, 0.2));
  const bottleCapGeo = trackGeo(new THREE.CylinderGeometry(0.014, 0.014, 0.018, 8));
  const sauceBottleGeo = trackGeo(createPetBottleGeometry(0.026, 0.15));

  const teaAmberMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.18, metalness: 0.06 })
  );
  const iceMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xe0f2fe, roughness: 0.15, transparent: true, opacity: 0.72 })
  );
  const mineralMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: propTex.drinkLabelMaps[0] ? 0xffffff : 0xbae6fd,
      map: propTex.drinkLabelMaps[0] ?? undefined,
      roughness: 0.2,
    })
  );
  const sambalMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: propTex.sambalLabelMap ? 0xffffff : 0xdc2626,
      map: propTex.sambalLabelMap ?? undefined,
      roughness: 0.28,
    })
  );
  const kecapMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: propTex.kecapLabelMap ? 0xffffff : 0x1c1917,
      map: propTex.kecapLabelMap ?? undefined,
      roughness: 0.28,
    })
  );
  const strawMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xfef08a, roughness: 0.45 }));
  const redCaddyMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.46 }));

  for (const [idx, spec] of tables.entries()) {
    const s = idx + seedOffset;
    const dx = ((s * 17) % 7 - 3) * 0.055;
    const dz = ((s * 23) % 7 - 3) * 0.045;

    // Concave ashtray (asbak)
    if (s % 3 !== 2) {
      const ashtray = new THREE.Mesh(ashtrayGeo, s % 2 === 0 ? mats.metalChromeMat : mats.glassMat);
      ashtray.position.set(spec.x + dx + 0.16, surfaceY, spec.z + dz - 0.14);
      tableClutterGroup.add(ashtray);
    }

    // Es teh manis glass with floating ice cubes & angled straw
    if (s % 2 === 0) {
      const gx = spec.x - 0.2 + dx * 0.6;
      const gz = spec.z + 0.12 + dz * 0.5;
      const glass = new THREE.Mesh(teaGlassGeo, mats.glassMat);
      glass.position.set(gx, surfaceY + 0.059, gz);
      tableClutterGroup.add(glass);

      const tea = new THREE.Mesh(teaLiquidGeo, teaAmberMat);
      tea.position.set(gx, surfaceY + 0.045, gz);
      tableClutterGroup.add(tea);

      for (let ic = 0; ic < 2; ic++) {
        const cube = new THREE.Mesh(iceCubeGeo, iceMat);
        cube.position.set(gx + (ic - 0.5) * 0.018, surfaceY + 0.082, gz + (ic - 0.5) * 0.012);
        cube.rotation.set(0.3, ic * 0.9, 0.2);
        tableClutterGroup.add(cube);
      }

      const straw = new THREE.Mesh(strawGeo, strawMat);
      straw.position.set(gx + 0.012, surfaceY + 0.095, gz);
      straw.rotation.z = -0.18;
      tableClutterGroup.add(straw);
    }

    // Lathe-sculpted Air Mineral PET bottle with printed blue label & cap
    if (s % 3 === 1) {
      const bx = spec.x + 0.22 - dx * 0.4;
      const bz = spec.z + 0.16;
      const body = new THREE.Mesh(bottleGeo, mineralMat);
      body.position.set(bx, surfaceY, bz);
      tableClutterGroup.add(body);
      const cap = new THREE.Mesh(bottleCapGeo, mats.kulkasBlueMat);
      cap.position.set(bx, surfaceY + 0.202, bz);
      tableClutterGroup.add(cap);
    }

    // Red plastic warung caddy holding folded white tissues, metal spoon handles & condiment bottle
    if (s % 4 === 0) {
      const caddy = new THREE.Group();
      caddy.position.set(spec.x - 0.14, surfaceY, spec.z - 0.18);
      caddy.rotation.y = (s % 5) * 0.12;
      addBox(caddy, 0.115, 0.085, 0.085, 0, 0.0425, 0, redCaddyMat);
      addBox(caddy, 0.082, 0.045, 0.055, 0, 0.095, 0, mats.ceramicWhiteMat); // tissue stack
      addBox(caddy, 0.014, 0.065, 0.005, 0.036, 0.098, 0.012, mats.metalChromeMat); // spoon
      addBox(caddy, 0.014, 0.065, 0.005, 0.036, 0.098, -0.012, mats.metalChromeMat); // fork
      tableClutterGroup.add(caddy);
    }

    // Companion Kecap Manis or Saus Sambal squeeze bottle
    if (s % 3 === 0) {
      const cond = new THREE.Mesh(sauceBottleGeo, s % 6 === 0 ? kecapMat : sambalMat);
      cond.position.set(spec.x + 0.02, surfaceY, spec.z - 0.22);
      tableClutterGroup.add(cond);
    }
  }
}

/**
 * 7. Sculpted Indonesian cocoa-brown woven rattan plastic bakso stool (SINBAK style).
 *    Shared geometries + rattan weave albedo/bump maps for fast instancing across L1/L2.
 */
export function createBetuahRattanStoolFactory(
  ctx: BetuahPropContext
): (
  parent: THREE.Object3D,
  x: number,
  floorY: number,
  z: number,
  name: string,
  wearSeed?: number
) => THREE.Group {
  const { trackGeo, trackMat, propTex } = ctx;

  // Helper to build a rounded rectangle path centered around (0, cy)
  const addRoundedRectHole = (
    shape: THREE.Shape,
    x0: number,
    y0: number,
    x1: number,
    y1: number,
    r: number
  ): void => {
    const hole = new THREE.Path();
    hole.moveTo(x0 + r, y0);
    hole.lineTo(x1 - r, y0);
    hole.quadraticCurveTo(x1, y0, x1, y0 + r);
    hole.lineTo(x1, y1 - r);
    hole.quadraticCurveTo(x1, y1, x1 - r, y1);
    hole.lineTo(x0 + r, y1);
    hole.quadraticCurveTo(x0, y1, x0, y1 - r);
    hole.lineTo(x0, y0 + r);
    hole.quadraticCurveTo(x0, y0, x0 + r, y0);
    shape.holes.push(hole);
  };

  // Single splayed side face: trapezoidal panel with bottom leg arch + large rounded window cutout
  const botHalfW = 0.166;
  const topHalfW = 0.142;
  const wallH = 0.422;
  const archHalfW = 0.098;
  const archH = 0.082;
  const archR = 0.018;

  const sideShape = new THREE.Shape();
  sideShape.moveTo(-botHalfW, 0);
  sideShape.lineTo(-archHalfW, 0);
  sideShape.lineTo(-archHalfW, archH - archR);
  sideShape.quadraticCurveTo(-archHalfW, archH, -archHalfW + archR, archH);
  sideShape.lineTo(archHalfW - archR, archH);
  sideShape.quadraticCurveTo(archHalfW, archH, archHalfW, archH - archR);
  sideShape.lineTo(archHalfW, 0);
  sideShape.lineTo(botHalfW, 0);
  sideShape.lineTo(topHalfW, wallH);
  sideShape.lineTo(-topHalfW, wallH);
  sideShape.closePath();

  // Large rounded rectangular cutout between lower crossbar rail and upper apron skirt
  addRoundedRectHole(sideShape, -0.088, 0.146, 0.088, 0.346, 0.024);

  const sideWallGeo = new THREE.ExtrudeGeometry(sideShape, {
    depth: 0.018,
    curveSegments: 4,
    bevelEnabled: true,
    bevelThickness: 0.004,
    bevelSize: 0.004,
    bevelSegments: 1,
  });
  // Shift wall geometry along Z so its inner face sits at z = 0
  sideWallGeo.translate(0, 0, -0.009);

  // Rounded-corner square woven seat cap
  const seatHalf = 0.142;
  const seatR = 0.022;
  const seatShape = new THREE.Shape();
  seatShape.moveTo(-seatHalf + seatR, -seatHalf);
  seatShape.lineTo(seatHalf - seatR, -seatHalf);
  seatShape.quadraticCurveTo(seatHalf, -seatHalf, seatHalf, -seatHalf + seatR);
  seatShape.lineTo(seatHalf, seatHalf - seatR);
  seatShape.quadraticCurveTo(seatHalf, seatHalf, seatHalf - seatR, seatHalf);
  seatShape.lineTo(-seatHalf + seatR, seatHalf);
  seatShape.quadraticCurveTo(-seatHalf, seatHalf, -seatHalf, seatHalf - seatR);
  seatShape.lineTo(-seatHalf, -seatHalf + seatR);
  seatShape.quadraticCurveTo(-seatHalf, -seatHalf, -seatHalf + seatR, -seatHalf);

  const seatTopGeo = new THREE.ExtrudeGeometry(seatShape, {
    depth: 0.018,
    curveSegments: 4,
    bevelEnabled: true,
    bevelThickness: 0.008,
    bevelSize: 0.008,
    bevelSegments: 1,
  });
  seatTopGeo.rotateX(-Math.PI / 2);

  // Flared molded corner foot pads at bottom of all 4 splayed legs
  const footPadGeo = new THREE.CylinderGeometry(0.032, 0.04, 0.018, 8);
  // Subtle molded oval nameplate on upper front apron (SINBAK embossed plaque silhouette)
  const plaqueGeo = new THREE.BoxGeometry(0.092, 0.022, 0.007);

  const splayAngle = Math.atan2(botHalfW - topHalfW, wallH);

  // Bake all 4 splayed side walls + seat top into 1 merged geometry and 4 foot pads + plaque into 1 trim geometry
  const toBakedPart = (src: THREE.BufferGeometry, mat: THREE.Matrix4): THREE.BufferGeometry => {
    const g = src.index ? src.toNonIndexed() : src.clone();
    g.applyMatrix4(mat);
    return g;
  };
  const bodyParts: THREE.BufferGeometry[] = [];
  const trimParts: THREE.BufferGeometry[] = [];
  const mPivot = new THREE.Matrix4();
  const mLocal = new THREE.Matrix4();
  const mFinal = new THREE.Matrix4();
  const qRot = new THREE.Quaternion();
  const eRot = new THREE.Euler();
  const vPos = new THREE.Vector3();
  const vScale = new THREE.Vector3(1, 1, 1);

  for (let side = 0; side < 4; side++) {
    mPivot.makeRotationY((side * Math.PI) / 2);
    eRot.set(-splayAngle, 0, 0);
    qRot.setFromEuler(eRot);
    vPos.set(0, 0.012, botHalfW - 0.008);
    mLocal.compose(vPos, qRot, vScale);
    mFinal.multiplyMatrices(mPivot, mLocal);
    bodyParts.push(toBakedPart(sideWallGeo, mFinal));

    if (side === 0) {
      vPos.set(0, 0.398, topHalfW + 0.008);
      mLocal.compose(vPos, qRot, vScale);
      mFinal.multiplyMatrices(mPivot, mLocal);
      trimParts.push(toBakedPart(plaqueGeo, mFinal));
    }
  }
  mFinal.makeTranslation(0, 0.426, 0);
  bodyParts.push(toBakedPart(seatTopGeo, mFinal));

  const footScale = new THREE.Vector3(1.12, 1, 1.12);
  const identityQuat = new THREE.Quaternion();
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      vPos.set(sx * (botHalfW - 0.012), 0.009, sz * (botHalfW - 0.012));
      mFinal.compose(vPos, identityQuat, footScale);
      trimParts.push(toBakedPart(footPadGeo, mFinal));
    }
  }

  const mergedBodyGeo = trackGeo(mergeGeometries(bodyParts, false) ?? sideWallGeo);
  const mergedTrimGeo = trackGeo(mergeGeometries(trimParts, false) ?? footPadGeo);
  for (const part of bodyParts) part.dispose();
  for (const part of trimParts) part.dispose();
  sideWallGeo.dispose();
  seatTopGeo.dispose();
  footPadGeo.dispose();
  plaqueGeo.dispose();

  const rattanMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: propTex.rattanWeaveMap ? 0xffffff : 0x7e543e,
      map: propTex.rattanWeaveMap ?? undefined,
      roughness: 0.64,
      metalness: 0.04,
    })
  );
  const plaqueMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x784f3a,
      roughness: 0.56,
      metalness: 0.05,
    })
  );

  return (
    parent: THREE.Object3D,
    x: number,
    floorY: number,
    z: number,
    name: string,
    wearSeed = 0
  ): THREE.Group => {
    const stoolGroup = new THREE.Group();
    stoolGroup.name = name;
    stoolGroup.position.set(x, floorY, z);
    stoolGroup.rotation.y = wearSeed > 0 ? (((wearSeed * 37) % 11) - 5) * 0.024 : 0;

    stoolGroup.add(new THREE.Mesh(mergedBodyGeo, rattanMat));
    stoolGroup.add(new THREE.Mesh(mergedTrimGeo, plaqueMat));

    parent.add(stoolGroup);
    return stoolGroup;
  };
}

export function getKulkasAnchor(
  spec: { x: number; z: number } = BETUAH_L1_KULKAS
): { x: number; z: number } {
  return { x: spec.x, z: spec.z };
}
