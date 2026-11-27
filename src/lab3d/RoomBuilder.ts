import * as THREE from 'three';
import type { GraphicsQuality } from '../store/useLabStore';
import { AISLE_X, ROOM_DEPTH, ROOM_HEIGHT, ROOM_WIDTH, ROW_Z, WORKSTATION_SLOTS } from './labLayout';
import type { SharedLabTextures } from './proceduralTextures';
import { WhiteboardSurface } from './WhiteboardCanvas';

export interface ProjectorBeamState {
  poweredOn: boolean;
  hasVideo: boolean;
  brightness: number;
  leftColor: THREE.Color;
  centerColor: THREE.Color;
  rightColor: THREE.Color;
  dominantColor: THREE.Color;
  pulseIntensity: number;
  timeSec: number;
}

export interface LabRoomHandle {
  group: THREE.Group;
  whiteboard: WhiteboardSurface;
  whiteboardMesh: THREE.Mesh;
  projectorInteractables: THREE.Object3D[];
  setProjectorPowered: (on: boolean) => void;
  updateProjectorBeam: (state: ProjectorBeamState) => void;
  applyQuality: (quality: GraphicsQuality) => void;
  updateRealtimeClock: (now?: Date) => void;
  dispose: () => void;
}

function createWallClockDialTexture(): THREE.CanvasTexture | null {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  let ctx: CanvasRenderingContext2D | null = null;
  try {
    ctx = canvas.getContext('2d');
  } catch {
    ctx = null;
  }
  if (!ctx) return null;

  const cx = 256;
  const cy = 256;

  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(0, 0, 512, 512);

  // Subtle dial border ring
  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(cx, cy, 240, 0, Math.PI * 2);
  ctx.stroke();

  // 60 minute/second tick marks
  for (let i = 0; i < 60; i += 1) {
    const angle = (i / 60) * Math.PI * 2 - Math.PI / 2;
    const isHour = i % 5 === 0;
    const rOuter = 232;
    const rInner = isHour ? 210 : 222;
    ctx.strokeStyle = isHour ? '#0f172a' : '#64748b';
    ctx.lineWidth = isHour ? 5 : 2;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(angle) * rInner, cy + Math.sin(angle) * rInner);
    ctx.lineTo(cx + Math.cos(angle) * rOuter, cy + Math.sin(angle) * rOuter);
    ctx.stroke();
  }

  // Upright bold numerals 1..12
  ctx.fillStyle = '#0f172a';
  ctx.font = 'bold 34px "Segoe UI", Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (let n = 1; n <= 12; n += 1) {
    const angle = (n / 12) * Math.PI * 2 - Math.PI / 2;
    const rNum = 176;
    ctx.fillText(String(n), cx + Math.cos(angle) * rNum, cy + Math.sin(angle) * rNum + 2);
  }

  // Subtle Quartz mark
  ctx.fillStyle = '#64748b';
  ctx.font = '600 16px "Segoe UI", Arial, sans-serif';
  ctx.fillText('QUARTZ', cx, cy + 72);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.needsUpdate = true;
  return texture;
}

