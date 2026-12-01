import * as THREE from 'three';
import { isKickMediaKey, isPcMirrorMediaKey } from './youtubeUtils';

export interface BeamColorFrame {
  left: [number, number, number];
  center: [number, number, number];
  right: [number, number, number];
  dominant: [number, number, number];
  brightness: number;
}

export interface ProjectorBeamSample {
  leftColor: THREE.Color;
  centerColor: THREE.Color;
  rightColor: THREE.Color;
  dominantColor: THREE.Color;
  pulseIntensity: number;
}

const STANDBY_RGB: [number, number, number] = [0.06, 0.28, 1.0];
const STANDBY_DOMINANT_RGB: [number, number, number] = [0.1, 0.36, 1.0];

export function getStandbyPalette(): BeamColorFrame {
  return {
    left: [...STANDBY_RGB],
    center: [...STANDBY_RGB],
    right: [...STANDBY_RGB],
    dominant: [...STANDBY_DOMINANT_RGB],
    brightness: 1.0,
  };
}

function clamp01(v: number): number {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

function boostOpticalRgb(r: number, g: number, b: number): [number, number, number] {
  const maxC = Math.max(r, g, b);
  const minC = Math.min(r, g, b);
  const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  // Slightly boost chroma so projected colors read vividly in additive volumetric light
  const satBoost = 1.28;
  let br = lum + (r - lum) * satBoost;
  let bg = lum + (g - lum) * satBoost;
  let bb = lum + (b - lum) * satBoost;

  // Lift very dark frames just enough to stay legible as optical light
  const peak = Math.max(br, bg, bb);
  if (peak > 0.01 && peak < 0.42) {
    const scale = 0.42 / peak;
    br *= scale;
    bg *= scale;
    bb *= scale;
  } else if (peak <= 0.01 && maxC === minC) {
    return [0.42, 0.48, 0.56];
  }

  return [clamp01(br), clamp01(bg), clamp01(bb)];
}

/**
 * Extracts Left / Center / Right horizontal optical colors from a video frame RGBA buffer,
 * skipping top/bottom 15% black letterbox bars and weighting saturated/luminous pixels higher.
 */
export function extractPaletteFromPixels(
  rgba: Uint8ClampedArray,
  width: number,
  height: number
): BeamColorFrame {
  if (width <= 0 || height <= 0 || rgba.length < width * height * 4) {
    return getStandbyPalette();
  }

  const yStart = Math.floor(height * 0.15);
  const yEnd = Math.max(yStart + 1, Math.ceil(height * 0.85));

  const zoneR = [0, 0, 0];
  const zoneG = [0, 0, 0];
  const zoneB = [0, 0, 0];
  const zoneW = [0, 0, 0];

  let lumSum = 0;
  let sampleCount = 0;

  for (let y = yStart; y < yEnd; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const idx = (y * width + x) * 4;
      const r = rgba[idx] / 255;
      const g = rgba[idx + 1] / 255;
      const b = rgba[idx + 2] / 255;

      const maxC = Math.max(r, g, b);
      const minC = Math.min(r, g, b);
      const sat = maxC > 0 ? (maxC - minC) / maxC : 0;
      const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
      const weight = 0.25 + sat * 1.8 + lum * 0.6;

      const zone = Math.min(2, Math.floor((x / width) * 3));
      zoneR[zone] += r * weight;
      zoneG[zone] += g * weight;
      zoneB[zone] += b * weight;
      zoneW[zone] += weight;

      lumSum += lum;
      sampleCount += 1;
    }
  }

  const normalizeZone = (z: number): [number, number, number] => {
    const w = zoneW[z];
    if (w <= 0) return [...STANDBY_RGB];
    return boostOpticalRgb(zoneR[z] / w, zoneG[z] / w, zoneB[z] / w);
  };

  const left = normalizeZone(0);
  const center = normalizeZone(1);
  const right = normalizeZone(2);

  const totalW = zoneW[0] + zoneW[1] + zoneW[2];
  const dominant: [number, number, number] =
    totalW > 0
      ? boostOpticalRgb(
          (zoneR[0] + zoneR[1] + zoneR[2]) / totalW,
          (zoneG[0] + zoneG[1] + zoneG[2]) / totalW,
          (zoneB[0] + zoneB[1] + zoneB[2]) / totalW
        )
      : [...STANDBY_RGB];

  const avgLum = sampleCount > 0 ? lumSum / sampleCount : 0.65;
  const brightness = clamp01(0.72 + avgLum * 0.55);

  return { left, center, right, dominant, brightness };
}

