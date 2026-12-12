import * as THREE from 'three';

export const JUMP_PREP_SEC = 0.045;
export const JUMP_BUFFER_SEC = 0.14;
export const COYOTE_TIME_SEC = 0.11;
export const JUMP_LANDING_SEC = 0.22;

export const STAND_JUMP_VEL = 5.65;
export const SPRINT_JUMP_BONUS = 0.65;

export const GRAVITY_RISE = 16.0;
export const GRAVITY_RISE_SHORT_HOP = 27.0;
export const GRAVITY_APEX = 12.2;
export const GRAVITY_FALL = 23.0;

/** Stepping off a height drop larger than 36cm enters real gravity fall instead of teleporting/lerping down. */
export const LEDGE_FALL_THRESHOLD = 0.36;

export interface PlayerJumpState {
  isAirborne: boolean;
  verticalVelocity: number;
  jumpOffsetY: number;
  jumpPrepRemainingSec: number;
  jumpBufferRemainingSec: number;
  coyoteTimeRemainingSec: number;
  jumpLandingTimer: number;
  jumpLandingStrength: number;
  jumpAirSpeedNorm: number;
  jumpHeld: boolean;
}

export interface PlayerJumpStepResult {
  justTookOff: boolean;
  justLanded: boolean;
  ragdollBounced: boolean;
  fallSpeed: number;
  impactNorm: number;
  fallDamage: number;
}

export function createInitialPlayerJumpState(): PlayerJumpState {
  return {
    isAirborne: false,
    verticalVelocity: 0,
    jumpOffsetY: 0,
    jumpPrepRemainingSec: 0,
    jumpBufferRemainingSec: 0,
    coyoteTimeRemainingSec: COYOTE_TIME_SEC,
    jumpLandingTimer: 0,
    jumpLandingStrength: 0,
    jumpAirSpeedNorm: 0,
    jumpHeld: false,
  };
}

export function resetPlayerJumpState(state: PlayerJumpState): void {
  state.isAirborne = false;
  state.verticalVelocity = 0;
  state.jumpOffsetY = 0;
  state.jumpPrepRemainingSec = 0;
  state.jumpBufferRemainingSec = 0;
  state.coyoteTimeRemainingSec = COYOTE_TIME_SEC;
  state.jumpLandingTimer = 0;
  state.jumpLandingStrength = 0;
  state.jumpAirSpeedNorm = 0;
  state.jumpHeld = false;
}

/**
 * Handles a Jump press (`Space` or mobile Jump button):
 * - Grounded -> starts snappy 45ms athletic crouch anticipation
 * - Stepping off a ledge within 110ms coyote window -> immediate coyote launch
 * - Airborne -> buffers jump for 140ms so pressing right before touchdown hops cleanly
 */
export function requestPlayerJump(
  state: PlayerJumpState,
  isRagdoll: boolean,
  groundHorizSpeed = 0
): boolean {
  if (isRagdoll) return false;
  state.jumpHeld = true;

  if (!state.isAirborne && state.jumpPrepRemainingSec <= 0) {
    state.jumpPrepRemainingSec = JUMP_PREP_SEC;
    state.jumpLandingTimer = 0;
    state.jumpLandingStrength = 0;
    return true;
  }

  if (state.isAirborne && state.coyoteTimeRemainingSec > 0 && state.verticalVelocity <= 0.1) {
    const runFactor = THREE.MathUtils.clamp(groundHorizSpeed / 5.0, 0, 1);
    state.coyoteTimeRemainingSec = 0;
    state.jumpPrepRemainingSec = 0;
    state.jumpLandingTimer = 0;
    state.jumpLandingStrength = 0;
    state.jumpAirSpeedNorm = Math.max(state.jumpAirSpeedNorm, runFactor);
    state.verticalVelocity = STAND_JUMP_VEL + state.jumpAirSpeedNorm * SPRINT_JUMP_BONUS;
    return true;
  }

  if (state.isAirborne) {
    state.jumpBufferRemainingSec = JUMP_BUFFER_SEC;
    return true;
  }

  return false;
}

export function releasePlayerJump(state: PlayerJumpState): void {
  state.jumpHeld = false;
}

/**
 * Preserves true world foot elevation whenever the walkable surface beneath the player changes
 * (curbs, stairs, benches, parked/moving car roofs, balconies):
 * - When already airborne: rebases `jumpOffsetY` so jumping ONTO a higher surface never double-pops
 *   and jumping OFF a ledge follows a true parabola.
 * - When grounded and stepping off a drop > LEDGE_FALL_THRESHOLD: enters real gravity fall with coyote time.
 */
