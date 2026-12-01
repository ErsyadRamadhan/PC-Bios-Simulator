// Procedural 126 BPM deep-house / club music engine with stair-gated acoustic filtering.
// Strictly silent (gain = 0, scheduler stopped) everywhere in Betuah L1, L2, Dishwash, WC,
// and the upper vestibule until the player physically steps onto the descending club stairs.

export const CLUB_BPM = 126;
const BEAT_SEC = 60 / CLUB_BPM;
const SIXTEENTH_SEC = BEAT_SEC / 4;
export const CLUB_SIXTEENTH_MS = SIXTEENTH_SEC * 1000;
export const CLUB_CYCLE_STEPS = 64;
const LOOKAHEAD_SEC = 0.14;
const SCHEDULER_INTERVAL_MS = 45;

// 4-bar F minor deep-house progression (MIDI note numbers)
const BASS_ROOTS = [41, 37, 39, 36] as const; // F2, Db2, Eb2, C2
const CHORD_VOICINGS: readonly (readonly number[])[] = [
  [53, 56, 60, 63, 67], // Fm9
  [49, 53, 56, 60, 65], // Dbmaj7
  [51, 56, 58, 63, 65], // Ebsus4
  [48, 51, 55, 58, 62], // Cm9
];
const ARP_PATTERN = [0, 2, 3, 4, 2, 3, 1, 4] as const;

