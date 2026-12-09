import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Crosshair,
  Heart,
  Map as MapIcon,
  Maximize2,
  Minimize2,
  Minus,
  Navigation,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  Scan,
  Search,
  X,
} from 'lucide-react';
import { useMobileLayout } from '../../hooks/useMobileLayout';
import type { WorldLocation } from '../../lab3d/betuahLayout';
import {
  COURTYARD_RAMP_AND_CLASS_SHIFT_Z,
  DIPATI_UKUR_SHIFT_X,
  KAMPUS_DAGO_FRONT_SHIFT_Z,
} from '../../lab3d/labLayout';
import {
  BANDUNG_DUMMY_BUILDINGS,
  BANDUNG_LANDMARKS,
  BANDUNG_NODES,
  BANDUNG_ROADS,
  findShortestRoadRoute,
  getBandungRoadZoneLabel,
  northUpMapToWorld,
  worldToNorthUpMap,
} from '../../lab3d/BandungRoadNetwork';
import { useMultiplayerStore } from '../../multiplayer/useMultiplayerStore';
import { useLabStore } from '../../store';

export interface PlayerMapTelemetry {
  x: number;
  y: number;
  z: number;
  yaw: number;
}

export interface GtaMinimapHudProps {
  getPlayerTelemetry: () => PlayerMapTelemetry | null;
}

interface RadarBlip {
  x: number;
  z: number;
  label: string;
  color: string;
  shape: 'square' | 'diamond' | 'circle';
  clampToEdge?: boolean;
}

type LegendCategory = 'ALL' | 'KAMPUS' | 'KULINER' | 'LAYANAN';

interface MapLegendItem extends RadarBlip {
  id: string;
  title: string;
  subtitle: string;
  category: Exclude<LegendCategory, 'ALL'>;
}

interface ActiveWaypoint {
  x: number;
  z: number;
  label: string;
}

const LEGEND_CATEGORY_TABS: readonly { value: LegendCategory; label: string }[] = [
  { value: 'ALL', label: 'Semua' },
  { value: 'KAMPUS', label: 'Kampus' },
  { value: 'KULINER', label: 'Kuliner' },
  { value: 'LAYANAN', label: 'Layanan' },
];

const CATEGORY_VISUALS: Readonly<
  Record<Exclude<LegendCategory, 'ALL'>, { color: string; shape: RadarBlip['shape']; label: string }>
> = {
  KAMPUS: { color: '#1d4ed8', shape: 'square', label: 'Kampus' },
  KULINER: { color: '#b45309', shape: 'circle', label: 'Kuliner' },
  LAYANAN: { color: '#0f766e', shape: 'diamond', label: 'Layanan' },
};

const LAB_LEGEND_ITEMS: readonly MapLegendItem[] = [
  {
    id: 'lab-pc',
    x: 0,
    z: 0,
    label: 'PC',
    color: CATEGORY_VISUALS.KAMPUS.color,
    shape: CATEGORY_VISUALS.KAMPUS.shape,
    title: 'Lab Komputer UNIKOM',
    subtitle: 'Ruang praktikum BIOS & Windows 10',
    category: 'KAMPUS',
  },
  {
    id: 'smart-bldg',
    x: -68.0 + DIPATI_UKUR_SHIFT_X,
    z: -85.0,
    label: 'U',
    color: CATEGORY_VISUALS.KAMPUS.color,
    shape: CATEGORY_VISUALS.KAMPUS.shape,
    title: 'UNIKOM Smart Building',
    subtitle: 'Gedung Baru UNIKOM Jl. Dipati Ukur',
    category: 'KAMPUS',
  },
  {
    id: 'miracle-bni',
    x: -60.0 + DIPATI_UKUR_SHIFT_X,
    z: -40.0,
    label: 'M',
    color: CATEGORY_VISUALS.KAMPUS.color,
    shape: CATEGORY_VISUALS.KAMPUS.shape,
    title: 'Gedung Miracle & BNI',
    subtitle: 'Bank BNI UNIKOM, ATM 24 Jam & UTV',
    category: 'KAMPUS',
  },
  {
    id: 'tempat-hima',
    x: -16.7,
    z: 7.5,
    label: 'HM',
    color: CATEGORY_VISUALS.KAMPUS.color,
    shape: CATEGORY_VISUALS.KAMPUS.shape,
    title: 'Tempat HIMA UNIKOM',
    subtitle: 'Sekretariat Himpunan Mahasiswa',
    category: 'KAMPUS',
  },
  {
    id: 'kampus-kelas',
    x: 29.0,
    z: 48.0,
    label: 'K',
    color: CATEGORY_VISUALS.KAMPUS.color,
    shape: CATEGORY_VISUALS.KAMPUS.shape,
    title: 'Kelas & WC Kampus Dago',
    subtitle: 'Ruang Kelas L2 & Toilet',
    category: 'KAMPUS',
  },
  {
    id: 'warmindo-betuah',
    x: -54.0 + DIPATI_UKUR_SHIFT_X,
    z: -239.6,
    label: 'W',
    color: CATEGORY_VISUALS.KULINER.color,
    shape: CATEGORY_VISUALS.KULINER.shape,
    title: 'Warmindo Betuah',
    subtitle: 'Indomie, Kopi & Betuah Night Club',
    category: 'KULINER',
  },
  {
    id: 'warung-spg',
    x: -54.0 + DIPATI_UKUR_SHIFT_X,
    z: -21.0,
    label: 'S',
    color: CATEGORY_VISUALS.KULINER.color,
    shape: CATEGORY_VISUALS.KULINER.shape,
    title: 'Warung Nasi SPG',
    subtitle: 'Kuliner & Nasi Telor Lantai 2',
    category: 'KULINER',
  },
  {
    id: 'richeese-factory',
    x: -22.0 + DIPATI_UKUR_SHIFT_X,
    z: -135.2,
    label: 'RF',
    color: CATEGORY_VISUALS.KULINER.color,
    shape: CATEGORY_VISUALS.KULINER.shape,
    title: 'Richeese Factory',
    subtitle: 'Ayam Pedas & Drive-In Dipati Ukur',
    category: 'KULINER',
  },
  {
    id: 'tomoro-coffee',
    x: -23.0 + DIPATI_UKUR_SHIFT_X,
    z: -185.0,
    label: 'TC',
    color: CATEGORY_VISUALS.KULINER.color,
    shape: CATEGORY_VISUALS.KULINER.shape,
    title: 'TOMORO COFFEE',
    subtitle: 'Kopi, Carport & Meenie Box',
    category: 'KULINER',
  },
  {
    id: 'fourcs-raraysae',
    x: -23.0 + DIPATI_UKUR_SHIFT_X,
    z: -204.0,
    label: '4C',
    color: CATEGORY_VISUALS.KULINER.color,
    shape: CATEGORY_VISUALS.KULINER.shape,
    title: "Four C's Cafe & RaraySae",
    subtitle: 'Kafe Teras & Studio Kecantikan',
    category: 'KULINER',
  },
  {
    id: 'kabobs-laundry',
    x: -51.0 + DIPATI_UKUR_SHIFT_X,
    z: -195.0,
    label: 'KB',
    color: CATEGORY_VISUALS.KULINER.color,
    shape: CATEGORY_VISUALS.KULINER.shape,
    title: 'KABOBS, REZ & LaundryDay',
    subtitle: 'Kebab, Barber, Laundry & Kue Pukis',
    category: 'KULINER',
  },
  {
    id: 'indomaret-85',
    x: -22.0 + DIPATI_UKUR_SHIFT_X,
    z: -153.2,
    label: 'ID',
    color: CATEGORY_VISUALS.LAYANAN.color,
    shape: CATEGORY_VISUALS.LAYANAN.shape,
    title: 'Indomaret Dipatiukur 85',
    subtitle: 'Point Coffee, ATM BCA & Yummy Choice',
    category: 'LAYANAN',
  },
  {
    id: 'unikommart',
    x: -23.9,
    z: -4.3,
    label: 'A',
    color: CATEGORY_VISUALS.LAYANAN.color,
    shape: CATEGORY_VISUALS.LAYANAN.shape,
    title: 'Unikommart (Alfamart)',
    subtitle: 'Minimarket & Gazebo Nongkrong',
    category: 'LAYANAN',
  },
  {
    id: 'halte-tmb',
    x: -30.5 + DIPATI_UKUR_SHIFT_X,
    z: -72.0,
    label: 'H',
    color: CATEGORY_VISUALS.LAYANAN.color,
    shape: CATEGORY_VISUALS.LAYANAN.shape,
    title: 'Halte TMB UNIKOM',
    subtitle: 'Trans Metro Bandung Koridor DU',
    category: 'LAYANAN',
  },
  {
    id: 'ojol-zone',
    x: -31.2 + DIPATI_UKUR_SHIFT_X,
    z: -30.5,
    label: 'G',
    color: CATEGORY_VISUALS.LAYANAN.color,
    shape: CATEGORY_VISUALS.LAYANAN.shape,
    title: 'Titik Jemput Ojol',
    subtitle: 'Pangkalan Gojek / Grab / Maxim',
    category: 'LAYANAN',
  },
  {
    id: 'hits-radio',
    x: -16.6,
    z: 18.2,
    label: 'R',
    color: CATEGORY_VISUALS.LAYANAN.color,
    shape: CATEGORY_VISUALS.LAYANAN.shape,
    title: 'Gedung Hits Radio 103.9',
    subtitle: 'Studio Radio Bandung',
    category: 'LAYANAN',
  },
  {
    id: 'betuah-portal',
    x: -11.4,
    z: 32.8,
    label: 'B',
    color: CATEGORY_VISUALS.LAYANAN.color,
    shape: CATEGORY_VISUALS.LAYANAN.shape,
    title: 'Portal Warmindo Betuah',
    subtitle: 'Teleport ke Warmindo Betuah & Club',
    category: 'LAYANAN',
  },
  ...BANDUNG_LANDMARKS.map((lm) => ({
    id: lm.id,
    x: lm.x,
    z: lm.z,
    label: lm.label,
    color: CATEGORY_VISUALS[lm.category].color,
    shape: CATEGORY_VISUALS[lm.category].shape,
    title: lm.title,
    subtitle: lm.subtitle,
    category: lm.category,
  })),
];

const BETUAH_LEGEND_ITEMS: readonly MapLegendItem[] = [
  {
    id: 'lab-portal',
    x: 40.0,
    z: 6.0,
    label: 'L',
    color: CATEGORY_VISUALS.LAYANAN.color,
    shape: CATEGORY_VISUALS.LAYANAN.shape,
    title: 'Portal Kembali ke Lab',
    subtitle: 'Kembali ke Kampus Dago UNIKOM',
    category: 'LAYANAN',
  },
  {
    id: 'betuah-kasir',
    x: 36.2,
    z: 1.0,
    label: 'K',
    color: CATEGORY_VISUALS.KULINER.color,
    shape: CATEGORY_VISUALS.KULINER.shape,
    title: 'Kasir Warmindo Betuah',
    subtitle: 'Pesan Indomie, Es Teh & Kopi',
    category: 'KULINER',
  },
  {
    id: 'betuah-unikom',
    x: 127.0,
    z: -2.0,
    label: 'U',
    color: CATEGORY_VISUALS.KAMPUS.color,
    shape: CATEGORY_VISUALS.KAMPUS.shape,
    title: 'Plaza Gedung UNIKOM',
    subtitle: 'Area seberang Warmindo Betuah',
    category: 'KAMPUS',
  },
];

/**
 * Transforms world XZ coordinates into heading-up player-centric radar local axes
 * aligned with Three.js forward `(-sin(yaw), -cos(yaw))`.
 */
export function worldToRadarLocal(
  wx: number,
  wz: number,
  px: number,
  pz: number,
  yaw: number
): { right: number; forward: number } {
  const dx = wx - px;
  const dz = wz - pz;
  const cos = Math.cos(yaw);
  const sin = Math.sin(yaw);
  return {
    right: dx * cos - dz * sin,
    forward: -dx * sin - dz * cos,
  };
}

/**
 * Computes a road-aligned GPS polyline between the player and an active waypoint
 * along Jl. Dipati Ukur and the Kampus Dago gate driveway.
 */
export function computeGpsRoutePoints(
  px: number,
  pz: number,
  wx: number,
  wz: number
): Array<{ x: number; z: number }> {
  return findShortestRoadRoute(px, pz, wx, wz);
}

function getCardinalHeading(yaw: number): string {
  // yaw = 0 faces North (-Z), +PI/2 faces West (-X), -PI/2 faces East (+X)
  const deg = (((-yaw * 180) / Math.PI) % 360 + 360) % 360;
  const dirs = ['U', 'TL', 'T', 'TG', 'S', 'BD', 'B', 'BL'];
  return dirs[Math.round(deg / 45) % 8];
}

/**
 * Returns the live street/district/zone badge label for the player's
 * current world coordinates across Kampus Dago UNIKOM, Jl. Dipati Ukur, and Warmindo Betuah.
 */