export function reconcilePlayerGroundSurface(
  state: PlayerJumpState,
  prevSurfaceY: number,
  nextSurfaceY: number,
  groundVelX: number,
  groundVelZ: number,
  isRagdoll: boolean,
  ledgeFallThreshold = LEDGE_FALL_THRESHOLD
): {
  enteredLedgeFall: boolean;
  snappedSurfaceY: number;
  airVelX?: number;
  airVelZ?: number;
} {
  if (state.isAirborne) {
    const worldFeetY = prevSurfaceY + state.jumpOffsetY;
    state.jumpOffsetY = worldFeetY - nextSurfaceY;
    return { enteredLedgeFall: false, snappedSurfaceY: nextSurfaceY };
  }

  if (!isRagdoll && prevSurfaceY - nextSurfaceY > ledgeFallThreshold) {
    state.isAirborne = true;
    state.jumpOffsetY = prevSurfaceY - nextSurfaceY;
    state.verticalVelocity = 0;
    state.coyoteTimeRemainingSec = COYOTE_TIME_SEC;
    state.jumpAirSpeedNorm = THREE.MathUtils.clamp(Math.hypot(groundVelX, groundVelZ) / 5.0, 0, 1);
    return {
      enteredLedgeFall: true,
      snappedSurfaceY: nextSurfaceY,
      airVelX: groundVelX,
      airVelZ: groundVelZ,
    };
  }

  state.coyoteTimeRemainingSec = COYOTE_TIME_SEC;
  return { enteredLedgeFall: false, snappedSurfaceY: nextSurfaceY };
}

/**
 * Steps crouch anticipation, athletic takeoff, asymmetric variable-height gravity,
 * ragdoll primary bounce, landing cushion, jump buffer, and high-drop fall damage.
 */
export function stepPlayerJumpPhysics(
  state: PlayerJumpState,
  dtSec: number,
  groundHorizSpeed: number,
  isRagdoll: boolean,
  ragdollBounceCount = 0
): PlayerJumpStepResult {
  const dt = Math.min(0.05, Math.max(0, dtSec));
  const result: PlayerJumpStepResult = {
    justTookOff: false,
    justLanded: false,
    ragdollBounced: false,
    fallSpeed: 0,
    impactNorm: 0,
    fallDamage: 0,
  };

  if (state.jumpBufferRemainingSec > 0) {
    state.jumpBufferRemainingSec = Math.max(0, state.jumpBufferRemainingSec - dt);
  }
  if (state.isAirborne && state.coyoteTimeRemainingSec > 0) {
    state.coyoteTimeRemainingSec = Math.max(0, state.coyoteTimeRemainingSec - dt);
  }
  if (state.jumpLandingTimer > 0) {
    state.jumpLandingTimer = Math.max(0, state.jumpLandingTimer - dt);
    if (state.jumpLandingTimer === 0) {
      state.jumpLandingStrength = 0;
    }
  }

  if (!state.isAirborne && state.jumpPrepRemainingSec > 0) {
    state.jumpPrepRemainingSec = Math.max(0, state.jumpPrepRemainingSec - dt);
    if (state.jumpPrepRemainingSec === 0) {
      const runFactor = THREE.MathUtils.clamp(groundHorizSpeed / 5.0, 0, 1);
      state.verticalVelocity = STAND_JUMP_VEL + runFactor * SPRINT_JUMP_BONUS;
      state.jumpAirSpeedNorm = runFactor;
      state.isAirborne = true;
      state.coyoteTimeRemainingSec = 0;
      result.justTookOff = true;
    }
  } else if (state.isAirborne) {
    const gravity =
      !isRagdoll && !state.jumpHeld && state.verticalVelocity > 1.8
        ? GRAVITY_RISE_SHORT_HOP
        : Math.abs(state.verticalVelocity) <= 0.9
          ? GRAVITY_APEX
          : state.verticalVelocity > 0
            ? GRAVITY_RISE
            : GRAVITY_FALL;

    state.verticalVelocity -= gravity * dt;
    state.jumpOffsetY += state.verticalVelocity * dt;

    if (state.jumpOffsetY <= 0) {
      const fallSpeed = Math.abs(state.verticalVelocity);
      result.fallSpeed = fallSpeed;
      if (isRagdoll && ragdollBounceCount === 0 && state.verticalVelocity < -2.1) {
        state.jumpOffsetY = 0.01;
        state.verticalVelocity = THREE.MathUtils.clamp(fallSpeed * 0.28, 0.82, 1.75);
        result.ragdollBounced = true;
      } else {
        const impactNorm = THREE.MathUtils.clamp(fallSpeed / 6.8, 0.3, 1.0);
        const fallDamage =
          !isRagdoll && fallSpeed >= 8.5
            ? Math.round(THREE.MathUtils.clamp((fallSpeed - 8.5) * 6.5, 5, 45))
            : 0;
        state.jumpOffsetY = 0;
        state.verticalVelocity = 0;
        state.isAirborne = false;
        state.jumpAirSpeedNorm = 0;
        state.coyoteTimeRemainingSec = COYOTE_TIME_SEC;
        state.jumpLandingStrength = isRagdoll ? 0 : impactNorm;
        state.jumpLandingTimer = isRagdoll ? 0 : JUMP_LANDING_SEC;
        result.justLanded = true;
        result.impactNorm = impactNorm;
        result.fallDamage = fallDamage;

        if (!isRagdoll && state.jumpBufferRemainingSec > 0) {
          state.jumpBufferRemainingSec = 0;
          state.jumpPrepRemainingSec = JUMP_PREP_SEC;
        }
      }
    }
  }

  return result;
}