function hslToRgb(hDeg: number, s: number, l: number): [number, number, number] {
  const h = ((hDeg % 360) + 360) % 360;
  const c = (1 - Math.abs(2 * l - 1)) * s;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = l - c / 2;
  let r = 0;
  let g = 0;
  let b = 0;
  if (h < 60) {
    r = c;
    g = x;
  } else if (h < 120) {
    r = x;
    g = c;
  } else if (h < 180) {
    g = c;
    b = x;
  } else if (h < 240) {
    g = x;
    b = c;
  } else if (h < 300) {
    r = x;
    b = c;
  } else {
    r = c;
    b = x;
  }
  return [clamp01(r + m), clamp01(g + m), clamp01(b + m)];
}

/**
 * Deterministic 3-frame fallback palette seeded from the YouTube videoId
 * used immediately before thumbnails resolve or in offline/headless environments.
 */
export function buildFallbackVideoPalette(videoId: string): BeamColorFrame[] {
  let seed = 2166136261;
  for (let i = 0; i < videoId.length; i += 1) {
    seed ^= videoId.charCodeAt(i);
    seed = Math.imul(seed, 16777619);
  }
  const baseHue = Math.abs(seed) % 360;
  const frames: BeamColorFrame[] = [];

  for (let f = 0; f < 3; f += 1) {
    const h0 = (baseHue + f * 48) % 360;
    const h1 = (h0 + 38) % 360;
    const h2 = (h0 + 115) % 360;
    const left = hslToRgb(h0, 0.78, 0.56);
    const center = hslToRgb(h1, 0.72, 0.62);
    const right = hslToRgb(h2, 0.76, 0.54);
    const dominant = boostOpticalRgb(
      (left[0] + center[0] * 1.4 + right[0]) / 3.4,
      (left[1] + center[1] * 1.4 + right[1]) / 3.4,
      (left[2] + center[2] * 1.4 + right[2]) / 3.4
    );
    frames.push({
      left,
      center,
      right,
      dominant,
      brightness: 0.96 + (f === 1 ? 0.08 : 0),
    });
  }

  return frames;
}

export class ProjectorBeamSampler {
  private cache = new Map<string, BeamColorFrame[]>();
  private activeVideoId: string | null = null;
  private activeLoadToken = 0;
  private disposed = false;

  private readonly leftColor = new THREE.Color(...STANDBY_RGB);
  private readonly centerColor = new THREE.Color(...STANDBY_RGB);
  private readonly rightColor = new THREE.Color(...STANDBY_RGB);
  private readonly dominantColor = new THREE.Color(...STANDBY_DOMINANT_RGB);

  private readonly targetLeft = new THREE.Color();
  private readonly targetCenter = new THREE.Color();
  private readonly targetRight = new THREE.Color();
  private readonly targetDom = new THREE.Color();

  setVideoId(videoId: string | null): void {
    if (videoId === this.activeVideoId) return;
    this.activeVideoId = videoId;
    this.activeLoadToken += 1;

    if (!videoId) return;

    if (!this.cache.has(videoId)) {
      if (isPcMirrorMediaKey(videoId)) {
        this.cache.set(videoId, [
          {
            left: [0.35, 0.58, 0.98],
            center: [0.58, 0.76, 1.0],
            right: [0.35, 0.58, 0.98],
            dominant: [0.46, 0.68, 1.0],
            brightness: 1.0,
          },
        ]);
      } else {
        this.cache.set(videoId, buildFallbackVideoPalette(videoId));
      }
    }

    if (!isKickMediaKey(videoId) && !isPcMirrorMediaKey(videoId)) {
      this.fetchYouTubeThumbPalettes(videoId, this.activeLoadToken);
    }
  }

  private fetchYouTubeThumbPalettes(videoId: string, token: number): void {
    if (typeof Image === 'undefined' || typeof document === 'undefined') return;
    const isJsdom =
      typeof navigator !== 'undefined' && /jsdom/i.test(navigator.userAgent || '');
    if (isJsdom) return;

    const urls = [
      `https://i.ytimg.com/vi/${videoId}/1.jpg`,
      `https://i.ytimg.com/vi/${videoId}/2.jpg`,
      `https://i.ytimg.com/vi/${videoId}/3.jpg`,
      `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`,
    ];

    const collected: Array<{ order: number; frame: BeamColorFrame }> = [];

    urls.forEach((url, order) => {
      try {
        const img = new Image();
        img.crossOrigin = 'anonymous';
        img.onload = () => {
          if (this.disposed || token !== this.activeLoadToken) return;
          try {
            const w = 24;
            const h = 16;
            const canvas = document.createElement('canvas');
            canvas.width = w;
            canvas.height = h;
            const ctx = canvas.getContext('2d');
            if (!ctx) return;
            ctx.drawImage(img, 0, 0, w, h);
            const data = ctx.getImageData(0, 0, w, h).data;
            const frame = extractPaletteFromPixels(data, w, h);
            collected.push({ order, frame });
            collected.sort((a, b) => a.order - b.order);
            this.cache.set(
              videoId,
              collected.map((c) => c.frame)
            );
          } catch {
            // Tainted canvas or offline fallback; keep deterministic palette
          }
        };
        img.src = url;
      } catch {
        // Ignore image loader errors in constrained runtimes
      }
    });
  }

