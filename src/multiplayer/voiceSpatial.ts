import {
  BETUAH_BOUNDS,
  BETUAH_L2_BOUNDS,
  BETUAH_L2_DISHWASH_BOUNDS,
  BETUAH_L2_FLOOR_Y,
  BETUAH_L2_WC_BOUNDS,
  getBetuahClubAudioLevel,
  isOnClubVestibuleFootprint,
  isOnLowerStairFootprint,
  isOnMidLandingFootprint,
  isOnStairLandingFootprint,
  isOnStairRampFootprint,
} from '../lab3d/betuahLayout';
import { GLASS_DOOR_BOUNDS, PLAYER_EYE_HEIGHT } from '../lab3d/labLayout';
import type { PlayerPosition, VoiceSpatialMode } from './types';

export type VoiceZone =
  | 'LAB'
  | 'LAB_COURTYARD'
  | 'BETUAH_L1'
  | 'BETUAH_L2'
  | 'BETUAH_WC'
  | 'BETUAH_L2_DISHWASH'
  | 'BETUAH_L2_CURTAIN'
  | 'BETUAH_STAIRS'
  | 'BETUAH_CLUB'
  | 'BETUAH_CLUB_STAIRS'
  | 'BETUAH_EXTERIOR';

export interface SpatialListenerPose {
  x: number;
  y: number;
  z: number;
  yaw: number;
  pitch: number;
}

export interface SpatialRoomContext {
  spatialMode: VoiceSpatialMode;
  betuahWcDoorOpen: boolean;
  betuahClubDoorOpen: boolean;
  glassDoorOpen?: boolean;
}

export interface SpatialVoiceParams {
  gain: number;
  pan: number;
  lowpassHz: number;
  distance: number;
  audible: boolean;
  occluded: boolean;
  listenerZone: VoiceZone;
  speakerZone: VoiceZone;
}

const STAIRWELL_MOUTH_X = 41.8;
const STAIRWELL_MOUTH_Z = -5.5;
const STAIRWELL_BLEED_RADIUS = 5.0;

const STOREFRONT_DOOR_X = 40.0;
const STOREFRONT_DOOR_Z = 6.0;
const STOREFRONT_BLEED_RADIUS = 4.0;
const LAB_DOOR_BLEED_RADIUS = 4.5;

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function isBetuahL2MainOrAnnex(zone: VoiceZone): boolean {
  return zone === 'BETUAH_L2' || zone === 'BETUAH_L2_DISHWASH' || zone === 'BETUAH_L2_CURTAIN';
}

export function classifyVoiceZone(pos: PlayerPosition): VoiceZone {
  if (pos.x < 15.6) {
    return pos.z > 7.45 ? 'LAB_COURTYARD' : 'LAB';
  }

  const floorY = Math.max(0, pos.y - PLAYER_EYE_HEIGHT);
  const clubAudio = getBetuahClubAudioLevel(pos.x, pos.y, pos.z);
  if (clubAudio.active && clubAudio.proximity >= 0.55) {
    return 'BETUAH_CLUB';
  }
  if (
    (clubAudio.active && clubAudio.proximity < 0.55) ||
    (isOnClubVestibuleFootprint(pos.x, pos.z) && floorY >= 2.2)
  ) {
    return 'BETUAH_CLUB_STAIRS';
  }

  if (
    floorY >= 2.2 &&
    pos.x >= BETUAH_L2_WC_BOUNDS.doorX &&
    pos.x <= BETUAH_L2_WC_BOUNDS.maxX + 0.5 &&
    pos.z >= BETUAH_L2_WC_BOUNDS.minZ - 0.15 &&
    pos.z <= BETUAH_L2_WC_BOUNDS.maxZ + 0.15
  ) {
    return 'BETUAH_WC';
  }

  if (
    floorY >= 2.2 &&
    pos.x > BETUAH_L2_BOUNDS.maxX &&
    pos.z >= BETUAH_L2_DISHWASH_BOUNDS.minZ - 0.1 &&
    pos.z <= BETUAH_L2_DISHWASH_BOUNDS.maxZ + 0.1
  ) {
    return 'BETUAH_L2_DISHWASH';
  }

  if (
    floorY >= 2.2 &&
    pos.x >= BETUAH_L2_BOUNDS.minX - 0.15 &&
    pos.x <= 37.54 &&
    pos.z >= -7.68 &&
    pos.z <= BETUAH_L2_BOUNDS.maxZ + 0.15
  ) {
    return 'BETUAH_L2_CURTAIN';
  }

  const onL1L2Stairs =
    (isOnStairLandingFootprint(pos.x, pos.z) && floorY >= 2.2) ||
    (floorY >= 0.25 &&
      floorY < BETUAH_L2_FLOOR_Y - 0.15 &&
      (isOnLowerStairFootprint(pos.x, pos.z) ||
        isOnMidLandingFootprint(pos.x, pos.z) ||
        isOnStairRampFootprint(pos.x, pos.z) ||
        isOnStairLandingFootprint(pos.x, pos.z)));
  if (onL1L2Stairs) {
    return 'BETUAH_STAIRS';
  }

  const inL2MainHall =
    pos.x >= BETUAH_L2_BOUNDS.minX - 0.25 &&
    pos.x <= BETUAH_L2_BOUNDS.maxX + 0.15 &&
    pos.z >= BETUAH_L2_BOUNDS.minZ - 0.3 &&
    pos.z <= BETUAH_L2_BOUNDS.maxZ + 0.15;
  const inL2WcCorridor =
    pos.x > BETUAH_L2_BOUNDS.maxX &&
    pos.x <= BETUAH_L2_WC_BOUNDS.doorX + 0.05 &&
    pos.z >= BETUAH_L2_WC_BOUNDS.minZ - 0.15 &&
    pos.z <= BETUAH_L2_WC_BOUNDS.maxZ + 0.15;
  if (floorY >= 2.2 && (inL2MainHall || inL2WcCorridor)) {
    return 'BETUAH_L2';
  }

  if (
    floorY < 2.2 &&
    pos.x >= BETUAH_BOUNDS.minX - 0.25 &&
    pos.x <= BETUAH_BOUNDS.maxX + 0.25 &&
    pos.z >= BETUAH_BOUNDS.minZ - 0.25 &&
    pos.z <= BETUAH_BOUNDS.maxZ + 0.25
  ) {
    return 'BETUAH_L1';
  }

  return 'BETUAH_EXTERIOR';
}

