export type GameFeelTier = 'small' | 'medium' | 'large';

export interface GameFeelFrameOutput {
  offsetX: number;
  offsetY: number;
  offsetZ: number;
  rollRad: number;
  fovKickDeg: number;
  timeScale: number;
  trauma: number;
}

const MAX_OFFSET_X = 0.14;
const MAX_OFFSET_Y = 0.11;
const MAX_OFFSET_Z = 0.12;
const MAX_ROLL_RAD = 0.032;
const MAX_HIT_STOP_SEC = 0.11;

/**
 * Engine-neutral Game Feel controller implementing Squirrel Eiserloh's decaying trauma²
 * camera shake (smooth summed-sines, never per-frame random buzz), overlapping-safe
 * real-time micro hit-stop, and exponential-decay impact FOV punch.
 */
export class GameFeelController {
  private trauma = 0;
  private noiseTime = 0;
  private decayRate = 1.65;
  private strength = 1.0;

  private hitStopRemainingSec = 0;
  private hitStopScale = 1.0;
  private hitStopCooldownSec = 0;

  private fovKickDeg = 0;

  private readonly out: GameFeelFrameOutput = {
    offsetX: 0,
    offsetY: 0,
    offsetZ: 0,
    rollRad: 0,
    fovKickDeg: 0,
    timeScale: 1,
    trauma: 0,
  };

  setStrength(strength: number): void {
    this.strength = Math.min(1, Math.max(0, Number.isFinite(strength) ? strength : 1));
  }

  getStrength(): number {
    return this.strength;
  }

  getTrauma(): number {
    return this.trauma;
  }

  getTimeScale(): number {
    return this.hitStopRemainingSec > 0 ? this.hitStopScale : 1.0;
  }

  /**
   * Hits add trauma (never overwrite/reset a stronger existing hit).
   */
  addTrauma(amount: number): void {
    if (!Number.isFinite(amount) || amount <= 0) return;
    this.trauma = Math.min(1, this.trauma + amount);
  }

  /**
   * Triggers a brief real-time simulation slow-down.
   * Skips nested re-triggers while already frozen so multi-frame contacts never lock gameplay;
   * extending an active hit-stop only happens if a significantly stronger freeze arrives.
   */
  triggerHitStop(durationSec: number, slowScale = 0.15): void {
    if (!Number.isFinite(durationSec) || durationSec <= 0) return;
    const clampedDur = Math.min(MAX_HIT_STOP_SEC, durationSec);
    const clampedScale = Math.min(0.8, Math.max(0.05, slowScale));

    if (this.hitStopRemainingSec > 0) {
      // Overlapping hit: extend to the longer remaining window without locking
      this.hitStopRemainingSec = Math.max(this.hitStopRemainingSec, clampedDur);
      this.hitStopScale = Math.min(this.hitStopScale, clampedScale);
      return;
    }
    if (this.hitStopCooldownSec > 0) return;

    this.hitStopRemainingSec = clampedDur;
    this.hitStopScale = clampedScale;
    this.hitStopCooldownSec = clampedDur + 0.14;
  }

  addFovKick(deg: number): void {
    if (!Number.isFinite(deg) || deg <= 0) return;
    this.fovKickDeg = Math.min(7.5, Math.max(this.fovKickDeg, deg));
  }

  /**
   * Unified tiered feedback trigger so all impacts across walking, melee, bike, and car
   * stay proportional and readable.
   */
  trigger(tier: GameFeelTier, scale = 1.0): void {
    const s = Math.min(1.5, Math.max(0.25, Number.isFinite(scale) ? scale : 1));
    if (tier === 'small') {
      this.addTrauma(0.16 * s);
      return;
    }
    if (tier === 'medium') {
      this.addTrauma(0.42 * s);
      this.triggerHitStop(0.045, 0.2);
      this.addFovKick(2.2 * s);
      return;
    }
    // 'large'
    this.addTrauma(0.82 * s);
    this.triggerHitStop(0.085, 0.12);
    this.addFovKick(4.8 * s);
  }

  reset(): void {
    this.trauma = 0;
    this.hitStopRemainingSec = 0;
    this.hitStopScale = 1.0;
    this.hitStopCooldownSec = 0;
    this.fovKickDeg = 0;
    this.out.offsetX = 0;
    this.out.offsetY = 0;
    this.out.offsetZ = 0;
    this.out.rollRad = 0;
    this.out.fovKickDeg = 0;
    this.out.timeScale = 1;
    this.out.trauma = 0;
  }

  /**
   * Advances trauma, summed-sines noise, hit-stop timer, and FOV kick in REAL UNSCALED time.
   * Zero per-frame allocations (mutates and returns internal output struct).
   */
  update(realDtSec: number): Readonly<GameFeelFrameOutput> {
    const dt = Math.min(0.1, Math.max(0, Number.isFinite(realDtSec) ? realDtSec : 0));

    // Real-time hit-stop countdown (never stalls even when timeScale is very small)
    if (this.hitStopCooldownSec > 0) {
      this.hitStopCooldownSec = Math.max(0, this.hitStopCooldownSec - dt);
    }
    if (this.hitStopRemainingSec > 0) {
      this.hitStopRemainingSec = Math.max(0, this.hitStopRemainingSec - dt);
      if (this.hitStopRemainingSec === 0) {
        this.hitStopScale = 1.0;
      }
    }

    // Exponential FOV kick recovery
    if (this.fovKickDeg > 0) {
      this.fovKickDeg *= Math.exp(-10.0 * dt);
      if (this.fovKickDeg < 0.01) this.fovKickDeg = 0;
    }

    // Trauma² decay in real time -> never freezes off-center during hit-stop
    if (this.trauma > 0) {
      this.trauma = Math.max(0, this.trauma - this.decayRate * dt);
    }

    if (this.trauma <= 0 || this.strength <= 0) {
      this.out.offsetX = 0;
      this.out.offsetY = 0;
      this.out.offsetZ = 0;
      this.out.rollRad = 0;
    } else {
      this.noiseTime += dt * 32.0;
      const t = this.noiseTime;
      const shake = this.trauma * this.trauma * this.strength;
      // Summed sines at unrelated rates: organic physical jolt, zero static buzz
      this.out.offsetX = MAX_OFFSET_X * shake * (0.65 * Math.sin(t * 1.7) + 0.35 * Math.sin(t * 3.1));
      this.out.offsetY = MAX_OFFSET_Y * shake * (0.65 * Math.sin(t * 2.3) + 0.35 * Math.cos(t * 3.7));
      this.out.offsetZ = MAX_OFFSET_Z * shake * Math.sin(t * 1.3);
      this.out.rollRad = MAX_ROLL_RAD * shake * Math.sin(t * 1.1);
    }

    this.out.fovKickDeg = this.fovKickDeg;
    this.out.timeScale = this.hitStopRemainingSec > 0 ? this.hitStopScale : 1.0;
    this.out.trauma = this.trauma;
    return this.out;
  }
}
