import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Crosshair,
  Heart,
  Map as MapIcon,
  Maximize2,
  Minimize2,
  Minus,
  Navigation,
  Plus,
  X,
} from 'lucide-react';
import { useMobileLayout } from '../../hooks/useMobileLayout';
import type { WorldLocation } from '../../lab3d/betuahLayout';
import {
  COURTYARD_RAMP_AND_CLASS_SHIFT_Z,
  DIPATI_UKUR_SHIFT_X,
  KAMPUS_DAGO_FRONT_SHIFT_Z,
} from '../../lab3d/labLayout';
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

const LAB_LEGEND_ITEMS: readonly MapLegendItem[] = [
  {
    id: 'lab-pc',
    x: 0,
    z: 0,
    label: 'PC',
    color: '#2563eb',
    shape: 'square',
    title: 'Lab Komputer UNIKOM',
    subtitle: 'Ruang praktikum BIOS & Windows 10',
    category: 'KAMPUS',
  },
  {
    id: 'smart-bldg',
    x: -68.0 + DIPATI_UKUR_SHIFT_X,
    z: -85.0,
    label: 'U',
    color: '#1d4ed8',
    shape: 'square',
    title: 'UNIKOM Smart Building',
    subtitle: 'Gedung Baru UNIKOM Jl. Dipati Ukur',
    category: 'KAMPUS',
  },
  {
    id: 'miracle-bni',
    x: -60.0 + DIPATI_UKUR_SHIFT_X,
    z: -40.0,
    label: 'M',
    color: '#3b82f6',
    shape: 'square',
    title: 'Gedung Miracle & BNI',
    subtitle: 'Bank BNI UNIKOM, ATM 24 Jam & UTV',
    category: 'KAMPUS',
  },
  {
    id: 'tempat-hima',
    x: -16.7,
    z: 7.5,
    label: 'HM',
    color: '#0284c7',
    shape: 'square',
    title: 'Tempat HIMA UNIKOM',
    subtitle: 'Sekretariat Himpunan Mahasiswa',
    category: 'KAMPUS',
  },
  {
    id: 'kampus-kelas',
    x: 29.0,
    z: 48.0,
    label: 'K',
    color: '#475569',
    shape: 'square',
    title: 'Kelas & WC Kampus Dago',
    subtitle: 'Ruang Kelas L2 & Toilet',
    category: 'KAMPUS',
  },
  {
    id: 'warmindo-betuah',
    x: -54.0 + DIPATI_UKUR_SHIFT_X,
    z: -239.6,
    label: 'W',
    color: '#dc2626',
    shape: 'circle',
    title: 'Warmindo Betuah',
    subtitle: 'Indomie, Kopi & Betuah Night Club',
    category: 'KULINER',
  },
  {
    id: 'warung-spg',
    x: -54.0 + DIPATI_UKUR_SHIFT_X,
    z: -21.0,
    label: 'S',
    color: '#15803d',
    shape: 'square',
    title: 'Warung Nasi SPG',
    subtitle: 'Kuliner & Nasi Telor Lantai 2',
    category: 'KULINER',
  },
  {
    id: 'richeese-factory',
    x: -22.0 + DIPATI_UKUR_SHIFT_X,
    z: -135.2,
    label: 'RF',
    color: '#b91c1c',
    shape: 'square',
    title: 'Richeese Factory',
    subtitle: 'Ayam Pedas & Drive-In Dipati Ukur',
    category: 'KULINER',
  },
  {
    id: 'tomoro-coffee',
    x: -23.0 + DIPATI_UKUR_SHIFT_X,
    z: -185.0,
    label: 'TC',
    color: '#d97706',
    shape: 'circle',
    title: 'TOMORO COFFEE',
    subtitle: 'Kopi, Carport & Meenie Box',
    category: 'KULINER',
  },
  {
    id: 'fourcs-raraysae',
    x: -23.0 + DIPATI_UKUR_SHIFT_X,
    z: -204.0,
    label: '4C',
    color: '#0f766e',
    shape: 'circle',
    title: "Four C's Cafe & RaraySae",
    subtitle: 'Kafe Teras & Studio Kecantikan',
    category: 'KULINER',
  },
  {
    id: 'kabobs-laundry',
    x: -51.0 + DIPATI_UKUR_SHIFT_X,
    z: -195.0,
    label: 'KB',
    color: '#ca8a04',
    shape: 'square',
    title: 'KABOBS, REZ & LaundryDay',
    subtitle: 'Kebab, Barber, Laundry & Kue Pukis',
    category: 'KULINER',
  },
  {
    id: 'indomaret-85',
    x: -22.0 + DIPATI_UKUR_SHIFT_X,
    z: -153.2,
    label: 'ID',
    color: '#0369a1',
    shape: 'square',
    title: 'Indomaret Dipatiukur 85',
    subtitle: 'Point Coffee, ATM BCA & Yummy Choice',
    category: 'LAYANAN',
  },
  {
    id: 'unikommart',
    x: -23.9,
    z: -4.3,
    label: 'A',
    color: '#dc2626',
    shape: 'square',
    title: 'Unikommart (Alfamart)',
    subtitle: 'Minimarket & Gazebo Nongkrong',
    category: 'LAYANAN',
  },
  {
    id: 'halte-tmb',
    x: -30.5 + DIPATI_UKUR_SHIFT_X,
    z: -72.0,
    label: 'H',
    color: '#0891b2',
    shape: 'circle',
    title: 'Halte TMB UNIKOM',
    subtitle: 'Trans Metro Bandung Koridor DU',
    category: 'LAYANAN',
  },
  {
    id: 'ojol-zone',
    x: -31.2 + DIPATI_UKUR_SHIFT_X,
    z: -30.5,
    label: 'G',
    color: '#16a34a',
    shape: 'circle',
    title: 'Titik Jemput Ojol',
    subtitle: 'Pangkalan Gojek / Grab / Maxim',
    category: 'LAYANAN',
  },
  {
    id: 'hits-radio',
    x: -16.6,
    z: 18.2,
    label: 'R',
    color: '#ea580c',
    shape: 'circle',
    title: 'Gedung Hits Radio 103.9',
    subtitle: 'Studio Radio Bandung',
    category: 'LAYANAN',
  },
  {
    id: 'betuah-portal',
    x: -11.4,
    z: 32.8,
    label: 'B',
    color: '#a855f7',
    shape: 'diamond',
    title: 'Portal Warmindo Betuah',
    subtitle: 'Teleport ke Warmindo Betuah & Club',
    category: 'LAYANAN',
  },
];

