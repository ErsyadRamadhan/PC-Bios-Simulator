// Usage: node genOsmDipatiUkur.mjs <area_roads.json> <area_buildings.json> <out.ts>
// Converts OpenStreetMap building footprints along Jl. Dipatiukur into ROAD-RELATIVE rows
// (interval between matched junctions, fraction along it, lateral offset, size, relative angle, height, kind).
// Input JSON is treated purely as data; only numbers and a whitelisted kind code are emitted.
import { readFileSync, writeFileSync } from 'node:fs';

const REF_LAT = -6.88655;
const REF_LON = 107.61525;
const M_LAT = 110574;
const M_LON = 111320 * Math.cos((REF_LAT * Math.PI) / 180);
const en = (g) => [(g.lon - REF_LON) * M_LON, (g.lat - REF_LAT) * M_LAT];

const [roadsFile, buildingsFile, outFile] = process.argv.slice(2);
const roads = JSON.parse(readFileSync(roadsFile, 'utf8'));
const buildings = JSON.parse(readFileSync(buildingsFile, 'utf8'));

// ---- 1. Jl. Dipatiukur centreline: shortest path through all ways with that name -----------------------------
const key = (g) => `${g.lat.toFixed(7)},${g.lon.toFixed(7)}`;
const nodes = new Map(); // key -> {e,n,adj:[[key,len]]}
for (const el of roads.elements ?? []) {
  if (el.type !== 'way' || !Array.isArray(el.geometry)) continue;
  if (!/dipati\s?ukur/i.test(String(el.tags?.name ?? ''))) continue;
  for (let i = 0; i < el.geometry.length; i += 1) {
    const k = key(el.geometry[i]);
    if (!nodes.has(k)) {
      const [e, n] = en(el.geometry[i]);
      nodes.set(k, { e, n, adj: [] });
    }
    if (i > 0) {
      const a = nodes.get(key(el.geometry[i - 1]));
      const b = nodes.get(k);
      const len = Math.hypot(a.e - b.e, a.n - b.n);
      a.adj.push([k, len]);
      b.adj.push([key(el.geometry[i - 1]), len]);
    }
  }
}
const nearestNode = (e, n) => {
  let best = null;
  let bd = Infinity;
  for (const [k, v] of nodes) {
    const d = Math.hypot(v.e - e, v.n - n);
    if (d < bd) { bd = d; best = k; }
  }
  return best;
};
// Junction anchors measured from the OSM road graph (E, N metres from the reference) and the matching game node
const ANCHORS = [
  { e: -165, n: 147, node: 'SIMPANG_DAGO', label: 'Simpang Dago (Juanda)' },
  { e: -1, n: -101, node: 'DU_RP_JUNCTION', label: 'Raden Patah' },
  { e: 87, n: -323, node: 'DU_MULTATULI', label: 'Multatuli' },
  { e: 157, n: -420, node: 'DU_SEKELOA', label: 'Sekeloa' },
  { e: 241, n: -905, node: 'DU_HASANUDIN', label: 'Hasanudin' },
  { e: 180, n: -1000, node: 'DU_SINGA', label: 'Singaperbangsa' },
  { e: 82, n: -1112, node: 'DU_KYAI_LUHUR', label: 'Kyai Luhur' },
  { e: -24, n: -1189, node: 'DU_PAGER_GUNUNG', label: 'Pagergunung' },
  { e: -140, n: -1260, node: 'DU_KYAI_GEDE', label: 'Kyai Gede Utama' },
  { e: -267, n: -1346, node: 'SIMPANG_DU_SEL', label: 'Juanda (South)' },
];
const startK = nearestNode(ANCHORS[0].e, ANCHORS[0].n);
const endK = nearestNode(ANCHORS[ANCHORS.length - 1].e, ANCHORS[ANCHORS.length - 1].n);
const dist = new Map([[startK, 0]]);
const prev = new Map();
const open = new Set([startK]);
while (open.size) {
  let cur = null;
  let cd = Infinity;
  for (const k of open) { const d = dist.get(k); if (d < cd) { cd = d; cur = k; } }
  open.delete(cur);
  if (cur === endK) break;
  for (const [nk, len] of nodes.get(cur).adj) {
    const nd = cd + len;
    if (nd < (dist.get(nk) ?? Infinity)) { dist.set(nk, nd); prev.set(nk, cur); open.add(nk); }
  }
}
if (!dist.has(endK)) throw new Error('Dipatiukur path not connected in OSM data');
const path = [];
for (let k = endK; k; k = prev.get(k)) path.unshift([nodes.get(k).e, nodes.get(k).n]);
const cum = [0];
for (let i = 1; i < path.length; i += 1) cum.push(cum[i - 1] + Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1]));
const pathLen = cum[cum.length - 1];

