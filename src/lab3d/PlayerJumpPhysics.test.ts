import { describe, expect, it } from 'vitest';
import {
  COYOTE_TIME_SEC,
  createInitialPlayerJumpState,
  JUMP_BUFFER_SEC,
  JUMP_PREP_SEC,
  LEDGE_FALL_THRESHOLD,
  reconcilePlayerGroundSurface,
  releasePlayerJump,
  requestPlayerJump,
  stepPlayerJumpPhysics,
} from './PlayerJumpPhysics';
import {
  getClimbableSurfaceY,
  LAB_COLLIDERS,
  PLAYER_RADIUS,
  resolvePlayerMovement,
} from './labLayout';

function simulateJumpArc(options: {
  horizSpeed: number;
  releaseAfterSec?: number;
  dt?: number;
}): {
  apexY: number;
  airTimeSec: number;
  landed: boolean;
  fallDamage: number;
} {
  const dt = options.dt ?? 1 / 60;
  const state = createInitialPlayerJumpState();
  requestPlayerJump(state, false, options.horizSpeed);

  let elapsedAir = 0;
  let apexY = 0;
  let landed = false;
  let fallDamage = 0;
  let released = false;

  for (let i = 0; i < 300; i += 1) {
    if (
      options.releaseAfterSec !== undefined &&
      !released &&
      state.isAirborne &&
      elapsedAir >= options.releaseAfterSec
    ) {
      releasePlayerJump(state);
      released = true;
    }

    const res = stepPlayerJumpPhysics(state, dt, options.horizSpeed, false);
    if (state.isAirborne) {
      elapsedAir += dt;
      if (state.jumpOffsetY > apexY) apexY = state.jumpOffsetY;
    }
    if (res.justLanded) {
      landed = true;
      fallDamage = res.fallDamage;
      break;
    }
  }

  return { apexY, airTimeSec: elapsedAir, landed, fallDamage };
}