const BETUAH_LEGEND_ITEMS: readonly MapLegendItem[] = [
  {
    id: 'lab-portal',
    x: 40.0,
    z: 6.0,
    label: 'L',
    color: '#a855f7',
    shape: 'diamond',
    title: 'Portal Kembali ke Lab',
    subtitle: 'Kembali ke Kampus Dago UNIKOM',
    category: 'LAYANAN',
  },
  {
    id: 'betuah-kasir',
    x: 36.2,
    z: 1.0,
    label: '$',
    color: '#eab308',
    shape: 'circle',
    title: 'Kasir Warmindo Betuah',
    subtitle: 'Pesan Indomie, Es Teh & Kopi',
    category: 'KULINER',
  },
  {
    id: 'betuah-unikom',
    x: 127.0,
    z: -2.0,
    label: 'U',
    color: '#1d4ed8',
    shape: 'square',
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
  const roadX = -38.5 + DIPATI_UKUR_SHIFT_X;
  const gateZ = 45.6 + KAMPUS_DAGO_FRONT_SHIFT_Z;
  const streetBoundaryX = -29.6 + DIPATI_UKUR_SHIFT_X;
  const dist = Math.hypot(wx - px, wz - pz);

  if (dist < 14) {
    return [
      { x: px, z: pz },
      { x: wx, z: wz },
    ];
  }

  const playerOnStreet = px <= streetBoundaryX + 6;
  const targetOnStreet = wx <= streetBoundaryX + 6;

  if (playerOnStreet && targetOnStreet) {
    return [
      { x: px, z: pz },
      { x: roadX, z: pz },
      { x: roadX, z: wz },
      { x: wx, z: wz },
    ];
  }

  if (!playerOnStreet && targetOnStreet) {
    return [
      { x: px, z: pz },
      { x: Math.min(px, -18), z: gateZ },
      { x: roadX, z: gateZ },
      { x: roadX, z: wz },
      { x: wx, z: wz },
    ];
  }

  if (playerOnStreet && !targetOnStreet) {
    return [
      { x: px, z: pz },
      { x: roadX, z: pz },
      { x: roadX, z: gateZ },
      { x: Math.min(wx, -18), z: gateZ },
      { x: wx, z: wz },
    ];
  }

  return [
    { x: px, z: pz },
    { x: wx, z: wz },
  ];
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
  if (x <= -29.6 + sx) {
    return 'JL. DIPATI UKUR';
  }
  if (x >= -20.5 && x <= -12.8 && z >= 11.8 && z <= 24.6) {
    return 'GEDUNG HITS RADIO 103.9';
  }
  if (y >= 4.2 && x >= 22.8) {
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
  if (z >= 33.4 + COURTYARD_RAMP_AND_CLASS_SHIFT_Z) {
    return 'LAPANG PARKIR · KAMPUS DAGO';
  }
  if (x >= -11.8 && x <= -7.4 && z >= -1.8 && z <= 4.6) {
    return 'FOTOKOPI & KIOS KOPI';
  }
  return 'LUAR LAB · KAMPUS DAGO';
}

const LAB_MAP_BLIPS: readonly RadarBlip[] = [
  { x: 0, z: 0, label: 'PC', color: '#2563eb', shape: 'square', clampToEdge: true },
  { x: -11.4, z: 32.8, label: 'B', color: '#a855f7', shape: 'diamond' },
  { x: -16.6, z: 18.2, label: 'R', color: '#ea580c', shape: 'circle' },
  { x: -20.5, z: -4.3, label: 'M', color: '#dc2626', shape: 'square' },
  { x: -68.0 + DIPATI_UKUR_SHIFT_X, z: -85.0, label: 'U', color: '#1d4ed8', shape: 'square', clampToEdge: true },
  { x: -22.0 + DIPATI_UKUR_SHIFT_X, z: -153.2, label: 'ID', color: '#0369a1', shape: 'square' },
  { x: -23.0 + DIPATI_UKUR_SHIFT_X, z: -185.0, label: 'TC', color: '#d97706', shape: 'circle' },
  { x: -54.0 + DIPATI_UKUR_SHIFT_X, z: -239.6, label: 'W', color: '#dc2626', shape: 'circle', clampToEdge: true },
];

const BETUAH_MAP_BLIPS: readonly RadarBlip[] = [
  { x: 40.0, z: 6.0, label: 'L', color: '#a855f7', shape: 'diamond', clampToEdge: true },
  { x: 36.2, z: 1.0, label: '$', color: '#eab308', shape: 'circle' },
  { x: 127.0, z: -2.0, label: 'U', color: '#1d4ed8', shape: 'square', clampToEdge: true },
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
  const [legendCategory, setLegendCategory] = useState<LegendCategory>('ALL');
  const [waypoint, setWaypoint] = useState<ActiveWaypoint | null>(null);
  const [headingCardinal, setHeadingCardinal] = useState<string>('U');
  const [waypointDistM, setWaypointDistM] = useState<number | null>(null);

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
      if (e.code === 'KeyZ' && !fullMapOpen) {
        e.preventDefault();
        toggleExpanded();
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [betuahTvPoweredOn, fullMapOpen, interactionMode, toggleExpanded, toggleFullMap, visible]);

  // Render interactive North-Up Tactical Full Map Canvas when fullMapOpen is active
  useEffect(() => {
    if (!visible || !fullMapOpen) return;
    let rafId = 0;
    const legendItems = activeLocation === 'BETUAH' ? BETUAH_LEGEND_ITEMS : LAB_LEGEND_ITEMS;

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
          const w = canvas.width;
          const h = canvas.height;
          const cx = w * 0.5;
          const cy = h * 0.5;
          const basePpm = activeLocation === 'BETUAH' ? 4.8 : 3.2;
          const ppm = basePpm * mapZoom;
          const telemetry = getPlayerTelemetry() ?? { x: 0, y: 1.66, z: 0, yaw: 0 };

          ctx.fillStyle = '#13161b';
          ctx.fillRect(0, 0, w, h);

          // Subtle topographic coordinate grid
          ctx.strokeStyle = 'rgba(255, 255, 255, 0.04)';
          ctx.lineWidth = 1;
          const gridStepPx = Math.max(28, 25 * ppm);
          const offX = ((cx - mapCenter.x * ppm) % gridStepPx + gridStepPx) % gridStepPx;
          const offY = ((cy - mapCenter.z * ppm) % gridStepPx + gridStepPx) % gridStepPx;
          ctx.beginPath();
          for (let gx = offX; gx < w; gx += gridStepPx) {
            ctx.moveTo(gx, 0);
            ctx.lineTo(gx, h);
          }
          for (let gy = offY; gy < h; gy += gridStepPx) {
            ctx.moveTo(0, gy);
            ctx.lineTo(w, gy);
          }
          ctx.stroke();

          // Unified world geometry layer (North-Up: +X right, +Z down)
          ctx.save();
          ctx.translate(cx, cy);
          ctx.scale(ppm, ppm);
          ctx.translate(-mapCenter.x, -mapCenter.z);
          drawLabWorldLayer(ctx);
          void drawBetuahWorldLayer;
          ctx.restore();

          const toScreen = (wx: number, wz: number) => ({
            sx: cx + (wx - mapCenter.x) * ppm,
            sy: cy + (wz - mapCenter.z) * ppm,
          });

          // Live GPS Waypoint route polyline (road-snapped amber-gold path with dark casing)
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
              ctx.strokeStyle = 'rgba(9, 11, 15, 0.85)';
              ctx.lineWidth = 5.5;
              ctx.stroke();
              ctx.strokeStyle = '#f59e0b';
              ctx.lineWidth = 2.8;
              ctx.stroke();
              ctx.restore();
            }
          }

          // Crisp street & district cartography labels
          ctx.save();
          ctx.font = '800 10.5px "IBM Plex Sans", Arial, sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          const duPos = toScreen(-38.5 + DIPATI_UKUR_SHIFT_X, -45);
          ctx.save();
          ctx.translate(duPos.sx, duPos.sy);
          ctx.rotate(-Math.PI / 2);
          ctx.fillStyle = 'rgba(241, 245, 249, 0.85)';
          ctx.fillText('JL. DIPATI UKUR', 0, 0);
          ctx.restore();

          const rpPos = toScreen(-21 + DIPATI_UKUR_SHIFT_X, -119.2);
          ctx.fillStyle = 'rgba(226, 232, 240, 0.72)';
          ctx.font = '700 9px "IBM Plex Sans", Arial, sans-serif';
          ctx.fillText('JL. RADEN PATAH', rpPos.sx, rpPos.sy);

          const labels: Array<[number, number, string]> = [
            [-71 + DIPATI_UKUR_SHIFT_X, -92, 'SMART BUILDING'],
            [-71 + DIPATI_UKUR_SHIFT_X, -44, 'GEDUNG MIRACLE'],
            [-60 + DIPATI_UKUR_SHIFT_X, -239.6, 'WARMINDO BETUAH'],
            [0, 18, 'KAMPUS DAGO'],
          ];
          for (const [lx, lz, text] of labels) {
            const p = toScreen(lx, lz);
            ctx.fillText(text, p.sx, p.sy);
          }
          ctx.restore();

          // Remote multiplayer player dots
          const mp = useMultiplayerStore.getState();
          for (const remote of Object.values(mp.remoteStates)) {
            if (remote.player_id === mp.playerId) continue;
            const rp = toScreen(remote.position.x, remote.position.z);
            ctx.beginPath();
            ctx.arc(rp.sx, rp.sy, 4.8, 0, Math.PI * 2);
            ctx.fillStyle = remote.avatar_color || '#38bdf8';
            ctx.fill();
            ctx.lineWidth = 1.6;
            ctx.strokeStyle = '#090b0f';
            ctx.stroke();
          }

          // Landmark blips + subtle amber focus ring on selected item
          const pulse = 0.5 + 0.5 * Math.sin(performance.now() * 0.006);
          for (const item of legendItems) {
            const p = toScreen(item.x, item.z);
            if (selectedLegendId === item.id) {
              ctx.beginPath();
              ctx.arc(p.sx, p.sy, 13 + pulse * 4, 0, Math.PI * 2);
              ctx.strokeStyle = `rgba(245, 158, 11, ${0.5 + pulse * 0.45})`;
              ctx.lineWidth = 2.2;
              ctx.stroke();
            }
            ctx.save();
            ctx.translate(p.sx, p.sy);
            ctx.fillStyle = item.color;
            ctx.strokeStyle = '#090b0f';
            ctx.lineWidth = 1.8;
            if (item.shape === 'square') {
              ctx.fillRect(-7.5, -7.5, 15, 15);
              ctx.strokeRect(-7.5, -7.5, 15, 15);
            } else if (item.shape === 'diamond') {
              ctx.rotate(Math.PI / 4);
              ctx.fillRect(-6.5, -6.5, 13, 13);
              ctx.strokeRect(-6.5, -6.5, 13, 13);
              ctx.rotate(-Math.PI / 4);
            } else {
              ctx.beginPath();
              ctx.arc(0, 0, 8, 0, Math.PI * 2);
              ctx.fill();
              ctx.stroke();
            }
            ctx.fillStyle = '#ffffff';
            ctx.font = '800 8.5px "IBM Plex Sans", Arial, sans-serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(item.label, 0, 0.5);
            ctx.restore();
          }

          // Active GPS waypoint diamond marker
          if (waypoint) {
            const wp = toScreen(waypoint.x, waypoint.z);
            ctx.save();
            ctx.translate(wp.sx, wp.sy);
            ctx.rotate(Math.PI / 4);
            ctx.fillStyle = '#f59e0b';
            ctx.strokeStyle = '#090b0f';
            ctx.lineWidth = 2;
            ctx.fillRect(-5.5, -5.5, 11, 11);
            ctx.strokeRect(-5.5, -5.5, 11, 11);
            ctx.restore();
          }

          // Player live directional chevron
          const pp = toScreen(telemetry.x, telemetry.z);
          ctx.save();
          ctx.translate(pp.sx, pp.sy);
          ctx.rotate(-telemetry.yaw);
          ctx.beginPath();
          ctx.moveTo(0, -10);
          ctx.lineTo(6.8, 7);
          ctx.lineTo(0, 3.2);
          ctx.lineTo(-6.8, 7);
          ctx.closePath();
          ctx.fillStyle = '#ffffff';
          ctx.fill();
          ctx.lineWidth = 2;
          ctx.strokeStyle = '#090b0f';
          ctx.stroke();
          ctx.restore();

          // Fixed North Compass badge + crisp 25m scale bar
          ctx.beginPath();
          ctx.arc(w - 24, 24, 12, 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(10, 12, 16, 0.9)';
          ctx.fill();
          ctx.lineWidth = 1.4;
          ctx.strokeStyle = 'rgba(255, 255, 255, 0.25)';
          ctx.stroke();
          ctx.fillStyle = '#f4f5f7';
          ctx.font = '800 10.5px "IBM Plex Sans", Arial, sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('N', w - 24, 24.5);

          const scalePx = Math.round(25 * ppm);
          const sbX = w - 20 - scalePx;
          const sbY = h - 18;
          ctx.strokeStyle = 'rgba(244, 245, 247, 0.72)';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(sbX, sbY - 4);
          ctx.lineTo(sbX, sbY);
          ctx.lineTo(sbX + scalePx, sbY);
          ctx.lineTo(sbX + scalePx, sbY - 4);
          ctx.stroke();
          ctx.fillStyle = 'rgba(244, 245, 247, 0.75)';
          ctx.font = '700 9.5px "IBM Plex Mono", monospace';
          ctx.textAlign = 'right';
          ctx.fillText('25m', sbX + scalePx, sbY - 8);
        }
      }
      rafId = window.requestAnimationFrame(renderFullMap);
    };

    renderFullMap();
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [activeLocation, fullMapOpen, getPlayerTelemetry, mapCenter.x, mapCenter.z, mapZoom, selectedLegendId, visible, waypoint]);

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

          // Active GPS waypoint diamond blip (edge-clamped when off-radar)
          if (waypoint) {
            const wLoc = worldToRadarLocal(waypoint.x, waypoint.z, telemetry.x, telemetry.z, telemetry.yaw);
            const rawX = cx + wLoc.right * baseScale;
            const rawY = cy - wLoc.forward * baseScale;
            const pos = clampScreenPointToBox(cx, cy, rawX, rawY, 10, 10, mapWidth, mapHeight);
            drawRadarBlip(
              ctx,
              pos.x,
              pos.y,
              { x: waypoint.x, z: waypoint.z, label: '★', color: '#f59e0b', shape: 'diamond' },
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
  const filteredLegendItems =
    legendCategory === 'ALL'
      ? allLegendItems
      : allLegendItems.filter((it) => it.category === legendCategory);
  const liveTelemetry = fullMapOpen ? (getPlayerTelemetry() ?? { x: 0, y: 1.66, z: 0, yaw: 0 }) : null;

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
                ? 'bg-[#ef4444] animate-pulse'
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
          className="pointer-events-auto fixed inset-0 z-40 app-ui select-none bg-[#05070a]/90 backdrop-blur-[2px] p-3 sm:p-6 flex items-center justify-center"
        >
          <div className="w-full max-w-5xl h-[86vh] max-h-[690px] flex flex-col rounded-[2px] bg-[#0a0c10] border border-white/15 shadow-[0_24px_64px_rgba(0,0,0,0.85)] overflow-hidden">
            {/* Top Header Bar */}
            <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 bg-[#07090d] border-b border-white/12">
              <div className="flex items-center gap-3 min-w-0">
                <div className="inline-flex items-center gap-1.5 text-[#f4f5f7] app-display font-bold tracking-wider text-xs uppercase">
                  <MapIcon className="w-4 h-4 text-[#f59e0b]" aria-hidden="true" />
                  <span>
                    {activeLocation === 'BETUAH' ? 'PETA · WARMINDO BETUAH' : 'PETA · JL. DIPATI UKUR & UNIKOM'}
                  </span>
                </div>
                <span className="hidden sm:inline-block h-3.5 w-[1px] bg-white/15" />
                <span className="app-mono text-[11px] font-semibold text-[#94a3b8] truncate">
                  {zoneLabel}
                </span>
              </div>

              <div className="flex items-center gap-1.5">
                {waypoint && (
                  <button
                    type="button"
                    data-testid="gta-map-clear-waypoint-btn"
                    onClick={() => {
                      setWaypoint(null);
                      setSelectedLegendId(null);
                    }}
                    className="inline-flex items-center gap-1 px-2 py-1 rounded-[2px] bg-[#f59e0b]/15 hover:bg-[#f59e0b]/25 border border-[#f59e0b]/45 text-[10px] app-mono font-bold text-[#fbbf24] transition-colors active:scale-[0.97]"
                  >
                    <X className="w-3 h-3" aria-hidden="true" />
                    <span>Hapus GPS</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setMapZoom((z) => Math.max(0.6, +(z - 0.25).toFixed(2)))}
                  aria-label="Perkecil Peta"
                  className="p-1.5 rounded-[2px] bg-white/5 hover:bg-white/12 border border-white/12 text-[#cbd5e1] hover:text-white transition-colors active:scale-[0.97]"
                >
                  <Minus className="w-3.5 h-3.5" />
                </button>
                <span className="app-mono text-[11px] tabular-nums text-[#94a3b8] w-11 text-center">
                  {Math.round(mapZoom * 100)}%
                </span>
                <button
                  type="button"
                  onClick={() => setMapZoom((z) => Math.min(2.8, +(z + 0.25).toFixed(2)))}
                  aria-label="Perbesar Peta"
                  className="p-1.5 rounded-[2px] bg-white/5 hover:bg-white/12 border border-white/12 text-[#cbd5e1] hover:text-white transition-colors active:scale-[0.97]"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const t = getPlayerTelemetry();
                    if (t) setMapCenter({ x: t.x, z: t.z });
                    setMapZoom(1.15);
                    setSelectedLegendId(null);
                  }}
                  title="Fokus ke Posisi Pemain"
                  className="inline-flex items-center gap-1 px-2 py-1 rounded-[2px] bg-white/5 hover:bg-white/12 border border-white/12 text-[10px] app-mono font-semibold text-[#e2e6ee] transition-colors active:scale-[0.97]"
                >
                  <Crosshair className="w-3 h-3 text-[#f59e0b]" />
                  <span>FOKUS</span>
                </button>
                <button
                  type="button"
                  onClick={() => setFullMapOpen(false)}
                  aria-label="Tutup Peta"
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-[2px] bg-[#dc2626] hover:bg-[#ef4444] text-[10px] app-mono font-bold text-white transition-colors active:scale-[0.97]"
                >
                  <X className="w-3.5 h-3.5" />
                  <span>M / ESC</span>
                </button>
              </div>
            </div>

            {/* Main Split: Interactive Vector Map + Legend Sidebar */}
            <div className="flex-1 min-h-0 flex flex-col md:flex-row">
              <div
                className="relative flex-1 min-h-[260px] bg-[#13161b] overflow-hidden cursor-grab active:cursor-grabbing"
                onMouseDown={(e) => {
                  dragRef.current = {
                    active: true,
                    moved: false,
                    startX: e.clientX,
                    startY: e.clientY,
                    lastX: e.clientX,
                    lastY: e.clientY,
                  };
                }}
                onMouseMove={(e) => {
                  if (!dragRef.current.active) return;
                  const dx = e.clientX - dragRef.current.lastX;
                  const dy = e.clientY - dragRef.current.lastY;
                  if (
                    Math.hypot(e.clientX - dragRef.current.startX, e.clientY - dragRef.current.startY) > 5
                  ) {
                    dragRef.current.moved = true;
                  }
                  dragRef.current.lastX = e.clientX;
                  dragRef.current.lastY = e.clientY;
                  const ppm = (activeLocation === 'BETUAH' ? 4.8 : 3.2) * mapZoom;
                  setMapCenter((c) => ({ x: c.x - dx / ppm, z: c.z - dy / ppm }));
                }}
                onMouseUp={(e) => {
                  const wasClick = dragRef.current.active && !dragRef.current.moved;
                  dragRef.current.active = false;
                  if (wasClick && fullMapCanvasRef.current) {
                    const rect = fullMapCanvasRef.current.getBoundingClientRect();
                    const scaleX = fullMapCanvasRef.current.width / Math.max(1, rect.width);
                    const scaleY = fullMapCanvasRef.current.height / Math.max(1, rect.height);
                    const sx = (e.clientX - rect.left) * scaleX;
                    const sy = (e.clientY - rect.top) * scaleY;
                    const ppm = (activeLocation === 'BETUAH' ? 4.8 : 3.2) * mapZoom;
                    const wx = mapCenter.x + (sx - fullMapCanvasRef.current.width * 0.5) / ppm;
                    const wz = mapCenter.z + (sy - fullMapCanvasRef.current.height * 0.5) / ppm;
                    setSelectedLegendId(null);
                    setWaypoint({ x: wx, z: wz, label: 'Titik GPS' });
                  }
                }}
                onMouseLeave={() => {
                  dragRef.current.active = false;
                }}
                onWheel={(e) => {
                  e.preventDefault();
                  setMapZoom((z) =>
                    Math.max(0.6, Math.min(2.8, +(z + (e.deltaY < 0 ? 0.18 : -0.18)).toFixed(2)))
                  );
                }}
              >
                <canvas
                  ref={fullMapCanvasRef}
                  width={760}
                  height={560}
                  className="block w-full h-full object-cover"
                />
                <div className="pointer-events-none absolute bottom-2.5 left-3 flex flex-wrap items-center gap-2">
                  <span className="px-2 py-1 rounded-[2px] bg-[#07090d]/88 border border-white/10 text-[10px] app-mono text-[#94a3b8]">
                    Drag geser · Scroll zoom · Klik peta pasang GPS
                  </span>
                  {liveTelemetry && (
                    <span className="px-2 py-1 rounded-[2px] bg-[#07090d]/88 border border-white/10 text-[10px] app-mono text-[#cbd5e1] tabular-nums">
                      X {Math.round(liveTelemetry.x)} · Z {Math.round(liveTelemetry.z)}
                    </span>
                  )}
                </div>
              </div>

              {/* Legend Panel */}
              <div
                data-testid="gta-map-legend"
                className="w-full md:w-76 shrink-0 bg-[#080a0e] border-t md:border-t-0 md:border-l border-white/12 flex flex-col min-h-0 max-h-[44%] md:max-h-none"
              >
                <div className="px-3.5 py-2 bg-[#0c0f15] border-b border-white/10 flex items-center justify-between">
                  <span className="text-[11px] app-display font-bold tracking-[0.14em] text-[#f4f5f7] uppercase">
                    LEGEND
                  </span>
                  <span className="app-mono text-[10px] tabular-nums text-[#64748b]">
                    {filteredLegendItems.length} LOKASI
                  </span>
                </div>

                {/* Category Filter Bar */}
                {activeLocation !== 'BETUAH' && (
                  <div className="px-2.5 py-1.5 border-b border-white/10 flex items-center gap-1 bg-[#090c11]">
                    {LEGEND_CATEGORY_TABS.map((tab) => {
                      const active = legendCategory === tab.value;
                      return (
                        <button
                          key={tab.value}
                          type="button"
                          onClick={() => setLegendCategory(tab.value)}
                          className={`flex-1 py-1 rounded-[2px] text-[10px] font-semibold transition-colors ${
                            active
                              ? 'bg-white/14 text-white'
                              : 'text-[#8b95a5] hover:text-white hover:bg-white/6'
                          }`}
                        >
                          {tab.label}
                        </button>
                      );
                    })}
                  </div>
                )}

                {/* Player & Waypoint Key */}
                <div className="px-3.5 py-1.5 border-b border-white/10 flex items-center justify-between text-[10px] app-mono text-[#94a3b8] bg-[#0a0d13]">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="inline-block w-2.5 h-2.5 bg-white [clip-path:polygon(50%_0%,100%_100%,50%_75%,0%_100%)]" />
                    Posisi Kamu
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="inline-block w-2 h-2 rotate-45 bg-[#f59e0b]" />
                    GPS
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="inline-block w-2.5 h-2.5 rounded-full bg-[#38bdf8] border border-black" />
                    Pemain
                  </span>
                </div>

                <div className="flex-1 overflow-y-auto divide-y divide-white/6">
                  {filteredLegendItems.map((item) => {
                    const isSelected = selectedLegendId === item.id;
                    const distM = liveTelemetry
                      ? Math.round(Math.hypot(item.x - liveTelemetry.x, item.z - liveTelemetry.z))
                      : null;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        aria-pressed={isSelected}
                        onClick={() => {
                          setSelectedLegendId(item.id);
                          setMapCenter({ x: item.x, z: item.z });
                          setMapZoom((z) => Math.max(z, 1.35));
                          setWaypoint({ x: item.x, z: item.z, label: item.title });
                        }}
                        className={`w-full text-left px-3.5 py-2 flex items-center gap-2.5 transition-colors ${
                          isSelected
                            ? 'bg-white/10 border-l-2 border-[#f59e0b]'
                            : 'hover:bg-white/5 border-l-2 border-transparent'
                        }`}
                      >
                        <span
                          className={`w-5 h-5 shrink-0 inline-flex items-center justify-center text-[8.5px] font-extrabold text-white border border-black/70 ${
                            item.shape === 'circle'
                              ? 'rounded-full'
                              : item.shape === 'diamond'
                                ? 'rotate-45 rounded-[2px]'
                                : 'rounded-[2px]'
                          }`}
                          style={{ backgroundColor: item.color }}
                        >
                          <span className={item.shape === 'diamond' ? '-rotate-45' : ''}>
                            {item.label}
                          </span>
                        </span>
                        <div className="min-w-0 flex-1">
                          <div className="text-[11px] font-bold text-[#f4f5f7] truncate">
                            {item.title}
                          </div>
                          <div className="text-[9.5px] text-[#8b95a5] truncate">
                            {item.subtitle}
                          </div>
                        </div>
                        {distM !== null && (
                          <span className="app-mono text-[10px] font-semibold tabular-nums text-[#cbd5e1] shrink-0">
                            {distM}m
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