const project = (e, n) => {
  let best = { d2: Infinity, s: 0, tx: 0, ty: 1, off: 0 };
  for (let i = 0; i + 1 < path.length; i += 1) {
    const [ax, ay] = path[i];
    const [bx, by] = path[i + 1];
    const dx = bx - ax;
    const dy = by - ay;
    const l2 = dx * dx + dy * dy;
    if (l2 < 1e-6) continue;
    const t = Math.max(0, Math.min(1, ((e - ax) * dx + (n - ay) * dy) / l2));
    const fx = ax + dx * t;
    const fy = ay + dy * t;
    const d2 = (e - fx) ** 2 + (n - fy) ** 2;
    if (d2 < best.d2) {
      const l = Math.sqrt(l2);
      const tx = dx / l;
      const ty = dy / l;
      best = { d2, s: cum[i] + l * t, tx, ty, off: tx * (n - fy) - ty * (e - fx) }; // + = left of travel
    }
  }
  return best;
};
const anchorS = ANCHORS.map((a) => project(a.e, a.n).s);
for (let i = 1; i < anchorS.length; i += 1) {
  if (!(anchorS[i] > anchorS[i - 1] + 20)) throw new Error(`anchor order broken at ${ANCHORS[i].label}`);
}

// ---- 2. Buildings -> road-relative rows -----------------------------------------------------------------------
const KIND = { RUKO: 0, HOUSE: 1, OFFICE: 2, CAMPUS: 3, HOSPITAL: 4 };
const rows = [];
let considered = 0;
for (const el of buildings.elements ?? []) {
  if (el.type !== 'way' || !Array.isArray(el.geometry) || el.geometry.length < 4) continue;
  const pts = el.geometry.map(en);
  let a2 = 0, cx = 0, cy = 0;
  for (let i = 0; i < pts.length - 1; i += 1) {
    const c = pts[i][0] * pts[i + 1][1] - pts[i + 1][0] * pts[i][1];
    a2 += c; cx += (pts[i][0] + pts[i + 1][0]) * c; cy += (pts[i][1] + pts[i + 1][1]) * c;
  }
  const area = Math.abs(a2) * 0.5;
  if (area < 40 || area > 6000) continue;
  cx /= 3 * a2; cy /= 3 * a2;
  const pr = project(cx, cy);
  if (Math.abs(pr.off) > 52) continue;
  if (pr.s < anchorS[0] + 0.5 || pr.s > anchorS[anchorS.length - 1] - 0.5) continue;
  considered += 1;
  // Min-area oriented bounding rectangle
  let best = null;
  for (let i = 0; i < pts.length - 1; i += 1) {
    const dx = pts[i + 1][0] - pts[i][0];
    const dy = pts[i + 1][1] - pts[i][1];
    const len = Math.hypot(dx, dy);
    if (len < 0.5) continue;
    const ux = dx / len, uy = dy / len;
    let minU = Infinity, maxU = -Infinity, minV = Infinity, maxV = -Infinity;
    for (const [x, y] of pts) {
      const u = x * ux + y * uy;
      const v = -x * uy + y * ux;
      minU = Math.min(minU, u); maxU = Math.max(maxU, u); minV = Math.min(minV, v); maxV = Math.max(maxV, v);
    }
    const w = maxU - minU, h = maxV - minV;
    if (!best || w * h < best.area) {
      const mu = (minU + maxU) * 0.5, mv = (minV + maxV) * 0.5;
      best = { area: w * h, a: w, b: h, ux, uy, rcx: mu * ux - mv * uy, rcy: mu * uy + mv * ux };
    }
  }
  if (!best) continue;
  // L-shaped / courtyard footprints fill their bounding rectangle poorly: shrink the rectangle to the true area
  const fill = Math.min(1, area / best.area);
  const shrink = Math.sqrt(Math.max(0.55, fill));
  // Axis closest to the road tangent becomes "along"; delta = signed angle from tangent to that axis (-45..45 deg)
  const cu = best.ux * pr.tx + best.uy * pr.ty;
  const su = pr.tx * best.uy - pr.ty * best.ux;
  let along, perp, delta;
  if (Math.abs(cu) >= Math.abs(su)) {
    along = best.a; perp = best.b; delta = Math.atan2(su, cu);
  } else {
    along = best.b; perp = best.a; delta = Math.atan2(-cu, su); // v = (-uy, ux)
  }
  while (delta > Math.PI / 2) delta -= Math.PI;
  while (delta <= -Math.PI / 2) delta += Math.PI;
  along *= shrink; perp *= shrink;
  if (along < 3.5 || perp < 3.5) continue;
  // Use the rectangle centre (not the polygon centroid) for the lateral offset
  const prc = project(best.rcx, best.rcy);
  let iv = 0;
  while (iv + 2 < anchorS.length && prc.s >= anchorS[iv + 1]) iv += 1;
  const f = Math.max(0, Math.min(1, (prc.s - anchorS[iv]) / (anchorS[iv + 1] - anchorS[iv])));
  // Classification from whitelisted tag values only
  const tags = el.tags ?? {};
  const bt = String(tags.building ?? '');
  const levels = Number.parseFloat(String(tags['building:levels'] ?? ''));
  const frontRow = Math.abs(prc.off) - perp * 0.5 < 22;
  const hasBiz = ['shop', 'amenity', 'office', 'tourism'].some((k) => typeof tags[k] === 'string');
  let kind;
  if (bt === 'hospital' || tags.amenity === 'hospital' || tags.amenity === 'clinic') kind = KIND.HOSPITAL;
  else if (['university', 'school', 'college'].includes(bt) || ['university', 'school', 'college'].includes(String(tags.amenity))) kind = KIND.CAMPUS;
  else if ((Number.isFinite(levels) && levels >= 4) || area > 700 || ['office', 'hotel', 'apartments'].includes(bt)) kind = KIND.OFFICE;
  else if (['house', 'residential', 'detached', 'semidetached_house', 'terrace'].includes(bt)) kind = KIND.HOUSE;
  else if (hasBiz || ['commercial', 'retail'].includes(bt) || frontRow) kind = KIND.RUKO;
  else kind = KIND.HOUSE;
  const hash = Number(BigInt(el.id) % 997n) / 997; // deterministic 0..1
  let h;
  if (Number.isFinite(levels) && levels >= 1 && levels <= 40) h = levels * 3.3 + 0.8;
  else if (kind === KIND.HOUSE) h = 4.2 + hash * 2.6;
  else if (kind === KIND.RUKO) h = 7.2 + hash * 3.6;
  else if (kind === KIND.OFFICE) h = 11 + hash * 6;
  else if (kind === KIND.CAMPUS) h = 11 + hash * 3;
  else h = 14;
  rows.push([iv, +f.toFixed(4), +prc.off.toFixed(1), +along.toFixed(1), +perp.toFixed(1), +delta.toFixed(3), +h.toFixed(1), kind, Math.floor(hash * 255)]);
}
rows.sort((p, q) => p[0] - q[0] || p[1] - q[1]);

