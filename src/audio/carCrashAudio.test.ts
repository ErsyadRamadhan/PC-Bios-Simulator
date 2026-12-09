import { describe, expect, it, vi } from 'vitest';
import {
  CAR_CRASH_AUDIO_URLS,
  VEHICLE_ENGINE_AUDIO_URLS,
  WASTED_SOUND_URL,
  findAudioBufferOnsetSec,
  soundEngine,
} from './soundEngine';

const publicCrashMp3s = import.meta.glob('/public/audio/sfx/*.mp3');

describe('Open-source CC0 Car Crash Audio', () => {
  it('bundles all 4 verified CC0 car crash MP3 clips in public/audio/sfx/', () => {
    const bundledKeys = new Set(Object.keys(publicCrashMp3s));
    const urls = Object.values(CAR_CRASH_AUDIO_URLS);
    expect(urls.length).toBe(4);
    for (const url of urls) {
      expect(bundledKeys.has(`/public${url}`)).toBe(true);
    }
    expect(bundledKeys.has(`/public${WASTED_SOUND_URL}`)).toBe(true);

    const engineUrls = Object.values(VEHICLE_ENGINE_AUDIO_URLS);
    expect(engineUrls.length).toBe(4);
    for (const url of engineUrls) {
      expect(bundledKeys.has(`/public${url}`)).toBe(true);
    }
  });

  it('trims leading silence accurately with safe pre-roll so field recordings hit on frame 0', () => {
    const sampleRate = 48000;
    const pcm = new Float32Array(sampleRate * 2); // 2 seconds
    // Impact transient starts at 0.75s
    const hitIdx = Math.floor(0.75 * sampleRate);
    pcm[hitIdx] = 0.62;
    pcm[hitIdx + 1] = -0.58;

    const onset = findAudioBufferOnsetSec(pcm, sampleRate, 0.04, 0.01);
    expect(onset).toBeCloseTo(0.74, 3);

    // Transient right at start should never return negative offset
    const immediate = new Float32Array(1000);
    immediate[10] = 0.5;
    expect(findAudioBufferOnsetSec(immediate, sampleRate, 0.04, 0.01)).toBe(0);

    // Empty / silent buffer returns 0 safely
    expect(findAudioBufferOnsetSec(new Float32Array(256), sampleRate)).toBe(0);
  });

  it('plays car crash crunch safely in JSDOM/headless environments without throwing', () => {
    expect(() => {
      soundEngine.playCarCrashCrunch(0.25);
      soundEngine.playCarCrashCrunch(0.6);
      soundEngine.playCarCrashCrunch(0.95);
      soundEngine.playWastedSound();
    }).not.toThrow();
  });

  it('preloads crash, wasted, and engine audio in a real browser userAgent without infinite ensureContext recursion and drives dual-layer engine loops cleanly', () => {
    const internal = soundEngine as unknown as {
      ctx: AudioContext | null;
      carCrashPreloadStarted: boolean;
      wastedPreloadStarted: boolean;
      enginePreloadStarted: boolean;
      engineSamples: Record<string, AudioBuffer>;
    };
    const prevCtx = internal.ctx;
    const prevCrashStarted = internal.carCrashPreloadStarted;
    const prevWastedStarted = internal.wastedPreloadStarted;
    const prevEngineStarted = internal.enginePreloadStarted;
    const prevEngineSamples = { ...internal.engineSamples };
    const prevAudioContext = window.AudioContext;
    const prevFetch = globalThis.fetch;

    const makeParam = () => ({
      value: 0,
      setValueAtTime: vi.fn(),
      linearRampToValueAtTime: vi.fn(),
      exponentialRampToValueAtTime: vi.fn(),
      setTargetAtTime: vi.fn(),
    });

    const createdSources: Array<{
      loop: boolean;
      loopStart: number;
      loopEnd: number;
      start: ReturnType<typeof vi.fn>;
      stop: ReturnType<typeof vi.fn>;
    }> = [];

    class StubAudioContext {
      state: AudioContextState = 'running';
      currentTime = 0;
      sampleRate = 44100;
      destination = {} as AudioDestinationNode;
      resume = vi.fn().mockResolvedValue(undefined);
      decodeAudioData = vi.fn().mockResolvedValue(null);
      createOscillator = vi.fn(() => ({
        type: 'sine',
        frequency: makeParam(),
        connect: vi.fn(),
        disconnect: vi.fn(),
        start: vi.fn(),
        stop: vi.fn(),
      }));
      createGain = vi.fn(() => ({
        gain: makeParam(),
        connect: vi.fn(),
        disconnect: vi.fn(),
      }));
      createBiquadFilter = vi.fn(() => ({
        type: 'lowpass',
        frequency: makeParam(),
        Q: makeParam(),
        connect: vi.fn(),
        disconnect: vi.fn(),
      }));
      createBuffer = vi.fn((_ch: number, len: number) => ({
        duration: len / 44100,
        getChannelData: () => new Float32Array(len),
      }));
      createBufferSource = vi.fn(() => {
        const src = {
          buffer: null,
          loop: false,
          loopStart: 0,
          loopEnd: 0,
          playbackRate: makeParam(),
          connect: vi.fn(),
          disconnect: vi.fn(),
          start: vi.fn(),
          stop: vi.fn(),
        };
        createdSources.push(src);
        return src;
      });
    }

    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      arrayBuffer: async () => new ArrayBuffer(0),
    });

    const uaSpy = vi
      .spyOn(window.navigator, 'userAgent', 'get')
      .mockReturnValue(
        'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36'
      );

    try {
      internal.ctx = null;
      internal.carCrashPreloadStarted = false;
      internal.wastedPreloadStarted = false;
      internal.enginePreloadStarted = false;
      internal.engineSamples = {};
      (window as unknown as { AudioContext: unknown }).AudioContext = StubAudioContext;
      globalThis.fetch = fetchMock as unknown as typeof fetch;

      expect(() => {
        soundEngine.playPowerClick(true);
        soundEngine.playCarCrashCrunch(0.8);
      }).not.toThrow();

      // 4 car crash MP3s + 1 GTA wasted MP3 + 4 vehicle engine loops = 9 fetches, triggered once
      expect(fetchMock).toHaveBeenCalledTimes(9);
      expect(internal.carCrashPreloadStarted).toBe(true);
      expect(internal.wastedPreloadStarted).toBe(true);
      expect(internal.enginePreloadStarted).toBe(true);

      // Inject decoded engine loop buffers and verify dual-layer gapless looping for both car & motorcycle
      const fakeBuf = { duration: 2.76 } as AudioBuffer;
      internal.engineSamples = {
        car_idle: fakeBuf,
        car_rev: { duration: 2.46 } as AudioBuffer,
        bike_idle: fakeBuf,
        bike_rev: fakeBuf,
      };
      createdSources.length = 0;

      soundEngine.updateCarEngine(true, 0.55, true);
      expect(createdSources.length).toBe(2);
      expect(createdSources[0].loop).toBe(true);
      expect(createdSources[0].loopStart).toBeCloseTo(0.18, 2);
      expect(createdSources[0].loopEnd).toBeGreaterThan(2.0);

      soundEngine.updateBikeEngine(true, 0.72, false);
      expect(createdSources.length).toBe(4);
      expect(createdSources[2].loop).toBe(true);
      expect(createdSources[3].loop).toBe(true);

      soundEngine.updateBikeEngine(false, 0, false);
      expect(createdSources[2].stop).toHaveBeenCalled();
      expect(createdSources[3].stop).toHaveBeenCalled();
    } finally {
      soundEngine.updateCarEngine(false, 0, false);
      uaSpy.mockRestore();
      internal.ctx = prevCtx;
      internal.carCrashPreloadStarted = prevCrashStarted;
      internal.wastedPreloadStarted = prevWastedStarted;
      internal.enginePreloadStarted = prevEngineStarted;
      internal.engineSamples = prevEngineSamples;
      (window as unknown as { AudioContext: unknown }).AudioContext = prevAudioContext;
      globalThis.fetch = prevFetch;
    }
  });

  it('routes high-energy vehicle audio through the master DynamicsCompressor safety limiter when supported', () => {
    const internal = soundEngine as unknown as {
      ctx: AudioContext | null;
      masterLimiter: DynamicsCompressorNode | null;
      masterLimiterCtx: AudioContext | null;
      getMasterOutput: (ctx: AudioContext) => AudioNode;
    };
    const prevLimiter = internal.masterLimiter;
    const prevLimiterCtx = internal.masterLimiterCtx;
    const makeParam = () => ({ setValueAtTime: vi.fn() });
    const mockComp = {
      threshold: makeParam(),
      knee: makeParam(),
      ratio: makeParam(),
      attack: makeParam(),
      release: makeParam(),
      connect: vi.fn(),
    };
    const mockCtx = {
      currentTime: 0,
      destination: { kind: 'dest' },
      createDynamicsCompressor: vi.fn(() => mockComp),
    } as unknown as AudioContext;

    try {
      const out = internal.getMasterOutput(mockCtx);
      expect(out).toBe(mockComp);
      expect(mockComp.threshold.setValueAtTime).toHaveBeenCalledWith(-2, 0);
      expect(mockComp.ratio.setValueAtTime).toHaveBeenCalledWith(12, 0);
      expect(mockComp.connect).toHaveBeenCalledWith(mockCtx.destination);
    } finally {
      internal.masterLimiter = prevLimiter;
      internal.masterLimiterCtx = prevLimiterCtx;
    }
  });
});
