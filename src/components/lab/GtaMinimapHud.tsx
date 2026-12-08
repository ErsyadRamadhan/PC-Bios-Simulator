import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Crosshair, Heart, Map as MapIcon, Maximize2, Minimize2, Minus, Plus, X } from 'lucide-react';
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

interface MapLegendItem extends RadarBlip {
  id: string;
  title: string;
  subtitle: string;
}

const LAB_LEGEND_ITEMS: readonly MapLegendItem[] = [
  { id: 'lab-pc', x: 0, z: 0, label: 'PC', color: '#2563eb', shape: 'square', title: 'Lab Komputer UNIKOM', subtitle: 'Ruang praktikum BIOS & Windows 10' },
  { id: 'smart-bldg', x: -68.0 + DIPATI_UKUR_SHIFT_X, z: -85.0, label: 'U', color: '#1d4ed8', shape: 'square', title: 'UNIKOM Smart Building', subtitle: 'Gedung Baru UNIKOM Jl. Dipati Ukur' },
  { id: 'miracle-bni', x: -60.0 + DIPATI_UKUR_SHIFT_X, z: -40.0, label: 'M', color: '#4f46e5', shape: 'square', title: 'Gedung Miracle & BNI', subtitle: 'Bank BNI UNIKOM, ATM 24 Jam & UTV' },
  { id: 'warung-spg', x: -54.0 + DIPATI_UKUR_SHIFT_X, z: -21.0, label: 'S', color: '#15803d', shape: 'square', title: 'Warung Nasi SPG', subtitle: 'Kuliner & Nasi Telor Lantai 2' },
  { id: 'unikommart', x: -23.9, z: -4.3, label: 'A', color: '#dc2626', shape: 'square', title: 'Unikommart (Alfamart)', subtitle: 'Minimarket & Gazebo Nongkrong' },
  { id: 'tempat-hima', x: -16.7, z: 7.5, label: 'HM', color: '#0284c7', shape: 'square', title: 'Tempat HIMA UNIKOM', subtitle: 'Sekretariat Himpunan Mahasiswa' },
  { id: 'halte-tmb', x: -30.5 + DIPATI_UKUR_SHIFT_X, z: -72.0, label: 'H', color: '#0891b2', shape: 'circle', title: 'Halte TMB UNIKOM', subtitle: 'Trans Metro Bandung Koridor DU' },
  { id: 'ojol-zone', x: -31.2 + DIPATI_UKUR_SHIFT_X, z: -30.5, label: 'G', color: '#16a34a', shape: 'circle', title: 'Titik Jemput Ojol', subtitle: 'Pangkalan Gojek / Grab / Maxim' },
  { id: 'hits-radio', x: -16.6, z: 18.2, label: 'R', color: '#ea580c', shape: 'circle', title: 'Gedung Hits Radio 103.9', subtitle: 'Studio Radio Bandung' },
  { id: 'betuah-portal', x: -11.4, z: 32.8, label: 'B', color: '#9333ea', shape: 'diamond', title: 'Portal Warmindo Betuah', subtitle: 'Teleport ke Warmindo Betuah & Club' },
  { id: 'kampus-kelas', x: 29.0, z: 48.0, label: 'K', color: '#64748b', shape: 'square', title: 'Kelas & WC Kampus Dago', subtitle: 'Ruang Kelas L2 & Toilet' },
];

