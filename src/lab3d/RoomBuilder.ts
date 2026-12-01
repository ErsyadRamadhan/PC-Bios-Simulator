import * as THREE from 'three';
import type { CabinetItemId, GraphicsQuality, InteractablePart } from '../store/useLabStore';
import { createAcRemoteModel } from './AcRemoteModel';
import {
  AISLE_X,
  CEILING_LAMP_POSITIONS,
  GLASS_DOOR_BOUNDS,
  ROOM_DEPTH,
  ROOM_HEIGHT,
  ROOM_WIDTH,
  ROW_Z,
  WORKSTATION_SLOTS,
} from './labLayout';
import type { SharedLabTextures } from './proceduralTextures';
import { buildRealisticServerRack } from './ServerRackBuilder';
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

export interface RoomAnimationState {
  mainPowerOn: boolean;
  ceilingLightsOn: boolean;
  acPoweredOn: boolean;
  acTemperature: number;
  acSwingOn: boolean;
  heldAcRemote?: boolean;
  glassDoorOpen: boolean;
  glassDoorLocked: boolean;
  serverRackDoorOpen: boolean;
  labNetworkOnline: boolean;
  cabinetDoorOpen: boolean;
  cabinetItemsTaken: Record<CabinetItemId, boolean>;
}

export interface LabRoomHandle {
  group: THREE.Group;
  whiteboard: WhiteboardSurface;
  whiteboardMesh: THREE.Mesh;
  projectorInteractables: THREE.Object3D[];
  lightSwitchInteractables: THREE.Object3D[];
  roomInteractables: THREE.Object3D[];
  setProjectorPowered: (on: boolean) => void;
  setCeilingLightsOn: (on: boolean) => void;
  updateRoomState: (state: RoomAnimationState, dtSec: number, nowMs: number) => void;
  updateProjectorBeam: (state: ProjectorBeamState) => void;
  applyQuality: (quality: GraphicsQuality) => void;
  updateRealtimeClock: (now?: Date) => void;
  dispose: () => void;
}

function createLightSwitchLabelTexture(): THREE.CanvasTexture | null {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 40;
  let ctx: CanvasRenderingContext2D | null = null;
  try {
    ctx = canvas.getContext('2d');
  } catch {
    ctx = null;
  }
  if (!ctx) return null;

  ctx.fillStyle = '#0046a8';
  ctx.fillRect(0, 0, 128, 40);
  ctx.strokeStyle = '#93c5fd';
  ctx.lineWidth = 2;
  ctx.strokeRect(2, 2, 124, 36);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 20px "Segoe UI", Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('LAMPU', 64, 21);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.minFilter = THREE.LinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.needsUpdate = true;
  return texture;
}

