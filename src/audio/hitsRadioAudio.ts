export interface HitsRadioStationSpec {
  readonly id: number;
  readonly name: string;
  readonly tagline: string;
  readonly freqLabel: string;
  readonly bpm: number;
}

export const HITS_RADIO_STATIONS: readonly HitsRadioStationSpec[] = [
  {
    id: 0,
    name: 'Radio Dimatikan',
    tagline: 'Standby Studio 103.9 FM',
    freqLabel: 'OFF',
    bpm: 0,
  },
  {
    id: 1,
    name: 'Bandung Lo-Fi Chill',
    tagline: 'Sore Santai Dipati Ukur',
    freqLabel: '103.9 FM · CH 1',
    bpm: 84,
  },
  {
    id: 2,
    name: 'Kampus Indie Pop',
    tagline: 'Semangat Praktikum UNIKOM',
    freqLabel: '103.9 FM · CH 2',
    bpm: 112,
  },
  {
    id: 3,
    name: 'Late Night Jazz',
    tagline: 'Akustik Malam Kota Bandung',
    freqLabel: '103.9 FM · CH 3',
    bpm: 94,
  },
] as const;

export const HITS_RADIO_STUDIO_CENTER = {
  x: -16.6,
  z: 18.2,
} as const;

export function getHitsRadioStation(index: number): HitsRadioStationSpec {
  const safeIdx = ((Math.floor(index) % HITS_RADIO_STATIONS.length) + HITS_RADIO_STATIONS.length) % HITS_RADIO_STATIONS.length;
  return HITS_RADIO_STATIONS[safeIdx];
}

/**
 * Spatial attenuation factor (0..1) from player XZ coordinates to Gedung Hits Radio 103.9 FM.
 * Full clarity inside studio, warm outdoor spill in LUAR LAB courtyard, 0 inside Lab room or Betuah.
 */
export function computeHitsRadioProximity(
  x: number,
  z: number,
  inLabLocation: boolean,
  insideLabRoom: boolean
): number {
  if (!inLabLocation || insideLabRoom) return 0;
  // Inside studio footprint (-20.2..-13.0, 11.8..24.5) -> full studio clarity
  if (x >= -20.2 && x <= -12.6 && z >= 11.8 && z <= 24.6) {
    return 1.0;
  }
  const dx = x - HITS_RADIO_STUDIO_CENTER.x;
  const dz = z - HITS_RADIO_STUDIO_CENTER.z;
  const dist = Math.hypot(dx, dz);
  const innerRadius = 6.5;
  const outerRadius = 26.0;
  if (dist <= innerRadius) return 0.92;
  if (dist >= outerRadius) return 0;
  const t = 1 - (dist - innerRadius) / (outerRadius - innerRadius);
  return Math.max(0, Math.min(0.92, t * t * 0.92));
}

export interface HitsRadioUpdateParams {
  stationIndex: number;
  proximity: number;
  volume: number;
  muted: boolean;
}

const LOFI_CHORDS: readonly (readonly number[])[] = [
  [261.63, 329.63, 392.0, 493.88], // Cmaj7
  [220.0, 261.63, 329.63, 392.0],  // Am7
  [293.66, 349.23, 440.0, 523.25], // Dm7
  [196.0, 246.94, 293.66, 349.23], // G7
];

const INDIE_MELODY: readonly number[] = [
  523.25, 659.25, 587.33, 493.88, 523.25, 783.99, 659.25, 587.33,
];
const INDIE_BASS: readonly number[] = [130.81, 130.81, 146.83, 146.83, 110.0, 110.0, 98.0, 98.0];

const JAZZ_CHORDS: readonly (readonly number[])[] = [
  [293.66, 349.23, 440.0, 523.25], // Dm7
  [196.0, 246.94, 349.23, 440.0],  // G9
  [261.63, 329.63, 392.0, 493.88], // Cmaj7
  [220.0, 277.18, 329.63, 392.0],  // A7
];
const JAZZ_BASS: readonly number[] = [146.83, 164.81, 196.0, 185.0, 130.81, 146.83, 110.0, 123.47];

/**
 * Zero-dependency Web Audio API procedural radio synthesizer for Gedung Hits Radio 103.9 FM.
 * Uses gentle low-pass filtered chords, soft basslines, and rhythmic clicks so the campus courtyard
 * feels alive without copyrighted audio assets or network bandwidth.
 */
