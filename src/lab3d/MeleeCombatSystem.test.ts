import { describe, expect, it } from 'vitest';
import {
  MELEE_COMBO_RESET_MS,
  MELEE_DAMAGE_MAX,
  MELEE_DAMAGE_MIN,
  computeNextPunchCombo,
  findMeleePunchTarget,
  getPunchDamage,
  validateIncomingPunch,
  type MeleeTargetCandidate,
} from './MeleeCombatSystem';
import type { PlayerPunchBroadcastPayload } from '../multiplayer/types';

function makeCandidate(overrides: Partial<MeleeTargetCandidate> = {}): MeleeTargetCandidate {
  return {
    playerId: 'peer-1',
    username: 'Budi',
    x: 0,
    y: 1.66,
    z: -1.4,
    wasted: false,
    seatedPcId: null,
    ...overrides,
  };
}

function makePunchPayload(
  overrides: Partial<PlayerPunchBroadcastPayload> = {}
): PlayerPunchBroadcastPayload {
  return {
    eventId: 'punch-ev-1',
    attacker_id: 'attacker-1',
    attacker_name: 'Raka',
    combo: 0,
    attacker_pos: { x: 0, y: 1.66, z: 0 },
    attacker_yaw: 0,
    target_id: 'local-1',
    damage: 14,
    dir_x: 0,
    dir_z: -1,
    sent_at: 1000,
    ...overrides,
  };
}

describe('MeleeCombatSystem', () => {
  it('advances 3-hit combo within window and resets after timeout', () => {
    expect(computeNextPunchCombo(0, 0, 1000)).toBe(0);
    expect(computeNextPunchCombo(1000, 0, 1500)).toBe(1);
    expect(computeNextPunchCombo(1500, 1, 2000)).toBe(2);
    expect(computeNextPunchCombo(2000, 2, 2500)).toBe(0);
    expect(computeNextPunchCombo(2000, 1, 2000 + MELEE_COMBO_RESET_MS + 100)).toBe(0);

    expect(getPunchDamage(0)).toBe(14);
    expect(getPunchDamage(1)).toBe(16);
    expect(getPunchDamage(2)).toBe(26);
  });

  it('detects opponents in front within reach, skips wasted or behind players, and picks closest centered target', () => {
    const attackerPos = { x: 0, y: 1.66, z: 0 };
    const facingNorthYaw = 0; // forward = (0, 0, -1)

    // Behind player -> miss
    expect(
      findMeleePunchTarget(attackerPos, facingNorthYaw, [
        makeCandidate({ playerId: 'behind', x: 0, z: 1.5 }),
      ])
    ).toBeNull();

    // Out of reach -> miss
    expect(
      findMeleePunchTarget(attackerPos, facingNorthYaw, [
        makeCandidate({ playerId: 'far', x: 0, z: -3.2 }),
      ])
    ).toBeNull();

    // Already wasted -> skipped
    expect(
      findMeleePunchTarget(attackerPos, facingNorthYaw, [
        makeCandidate({ playerId: 'ko', x: 0, z: -1.1, wasted: true }),
      ])
    ).toBeNull();

    // Two valid targets -> picks closer & centered one
    const hit = findMeleePunchTarget(attackerPos, facingNorthYaw, [
      makeCandidate({ playerId: 'side', username: 'Side', x: 1.1, z: -1.6 }),
      makeCandidate({ playerId: 'center', username: 'Center', x: 0.1, z: -1.3 }),
    ]);
    expect(hit).not.toBeNull();
    expect(hit?.target.playerId).toBe('center');
    expect(hit?.dirZ).toBeLessThan(-0.9);
  });

  it('validates incoming remote punches against self-hits, dead hits, spam, out-of-range snipes, and tampered damage', () => {
    const localPos = { x: 0, y: 1.66, z: -1.5 };

    // Valid heavy hook
    const ok = validateIncomingPunch(
      makePunchPayload({ combo: 2, damage: 26 }),
      localPos,
      'local-1',
      false,
      0,
      5000
    );
    expect(ok.accepted).toBe(true);
    if (ok.accepted) {
      expect(ok.damage).toBe(26);
      expect(ok.isHeavy).toBe(true);
      expect(ok.attackerName).toBe('Raka');
    }

    // Tampered excessive damage is clamped to MELEE_DAMAGE_MAX
    const clampedHigh = validateIncomingPunch(
      makePunchPayload({ damage: 9999 }),
      localPos,
      'local-1',
      false,
      0,
      5000
    );
    expect(clampedHigh.accepted).toBe(true);
    if (clampedHigh.accepted) {
      expect(clampedHigh.damage).toBe(MELEE_DAMAGE_MAX);
    }

    // Tampered tiny damage is clamped to MELEE_DAMAGE_MIN
    const clampedLow = validateIncomingPunch(
      makePunchPayload({ damage: 1 }),
      localPos,
      'local-1',
      false,
      0,
      5000
    );
    expect(clampedLow.accepted).toBe(true);
    if (clampedLow.accepted) {
      expect(clampedLow.damage).toBe(MELEE_DAMAGE_MIN);
    }

    // Rejects rate-limited burst
    expect(
      validateIncomingPunch(makePunchPayload(), localPos, 'local-1', false, 4900, 5000)
    ).toEqual({ accepted: false, reason: 'RATE_LIMITED' });

    // Rejects out-of-range teleport snipe
    expect(
      validateIncomingPunch(
        makePunchPayload({ attacker_pos: { x: 25, y: 1.66, z: 25 } }),
        localPos,
        'local-1',
        false,
        0,
        5000
      )
    ).toEqual({ accepted: false, reason: 'OUT_OF_RANGE' });

    // Rejects when already wasted
    expect(
      validateIncomingPunch(makePunchPayload(), localPos, 'local-1', true, 0, 5000)
    ).toEqual({ accepted: false, reason: 'ALREADY_WASTED' });

    // Rejects self-hit
    expect(
      validateIncomingPunch(
        makePunchPayload({ attacker_id: 'local-1', target_id: 'local-1' }),
        localPos,
        'local-1',
        false,
        0,
        5000
      )
    ).toEqual({ accepted: false, reason: 'SELF_HIT' });
  });
});