function midiToFreq(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

export class BetuahClubAudioEngine {
  private ctx: AudioContext | null = null;
  private mixBus: GainNode | null = null;
  private analyser: AnalyserNode | null = null;
  private analyserBins: Uint8Array<ArrayBuffer> | null = null;
  private lowpass: BiquadFilterNode | null = null;
  private masterGain: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private customAudioEl: HTMLAudioElement | null = null;
  private customSourceNode: MediaElementAudioSourceNode | null = null;
  private customBlobUrl: string | null = null;
  private customFetchCtrl: AbortController | null = null;
  private loadedCustomSrc: string | null = null;
  private customTrackReady = false;
  private lastMusicPlaying = true;
  private lastTrackSrc: string | null = null;
  private lastTrackStartedAt = 0;
  private schedulerId: ReturnType<typeof setInterval> | null = null;
  private nextStepTime = 0;
  private currentStep = 0;
  private lastClockOffsetMs = 0;
  private disposed = false;
  private active = false;
  private lastProximity = 0;

  private ensureContext(): boolean {
    if (this.disposed) return false;
    if (this.ctx) return true;
    if (typeof window === 'undefined') return false;

    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return false;

    try {
      const ctx = new AudioCtx();
      const mixBus = ctx.createGain();
      mixBus.gain.value = 0.85;

      let analyser: AnalyserNode | null = null;
      let analyserBins: Uint8Array<ArrayBuffer> | null = null;
      if (typeof ctx.createAnalyser === 'function') {
        analyser = ctx.createAnalyser();
        analyser.fftSize = 256;
        analyser.smoothingTimeConstant = 0.72;
        analyserBins = new Uint8Array(new ArrayBuffer(analyser.frequencyBinCount));
      }

      const lowpass = ctx.createBiquadFilter();
      lowpass.type = 'lowpass';
      lowpass.frequency.value = 240;
      lowpass.Q.value = 1.25;

      const masterGain = ctx.createGain();
      masterGain.gain.value = 0;

      if (analyser) {
        mixBus.connect(analyser);
        analyser.connect(lowpass);
      } else {
        mixBus.connect(lowpass);
      }
      lowpass.connect(masterGain);
      masterGain.connect(ctx.destination);

      // Pre-allocate short white-noise buffer for hi-hats & claps
      const sampleRate = ctx.sampleRate || 44100;
      const frameCount = Math.floor(sampleRate * 0.25);
      const buffer = ctx.createBuffer(1, frameCount, sampleRate);
      const channel = buffer.getChannelData(0);
      for (let i = 0; i < frameCount; i++) {
        channel[i] = Math.random() * 2 - 1;
      }

      this.ctx = ctx;
      this.mixBus = mixBus;
      this.analyser = analyser;
      this.analyserBins = analyserBins;
      this.lowpass = lowpass;
      this.masterGain = masterGain;
      this.noiseBuffer = buffer;
      return true;
    } catch {
      return false;
    }
  }

  private ensureCustomAudioElement(): HTMLAudioElement | null {
    if (this.customAudioEl) return this.customAudioEl;
    if (!this.ctx || !this.mixBus) return null;
    if (typeof Audio === 'undefined' || typeof this.ctx.createMediaElementSource !== 'function') {
      return null;
    }
    try {
      const el = new Audio();
      el.loop = true;
      el.preload = 'auto';
      el.crossOrigin = 'anonymous';
      const source = this.ctx.createMediaElementSource(el);
      source.connect(this.mixBus);
      this.customAudioEl = el;
      this.customSourceNode = source;
      return el;
    } catch {
      return null;
    }
  }

  private revokeCustomBlobUrl(): void {
    if (this.customBlobUrl) {
      URL.revokeObjectURL(this.customBlobUrl);
      this.customBlobUrl = null;
    }
  }

  private syncCustomPlaybackTime(el: HTMLAudioElement, syncedNowMs: number): void {
    if (!this.lastTrackStartedAt || !Number.isFinite(el.duration) || el.duration <= 0.5) return;
    const elapsedSec = Math.max(0, (syncedNowMs - this.lastTrackStartedAt) / 1000);
    const desired = ((elapsedSec % el.duration) + el.duration) % el.duration;
    if (Math.abs(el.currentTime - desired) > 0.65) {
      try {
        el.currentTime = desired;
      } catch {
        // Ignore seek errors before metadata loads
      }
    }
  }

  private loadCustomTrack(src: string): void {
    this.customFetchCtrl?.abort();
    const ctrl = new AbortController();
    this.customFetchCtrl = ctrl;
    this.loadedCustomSrc = src;
    this.customTrackReady = false;

    const el = this.ensureCustomAudioElement();
    if (!el || typeof fetch !== 'function') return;

    void fetch(src, {
      headers: { 'X-Betuah-Inline-Media': '1' },
      cache: 'no-store',
      signal: ctrl.signal,
    })
      .then(async (res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.blob();
      })
      .then((blob) => {
        if (this.disposed || ctrl.signal.aborted || this.loadedCustomSrc !== src) return;
        this.revokeCustomBlobUrl();
        const blobUrl = URL.createObjectURL(blob);
        this.customBlobUrl = blobUrl;
        el.src = blobUrl;
        el.load();
        const onReady = () => {
          el.removeEventListener('loadedmetadata', onReady);
          if (this.disposed || this.loadedCustomSrc !== src) return;
          this.customTrackReady = true;
          this.syncCustomPlaybackTime(el, Date.now() + this.lastClockOffsetMs);
          if (this.active && this.lastTrackSrc === src && this.lastMusicPlaying) {
            void el.play().catch(() => {
              // Wait for next user gesture if autoplay blocked
            });
          }
        };
        el.addEventListener('loadedmetadata', onReady);
        if (this.active && this.lastTrackSrc === src && this.lastMusicPlaying) {
          void el.play().catch(() => {
            // Wait for next user gesture
          });
        }
      })
      .catch(() => {
        // Fallback silently if file was removed or aborted
      });
  }

  public getGlobalStepAt(syncedNowMs: number): { step64: number; nextStepDelaySec: number } {
    const exactStepFloat = syncedNowMs / CLUB_SIXTEENTH_MS;
    const nextGlobalStep = Math.ceil(exactStepFloat);
    const delayMs = nextGlobalStep * CLUB_SIXTEENTH_MS - syncedNowMs;
    const step64 = ((nextGlobalStep % CLUB_CYCLE_STEPS) + CLUB_CYCLE_STEPS) % CLUB_CYCLE_STEPS;
    return {
      step64,
      nextStepDelaySec: Math.max(0.012, delayMs / 1000),
    };
  }

  private alignToGlobalGrid(): void {
    if (!this.ctx) return;
    const syncedNowMs = Date.now() + this.lastClockOffsetMs;
    const { step64, nextStepDelaySec } = this.getGlobalStepAt(syncedNowMs);
    this.currentStep = step64;
    this.nextStepTime = this.ctx.currentTime + nextStepDelaySec;
  }

  private startScheduler(): void {
    if (this.schedulerId !== null || !this.ctx) return;
    this.alignToGlobalGrid();
    this.schedulerId = setInterval(() => {
      this.scheduleAhead();
    }, SCHEDULER_INTERVAL_MS);
  }

  private stopScheduler(): void {
    if (this.schedulerId !== null) {
      clearInterval(this.schedulerId);
      this.schedulerId = null;
    }
  }

  private scheduleAhead(): void {
    if (!this.ctx || !this.mixBus || !this.active) return;
    if (this.ctx.state === 'suspended') return;

    const syncedNowMs = Date.now() + this.lastClockOffsetMs;
    const expected = this.getGlobalStepAt(syncedNowMs);
    const expectedNextTime = this.ctx.currentTime + expected.nextStepDelaySec;
    const stepMismatch =
      this.currentStep !== expected.step64 &&
      ((this.currentStep + CLUB_CYCLE_STEPS - expected.step64) % CLUB_CYCLE_STEPS) > 1 &&
      ((expected.step64 + CLUB_CYCLE_STEPS - this.currentStep) % CLUB_CYCLE_STEPS) > 1;
    // Re-lock to shared wall-clock beat grid if tab throttling or clock drift exceeds 65ms
    if (
      this.nextStepTime < this.ctx.currentTime - 0.25 ||
      Math.abs(this.nextStepTime - expectedNextTime) > 0.065 ||
      stepMismatch
    ) {
      this.currentStep = expected.step64;
      this.nextStepTime = expectedNextTime;
    }

    const horizon = this.ctx.currentTime + LOOKAHEAD_SEC;
    while (this.nextStepTime < horizon) {
      this.scheduleStep(this.currentStep, this.nextStepTime);
      this.nextStepTime += SIXTEENTH_SEC;
      this.currentStep = (this.currentStep + 1) % CLUB_CYCLE_STEPS;
    }
  }

  private scheduleStep(step64: number, time: number): void {
    if (!this.ctx || !this.mixBus) return;
    const step16 = step64 % 16;
    const bar = Math.floor(step64 / 16) % 4;
    const root = BASS_ROOTS[bar];

    // 1. Punchy 4-on-the-floor kick drum
    if (step16 % 4 === 0) {
      this.triggerKick(time);
    }

    // 2. Syncopated deep-house bassline
    if (step16 === 0 || step16 === 3 || step16 === 6 || step16 === 10 || step16 === 14) {
      const note =
        step16 === 6 ? root + 7 : step16 === 14 ? root + 12 : step16 === 10 ? root + 3 : root;
      const accent = step16 === 0 || step16 === 10 ? 0.34 : 0.25;
      this.triggerBass(time, midiToFreq(note), accent, step16 === 0 ? 0.22 : 0.16);
    }

    // 3. Crisp clap on beats 2 & 4
    if (step16 === 4 || step16 === 12) {
      this.triggerClap(time);
    }

    // 4. Off-beat open hi-hat + subtle 16th closed hat groove
    if (step16 % 4 === 2) {
      this.triggerHat(time, true);
    } else if (step16 % 2 === 1) {
      this.triggerHat(time, false);
    }

    // 5. Warm atmospheric synth pad chord stab on bar downbeat and syncopated 7th step
    if (step16 === 0 || step16 === 10) {
      this.triggerChord(time, CHORD_VOICINGS[bar], step16 === 0 ? 0.85 : 0.42);
    }

    // 6. Shimmering nightlife arpeggio pluck
    if (step16 % 2 === 0) {
      const chord = CHORD_VOICINGS[bar];
      const arpIdx = ARP_PATTERN[(step16 / 2) % ARP_PATTERN.length];
      const midi = chord[arpIdx % chord.length] + 12;
      this.triggerArp(time, midiToFreq(midi));
    }
  }

  private triggerKick(time: number): void {
    if (!this.ctx || !this.mixBus) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(132, time);
    osc.frequency.exponentialRampToValueAtTime(44, time + 0.095);
    osc.frequency.exponentialRampToValueAtTime(34, time + 0.24);

    gain.gain.setValueAtTime(0.001, time);
    gain.gain.linearRampToValueAtTime(0.72, time + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.28);

    osc.connect(gain);
    gain.connect(this.mixBus);
    osc.start(time);
    osc.stop(time + 0.3);
  }

  private triggerBass(time: number, freq: number, level: number, dur: number): void {
    if (!this.ctx || !this.mixBus) return;
    const osc = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(freq, time);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(520, time);
    filter.frequency.exponentialRampToValueAtTime(140, time + dur);
    filter.Q.value = 2.4;

    gain.gain.setValueAtTime(0.001, time);
    gain.gain.linearRampToValueAtTime(level, time + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.001, time + dur);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.mixBus);
    osc.start(time);
    osc.stop(time + dur + 0.02);
  }

  private triggerClap(time: number): void {
    if (!this.ctx || !this.mixBus || !this.noiseBuffer) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(1450, time);
    bp.Q.value = 1.6;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.001, time);
    gain.gain.linearRampToValueAtTime(0.24, time + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.14);

    src.connect(bp);
    bp.connect(gain);
    gain.connect(this.mixBus);
    src.start(time);
    src.stop(time + 0.16);
  }

  private triggerHat(time: number, open: boolean): void {
    if (!this.ctx || !this.mixBus || !this.noiseBuffer) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const hp = this.ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.setValueAtTime(open ? 6800 : 8800, time);

    const gain = this.ctx.createGain();
    const dur = open ? 0.14 : 0.045;
    gain.gain.setValueAtTime(0.001, time);
    gain.gain.linearRampToValueAtTime(open ? 0.14 : 0.065, time + 0.004);
    gain.gain.exponentialRampToValueAtTime(0.001, time + dur);

    src.connect(hp);
    hp.connect(gain);
    gain.connect(this.mixBus);
    src.start(time);
    src.stop(time + dur + 0.02);
  }

  private triggerChord(time: number, notes: readonly number[], dur: number): void {
    if (!this.ctx || !this.mixBus) return;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1150, time);
    filter.frequency.exponentialRampToValueAtTime(480, time + dur);
    filter.Q.value = 1.1;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.001, time);
    gain.gain.linearRampToValueAtTime(0.09, time + 0.04);
    gain.gain.exponentialRampToValueAtTime(0.001, time + dur);

    filter.connect(gain);
    gain.connect(this.mixBus);

    for (let i = 0; i < notes.length; i++) {
      const osc = this.ctx.createOscillator();
      osc.type = i % 2 === 0 ? 'triangle' : 'sawtooth';
      osc.frequency.setValueAtTime(midiToFreq(notes[i]), time);
      osc.detune.setValueAtTime((i - 2) * 4, time);
      osc.connect(filter);
      osc.start(time);
      osc.stop(time + dur + 0.04);
    }
  }

  private triggerArp(time: number, freq: number): void {
    if (!this.ctx || !this.mixBus) return;
    const osc = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, time);

    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1900, time);
    filter.Q.value = 1.8;

    gain.gain.setValueAtTime(0.001, time);
    gain.gain.linearRampToValueAtTime(0.075, time + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.13);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.mixBus);
    osc.start(time);
    osc.stop(time + 0.15);
  }

  public update(params: {
    inBetuah: boolean;
    proximity: number;
    muted: boolean;
    volume: number;
    syncedNowMs?: number;
    trackSrc?: string | null;
    musicPlaying?: boolean;
    trackStartedAt?: number;
  }): void {
    if (this.disposed) return;

    const syncedNowMs =
      typeof params.syncedNowMs === 'number' && Number.isFinite(params.syncedNowMs)
        ? params.syncedNowMs
        : Date.now();
    this.lastClockOffsetMs = syncedNowMs - Date.now();

    const musicPlaying = params.musicPlaying !== false;
    const trackSrc = params.trackSrc ?? null;
    this.lastMusicPlaying = musicPlaying;
    this.lastTrackSrc = trackSrc;
    this.lastTrackStartedAt = params.trackStartedAt ?? 0;

    const clampedProx = Math.max(0, Math.min(1, params.proximity));
    const shouldPlay =
      params.inBetuah &&
      musicPlaying &&
      !params.muted &&
      params.volume > 0.001 &&
      clampedProx > 0.001;

    this.lastProximity = shouldPlay ? clampedProx : 0;

    if (!shouldPlay) {
      this.active = false;
      this.stopScheduler();
      if (this.customAudioEl && !this.customAudioEl.paused) {
        this.customAudioEl.pause();
      }
      if (this.ctx && this.masterGain) {
        const now = this.ctx.currentTime;
        this.masterGain.gain.cancelScheduledValues(now);
        this.masterGain.gain.setTargetAtTime(0, now, 0.04);
      }
      return;
    }

    if (!this.ensureContext() || !this.ctx || !this.lowpass || !this.masterGain) {
      return;
    }

    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {
        // Autoplay unlock waits for next user gesture
      });
    }

    const now = this.ctx.currentTime;
    // Realistic stair acoustic opening (applies equally to built-in synth AND custom folder songs!):
    // Top of stairs (~0.08): muffled sub-bass around ~248 Hz.
    // Mid-stair (~0.62): warm bass + mids.
    // Inside club & DJ stage (1.0): full crisp 18,000 Hz stereo clarity.
    const cutoffHz = Math.min(18000, 240 * Math.pow(75, clampedProx * clampedProx));
    const baseMaxGain = trackSrc ? 0.65 : 0.44;
    const targetGain = Math.min(
      0.7,
      Math.pow(clampedProx, 1.15) * baseMaxGain * Math.max(0, Math.min(1, params.volume))
    );

    this.lowpass.frequency.setTargetAtTime(cutoffHz, now, 0.06);
    this.masterGain.gain.setTargetAtTime(targetGain, now, 0.06);
    this.active = true;

    if (trackSrc) {
      // Custom song mode: stop procedural synth and play synced folder audio through lowpass + analyser
      this.stopScheduler();
      if (this.loadedCustomSrc !== trackSrc) {
        this.loadCustomTrack(trackSrc);
      } else if (this.customAudioEl && this.customTrackReady) {
        this.syncCustomPlaybackTime(this.customAudioEl, syncedNowMs);
        if (this.customAudioEl.paused) {
          void this.customAudioEl.play().catch(() => {
            // Autoplay unlock waits for next gesture
          });
        }
      }
    } else {
      // Built-in 126 BPM deep-house synth mode
      if (this.customAudioEl && !this.customAudioEl.paused) {
        this.customAudioEl.pause();
      }
      this.startScheduler();
    }
  }

  public getBeatPulse(syncedNowMs: number): number {
    if (!this.lastMusicPlaying) {
      return 0.08;
    }
    // Live audio-reactive low-frequency beat energy when custom song is actively playing
    if (
      this.active &&
      this.lastTrackSrc &&
      this.customTrackReady &&
      this.customAudioEl &&
      !this.customAudioEl.paused &&
      this.analyser &&
      this.analyserBins
    ) {
      this.analyser.getByteFrequencyData(this.analyserBins);
      let bassSum = 0;
      for (let i = 1; i <= 7; i++) {
        bassSum += this.analyserBins[i] ?? 0;
      }
      const normalized = Math.min(1, bassSum / (7 * 210));
      return Math.pow(normalized, 1.6);
    }

    const wrappedSec = (((syncedNowMs % 86_400_000) + 86_400_000) % 86_400_000) / 1000;
    const phase = (wrappedSec / BEAT_SEC) % 1;
    // Sharp punchy kick envelope: 1.0 right on beat, smooth exponential falloff
    return Math.pow(Math.max(0, 1 - phase), 2.8);
  }

  public getCurrentProximity(): number {
    return this.lastProximity;
  }

  public dispose(): void {
    this.disposed = true;
    this.active = false;
    this.lastProximity = 0;
    this.stopScheduler();
    this.customFetchCtrl?.abort();
    this.customFetchCtrl = null;
    if (this.customAudioEl) {
      this.customAudioEl.pause();
      this.customAudioEl.removeAttribute('src');
      this.customAudioEl.load();
      this.customAudioEl = null;
    }
    if (this.customSourceNode) {
      try {
        this.customSourceNode.disconnect();
      } catch {
        // Ignore disconnect error
      }
      this.customSourceNode = null;
    }
    this.revokeCustomBlobUrl();
    if (this.ctx) {
      const ctx = this.ctx;
      this.ctx = null;
      this.mixBus = null;
      this.analyser = null;
      this.analyserBins = null;
      this.lowpass = null;
      this.masterGain = null;
      this.noiseBuffer = null;
      void ctx.close().catch(() => {
        // Ignore close errors in headless environments
      });
    }
  }
}
