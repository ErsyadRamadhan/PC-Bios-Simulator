export type BetuahTvMode = 'CHANNEL' | 'YOUTUBE' | 'VIDEO';

export interface BetuahTvChannel {
  id: string;
  number: number;
  name: string;
  src: string;
}

export interface BetuahTvYoutubePreset {
  id: string;
  label: string;
  url: string;
  mediaKey: string;
}

export const BETUAH_TV_CHANNELS: readonly BetuahTvChannel[] = [
  { id: 'ch-1', number: 1, name: 'CH 01 - Channel 1', src: '/videos/tv/channel1.mp4' },
  { id: 'ch-2', number: 2, name: 'CH 02 - Channel 2', src: '/videos/tv/channel2.mp4' },
  { id: 'ch-3', number: 3, name: 'CH 03 - Channel 3', src: '/videos/tv/channel3.mp4' },
  { id: 'ch-4', number: 4, name: 'CH 04 - Channel 4', src: '/videos/tv/channel4.mp4' },
];

export const BETUAH_TV_YOUTUBE_PRESETS: readonly BetuahTvYoutubePreset[] = [
  {
    id: 'lofi-warmindo',
    label: 'Lofi Beats 24/7',
    url: 'https://www.youtube.com/watch?v=jfKfPfyJRdk',
    mediaKey: 'jfKfPfyJRdk',
  },
  {
    id: 'bandung-chill',
    label: 'Acoustic Cafe Chill',
    url: 'https://www.youtube.com/watch?v=4xDzrJKXOOY',
    mediaKey: '4xDzrJKXOOY',
  },
];

/**
 * Validates and normalizes direct HTML5 video URLs for Betuah TV.
 * Allows http(s) URLs and local site-relative /videos/... paths.
 * Blocks javascript:, data:, file:, and malformed URLs.
 */
export function sanitizeDirectVideoUrl(rawInput: string): string | null {
  const trimmed = rawInput.trim();
  if (!trimmed || trimmed.length > 2048) return null;
  if (trimmed.startsWith('/')) {
    if (trimmed.startsWith('//')) return null;
    if (/[\s"'<>]/.test(trimmed)) return null;
    return trimmed;
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return null;
    }
    return parsed.toString();
  } catch {
    return null;
  }
}

export function isLocalBlobVideoUrl(src: string | null | undefined): boolean {
  return typeof src === 'string' && src.startsWith('blob:');
}