export function getMinimapZoneLabel(
  location: WorldLocation,
  x: number,
  y: number,
  z: number,
  betuahFloor: number,
  betuahInClub: boolean
): string {
  if (location === 'BETUAH') {
    if (betuahInClub) return 'BETUAH NIGHT CLUB';
    if (x >= 110) return 'PLAZA GEDUNG UNIKOM';
    if (z >= 6.2) return 'JL. DIPATI UKUR';
    return betuahFloor === 2 ? 'WARMINDO BETUAH · L2' : 'WARMINDO BETUAH · L1';
  }
  const sx = DIPATI_UKUR_SHIFT_X;

  if (x <= -45.0 + sx && ((z >= -246.0 && z <= -233.5) || (z >= -267.0 && z <= -252.0))) {
    return 'WARMINDO BETUAH · L1';
  }
  if (x >= -29.8 + sx && x <= -12.0 + sx && z >= -161.5 && z <= -145.0) {
    return 'INDOMARET DIPATIUKUR 85';
  }
  if (x >= -29.8 + sx && x <= -12.0 + sx && z > -145.0 && z <= -125.0) {
    return 'RICHEESE FACTORY';
  }
  if (x >= -31.5 + sx && x <= -14.0 + sx && z >= -194.0 && z <= -177.7) {
    return 'TOMORO COFFEE';
  }
  if (x >= -31.5 + sx && x <= -14.0 + sx && z >= -216.0 && z < -194.0) {
    return "FOUR C'S & RARAYSAE";
  }
  if (x >= -32.0 + sx && x <= -11.0 + sx && z >= -124.5 && z <= -114.0) {
    return 'JL. RADEN PATAH';
  }
  if (x >= -5.4 && x <= 5.4 && z >= -7.6 && z <= 7.6) {
    return 'LAB KOMPUTER UNIKOM';
  }
  if (x >= -29.8 + sx && x <= -13.2 && z >= -11.8 && z <= 3.4) {
    return 'UNIKOMMART (ALFAMART)';
  }
  if (x <= -47.0 + sx && z <= -25.0 && z >= -122.0) {
    return 'GEDUNG UNIKOM · SMART BLDG';
  }
  if (x <= -29.6 + sx && z >= -270.0 && z <= 86.0) {
    return 'JL. DIPATI UKUR';
  }
  if (x >= -20.5 && x <= -12.8 && z >= 11.8 && z <= 24.6) {
    return 'GEDUNG HITS RADIO 103.9';
  }
  if (y >= 4.2 && x >= 22.8 && x <= 46.0 && z >= 28.0 && z <= 70.0) {
    if (
      x >= 24.2 &&
      x <= 29.9 &&
      z >= 54.0 + COURTYARD_RAMP_AND_CLASS_SHIFT_Z &&
      z <= 62.8 + COURTYARD_RAMP_AND_CLASS_SHIFT_Z
    ) {
      return 'WC LANTAI 2 · KAMPUS DAGO';
    }
    return 'KELAS L2 · PASCA SARJANA';
  }
  if (x >= -26.0 && x <= 46.0 && z >= 33.4 + COURTYARD_RAMP_AND_CLASS_SHIFT_Z && z <= 68.0) {
    return 'LAPANG PARKIR · KAMPUS DAGO';
  }
  if (x >= -11.8 && x <= -7.4 && z >= -1.8 && z <= 4.6) {
    return 'FOTOKOPI & KIOS KOPI';
  }
  const bandungZone = getBandungRoadZoneLabel(x, z);
  if (bandungZone) return bandungZone;
  return 'LUAR LAB · KAMPUS DAGO';
}

const LAB_MAP_BLIPS: readonly RadarBlip[] = [
  { x: 0, z: 0, label: 'PC', color: CATEGORY_VISUALS.KAMPUS.color, shape: 'square', clampToEdge: true },
  { x: -11.4, z: 32.8, label: 'B', color: CATEGORY_VISUALS.LAYANAN.color, shape: 'diamond' },
  { x: -16.6, z: 18.2, label: 'R', color: CATEGORY_VISUALS.LAYANAN.color, shape: 'diamond' },
  { x: -20.5, z: -4.3, label: 'A', color: CATEGORY_VISUALS.LAYANAN.color, shape: 'diamond' },
  { x: -68.0 + DIPATI_UKUR_SHIFT_X, z: -85.0, label: 'U', color: CATEGORY_VISUALS.KAMPUS.color, shape: 'square', clampToEdge: true },
  { x: -22.0 + DIPATI_UKUR_SHIFT_X, z: -153.2, label: 'ID', color: CATEGORY_VISUALS.LAYANAN.color, shape: 'diamond' },
  { x: -23.0 + DIPATI_UKUR_SHIFT_X, z: -185.0, label: 'TC', color: CATEGORY_VISUALS.KULINER.color, shape: 'circle' },
  { x: -54.0 + DIPATI_UKUR_SHIFT_X, z: -239.6, label: 'W', color: CATEGORY_VISUALS.KULINER.color, shape: 'circle', clampToEdge: true },
];

const BETUAH_MAP_BLIPS: readonly RadarBlip[] = [
  { x: 40.0, z: 6.0, label: 'L', color: CATEGORY_VISUALS.LAYANAN.color, shape: 'diamond', clampToEdge: true },
  { x: 36.2, z: 1.0, label: 'K', color: CATEGORY_VISUALS.KULINER.color, shape: 'circle' },
  { x: 127.0, z: -2.0, label: 'U', color: CATEGORY_VISUALS.KAMPUS.color, shape: 'square', clampToEdge: true },
];

function clampScreenPointToBox(
  cx: number,
  cy: number,
  px: number,
  py: number,
  padX: number,
  padY: number,
  width: number,
  height: number
): { x: number; y: number; clamped: boolean } {
  const minX = padX;
  const maxX = width - padX;
  const minY = padY;
  const maxY = height - padY;

  if (px >= minX && px <= maxX && py >= minY && py <= maxY) {
    return { x: px, y: py, clamped: false };
  }

  const dx = px - cx;
  const dy = py - cy;
  const halfW = Math.max(1, cx - padX);
  const halfH = Math.max(1, cy - padY);
  const scaleT = Math.min(
    Math.abs(dx) > 1e-4 ? halfW / Math.abs(dx) : Infinity,
    Math.abs(dy) > 1e-4 ? halfH / Math.abs(dy) : Infinity
  );
  return {
    x: cx + dx * scaleT,
    y: cy + dy * scaleT,
    clamped: true,
  };
}

function drawWorldBuilding(
  ctx: CanvasRenderingContext2D,
  minX: number,
  minZ: number,
  maxX: number,
  maxZ: number,
  fill: string,
  stroke = 'rgba(255,255,255,0.14)'
) {
  const w = maxX - minX;
  const h = maxZ - minZ;
  // Subtle 3D extruded architectural drop shadow for pro cartography depth
  ctx.fillStyle = 'rgba(0, 0, 0, 0.42)';
  ctx.fillRect(minX + 1.0, minZ + 1.0, w, h);
  ctx.fillStyle = fill;
  ctx.fillRect(minX, minZ, w, h);
  ctx.strokeStyle = stroke;
  ctx.lineWidth = 0.55;
  ctx.strokeRect(minX, minZ, w, h);
}

