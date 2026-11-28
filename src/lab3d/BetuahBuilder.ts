import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import type { InteractablePart } from '../store/useLabStore';
import {
  BETUAH_BOUNDS,
  BETUAH_DEPTH,
  BETUAH_ENTRANCE_BOUNDS,
  BETUAH_L1_ETALASE_FRONT,
  BETUAH_L1_ETALASE_SIDE,
  BETUAH_L1_HEIGHT,
  BETUAH_L1_KULKAS,
  BETUAH_L1_RIGHT_TABLE,
  BETUAH_L1_SQUARE_TABLES,
  BETUAH_L2_CENTER_TABLES,
  BETUAH_L2_DISHWASH_BOUNDS,
  BETUAH_L2_FLOOR_Y,
  BETUAH_L2_HEIGHT,
  BETUAH_L2_LEFT_TABLES,
  BETUAH_L2_RIGHT_TABLES,
  BETUAH_L2_WC_BOUNDS,
  BETUAH_ORIGIN,
  BETUAH_ROOF_Y,
  BETUAH_SLAB_THICKNESS,
  BETUAH_STAIR_BOUNDS,
  BETUAH_WIDTH,
  type RectFurnitureSpec,
} from './betuahLayout';

export const BETUAH_OPEN_SOURCE_MODELS = {
  table: '/models/betuah/table.glb',
  stoolBarSquare: '/models/betuah/stoolBarSquare.glb',
  chairDesk: '/models/betuah/chairDesk.glb',
  kitchenFridgeLarge: '/models/betuah/kitchenFridgeLarge.glb',
  kitchenSink: '/models/betuah/kitchenSink.glb',
  toiletSquare: '/models/betuah/toiletSquare.glb',
  bathroomSink: '/models/betuah/bathroomSink.glb',
  bathroomMirror: '/models/betuah/bathroomMirror.glb',
  laptop: '/models/betuah/laptop.glb',
  pottedPlant: '/models/betuah/pottedPlant.glb',
  trashcan: '/models/betuah/trashcan.glb',
  dishrackPlates: '/models/betuah/dishrack_plates.gltf',
  foodDinner: '/models/betuah/food_dinner.gltf',
  foodStew: '/models/betuah/food_stew.gltf',
  potStew: '/models/betuah/pot_A_stew.gltf',
  ketchup: '/models/betuah/ketchup.gltf',
} as const;

export type BetuahModelKey = keyof typeof BETUAH_OPEN_SOURCE_MODELS;

export interface BetuahBuildOptions {
  autoLoadAssets?: boolean;
}

export interface BetuahHandle {
  group: THREE.Group;
  interactables: THREE.Object3D[];
  update: (state: { wcDoorOpen: boolean }, dtSec: number) => void;
  dispose: () => void;
}

function registerInteractable(
  list: THREE.Object3D[],
  mesh: THREE.Object3D,
  part: InteractablePart
): void {
  mesh.userData = { pcId: null, part, active: true };
  list.push(mesh);
}

function createSignTexture(
  width: number,
  height: number,
  bgColor: string,
  borderColor: string,
  title: string,
  subtitle?: string,
  titleColor = '#ffffff',
  subColor = '#fef08a'
): THREE.CanvasTexture | null {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  let ctx: CanvasRenderingContext2D | null = null;
  try {
    ctx = canvas.getContext('2d');
  } catch {
    ctx = null;
  }
  if (!ctx) return null;

  ctx.fillStyle = bgColor;
  ctx.fillRect(0, 0, width, height);
  ctx.strokeStyle = borderColor;
  ctx.lineWidth = Math.max(4, Math.round(height * 0.05));
  ctx.strokeRect(6, 6, width - 12, height - 12);

  const maxTextWidth = width - 28;
  ctx.fillStyle = titleColor;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  if (subtitle) {
    ctx.font = `bold ${Math.round(height * 0.34)}px "Segoe UI", Arial, sans-serif`;
    ctx.fillText(title, width / 2, height * 0.38, maxTextWidth);
    ctx.fillStyle = subColor;
    ctx.font = `600 ${Math.round(height * 0.19)}px "Segoe UI", Arial, sans-serif`;
    ctx.fillText(subtitle, width / 2, height * 0.72, maxTextWidth);
  } else {
    ctx.font = `bold ${Math.round(height * 0.42)}px "Segoe UI", Arial, sans-serif`;
    ctx.fillText(title, width / 2, height / 2, maxTextWidth);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}

function createTileTexture(
  baseHex: string,
  groutHex: string,
  grid: number
): THREE.CanvasTexture | null {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  let ctx: CanvasRenderingContext2D | null = null;
  try {
    ctx = canvas.getContext('2d');
  } catch {
    ctx = null;
  }
  if (!ctx) return null;

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, size, size);
  ctx.strokeStyle = groutHex;
  ctx.lineWidth = 3;
  const step = size / grid;
  for (let i = 0; i <= grid; i++) {
    const pos = Math.round(i * step);
    ctx.beginPath();
    ctx.moveTo(pos, 0);
    ctx.lineTo(pos, size);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, pos);
    ctx.lineTo(size, pos);
    ctx.stroke();
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(6, 7);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}

