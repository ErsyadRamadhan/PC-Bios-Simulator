import * as THREE from 'three';
import {
  KOST_NSP_FRONT_PARTITIONS_Z,
  KOST_NSP_PLAN as P,
  KOST_NSP_ROOMS,
  KOST_NSP_STAIR as S,
  KOST_NSP_Z as Z,
  kostNspRoomSx,
  type KostNspRoomDef,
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
  const corridorWallMat = flat(0xf5f1e8, 0.86);
  const roomWallMat = flat(0xf3efe2, 0.86);
  const ceilingMat = flat(0xfafaf6, 0.9);
  const floorTileMat = flat(0xd9d3c4, 0.5);
  const roomFloorMat = flat(0xcfc6b2, 0.55);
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
  const blanketPalette = [
    flat(0x2f5f9e, 0.92),
    flat(0x2e6f5e, 0.92),
    flat(0x8c3b3b, 0.92),
    flat(0x5b4a8a, 0.92),
    flat(0x9a642c, 0.92),
    flat(0x3a5a6b, 0.92),
  ];
  const rugPalette = [
    flat(0x8c2f39, 0.95),
    flat(0x35586c, 0.95),
    flat(0x4b6344, 0.95),
    flat(0x6e4c36, 0.95),
    flat(0x5b4668, 0.95),
    flat(0x444b54, 0.95),
  ];
  const blanketMat = blanketPalette[0];
  const pillowMat = flat(0xe6e9ef, 0.92);
  const deskMat = flat(0xc9a678, 0.7);
  const laptopMat = flat(0x2b2f36, 0.4, 0.4);
  const bagMat = flat(0x1f3a2b, 0.85);
  const redMat = flat(0xc62828, 0.5);
  const mirrorMat = flat(0xb9c7cf, 0.08, 0.9);
  void darkGlassMat;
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
    const row = n <= 11 ? 0 : 1;
    const col = (n - 1) % 11;
    return [col * 92 + 4, row * 64 + 4, 84, 56];
  };
  for (let n = 1; n <= 22; n += 1) {
    const [x, y, w, h] = numberRect(n);
    drawAt(x, y, w, h, (ctx, cw, ch) => {
      ctx.fillStyle = '#f4f1e6';
      ctx.fillRect(0, 0, cw, ch);
      ctx.strokeStyle = '#2b2f36';
      ctx.lineWidth = 4;
      ctx.strokeRect(2, 2, cw - 4, ch - 4);
      ctx.fillStyle = '#1f2937';
      ctx.font = `900 38px ${SANS}`;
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
    ctx.fillText('LANTAI 2  •  KAMAR 01-11', w / 2, h / 2);
  });
  const FLOOR3_SIGN: readonly [number, number, number, number] = [4, 418, 420, 88];
  drawAt(...FLOOR3_SIGN, (ctx, w, h) => {
    ctx.fillStyle = '#1f4e8c';
    ctx.fillRect(0, 0, w, h);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ffffff';
    ctx.font = `900 34px ${SANS}`;
    ctx.fillText('LANTAI 3  •  KAMAR 12-22', w / 2, h / 2);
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
        // Align window centered over each room's desk (west + 1.7) so daylight falls right onto every study desk
        const wc = west + 1.7;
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
        // Every accessible room has a real transparent glass window & interior side curtains
        span(group, w0, w1, yb + SILL, yb + HEAD, zMid - 0.012, zMid + 0.012, windowGlassMat);
        const curtain = (i + storey + (side === 1 ? 1 : 0)) % 2 === 0 ? curtainAMat : curtainBMat;
        const zCurtain = zIn - side * 0.07;
        span(group, w0 - 0.06, w0 + 0.24, yb + SILL - 0.08, yb + HEAD + 0.1, zCurtain - 0.025, zCurtain + 0.025, curtain);
        span(group, w1 - 0.24, w1 + 0.06, yb + SILL - 0.08, yb + HEAD + 0.1, zCurtain - 0.025, zCurtain + 0.025, curtain);
        span(group, w0 - 0.1, w1 + 0.1, yb + HEAD + 0.1, yb + HEAD + 0.14, zCurtain - 0.02, zCurtain + 0.02, steelMat);
        // Split-AC outdoor condenser mounted 0.00m FLUSH against outer wall `zOut` with steel L-brackets
        const zAc = zOut + side * 0.16;
        span(group, w1 - 0.78, w1 - 0.02, yb + 0.32, yb + 0.86, zAc - 0.16, zAc + 0.16, whiteMat);
        span(group, w1 - 0.62, w1 - 0.18, yb + 0.4, yb + 0.78, zAc + side * 0.161, zAc + side * 0.17, steelMat);
        span(group, w1 - 0.74, w1 - 0.06, yb + 0.27, yb + 0.32, zOut, zAc + side * 0.17, steelMat);
        for (const bx of [w1 - 0.68, w1 - 0.12]) {
          span(group, bx - 0.025, bx + 0.025, yb + 0.12, yb + 0.32, zOut, zOut + side * 0.03, steelMat);
        }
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
  // 3 Front Bedrooms West door-wall along frontRoomsWestSx (-54.15) facing the interior N-S Hallway (ALL 3 open & accessible!)
  for (const storey of [0, 1] as const) {
    const yb = storey === 0 ? Y2 : Y3;
    const yt = yb + H_CEIL;
    const x0 = P.frontRoomsWestSx - T / 2;
    const x1 = P.frontRoomsWestSx + T / 2;
    const frontRooms = KOST_NSP_ROOMS.filter((r) => r.storey === storey && r.kind === 'front').sort(
      (a, b) => a.minZ - b.minZ
    );
    let curZ = Z.northWall;
    for (const fr of frontRooms) {
      if (fr.door.wall !== 'west') continue;
      const dMin = fr.door.minZ;
      const dMax = fr.door.maxZ;
      if (dMin > curZ) span(group, x0, x1, yb, yt, curZ, dMin, corridorWallMat);
      span(group, x0, x1, yb + P.doorH, yt, dMin, dMax, corridorWallMat);
      // Door frame & open wooden door leaf swung neatly inward (+X) along the South jamb
      span(group, x0 - 0.02, x1 + 0.02, yb, yb + P.doorH + 0.05, dMin - 0.04, dMin + 0.03, doorFrameMat);
      span(group, x0 - 0.02, x1 + 0.02, yb, yb + P.doorH + 0.05, dMax - 0.03, dMax + 0.04, doorFrameMat);
      span(group, x0 - 0.02, x1 + 0.02, yb + P.doorH, yb + P.doorH + 0.06, dMin - 0.04, dMax + 0.04, doorFrameMat);
      const leafZ = fr.compactNightstand ? dMin + 0.04 : dMax - 0.04;
      span(group, x1 + 0.02, x1 + 0.02 + P.doorW - 0.06, yb, yb + P.doorH, leafZ - 0.02, leafZ + 0.02, doorWoodMat);
      span(group, x1 + 0.68, x1 + 0.78, yb + 0.98, yb + 1.06, leafZ - 0.05, leafZ + 0.05, alumMat);
      signPlane(group, numberRect(fr.number), 0.23, 0.14, x0 - 0.014, yb + 1.62, dMin - 0.18, -Math.PI / 2);
      curZ = dMax;
    }
    if (curZ < Z.southWall) span(group, x0, x1, yb, yt, curZ, Z.southWall, corridorWallMat);
    // Interior partition walls separating the 3 front bedrooms
    for (const pz of KOST_NSP_FRONT_PARTITIONS_Z) {
      span(group, P.frontRoomsWestSx, P.eastSx, yb, yt, pz - T / 2, pz + T / 2, roomWallMat);
    }
  }

  // =============================================================================================
  // 4. CORRIDORS ON BOTH LANTAI 2 (ROOMS 01-11) & LANTAI 3 (ROOMS 12-22)
  // =============================================================================================
  const buildFloorCorridor = (storey: 0 | 1) => {
    const yb = storey === 0 ? Y2 : Y3;
    const yt = yb + H_CEIL;
    const roomNumOffset = storey === 0 ? 0 : 11;

    // Partition walls separating adjacent back-row rooms (3 partitions per side)
    for (let i = 1; i < P.roomsPerSide; i += 1) {
      const px = P.roomsEastSx - i * P.roomW;
      span(group, px - T / 2, px + T / 2, yb, yt, Z.northWall, Z.corridorMin, roomWallMat);
      span(group, px - T / 2, px + T / 2, yb, yt, Z.corridorMax, Z.southWall, roomWallMat);
    }

    for (const side of [-1, 1] as const) {
      const zLine = side === -1 ? Z.corridorMin : Z.corridorMax;
      const z0 = zLine - T / 2;
      const z1 = zLine + T / 2;
      span(group, P.westSx, P.roomsWestSx, yb, yt, z0, z1, corridorWallMat);
      for (let i = 0; i < P.roomsPerSide; i += 1) {
        const { east, west } = kostNspRoomSx(i);
        const dEast = east - 0.35;
        const dWest = dEast - P.doorW;
        const number = roomNumOffset + (side === -1 ? i + 1 : P.roomsPerSide + i + 1);
        span(group, dEast, east, yb, yt, z0, z1, corridorWallMat);
        span(group, west, dWest, yb, yt, z0, z1, corridorWallMat);
        span(group, dWest, dEast, yb + P.doorH, yt, z0, z1, corridorWallMat);
        // Door frame & open wooden door leaf swung neatly inward against each room's East wall
        span(group, dEast - 0.03, dEast + 0.04, yb, yb + P.doorH + 0.05, z0 - 0.02, z1 + 0.02, doorFrameMat);
        span(group, dWest - 0.04, dWest + 0.03, yb, yb + P.doorH + 0.05, z0 - 0.02, z1 + 0.02, doorFrameMat);
        span(group, dWest - 0.04, dEast + 0.04, yb + P.doorH, yb + P.doorH + 0.06, z0 - 0.02, z1 + 0.02, doorFrameMat);
        const zCorr = zLine - side * (T / 2 + 0.012);
        span(group, dEast - 0.06, dEast - 0.02, yb, yb + P.doorH, zLine + side * 0.06, zLine + side * (0.06 + P.doorW - 0.04), doorWoodMat);
        span(group, dEast - 0.1, dEast - 0.06, yb + 0.98, yb + 1.06, zLine + side * 0.78, zLine + side * 0.86, alumMat);
        signPlane(group, numberRect(number), 0.23, 0.14, dEast + 0.18, yb + 1.62, zCorr, side === -1 ? 0 : Math.PI);
      }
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
  // 5. ALL 22 FURNISHED ACCESSIBLE KOST ROOMS (LANTAI 2: 01-11 & LANTAI 3: 12-22)
  // =============================================================================================
  const buildFurnishedRoom = (r: KostNspRoomDef) => {
    const room = new THREE.Group();
    room.name = `KostNspRoom${String(r.number).padStart(2, '0')}`;
    group.add(room);

    const yb = r.floorOffset;
    const yt = yb + H_CEIL;
    const roomBlanketMat = blanketPalette[(r.number - 1) % blanketPalette.length];
    const roomRugMat = rugPalette[(r.number - 1) % rugPalette.length];

    // Timber-look floor & warm ceiling lamp
    span(room, r.westSx + T / 2, r.eastSx - T / 2, yb, yb + 0.012, r.minZ + T / 2, r.maxZ - T / 2, roomFloorMat);
    const cx = (r.westSx + r.eastSx) / 2;
    const cz = (r.minZ + r.maxZ) / 2;
    span(room, cx - 0.2, cx + 0.2, yt - 0.045, yt - 0.005, cz - 0.2, cz + 0.2, lampMat);

    // Bed (headboard oriented cleanly toward the room's back/side wall)
    const B = r.bed;
    const bedW = B.maxSx - B.minSx;
    const bedD = B.maxZ - B.minZ;
    span(room, B.minSx, B.maxSx, yb, yb + 0.3, B.minZ, B.maxZ, bedWoodMat);
    span(room, B.minSx + 0.03, B.maxSx - 0.03, yb + 0.3, yb + 0.5, B.minZ + 0.05, B.maxZ - 0.05, mattressMat);
    if (bedD >= bedW) {
      // North-South oriented bed (North rooms, South rooms, & compact North Front Bay)
      const headAtMinZ = r.kind !== 'south';
      if (headAtMinZ) {
        span(room, B.minSx, B.maxSx, yb + 0.3, yb + 0.85, B.minZ, B.minZ + 0.06, bedWoodMat);
        span(room, B.minSx + 0.14, B.maxSx - 0.14, yb + 0.5, yb + 0.62, B.minZ + 0.12, B.minZ + 0.5, pillowMat);
        span(room, B.minSx + 0.03, B.maxSx - 0.03, yb + 0.5, yb + 0.56, B.minZ + 0.72, B.maxZ - 0.05, roomBlanketMat);
      } else {
        span(room, B.minSx, B.maxSx, yb + 0.3, yb + 0.85, B.maxZ - 0.06, B.maxZ, bedWoodMat);
        span(room, B.minSx + 0.14, B.maxSx - 0.14, yb + 0.5, yb + 0.62, B.maxZ - 0.5, B.maxZ - 0.12, pillowMat);
        span(room, B.minSx + 0.03, B.maxSx - 0.03, yb + 0.5, yb + 0.56, B.minZ + 0.05, B.maxZ - 0.72, roomBlanketMat);
      }
    } else {
      // East-West oriented bed (Front Bay 1 & Bay 2, headboard against East wall)
      span(room, B.maxSx - 0.06, B.maxSx, yb + 0.3, yb + 0.85, B.minZ, B.maxZ, bedWoodMat);
      span(room, B.maxSx - 0.5, B.maxSx - 0.12, yb + 0.5, yb + 0.62, B.minZ + 0.14, B.maxZ - 0.14, pillowMat);
      span(room, B.minSx + 0.05, B.maxSx - 0.72, yb + 0.5, yb + 0.56, B.minZ + 0.03, B.maxZ - 0.03, roomBlanketMat);
    }

    // Study desk (or compact bedside nightstand) + laptop & books
    const D = r.desk;
    const deskTop = r.compactNightstand ? 0.56 : 0.74;
    span(room, D.minSx, D.maxSx, yb + deskTop - 0.04, yb + deskTop, D.minZ, D.maxZ, deskMat);
    for (const x of [D.minSx + 0.03, D.maxSx - 0.07]) {
      span(room, x, x + 0.04, yb, yb + deskTop - 0.04, D.minZ + 0.03, D.maxZ - 0.03, deskMat);
    }
    const lx = (D.minSx + D.maxSx) / 2;
    const lz = (D.minZ + D.maxZ) / 2;
    span(room, lx - 0.16, lx + 0.16, yb + deskTop, yb + deskTop + 0.015, lz - 0.1, lz + 0.1, laptopMat);
    const lidZ = r.kind === 'south' ? lz + 0.09 : lz - 0.09;
    const lid = span(room, lx - 0.16, lx + 0.16, yb + deskTop + 0.015, yb + deskTop + 0.22, lidZ - 0.008, lidZ + 0.008, laptopMat);
    lid.rotation.x = r.kind === 'south' ? 0.18 : -0.18;
    const scr = span(room, lx - 0.14, lx + 0.14, yb + deskTop + 0.03, yb + deskTop + 0.2, lidZ + (r.kind === 'south' ? -0.009 : 0.009), lidZ + (r.kind === 'south' ? -0.013 : 0.013), screenMat);
    scr.rotation.x = r.kind === 'south' ? 0.18 : -0.18;
    if (!r.compactNightstand) {
      span(room, D.minSx + 0.06, D.minSx + 0.26, yb + deskTop, yb + deskTop + 0.06, D.minZ + 0.08, D.minZ + 0.34, blanketMat);
      span(room, D.minSx + 0.08, D.minSx + 0.26, yb + deskTop + 0.06, yb + deskTop + 0.1, D.minZ + 0.1, D.minZ + 0.32, redMat);
      // Desk chair tucked neatly in front of desk (clear of spawn point)
      const chairZ = r.kind === 'south' ? D.minZ - 0.28 : D.maxZ + 0.28;
      span(room, lx - 0.18, lx + 0.18, yb + 0.43, yb + 0.47, chairZ - 0.18, chairZ + 0.18, doorWoodMat);
      const backZ = r.kind === 'south' ? chairZ - 0.16 : chairZ + 0.16;
      span(room, lx - 0.18, lx + 0.18, yb + 0.47, yb + 0.86, backZ - 0.02, backZ + 0.02, doorWoodMat);
      for (const [dx, dz] of [
        [-0.15, -0.15],
        [0.15, -0.15],
        [-0.15, 0.15],
        [0.15, 0.15],
      ] as const) {
        span(room, lx + dx - 0.018, lx + dx + 0.018, yb, yb + 0.43, chairZ + dz - 0.018, chairZ + dz + 0.018, steelMat);
      }
    }

    // Two-door wardrobe + storage bag on top + wall mirror
    const W = r.wardrobe;
    span(room, W.minSx, W.maxSx, yb, yb + 1.9, W.minZ, W.maxZ, bedWoodMat);
    const wFaceX = r.kind === 'front' ? W.maxSx + 0.008 : W.minSx - 0.008;
    span(room, wFaceX - 0.004, wFaceX + 0.004, yb + 0.08, yb + 1.86, (W.minZ + W.maxZ) / 2 - 0.006, (W.minZ + W.maxZ) / 2 + 0.006, doorFrameMat);
    span(room, W.minSx + 0.05, W.maxSx - 0.05, yb + 1.9, yb + 2.1, W.minZ + 0.06, W.maxZ - 0.06, bagMat);
    if (r.kind !== 'front') {
      const mZ0 = r.kind === 'north' ? W.maxZ + 0.12 : W.minZ - 0.52;
      span(room, r.eastSx - T / 2 - 0.02, r.eastSx - T / 2, yb + 0.9, yb + 1.75, mZ0, mZ0 + 0.4, mirrorMat);
    }

    // Indoor Split-AC unit mounted 0.00m FLUSH against each room's exterior wall
    if (r.kind === 'north') {
      const acX = (D.minSx + D.maxSx) / 2;
      span(room, acX - 0.42, acX + 0.42, yb + 2.4, yb + 2.68, r.minZ, r.minZ + 0.19, whiteMat);
      span(room, acX - 0.38, acX + 0.38, yb + 2.4, yb + 2.43, r.minZ + 0.15, r.minZ + 0.195, alumMat);
    } else if (r.kind === 'south') {
      const acX = (D.minSx + D.maxSx) / 2;
      span(room, acX - 0.42, acX + 0.42, yb + 2.4, yb + 2.68, r.maxZ - 0.19, r.maxZ, whiteMat);
      span(room, acX - 0.38, acX + 0.38, yb + 2.4, yb + 2.43, r.maxZ - 0.195, r.maxZ - 0.15, alumMat);
    } else {
      // Front rooms: indoor Split-AC mounted flush on the East exterior wall above the balcony window
      const acZ = (r.minZ + r.maxZ) / 2;
      span(room, r.eastSx - 0.19, r.eastSx, yb + 2.44, yb + 2.72, acZ - 0.4, acZ + 0.4, whiteMat);
      span(room, r.eastSx - 0.195, r.eastSx - 0.15, yb + 2.44, yb + 2.47, acZ - 0.36, acZ + 0.36, alumMat);
    }

    // Floor rug centered under the room's spawn spot
    span(room, r.spawn.sx - 0.42, r.spawn.sx + 0.42, yb + 0.012, yb + 0.022, r.spawn.z - 0.38, r.spawn.z + 0.38, roomRugMat);
  };

  for (const r of KOST_NSP_ROOMS) {
    buildFurnishedRoom(r);
  }

  const dispose = () => {
    geometries.forEach((g) => g.dispose());
    materials.forEach((m) => m.dispose());
    textures.forEach((t) => t.dispose());
  };

  return { group, dispose };
}
