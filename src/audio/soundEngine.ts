import { useLabStore } from '../store/useLabStore';

class SoundEngine {
  private ctx: AudioContext | null = null;
  private lastKeyAt = 0;
  private fanOsc: OscillatorNode | null = null;
  private fanGain: GainNode | null = null;

  private getVolume(): number {
    const { audioMuted, audioVolume } = useLabStore.getState();
    if (audioMuted || audioVolume <= 0) return 0;
    return Math.min(1, Math.max(0, audioVolume));
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    const vol = this.getVolume();
    if (vol <= 0) return null;

    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      try {
        this.ctx = new AudioCtx();
      } catch {
        return null;
      }
    }

    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }

    return this.ctx;
  }

  playPowerClick(turningOn: boolean): void {
    const ctx = this.ensureContext();
    const vol = this.getVolume();
    if (!ctx || vol <= 0) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(turningOn ? 240 : 180, now);
    osc.frequency.exponentialRampToValueAtTime(turningOn ? 90 : 65, now + 0.05);

    gain.gain.setValueAtTime(0.18 * vol, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.055);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.06);

    if (turningOn) {
      // Subtle brief fan spin-up whoosh
      const spinOsc = ctx.createOscillator();
      const spinGain = ctx.createGain();
      spinOsc.type = 'sine';
      spinOsc.frequency.setValueAtTime(95, now + 0.04);
      spinOsc.frequency.exponentialRampToValueAtTime(165, now + 0.35);

      spinGain.gain.setValueAtTime(0.001, now + 0.04);
      spinGain.gain.linearRampToValueAtTime(0.045 * vol, now + 0.16);
      spinGain.gain.exponentialRampToValueAtTime(0.001, now + 0.42);

      spinOsc.connect(spinGain);
      spinGain.connect(ctx.destination);
      spinOsc.start(now + 0.04);
      spinOsc.stop(now + 0.44);
    }
  }

  playPostBeep(): void {
    const ctx = this.ensureContext();
    const vol = this.getVolume();
    if (!ctx || vol <= 0) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'square';
    osc.frequency.setValueAtTime(950, now);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.065 * vol, now + 0.008);
    gain.gain.setValueAtTime(0.065 * vol, now + 0.082);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.095);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.1);
  }

  playKeyPress(): void {
    const perfNow = typeof performance !== 'undefined' ? performance.now() : Date.now();
    if (perfNow - this.lastKeyAt < 35) return;
    this.lastKeyAt = perfNow;

    const ctx = this.ensureContext();
    const vol = this.getVolume();
    if (!ctx || vol <= 0) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(420, now);
    osc.frequency.exponentialRampToValueAtTime(140, now + 0.015);

    gain.gain.setValueAtTime(0.055 * vol, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.016);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.018);
  }

  playMouseClick(): void {
    const ctx = this.ensureContext();
    const vol = this.getVolume();
    if (!ctx || vol <= 0) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(760, now);
    osc.frequency.exponentialRampToValueAtTime(220, now + 0.011);

    gain.gain.setValueAtTime(0.045 * vol, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.012);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.014);
  }

  playUsbAction(inserted: boolean): void {
    const ctx = this.ensureContext();
    const vol = this.getVolume();
    if (!ctx || vol <= 0) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(inserted ? 380 : 520, now);
    osc.frequency.linearRampToValueAtTime(inserted ? 620 : 320, now + 0.075);

    gain.gain.setValueAtTime(0.08 * vol, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.085);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.09);
  }

  playRestartRelay(): void {
    const ctx = this.ensureContext();
    const vol = this.getVolume();
    if (!ctx || vol <= 0) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(280, now);
    osc.frequency.exponentialRampToValueAtTime(110, now + 0.035);

    gain.gain.setValueAtTime(0.1 * vol, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.04);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.045);
  }

  updateAmbientFan(active: boolean): void {
    const vol = this.getVolume();
    if (!active || vol <= 0) {
      if (this.fanGain && this.ctx) {
        try {
          this.fanGain.gain.setTargetAtTime(0.0001, this.ctx.currentTime, 0.08);
        } catch {
          // ignore
        }
      }
      return;
    }

    const ctx = this.ensureContext();
    if (!ctx) return;

    if (!this.fanOsc || !this.fanGain) {
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();

      osc.type = 'sawtooth';
      osc.frequency.value = 160;

      filter.type = 'lowpass';
      filter.frequency.value = 260;

      gain.gain.value = 0.0001;

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      osc.start();

      this.fanOsc = osc;
      this.fanGain = gain;
    }

    try {
      this.fanGain.gain.setTargetAtTime(0.012 * vol, ctx.currentTime, 0.15);
    } catch {
      // ignore
    }
  }

  dispose(): void {
    if (this.fanOsc) {
      try {
        this.fanOsc.stop();
        this.fanOsc.disconnect();
      } catch {
        // ignore
      }
      this.fanOsc = null;
    }
    if (this.fanGain) {
      try {
        this.fanGain.disconnect();
      } catch {
        // ignore
      }
      this.fanGain = null;
    }
    if (this.ctx) {
      this.ctx.close().catch(() => {});
      this.ctx = null;
    }
  }
}

export const soundEngine = new SoundEngine();
