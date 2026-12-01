import type { WorkstationId } from '../store/workstationRegistry';

const RAW_YT_ID_REGEX = /^[a-zA-Z0-9_-]{11}$/;
const KICK_CHANNEL_REGEX = /^[a-zA-Z0-9_-]{1,40}$/;
const KICK_CLIP_REGEX = /^[a-zA-Z0-9_-]{4,64}$/;
const PC_MIRROR_ID_REGEX = /^PC-(0[1-9]|1[0-6])$/;
const KICK_RESERVED_PATHS = new Set([
  'about',
  'browse',
  'categories',
  'category',
  'clips',
  'dashboard',
  'following',
  'help',
  'login',
  'privacy',
  'register',
  'search',
  'settings',
  'signup',
  'terms',
  'transactions',
  'video',
  'videos',
]);

export type ProjectorMediaSource =
  | {
      provider: 'youtube';
      kind: 'video';
      id: string;
      key: string;
    }
  | {
      provider: 'kick';
      kind: 'channel' | 'clip';
      id: string;
      key: string;
    }
  | {
      provider: 'pc';
      kind: 'mirror';
      id: WorkstationId;
      key: `pc:${WorkstationId}`;
    };

export type ParseProjectorMediaResult =
  | { ok: true; media: ProjectorMediaSource }
  | { ok: false; reason: 'EMPTY' | 'KICK_VOD_UNSUPPORTED' | 'INVALID_URL' };

export function isKickMediaKey(key: string | null | undefined): boolean {
  return Boolean(key && key.startsWith('kick:'));
}

export function isPcMirrorMediaKey(key: string | null | undefined): boolean {
  return Boolean(key && key.startsWith('pc:'));
}

export function buildPcMirrorMediaKey(pcId: WorkstationId): `pc:${WorkstationId}` {
  return `pc:${pcId}`;
}

export function parseProjectorMediaKey(key: string | null | undefined): ProjectorMediaSource | null {
  if (!key) return null;
  const trimmed = key.trim();
  if (trimmed.startsWith('pc:')) {
    const id = trimmed.slice(3).toUpperCase();
    if (PC_MIRROR_ID_REGEX.test(id)) {
      const pcId = id as WorkstationId;
      return { provider: 'pc', kind: 'mirror', id: pcId, key: `pc:${pcId}` };
    }
    return null;
  }
  if (trimmed.startsWith('kick:channel:')) {
    const id = trimmed.slice('kick:channel:'.length);
    if (KICK_CHANNEL_REGEX.test(id) && !KICK_RESERVED_PATHS.has(id.toLowerCase())) {
      return { provider: 'kick', kind: 'channel', id, key: `kick:channel:${id}` };
    }
    return null;
  }
  if (trimmed.startsWith('kick:clip:')) {
    const id = trimmed.slice('kick:clip:'.length);
    if (KICK_CLIP_REGEX.test(id)) {
      return { provider: 'kick', kind: 'clip', id, key: `kick:clip:${id}` };
    }
    return null;
  }
  if (RAW_YT_ID_REGEX.test(trimmed)) {
    return { provider: 'youtube', kind: 'video', id: trimmed, key: trimmed };
  }
  return null;
}

/**
 * Parses a YouTube or Kick.com URL (or already-encoded media key / raw YouTube ID)
 * into a safe allowlisted ProjectorMediaSource.
 */
