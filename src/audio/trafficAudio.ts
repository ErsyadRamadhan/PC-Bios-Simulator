import { soundEngine } from './soundEngine';

export interface NearestVehicleAudioInput {
  dist: number;
  speedNorm: number;
  approachNorm?: number;
  isOvertaking?: boolean;
  isSpeeding?: boolean;
  hasKnalpotBrong?: boolean;
  isReckless?: boolean;
}

export interface NearestEmergencyAudioInput {
  dist: number;
  role: 'AMBULANCE' | 'POLICE';
  approachNorm?: number;
  sirenActive: boolean;
}

export interface TrafficAudioUpdateParams {
  nearestCar: NearestVehicleAudioInput | null;
  nearestMotor: NearestVehicleAudioInput | null;
  nearestEmergency?: NearestEmergencyAudioInput | null;
  volume: number;
  muted: boolean;
  /** 0 = inside closed Lab, 1 = fully outdoors (controls Bandung street ambience & indoor muffling) */
  outdoorBlend?: number;
  /** 0 = courtyard back, 1 = right alongside Jl. Dipati Ukur asphalt */
  streetProximity?: number;
  /** 0 = lengang .. 1 = jam sibuk padat merayap */
  trafficDensity?: number;
  /** Elapsed frame delta (seconds) for organic bird chirps & distant city accents */
  dtSec?: number;
}

/**
 * Spatial Web Audio synthesizer for authentic Jl. Dipati Ukur (Bandung) street life:
 * - Multi-harmonic 4-cylinder car/angkot engine rumble + tire-on-asphalt road wash + Doppler shift
 * - Throaty Indonesian motorcycle exhaust with RPM-coupled chug LFO + overtaking throttle surge
 * - High-speed close pass-by air/tire whoosh bursts
 * - Living Bandung outdoor environment soundscape: distant city traffic bed, tropical
 *   Angsana tree breeze, natural street birdsong chirps, occasional muted distant street accents,
 *   and smooth indoor/outdoor acoustic muffling
 * - Dual-tone Klakson Keong car/angkot horns, crisp motorcycle horns, and layered impact crash
 */
