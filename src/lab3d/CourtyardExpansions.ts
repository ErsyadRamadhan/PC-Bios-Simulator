import * as THREE from 'three';
import {
  COURTYARD_EAST_BUILDING_OFFSET,
  COURTYARD_EAST_WING_Z_OFFSET,
  COURTYARD_L2_FLOOR_Y,
  COURTYARD_SOUTH_OFFSET,
  COURTYARD_UPPER_Y,
} from './labLayout';

function makeSafeCanvas(
  w: number,
  h: number
): { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D } | null {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  let ctx: CanvasRenderingContext2D | null = null;
  try {
    ctx = canvas.getContext('2d');
  } catch {
    return null;
  }
  if (!ctx) return null;
  return { canvas, ctx };
}

function makeCanvasTexture(canvas: HTMLCanvasElement): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

export interface CourtyardExpansionHandle {
  staticGroup: THREE.Group;
  dynamicGroup: THREE.Group;
  interactables: THREE.Object3D[];
  update: (timeSec: number, hitsRadioStation: number) => void;
  dispose: () => void;
}

/**
 * Builds the 3 walkable campus map expansions:
 * 1) L2 Classroom / Sekretariat Legislatif UNIKOM (inside UnikomTwoStoryBuilding North Wing L2)
 * 2) Enterable Gedung Hits Radio 103.9 FM Broadcast Studio (ground floor of GedungHitsRadio)
 * 3) Open Lorong -> Fotokopi & Kios Kopi Kampus UNIKOM (North end of 2.6m LORONG beside Lab)
 */