export function buildBetuahVenue(
  scene: THREE.Scene,
  options: BetuahBuildOptions = {}
): BetuahHandle {
  const group = new THREE.Group();
  group.name = 'RumahMakanBetuahGroup';
  const interactables: THREE.Object3D[] = [];

  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];
  const textures: THREE.Texture[] = [];
  const loadedRoots: THREE.Object3D[] = [];
  let disposed = false;

  const trackGeo = <T extends THREE.BufferGeometry>(geo: T): T => {
    geometries.push(geo);
    return geo;
  };
  const trackMat = <T extends THREE.Material>(mat: T): T => {
    materials.push(mat);
    return mat;
  };
  const trackTex = <T extends THREE.Texture | null>(tex: T): T => {
    if (tex) textures.push(tex);
    return tex;
  };
  const sharedHitboxMat = trackMat(new THREE.MeshBasicMaterial({ visible: false }));

  interface ModelSlotSpec {
    modelKey: BetuahModelKey;
    slotGroup: THREE.Group;
    fallbackGroup: THREE.Group;
    width: number;
    height: number;
    depth: number;
    uniform?: boolean;
    tintHex?: number;
    tintBlend?: number;
    roughnessOverride?: number;
  }

  const pendingSlots = new Map<BetuahModelKey, ModelSlotSpec[]>();

  const registerModelSlot = (
    parent: THREE.Object3D,
    modelKey: BetuahModelKey,
    x: number,
    y: number,
    z: number,
    rotY: number,
    width: number,
    height: number,
    depth: number,
    opts: {
      name?: string;
      uniform?: boolean;
      tintHex?: number;
      tintBlend?: number;
      roughnessOverride?: number;
    } = {}
  ): { slotGroup: THREE.Group; fallbackGroup: THREE.Group } => {
    const slotGroup = new THREE.Group();
    if (opts.name) slotGroup.name = opts.name;
    slotGroup.position.set(x, y, z);
    slotGroup.rotation.y = rotY;

    const fallbackGroup = new THREE.Group();
    slotGroup.add(fallbackGroup);
    parent.add(slotGroup);

    const list = pendingSlots.get(modelKey) ?? [];
    list.push({
      modelKey,
      slotGroup,
      fallbackGroup,
      width,
      height,
      depth,
      uniform: opts.uniform,
      tintHex: opts.tintHex,
      tintBlend: opts.tintBlend,
      roughnessOverride: opts.roughnessOverride,
    });
    pendingSlots.set(modelKey, list);
    return { slotGroup, fallbackGroup };
  };

  const populateSlot = (template: THREE.Group, slot: ModelSlotSpec): void => {
    const clone = template.clone(true);
    const tintColor = slot.tintHex !== undefined ? new THREE.Color(slot.tintHex) : null;
    const blend = slot.tintBlend ?? 0.82;

    if (tintColor || slot.roughnessOverride !== undefined) {
      clone.traverse((child) => {
        if (!(child instanceof THREE.Mesh) || !child.material) return;
        const applyMat = (orig: THREE.Material): THREE.Material => {
          const next = orig.clone();
          if (next instanceof THREE.MeshStandardMaterial) {
            if (tintColor) {
              next.color.lerp(tintColor, blend);
            }
            if (slot.roughnessOverride !== undefined) {
              next.roughness = slot.roughnessOverride;
            }
          }
          trackMat(next);
          return next;
        };
        if (Array.isArray(child.material)) {
          child.material = child.material.map(applyMat);
        } else {
          child.material = applyMat(child.material);
        }
      });
    }

    clone.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(clone);
    const size = new THREE.Vector3();
    box.getSize(size);
    if (size.x > 1e-4 && size.y > 1e-4 && size.z > 1e-4) {
      if (slot.uniform) {
        const s = Math.min(slot.width / size.x, slot.height / size.y, slot.depth / size.z);
        clone.scale.setScalar(s);
      } else {
        clone.scale.set(slot.width / size.x, slot.height / size.y, slot.depth / size.z);
      }
      clone.updateMatrixWorld(true);
      const scaledBox = new THREE.Box3().setFromObject(clone);
      const center = new THREE.Vector3();
      scaledBox.getCenter(center);
      clone.position.set(-center.x, -scaledBox.min.y, -center.z);
    }

    slot.fallbackGroup.visible = false;
    slot.slotGroup.add(clone);
  };

  // Textures
  const floorTileTex = trackTex(createTileTexture('#efe7da', '#d4c6b0', 4));
  const wetTileTex = trackTex(createTileTexture('#e4eef4', '#94b5cb', 6));

  // Shared materials
  const floorMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xf4ede0,
      map: floorTileTex ?? undefined,
      roughness: 0.72,
      metalness: 0.05,
    })
  );
  const wetFloorMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xecf5fb,
      map: wetTileTex ?? undefined,
      roughness: 0.45,
      metalness: 0.08,
    })
  );
  const creamWallMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xf5ebd8,
      roughness: 0.88,
      metalness: 0.02,
    })
  );
  const ceilingMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfaf7f0,
      roughness: 0.9,
      metalness: 0.02,
    })
  );
  const woodBrownMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x9a5528,
      roughness: 0.52,
      metalness: 0.08,
    })
  );
  const darkWoodMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x5c2e14,
      roughness: 0.62,
      metalness: 0.06,
    })
  );
  const chairSeatMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x733a1b,
      roughness: 0.58,
      metalness: 0.06,
    })
  );
  const baksoPlasticMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xdc2626,
      roughness: 0.36,
      metalness: 0.04,
    })
  );
  const baksoHoleMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x450a0a,
      roughness: 0.65,
      metalness: 0.02,
    })
  );
  const etalaseYellowMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfacc15,
      roughness: 0.38,
      metalness: 0.14,
    })
  );
  const kulkasBlueMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x1d4ed8,
      roughness: 0.34,
      metalness: 0.22,
    })
  );
  const metalChromeMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xdbe2ea,
      roughness: 0.24,
      metalness: 0.82,
    })
  );
  const darkMetalMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x2a313c,
      roughness: 0.42,
      metalness: 0.62,
    })
  );
  const glassMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xdff2ff,
      transparent: true,
      opacity: 0.34,
      roughness: 0.08,
      metalness: 0.06,
      side: THREE.DoubleSide,
    })
  );
  const stairTreadMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x5c361e,
      roughness: 0.72,
      metalness: 0.08,
    })
  );
  const sidewalkMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x9aa3af,
      roughness: 0.9,
      metalness: 0.04,
    })
  );
  const ceramicWhiteMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xf8fafc,
      roughness: 0.28,
      metalness: 0.08,
    })
  );
  const wcDoorMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x854d27,
      roughness: 0.56,
      metalness: 0.08,
    })
  );
  const lampEmissiveMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfff8e6,
      emissive: 0xffedd5,
      emissiveIntensity: 0.95,
      roughness: 0.2,
    })
  );

  // Reusable helpers
  const addBox = (
    parent: THREE.Object3D,
    w: number,
    h: number,
    d: number,
    x: number,
    y: number,
    z: number,
    mat: THREE.Material
  ): THREE.Mesh => {
    const mesh = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w, h, d)), mat);
    mesh.position.set(x, y, z);
    parent.add(mesh);
    return mesh;
  };

  const addPlasticBaksoStool = (
    parent: THREE.Object3D,
    x: number,
    floorY: number,
    z: number,
    name: string
  ): THREE.Group => {
    const { slotGroup, fallbackGroup } = registerModelSlot(
      parent,
      'stoolBarSquare',
      x,
      floorY,
      z,
      0,
      0.32,
      0.45,
      0.32,
      {
        name,
        uniform: true,
        tintHex: 0xdc2626,
        tintBlend: 0.88,
        roughnessOverride: 0.36,
      }
    );

    // Molded square plastic seat + skirt + center grab hole (fallback for jsdom/offline)
    addBox(fallbackGroup, 0.3, 0.035, 0.3, 0, 0.44, 0, baksoPlasticMat);
    addBox(fallbackGroup, 0.285, 0.055, 0.285, 0, 0.405, 0, baksoPlasticMat);
    addBox(fallbackGroup, 0.085, 0.008, 0.032, 0, 0.46, 0, baksoHoleMat);

    // 4 splayed plastic legs + mid-height reinforcing crossbars
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        const leg = addBox(
          fallbackGroup,
          0.038,
          0.42,
          0.038,
          sx * 0.12,
          0.21,
          sz * 0.12,
          baksoPlasticMat
        );
        leg.rotation.z = -sx * 0.08;
        leg.rotation.x = sz * 0.08;
      }
    }
    addBox(fallbackGroup, 0.24, 0.024, 0.024, 0, 0.16, 0.125, baksoPlasticMat);
    addBox(fallbackGroup, 0.24, 0.024, 0.024, 0, 0.16, -0.125, baksoPlasticMat);
    addBox(fallbackGroup, 0.024, 0.024, 0.24, 0.125, 0.16, 0, baksoPlasticMat);
    addBox(fallbackGroup, 0.024, 0.024, 0.24, -0.125, 0.16, 0, baksoPlasticMat);

    return slotGroup;
  };

  const addWoodChair = (
    parent: THREE.Object3D,
    cx: number,
    floorY: number,
    cz: number,
    facingAngle: number,
    name: string
  ): THREE.Group => {
    const { slotGroup, fallbackGroup } = registerModelSlot(
      parent,
      'chairDesk',
      cx,
      floorY,
      cz,
      facingAngle,
      0.56,
      0.92,
      0.56,
      { name, uniform: true }
    );
    addBox(fallbackGroup, 0.38, 0.045, 0.38, 0, 0.44, 0, chairSeatMat);
    addBox(fallbackGroup, 0.38, 0.44, 0.045, 0, 0.68, -0.17, woodBrownMat);
    for (const lx of [-0.15, 0.15]) {
      for (const lz of [-0.15, 0.15]) {
        addBox(fallbackGroup, 0.045, 0.44, 0.045, lx, 0.22, lz, darkWoodMat);
      }
    }
    return slotGroup;
  };

  const addDiningTable = (
    parent: THREE.Object3D,
    spec: RectFurnitureSpec,
    floorY: number,
    seatingMode: 'PLASTIC_BAKSO_L1' | 'PLASTIC_BAKSO_L2' | 'NONE'
  ): void => {
    const tableHeight = 0.76;
    const topThickness = 0.055;
    const { fallbackGroup } = registerModelSlot(
      parent,
      'table',
      spec.x,
      floorY,
      spec.z,
      0,
      spec.width,
      tableHeight,
      spec.depth,
      {
        uniform: false,
        tintHex: 0x9a5528,
        tintBlend: 0.84,
        roughnessOverride: 0.54,
      }
    );

    // Fallback tabletop + 4 legs
    addBox(
      fallbackGroup,
      spec.width,
      topThickness,
      spec.depth,
      0,
      tableHeight - topThickness / 2,
      0,
      woodBrownMat
    );
    const legInsetX = Math.max(0.08, spec.width / 2 - 0.09);
    const legInsetZ = Math.max(0.08, spec.depth / 2 - 0.09);
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        addBox(
          fallbackGroup,
          0.06,
          tableHeight - topThickness,
          0.06,
          sx * legInsetX,
          (tableHeight - topThickness) / 2,
          sz * legInsetZ,
          darkWoodMat
        );
      }
    }

    if (seatingMode === 'NONE') return;

    const stoolName =
      seatingMode === 'PLASTIC_BAKSO_L1' ? 'BetuahL1PlasticStool' : 'BetuahL2Chair';
    const offset = 0.18;

    if (spec.depth > spec.width * 1.45) {
      const rows = spec.depth > 2.2 ? [-0.72, 0, 0.72] : [-0.48, 0.48];
      for (const rz of rows) {
        addPlasticBaksoStool(parent, spec.x - spec.width / 2 - offset, floorY, spec.z + rz, stoolName);
        addPlasticBaksoStool(parent, spec.x + spec.width / 2 + offset, floorY, spec.z + rz, stoolName);
      }
    } else if (spec.width > spec.depth * 1.45) {
      const cols = spec.width > 1.9 ? [-0.68, 0, 0.68] : [-0.44, 0.44];
      for (const cx of cols) {
        addPlasticBaksoStool(parent, spec.x + cx, floorY, spec.z - spec.depth / 2 - offset, stoolName);
        addPlasticBaksoStool(parent, spec.x + cx, floorY, spec.z + spec.depth / 2 + offset, stoolName);
      }
    } else {
      // Square table: 4 plastic bakso stools around all 4 sides
      addPlasticBaksoStool(parent, spec.x, floorY, spec.z - spec.depth / 2 - offset, stoolName);
      addPlasticBaksoStool(parent, spec.x, floorY, spec.z + spec.depth / 2 + offset, stoolName);
      addPlasticBaksoStool(parent, spec.x - spec.width / 2 - offset, floorY, spec.z, stoolName);
      addPlasticBaksoStool(parent, spec.x + spec.width / 2 + offset, floorY, spec.z, stoolName);
    }
  };

  // =========================================================================
  // 1. FLOOR SLABS & PERIMETER WALLS (L1 + L2)
  // =========================================================================
  const totalHeight = BETUAH_ROOF_Y;

  // L1 ground floor
  addBox(
    group,
    BETUAH_WIDTH,
    0.16,
    BETUAH_DEPTH,
    BETUAH_ORIGIN.x,
    -0.08,
    BETUAH_ORIGIN.z,
    floorMat
  );

  // Exterior entrance sidewalk porch south of Pintu Masuk L1
  addBox(
    group,
    BETUAH_WIDTH + 2.4,
    0.14,
    3.2,
    BETUAH_ORIGIN.x,
    -0.07,
    BETUAH_BOUNDS.maxZ + 1.6,
    sidewalkMat
  );

  // North back wall (z = -6.0, full height L1+L2)
  addBox(
    group,
    BETUAH_WIDTH + 0.24,
    totalHeight,
    0.16,
    BETUAH_ORIGIN.x,
    totalHeight / 2,
    BETUAH_BOUNDS.minZ - 0.08,
    creamWallMat
  );

  // East wall (+X = 45.2, full height L1+L2)
  addBox(
    group,
    0.16,
    totalHeight,
    BETUAH_DEPTH + 0.24,
    BETUAH_BOUNDS.maxX + 0.08,
    totalHeight / 2,
    BETUAH_ORIGIN.z,
    creamWallMat
  );

  // West wall (-X = 34.8): solid on L1, openings on L2 for WC & Dishwash
  addBox(
    group,
    0.16,
    BETUAH_L2_FLOOR_Y,
    BETUAH_DEPTH + 0.24,
    BETUAH_BOUNDS.minX - 0.08,
    BETUAH_L2_FLOOR_Y / 2,
    BETUAH_ORIGIN.z,
    creamWallMat
  );
  // L2 West wall north of WC door (z from -6.0 to -5.13)
  const wcDoorMinZ = BETUAH_L2_WC_BOUNDS.doorCenterZ - BETUAH_L2_WC_BOUNDS.doorHalfWidth;
  const wcDoorMaxZ = BETUAH_L2_WC_BOUNDS.doorCenterZ + BETUAH_L2_WC_BOUNDS.doorHalfWidth;
  addBox(
    group,
    0.16,
    BETUAH_L2_HEIGHT,
    wcDoorMinZ - BETUAH_BOUNDS.minZ,
    BETUAH_BOUNDS.minX - 0.08,
    BETUAH_L2_FLOOR_Y + BETUAH_L2_HEIGHT / 2,
    (BETUAH_BOUNDS.minZ + wcDoorMinZ) / 2,
    creamWallMat
  );
  // Transom above WC door
  addBox(
    group,
    0.16,
    BETUAH_L2_HEIGHT - 2.12,
    wcDoorMaxZ - wcDoorMinZ,
    BETUAH_BOUNDS.minX - 0.08,
    BETUAH_L2_FLOOR_Y + 2.12 + (BETUAH_L2_HEIGHT - 2.12) / 2,
    BETUAH_L2_WC_BOUNDS.doorCenterZ,
    creamWallMat
  );
  // L2 West wall between WC door and Dishwash door
  addBox(
    group,
    0.16,
    BETUAH_L2_HEIGHT,
    BETUAH_L2_DISHWASH_BOUNDS.doorMinZ - wcDoorMaxZ,
    BETUAH_BOUNDS.minX - 0.08,
    BETUAH_L2_FLOOR_Y + BETUAH_L2_HEIGHT / 2,
    (wcDoorMaxZ + BETUAH_L2_DISHWASH_BOUNDS.doorMinZ) / 2,
    creamWallMat
  );
  // Transom above Dishwash doorway
  addBox(
    group,
    0.16,
    BETUAH_L2_HEIGHT - 2.18,
    BETUAH_L2_DISHWASH_BOUNDS.doorMaxZ - BETUAH_L2_DISHWASH_BOUNDS.doorMinZ,
    BETUAH_BOUNDS.minX - 0.08,
    BETUAH_L2_FLOOR_Y + 2.18 + (BETUAH_L2_HEIGHT - 2.18) / 2,
    (BETUAH_L2_DISHWASH_BOUNDS.doorMinZ + BETUAH_L2_DISHWASH_BOUNDS.doorMaxZ) / 2,
    creamWallMat
  );
  // L2 West wall south of Dishwash doorway to South corner
  addBox(
    group,
    0.16,
    BETUAH_L2_HEIGHT,
    BETUAH_BOUNDS.maxZ - BETUAH_L2_DISHWASH_BOUNDS.doorMaxZ,
    BETUAH_BOUNDS.minX - 0.08,
    BETUAH_L2_FLOOR_Y + BETUAH_L2_HEIGHT / 2,
    (BETUAH_L2_DISHWASH_BOUNDS.doorMaxZ + BETUAH_BOUNDS.maxZ) / 2,
    creamWallMat
  );

  // South front wall (z = +6.0): open entrance at center on L1, solid upper wall on L2
  const doorLeftX = BETUAH_ENTRANCE_BOUNDS.x - BETUAH_ENTRANCE_BOUNDS.halfWidth;
  const doorRightX = BETUAH_ENTRANCE_BOUNDS.x + BETUAH_ENTRANCE_BOUNDS.halfWidth;
  addBox(
    group,
    doorLeftX - BETUAH_BOUNDS.minX,
    BETUAH_L1_HEIGHT,
    0.16,
    (BETUAH_BOUNDS.minX + doorLeftX) / 2,
    BETUAH_L1_HEIGHT / 2,
    BETUAH_BOUNDS.maxZ + 0.08,
    creamWallMat
  );
  addBox(
    group,
    BETUAH_BOUNDS.maxX - doorRightX,
    BETUAH_L1_HEIGHT,
    0.16,
    (doorRightX + BETUAH_BOUNDS.maxX) / 2,
    BETUAH_L1_HEIGHT / 2,
    BETUAH_BOUNDS.maxZ + 0.08,
    creamWallMat
  );
  // L2 South wall (plus header above L1 entrance)
  addBox(
    group,
    BETUAH_WIDTH + 0.24,
    totalHeight - 2.38,
    0.16,
    BETUAH_ORIGIN.x,
    2.38 + (totalHeight - 2.38) / 2,
    BETUAH_BOUNDS.maxZ + 0.08,
    creamWallMat
  );

  // Roof ceiling over main building
  addBox(
    group,
    BETUAH_WIDTH + 0.4,
    0.16,
    BETUAH_DEPTH + 0.4,
    BETUAH_ORIGIN.x,
    BETUAH_ROOF_Y + 0.08,
    BETUAH_ORIGIN.z,
    ceilingMat
  );

  // L2 intermediate floor slab with stairwell cutout at Back-Center/Back-Right
  // Stairwell void: x in [40.8, 44.75], z in [-6.0, -4.60]
  // Slab A (main south portion z in [-4.60, +6.0])
  addBox(
    group,
    BETUAH_WIDTH,
    BETUAH_SLAB_THICKNESS,
    BETUAH_BOUNDS.maxZ - BETUAH_STAIR_BOUNDS.maxZ,
    BETUAH_ORIGIN.x,
    BETUAH_L1_HEIGHT + BETUAH_SLAB_THICKNESS / 2,
    (BETUAH_STAIR_BOUNDS.maxZ + BETUAH_BOUNDS.maxZ) / 2,
    floorMat
  );
  // Slab B (west of stairwell opening: x in [34.8, 40.85], z in [-6.0, -4.60])
  addBox(
    group,
    40.85 - BETUAH_BOUNDS.minX,
    BETUAH_SLAB_THICKNESS,
    BETUAH_STAIR_BOUNDS.maxZ - BETUAH_BOUNDS.minZ,
    (BETUAH_BOUNDS.minX + 40.85) / 2,
    BETUAH_L1_HEIGHT + BETUAH_SLAB_THICKNESS / 2,
    (BETUAH_BOUNDS.minZ + BETUAH_STAIR_BOUNDS.maxZ) / 2,
    floorMat
  );
  // Slab C (far-east sliver beside stairs: x in [44.75, 45.2])
  addBox(
    group,
    BETUAH_BOUNDS.maxX - 44.75,
    BETUAH_SLAB_THICKNESS,
    BETUAH_STAIR_BOUNDS.maxZ - BETUAH_BOUNDS.minZ,
    (44.75 + BETUAH_BOUNDS.maxX) / 2,
    BETUAH_L1_HEIGHT + BETUAH_SLAB_THICKNESS / 2,
    (BETUAH_BOUNDS.minZ + BETUAH_STAIR_BOUNDS.maxZ) / 2,
    floorMat
  );

  // =========================================================================
  // 2. SIGNBOARDS, ENTRANCE PORTAL & STOREFRONT AWNING
  // =========================================================================
  const frontSignTex = trackTex(
    createSignTexture(
      512,
      128,
      '#991b1b',
      '#facc15',
      'RUMAH MAKAN BETUAH',
      'MASAKAN PADANG & ANEKA LAUK · L1 & L2'
    )
  );
  if (frontSignTex) {
    const mat = trackMat(
      new THREE.MeshBasicMaterial({ map: frontSignTex })
    );
    const signMesh = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(3.8, 0.88)), mat);
    signMesh.position.set(BETUAH_ORIGIN.x, 3.02, BETUAH_BOUNDS.maxZ + 0.19);
    group.add(signMesh);
  }

  // Interior return portal plaque facing into L1 right beside the exit doorway
  const returnSignTex = trackTex(
    createSignTexture(
      512,
      128,
      '#0f172a',
      '#38bdf8',
      'PINTU KELUAR BETUAH',
      'KEMBALI KE LAB UNIKOM [B]'
    )
  );
  if (returnSignTex) {
    const mat = trackMat(new THREE.MeshBasicMaterial({ map: returnSignTex }));
    const signMesh = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(1.75, 0.44)), mat);
    signMesh.position.set(BETUAH_ORIGIN.x, 2.15, BETUAH_BOUNDS.maxZ - 0.04);
    signMesh.rotation.y = Math.PI;
    group.add(signMesh);
  }

  // Interactive Betuah -> Lab exit portal hitbox at Pintu Masuk L1
  const betuahExitPortalHitbox = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(2.2, 2.3, 0.5)),
    sharedHitboxMat
  );
  betuahExitPortalHitbox.name = 'BetuahExitPortalHitbox';
  betuahExitPortalHitbox.position.set(
    BETUAH_ENTRANCE_BOUNDS.x,
    1.15,
    BETUAH_ENTRANCE_BOUNDS.z
  );
  group.add(betuahExitPortalHitbox);
  registerInteractable(interactables, betuahExitPortalHitbox, 'BETUAH_EXIT_PORTAL');

  // =========================================================================
  // 3. LANTAI 1 FURNITURE (IMAGE 1)
  // =========================================================================
  for (const [idx, spec] of BETUAH_L1_SQUARE_TABLES.entries()) {
    addDiningTable(group, spec, 0, 'PLASTIC_BAKSO_L1');
    registerModelSlot(group, 'ketchup', spec.x + 0.12, 0.76, spec.z - 0.1, idx * 0.6, 0.1, 0.24, 0.1, {
      uniform: true,
    });
  }

  // Potted plants flanking the inside of Pintu Masuk L1
  for (const px of [BETUAH_BOUNDS.minX + 0.55, BETUAH_BOUNDS.maxX - 0.55]) {
    const { fallbackGroup } = registerModelSlot(
      group,
      'pottedPlant',
      px,
      0,
      BETUAH_BOUNDS.maxZ - 0.55,
      0,
      0.52,
      1.15,
      0.52,
      { uniform: true }
    );
    addBox(fallbackGroup, 0.28, 0.34, 0.28, 0, 0.17, 0, chairSeatMat);
  }

  // Front-Right long vertical rectangular counter: Meja Kasir with 1 chair inside
  const cashierGroup = new THREE.Group();
  cashierGroup.name = 'BetuahL1CashierCounter';
  addDiningTable(cashierGroup, BETUAH_L1_RIGHT_TABLE, 0, 'NONE');
  // Front modesty panel on West dining side
  addBox(
    cashierGroup,
    0.05,
    0.72,
    BETUAH_L1_RIGHT_TABLE.depth - 0.12,
    BETUAH_L1_RIGHT_TABLE.x - BETUAH_L1_RIGHT_TABLE.width / 2 + 0.04,
    0.36,
    BETUAH_L1_RIGHT_TABLE.z,
    darkWoodMat
  );
  // Open-source laptop POS register on cashier counter (facing East toward cashier chair)
  const { fallbackGroup: laptopFallback } = registerModelSlot(
    cashierGroup,
    'laptop',
    BETUAH_L1_RIGHT_TABLE.x - 0.06,
    0.76,
    BETUAH_L1_RIGHT_TABLE.z,
    Math.PI / 2,
    0.42,
    0.32,
    0.34,
    { uniform: true }
  );
  addBox(laptopFallback, 0.36, 0.09, 0.42, 0, 0.045, 0, darkMetalMat);
  addBox(laptopFallback, 0.04, 0.22, 0.28, -0.08, 0.2, 0, darkMetalMat);
  const kasirSignTex = trackTex(
    createSignTexture(256, 64, '#7c2d12', '#facc15', 'KASIR')
  );
  if (kasirSignTex) {
    const mat = trackMat(new THREE.MeshBasicMaterial({ map: kasirSignTex }));
    const signMesh = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.64, 0.18)), mat);
    signMesh.position.set(
      BETUAH_L1_RIGHT_TABLE.x - BETUAH_L1_RIGHT_TABLE.width / 2 - 0.01,
      0.55,
      BETUAH_L1_RIGHT_TABLE.z
    );
    signMesh.rotation.y = -Math.PI / 2;
    cashierGroup.add(signMesh);
  }
  group.add(cashierGroup);

  // Single chair placed INSIDE behind Meja Kasir (facing West toward customers)
  addWoodChair(
    group,
    BETUAH_L1_RIGHT_TABLE.x + BETUAH_L1_RIGHT_TABLE.width / 2 + 0.42,
    0,
    BETUAH_L1_RIGHT_TABLE.z,
    -Math.PI / 2,
    'BetuahL1CashierChair'
  );

  // Yellow L-shaped Etalase Makanan
  const buildEtalaseCounter = (spec: RectFurnitureSpec): void => {
    // Yellow lower cabinet base
    addBox(group, spec.width, 0.88, spec.depth, spec.x, 0.44, spec.z, etalaseYellowMat);
    // Chrome countertop trim
    addBox(
      group,
      spec.width + 0.04,
      0.04,
      spec.depth + 0.04,
      spec.x,
      0.9,
      spec.z,
      metalChromeMat
    );
    // Glass showcase box above counter
    addBox(group, spec.width - 0.06, 0.62, spec.depth - 0.06, spec.x, 1.23, spec.z, glassMat);
    // Top showcase frame bar
    addBox(
      group,
      spec.width,
      0.05,
      spec.depth,
      spec.x,
      1.56,
      spec.z,
      etalaseYellowMat
    );
  };
  buildEtalaseCounter(BETUAH_L1_ETALASE_FRONT);
  buildEtalaseCounter(BETUAH_L1_ETALASE_SIDE);

  // Food serving trays + KayKit dishes inside front & side yellow etalase
  const dishColors = [0xd97706, 0xb91c1c, 0x15803d, 0xf59e0b, 0x92400e];
  const etalaseFoodModels: BetuahModelKey[] = ['foodDinner', 'foodStew', 'potStew'];
  for (let i = 0; i < 5; i++) {
    const trayX = 35.35 + i * 0.78;
    const dishMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: dishColors[i % dishColors.length],
        roughness: 0.42,
      })
    );
    addBox(group, 0.56, 0.06, 0.42, trayX, 0.94, BETUAH_L1_ETALASE_FRONT.z, metalChromeMat);
    const { fallbackGroup: dishFb } = registerModelSlot(
      group,
      etalaseFoodModels[i % etalaseFoodModels.length],
      trayX,
      0.97,
      BETUAH_L1_ETALASE_FRONT.z,
      0,
      0.44,
      0.28,
      0.34,
      { uniform: true }
    );
    addBox(dishFb, 0.44, 0.08, 0.3, 0, 0.04, 0, dishMat);
  }
  for (let i = 0; i < 4; i++) {
    const trayZ = -3.7 + i * 0.92;
    const dishMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: dishColors[(i + 2) % dishColors.length],
        roughness: 0.42,
      })
    );
    addBox(group, 0.42, 0.06, 0.62, BETUAH_L1_ETALASE_SIDE.x, 0.94, trayZ, metalChromeMat);
    const { fallbackGroup: dishFb } = registerModelSlot(
      group,
      etalaseFoodModels[(i + 1) % etalaseFoodModels.length],
      BETUAH_L1_ETALASE_SIDE.x,
      0.97,
      trayZ,
      Math.PI / 2,
      0.44,
      0.28,
      0.34,
      { uniform: true }
    );
    addBox(dishFb, 0.3, 0.08, 0.48, 0, 0.04, 0, dishMat);
  }

  // Rice warmer pot & prep table behind Etalase
  addBox(group, 1.8, 0.85, 0.72, 36.2, 0.425, -5.5, metalChromeMat);
  const { fallbackGroup: stewPotFb } = registerModelSlot(
    group,
    'potStew',
    35.6,
    0.85,
    -5.48,
    0,
    0.55,
    0.45,
    0.55,
    { uniform: true }
  );
  addBox(stewPotFb, 0.48, 0.42, 0.48, 0, 0.21, 0, ceramicWhiteMat);

  // Blue Kulkas (Back-Center beside vertical etalase, open-source kitchenFridgeLarge.glb)
  const { fallbackGroup: kulkasFallback } = registerModelSlot(
    group,
    'kitchenFridgeLarge',
    BETUAH_L1_KULKAS.x,
    0,
    BETUAH_L1_KULKAS.z,
    0,
    BETUAH_L1_KULKAS.width,
    2.08,
    BETUAH_L1_KULKAS.depth - 0.22,
    {
      uniform: false,
      tintHex: 0x1d4ed8,
      tintBlend: 0.72,
      roughnessOverride: 0.34,
    }
  );
  addBox(
    kulkasFallback,
    BETUAH_L1_KULKAS.width,
    2.08,
    BETUAH_L1_KULKAS.depth - 0.14,
    0,
    1.04,
    -0.07,
    kulkasBlueMat
  );
  addBox(
    kulkasFallback,
    BETUAH_L1_KULKAS.width - 0.14,
    1.56,
    0.04,
    0,
    1.02,
    BETUAH_L1_KULKAS.depth / 2 - 0.04,
    glassMat
  );
  const kulkasBannerTex = trackTex(
    createSignTexture(256, 64, '#1e3a8a', '#60a5fa', 'KULKAS MINUMAN')
  );
  if (kulkasBannerTex) {
    const mat = trackMat(new THREE.MeshBasicMaterial({ map: kulkasBannerTex }));
    const mesh = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.92, 0.24)), mat);
    mesh.position.set(
      BETUAH_L1_KULKAS.x,
      1.95,
      BETUAH_L1_KULKAS.z + BETUAH_L1_KULKAS.depth / 2 + 0.02
    );
    group.add(mesh);
  }

  // =========================================================================
  // 4. TANGGA KEATAS / KEBAWAH (14-STEP STAIRCASE ALONG NORTH WALL)
  // =========================================================================
  const stepCount = BETUAH_STAIR_BOUNDS.stepCount;
  const stairRun = BETUAH_STAIR_BOUNDS.bottomX - BETUAH_STAIR_BOUNDS.topX;
  const stepWidthX = stairRun / stepCount;
  const stepDepthZ = BETUAH_STAIR_BOUNDS.maxZ - BETUAH_STAIR_BOUNDS.minZ;
  const stairCenterZ = (BETUAH_STAIR_BOUNDS.minZ + BETUAH_STAIR_BOUNDS.maxZ) / 2;

  for (let i = 0; i < stepCount; i++) {
    const frac = (i + 1) / stepCount;
    const stepH = frac * BETUAH_L2_FLOOR_Y;
    const stepX = BETUAH_STAIR_BOUNDS.bottomX - (i + 0.5) * stepWidthX;
    addBox(group, stepWidthX + 0.01, stepH, stepDepthZ, stepX, stepH / 2, stairCenterZ, stairTreadMat);
  }

  // Dining-side stair guardrail on L1 (leaving entrance open at Back-Right x >= 44.0)
  for (const px of [41.2, 42.1, 43.0, 43.85]) {
    addBox(group, 0.05, 0.96, 0.05, px, 0.48, BETUAH_STAIR_BOUNDS.maxZ + 0.04, darkMetalMat);
  }
  addBox(group, 2.75, 0.05, 0.06, 42.5, 0.96, BETUAH_STAIR_BOUNDS.maxZ + 0.04, darkMetalMat);

  // =========================================================================
  // 5. LANTAI 2 FURNITURE & ANNEXES (IMAGE 2)
  // =========================================================================
  // Bottom-Left stairwell bulkhead enclosure box (+X, -Z) with warm brown rim
  addBox(
    group,
    1.75,
    1.05,
    1.55,
    44.32,
    BETUAH_L2_FLOOR_Y + 0.525,
    -5.22,
    creamWallMat
  );
  addBox(group, 1.78, 0.06, 1.58, 44.32, BETUAH_L2_FLOOR_Y + 1.07, -5.22, woodBrownMat);

  // L2 Stairwell guardrail along Tangga kebawah
  for (const px of [41.75, 42.55, 43.35]) {
    addBox(
      group,
      0.05,
      0.98,
      0.05,
      px,
      BETUAH_L2_FLOOR_Y + 0.49,
      BETUAH_STAIR_BOUNDS.maxZ + 0.04,
      darkMetalMat
    );
  }
  addBox(
    group,
    1.7,
    0.05,
    0.06,
    42.55,
    BETUAH_L2_FLOOR_Y + 0.98,
    BETUAH_STAIR_BOUNDS.maxZ + 0.04,
    darkMetalMat
  );

  const l2Tables: RectFurnitureSpec[] = [
    ...BETUAH_L2_LEFT_TABLES,
    ...BETUAH_L2_CENTER_TABLES,
    ...BETUAH_L2_RIGHT_TABLES,
  ];
  for (const [idx, spec] of l2Tables.entries()) {
    addDiningTable(group, spec, BETUAH_L2_FLOOR_Y, 'PLASTIC_BAKSO_L2');
    if (idx % 2 === 0) {
      registerModelSlot(
        group,
        'ketchup',
        spec.x,
        BETUAH_L2_FLOOR_Y + 0.76,
        spec.z,
        idx * 0.4,
        0.1,
        0.24,
        0.1,
        { uniform: true }
      );
    }
  }

  // --- Annex 1: Tempat cuci piring (Mid-Right extending West) ---
  const dw = BETUAH_L2_DISHWASH_BOUNDS;
  const dwWidth = dw.maxX - dw.minX;
  const dwDepth = dw.maxZ - dw.minZ;
  const dwCx = (dw.minX + dw.maxX) / 2;
  const dwCz = (dw.minZ + dw.maxZ) / 2;
  addBox(
    group,
    dwWidth,
    BETUAH_SLAB_THICKNESS,
    dwDepth,
    dwCx,
    BETUAH_L1_HEIGHT + BETUAH_SLAB_THICKNESS / 2,
    dwCz,
    wetFloorMat
  );
  addBox(group, dwWidth + 0.16, 0.14, dwDepth + 0.16, dwCx, BETUAH_ROOF_Y + 0.07, dwCz, ceilingMat);
  // Dishwash exterior West wall, South wall, and shared partition with WC (North)
  addBox(
    group,
    0.16,
    BETUAH_L2_HEIGHT,
    dwDepth + 0.16,
    dw.minX - 0.08,
    BETUAH_L2_FLOOR_Y + BETUAH_L2_HEIGHT / 2,
    dwCz,
    creamWallMat
  );
  addBox(
    group,
    dwWidth + 0.16,
    BETUAH_L2_HEIGHT,
    0.14,
    dwCx,
    BETUAH_L2_FLOOR_Y + BETUAH_L2_HEIGHT / 2,
    dw.maxZ + 0.07,
    creamWallMat
  );
  addBox(
    group,
    dwWidth + 0.16,
    BETUAH_L2_HEIGHT,
    0.14,
    dwCx,
    BETUAH_L2_FLOOR_Y + BETUAH_L2_HEIGHT / 2,
    (dw.minZ + BETUAH_L2_WC_BOUNDS.maxZ) / 2,
    creamWallMat
  );
  // Kitchen sink bench + open-source kitchenSink, dishrack_plates & trashcan
  for (const sz of [dwCz - 0.62, dwCz + 0.56]) {
    const { fallbackGroup: sinkFb } = registerModelSlot(
      group,
      'kitchenSink',
      dw.minX + 0.42,
      BETUAH_L2_FLOOR_Y,
      sz,
      Math.PI / 2,
      1.15,
      0.92,
      0.76,
      { uniform: true }
    );
    addBox(sinkFb, 0.78, 0.86, 1.08, 0, 0.43, 0, metalChromeMat);
    addBox(sinkFb, 0.55, 0.04, 0.65, 0, 0.88, 0, darkMetalMat);
  }
  const { fallbackGroup: rackFb } = registerModelSlot(
    group,
    'dishrackPlates',
    dw.minX + 0.46,
    BETUAH_L2_FLOOR_Y + 0.89,
    dwCz + 0.82,
    Math.PI / 2,
    0.58,
    0.34,
    0.46,
    { uniform: true }
  );
  addBox(rackFb, 0.45, 0.26, 0.52, 0, 0.13, 0, ceramicWhiteMat);

  registerModelSlot(
    group,
    'trashcan',
    dw.minX + 2.3,
    BETUAH_L2_FLOOR_Y,
    dw.maxZ - 0.4,
    0,
    0.44,
    0.66,
    0.44,
    { uniform: true }
  );
  const dishwashSignTex = trackTex(
    createSignTexture(512, 96, '#0369a1', '#e0f2fe', 'TEMPAT CUCI PIRING')
  );
  if (dishwashSignTex) {
    const mat = trackMat(new THREE.MeshBasicMaterial({ map: dishwashSignTex }));
    const mesh = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(1.18, 0.28)), mat);
    mesh.position.set(
      BETUAH_BOUNDS.minX + 0.02,
      BETUAH_L2_FLOOR_Y + 2.38,
      (dw.doorMinZ + dw.doorMaxZ) / 2
    );
    mesh.rotation.y = Math.PI / 2;
    group.add(mesh);
  }

  // --- Annex 2: WC (Bottom-Right extending West with hinged interactive door) ---
  const wc = BETUAH_L2_WC_BOUNDS;
  const wcWidth = wc.maxX - wc.minX;
  const wcDepth = wc.maxZ - wc.minZ;
  const wcCx = (wc.minX + wc.maxX) / 2;
  const wcCz = (wc.minZ + wc.maxZ) / 2;
  addBox(
    group,
    wcWidth,
    BETUAH_SLAB_THICKNESS,
    wcDepth,
    wcCx,
    BETUAH_L1_HEIGHT + BETUAH_SLAB_THICKNESS / 2,
    wcCz,
    wetFloorMat
  );
  addBox(group, wcWidth + 0.16, 0.14, wcDepth + 0.16, wcCx, BETUAH_ROOF_Y + 0.07, wcCz, ceilingMat);
  // WC West and North walls
  addBox(
    group,
    0.16,
    BETUAH_L2_HEIGHT,
    wcDepth + 0.16,
    wc.minX - 0.08,
    BETUAH_L2_FLOOR_Y + BETUAH_L2_HEIGHT / 2,
    wcCz,
    creamWallMat
  );
  addBox(
    group,
    wcWidth + 0.16,
    BETUAH_L2_HEIGHT,
    0.14,
    wcCx,
    BETUAH_L2_FLOOR_Y + BETUAH_L2_HEIGHT / 2,
    wc.minZ - 0.07,
    creamWallMat
  );
  // Open-source toiletSquare, bathroomSink & bathroomMirror inside WC
  const { fallbackGroup: toiletFb } = registerModelSlot(
    group,
    'toiletSquare',
    wc.minX + 0.46,
    BETUAH_L2_FLOOR_Y,
    wc.minZ + 0.52,
    Math.PI / 2,
    0.72,
    0.82,
    0.54,
    { uniform: true }
  );
  addBox(toiletFb, 0.42, 0.42, 0.56, 0.08, 0.21, 0, ceramicWhiteMat);
  addBox(toiletFb, 0.24, 0.48, 0.48, -0.2, 0.62, 0, ceramicWhiteMat);

  const { fallbackGroup: bathSinkFb } = registerModelSlot(
    group,
    'bathroomSink',
    wc.minX + 0.65,
    BETUAH_L2_FLOOR_Y,
    wc.maxZ - 0.38,
    Math.PI,
    0.64,
    0.88,
    0.52,
    { uniform: true }
  );
  addBox(bathSinkFb, 0.52, 0.16, 0.42, 0, 0.78, 0, ceramicWhiteMat);

  const { fallbackGroup: mirrorFb } = registerModelSlot(
    group,
    'bathroomMirror',
    wc.minX + 0.65,
    BETUAH_L2_FLOOR_Y + 1.15,
    wc.maxZ - 0.12,
    Math.PI,
    0.58,
    0.75,
    0.08,
    { uniform: true }
  );
  addBox(mirrorFb, 0.52, 0.75, 0.04, 0, 0.375, 0, metalChromeMat);

  // WC Sign above doorway facing L2 main room
  const wcSignTex = trackTex(createSignTexture(192, 64, '#1e293b', '#38bdf8', 'WC'));
  if (wcSignTex) {
    const mat = trackMat(new THREE.MeshBasicMaterial({ map: wcSignTex }));
    const mesh = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.74, 0.25)), mat);
    mesh.position.set(BETUAH_BOUNDS.minX + 0.02, BETUAH_L2_FLOOR_Y + 2.34, wc.doorCenterZ);
    mesh.rotation.y = Math.PI / 2;
    group.add(mesh);
  }

  // Hinged WC Door Pivot (opens inward into WC so corridor walks cleanly)
  const wcDoorPivot = new THREE.Group();
  wcDoorPivot.name = 'BetuahWcDoorPivot';
  const doorHingeZ = wc.doorCenterZ - wc.doorHalfWidth + 0.04;
  wcDoorPivot.position.set(BETUAH_BOUNDS.minX, BETUAH_L2_FLOOR_Y, doorHingeZ);
  const doorWidth = wc.doorHalfWidth * 2 - 0.08;
  addBox(wcDoorPivot, 0.06, 2.08, doorWidth, 0, 1.04, doorWidth / 2, wcDoorMat);
  addBox(wcDoorPivot, 0.1, 0.05, 0.14, 0, 1.0, doorWidth - 0.12, metalChromeMat);

  const wcDoorHitbox = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.32, 2.08, doorWidth)),
    sharedHitboxMat
  );
  wcDoorHitbox.name = 'BetuahWcDoorHitbox';
  wcDoorHitbox.position.set(0, 1.04, doorWidth / 2);
  wcDoorPivot.add(wcDoorHitbox);
  registerInteractable(interactables, wcDoorHitbox, 'BETUAH_WC_DOOR');
  group.add(wcDoorPivot);

  // =========================================================================
  // 6. WARM CEILING LIGHTING (L1 & L2)
  // =========================================================================
  const lampPositions: Array<[number, number, number]> = [
    [37.4, BETUAH_L1_HEIGHT - 0.05, 2.8],
    [42.6, BETUAH_L1_HEIGHT - 0.05, 2.8],
    [39.8, BETUAH_L1_HEIGHT - 0.05, -2.5],
    [37.8, BETUAH_ROOF_Y - 0.05, 2.6],
    [42.4, BETUAH_ROOF_Y - 0.05, 2.6],
    [39.8, BETUAH_ROOF_Y - 0.05, -2.0],
    [33.0, BETUAH_ROOF_Y - 0.05, -1.85],
    [33.0, BETUAH_ROOF_Y - 0.05, -4.65],
  ];
  for (const [lx, ly, lz] of lampPositions) {
    addBox(group, 0.65, 0.04, 0.32, lx, ly, lz, lampEmissiveMat);
  }

  const l1LightMain = new THREE.PointLight(0xfff3e0, 2.2, 18, 1.05);
  l1LightMain.position.set(BETUAH_ORIGIN.x, 2.75, 1.8);
  const l1LightBack = new THREE.PointLight(0xfff5e4, 1.9, 17, 1.05);
  l1LightBack.position.set(BETUAH_ORIGIN.x - 0.6, 2.75, -3.2);
  const l2LightMain = new THREE.PointLight(0xfff4e2, 2.15, 18, 1.05);
  l2LightMain.position.set(BETUAH_ORIGIN.x, BETUAH_L2_FLOOR_Y + 2.55, 1.5);
  const l2LightAnnex = new THREE.PointLight(0xf1f8ff, 1.45, 12, 1.15);
  l2LightAnnex.position.set(33.4, BETUAH_L2_FLOOR_Y + 2.45, -3.1);
  group.add(l1LightMain, l1LightBack, l2LightMain, l2LightAnnex);

  scene.add(group);

  const isJsdomEnv =
    typeof window !== 'undefined' && /jsdom/i.test(window.navigator?.userAgent ?? '');
  const shouldLoadModels = options.autoLoadAssets !== false && !isJsdomEnv;

  if (shouldLoadModels) {
    const loader = new GLTFLoader();
    for (const [key, slots] of pendingSlots.entries()) {
      const url = BETUAH_OPEN_SOURCE_MODELS[key];
      try {
        loader.load(
          url,
          (gltf) => {
            if (disposed) {
              gltf.scene.traverse((obj) => {
                if (obj instanceof THREE.Mesh) {
                  obj.geometry?.dispose();
                }
              });
              return;
            }
            loadedRoots.push(gltf.scene);
            for (const slot of slots) {
              populateSlot(gltf.scene, slot);
            }
          },
          undefined,
          () => {
            // Keep procedural fallback visible on network/asset failure
          }
        );
      } catch {
        // Ignore loader errors in constrained test environments
      }
    }
  }

  let currentDoorAngle = 0;

  return {
    group,
    interactables,
    update: ({ wcDoorOpen }, dtSec) => {
      const targetAngle = wcDoorOpen ? -Math.PI * 0.48 : 0;
      const alpha = Math.min(1, dtSec * 10);
      currentDoorAngle += (targetAngle - currentDoorAngle) * alpha;
      wcDoorPivot.rotation.y = currentDoorAngle;
    },
    dispose: () => {
      disposed = true;
      scene.remove(group);
      for (const root of loadedRoots) {
        root.traverse((obj) => {
          if (!(obj instanceof THREE.Mesh)) return;
          obj.geometry?.dispose();
          const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
          for (const m of mats) {
            if (!m) continue;
            if ('map' in m && m.map instanceof THREE.Texture) {
              m.map.dispose();
            }
            m.dispose();
          }
        });
      }
      for (const geo of geometries) geo.dispose();
      for (const mat of materials) mat.dispose();
      for (const tex of textures) tex.dispose();
    },
  };
}
