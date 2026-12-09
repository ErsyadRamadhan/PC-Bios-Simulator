import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {
  BANDUNG_DUMMY_BUILDINGS,
  BANDUNG_NODES,
  BANDUNG_ROADBLOCKS,
  BANDUNG_ROADS,
  BANDUNG_ROAD_SEGMENTS,
  type BandungNodeId,
} from './BandungRoadNetwork';
import { COURTYARD_UPPER_Y } from './labLayout';
import { freezeStaticTransforms } from './scenePerfUtils';

export interface BandungCityMapHandle {
  group: THREE.Group;
  dispose: () => void;
}

function makeCanvas(w: number, h: number): {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
} | null {
  if (typeof document === 'undefined' || /jsdom/i.test(navigator.userAgent || '')) return null;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  return { canvas, ctx };
}

function createBandungAsphaltTexture(): THREE.CanvasTexture | null {
  const c = makeCanvas(256, 256);
  if (!c) return null;
  const { canvas, ctx } = c;
  ctx.fillStyle = '#585a56';
  ctx.fillRect(0, 0, 256, 256);

  // Subtle tire-wear tracks
  for (const tx of [56, 200]) {
    const grad = ctx.createLinearGradient(tx - 28, 0, tx + 28, 0);
    grad.addColorStop(0, 'rgba(36, 38, 40, 0)');
    grad.addColorStop(0.5, 'rgba(36, 38, 40, 0.24)');
    grad.addColorStop(1, 'rgba(36, 38, 40, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(tx - 28, 0, 56, 256);
  }

  // Deterministic mineral aggregate grain
  let s = 918273;
  const rng = () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 0xffffffff;
  };
  for (let i = 0; i < 6000; i += 1) {
    const x = Math.floor(rng() * 256);
    const y = Math.floor(rng() * 256);
    const v = 64 + Math.floor(rng() * 52);
    ctx.fillStyle = `rgb(${v + 2}, ${v + 1}, ${v - 2})`;
    ctx.fillRect(x, y, 1, 1);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

function createDummyBuildingFacadeTexture(): THREE.CanvasTexture | null {
  const c = makeCanvas(256, 256);
  if (!c) return null;
  const { canvas, ctx } = c;

  ctx.fillStyle = '#e5e2dc';
  ctx.fillRect(0, 0, 256, 256);

  // Clean horizontal floor slab bands + subtle recessed architectural windows
  const floors = 4;
  const floorH = 256 / floors;
  for (let f = 0; f < floors; f += 1) {
    const y0 = f * floorH;
    // Floor cornice shadow line
    ctx.fillStyle = 'rgba(70, 74, 82, 0.22)';
    ctx.fillRect(0, y0, 256, 4);
    // Recessed clean window bays
    for (let col = 0; col < 4; col += 1) {
      const wx = 12 + col * 62;
      const wy = y0 + 16;
      ctx.fillStyle = '#475569';
      ctx.fillRect(wx, wy, 42, 30);
      ctx.fillStyle = 'rgba(148, 163, 184, 0.35)';
      ctx.fillRect(wx + 2, wy + 2, 38, 10);
      ctx.strokeStyle = 'rgba(30, 41, 59, 0.45)';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(wx, wy, 42, 30);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

function createStreetSignTexture(
  title: string,
  subtitle = 'KOTA BANDUNG',
  bgColor = '#0b6b3a'
): THREE.CanvasTexture | null {
  const c = makeCanvas(512, 160);
  if (!c) return null;
  const { canvas, ctx } = c;

  ctx.fillStyle = bgColor;
  ctx.fillRect(0, 0, 512, 160);
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 8;
  ctx.strokeRect(10, 10, 492, 140);

  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 42px Arial, sans-serif';
  ctx.fillText(title, 256, 68, 460);

  ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
  ctx.font = '600 22px Arial, sans-serif';
  ctx.fillText(subtitle, 256, 118, 440);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

function createBarrierStripeTexture(): THREE.CanvasTexture | null {
  const c = makeCanvas(256, 64);
  if (!c) return null;
  const { canvas, ctx } = c;
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(0, 0, 256, 64);
  ctx.fillStyle = '#dc2626';
  for (let x = -64; x < 320; x += 48) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x + 24, 0);
    ctx.lineTo(x + 48, 64);
    ctx.lineTo(x + 24, 64);
    ctx.closePath();
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.repeat.set(3, 1);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Builds a flat upward-facing quad strip (`y` constant) along `(ax, az) -> (bx, bz)`
 * with perpendicular lateral offsets `[latMin, latMax]` relative to segment left normal `(normX, normZ)`.
 */
function buildSegmentRibbonGeo(
  ax: number,
  az: number,
  bx: number,
  bz: number,
  normX: number,
  normZ: number,
  latMin: number,
  latMax: number,
  y: number,
  uvLengthScale = 12
): THREE.BufferGeometry {
  const len = Math.hypot(bx - ax, bz - az);
  const vMax = len / Math.max(0.5, uvLengthScale);

  const p0x = ax + normX * latMin;
  const p0z = az + normZ * latMin;
  const p1x = ax + normX * latMax;
  const p1z = az + normZ * latMax;
  const p2x = bx + normX * latMax;
  const p2z = bz + normZ * latMax;
  const p3x = bx + normX * latMin;
  const p3z = bz + normZ * latMin;

  // Two CCW triangles facing +Y
  const positions = new Float32Array([
    p0x, y, p0z,
    p2x, y, p2z,
    p1x, y, p1z,
    p0x, y, p0z,
    p3x, y, p3z,
    p2x, y, p2z,
  ]);
  const normals = new Float32Array([
    0, 1, 0,
    0, 1, 0,
    0, 1, 0,
    0, 1, 0,
    0, 1, 0,
    0, 1, 0,
  ]);
  const uvs = new Float32Array([
    0, 0,
    1, vMax,
    1, 0,
    0, 0,
    0, vMax,
    1, vMax,
  ]);

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  return geo;
}

/**
 * Builds a raised 3D box-extruded sidewalk strip (top face + inner road-facing curb skirt)
 * along `(ax, az) -> (bx, bz)` from `latMin` to `latMax`.
 */
function buildSidewalkStripGeo(
  ax: number,
  az: number,
  bx: number,
  bz: number,
  normX: number,
  normZ: number,
  latMin: number,
  latMax: number,
  bottomY: number,
  topY: number
): THREE.BufferGeometry {
  const top = buildSegmentRibbonGeo(ax, az, bx, bz, normX, normZ, latMin, latMax, topY, 6);
  // Curb face on the road-facing edge (whichever of latMin/latMax is closer to 0)
  const curbLat = Math.abs(latMin) < Math.abs(latMax) ? latMin : latMax;
  const sign = curbLat >= 0 ? -1 : 1;
  const c0x = ax + normX * curbLat;
  const c0z = az + normZ * curbLat;
  const c1x = bx + normX * curbLat;
  const c1z = bz + normZ * curbLat;

  const sidePositions =
    sign > 0
      ? new Float32Array([
          c0x, bottomY, c0z,
          c1x, bottomY, c1z,
          c1x, topY, c1z,
          c0x, bottomY, c0z,
          c1x, topY, c1z,
          c0x, topY, c0z,
        ])
      : new Float32Array([
          c0x, bottomY, c0z,
          c1x, topY, c1z,
          c1x, bottomY, c1z,
          c0x, bottomY, c0z,
          c0x, topY, c0z,
          c1x, topY, c1z,
        ]);
  const nx = normX * sign;
  const nz = normZ * sign;
  const sideNormals = new Float32Array([
    nx, 0, nz,
    nx, 0, nz,
    nx, 0, nz,
    nx, 0, nz,
    nx, 0, nz,
    nx, 0, nz,
  ]);
  const sideUvs = new Float32Array([0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1]);
  const sideGeo = new THREE.BufferGeometry();
  sideGeo.setAttribute('position', new THREE.BufferAttribute(sidePositions, 3));
  sideGeo.setAttribute('normal', new THREE.BufferAttribute(sideNormals, 3));
  sideGeo.setAttribute('uv', new THREE.BufferAttribute(sideUvs, 2));

  const merged = mergeGeometries([top, sideGeo], false);
  top.dispose();
  sideGeo.dispose();
  return merged ?? new THREE.BufferGeometry();
}

/**
 * Builds the real-life scaled Bandung Dago–Dipati Ukur road network, sidewalks,
 * intersection aprons, Indonesian street signs, map boundary roadblocks, streetlights,
 * roadside trees, and clean instanced architectural dummy buildings (< 25 draw calls total).
 */
export function buildBandungCityMap(): BandungCityMapHandle {
  const group = new THREE.Group();
  group.name = 'BandungCityRoadNetwork';

  const geos: THREE.BufferGeometry[] = [];
  const mats: THREE.Material[] = [];
  const texs: THREE.Texture[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geos.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    mats.push(m);
    return m;
  };
  const trackTex = <T extends THREE.Texture>(t: T | null): T | null => {
    if (t) texs.push(t);
    return t;
  };

  const ROAD_Y = COURTYARD_UPPER_Y; // 1.18m exact match with existing Jl. Dipati Ukur
  const SIDEWALK_Y = COURTYARD_UPPER_Y + 0.08; // 1.26m exact match with existing sidewalks
  const BASE_GROUND_Y = COURTYARD_UPPER_Y - 0.14; // 1.04m clean backing under roads & dummy blocks

  // =========================================================================
  // 1. CITY BASE GROUND SLABS (4 non-overlapping tiles leaving exact cutout
  //    for existing Kampus Dago y=0 courtyard, -0.5m Lab & -1.4m UNIKOM basement!)
  // =========================================================================
  const groundMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x626b5c,
      roughness: 0.96,
      metalness: 0.0,
    })
  );
  const MAP_MIN_X = -260;
  const MAP_MAX_X = 780;
  const MAP_MIN_Z = -1380;
  const MAP_MAX_Z = 280;
  const CUT_MIN_X = -102;
  const CUT_MAX_X = 50;
  const CUT_MIN_Z = -272;
  const CUT_MAX_Z = 84;

  const groundSlabs: Array<[number, number, number, number]> = [
    // South of cutout (UNPAD, Hasanudin, Teuku Umar, southern Dipati Ukur)
    [MAP_MIN_X, MAP_MAX_X, MAP_MIN_Z, CUT_MIN_Z],
    // North of cutout (Simpang Dago north)
    [MAP_MIN_X, MAP_MAX_X, CUT_MAX_Z, MAP_MAX_Z],
    // East of cutout (behind UNIKOM & Betuah)
    [MAP_MIN_X, CUT_MIN_X, CUT_MIN_Z, CUT_MAX_Z],
    // West of cutout (Jl. Ir. H. Juanda & Jl. Raden Patah west)
    [CUT_MAX_X, MAP_MAX_X, CUT_MIN_Z, CUT_MAX_Z],
  ];
  const groundParts: THREE.BufferGeometry[] = [];
  for (const [x0, x1, z0, z1] of groundSlabs) {
    const w = x1 - x0;
    const d = z1 - z0;
    const g = new THREE.PlaneGeometry(w, d);
    g.rotateX(-Math.PI / 2);
    g.translate((x0 + x1) * 0.5, BASE_GROUND_Y, (z0 + z1) * 0.5);
    groundParts.push(g);
  }
  const mergedGround = mergeGeometries(groundParts, false);
  for (const g of groundParts) g.dispose();
  if (mergedGround) {
    trackGeo(mergedGround);
    const groundMesh = new THREE.Mesh(mergedGround, groundMat);
    groundMesh.name = 'BandungCityBaseGround';
    groundMesh.receiveShadow = true;
    group.add(groundMesh);
  }

  // =========================================================================
  // 2. ROAD ASPHALT RIBBONS, INTERSECTION APRONS, MARKINGS & SIDEWALKS
  // =========================================================================
  const asphaltTex = trackTex(createBandungAsphaltTexture());
  const asphaltMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: asphaltTex ? 0xffffff : 0x585a56,
      map: asphaltTex ?? undefined,
      roughness: 0.88,
      metalness: 0.04,
    })
  );
  const sidewalkMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xa6a9ad,
      roughness: 0.9,
      metalness: 0.02,
    })
  );
  const yellowLineMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xf4c430,
      roughness: 0.65,
      metalness: 0.02,
      polygonOffset: true,
      polygonOffsetFactor: -2,
    })
  );
  const whiteLineMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xe8edf2,
      roughness: 0.65,
      metalness: 0.02,
      polygonOffset: true,
      polygonOffsetFactor: -2,
    })
  );

  // Track max road half-width meeting at each node so junction aprons & sidewalk trims fit 1:1
  const nodeMaxHalfWidth = new Map<BandungNodeId, number>();
  const nodeHasNewRoad = new Set<BandungNodeId>();
  const nodeDegree = new Map<BandungNodeId, number>();
  for (const seg of BANDUNG_ROAD_SEGMENTS) {
    for (const nid of [seg.fromNodeId, seg.toNodeId]) {
      nodeMaxHalfWidth.set(nid, Math.max(nodeMaxHalfWidth.get(nid) ?? 0, seg.halfWidth));
      nodeDegree.set(nid, (nodeDegree.get(nid) ?? 0) + 1);
      if (!seg.isExistingDetailed) nodeHasNewRoad.add(nid);
    }
  }

  const asphaltParts: THREE.BufferGeometry[] = [];
  const apronParts: THREE.BufferGeometry[] = [];
  const sidewalkParts: THREE.BufferGeometry[] = [];
  const yellowLineParts: THREE.BufferGeometry[] = [];
  const whiteLineParts: THREE.BufferGeometry[] = [];

  for (const road of BANDUNG_ROADS) {
    if (road.isExistingDetailed) continue;
    for (let i = 0; i + 1 < road.nodeIds.length; i += 1) {
      const nA = BANDUNG_NODES[road.nodeIds[i]];
      const nB = BANDUNG_NODES[road.nodeIds[i + 1]];
      const dx = nB.x - nA.x;
      const dz = nB.z - nA.z;
      const len = Math.hypot(dx, dz);
      if (len < 0.5) continue;
      const dirX = dx / len;
      const dirZ = dz / len;
      const normX = -dirZ;
      const normZ = dirX;
      const hw = road.width * 0.5;

      // Full continuous asphalt ribbon
      asphaltParts.push(
        buildSegmentRibbonGeo(nA.x, nA.z, nB.x, nB.z, normX, normZ, -hw, hw, ROAD_Y, 12)
      );

      // Clip sidewalks cleanly outside intersection radii so curbs NEVER cross intersecting streets
      const trimA = (nodeDegree.get(nA.id) ?? 1) >= 2 ? (nodeMaxHalfWidth.get(nA.id) ?? hw) + 1.4 : 0;
      const trimB = (nodeDegree.get(nB.id) ?? 1) >= 2 ? (nodeMaxHalfWidth.get(nB.id) ?? hw) + 1.4 : 0;
      if (len > trimA + trimB + 2.0) {
        const sax = nA.x + dirX * trimA;
        const saz = nA.z + dirZ * trimA;
        const sbx = nB.x - dirX * trimB;
        const sbz = nB.z - dirZ * trimB;
        const sw = road.sidewalkWidth;
        sidewalkParts.push(
          buildSidewalkStripGeo(sax, saz, sbx, sbz, normX, normZ, hw, hw + sw, ROAD_Y - 0.04, SIDEWALK_Y)
        );
        sidewalkParts.push(
          buildSidewalkStripGeo(sax, saz, sbx, sbz, normX, normZ, -(hw + sw), -hw, ROAD_Y - 0.04, SIDEWALK_Y)
        );

        // Lane markings along trimmed segment
        if (road.dividerStyle === 'DOUBLE_YELLOW') {
          yellowLineParts.push(
            buildSegmentRibbonGeo(sax, saz, sbx, sbz, normX, normZ, -0.22, -0.07, ROAD_Y + 0.012, 10)
          );
          yellowLineParts.push(
            buildSegmentRibbonGeo(sax, saz, sbx, sbz, normX, normZ, 0.07, 0.22, ROAD_Y + 0.012, 10)
          );
          // Crisp white shoulder lines
          whiteLineParts.push(
            buildSegmentRibbonGeo(sax, saz, sbx, sbz, normX, normZ, hw - 0.35, hw - 0.2, ROAD_Y + 0.012, 10)
          );
          whiteLineParts.push(
            buildSegmentRibbonGeo(sax, saz, sbx, sbz, normX, normZ, -(hw - 0.2), -(hw - 0.35), ROAD_Y + 0.012, 10)
          );
        } else if (road.dividerStyle === 'DASHED_WHITE') {
          const innerLen = Math.hypot(sbx - sax, sbz - saz);
          const dashStep = 6.5;
          const dashLen = 2.8;
          for (let d = 1.5; d + dashLen < innerLen - 1.5; d += dashStep) {
            const d0x = sax + dirX * d;
            const d0z = saz + dirZ * d;
            const d1x = sax + dirX * (d + dashLen);
            const d1z = saz + dirZ * (d + dashLen);
            whiteLineParts.push(
              buildSegmentRibbonGeo(d0x, d0z, d1x, d1z, normX, normZ, -0.09, 0.09, ROAD_Y + 0.012, 4)
            );
          }
        }
      }
    }
  }

  // Smooth intersection asphalt apron discs sealing all curves & T/X/Y junctions (2mm below ribbon -> zero Z-fighting)
  for (const nid of nodeHasNewRoad) {
    const n = BANDUNG_NODES[nid];
    const r = (nodeMaxHalfWidth.get(nid) ?? 4.5) * 1.12;
    const disc = new THREE.CircleGeometry(r, 18);
    disc.rotateX(-Math.PI / 2);
    disc.translate(n.x, ROAD_Y - 0.003, n.z);
    apronParts.push(disc);
  }

  // Zebra crossings at major junctions
  const zebraNodes: readonly BandungNodeId[] = [
    'SIMPANG_DAGO',
    'DU_BEBEK_ALI',
    'DU_HASANUDIN',
    'JUANDA_TU',
    'JUANDA_HASANUDIN',
    'SIMPANG_DU_SEL',
  ];
  for (const nid of zebraNodes) {
    const seg = BANDUNG_ROAD_SEGMENTS.find(
      (s) => !s.isExistingDetailed && (s.fromNodeId === nid || s.toNodeId === nid)
    );
    if (!seg) continue;
    const n = BANDUNG_NODES[nid];
    const sign = seg.fromNodeId === nid ? 1 : -1;
    const cx = n.x + seg.dirX * sign * (seg.halfWidth + 2.6);
    const cz = n.z + seg.dirZ * sign * (seg.halfWidth + 2.6);
    const stripes = Math.max(4, Math.floor((seg.width - 1.4) / 1.15));
    for (let k = 0; k < stripes; k += 1) {
      const lat = -seg.halfWidth + 0.9 + k * 1.15;
      whiteLineParts.push(
        buildSegmentRibbonGeo(
          cx - seg.dirX * 1.4,
          cz - seg.dirZ * 1.4,
          cx + seg.dirX * 1.4,
          cz + seg.dirZ * 1.4,
          seg.normX,
          seg.normZ,
          lat,
          lat + 0.52,
          ROAD_Y + 0.014,
          4
        )
      );
    }
  }

  const addMergedMesh = (
    parts: THREE.BufferGeometry[],
    mat: THREE.Material,
    name: string,
    receiveShadow = true
  ) => {
    if (parts.length === 0) return;
    const merged = mergeGeometries(parts, false);
    for (const p of parts) p.dispose();
    if (!merged) return;
    trackGeo(merged);
    const mesh = new THREE.Mesh(merged, mat);
    mesh.name = name;
    mesh.receiveShadow = receiveShadow;
    mesh.castShadow = false;
    group.add(mesh);
  };

  addMergedMesh(asphaltParts, asphaltMat, 'BandungRoadsAsphaltMesh', true);
  addMergedMesh(apronParts, asphaltMat, 'BandungJunctionApronsMesh', true);
  addMergedMesh(sidewalkParts, sidewalkMat, 'BandungSidewalksMesh', true);
  addMergedMesh(yellowLineParts, yellowLineMat, 'BandungYellowMarkingsMesh', false);
  addMergedMesh(whiteLineParts, whiteLineMat, 'BandungWhiteMarkingsMesh', false);

  // =========================================================================
  // 3. INSTANCED ARCHITECTURAL DUMMY BUILDINGS (2 DRAW CALLS FOR 250+ BLOCKS!)
  // =========================================================================
  if (BANDUNG_DUMMY_BUILDINGS.length > 0) {
    const facadeTex = trackTex(createDummyBuildingFacadeTexture());
    const bodyGeo = trackGeo(new THREE.BoxGeometry(1, 1, 1));
    const roofGeo = trackGeo(new THREE.BoxGeometry(1.03, 1, 1.03));
    const bodyMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        map: facadeTex ?? undefined,
        roughness: 0.85,
        metalness: 0.05,
      })
    );
    const roofMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        roughness: 0.9,
        metalness: 0.06,
      })
    );

    const count = BANDUNG_DUMMY_BUILDINGS.length;
    const bodyInst = new THREE.InstancedMesh(bodyGeo, bodyMat, count);
    bodyInst.name = 'BandungDummyBuildingsBody';
    bodyInst.receiveShadow = true;
    bodyInst.castShadow = false;
    bodyInst.frustumCulled = false;

    const roofInst = new THREE.InstancedMesh(roofGeo, roofMat, count);
    roofInst.name = 'BandungDummyBuildingsRoof';
    roofInst.receiveShadow = true;
    roofInst.castShadow = false;
    roofInst.frustumCulled = false;

    const dummyObj = new THREE.Object3D();
    const tmpColor = new THREE.Color();

    for (let i = 0; i < count; i += 1) {
      const b = BANDUNG_DUMMY_BUILDINGS[i];
      dummyObj.position.set(b.cx, BASE_GROUND_Y + b.height * 0.5, b.cz);
      dummyObj.rotation.set(0, b.rotY, 0);
      dummyObj.scale.set(b.width, b.height, b.depth);
      dummyObj.updateMatrix();
      bodyInst.setMatrixAt(i, dummyObj.matrix);
      bodyInst.setColorAt(i, tmpColor.setHex(b.colorHex));

      const roofH = b.kind === 'CAMPUS' || b.kind === 'HOSPITAL' ? 0.8 : 0.55;
      dummyObj.position.set(b.cx, BASE_GROUND_Y + b.height + roofH * 0.5, b.cz);
      dummyObj.scale.set(b.width, roofH, b.depth);
      dummyObj.updateMatrix();
      roofInst.setMatrixAt(i, dummyObj.matrix);
      roofInst.setColorAt(i, tmpColor.setHex(b.roofHex));

      // Crisp landmark rooftop identification signboard for major Bandung landmarks
      if (b.label) {
        const bg =
          b.kind === 'HOSPITAL'
            ? '#b91c1c'
            : b.kind === 'CAMPUS'
              ? '#1e3a8a'
              : '#9a3412';
        const sub =
          b.kind === 'HOSPITAL'
            ? 'IGD 24 JAM · JL. IR. H. JUANDA'
            : b.kind === 'CAMPUS'
              ? 'KAMPUS DIPATI UKUR · BANDUNG'
              : 'JL. TEUKU UMAR · DIPATI UKUR';
        const signTex = trackTex(createStreetSignTexture(b.label, sub, bg));
        const signMat = trackMat(
          new THREE.MeshBasicMaterial({
            color: 0xffffff,
            map: signTex ?? undefined,
            side: THREE.DoubleSide,
          })
        );
        const signGeo = trackGeo(new THREE.PlaneGeometry(Math.min(b.width * 0.85, 18), 3.6));
        const signMesh = new THREE.Mesh(signGeo, signMat);
        signMesh.position.set(b.cx, BASE_GROUND_Y + b.height + 2.8, b.cz);
        signMesh.rotation.y = b.rotY;
        group.add(signMesh);
      }
    }

    bodyInst.instanceMatrix.needsUpdate = true;
    roofInst.instanceMatrix.needsUpdate = true;
    if (bodyInst.instanceColor) bodyInst.instanceColor.needsUpdate = true;
    if (roofInst.instanceColor) roofInst.instanceColor.needsUpdate = true;
    group.add(bodyInst, roofInst);
  }

  // =========================================================================
  // 4. CLOSED OUTER STUB ROADBLOCKS ("BATAS AREA MAP")
  // =========================================================================
  const barrierTex = trackTex(createBarrierStripeTexture());
  const barrierMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: barrierTex ?? undefined,
      roughness: 0.72,
    })
  );
  const barrierSignTex = trackTex(
    createStreetSignTexture('BATAS AREA MAP', 'AKSES DITUTUP · BANDUNG LOOP', '#b91c1c')
  );
  const barrierSignMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xffffff,
      map: barrierSignTex ?? undefined,
      side: THREE.DoubleSide,
    })
  );
  const poleMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.45, metalness: 0.65 })
  );

  const barrierGeo = trackGeo(new THREE.BoxGeometry(1.0, 1.05, 0.65));
  const barrierSignGeo = trackGeo(new THREE.PlaneGeometry(4.4, 1.35));
  const barrierPostGeo = trackGeo(new THREE.CylinderGeometry(0.06, 0.06, 2.8, 8));

  for (const rb of BANDUNG_ROADBLOCKS) {
    const rbGroup = new THREE.Group();
    rbGroup.position.set(rb.x, ROAD_Y, rb.z);
    rbGroup.rotation.y = Math.atan2(rb.dirX, rb.dirZ);

    const wall = new THREE.Mesh(barrierGeo, barrierMat);
    wall.scale.set(rb.width, 1, 1);
    wall.position.set(0, 0.525, 0);
    rbGroup.add(wall);

    const postL = new THREE.Mesh(barrierPostGeo, poleMat);
    postL.position.set(-2.0, 1.4, 0);
    const postR = new THREE.Mesh(barrierPostGeo, poleMat);
    postR.position.set(2.0, 1.4, 0);
    const board = new THREE.Mesh(barrierSignGeo, barrierSignMat);
    board.position.set(0, 2.35, 0);
    rbGroup.add(postL, postR, board);

    group.add(rbGroup);
  }

  // =========================================================================
  // 5. INDONESIAN GREEN STREET-NAME SIGNPOSTS AT MAJOR INTERSECTIONS
  // =========================================================================
  const signPoleGeo = trackGeo(new THREE.CylinderGeometry(0.055, 0.065, 3.6, 8));
  const streetSignBoardGeo = trackGeo(new THREE.PlaneGeometry(2.6, 0.82));

  const intersectionSigns: Array<{ nodeId: BandungNodeId; title: string; offsetSign: 1 | -1 }> = [
    { nodeId: 'SIMPANG_DAGO', title: 'SIMPANG DAGO', offsetSign: 1 },
    { nodeId: 'JUANDA_TU', title: 'JL. IR. H. JUANDA', offsetSign: -1 },
    { nodeId: 'JUANDA_HASANUDIN', title: 'JL. HASANUDIN', offsetSign: -1 },
    { nodeId: 'SIMPANG_DU_SEL', title: 'JL. DIPATI UKUR', offsetSign: 1 },
    { nodeId: 'DU_MULTATULI', title: 'JL. MULTATULI', offsetSign: 1 },
    { nodeId: 'DU_SEKELOA', title: 'JL. SEKELOA', offsetSign: -1 },
    { nodeId: 'DU_BEBEK_ALI', title: 'JL. TEUKU UMAR', offsetSign: 1 },
    { nodeId: 'DU_HASANUDIN', title: 'JL. HASANUDIN', offsetSign: 1 },
    { nodeId: 'DU_SINGA', title: 'JL. SINGA PERBANGSA', offsetSign: -1 },
    { nodeId: 'DU_KYAI_LUHUR', title: 'JL. KYAI LUHUR', offsetSign: 1 },
    { nodeId: 'DU_PAGER_GUNUNG', title: 'JL. PAGER GUNUNG', offsetSign: 1 },
    { nodeId: 'DU_KYAI_GEDE', title: 'JL. KYAI GEDE UTAMA', offsetSign: 1 },
    { nodeId: 'RP_MULTATULI', title: 'JL. RADEN PATAH', offsetSign: 1 },
    { nodeId: 'RP_TEUKU_UMAR', title: 'JL. SURYA KENCANA', offsetSign: -1 },
  ];

  for (const spec of intersectionSigns) {
    const n = BANDUNG_NODES[spec.nodeId];
    const seg = BANDUNG_ROAD_SEGMENTS.find(
      (s) => !s.isExistingDetailed && (s.fromNodeId === spec.nodeId || s.toNodeId === spec.nodeId)
    );
    if (!seg) continue;
    const distOut = seg.halfWidth + seg.sidewalkWidth * 0.65;
    const signX = n.x + seg.normX * spec.offsetSign * distOut + seg.dirX * (seg.halfWidth + 2.0);
    const signZ = n.z + seg.normZ * spec.offsetSign * distOut + seg.dirZ * (seg.halfWidth + 2.0);
    const sTex = trackTex(createStreetSignTexture(spec.title, 'BANDUNG', '#0b6b3a'));
    const sMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: 0xffffff,
        map: sTex ?? undefined,
        side: THREE.DoubleSide,
      })
    );
    const pole = new THREE.Mesh(signPoleGeo, poleMat);
    pole.position.set(signX, SIDEWALK_Y + 1.8, signZ);
    const board = new THREE.Mesh(streetSignBoardGeo, sMat);
    board.position.set(signX, SIDEWALK_Y + 3.45, signZ);
    board.rotation.y = Math.atan2(seg.normX, seg.normZ);
    group.add(pole, board);
  }

  // =========================================================================
  // 6. INSTANCED STREETLAMPS & ROADSIDE BANDUNG TREES (4 DRAW CALLS TOTAL!)
  // =========================================================================
  const lampTransforms: Array<{ x: number; z: number; rotY: number }> = [];
  const treeTransforms: Array<{ x: number; z: number; scale: number }> = [];

  for (const seg of BANDUNG_ROAD_SEGMENTS) {
    if (seg.isExistingDetailed || seg.category === 'STUB') continue;
    const lampSpacing = seg.category === 'ARTERIAL' ? 38 : 52;
    const treeSpacing = seg.category === 'ARTERIAL' ? 28 : 38;
    const startTrim = (nodeMaxHalfWidth.get(seg.fromNodeId) ?? seg.halfWidth) + 5.0;
    const endTrim = (nodeMaxHalfWidth.get(seg.toNodeId) ?? seg.halfWidth) + 5.0;
    if (seg.length <= startTrim + endTrim + 10) continue;

    for (let d = startTrim; d < seg.length - endTrim; d += lampSpacing) {
      const side = Math.floor(d / lampSpacing) % 2 === 0 ? 1 : -1;
      const lat = seg.halfWidth + seg.sidewalkWidth * 0.45;
      lampTransforms.push({
        x: seg.ax + seg.dirX * d + seg.normX * side * lat,
        z: seg.az + seg.dirZ * d + seg.normZ * side * lat,
        rotY: Math.atan2(-seg.normX * side, -seg.normZ * side),
      });
    }

    for (let d = startTrim + 8; d < seg.length - endTrim; d += treeSpacing) {
      for (const side of [-1, 1] as const) {
        const lat = seg.halfWidth + seg.sidewalkWidth * 0.72;
        const tx = seg.ax + seg.dirX * d + seg.normX * side * lat;
        const tz = seg.az + seg.dirZ * d + seg.normZ * side * lat;
        // Skip trees inside Kampus Dago existing courtyard zone
        if (tx >= -102 && tx <= 50 && tz >= -272 && tz <= 84) continue;
        treeTransforms.push({
          x: tx,
          z: tz,
          scale: 0.85 + ((Math.abs(Math.round(tx * 13 + tz * 7)) % 10) * 0.04),
        });
      }
    }
  }

  const dummy = new THREE.Object3D();

  if (lampTransforms.length > 0) {
    const lPoleGeo = trackGeo(new THREE.CylinderGeometry(0.08, 0.12, 6.2, 6));
    const lHeadGeo = trackGeo(new THREE.BoxGeometry(0.32, 0.14, 0.95));
    const lHeadMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xfef3c7,
        emissive: 0xfde68a,
        emissiveIntensity: 0.45,
        roughness: 0.3,
      })
    );
    const poleInst = new THREE.InstancedMesh(lPoleGeo, poleMat, lampTransforms.length);
    poleInst.name = 'BandungStreetLampPoles';
    poleInst.frustumCulled = false;
    const headInst = new THREE.InstancedMesh(lHeadGeo, lHeadMat, lampTransforms.length);
    headInst.name = 'BandungStreetLampHeads';
    headInst.frustumCulled = false;

    for (let i = 0; i < lampTransforms.length; i += 1) {
      const lt = lampTransforms[i];
      dummy.position.set(lt.x, SIDEWALK_Y + 3.1, lt.z);
      dummy.rotation.set(0, lt.rotY, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      poleInst.setMatrixAt(i, dummy.matrix);

      dummy.position.set(
        lt.x + Math.sin(lt.rotY) * 0.42,
        SIDEWALK_Y + 6.18,
        lt.z + Math.cos(lt.rotY) * 0.42
      );
      dummy.updateMatrix();
      headInst.setMatrixAt(i, dummy.matrix);
    }
    poleInst.instanceMatrix.needsUpdate = true;
    headInst.instanceMatrix.needsUpdate = true;
    group.add(poleInst, headInst);
  }

  if (treeTransforms.length > 0) {
    const trunkGeo = trackGeo(new THREE.CylinderGeometry(0.16, 0.24, 3.6, 6));
    const crownGeo = trackGeo(new THREE.DodecahedronGeometry(2.15, 0));
    const trunkMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0x5c4632, roughness: 0.94 })
    );
    const crownMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0x2f5e2e, roughness: 0.88 })
    );
    const trunkInst = new THREE.InstancedMesh(trunkGeo, trunkMat, treeTransforms.length);
    trunkInst.name = 'BandungRoadsideTreeTrunks';
    trunkInst.frustumCulled = false;
    const crownInst = new THREE.InstancedMesh(crownGeo, crownMat, treeTransforms.length);
    crownInst.name = 'BandungRoadsideTreeCrowns';
    crownInst.frustumCulled = false;

    for (let i = 0; i < treeTransforms.length; i += 1) {
      const tt = treeTransforms[i];
      dummy.position.set(tt.x, SIDEWALK_Y + 1.8 * tt.scale, tt.z);
      dummy.rotation.set(0, (i * 1.17) % (Math.PI * 2), 0);
      dummy.scale.setScalar(tt.scale);
      dummy.updateMatrix();
      trunkInst.setMatrixAt(i, dummy.matrix);

      dummy.position.set(tt.x, SIDEWALK_Y + 4.4 * tt.scale, tt.z);
      dummy.scale.set(tt.scale * 1.15, tt.scale * 0.88, tt.scale * 1.15);
      dummy.updateMatrix();
      crownInst.setMatrixAt(i, dummy.matrix);
    }
    trunkInst.instanceMatrix.needsUpdate = true;
    crownInst.instanceMatrix.needsUpdate = true;
    group.add(trunkInst, crownInst);
  }

  freezeStaticTransforms(group);

  return {
    group,
    dispose: () => {
      group.parent?.remove(group);
      for (const g of geos) g.dispose();
      for (const m of mats) m.dispose();
      for (const t of texs) t.dispose();
    },
  };
}