export function parseProjectorMedia(input: string): ParseProjectorMediaResult {
  const trimmed = input.trim();
  if (!trimmed) return { ok: false, reason: 'EMPTY' };

  const existingKey = parseProjectorMediaKey(trimmed);
  if (existingKey) {
    return { ok: true, media: existingKey };
  }

  const ytId = parseYouTubeVideoId(trimmed);
  if (ytId) {
    return {
      ok: true,
      media: { provider: 'youtube', kind: 'video', id: ytId, key: ytId },
    };
  }

  const candidate = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  let url: URL;
  try {
    url = new URL(candidate);
  } catch {
    return { ok: false, reason: 'INVALID_URL' };
  }

  const host = url.hostname.replace(/^www\./i, '').toLowerCase();
  if (host === 'kick.com' || host === 'm.kick.com' || host === 'player.kick.com') {
    const parts = url.pathname.split('/').filter(Boolean);
    const clipParam = url.searchParams.get('clip')?.trim();

    if (clipParam && KICK_CLIP_REGEX.test(clipParam)) {
      return {
        ok: true,
        media: {
          provider: 'kick',
          kind: 'clip',
          id: clipParam,
          key: `kick:clip:${clipParam}`,
        },
      };
    }

    // player.kick.com/clips/<clipId> or kick.com/<channel>/clips/<clipId>
    if (parts[0]?.toLowerCase() === 'clips' && parts[1] && KICK_CLIP_REGEX.test(parts[1])) {
      return {
        ok: true,
        media: {
          provider: 'kick',
          kind: 'clip',
          id: parts[1],
          key: `kick:clip:${parts[1]}`,
        },
      };
    }
    if (parts[1]?.toLowerCase() === 'clips' && parts[2] && KICK_CLIP_REGEX.test(parts[2])) {
      return {
        ok: true,
        media: {
          provider: 'kick',
          kind: 'clip',
          id: parts[2],
          key: `kick:clip:${parts[2]}`,
        },
      };
    }

    // Kick VOD links (/video/<id> or /<channel>/videos/<id>) cannot be embedded via player.kick.com
    if (
      parts[0]?.toLowerCase() === 'video' ||
      parts[0]?.toLowerCase() === 'videos' ||
      parts[1]?.toLowerCase() === 'videos' ||
      parts[1]?.toLowerCase() === 'video'
    ) {
      return { ok: false, reason: 'KICK_VOD_UNSUPPORTED' };
    }

    // Live channel: kick.com/<channel> or player.kick.com/<channel>
    if (parts.length === 1) {
      const channel = parts[0];
      if (KICK_CHANNEL_REGEX.test(channel) && !KICK_RESERVED_PATHS.has(channel.toLowerCase())) {
        return {
          ok: true,
          media: {
            provider: 'kick',
            kind: 'channel',
            id: channel,
            key: `kick:channel:${channel}`,
          },
        };
      }
    }
  }

  return { ok: false, reason: 'INVALID_URL' };
}

export function buildKickEmbedUrl(
  kind: 'channel' | 'clip',
  id: string,
  muted = false
): string {
  const safeId = encodeURIComponent(id);
  const base =
    kind === 'clip'
      ? `https://player.kick.com/clips/${safeId}`
      : `https://player.kick.com/${safeId}`;
  return `${base}?autoplay=true&muted=${muted ? 'true' : 'false'}`;
}

export function buildProjectorEmbedUrl(
  mediaKey: string,
  muted = false,
  startSeconds = 0
): string {
  const parsed = parseProjectorMediaKey(mediaKey);
  if (!parsed || parsed.provider === 'pc') return '';
  if (parsed.provider === 'kick') {
    return buildKickEmbedUrl(parsed.kind, parsed.id, muted);
  }
  return buildYouTubeEmbedUrl(parsed.id, muted, startSeconds);
}

/**
 * Extracts an 11-character YouTube video ID from standard watch, short, shorts, live, or embed URLs,
 * or directly from a raw 11-character video ID.
 */
export function parseYouTubeVideoId(input: string): string | null {
  const trimmed = input.trim();
  if (!trimmed) return null;

  if (RAW_YT_ID_REGEX.test(trimmed)) {
    return trimmed;
  }

  const candidate = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  let url: URL;
  try {
    url = new URL(candidate);
  } catch {
    return null;
  }

  const host = url.hostname.replace(/^www\./i, '').toLowerCase();
  let id: string | null = null;

  if (host === 'youtu.be') {
    id = url.pathname.split('/').filter(Boolean)[0] ?? null;
  } else if (
    host === 'youtube.com' ||
    host === 'm.youtube.com' ||
    host === 'music.youtube.com' ||
    host === 'youtube-nocookie.com'
  ) {
    if (url.pathname === '/watch') {
      id = url.searchParams.get('v');
    } else {
      const parts = url.pathname.split('/').filter(Boolean);
      if (parts.length >= 2 && ['embed', 'shorts', 'live', 'v'].includes(parts[0])) {
        id = parts[1];
      }
    }
  }

  return id && RAW_YT_ID_REGEX.test(id) ? id : null;
}

export function buildYouTubeEmbedUrl(
  videoId: string,
  muted = false,
  startSeconds = 0
): string {
  const params = [
    'autoplay=1',
    `mute=${muted ? 1 : 0}`,
    'rel=0',
    'modestbranding=1',
    'playsinline=1',
    'iv_load_policy=3',
    'enablejsapi=1',
  ];

  if (Number.isFinite(startSeconds) && Math.floor(startSeconds) >= 2) {
    params.push(`start=${Math.floor(startSeconds)}`);
  }

  if (
    typeof window !== 'undefined' &&
    window.location?.origin &&
    /^https?:\/\//i.test(window.location.origin)
  ) {
    params.push(`origin=${encodeURIComponent(window.location.origin)}`);
  }

  return `https://www.youtube.com/embed/${videoId}?${params.join('&')}`;
}