const intervalReal = [];
for (let i = 0; i + 1 < anchorS.length; i += 1) intervalReal.push(+(anchorS[i + 1] - anchorS[i]).toFixed(1));

const out = `// GENERATED by scripts/gen-osm-dipatiukur.mjs — do not edit by hand.
// Building footprints along Jl. Dipatiukur derived from OpenStreetMap (© OpenStreetMap contributors, ODbL 1.0,
// https://www.openstreetmap.org/copyright). Rows are ROAD-RELATIVE so they follow the game's own road geometry:
// [interval, fraction along interval, lateral offset m (+ = left of travel, heading South from Simpang Dago),
//  size along road m, size perpendicular m, angle from road tangent rad, height m, kind code, color seed 0..254]
import type { BandungNodeId } from './BandungRoadNetwork';

export const OSM_DU_SNAPSHOT_DATE = ${JSON.stringify(String(buildings.osm3s?.timestamp_osm_base ?? '').replace(/[^0-9TZ:-]/g, '').slice(0, 20))};

/** Game junction nodes matched to real junctions on Jl. Dipatiukur (North -> South). */
export const OSM_DU_ANCHOR_NODE_IDS: readonly BandungNodeId[] = ${JSON.stringify(ANCHORS.map((a) => a.node))};

/** Real road length (m) of each interval between consecutive anchors, measured on the OSM centreline. */
export const OSM_DU_INTERVAL_REAL_M: readonly number[] = ${JSON.stringify(intervalReal)};

export const OSM_DU_KIND_CODES = ['RUKO', 'HOUSE', 'OFFICE', 'CAMPUS', 'HOSPITAL'] as const;

export type OsmDuBuildingRow = readonly [number, number, number, number, number, number, number, number, number];

export const OSM_DU_BUILDING_ROWS: readonly OsmDuBuildingRow[] = [
${rows.map((r) => `  [${r.join(', ')}],`).join('\n')}
];
`;
writeFileSync(outFile, out, 'utf8');
console.log(JSON.stringify({ pathLenM: +pathLen.toFixed(0), anchorS: anchorS.map((s) => +s.toFixed(0)), intervalReal, considered, rows: rows.length, perInterval: intervalReal.map((_, i) => rows.filter((r) => r[0] === i).length), kinds: [0, 1, 2, 3, 4].map((k) => rows.filter((r) => r[7] === k).length) }));