export class TrafficAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;

  // Car / Angkot engine + asphalt tire noise nodes
  private carGain: GainNode | null = null;
  private carFilter: BiquadFilterNode | null = null;
  private carOscSub: OscillatorNode | null = null;
  private carOscMid: OscillatorNode | null = null;
  private carOscHarm: OscillatorNode | null = null;
  private carFlutterLfo: OscillatorNode | null = null;
  private carTireGain: GainNode | null = null;
  private carTireFilter: BiquadFilterNode | null = null;
  private carTireSrc: AudioBufferSourceNode | null = null;

  // Motorcycle exhaust + chug LFO + exhaust fizz nodes
  private motorGain: GainNode | null = null;
  private motorFilter: BiquadFilterNode | null = null;
  private motorOscA: OscillatorNode | null = null;
  private motorOscB: OscillatorNode | null = null;
  private motorLfo: OscillatorNode | null = null;
  private motorLfoGain: GainNode | null = null;
  private motorNoiseGain: GainNode | null = null;
  private motorNoiseSrc: AudioBufferSourceNode | null = null;

  // Indonesian "knalpot brong" free-flow racing exhaust chain (raspy waveshaper + resonant bark)
  private brongGain: GainNode | null = null;
  private brongFilter: BiquadFilterNode | null = null;
  private brongShaper: WaveShaperNode | null = null;
  private brongOscA: OscillatorNode | null = null;
  private brongOscB: OscillatorNode | null = null;
  private brongCrackleLfo: OscillatorNode | null = null;
  private brongCrackleGain: GainNode | null = null;

  // Spatial Doppler Indonesian Ambulance 118 & Polisi Patwal siren bus
  private sirenGain: GainNode | null = null;
  private sirenFilter: BiquadFilterNode | null = null;
  private sirenOscA: OscillatorNode | null = null;
  private sirenOscB: OscillatorNode | null = null;
  private sirenPhaseSec = 0;

  // Living Bandung outdoor street environment ambience nodes
  private envMasterFilter: BiquadFilterNode | null = null;
  private envCityGain: GainNode | null = null;
  private envCitySrc: AudioBufferSourceNode | null = null;
  private envWindGain: GainNode | null = null;
  private envWindSrc: AudioBufferSourceNode | null = null;
  private envWindLfo: OscillatorNode | null = null;

  private birdCooldownSec = 3.2;
  private distantAccentCooldownSec = 9.5;
  private rngSeed = 7129;
  private disposed = false;

  private nextRand(): number {
    this.rngSeed = (this.rngSeed * 1664525 + 1013904223) >>> 0;
    return this.rngSeed / 0xffffffff;
  }

  private createPinkNoiseBuffer(ctx: AudioContext): AudioBuffer {
    const length = ctx.sampleRate * 3;
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    // Paul Kellet's warm pink-noise filter (natural urban & wind spectrum)
    let b0 = 0;
    let b1 = 0;
    let b2 = 0;
    let b3 = 0;
    let b4 = 0;
    let b5 = 0;
    let b6 = 0;
    for (let i = 0; i < length; i += 1) {
      const white = this.nextRand() * 2 - 1;
      b0 = 0.99886 * b0 + white * 0.0555179;
      b1 = 0.99332 * b1 + white * 0.0750759;
      b2 = 0.96900 * b2 + white * 0.1538520;
      b3 = 0.86650 * b3 + white * 0.3104856;
      b4 = 0.55000 * b4 + white * 0.5329522;
      b5 = -0.7616 * b5 - white * 0.0168980;
      data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.075;
      b6 = white * 0.115926;
    }
    return buffer;
  }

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

        const noiseBuffer = this.createPinkNoiseBuffer(ctx);

        // -------------------------------------------------------------------
        // 1. MULTI-HARMONIC CAR / ANGKOT ENGINE + ASPHALT TIRE ROLL NOISE
        // -------------------------------------------------------------------
        const carFilter = ctx.createBiquadFilter();
        carFilter.type = 'lowpass';
        carFilter.frequency.value = 195;
        carFilter.Q.value = 1.4;
        const carGain = ctx.createGain();
        carGain.gain.value = 0;

        const carOscSub = ctx.createOscillator();
        carOscSub.type = 'triangle';
        carOscSub.frequency.value = 42;
        const carOscMid = ctx.createOscillator();
        carOscMid.type = 'sawtooth';
        carOscMid.frequency.value = 84;
        const carOscHarm = ctx.createOscillator();
        carOscHarm.type = 'sawtooth';
        carOscHarm.frequency.value = 126;

        const carSubMix = ctx.createGain();
        carSubMix.gain.value = 0.65;
        const carMidMix = ctx.createGain();
        carMidMix.gain.value = 0.42;
        const carHarmMix = ctx.createGain();
        carHarmMix.gain.value = 0.18;

        // Subtle 4-cylinder firing pulse modulation on filter cutoff
        const carFlutterLfo = ctx.createOscillator();
        carFlutterLfo.type = 'sine';
        carFlutterLfo.frequency.value = 14;
        const carFlutterDepth = ctx.createGain();
        carFlutterDepth.gain.value = 26;
        carFlutterLfo.connect(carFlutterDepth);
        carFlutterDepth.connect(carFilter.frequency);

        carOscSub.connect(carSubMix);
        carOscMid.connect(carMidMix);
        carOscHarm.connect(carHarmMix);
        carSubMix.connect(carFilter);
        carMidMix.connect(carFilter);
        carHarmMix.connect(carFilter);
        carFilter.connect(carGain);
        carGain.connect(masterGain);

        const carTireSrc = ctx.createBufferSource();
        carTireSrc.buffer = noiseBuffer;
        carTireSrc.loop = true;
        const carTireFilter = ctx.createBiquadFilter();
        carTireFilter.type = 'bandpass';
        carTireFilter.frequency.value = 540;
        carTireFilter.Q.value = 0.9;
        const carTireGain = ctx.createGain();
        carTireGain.gain.value = 0;
        carTireSrc.connect(carTireFilter);
        carTireFilter.connect(carTireGain);
        carTireGain.connect(masterGain);

        carOscSub.start();
        carOscMid.start();
        carOscHarm.start();
        carFlutterLfo.start();
        carTireSrc.start();

        // -------------------------------------------------------------------
        // 2. THROATY INDONESIAN MOTORCYCLE EXHAUST + OVERTAKE REV SURGE
        // -------------------------------------------------------------------
        const motorFilter = ctx.createBiquadFilter();
        motorFilter.type = 'bandpass';
        motorFilter.frequency.value = 280;
        motorFilter.Q.value = 1.65;
        const motorGain = ctx.createGain();
        motorGain.gain.value = 0;

        const motorOscA = ctx.createOscillator();
        motorOscA.type = 'sawtooth';
        motorOscA.frequency.value = 76;
        const motorOscB = ctx.createOscillator();
        motorOscB.type = 'square';
        motorOscB.frequency.value = 152;
        const motorBMix = ctx.createGain();
        motorBMix.gain.value = 0.24;

        const motorLfo = ctx.createOscillator();
        motorLfo.type = 'sine';
        motorLfo.frequency.value = 18;
        const motorLfoGain = ctx.createGain();
        motorLfoGain.gain.value = 11;
        motorLfo.connect(motorLfoGain);
        motorLfoGain.connect(motorOscA.frequency);

        motorOscA.connect(motorFilter);
        motorOscB.connect(motorBMix);
        motorBMix.connect(motorFilter);
        motorFilter.connect(motorGain);
        motorGain.connect(masterGain);

        // Exhaust air/raspy noise layer for realistic scooter/sport muffler texture
        const motorNoiseSrc = ctx.createBufferSource();
        motorNoiseSrc.buffer = noiseBuffer;
        motorNoiseSrc.loop = true;
        const motorNoiseFilter = ctx.createBiquadFilter();
        motorNoiseFilter.type = 'bandpass';
        motorNoiseFilter.frequency.value = 920;
        motorNoiseFilter.Q.value = 1.3;
        const motorNoiseGain = ctx.createGain();
        motorNoiseGain.gain.value = 0;
        motorNoiseSrc.connect(motorNoiseFilter);
        motorNoiseFilter.connect(motorNoiseGain);
        motorNoiseGain.connect(masterGain);

        motorOscA.start();
        motorOscB.start();
        motorLfo.start();
        motorNoiseSrc.start();

        // -------------------------------------------------------------------
        // 2B. INDONESIAN "KNALPOT BRONG" FREE-FLOW RACING EXHAUST CHAIN
        // -------------------------------------------------------------------
        const brongShaper = ctx.createWaveShaper();
        const curve = new Float32Array(256);
        for (let ci = 0; ci < 256; ci += 1) {
          const x = (ci * 2) / 255 - 1;
          curve[ci] = Math.tanh(x * 4.2 + (x > 0 ? 0.35 * x * x : -0.15 * x * x));
        }
        brongShaper.curve = curve;
        brongShaper.oversample = '2x';

        const brongFilter = ctx.createBiquadFilter();
        brongFilter.type = 'bandpass';
        brongFilter.frequency.value = 540;
        brongFilter.Q.value = 3.1;

        const brongGain = ctx.createGain();
        brongGain.gain.value = 0;

        const brongOscA = ctx.createOscillator();
        brongOscA.type = 'sawtooth';
        brongOscA.frequency.value = 112;
        const brongOscB = ctx.createOscillator();
        brongOscB.type = 'square';
        brongOscB.frequency.value = 168;
        const brongBMix = ctx.createGain();
        brongBMix.gain.value = 0.42;

        const brongCrackleLfo = ctx.createOscillator();
        brongCrackleLfo.type = 'sawtooth';
        brongCrackleLfo.frequency.value = 32;
        const brongCrackleGain = ctx.createGain();
        brongCrackleGain.gain.value = 22;
        brongCrackleLfo.connect(brongCrackleGain);
        brongCrackleGain.connect(brongOscA.frequency);

        brongOscA.connect(brongShaper);
        brongOscB.connect(brongBMix);
        brongBMix.connect(brongShaper);
        brongShaper.connect(brongFilter);
        brongFilter.connect(brongGain);
        brongGain.connect(masterGain);

        brongOscA.start();
        brongOscB.start();
        brongCrackleLfo.start();

        // -------------------------------------------------------------------
        // 3. LIVING BANDUNG STREET ENVIRONMENT SOUNDSCAPE (CITY WASH + WIND)
        // -------------------------------------------------------------------
        const envMasterFilter = ctx.createBiquadFilter();
        envMasterFilter.type = 'lowpass';
        envMasterFilter.frequency.value = 1800;
        envMasterFilter.Q.value = 0.7;
        envMasterFilter.connect(masterGain);

        // Distant Jl. Dipati Ukur / Dago urban traffic murmur bed
        const envCitySrc = ctx.createBufferSource();
        envCitySrc.buffer = noiseBuffer;
        envCitySrc.loop = true;
        const envCityFilter = ctx.createBiquadFilter();
        envCityFilter.type = 'lowpass';
        envCityFilter.frequency.value = 210;
        envCityFilter.Q.value = 0.8;
        const envCityGain = ctx.createGain();
        envCityGain.gain.value = 0;
        envCitySrc.connect(envCityFilter);
        envCityFilter.connect(envCityGain);
        envCityGain.connect(envMasterFilter);

        // Gentle Bandung tropical breeze rustling Angsana tree canopies
        const envWindSrc = ctx.createBufferSource();
        envWindSrc.buffer = noiseBuffer;
        envWindSrc.loop = true;
        const envWindFilter = ctx.createBiquadFilter();
        envWindFilter.type = 'bandpass';
        envWindFilter.frequency.value = 820;
        envWindFilter.Q.value = 1.25;
        const envWindGain = ctx.createGain();
        envWindGain.gain.value = 0;
        const envWindLfo = ctx.createOscillator();
        envWindLfo.type = 'sine';
        envWindLfo.frequency.value = 0.14;
        const envWindLfoDepth = ctx.createGain();
        envWindLfoDepth.gain.value = 240;
        envWindLfo.connect(envWindLfoDepth);
        envWindLfoDepth.connect(envWindFilter.frequency);

        envWindSrc.connect(envWindFilter);
        envWindFilter.connect(envWindGain);
        envWindGain.connect(envMasterFilter);

        // -------------------------------------------------------------------
        // 3B. SPATIAL DOPPLER EMERGENCY SIREN BUS (AMBULANCE 118 & POLISI)
        // -------------------------------------------------------------------
        const sirenFilter = ctx.createBiquadFilter();
        sirenFilter.type = 'lowpass';
        sirenFilter.frequency.value = 1650;
        sirenFilter.Q.value = 1.35;
        const sirenGain = ctx.createGain();
        sirenGain.gain.value = 0;

        const sirenOscA = ctx.createOscillator();
        sirenOscA.type = 'sawtooth';
        sirenOscA.frequency.value = 720;
        const sirenOscB = ctx.createOscillator();
        sirenOscB.type = 'triangle';
        sirenOscB.frequency.value = 360;

        const sirenMixA = ctx.createGain();
        sirenMixA.gain.value = 0.72;
        const sirenMixB = ctx.createGain();
        sirenMixB.gain.value = 0.28;

        sirenOscA.connect(sirenMixA);
        sirenOscB.connect(sirenMixB);
        sirenMixA.connect(sirenFilter);
        sirenMixB.connect(sirenFilter);
        sirenFilter.connect(sirenGain);
        sirenGain.connect(masterGain);

        sirenOscA.start();
        sirenOscB.start();

        envCitySrc.start();
        envWindSrc.start();
        envWindLfo.start();

        this.ctx = ctx;
        this.masterGain = masterGain;
        this.noiseBuffer = noiseBuffer;
        this.carGain = carGain;
        this.carFilter = carFilter;
        this.carOscSub = carOscSub;
        this.carOscMid = carOscMid;
        this.carOscHarm = carOscHarm;
        this.carFlutterLfo = carFlutterLfo;
        this.carTireGain = carTireGain;
        this.carTireFilter = carTireFilter;
        this.carTireSrc = carTireSrc;
        this.motorGain = motorGain;
        this.motorFilter = motorFilter;
        this.motorOscA = motorOscA;
        this.motorOscB = motorOscB;
        this.motorLfo = motorLfo;
        this.motorLfoGain = motorLfoGain;
        this.motorNoiseGain = motorNoiseGain;
        this.motorNoiseSrc = motorNoiseSrc;
        this.brongGain = brongGain;
        this.brongFilter = brongFilter;
        this.brongShaper = brongShaper;
        this.brongOscA = brongOscA;
        this.brongOscB = brongOscB;
        this.brongCrackleLfo = brongCrackleLfo;
        this.brongCrackleGain = brongCrackleGain;
        this.envMasterFilter = envMasterFilter;
        this.envCityGain = envCityGain;
        this.envCitySrc = envCitySrc;
        this.envWindGain = envWindGain;
        this.envWindSrc = envWindSrc;
        this.envWindLfo = envWindLfo;
        this.sirenGain = sirenGain;
        this.sirenFilter = sirenFilter;
        this.sirenOscA = sirenOscA;
        this.sirenOscB = sirenOscB;
      } catch {
        return false;
      }
    }

    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return true;
  }

  private proximityAttenuation(dist: number, maxDist = 36): number {
    if (dist >= maxDist) return 0;
    const t = 1 - Math.max(0, dist) / maxDist;
    return t * t;
  }

  /**
   * Schedules a delicate procedural Bandung tropical bird chirp (kutilang / gereja)
   * into the outdoor ambience bus so trees along Jl. Dipati Ukur feel alive.
   */
  private triggerBandungBirdChirp(outdoorFactor: number): void {
    if (!this.ctx || !this.envMasterFilter) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const notes = 2 + Math.floor(this.nextRand() * 2);
    const baseFreq = 2650 + this.nextRand() * 1150;
    const peak = 0.011 * outdoorFactor;

    for (let n = 0; n < notes; n += 1) {
      const start = now + n * (0.11 + this.nextRand() * 0.06);
      const dur = 0.065 + this.nextRand() * 0.04;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      const f0 = baseFreq * (0.94 + this.nextRand() * 0.18);
      const f1 = f0 * (this.nextRand() > 0.45 ? 1.24 : 0.82);
      osc.frequency.setValueAtTime(f0, start);
      osc.frequency.exponentialRampToValueAtTime(f1, start + dur);

      g.gain.setValueAtTime(0.0001, start);
      g.gain.linearRampToValueAtTime(peak, start + dur * 0.28);
      g.gain.exponentialRampToValueAtTime(0.0001, start + dur);

      osc.connect(g);
      g.connect(this.envMasterFilter);
      osc.start(start);
      osc.stop(start + dur + 0.02);
    }
  }

  /**
   * Schedules a subtle distant Bandung city life accent (far-off soft horn echo
   * or faint distant motorcycle rev) so the street corridor breathes organically.
   */
  private triggerDistantCityAccent(streetFactor: number): void {
    if (!this.ctx || !this.envMasterFilter) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const roll = this.nextRand();

    if (roll < 0.34) {
      // Distant soft Indonesian "ting-ting-ting" tukang bakso / batagor ceramic bowl chime
      const peak = 0.012 * streetFactor;
      for (let n = 0; n < 3; n += 1) {
        const start = now + n * 0.15;
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(2420 + n * 45, start);
        g.gain.setValueAtTime(0.0001, start);
        g.gain.linearRampToValueAtTime(peak, start + 0.008);
        g.gain.exponentialRampToValueAtTime(0.0001, start + 0.13);
        osc.connect(g);
        g.connect(this.envMasterFilter);
        osc.start(start);
        osc.stop(start + 0.15);
      }
    } else if (roll < 0.67) {
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = 460;
      filter.Q.value = 2.0;
      const g = ctx.createGain();
      const peak = 0.014 * streetFactor;
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(peak, now + 0.03);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.24);
      filter.connect(g);
      g.connect(this.envMasterFilter);

      for (const f of [410, 515]) {
        const osc = ctx.createOscillator();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(f, now);
        osc.connect(filter);
        osc.start(now);
        osc.stop(now + 0.26);
      }
    } else {
      // Distant faint motorcycle throttle sweep down Dago
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const g = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(78, now);
      osc.frequency.exponentialRampToValueAtTime(142, now + 0.55);
      osc.frequency.exponentialRampToValueAtTime(92, now + 1.15);
      filter.type = 'bandpass';
      filter.frequency.value = 280;
      filter.Q.value = 1.8;
      const peak = 0.016 * streetFactor;
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(peak, now + 0.3);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 1.2);
      osc.connect(filter);
      filter.connect(g);
      g.connect(this.envMasterFilter);
      osc.start(now);
      osc.stop(now + 1.24);
    }
  }

  public update(params: TrafficAudioUpdateParams): void {
    const carAtten = params.nearestCar ? this.proximityAttenuation(params.nearestCar.dist, 38) : 0;
    const motorAtten = params.nearestMotor
      ? this.proximityAttenuation(params.nearestMotor.dist, 34)
      : 0;
    const brongAtten =
      params.nearestMotor && params.nearestMotor.hasKnalpotBrong
        ? this.proximityAttenuation(params.nearestMotor.dist, 48)
        : 0;
    const sirenAtten = params.nearestEmergency?.sirenActive
      ? this.proximityAttenuation(params.nearestEmergency.dist, 72)
      : 0;
    const outdoorBlend = Math.max(0, Math.min(1, params.outdoorBlend ?? 0));
    const streetProximity = Math.max(0, Math.min(1, params.streetProximity ?? 0.65));
    const dtSec = Math.min(0.1, Math.max(0, params.dtSec ?? 0.016));

    const hasEnvAmbience = outdoorBlend > 0.04;
    const active =
      !params.muted &&
      params.volume > 0.01 &&
      (carAtten > 0.005 ||
        motorAtten > 0.005 ||
        brongAtten > 0.005 ||
        sirenAtten > 0.004 ||
        hasEnvAmbience);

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

    // 1. Car / Angkot multi-harmonic engine + tire-on-asphalt noise + Doppler
    if (
      this.carGain &&
      this.carFilter &&
      this.carOscSub &&
      this.carOscMid &&
      this.carOscHarm &&
      this.carFlutterLfo &&
      this.carTireGain &&
      this.carTireFilter
    ) {
      const sp = params.nearestCar?.speedNorm ?? 0;
      const isRecklessCar = Boolean(params.nearestCar?.isReckless);
      const revBoost = isRecklessCar ? 1.34 : 1.0;
      const doppler = 1 + (params.nearestCar?.approachNorm ?? 0) * (isRecklessCar ? 0.12 : 0.085);
      const baseHz = (38 + sp * 34) * revBoost * doppler;

      this.carGain.gain.setTargetAtTime(
        carAtten * (0.048 + sp * 0.052) * (isRecklessCar ? 1.28 : 1.0),
        now,
        0.08
      );
      this.carFilter.frequency.setTargetAtTime((145 + sp * 240) * revBoost, now, 0.09);
      this.carOscSub.frequency.setTargetAtTime(baseHz, now, 0.07);
      this.carOscMid.frequency.setTargetAtTime(baseHz * 2.0, now, 0.07);
      this.carOscHarm.frequency.setTargetAtTime(baseHz * 3.02, now, 0.07);
      this.carFlutterLfo.frequency.setTargetAtTime((11 + sp * 13) * revBoost, now, 0.1);

      // Asphalt tire rolling noise rises smoothly with speed
      this.carTireGain.gain.setTargetAtTime(
        carAtten * Math.min(1.35, sp) * (isRecklessCar ? 0.095 : 0.068),
        now,
        0.09
      );
      this.carTireFilter.frequency.setTargetAtTime(
        (420 + sp * 420) * (isRecklessCar ? 1.15 : 1.0) * doppler,
        now,
        0.09
      );
    }

    // 2. Throaty Indonesian motorcycle exhaust + overtaking throttle rev + Doppler
    if (
      this.motorGain &&
      this.motorFilter &&
      this.motorOscA &&
      this.motorOscB &&
      this.motorLfo &&
      this.motorLfoGain &&
      this.motorNoiseGain
    ) {
      const sp = params.nearestMotor?.speedNorm ?? 0;
      const revBoost = params.nearestMotor?.isOvertaking ? 1.22 : 1.0;
      const doppler = 1 + (params.nearestMotor?.approachNorm ?? 0) * 0.095;
      const baseHz = (68 + sp * 58) * revBoost * doppler;

      this.motorGain.gain.setTargetAtTime(
        motorAtten * (0.036 + sp * 0.044) * (params.nearestMotor?.isOvertaking ? 1.25 : 1.0),
        now,
        0.07
      );
      this.motorFilter.frequency.setTargetAtTime((220 + sp * 290) * revBoost, now, 0.08);
      this.motorOscA.frequency.setTargetAtTime(baseHz, now, 0.06);
      this.motorOscB.frequency.setTargetAtTime(baseHz * 2.0, now, 0.06);
      this.motorLfo.frequency.setTargetAtTime((14 + sp * 16) * revBoost, now, 0.08);
      this.motorLfoGain.gain.setTargetAtTime(7 + sp * 11 * revBoost, now, 0.08);
      this.motorNoiseGain.gain.setTargetAtTime(
        motorAtten * (0.012 + sp * 0.036) * revBoost,
        now,
        0.08
      );
    }

    // 2B. Indonesian "knalpot brong" free-flow racing exhaust (louder, raspier, higher RPM when speeding)
    if (
      this.brongGain &&
      this.brongFilter &&
      this.brongOscA &&
      this.brongOscB &&
      this.brongCrackleLfo &&
      this.brongCrackleGain
    ) {
      if (brongAtten > 0.004 && params.nearestMotor?.hasKnalpotBrong) {
        const sp = params.nearestMotor.speedNorm ?? 0;
        const speedingBoost =
          params.nearestMotor.isSpeeding || params.nearestMotor.isOvertaking ? 1.36 : 1.05;
        const doppler = 1 + (params.nearestMotor.approachNorm ?? 0) * 0.13;
        const baseHz = (92 + sp * 74) * speedingBoost * doppler;

        this.brongGain.gain.setTargetAtTime(
          brongAtten * (0.045 + Math.min(1.5, sp) * 0.052) * (speedingBoost > 1.2 ? 1.3 : 1.0),
          now,
          0.06
        );
        this.brongFilter.frequency.setTargetAtTime(
          Math.min(1400, (380 + sp * 420) * speedingBoost * doppler),
          now,
          0.06
        );
        this.brongOscA.frequency.setTargetAtTime(baseHz, now, 0.05);
        this.brongOscB.frequency.setTargetAtTime(baseHz * 1.5, now, 0.05);
        this.brongCrackleLfo.frequency.setTargetAtTime((24 + sp * 18) * speedingBoost, now, 0.07);
        this.brongCrackleGain.gain.setTargetAtTime(14 + sp * 18 * speedingBoost, now, 0.07);
      } else {
        this.brongGain.gain.setTargetAtTime(0, now, 0.07);
      }
    }

    // 2C. Spatial Doppler Indonesian Ambulance 118 & Polisi Patwal siren
    if (this.sirenGain && this.sirenFilter && this.sirenOscA && this.sirenOscB) {
      if (sirenAtten > 0.004 && params.nearestEmergency?.sirenActive) {
        this.sirenPhaseSec += dtSec;
        const doppler = 1 + (params.nearestEmergency.approachNorm ?? 0) * 0.085;
        const outdoorFactor = 0.24 + 0.76 * outdoorBlend;

        if (params.nearestEmergency.role === 'AMBULANCE') {
          const sweepRate = params.nearestEmergency.dist < 18 ? 2.4 : 0.48;
          const wave = 0.5 - 0.5 * Math.cos(this.sirenPhaseSec * Math.PI * 2 * sweepRate);
          const freq = (620 + wave * 520) * doppler;
          this.sirenOscA.frequency.setTargetAtTime(freq, now, 0.03);
          this.sirenOscB.frequency.setTargetAtTime(freq * 0.5, now, 0.03);
          this.sirenFilter.frequency.setTargetAtTime(950 + outdoorBlend * 1450, now, 0.08);
          this.sirenGain.gain.setTargetAtTime(sirenAtten * outdoorFactor * 0.068, now, 0.06);
        } else {
          const cyc = this.sirenPhaseSec % 6.0;
          let freq: number;
          if (cyc < 4.4) {
            const hi = Math.floor(this.sirenPhaseSec * 2.15) % 2 === 0;
            freq = (hi ? 915 : 675) * doppler;
          } else {
            const yelp = 0.5 - 0.5 * Math.cos(this.sirenPhaseSec * Math.PI * 2 * 3.8);
            freq = (650 + yelp * 470) * doppler;
          }
          this.sirenOscA.frequency.setTargetAtTime(freq, now, 0.025);
          this.sirenOscB.frequency.setTargetAtTime(freq * 1.5, now, 0.025);
          this.sirenFilter.frequency.setTargetAtTime(1050 + outdoorBlend * 1550, now, 0.08);
          this.sirenGain.gain.setTargetAtTime(sirenAtten * outdoorFactor * 0.064, now, 0.06);
        }
      } else {
        this.sirenGain.gain.setTargetAtTime(0, now, 0.08);
      }
    }

    // 3. Living Bandung street environment ambience (city wash + tree wind + birds + accents)
    if (this.envMasterFilter && this.envCityGain && this.envWindGain) {
      const envCutoff = 260 + outdoorBlend * 2200;
      this.envMasterFilter.frequency.setTargetAtTime(envCutoff, now, 0.16);
      const densityBoost = 0.85 + Math.max(0, Math.min(1, params.trafficDensity ?? 0.45)) * 0.55;
      const cityLevel = outdoorBlend * (0.032 + streetProximity * 0.048) * densityBoost;
      const windLevel = outdoorBlend * (0.024 + (1 - streetProximity * 0.35) * 0.022);
      this.envCityGain.gain.setTargetAtTime(cityLevel, now, 0.16);
      this.envWindGain.gain.setTargetAtTime(windLevel, now, 0.18);

      if (outdoorBlend > 0.25) {
        this.birdCooldownSec -= dtSec;
        if (this.birdCooldownSec <= 0) {
          this.triggerBandungBirdChirp(outdoorBlend);
          this.birdCooldownSec = 4.6 + this.nextRand() * 5.4;
        }

        this.distantAccentCooldownSec -= dtSec;
        if (this.distantAccentCooldownSec <= 0) {
          this.triggerDistantCityAccent(outdoorBlend * (0.45 + streetProximity * 0.55));
          this.distantAccentCooldownSec = 11.5 + this.nextRand() * 10.5;
        }
      }
    }
  }

  /**
   * Synthesizes a realistic aerodynamic & tire air-whoosh burst when a fast car or
   * motorcycle sweeps right past the player on Jl. Dipati Ukur.
   */
  public playPassByWhoosh(
    dist: number,
    speedNorm: number,
    isMotorcycle: boolean,
    volume: number,
    muted: boolean,
    hasKnalpotBrong = false,
    isRecklessCar = false
  ): void {
    if (muted || volume <= 0.01) return;
    const maxDist = hasKnalpotBrong ? 15 : isRecklessCar ? 16 : 11;
    const atten = this.proximityAttenuation(dist, maxDist);
    if (atten <= 0.04) return;
    if (!this.ensureContext() || !this.ctx || !this.noiseBuffer) return;

    const ctx = this.ctx;
    const now = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    const fStart =
      (isMotorcycle ? 760 : isRecklessCar ? 720 : 580) * (0.85 + speedNorm * 0.35);
    const fEnd = isMotorcycle ? 260 : isRecklessCar ? 210 : 185;
    filter.frequency.setValueAtTime(fStart, now);
    filter.frequency.exponentialRampToValueAtTime(fEnd, now + 0.44);
    filter.Q.value = 1.1;

    const g = ctx.createGain();
    const peak = Math.min(
      isRecklessCar ? 0.24 : 0.18,
      (isMotorcycle ? 0.11 : isRecklessCar ? 0.2 : 0.16) * atten * speedNorm * volume
    );
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(peak, now + 0.14);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.46);

    src.connect(filter);
    filter.connect(g);
    g.connect(ctx.destination);
    src.start(now, this.nextRand() * 1.5, 0.5);

    // Punchy Doppler knalpot brong exhaust bark when a racing bike blasts past
    if (hasKnalpotBrong && isMotorcycle && this.brongShaper) {
      const barkOsc = ctx.createOscillator();
      barkOsc.type = 'sawtooth';
      barkOsc.frequency.setValueAtTime(195 * Math.min(1.4, 0.8 + speedNorm * 0.45), now);
      barkOsc.frequency.exponentialRampToValueAtTime(86, now + 0.48);

      const barkFilter = ctx.createBiquadFilter();
      barkFilter.type = 'bandpass';
      barkFilter.frequency.setValueAtTime(820, now);
      barkFilter.frequency.exponentialRampToValueAtTime(320, now + 0.48);
      barkFilter.Q.value = 2.8;

      const barkGain = ctx.createGain();
      const barkPeak = Math.min(0.15, 0.12 * atten * Math.min(1.4, speedNorm) * volume);
      barkGain.gain.setValueAtTime(0.0001, now);
      barkGain.gain.linearRampToValueAtTime(barkPeak, now + 0.08);
      barkGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.5);

      barkOsc.connect(barkFilter);
      barkFilter.connect(barkGain);
      barkGain.connect(ctx.destination);
      barkOsc.start(now);
      barkOsc.stop(now + 0.52);
    }
  }

  /**
   * Synthesizes a realistic distance-attenuated rubber tire brake screech when a
   * traffic vehicle slams on its brakes for a crossing pedestrian or sudden obstacle.
   */
  public playBrakeScreech(
    dist: number,
    intensity: number,
    isMotorcycle: boolean,
    volume: number,
    muted: boolean
  ): void {
    if (muted || volume <= 0.01) return;
    const atten = this.proximityAttenuation(dist, 34);
    if (atten <= 0.03) return;
    if (!this.ensureContext() || !this.ctx) return;

    const ctx = this.ctx;
    const now = ctx.currentTime;
    const clampedIntensity = Math.max(0.25, Math.min(1.0, intensity));
    const dur = 0.24 + clampedIntensity * 0.26;
    const peak = Math.min(0.12, (isMotorcycle ? 0.055 : 0.085) * atten * clampedIntensity * volume);

    // Dual-formant rubber tire chirp
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(isMotorcycle ? 1720 : 1380, now);
    bp.frequency.exponentialRampToValueAtTime(isMotorcycle ? 1180 : 920, now + dur);
    bp.Q.value = 6.2;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(peak, now + 0.035);
    gain.gain.setValueAtTime(peak * 0.82, now + dur * 0.55);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    bp.connect(gain);
    gain.connect(ctx.destination);

    const f1 = isMotorcycle ? 1680 : 1340;
    const f2 = isMotorcycle ? 2140 : 1790;
    for (const freq of [f1, f2]) {
      const osc = ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, now);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.68, now + dur);
      osc.connect(bp);
      osc.start(now);
      osc.stop(now + dur + 0.03);
    }

    // Subtle asphalt grit skid wash layered under tire squeal
    if (this.noiseBuffer) {
      const skidSrc = ctx.createBufferSource();
      skidSrc.buffer = this.noiseBuffer;
      const skidFilter = ctx.createBiquadFilter();
      skidFilter.type = 'bandpass';
      skidFilter.frequency.value = 980;
      skidFilter.Q.value = 1.4;
      const skidGain = ctx.createGain();
      skidGain.gain.setValueAtTime(0.0001, now);
      skidGain.gain.linearRampToValueAtTime(peak * 0.65, now + 0.04);
      skidGain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      skidSrc.connect(skidFilter);
      skidFilter.connect(skidGain);
      skidGain.connect(ctx.destination);
      skidSrc.start(now, this.nextRand() * 1.4, dur + 0.04);
    }
  }

  public playHorn(
    dist: number,
    isMotorcycle: boolean,
    urgent: boolean,
    volume: number,
    muted: boolean
  ): void {
    if (muted || volume <= 0.01) return;
    const atten = this.proximityAttenuation(dist, 44);
    if (atten <= 0.01) return;
    if (!this.ensureContext() || !this.ctx) return;

    const ctx = this.ctx;
    const now = ctx.currentTime;
    const peakGain = Math.min(0.24, (isMotorcycle ? 0.14 : 0.18) * atten * volume);
    const motoBaseFreq = 445 + Math.random() * 42;

    const scheduleBlast = (startOffset: number, dur: number) => {
      const start = now + startOffset;

      if (isMotorcycle) {
        // Authentic Indonesian steel-disc motorcycle horn ("TIN! / TIN-TIN!"):
        // highpass -> metallic peaking formant -> smooth lowpass + 3 coherent harmonics + relay click
        const hp = ctx.createBiquadFilter();
        hp.type = 'highpass';
        hp.frequency.setValueAtTime(320, start);

        const formant = ctx.createBiquadFilter();
        formant.type = 'peaking';
        formant.frequency.setValueAtTime(1850, start);
        formant.Q.setValueAtTime(2.4, start);
        formant.gain.setValueAtTime(7.5, start);

        const lp = ctx.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.setValueAtTime(4200, start);
        lp.Q.setValueAtTime(0.9, start);

        const gain = ctx.createGain();
        gain.gain.setValueAtTime(0.0001, start);
        gain.gain.linearRampToValueAtTime(peakGain, start + 0.012);
        gain.gain.setValueAtTime(peakGain * 0.92, start + Math.max(0.025, dur - 0.024));
        gain.gain.exponentialRampToValueAtTime(0.0001, start + dur);

        hp.connect(formant);
        formant.connect(lp);
        lp.connect(gain);
        gain.connect(ctx.destination);

        const harmSpecs: Array<{
          type: OscillatorType;
          ratio: number;
          weight: number;
          attackDrop: boolean;
        }> = [
          { type: 'sawtooth', ratio: 1.0, weight: 0.62, attackDrop: true },
          { type: 'triangle', ratio: 2.003, weight: 0.26, attackDrop: false },
          { type: 'sawtooth', ratio: 3.01, weight: 0.14, attackDrop: false },
        ];
        for (const h of harmSpecs) {
          const osc = ctx.createOscillator();
          const hGain = ctx.createGain();
          const targetF = motoBaseFreq * h.ratio;
          osc.type = h.type;
          if (h.attackDrop) {
            osc.frequency.setValueAtTime(targetF * 1.045, start);
            osc.frequency.exponentialRampToValueAtTime(targetF, start + 0.01);
          } else {
            osc.frequency.setValueAtTime(targetF, start);
          }
          hGain.gain.setValueAtTime(h.weight, start);
          osc.connect(hGain);
          hGain.connect(hp);
          osc.start(start);
          osc.stop(start + dur + 0.02);
        }

        // Subtle electromagnetic relay click transient at horn onset
        if (this.noiseBuffer) {
          const clickSrc = ctx.createBufferSource();
          clickSrc.buffer = this.noiseBuffer;
          const clickFilter = ctx.createBiquadFilter();
          clickFilter.type = 'bandpass';
          clickFilter.frequency.setValueAtTime(2600, start);
          clickFilter.Q.setValueAtTime(2.0, start);
          const clickGain = ctx.createGain();
          clickGain.gain.setValueAtTime(peakGain * 0.32, start);
          clickGain.gain.exponentialRampToValueAtTime(0.0001, start + 0.01);
          clickSrc.connect(clickFilter);
          clickFilter.connect(clickGain);
          clickGain.connect(ctx.destination);
          clickSrc.start(start);
          clickSrc.stop(start + 0.015);
        }
        return;
      }

      // Car / Angkot warm dual-tone Klakson Keong
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(620, start);
      filter.Q.setValueAtTime(1.1, start);

      const formant = ctx.createBiquadFilter();
      formant.type = 'peaking';
      formant.frequency.setValueAtTime(1450, start);
      formant.Q.setValueAtTime(1.6, start);
      formant.gain.setValueAtTime(4.0, start);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(peakGain, start + 0.02);
      gain.gain.setValueAtTime(peakGain * 0.9, start + Math.max(0.03, dur - 0.035));
      gain.gain.exponentialRampToValueAtTime(0.0001, start + dur);

      filter.connect(formant);
      formant.connect(gain);
      gain.connect(ctx.destination);

      for (const f of [405, 508]) {
        const osc = ctx.createOscillator();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(f, start);
        osc.connect(filter);
        osc.start(start);
        osc.stop(start + dur + 0.02);
      }
    };

    if (isMotorcycle) {
      if (urgent) {
        scheduleBlast(0, 0.34);
      } else {
        scheduleBlast(0, 0.095);
        scheduleBlast(0.145, 0.125);
      }
      return;
    }

    if (urgent) {
      scheduleBlast(0, 0.42);
    } else {
      scheduleBlast(0, 0.13);
      scheduleBlast(0.18, 0.18);
    }
  }

  public playImpactCrash(volume: number, muted: boolean): void {
    if (muted || volume <= 0.01) return;
    // Play real CC0 recorded car crash SFX via SoundEngine for authentic street collision weight
    soundEngine.playCarCrashCrunch(0.72);
    if (!this.ensureContext() || !this.ctx) return;

    const ctx = this.ctx;
    const now = ctx.currentTime;

    // Brief emergency tire brake screech chirp layered over the real crash impact
    const screechOsc = ctx.createOscillator();
    const screechFilter = ctx.createBiquadFilter();
    const screechGain = ctx.createGain();
    screechOsc.type = 'sawtooth';
    screechOsc.frequency.setValueAtTime(1480, now + 0.02);
    screechOsc.frequency.exponentialRampToValueAtTime(980, now + 0.28);
    screechFilter.type = 'bandpass';
    screechFilter.frequency.value = 1280;
    screechFilter.Q.value = 5.5;
    screechGain.gain.setValueAtTime(0.0001, now + 0.02);
    screechGain.gain.linearRampToValueAtTime(0.065 * volume, now + 0.05);
    screechGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.3);
    screechOsc.connect(screechFilter);
    screechFilter.connect(screechGain);
    screechGain.connect(ctx.destination);
    screechOsc.start(now + 0.02);
    screechOsc.stop(now + 0.32);

    // 3. Short asphalt clothing/skid scrape burst
    if (this.noiseBuffer) {
      const skidSrc = ctx.createBufferSource();
      skidSrc.buffer = this.noiseBuffer;
      const skidFilter = ctx.createBiquadFilter();
      skidFilter.type = 'bandpass';
      skidFilter.frequency.value = 780;
      skidFilter.Q.value = 0.9;
      const skidGain = ctx.createGain();
      skidGain.gain.setValueAtTime(0.0001, now + 0.14);
      skidGain.gain.linearRampToValueAtTime(0.1 * volume, now + 0.2);
      skidGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.52);
      skidSrc.connect(skidFilter);
      skidFilter.connect(skidGain);
      skidGain.connect(ctx.destination);
      skidSrc.start(now + 0.14, 0.2, 0.42);
    }
  }

  public dispose(): void {
    this.disposed = true;
    const stopSafe = (node: { stop: () => void } | null) => {
      try {
        node?.stop();
      } catch {
        // ignore already stopped
      }
    };
    stopSafe(this.carOscSub);
    stopSafe(this.carOscMid);
    stopSafe(this.carOscHarm);
    stopSafe(this.carFlutterLfo);
    stopSafe(this.carTireSrc);
    stopSafe(this.motorOscA);
    stopSafe(this.motorOscB);
    stopSafe(this.motorLfo);
    stopSafe(this.motorNoiseSrc);
    stopSafe(this.brongOscA);
    stopSafe(this.brongOscB);
    stopSafe(this.brongCrackleLfo);
    stopSafe(this.envCitySrc);
    stopSafe(this.envWindSrc);
    stopSafe(this.envWindLfo);
    stopSafe(this.sirenOscA);
    stopSafe(this.sirenOscB);

    this.ctx?.close().catch(() => {});
    this.ctx = null;
    this.masterGain = null;
    this.noiseBuffer = null;
    this.carGain = null;
    this.carFilter = null;
    this.carOscSub = null;
    this.carOscMid = null;
    this.carOscHarm = null;
    this.carFlutterLfo = null;
    this.carTireGain = null;
    this.carTireFilter = null;
    this.carTireSrc = null;
    this.motorGain = null;
    this.motorFilter = null;
    this.motorOscA = null;
    this.motorOscB = null;
    this.motorLfo = null;
    this.motorLfoGain = null;
    this.motorNoiseGain = null;
    this.motorNoiseSrc = null;
    this.brongGain = null;
    this.brongFilter = null;
    this.brongShaper = null;
    this.brongOscA = null;
    this.brongOscB = null;
    this.brongCrackleLfo = null;
    this.brongCrackleGain = null;
    this.envMasterFilter = null;
    this.envCityGain = null;
    this.envCitySrc = null;
    this.envWindGain = null;
    this.envWindSrc = null;
    this.envWindLfo = null;
    this.sirenGain = null;
    this.sirenFilter = null;
    this.sirenOscA = null;
    this.sirenOscB = null;
  }
}
