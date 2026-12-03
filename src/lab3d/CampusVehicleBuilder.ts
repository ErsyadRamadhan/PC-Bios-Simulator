import * as THREE from 'three';
import { createContactShadowTexture } from './GraphicsEnvironment';

export type CampusCarArchetype = 'SEDAN_CLASSIC' | 'SUV' | 'MPV' | 'HATCHBACK';

export interface CampusCarSpec {
  id: string;
  x: number;
  y: number;
  z: number;
  rotY: number;
  archetype: CampusCarArchetype;
  bodyHex: number;
  bumperHex?: number;
  rimStyle?: 'WHITE_ALLOY' | 'SILVER_ALLOY' | 'BLACK_STEEL';
  hasRoofRails?: boolean;
  hasSpoiler?: boolean;
  boxyCityCar?: boolean;
  plateCode: string;
  optional?: boolean;
}

export interface CampusVehicleResources {
  geometries: THREE.BufferGeometry[];
  materials: THREE.Material[];
  textures: THREE.Texture[];
  tireGeo: THREE.CylinderGeometry;
  rimGeo: THREE.CylinderGeometry;
  spokeGeo: THREE.BoxGeometry;
  plateGeo: THREE.BoxGeometry;
  mirrorGeo: THREE.BoxGeometry;
  contactShadowGeo: THREE.PlaneGeometry;
  contactShadowMat: THREE.MeshBasicMaterial;
  tireMat: THREE.MeshStandardMaterial;
  glassMat: THREE.MeshPhysicalMaterial;
  darkTrimMat: THREE.MeshStandardMaterial;
  chromeMat: THREE.MeshStandardMaterial;
  headlightMat: THREE.MeshPhysicalMaterial;
  taillightMat: THREE.MeshPhysicalMaterial;
  amberMat: THREE.MeshStandardMaterial;
  whiteRimMat: THREE.MeshStandardMaterial;
  silverRimMat: THREE.MeshStandardMaterial;
  blackRimMat: THREE.MeshStandardMaterial;
  getBodyMat: (hex: number, roughness?: number, metalness?: number) => THREE.MeshPhysicalMaterial;
  getPlateMat: (plateCode: string, whitePlate: boolean) => THREE.MeshStandardMaterial;
  dispose: () => void;
}

function safeMakeCanvas(
  width: number,
  height: number
): { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D } | null {
  if (typeof document === 'undefined') return null;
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
  return { canvas, ctx };
}