function resolveRoomOcclusion(
  a: VoiceZone,
  b: VoiceZone,
  listener: PlayerPosition,
  speaker: PlayerPosition,
  context: SpatialRoomContext
): { roomFactor: number; lowpassHz: number } {
  if (a === b) {
    return { roomFactor: 1, lowpassHz: 20000 };
  }

  // Lab interior <-> UNIKOM Campus Courtyard depends on RearLeftGlassDoor open/closed
  if (
    (a === 'LAB' && b === 'LAB_COURTYARD') ||
    (b === 'LAB' && a === 'LAB_COURTYARD')
  ) {
    if (context.glassDoorOpen) {
      const listenerNearDoor =
        Math.hypot(listener.x - GLASS_DOOR_BOUNDS.x, listener.z - GLASS_DOOR_BOUNDS.z) <=
        LAB_DOOR_BLEED_RADIUS;
      const speakerNearDoor =
        Math.hypot(speaker.x - GLASS_DOOR_BOUNDS.x, speaker.z - GLASS_DOOR_BOUNDS.z) <=
        LAB_DOOR_BLEED_RADIUS;
      if (listenerNearDoor && speakerNearDoor) {
        return { roomFactor: 0.78, lowpassHz: 5200 };
      }
      return { roomFactor: 0.36, lowpassHz: 1850 };
    }
    return { roomFactor: 0.14, lowpassHz: 680 };
  }

  // Lab UNIKOM & its campus courtyard are completely isolated from Warmindo Betuah & Jl. Dipati Ukur
  if (a === 'LAB' || b === 'LAB' || a === 'LAB_COURTYARD' || b === 'LAB_COURTYARD') {
    return { roomFactor: 0, lowpassHz: 600 };
  }

  // Underground Night Club is soundproof except partial stair bleed
  if (a === 'BETUAH_CLUB' || b === 'BETUAH_CLUB') {
    const other = a === 'BETUAH_CLUB' ? b : a;
    if (other === 'BETUAH_CLUB_STAIRS') {
      return { roomFactor: 0.55, lowpassHz: 1800 };
    }
    return { roomFactor: 0, lowpassHz: 600 };
  }

  // Club descending stairwell / vestibule <-> Lantai 2 depends on Ersyad's club door
  if (a === 'BETUAH_CLUB_STAIRS' || b === 'BETUAH_CLUB_STAIRS') {
    const other = a === 'BETUAH_CLUB_STAIRS' ? b : a;
    if (isBetuahL2MainOrAnnex(other)) {
      return context.betuahClubDoorOpen
        ? { roomFactor: 0.55, lowpassHz: 2200 }
        : { roomFactor: 0, lowpassHz: 600 };
    }
    return { roomFactor: 0, lowpassHz: 600 };
  }

  // Betuah L2 WC stall depends on WC door open/closed
  if (a === 'BETUAH_WC' || b === 'BETUAH_WC') {
    const other = a === 'BETUAH_WC' ? b : a;
    if (isBetuahL2MainOrAnnex(other) || other === 'BETUAH_STAIRS') {
      return context.betuahWcDoorOpen
        ? { roomFactor: 0.85, lowpassHz: 6500 }
        : { roomFactor: 0.24, lowpassHz: 950 };
    }
    return { roomFactor: 0, lowpassHz: 600 };
  }

  // L2 sub-zones (main hall, dishwash pass-through, red curtain corner room)
  if (isBetuahL2MainOrAnnex(a) && isBetuahL2MainOrAnnex(b)) {
    if (a === 'BETUAH_L2_CURTAIN' || b === 'BETUAH_L2_CURTAIN') {
      return { roomFactor: 0.78, lowpassHz: 4200 };
    }
    return { roomFactor: 0.86, lowpassHz: 6500 };
  }

  // Open L-shaped stairwell between L1 and L2
  if (a === 'BETUAH_STAIRS' || b === 'BETUAH_STAIRS') {
    const other = a === 'BETUAH_STAIRS' ? b : a;
    if (other === 'BETUAH_L1' || isBetuahL2MainOrAnnex(other)) {
      return { roomFactor: 0.78, lowpassHz: 4800 };
    }
    return { roomFactor: 0, lowpassHz: 600 };
  }

  // Lantai 1 vs Lantai 2 (staggered floors connected via rear stairwell at ~41.8, -5.5)
  if (
    (a === 'BETUAH_L1' && isBetuahL2MainOrAnnex(b)) ||
    (b === 'BETUAH_L1' && isBetuahL2MainOrAnnex(a))
  ) {
    const listenerNearStair =
      Math.hypot(listener.x - STAIRWELL_MOUTH_X, listener.z - STAIRWELL_MOUTH_Z) <=
      STAIRWELL_BLEED_RADIUS;
    const speakerNearStair =
      Math.hypot(speaker.x - STAIRWELL_MOUTH_X, speaker.z - STAIRWELL_MOUTH_Z) <=
      STAIRWELL_BLEED_RADIUS;
    if (listenerNearStair && speakerNearStair) {
      return { roomFactor: 0.34, lowpassHz: 1350 };
    }
    return { roomFactor: 0.1, lowpassHz: 700 };
  }

  // Betuah L1 interior vs Jl. Dipati Ukur exterior storefront
  if (
    (a === 'BETUAH_L1' && b === 'BETUAH_EXTERIOR') ||
    (b === 'BETUAH_L1' && a === 'BETUAH_EXTERIOR')
  ) {
    const listenerNearDoor =
      Math.hypot(listener.x - STOREFRONT_DOOR_X, listener.z - STOREFRONT_DOOR_Z) <=
      STOREFRONT_BLEED_RADIUS;
    const speakerNearDoor =
      Math.hypot(speaker.x - STOREFRONT_DOOR_X, speaker.z - STOREFRONT_DOOR_Z) <=
      STOREFRONT_BLEED_RADIUS;
    if (listenerNearDoor && speakerNearDoor) {
      return { roomFactor: 0.85, lowpassHz: 7000 };
    }
    return { roomFactor: 0.45, lowpassHz: 2200 };
  }

  // Remaining pairs (e.g. L2 vs Dipati Ukur street) are isolated
  return { roomFactor: 0, lowpassHz: 600 };
}