export function buildLabRoom(
  scene: THREE.Scene,
  textures: SharedLabTextures
): LabRoomHandle {
  const group = new THREE.Group();
  group.name = 'LabRoom';

  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    materials.push(m);
    return m;
  };

  // Floor
  const floorMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.floorColor,
      roughnessMap: textures.floorRoughness,
      roughness: 0.72,
      metalness: 0.06,
    })
  );
  const floorGeo = trackGeo(new THREE.PlaneGeometry(ROOM_WIDTH, ROOM_DEPTH));
  const floor = new THREE.Mesh(floorGeo, floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  group.add(floor);

  // Plain Smooth Matte-White Gypsum Ceiling
  const ceilMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xf8fafc,
      roughness: 0.92,
      metalness: 0.01,
    })
  );
  const ceilGeo = trackGeo(new THREE.PlaneGeometry(ROOM_WIDTH, ROOM_DEPTH));
  const ceil = new THREE.Mesh(ceilGeo, ceilMat);
  ceil.rotation.x = Math.PI / 2;
  ceil.position.y = ROOM_HEIGHT;
  group.add(ceil);

  // Solid Windowless Walls + Baseboards + Ceiling Gypsum Cornice Molding
  const wallMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.wallPlaster,
      roughness: 0.88,
      metalness: 0.02,
    })
  );
  const baseboardMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x262a31,
      roughness: 0.65,
      metalness: 0.1,
    })
  );
  const corniceMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xf1f5f9,
      roughness: 0.88,
      metalness: 0.01,
    })
  );

  const wallDefs: Array<{ w: number; x: number; z: number; ry: number }> = [
    { w: ROOM_WIDTH, x: 0, z: -ROOM_DEPTH / 2, ry: 0 }, // North (front whiteboard)
    { w: ROOM_WIDTH, x: 0, z: ROOM_DEPTH / 2, ry: Math.PI }, // South (rear: glass door left, server + wood cabinet right)
    { w: ROOM_DEPTH, x: -ROOM_WIDTH / 2, z: 0, ry: Math.PI / 2 }, // West (windowless solid wall)
    { w: ROOM_DEPTH, x: ROOM_WIDTH / 2, z: 0, ry: -Math.PI / 2 }, // East (windowless solid wall)
  ];

  for (const def of wallDefs) {
    const wall = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(def.w, ROOM_HEIGHT)), wallMat);
    wall.position.set(def.x, ROOM_HEIGHT / 2, def.z);
    wall.rotation.y = def.ry;
    wall.receiveShadow = true;
    group.add(wall);

    const trim = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(def.w, 0.12, 0.03)), baseboardMat);
    trim.position.set(def.x, 0.06, def.z);
    trim.rotation.y = def.ry;
    group.add(trim);

    const cornice = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(def.w, 0.06, 0.05)), corniceMat);
    cornice.position.set(def.x, ROOM_HEIGHT - 0.03, def.z);
    cornice.rotation.y = def.ry;
    group.add(cornice);
  }

  // Front North-Wall Whiteboard + Aluminum Frame + Marker Tray
  const frameMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.6, roughness: 0.35 })
  );
  const wbOuter = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.6, 1.5, 0.04)), frameMat);
  wbOuter.position.set(0, 1.78, -ROOM_DEPTH / 2 + 0.02);
  group.add(wbOuter);

  const whiteboard = new WhiteboardSurface();
  const wbMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: whiteboard.texture,
      roughness: 0.32,
      metalness: 0.04,
    })
  );
  const wbBoard = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(3.48, 1.38)), wbMat);
  wbBoard.name = 'ClassroomWhiteboard';
  wbBoard.userData = { part: 'WHITEBOARD', active: true };
  wbBoard.position.set(0, 1.78, -ROOM_DEPTH / 2 + 0.042);
  group.add(wbBoard);

  const tray = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.6, 0.03, 0.09)), frameMat);
  tray.position.set(0, 1.03, -ROOM_DEPTH / 2 + 0.06);
  group.add(tray);

  // Physical 3D colored markers + board eraser resting on the whiteboard tray
  const markerBarrelMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.35 })
  );
  const markerCapColors = [0x111827, 0x1d4ed8, 0xdc2626, 0x15803d];
  const barrelGeo = trackGeo(new THREE.CylinderGeometry(0.009, 0.009, 0.11, 10));
  const capGeo = trackGeo(new THREE.CylinderGeometry(0.0095, 0.0095, 0.028, 10));
  markerCapColors.forEach((capHex, idx) => {
    const mx = -0.35 + idx * 0.14;
    const barrel = new THREE.Mesh(barrelGeo, markerBarrelMat);
    barrel.rotation.z = Math.PI / 2;
    barrel.position.set(mx, 1.054, -ROOM_DEPTH / 2 + 0.072);
    const cap = new THREE.Mesh(
      capGeo,
      trackMat(new THREE.MeshStandardMaterial({ color: capHex, roughness: 0.3 }))
    );
    cap.rotation.z = Math.PI / 2;
    cap.position.set(mx + 0.062, 1.054, -ROOM_DEPTH / 2 + 0.072);
    group.add(barrel, cap);
  });

  const eraserGrip = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.14, 0.028, 0.052)),
    trackMat(new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.45 }))
  );
  eraserGrip.position.set(0.38, 1.062, -ROOM_DEPTH / 2 + 0.072);
  const eraserFelt = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.14, 0.014, 0.052)),
    trackMat(new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.95 }))
  );
  eraserFelt.position.set(0.38, 1.05, -ROOM_DEPTH / 2 + 0.072);
  group.add(eraserGrip, eraserFelt);

  // Real-Time Analog Wall Clock on Front North Wall
  const clockGroup = new THREE.Group();
  clockGroup.name = 'RealtimeWallClock';
  const clockX = 2.65;
  const clockY = 2.48;
  const clockZ = -ROOM_DEPTH / 2;

  const clockRim = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.245, 0.25, 0.048, 32)),
    trackMat(new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.38, metalness: 0.45 }))
  );
  clockRim.rotation.x = Math.PI / 2;
  clockRim.position.set(clockX, clockY, clockZ + 0.024);
  clockRim.castShadow = true;
  clockGroup.add(clockRim);

  const clockDialTexture = createWallClockDialTexture();
  const clockFace = new THREE.Mesh(
    trackGeo(new THREE.CircleGeometry(0.22, 32)),
    trackMat(
      new THREE.MeshStandardMaterial({
        ...(clockDialTexture ? { map: clockDialTexture } : {}),
        color: 0xffffff,
        roughness: 0.42,
      })
    )
  );
  clockFace.position.set(clockX, clockY, clockZ + 0.049);
  clockGroup.add(clockFace);

  const clockHandMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.35, metalness: 0.2 })
  );
  const clockSecondMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.35, metalness: 0.15 })
  );

  const hourPivot = new THREE.Group();
  hourPivot.name = 'ClockHourPivot';
  hourPivot.position.set(clockX, clockY, clockZ + 0.052);
  const hourHand = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.014, 0.115, 0.004)), clockHandMat);
  hourHand.position.y = 0.044;
  hourPivot.add(hourHand);

  const minutePivot = new THREE.Group();
  minutePivot.name = 'ClockMinutePivot';
  minutePivot.position.set(clockX, clockY, clockZ + 0.056);
  const minuteHand = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.009, 0.168, 0.004)), clockHandMat);
  minuteHand.position.y = 0.066;
  minutePivot.add(minuteHand);

  const secondPivot = new THREE.Group();
  secondPivot.name = 'ClockSecondPivot';
  secondPivot.position.set(clockX, clockY, clockZ + 0.06);
  const secondHand = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.0042, 0.19, 0.003)), clockSecondMat);
  secondHand.position.y = 0.064;
  secondPivot.add(secondHand);

  const centerCap = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.012, 0.012, 0.012, 16)),
    clockHandMat
  );
  centerCap.rotation.x = Math.PI / 2;
  centerCap.position.set(clockX, clockY, clockZ + 0.062);

  const clockGlass = new THREE.Mesh(
    trackGeo(new THREE.CircleGeometry(0.22, 32)),
    trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0.12,
        roughness: 0.08,
        metalness: 0.2,
      })
    )
  );
  clockGlass.position.set(clockX, clockY, clockZ + 0.067);

  clockGroup.add(hourPivot, minutePivot, secondPivot, centerCap, clockGlass);
  group.add(clockGroup);

  const updateRealtimeClock = (now: Date = new Date()) => {
    const sec = now.getSeconds();
    const ms = now.getMilliseconds();
    // Crisp quartz tick step for the second hand
    const stepEase = 1 - Math.pow(1 - Math.min(1, ms / 85), 3);
    const effectiveSec = ms < 85 ? (sec - 1 + stepEase + 60) % 60 : sec;

    const minExact = now.getMinutes() + (sec + ms / 1000) / 60;
    const hourExact = (now.getHours() % 12) + minExact / 60;

    secondPivot.rotation.z = -(effectiveSec / 60) * Math.PI * 2;
    minutePivot.rotation.z = -(minExact / 60) * Math.PI * 2;
    hourPivot.rotation.z = -(hourExact / 12) * Math.PI * 2;
  };
  updateRealtimeClock();

  // =========================================================================
  // REAR-LEFT GLASS ENTRANCE DOOR (Pintu Kaca - South Wall, Left Side)
  // =========================================================================
  const doorGroup = new THREE.Group();
  doorGroup.name = 'RearLeftGlassDoor';
  const doorX = -3.75;
  const doorZ = ROOM_DEPTH / 2;

  const aluDarkMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x2b313c, roughness: 0.38, metalness: 0.65 })
  );
  const chromeMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xdbe2ea, roughness: 0.22, metalness: 0.85 })
  );
  const corridorBackdropMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xdbe7f3,
      emissive: 0x94a3b8,
      emissiveIntensity: 0.32,
      roughness: 0.6,
    })
  );
  const glassDoorMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xbfe3f7,
      transparent: true,
      opacity: 0.42,
      roughness: 0.08,
      metalness: 0.18,
    })
  );
  const frostStripeMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xeef6fc,
      transparent: true,
      opacity: 0.62,
      roughness: 0.55,
      metalness: 0.04,
    })
  );

  // Outer door frame (left jamb, right jamb, top header, transom header)
  const jambGeo = trackGeo(new THREE.BoxGeometry(0.07, 2.58, 0.09));
  const leftJamb = new THREE.Mesh(jambGeo, aluDarkMat);
  leftJamb.position.set(doorX - 0.62, 1.29, doorZ - 0.045);
  const rightJamb = new THREE.Mesh(jambGeo, aluDarkMat);
  rightJamb.position.set(doorX + 0.62, 1.29, doorZ - 0.045);
  doorGroup.add(leftJamb, rightJamb);

  const topHeader = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.31, 0.07, 0.09)), aluDarkMat);
  topHeader.position.set(doorX, 2.56, doorZ - 0.045);
  const transomBar = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.24, 0.06, 0.08)), aluDarkMat);
  transomBar.position.set(doorX, 2.18, doorZ - 0.045);
  doorGroup.add(topHeader, transomBar);

  // Bright hallway silhouette visible behind glass
  const corridorPlane = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(1.16, 2.48)),
    corridorBackdropMat
  );
  corridorPlane.rotation.y = Math.PI;
  corridorPlane.position.set(doorX, 1.28, doorZ - 0.015);
  doorGroup.add(corridorPlane);

  // Door leaf aluminum stiles, bottom kickplate, mid-rail, top rail
  const stileGeo = trackGeo(new THREE.BoxGeometry(0.055, 2.12, 0.05));
  const leafLeftStile = new THREE.Mesh(stileGeo, aluDarkMat);
  leafLeftStile.position.set(doorX - 0.54, 1.07, doorZ - 0.055);
  const leafRightStile = new THREE.Mesh(stileGeo, aluDarkMat);
  leafRightStile.position.set(doorX + 0.54, 1.07, doorZ - 0.055);
  doorGroup.add(leafLeftStile, leafRightStile);

  const leafTopRail = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.1, 0.06, 0.05)), aluDarkMat);
  leafTopRail.position.set(doorX, 2.1, doorZ - 0.055);
  const leafMidRail = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.06, 0.05, 0.048)), aluDarkMat);
  leafMidRail.position.set(doorX, 0.96, doorZ - 0.055);
  const leafKickplate = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(1.1, 0.22, 0.052)),
    aluDarkMat
  );
  leafKickplate.position.set(doorX, 0.12, doorZ - 0.055);
  doorGroup.add(leafTopRail, leafMidRail, leafKickplate);

  // Clear-tinted glass panes (upper leaf + lower leaf + upper transom)
  const upperGlass = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(1.02, 1.1)), glassDoorMat);
  upperGlass.rotation.y = Math.PI;
  upperGlass.position.set(doorX, 1.53, doorZ - 0.056);
  const lowerGlass = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(1.02, 0.72)), glassDoorMat);
  lowerGlass.rotation.y = Math.PI;
  lowerGlass.position.set(doorX, 0.58, doorZ - 0.056);
  const transomGlass = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(1.16, 0.32)), glassDoorMat);
  transomGlass.rotation.y = Math.PI;
  transomGlass.position.set(doorX, 2.37, doorZ - 0.052);
  doorGroup.add(upperGlass, lowerGlass, transomGlass);

  // Subtle frosted architectural privacy bands on the glass
  const frostBandMain = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(1.02, 0.14)),
    frostStripeMat
  );
  frostBandMain.rotation.y = Math.PI;
  frostBandMain.position.set(doorX, 1.42, doorZ - 0.06);
  const frostBandThin = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(1.02, 0.035)),
    frostStripeMat
  );
  frostBandThin.rotation.y = Math.PI;
  frostBandThin.position.set(doorX, 1.54, doorZ - 0.06);
  doorGroup.add(frostBandMain, frostBandThin);

  // Brushed stainless vertical pull bar handle on interior side
  const handleX = doorX + 0.42;
  const pullBar = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.013, 0.013, 0.52, 14)),
    chromeMat
  );
  pullBar.position.set(handleX, 1.12, doorZ - 0.125);
  const standoffGeo = trackGeo(new THREE.CylinderGeometry(0.01, 0.01, 0.065, 10));
  const standoffTop = new THREE.Mesh(standoffGeo, chromeMat);
  standoffTop.rotation.x = Math.PI / 2;
  standoffTop.position.set(handleX, 1.32, doorZ - 0.09);
  const standoffBot = new THREE.Mesh(standoffGeo, chromeMat);
  standoffBot.rotation.x = Math.PI / 2;
  standoffBot.position.set(handleX, 0.92, doorZ - 0.09);
  doorGroup.add(pullBar, standoffTop, standoffBot);

  group.add(doorGroup);

  // =========================================================================
  // REAR-RIGHT 42U SERVER RACK (Server - South-East Corner, Facing -Z)
  // =========================================================================
  const serverGroup = new THREE.Group();
  serverGroup.name = 'RearRightServerRack';
  const rackX = 4.68;
  const rackZ = 6.93;

  const rackMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x171a20, roughness: 0.44, metalness: 0.45 })
  );
  const rackUnitMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x252a34, roughness: 0.42, metalness: 0.55 })
  );
  const rackVentMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.caseMesh,
      color: 0x20252f,
      roughness: 0.6,
      metalness: 0.35,
    })
  );
  const switchLedGreenMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x22c55e,
      emissive: 0x22c55e,
      emissiveIntensity: 0.95,
    })
  );
  const switchLedBlueMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x38bdf8,
      emissiveIntensity: 0.85,
    })
  );

  const rackBody = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.8, 2.02, 0.78)), rackMat);
  rackBody.position.set(rackX, 1.01, rackZ);
  rackBody.castShadow = true;
  rackBody.receiveShadow = true;
  serverGroup.add(rackBody);

  // Front perforated door panel facing -Z
  const rackFrontMesh = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(0.68, 1.84)),
    rackVentMat
  );
  rackFrontMesh.rotation.y = Math.PI;
  rackFrontMesh.position.set(rackX, 1.01, rackZ - 0.392);
  serverGroup.add(rackFrontMesh);

  // 6 rackmount servers / patch switches with status LEDs facing -Z
  const unitGeo = trackGeo(new THREE.BoxGeometry(0.64, 0.085, 0.025));
  const ledBarGeo = trackGeo(new THREE.BoxGeometry(0.22, 0.014, 0.012));
  for (let u = 0; u < 6; u += 1) {
    const uy = 1.78 - u * 0.16;
    const unitFace = new THREE.Mesh(unitGeo, rackUnitMat);
    unitFace.position.set(rackX, uy, rackZ - 0.398);
    serverGroup.add(unitFace);

    const ledBar = new THREE.Mesh(
      ledBarGeo,
      u % 2 === 0 ? switchLedGreenMat : switchLedBlueMat
    );
    ledBar.position.set(rackX + 0.14, uy, rackZ - 0.412);
    serverGroup.add(ledBar);
  }

  // Vertical cable conduit riser from server rack top to ceiling
  const riser = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.14, 1.18, 0.14)), aluDarkMat);
  riser.position.set(rackX + 0.24, 2.61, rackZ + 0.26);
  serverGroup.add(riser);
  group.add(serverGroup);

  // =========================================================================
  // REAR-RIGHT WOODEN STORAGE CABINET (Lemari Kayu - Next to Server Rack)
  // =========================================================================
  const cabinetGroup = new THREE.Group();
  cabinetGroup.name = 'RearRightWoodenCabinet';
  const cabX = 3.42;
  const cabZ = 7.01;

  const woodMainMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.deskWood,
      color: 0xc59a6f,
      roughness: 0.56,
      metalness: 0.05,
    })
  );
  const woodDarkMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.deskWood,
      color: 0x7a5436,
      roughness: 0.62,
      metalness: 0.05,
    })
  );

  // Plinth base
  const cabPlinth = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.34, 0.09, 0.52)), woodDarkMat);
  cabPlinth.position.set(cabX, 0.045, cabZ + 0.01);
  cabinetGroup.add(cabPlinth);

  // Main wooden carcass
  const cabBody = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.38, 1.9, 0.56)), woodMainMat);
  cabBody.position.set(cabX, 1.04, cabZ);
  cabBody.castShadow = true;
  cabBody.receiveShadow = true;
  cabinetGroup.add(cabBody);

  // Top overhanging wooden cornice lip
  const cabTop = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.42, 0.045, 0.6)), woodDarkMat);
  cabTop.position.set(cabX, 2.01, cabZ - 0.01);
  cabTop.castShadow = true;
  cabinetGroup.add(cabTop);

  // Double wooden doors facing -Z with dark vertical seam & recessed decorative panel framing
  const doorPanelGeo = trackGeo(new THREE.BoxGeometry(0.655, 1.84, 0.028));
  const leftDoor = new THREE.Mesh(doorPanelGeo, woodMainMat);
  leftDoor.position.set(cabX - 0.34, 1.04, cabZ - 0.285);
  const rightDoor = new THREE.Mesh(doorPanelGeo, woodMainMat);
  rightDoor.position.set(cabX + 0.34, 1.04, cabZ - 0.285);
  cabinetGroup.add(leftDoor, rightDoor);

  // Center door gap shadow strip & horizontal mid-divider trim
  const centerSeam = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.014, 1.85, 0.032)), woodDarkMat);
  centerSeam.position.set(cabX, 1.04, cabZ - 0.288);
  const midTrim = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.34, 0.03, 0.036)), woodDarkMat);
  midTrim.position.set(cabX, 1.02, cabZ - 0.292);
  cabinetGroup.add(centerSeam, midTrim);

  // Brushed metal cabinet handles on both doors facing -Z
  const cabHandleGeo = trackGeo(new THREE.BoxGeometry(0.022, 0.18, 0.032));
  const leftHandle = new THREE.Mesh(cabHandleGeo, chromeMat);
  leftHandle.position.set(cabX - 0.08, 1.12, cabZ - 0.312);
  const rightHandle = new THREE.Mesh(cabHandleGeo, chromeMat);
  rightHandle.position.set(cabX + 0.08, 1.12, cabZ - 0.312);
  cabinetGroup.add(leftHandle, rightHandle);

  // Small lock cylinder plate on right door
  const lockPlate = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.014, 0.014, 0.012, 12)),
    chromeMat
  );
  lockPlate.rotation.x = Math.PI / 2;
  lockPlate.position.set(cabX + 0.08, 0.92, cabZ - 0.302);
  cabinetGroup.add(lockPlate);
  group.add(cabinetGroup);

  // =========================================================================
  // FRONT-RIGHT LECTURER DESK & CHAIR (Meja Dosen - Facing Students +Z)
  // =========================================================================
  const lecturerGroup = new THREE.Group();
  lecturerGroup.name = 'FrontRightLecturerDesk';
  const lDeskX = 3.65;
  const lDeskZ = -6.15;

  const execWoodMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.deskWood,
      color: 0xb88962,
      roughness: 0.54,
      metalness: 0.06,
    })
  );
  const execWoodDarkMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.deskWood,
      color: 0x6b472d,
      roughness: 0.62,
      metalness: 0.05,
    })
  );
  const execChairMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x1b2330, roughness: 0.82, metalness: 0.08 })
  );
  const laptopMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x262c36, roughness: 0.35, metalness: 0.65 })
  );
  const laptopScreenMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x1e3a5f,
      emissive: 0x2563eb,
      emissiveIntensity: 0.45,
      roughness: 0.18,
    })
  );
  const paperBookMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.72 })
  );
  const coverBookMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.65 })
  );

  // Executive Desk Tabletop (1.80m x 0.80m)
  const lTop = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.8, 0.04, 0.8)), execWoodMat);
  lTop.position.set(lDeskX, 0.74, lDeskZ);
  lTop.castShadow = true;
  lTop.receiveShadow = true;
  lecturerGroup.add(lTop);

  // Front Modesty Panel facing students (+Z)
  const lModesty = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.7, 0.54, 0.025)), execWoodDarkMat);
  lModesty.position.set(lDeskX, 0.45, lDeskZ + 0.35);
  lModesty.castShadow = true;
  lModesty.receiveShadow = true;
  lecturerGroup.add(lModesty);

  // Left Pedestal 3-Drawer Cabinet + Drawer Pulls facing lecturer (-Z)
  const lPedestal = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.44, 0.72, 0.72)), execWoodMat);
  lPedestal.position.set(lDeskX - 0.64, 0.36, lDeskZ);
  lPedestal.castShadow = true;
  lPedestal.receiveShadow = true;
  lecturerGroup.add(lPedestal);

  const drawerFrontGeo = trackGeo(new THREE.BoxGeometry(0.38, 0.2, 0.02));
  const drawerPullGeo = trackGeo(new THREE.BoxGeometry(0.11, 0.014, 0.024));
  for (let d = 0; d < 3; d += 1) {
    const dy = 0.56 - d * 0.22;
    const dFront = new THREE.Mesh(drawerFrontGeo, execWoodDarkMat);
    dFront.position.set(lDeskX - 0.64, dy, lDeskZ - 0.365);
    const dPull = new THREE.Mesh(drawerPullGeo, chromeMat);
    dPull.position.set(lDeskX - 0.64, dy, lDeskZ - 0.382);
    lecturerGroup.add(dFront, dPull);
  }

  // Right Structural Wood Slab Leg
  const lRightLeg = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.05, 0.72, 0.74)), execWoodDarkMat);
  lRightLeg.position.set(lDeskX + 0.84, 0.36, lDeskZ);
  lRightLeg.castShadow = true;
  lRightLeg.receiveShadow = true;
  lecturerGroup.add(lRightLeg);

  // High-Back Lecturer Swivel Chair (behind desk, facing +Z)
  const lChairX = lDeskX + 0.08;
  const lChairZ = -6.88;
  const lChairBase = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.28, 0.3, 0.04, 16)), aluDarkMat);
  lChairBase.position.set(lChairX, 0.04, lChairZ);
  const lChairPole = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.03, 0.03, 0.42, 12)), aluDarkMat);
  lChairPole.position.set(lChairX, 0.24, lChairZ);
  const lChairSeat = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.5, 0.07, 0.48)), execChairMat);
  lChairSeat.position.set(lChairX, 0.48, lChairZ);
  lChairSeat.castShadow = true;
  const lChairBack = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.48, 0.66, 0.06)), execChairMat);
  lChairBack.position.set(lChairX, 0.84, lChairZ - 0.21);
  lChairBack.rotation.x = -0.06;
  lChairBack.castShadow = true;
  const armGeo = trackGeo(new THREE.BoxGeometry(0.045, 0.035, 0.32));
  const leftArm = new THREE.Mesh(armGeo, aluDarkMat);
  leftArm.position.set(lChairX - 0.25, 0.64, lChairZ - 0.02);
  const rightArm = new THREE.Mesh(armGeo, aluDarkMat);
  rightArm.position.set(lChairX + 0.25, 0.64, lChairZ - 0.02);
  lecturerGroup.add(lChairBase, lChairPole, lChairSeat, lChairBack, leftArm, rightArm);

  // Desktop Props: Lecturer Laptop (screen angled toward lecturer -Z)
  const lapBase = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.34, 0.012, 0.23)), laptopMat);
  lapBase.position.set(lDeskX - 0.12, 0.766, lDeskZ - 0.04);
  const lapLidPivot = new THREE.Group();
  lapLidPivot.position.set(lDeskX - 0.12, 0.772, lDeskZ + 0.07);
  lapLidPivot.rotation.x = -0.32;
  const lapLid = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.34, 0.22, 0.008)), laptopMat);
  lapLid.position.set(0, 0.11, 0);
  const lapScreen = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.31, 0.19)), laptopScreenMat);
  lapScreen.rotation.y = Math.PI;
  lapScreen.position.set(0, 0.11, -0.005);
  lapLidPivot.add(lapLid, lapScreen);
  lecturerGroup.add(lapBase, lapLidPivot);

  // Attendance Folder + Lab Module Stack & Whiteboard Marker Cup
  const folder = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.24, 0.024, 0.31)), coverBookMat);
  folder.position.set(lDeskX + 0.42, 0.772, lDeskZ + 0.02);
  const moduleBook = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.22, 0.018, 0.29)), paperBookMat);
  moduleBook.position.set(lDeskX + 0.42, 0.793, lDeskZ + 0.02);
  moduleBook.rotation.y = 0.06;

  const markerCup = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.036, 0.032, 0.095, 14)),
    aluDarkMat
  );
  markerCup.position.set(lDeskX - 0.56, 0.808, lDeskZ + 0.14);
  const marker1 = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.007, 0.007, 0.11, 8)),
    coverBookMat
  );
  marker1.position.set(lDeskX - 0.57, 0.845, lDeskZ + 0.14);
  marker1.rotation.z = 0.14;
  const marker2 = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.007, 0.007, 0.11, 8)),
    trackMat(new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.4 }))
  );
  marker2.position.set(lDeskX - 0.55, 0.845, lDeskZ + 0.13);
  marker2.rotation.z = -0.12;

  // Desk Nameplate Block facing students (+Z)
  const nameplateBase = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.24, 0.055, 0.035)), aluDarkMat);
  nameplateBase.position.set(lDeskX + 0.54, 0.788, lDeskZ + 0.28);
  const nameplateFace = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.21, 0.038)), chromeMat);
  nameplateFace.position.set(lDeskX + 0.54, 0.79, lDeskZ + 0.298);

  lecturerGroup.add(folder, moduleBook, markerCup, marker1, marker2, nameplateBase, nameplateFace);
  group.add(lecturerGroup);

  // Floor Power/Network Raceways + Desk Junction Outlet Boxes + Wall Duplex Electrical Outlets
  const racewayMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x333942, roughness: 0.6 }));
  const racewayGeo = trackGeo(new THREE.BoxGeometry(ROOM_WIDTH - 0.24, 0.018, 0.16));
  const junctionBoxGeo = trackGeo(new THREE.BoxGeometry(0.14, 0.045, 0.1));
  const junctionBoxMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x22262e, roughness: 0.5, metalness: 0.3 })
  );
  const instJunctions = new THREE.InstancedMesh(
    junctionBoxGeo,
    junctionBoxMat,
    WORKSTATION_SLOTS.length
  );
  const jDummy = new THREE.Object3D();

  for (const rz of ROW_Z) {
    const rw = new THREE.Mesh(racewayGeo, racewayMat);
    rw.position.set(0, 0.009, rz - 0.25);
    rw.receiveShadow = true;
    group.add(rw);
  }

  WORKSTATION_SLOTS.forEach((slot, idx) => {
    jDummy.position.set(slot.x + 0.02, 0.0225, slot.z - 0.28);
    jDummy.rotation.set(0, 0, 0);
    jDummy.updateMatrix();
    instJunctions.setMatrixAt(idx, jDummy.matrix);
  });
  instJunctions.instanceMatrix.needsUpdate = true;
  group.add(instJunctions);

  // Wall Duplex Electrical & RJ45 Network Plates (East & West walls at row intervals)
  const plateGeo = trackGeo(new THREE.BoxGeometry(0.016, 0.12, 0.085));
  const socketSlotGeo = trackGeo(new THREE.BoxGeometry(0.018, 0.026, 0.028));
  const plateMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.35, metalness: 0.08 })
  );
  const socketDarkMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.7 })
  );
  const outletPlacements: Array<{ x: number; z: number }> = [
    ...ROW_Z.map((z) => ({ x: -ROOM_WIDTH / 2 + 0.01, z: z - 0.25 })),
    ...ROW_Z.map((z) => ({ x: ROOM_WIDTH / 2 - 0.01, z: z - 0.25 })),
  ];
  const instPlates = new THREE.InstancedMesh(plateGeo, plateMat, outletPlacements.length);
  const instSockets = new THREE.InstancedMesh(
    socketSlotGeo,
    socketDarkMat,
    outletPlacements.length * 2
  );
  outletPlacements.forEach((op, idx) => {
    jDummy.position.set(op.x, 0.32, op.z);
    jDummy.rotation.set(0, 0, 0);
    jDummy.updateMatrix();
    instPlates.setMatrixAt(idx, jDummy.matrix);

    jDummy.position.set(op.x, 0.345, op.z);
    jDummy.updateMatrix();
    instSockets.setMatrixAt(idx * 2, jDummy.matrix);

    jDummy.position.set(op.x, 0.295, op.z);
    jDummy.updateMatrix();
    instSockets.setMatrixAt(idx * 2 + 1, jDummy.matrix);
  });
  instPlates.instanceMatrix.needsUpdate = true;
  instSockets.instanceMatrix.needsUpdate = true;
  group.add(instPlates, instSockets);

  // =========================================================================
  // EAST (RIGHT) WALL SPLIT AIR CONDITIONING UNITS (2 Indoor Units, Facing -X)
  // =========================================================================
  const acGroup = new THREE.Group();
  acGroup.name = 'EastWallAirConditioners';
  const acBodyMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xf4f6f9, roughness: 0.28, metalness: 0.08 })
  );
  const acTrimMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xd8dee6, roughness: 0.38, metalness: 0.12 })
  );
  const acVentDarkMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x1e242d, roughness: 0.65, metalness: 0.15 })
  );
  const acLedMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x34d399,
      emissive: 0x10b981,
      emissiveIntensity: 0.9,
    })
  );
  const acConduitMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.5, metalness: 0.05 })
  );

  const acChassisGeo = trackGeo(new THREE.BoxGeometry(0.23, 0.31, 1.08));
  const acIntakeGeo = trackGeo(new THREE.BoxGeometry(0.14, 0.014, 0.96));
  const acSeamGeo = trackGeo(new THREE.BoxGeometry(0.01, 0.012, 1.04));
  const acOutletGeo = trackGeo(new THREE.BoxGeometry(0.05, 0.055, 0.96));
  const acLouverGeo = trackGeo(new THREE.BoxGeometry(0.045, 0.01, 0.94));
  const acDisplayGeo = trackGeo(new THREE.BoxGeometry(0.008, 0.036, 0.075));
  const acLedDotGeo = trackGeo(new THREE.BoxGeometry(0.01, 0.014, 0.035));
  const acConduitGeo = trackGeo(new THREE.BoxGeometry(0.055, 0.56, 0.07));

  for (const acZ of [-2.9, 2.3]) {
    const unit = new THREE.Group();
    const acWallX = ROOM_WIDTH / 2;
    const acY = 2.66;

    const chassis = new THREE.Mesh(acChassisGeo, acBodyMat);
    chassis.position.set(acWallX - 0.115, acY, acZ);
    chassis.castShadow = true;
    chassis.receiveShadow = true;
    unit.add(chassis);

    // Top air intake louvers
    const intake = new THREE.Mesh(acIntakeGeo, acVentDarkMat);
    intake.position.set(acWallX - 0.11, acY + 0.152, acZ);
    unit.add(intake);

    // Front cover panel contour seam
    const seam = new THREE.Mesh(acSeamGeo, acTrimMat);
    seam.position.set(acWallX - 0.232, acY + 0.03, acZ);
    unit.add(seam);

    // Recessed dark air discharge mouth on lower-front edge
    const outlet = new THREE.Mesh(acOutletGeo, acVentDarkMat);
    outlet.position.set(acWallX - 0.21, acY - 0.125, acZ);
    unit.add(outlet);

    // Motorized angled swing vane blowing cool air down toward the workstations
    const louver = new THREE.Mesh(acLouverGeo, acTrimMat);
    louver.position.set(acWallX - 0.236, acY - 0.132, acZ);
    louver.rotation.z = 0.48;
    unit.add(louver);

    // Minimalist status display window & green running LED
    const displayPanel = new THREE.Mesh(acDisplayGeo, acVentDarkMat);
    displayPanel.position.set(acWallX - 0.232, acY - 0.035, acZ + 0.34);
    const ledDot = new THREE.Mesh(acLedDotGeo, acLedMat);
    ledDot.position.set(acWallX - 0.234, acY - 0.035, acZ + 0.34);
    unit.add(displayPanel, ledDot);

    // White PVC refrigerant trunking up into ceiling
    const conduit = new THREE.Mesh(acConduitGeo, acConduitMat);
    conduit.position.set(acWallX - 0.028, acY + 0.28, acZ - 0.42);
    unit.add(conduit);

    acGroup.add(unit);
  }
  group.add(acGroup);

  // Instanced Round Ceiling LED Downlights (3 x 5 = 15 fixtures on plain white gypsum)
  const fixtureHousingGeo = trackGeo(new THREE.CylinderGeometry(0.17, 0.18, 0.028, 28));
  const fixtureHousingMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xeef2f6, roughness: 0.35, metalness: 0.18 })
  );
  const fixtureDiffuserGeo = trackGeo(new THREE.CircleGeometry(0.146, 28));
  const fixtureDiffuserMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: 0xfffef8,
      emissiveIntensity: 1.35,
      roughness: 0.18,
    })
  );
  const fixtureHaloGeo = trackGeo(new THREE.RingGeometry(0.18, 0.32, 28));
  const fixtureHaloMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.12,
    })
  );

  const downlightZ = [-5.7, -3.0, -0.3, 2.4, 5.1];
  const lightPositions: Array<[number, number]> = downlightZ.flatMap((lz) =>
    AISLE_X.map((lx) => [lx, lz] as [number, number])
  );

  const housings = new THREE.InstancedMesh(
    fixtureHousingGeo,
    fixtureHousingMat,
    lightPositions.length
  );
  const diffusers = new THREE.InstancedMesh(
    fixtureDiffuserGeo,
    fixtureDiffuserMat,
    lightPositions.length
  );
  const halos = new THREE.InstancedMesh(
    fixtureHaloGeo,
    fixtureHaloMat,
    lightPositions.length
  );
  const dummy = new THREE.Object3D();

  lightPositions.forEach(([lx, lz], idx) => {
    dummy.position.set(lx, ROOM_HEIGHT - 0.014, lz);
    dummy.rotation.set(0, 0, 0);
    dummy.updateMatrix();
    housings.setMatrixAt(idx, dummy.matrix);

    dummy.position.set(lx, ROOM_HEIGHT - 0.029, lz);
    dummy.rotation.set(Math.PI / 2, 0, 0);
    dummy.updateMatrix();
    diffusers.setMatrixAt(idx, dummy.matrix);

    dummy.position.set(lx, ROOM_HEIGHT - 0.003, lz);
    dummy.rotation.set(Math.PI / 2, 0, 0);
    dummy.updateMatrix();
    halos.setMatrixAt(idx, dummy.matrix);
  });
  housings.instanceMatrix.needsUpdate = true;
  diffusers.instanceMatrix.needsUpdate = true;
  halos.instanceMatrix.needsUpdate = true;
  group.add(housings, diffusers, halos);

  // Ceiling-mounted Classroom Projector (front-center ceiling) aimed at ClassroomWhiteboard
  const projectorGroup = new THREE.Group();
  projectorGroup.name = 'CeilingProjector';
  const projX = 0;
  const projZ = -4.25;

  const projFlange = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.095, 0.095, 0.02, 20)),
    aluDarkMat
  );
  projFlange.position.set(projX, ROOM_HEIGHT - 0.01, projZ);

  const projPole = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.02, 0.02, 0.34, 16)),
    chromeMat
  );
  projPole.position.set(projX, ROOM_HEIGHT - 0.19, projZ);

  const projCable = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.008, 0.008, 0.34, 10)),
    aluDarkMat
  );
  projCable.position.set(projX + 0.036, ROOM_HEIGHT - 0.19, projZ + 0.015);

  const projSpider = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.22, 0.018, 0.18)),
    aluDarkMat
  );
  projSpider.position.set(projX, 2.88, projZ);
  projectorGroup.add(projFlange, projPole, projCable, projSpider);

  const projBodyGroup = new THREE.Group();
  projBodyGroup.position.set(projX, 2.82, projZ);
  projBodyGroup.rotation.x = -0.22;

  const projShellMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.34, metalness: 0.1 })
  );
  const projChassis = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.38, 0.105, 0.29)),
    projShellMat
  );
  projChassis.name = 'ProjectorChassisHitbox';
  projChassis.userData = { part: 'PROJECTOR', active: true };
  projChassis.castShadow = true;

  const projTopBand = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.384, 0.022, 0.12)),
    aluDarkMat
  );
  projTopBand.position.set(0, 0.044, -0.04);

  const projVent = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.015, 0.055, 0.18)),
    aluDarkMat
  );
  projVent.position.set(0.192, 0, 0.01);

  const projLensBarrel = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.056, 0.06, 0.045, 22)),
    aluDarkMat
  );
  projLensBarrel.rotation.x = Math.PI / 2;
  projLensBarrel.position.set(-0.075, -0.004, -0.145);

  const projLensRing = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.058, 0.058, 0.014, 22)),
    chromeMat
  );
  projLensRing.rotation.x = Math.PI / 2;
  projLensRing.position.set(-0.075, -0.004, -0.16);

  const projLensGlassMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xe0f2fe,
      emissive: 0xcceeff,
      emissiveIntensity: 2.2,
      roughness: 0.1,
    })
  );
  const projLensGlass = new THREE.Mesh(
    trackGeo(new THREE.CircleGeometry(0.045, 22)),
    projLensGlassMat
  );
  projLensGlass.rotation.y = Math.PI;
  projLensGlass.position.set(-0.075, -0.004, -0.168);

  const projLedMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x22c55e,
      emissive: 0x22c55e,
      emissiveIntensity: 1.4,
    })
  );
  const projLed = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(0.007, 10, 10)),
    projLedMat
  );
  projLed.position.set(0.11, 0.04, 0.145);

  projBodyGroup.add(
    projChassis,
    projTopBand,
    projVent,
    projLensBarrel,
    projLensRing,
    projLensGlass,
    projLed
  );
  projectorGroup.add(projBodyGroup);

  // Wall-mounted Projector Control Switch beside the whiteboard (eye-level easy E / Click access)
  const wallPanelGroup = new THREE.Group();
  wallPanelGroup.name = 'ProjectorWallControl';
  const wallCtrlX = -2.05;
  const wallCtrlY = 1.38;
  const wallCtrlZ = -ROOM_DEPTH / 2 + 0.02;

  const wallPlate = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.15, 0.22, 0.024)),
    aluDarkMat
  );
  wallPlate.userData = { part: 'PROJECTOR', active: true };
  wallPlate.position.set(wallCtrlX, wallCtrlY, wallCtrlZ);

  const wallButtonFace = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.095, 0.12, 0.008)),
    trackMat(new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.35 }))
  );
  wallButtonFace.userData = { part: 'PROJECTOR', active: true };
  wallButtonFace.position.set(wallCtrlX, wallCtrlY + 0.02, wallCtrlZ + 0.013);

  const wallLedMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x22c55e,
      emissive: 0x22c55e,
      emissiveIntensity: 1.3,
    })
  );
  const wallLed = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.008, 10, 10)), wallLedMat);
  wallLed.position.set(wallCtrlX, wallCtrlY - 0.068, wallCtrlZ + 0.015);
  wallPanelGroup.add(wallPlate, wallButtonFace, wallLed);
  group.add(wallPanelGroup);

  const lensWorldPos = new THREE.Vector3(projX - 0.075, 2.79, projZ - 0.16);
  const wbCenter = new THREE.Vector3(0, 1.78, -ROOM_DEPTH / 2 + 0.05);

  const projTarget = new THREE.Object3D();
  projTarget.position.copy(wbCenter);
  group.add(projTarget);

  const projSpot = new THREE.SpotLight(0xf4f9ff, 3.4, 7.5, 0.44, 0.45, 1.3);
  projSpot.position.copy(lensWorldPos);
  projSpot.target = projTarget;
  projectorGroup.add(projSpot);

  // Volumetric RGB-synced projection cone (never intercepts whiteboard drawing raycasts)
  const beamLen = lensWorldPos.distanceTo(wbCenter);
  const beamGeo = trackGeo(new THREE.CylinderGeometry(1.05, 0.05, beamLen, 4, 8, true));
  beamGeo.rotateY(Math.PI / 4);

  const beamUniforms = {
    uColorLeft: { value: new THREE.Color(0xdff2ff) },
    uColorCenter: { value: new THREE.Color(0xdff2ff) },
    uColorRight: { value: new THREE.Color(0xdff2ff) },
    uOpacity: { value: 0.065 },
    uTime: { value: 0 },
    uHasVideo: { value: 0 },
    uBeamLength: { value: beamLen },
  };

  const beamMat = trackMat(
    new THREE.ShaderMaterial({
      uniforms: beamUniforms,
      vertexShader: /* glsl */ `
        uniform float uBeamLength;
        varying float vAlong;
        varying float vAcross;
        varying float vFacing;

        void main() {
          float along = clamp((position.y / max(0.01, uBeamLength)) + 0.5, 0.0, 1.0);
          float halfSpan = mix(0.036, 0.745, along);
          vAlong = along;
          vAcross = clamp(0.5 + 0.5 * (position.x / max(0.02, halfSpan)), 0.0, 1.0);

          vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
          vec3 mvNormal = normalize(normalMatrix * normal);
          vec3 viewDir = normalize(-mvPos.xyz);
          vFacing = abs(dot(mvNormal, viewDir));

          gl_Position = projectionMatrix * mvPos;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform vec3 uColorLeft;
        uniform vec3 uColorCenter;
        uniform vec3 uColorRight;
        uniform float uOpacity;
        uniform float uTime;
        uniform float uHasVideo;

        varying float vAlong;
        varying float vAcross;
        varying float vFacing;

        void main() {
          vec3 leftToMid = mix(uColorLeft, uColorCenter, smoothstep(0.0, 0.55, vAcross));
          vec3 col = mix(leftToMid, uColorRight, smoothstep(0.45, 1.0, vAcross));

          // Inverse-distance fade from lens toward whiteboard
          float axialFade = smoothstep(0.0, 0.05, vAlong) * pow(1.0 - vAlong * 0.88, 1.35);
          // Soft cone edge falloff
          float edgeSoft = mix(0.38, 1.0, smoothstep(0.0, 0.85, vFacing));

          // Animated micro dust/light-shaft striations when video is playing
          float rayWave = 0.88 + 0.12 * sin(vAcross * 22.0 + uTime * 2.2) * cos(vAlong * 8.0 - uTime * 1.4);
          float shaftMult = mix(1.0, rayWave, uHasVideo);

          float alpha = uOpacity * axialFade * edgeSoft * shaftMult;
          gl_FragColor = vec4(col, alpha);
        }
      `,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.CustomBlending,
      blendEquation: THREE.AddEquation,
      blendSrc: THREE.SrcAlphaFactor,
      blendDst: THREE.OneFactor,
      blendEquationAlpha: THREE.AddEquation,
      blendSrcAlpha: THREE.ZeroFactor,
      blendDstAlpha: THREE.OneFactor,
    })
  );
  const beamPivot = new THREE.Group();
  beamPivot.position.copy(lensWorldPos).lerp(wbCenter, 0.5);
  beamPivot.lookAt(wbCenter);

  const beamMesh = new THREE.Mesh(beamGeo, beamMat);
  beamMesh.name = 'ProjectorLightBeam';
  beamMesh.scale.set(1.55, 1, 0.65);
  beamMesh.rotation.x = Math.PI / 2;
  beamMesh.raycast = () => {};
  beamPivot.add(beamMesh);
  projectorGroup.add(beamPivot);

  group.add(projectorGroup);

  const setProjectorPowered = (on: boolean) => {
    projSpot.intensity = on ? 3.4 : 0;
    beamMesh.visible = on;
    projLensGlassMat.emissiveIntensity = on ? 2.2 : 0.08;
    const ledHex = on ? 0x22c55e : 0xf59e0b;
    projLedMat.color.setHex(ledHex);
    projLedMat.emissive.setHex(ledHex);
    wallLedMat.color.setHex(ledHex);
    wallLedMat.emissive.setHex(ledHex);
  };

  const updateProjectorBeam = (state: ProjectorBeamState) => {
    setProjectorPowered(state.poweredOn);
    if (!state.poweredOn) {
      projSpot.color.setHex(0xf4f9ff);
      projLensGlassMat.color.setHex(0xe0f2fe);
      projLensGlassMat.emissive.setHex(0xcceeff);
      beamUniforms.uOpacity.value = 0;
      return;
    }

    projSpot.color.copy(state.dominantColor);
    projSpot.intensity =
      (state.hasVideo ? 4.2 : 3.2) * state.brightness * state.pulseIntensity;

    projLensGlassMat.color.copy(state.dominantColor);
    projLensGlassMat.emissive.copy(state.dominantColor);
    projLensGlassMat.emissiveIntensity = state.hasVideo ? 2.6 * state.pulseIntensity : 2.0;

    beamUniforms.uColorLeft.value.copy(state.leftColor);
    beamUniforms.uColorCenter.value.copy(state.centerColor);
    beamUniforms.uColorRight.value.copy(state.rightColor);
    beamUniforms.uHasVideo.value = state.hasVideo ? 1.0 : 0.0;
    beamUniforms.uTime.value = state.timeSec;
    beamUniforms.uOpacity.value = state.hasVideo
      ? Math.min(0.22, 0.14 * state.brightness * state.pulseIntensity)
      : 0.065 * state.brightness;
  };

  // Subtle floor workstation row markers along all 3 walkways (-2.50, 0.00, +2.50)
  const aisleStripGeo = trackGeo(new THREE.PlaneGeometry(0.14, 0.06));
  const aisleStripMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.7 })
  );
  for (let r = 0; r < 4; r += 1) {
    const slot = WORKSTATION_SLOTS[r * 4];
    for (const ax of AISLE_X) {
      const strip = new THREE.Mesh(aisleStripGeo, aisleStripMat);
      strip.rotation.x = -Math.PI / 2;
      strip.position.set(ax, 0.002, slot.z);
      group.add(strip);
    }
  }

  // Lighting (balanced indoor fluorescent lighting for windowless lab room)
  const hemi = new THREE.HemisphereLight(0xf8fafc, 0x64748b, 0.98);
  group.add(hemi);

  const keyLight = new THREE.DirectionalLight(0xfffbeb, 1.3);
  keyLight.position.set(2.8, 8.8, 4.5);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(1024, 1024);
  keyLight.shadow.camera.near = 1;
  keyLight.shadow.camera.far = 22;
  keyLight.shadow.camera.left = -6.8;
  keyLight.shadow.camera.right = 6.8;
  keyLight.shadow.camera.top = 8.4;
  keyLight.shadow.camera.bottom = -8.4;
  keyLight.shadow.bias = -0.0005;
  group.add(keyLight);

  const frontFill = new THREE.PointLight(0xf1f5f9, 1.45, 16, 1.2);
  frontFill.position.set(0, 2.85, -2.6);
  group.add(frontFill);

  const rearFill = new THREE.PointLight(0xf8fafc, 1.35, 16, 1.2);
  rearFill.position.set(0, 2.85, 3.2);
  group.add(rearFill);

  scene.add(group);

  const applyQuality = (quality: GraphicsQuality) => {
    if (quality === 'LOW') {
      keyLight.castShadow = false;
    } else if (quality === 'MEDIUM') {
      keyLight.castShadow = true;
      if (keyLight.shadow.mapSize.width !== 1024) {
        keyLight.shadow.mapSize.set(1024, 1024);
        keyLight.shadow.map?.dispose();
        keyLight.shadow.map = null;
      }
    } else {
      keyLight.castShadow = true;
      if (keyLight.shadow.mapSize.width !== 2048) {
        keyLight.shadow.mapSize.set(2048, 2048);
        keyLight.shadow.map?.dispose();
        keyLight.shadow.map = null;
      }
    }
  };

  return {
    group,
    whiteboard,
    whiteboardMesh: wbBoard,
    projectorInteractables: [projChassis, wallPlate, wallButtonFace],
    setProjectorPowered,
    updateProjectorBeam,
    applyQuality,
    updateRealtimeClock,
    dispose: () => {
      scene.remove(group);
      whiteboard.dispose();
      clockDialTexture?.dispose();
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
    },
  };
}