export function createCampusVehicleResources(): CampusVehicleResources {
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

  const tireGeo = trackGeo(new THREE.CylinderGeometry(0.31, 0.31, 0.22, 18));
  const rimGeo = trackGeo(new THREE.CylinderGeometry(0.195, 0.195, 0.23, 14));
  const spokeGeo = trackGeo(new THREE.BoxGeometry(0.032, 0.238, 0.34));
  const plateGeo = trackGeo(new THREE.BoxGeometry(0.42, 0.12, 0.018));
  const mirrorGeo = trackGeo(new THREE.BoxGeometry(0.16, 0.1, 0.11));
  const contactShadowGeo = trackGeo(new THREE.PlaneGeometry(1, 1));
  const contactShadowTex = createContactShadowTexture(256);
  if (contactShadowTex) textures.push(contactShadowTex);
  const contactShadowMat = trackMat(
    new THREE.MeshBasicMaterial({
      ...(contactShadowTex ? { map: contactShadowTex } : { color: 0x0a0d12 }),
      transparent: true,
      opacity: contactShadowTex ? 0.86 : 0.36,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -3,
      polygonOffsetUnits: -3,
    })
  );

  const tireMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x15171b, roughness: 0.92, metalness: 0.04 })
  );
  const glassMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0x162430,
      roughness: 0.05,
      metalness: 0.14,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
      reflectivity: 0.98,
      envMapIntensity: 1.85,
    })
  );
  const darkTrimMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x1f242c, roughness: 0.68, metalness: 0.22 })
  );
  const chromeMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xe2e8f0,
      roughness: 0.14,
      metalness: 0.94,
      envMapIntensity: 1.6,
    })
  );
  const headlightMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xf8fafc,
      emissive: 0xe2e8f0,
      emissiveIntensity: 0.26,
      roughness: 0.08,
      metalness: 0.18,
      clearcoat: 1.0,
      clearcoatRoughness: 0.05,
      envMapIntensity: 1.6,
    })
  );
  const taillightMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xb91c1c,
      emissive: 0x7f1d1d,
      emissiveIntensity: 0.22,
      roughness: 0.12,
      metalness: 0.1,
      clearcoat: 1.0,
      clearcoatRoughness: 0.08,
      envMapIntensity: 1.4,
    })
  );
  const amberMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.2, metalness: 0.14 })
  );
  const whiteRimMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.24, metalness: 0.32 })
  );
  const silverRimMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xcbd5e1,
      roughness: 0.2,
      metalness: 0.84,
      envMapIntensity: 1.45,
    })
  );
  const blackRimMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x22262e, roughness: 0.48, metalness: 0.48 })
  );

  const bodyCache = new Map<string, THREE.MeshPhysicalMaterial>();
  const getBodyMat = (hex: number, roughness = 0.24, metalness = 0.42) => {
    const key = `${hex}|${roughness}|${metalness}`;
    const existing = bodyCache.get(key);
    if (existing) return existing;
    const isMatteTrim = roughness >= 0.55;
    const mat = trackMat(
      new THREE.MeshPhysicalMaterial({
        color: hex,
        roughness,
        metalness,
        clearcoat: isMatteTrim ? 0.0 : 1.0,
        clearcoatRoughness: isMatteTrim ? 0.6 : 0.08,
        envMapIntensity: isMatteTrim ? 0.7 : 1.45,
      })
    );
    bodyCache.set(key, mat);
    return mat;
  };

  const plateCache = new Map<string, THREE.MeshStandardMaterial>();
  const getPlateMat = (plateCode: string, whitePlate: boolean) => {
    const key = `${plateCode}|${whitePlate ? 1 : 0}`;
    const existing = plateCache.get(key);
    if (existing) return existing;
    let tex: THREE.CanvasTexture | null = null;
    const c = safeMakeCanvas(192, 64);
    if (c) {
      const { canvas, ctx } = c;
      ctx.fillStyle = whitePlate ? '#f8fafc' : '#0f172a';
      ctx.fillRect(0, 0, 192, 64);
      ctx.strokeStyle = whitePlate ? '#0f172a' : '#f8fafc';
      ctx.lineWidth = 3;
      ctx.strokeRect(3, 3, 186, 58);
      ctx.fillStyle = whitePlate ? '#0f172a' : '#ffffff';
      ctx.textAlign = 'center';
      ctx.font = 'bold 24px monospace';
      ctx.fillText(plateCode, 96, 36);
      ctx.font = 'bold 11px monospace';
      ctx.fillText('08 . 28', 96, 54);
      tex = new THREE.CanvasTexture(canvas);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.needsUpdate = true;
      textures.push(tex);
    }
    const mat = trackMat(
      new THREE.MeshStandardMaterial({
        ...(tex ? { map: tex } : { color: whitePlate ? 0xf8fafc : 0x0f172a }),
        roughness: 0.4,
        metalness: 0.12,
      })
    );
    plateCache.set(key, mat);
    return mat;
  };

  return {
    geometries,
    materials,
    textures,
    tireGeo,
    rimGeo,
    spokeGeo,
    plateGeo,
    mirrorGeo,
    contactShadowGeo,
    contactShadowMat,
    tireMat,
    glassMat,
    darkTrimMat,
    chromeMat,
    headlightMat,
    taillightMat,
    amberMat,
    whiteRimMat,
    silverRimMat,
    blackRimMat,
    getBodyMat,
    getPlateMat,
    dispose: () => {
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
      textures.forEach((t) => t.dispose());
    },
  };
}

