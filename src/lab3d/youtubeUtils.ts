const RAW_YT_ID_REGEX = /^[a-zA-Z0-9_-]{11}$/;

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
