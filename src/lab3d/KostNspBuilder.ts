import * as THREE from 'three';
import {
  KOST_NSP_PLAN as P,
  KOST_NSP_SPAWN_DOOR as DOOR,
  KOST_NSP_SPAWN_ROOM as ROOM,
  KOST_NSP_STAIR as S,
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
 * Kost Premium NSP on Lantai 2 & Lantai 3 directly above Harald Barbershop & Eatery
 * (sx = -67.5 .. -51.45, world z = -127.72 .. -136.18, plus Stair Lobby z = -136.18 .. -140.04).
 *
 * - Lantai 2 (Y = SW_Y + 5.10): 10 numbered rooms (01-10), Room 03 open & furnished for player wake-up,
 *   tiled central corridor opening East onto Harald's Floor 2 Front Balcony and North into the Stair Lobby.
 * - Lantai 3 (Y = SW_Y + 8.50): 10 numbered rooms (11-20), tiled central corridor opening East onto Harald's
 *   Floor 3 Front Balcony and North into the top Stair Lobby, plus roof parapet & orange water tank.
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

  // Match Harald Barbershop exterior white stucco (0xedece8) seamlessly
  const wallMat = flat(0xedece8, 0.82);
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

  /** Places a box in street space using offsets relative to `Y0` (sidewalk height). */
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
  // Single compact sign sheet: room numbers 01-20, welcome sign, house rules board, L2 & L3 signs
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
  const numberRect = (n: number): readonly [number, number, number, number] => {
    const row = n <= 10 ? 0 : 1;
    const col = (n - 1) % 10;
    return [col * 100 + 4, row * 64 + 4, 92, 56];
  };
  for (let n = 1; n <= 20; n += 1) {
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
  const ENTRANCE_SIGN: readonly [number, number, number, number] = [4, 136, 480, 170];
  drawAt(...ENTRANCE_SIGN, (ctx, w, h) => {
    ctx.fillStyle = '#fbfaf5';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#b91c1c';
    ctx.lineWidth = 8;
    ctx.strokeRect(4, 4, w - 8, h - 8);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#1f2937';
    ctx.font = `900 38px ${SANS}`;
    ctx.fillText('KOST PREMIUM', w / 2, 42);
    ctx.fillStyle = '#c62828';
    ctx.font = `900 76px ${SANS}`;
    ctx.fillText('NSP', w / 2, 102);
    ctx.fillStyle = '#374151';
    ctx.font = `700 20px ${SANS}`;
    ctx.fillText('LANTAI 2 & 3  •  ATAS HARALD', w / 2, 148);
  });
  const RULES_BOARD: readonly [number, number, number, number] = [500, 136, 280, 360];
  drawAt(...RULES_BOARD, (ctx, w, h) => {
    ctx.fillStyle = '#fdfcf6';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#1f4e8c';
    ctx.fillRect(0, 0, w, 52);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ffffff';
    ctx.font = `900 24px ${SANS}`;
    ctx.fillText('TATA TERTIB KOST', w / 2, 26);
    ctx.textAlign = 'left';
    ctx.fillStyle = '#1f2937';
    ctx.font = `700 18px ${SANS}`;
    const rules = [
      '1. Tamu lapor penjaga',
      '2. Jam malam 22.00',
      '3. Jaga kebersihan',
      '4. Matikan lampu & AC',
      '5. Kunci pintu kamar',
      '6. Sandal di rak sepatu',
      '7. Dilarang berisik',
    ];
    rules.forEach((line, i) => ctx.fillText(line, 18, 86 + i * 38));
  });
  const FLOOR2_SIGN: readonly [number, number, number, number] = [4, 320, 420, 88];
  drawAt(...FLOOR2_SIGN, (ctx, w, h) => {
    ctx.fillStyle = '#1f4e8c';
    ctx.fillRect(0, 0, w, h);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ffffff';
    ctx.font = `900 34px ${SANS}`;
    ctx.fillText('LANTAI 2  •  KAMAR 01-10', w / 2, h / 2);
  });
  const FLOOR3_SIGN: readonly [number, number, number, number] = [4, 418, 420, 88];
  drawAt(...FLOOR3_SIGN, (ctx, w, h) => {
    ctx.fillStyle = '#1f4e8c';
    ctx.fillRect(0, 0, w, h);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ffffff';
    ctx.font = `900 34px ${SANS}`;
    ctx.fillText('LANTAI 3  •  KAMAR 11-20', w / 2, h / 2);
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
  const Y2 = P.floor2Offset; // +5.10m above sidewalk
  const Y3 = P.floor3Offset; // +8.50m above sidewalk
  const H_CEIL = P.ceilingH; // 3.10m clear ceiling
  const Y_TOP = Y3 + P.storeyH; // +11.90m roof top

  // =============================================================================================
  // 1. STRUCTURAL SUPPORT PILOTIS UNDER WEST OVERHANG (sx = -67.5 .. -62.4, y = 0 .. Y2)
  // =============================================================================================
  for (const px of [P.westSx + 0.35, -64.8]) {
    for (const pz of [Z.northWall + 0.35, Z.southWall - 0.35]) {
      span(group, px - 0.24, px + 0.24, 0, Y2 - 0.14, pz - 0.24, pz + 0.24, wallMat);
    }
  }
  // Underside soffit beam closing the West overhang cleanly above ground
  span(group, P.westSx, -62.35, Y2 - 0.26, Y2 - 0.08, Z.northWall, Z.southWall, wallMat);

  // =============================================================================================
  // 2. FLOOR SLABS, CEILING SLABS, ROOF & ORANGE WATER TANK
  // =============================================================================================
  // Lantai 2 main floor slab & North Lorong Kecil floor slab (flush at Y2 = +5.10, extends seamlessly to stair landing)
  span(group, P.westSx, P.eastSx, Y2 - 0.14, Y2, Z.northWall, Z.southWall, floorTileMat);
  span(group, P.roomsEastSx, P.eastSx, Y2 - 0.14, Y2, S.westSouthZ - 0.04, Z.northWall, floorTileMat);
  // Lantai 3 floor slab / Lantai 2 ceiling (Y2 + 3.10 .. Y3 = +8.50)
  span(group, P.westSx, P.eastSx, Y2 + H_CEIL, Y3, Z.northWall, Z.southWall, ceilingMat);
  span(group, P.westSx, P.eastSx, Y3 - 0.02, Y3, Z.northWall, Z.southWall, floorTileMat);
  span(group, P.roomsEastSx, P.eastSx, Y2 + H_CEIL, Y3, S.westSouthZ - 0.04, Z.northWall, ceilingMat);
  span(group, P.roomsEastSx, P.eastSx, Y3 - 0.02, Y3, S.westSouthZ - 0.04, Z.northWall, floorTileMat);
  // Lantai 3 ceiling & roof slab (including cap over North Lorong Kecil)
  span(group, P.westSx - 0.2, P.eastSx, Y3 + H_CEIL, Y_TOP, Z.northWall - 0.15, Z.southWall + 0.15, roofMat);
  span(group, P.roomsEastSx - 0.1, P.eastSx, Y3 + H_CEIL, Y_TOP, S.westSouthZ - 0.1, Z.northWall, roofMat);
  // Roof parapet along West, North & South behind Harald's silver ACP front parapet
  for (const z of [Z.northWall - 0.12, Z.southWall + 0.12]) {
    span(group, P.westSx - 0.2, -62.2, Y_TOP, Y_TOP + 0.65, z - 0.07, z + 0.07, wallMat);
  }
  span(group, P.westSx - 0.2, P.westSx - 0.06, Y_TOP, Y_TOP + 0.65, Z.northWall - 0.15, Z.southWall + 0.15, wallMat);
  // Orange roof water tank on steel stand
  {
    const tx = P.westSx + 2.2;
    const tz = P.corridorZ;
    for (const [dx, dz] of [
      [-0.5, -0.5],
      [0.5, -0.5],
      [-0.5, 0.5],
      [0.5, 0.5],
    ] as const) {
      span(group, tx + dx - 0.04, tx + dx + 0.04, Y_TOP, Y_TOP + 1.35, tz + dz - 0.04, tz + dz + 0.04, steelMat);
    }
    span(group, tx - 0.6, tx + 0.6, Y_TOP + 1.35, Y_TOP + 1.41, tz - 0.6, tz + 0.6, steelMat);
    const tank = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.55, 0.6, 1.25, 16)), tankMat);
    tank.position.set(tx, Y0 + Y_TOP + 2.04, tz);
    group.add(tank);
    const cap = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.2, 0.5, 0.25, 16)), tankMat);
    cap.position.set(tx, Y0 + Y_TOP + 2.79, tz);
    group.add(cap);
  }

  // =============================================================================================
  // 3. OUTER WALLS (LANTAI 2 & LANTAI 3) WITH ONE WINDOW & AC CONDENSER PER ROOM
  // =============================================================================================
  const SILL = 1.0;
  const HEAD = 2.2;
  const WIN_W = 1.2;
  const buildLongWall = (side: -1 | 1) => {
    const zFace = side === -1 ? Z.northWall : Z.southWall;
    const zIn = zFace;
    const zOut = zFace + side * T;
    for (const storey of [0, 1] as const) {
      const yb = storey === 0 ? Y2 : Y3;
      const yt = yb + P.storeyH;
      // West stub wall beside last room
      span(group, P.westSx, P.roomsWestSx, yb, yt, zIn, zOut, wallMat);
      // South outer wall across interior N-S hallway & front bedrooms (North side stays open at sx = roomsEastSx..frontRoomsWestSx into Lorong Kecil!)
      if (side === 1) {
        span(group, P.roomsEastSx, P.eastSx, yb, yt, zIn, zOut, wallMat);
      } else {
        // North wall of Front Bedroom 3 forms the South wall of the North Lorong Kecil!
        span(group, P.frontRoomsWestSx, P.eastSx, yb, yt, zIn, zOut, corridorWallMat);
      }
      for (let i = 0; i < P.roomsPerSide; i += 1) {
        const { east, west } = kostNspRoomSx(i);
        const isSpawnWindow = storey === 0 && side === P.spawnRoom.side && i === P.spawnRoom.index;
        const wc = isSpawnWindow ? (ROOM.desk.minSx + ROOM.desk.maxSx) / 2 : (east + west) / 2;
        const w0 = wc - WIN_W / 2;
        const w1 = wc + WIN_W / 2;
        span(group, west, w0, yb, yt, zIn, zOut, wallMat);
        span(group, w1, east, yb, yt, zIn, zOut, wallMat);
        span(group, w0, w1, yb, yb + SILL, zIn, zOut, wallMat);
        span(group, w0, w1, yb + HEAD, yt, zIn, zOut, wallMat);
        const zMid = (zIn + zOut) / 2;
        span(group, w0, w1, yb + SILL - 0.04, yb + SILL + 0.03, zMid - 0.11, zMid + 0.11, whiteMat);
        span(group, wc - 0.025, wc + 0.025, yb + SILL, yb + HEAD, zMid - 0.04, zMid + 0.04, whiteMat);
        span(group, w0, w1, yb + HEAD - 0.05, yb + HEAD, zMid - 0.04, zMid + 0.04, whiteMat);
        if (isSpawnWindow) {
          span(group, w0, w1, yb + SILL, yb + HEAD, zMid - 0.012, zMid + 0.012, windowGlassMat);
          const zCurtain = zIn - side * 0.07;
          span(group, w0 - 0.06, w0 + 0.28, yb + SILL - 0.08, yb + HEAD + 0.1, zCurtain - 0.025, zCurtain + 0.025, curtainAMat);
          span(group, w1 - 0.28, w1 + 0.06, yb + SILL - 0.08, yb + HEAD + 0.1, zCurtain - 0.025, zCurtain + 0.025, curtainAMat);
          span(group, w0 - 0.1, w1 + 0.1, yb + HEAD + 0.1, yb + HEAD + 0.14, zCurtain - 0.02, zCurtain + 0.02, steelMat);
        } else {
          span(group, w0, w1, yb + SILL, yb + HEAD, zMid - 0.02, zMid + 0.02, darkGlassMat);
          const curtain = (i + storey + (side === 1 ? 1 : 0)) % 2 === 0 ? curtainAMat : curtainBMat;
          span(group, w0 + 0.05, wc - 0.05, yb + SILL + 0.03, yb + HEAD - 0.06, zMid + side * 0.021, zMid + side * 0.035, curtain);
        }
        // Split-AC outdoor condenser mounted under each window
        const zAc = zOut + side * 0.2;
        span(group, w1 - 0.78, w1 - 0.02, yb + 0.32, yb + 0.86, zAc - 0.16, zAc + 0.16, whiteMat);
        span(group, w1 - 0.62, w1 - 0.18, yb + 0.4, yb + 0.78, zAc + side * 0.161, zAc + side * 0.17, steelMat);
        span(group, w1 - 0.74, w1 - 0.06, yb + 0.27, yb + 0.32, zAc - 0.18, zAc + 0.18, steelMat);
      }
    }
  };
  buildLongWall(-1);
  buildLongWall(1);

  // West rear wall (solid across both Lantai 2 & Lantai 3, with hallway windows at corridorZ)
  for (const yb of [Y2, Y3]) {
    span(group, P.westSx - T, P.westSx, yb, yb + P.storeyH, Z.northWall - T, Z.corridorMin, wallMat);
    span(group, P.westSx - T, P.westSx, yb, yb + P.storeyH, Z.corridorMax, Z.southWall + T, wallMat);
    span(group, P.westSx - T, P.westSx, yb, yb + SILL, Z.corridorMin, Z.corridorMax, wallMat);
    span(group, P.westSx - T, P.westSx, yb + HEAD, yb + P.storeyH, Z.corridorMin, Z.corridorMax, wallMat);
    span(group, P.westSx - T / 2 - 0.015, P.westSx - T / 2 + 0.015, yb + SILL, yb + HEAD, Z.corridorMin + 0.12, Z.corridorMax - 0.12, windowGlassMat);
  }

  // North Lorong Kecil enclosure walls: West end wall (roomsEastSx) & North wall (westSouthZ) across Lantai 2 & Lantai 3
  span(group, P.roomsEastSx - T, P.roomsEastSx, Y2, Y_TOP, S.westSouthZ - T, Z.northWall, corridorWallMat);
  span(group, P.roomsEastSx - T, S.westMinSx, Y2, Y_TOP, S.westSouthZ - T, S.westSouthZ, corridorWallMat);
  // Divider wall on roomsEastSx closing off back North/South rooms from the interior N-S Hallway
  span(group, P.roomsEastSx - T / 2, P.roomsEastSx + T / 2, Y2, Y_TOP, Z.northWall, Z.corridorMin, corridorWallMat);
  span(group, P.roomsEastSx - T / 2, P.roomsEastSx + T / 2, Y2, Y_TOP, Z.corridorMax, Z.southWall, corridorWallMat);
  // 3 Front Bedrooms West door-wall along frontRoomsWestSx (-54.15) facing the interior N-S Hallway (South, Center, North bays!)
  for (const storey of [0, 1] as const) {
    const yb = storey === 0 ? Y2 : Y3;
    const yt = yb + H_CEIL;
    const x0 = P.frontRoomsWestSx - T / 2;
    const x1 = P.frontRoomsWestSx + T / 2;
    const frontDoorsZ = [-129.3, -132.4, -135.0];
    let curZ = Z.northWall;
    for (let fi = frontDoorsZ.length - 1; fi >= 0; fi -= 1) {
      const dz = frontDoorsZ[fi];
      const dMin = dz - P.doorW / 2;
      const dMax = dz + P.doorW / 2;
      if (dMin > curZ) span(group, x0, x1, yb, yt, curZ, dMin, corridorWallMat);
      span(group, x0, x1, yb + P.doorH, yt, dMin, dMax, corridorWallMat);
      // Door frame, closed wooden door leaf & chrome handle
      span(group, x0 - 0.02, x1 + 0.02, yb, yb + P.doorH + 0.05, dMin - 0.04, dMin + 0.03, doorFrameMat);
      span(group, x0 - 0.02, x1 + 0.02, yb, yb + P.doorH + 0.05, dMax - 0.03, dMax + 0.04, doorFrameMat);
      span(group, x0 - 0.02, x1 + 0.02, yb + P.doorH, yb + P.doorH + 0.06, dMin - 0.04, dMax + 0.04, doorFrameMat);
      span(group, P.frontRoomsWestSx - 0.022, P.frontRoomsWestSx + 0.022, yb, yb + P.doorH, dMin + 0.03, dMax - 0.03, doorWoodMat);
      span(group, x0 - 0.03, x0, yb + 0.99, yb + 1.03, dMax - 0.2, dMax - 0.07, alumMat);
      const roomNum = storey === 0 ? 9 + (2 - fi) : 18 + (2 - fi);
      signPlane(group, numberRect(roomNum), 0.23, 0.14, x0 - 0.014, yb + 1.62, dMin - 0.18, -Math.PI / 2);
      curZ = dMax;
    }
    if (curZ < Z.southWall) span(group, x0, x1, yb, yt, curZ, Z.southWall, corridorWallMat);
    span(group, x0 - 0.012, x0, yb, yb + 0.1, Z.northWall, Z.southWall, skirtingMat);
  }

  // =============================================================================================
  // 4. CORRIDORS ON BOTH LANTAI 2 (ROOMS 01-10) & LANTAI 3 (ROOMS 11-20)
  // =============================================================================================
  const buildFloorCorridor = (storey: 0 | 1) => {
    const yb = storey === 0 ? Y2 : Y3;
    const yt = yb + H_CEIL;
    const roomNumOffset = storey === 0 ? 0 : 10;

    for (const side of [-1, 1] as const) {
      const zLine = side === -1 ? Z.corridorMin : Z.corridorMax;
      const z0 = zLine - T / 2;
      const z1 = zLine + T / 2;
      span(group, P.westSx, P.roomsWestSx, yb, yt, z0, z1, corridorWallMat);
      for (let i = 0; i < P.roomsPerSide; i += 1) {
        const { east, west } = kostNspRoomSx(i);
        const dEast = east - 0.35;
        const dWest = dEast - P.doorW;
        const isSpawnDoor = storey === 0 && side === P.spawnRoom.side && i === P.spawnRoom.index;
        const number = roomNumOffset + (side === -1 ? i + 1 : P.roomsPerSide + i + 1);
        span(group, dEast, east, yb, yt, z0, z1, corridorWallMat);
        span(group, west, dWest, yb, yt, z0, z1, corridorWallMat);
        span(group, dWest, dEast, yb + P.doorH, yt, z0, z1, corridorWallMat);
        // Door frame
        span(group, dEast - 0.03, dEast + 0.04, yb, yb + P.doorH + 0.05, z0 - 0.02, z1 + 0.02, doorFrameMat);
        span(group, dWest - 0.04, dWest + 0.03, yb, yb + P.doorH + 0.05, z0 - 0.02, z1 + 0.02, doorFrameMat);
        span(group, dWest - 0.04, dEast + 0.04, yb + P.doorH, yb + P.doorH + 0.06, z0 - 0.02, z1 + 0.02, doorFrameMat);
        const zCorr = zLine - side * (T / 2 + 0.012);
        if (isSpawnDoor) {
          // Open door leaf swung inside Room 03 against East wall
          span(group, dEast - 0.06, dEast - 0.02, yb, yb + P.doorH, zLine + side * 0.06, zLine + side * (0.06 + P.doorW - 0.04), doorWoodMat);
          span(group, dEast - 0.1, dEast - 0.06, yb + 0.98, yb + 1.06, zLine + side * 0.78, zLine + side * 0.86, alumMat);
        } else {
          span(group, dWest + 0.03, dEast - 0.03, yb, yb + P.doorH, zLine - 0.022, zLine + 0.022, doorWoodMat);
          span(group, dWest + 0.07, dWest + 0.2, yb + 0.99, yb + 1.03, zCorr - side * 0.03, zCorr, alumMat);
        }
        signPlane(group, numberRect(number), 0.23, 0.14, dEast + 0.18, yb + 1.62, zCorr, side === -1 ? 0 : Math.PI);
      }
      const zSk = zLine - side * (T / 2 + 0.008);
      span(group, P.westSx, P.roomsEastSx, yb, yb + 0.1, zSk - 0.008, zSk + 0.008, skirtingMat);
    }

    // Warm LED corridor ceiling lamps
    for (let x = P.roomsEastSx - 0.8; x > P.roomsWestSx; x -= 2.8) {
      span(group, x - 0.28, x + 0.28, yt - 0.035, yt - 0.005, P.corridorZ - 0.12, P.corridorZ + 0.12, lampMat);
    }
    // Interior N-S hallway & North Lorong Kecil ceiling lamps
    span(group, -55.1, -54.7, yt - 0.035, yt - 0.005, -134.5, -134.1, lampMat);
    span(group, -53.7, -53.3, yt - 0.035, yt - 0.005, -137.0, -136.6, lampMat);

    // Floor directory sign inside the North Lorong Kecil facing the stairs
    signPlane(
      group,
      storey === 0 ? FLOOR2_SIGN : FLOOR3_SIGN,
      1.1,
      0.24,
      P.roomsEastSx + 0.02,
      yb + 2.38,
      -136.8,
      Math.PI / 2
    );
  };
  buildFloorCorridor(0);
  buildFloorCorridor(1);

  // Lantai 2 Lorong Kecil & Interior Hallway props: welcome sign facing stair entry, shoe rack, house rules board, fire extinguisher
  {
    const yb = Y2;
    signPlane(group, ENTRANCE_SIGN, 1.25, 0.44, -52.8, yb + 2.32, S.westSouthZ + 0.02, 0);
    signPlane(group, RULES_BOARD, 0.58, 0.75, P.roomsEastSx + 0.02, yb + 1.5, -135.2, Math.PI / 2);
    // Shoe rack along West wall of Cross-Hallway
    span(group, P.roomsEastSx + 0.04, P.roomsEastSx + 0.34, yb, yb + 0.04, -134.3, -133.2, steelMat);
    span(group, P.roomsEastSx + 0.04, P.roomsEastSx + 0.34, yb + 0.36, yb + 0.4, -134.3, -133.2, steelMat);
    span(group, P.roomsEastSx + 0.04, P.roomsEastSx + 0.34, yb + 0.7, yb + 0.74, -134.3, -133.2, steelMat);
    const shoeMats = [steelMat, whiteMat, redMat, bagMat, doorWoodMat];
    for (let i = 0; i < 4; i += 1) {
      const sz = -134.15 + i * 0.24;
      span(group, P.roomsEastSx + 0.07, P.roomsEastSx + 0.3, yb + 0.4, yb + 0.5, sz, sz + 0.11, shoeMats[i % shoeMats.length]);
    }
    const ext = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.065, 0.065, 0.42, 10)), redMat);
    ext.position.set(P.roomsEastSx + 0.14, Y0 + yb + 0.95, -136.05);
    group.add(ext);
  }

  // =============================================================================================
  // 5. ROOM 03 ON LANTAI 2: THE PLAYER'S FURNISHED WAKE-UP ROOM
  // =============================================================================================
  const room = new THREE.Group();
  room.name = 'KostNspRoom03';
  group.add(room);
  {
    const yb = Y2;
    const yt = Y2 + H_CEIL;
    const zBack = ROOM.minZ;
    const zFront = ROOM.maxZ - T / 2;
    // Timber-look floor, side walls, ceiling lamp
    span(room, ROOM.westSx, ROOM.eastSx, yb, yb + 0.012, zBack, zFront, roomFloorMat);
    span(room, ROOM.westSx - T / 2, ROOM.westSx + T / 2, yb, yt, zBack, zFront, roomWallMat);
    span(room, ROOM.eastSx - T / 2, ROOM.eastSx + T / 2, yb, yt, zBack, zFront, roomWallMat);
    const cx = (ROOM.westSx + ROOM.eastSx) / 2;
    const cz = (zBack + zFront) / 2;
    span(room, cx - 0.22, cx + 0.22, yt - 0.05, yt - 0.005, cz - 0.22, cz + 0.22, lampMat);

    // Bed against the West wall
    const B = ROOM.bed;
    span(room, B.minSx, B.maxSx, yb, yb + 0.3, B.minZ, B.maxZ, bedWoodMat);
    span(room, B.minSx, B.maxSx, yb + 0.3, yb + 0.85, B.minZ, B.minZ + 0.06, bedWoodMat);
    span(room, B.minSx + 0.03, B.maxSx - 0.03, yb + 0.3, yb + 0.5, B.minZ + 0.07, B.maxZ - 0.03, mattressMat);
    span(room, B.minSx + 0.15, B.maxSx - 0.15, yb + 0.5, yb + 0.62, B.minZ + 0.12, B.minZ + 0.52, pillowMat);
    span(room, B.minSx + 0.03, B.maxSx - 0.03, yb + 0.5, yb + 0.56, B.minZ + 0.75, B.maxZ - 0.05, blanketMat);
    span(room, B.minSx + 0.03, B.maxSx - 0.03, yb + 0.56, yb + 0.6, B.minZ + 0.75, B.minZ + 1.0, pillowMat);

    // Desk under the real North window with laptop, books, mug & chair
    const D = ROOM.desk;
    span(room, D.minSx, D.maxSx, yb + 0.72, yb + 0.76, D.minZ, D.maxZ, deskMat);
    for (const x of [D.minSx + 0.03, D.maxSx - 0.07]) {
      span(room, x, x + 0.04, yb, yb + 0.72, D.minZ + 0.03, D.maxZ - 0.03, deskMat);
    }
    const lx = (D.minSx + D.maxSx) / 2;
    span(room, lx - 0.17, lx + 0.17, yb + 0.76, yb + 0.775, D.minZ + 0.22, D.minZ + 0.45, laptopMat);
    const lid = span(room, lx - 0.17, lx + 0.17, yb + 0.775, yb + 0.99, D.minZ + 0.2, D.minZ + 0.215, laptopMat);
    lid.rotation.x = -0.18;
    const screen = span(room, lx - 0.15, lx + 0.15, yb + 0.79, yb + 0.975, D.minZ + 0.218, D.minZ + 0.222, screenMat);
    screen.rotation.x = -0.18;
    span(room, D.minSx + 0.08, D.minSx + 0.3, yb + 0.76, yb + 0.84, D.minZ + 0.1, D.minZ + 0.42, blanketMat);
    span(room, D.minSx + 0.1, D.minSx + 0.3, yb + 0.84, yb + 0.88, D.minZ + 0.12, D.minZ + 0.4, redMat);
    const mug = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.04, 0.035, 0.09, 10)), whiteMat);
    mug.position.set(D.maxSx - 0.16, Y0 + yb + 0.805, D.minZ + 0.36);
    room.add(mug);
    const chairZ = D.maxZ + 0.32;
    span(room, lx - 0.2, lx + 0.2, yb + 0.43, yb + 0.47, chairZ - 0.2, chairZ + 0.2, doorWoodMat);
    span(room, lx - 0.2, lx + 0.2, yb + 0.47, yb + 0.88, chairZ + 0.17, chairZ + 0.2, doorWoodMat);
    for (const [dx, dz] of [
      [-0.17, -0.17],
      [0.17, -0.17],
      [-0.17, 0.17],
      [0.17, 0.17],
    ] as const) {
      span(room, lx + dx - 0.02, lx + dx + 0.02, yb, yb + 0.43, chairZ + dz - 0.02, chairZ + dz + 0.02, steelMat);
    }

    // Two-door wardrobe on East wall + wall mirror
    const W = ROOM.wardrobe;
    span(room, W.minSx, W.maxSx, yb, yb + 1.9, W.minZ, W.maxZ, bedWoodMat);
    span(room, W.minSx - 0.008, W.minSx, yb + 0.08, yb + 1.86, (W.minZ + W.maxZ) / 2 - 0.006, (W.minZ + W.maxZ) / 2 + 0.006, doorFrameMat);
    for (const dz of [-0.06, 0.06]) {
      span(room, W.minSx - 0.03, W.minSx, yb + 0.95, yb + 1.1, (W.minZ + W.maxZ) / 2 + dz - 0.01, (W.minZ + W.maxZ) / 2 + dz + 0.01, alumMat);
    }
    span(room, W.minSx + 0.05, W.maxSx - 0.05, yb + 1.9, yb + 2.12, W.minZ + 0.1, W.maxZ - 0.3, bagMat);
    span(room, ROOM.eastSx - T / 2 - 0.02, ROOM.eastSx - T / 2, yb + 0.9, yb + 1.75, W.maxZ + 0.12, W.maxZ + 0.52, mirrorMat);

    // Split AC above North window, wall hook with jacket, rug, backpack, sandals, bin
    const acX = (D.minSx + D.maxSx) / 2;
    span(room, acX - 0.42, acX + 0.42, yb + 2.4, yb + 2.68, zBack + 0.01, zBack + 0.2, whiteMat);
    span(room, acX - 0.38, acX + 0.38, yb + 2.4, yb + 2.43, zBack + 0.16, zBack + 0.205, alumMat);
    const hookZ = B.maxZ + 0.35;
    span(room, ROOM.westSx + T / 2, ROOM.westSx + T / 2 + 0.04, yb + 1.68, yb + 1.72, hookZ - 0.2, hookZ + 0.2, doorFrameMat);
    span(room, ROOM.westSx + T / 2 + 0.02, ROOM.westSx + T / 2 + 0.1, yb + 1.0, yb + 1.68, hookZ - 0.17, hookZ + 0.12, bagMat);
    span(room, cx - 0.5, cx + 0.55, yb + 0.012, yb + 0.022, cz - 0.25, cz + 0.45, rugMat);
    span(room, B.maxSx + 0.08, B.maxSx + 0.38, yb, yb + 0.46, B.maxZ - 0.55, B.maxZ - 0.3, bagMat);
    for (const dx of [0, 0.13]) {
      span(room, DOOR.westSx - 0.42 + dx, DOOR.westSx - 0.32 + dx, yb, yb + 0.035, zFront - 0.42, zFront - 0.16, blanketMat);
    }
    const bin = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.13, 0.1, 0.3, 10)), wallBaseMat);
    bin.position.set(D.maxSx + 0.22, Y0 + yb + 0.17, zBack + 0.25);
    room.add(bin);
    // Skirting
    span(room, ROOM.westSx + T / 2, ROOM.westSx + T / 2 + 0.014, yb, yb + 0.1, B.maxZ, zFront, skirtingMat);
    span(room, ROOM.eastSx - T / 2 - 0.014, ROOM.eastSx - T / 2, yb, yb + 0.1, zBack, W.minZ, skirtingMat);
  }

  const dispose = () => {
    geometries.forEach((g) => g.dispose());
    materials.forEach((m) => m.dispose());
    textures.forEach((t) => t.dispose());
  };

  return { group, dispose };
}