function drawLabWorldLayer(ctx: CanvasRenderingContext2D) {
  const sx = DIPATI_UKUR_SHIFT_X;

  // 0. Expanded Real-Life Bandung Dago–Dipati Ukur Dummy City Blocks & Full Road Network
  for (let i = 0; i < BANDUNG_DUMMY_BUILDINGS.length; i += 1) {
    const b = BANDUNG_DUMMY_BUILDINGS[i];
    ctx.save();
    ctx.translate(b.cx, b.cz);
    ctx.rotate(-b.rotY);
    ctx.fillStyle =
      b.kind === 'CAMPUS'
        ? '#263850'
        : b.kind === 'HOSPITAL'
          ? '#3b2c35'
          : '#232a35';
    ctx.fillRect(-b.width * 0.5, -b.depth * 0.5, b.width, b.depth);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
    ctx.lineWidth = 0.7;
    ctx.strokeRect(-b.width * 0.5, -b.depth * 0.5, b.width, b.depth);
    ctx.restore();
  }

  // Road dark obsidian casing pass
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (const road of BANDUNG_ROADS) {
    if (road.isExistingDetailed || road.nodeIds.length < 2) continue;
    ctx.beginPath();
    const p0 = BANDUNG_NODES[road.nodeIds[0]];
    ctx.moveTo(p0.x, p0.z);
    for (let i = 1; i < road.nodeIds.length; i += 1) {
      const pi = BANDUNG_NODES[road.nodeIds[i]];
      ctx.lineTo(pi.x, pi.z);
    }
    ctx.strokeStyle = '#090b0f';
    ctx.lineWidth = road.width + road.sidewalkWidth * 2 + 1.4;
    ctx.stroke();
  }

  // Sidewalk pass
  for (const road of BANDUNG_ROADS) {
    if (road.isExistingDetailed || road.nodeIds.length < 2) continue;
    ctx.beginPath();
    const p0 = BANDUNG_NODES[road.nodeIds[0]];
    ctx.moveTo(p0.x, p0.z);
    for (let i = 1; i < road.nodeIds.length; i += 1) {
      const pi = BANDUNG_NODES[road.nodeIds[i]];
      ctx.lineTo(pi.x, pi.z);
    }
    ctx.strokeStyle = '#2d333c';
    ctx.lineWidth = road.width + road.sidewalkWidth * 2;
    ctx.stroke();
  }

  // Primary asphalt pass
  for (const road of BANDUNG_ROADS) {
    if (road.isExistingDetailed || road.nodeIds.length < 2) continue;
    ctx.beginPath();
    const p0 = BANDUNG_NODES[road.nodeIds[0]];
    ctx.moveTo(p0.x, p0.z);
    for (let i = 1; i < road.nodeIds.length; i += 1) {
      const pi = BANDUNG_NODES[road.nodeIds[i]];
      ctx.lineTo(pi.x, pi.z);
    }
    ctx.strokeStyle = road.category === 'ARTERIAL' ? '#525b68' : '#434b57';
    ctx.lineWidth = road.width;
    ctx.stroke();
  }

  // Centerlines on Bandung road network
  for (const road of BANDUNG_ROADS) {
    if (road.isExistingDetailed || road.nodeIds.length < 2 || road.dividerStyle === 'NONE') continue;
    ctx.beginPath();
    const p0 = BANDUNG_NODES[road.nodeIds[0]];
    ctx.moveTo(p0.x, p0.z);
    for (let i = 1; i < road.nodeIds.length; i += 1) {
      const pi = BANDUNG_NODES[road.nodeIds[i]];
      ctx.lineTo(pi.x, pi.z);
    }
    if (road.dividerStyle === 'DOUBLE_YELLOW') {
      ctx.setLineDash([]);
      ctx.strokeStyle = 'rgba(244, 196, 48, 0.72)';
      ctx.lineWidth = 0.65;
      ctx.stroke();
    } else {
      ctx.setLineDash([4.0, 4.5]);
      ctx.strokeStyle = 'rgba(203, 213, 225, 0.58)';
      ctx.lineWidth = 0.35;
      ctx.stroke();
      ctx.setLineDash([]);
    }
  }

  // Urban greenery, tree strips & colonial villa garden lots
  ctx.fillStyle = '#1c2720';
  ctx.fillRect(-31.8 + sx, -118, 3.2, 158);
  ctx.fillRect(-31.8 + sx, 50 + KAMPUS_DAGO_FRONT_SHIFT_Z, 3.2, 34);
  ctx.fillRect(-25.2, 23, 5.2, 10);
  ctx.fillRect(19.5, 40, 4.5, 16);
  ctx.fillRect(-30.0 + sx, -268.0, 16.0, 40.0); // Villa Kolonial garden estate opposite Betuah

  // Road curb casings (dark obsidian edge for razor-sharp street readability)
  ctx.fillStyle = '#090b0f';
  ctx.fillRect(-45.5 + sx, -282, 14.0, 368);
  ctx.fillRect(-32.2 + sx, -124.2, 22.8, 10.0); // Jl. Raden Patah casing

  // Primary asphalt roadways: Jl. Dipati Ukur + Jl. Raden Patah East junction + campus paved plazas
  ctx.fillStyle = '#4c5460';
  ctx.fillRect(-44.9 + sx, -282, 12.8, 368); // Jl. Dipati Ukur asphalt
  ctx.fillRect(-32.1 + sx, -123.7, 22.1, 9.0); // Jl. Raden Patah East branch
  ctx.fillRect(-32.1 + sx, 42.0 + KAMPUS_DAGO_FRONT_SHIFT_Z, 7.8 - sx, 7.2); // Kampus Dago Gate driveway

  // Secondary concrete plazas & forecourts
  ctx.fillStyle = '#363d47';
  ctx.fillRect(
    -25.0,
    33.6 + COURTYARD_RAMP_AND_CLASS_SHIFT_Z,
    49.0,
    26.9 + COURTYARD_RAMP_AND_CLASS_SHIFT_Z
  ); // Lapang Parkir Upper Plaza
  ctx.fillRect(-13.0, 7.5, 33.6, 26.1 + COURTYARD_RAMP_AND_CLASS_SHIFT_Z); // LUAR LAB Courtyard
  ctx.fillRect(15.8, 27.6 + COURTYARD_RAMP_AND_CLASS_SHIFT_Z, 4.6, 6.0); // Tanjakan slope
  ctx.fillRect(-29.8 + sx, -14.2, 6.6 - sx, 18.0); // Unikommart apron
  ctx.fillRect(-29.8 + sx, 3.6, 6.6 - sx, 7.0); // Tempat HIMA apron
  ctx.fillRect(-29.8 + sx, 19.2, 13.0 - sx, 6.0); // HITS Radio alcove
  ctx.fillRect(-58.0 + sx, -120.0, 10.8, 94.0); // UNIKOM Gedung front plaza
  ctx.fillRect(-51.6 + sx, -25.6, 4.4, 5.4); // Warung Nasi SPG apron
  ctx.fillRect(-29.8 + sx, -145.2, 10.2, 20.0); // Richeese Factory forecourt
  ctx.fillRect(-29.8 + sx, -161.2, 10.4, 16.0); // Indomaret Dipatiukur 85 forecourt

  // Sidewalks (2.30m wide)
  ctx.fillStyle = '#2d333c';
  ctx.fillRect(-47.2 + sx, -282, 2.3, 366);
  ctx.fillRect(-32.1 + sx, -282, 2.3, 158.3);
  ctx.fillRect(-32.1 + sx, -114.7, 2.3, 156.7 + KAMPUS_DAGO_FRONT_SHIFT_Z);
  ctx.fillRect(-32.1 + sx, 49.2 + KAMPUS_DAGO_FRONT_SHIFT_Z, 2.3, 34.8);

  // East sage-green bicycle lane
  ctx.fillStyle = 'rgba(66, 114, 86, 0.72)';
  ctx.fillRect(-34.1 + sx, -280, 1.65, 321.5 + KAMPUS_DAGO_FRONT_SHIFT_Z);
  ctx.fillRect(-34.1 + sx, 50.0 + KAMPUS_DAGO_FRONT_SHIFT_Z, 1.65, 32.0);

  // Zebra crossing stripes in front of UNIKOM Smart Building (z = -65.5)
  ctx.fillStyle = 'rgba(226, 232, 240, 0.78)';
  for (let i = 0; i < 12; i += 1) {
    ctx.fillRect(-44.3 + sx + i * 1.0, -67.7, 0.48, 4.4);
  }

  // Dashed centerlines on Jl. Dipati Ukur & Jl. Raden Patah
  ctx.strokeStyle = 'rgba(203, 213, 225, 0.72)';
  ctx.lineWidth = 0.28;
  ctx.setLineDash([2.8, 3.8]);
  ctx.beginPath();
  ctx.moveTo(-39.2 + sx, -278);
  ctx.lineTo(-39.2 + sx, -68.5);
  ctx.moveTo(-39.2 + sx, -62.5);
  ctx.lineTo(-39.2 + sx, 84);
  ctx.moveTo(-31.5 + sx, -119.2);
  ctx.lineTo(-10.5 + sx, -119.2);
  ctx.stroke();
  ctx.setLineDash([]);

  // Kampus Dago & UNIKOM core buildings
  drawWorldBuilding(ctx, -7.6, -7.6, 10.2, 7.55, '#1d4ed8', '#93c5fd'); // Lab Komputer UNIKOM
  drawWorldBuilding(ctx, -11.6, -1.6, -7.6, 4.5, '#2b3340'); // Fotokopi & Kios Kopi
  drawWorldBuilding(ctx, -23.2, 3.8, -10.2, 11.2, '#0369a1', '#7dd3fc'); // Tempat HIMA
  drawWorldBuilding(ctx, -23.3, 10.4, -20.2, 19.1, '#0369a1', '#7dd3fc');
  drawWorldBuilding(ctx, -22.4, 11.2, -9.0, 13.6, '#1e3a8a', '#60a5fa');
  drawWorldBuilding(ctx, -20.2, 13.6, -13.0, 19.1, '#9d174d', '#f9a8d4'); // Hits Radio
  drawWorldBuilding(ctx, -16.8, 19.1, -13.0, 25.2, '#9d174d', '#f9a8d4');
  drawWorldBuilding(ctx, -22.8, 25.2, -16.8, 36.8, '#9d174d', '#f9a8d4');
  drawWorldBuilding(ctx, -16.8, 25.2, -13.0, 31.8, '#166534', '#86efac'); // Pos Satpam
  drawWorldBuilding(ctx, -23.2, -13.4, -15.8, 3.6, '#991b1b', '#fca5a5'); // Unikommart
  drawWorldBuilding(ctx, -25.0, 3.6, -23.3, 10.4, '#2d3f2e', '#65a30d'); // HIMA Pergola
  drawWorldBuilding(ctx, 24.4, 33.6 + COURTYARD_RAMP_AND_CLASS_SHIFT_Z, 36.0, 44.4 + COURTYARD_RAMP_AND_CLASS_SHIFT_Z, '#2b3442', '#60a5fa');
  drawWorldBuilding(ctx, 23.45, 44.4 + COURTYARD_RAMP_AND_CLASS_SHIFT_Z, 27.6, 51.5 + COURTYARD_RAMP_AND_CLASS_SHIFT_Z, '#38414e');
  drawWorldBuilding(ctx, 24.2, 51.5 + COURTYARD_RAMP_AND_CLASS_SHIFT_Z, 45.2, 62.6 + COURTYARD_RAMP_AND_CLASS_SHIFT_Z, '#2b3442', '#60a5fa');
  drawWorldBuilding(ctx, 22.8, 51.5 + COURTYARD_RAMP_AND_CLASS_SHIFT_Z, 29.8, 62.6 + COURTYARD_RAMP_AND_CLASS_SHIFT_Z, '#3c4553');

  // South Jl. Dipati Ukur West Ruko Row
  for (let rz = -7; rz <= 74; rz += 11) {
    drawWorldBuilding(ctx, -58.8 + sx, rz - 4.8, -47.5 + sx, rz + 4.8, '#282f3a');
  }
  drawWorldBuilding(ctx, -75.0 + sx, -25.0, -64.0 + sx, -10.0, '#363f4d');

  // South Jl. Dipati Ukur East heritage houses & blocks
  drawWorldBuilding(ctx, -26.0 + sx, 65.0 + KAMPUS_DAGO_FRONT_SHIFT_Z, -13.0 + sx, 81.0 + KAMPUS_DAGO_FRONT_SHIFT_Z, '#282f3a');
  drawWorldBuilding(ctx, -26.0 + sx, -26.5, -13.0 + sx, -15.0, '#282f3a');
  drawWorldBuilding(ctx, -29.3 + sx, -66.0, -17.9 + sx, -28.5, '#282f3a');
  drawWorldBuilding(ctx, -25.5 + sx, -102.0, -5.5 + sx, -70.0, '#343c49');

  // UNIKOM Complex (Warung SPG + Miracle + Smart Building)
  drawWorldBuilding(ctx, -61.6 + sx, -25.6, -51.6 + sx, -20.2, '#166534', '#86efac');
  drawWorldBuilding(ctx, -88.0 + sx, -63.0, -55.0 + sx, -26.0, '#1e3a5f', '#60a5fa');
  drawWorldBuilding(ctx, -92.0 + sx, -119.0, -55.0 + sx, -64.0, '#1d4ed8', '#93c5fd');
  drawWorldBuilding(ctx, -31.5 + sx, -74.6, -29.6 + sx, -69.4, '#0b4da2', '#facc15'); // Halte TMB UNIKOM

  // West Side North of Smart Building (1:1 accurate row!)
  drawWorldBuilding(ctx, -56.0 + sx, -146.2, -47.6 + sx, -142.8, '#7c2d12', '#fdba74'); // Warkop Suka Rasa
  drawWorldBuilding(ctx, -58.0 + sx, -174.6, -48.0 + sx, -147.2, '#2d3643'); // Kebab Monster / Mixue / Uda Ujang / Aragon
  drawWorldBuilding(ctx, -58.0 + sx, -194.6, -47.8 + sx, -174.6, '#713f12', '#facc15'); // KABOBS / RedDoorz / NSP
  drawWorldBuilding(ctx, -56.0 + sx, -211.6, -48.0 + sx, -194.6, '#334155', '#94a3b8'); // REZ / LaundryDay / Kue Pukis
  drawWorldBuilding(ctx, -58.0 + sx, -234.4, -48.2 + sx, -211.6, '#3f362c', '#d6b88d'); // Heritage 90 & Kios DU
  drawWorldBuilding(ctx, -66.0 + sx, -244.8, -48.0 + sx, -234.4, '#b91c1c', '#facc15'); // Real 3D Warmindo Betuah (z = -239.6!)
  drawWorldBuilding(ctx, -58.0 + sx, -268.0, -48.2 + sx, -244.8, '#28323e'); // Akhbar Digital Printing & North strip

  // East Side North of Jl. Raden Patah (1:1 accurate row!)
  drawWorldBuilding(ctx, -19.8 + sx, -145.2, -11.5 + sx, -127.6, '#991b1b', '#fca5a5'); // Richeese Factory
  drawWorldBuilding(ctx, -19.4 + sx, -161.2, -12.2 + sx, -145.2, '#0369a1', '#fde047'); // Indomaret Dipatiukur 85
  drawWorldBuilding(ctx, -31.1 + sx, -174.7, -29.6 + sx, -169.3, '#0b4da2', '#38bdf8'); // Halte TMB DU
  drawWorldBuilding(ctx, -29.8 + sx, -177.7, -17.2 + sx, -161.2, '#2b3440'); // Toko Buku & Kopi
  drawWorldBuilding(ctx, -29.7 + sx, -194.0, -15.0 + sx, -177.7, '#b45309', '#fdba74'); // TOMORO COFFEE
  drawWorldBuilding(ctx, -29.7 + sx, -216.0, -15.0 + sx, -194.0, '#0f766e', '#99f6e4'); // Four C's Cafe & THE RARAY Sae
  drawWorldBuilding(ctx, -25.0 + sx, -228.0, -17.0 + sx, -216.0, '#363d47'); // Colonial Residence Bridge
  drawWorldBuilding(ctx, -24.5 + sx, -264.0, -15.5 + sx, -232.0, '#475569', '#e2e8f0'); // Villa Kolonial Seberang Betuah
}

function drawBetuahWorldLayer(ctx: CanvasRenderingContext2D) {
  ctx.fillStyle = '#1c2720';
  ctx.fillRect(14, -24, 140, 26);

  ctx.fillStyle = '#4c5460';
  ctx.fillRect(16.0, 9.15, 130.5, 8.85);
  ctx.fillRect(113.0, -12.0, 28.5, 18.0);

  ctx.fillStyle = '#2d333c';
  ctx.fillRect(16.0, 6.25, 130.5, 2.9);
  ctx.fillRect(16.0, 18.0, 130.5, 2.2);

  ctx.strokeStyle = 'rgba(203, 213, 225, 0.75)';
  ctx.lineWidth = 0.28;
  ctx.setLineDash([2.6, 2.8]);
  ctx.beginPath();
  ctx.moveTo(16.0, 13.55);
  ctx.lineTo(146.5, 13.55);
  ctx.stroke();
  ctx.setLineDash([]);

  drawWorldBuilding(ctx, 34.8, -6.0, 45.2, 6.0, '#991b1b', '#fca5a5');
  drawWorldBuilding(ctx, 34.8, -18.0, 45.2, -6.0, '#6b21a8', '#d8b4fe');
  drawWorldBuilding(ctx, 24.0, -6.0, 34.0, 6.0, '#2b3340');
  drawWorldBuilding(ctx, 46.0, -6.0, 58.0, 6.0, '#2b3340');
  drawWorldBuilding(ctx, 118.0, -12.0, 138.0, -4.0, '#1d4ed8', '#93c5fd');
}

