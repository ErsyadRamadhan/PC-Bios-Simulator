export interface TrafficAudioUpdateParams {
  nearestCar: { dist: number; speedNorm: number } | null;
  nearestMotor: { dist: number; speedNorm: number } | null;
  volume: number;
  muted: boolean;
}

/**
 * Spatial Web Audio synthesizer for Jl. Dipati Ukur street life:
 * - Continuous car/angkot diesel-petrol rumble + road hum scaled by proximity & speed
 * - Continuous motorcycle putt-putt exhaust hum scaled by proximity & speed
 * - Dual-tone Indonesian car/angkot horns ("TIN-TIN!" / "TIIIIN!") & crisp motorcycle horns
 * - Punchy GTA-style vehicle impact thud
 */
export class TrafficAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private carGain: GainNode | null = null;
  private carOscA: OscillatorNode | null = null;
  private carOscB: OscillatorNode | null = null;
  private motorGain: GainNode | null = null;
  private motorOsc: OscillatorNode | null = null;
  private motorLfoGain: GainNode | null = null;
  private disposed = false;

  private ensureContext(): boolean {
    if (this.disposed || typeof window === 'undefined') return false;
    if (typeof navigator !== 'undefined' && /jsdom/i.test(navigator.userAgent || '')) {
      return false;
    }

    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return false;
      try {
        const ctx = new AudioCtx();
        const masterGain = ctx.createGain();
        masterGain.gain.value = 0;
        masterGain.connect(ctx.destination);

        // Car / Angkot engine low-pass rumble (dual detuned oscillators)
        const carFilter = ctx.createBiquadFilter();
        carFilter.type = 'lowpass';
        carFilter.frequency.value = 185;
        carFilter.Q.value = 1.6;
        const carGain = ctx.createGain();
        carGain.gain.value = 0;

        const carOscA = ctx.createOscillator();
        carOscA.type = 'sawtooth';
        carOscA.frequency.value = 52;
        const carOscB = ctx.createOscillator();
        carOscB.type = 'triangle';
        carOscB.frequency.value = 78;

        carOscA.connect(carFilter);
        carOscB.connect(carFilter);
        carFilter.connect(carGain);
        carGain.connect(masterGain);
        carOscA.start();
        carOscB.start();

        // Motorcycle scooter/bebek rhythmic exhaust drone
        const motorFilter = ctx.createBiquadFilter();
        motorFilter.type = 'bandpass';
        motorFilter.frequency.value = 260;
        motorFilter.Q.value = 1.4;
        const motorGain = ctx.createGain();
        motorGain.gain.value = 0;

        const motorOsc = ctx.createOscillator();
        motorOsc.type = 'sawtooth';
        motorOsc.frequency.value = 86;

        const motorLfo = ctx.createOscillator();
        motorLfo.type = 'sine';
        motorLfo.frequency.value = 16;
        const motorLfoGain = ctx.createGain();
        motorLfoGain.gain.value = 12;
        motorLfo.connect(motorLfoGain);
        motorLfoGain.connect(motorOsc.frequency);

        motorOsc.connect(motorFilter);
        motorFilter.connect(motorGain);
        motorGain.connect(masterGain);
        motorOsc.start();
        motorLfo.start();

        this.ctx = ctx;
        this.masterGain = masterGain;
        this.carGain = carGain;
        this.carOscA = carOscA;
        this.carOscB = carOscB;
        this.motorGain = motorGain;
        this.motorOsc = motorOsc;
        this.motorLfoGain = motorLfoGain;
      } catch {
        return false;
      }
    }

    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return true;
  }

  private proximityAttenuation(dist: number, maxDist = 34): number {
    if (dist >= maxDist) return 0;
    const t = 1 - Math.max(0, dist) / maxDist;
    return t * t;
  }

  public update(params: TrafficAudioUpdateParams): void {
    const carAtten = params.nearestCar ? this.proximityAttenuation(params.nearestCar.dist, 36) : 0;
    const motorAtten = params.nearestMotor
      ? this.proximityAttenuation(params.nearestMotor.dist, 30)
      : 0;
    const active = !params.muted && params.volume > 0.01 && (carAtten > 0.005 || motorAtten > 0.005);

    if (!active) {
      if (this.ctx && this.masterGain) {
        const now = this.ctx.currentTime;
        this.masterGain.gain.setTargetAtTime(0, now, 0.08);
      }
      return;
    }

    if (!this.ensureContext() || !this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const vol = Math.max(0, Math.min(1, params.volume));
    this.masterGain.gain.setTargetAtTime(vol, now, 0.08);

    if (this.carGain && this.carOscA && this.carOscB) {
      const sp = params.nearestCar?.speedNorm ?? 0;
      this.carGain.gain.setTargetAtTime(carAtten * (0.045 + sp * 0.055), now, 0.09);
      this.carOscA.frequency.setTargetAtTime(48 + sp * 38, now, 0.09);
      this.carOscB.frequency.setTargetAtTime(72 + sp * 56, now, 0.09);
    }

    if (this.motorGain && this.motorOsc && this.motorLfoGain) {
      const sp = params.nearestMotor?.speedNorm ?? 0;
      this.motorGain.gain.setTargetAtTime(motorAtten * (0.032 + sp * 0.042), now, 0.09);
      this.motorOsc.frequency.setTargetAtTime(80 + sp * 68, now, 0.09);
      this.motorLfoGain.gain.setTargetAtTime(8 + sp * 12, now, 0.09);
    }
  }

  public playHorn(dist: number, isMotorcycle: boolean, urgent: boolean, volume: number, muted: boolean): void {
    if (muted || volume <= 0.01) return;
    const atten = this.proximityAttenuation(dist, 44);
    if (atten <= 0.01) return;
    if (!this.ensureContext() || !this.ctx) return;

    const ctx = this.ctx;
    const now = ctx.currentTime;
    const peakGain = Math.min(0.24, (isMotorcycle ? 0.12 : 0.18) * atten * volume);

    const scheduleBlast = (startOffset: number, dur: number) => {
      const start = now + startOffset;
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(isMotorcycle ? 760 : 540, start);
      filter.Q.setValueAtTime(1.5, start);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(peakGain, start + 0.02);
      gain.gain.setValueAtTime(peakGain * 0.9, start + Math.max(0.03, dur - 0.035));
      gain.gain.exponentialRampToValueAtTime(0.0001, start + dur);

      filter.connect(gain);
      gain.connect(ctx.destination);

      const freqs = isMotorcycle ? [685, 718] : [415, 523];
      for (const f of freqs) {
        const osc = ctx.createOscillator();
        osc.type = isMotorcycle ? 'square' : 'sawtooth';
        osc.frequency.setValueAtTime(f, start);
        osc.connect(filter);
        osc.start(start);
        osc.stop(start + dur + 0.02);
      }
    };

    if (urgent) {
      scheduleBlast(0, 0.42);
    } else {
      scheduleBlast(0, 0.13);
      scheduleBlast(0.18, 0.18);
    }
  }

  public playImpactCrash(volume: number, muted: boolean): void {
    if (muted || volume <= 0.01) return;
    if (!this.ensureContext() || !this.ctx) return;

    const ctx = this.ctx;
    const now = ctx.currentTime;
    const thudOsc = ctx.createOscillator();
    const thudGain = ctx.createGain();
    thudOsc.type = 'triangle';
    thudOsc.frequency.setValueAtTime(125, now);
    thudOsc.frequency.exponentialRampToValueAtTime(34, now + 0.24);
    thudGain.gain.setValueAtTime(0.32 * volume, now);
    thudGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.26);
    thudOsc.connect(thudGain);
    thudGain.connect(ctx.destination);
    thudOsc.start(now);
    thudOsc.stop(now + 0.28);
  }

  public dispose(): void {
    this.disposed = true;
    try {
      this.carOscA?.stop();
      this.carOscB?.stop();
      this.motorOsc?.stop();
    } catch {
      // ignore already stopped
    }
    this.ctx?.close().catch(() => {});
    this.ctx = null;
    this.masterGain = null;
    this.carGain = null;
    this.carOscA = null;
    this.carOscB = null;
    this.motorGain = null;
    this.motorOsc = null;
    this.motorLfoGain = null;
  }
}
