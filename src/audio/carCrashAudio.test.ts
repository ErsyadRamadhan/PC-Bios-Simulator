import { describe, expect, it } from 'vitest';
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
});