export function buildCourtyardExpansions(): CourtyardExpansionHandle {
  const S = COURTYARD_SOUTH_OFFSET;
  const E = COURTYARD_EAST_BUILDING_OFFSET;
  const EWZ = COURTYARD_EAST_WING_Z_OFFSET;

  const staticGroup = new THREE.Group();
  staticGroup.name = 'CourtyardExpansionsStatic';
  const dynamicGroup = new THREE.Group();
  dynamicGroup.name = 'CourtyardExpansionsDynamic';
  const interactables: THREE.Object3D[] = [];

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
    castShadow = false,
    receiveShadow = true
  ): THREE.Mesh => {
    const mesh = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w, h, d)), mat);
    mesh.position.set(x, y, z);
    mesh.castShadow = castShadow;
    mesh.receiveShadow = receiveShadow;
    parent.add(mesh);
    return mesh;
  };

  // Shared materials
  const whiteWallMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xeff3f7, roughness: 0.86, metalness: 0.02 })
  );
  const creamTileMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xe6e4dc, roughness: 0.58, metalness: 0.04 })
  );
  const unikomBlueMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x1656b6, roughness: 0.52, metalness: 0.08 })
  );
  const darkAluMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x262c34, roughness: 0.42, metalness: 0.55 })
  );
  const silverAluMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.34, metalness: 0.65 })
  );
  const clearGlassMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xdbeafe,
      roughness: 0.08,
      metalness: 0.05,
      transparent: true,
      opacity: 0.34,
    })
  );
  const deskWoodMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xb98552, roughness: 0.62, metalness: 0.04 })
  );
  const chairBlueMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x1e3a8a, roughness: 0.68, metalness: 0.06 })
  );
  const ceilingLightMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: 0xfff8e7,
      emissiveIntensity: 1.35,
      roughness: 0.25,
    })
  );
  const projectorGlowMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xe0f2fe,
      emissive: 0x93c5fd,
      emissiveIntensity: 0.42,
      roughness: 0.3,
    })
  );

  // =========================================================================
  // 1. L2 CLASSROOM / SEKRETARIAT LEGISLATIF UNIKOM (INSIDE NORTH WING L2)
  // World coords: X = 19.5 + E .. 27.2 + E (22.1 .. 29.8),
  //               Y = COURTYARD_L2_FLOOR_Y (4.97) .. 8.50,
  //               Z = 11.6 + S + EWZ .. 22.4 + S + EWZ (33.6 .. 44.4)
  // =========================================================================
  const kelasL2Group = new THREE.Group();
  kelasL2Group.name = 'KelasL2SekretariatLegislatif';
  const kMinX = 19.5 + E; // 22.1
  const kMaxX = 27.2 + E; // 29.8
  const kMidX = (kMinX + kMaxX) * 0.5; // 25.95
  const kMinZ = 11.6 + S + EWZ; // 33.6
  const kMaxZ = 22.4 + S + EWZ; // 44.4
  const kMidZ = (kMinZ + kMaxZ) * 0.5; // 39.0
  const kFloorY = COURTYARD_L2_FLOOR_Y; // 4.97
  const kWallH = 3.38;
  const kWallMidY = kFloorY + kWallH * 0.5;

  // Floor slab (matches L2 skybridge height cleanly) + ceiling slab
  addBox(kelasL2Group, 7.7, 0.34, 10.8, kMidX, kFloorY - 0.17, kMidZ, creamTileMat, false, true);
  addBox(kelasL2Group, 7.82, 0.26, 10.92, kMidX, kFloorY + kWallH + 0.13, kMidZ, whiteWallMat, true, true);

  // Signature UNIKOM blue horizontal bands on West facade (L2 slab + roof trim)
  addBox(kelasL2Group, 0.14, 0.56, 10.84, kMinX - 0.02, COURTYARD_UPPER_Y + 3.72, kMidZ, unikomBlueMat);
  addBox(kelasL2Group, 0.18, 0.4, 10.88, kMinX - 0.04, COURTYARD_UPPER_Y + 7.12, kMidZ, unikomBlueMat);

  // North solid front wall (whiteboard wall at z = kMinZ)
  addBox(kelasL2Group, 7.7, kWallH, 0.22, kMidX, kWallMidY, kMinZ + 0.11, whiteWallMat, true, true);
  // South entrance wall (z = kMaxZ) split around open doorway (worldX: 25.0..26.8) from L2 skybridge!
  addBox(kelasL2Group, 2.9, kWallH, 0.22, kMinX + 1.45, kWallMidY, kMaxZ - 0.11, whiteWallMat, true, true);
  addBox(kelasL2Group, 3.0, kWallH, 0.22, kMaxX - 1.5, kWallMidY, kMaxZ - 0.11, whiteWallMat, true, true);
  addBox(kelasL2Group, 1.8, 1.02, 0.22, 25.9, kFloorY + kWallH - 0.51, kMaxZ - 0.11, whiteWallMat, true, true);
  // Doorway aluminum frame + propped-open glass door leaf
  addBox(kelasL2Group, 0.08, 2.36, 0.26, 25.02, kFloorY + 1.18, kMaxZ - 0.11, darkAluMat);
  addBox(kelasL2Group, 0.08, 2.36, 0.26, 26.78, kFloorY + 1.18, kMaxZ - 0.11, darkAluMat);
  addBox(kelasL2Group, 1.84, 0.08, 0.26, 25.9, kFloorY + 2.36, kMaxZ - 0.11, darkAluMat);

  // West wall (facing Lapang Parkir) with panoramic waist-to-ceiling windows
  addBox(kelasL2Group, 0.2, 1.06, 10.8, kMinX + 0.1, kFloorY + 0.53, kMidZ, whiteWallMat, true, true);
  addBox(kelasL2Group, 0.2, 0.86, 10.8, kMinX + 0.1, kFloorY + kWallH - 0.43, kMidZ, whiteWallMat, true, true);
  for (const pz of [kMinZ + 0.15, kMinZ + 3.6, kMinZ + 7.2, kMaxZ - 0.15]) {
    addBox(kelasL2Group, 0.22, 1.48, 0.34, kMinX + 0.1, kFloorY + 1.8, pz, whiteWallMat, true, true);
  }
  const westGlass = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.04, 1.46, 10.2)), clearGlassMat);
  westGlass.position.set(kMinX + 0.1, kFloorY + 1.8, kMidZ);
  kelasL2Group.add(westGlass);

  // East wall (overlooking green Pasca Sarjana inner atrium) with panoramic windows
  addBox(kelasL2Group, 0.2, 1.06, 10.8, kMaxX - 0.1, kFloorY + 0.53, kMidZ, whiteWallMat, true, true);
  addBox(kelasL2Group, 0.2, 0.86, 10.8, kMaxX - 0.1, kFloorY + kWallH - 0.43, kMidZ, whiteWallMat, true, true);
  for (const pz of [kMinZ + 0.15, kMinZ + 3.6, kMinZ + 7.2, kMaxZ - 0.15]) {
    addBox(kelasL2Group, 0.22, 1.48, 0.34, kMaxX - 0.1, kFloorY + 1.8, pz, whiteWallMat, true, true);
  }
  const eastGlass = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.04, 1.46, 10.2)), clearGlassMat);
  eastGlass.position.set(kMaxX - 0.1, kFloorY + 1.8, kMidZ);
  kelasL2Group.add(eastGlass);

  // L2 Skybridge rear safety parapet along East edge (x = 29.55, z = 44.4..51.4) & South edge (z = 51.45)
  addBox(kelasL2Group, 0.18, 0.92, 7.0, 29.52, kFloorY + 0.46, 47.95, unikomBlueMat, false, true);
  addBox(kelasL2Group, 6.2, 0.92, 0.18, 26.45, kFloorY + 0.46, 51.48, unikomBlueMat, false, true);

  // Classroom door signboard above South entrance facing skybridge
  const l2SignCanvas = makeSafeCanvas(512, 128);
  if (l2SignCanvas) {
    const { canvas, ctx } = l2SignCanvas;
    ctx.fillStyle = '#0b4ba8';
    ctx.fillRect(0, 0, 512, 128);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 6;
    ctx.strokeRect(8, 8, 496, 112);
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.font = 'bold 28px Arial, sans-serif';
    ctx.fillText('PASCA SARJANA · LANTAI 2', 256, 54);
    ctx.fillStyle = '#fde047';
    ctx.font = 'bold 22px Arial, sans-serif';
    ctx.fillText('RUANG KELAS & SEKRETARIAT LEGISLATIF', 256, 94);
    const tex = trackTex(makeCanvasTexture(canvas));
    const plaque = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(2.6, 0.56, 0.06)),
      trackMat(new THREE.MeshStandardMaterial({ map: tex, roughness: 0.35 }))
    );
    plaque.position.set(25.9, kFloorY + 2.86, kMaxZ + 0.04);
    kelasL2Group.add(plaque);
  }

  // Front Whiteboard + Lecture Schedule texture on North wall (z = kMinZ + 0.25)
  const wbCanvas = makeSafeCanvas(768, 320);
  if (wbCanvas) {
    const { canvas, ctx } = wbCanvas;
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(0, 0, 768, 320);
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 8;
    ctx.strokeRect(4, 4, 760, 312);
    ctx.fillStyle = '#0046a8';
    ctx.font = 'bold 28px Arial, sans-serif';
    ctx.fillText('SEKRETARIAT LEGISLATIF & PASCA SARJANA UNIKOM', 30, 52);
    ctx.fillStyle = '#1e293b';
    ctx.font = '20px Arial, sans-serif';
    ctx.fillText('Agenda Hari Ini:', 32, 102);
    ctx.fillStyle = '#334155';
    ctx.font = '18px Arial, sans-serif';
    ctx.fillText('• 09:00  Rapat Pleno Mahasiswa & Praktikum Sistem Operasi', 44, 138);
    ctx.fillText('• 13:00  Seminar Arsitektur Komputer & Firmware UEFI/BIOS', 44, 172);
    ctx.fillText('• 15:30  Diskusi Terbuka Kampus Dipati Ukur Bandung', 44, 206);
    ctx.strokeStyle = '#0284c7';
    ctx.lineWidth = 3;
    ctx.strokeRect(520, 95, 210, 140);
    ctx.fillStyle = '#0369a1';
    ctx.font = 'bold 17px monospace';
    ctx.fillText('POST -> BIOS -> OS', 536, 155);
    ctx.fillText('UNIKOM BANDUNG', 546, 192);
    const wbTex = trackTex(makeCanvasTexture(canvas));
    const wbMesh = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(4.2, 1.42, 0.05)),
      trackMat(new THREE.MeshStandardMaterial({ map: wbTex, roughness: 0.24, metalness: 0.05 }))
    );
    wbMesh.position.set(kMidX, kFloorY + 1.66, kMinZ + 0.25);
    kelasL2Group.add(wbMesh);
    // Marker tray
    addBox(kelasL2Group, 4.24, 0.06, 0.12, kMidX, kFloorY + 0.93, kMinZ + 0.29, silverAluMat);
  }

  // Ceiling-mounted Projector + glowing pull-down projection screen
  addBox(kelasL2Group, 0.08, 0.55, 0.08, kMidX, kFloorY + kWallH - 0.28, kMinZ + 3.4, silverAluMat);
  addBox(kelasL2Group, 0.44, 0.16, 0.36, kMidX, kFloorY + kWallH - 0.58, kMinZ + 3.4, whiteWallMat);
  addBox(kelasL2Group, 0.12, 0.1, 0.05, kMidX, kFloorY + kWallH - 0.58, kMinZ + 3.2, projectorGlowMat);
  addBox(kelasL2Group, 1.72, 1.02, 0.04, kMidX + 2.35, kFloorY + 1.72, kMinZ + 0.26, projectorGlowMat);
  addBox(kelasL2Group, 1.82, 0.08, 0.08, kMidX + 2.35, kFloorY + 2.26, kMinZ + 0.27, darkAluMat);

  // Ceiling LED troffer panels
  for (const lz of [kMinZ + 2.6, kMinZ + 6.2, kMinZ + 9.2]) {
    addBox(kelasL2Group, 1.4, 0.05, 0.45, kMidX - 1.5, kFloorY + kWallH - 0.03, lz, ceilingLightMat);
    addBox(kelasL2Group, 1.4, 0.05, 0.45, kMidX + 1.5, kFloorY + kWallH - 0.03, lz, ceilingLightMat);
  }

  // Lecturer / Podium Desk at front-left (facing South into room)
  addBox(kelasL2Group, 1.6, 0.76, 0.72, kMidX - 1.9, kFloorY + 0.38, kMinZ + 1.55, deskWoodMat, true, true);
  addBox(kelasL2Group, 0.44, 0.03, 0.3, kMidX - 1.9, kFloorY + 0.78, kMinZ + 1.55, darkAluMat);
  addBox(kelasL2Group, 0.44, 0.28, 0.03, kMidX - 1.9, kFloorY + 0.91, kMinZ + 1.42, darkAluMat);

  // 6 Student Desks + Clickable Chairs (2 columns x 3 rows facing North whiteboard!)
  const deskCols = [kMidX - 1.55, kMidX + 1.55];
  const deskRows = [kMinZ + 3.8, kMinZ + 6.0, kMinZ + 8.2];
  let seatIdx = 0;
  for (const rz of deskRows) {
    for (const cx of deskCols) {
      // Desk tabletop + steel legs
      addBox(kelasL2Group, 1.5, 0.06, 0.64, cx, kFloorY + 0.74, rz, deskWoodMat, true, true);
      for (const lx of [-0.66, 0.66]) {
        addBox(kelasL2Group, 0.05, 0.72, 0.54, cx + lx, kFloorY + 0.36, rz, darkAluMat);
      }
      // Chair behind desk (facing -Z toward whiteboard) -> interactive seat!
      const chairZ = rz + 0.54;
      const chairGroup = new THREE.Group();
      chairGroup.name = `KelasL2Chair-${seatIdx}`;
      chairGroup.position.set(cx, kFloorY, chairZ);
      const seatPose = {
        x: cx,
        y: kFloorY + 1.24,
        z: chairZ,
        yaw: 0, // facing North (-Z) toward whiteboard & projector
        floor: 2 as const,
      };
      const seatMesh = addBox(chairGroup, 0.46, 0.06, 0.44, 0, 0.45, 0, chairBlueMat, true, true);
      const backMesh = addBox(chairGroup, 0.46, 0.44, 0.05, 0, 0.7, 0.2, chairBlueMat, true, true);
      for (const [clx, clz] of [
        [-0.2, -0.18],
        [0.2, -0.18],
        [-0.2, 0.18],
        [0.2, 0.18],
      ] as const) {
        addBox(chairGroup, 0.04, 0.44, 0.04, clx, 0.22, clz, darkAluMat);
      }
      seatMesh.userData = { part: 'COURTYARD_KELAS_SEAT', seatPose };
      backMesh.userData = { part: 'COURTYARD_KELAS_SEAT', seatPose };
      interactables.push(seatMesh, backMesh);
      kelasL2Group.add(chairGroup);
      seatIdx += 1;
    }
  }

  staticGroup.add(kelasL2Group);

  // =========================================================================
  // 2. ENTERABLE INTERIOR: GEDUNG HITS RADIO 103.9 FM BROADCAST STUDIO
  // Ground floor of GedungHitsRadio: X = -20.2 .. -13.0, Z = 12.0 .. 17.5 + S (24.5), Y = 0 .. 3.35
  // Open East entrance doorway at x = -13.0, z = 17.4 .. 19.0
  // =========================================================================
  const radioStatic = new THREE.Group();
  radioStatic.name = 'HitsRadioStudioInterior';
  const rMinX = -20.2;
  const rMaxX = -13.0;
  const rMinZ = 12.0;
  const rMaxZ = 17.5 + S; // 24.5
  const rMidX = (rMinX + rMaxX) * 0.5; // -16.6
  const rMidZ = (rMinZ + rMaxZ) * 0.5; // 18.25
  const rDepth = rMaxZ - rMinZ; // 12.5
  const rH = 3.35;

  const studioWoodMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x5c3d28, roughness: 0.65, metalness: 0.04 })
  );
  const acousticFoamMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x262933, roughness: 0.94, metalness: 0.02 })
  );
  const acousticAccentMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x1e3a8a, roughness: 0.88, metalness: 0.04 })
  );
  const studioConsoleMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x141820, roughness: 0.36, metalness: 0.42 })
  );
  const radioOrangeMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xea580c, roughness: 0.42, metalness: 0.1 })
  );

  // Warm wood floor & studio ceiling
  addBox(radioStatic, 7.2, 0.08, rDepth, rMidX, 0.04, rMidZ, studioWoodMat, false, true);
  addBox(radioStatic, 7.2, 0.14, rDepth, rMidX, rH - 0.07, rMidZ, acousticFoamMat, false, true);

  // Hollow perimeter walls (West, North, South, and East split around open doorway z = 17.4..19.0)
  addBox(radioStatic, 0.24, rH, rDepth, rMinX + 0.12, rH * 0.5, rMidZ, whiteWallMat, true, true);
  addBox(radioStatic, 7.2, rH, 0.24, rMidX, rH * 0.5, rMinZ + 0.12, whiteWallMat, true, true);
  addBox(radioStatic, 7.2, rH, 0.24, rMidX, rH * 0.5, rMaxZ - 0.12, whiteWallMat, true, true);
  // East wall north of doorway (z = 12.0 .. 17.4) & south of doorway (z = 19.0 .. 24.5) + header
  addBox(radioStatic, 0.24, rH, 5.4, rMaxX - 0.12, rH * 0.5, 14.7, whiteWallMat, true, true);
  addBox(radioStatic, 0.24, rH, 5.5, rMaxX - 0.12, rH * 0.5, 21.75, whiteWallMat, true, true);
  addBox(radioStatic, 0.24, 0.95, 1.6, rMaxX - 0.12, rH - 0.475, 18.2, whiteWallMat, true, true);
  // Sleek dark-aluminum doorway frame + glass door propped open inward
  addBox(radioStatic, 0.28, 2.4, 0.08, rMaxX - 0.12, 1.2, 17.42, darkAluMat);
  addBox(radioStatic, 0.28, 2.4, 0.08, rMaxX - 0.12, 1.2, 18.98, darkAluMat);
  addBox(radioStatic, 0.28, 0.08, 1.64, rMaxX - 0.12, 2.4, 18.2, darkAluMat);
  addBox(radioStatic, 0.96, 2.26, 0.05, rMaxX - 0.62, 1.15, 17.48, clearGlassMat);

  // Acoustic foam treatment panels lining West, North, and South studio walls
  for (let pz = rMinZ + 1.2; pz <= rMaxZ - 1.2; pz += 1.6) {
    addBox(radioStatic, 0.08, 2.1, 1.25, rMinX + 0.28, 1.65, pz, pz % 3.2 < 1.6 ? acousticFoamMat : acousticAccentMat);
  }
  for (let px = rMinX + 1.2; px <= rMaxX - 1.2; px += 1.5) {
    addBox(radioStatic, 1.2, 2.0, 0.08, px, 1.65, rMinZ + 0.28, acousticFoamMat);
  }

  // Acoustic glass control-room booth partition splitting vocal booth (North z: 12.2..15.8) from live DJ room!
  addBox(radioStatic, 5.2, 1.0, 0.18, rMidX - 0.6, 0.5, 15.8, acousticFoamMat, true, true);
  addBox(radioStatic, 5.2, 0.65, 0.18, rMidX - 0.6, 3.02, 15.8, acousticFoamMat, true, true);
  const acousticGlass = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(4.9, 1.72, 0.06)), clearGlassMat);
  acousticGlass.position.set(rMidX - 0.6, 1.85, 15.8);
  radioStatic.add(acousticGlass);
  addBox(radioStatic, 0.1, 1.74, 0.2, rMidX - 3.05, 1.85, 15.8, darkAluMat);
  addBox(radioStatic, 0.1, 1.74, 0.2, rMidX + 1.85, 1.85, 15.8, darkAluMat);

  // Studio ceiling warm lights
  addBox(radioStatic, 1.4, 0.05, 0.35, rMidX, rH - 0.16, 18.2, ceilingLightMat);
  addBox(radioStatic, 1.2, 0.05, 0.35, rMidX - 0.4, rH - 0.16, 14.0, ceilingLightMat);

  // Broadcast Desk + Audio Mixer Console (center of studio: x = -17.1, z = 18.2)
  const deskX = -17.1;
  const deskZ = 18.2;
  addBox(radioStatic, 1.45, 0.78, 2.9, deskX, 0.39, deskZ, studioConsoleMat, true, true);
  addBox(radioStatic, 1.52, 0.06, 3.0, deskX, 0.8, deskZ, deskWoodMat, true, true);

  // Interactive Broadcast Mixer Console (clickable / E-interactable -> switch 103.9 FM radio channel!)
  const mixerMesh = addBox(radioStatic, 0.68, 0.14, 1.25, deskX + 0.18, 0.89, deskZ, studioConsoleMat, true, true);
  mixerMesh.name = 'HitsRadioMixerConsole';
  mixerMesh.userData = { part: 'HITS_RADIO_CONSOLE' };
  interactables.push(mixerMesh);

  // Mixer fader channels + colorful EQ knobs
  for (let fi = 0; fi < 6; fi += 1) {
    const fz = deskZ - 0.45 + fi * 0.18;
    addBox(radioStatic, 0.22, 0.02, 0.025, deskX + 0.28, 0.97, fz, silverAluMat);
    addBox(radioStatic, 0.045, 0.045, 0.05, deskX + 0.24 + (fi % 3) * 0.04, 0.985, fz, radioOrangeMat);
  }

  // Dual Studio Monitor Speakers + Dual Articulated Broadcast Boom Microphones
  for (const sz of [deskZ - 1.15, deskZ + 1.15]) {
    addBox(radioStatic, 0.34, 0.44, 0.32, deskX - 0.38, 1.05, sz, darkAluMat, true, true);
    const woofer = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.1, 0.1, 0.04, 12)), radioOrangeMat);
    woofer.rotation.z = Math.PI / 2;
    woofer.position.set(deskX - 0.2, 0.98, sz);
    radioStatic.add(woofer);
  }
  for (const mz of [deskZ - 0.62, deskZ + 0.62]) {
    // Articulated boom arm + broadcast condenser mic
    addBox(radioStatic, 0.04, 0.52, 0.04, deskX - 0.22, 1.08, mz, darkAluMat);
    const arm = addBox(radioStatic, 0.48, 0.035, 0.035, deskX + 0.02, 1.32, mz, darkAluMat);
    arm.rotation.z = -0.18;
    const micBody = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.035, 0.035, 0.18, 10)), silverAluMat);
    micBody.rotation.z = Math.PI / 2.6;
    micBody.position.set(deskX + 0.25, 1.24, mz);
    const popFilter = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.06, 0.06, 0.015, 12)), acousticFoamMat);
    popFilter.rotation.z = Math.PI / 2;
    popFilter.position.set(deskX + 0.34, 1.24, mz);
    radioStatic.add(micBody, popFilter);
  }

  // Studio wall branding banner behind broadcast desk
  const studioWallCanvas = makeSafeCanvas(512, 192);
  if (studioWallCanvas) {
    const { canvas, ctx } = studioWallCanvas;
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, 512, 192);
    ctx.fillStyle = '#ea580c';
    ctx.fillRect(0, 0, 512, 16);
    ctx.fillRect(0, 176, 512, 16);
    ctx.fillStyle = '#f8fafc';
    ctx.textAlign = 'center';
    ctx.font = '900 44px Arial, sans-serif';
    ctx.fillText('HITS RADIO 103.9 FM', 256, 88);
    ctx.fillStyle = '#38bdf8';
    ctx.font = 'bold 22px Arial, sans-serif';
    ctx.fillText('BANDUNG CAMPUS BROADCAST STUDIO', 256, 134);
    const tex = trackTex(makeCanvasTexture(canvas));
    const banner = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.05, 1.05, 3.0)),
      trackMat(new THREE.MeshStandardMaterial({ map: tex, roughness: 0.35 }))
    );
    banner.position.set(rMinX + 0.34, 1.85, deskZ);
    radioStatic.add(banner);
  }

  // Dynamic glowing ON AIR sign + live animated VU meter LED bars inside dynamicGroup!
  const onAirMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xef4444,
      emissive: 0xdc2626,
      emissiveIntensity: 1.6,
      roughness: 0.25,
    })
  );
  const onAirCanvas = makeSafeCanvas(256, 96);
  let onAirFaceMat = onAirMat;
  if (onAirCanvas) {
    const { canvas, ctx } = onAirCanvas;
    ctx.fillStyle = '#7f1d1d';
    ctx.fillRect(0, 0, 256, 96);
    ctx.strokeStyle = '#fecaca';
    ctx.lineWidth = 5;
    ctx.strokeRect(6, 6, 244, 84);
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.font = '900 44px Arial, sans-serif';
    ctx.fillText('ON AIR', 128, 64);
    const tex = trackTex(makeCanvasTexture(canvas));
    onAirFaceMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        map: tex,
        emissive: 0xef4444,
        emissiveMap: tex,
        emissiveIntensity: 1.4,
        roughness: 0.22,
      })
    );
  }
  // Inside above vocal booth glass + outside above East studio entrance!
  const onAirInterior = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.95, 0.32, 0.12)), onAirFaceMat);
  onAirInterior.name = 'HitsRadioOnAirSign';
  onAirInterior.position.set(rMidX - 0.6, 2.86, 15.92);
  const onAirExterior = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.12, 0.32, 0.95)), onAirFaceMat);
  onAirExterior.name = 'HitsRadioOnAirExteriorSign';
  onAirExterior.position.set(rMaxX + 0.04, 2.74, 18.2);
  dynamicGroup.add(onAirInterior, onAirExterior);

  // Animated 5-bar mixer VU equalizer LEDs
  const vuBars: THREE.Mesh[] = [];
  const vuGreenMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x22c55e, emissive: 0x16a34a, emissiveIntensity: 1.2 })
  );
  const vuAmberMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xf59e0b, emissive: 0xd97706, emissiveIntensity: 1.2 })
  );
  const vuBarGeo = trackGeo(new THREE.BoxGeometry(0.06, 0.16, 0.08));
  for (let bi = 0; bi < 5; bi += 1) {
    const bar = new THREE.Mesh(vuBarGeo, bi >= 3 ? vuAmberMat : vuGreenMat);
    bar.position.set(deskX - 0.02, 1.0, deskZ - 0.32 + bi * 0.16);
    dynamicGroup.add(bar);
    vuBars.push(bar);
  }

  staticGroup.add(radioStatic);

  // =========================================================================
  // 3. OPEN LORONG -> FOTOKOPIAN & KIOS KOPI KAMPUS UNIKOM
  // Extends North past LORONG (z = 4.5) into X = -11.6 .. -7.6, Z = -1.6 .. 4.5
  // =========================================================================
  const kiosGroup = new THREE.Group();
  kiosGroup.name = 'LorongFotokopiKiosKopi';

  const concreteFloorMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x9ca3af, roughness: 0.9, metalness: 0.02 })
  );
  const kiosCounterMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xf5f5f4, roughness: 0.62, metalness: 0.04 })
  );
  const copierBodyMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.42, metalness: 0.14 })
  );
  const paperWhiteMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.85 })
  );
  const coffeeMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x451a03, roughness: 0.35 })
  );
  const teaMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.25, transparent: true, opacity: 0.86 })
  );
  const awningStripeMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.65 })
  );
  const redAccentMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.5 })
  );

  // Extended paved Lorong floor reaching the Kios (-11.6 .. -7.6, z = -1.6 .. 4.6)
  addBox(kiosGroup, 4.2, 0.06, 6.4, -9.6, 0.03, 1.5, concreteFloorMat, false, true);
  // Cozy perimeter walls enclosing the Kios alcove cleanly behind Old Kelas (-10.2) & beside Lab (-7.6)
  addBox(kiosGroup, 4.2, 3.25, 0.24, -9.6, 1.625, -1.6, whiteWallMat, true, true);
  addBox(kiosGroup, 0.24, 3.25, 6.2, -11.6, 1.625, 1.5, whiteWallMat, true, true);
  // Sloped corrugated awning canopy spanning the Lorong kiosk bay
  const kiosAwning = addBox(kiosGroup, 4.35, 0.1, 6.5, -9.6, 3.22, 1.55, awningStripeMat, true, true);
  kiosAwning.rotation.x = 0.06;
  // Warm ceiling light under canopy
  addBox(kiosGroup, 1.2, 0.06, 0.28, -9.2, 3.05, 1.8, ceilingLightMat);

  // Crisp Hanging Signboard visible straight down the 2.6m LORONG!
  const kiosSignCanvas = makeSafeCanvas(512, 160);
  if (kiosSignCanvas) {
    const { canvas, ctx } = kiosSignCanvas;
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, 512, 160);
    ctx.fillStyle = '#0284c7';
    ctx.fillRect(0, 0, 512, 22);
    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(0, 138, 512, 22);
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.font = '900 34px Arial, sans-serif';
    ctx.fillText('FOTOKOPI & KIOS KOPI', 256, 74);
    ctx.fillStyle = '#fde047';
    ctx.font = 'bold 21px Arial, sans-serif';
    ctx.fillText('PRINT TUGAS · JILID · KOPI & ES TEH', 256, 114);
    const tex = trackTex(makeCanvasTexture(canvas));
    const signMesh = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(2.55, 0.72, 0.08)),
      trackMat(new THREE.MeshStandardMaterial({ map: tex, roughness: 0.36 }))
    );
    signMesh.position.set(-8.9, 2.72, 4.35);
    kiosGroup.add(signMesh);
  }

  // Service counter along back North end (z = -0.35, x = -11.2 .. -7.8)
  addBox(kiosGroup, 3.4, 0.92, 0.78, -9.5, 0.46, -0.35, kiosCounterMat, true, true);
  addBox(kiosGroup, 3.46, 0.06, 0.84, -9.5, 0.94, -0.35, deskWoodMat, true, true);

  // 3A. Detailed 3D Multifunction Photocopier / Printer (Left side of Kios: x = -10.55, z = 0.75) -> INTERACTABLE!
  const copierRoot = new THREE.Group();
  copierRoot.name = 'LorongPhotocopierMachine';
  copierRoot.position.set(-10.55, 0.06, 0.75);
  const copierBase = addBox(copierRoot, 0.76, 0.84, 0.72, 0, 0.42, 0, copierBodyMat, true, true);
  const copierLid = addBox(copierRoot, 0.78, 0.14, 0.74, 0, 0.92, 0, darkAluMat, true, true);
  addBox(copierRoot, 0.62, 0.14, 0.05, 0, 0.24, 0.36, silverAluMat);
  addBox(copierRoot, 0.62, 0.14, 0.05, 0, 0.46, 0.36, silverAluMat);
  // Side output tray with freshly printed A4 sheets
  addBox(copierRoot, 0.26, 0.03, 0.34, 0.48, 0.72, 0, darkAluMat);
  addBox(copierRoot, 0.22, 0.04, 0.28, 0.48, 0.75, 0, paperWhiteMat);
  // Green ready LED
  addBox(copierRoot, 0.08, 0.03, 0.03, 0.22, 0.86, 0.37, vuGreenMat);
  copierBase.userData = { part: 'COURTYARD_KIOS_PRINT' };
  copierLid.userData = { part: 'COURTYARD_KIOS_PRINT' };
  interactables.push(copierBase, copierLid);
  kiosGroup.add(copierRoot);

  // Stacks of A4 paper reams & printed Modul Praktikum on counter left
  addBox(kiosGroup, 0.28, 0.14, 0.22, -10.55, 1.04, -0.35, paperWhiteMat, true, true);
  addBox(kiosGroup, 0.28, 0.14, 0.22, -10.22, 1.04, -0.35, paperWhiteMat, true, true);
  addBox(kiosGroup, 0.24, 0.05, 0.32, -10.55, 1.13, -0.35, unikomBlueMat);

  // 3B. Kios Kopi & Es Teh Display Counter (Right side: x = -8.55, z = -0.35) -> INTERACTABLE!
  const coffeeCase = addBox(kiosGroup, 1.25, 0.56, 0.54, -8.55, 1.25, -0.35, clearGlassMat);
  addBox(kiosGroup, 1.28, 0.04, 0.58, -8.55, 1.54, -0.35, silverAluMat);
  // Red hot water thermos + iced tea dispenser + coffee cups
  const thermos = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.11, 0.12, 0.42, 12)), redAccentMat);
  thermos.position.set(-9.4, 1.18, -0.4);
  const teaJar = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.14, 0.13, 0.38, 12)), teaMat);
  teaJar.position.set(-8.9, 1.16, -0.35);
  const coffeeCup = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.055, 0.042, 0.13, 10)), coffeeMat);
  coffeeCup.position.set(-8.32, 1.03, -0.22);
  const coffeeCup2 = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.055, 0.042, 0.13, 10)), paperWhiteMat);
  coffeeCup2.position.set(-8.12, 1.03, -0.22);
  coffeeCase.userData = { part: 'COURTYARD_KIOS_COFFEE' };
  thermos.userData = { part: 'COURTYARD_KIOS_COFFEE' };
  teaJar.userData = { part: 'COURTYARD_KIOS_COFFEE' };
  interactables.push(coffeeCase, thermos, teaJar);
  kiosGroup.add(thermos, teaJar, coffeeCup, coffeeCup2);

  // Two casual plastic stools in front of the coffee counter
  for (const sx of [-9.35, -8.35]) {
    addBox(kiosGroup, 0.34, 0.44, 0.34, sx, 0.25, 0.72, unikomBlueMat, true, true);
  }

  staticGroup.add(kiosGroup);

  const update = (timeSec: number, hitsRadioStation: number) => {
    const isRadioOn = hitsRadioStation > 0;
    const pulse = isRadioOn ? 1.1 + Math.sin(timeSec * 3.6) * 0.45 : 0.12;
    onAirFaceMat.emissiveIntensity = pulse;

    for (let i = 0; i < vuBars.length; i += 1) {
      const targetScale = isRadioOn
        ? 0.25 + Math.abs(Math.sin(timeSec * (5.2 + i * 1.7) + i * 1.3)) * 1.15
        : 0.12;
      vuBars[i].scale.y = targetScale;
      vuBars[i].position.y = 0.96 + targetScale * 0.08;
    }
  };

  const dispose = () => {
    geometries.forEach((g) => g.dispose());
    materials.forEach((m) => m.dispose());
    textures.forEach((t) => t.dispose());
  };

  return { staticGroup, dynamicGroup, interactables, update, dispose };
}