describe('PlayerJumpPhysics', () => {
  it('reaches athletic standing (~0.95-1.12m) and higher sprint (~1.15-1.35m) jump apexes with zero fall damage', () => {
    const standing = simulateJumpArc({ horizSpeed: 0 });
    const sprint = simulateJumpArc({ horizSpeed: 5.2 });

    expect(standing.landed).toBe(true);
    expect(sprint.landed).toBe(true);
    expect(standing.apexY).toBeGreaterThanOrEqual(0.95);
    expect(standing.apexY).toBeLessThanOrEqual(1.12);
    expect(sprint.apexY).toBeGreaterThanOrEqual(1.15);
    expect(sprint.apexY).toBeLessThanOrEqual(1.35);
    expect(sprint.apexY).toBeGreaterThan(standing.apexY + 0.15);
    expect(standing.fallDamage).toBe(0);
    expect(sprint.fallDamage).toBe(0);
  });

  it('supports variable jump height when releasing Space early while rising', () => {
    const fullJump = simulateJumpArc({ horizSpeed: 0 });
    const shortHop = simulateJumpArc({ horizSpeed: 0, releaseAfterSec: 0.06 });

    expect(shortHop.landed).toBe(true);
    expect(shortHop.apexY).toBeGreaterThan(0.5);
    expect(shortHop.apexY).toBeLessThan(fullJump.apexY - 0.12);
  });

  it('buffers a Space press shortly before touchdown and triggers a second jump on landing', () => {
    const dt = 1 / 60;
    const state = createInitialPlayerJumpState();
    requestPlayerJump(state, false, 0);

    // Step until descending near the ground
    let buffered = false;
    let firstLanded = false;
    let secondTookOff = false;

    for (let i = 0; i < 240; i += 1) {
      if (!buffered && state.isAirborne && state.verticalVelocity < -2.0 && state.jumpOffsetY < 0.4) {
        expect(requestPlayerJump(state, false, 0)).toBe(true);
        expect(state.jumpBufferRemainingSec).toBeCloseTo(JUMP_BUFFER_SEC, 4);
        buffered = true;
      }

      const res = stepPlayerJumpPhysics(state, dt, 0, false);
      if (res.justLanded && !firstLanded) {
        firstLanded = true;
        expect(state.jumpPrepRemainingSec).toBeCloseTo(JUMP_PREP_SEC, 4);
      } else if (firstLanded && res.justTookOff) {
        secondTookOff = true;
        break;
      }
    }

    expect(buffered).toBe(true);
    expect(firstLanded).toBe(true);
    expect(secondTookOff).toBe(true);
    expect(state.isAirborne).toBe(true);
    expect(state.verticalVelocity).toBeGreaterThan(5.0);
  });

  it('allows coyote-time jump shortly after walking off a 1.54m car roof ledge', () => {
    const dt = 1 / 60;
    const state = createInitialPlayerJumpState();

    // Walk off 1.54m roof onto 0.0m ground
    const recon = reconcilePlayerGroundSurface(state, 1.54, 0.0, 2.5, 0, false);
    expect(recon.enteredLedgeFall).toBe(true);
    expect(state.isAirborne).toBe(true);
    expect(state.jumpOffsetY).toBeCloseTo(1.54, 4);
    expect(state.coyoteTimeRemainingSec).toBeCloseTo(COYOTE_TIME_SEC, 4);

    // Fall for 80ms (within 110ms coyote window)
    for (let i = 0; i < 5; i += 1) {
      stepPlayerJumpPhysics(state, dt, 2.5, false);
    }
    expect(state.coyoteTimeRemainingSec).toBeGreaterThan(0);

    // Press Space within coyote window -> launches upward immediately
    expect(requestPlayerJump(state, false, 2.5)).toBe(true);
    expect(state.verticalVelocity).toBeGreaterThan(5.5);
    expect(state.coyoteTimeRemainingSec).toBe(0);
  });

  it('preserves exact world foot Y with zero double-pop when jumping onto a 0.50m bench or 1.48m roof', () => {
    const dt = 1 / 60;
    const state = createInitialPlayerJumpState();
    requestPlayerJump(state, false, 4.5);

    // Step until rising above 0.65m
    let surfaceY = 0;
    for (let i = 0; i < 60; i += 1) {
      stepPlayerJumpPhysics(state, dt, 4.5, false);
      if (state.isAirborne && state.jumpOffsetY >= 0.65) {
        break;
      }
    }

    const worldFeetBefore = surfaceY + state.jumpOffsetY;
    const recon = reconcilePlayerGroundSurface(state, surfaceY, 0.5, 4.5, 0, false);
    surfaceY = recon.snappedSurfaceY;
    const worldFeetAfter = surfaceY + state.jumpOffsetY;

    expect(recon.enteredLedgeFall).toBe(false);
    expect(surfaceY).toBe(0.5);
    expect(worldFeetAfter).toBeCloseTo(worldFeetBefore, 5);

    // Continue stepping until landing cleanly on top of the 0.50m bench
    let landed = false;
    for (let i = 0; i < 120; i += 1) {
      const res = stepPlayerJumpPhysics(state, dt, 4.5, false);
      if (res.justLanded) {
        landed = true;
        break;
      }
    }
    expect(landed).toBe(true);
    expect(state.jumpOffsetY).toBe(0);
    expect(surfaceY + state.jumpOffsetY).toBeCloseTo(0.5, 5);
  });

  it('enters gravity fall when walking off a 1.54m roof and lands smoothly on 0.0m ground', () => {
    const dt = 1 / 60;
    const state = createInitialPlayerJumpState();
    expect(1.54).toBeGreaterThan(LEDGE_FALL_THRESHOLD);

    const recon = reconcilePlayerGroundSurface(state, 1.54, 0.0, 2.0, 0, false);
    expect(recon.enteredLedgeFall).toBe(true);
    expect(state.isAirborne).toBe(true);

    let prevY = state.jumpOffsetY;
    let landed = false;
    let steps = 0;
    for (let i = 0; i < 120; i += 1) {
      steps += 1;
      const res = stepPlayerJumpPhysics(state, dt, 2.0, false);
      if (res.justLanded) {
        landed = true;
        break;
      }
      expect(state.jumpOffsetY).toBeLessThan(prevY);
      prevY = state.jumpOffsetY;
    }

    expect(landed).toBe(true);
    expect(steps).toBeGreaterThan(15);
    expect(state.jumpOffsetY).toBe(0);
    expect(state.isAirborne).toBe(false);
  });

  it('deals bounded fall damage (5..45) on high drops (fallSpeed >= 8.5 m/s)', () => {
    const dt = 1 / 60;
    const state = createInitialPlayerJumpState();
    // Simulate stepping off a 4.5m high balcony
    reconcilePlayerGroundSurface(state, 4.5, 0.0, 0, 0, false);

    let fallSpeed = 0;
    let fallDamage = 0;
    for (let i = 0; i < 200; i += 1) {
      const res = stepPlayerJumpPhysics(state, dt, 0, false);
      if (res.justLanded) {
        fallSpeed = res.fallSpeed;
        fallDamage = res.fallDamage;
        break;
      }
    }

    expect(fallSpeed).toBeGreaterThanOrEqual(8.5);
    expect(fallDamage).toBeGreaterThanOrEqual(5);
    expect(fallDamage).toBeLessThanOrEqual(45);
  });

  it('blocks hima-front-bench at ground level but clears and stands on top when jumping over it', () => {
    const bench = LAB_COLLIDERS.find((c) => c.id === 'hima-front-bench');
    expect(bench).toBeDefined();
    expect(bench?.topY).toBe(0.5);

    const benchCenterX = (bench!.minX + bench!.maxX) / 2;
    // Front half of the bench (clears the HIMA wall behind it at maxZ = 11.2)
    const benchStandZ = 11.5;
    const approachZ = bench!.maxZ + PLAYER_RADIUS + 0.15;

    // Grounded (playerFeetY = 0) -> blocked from walking through bench
    const groundedMove = resolvePlayerMovement(
      benchCenterX,
      approachZ,
      benchCenterX,
      benchStandZ,
      PLAYER_RADIUS,
      LAB_COLLIDERS,
      false,
      [false, false, false, false],
      0,
      undefined,
      0
    );
    expect(groundedMove.z).toBeCloseTo(approachZ, 3);

    // Jumping over (playerFeetY = 0.55 >= topY - 0.30) -> clears horizontally onto bench
    const jumpMove = resolvePlayerMovement(
      benchCenterX,
      approachZ,
      benchCenterX,
      benchStandZ,
      PLAYER_RADIUS,
      LAB_COLLIDERS,
      false,
      [false, false, false, false],
      0,
      undefined,
      0.55
    );
    expect(jumpMove.z).toBeCloseTo(benchStandZ, 3);

    // Standing surface query on bench returns topY = 0.5
    const surfaceY = getClimbableSurfaceY(
      benchCenterX,
      benchStandZ,
      PLAYER_RADIUS,
      0.55,
      false,
      [false, false, false, false],
      0
    );
    expect(surfaceY).toBeCloseTo(0.5, 4);
  });
});
