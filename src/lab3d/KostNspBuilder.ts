import * as THREE from 'three';
import {
  KOST_NSP_PLAN as P,
  KOST_NSP_SPAWN_DOOR as DOOR,
  KOST_NSP_SPAWN_ROOM as ROOM,
  KOST_NSP_Z as Z,
  kostNspRoomSx,
} from './kostNspLayout';

export interface KostNspHandle {
  /** Built in street space (sx = world x - DIPATI_UKUR_SHIFT_X, world z), absolute y. */
  group: THREE.Group;
  dispose: () => void;
}

type Draw2D = (ctx: CanvasRenderingContext2D, w: number, h: number) => void;

function makeCanvas(w: number, h: number): { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D } | null {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  return { canvas, ctx };
}

/**
 * Kost Premium NSP: two-storey, twenty-room boarding house behind the gang beside Harald Barbershop.
 *
 * Ground floor: entrance at the end of the gang, a straight tiled corridor, ten numbered room doors, and the
 * player's furnished room 03 with its door open. The second floor (rooms 11-20) is the outer shell only: its stair
 * at the West end of the corridor is closed off by a folding gate.
 * See kostNspLayout.ts for the plan; every wall here has a matching collider there.
 */
export function buildKostNsp(options: { groundY: number }): KostNspHandle {
  const Y0 = options.groundY;
  const group = new THREE.Group();
  group.name = 'KostPremiumNsp';

  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];
  const textures: THREE.Texture[] = [];
  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };
  const flat = (hex: number, roughness = 0.84, metalness = 0): THREE.MeshStandardMaterial => {
    const m = new THREE.MeshStandardMaterial({ color: hex, roughness, metalness });
    materials.push(m);
    return m;
  };

  const wallMat = flat(0xf1ece0, 0.88);
  const wallBaseMat = flat(0x6f7478, 0.9);
  const corridorWallMat = flat(0xf5f1e8, 0.86);
  const roomWallMat = flat(0xf3efe2, 0.86);
  const ceilingMat = flat(0xfafaf6, 0.9);
  const floorTileMat = flat(0xd9d3c4, 0.5);
  const roomFloorMat = flat(0xcfc6b2, 0.55);
  const skirtingMat = flat(0x4a4f55, 0.7);
  const doorWoodMat = flat(0x8a5a34, 0.72);
  const doorFrameMat = flat(0x3b2a1c, 0.75);
  const steelMat = flat(0x1c1e22, 0.55, 0.5);
  const alumMat = flat(0xc5cbd0, 0.36, 0.55);
  const whiteMat = flat(0xf4f4f1, 0.5, 0.05);
  const darkGlassMat = flat(0x1a2430, 0.18, 0.45);
  const curtainAMat = flat(0xb7c6d8, 0.9);
  const curtainBMat = flat(0xd8c9a6, 0.9);
  const roofMat = flat(0x8f9399, 0.9);
  const tankMat = flat(0xe9781f, 0.55);
  const bedWoodMat = flat(0x9a6b3f, 0.7);
  const mattressMat = flat(0xf0eee8, 0.9);
  const blanketMat = flat(0x2f5f9e, 0.92);
  const pillowMat = flat(0xe6e9ef, 0.92);
  const deskMat = flat(0xc9a678, 0.7);
  const laptopMat = flat(0x2b2f36, 0.4, 0.4);
  const rugMat = flat(0x8c2f39, 0.95);
  const bagMat = flat(0x1f3a2b, 0.85);
  const redMat = flat(0xc62828, 0.5);
  const mirrorMat = flat(0xb9c7cf, 0.08, 0.9);
  const lampMat = new THREE.MeshStandardMaterial({
    color: 0xfff6dc,
    emissive: 0xfff1c4,
    emissiveIntensity: 0.9,
    roughness: 0.5,
  });
  materials.push(lampMat);
  const screenMat = new THREE.MeshStandardMaterial({
    color: 0x9fc3ff,
    emissive: 0x4f7fd0,
    emissiveIntensity: 0.6,
    roughness: 0.3,
  });
  materials.push(screenMat);
  const windowGlassMat = new THREE.MeshStandardMaterial({
    color: 0x9fc0d8,
    roughness: 0.1,
    metalness: 0.2,
    transparent: true,
    opacity: 0.28,
  });
  materials.push(windowGlassMat);

  const span = (
    parent: THREE.Object3D,
    x0: number,
    x1: number,
    y0: number,
    y1: number,
    z0: number,
    z1: number,
    mat: THREE.Material
  ): THREE.Mesh => {
    const mesh = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(Math.abs(x1 - x0), Math.abs(y1 - y0), Math.abs(z1 - z0))),
      mat
    );
    mesh.position.set((x0 + x1) / 2, Y0 + (y0 + y1) / 2, (z0 + z1) / 2);
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  };

  // ---------------------------------------------------------------------------------------------
  // One small sign sheet: door numbers 01-10, entrance sign, house rules board, second-floor sign
  // ---------------------------------------------------------------------------------------------
  const SHEET_W = 1024;
  const SHEET_H = 512;
  const sheet = makeCanvas(SHEET_W, SHEET_H);
  const signMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.6 });
  materials.push(signMat);
  const drawAt = (x: number, y: number, w: number, h: number, draw: Draw2D) => {
    if (!sheet) return;
    const { ctx } = sheet;
    ctx.save();
    ctx.translate(x, y);
    ctx.beginPath();
    ctx.rect(0, 0, w, h);
    ctx.clip();
    draw(ctx, w, h);
    ctx.restore();
  };
  const signPlane = (
    parent: THREE.Object3D,
    rect: readonly [number, number, number, number],
    w: number,
    h: number,
    x: number,
    y: number,
    z: number,
    rotY: number
  ) => {
    const geo = trackGeo(new THREE.PlaneGeometry(w, h));
    const uv = geo.getAttribute('uv') as THREE.BufferAttribute;
    const [rx, ry, rw, rh] = rect;
    for (let i = 0; i < uv.count; i += 1) {
      uv.setXY(i, (rx + uv.getX(i) * rw) / SHEET_W, 1 - (ry + (1 - uv.getY(i)) * rh) / SHEET_H);
    }
    const mesh = new THREE.Mesh(geo, signMat);
    mesh.position.set(x, Y0 + y, z);
    mesh.rotation.y = rotY;
    parent.add(mesh);
  };
  const SANS = 'Arial, Helvetica, sans-serif';
  if (sheet) {
    sheet.ctx.fillStyle = '#888888';
    sheet.ctx.fillRect(0, 0, SHEET_W, SHEET_H);
  }
  const numberRect = (n: number): readonly [number, number, number, number] => [((n - 1) % 10) * 100 + 4, 4, 92, 56];
  for (let n = 1; n <= 10; n += 1) {
    const [x, y, w, h] = numberRect(n);
    drawAt(x, y, w, h, (ctx, cw, ch) => {
      ctx.fillStyle = '#f4f1e6';
      ctx.fillRect(0, 0, cw, ch);
      ctx.strokeStyle = '#2b2f36';
      ctx.lineWidth = 4;
      ctx.strokeRect(2, 2, cw - 4, ch - 4);
      ctx.fillStyle = '#1f2937';
      ctx.font = `900 40px ${SANS}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(n).padStart(2, '0'), cw / 2, ch / 2 + 2);
    });
  }
  const ENTRANCE_SIGN: readonly [number, number, number, number] = [4, 70, 560, 200];
  drawAt(...ENTRANCE_SIGN, (ctx, w, h) => {
    ctx.fillStyle = '#fbfaf5';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#b91c1c';
    ctx.lineWidth = 8;
    ctx.strokeRect(4, 4, w - 8, h - 8);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#1f2937';
    ctx.font = `900 44px ${SANS}`;
    ctx.fillText('KOST PREMIUM', w / 2, 52);
    ctx.fillStyle = '#c62828';
    ctx.font = `900 96px ${SANS}`;
    ctx.fillText('NSP', w / 2, 128);
    ctx.fillStyle = '#374151';
    ctx.font = `700 22px ${SANS}`;
    ctx.fillText('20 KAMAR  •  LANTAI 1 & 2', w / 2, 180);
  });
  const RULES_BOARD: readonly [number, number, number, number] = [572, 70, 300, 400];
  drawAt(...RULES_BOARD, (ctx, w, h) => {
    ctx.fillStyle = '#fdfcf6';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#1f4e8c';
    ctx.fillRect(0, 0, w, 58);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ffffff';
    ctx.font = `900 28px ${SANS}`;
    ctx.fillText('TATA TERTIB KOST', w / 2, 30);
    ctx.textAlign = 'left';
    ctx.fillStyle = '#1f2937';
    ctx.font = `700 19px ${SANS}`;
    const rules = [
      '1. Tamu lapor penjaga',
      '2. Jam malam 22.00',
      '3. Jaga kebersihan',
      '4. Matikan lampu & AC',
      '5. Kunci pintu kamar',
      '6. Sandal di rak sepatu',
      '7. Dilarang berisik',
    ];
    rules.forEach((line, i) => ctx.fillText(line, 20, 96 + i * 42));
  });
  const FLOOR2_SIGN: readonly [number, number, number, number] = [4, 280, 420, 110];
  drawAt(...FLOOR2_SIGN, (ctx, w, h) => {
    ctx.fillStyle = '#1f4e8c';
    ctx.fillRect(0, 0, w, h);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ffffff';
    ctx.font = `900 42px ${SANS}`;
    ctx.fillText('LANTAI 2', w / 2, 36);
    ctx.font = `700 26px ${SANS}`;
    ctx.fillText('KAMAR 11 - 20', w / 2, 80);
  });
  if (sheet) {
    const tex = new THREE.CanvasTexture(sheet.canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    tex.needsUpdate = true;
    textures.push(tex);
    signMat.map = tex;
    signMat.needsUpdate = true;
  }

  const T = P.wallT;
  const H1 = P.ceilingH;
  const TOP = P.storeys * P.storeyH;
  const FLOOR = 0.02;

  // =============================================================================================
  // FLOOR SLAB, UPPER FLOOR SLAB, ROOF
  // =============================================================================================
  span(group, P.westSx, P.eastSx, -0.2, FLOOR, Z.northWall, Z.southWall, floorTileMat);
  span(group, P.westSx, P.eastSx, H1, P.storeyH, Z.northWall, Z.southWall, ceilingMat);
  span(group, P.westSx - 0.25, P.eastSx + 0.25, TOP, TOP + 0.18, Z.northWall - 0.25, Z.southWall + 0.25, roofMat);
  // Parapet
  for (const z of [Z.northWall - 0.18, Z.southWall + 0.18]) {
    span(group, P.westSx - 0.25, P.eastSx + 0.25, TOP + 0.18, TOP + 0.75, z - 0.07, z + 0.07, wallMat);
  }
  for (const x of [P.westSx - 0.18, P.eastSx + 0.18]) {
    span(group, x - 0.07, x + 0.07, TOP + 0.18, TOP + 0.75, Z.northWall - 0.25, Z.southWall + 0.25, wallMat);
  }
  // Orange roof water tank on a steel stand
  {
    const tx = P.westSx + 2.2;
    const tz = P.corridorZ;
    for (const [dx, dz] of [
      [-0.5, -0.5],
      [0.5, -0.5],
      [-0.5, 0.5],
      [0.5, 0.5],
    ] as const) {
      span(group, tx + dx - 0.04, tx + dx + 0.04, TOP + 0.18, TOP + 1.5, tz + dz - 0.04, tz + dz + 0.04, steelMat);
    }
    span(group, tx - 0.6, tx + 0.6, TOP + 1.5, TOP + 1.56, tz - 0.6, tz + 0.6, steelMat);
    const tank = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.55, 0.6, 1.25, 16)), tankMat);
    tank.position.set(tx, Y0 + TOP + 2.2, tz);
    group.add(tank);
    const cap = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.2, 0.5, 0.25, 16)), tankMat);
    cap.position.set(tx, Y0 + TOP + 2.95, tz);
    group.add(cap);
  }

  // =============================================================================================
  // OUTER WALLS (both storeys) WITH ONE WINDOW PER ROOM
  // =============================================================================================
  const SILL = 1.0;
  const HEAD = 2.15;
  const WIN_W = 1.2;
  /** Long outer wall on one side; `side` -1 = North (-Z), +1 = South (+Z). */
  const buildLongWall = (side: -1 | 1) => {
    const zFace = side === -1 ? Z.northWall : Z.southWall;
    const zIn = zFace - side * 0; // inner face on the plan line
    const zOut = zFace + side * T;
    for (let storey = 0; storey < P.storeys; storey += 1) {
      const yb = storey * P.storeyH;
      const yt = yb + P.storeyH;
      // Stair hall and entrance-side stretches have no windows
      span(group, P.westSx, P.roomsWestSx, yb, yt, zIn, zOut, wallMat);
      span(group, P.roomsEastSx, P.eastSx, yb, yt, zIn, zOut, wallMat);
      for (let i = 0; i < P.roomsPerSide; i += 1) {
        const { east, west } = kostNspRoomSx(i);
        const isSpawnWindow = storey === 0 && side === P.spawnRoom.side && i === P.spawnRoom.index;
        const wc = isSpawnWindow ? (ROOM.desk.minSx + ROOM.desk.maxSx) / 2 : (east + west) / 2;
        const w0 = wc - WIN_W / 2;
        const w1 = wc + WIN_W / 2;
        // Wall around the window opening
        span(group, west, w0, yb, yt, zIn, zOut, wallMat);
        span(group, w1, east, yb, yt, zIn, zOut, wallMat);
        span(group, w0, w1, yb, yb + SILL, zIn, zOut, wallMat);
        span(group, w0, w1, yb + HEAD, yt, zIn, zOut, wallMat);
        // White frame, mullion, sill
        const zMid = (zIn + zOut) / 2;
        span(group, w0, w1, yb + SILL - 0.04, yb + SILL + 0.03, zMid - 0.11, zMid + 0.11, whiteMat);
        span(group, wc - 0.025, wc + 0.025, yb + SILL, yb + HEAD, zMid - 0.04, zMid + 0.04, whiteMat);
        span(group, w0, w1, yb + HEAD - 0.05, yb + HEAD, zMid - 0.04, zMid + 0.04, whiteMat);
        if (isSpawnWindow) {
          // Real see-through window with the curtains drawn half open
          span(group, w0, w1, yb + SILL, yb + HEAD, zMid - 0.012, zMid + 0.012, windowGlassMat);
          const zCurtain = zIn - side * 0.07;
          span(group, w0 - 0.06, w0 + 0.3, yb + SILL - 0.08, yb + HEAD + 0.1, zCurtain - 0.025, zCurtain + 0.025, curtainAMat);
          span(group, w1 - 0.3, w1 + 0.06, yb + SILL - 0.08, yb + HEAD + 0.1, zCurtain - 0.025, zCurtain + 0.025, curtainAMat);
          span(group, w0 - 0.1, w1 + 0.1, yb + HEAD + 0.1, yb + HEAD + 0.14, zCurtain - 0.02, zCurtain + 0.02, steelMat);
        } else {
          // Closed rooms: dark glass with a curtain behind it
          span(group, w0, w1, yb + SILL, yb + HEAD, zMid - 0.02, zMid + 0.02, darkGlassMat);
          const curtain = (i + storey + (side === 1 ? 1 : 0)) % 2 === 0 ? curtainAMat : curtainBMat;
          span(group, w0 + 0.05, wc - 0.05, yb + SILL + 0.03, yb + HEAD - 0.06, zMid + side * 0.021, zMid + side * 0.035, curtain);
        }
        // Air-conditioner condenser on a bracket under each window (outside)
        const zAc = zOut + side * 0.2;
        span(group, w1 - 0.78, w1 - 0.02, yb + 0.32, yb + 0.86, zAc - 0.16, zAc + 0.16, whiteMat);
        span(group, w1 - 0.62, w1 - 0.18, yb + 0.4, yb + 0.78, zAc + side * 0.161, zAc + side * 0.17, steelMat);
        span(group, w1 - 0.74, w1 - 0.06, yb + 0.27, yb + 0.32, zAc - 0.18, zAc + 0.18, steelMat);
      }
    }
    // Dark painted base course
    span(group, P.westSx, P.eastSx, 0, 0.45, zOut - side * 0.005, zOut + side * 0.02, wallBaseMat);
  };
  buildLongWall(-1);
  buildLongWall(1);

  // West (back) wall, solid; East wall with the entrance opening at the end of the gang
  span(group, P.westSx - T, P.westSx, 0, TOP, Z.northWall - T, Z.southWall + T, wallMat);
  const ENTRY_H = 2.4;
  span(group, P.eastSx, P.eastSx + T, 0, TOP, Z.northWall - T, Z.corridorMin, wallMat);
  span(group, P.eastSx, P.eastSx + T, 0, TOP, Z.corridorMax, Z.southWall + T, wallMat);
  span(group, P.eastSx, P.eastSx + T, ENTRY_H, TOP, Z.corridorMin, Z.corridorMax, wallMat);
  // Second-floor corridor window above the entrance
  span(group, P.eastSx + T, P.eastSx + T + 0.03, P.storeyH + 1.0, P.storeyH + 2.1, P.corridorZ - 0.6, P.corridorZ + 0.6, darkGlassMat);
  span(group, P.eastSx + T, P.eastSx + T + 0.05, P.storeyH + 0.95, P.storeyH + 1.0, P.corridorZ - 0.66, P.corridorZ + 0.66, whiteMat);
  // Steel entrance frame, folded-back sliding gate, sign above the opening
  for (const z of [Z.corridorMin + 0.03, Z.corridorMax - 0.03]) {
    span(group, P.eastSx - 0.02, P.eastSx + T + 0.04, 0, ENTRY_H, z - 0.04, z + 0.04, steelMat);
  }
  span(group, P.eastSx - 0.02, P.eastSx + T + 0.04, ENTRY_H - 0.06, ENTRY_H, Z.corridorMin, Z.corridorMax, steelMat);
  for (let i = 0; i < 5; i += 1) {
    const z = Z.corridorMin + 0.1 + i * 0.05;
    span(group, P.eastSx - 0.3 - i * 0.02, P.eastSx - 0.27 - i * 0.02, 0.05, ENTRY_H - 0.1, z - 0.012, z + 0.012, steelMat);
  }
  signPlane(group, ENTRANCE_SIGN, 1.5, 0.535, P.eastSx + T + 0.03, ENTRY_H + 0.45, P.corridorZ, Math.PI / 2);
  span(group, P.eastSx + T, P.eastSx + T + 0.025, ENTRY_H + 0.16, ENTRY_H + 0.74, P.corridorZ - 0.78, P.corridorZ + 0.78, steelMat);
  // Doormat outside
  span(group, P.eastSx + 0.25, P.eastSx + 0.95, FLOOR - 0.02, FLOOR + 0.012, P.corridorZ - 0.5, P.corridorZ + 0.5, rugMat);

  // =============================================================================================
  // CORRIDOR: walls, numbered doors, skirting, ceiling lamps, foyer furniture, gated stair
  // =============================================================================================
  /** Corridor wall on one side with a door per room. */
  const buildCorridorWall = (side: -1 | 1) => {
    const zLine = side === -1 ? Z.corridorMin : Z.corridorMax;
    const z0 = zLine - T / 2;
    const z1 = zLine + T / 2;
    // Foyer stretch and stair-hall stretch
    span(group, P.roomsEastSx, P.eastSx, FLOOR, H1, z0, z1, corridorWallMat);
    span(group, P.westSx, P.roomsWestSx, FLOOR, H1, z0, z1, corridorWallMat);
    for (let i = 0; i < P.roomsPerSide; i += 1) {
      const { east, west } = kostNspRoomSx(i);
      const dEast = east - 0.35;
      const dWest = dEast - P.doorW;
      const isSpawnDoor = side === P.spawnRoom.side && i === P.spawnRoom.index;
      const number = side === -1 ? i + 1 : P.roomsPerSide + i + 1;
      span(group, dEast, east, FLOOR, H1, z0, z1, corridorWallMat);
      span(group, west, dWest, FLOOR, H1, z0, z1, corridorWallMat);
      span(group, dWest, dEast, P.doorH, H1, z0, z1, corridorWallMat);
      // Door frame
      span(group, dEast - 0.03, dEast + 0.04, FLOOR, P.doorH + 0.05, z0 - 0.02, z1 + 0.02, doorFrameMat);
      span(group, dWest - 0.04, dWest + 0.03, FLOOR, P.doorH + 0.05, z0 - 0.02, z1 + 0.02, doorFrameMat);
      span(group, dWest - 0.04, dEast + 0.04, P.doorH, P.doorH + 0.06, z0 - 0.02, z1 + 0.02, doorFrameMat);
      const zCorr = zLine - side * (T / 2 + 0.012);
      if (isSpawnDoor) {
        // Open door leaf, swung into the room against the East wall
        span(group, dEast - 0.06, dEast - 0.02, FLOOR, P.doorH, zLine + side * 0.06, zLine + side * (0.06 + P.doorW - 0.04), doorWoodMat);
        span(group, dEast - 0.1, dEast - 0.06, 0.98, 1.06, zLine + side * 0.78, zLine + side * 0.86, alumMat);
      } else {
        // Closed leaf with lever handle
        span(group, dWest + 0.03, dEast - 0.03, FLOOR, P.doorH, zLine - 0.022, zLine + 0.022, doorWoodMat);
        span(group, dWest + 0.07, dWest + 0.2, 0.99, 1.03, zCorr - side * 0.03, zCorr, alumMat);
      }
      // Number plate beside the door (corridor side)
      signPlane(group, numberRect(number), 0.23, 0.14, dEast + 0.19, 1.62, zCorr, side === -1 ? 0 : Math.PI);
    }
    // Skirting on the corridor face
    const zSk = zLine - side * (T / 2 + 0.008);
    span(group, P.westSx, P.eastSx, FLOOR, FLOOR + 0.1, zSk - 0.008, zSk + 0.008, skirtingMat);
  };
  buildCorridorWall(-1);
  buildCorridorWall(1);

  for (let x = P.eastSx - 1.4; x > P.roomsWestSx; x -= 3.0) {
    span(group, x - 0.3, x + 0.3, H1 - 0.035, H1 - 0.005, P.corridorZ - 0.12, P.corridorZ + 0.12, lampMat);
  }
  // Foyer: shoe rack with a few pairs, house-rules board, fire extinguisher
  {
    const zr = Z.corridorMax - T / 2;
    span(group, P.eastSx - 1.75, P.eastSx - 0.55, FLOOR, FLOOR + 0.04, zr - 0.3, zr - 0.02, steelMat);
    span(group, P.eastSx - 1.75, P.eastSx - 0.55, 0.36, 0.4, zr - 0.3, zr - 0.02, steelMat);
    span(group, P.eastSx - 1.75, P.eastSx - 0.55, 0.7, 0.74, zr - 0.3, zr - 0.02, steelMat);
    for (const x of [P.eastSx - 1.75, P.eastSx - 0.58]) span(group, x, x + 0.03, FLOOR, 0.74, zr - 0.3, zr - 0.02, steelMat);
    const shoeMats = [steelMat, whiteMat, redMat, bagMat, doorWoodMat];
    for (let i = 0; i < 5; i += 1) {
      const x = P.eastSx - 1.62 + i * 0.22;
      span(group, x, x + 0.1, 0.4, 0.5, zr - 0.27, zr - 0.05, shoeMats[i % shoeMats.length]);
      if (i % 2 === 0) span(group, x, x + 0.1, 0.06, 0.16, zr - 0.27, zr - 0.05, shoeMats[(i + 2) % shoeMats.length]);
    }
    const zb = Z.corridorMin + T / 2 + 0.012;
    signPlane(group, RULES_BOARD, 0.6, 0.8, P.eastSx - 1.05, 1.55, zb, 0);
    span(group, P.eastSx - 1.37, P.eastSx - 0.73, 1.13, 1.97, zb - 0.011, zb - 0.004, doorFrameMat);
    const ext = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.065, 0.065, 0.42, 10)), redMat);
    ext.position.set(P.eastSx - 0.28, Y0 + 0.95, Z.corridorMin + T / 2 + 0.09);
    group.add(ext);
  }
  // Stair to the second floor behind a folding steel gate at the West end
  {
    const gx = P.roomsWestSx + 0.15;
    for (let i = 0; i <= 12; i += 1) {
      const z = Z.corridorMin + T / 2 + 0.05 + (i * (2 * P.corridorHalfW - T - 0.1)) / 12;
      span(group, gx - 0.012, gx + 0.012, FLOOR, 2.3, z - 0.012, z + 0.012, steelMat);
    }
    for (const y of [0.2, 1.2, 2.25]) {
      span(group, gx - 0.015, gx + 0.015, y, y + 0.04, Z.corridorMin + T / 2, Z.corridorMax - T / 2, steelMat);
    }
    const steps = 9;
    for (let s = 0; s < steps; s += 1) {
      const x1 = P.roomsWestSx - 0.15 - s * 0.2;
      span(group, x1 - 0.2, x1, FLOOR, FLOOR + (s + 1) * 0.19, Z.corridorMin + T / 2, Z.corridorMax - T / 2, wallBaseMat);
    }
    signPlane(group, FLOOR2_SIGN, 0.95, 0.25, gx + 0.03, 2.5, P.corridorZ, Math.PI / 2);
    span(group, gx - 0.02, gx + 0.02, 2.3, H1, Z.corridorMin + T / 2, Z.corridorMax - T / 2, corridorWallMat);
  }

  // =============================================================================================
  // ROOM 03: the player's room
  // =============================================================================================
  const room = new THREE.Group();
  room.name = 'KostNspRoom03';
  group.add(room);
  {
    const zBack = ROOM.minZ;
    const zFront = ROOM.maxZ - T / 2;
    // Timber-look floor, side walls, ceiling lamp
    span(room, ROOM.westSx, ROOM.eastSx, FLOOR, FLOOR + 0.012, zBack, zFront, roomFloorMat);
    span(room, ROOM.westSx - T / 2, ROOM.westSx + T / 2, FLOOR, H1, zBack, zFront, roomWallMat);
    span(room, ROOM.eastSx - T / 2, ROOM.eastSx + T / 2, FLOOR, H1, zBack, zFront, roomWallMat);
    const cx = (ROOM.westSx + ROOM.eastSx) / 2;
    const cz = (zBack + zFront) / 2;
    span(room, cx - 0.22, cx + 0.22, H1 - 0.05, H1 - 0.005, cz - 0.22, cz + 0.22, lampMat);

    // Bed against the West wall: frame, mattress, pillow, folded blanket
    const B = ROOM.bed;
    span(room, B.minSx, B.maxSx, FLOOR, 0.3, B.minZ, B.maxZ, bedWoodMat);
    span(room, B.minSx, B.maxSx, 0.3, 0.85, B.minZ, B.minZ + 0.06, bedWoodMat);
    span(room, B.minSx + 0.03, B.maxSx - 0.03, 0.3, 0.5, B.minZ + 0.07, B.maxZ - 0.03, mattressMat);
    span(room, B.minSx + 0.15, B.maxSx - 0.15, 0.5, 0.62, B.minZ + 0.12, B.minZ + 0.52, pillowMat);
    span(room, B.minSx + 0.03, B.maxSx - 0.03, 0.5, 0.56, B.minZ + 0.75, B.maxZ - 0.05, blanketMat);
    span(room, B.minSx + 0.03, B.maxSx - 0.03, 0.56, 0.6, B.minZ + 0.75, B.minZ + 1.0, pillowMat);

    // Desk under the window with laptop, books, mug; chair pulled out
    const D = ROOM.desk;
    span(room, D.minSx, D.maxSx, 0.72, 0.76, D.minZ, D.maxZ, deskMat);
    for (const x of [D.minSx + 0.03, D.maxSx - 0.07]) {
      span(room, x, x + 0.04, FLOOR, 0.72, D.minZ + 0.03, D.maxZ - 0.03, deskMat);
    }
    const lx = (D.minSx + D.maxSx) / 2;
    span(room, lx - 0.17, lx + 0.17, 0.76, 0.775, D.minZ + 0.22, D.minZ + 0.45, laptopMat);
    const lid = span(room, lx - 0.17, lx + 0.17, 0.775, 0.99, D.minZ + 0.2, D.minZ + 0.215, laptopMat);
    lid.rotation.x = -0.18;
    const screen = span(room, lx - 0.15, lx + 0.15, 0.79, 0.975, D.minZ + 0.218, D.minZ + 0.222, screenMat);
    screen.rotation.x = -0.18;
    span(room, D.minSx + 0.08, D.minSx + 0.3, 0.76, 0.84, D.minZ + 0.1, D.minZ + 0.42, blanketMat);
    span(room, D.minSx + 0.1, D.minSx + 0.3, 0.84, 0.88, D.minZ + 0.12, D.minZ + 0.4, redMat);
    const mug = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.04, 0.035, 0.09, 10)), whiteMat);
    mug.position.set(D.maxSx - 0.16, Y0 + 0.805, D.minZ + 0.36);
    room.add(mug);
    const chairZ = D.maxZ + 0.32;
    span(room, lx - 0.2, lx + 0.2, 0.43, 0.47, chairZ - 0.2, chairZ + 0.2, doorWoodMat);
    span(room, lx - 0.2, lx + 0.2, 0.47, 0.88, chairZ + 0.17, chairZ + 0.2, doorWoodMat);
    for (const [dx, dz] of [
      [-0.17, -0.17],
      [0.17, -0.17],
      [-0.17, 0.17],
      [0.17, 0.17],
    ] as const) {
      span(room, lx + dx - 0.02, lx + dx + 0.02, FLOOR, 0.43, chairZ + dz - 0.02, chairZ + dz + 0.02, steelMat);
    }

    // Two-door wardrobe on the East wall, wall mirror beside it
    const W = ROOM.wardrobe;
    span(room, W.minSx, W.maxSx, FLOOR, 1.9, W.minZ, W.maxZ, bedWoodMat);
    span(room, W.minSx - 0.008, W.minSx, 0.08, 1.86, (W.minZ + W.maxZ) / 2 - 0.006, (W.minZ + W.maxZ) / 2 + 0.006, doorFrameMat);
    for (const dz of [-0.06, 0.06]) {
      span(room, W.minSx - 0.03, W.minSx, 0.95, 1.1, (W.minZ + W.maxZ) / 2 + dz - 0.01, (W.minZ + W.maxZ) / 2 + dz + 0.01, alumMat);
    }
    span(room, W.minSx + 0.05, W.maxSx - 0.05, 1.9, 2.12, W.minZ + 0.1, W.maxZ - 0.35, bagMat);
    span(room, ROOM.eastSx - T / 2 - 0.02, ROOM.eastSx - T / 2, 0.9, 1.75, W.maxZ + 0.12, W.maxZ + 0.52, mirrorMat);

    // Split air conditioner above the window, wall hook with a jacket, rug, backpack, sandals, bin
    const acX = (D.minSx + D.maxSx) / 2;
    span(room, acX - 0.42, acX + 0.42, 2.3, 2.58, zBack + 0.01, zBack + 0.2, whiteMat);
    span(room, acX - 0.38, acX + 0.38, 2.3, 2.33, zBack + 0.16, zBack + 0.205, alumMat);
    const hookZ = B.maxZ + 0.35;
    span(room, ROOM.westSx + T / 2, ROOM.westSx + T / 2 + 0.04, 1.68, 1.72, hookZ - 0.2, hookZ + 0.2, doorFrameMat);
    span(room, ROOM.westSx + T / 2 + 0.02, ROOM.westSx + T / 2 + 0.1, 1.0, 1.68, hookZ - 0.17, hookZ + 0.12, bagMat);
    span(room, cx - 0.55, cx + 0.65, FLOOR + 0.012, FLOOR + 0.022, cz - 0.35, cz + 0.45, rugMat);
    span(room, B.maxSx + 0.08, B.maxSx + 0.4, FLOOR, 0.46, B.maxZ - 0.55, B.maxZ - 0.3, bagMat);
    span(room, B.maxSx + 0.12, B.maxSx + 0.36, 0.12, 0.34, B.maxZ - 0.3, B.maxZ - 0.25, steelMat);
    for (const dx of [0, 0.13]) {
      span(room, DOOR.westSx - 0.42 + dx, DOOR.westSx - 0.32 + dx, FLOOR, FLOOR + 0.035, zFront - 0.42, zFront - 0.16, blanketMat);
    }
    const bin = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.13, 0.1, 0.3, 10)), wallBaseMat);
    bin.position.set(D.maxSx + 0.22, Y0 + 0.17, zBack + 0.25);
    room.add(bin);
    // Skirting
    span(room, ROOM.westSx + T / 2, ROOM.westSx + T / 2 + 0.014, FLOOR, FLOOR + 0.1, B.maxZ, zFront, skirtingMat);
    span(room, ROOM.eastSx - T / 2 - 0.014, ROOM.eastSx - T / 2, FLOOR, FLOOR + 0.1, zBack, W.minZ, skirtingMat);
  }

  const dispose = () => {
    geometries.forEach((g) => g.dispose());
    materials.forEach((m) => m.dispose());
    textures.forEach((t) => t.dispose());
  };

  return { group, dispose };
}