export class HitsRadioAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private filterNode: BiquadFilterNode | null = null;
  private stepTimer: number | null = null;
  private currentStation = 0;
  private currentGain = 0;
  private stepIndex = 0;
  private disposed = false;

  private ensureContext(): boolean {
    if (this.disposed || typeof window === 'undefined') return false;
    if (typeof navigator !== 'undefined' && /jsdom/i.test(navigator.userAgent || '')) return false;
    if (this.ctx) {
      if (this.ctx.state === 'suspended') {
        void this.ctx.resume().catch(() => {});
      }
      return true;
    }
    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return false;
      const ctx = new AudioCtx();
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 1850;
      filter.Q.value = 0.7;

      const gain = ctx.createGain();
      gain.gain.value = 0;

      filter.connect(gain);
      gain.connect(ctx.destination);

      this.ctx = ctx;
      this.filterNode = filter;
      this.masterGain = gain;
      return true;
    } catch {
      return false;
    }
  }

  private playTone(
    freq: number,
    durationSec: number,
    gainPeak: number,
    type: OscillatorType,
    startOffsetSec = 0
  ): void {
    if (!this.ctx || !this.filterNode) return;
    const now = this.ctx.currentTime + startOffsetSec;
    const osc = this.ctx.createOscillator();
    const env = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);

    env.gain.setValueAtTime(0.0001, now);
    env.gain.exponentialRampToValueAtTime(Math.max(0.0002, gainPeak), now + 0.025);
    env.gain.exponentialRampToValueAtTime(0.0001, now + Math.max(0.05, durationSec));

    osc.connect(env);
    env.connect(this.filterNode);
    osc.start(now);
    osc.stop(now + durationSec + 0.03);
  }

  private scheduleTick(): void {
    if (this.disposed || this.currentStation <= 0 || this.currentGain <= 0.002) return;
    if (!this.ctx || this.ctx.state !== 'running') return;

    const step = this.stepIndex;
    this.stepIndex = (this.stepIndex + 1) % 16;

    if (this.currentStation === 1) {
      // Bandung Lo-Fi Chill: warm Rhodes chord every 4 steps + soft bass + subtle kick
      const chordIdx = Math.floor(step / 4) % LOFI_CHORDS.length;
      if (step % 4 === 0) {
        const chord = LOFI_CHORDS[chordIdx];
        for (let i = 0; i < chord.length; i += 1) {
          this.playTone(chord[i], 1.15, 0.065, 'triangle', i * 0.018);
        }
        // Soft lo-fi sub-bass kick
        this.playTone(chord[0] * 0.5, 0.35, 0.09, 'sine', 0);
      } else if (step % 2 === 1) {
        // Gentle rim/hat click
        this.playTone(980, 0.045, 0.02, 'triangle', 0);
      }
    } else if (this.currentStation === 2) {
      // Kampus Indie Pop: upbeat synth lead + steady bass pulse
      const note = INDIE_MELODY[step % INDIE_MELODY.length];
      const bass = INDIE_BASS[step % INDIE_BASS.length];
      this.playTone(note, 0.24, 0.055, 'triangle', 0);
      if (step % 2 === 0) {
        this.playTone(bass, 0.28, 0.085, 'sine', 0);
      }
      if (step % 4 === 0) {
        this.playTone(note * 0.5, 0.42, 0.045, 'sine', 0.02);
      }
    } else if (this.currentStation === 3) {
      // Late Night Jazz: smooth walking bass + syncopated electric piano voicings
      const chordIdx = Math.floor(step / 4) % JAZZ_CHORDS.length;
      const bass = JAZZ_BASS[step % JAZZ_BASS.length];
      if (step % 2 === 0) {
        this.playTone(bass, 0.42, 0.09, 'sine', 0);
      }
      if (step % 4 === 0 || step % 4 === 3) {
        const chord = JAZZ_CHORDS[chordIdx];
        for (let i = 0; i < chord.length; i += 1) {
          this.playTone(chord[i], 0.55, 0.05, 'sine', i * 0.012);
        }
      }
    }
  }

  private restartScheduler(): void {
    if (this.stepTimer !== null && typeof window !== 'undefined') {
      window.clearInterval(this.stepTimer);
      this.stepTimer = null;
    }
    if (this.disposed || this.currentStation <= 0) return;
    const spec = getHitsRadioStation(this.currentStation);
    const stepMs = Math.max(180, Math.round((60000 / Math.max(60, spec.bpm)) / 2));
    if (typeof window !== 'undefined') {
      this.stepTimer = window.setInterval(() => this.scheduleTick(), stepMs);
    }
  }

  public update(params: HitsRadioUpdateParams): void {
    if (this.disposed) return;
    const station = Math.max(0, Math.min(HITS_RADIO_STATIONS.length - 1, Math.floor(params.stationIndex)));
    const targetGain =
      station <= 0 || params.muted || params.proximity <= 0.005
        ? 0
        : Math.max(0, Math.min(0.42, params.proximity * params.volume * 0.42));

    this.currentGain = targetGain;

    if (station !== this.currentStation) {
      this.currentStation = station;
      this.stepIndex = 0;
      if (station > 0 && targetGain > 0) {
        this.ensureContext();
      }
      this.restartScheduler();
    } else if (station > 0 && targetGain > 0 && !this.ctx) {
      this.ensureContext();
      this.restartScheduler();
    }

    if (this.ctx && this.masterGain && this.filterNode) {
      const now = this.ctx.currentTime;
      this.masterGain.gain.setTargetAtTime(targetGain, now, 0.08);
      // Warm muffled filter when heard from outside courtyard; crisp inside studio
      const cutoff = 680 + params.proximity * 2400;
      this.filterNode.frequency.setTargetAtTime(cutoff, now, 0.12);
    }
  }

  public dispose(): void {
    this.disposed = true;
    if (this.stepTimer !== null && typeof window !== 'undefined') {
      window.clearInterval(this.stepTimer);
      this.stepTimer = null;
    }
    if (this.ctx) {
      void this.ctx.close().catch(() => {});
      this.ctx = null;
    }
    this.masterGain = null;
    this.filterNode = null;
  }
}
