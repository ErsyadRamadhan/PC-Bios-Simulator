import type {
  PlayerPunchBroadcastPayload,
  PunchComboStep,
} from '../multiplayer/types';

export const MELEE_REACH_METERS = 2.25;
export const MELEE_VERTICAL_TOLERANCE = 1.35;
export const MELEE_CONE_COS = 0.42;
export const MELEE_SWING_COOLDOWN_MS = 420;
export const MELEE_SWING_DURATION_SEC = 0.36;
export const MELEE_COMBO_RESET_MS = 1250;
export const MELEE_REMOTE_MAX_VERIFY_DIST = 4.2;
export const MELEE_MIN_RECEIVED_INTERVAL_MS = 240;
export const MELEE_DAMAGE_MIN = 8;
export const MELEE_DAMAGE_MAX = 30;

export const MELEE_DAMAGE_BY_COMBO: Readonly<Record<PunchComboStep, number>> = {
  0: 14,
  1: 16,
  2: 26,
};

export interface MeleeTargetCandidate {
  playerId: string;
  username: string;
  x: number;
  y: number;
  z: number;
  wasted: boolean;
  seatedPcId: string | null;
}

export interface MeleeHitDetectionResult {
  target: MeleeTargetCandidate;
  dirX: number;
  dirZ: number;
  dist: number;
}

export type IncomingPunchValidationResult =
  | {
      accepted: true;
      damage: number;
      dirX: number;
      dirZ: number;
      isHeavy: boolean;
      attackerName: string;
    }
  | {
      accepted: false;
      reason:
        | 'INVALID_PAYLOAD'
        | 'NOT_TARGET'
        | 'SELF_HIT'
        | 'ALREADY_WASTED'
        | 'RATE_LIMITED'
        | 'OUT_OF_RANGE';
    };

export function computeNextPunchCombo(
  lastPunchMs: number,
  prevCombo: PunchComboStep,
  nowMs: number
): PunchComboStep {
  if (lastPunchMs > 0 && nowMs - lastPunchMs <= MELEE_COMBO_RESET_MS) {
    return ((prevCombo + 1) % 3) as PunchComboStep;
  }
  return 0;
}

export function getPunchDamage(combo: PunchComboStep): number {
  return MELEE_DAMAGE_BY_COMBO[combo] ?? 14;
}

/**
 * Finds the best live opponent within melee arm reach and forward punch cone.
 * Uses Three.js world forward convention: (-sin(yaw), 0, -cos(yaw)).
 */
export function findMeleePunchTarget(
  attackerPos: { x: number; y: number; z: number },
  attackerYaw: number,
  candidates: readonly MeleeTargetCandidate[]
): MeleeHitDetectionResult | null {
  const fwdX = -Math.sin(attackerYaw);
  const fwdZ = -Math.cos(attackerYaw);

  let best: MeleeHitDetectionResult | null = null;
  let bestScore = Infinity;

  for (let i = 0; i < candidates.length; i += 1) {
    const c = candidates[i];
    if (c.wasted) continue;

    const dy = Math.abs(c.y - attackerPos.y);
    if (dy > MELEE_VERTICAL_TOLERANCE) continue;

    const dx = c.x - attackerPos.x;
    const dz = c.z - attackerPos.z;
    const distXZ = Math.hypot(dx, dz);
    if (distXZ > MELEE_REACH_METERS) continue;

    const dirX = distXZ > 0.08 ? dx / distXZ : fwdX;
    const dirZ = distXZ > 0.08 ? dz / distXZ : fwdZ;
    const dot = dirX * fwdX + dirZ * fwdZ;

    if (distXZ >= 0.55 && dot < MELEE_CONE_COS) {
      continue;
    }

    const score = distXZ - dot * 0.65;
    if (score < bestScore) {
      bestScore = score;
      best = {
        target: c,
        dirX,
        dirZ,
        dist: distXZ,
      };
    }
  }

  return best;
}

/**
 * Receiver-side verification for incoming multiplayer punch hits:
 * guards against self-hits, dead hits, burst spam, out-of-range teleport snipes, and tampered damage.
 */
export function validateIncomingPunch(
  payload: PlayerPunchBroadcastPayload | null | undefined,
  localPos: { x: number; y: number; z: number },
  localPlayerId: string,
  isLocalWasted: boolean,
  lastHitFromAttackerMs: number,
  nowMs: number
): IncomingPunchValidationResult {
  if (!payload || typeof payload !== 'object' || !payload.attacker_id) {
    return { accepted: false, reason: 'INVALID_PAYLOAD' };
  }
  if (payload.target_id !== localPlayerId) {
    return { accepted: false, reason: 'NOT_TARGET' };
  }
  if (payload.attacker_id === localPlayerId) {
    return { accepted: false, reason: 'SELF_HIT' };
  }
  if (isLocalWasted) {
    return { accepted: false, reason: 'ALREADY_WASTED' };
  }
  if (
    lastHitFromAttackerMs > 0 &&
    nowMs - lastHitFromAttackerMs < MELEE_MIN_RECEIVED_INTERVAL_MS
  ) {
    return { accepted: false, reason: 'RATE_LIMITED' };
  }

  const ap = payload.attacker_pos;
  if (
    !ap ||
    !Number.isFinite(ap.x) ||
    !Number.isFinite(ap.y) ||
    !Number.isFinite(ap.z)
  ) {
    return { accepted: false, reason: 'INVALID_PAYLOAD' };
  }

  const dx = localPos.x - ap.x;
  const dz = localPos.z - ap.z;
  const dy = Math.abs(localPos.y - ap.y);
  const distXZ = Math.hypot(dx, dz);
  if (distXZ > MELEE_REMOTE_MAX_VERIFY_DIST || dy > 2.2) {
    return { accepted: false, reason: 'OUT_OF_RANGE' };
  }

  const rawDamage = Number.isFinite(payload.damage) ? Math.round(payload.damage) : 14;
  const damage = Math.max(MELEE_DAMAGE_MIN, Math.min(MELEE_DAMAGE_MAX, rawDamage));

  let dirX = Number.isFinite(payload.dir_x) ? payload.dir_x : 0;
  let dirZ = Number.isFinite(payload.dir_z) ? payload.dir_z : 0;
  const dirLen = Math.hypot(dirX, dirZ);
  if (dirLen > 0.05) {
    dirX /= dirLen;
    dirZ /= dirLen;
  } else if (distXZ > 0.05) {
    dirX = dx / distXZ;
    dirZ = dz / distXZ;
  } else {
    dirX = 0;
    dirZ = 1;
  }

  const rawName = typeof payload.attacker_name === 'string' ? payload.attacker_name : '';
  const attackerName =
    rawName
      .replace(/[\u0000-\u001F\u007F-\u009F]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 24) || 'Pemain';

  return {
    accepted: true,
    damage,
    dirX,
    dirZ,
    isHeavy: payload.combo === 2,
    attackerName,
  };
}