export function buildCampusCar(
  spec: CampusCarSpec,
  res: CampusVehicleResources
): THREE.Group {
  const car = new THREE.Group();
  car.name = `CampusCar-${spec.id}`;
  car.position.set(spec.x, spec.y, spec.z);
  car.rotation.y = spec.rotY;

  const isSedan = spec.archetype === 'SEDAN_CLASSIC';
  const isSuv = spec.archetype === 'SUV';
  const isMpv = spec.archetype === 'MPV';
  const isBoxyCity = Boolean(spec.boxyCityCar);

  const length = isSedan ? 4.35 : isSuv ? 4.25 : isMpv ? 4.3 : isBoxyCity ? 3.38 : 3.55;
  const width = isBoxyCity ? 1.52 : isSedan ? 1.72 : 1.74;
  const wheelR = isSuv ? 0.34 : isBoxyCity ? 0.27 : 0.3;
  const wheelScale = wheelR / 0.31;
  const groundClearance = isSuv ? 0.26 : isSedan ? 0.17 : 0.2;
  const lowerH = isSedan ? 0.56 : isSuv ? 0.68 : isBoxyCity ? 0.64 : 0.62;
  const cabinH = isSedan ? 0.52 : isBoxyCity ? 0.72 : isSuv || isMpv ? 0.64 : 0.56;
  const cabinLen = isSedan ? 2.08 : isBoxyCity ? 2.16 : isSuv || isMpv ? 2.72 : 2.15;
  const cabinOffsetZ = isSedan ? -0.14 : isBoxyCity ? -0.26 : -0.34;
  const cabinW = width - 0.16;

  const bodyMat = res.getBodyMat(spec.bodyHex, 0.22, 0.44);
  const bumperMat =
    spec.bumperHex !== undefined
      ? res.getBodyMat(spec.bumperHex, 0.7, 0.12)
      : bodyMat;
  const rimMat =
    spec.rimStyle === 'WHITE_ALLOY'
      ? res.whiteRimMat
      : spec.rimStyle === 'BLACK_STEEL'
        ? res.blackRimMat
        : res.silverRimMat;
  const plateMat = res.getPlateMat(spec.plateCode, spec.archetype !== 'SEDAN_CLASSIC');

  const fallbackGroup = new THREE.Group();
  fallbackGroup.name = `ProceduralCarFallback-${spec.id}`;
  car.add(fallbackGroup);
  car.userData.fallbackGroup = fallbackGroup;

  const addPart = (
    w: number,
    h: number,
    d: number,
    x: number,
    y: number,
    z: number,
    mat: THREE.Material,
    castShadow = true
  ) => {
    const geo = new THREE.BoxGeometry(w, h, d);
    res.geometries.push(geo);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(x, y, z);
    mesh.castShadow = castShadow;
    mesh.receiveShadow = true;
    fallbackGroup.add(mesh);
    return mesh;
  };

  // Soft ground ambient-occlusion contact shadow anchoring the car to the conblock
  const contactShadow = new THREE.Mesh(res.contactShadowGeo, res.contactShadowMat);
  contactShadow.rotation.x = -Math.PI / 2;
  contactShadow.position.set(0, 0.008, 0);
  contactShadow.scale.set(width * 1.38, length * 1.18, 1);
  car.add(contactShadow);

  // Chassis lower underbody & dark rocker skirt
  addPart(width - 0.08, 0.14, length - 0.24, 0, groundClearance + 0.07, 0, res.darkTrimMat, false);

  // Main painted body belt
  const bodyCenterY = groundClearance + lowerH / 2 + 0.08;
  addPart(width, lowerH, length - 0.28, 0, bodyCenterY, 0, bodyMat, true);

  // Front & rear bumpers (contrasting matte-gray bumpers for Teal Atoz city car!)
  addPart(width + 0.02, 0.34, 0.22, 0, groundClearance + 0.22, length / 2 - 0.1, bumperMat, true);
  addPart(width + 0.02, 0.34, 0.22, 0, groundClearance + 0.22, -length / 2 + 0.1, bumperMat, true);

  // Lower side door cladding for SUV / boxy city car
  if (spec.bumperHex !== undefined || isSuv) {
    const cladMat = spec.bumperHex !== undefined ? bumperMat : res.darkTrimMat;
    addPart(width + 0.03, 0.2, length - 0.56, 0, groundClearance + 0.18, 0, cladMat, false);
  }

  // Cabin greenhouse (pillars + roof + recessed tinted windows)
  const cabinBaseY = groundClearance + lowerH + 0.08;
  const cabinCenterY = cabinBaseY + cabinH / 2;
  addPart(cabinW, cabinH, cabinLen, 0, cabinCenterY, cabinOffsetZ, bodyMat, true);

  // Side windows (staggered slightly proud of cabin sides to prevent z-fighting)
  addPart(cabinW + 0.025, cabinH - 0.14, cabinLen - 0.36, 0, cabinCenterY + 0.01, cabinOffsetZ, res.glassMat, false);

  // Sloped front windshield & rear glass
  const frontGlass = addPart(
    cabinW - 0.12,
    cabinH - 0.08,
    0.04,
    0,
    cabinCenterY,
    cabinOffsetZ + cabinLen / 2 + 0.08,
    res.glassMat,
    false
  );
  frontGlass.rotation.x = isBoxyCity ? -0.26 : -0.44;

  const rearGlass = addPart(
    cabinW - 0.14,
    cabinH - 0.1,
    0.04,
    0,
    cabinCenterY,
    cabinOffsetZ - cabinLen / 2 - 0.04,
    res.glassMat,
    false
  );
  rearGlass.rotation.x = isSedan ? 0.52 : isBoxyCity ? 0.14 : 0.28;

  // Classic 90s Accord chrome window beltline trim + subtle rear lip spoiler (Photos 1 & 8)
  if (isSedan) {
    addPart(cabinW + 0.04, 0.03, cabinLen - 0.18, 0, cabinBaseY + 0.04, cabinOffsetZ, res.chromeMat, false);
  }
  if (spec.hasSpoiler) {
    addPart(width - 0.18, 0.055, 0.18, 0, cabinBaseY + 0.08, -length / 2 + 0.24, bodyMat, true);
    addPart(0.06, 0.09, 0.14, -(width / 2 - 0.2), cabinBaseY + 0.03, -length / 2 + 0.24, bodyMat, false);
    addPart(0.06, 0.09, 0.14, width / 2 - 0.2, cabinBaseY + 0.03, -length / 2 + 0.24, bodyMat, false);
  }

  // Silver/black roof rails on SUVs (Silver BR-V & Black Rush in Photos 1 & 8)
  if (spec.hasRoofRails) {
    const railMat = spec.bodyHex > 0x666666 ? res.silverRimMat : res.darkTrimMat;
    const railY = cabinBaseY + cabinH + 0.04;
    addPart(0.05, 0.06, cabinLen - 0.38, -(cabinW / 2 - 0.12), railY, cabinOffsetZ, railMat, false);
    addPart(0.05, 0.06, cabinLen - 0.38, cabinW / 2 - 0.12, railY, cabinOffsetZ, railMat, false);
  }

  // Front grille, headlights, amber corners & taillights
  const frontZ = length / 2 - 0.01;
  const rearZ = -length / 2 + 0.01;
  const lampY = groundClearance + lowerH * 0.64;
  addPart(width * 0.48, 0.2, 0.04, 0, lampY - 0.06, frontZ, res.darkTrimMat, false);
  for (const sx of [-1, 1]) {
    addPart(0.32, 0.16, 0.05, sx * (width * 0.34), lampY, frontZ, res.headlightMat, false);
    addPart(0.1, 0.14, 0.05, sx * (width * 0.47), lampY, frontZ - 0.03, res.amberMat, false);
    addPart(0.34, 0.17, 0.05, sx * (width * 0.34), lampY + 0.02, rearZ, res.taillightMat, false);
    // Side mirrors
    const mirror = new THREE.Mesh(res.mirrorGeo, bodyMat);
    mirror.position.set(sx * (width / 2 + 0.07), cabinBaseY + 0.12, cabinOffsetZ + cabinLen / 2 - 0.14);
    fallbackGroup.add(mirror);
  }

  // Front & rear Bandung D license plates
  const fPlate = new THREE.Mesh(res.plateGeo, plateMat);
  fPlate.position.set(0, groundClearance + 0.24, frontZ + 0.02);
  const rPlate = new THREE.Mesh(res.plateGeo, plateMat);
  rPlate.position.set(0, groundClearance + 0.32, rearZ - 0.02);
  rPlate.rotation.y = Math.PI;
  fallbackGroup.add(fPlate, rPlate);

  // 4 grounded wheels with rims & spokes (exact tire contact y = 0)
  const axleHalfZ = length * 0.31;
  const axleHalfX = width / 2 - 0.06;
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const wg = new THREE.Group();
      wg.position.set(sx * axleHalfX, wheelR, sz * axleHalfZ);
      wg.scale.set(wheelScale, wheelScale, wheelScale);

      const tire = new THREE.Mesh(res.tireGeo, res.tireMat);
      tire.rotation.z = Math.PI / 2;
      tire.castShadow = true;
      const rim = new THREE.Mesh(res.rimGeo, rimMat);
      rim.rotation.z = Math.PI / 2;
      wg.add(tire, rim);

      if (spec.rimStyle !== 'BLACK_STEEL') {
        const spokeCount = spec.rimStyle === 'WHITE_ALLOY' ? 4 : 3;
        for (let k = 0; k < spokeCount; k += 1) {
          const sp = new THREE.Mesh(res.spokeGeo, rimMat);
          sp.rotation.z = Math.PI / 2;
          sp.rotation.x = (k * Math.PI) / spokeCount;
          wg.add(sp);
        }
      }
      fallbackGroup.add(wg);
    }
  }

  return car;
}