const BETUAH_LEGEND_ITEMS: readonly MapLegendItem[] = [
  { id: 'lab-portal', x: 40.0, z: 6.0, label: 'L', color: '#9333ea', shape: 'diamond', title: 'Portal Kembali ke Lab', subtitle: 'Kembali ke Kampus Dago UNIKOM' },
  { id: 'betuah-kasir', x: 36.2, z: 1.0, label: '$', color: '#eab308', shape: 'circle', title: 'Kasir Warmindo Betuah', subtitle: 'Pesan Indomie, Es Teh & Kopi' },
  { id: 'betuah-unikom', x: 127.0, z: -2.0, label: 'U', color: '#1d4ed8', shape: 'square', title: 'Plaza Gedung UNIKOM', subtitle: 'Area seberang Warmindo Betuah' },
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
 * Returns the live GTA-style street/district/zone badge label for the player's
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
  if (x <= -45.0 + DIPATI_UKUR_SHIFT_X && z >= -267.0 && z <= -252.0) {
    return 'WARMINDO BETUAH · L1';
  }

  if (x >= -5.4 && x <= 5.4 && z >= -7.6 && z <= 7.6) {
    return 'LAB KOMPUTER UNIKOM';
  }
  if (x >= -29.8 + DIPATI_UKUR_SHIFT_X && x <= -13.2 && z >= -11.8 && z <= 3.4) {
    return 'UNIKOMMART (ALFAMART)';
  }
  if (x <= -47.0 + DIPATI_UKUR_SHIFT_X && z <= -25.0 && z >= -122.0) {
    return 'GEDUNG UNIKOM · SMART BLDG';
  }
  if (x <= -29.6 + DIPATI_UKUR_SHIFT_X) {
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
  { x: -11.4, z: 32.8, label: 'B', color: '#9333ea', shape: 'diamond' },
  { x: -16.6, z: 18.2, label: 'R', color: '#ea580c', shape: 'circle' },
  { x: -20.5, z: -4.3, label: 'M', color: '#dc2626', shape: 'square' },
  { x: -68.0 + DIPATI_UKUR_SHIFT_X, z: -85.0, label: 'U', color: '#1d4ed8', shape: 'square', clampToEdge: true },
  { x: -52.0 + DIPATI_UKUR_SHIFT_X, z: -259.0, label: 'W', color: '#dc2626', shape: 'circle', clampToEdge: true },
];

const BETUAH_MAP_BLIPS: readonly RadarBlip[] = [
  { x: 40.0, z: 6.0, label: 'L', color: '#9333ea', shape: 'diamond', clampToEdge: true },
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
  stroke = '#0b111b'
) {
  ctx.fillStyle = fill;
  ctx.fillRect(minX, minZ, maxX - minX, maxZ - minZ);
  ctx.strokeStyle = stroke;
  ctx.lineWidth = 0.65;
  ctx.strokeRect(minX, minZ, maxX - minX, maxZ - minZ);
}

function drawLabWorldLayer(ctx: CanvasRenderingContext2D) {
  // Campus greenery & shade corridors
  ctx.fillStyle = '#22352a';
  ctx.fillRect(-31.8 + DIPATI_UKUR_SHIFT_X, -118, 3.2, 158);
  ctx.fillRect(-31.8 + DIPATI_UKUR_SHIFT_X, 50 + KAMPUS_DAGO_FRONT_SHIFT_Z, 3.2, 34);
  ctx.fillRect(-25.2, 23, 5.2, 10);
  ctx.fillRect(19.5, 40, 4.5, 16);

  // Straight Jl. Dipati Ukur (12.8m wide, extended 140m North to Warmindo Betuah at z = -259!) & campus walkable paved plazas
  ctx.fillStyle = '#6b7685';
  ctx.fillRect(-44.9 + DIPATI_UKUR_SHIFT_X, -282, 12.8, 368); // Jl. Dipati Ukur asphalt
  ctx.fillRect(-32.1 + DIPATI_UKUR_SHIFT_X, 42.0 + KAMPUS_DAGO_FRONT_SHIFT_Z, 7.8 - DIPATI_UKUR_SHIFT_X, 7.2); // Kampus Dago Gate driveway
  ctx.fillRect(
    -25.0,
    33.6 + COURTYARD_RAMP_AND_CLASS_SHIFT_Z,
    49.0,
    26.9 + COURTYARD_RAMP_AND_CLASS_SHIFT_Z
  ); // Lapang Parkir Upper Plaza
  ctx.fillRect(-13.0, 7.5, 33.6, 26.1 + COURTYARD_RAMP_AND_CLASS_SHIFT_Z); // LUAR LAB Courtyard
  ctx.fillRect(15.8, 27.6 + COURTYARD_RAMP_AND_CLASS_SHIFT_Z, 4.6, 6.0); // Tanjakan slope
  ctx.fillRect(-29.8 + DIPATI_UKUR_SHIFT_X, -14.2, 6.6 - DIPATI_UKUR_SHIFT_X, 18.0); // Unikommart front parking apron
  ctx.fillRect(-29.8 + DIPATI_UKUR_SHIFT_X, 3.6, 6.6 - DIPATI_UKUR_SHIFT_X, 7.0); // Shortened Tempat HIMA pergola parking apron
  ctx.fillRect(-29.8 + DIPATI_UKUR_SHIFT_X, 19.2, 13.0 - DIPATI_UKUR_SHIFT_X, 6.0); // Widened recessed HITS Radio cobblestone alcove ("menjorok ke dalam")
  ctx.fillRect(-58.0 + DIPATI_UKUR_SHIFT_X, -120.0, 10.8, 94.0); // UNIKOM Gedung front plaza
  ctx.fillRect(-51.6 + DIPATI_UKUR_SHIFT_X, -25.6, 4.4, 5.4); // Warung Nasi SPG concrete forecourt apron

  // Sidewalks (2.30m wide)
  ctx.fillStyle = '#4c5766';
  ctx.fillRect(-47.2 + DIPATI_UKUR_SHIFT_X, -282, 2.3, 366);
  ctx.fillRect(-32.1 + DIPATI_UKUR_SHIFT_X, -282, 2.3, 323.8 + KAMPUS_DAGO_FRONT_SHIFT_Z);
  ctx.fillRect(-32.1 + DIPATI_UKUR_SHIFT_X, 49.2 + KAMPUS_DAGO_FRONT_SHIFT_Z, 2.3, 34.8);

  // East sage-green bicycle lane
  ctx.fillStyle = 'rgba(78, 124, 96, 0.72)';
  ctx.fillRect(-34.1 + DIPATI_UKUR_SHIFT_X, -280, 1.65, 321.5 + KAMPUS_DAGO_FRONT_SHIFT_Z);
  ctx.fillRect(-34.1 + DIPATI_UKUR_SHIFT_X, 50.0 + KAMPUS_DAGO_FRONT_SHIFT_Z, 1.65, 32.0);

  // Clean white zebra crossing stripes in front of UNIKOM Smart Building (z = -65.5)
  ctx.fillStyle = 'rgba(241, 245, 249, 0.82)';
  for (let i = 0; i < 12; i += 1) {
    ctx.fillRect(-44.3 + DIPATI_UKUR_SHIFT_X + i * 1.0, -67.7, 0.48, 4.4);
  }

  // Asymmetric dashed white centerline on Jl. Dipati Ukur
  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 0.26;
  ctx.setLineDash([2.8, 3.8]);
  ctx.beginPath();
  ctx.moveTo(-39.2 + DIPATI_UKUR_SHIFT_X, -278);
  ctx.lineTo(-39.2 + DIPATI_UKUR_SHIFT_X, -68.5);
  ctx.moveTo(-39.2 + DIPATI_UKUR_SHIFT_X, -62.5);
  ctx.lineTo(-39.2 + DIPATI_UKUR_SHIFT_X, 84);
  ctx.stroke();
  ctx.setLineDash([]);

  // Kampus Dago & UNIKOM buildings
  drawWorldBuilding(ctx, -7.6, -7.6, 10.2, 7.55, '#1e40af', '#93c5fd'); // Lab Komputer UNIKOM
  drawWorldBuilding(ctx, -11.6, -1.6, -7.6, 4.5, '#3b4a5e'); // Fotokopi & Kios Kopi
  drawWorldBuilding(ctx, -23.2, 3.8, -10.2, 11.2, '#0284c7', '#7dd3fc'); // Tempat HIMA UNIKOM (Biru Muda)
  drawWorldBuilding(ctx, -23.3, 10.4, -20.2, 19.1, '#0284c7', '#7dd3fc'); // Tempat HIMA Streetfront Veranda & Billboard
  drawWorldBuilding(ctx, -22.4, 11.2, -9.0, 13.6, '#1e3a8a', '#60a5fa'); // Lorong Menuju Tempat HIMA (Biru Tua)
  drawWorldBuilding(ctx, -20.2, 13.6, -13.0, 19.1, '#be185d', '#f9a8d4'); // Gedung Hits Radio North-East Arm (Pink)
  drawWorldBuilding(ctx, -16.8, 19.1, -13.0, 25.2, '#be185d', '#f9a8d4'); // HITS Radio Widened Recessed Left Wing (Pink, menjorok ke dalam!)
  drawWorldBuilding(ctx, -22.8, 25.2, -16.8, 36.8, '#be185d', '#f9a8d4'); // HITS Radio Widened Protruding Colonial Main Station (Pink)
  drawWorldBuilding(ctx, -16.8, 25.2, -13.0, 31.8, '#15803d', '#86efac'); // Security / Pos Satpam Pojok Timur (Hijau Muda)
  drawWorldBuilding(ctx, -23.2, -13.4, -15.8, 3.6, '#b91c1c', '#fecaca'); // Unikommart (Alfamart)
  drawWorldBuilding(ctx, -25.0, 3.6, -23.3, 10.4, '#3b4a3e', '#65a30d'); // Shortened Tempat HIMA Vine Pergola
  // H-shaped East Kampus Dago Wings (Left TERAS + 2 Kelas, Center Skybridge, Right TERAS + WC + 2 Kelas)
  drawWorldBuilding(ctx, 24.4, 33.6 + COURTYARD_RAMP_AND_CLASS_SHIFT_Z, 36.0, 44.4 + COURTYARD_RAMP_AND_CLASS_SHIFT_Z, '#3b4a5e', '#60a5fa'); // Left Wing (KELAS 201 & 202 + TERAS)
  drawWorldBuilding(ctx, 23.45, 44.4 + COURTYARD_RAMP_AND_CLASS_SHIFT_Z, 27.6, 51.5 + COURTYARD_RAMP_AND_CLASS_SHIFT_Z, '#4c5766'); // Center Skybridge
  drawWorldBuilding(ctx, 24.2, 51.5 + COURTYARD_RAMP_AND_CLASS_SHIFT_Z, 45.2, 62.6 + COURTYARD_RAMP_AND_CLASS_SHIFT_Z, '#3b4a5e', '#60a5fa'); // Right Wing (WC + KELAS 203 & 204 + TERAS)
  drawWorldBuilding(ctx, 22.8, 51.5 + COURTYARD_RAMP_AND_CLASS_SHIFT_Z, 29.8, 62.6 + COURTYARD_RAMP_AND_CLASS_SHIFT_Z, '#475569'); // L1/L2 WC Block

  // Jl. Dipati Ukur West Ruko Row & UNIKOM Open Lot
  for (let rz = -7; rz <= 74; rz += 11) {
    drawWorldBuilding(ctx, -58.8 + DIPATI_UKUR_SHIFT_X, rz - 4.8, -47.5 + DIPATI_UKUR_SHIFT_X, rz + 4.8, '#364152');
  }
  drawWorldBuilding(ctx, -75.0 + DIPATI_UKUR_SHIFT_X, -25.0, -64.0 + DIPATI_UKUR_SHIFT_X, -10.0, '#475569'); // White Shed Hall

  // Jl. Dipati Ukur East heritage houses, cafes, bank & opposite white hall
  drawWorldBuilding(ctx, -26.0 + DIPATI_UKUR_SHIFT_X, 65.0 + KAMPUS_DAGO_FRONT_SHIFT_Z, -13.0 + DIPATI_UKUR_SHIFT_X, 81.0 + KAMPUS_DAGO_FRONT_SHIFT_Z, '#364152');
  drawWorldBuilding(ctx, -26.0 + DIPATI_UKUR_SHIFT_X, -26.5, -13.0 + DIPATI_UKUR_SHIFT_X, -15.0, '#364152');
  drawWorldBuilding(ctx, -29.3 + DIPATI_UKUR_SHIFT_X, -66.0, -17.9 + DIPATI_UKUR_SHIFT_X, -28.5, '#364152');
  drawWorldBuilding(ctx, -25.5 + DIPATI_UKUR_SHIFT_X, -102.0, -5.5 + DIPATI_UKUR_SHIFT_X, -70.0, '#475569');

  // Massive Gedung UNIKOM Complex (Miracle + Smart Building) & Warung Nasi SPG beside BNI
  drawWorldBuilding(ctx, -61.6 + DIPATI_UKUR_SHIFT_X, -25.6, -51.6 + DIPATI_UKUR_SHIFT_X, -20.2, '#15803d', '#86efac'); // Warung Nasi SPG
  drawWorldBuilding(ctx, -88.0 + DIPATI_UKUR_SHIFT_X, -63.0, -55.0 + DIPATI_UKUR_SHIFT_X, -26.0, '#273a5e', '#60a5fa'); // Miracle Wing
  drawWorldBuilding(ctx, -92.0 + DIPATI_UKUR_SHIFT_X, -119.0, -55.0 + DIPATI_UKUR_SHIFT_X, -64.0, '#1d4ed8', '#93c5fd'); // Smart Building (54.4m broad!)
  drawWorldBuilding(ctx, -31.5 + DIPATI_UKUR_SHIFT_X, -74.6, -29.6 + DIPATI_UKUR_SHIFT_X, -69.4, '#0b4da2', '#facc15'); // Halte TMB UNIKOM
  // 140m North Jl. Dipati Ukur landmarks & real seamless 3D Warmindo Betuah (z = -259.0)
  drawWorldBuilding(ctx, -29.6 + DIPATI_UKUR_SHIFT_X, -198.0, -16.6 + DIPATI_UKUR_SHIFT_X, -182.0, '#0d9488', '#99f6e4'); // The RaraySae Beauty Care
  drawWorldBuilding(ctx, -29.8 + DIPATI_UKUR_SHIFT_X, -264.0, -17.0 + DIPATI_UKUR_SHIFT_X, -246.0, '#b91c1c', '#fde047'); // Warmindo Dipati Ukur 24 Jam
  drawWorldBuilding(ctx, -72.0 + DIPATI_UKUR_SHIFT_X, -264.2, -48.0 + DIPATI_UKUR_SHIFT_X, -253.8, '#c43734', '#facc15'); // Real 3D Warmindo Betuah (L1 + L2)
}

function drawBetuahWorldLayer(ctx: CanvasRenderingContext2D) {
  ctx.fillStyle = '#22352a';
  ctx.fillRect(14, -24, 140, 26);

  // Jl. Dipati Ukur (Betuah east-west streetscape) & UNIKOM Plaza
  ctx.fillStyle = '#6b7685';
  ctx.fillRect(16.0, 9.15, 130.5, 8.85);
  ctx.fillRect(113.0, -12.0, 28.5, 18.0);

  ctx.fillStyle = '#4c5766';
  ctx.fillRect(16.0, 6.25, 130.5, 2.9);
  ctx.fillRect(16.0, 18.0, 130.5, 2.2);

  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 0.28;
  ctx.setLineDash([2.6, 2.8]);
  ctx.beginPath();
  ctx.moveTo(16.0, 13.55);
  ctx.lineTo(146.5, 13.55);
  ctx.stroke();
  ctx.setLineDash([]);

  drawWorldBuilding(ctx, 34.8, -6.0, 45.2, 6.0, '#991b1b', '#fca5a5'); // Warmindo Betuah L1
  drawWorldBuilding(ctx, 34.8, -18.0, 45.2, -6.0, '#6b21a8', '#d8b4fe'); // Betuah L2 / Night Club
  drawWorldBuilding(ctx, 24.0, -6.0, 34.0, 6.0, '#364152'); // Adjacent West Ruko
  drawWorldBuilding(ctx, 46.0, -6.0, 58.0, 6.0, '#364152'); // Adjacent East Ruko
  drawWorldBuilding(ctx, 118.0, -12.0, 138.0, -4.0, '#1d4ed8', '#93c5fd'); // UNIKOM Building Plaza
}

function drawRadarBlip(
  ctx: CanvasRenderingContext2D,
  bx: number,
  by: number,
  blip: RadarBlip,
  clamped: boolean
) {
  const half = clamped ? 5.5 : 6.5;
  ctx.save();
  ctx.fillStyle = blip.color;
  ctx.strokeStyle = '#090d16';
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
  ctx.font = `700 ${clamped ? 8 : 9}px "IBM Plex Sans", Arial, sans-serif`;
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
  const fullMapCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const dragRef = useRef<{ active: boolean; lastX: number; lastY: number }>({
    active: false,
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

  // Render interactive North-Up GTA V Full Map Canvas when fullMapOpen is active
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

          ctx.fillStyle = '#0d1522';
          ctx.fillRect(0, 0, w, h);

          // Subtle GTA coordinate grid
          ctx.strokeStyle = 'rgba(148, 163, 184, 0.08)';
          ctx.lineWidth = 1;
          const gridStepPx = Math.max(24, 20 * ppm);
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

          // Unified world geometry layer (North-Up: +X right, +Z down — includes Lab, UNIKOM, Jl. Dipati Ukur & Warmindo Betuah!)
          ctx.save();
          ctx.translate(cx, cy);
          ctx.scale(ppm, ppm);
          ctx.translate(-mapCenter.x, -mapCenter.z);
          drawLabWorldLayer(ctx);
          void drawBetuahWorldLayer;
          ctx.restore();

          // Crisp GTA district & street text labels
          const toScreen = (wx: number, wz: number) => ({
            sx: cx + (wx - mapCenter.x) * ppm,
            sy: cy + (wz - mapCenter.z) * ppm,
          });
          {
            ctx.save();
            ctx.font = '800 11px "IBM Plex Sans", Arial, sans-serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            const duPos = toScreen(-38.5 + DIPATI_UKUR_SHIFT_X, -45);
            ctx.save();
            ctx.translate(duPos.sx, duPos.sy);
            ctx.rotate(-Math.PI / 2);
            ctx.fillStyle = 'rgba(241, 245, 249, 0.85)';
            ctx.fillText('JL. DIPATI UKUR', 0, 0);
            ctx.restore();
            ctx.fillStyle = 'rgba(226, 232, 240, 0.72)';
            ctx.font = '700 10px "IBM Plex Sans", Arial, sans-serif';
            const labels: Array<[number, number, string]> = [
              [-71 + DIPATI_UKUR_SHIFT_X, -92, 'SMART BUILDING'],
              [-71 + DIPATI_UKUR_SHIFT_X, -44, 'GEDUNG MIRACLE'],
              [-60 + DIPATI_UKUR_SHIFT_X, -259, 'WARMINDO BETUAH'],
              [0, 18, 'KAMPUS DAGO'],
            ];
            for (const [lx, lz, text] of labels) {
              const p = toScreen(lx, lz);
              ctx.fillText(text, p.sx, p.sy);
            }
            ctx.restore();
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
            ctx.lineWidth = 1.6;
            ctx.strokeStyle = '#090d16';
            ctx.stroke();
          }

          // Landmark blips + pulsing gold target ring on selected legend item
          const pulse = 0.5 + 0.5 * Math.sin(performance.now() * 0.007);
          for (const item of legendItems) {
            const p = toScreen(item.x, item.z);
            if (selectedLegendId === item.id) {
              ctx.beginPath();
              ctx.arc(p.sx, p.sy, 14 + pulse * 5, 0, Math.PI * 2);
              ctx.strokeStyle = `rgba(250, 204, 21, ${0.55 + pulse * 0.45})`;
              ctx.lineWidth = 2.4;
              ctx.stroke();
            }
            ctx.save();
            ctx.translate(p.sx, p.sy);
            ctx.fillStyle = item.color;
            ctx.strokeStyle = '#090d16';
            ctx.lineWidth = 1.8;
            if (item.shape === 'square') {
              ctx.fillRect(-8, -8, 16, 16);
              ctx.strokeRect(-8, -8, 16, 16);
            } else if (item.shape === 'diamond') {
              ctx.rotate(Math.PI / 4);
              ctx.fillRect(-7, -7, 14, 14);
              ctx.strokeRect(-7, -7, 14, 14);
              ctx.rotate(-Math.PI / 4);
            } else {
              ctx.beginPath();
              ctx.arc(0, 0, 8.5, 0, Math.PI * 2);
              ctx.fill();
              ctx.stroke();
            }
            ctx.fillStyle = '#ffffff';
            ctx.font = '800 9.5px "IBM Plex Sans", Arial, sans-serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(item.label, 0, 0.5);
            ctx.restore();
          }

          // Player live directional arrow (North-Up heading)
          const pp = toScreen(telemetry.x, telemetry.z);
          ctx.save();
          ctx.translate(pp.sx, pp.sy);
          ctx.rotate(-telemetry.yaw);
          ctx.beginPath();
          ctx.moveTo(0, -10);
          ctx.lineTo(7, 7);
          ctx.lineTo(0, 3.5);
          ctx.lineTo(-7, 7);
          ctx.closePath();
          ctx.fillStyle = '#ffffff';
          ctx.fill();
          ctx.lineWidth = 2;
          ctx.strokeStyle = '#090d16';
          ctx.stroke();
          ctx.restore();

          // Fixed North Compass badge
          ctx.beginPath();
          ctx.arc(w - 24, 24, 13, 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(9, 13, 22, 0.9)';
          ctx.fill();
          ctx.lineWidth = 1.6;
          ctx.strokeStyle = '#e2e8f0';
          ctx.stroke();
          ctx.fillStyle = '#ffffff';
          ctx.font = '800 11px "IBM Plex Sans", Arial, sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('N', w - 24, 24.5);
        }
      }
      rafId = window.requestAnimationFrame(renderFullMap);
    };

    renderFullMap();
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [activeLocation, fullMapOpen, getPlayerTelemetry, mapCenter.x, mapCenter.z, mapZoom, selectedLegendId, visible]);

  const mapWidth = showTouchControls
    ? expanded
      ? 216
      : isLandscapePhone
        ? 120
        : 136
    : expanded
      ? 320
      : 216;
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
          ctx.fillStyle = '#1b222c';
          ctx.fillRect(0, 0, mapWidth, mapHeight);

          const cx = mapWidth * 0.5;
          const cy = mapHeight * 0.58;
          const baseScale = showTouchControls ? (expanded ? 1.55 : 1.72) : expanded ? 1.38 : 2.45;

          // Subtle radar vignette grid in world space (heading-up rotation)
          ctx.save();
          ctx.translate(cx, cy);
          ctx.rotate(telemetry.yaw);
          ctx.scale(baseScale, baseScale);
          ctx.translate(-telemetry.x, -telemetry.z);

          drawLabWorldLayer(ctx);
          ctx.restore();

          // Upright GTA landmark blips (unified world)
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

          // GTA Online remote player dots in same world dimension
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
              ctx.arc(rx, ry, 4.2, 0, Math.PI * 2);
              ctx.fillStyle = p.avatar_color || '#38bdf8';
              ctx.fill();
              ctx.lineWidth = 1.4;
              ctx.strokeStyle = '#ffffff';
              ctx.stroke();
            }
          }

          // Center Player Vision Cone (pointing upward in heading-up radar)
          const coneGrad = ctx.createLinearGradient(cx, cy, cx, cy - 36);
          coneGrad.addColorStop(0, 'rgba(255, 255, 255, 0.28)');
          coneGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
          ctx.fillStyle = coneGrad;
          ctx.beginPath();
          ctx.moveTo(cx, cy);
          ctx.lineTo(cx - 20, cy - 36);
          ctx.lineTo(cx + 20, cy - 36);
          ctx.closePath();
          ctx.fill();

          // Iconic GTA V Player Arrow Chevron at Radar Center
          ctx.save();
          ctx.translate(cx, cy);
          ctx.beginPath();
          ctx.moveTo(0, -7.5);
          ctx.lineTo(5.8, 6.2);
          ctx.lineTo(0, 2.8);
          ctx.lineTo(-5.8, 6.2);
          ctx.closePath();
          ctx.fillStyle = '#ffffff';
          ctx.fill();
          ctx.lineWidth = 1.6;
          ctx.strokeStyle = '#090d16';
          ctx.stroke();
          ctx.restore();

          // Orbiting North ('N') Badge along rectangular inner rim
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
          ctx.arc(northPos.x, northPos.y, 7.2, 0, Math.PI * 2);
          ctx.fillStyle = '#090d16';
          ctx.fill();
          ctx.lineWidth = 1.4;
          ctx.strokeStyle = '#e2e8f0';
          ctx.stroke();
          ctx.fillStyle = '#ffffff';
          ctx.font = '800 9px "IBM Plex Sans", Arial, sans-serif';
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
  }, [expanded, getPlayerTelemetry, isLandscapePhone, mapHeight, mapWidth, showTouchControls, visible]);

  if (!visible) return null;

  const legendItems = activeLocation === 'BETUAH' ? BETUAH_LEGEND_ITEMS : LAB_LEGEND_ITEMS;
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
      <div className="relative">
      <button
        type="button"
        onClick={openFullMap}
        data-testid="gta-minimap-open-map-btn"
        title="Buka Peta & Legend (M)"
        aria-label="Buka Peta & Legend"
        className="absolute top-1.5 left-1.5 z-10 inline-flex items-center gap-1 rounded-[2px] bg-[#090d16]/88 hover:bg-[#1e293b] border border-white/20 px-1.5 py-0.5 text-[9px] app-mono font-bold text-[#e2e8f0] hover:text-white transition-colors"
      >
        <MapIcon className="w-2.5 h-2.5 text-[#facc15]" aria-hidden="true" />
        <span>M</span>
      </button>
      <button
        type="button"
        onClick={toggleExpanded}
        title={expanded ? 'Perkecil Minimap (Z)' : 'Perluas Minimap (Z)'}
        aria-label={expanded ? 'Perkecil Minimap' : 'Perluas Minimap'}
        className="group block text-left rounded-[3px] bg-[#090d16]/94 border-2 border-[#0f172a] shadow-[0_6px_18px_rgba(2,6,23,0.65)] ring-1 ring-white/15 overflow-hidden transition-transform duration-100 active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#38bdf8]"
      >
        <div className="relative" style={{ width: mapWidth, height: mapHeight }}>
          <canvas
            ref={canvasRef}
            width={mapWidth}
            height={mapHeight}
            className="block w-full h-full"
          />

          {/* Subtle GTA inner bevel scanlines / rim */}
          <div className="pointer-events-none absolute inset-0 border border-white/10" />

          {/* Top-right Zoom Hint Chip */}
          <div className="pointer-events-none absolute top-1.5 right-1.5 inline-flex items-center gap-1 rounded-[2px] bg-[#090d16]/85 border border-white/15 px-1.5 py-0.5 text-[9px] app-mono font-semibold text-[#cbd5e1] group-hover:text-white">
            {expanded ? (
              <Minimize2 className="w-2.5 h-2.5 text-[#38bdf8]" aria-hidden="true" />
            ) : (
              <Maximize2 className="w-2.5 h-2.5 text-[#38bdf8]" aria-hidden="true" />
            )}
            <span>{showTouchControls ? (expanded ? '1x' : '2x') : 'Z'}</span>
          </div>
        </div>

        {/* Classic GTA V Bottom Segmented Status Bars (Dynamic Player HP + Online + Elevation) */}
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
          const hpTrackClass = isLowHp ? 'bg-[#450a0a]/95' : 'bg-[#14532d]/85';
          const hpTextClass = isLowHp
            ? 'text-[#f87171]'
            : isMidHp
              ? 'text-[#fbbf24]'
              : 'text-[#4ade80]';
          return (
            <>
              <div
                className="flex items-center gap-[2px] bg-[#05080f] px-[2px] py-[2px]"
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
                    className={`block h-full transition-[width,background-color] duration-200 ${hpFillClass}`}
                    style={{ width: `${hpPercent}%` }}
                  />
                </div>
                <span
                  aria-hidden="true"
                  className={`h-[6px] flex-1 rounded-[1px] ${
                    mpConn === 'connected' ? 'bg-[#38bdf8]' : 'bg-[#475569]'
                  }`}
                  title={mpConn === 'connected' ? 'Online' : 'Lokal'}
                />
                <span
                  aria-hidden="true"
                  className={`h-[6px] flex-1 rounded-[1px] ${
                    elevatedBarActive ? 'bg-[#f59e0b]' : 'bg-[#94a3b8]'
                  }`}
                />
              </div>

              {/* Dynamic GTA Street / Zone Strip + Live HP Readout */}
              <div
                className="flex items-center justify-between gap-1.5 bg-[#090d16] px-2 py-[3px] border-t border-white/10"
                style={{ width: mapWidth }}
              >
                <span
                  data-testid="gta-minimap-zone"
                  className="app-mono text-[9.5px] font-bold tracking-wide text-[#e2e8f0] truncate"
                >
                  {zoneLabel}
                </span>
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
        aria-label="Peta GTA Kampus UNIKOM & Jl. Dipati Ukur"
        className="pointer-events-auto fixed inset-0 z-40 app-ui select-none bg-[#05080f]/92 backdrop-blur-sm p-3 sm:p-6 flex items-center justify-center"
      >
        <div className="w-full max-w-5xl h-[86vh] max-h-[680px] flex flex-col rounded-[4px] bg-[#090d16] border-2 border-white/15 shadow-[0_24px_60px_rgba(0,0,0,0.8)] overflow-hidden">
          {/* GTA V Top Header Bar */}
          <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 bg-[#05080f] border-b border-white/15">
            <div className="flex items-center gap-3 min-w-0">
              <div className="inline-flex items-center gap-1.5 text-[#facc15] font-extrabold tracking-widest text-xs uppercase">
                <MapIcon className="w-4 h-4" aria-hidden="true" />
                <span>{activeLocation === 'BETUAH' ? 'MAP · WARMINDO BETUAH' : 'MAP · JL. DIPATI UKUR & UNIKOM'}</span>
              </div>
              <span className="hidden sm:inline-block h-3.5 w-[1px] bg-white/15" />
              <span className="app-mono text-[11px] font-semibold text-[#38bdf8] truncate">
                {zoneLabel}
              </span>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setMapZoom((z) => Math.max(0.6, +(z - 0.25).toFixed(2)))}
                aria-label="Perkecil Peta"
                className="p-1.5 rounded-[2px] bg-[#111827] hover:bg-[#1f2937] border border-white/15 text-[#cbd5e1] hover:text-white"
              >
                <Minus className="w-3.5 h-3.5" />
              </button>
              <span className="app-mono text-[11px] text-[#94a3b8] w-11 text-center">
                {Math.round(mapZoom * 100)}%
              </span>
              <button
                type="button"
                onClick={() => setMapZoom((z) => Math.min(2.8, +(z + 0.25).toFixed(2)))}
                aria-label="Perbesar Peta"
                className="p-1.5 rounded-[2px] bg-[#111827] hover:bg-[#1f2937] border border-white/15 text-[#cbd5e1] hover:text-white"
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
                className="inline-flex items-center gap-1 px-2 py-1 rounded-[2px] bg-[#111827] hover:bg-[#1f2937] border border-white/15 text-[10px] app-mono font-semibold text-[#e2e8f0]"
              >
                <Crosshair className="w-3 h-3 text-[#38bdf8]" />
                <span>FOKUS</span>
              </button>
              <button
                type="button"
                onClick={() => setFullMapOpen(false)}
                aria-label="Tutup Peta"
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-[2px] bg-[#dc2626]/90 hover:bg-[#ef4444] text-[10px] app-mono font-bold text-white"
              >
                <X className="w-3.5 h-3.5" />
                <span>M / ESC</span>
              </button>
            </div>
          </div>

          {/* Main Split: Interactive Vector Map + GTA Legend Sidebar */}
          <div className="flex-1 min-h-0 flex flex-col md:flex-row">
            <div
              className="relative flex-1 min-h-[260px] bg-[#0d1522] overflow-hidden cursor-grab active:cursor-grabbing"
              onMouseDown={(e) => {
                dragRef.current = { active: true, lastX: e.clientX, lastY: e.clientY };
              }}
              onMouseMove={(e) => {
                if (!dragRef.current.active) return;
                const dx = e.clientX - dragRef.current.lastX;
                const dy = e.clientY - dragRef.current.lastY;
                dragRef.current.lastX = e.clientX;
                dragRef.current.lastY = e.clientY;
                const ppm = (activeLocation === 'BETUAH' ? 4.8 : 3.2) * mapZoom;
                setMapCenter((c) => ({ x: c.x - dx / ppm, z: c.z - dy / ppm }));
              }}
              onMouseUp={() => {
                dragRef.current.active = false;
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
              <div className="pointer-events-none absolute bottom-2.5 left-3 px-2 py-1 rounded-[2px] bg-[#05080f]/85 border border-white/10 text-[10px] app-mono text-[#94a3b8]">
                Drag untuk geser · Scroll untuk zoom · Klik Legend untuk sorot lokasi
              </div>
            </div>

            {/* GTA V Legend Panel */}
            <div
              data-testid="gta-map-legend"
              className="w-full md:w-72 shrink-0 bg-[#070b14] border-t md:border-t-0 md:border-l border-white/15 flex flex-col min-h-0 max-h-[42%] md:max-h-none"
            >
              <div className="px-3.5 py-2 bg-[#0b1120] border-b border-white/10 flex items-center justify-between">
                <span className="text-[11px] font-extrabold tracking-[0.18em] text-[#facc15] uppercase">
                  LEGEND
                </span>
                <span className="app-mono text-[10px] text-[#64748b]">
                  {legendItems.length} LOKASI
                </span>
              </div>

              {/* Player & Online Key */}
              <div className="px-3.5 py-2 border-b border-white/10 flex items-center justify-between text-[10px] app-mono text-[#cbd5e1] bg-[#090f1d]">
                <span className="inline-flex items-center gap-1.5">
                  <span className="inline-block w-2.5 h-2.5 bg-white [clip-path:polygon(50%_0%,100%_100%,50%_75%,0%_100%)]" />
                  Posisi Kamu
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="inline-block w-2.5 h-2.5 rounded-full bg-[#38bdf8] border border-black" />
                  Pemain Lain
                </span>
              </div>

              <div className="flex-1 overflow-y-auto divide-y divide-white/5">
                {legendItems.map((item) => {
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
                        setMapZoom((z) => Math.max(z, 1.4));
                      }}
                      className={`w-full text-left px-3.5 py-2 flex items-center gap-2.5 transition-colors ${
                        isSelected
                          ? 'bg-[#1e293b] border-l-2 border-[#facc15]'
                          : 'hover:bg-[#111827] border-l-2 border-transparent'
                      }`}
                    >
                      <span
                        className={`w-5 h-5 shrink-0 inline-flex items-center justify-center text-[9px] font-extrabold text-white border border-black/70 ${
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
                        <div className="text-[11px] font-bold text-[#f1f5f9] truncate">
                          {item.title}
                        </div>
                        <div className="text-[9.5px] text-[#94a3b8] truncate">
                          {item.subtitle}
                        </div>
                      </div>
                      {distM !== null && (
                        <span className="app-mono text-[10px] font-semibold text-[#38bdf8] shrink-0">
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
