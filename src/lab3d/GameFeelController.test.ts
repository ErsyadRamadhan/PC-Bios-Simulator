import { describe, expect, it } from 'vitest';
import { GameFeelController } from './GameFeelController';

describe('GameFeelController (awesome-gamedev game-feel checks)', () => {
  it('adds trauma cumulatively, scales shake quadratically (trauma^2), and snaps cleanly to 0 at rest', () => {
    const feel = new GameFeelController();
    feel.addTrauma(0.25);
    feel.addTrauma(0.25);
    expect(feel.getTrauma()).toBeCloseTo(0.5, 5);

    // Light hit vs heavy hit quadratic nonlinearity
    const light = new GameFeelController();
    light.addTrauma(0.2);
    const heavy = new GameFeelController();
    heavy.addTrauma(0.8);
    const outLight = light.update(0.016);
    const outHeavy = heavy.update(0.016);
    const magLight = Math.hypot(outLight.offsetX, outLight.offsetY, outLight.offsetZ);
    const magHeavy = Math.hypot(outHeavy.offsetX, outHeavy.offsetY, outHeavy.offsetZ);
    expect(magHeavy).toBeGreaterThan(magLight * 6);

    // Full decay reaches exact 0 within 1 / decayRate (~0.61s)
    let out = feel.update(0.016);
    for (let i = 0; i < 60; i += 1) {
      out = feel.update(0.016);
    }
    expect(out.trauma).toBe(0);
    expect(out.offsetX).toBe(0);
    expect(out.offsetY).toBe(0);
    expect(out.offsetZ).toBe(0);
    expect(out.rollRad).toBe(0);
    expect(out.fovKickDeg).toBe(0);
  });

  it('survives overlapping hit-stops 30ms apart and always restores timeScale to exact 1.0', () => {
    const feel = new GameFeelController();
    feel.trigger('medium'); // 45ms stop at 0.2x
    expect(feel.getTimeScale()).toBeLessThan(1.0);

    // 30ms later, a larger hit arrives while still frozen
    const mid = feel.update(0.03);
    expect(mid.timeScale).toBeLessThan(1.0);
    feel.trigger('large'); // extends to 85ms at 0.12x

    // 25ms later (past the first 45ms stop): must STILL be slowed by the second hit
    const duringSecond = feel.update(0.025);
    expect(duringSecond.timeScale).toBeCloseTo(0.12, 4);

    // 70ms later (past the second 85ms stop): must be restored to exact 1.0
    const after = feel.update(0.07);
    expect(after.timeScale).toBe(1.0);
  });

  it('respects strength=0 accessibility mute and clean reset()', () => {
    const feel = new GameFeelController();
    feel.setStrength(0);
    feel.trigger('large');
    const muted = feel.update(0.016);
    expect(muted.offsetX).toBe(0);
    expect(muted.offsetY).toBe(0);
    expect(muted.offsetZ).toBe(0);
    expect(muted.rollRad).toBe(0);

    feel.reset();
    expect(feel.getTrauma()).toBe(0);
    expect(feel.getTimeScale()).toBe(1.0);
  });
});
