import { useLabStore } from '../store/useLabStore';

class SoundEngine {
  private ctx: AudioContext | null = null;
  private lastKeyAt = 0;
  private fanOsc: OscillatorNode | null = null;
  private fanGain: GainNode | null = null;
  private acNoiseSource: AudioBufferSourceNode | null = null;
  private acNoiseGain: GainNode | null = null;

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

  playLightSwitchClick(turningOn: boolean): void {
    const ctx = this.ensureContext();
    const vol = this.getVolume();
    if (!ctx || vol <= 0) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(turningOn ? 1050 : 840, now);
    osc.frequency.exponentialRampToValueAtTime(turningOn ? 310 : 230, now + 0.025);

    gain.gain.setValueAtTime(0.15 * vol, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.028);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.032);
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

  playAcBeep(): void {
    const ctx = this.ensureContext();
    const vol = this.getVolume();
    if (!ctx || vol <= 0) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(2100, now);

    gain.gain.setValueAtTime(0.08 * vol, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.065);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.07);
  }

  updateAmbientAc(active: boolean): void {
    const vol = this.getVolume();
    if (!active || vol <= 0) {
      if (this.acNoiseGain && this.ctx) {
        try {
          this.acNoiseGain.gain.setTargetAtTime(0.0001, this.ctx.currentTime, 0.12);
        } catch {
          // ignore
        }
      }
      return;
    }

    const ctx = this.ensureContext();
    if (!ctx) return;

    if (!this.acNoiseSource || !this.acNoiseGain) {
      try {
        const bufferSize = ctx.sampleRate * 2;
        const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
        const output = noiseBuffer.getChannelData(0);
        for (let i = 0; i < bufferSize; i += 1) {
          output[i] = Math.random() * 2 - 1;
        }
        const source = ctx.createBufferSource();
        source.buffer = noiseBuffer;
        source.loop = true;

        const filter = ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.value = 380;

        const gain = ctx.createGain();
        gain.gain.value = 0.0001;

        source.connect(filter);
        filter.connect(gain);
        gain.connect(ctx.destination);
        source.start();

        this.acNoiseSource = source;
        this.acNoiseGain = gain;
      } catch {
        return;
      }
    }

    try {
      this.acNoiseGain.gain.setTargetAtTime(0.015 * vol, ctx.currentTime, 0.18);
    } catch {
      // ignore
    }
  }

  playDoorAction(opening: boolean): void {
    const ctx = this.ensureContext();
    const vol = this.getVolume();
    if (!ctx || vol <= 0) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(opening ? 190 : 250, now);
    osc.frequency.exponentialRampToValueAtTime(opening ? 95 : 70, now + 0.13);

    gain.gain.setValueAtTime(0.11 * vol, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.15);
  }

  playDoorLocked(): void {
    const ctx = this.ensureContext();
    const vol = this.getVolume();
    if (!ctx || vol <= 0) return;

    const now = ctx.currentTime;
    [320, 250].forEach((freq, idx) => {
      const start = now + idx * 0.055;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.08 * vol, start);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.04);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.045);
    });
  }

  playCabinetDoor(opening: boolean): void {
    const ctx = this.ensureContext();
    const vol = this.getVolume();
    if (!ctx || vol <= 0) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(opening ? 160 : 120, now);
    osc.frequency.exponentialRampToValueAtTime(65, now + 0.085);

    gain.gain.setValueAtTime(0.11 * vol, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.095);
  }

  playMcbBreaker(turningOn: boolean): void {
    const ctx = this.ensureContext();
    const vol = this.getVolume();
    if (!ctx || vol <= 0) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'square';
    osc.frequency.setValueAtTime(turningOn ? 180 : 280, now);
    osc.frequency.exponentialRampToValueAtTime(turningOn ? 85 : 48, now + 0.11);

    gain.gain.setValueAtTime(0.2 * vol, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.13);
  }

  playRouterSwitch(turningOn: boolean): void {
    const ctx = this.ensureContext();
    const vol = this.getVolume();
    if (!ctx || vol <= 0) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(turningOn ? 620 : 480, now);
    osc.frequency.linearRampToValueAtTime(turningOn ? 1180 : 210, now + 0.06);

    gain.gain.setValueAtTime(0.09 * vol, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.065);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.07);
  }

  playAnnouncementChime(): void {
    const ctx = this.ensureContext();
    const vol = this.getVolume();
    if (!ctx || vol <= 0) return;

    const now = ctx.currentTime;
    [659.25, 830.61].forEach((freq, idx) => {
      const start = now + idx * 0.11;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.09 * vol, start);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.22);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.24);
    });
  }

  playChatSend(): void {
    const ctx = this.ensureContext();
    const vol = this.getVolume();
    if (!ctx || vol <= 0) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(520, now);
    osc.frequency.exponentialRampToValueAtTime(740, now + 0.055);
    gain.gain.setValueAtTime(0.05 * vol, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.065);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.07);
  }

  playChatReceive(): void {
    const ctx = this.ensureContext();
    const vol = this.getVolume();
    if (!ctx || vol <= 0) return;

    const now = ctx.currentTime;
    [587.33, 880].forEach((freq, idx) => {
      const start = now + idx * 0.075;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.055 * vol, start);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.14);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.15);
    });
  }

  playPortalWarp(): void {
    const ctx = this.ensureContext();
    const vol = this.getVolume();
    if (!ctx || vol <= 0) return;

    const now = ctx.currentTime;

    // 1. Sub-bass gravitational pulse
    const subOsc = ctx.createOscillator();
    const subGain = ctx.createGain();
    subOsc.type = 'sine';
    subOsc.frequency.setValueAtTime(84, now);
    subOsc.frequency.exponentialRampToValueAtTime(36, now + 0.36);
    subGain.gain.setValueAtTime(0.001, now);
    subGain.gain.linearRampToValueAtTime(0.18 * vol, now + 0.045);
    subGain.gain.exponentialRampToValueAtTime(0.001, now + 0.42);
    subOsc.connect(subGain);
    subGain.connect(ctx.destination);
    subOsc.start(now);
    subOsc.stop(now + 0.44);

    // 2. Bandpass-filtered dimensional air/plasma rush whoosh
    const noiseLen = Math.max(1, Math.floor(ctx.sampleRate * 0.46));
    const noiseBuf = ctx.createBuffer(1, noiseLen, ctx.sampleRate);
    const data = noiseBuf.getChannelData(0);
    for (let i = 0; i < noiseLen; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    const noiseSrc = ctx.createBufferSource();
    noiseSrc.buffer = noiseBuf;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.Q.setValueAtTime(3.2, now);
    filter.frequency.setValueAtTime(280, now);
    filter.frequency.exponentialRampToValueAtTime(2400, now + 0.16);
    filter.frequency.exponentialRampToValueAtTime(480, now + 0.44);
    const noiseGain = ctx.createGain();
    noiseGain.gain.setValueAtTime(0.001, now);
    noiseGain.gain.linearRampToValueAtTime(0.14 * vol, now + 0.08);
    noiseGain.gain.exponentialRampToValueAtTime(0.001, now + 0.45);
    noiseSrc.connect(filter);
    filter.connect(noiseGain);
    noiseGain.connect(ctx.destination);
    noiseSrc.start(now);
    noiseSrc.stop(now + 0.46);

    // 3. Dual detuned resonant harmonic shimmer sweep
    const osc = ctx.createOscillator();
    const oscHarm = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    oscHarm.type = 'triangle';
    osc.frequency.setValueAtTime(220, now);
    osc.frequency.exponentialRampToValueAtTime(660, now + 0.28);
    oscHarm.frequency.setValueAtTime(332, now);
    oscHarm.frequency.exponentialRampToValueAtTime(994, now + 0.28);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.095 * vol, now + 0.06);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.38);
    osc.connect(gain);
    oscHarm.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    oscHarm.start(now);
    osc.stop(now + 0.4);
    oscHarm.stop(now + 0.4);

    // 4. Crisp crystalline emergence chime
    const chime = ctx.createOscillator();
    const chimeGain = ctx.createGain();
    chime.type = 'sine';
    chime.frequency.setValueAtTime(880, now + 0.14);
    chime.frequency.exponentialRampToValueAtTime(1174.66, now + 0.42);
    chimeGain.gain.setValueAtTime(0.0001, now + 0.14);
    chimeGain.gain.linearRampToValueAtTime(0.055 * vol, now + 0.19);
    chimeGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.5);
    chime.connect(chimeGain);
    chimeGain.connect(ctx.destination);
    chime.start(now + 0.14);
    chime.stop(now + 0.52);
  }

  /** Warmindo Betuah cashier order bell ("ting-ting!") */
  playCashierOrder(): void {
    const ctx = this.ensureContext();
    const vol = this.getVolume();
    if (!ctx || vol <= 0) return;

    const now = ctx.currentTime;
    const tones = [1046.5, 1318.5];
    tones.forEach((freq, idx) => {
      const start = now + idx * 0.085;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.linearRampToValueAtTime(0.11 * vol, start + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.28);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.3);
    });
  }

  /** Subtle slurp/sip or warmindo noodle bite cue */
  playEatSip(isDrink: boolean): void {
    const ctx = this.ensureContext();
    const vol = this.getVolume();
    if (!ctx || vol <= 0) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = isDrink ? 'sine' : 'triangle';
    if (isDrink) {
      osc.frequency.setValueAtTime(340, now);
      osc.frequency.exponentialRampToValueAtTime(620, now + 0.14);
    } else {
      osc.frequency.setValueAtTime(290, now);
      osc.frequency.exponentialRampToValueAtTime(160, now + 0.09);
    }
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.085 * vol, now + 0.018);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.18);
  }

  /** Light whoosh when tossing a bowl or glass */
  playFoodToss(): void {
    const ctx = this.ensureContext();
    const vol = this.getVolume();
    if (!ctx || vol <= 0) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(420, now);
    osc.frequency.exponentialRampToValueAtTime(140, now + 0.15);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.08 * vol, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.18);
  }

  /** Chilled beverage fridge latch open + cool bottle pop */
  playFridgeOpen(): void {
    const ctx = this.ensureContext();
    const vol = this.getVolume();
    if (!ctx || vol <= 0) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(190, now);
    osc.frequency.exponentialRampToValueAtTime(520, now + 0.09);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.09 * vol, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.15);
  }

  dispose(): void {
    if (this.acNoiseSource) {
      try {
        this.acNoiseSource.stop();
        this.acNoiseSource.disconnect();
      } catch {
        // ignore
      }
      this.acNoiseSource = null;
    }
    if (this.acNoiseGain) {
      try {
        this.acNoiseGain.disconnect();
      } catch {
        // ignore
      }
      this.acNoiseGain = null;
    }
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