function createAcDisplayTexture(): {
  texture: THREE.CanvasTexture | null;
  redraw: (on: boolean, temp: number) => void;
} {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 64;
  let ctx: CanvasRenderingContext2D | null = null;
  try {
    ctx = canvas.getContext('2d');
  } catch {
    ctx = null;
  }
  if (!ctx) {
    return { texture: null, redraw: () => {} };
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.minFilter = THREE.LinearFilter;
  texture.magFilter = THREE.LinearFilter;

  const redraw = (on: boolean, temp: number) => {
    if (!ctx) return;
    ctx.clearRect(0, 0, 128, 64);
    if (on) {
      ctx.save();
      ctx.font = 'bold 34px "Consolas", "Courier New", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      // Crisp subtle hairline glow + pure white digits (no blue box, no background)
      ctx.strokeStyle = 'rgba(15, 23, 42, 0.55)';
      ctx.lineWidth = 3;
      ctx.strokeText(`${Math.round(temp)}°C`, 64, 34);
      ctx.fillStyle = '#ffffff';
      ctx.shadowColor = 'rgba(255, 255, 255, 0.85)';
      ctx.shadowBlur = 4;
      ctx.fillText(`${Math.round(temp)}°C`, 64, 34);
      ctx.restore();
    }
    texture.needsUpdate = true;
  };
  redraw(true, 22);
  return { texture, redraw };
}

function createAcMistTexture(): THREE.CanvasTexture | null {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  let ctx: CanvasRenderingContext2D | null = null;
  try {
    ctx = canvas.getContext('2d');
  } catch {
    ctx = null;
  }
  if (!ctx) return null;

  const grad = ctx.createRadialGradient(64, 48, 4, 64, 64, 60);
  grad.addColorStop(0, 'rgba(224, 242, 254, 0.55)');
  grad.addColorStop(0.5, 'rgba(186, 230, 253, 0.22)');
  grad.addColorStop(1, 'rgba(186, 230, 253, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}

function createMcbLabelTexture(): THREE.CanvasTexture | null {
  const canvas = document.createElement('canvas');
  canvas.width = 192;
  canvas.height = 48;
  let ctx: CanvasRenderingContext2D | null = null;
  try {
    ctx = canvas.getContext('2d');
  } catch {
    ctx = null;
  }
  if (!ctx) return null;

  ctx.fillStyle = '#f59e0b';
  ctx.fillRect(0, 0, 192, 48);
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(4, 4, 184, 40);
  // Draw geometric high-voltage bolt glyph instead of raw emoji
  ctx.fillStyle = '#fbbf24';
  ctx.beginPath();
  ctx.moveTo(28, 12);
  ctx.lineTo(18, 25);
  ctx.lineTo(25, 25);
  ctx.lineTo(21, 36);
  ctx.lineTo(34, 22);
  ctx.lineTo(26, 22);
  ctx.closePath();
  ctx.fill();

  ctx.font = 'bold 18px "Segoe UI", Arial, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('PANEL MCB', 46, 25);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}

function createCorridorSignTexture(): THREE.CanvasTexture | null {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;
  let ctx: CanvasRenderingContext2D | null = null;
  try {
    ctx = canvas.getContext('2d');
  } catch {
    ctx = null;
  }
  if (!ctx) return null;

  ctx.fillStyle = '#0046a8';
  ctx.fillRect(0, 0, 512, 128);
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 6;
  ctx.strokeRect(8, 8, 496, 112);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 34px "Segoe UI", Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('LAB KOMPUTER UNIKOM', 256, 52);
  ctx.fillStyle = '#bae6fd';
  ctx.font = '600 20px "Segoe UI", Arial, sans-serif';
  ctx.fillText('KORIDOR LANTAI LAB · RUANG PRAKTIKUM', 256, 92);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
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

  const doorOpeningMinX = GLASS_DOOR_BOUNDS.x - GLASS_DOOR_BOUNDS.halfWidth;
  const doorOpeningMaxX = GLASS_DOOR_BOUNDS.x + GLASS_DOOR_BOUNDS.halfWidth;
  const southLeftW = doorOpeningMinX - -ROOM_WIDTH / 2;
  const southRightW = ROOM_WIDTH / 2 - doorOpeningMaxX;
  const southHeaderH = Math.max(0.1, ROOM_HEIGHT - 2.58);

  const wallDefs: Array<{ w: number; h: number; x: number; y: number; z: number; ry: number; trim: boolean }> = [
    { w: ROOM_WIDTH, h: ROOM_HEIGHT, x: 0, y: ROOM_HEIGHT / 2, z: -ROOM_DEPTH / 2, ry: 0, trim: true }, // North
    // South wall split around Rear-Left Glass Door opening so exterior corridor is visible when opened
    {
      w: southLeftW,
      h: ROOM_HEIGHT,
      x: -ROOM_WIDTH / 2 + southLeftW / 2,
      y: ROOM_HEIGHT / 2,
      z: ROOM_DEPTH / 2,
      ry: Math.PI,
      trim: true,
    },
    {
      w: southRightW,
      h: ROOM_HEIGHT,
      x: doorOpeningMaxX + southRightW / 2,
      y: ROOM_HEIGHT / 2,
      z: ROOM_DEPTH / 2,
      ry: Math.PI,
      trim: true,
    },
    {
      w: GLASS_DOOR_BOUNDS.halfWidth * 2,
      h: southHeaderH,
      x: GLASS_DOOR_BOUNDS.x,
      y: ROOM_HEIGHT - southHeaderH / 2,
      z: ROOM_DEPTH / 2,
      ry: Math.PI,
      trim: false,
    },
    { w: ROOM_DEPTH, h: ROOM_HEIGHT, x: -ROOM_WIDTH / 2, y: ROOM_HEIGHT / 2, z: 0, ry: Math.PI / 2, trim: true }, // West
    { w: ROOM_DEPTH, h: ROOM_HEIGHT, x: ROOM_WIDTH / 2, y: ROOM_HEIGHT / 2, z: 0, ry: -Math.PI / 2, trim: true }, // East
  ];

  for (const def of wallDefs) {
    const wall = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(def.w, def.h)), wallMat);
    wall.position.set(def.x, def.y, def.z);
    wall.rotation.y = def.ry;
    wall.receiveShadow = true;
    group.add(wall);

    if (def.trim) {
      const trim = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(def.w, 0.12, 0.03)), baseboardMat);
      trim.position.set(def.x, 0.06, def.z);
      trim.rotation.y = def.ry;
      group.add(trim);
    }

    const cornice = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(def.w, 0.06, 0.05)), corniceMat);
    cornice.position.set(def.x, ROOM_HEIGHT - 0.03, def.z);
    cornice.rotation.y = def.ry;
    group.add(cornice);
  }

  const roomInteractables: THREE.Object3D[] = [];
  const registerInteractable = (obj: THREE.Object3D, part: InteractablePart, active = true) => {
    obj.userData = { part, active };
    roomInteractables.push(obj);
  };
  const sharedHitboxMat = trackMat(
    new THREE.MeshBasicMaterial({
      transparent: true,
      opacity: 0,
      depthWrite: false,
    })
  );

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

  // Rear-left glass entrance door, exterior corridor, and wall MCB panel
  const doorGroup = new THREE.Group();
  doorGroup.name = 'RearLeftGlassDoor';
  const doorX = GLASS_DOOR_BOUNDS.x;
  const doorZ = ROOM_DEPTH / 2;

  const aluDarkMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x2b313c, roughness: 0.38, metalness: 0.65 })
  );
  const chromeMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xdbe2ea, roughness: 0.22, metalness: 0.85 })
  );
  const corridorWallMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x050811, roughness: 0.92, metalness: 0.04 })
  );
  const corridorSignTexture = createCorridorSignTexture();
  const corridorSignMat = trackMat(
    new THREE.MeshStandardMaterial({
      ...(corridorSignTexture ? { map: corridorSignTexture } : { color: 0x0046a8 }),
      roughness: 0.36,
      metalness: 0.12,
    })
  );
  // Opaque satin frosted white architectural glass (non-transparent white glass)
  const glassDoorMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xf1f5f9,
      transparent: false,
      roughness: 0.24,
      metalness: 0.08,
      side: THREE.DoubleSide,
    })
  );
  const frostStripeMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xdbe6f0,
      transparent: true,
      opacity: 0.52,
      roughness: 0.48,
      metalness: 0.04,
      side: THREE.DoubleSide,
    })
  );

  // Exterior dark portal chamber behind the frosted white glass door
  const corridorGroup = new THREE.Group();
  corridorGroup.name = 'ExteriorCorridor';
  const corrW = 4.2;
  const corrD = 2.6;
  const corrCenterX = doorX + 0.1;
  const corrCenterZ = doorZ + corrD / 2;

  const corrFloor = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(corrW, corrD)), corridorWallMat);
  corrFloor.rotation.x = -Math.PI / 2;
  corrFloor.position.set(corrCenterX, 0, corrCenterZ);

  const corrCeil = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(corrW, corrD)), corridorWallMat);
  corrCeil.rotation.x = Math.PI / 2;
  corrCeil.position.set(corrCenterX, ROOM_HEIGHT, corrCenterZ);

  const corrBackWall = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(corrW, ROOM_HEIGHT)), corridorWallMat);
  corrBackWall.rotation.y = Math.PI;
  corrBackWall.position.set(corrCenterX, ROOM_HEIGHT / 2, doorZ + corrD);

  const corrLeftWall = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(corrD, ROOM_HEIGHT)), corridorWallMat);
  corrLeftWall.rotation.y = Math.PI / 2;
  corrLeftWall.position.set(corrCenterX - corrW / 2, ROOM_HEIGHT / 2, corrCenterZ);

  const corrRightWall = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(corrD, ROOM_HEIGHT)), corridorWallMat);
  corrRightWall.rotation.y = -Math.PI / 2;
  corrRightWall.position.set(corrCenterX + corrW / 2, ROOM_HEIGHT / 2, corrCenterZ);

  const corrSign = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.55, 0.38, 0.03)), corridorSignMat);
  corrSign.position.set(doorX, 1.85, doorZ + corrD - 0.02);
  corrSign.visible = false;

  const labExitPortalHitbox = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(1.35, 2.2, 0.45)),
    sharedHitboxMat
  );
  labExitPortalHitbox.name = 'LabExitPortalHitbox';
  labExitPortalHitbox.position.set(doorX, 1.1, doorZ + corrD - 0.12);
  registerInteractable(labExitPortalHitbox, 'LAB_EXIT_PORTAL');

  const corrCeilingPanel = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.95, 0.02, 0.35)),
    trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        emissive: 0xf8fafc,
        emissiveIntensity: 1.5,
      })
    )
  );
  corrCeilingPanel.position.set(doorX, ROOM_HEIGHT - 0.015, doorZ + 1.15);
  corrCeilingPanel.visible = false;

  const exteriorHallLight = new THREE.PointLight(0x38bdf8, 0, 5.5, 1.4);
  exteriorHallLight.name = 'ExteriorHallLight';
  exteriorHallLight.position.set(doorX, 1.25, doorZ - 0.18);

  corridorGroup.add(
    corrFloor,
    corrCeil,
    corrBackWall,
    corrLeftWall,
    corrRightWall,
    corrSign,
    labExitPortalHitbox,
    corrCeilingPanel,
    exteriorHallLight
  );
  group.add(corridorGroup);

  // Dimensional Swirling Portal Effect inside the open Lab Exit Doorway (auto-teleports to Betuah!)
  const portalTextures: THREE.CanvasTexture[] = [];
  const makePortalTexture = (
    variant: 'backdrop' | 'swirlCyan' | 'swirlGold'
  ): THREE.CanvasTexture | null => {
    if (typeof document === 'undefined') return null;
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 256;
    let ctx: CanvasRenderingContext2D | null = null;
    try {
      ctx = canvas.getContext('2d');
    } catch {
      ctx = null;
    }
    if (!ctx) return null;

    if (variant === 'backdrop') {
      const bg = ctx.createRadialGradient(128, 128, 10, 128, 128, 138);
      bg.addColorStop(0, '#fef08a');
      bg.addColorStop(0.24, '#38bdf8');
      bg.addColorStop(0.58, '#1d4ed8');
      bg.addColorStop(0.86, '#0b1128');
      bg.addColorStop(1, '#04060f');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, 256, 256);
    } else {
      ctx.clearRect(0, 0, 256, 256);
      const isGold = variant === 'swirlGold';
      const arms = isGold ? 5 : 6;
      ctx.translate(128, 128);
      for (let a = 0; a < arms; a++) {
        ctx.save();
        ctx.rotate((a / arms) * Math.PI * 2);
        const grad = ctx.createLinearGradient(0, 0, 118, 0);
        if (isGold) {
          grad.addColorStop(0, 'rgba(254, 240, 138, 0.95)');
          grad.addColorStop(0.45, 'rgba(245, 158, 11, 0.72)');
          grad.addColorStop(1, 'rgba(245, 158, 11, 0)');
        } else {
          grad.addColorStop(0, 'rgba(224, 242, 254, 0.95)');
          grad.addColorStop(0.45, 'rgba(56, 189, 248, 0.75)');
          grad.addColorStop(1, 'rgba(37, 99, 235, 0)');
        }
        ctx.strokeStyle = grad;
        ctx.lineWidth = isGold ? 11 : 14;
        ctx.lineCap = 'round';
        ctx.beginPath();
        for (let t = 0; t <= 1; t += 0.05) {
          const r = 8 + t * 112;
          const theta = t * Math.PI * (isGold ? 2.4 : 2.9);
          const x = Math.cos(theta) * r;
          const y = Math.sin(theta) * r;
          if (t === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
        ctx.restore();
      }
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    portalTextures.push(tex);
    return tex;
  };

  const portalBackdropTex = makePortalTexture('backdrop');
  const portalSwirlCyanTex = makePortalTexture('swirlCyan');
  const portalSwirlGoldTex = makePortalTexture('swirlGold');

  const betuahPortalGroup = new THREE.Group();
  betuahPortalGroup.name = 'LabBetuahDoorPortal';
  betuahPortalGroup.position.set(doorX, 1.09, doorZ + 0.02);
  betuahPortalGroup.visible = false;

  const portalBackdropMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xffffff,
      map: portalBackdropTex ?? undefined,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
    })
  );
  const portalBackdrop = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(1.18, 2.16)),
    portalBackdropMat
  );
  portalBackdrop.rotation.y = Math.PI;
  portalBackdrop.position.z = 0.05;
  betuahPortalGroup.add(portalBackdrop);

  const portalSwirlCyanMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0x7dd3fc,
      map: portalSwirlCyanTex ?? undefined,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    })
  );
  const portalSwirlCyan = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(1.06, 1.88)),
    portalSwirlCyanMat
  );
  portalSwirlCyan.rotation.y = Math.PI;
  portalSwirlCyan.position.z = 0.015;
  betuahPortalGroup.add(portalSwirlCyan);

  const portalSwirlGoldMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xfde047,
      map: portalSwirlGoldTex ?? undefined,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    })
  );
  const portalSwirlGold = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(0.92, 1.56)),
    portalSwirlGoldMat
  );
  portalSwirlGold.rotation.y = Math.PI;
  portalSwirlGold.position.z = -0.01;
  betuahPortalGroup.add(portalSwirlGold);

  // Glowing portal rim bars hugging inner edges of the black doorway frame
  const portalRimMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  const rimVertGeo = trackGeo(new THREE.BoxGeometry(0.032, 2.14, 0.04));
  const rimHorizGeo = trackGeo(new THREE.BoxGeometry(1.16, 0.032, 0.04));
  const rimLeft = new THREE.Mesh(rimVertGeo, portalRimMat);
  rimLeft.position.set(-0.57, 0, -0.01);
  const rimRight = new THREE.Mesh(rimVertGeo, portalRimMat);
  rimRight.position.set(0.57, 0, -0.01);
  const rimTop = new THREE.Mesh(rimHorizGeo, portalRimMat);
  rimTop.position.set(0, 1.06, -0.01);
  const rimBot = new THREE.Mesh(rimHorizGeo, portalRimMat);
  rimBot.position.set(0, -1.06, -0.01);
  betuahPortalGroup.add(rimLeft, rimRight, rimTop, rimBot);

  // Shimmering floating energy motes swirling inside the open portal doorway
  interface PortalMote {
    mesh: THREE.Mesh;
    baseX: number;
    phase: number;
    speed: number;
    radius: number;
  }
  const portalMotes: PortalMote[] = [];
  const portalMoteMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xfef08a,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  const portalMoteGeo = trackGeo(new THREE.SphereGeometry(0.022, 8, 8));
  for (let i = 0; i < 16; i++) {
    const mote = new THREE.Mesh(portalMoteGeo, portalMoteMat);
    const baseX = ((i % 4) - 1.5) * 0.28;
    const phase = i * 0.47;
    mote.position.set(baseX, -0.9 + (i / 16) * 1.8, -0.03 - (i % 3) * 0.02);
    betuahPortalGroup.add(mote);
    portalMotes.push({
      mesh: mote,
      baseX,
      phase,
      speed: 0.45 + (i % 5) * 0.14,
      radius: 0.08 + (i % 3) * 0.05,
    });
  }
  doorGroup.add(betuahPortalGroup);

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
  const transomGlass = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(1.16, 0.32)), glassDoorMat);
  transomGlass.rotation.y = Math.PI;
  transomGlass.position.set(doorX, 2.37, doorZ - 0.052);
  doorGroup.add(topHeader, transomBar, transomGlass);

  // Hinged Glass Door Leaf Pivot (hinged on left jamb, opens outward into exterior corridor)
  const glassDoorPivot = new THREE.Group();
  glassDoorPivot.name = 'GlassDoorLeafPivot';
  const hingeX = doorX - 0.57;
  const hingeZ = doorZ - 0.055;
  glassDoorPivot.position.set(hingeX, 0, hingeZ);
  const leafOffset = doorX - hingeX;

  const stileGeo = trackGeo(new THREE.BoxGeometry(0.055, 2.12, 0.05));
  const leafLeftStile = new THREE.Mesh(stileGeo, aluDarkMat);
  leafLeftStile.position.set(0.03, 1.07, 0);
  const leafRightStile = new THREE.Mesh(stileGeo, aluDarkMat);
  leafRightStile.position.set(leafOffset + 0.54, 1.07, 0);

  const leafTopRail = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.1, 0.06, 0.05)), aluDarkMat);
  leafTopRail.position.set(leafOffset, 2.1, 0);
  const leafMidRail = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.06, 0.05, 0.048)), aluDarkMat);
  leafMidRail.position.set(leafOffset, 0.96, 0);
  const leafKickplate = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(1.1, 0.22, 0.052)),
    aluDarkMat
  );
  leafKickplate.position.set(leafOffset, 0.12, 0);

  const upperGlass = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(1.02, 1.1)), glassDoorMat);
  upperGlass.rotation.y = Math.PI;
  upperGlass.position.set(leafOffset, 1.53, -0.001);
  const lowerGlass = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(1.02, 0.72)), glassDoorMat);
  lowerGlass.rotation.y = Math.PI;
  lowerGlass.position.set(leafOffset, 0.58, -0.001);

  const frostBandMain = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(1.02, 0.14)),
    frostStripeMat
  );
  frostBandMain.rotation.y = Math.PI;
  frostBandMain.position.set(leafOffset, 1.42, -0.005);
  const frostBandThin = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(1.02, 0.035)),
    frostStripeMat
  );
  frostBandThin.rotation.y = Math.PI;
  frostBandThin.position.set(leafOffset, 1.54, -0.005);

  // Brushed stainless vertical pull bar handle on interior side
  const handleRelX = leafOffset + 0.42;
  const pullBar = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.013, 0.013, 0.52, 14)),
    chromeMat
  );
  pullBar.position.set(handleRelX, 1.12, -0.07);
  const standoffGeo = trackGeo(new THREE.CylinderGeometry(0.01, 0.01, 0.065, 10));
  const standoffTop = new THREE.Mesh(standoffGeo, chromeMat);
  standoffTop.rotation.x = Math.PI / 2;
  standoffTop.position.set(handleRelX, 1.32, -0.035);
  const standoffBot = new THREE.Mesh(standoffGeo, chromeMat);
  standoffBot.rotation.x = Math.PI / 2;
  standoffBot.position.set(handleRelX, 0.92, -0.035);

  const doorLeafHitbox = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(1.12, 2.1, 0.22)),
    sharedHitboxMat
  );
  doorLeafHitbox.position.set(leafOffset, 1.1, -0.04);
  registerInteractable(doorLeafHitbox, 'GLASS_DOOR');
  registerInteractable(pullBar, 'GLASS_DOOR');

  glassDoorPivot.add(
    leafLeftStile,
    leafRightStile,
    leafTopRail,
    leafMidRail,
    leafKickplate,
    upperGlass,
    lowerGlass,
    frostBandMain,
    frostBandThin,
    pullBar,
    standoffTop,
    standoffBot,
    doorLeafHitbox
  );
  doorGroup.add(glassDoorPivot);

  // Physical Door Lock Cylinder + Indicator LED on interior jamb
  const doorLockRingMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x22c55e,
      emissive: 0x22c55e,
      emissiveIntensity: 1.25,
    })
  );
  const doorLockPlate = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.065, 0.14, 0.024)),
    aluDarkMat
  );
  doorLockPlate.position.set(doorX + 0.62, 1.06, doorZ - 0.095);
  const doorLockRing = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.018, 0.018, 0.018, 16)),
    doorLockRingMat
  );
  doorLockRing.rotation.x = Math.PI / 2;
  doorLockRing.position.set(doorX + 0.62, 1.06, doorZ - 0.11);
  const doorLockHitbox = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.14, 0.24, 0.12)),
    sharedHitboxMat
  );
  doorLockHitbox.position.set(doorX + 0.62, 1.06, doorZ - 0.12);
  registerInteractable(doorLockHitbox, 'GLASS_DOOR_LOCK');
  doorGroup.add(doorLockPlate, doorLockRing, doorLockHitbox);

  group.add(doorGroup);

  // Rear wall electrical MCB panel beside rear switch
  const mcbGroup = new THREE.Group();
  mcbGroup.name = 'WallMcbPanel';
  const mcbX = -2.28;
  const mcbY = 1.48;
  const mcbZ = ROOM_DEPTH / 2 - 0.03;
  mcbGroup.position.set(mcbX, mcbY, mcbZ);
  mcbGroup.rotation.y = Math.PI;

  const mcbCabinetMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.42, metalness: 0.45 })
  );
  const mcbDoorMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.36, metalness: 0.42 })
  );
  const mcbRedLeverMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.32, metalness: 0.15 })
  );
  const mcbLabelTexture = createMcbLabelTexture();
  const mcbLabelMat = trackMat(
    new THREE.MeshStandardMaterial({
      ...(mcbLabelTexture ? { map: mcbLabelTexture } : { color: 0xf59e0b }),
      roughness: 0.35,
    })
  );
  const mcbOnLedMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x22c55e,
      emissive: 0x22c55e,
      emissiveIntensity: 1.4,
    })
  );
  const mcbOffLedMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x450a0a,
      emissive: 0xef4444,
      emissiveIntensity: 0.08,
    })
  );

  const mcbEnclosure = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.32, 0.42, 0.08)),
    mcbCabinetMat
  );
  mcbEnclosure.castShadow = true;
  const mcbFaceTrim = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.28, 0.25, 0.015)),
    mcbDoorMat
  );
  mcbFaceTrim.position.set(0, -0.02, 0.042);

  const mcbLabel = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.26, 0.065)), mcbLabelMat);
  mcbLabel.position.set(0, 0.155, 0.043);

  // Sub-circuit miniature breaker switches
  for (let i = 0; i < 3; i += 1) {
    const subToggle = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.026, 0.036, 0.025)),
      aluDarkMat
    );
    subToggle.position.set(-0.075 + i * 0.042, 0.045, 0.055);
    mcbGroup.add(subToggle);
  }

  // Main Red Breaker Handle Pivot
  const mcbLeverPivot = new THREE.Group();
  mcbLeverPivot.name = 'McbMainLeverPivot';
  mcbLeverPivot.position.set(0.06, -0.02, 0.05);
  const mcbLeverHandle = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.058, 0.032, 0.042)),
    mcbRedLeverMat
  );
  mcbLeverHandle.position.set(0, 0, 0.02);
  mcbLeverPivot.add(mcbLeverHandle);

  const mcbOnLed = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.01, 10, 10)), mcbOnLedMat);
  mcbOnLed.position.set(-0.075, -0.11, 0.052);
  const mcbOffLed = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.011, 10, 10)), mcbOffLedMat);
  mcbOffLed.position.set(-0.035, -0.11, 0.052);

  const mcbHitbox = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.4, 0.5, 0.18)),
    sharedHitboxMat
  );
  mcbHitbox.position.set(0, 0, 0.06);
  registerInteractable(mcbHitbox, 'MCB_MAIN_BREAKER');
  registerInteractable(mcbLeverHandle, 'MCB_MAIN_BREAKER');

  mcbGroup.add(mcbEnclosure, mcbFaceTrim, mcbLabel, mcbLeverPivot, mcbOnLed, mcbOffLed, mcbHitbox);
  group.add(mcbGroup);

  // Rear-right 42U server rack (tempered glass, patch cables, instanced LEDs)
  const serverRack = buildRealisticServerRack({
    rackX: 4.68,
    rackZ: 6.93,
    textures,
    sharedHitboxMat,
    registerInteractable,
  });
  group.add(serverRack.group);

  // Rear-right wooden storage cabinet with hinged doors and 4 lab items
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

  // Hollow wooden carcass (sides, back, bottom, top, and 2 interior shelves)
  const cabSideGeo = trackGeo(new THREE.BoxGeometry(0.045, 1.9, 0.56));
  const cabLeftWall = new THREE.Mesh(cabSideGeo, woodMainMat);
  cabLeftWall.position.set(cabX - 0.667, 1.04, cabZ);
  cabLeftWall.castShadow = true;
  const cabRightWall = new THREE.Mesh(cabSideGeo, woodMainMat);
  cabRightWall.position.set(cabX + 0.667, 1.04, cabZ);
  cabRightWall.castShadow = true;
  const cabBackWall = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.38, 1.9, 0.04)), woodDarkMat);
  cabBackWall.position.set(cabX, 1.04, cabZ + 0.26);
  const cabBottomFloor = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.34, 0.04, 0.52)), woodDarkMat);
  cabBottomFloor.position.set(cabX, 0.11, cabZ);
  const cabShelf1 = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.29, 0.032, 0.5)), woodMainMat);
  cabShelf1.position.set(cabX, 0.72, cabZ + 0.01);
  const cabShelf2 = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.29, 0.032, 0.5)), woodMainMat);
  cabShelf2.position.set(cabX, 1.32, cabZ + 0.01);
  cabinetGroup.add(cabLeftWall, cabRightWall, cabBackWall, cabBottomFloor, cabShelf1, cabShelf2);

  // Top overhanging wooden cornice lip
  const cabTop = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.42, 0.045, 0.6)), woodDarkMat);
  cabTop.position.set(cabX, 2.01, cabZ - 0.01);
  cabTop.castShadow = true;
  cabinetGroup.add(cabTop);

  // Hinged Double Wooden Doors (left & right pivots swinging outward toward -Z)
  const doorPanelGeo = trackGeo(new THREE.BoxGeometry(0.655, 1.84, 0.028));
  const cabHandleGeo = trackGeo(new THREE.BoxGeometry(0.022, 0.18, 0.032));
  const cabDoorHitboxGeo = trackGeo(new THREE.BoxGeometry(0.68, 1.88, 0.12));

  const cabLeftPivot = new THREE.Group();
  cabLeftPivot.name = 'CabinetLeftDoorPivot';
  cabLeftPivot.position.set(cabX - 0.667, 1.04, cabZ - 0.285);
  const leftDoor = new THREE.Mesh(doorPanelGeo, woodMainMat);
  leftDoor.position.set(0.328, 0, 0);
  const leftHandle = new THREE.Mesh(cabHandleGeo, chromeMat);
  leftHandle.position.set(0.585, 0.08, -0.028);
  const leftDoorHitbox = new THREE.Mesh(cabDoorHitboxGeo, sharedHitboxMat);
  leftDoorHitbox.position.set(0.33, 0, -0.03);
  registerInteractable(leftDoorHitbox, 'CABINET_DOOR');
  cabLeftPivot.add(leftDoor, leftHandle, leftDoorHitbox);

  const cabRightPivot = new THREE.Group();
  cabRightPivot.name = 'CabinetRightDoorPivot';
  cabRightPivot.position.set(cabX + 0.667, 1.04, cabZ - 0.285);
  const rightDoor = new THREE.Mesh(doorPanelGeo, woodMainMat);
  rightDoor.position.set(-0.328, 0, 0);
  const rightHandle = new THREE.Mesh(cabHandleGeo, chromeMat);
  rightHandle.position.set(-0.585, 0.08, -0.028);
  const rightDoorHitbox = new THREE.Mesh(cabDoorHitboxGeo, sharedHitboxMat);
  rightDoorHitbox.position.set(-0.33, 0, -0.03);
  registerInteractable(rightDoorHitbox, 'CABINET_DOOR');
  cabRightPivot.add(rightDoor, rightHandle, rightDoorHitbox);
  cabinetGroup.add(cabLeftPivot, cabRightPivot);

  // 4 Physical Pickable Lab Items Inside Wooden Cabinet Shelves (Middle & Upper shelves)
  const itemMeshMap = new Map<CabinetItemId, { group: THREE.Group; hitbox: THREE.Mesh }>();
  const addCabinetShelfItem = (
    id: CabinetItemId,
    part: InteractablePart,
    x: number,
    y: number,
    z: number,
    buildVisual: (target: THREE.Group) => void
  ) => {
    const itemGrp = new THREE.Group();
    itemGrp.name = `CabinetItem-${id}`;
    itemGrp.position.set(x, y, z);
    buildVisual(itemGrp);
    const hitbox = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.24, 0.24, 0.24)), sharedHitboxMat);
    registerInteractable(hitbox, part, false);
    itemGrp.add(hitbox);
    cabinetGroup.add(itemGrp);
    itemMeshMap.set(id, { group: itemGrp, hitbox });
  };

  // Item 1: Spare SanDisk USB Drive
  addCabinetShelfItem('SPARE_USB', 'CABINET_ITEM_USB', cabX - 0.36, 1.38, cabZ - 0.06, (g) => {
    const plug = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.055, 0.018, 0.045)),
      chromeMat
    );
    plug.position.set(0, 0, -0.05);
    const body = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.075, 0.028, 0.11)),
      trackMat(new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.4 }))
    );
    const accent = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.072, 0.024, 0.035)),
      trackMat(new THREE.MeshStandardMaterial({ color: 0xe11d48, roughness: 0.4 }))
    );
    accent.position.set(0, 0, 0.065);
    g.add(plug, body, accent);
  });

  // Item 2: Dry-Erase Whiteboard Marker
  addCabinetShelfItem('MARKER', 'CABINET_ITEM_MARKER', cabX + 0.32, 1.39, cabZ - 0.05, (g) => {
    const barrel = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.02, 0.02, 0.19, 12)),
      trackMat(new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.35 }))
    );
    barrel.rotation.z = Math.PI / 2;
    const cap = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.022, 0.022, 0.055, 12)),
      trackMat(new THREE.MeshStandardMaterial({ color: 0x0046a8, roughness: 0.3 }))
    );
    cap.rotation.z = Math.PI / 2;
    cap.position.set(0.11, 0, 0);
    g.add(barrel, cap);
  });

  // Item 3: Phillips Precision Screwdriver
  addCabinetShelfItem(
    'SCREWDRIVER',
    'CABINET_ITEM_SCREWDRIVER',
    cabX - 0.34,
    0.78,
    cabZ - 0.05,
    (g) => {
      const handle = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.025, 0.024, 0.13, 12)),
        trackMat(new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.42 }))
      );
      handle.rotation.z = Math.PI / 2;
      handle.position.set(0.05, 0, 0);
      const shaft = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.008, 0.008, 0.14, 10)),
        chromeMat
      );
      shaft.rotation.z = Math.PI / 2;
      shaft.position.set(-0.08, 0, 0);
      g.add(handle, shaft);
    }
  );

  // Item 4: Coiled Cat6 LAN Cable
  addCabinetShelfItem('LAN_CABLE', 'CABINET_ITEM_CABLE', cabX + 0.32, 0.79, cabZ - 0.05, (g) => {
    const coil = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.075, 0.015, 10, 22)),
      trackMat(new THREE.MeshStandardMaterial({ color: 0x2563eb, roughness: 0.45 }))
    );
    coil.rotation.x = Math.PI / 2;
    g.add(coil);
  });

  group.add(cabinetGroup);

  // Front-right lecturer desk and chair (facing students +Z)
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
  const lChairHitbox = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.62, 1.1, 0.62)),
    sharedHitboxMat
  );
  lChairHitbox.position.set(lChairX, 0.62, lChairZ);
  registerInteractable(lChairHitbox, 'LECTURER_CHAIR');
  lecturerGroup.add(lChairBase, lChairPole, lChairSeat, lChairBack, leftArm, rightArm, lChairHitbox);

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
  const lapHitbox = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.42, 0.28, 0.32)),
    sharedHitboxMat
  );
  lapHitbox.position.set(lDeskX - 0.12, 0.87, lDeskZ - 0.01);
  registerInteractable(lapHitbox, 'LECTURER_LAPTOP');
  lecturerGroup.add(lapBase, lapLidPivot, lapHitbox);

  // Attendance Folder + Lab Module Stack & Whiteboard Marker Cup
  const folder = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.24, 0.024, 0.31)), coverBookMat);
  folder.position.set(lDeskX + 0.42, 0.772, lDeskZ + 0.02);
  const moduleBook = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.22, 0.018, 0.29)), paperBookMat);
  moduleBook.position.set(lDeskX + 0.42, 0.793, lDeskZ + 0.02);
  moduleBook.rotation.y = 0.06;
  const bookHitbox = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.32, 0.14, 0.38)),
    sharedHitboxMat
  );
  bookHitbox.position.set(lDeskX + 0.42, 0.82, lDeskZ + 0.02);
  registerInteractable(bookHitbox, 'ATTENDANCE_BOOK');
  lecturerGroup.add(bookHitbox);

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

  // East wall split AC units and wall-mounted AC remote cradle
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
  const acDisplay = createAcDisplayTexture();
  const acDisplayScreenMat = trackMat(
    new THREE.MeshBasicMaterial({
      ...(acDisplay.texture ? { map: acDisplay.texture } : {}),
      transparent: true,
      depthWrite: false,
      opacity: acDisplay.texture ? 1 : 0,
    })
  );
  const acConduitMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.5, metalness: 0.05 })
  );
  const acMistTexture = createAcMistTexture();
  const acMistMat = trackMat(
    new THREE.MeshBasicMaterial({
      ...(acMistTexture ? { map: acMistTexture } : { color: 0xe0f2fe }),
      transparent: true,
      opacity: 0.22,
      depthWrite: false,
      side: THREE.DoubleSide,
    })
  );

  const acChassisGeo = trackGeo(new THREE.BoxGeometry(0.23, 0.31, 1.08));
  const acIntakeGeo = trackGeo(new THREE.BoxGeometry(0.14, 0.014, 0.96));
  const acSeamGeo = trackGeo(new THREE.BoxGeometry(0.01, 0.012, 1.04));
  const acOutletGeo = trackGeo(new THREE.BoxGeometry(0.05, 0.055, 0.96));
  const acLouverGeo = trackGeo(new THREE.BoxGeometry(0.045, 0.01, 0.94));
  const acDisplayGeo = trackGeo(new THREE.PlaneGeometry(0.14, 0.07));
  const acConduitGeo = trackGeo(new THREE.BoxGeometry(0.055, 0.56, 0.07));
  const acHitboxGeo = trackGeo(new THREE.BoxGeometry(0.45, 0.5, 1.25));
  const acMistPlaneGeo = trackGeo(new THREE.PlaneGeometry(0.86, 0.52));

  const acLouverPivots: THREE.Group[] = [];
  const acMistStrips: Array<{ mesh: THREE.Mesh; baseX: number; baseY: number; phase: number }> = [];

  for (const [unitIdx, acZ] of ([-2.9, 2.3] as const).entries()) {
    const unit = new THREE.Group();
    const acWallX = ROOM_WIDTH / 2;
    const acY = 2.66;

    const chassis = new THREE.Mesh(acChassisGeo, acBodyMat);
    chassis.position.set(acWallX - 0.115, acY, acZ);
    chassis.castShadow = true;
    chassis.receiveShadow = true;
    unit.add(chassis);

    const intake = new THREE.Mesh(acIntakeGeo, acVentDarkMat);
    intake.position.set(acWallX - 0.11, acY + 0.152, acZ);
    unit.add(intake);

    const seam = new THREE.Mesh(acSeamGeo, acTrimMat);
    seam.position.set(acWallX - 0.232, acY + 0.03, acZ);
    unit.add(seam);

    const outlet = new THREE.Mesh(acOutletGeo, acVentDarkMat);
    outlet.position.set(acWallX - 0.21, acY - 0.125, acZ);
    unit.add(outlet);

    const louverPivot = new THREE.Group();
    louverPivot.name = `AcLouverPivot-${unitIdx}`;
    louverPivot.position.set(acWallX - 0.234, acY - 0.132, acZ);
    const louver = new THREE.Mesh(acLouverGeo, acTrimMat);
    louver.position.set(-0.016, 0, 0);
    louverPivot.rotation.z = 0.48;
    louverPivot.add(louver);
    unit.add(louverPivot);
    acLouverPivots.push(louverPivot);

    // Pure white floating digital temperature digits facing -X (no blue box, no green block)
    const displayPanel = new THREE.Mesh(acDisplayGeo, acDisplayScreenMat);
    displayPanel.rotation.y = -Math.PI / 2;
    displayPanel.position.set(acWallX - 0.232, acY - 0.028, acZ + 0.34);
    unit.add(displayPanel);

    const conduit = new THREE.Mesh(acConduitGeo, acConduitMat);
    conduit.position.set(acWallX - 0.028, acY + 0.28, acZ - 0.42);
    unit.add(conduit);

    const acHitbox = new THREE.Mesh(acHitboxGeo, sharedHitboxMat);
    acHitbox.position.set(acWallX - 0.15, acY, acZ);
    registerInteractable(acHitbox, 'AC_UNIT');
    unit.add(acHitbox);

    // Soft translucent cool airflow ribbons drifting from discharge mouth
    for (let m = 0; m < 2; m += 1) {
      const mist = new THREE.Mesh(acMistPlaneGeo, acMistMat);
      const baseX = acWallX - 0.42 - m * 0.22;
      const baseY = acY - 0.28 - m * 0.16;
      mist.position.set(baseX, baseY, acZ);
      mist.rotation.y = Math.PI / 2;
      mist.rotation.x = 0.45;
      mist.raycast = () => {};
      unit.add(mist);
      acMistStrips.push({ mesh: mist, baseX, baseY, phase: unitIdx * 1.4 + m * 0.5 });
    }

    acGroup.add(unit);
  }

  // Wall-mounted AC Remote Cradle Holder + Pickable 3D AC Remote on Front-Right North Wall
  const acDock = new THREE.Group();
  acDock.name = 'AcWallControlPanel';
  const acDockX = 2.08;
  const acDockY = 1.38;
  const acDockZ = -ROOM_DEPTH / 2 + 0.018;

  const cradleBack = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.078, 0.145, 0.012)),
    acBodyMat
  );
  cradleBack.position.set(acDockX, acDockY, acDockZ);
  const cradlePocket = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.078, 0.048, 0.038)),
    acTrimMat
  );
  cradlePocket.position.set(acDockX, acDockY - 0.052, acDockZ + 0.014);

  const wallAcRemote = createAcRemoteModel(true);
  wallAcRemote.group.position.set(acDockX, acDockY + 0.008, acDockZ + 0.018);
  wallAcRemote.group.rotation.x = -0.06;

  const acDockHitbox = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.22, 0.28, 0.1)),
    sharedHitboxMat
  );
  acDockHitbox.position.set(acDockX, acDockY, acDockZ + 0.03);
  registerInteractable(acDockHitbox, 'AC_REMOTE_HOLDER');
  acDock.add(cradleBack, cradlePocket, wallAcRemote.group, acDockHitbox);
  acGroup.add(acDock);

  group.add(acGroup);

  // Instanced Round Ceiling LED Panels (4 Corner Side Lamps on plain white gypsum)
  const ceilingLampsGroup = new THREE.Group();
  ceilingLampsGroup.name = 'CeilingLamps';
  const fixtureHousingGeo = trackGeo(new THREE.CylinderGeometry(0.3, 0.31, 0.036, 32));
  const fixtureHousingMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xeef2f6, roughness: 0.35, metalness: 0.18 })
  );
  const fixtureDiffuserGeo = trackGeo(new THREE.CircleGeometry(0.255, 32));
  const fixtureDiffuserMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: 0xfffef8,
      emissiveIntensity: 1.45,
      roughness: 0.18,
    })
  );
  const fixtureHaloGeo = trackGeo(new THREE.RingGeometry(0.31, 0.56, 32));
  const fixtureHaloMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.14,
    })
  );

  const housings = new THREE.InstancedMesh(
    fixtureHousingGeo,
    fixtureHousingMat,
    CEILING_LAMP_POSITIONS.length
  );
  housings.name = 'CeilingLampHousings';
  const diffusers = new THREE.InstancedMesh(
    fixtureDiffuserGeo,
    fixtureDiffuserMat,
    CEILING_LAMP_POSITIONS.length
  );
  diffusers.name = 'CeilingLampDiffusers';
  const halos = new THREE.InstancedMesh(
    fixtureHaloGeo,
    fixtureHaloMat,
    CEILING_LAMP_POSITIONS.length
  );
  halos.name = 'CeilingLampHalos';
  const dummy = new THREE.Object3D();

  CEILING_LAMP_POSITIONS.forEach(([lx, lz], idx) => {
    dummy.position.set(lx, ROOM_HEIGHT - 0.018, lz);
    dummy.rotation.set(0, 0, 0);
    dummy.updateMatrix();
    housings.setMatrixAt(idx, dummy.matrix);

    dummy.position.set(lx, ROOM_HEIGHT - 0.037, lz);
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
  ceilingLampsGroup.add(housings, diffusers, halos);
  group.add(ceilingLampsGroup);

  // 3D wall light switches (front wall and rear glass entrance)
  const switchLabelTexture = createLightSwitchLabelTexture();
  const switchPlateMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.32, metalness: 0.05 })
  );
  const switchBevelMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.42, metalness: 0.18 })
  );
  const switchWellMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xdbe2ea, roughness: 0.48, metalness: 0.08 })
  );
  const switchRockerMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.25, metalness: 0.06 })
  );
  const switchGripMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.35, metalness: 0.1 })
  );
  const switchBadgeMat = trackMat(
    new THREE.MeshStandardMaterial({
      ...(switchLabelTexture ? { map: switchLabelTexture } : { color: 0x0046a8 }),
      roughness: 0.35,
    })
  );
  const lightSwitchLedMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x22c55e,
      emissive: 0x22c55e,
      emissiveIntensity: 1.25,
    })
  );
  const switchHitboxMat = trackMat(
    new THREE.MeshBasicMaterial({
      transparent: true,
      opacity: 0,
      depthWrite: false,
    })
  );

  const switchBevelGeo = trackGeo(new THREE.BoxGeometry(0.143, 0.198, 0.01));
  const switchPlateGeo = trackGeo(new THREE.BoxGeometry(0.135, 0.19, 0.018));
  const switchBadgeGeo = trackGeo(new THREE.PlaneGeometry(0.11, 0.032));
  const switchWellGeo = trackGeo(new THREE.BoxGeometry(0.078, 0.095, 0.008));
  const switchRockerGeo = trackGeo(new THREE.BoxGeometry(0.064, 0.082, 0.016));
  const switchGripGeo = trackGeo(new THREE.BoxGeometry(0.044, 0.005, 0.004));
  const switchLedGeo = trackGeo(new THREE.BoxGeometry(0.042, 0.01, 0.006));
  const switchHitboxGeo = trackGeo(new THREE.BoxGeometry(0.24, 0.28, 0.08));

  const lightSwitchInteractables: THREE.Object3D[] = [];
  const lightSwitchRockerPivots: THREE.Group[] = [];

  const createWallLightSwitch = (
    name: string,
    x: number,
    y: number,
    z: number,
    rotY: number
  ) => {
    const swGroup = new THREE.Group();
    swGroup.name = name;
    swGroup.position.set(x, y, z);
    swGroup.rotation.y = rotY;

    const bevel = new THREE.Mesh(switchBevelGeo, switchBevelMat);
    bevel.position.set(0, 0, 0.004);

    const plate = new THREE.Mesh(switchPlateGeo, switchPlateMat);
    plate.position.set(0, 0, 0.009);
    plate.castShadow = true;
    plate.receiveShadow = true;
    plate.userData = { part: 'LIGHT_SWITCH', active: true };

    const badge = new THREE.Mesh(switchBadgeGeo, switchBadgeMat);
    badge.position.set(0, 0.068, 0.019);

    const well = new THREE.Mesh(switchWellGeo, switchWellMat);
    well.position.set(0, -0.005, 0.016);

    const rockerPivot = new THREE.Group();
    rockerPivot.name = 'LightSwitchRockerPivot';
    rockerPivot.position.set(0, -0.005, 0.02);

    const rocker = new THREE.Mesh(switchRockerGeo, switchRockerMat);
    rocker.castShadow = true;
    rocker.userData = { part: 'LIGHT_SWITCH', active: true };

    const grip = new THREE.Mesh(switchGripGeo, switchGripMat);
    grip.position.set(0, -0.028, 0.009);
    rockerPivot.add(rocker, grip);

    const led = new THREE.Mesh(switchLedGeo, lightSwitchLedMat);
    led.position.set(0, -0.068, 0.019);

    const hitbox = new THREE.Mesh(switchHitboxGeo, switchHitboxMat);
    hitbox.position.set(0, 0, 0.03);
    hitbox.userData = { part: 'LIGHT_SWITCH', active: true };

    swGroup.add(bevel, plate, badge, well, rockerPivot, led, hitbox);
    group.add(swGroup);

    lightSwitchInteractables.push(hitbox, plate, rocker);
    lightSwitchRockerPivots.push(rockerPivot);
  };

  createWallLightSwitch('FrontWallLightSwitch', -2.36, 1.38, -ROOM_DEPTH / 2 + 0.012, 0);
  createWallLightSwitch('RearDoorLightSwitch', -2.82, 1.32, ROOM_DEPTH / 2 - 0.012, Math.PI);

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
      color: 0x2563eb,
      emissive: 0x1d4ed8,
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

  const projSpot = new THREE.SpotLight(0x1e56f0, 3.6, 7.5, 0.44, 0.45, 1.3);
  projSpot.position.copy(lensWorldPos);
  projSpot.target = projTarget;
  projectorGroup.add(projSpot);

  // Volumetric RGB-synced projection cone (never intercepts whiteboard drawing raycasts)
  const beamLen = lensWorldPos.distanceTo(wbCenter);
  const beamGeo = trackGeo(new THREE.CylinderGeometry(1.05, 0.05, beamLen, 4, 8, true));
  beamGeo.rotateY(Math.PI / 4);

  const beamUniforms = {
    uColorLeft: { value: new THREE.Color(0x0f47ff) },
    uColorCenter: { value: new THREE.Color(0x0f47ff) },
    uColorRight: { value: new THREE.Color(0x0f47ff) },
    uOpacity: { value: 0.105 },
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
      projSpot.color.setHex(0x1e56f0);
      projLensGlassMat.color.setHex(0x1e293b);
      projLensGlassMat.emissive.setHex(0x0f172a);
      beamUniforms.uOpacity.value = 0;
      return;
    }

    projSpot.color.copy(state.dominantColor);
    projSpot.intensity =
      (state.hasVideo ? 4.2 : 3.6) * state.brightness * state.pulseIntensity;

    projLensGlassMat.color.copy(state.dominantColor);
    projLensGlassMat.emissive.copy(state.dominantColor);
    projLensGlassMat.emissiveIntensity = state.hasVideo ? 2.6 * state.pulseIntensity : 2.2;

    beamUniforms.uColorLeft.value.copy(state.leftColor);
    beamUniforms.uColorCenter.value.copy(state.centerColor);
    beamUniforms.uColorRight.value.copy(state.rightColor);
    beamUniforms.uHasVideo.value = state.hasVideo ? 1.0 : 0.0;
    beamUniforms.uTime.value = state.timeSec;
    beamUniforms.uOpacity.value = state.hasVideo
      ? Math.min(0.22, 0.14 * state.brightness * state.pulseIntensity)
      : 0.105 * state.brightness;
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

  // Lighting (4 corner ceiling lamps + balanced hemisphere & key light, controlled by wall switches)
  const hemi = new THREE.HemisphereLight(0xf8fafc, 0x64748b, 0.95);
  group.add(hemi);

  const keyLight = new THREE.DirectionalLight(0xfffbeb, 1.22);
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

  const cornerLights = CEILING_LAMP_POSITIONS.map(([lx, lz], idx) => {
    const pt = new THREE.PointLight(0xf8fafc, 1.15, 14.5, 1.15);
    pt.name = `CeilingLampLight-${idx}`;
    pt.position.set(lx, ROOM_HEIGHT - 0.22, lz);
    group.add(pt);
    return pt;
  });

  const corridorSpillLight = new THREE.PointLight(0xbfe3f7, 0, 7.5, 1.4);
  corridorSpillLight.name = 'CorridorSpillLight';
  corridorSpillLight.position.set(doorX, 2.0, doorZ - 0.55);
  group.add(corridorSpillLight);

  const setCeilingLightsOn = (on: boolean) => {
    for (const pt of cornerLights) {
      pt.intensity = on ? 1.15 : 0;
    }
    keyLight.color.setHex(on ? 0xfffbeb : 0x93a8c4);
    keyLight.intensity = on ? 1.22 : 0.16;
    hemi.color.setHex(on ? 0xf8fafc : 0x7c93b5);
    hemi.groundColor.setHex(on ? 0x64748b : 0x334155);
    hemi.intensity = on ? 0.95 : 0.42;
    corridorSpillLight.intensity = on ? 0 : 0.55;

    fixtureDiffuserMat.color.setHex(on ? 0xffffff : 0x94a3b8);
    fixtureDiffuserMat.emissive.setHex(on ? 0xfffef8 : 0x000000);
    fixtureDiffuserMat.emissiveIntensity = on ? 1.45 : 0;
    halos.visible = on;
    fixtureHaloMat.opacity = on ? 0.14 : 0;

    for (const pivot of lightSwitchRockerPivots) {
      pivot.rotation.x = on ? -0.22 : 0.22;
    }
    const ledHex = on ? 0x22c55e : 0xf59e0b;
    lightSwitchLedMat.color.setHex(ledHex);
    lightSwitchLedMat.emissive.setHex(ledHex);
    lightSwitchLedMat.emissiveIntensity = on ? 1.25 : 1.8;
  };
  setCeilingLightsOn(true);

  let lastAcKey = '';
  const updateRoomState = (state: RoomAnimationState, dtSec: number, nowMs: number) => {
    const lerpAlpha = Math.min(1, Math.max(0.05, dtSec * 8.5));

    // 1. MCB Blackout + Ceiling Lights
    const effectiveLights = state.mainPowerOn && state.ceilingLightsOn;
    setCeilingLightsOn(effectiveLights);
    if (!state.mainPowerOn) {
      keyLight.intensity = 0.08;
      hemi.intensity = 0.28;
      corridorSpillLight.intensity = 0.72;
      laptopScreenMat.emissiveIntensity = 0;
    } else {
      laptopScreenMat.emissiveIntensity = 0.45;
    }

    mcbLeverPivot.rotation.x = THREE.MathUtils.lerp(
      mcbLeverPivot.rotation.x,
      state.mainPowerOn ? -0.42 : 0.42,
      lerpAlpha
    );
    mcbOnLedMat.emissiveIntensity = state.mainPowerOn ? 1.4 : 0.05;
    mcbOffLedMat.emissiveIntensity = state.mainPowerOn ? 0.05 : 2.3;

    // 2. AC Units + White Digits + Wall Remote Cradle
    const effectiveAcOn = state.mainPowerOn && state.acPoweredOn;
    const acKey = `${effectiveAcOn ? 1 : 0}|${Math.round(state.acTemperature)}`;
    if (acKey !== lastAcKey) {
      lastAcKey = acKey;
      acDisplay.redraw(effectiveAcOn, state.acTemperature);
    }
    acDisplayScreenMat.opacity = effectiveAcOn && acDisplay.texture ? 1 : 0;

    wallAcRemote.group.visible = !state.heldAcRemote;
    wallAcRemote.updateScreen(
      state.acPoweredOn,
      state.acTemperature,
      state.acSwingOn,
      state.mainPowerOn
    );

    const timeSec = nowMs * 0.001;
    const targetLouverAngle = effectiveAcOn
      ? state.acSwingOn
        ? 0.44 + Math.sin(timeSec * 1.45) * 0.28
        : 0.48
      : 0.04;
    for (const lp of acLouverPivots) {
      lp.rotation.z = THREE.MathUtils.lerp(lp.rotation.z, targetLouverAngle, lerpAlpha);
    }

    const tempColdness = THREE.MathUtils.clamp((29 - state.acTemperature) / 13, 0.25, 1);
    for (const strip of acMistStrips) {
      strip.mesh.visible = effectiveAcOn;
      if (effectiveAcOn) {
        const cycle = (timeSec * 0.55 + strip.phase) % 1;
        strip.mesh.position.x = strip.baseX - cycle * 0.55;
        strip.mesh.position.y = strip.baseY - cycle * 0.45;
      }
    }
    acMistMat.opacity = effectiveAcOn ? 0.1 + 0.16 * tempColdness : 0;

    // 3. Glass Door Leaf, Lock & Dimensional Betuah Portal Animation
    glassDoorPivot.rotation.y = THREE.MathUtils.lerp(
      glassDoorPivot.rotation.y,
      state.glassDoorOpen ? -1.42 : 0,
      lerpAlpha
    );
    const lockHex = state.glassDoorLocked ? 0xef4444 : 0x22c55e;
    doorLockRingMat.color.setHex(lockHex);
    doorLockRingMat.emissive.setHex(lockHex);

    const portalOpenRatio = Math.min(1, Math.abs(glassDoorPivot.rotation.y) / 0.85);
    const showPortal = portalOpenRatio > 0.03;
    betuahPortalGroup.visible = showPortal;
    if (showPortal) {
      const pulse = 0.88 + 0.12 * Math.sin(timeSec * 3.8);
      portalBackdropMat.opacity = portalOpenRatio * 0.96;
      portalSwirlCyanMat.opacity = portalOpenRatio * 0.78 * pulse;
      portalSwirlGoldMat.opacity = portalOpenRatio * 0.68 * pulse;
      portalRimMat.opacity = portalOpenRatio * 0.82 * pulse;
      portalMoteMat.opacity = portalOpenRatio * 0.9;
      portalSwirlCyan.rotation.z = timeSec * 1.15;
      portalSwirlGold.rotation.z = -timeSec * 0.82;
      exteriorHallLight.intensity = portalOpenRatio * (2.15 + 0.35 * Math.sin(timeSec * 4.2));
      for (let i = 0; i < portalMotes.length; i++) {
        const m = portalMotes[i];
        const cycle = (timeSec * m.speed + m.phase) % 2;
        m.mesh.position.y = -0.98 + cycle;
        m.mesh.position.x = m.baseX + Math.sin(timeSec * 2.2 + m.phase) * m.radius;
      }
    } else {
      exteriorHallLight.intensity = 0;
    }

    // 4. Realistic 42U Server Rack (Tempered Glass Door, Patch Cables, Router & Live LEDs)
    serverRack.update(state, dtSec, nowMs);

    // 5. Wooden Storage Cabinet Doors & Physical Shelf Props
    cabLeftPivot.rotation.y = THREE.MathUtils.lerp(
      cabLeftPivot.rotation.y,
      state.cabinetDoorOpen ? 1.72 : 0,
      lerpAlpha
    );
    cabRightPivot.rotation.y = THREE.MathUtils.lerp(
      cabRightPivot.rotation.y,
      state.cabinetDoorOpen ? -1.72 : 0,
      lerpAlpha
    );
    for (const [id, entry] of itemMeshMap.entries()) {
      const available = !state.cabinetItemsTaken[id];
      entry.group.visible = available;
      entry.hitbox.userData.active = state.cabinetDoorOpen && available;
    }
  };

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
    lightSwitchInteractables,
    roomInteractables,
    setProjectorPowered,
    setCeilingLightsOn,
    updateRoomState,
    updateProjectorBeam,
    applyQuality,
    updateRealtimeClock,
    dispose: () => {
      scene.remove(group);
      whiteboard.dispose();
      wallAcRemote.dispose();
      serverRack.dispose();
      clockDialTexture?.dispose();
      switchLabelTexture?.dispose();
      acDisplay.texture?.dispose();
      acMistTexture?.dispose();
      mcbLabelTexture?.dispose();
      corridorSignTexture?.dispose();
      portalTextures.forEach((t) => t.dispose());
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
    },
  };
}