function drawRadarBlip(
  ctx: CanvasRenderingContext2D,
  bx: number,
  by: number,
  blip: RadarBlip,
  clamped: boolean
) {
  const half = clamped ? 5.2 : 6.2;
  ctx.save();
  ctx.fillStyle = blip.color;
  ctx.strokeStyle = '#07090d';
  ctx.lineWidth = 1.6;

  if (blip.shape === 'diamond') {
    ctx.beginPath();
    ctx.moveTo(bx, by - half - 1.5);
    ctx.lineTo(bx + half + 1.5, by);
    ctx.lineTo(bx, by + half + 1.5);
    ctx.lineTo(bx - half - 1.5, by);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (blip.shape === 'circle') {
    ctx.beginPath();
    ctx.arc(bx, by, half, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else {
    ctx.fillRect(bx - half, by - half, half * 2, half * 2);
    ctx.strokeRect(bx - half, by - half, half * 2, half * 2);
  }

  ctx.fillStyle = '#ffffff';
  ctx.font = `700 ${clamped ? 7.5 : 8.5}px "IBM Plex Sans", Arial, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(blip.label, bx, by + 0.5);
  ctx.restore();
}

export function GtaMinimapHud({ getPlayerTelemetry }: GtaMinimapHudProps) {
  const { showTouchControls, isLandscapePhone } = useMobileLayout();
  const interactionMode = useLabStore((s) => s.interactionMode);
  const locatorOpen = useLabStore((s) => s.locatorOpen);
  const chatOpen = useLabStore((s) => s.chatOpen);
  const hardwareModalOpen = useLabStore((s) => s.hardwareModalOpen);
  const projectorModalOpen = useLabStore((s) => s.projectorModalOpen);
  const acModalOpen = useLabStore((s) => s.acModalOpen);
  const serverCiscoModalOpen = useLabStore((s) => s.serverCiscoModalOpen);
  const betuahCashierModalOpen = useLabStore((s) => s.betuahCashierModalOpen);
  const betuahFridgeModalOpen = useLabStore((s) => s.betuahFridgeModalOpen);
  const betuahOrderSlipModalOpen = useLabStore((s) => s.betuahOrderSlipModalOpen);
  const betuahTvModalOpen = useLabStore((s) => s.betuahTvModalOpen);
  const lecturerModal = useLabStore((s) => s.lecturerModal);

  const activeLocation = useLabStore((s) => s.activeLocation);
  const betuahFloor = useLabStore((s) => s.betuahFloor);
  const betuahInClub = useLabStore((s) => s.betuahInClub);
  const betuahTvPoweredOn = useLabStore((s) => s.betuahTvPoweredOn);
  const playerHealth = useLabStore((s) => s.playerHealth);
  const playerMaxHealth = useLabStore((s) => s.playerMaxHealth);
  const playerWasted = useLabStore((s) => s.playerWasted);
  const mpConn = useMultiplayerStore((s) => s.connectionState);

  const [expanded, setExpanded] = useState(false);
  const [fullMapOpen, setFullMapOpen] = useState(false);
  const [mapZoom, setMapZoom] = useState(1.15);
  const [mapCenter, setMapCenter] = useState<{ x: number; z: number }>({ x: -35, z: -20 });
  const [selectedLegendId, setSelectedLegendId] = useState<string | null>(null);
  const [hoveredLegendId, setHoveredLegendId] = useState<string | null>(null);
  const [legendCategory, setLegendCategory] = useState<LegendCategory>('ALL');
  const [legendSearch, setLegendSearch] = useState('');
  const [legendDrawerOpen, setLegendDrawerOpen] = useState(true);
  const [waypoint, setWaypoint] = useState<ActiveWaypoint | null>(null);
  const [headingCardinal, setHeadingCardinal] = useState<string>('U');
  const [waypointDistM, setWaypointDistM] = useState<number | null>(null);
  const [mapViewportSize, setMapViewportSize] = useState<{ w: number; h: number }>({ w: 960, h: 640 });

  const fullMapContainerRef = useRef<HTMLDivElement | null>(null);
  const fullMapCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const dragRef = useRef<{ active: boolean; moved: boolean; startX: number; startY: number; lastX: number; lastY: number }>({
    active: false,
    moved: false,
    startX: 0,
    startY: 0,
    lastX: 0,
    lastY: 0,
  });

  const visible =
    (interactionMode === 'ROAMING' || interactionMode === 'BETUAH_SEAT') &&
    !playerWasted &&
    !locatorOpen &&
    !chatOpen &&
    !hardwareModalOpen &&
    !projectorModalOpen &&
    !acModalOpen &&
    !serverCiscoModalOpen &&
    !betuahCashierModalOpen &&
    !betuahFridgeModalOpen &&
    !betuahOrderSlipModalOpen &&
    !betuahTvModalOpen &&
    lecturerModal === null;

  const initialZoneLabel = useMemo(() => {
    const t = getPlayerTelemetry();
    return getMinimapZoneLabel(
      activeLocation,
      t?.x ?? 0,
      t?.y ?? 1.66,
      t?.z ?? 0,
      betuahFloor,
      betuahInClub
    );
  }, [activeLocation, betuahFloor, betuahInClub, getPlayerTelemetry]);

  const [zoneLabel, setZoneLabel] = useState<string>(initialZoneLabel);
  const [elevatedBarActive, setElevatedBarActive] = useState(false);
  const lastZoneLabelRef = useRef<string>(initialZoneLabel);
  const lastElevatedRef = useRef<boolean>(false);
  const lastHeadingRef = useRef<string>('U');
  const lastWpDistRef = useRef<number | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const canvas2dSupportedRef = useRef<boolean>(true);

  useEffect(() => {
    if (initialZoneLabel !== lastZoneLabelRef.current) {
      lastZoneLabelRef.current = initialZoneLabel;
      setZoneLabel(initialZoneLabel);
    }
  }, [initialZoneLabel]);

  const toggleExpanded = useCallback(() => {
    setExpanded((prev) => !prev);
  }, []);

  const openFullMap = useCallback(() => {
    const t = getPlayerTelemetry();
    if (t) {
      setMapCenter({ x: t.x, z: t.z });
    }
    setSelectedLegendId(null);
    setFullMapOpen(true);
    if (typeof document !== 'undefined' && document.pointerLockElement) {
      document.exitPointerLock?.();
    }
  }, [getPlayerTelemetry]);

  const toggleFullMap = useCallback(() => {
    setFullMapOpen((prev) => {
      if (!prev) {
        const t = getPlayerTelemetry();
        if (t) setMapCenter({ x: t.x, z: t.z });
        setSelectedLegendId(null);
        if (typeof document !== 'undefined' && document.pointerLockElement) {
          document.exitPointerLock?.();
        }
        return true;
      }
      return false;
    });
  }, [getPlayerTelemetry]);

  useEffect(() => {
    if (!visible && fullMapOpen) {
      setFullMapOpen(false);
    }
  }, [fullMapOpen, visible]);

  useEffect(() => {
    if (!visible) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }
      if (e.code === 'Escape' && fullMapOpen) {
        e.preventDefault();
        e.stopPropagation();
        setFullMapOpen(false);
        return;
      }
      if (e.code === 'KeyM') {
        if (interactionMode === 'BETUAH_SEAT' && betuahTvPoweredOn && !fullMapOpen) return;
        e.preventDefault();
        e.stopPropagation();
        toggleFullMap();
        return;
      }
      if (fullMapOpen) {
        if (e.key === '+' || e.key === '=' || e.code === 'NumpadAdd') {
          e.preventDefault();
          setMapZoom((z) => Math.min(3.0, +(z + 0.25).toFixed(2)));
          return;
        }
        if (e.key === '-' || e.code === 'NumpadSubtract') {
          e.preventDefault();
          setMapZoom((z) => Math.max(0.22, +(z - 0.2).toFixed(2)));
          return;
        }
        if (e.code === 'Home' || e.key === '0') {
          e.preventDefault();
          const t = getPlayerTelemetry();
          if (t) setMapCenter({ x: t.x, z: t.z });
          setMapZoom(1.15);
          return;
        }
      }
      if (e.code === 'KeyZ' && !fullMapOpen) {
        e.preventDefault();
        toggleExpanded();
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [betuahTvPoweredOn, fullMapOpen, getPlayerTelemetry, interactionMode, toggleExpanded, toggleFullMap, visible]);

  // Measure full-bleed map viewport dynamically so HiDPI canvas rendering and pointer hit-testing stay 1:1 exact
  useEffect(() => {
    if (!visible || !fullMapOpen) return;
    const container = fullMapContainerRef.current;
    if (!container) return;

    const updateSize = () => {
      const rect = container.getBoundingClientRect();
      if (rect.width >= 100 && rect.height >= 100) {
        setMapViewportSize({ w: Math.round(rect.width), h: Math.round(rect.height) });
      }
    };
    updateSize();

    if (typeof ResizeObserver === 'function') {
      const ro = new ResizeObserver(updateSize);
      ro.observe(container);
      return () => ro.disconnect();
    }
    window.addEventListener('resize', updateSize);
    return () => window.removeEventListener('resize', updateSize);
  }, [fullMapOpen, visible]);

  // Render full-bleed HiDPI North-Up Cartographic Atlas when fullMapOpen is active
  useEffect(() => {
    if (!visible || !fullMapOpen) return;
    let rafId = 0;
    const legendItems = activeLocation === 'BETUAH' ? BETUAH_LEGEND_ITEMS : LAB_LEGEND_ITEMS;
    const reducedMotion =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const majorLandmarkIds = new Set([
      'lab-pc',
      'smart-bldg',
      'warmindo-betuah',
      'indomaret-85',
      'unikommart',
      'tomoro-coffee',
      'simpang-dago',
      'unpad-dipati-ukur',
      'rs-borromeus',
      'bebek-ali-borme',
      'simpang-du-selatan',
    ]);

    const renderFullMap = () => {
      const canvas = fullMapCanvasRef.current;
      if (canvas && canvas2dSupportedRef.current) {
        let ctx: CanvasRenderingContext2D | null = null;
        try {
          ctx = canvas.getContext('2d');
        } catch {
          canvas2dSupportedRef.current = false;
        }
        if (ctx) {
          const dpr = Math.min(window.devicePixelRatio || 1, 2);
          const w = Math.max(320, mapViewportSize.w);
          const h = Math.max(240, mapViewportSize.h);
          const targetW = Math.round(w * dpr);
          const targetH = Math.round(h * dpr);
          if (canvas.width !== targetW || canvas.height !== targetH) {
            canvas.width = targetW;
            canvas.height = targetH;
          }

          ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
          const cx = w * 0.5;
          const cy = h * 0.5;
          const basePpm = activeLocation === 'BETUAH' ? 5.2 : 2.2;
          const ppm = basePpm * mapZoom;
          const telemetry = getPlayerTelemetry() ?? { x: 0, y: 1.66, z: 0, yaw: 0 };
          const isNorthUpBandung = activeLocation !== 'BETUAH';
          const centerNorthUp = isNorthUpBandung
            ? worldToNorthUpMap(mapCenter.x, mapCenter.z)
            : { mx: mapCenter.x, mz: mapCenter.z };

          // Matte obsidian cartography ground plane
          ctx.fillStyle = '#11151c';
          ctx.fillRect(0, 0, w, h);

          // Restrained survey crosshairs (adaptive 50m / 200m spacing)
          const stepWorld = ppm < 0.7 ? 200 : 50;
          const stepPx = stepWorld * ppm;
          if (stepPx >= 36) {
            ctx.strokeStyle = 'rgba(226, 232, 240, 0.08)';
            ctx.lineWidth = 1;
            const startX = Math.floor((centerNorthUp.mx - cx / ppm) / stepWorld) * stepWorld;
            const endX = centerNorthUp.mx + cx / ppm;
            const startZ = Math.floor((centerNorthUp.mz - cy / ppm) / stepWorld) * stepWorld;
            const endZ = centerNorthUp.mz + cy / ppm;
            ctx.beginPath();
            for (let gx = startX; gx <= endX; gx += stepWorld) {
              const sx = cx + (gx - centerNorthUp.mx) * ppm;
              for (let gz = startZ; gz <= endZ; gz += stepWorld) {
                const sy = cy + (gz - centerNorthUp.mz) * ppm;
                ctx.moveTo(sx - 3.5, sy);
                ctx.lineTo(sx + 3.5, sy);
                ctx.moveTo(sx, sy - 3.5);
                ctx.lineTo(sx, sy + 3.5);
              }
            }
            ctx.stroke();
          }

          // Unified architectural vector geometry (True Real-Life North-Up for Bandung City!)
          ctx.save();
          ctx.translate(cx, cy);
          ctx.scale(ppm, ppm);
          ctx.translate(-centerNorthUp.mx, -centerNorthUp.mz);
          if (isNorthUpBandung) {
            const o = worldToNorthUpMap(0, 0);
            const ux = worldToNorthUpMap(1, 0);
            const uz = worldToNorthUpMap(0, 1);
            ctx.transform(ux.mx - o.mx, ux.mz - o.mz, uz.mx - o.mx, uz.mz - o.mz, o.mx, o.mz);
            drawLabWorldLayer(ctx);
          } else {
            drawBetuahWorldLayer(ctx);
          }
          ctx.restore();

          const toScreen = (wx: number, wz: number) => {
            if (isNorthUpBandung) {
              const mp = worldToNorthUpMap(wx, wz);
              return {
                sx: cx + (mp.mx - centerNorthUp.mx) * ppm,
                sy: cy + (mp.mz - centerNorthUp.mz) * ppm,
              };
            }
            return {
              sx: cx + (wx - mapCenter.x) * ppm,
              sy: cy + (wz - mapCenter.z) * ppm,
            };
          };

          // Live road-snapped GPS route polyline (amber gold with crisp dark casing)
          if (waypoint) {
            const pts = computeGpsRoutePoints(telemetry.x, telemetry.z, waypoint.x, waypoint.z);
            if (pts.length >= 2) {
              ctx.save();
              ctx.lineCap = 'round';
              ctx.lineJoin = 'round';
              ctx.beginPath();
              const p0 = toScreen(pts[0].x, pts[0].z);
              ctx.moveTo(p0.sx, p0.sy);
              for (let i = 1; i < pts.length; i += 1) {
                const pi = toScreen(pts[i].x, pts[i].z);
                ctx.lineTo(pi.sx, pi.sy);
              }
              ctx.strokeStyle = 'rgba(8, 10, 14, 0.92)';
              ctx.lineWidth = 6.5;
              ctx.stroke();
              ctx.strokeStyle = '#f59e0b';
              ctx.lineWidth = 3.0;
              ctx.stroke();

              // Subtle moving flow ticks along route (disabled when reduced motion is active)
              if (!reducedMotion) {
                ctx.strokeStyle = 'rgba(254, 243, 199, 0.75)';
                ctx.lineWidth = 1.6;
                ctx.setLineDash([6, 14]);
                ctx.lineDashOffset = -(performance.now() * 0.025);
                ctx.stroke();
                ctx.setLineDash([]);
              }
              ctx.restore();
            }
          }

          // Crisp street & district cartography typography with dark halo casing
          const drawHaloLabel = (
            text: string,
            sx: number,
            sy: number,
            font: string,
            fill: string,
            rotateRad = 0,
            align: CanvasTextAlign = 'center'
          ) => {
            ctx.save();
            ctx.translate(sx, sy);
            if (rotateRad !== 0) ctx.rotate(rotateRad);
            ctx.font = font;
            ctx.textAlign = align;
            ctx.textBaseline = 'middle';
            ctx.lineJoin = 'round';
            ctx.lineWidth = 3.2;
            ctx.strokeStyle = 'rgba(11, 14, 20, 0.92)';
            ctx.strokeText(text, 0, 0);
            ctx.fillStyle = fill;
            ctx.fillText(text, 0, 0);
            ctx.restore();
          };

          if (activeLocation !== 'BETUAH') {
            const drawRoadLabelBetween = (
              text: string,
              a: { x: number; z: number },
              b: { x: number; z: number },
              font = '700 9.5px "IBM Plex Sans", Arial, sans-serif',
              fill = 'rgba(226, 232, 240, 0.88)'
            ) => {
              const sa = toScreen(a.x, a.z);
              const sb = toScreen(b.x, b.z);
              const midX = (sa.sx + sb.sx) * 0.5;
              const midY = (sa.sy + sb.sy) * 0.5;
              let ang = Math.atan2(sb.sy - sa.sy, sb.sx - sa.sx);
              if (ang > Math.PI * 0.5) ang -= Math.PI;
              if (ang < -Math.PI * 0.5) ang += Math.PI;
              drawHaloLabel(text, midX, midY, font, fill, ang);
            };

            const majorFont = '700 10.5px "IBM Plex Sans", Arial, sans-serif';
            const minorFont = '700 9px "IBM Plex Sans", Arial, sans-serif';
            drawRoadLabelBetween('JL. IR. H. JUANDA (DAGO)', BANDUNG_NODES.JUANDA_RP, BANDUNG_NODES.JUANDA_TU, majorFont);
            drawRoadLabelBetween('JL. IR. H. JUANDA', BANDUNG_NODES.JUANDA_HASANUDIN, BANDUNG_NODES.SIMPANG_DU_SEL, majorFont);
            drawRoadLabelBetween('JL. DIPATI UKUR', BANDUNG_NODES.DU_UNIKOM, BANDUNG_NODES.DU_BETUAH, majorFont);
            drawRoadLabelBetween('JL. DIPATI UKUR', BANDUNG_NODES.DU_KYAI_LUHUR, BANDUNG_NODES.DU_KYAI_GEDE, majorFont);
            drawRoadLabelBetween('JL. TEUKU UMAR', BANDUNG_NODES.JUANDA_TU, BANDUNG_NODES.RP_TEUKU_UMAR, minorFont);
            drawRoadLabelBetween('JL. HASANUDIN', BANDUNG_NODES.SURYA_HASANUDIN, BANDUNG_NODES.HASAN_UNPAD, minorFont);
            drawRoadLabelBetween('JL. RADEN PATAH', BANDUNG_NODES.RP_NORTH, BANDUNG_NODES.RP_TEUKU_UMAR, minorFont);
            drawRoadLabelBetween('JL. SURYA KENCANA', BANDUNG_NODES.RP_TEUKU_UMAR, BANDUNG_NODES.SURYA_HASANUDIN, minorFont);
            drawRoadLabelBetween('JL. MULTATULI', BANDUNG_NODES.RP_MULTATULI, BANDUNG_NODES.DU_MULTATULI, minorFont);
            drawRoadLabelBetween('JL. TENGKU ANGKASA', BANDUNG_NODES.MULTATULI_ANGKASA, BANDUNG_NODES.TU_ANGKASA, minorFont);
            drawRoadLabelBetween('JL. KYAI GEDE UTAMA', BANDUNG_NODES.KYAI_GEDE_N, BANDUNG_NODES.DU_KYAI_GEDE, minorFont);
            drawRoadLabelBetween('JL. PAGER GUNUNG', BANDUNG_NODES.HASAN_PAGER, BANDUNG_NODES.DU_PAGER_GUNUNG, minorFont);
            drawRoadLabelBetween('JL. KYAI LUHUR', BANDUNG_NODES.HASAN_KYAI_LUHUR, BANDUNG_NODES.DU_KYAI_LUHUR, minorFont);
            drawRoadLabelBetween('JL. SEKELOA', BANDUNG_NODES.DU_SEKELOA, BANDUNG_NODES.SEKELOA_END, minorFont, 'rgba(203, 213, 225, 0.78)');
            drawRoadLabelBetween('JL. SINGA PERBANGSA', BANDUNG_NODES.DU_SINGA, BANDUNG_NODES.SINGA_END, minorFont, 'rgba(203, 213, 225, 0.78)');
            drawRoadLabelBetween('JL. H. WASID', BANDUNG_NODES.DU_WASID_N, BANDUNG_NODES.H_WASID_END, minorFont, 'rgba(203, 213, 225, 0.78)');
            drawRoadLabelBetween('JL. PENATA YUDHA', BANDUNG_NODES.DU_H_WASID, BANDUNG_NODES.PENATA_YUDHA_END, minorFont, 'rgba(203, 213, 225, 0.78)');
          }

          // Remote multiplayer player dots
          const mp = useMultiplayerStore.getState();
          for (const remote of Object.values(mp.remoteStates)) {
            if (remote.player_id === mp.playerId) continue;
            const rp = toScreen(remote.position.x, remote.position.z);
            ctx.beginPath();
            ctx.arc(rp.sx, rp.sy, 5, 0, Math.PI * 2);
            ctx.fillStyle = remote.avatar_color || '#38bdf8';
            ctx.fill();
            ctx.lineWidth = 1.8;
            ctx.strokeStyle = '#0b0e14';
            ctx.stroke();
          }

          // Landmark markers with disciplined 3-category palette + zoom-adaptive labels + focus ring
          const pulse = reducedMotion ? 0.5 : 0.5 + 0.5 * Math.sin(performance.now() * 0.005);
          const visibleIds = new Set(
            legendItems
              .filter((it) => legendCategory === 'ALL' || it.category === legendCategory)
              .map((it) => it.id)
          );

          for (const item of legendItems) {
            const p = toScreen(item.x, item.z);
            const isSelected = selectedLegendId === item.id;
            const isHovered = hoveredLegendId === item.id;
            const dimmed = !visibleIds.has(item.id) && !isSelected && !isHovered;

            if (isSelected || isHovered) {
              ctx.beginPath();
              ctx.arc(p.sx, p.sy, isSelected ? 14 + pulse * 3.5 : 13.5, 0, Math.PI * 2);
              ctx.strokeStyle = isSelected
                ? `rgba(245, 158, 11, ${0.55 + pulse * 0.4})`
                : 'rgba(232, 236, 242, 0.65)';
              ctx.lineWidth = isSelected ? 2.2 : 1.5;
              ctx.stroke();
            }

            ctx.save();
            if (dimmed) ctx.globalAlpha = 0.28;
            ctx.translate(p.sx, p.sy);
            ctx.fillStyle = isSelected ? '#f59e0b' : item.color;
            ctx.strokeStyle = '#0b0e14';
            ctx.lineWidth = 1.8;
            if (item.shape === 'square') {
              ctx.fillRect(-7.5, -7.5, 15, 15);
              ctx.strokeRect(-7.5, -7.5, 15, 15);
            } else if (item.shape === 'diamond') {
              ctx.rotate(Math.PI / 4);
              ctx.fillRect(-6.2, -6.2, 12.4, 12.4);
              ctx.strokeRect(-6.2, -6.2, 12.4, 12.4);
              ctx.rotate(-Math.PI / 4);
            } else {
              ctx.beginPath();
              ctx.arc(0, 0, 7.8, 0, Math.PI * 2);
              ctx.fill();
              ctx.stroke();
            }
            ctx.fillStyle = isSelected ? '#0e1218' : '#ffffff';
            ctx.font = '800 8px "IBM Plex Sans", Arial, sans-serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(item.label, 0, 0.5);
            ctx.restore();

            // Zoom-adaptive cartographic text labels beside pins
            const showLabel =
              isSelected ||
              isHovered ||
              (!dimmed && (mapZoom >= 1.1 || (mapZoom >= 0.35 && majorLandmarkIds.has(item.id))));
            if (showLabel) {
              drawHaloLabel(
                item.title,
                p.sx + 13,
                p.sy,
                `${isSelected || isHovered ? '700 10.5px' : '600 9.5px'} "IBM Plex Sans", Arial, sans-serif`,
                isSelected ? '#fbbf24' : '#e8ecf2',
                0,
                'left'
              );
            }
          }

          // Active custom GPS waypoint diamond marker (when not overlapping a selected landmark)
          if (waypoint && !selectedLegendId) {
            const wp = toScreen(waypoint.x, waypoint.z);
            ctx.save();
            ctx.beginPath();
            ctx.arc(wp.sx, wp.sy, 11 + pulse * 3, 0, Math.PI * 2);
            ctx.strokeStyle = `rgba(245, 158, 11, ${0.45 + pulse * 0.4})`;
            ctx.lineWidth = 1.6;
            ctx.stroke();

            ctx.translate(wp.sx, wp.sy);
            ctx.rotate(Math.PI / 4);
            ctx.fillStyle = '#f59e0b';
            ctx.strokeStyle = '#0b0e14';
            ctx.lineWidth = 2;
            ctx.fillRect(-5.5, -5.5, 11, 11);
            ctx.strokeRect(-5.5, -5.5, 11, 11);
            ctx.restore();
          }

          // Player live directional chevron (rotated accurately to North-Up map orientation!)
          const pp = toScreen(telemetry.x, telemetry.z);
          const pf = toScreen(
            telemetry.x - Math.sin(telemetry.yaw) * 4,
            telemetry.z - Math.cos(telemetry.yaw) * 4
          );
          const chevronRot = Math.atan2(pf.sx - pp.sx, -(pf.sy - pp.sy));
          ctx.save();
          ctx.translate(pp.sx, pp.sy);
          ctx.rotate(chevronRot);
          ctx.beginPath();
          ctx.moveTo(0, -10.5);
          ctx.lineTo(7, 7.2);
          ctx.lineTo(0, 3.2);
          ctx.lineTo(-7, 7.2);
          ctx.closePath();
          ctx.fillStyle = '#ffffff';
          ctx.fill();
          ctx.lineWidth = 2;
          ctx.strokeStyle = '#0b0e14';
          ctx.stroke();
          ctx.restore();
        }
      }
      rafId = window.requestAnimationFrame(renderFullMap);
    };

    renderFullMap();
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [
    activeLocation,
    fullMapOpen,
    getPlayerTelemetry,
    hoveredLegendId,
    legendCategory,
    mapCenter.x,
    mapCenter.z,
    mapViewportSize.h,
    mapViewportSize.w,
    mapZoom,
    selectedLegendId,
    visible,
    waypoint,
  ]);

  const mapWidth = showTouchControls
    ? expanded
      ? 216
      : isLandscapePhone
        ? 122
        : 138
    : expanded
      ? 320
      : 220;
  const mapHeight = showTouchControls
    ? expanded
      ? 136
      : isLandscapePhone
        ? 76
        : 86
    : expanded
      ? 204
      : 136;

  useEffect(() => {
    if (!visible) return;
    let rafId = 0;

    const renderRadarFrame = () => {
      const canvas = canvasRef.current;
      const telemetry = getPlayerTelemetry() ?? { x: 0, y: 1.66, z: 0, yaw: 0 };
      const lab = useLabStore.getState();

      const nextZone = getMinimapZoneLabel(
        lab.activeLocation,
        telemetry.x,
        telemetry.y,
        telemetry.z,
        lab.betuahFloor,
        lab.betuahInClub
      );
      if (nextZone !== lastZoneLabelRef.current) {
        lastZoneLabelRef.current = nextZone;
        setZoneLabel(nextZone);
      }

      const nextHeading = getCardinalHeading(telemetry.yaw);
      if (nextHeading !== lastHeadingRef.current) {
        lastHeadingRef.current = nextHeading;
        setHeadingCardinal(nextHeading);
      }

      const nextWpDist = waypoint
        ? Math.round(Math.hypot(waypoint.x - telemetry.x, waypoint.z - telemetry.z))
        : null;
      if (nextWpDist !== lastWpDistRef.current) {
        lastWpDistRef.current = nextWpDist;
        setWaypointDistM(nextWpDist);
      }

      const isElevated =
        lab.activeLocation === 'BETUAH'
          ? lab.betuahFloor >= 2 || telemetry.y >= 2.8
          : telemetry.y >= 2.2 || telemetry.x <= -29.6 + DIPATI_UKUR_SHIFT_X;
      if (isElevated !== lastElevatedRef.current) {
        lastElevatedRef.current = isElevated;
        setElevatedBarActive(isElevated);
      }

      if (canvas && canvas2dSupportedRef.current) {
        let ctx: CanvasRenderingContext2D | null = null;
        try {
          ctx = canvas.getContext('2d');
        } catch {
          ctx = null;
        }
        if (!ctx) {
          canvas2dSupportedRef.current = false;
        }
        if (ctx) {
          const dpr = Math.min(window.devicePixelRatio || 1, 2);
          const targetW = Math.round(mapWidth * dpr);
          const targetH = Math.round(mapHeight * dpr);
          if (canvas.width !== targetW || canvas.height !== targetH) {
            canvas.width = targetW;
            canvas.height = targetH;
          }

          ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
          ctx.fillStyle = '#14171d';
          ctx.fillRect(0, 0, mapWidth, mapHeight);

          const cx = mapWidth * 0.5;
          const cy = mapHeight * 0.58;
          const baseScale = showTouchControls ? (expanded ? 1.55 : 1.72) : expanded ? 1.38 : 2.45;

          // Heading-up rotated world geometry
          ctx.save();
          ctx.translate(cx, cy);
          ctx.rotate(telemetry.yaw);
          ctx.scale(baseScale, baseScale);
          ctx.translate(-telemetry.x, -telemetry.z);

          drawLabWorldLayer(ctx);

          // Active GPS route line in world space
          if (waypoint) {
            const pts = computeGpsRoutePoints(telemetry.x, telemetry.z, waypoint.x, waypoint.z);
            if (pts.length >= 2) {
              ctx.lineCap = 'round';
              ctx.lineJoin = 'round';
              ctx.beginPath();
              ctx.moveTo(pts[0].x, pts[0].z);
              for (let i = 1; i < pts.length; i += 1) {
                ctx.lineTo(pts[i].x, pts[i].z);
              }
              ctx.strokeStyle = 'rgba(9, 11, 15, 0.85)';
              ctx.lineWidth = 4.2 / baseScale;
              ctx.stroke();
              ctx.strokeStyle = '#f59e0b';
              ctx.lineWidth = 2.2 / baseScale;
              ctx.stroke();
            }
          }
          ctx.restore();

          // Subtle radial edge vignette so roads taper smoothly into the obsidian frame
          const vig = ctx.createRadialGradient(
            cx,
            cy,
            Math.min(mapWidth, mapHeight) * 0.28,
            cx,
            cy,
            Math.max(mapWidth, mapHeight) * 0.72
          );
          vig.addColorStop(0, 'rgba(0, 0, 0, 0)');
          vig.addColorStop(1, 'rgba(6, 8, 12, 0.55)');
          ctx.fillStyle = vig;
          ctx.fillRect(0, 0, mapWidth, mapHeight);

          // Upright landmark blips
          void BETUAH_MAP_BLIPS;
          const blips = LAB_MAP_BLIPS;
          for (const blip of blips) {
            const loc = worldToRadarLocal(blip.x, blip.z, telemetry.x, telemetry.z, telemetry.yaw);
            const rawX = cx + loc.right * baseScale;
            const rawY = cy - loc.forward * baseScale;
            const inBounds =
              rawX >= 9 && rawX <= mapWidth - 9 && rawY >= 9 && rawY <= mapHeight - 9;
            if (inBounds) {
              drawRadarBlip(ctx, rawX, rawY, blip, false);
            } else if (blip.clampToEdge) {
              const clampedPos = clampScreenPointToBox(cx, cy, rawX, rawY, 10, 10, mapWidth, mapHeight);
              drawRadarBlip(ctx, clampedPos.x, clampedPos.y, blip, true);
            }
          }

          // Active GPS waypoint diamond blip (edge-clamped when off-radar, clean geometric mark without emoji/star glyph)
          if (waypoint) {
            const wLoc = worldToRadarLocal(waypoint.x, waypoint.z, telemetry.x, telemetry.z, telemetry.yaw);
            const rawX = cx + wLoc.right * baseScale;
            const rawY = cy - wLoc.forward * baseScale;
            const pos = clampScreenPointToBox(cx, cy, rawX, rawY, 10, 10, mapWidth, mapHeight);
            drawRadarBlip(
              ctx,
              pos.x,
              pos.y,
              { x: waypoint.x, z: waypoint.z, label: 'G', color: '#f59e0b', shape: 'diamond' },
              pos.clamped
            );
          }

          // Remote multiplayer player dots
          const mp = useMultiplayerStore.getState();
          for (const p of mp.players) {
            if (p.player_id === mp.playerId || p.connection_status !== 'online') continue;
            const pos = mp.remoteStates[p.player_id]?.position ?? {
              x: p.pos_x,
              z: p.pos_z,
            };
            const peerInBetuah = pos.x >= 15.5 && pos.z <= 22.0;
            const sameWorld = lab.activeLocation === 'BETUAH' ? peerInBetuah : !peerInBetuah;
            if (!sameWorld) continue;
            const local = worldToRadarLocal(pos.x, pos.z, telemetry.x, telemetry.z, telemetry.yaw);
            const rx = cx + local.right * baseScale;
            const ry = cy - local.forward * baseScale;
            if (rx >= 4 && rx <= mapWidth - 4 && ry >= 4 && ry <= mapHeight - 4) {
              ctx.beginPath();
              ctx.arc(rx, ry, 4, 0, Math.PI * 2);
              ctx.fillStyle = p.avatar_color || '#38bdf8';
              ctx.fill();
              ctx.lineWidth = 1.4;
              ctx.strokeStyle = '#ffffff';
              ctx.stroke();
            }
          }

          // Subtle Player Vision Cone
          const coneGrad = ctx.createLinearGradient(cx, cy, cx, cy - 34);
          coneGrad.addColorStop(0, 'rgba(255, 255, 255, 0.22)');
          coneGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
          ctx.fillStyle = coneGrad;
          ctx.beginPath();
          ctx.moveTo(cx, cy);
          ctx.lineTo(cx - 18, cy - 34);
          ctx.lineTo(cx + 18, cy - 34);
          ctx.closePath();
          ctx.fill();

          // Center Player Arrow Chevron
          ctx.save();
          ctx.translate(cx, cy);
          ctx.beginPath();
          ctx.moveTo(0, -7.2);
          ctx.lineTo(5.6, 6);
          ctx.lineTo(0, 2.6);
          ctx.lineTo(-5.6, 6);
          ctx.closePath();
          ctx.fillStyle = '#ffffff';
          ctx.fill();
          ctx.lineWidth = 1.6;
          ctx.strokeStyle = '#07090d';
          ctx.stroke();
          ctx.restore();

          // Orbiting North ('N') Badge along inner rim
          const northDirX = Math.sin(telemetry.yaw);
          const northDirY = -Math.cos(telemetry.yaw);
          const northPos = clampScreenPointToBox(
            cx,
            cy,
            cx + northDirX * 500,
            cy + northDirY * 500,
            10,
            10,
            mapWidth,
            mapHeight
          );
          ctx.beginPath();
          ctx.arc(northPos.x, northPos.y, 6.8, 0, Math.PI * 2);
          ctx.fillStyle = '#090b0f';
          ctx.fill();
          ctx.lineWidth = 1.3;
          ctx.strokeStyle = 'rgba(244, 245, 247, 0.72)';
          ctx.stroke();
          ctx.fillStyle = '#f4f5f7';
          ctx.font = '800 8.5px "IBM Plex Sans", Arial, sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('N', northPos.x, northPos.y + 0.5);
        }
      }

      rafId = window.requestAnimationFrame(renderRadarFrame);
    };

    renderRadarFrame();
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [expanded, getPlayerTelemetry, isLandscapePhone, mapHeight, mapWidth, showTouchControls, visible, waypoint]);

  if (!visible) return null;

  const allLegendItems = activeLocation === 'BETUAH' ? BETUAH_LEGEND_ITEMS : LAB_LEGEND_ITEMS;
  const normalizedSearch = legendSearch.trim().toLowerCase();
  const filteredLegendItems = allLegendItems.filter((it) => {
    if (legendCategory !== 'ALL' && it.category !== legendCategory) return false;
    if (!normalizedSearch) return true;
    return (
      it.title.toLowerCase().includes(normalizedSearch) ||
      it.subtitle.toLowerCase().includes(normalizedSearch) ||
      it.label.toLowerCase().includes(normalizedSearch)
    );
  });
  const liveTelemetry = fullMapOpen ? (getPlayerTelemetry() ?? { x: 0, y: 1.66, z: 0, yaw: 0 }) : null;
  const fullMapPpm = (activeLocation === 'BETUAH' ? 5.2 : 2.2) * mapZoom;
  const scaleMeters = fullMapPpm >= 5.0 ? 10 : fullMapPpm >= 2.2 ? 25 : fullMapPpm >= 1.0 ? 50 : 200;
  const scaleBarPx = Math.round(scaleMeters * fullMapPpm);
  const activeHoverItem = hoveredLegendId
    ? allLegendItems.find((it) => it.id === hoveredLegendId) ?? null
    : null;
  const activeWaypointDist =
    waypoint && liveTelemetry
      ? Math.round(Math.hypot(waypoint.x - liveTelemetry.x, waypoint.z - liveTelemetry.z))
      : waypointDistM;

  const findLandmarkAtClientPoint = (clientX: number, clientY: number): MapLegendItem | null => {
    const container = fullMapContainerRef.current;
    if (!container) return null;
    const rect = container.getBoundingClientRect();
    const sx = clientX - rect.left;
    const sy = clientY - rect.top;
    const cx = rect.width * 0.5;
    const cy = rect.height * 0.5;
    const isNorthUp = activeLocation !== 'BETUAH';
    const centerM = isNorthUp
      ? worldToNorthUpMap(mapCenter.x, mapCenter.z)
      : { mx: mapCenter.x, mz: mapCenter.z };
    let best: MapLegendItem | null = null;
    let bestDist = 16;
    for (const item of allLegendItems) {
      const im = isNorthUp ? worldToNorthUpMap(item.x, item.z) : { mx: item.x, mz: item.z };
      const ix = cx + (im.mx - centerM.mx) * fullMapPpm;
      const iy = cy + (im.mz - centerM.mz) * fullMapPpm;
      const d = Math.hypot(sx - ix, sy - iy);
      if (d <= bestDist) {
        bestDist = d;
        best = item;
      }
    }
    return best;
  };

  return (
    <>
      <aside
        data-testid="gta-minimap-hud"
        data-expanded={expanded ? 'true' : 'false'}
        aria-label="Radar Minimap"
        className={`pointer-events-auto fixed z-15 app-ui select-none ${
          showTouchControls
            ? isLandscapePhone
              ? 'left-2.5 bottom-[124px]'
              : 'left-2.5 bottom-[142px]'
            : 'left-4 bottom-4'
        }`}
      >
        <div className="relative rounded-[2px] bg-[#0a0c10] border border-white/15 shadow-[0_10px_28px_rgba(0,0,0,0.68)] overflow-hidden">
          <button
            type="button"
            onClick={openFullMap}
            data-testid="gta-minimap-open-map-btn"
            title="Buka Peta & Legend (M)"
            aria-label="Buka Peta & Legend"
            className="absolute top-1.5 left-1.5 z-10 inline-flex items-center gap-1 rounded-[2px] bg-[#0a0c10]/85 hover:bg-white/15 border border-white/15 px-1.5 py-0.5 text-[9px] app-mono font-bold text-[#e2e6ee] hover:text-white transition-colors active:scale-[0.97]"
          >
            <MapIcon className="w-2.5 h-2.5 text-[#f59e0b]" aria-hidden="true" />
            <span>M</span>
          </button>

          <button
            type="button"
            onClick={toggleExpanded}
            title={expanded ? 'Perkecil Minimap (Z)' : 'Perluas Minimap (Z)'}
            aria-label={expanded ? 'Perkecil Minimap' : 'Perluas Minimap'}
            className="group block text-left overflow-hidden focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f59e0b]"
          >
            <div className="relative" style={{ width: mapWidth, height: mapHeight }}>
              <canvas
                ref={canvasRef}
                width={mapWidth}
                height={mapHeight}
                className="block w-full h-full"
              />

              {/* Crisp 1px inner reticle rim */}
              <div className="pointer-events-none absolute inset-0 border border-white/10" />

              {/* Top-right Zoom Trigger */}
              <div className="pointer-events-none absolute top-1.5 right-1.5 inline-flex items-center gap-1 rounded-[2px] bg-[#0a0c10]/85 border border-white/15 px-1.5 py-0.5 text-[9px] app-mono font-semibold text-[#cbd5e1] group-hover:text-white">
                {expanded ? (
                  <Minimize2 className="w-2.5 h-2.5 text-white/80" aria-hidden="true" />
                ) : (
                  <Maximize2 className="w-2.5 h-2.5 text-white/80" aria-hidden="true" />
                )}
                <span>{showTouchControls ? (expanded ? '1x' : '2x') : 'Z'}</span>
              </div>

              {/* Active GPS Waypoint Distance Chip (only when waypoint is set) */}
              {waypoint && waypointDistM !== null && (
                <div
                  data-testid="minimap-waypoint-chip"
                  className="pointer-events-none absolute bottom-1.5 right-1.5 inline-flex items-center gap-1 rounded-[2px] bg-[#0a0c10]/88 border border-[#f59e0b]/55 px-1.5 py-0.5 text-[9px] app-mono font-bold text-[#fbbf24] tabular-nums"
                >
                  <Navigation className="w-2.5 h-2.5 fill-current" aria-hidden="true" />
                  <span>{waypointDistM}m</span>
                </div>
              )}
            </div>

            {/* Segmented Open-World Health & Telemetry Bars */}
            {(() => {
              const hpPercent = Math.max(
                0,
                Math.min(100, Math.round((playerHealth / Math.max(1, playerMaxHealth)) * 100))
              );
              const isLowHp = hpPercent <= 25;
              const isMidHp = hpPercent > 25 && hpPercent <= 50;
              const hpFillClass = isLowHp
                ? 'bg-[#ef4444] motion-safe:animate-pulse'
                : isMidHp
                  ? 'bg-[#f59e0b]'
                  : 'bg-[#22c55e]';
              const hpTrackClass = isLowHp ? 'bg-[#3f0d12]' : 'bg-[#122a1e]';
              const hpTextClass = isLowHp
                ? 'text-[#f87171]'
                : isMidHp
                  ? 'text-[#fbbf24]'
                  : 'text-[#4ade80]';
              return (
                <>
                  <div
                    className="flex items-center gap-[2px] bg-[#06080c] px-[2px] py-[2px]"
                    style={{ width: mapWidth }}
                  >
                    <div
                      data-testid="player-health-bar"
                      role="progressbar"
                      aria-label="Kesehatan Pemain"
                      aria-valuemin={0}
                      aria-valuemax={playerMaxHealth}
                      aria-valuenow={playerHealth}
                      title={`HP ${playerHealth}/${playerMaxHealth}`}
                      className={`relative h-[6px] flex-[2] rounded-[1px] overflow-hidden ${hpTrackClass}`}
                    >
                      <span
                        className={`block h-full transition-[width,background-color] duration-150 ${hpFillClass}`}
                        style={{ width: `${hpPercent}%` }}
                      />
                      {/* Hairline tactical segment ticks */}
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-0"
                        style={{
                          backgroundImage:
                            'repeating-linear-gradient(to right, transparent 0, transparent calc(20% - 1px), rgba(6,8,12,0.75) calc(20% - 1px), rgba(6,8,12,0.75) 20%)',
                        }}
                      />
                    </div>
                    <span
                      aria-hidden="true"
                      className={`h-[6px] flex-1 rounded-[1px] ${
                        mpConn === 'connected' ? 'bg-[#38bdf8]' : 'bg-[#374151]'
                      }`}
                      title={mpConn === 'connected' ? 'Online' : 'Lokal'}
                    />
                    <span
                      aria-hidden="true"
                      className={`h-[6px] flex-1 rounded-[1px] ${
                        elevatedBarActive ? 'bg-[#f59e0b]' : 'bg-[#64748b]'
                      }`}
                    />
                  </div>

                  {/* Crisp Street / Zone Strip + Cardinal Heading + Live HP */}
                  <div
                    className="flex items-center justify-between gap-1.5 bg-[#0a0c10] px-2 py-[3px] border-t border-white/10"
                    style={{ width: mapWidth }}
                  >
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span
                        aria-hidden="true"
                        className="app-mono text-[8.5px] font-bold text-[#94a3b8] shrink-0"
                      >
                        {headingCardinal}
                      </span>
                      <span
                        data-testid="gta-minimap-zone"
                        className="app-mono text-[9.5px] font-bold tracking-wide text-[#f4f5f7] truncate"
                      >
                        {zoneLabel}
                      </span>
                    </div>
                    <span
                      data-testid="player-health-value"
                      className={`inline-flex items-center gap-0.5 shrink-0 app-mono text-[9.5px] font-extrabold tabular-nums ${hpTextClass}`}
                      title={`Darah: ${playerHealth}/${playerMaxHealth}`}
                    >
                      <Heart className="w-2.5 h-2.5 fill-current" aria-hidden="true" />
                      <span>{playerHealth}</span>
                    </span>
                  </div>
                </>
              );
            })()}
          </button>
        </div>
      </aside>

      {fullMapOpen && (
        <div
          data-testid="gta-full-map-modal"
          role="dialog"
          aria-modal="true"
          aria-label="Peta Kampus UNIKOM & Jl. Dipati Ukur"
          className="pointer-events-auto fixed inset-0 z-40 app-ui select-none bg-[#11151c] overflow-hidden"
        >
          {/* Full-Bleed HiDPI Interactive Cartographic Canvas */}
          <div
            ref={fullMapContainerRef}
            className={`absolute inset-0 touch-none ${
              activeHoverItem ? 'cursor-pointer' : 'cursor-grab active:cursor-grabbing'
            }`}
            onPointerDown={(e) => {
              if (e.button !== 0 && e.pointerType === 'mouse') return;
              e.currentTarget.setPointerCapture?.(e.pointerId);
              dragRef.current = {
                active: true,
                moved: false,
                startX: e.clientX,
                startY: e.clientY,
                lastX: e.clientX,
                lastY: e.clientY,
              };
            }}
            onPointerMove={(e) => {
              if (dragRef.current.active) {
                const dx = e.clientX - dragRef.current.lastX;
                const dy = e.clientY - dragRef.current.lastY;
                if (
                  Math.hypot(e.clientX - dragRef.current.startX, e.clientY - dragRef.current.startY) > 5
                ) {
                  dragRef.current.moved = true;
                }
                dragRef.current.lastX = e.clientX;
                dragRef.current.lastY = e.clientY;
                setMapCenter((c) => {
                  if (activeLocation !== 'BETUAH') {
                    const curM = worldToNorthUpMap(c.x, c.z);
                    return northUpMapToWorld(curM.mx - dx / fullMapPpm, curM.mz - dy / fullMapPpm);
                  }
                  return { x: c.x - dx / fullMapPpm, z: c.z - dy / fullMapPpm };
                });
                return;
              }
              const hit = findLandmarkAtClientPoint(e.clientX, e.clientY);
              setHoveredLegendId(hit ? hit.id : null);
            }}
            onPointerUp={(e) => {
              const wasClick = dragRef.current.active && !dragRef.current.moved;
              dragRef.current.active = false;
              if (wasClick && fullMapContainerRef.current) {
                const hit = findLandmarkAtClientPoint(e.clientX, e.clientY);
                if (hit) {
                  setSelectedLegendId(hit.id);
                  setMapCenter({ x: hit.x, z: hit.z });
                  setMapZoom((z) => Math.max(z, 1.35));
                  setWaypoint({ x: hit.x, z: hit.z, label: hit.title });
                  return;
                }
                const rect = fullMapContainerRef.current.getBoundingClientRect();
                const sx = e.clientX - rect.left;
                const sy = e.clientY - rect.top;
                let wx: number;
                let wz: number;
                if (activeLocation !== 'BETUAH') {
                  const curM = worldToNorthUpMap(mapCenter.x, mapCenter.z);
                  const wp = northUpMapToWorld(
                    curM.mx + (sx - rect.width * 0.5) / fullMapPpm,
                    curM.mz + (sy - rect.height * 0.5) / fullMapPpm
                  );
                  wx = wp.x;
                  wz = wp.z;
                } else {
                  wx = mapCenter.x + (sx - rect.width * 0.5) / fullMapPpm;
                  wz = mapCenter.z + (sy - rect.height * 0.5) / fullMapPpm;
                }
                setSelectedLegendId(null);
                setWaypoint({ x: wx, z: wz, label: 'Titik GPS Kustom' });
              }
            }}
            onPointerCancel={() => {
              dragRef.current.active = false;
            }}
            onPointerLeave={() => {
              dragRef.current.active = false;
              setHoveredLegendId(null);
            }}
            onWheel={(e) => {
              e.preventDefault();
              setMapZoom((z) =>
                Math.max(0.22, Math.min(3.0, +(z + (e.deltaY < 0 ? 0.16 : -0.16)).toFixed(2)))
              );
            }}
          >
            <canvas
              ref={fullMapCanvasRef}
              width={mapViewportSize.w}
              height={mapViewportSize.h}
              className="block w-full h-full"
            />
          </div>

          {/* Top Bar: Architectural Title Strip (Left) + Active Route & Close Controls (Right) */}
          <header className="pointer-events-none absolute top-3 left-3 right-3 z-20 flex flex-wrap items-start justify-between gap-2">
            <div className="pointer-events-auto flex items-center gap-3 px-3.5 py-2 rounded-[2px] bg-[#0e1218] border border-white/14 shadow-[0_8px_24px_rgba(4,6,10,0.55)]">
              <MapIcon className="w-4 h-4 text-[#f59e0b] shrink-0" strokeWidth={1.75} aria-hidden="true" />
              <div className="min-w-0">
                <h2 className="app-display text-xs sm:text-[13px] font-bold tracking-[0.06em] text-[#e8ecf2] leading-tight uppercase">
                  {activeLocation === 'BETUAH' ? 'Peta Warmindo Betuah' : 'Peta Dipati Ukur & UNIKOM'}
                </h2>
                <div className="flex items-center gap-2 mt-0.5 text-[11px] app-mono text-[#a3b1c6] tabular-nums">
                  <span className="truncate max-w-[180px] sm:max-w-[260px] text-[#e8ecf2] font-medium">
                    {zoneLabel}
                  </span>
                  {liveTelemetry && (
                    <>
                      <span aria-hidden="true" className="text-white/25">/</span>
                      <span>
                        X {Math.round(liveTelemetry.x)} Z {Math.round(liveTelemetry.z)}
                      </span>
                      <span aria-hidden="true" className="text-white/25">/</span>
                      <span>Arah {headingCardinal}</span>
                    </>
                  )}
                </div>
              </div>
            </div>

            <div className="pointer-events-auto flex items-center gap-2">
              {waypoint && (
                <div className="flex items-center gap-2 pl-3 pr-1.5 py-1 rounded-[2px] bg-[#0e1218] border border-[#f59e0b]/55 shadow-[0_8px_24px_rgba(4,6,10,0.55)]">
                  <Navigation className="w-3.5 h-3.5 text-[#f59e0b] shrink-0" strokeWidth={1.75} aria-hidden="true" />
                  <div className="text-[11px] leading-tight">
                    <div className="font-semibold text-[#e8ecf2] max-w-[160px] truncate">
                      {waypoint.label}
                    </div>
                    {activeWaypointDist !== null && (
                      <div className="app-mono text-[10px] text-[#fbbf24] tabular-nums">
                        {activeWaypointDist} m
                      </div>
                    )}
                  </div>
                  <button
                    type="button"
                    data-testid="gta-map-clear-waypoint-btn"
                    onClick={() => {
                      setWaypoint(null);
                      setSelectedLegendId(null);
                    }}
                    className="cursor-pointer ml-1 inline-flex items-center gap-1 min-h-[32px] px-2.5 py-1 rounded-[2px] bg-[#1a212d] hover:bg-[#252f40] border border-white/15 text-[11px] font-semibold text-[#e8ecf2] transition-colors active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f59e0b]"
                  >
                    <X className="w-3.5 h-3.5" strokeWidth={1.75} aria-hidden="true" />
                    <span>Hapus GPS</span>
                  </button>
                </div>
              )}

              {!legendDrawerOpen && (
                <button
                  type="button"
                  onClick={() => setLegendDrawerOpen(true)}
                  aria-label="Buka Daftar Lokasi"
                  className="cursor-pointer inline-flex items-center gap-1.5 min-h-[40px] px-3 py-1.5 rounded-[2px] bg-[#0e1218] hover:bg-[#18202c] border border-white/15 text-xs font-semibold text-[#e8ecf2] shadow-[0_8px_24px_rgba(4,6,10,0.55)] transition-colors active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f59e0b]"
                >
                  <PanelLeftOpen className="w-4 h-4 text-[#a3b1c6]" strokeWidth={1.75} aria-hidden="true" />
                  <span>Daftar Lokasi</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => setFullMapOpen(false)}
                aria-label="Tutup Peta"
                className="cursor-pointer inline-flex items-center gap-2 min-h-[40px] px-3.5 py-1.5 rounded-[2px] bg-[#0e1218] hover:bg-[#1a2230] border border-white/20 text-xs font-semibold text-[#e8ecf2] shadow-[0_8px_24px_rgba(4,6,10,0.55)] transition-colors active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f59e0b]"
              >
                <span>Tutup</span>
                <kbd className="app-mono text-[10px] px-1.5 py-0.5 rounded-[2px] bg-[#1a2230] border border-white/15 text-[#a3b1c6]">
                  M / ESC
                </kbd>
              </button>
            </div>
          </header>

          {/* Left Collapsible Directory Drawer (Desktop Side Panel / Mobile Bottom Sheet) */}
          {legendDrawerOpen && (
            <aside
              data-testid="gta-map-legend"
              aria-label="Daftar Lokasi Peta"
              className="pointer-events-auto absolute z-20 left-3 right-3 bottom-3 max-h-[45%] md:right-auto md:top-[76px] md:bottom-4 md:max-h-none md:w-[308px] flex flex-col rounded-[2px] bg-[#0e1218] border border-white/14 shadow-[0_12px_32px_rgba(4,6,10,0.65)] overflow-hidden"
            >
              {/* Drawer Header */}
              <div className="flex items-center justify-between gap-2 px-3.5 py-2.5 border-b border-white/10">
                <div className="flex items-baseline gap-2">
                  <span className="text-xs font-bold text-[#e8ecf2] tracking-[0.04em] uppercase">
                    Lokasi
                  </span>
                  <span className="app-mono text-[11px] tabular-nums text-[#a3b1c6]">
                    {filteredLegendItems.length}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setLegendDrawerOpen(false)}
                  aria-label="Sembunyikan Daftar Lokasi"
                  title="Sembunyikan daftar lokasi"
                  className="cursor-pointer p-1.5 rounded-[2px] text-[#a3b1c6] hover:text-[#e8ecf2] hover:bg-white/8 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f59e0b]"
                >
                  <PanelLeftClose className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
                </button>
              </div>

              {/* Search Input + Category Segmented Filter */}
              <div className="p-2.5 space-y-2 border-b border-white/10 bg-[#121720]">
                <div className="relative">
                  <Search
                    className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-[#a3b1c6]"
                    strokeWidth={1.75}
                    aria-hidden="true"
                  />
                  <input
                    type="search"
                    value={legendSearch}
                    onChange={(e) => setLegendSearch(e.target.value)}
                    placeholder="Cari gedung, kafe, halte..."
                    aria-label="Cari lokasi di peta"
                    className="w-full min-h-[36px] pl-8 pr-7 py-1.5 rounded-[2px] bg-[#0b0f15] border border-white/14 text-xs text-[#e8ecf2] placeholder:text-[#94a3b8] focus-visible:outline-none focus-visible:border-[#f59e0b] focus-visible:ring-1 focus-visible:ring-[#f59e0b]"
                  />
                  {legendSearch && (
                    <button
                      type="button"
                      onClick={() => setLegendSearch('')}
                      aria-label="Hapus pencarian"
                      className="cursor-pointer absolute right-1.5 top-1/2 -translate-y-1/2 p-1 rounded-[2px] text-[#a3b1c6] hover:text-[#e8ecf2]"
                    >
                      <X className="w-3.5 h-3.5" strokeWidth={1.75} aria-hidden="true" />
                    </button>
                  )}
                </div>

                {activeLocation !== 'BETUAH' && (
                  <div
                    role="group"
                    aria-label="Filter kategori lokasi"
                    className="grid grid-cols-4 gap-1"
                  >
                    {LEGEND_CATEGORY_TABS.map((tab) => {
                      const active = legendCategory === tab.value;
                      return (
                        <button
                          key={tab.value}
                          type="button"
                          aria-pressed={active}
                          onClick={() => setLegendCategory(tab.value)}
                          className={`cursor-pointer min-h-[32px] py-1 px-1.5 rounded-[2px] text-[11px] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f59e0b] ${
                            active
                              ? 'bg-[#f59e0b] text-[#0e1218]'
                              : 'bg-[#171e2a] text-[#a3b1c6] hover:text-[#e8ecf2] hover:bg-[#1f2837]'
                          }`}
                        >
                          {tab.label}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Scrollable Directory List with Genuine Empty State */}
              <div className="flex-1 overflow-y-auto divide-y divide-white/[0.06]">
                {filteredLegendItems.length === 0 ? (
                  <div className="px-4 py-8 text-center space-y-2.5">
                    <p className="text-xs font-medium text-[#e8ecf2]">
                      Tidak ada lokasi cocok untuk "{legendSearch.trim()}".
                    </p>
                    <p className="text-[11px] text-[#a3b1c6]">
                      Coba kata kunci lain atau tampilkan semua kategori.
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setLegendSearch('');
                        setLegendCategory('ALL');
                      }}
                      className="cursor-pointer inline-flex items-center justify-center min-h-[36px] px-3 py-1.5 rounded-[2px] bg-[#1a2230] hover:bg-[#242f42] border border-white/15 text-xs font-semibold text-[#e8ecf2] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f59e0b]"
                    >
                      Tampilkan Semua Lokasi
                    </button>
                  </div>
                ) : (
                  filteredLegendItems.map((item) => {
                    const isSelected = selectedLegendId === item.id;
                    const distM = liveTelemetry
                      ? Math.round(Math.hypot(item.x - liveTelemetry.x, item.z - liveTelemetry.z))
                      : null;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        aria-pressed={isSelected}
                        onMouseEnter={() => setHoveredLegendId(item.id)}
                        onMouseLeave={() =>
                          setHoveredLegendId((prev) => (prev === item.id ? null : prev))
                        }
                        onClick={() => {
                          setSelectedLegendId(item.id);
                          setMapCenter({ x: item.x, z: item.z });
                          setMapZoom((z) => Math.max(z, 1.35));
                          setWaypoint({ x: item.x, z: item.z, label: item.title });
                        }}
                        className={`cursor-pointer w-full min-h-[48px] text-left px-3.5 py-2.5 flex items-center gap-3 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#f59e0b] ${
                          isSelected ? 'bg-[#1a212e]' : 'hover:bg-[#141a24]'
                        }`}
                      >
                        <span
                          className={`w-5 h-5 shrink-0 inline-flex items-center justify-center text-[8.5px] font-extrabold border border-[#0b0e14] ${
                            item.shape === 'circle'
                              ? 'rounded-full'
                              : item.shape === 'diamond'
                                ? 'rotate-45 rounded-[2px]'
                                : 'rounded-[2px]'
                          }`}
                          style={{
                            backgroundColor: isSelected ? '#f59e0b' : item.color,
                            color: isSelected ? '#0e1218' : '#ffffff',
                          }}
                        >
                          <span className={item.shape === 'diamond' ? '-rotate-45' : ''}>
                            {item.label}
                          </span>
                        </span>
                        <div className="min-w-0 flex-1">
                          <div
                            className={`text-xs font-semibold truncate ${
                              isSelected ? 'text-[#fbbf24]' : 'text-[#e8ecf2]'
                            }`}
                          >
                            {item.title}
                          </div>
                          <div className="text-[11px] text-[#a3b1c6] truncate mt-0.5">
                            {item.subtitle}
                          </div>
                        </div>
                        {distM !== null && (
                          <span className="app-mono text-[11px] font-medium tabular-nums text-[#a3b1c6] shrink-0">
                            {distM}m
                          </span>
                        )}
                      </button>
                    );
                  })
                )}
              </div>

              {/* Compact Symbol Key Footer */}
              <div className="px-3.5 py-2 border-t border-white/10 bg-[#0b0f15] flex items-center justify-between text-[11px] text-[#a3b1c6]">
                <span className="inline-flex items-center gap-1.5">
                  <span className="inline-block w-2.5 h-2.5 bg-white [clip-path:polygon(50%_0%,100%_100%,50%_75%,0%_100%)]" />
                  Kamu
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="inline-block w-2 h-2 rotate-45 bg-[#f59e0b]" />
                  GPS
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="inline-block w-2.5 h-2.5 rounded-full bg-[#38bdf8] border border-[#0b0e14]" />
                  Pemain
                </span>
              </div>
            </aside>
          )}

          {/* Mobile-only Compact Map Zoom & Recenter Controls (avoids bottom directory drawer) */}
          <div className="pointer-events-auto md:hidden absolute top-[76px] right-3 z-20 flex flex-col rounded-[2px] bg-[#0e1218] border border-white/14 shadow-[0_8px_24px_rgba(4,6,10,0.55)] divide-y divide-white/10">
            <button
              type="button"
              onClick={() => setMapZoom((z) => Math.min(3.0, +(z + 0.25).toFixed(2)))}
              aria-label="Perbesar Peta Mobile"
              className="cursor-pointer min-w-[44px] min-h-[44px] inline-flex items-center justify-center text-[#e8ecf2] active:bg-white/10"
            >
              <Plus className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => setMapZoom((z) => Math.max(0.22, +(z - 0.2).toFixed(2)))}
              aria-label="Perkecil Peta Mobile"
              className="cursor-pointer min-w-[44px] min-h-[44px] inline-flex items-center justify-center text-[#e8ecf2] active:bg-white/10"
            >
              <Minus className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => {
                const t = getPlayerTelemetry();
                if (t) setMapCenter({ x: t.x, z: t.z });
                setMapZoom(1.15);
                setSelectedLegendId(null);
              }}
              aria-label="Pusatkan Peta ke Posisi Saya"
              className="cursor-pointer min-w-[44px] min-h-[44px] inline-flex items-center justify-center text-[#f59e0b] active:bg-white/10"
            >
              <Crosshair className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
            </button>
          </div>

          {/* Bottom-Right Map Instrument Bar: Scale, Compass, Zoom & Camera Actions */}
          <div className="pointer-events-none hidden md:flex flex-col items-end gap-2 absolute bottom-4 right-4 z-20">
            {/* Hover Pin Readout (only shown when hovering a landmark pin) */}
            {activeHoverItem && liveTelemetry && (
              <div className="px-3 py-2 rounded-[2px] bg-[#0e1218] border border-white/15 shadow-[0_8px_24px_rgba(4,6,10,0.55)] text-right">
                <div className="text-xs font-semibold text-[#e8ecf2]">{activeHoverItem.title}</div>
                <div className="text-[11px] text-[#a3b1c6] mt-0.5">
                  {CATEGORY_VISUALS[activeHoverItem.category].label} ·{' '}
                  <span className="app-mono tabular-nums text-[#fbbf24]">
                    {Math.round(
                      Math.hypot(activeHoverItem.x - liveTelemetry.x, activeHoverItem.z - liveTelemetry.z)
                    )}
                    m
                  </span>
                </div>
              </div>
            )}

            <div className="pointer-events-auto flex items-center gap-2">
              {/* Dynamic Cartographic Scale & North Indicator */}
              <div className="flex items-center gap-3 px-3 min-h-[38px] rounded-[2px] bg-[#0e1218] border border-white/14 shadow-[0_8px_24px_rgba(4,6,10,0.55)]">
                <span className="app-mono text-[11px] font-bold text-[#e8ecf2]" title="Utara di atas">
                  U ↑
                </span>
                <span aria-hidden="true" className="h-3.5 w-[1px] bg-white/15" />
                <div className="flex items-center gap-2">
                  <span
                    aria-hidden="true"
                    className="inline-block h-1.5 border-x border-b border-[#e8ecf2]/80"
                    style={{ width: Math.max(36, Math.min(130, scaleBarPx)) }}
                  />
                  <span className="app-mono text-[11px] tabular-nums text-[#a3b1c6]">
                    {scaleMeters}m
                  </span>
                </div>
              </div>

              {/* Zoom & View Toolbar */}
              <div className="flex items-center rounded-[2px] bg-[#0e1218] border border-white/14 shadow-[0_8px_24px_rgba(4,6,10,0.55)] divide-x divide-white/10">
                <button
                  type="button"
                  onClick={() => setMapZoom((z) => Math.max(0.22, +(z - 0.2).toFixed(2)))}
                  aria-label="Perkecil Peta"
                  title="Perkecil peta (-)"
                  className="cursor-pointer min-w-[38px] min-h-[38px] inline-flex items-center justify-center text-[#a3b1c6] hover:text-[#e8ecf2] hover:bg-white/8 transition-colors active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#f59e0b]"
                >
                  <Minus className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
                </button>
                <span className="app-mono text-[11px] tabular-nums text-[#e8ecf2] px-2.5 min-w-[48px] text-center">
                  {Math.round(mapZoom * 100)}%
                </span>
                <button
                  type="button"
                  onClick={() => setMapZoom((z) => Math.min(3.0, +(z + 0.25).toFixed(2)))}
                  aria-label="Perbesar Peta"
                  title="Perbesar peta (+)"
                  className="cursor-pointer min-w-[38px] min-h-[38px] inline-flex items-center justify-center text-[#a3b1c6] hover:text-[#e8ecf2] hover:bg-white/8 transition-colors active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#f59e0b]"
                >
                  <Plus className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const t = getPlayerTelemetry();
                    if (t) setMapCenter({ x: t.x, z: t.z });
                    setMapZoom(1.15);
                    setSelectedLegendId(null);
                  }}
                  title="Pusatkan ke posisi pemain (Home)"
                  className="cursor-pointer min-h-[38px] px-3 inline-flex items-center gap-1.5 text-xs font-semibold text-[#e8ecf2] hover:bg-white/8 transition-colors active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#f59e0b]"
                >
                  <Crosshair className="w-3.5 h-3.5 text-[#f59e0b]" strokeWidth={1.75} aria-hidden="true" />
                  <span>Posisi Saya</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (activeLocation === 'BETUAH') {
                      setMapCenter({ x: 75, z: 4 });
                      setMapZoom(0.95);
                    } else {
                      // Center on midpoint of the entire Dago–Dipati Ukur Bandung road loop
                      setMapCenter({ x: 185, z: -580 });
                      setMapZoom(0.22);
                    }
                    setSelectedLegendId(null);
                  }}
                  title="Tampilkan seluruh koridor peta"
                  className="cursor-pointer min-h-[38px] px-3 inline-flex items-center gap-1.5 text-xs font-semibold text-[#a3b1c6] hover:text-[#e8ecf2] hover:bg-white/8 transition-colors active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#f59e0b]"
                >
                  <Scan className="w-3.5 h-3.5" strokeWidth={1.75} aria-hidden="true" />
                  <span>Seluruh Peta</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
