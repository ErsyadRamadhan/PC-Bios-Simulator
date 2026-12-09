import { describe, expect, it, vi } from 'vitest';
import {
  CAR_CRASH_AUDIO_URLS,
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

  it('preloads crash and wasted audio in a real browser userAgent without infinite ensureContext recursion', () => {
    const internal = soundEngine as unknown as {
      ctx: AudioContext | null;
      carCrashPreloadStarted: boolean;
      wastedPreloadStarted: boolean;
    };
    const prevCtx = internal.ctx;
    const prevCrashStarted = internal.carCrashPreloadStarted;
    const prevWastedStarted = internal.wastedPreloadStarted;
    const prevAudioContext = window.AudioContext;
    const prevFetch = globalThis.fetch;

    const makeParam = () => ({
      value: 0,
      setValueAtTime: vi.fn(),
      linearRampToValueAtTime: vi.fn(),
      exponentialRampToValueAtTime: vi.fn(),
      setTargetAtTime: vi.fn(),
    });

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
        start: vi.fn(),
        stop: vi.fn(),
      }));
      createGain = vi.fn(() => ({
        gain: makeParam(),
        connect: vi.fn(),
      }));
      createBiquadFilter = vi.fn(() => ({
        type: 'lowpass',
        frequency: makeParam(),
        Q: makeParam(),
        connect: vi.fn(),
      }));
      createBuffer = vi.fn((_ch: number, len: number) => ({
        getChannelData: () => new Float32Array(len),
      }));
      createBufferSource = vi.fn(() => ({
        buffer: null,
        playbackRate: makeParam(),
        connect: vi.fn(),
        start: vi.fn(),
        stop: vi.fn(),
      }));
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
      (window as unknown as { AudioContext: unknown }).AudioContext = StubAudioContext;
      globalThis.fetch = fetchMock as unknown as typeof fetch;

      expect(() => {
        soundEngine.playPowerClick(true);
        soundEngine.playCarCrashCrunch(0.8);
      }).not.toThrow();

      // 4 car crash MP3s + 1 GTA wasted MP3 = 5 fetches, triggered exactly once
      expect(fetchMock).toHaveBeenCalledTimes(5);
      expect(internal.carCrashPreloadStarted).toBe(true);
      expect(internal.wastedPreloadStarted).toBe(true);
    } finally {
      uaSpy.mockRestore();
      internal.ctx = prevCtx;
      internal.carCrashPreloadStarted = prevCrashStarted;
      internal.wastedPreloadStarted = prevWastedStarted;
      (window as unknown as { AudioContext: unknown }).AudioContext = prevAudioContext;
      globalThis.fetch = prevFetch;
    }
  });
});