  sampleAt(nowMs: number, hasVideo: boolean): ProjectorBeamSample {
    const tSec = nowMs * 0.001;

    if (!hasVideo || !this.activeVideoId) {
      this.targetLeft.setRGB(...STANDBY_RGB);
      this.targetCenter.setRGB(...STANDBY_RGB);
      this.targetRight.setRGB(...STANDBY_RGB);
      this.targetDom.setRGB(...STANDBY_DOMINANT_RGB);

      this.leftColor.lerp(this.targetLeft, 0.14);
      this.centerColor.lerp(this.targetCenter, 0.14);
      this.rightColor.lerp(this.targetRight, 0.14);
      this.dominantColor.lerp(this.targetDom, 0.14);

      return {
        leftColor: this.leftColor,
        centerColor: this.centerColor,
        rightColor: this.rightColor,
        dominantColor: this.dominantColor,
        pulseIntensity: 1.0,
      };
    }

    const frames = this.cache.get(this.activeVideoId) ?? buildFallbackVideoPalette(this.activeVideoId);
    const count = frames.length;
    const cyclePos = (tSec / 4.5) % count;
    const idxA = Math.floor(cyclePos);
    const idxB = (idxA + 1) % count;
    const rawFrac = cyclePos - idxA;
    // Smoothstep crossfade between video storyboard frames
    const fade = rawFrac * rawFrac * (3 - 2 * rawFrac);

    const a = frames[idxA];
    const b = frames[idxB];

    const mixTriplet = (ca: [number, number, number], cb: [number, number, number]): [number, number, number] => [
      ca[0] + (cb[0] - ca[0]) * fade,
      ca[1] + (cb[1] - ca[1]) * fade,
      ca[2] + (cb[2] - ca[2]) * fade,
    ];

    const l = mixTriplet(a.left, b.left);
    const c = mixTriplet(a.center, b.center);
    const r = mixTriplet(a.right, b.right);
    const d = mixTriplet(a.dominant, b.dominant);

    // Subtle organic video motion modulation (simulates lively scene cuts & exposure flicker)
    const shimmerL = 0.94 + 0.06 * Math.sin(tSec * 2.1 + 0.4);
    const shimmerC = 0.95 + 0.05 * Math.sin(tSec * 2.9 + 1.7);
    const shimmerR = 0.94 + 0.06 * Math.sin(tSec * 2.4 + 3.1);

    this.targetLeft.setRGB(clamp01(l[0] * shimmerL), clamp01(l[1] * shimmerL), clamp01(l[2] * shimmerL));
    this.targetCenter.setRGB(clamp01(c[0] * shimmerC), clamp01(c[1] * shimmerC), clamp01(c[2] * shimmerC));
    this.targetRight.setRGB(clamp01(r[0] * shimmerR), clamp01(r[1] * shimmerR), clamp01(r[2] * shimmerR));
    this.targetDom.setRGB(clamp01(d[0]), clamp01(d[1]), clamp01(d[2]));

    this.leftColor.lerp(this.targetLeft, 0.16);
    this.centerColor.lerp(this.targetCenter, 0.16);
    this.rightColor.lerp(this.targetRight, 0.16);
    this.dominantColor.lerp(this.targetDom, 0.16);

    const frameBright = a.brightness + (b.brightness - a.brightness) * fade;
    const motionPulse = 0.94 + 0.07 * Math.sin(tSec * 1.9) + 0.04 * Math.sin(tSec * 5.7);

    return {
      leftColor: this.leftColor,
      centerColor: this.centerColor,
      rightColor: this.rightColor,
      dominantColor: this.dominantColor,
      pulseIntensity: clamp01(frameBright * motionPulse * 0.85 + 0.15) * 1.08,
    };
  }

  dispose(): void {
    this.disposed = true;
    this.activeLoadToken += 1;
    this.cache.clear();
  }
}