export function computeListenerForwardVector(
  yaw: number,
  pitch: number
): { x: number; y: number; z: number } {
  const cosPitch = Math.cos(pitch);
  return {
    x: -Math.sin(yaw) * cosPitch,
    y: Math.sin(pitch),
    z: -Math.cos(yaw) * cosPitch,
  };
}

export function computeSpatialVoiceParams(
  listener: SpatialListenerPose,
  speaker: PlayerPosition,
  context: SpatialRoomContext
): SpatialVoiceParams {
  const dx = speaker.x - listener.x;
  const dy = speaker.y - listener.y;
  const dz = speaker.z - listener.z;
  const distance = Math.hypot(dx, dy, dz);

  const horizDist = Math.hypot(dx, dz);
  const pan =
    horizDist > 0.08
      ? clamp((dx * Math.cos(listener.yaw) - dz * Math.sin(listener.yaw)) / horizDist, -1, 1)
      : 0;

  const listenerZone = classifyVoiceZone(listener);
  const speakerZone = classifyVoiceZone(speaker);

  if (context.spatialMode === 'GLOBAL') {
    return {
      gain: 1,
      pan: 0,
      lowpassHz: 20000,
      distance,
      audible: true,
      occluded: false,
      listenerZone,
      speakerZone,
    };
  }

  const { roomFactor, lowpassHz } = resolveRoomOcclusion(
    listenerZone,
    speakerZone,
    listener,
    speaker,
    context
  );

  const isExterior = listenerZone === 'BETUAH_EXTERIOR' && speakerZone === 'BETUAH_EXTERIOR';
  const refDist = isExterior ? 2.6 : 2.2;
  const maxDist = isExterior ? 22.0 : 16.0;

  let distGain: number;
  if (distance <= refDist) {
    distGain = 1;
  } else if (distance >= maxDist) {
    distGain = 0;
  } else {
    const t = (distance - refDist) / (maxDist - refDist);
    distGain = ((1 - t) * (1 - t)) / (1 + 1.2 * t);
  }

  const gain = clamp(distGain * roomFactor, 0, 1);
  return {
    gain,
    pan,
    lowpassHz,
    distance,
    audible: gain >= 0.015,
    occluded: roomFactor < 0.75,
    listenerZone,
    speakerZone,
  };
}
