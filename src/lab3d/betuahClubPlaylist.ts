export interface ClubMusicTrack {
  id: string;
  title: string;
  subtitle: string;
  src: string | null;
  isBuiltIn: boolean;
}

export const CLUB_AUDIO_MANIFEST_URL = '/audio/club/manifest.json';
export const CLUB_AUDIO_FOLDER_HINT = 'public/audio/club/';

export const BUILTIN_CLUB_TRACK: ClubMusicTrack = {
  id: 'builtin-deephouse',
  title: 'Deep House 126 BPM (Built-in)',
  subtitle: 'Procedural Club Synth',
  src: null,
  isBuiltIn: true,
};

interface ManifestTrackEntry {
  id?: string;
  title?: string;
  filename?: string;
  src?: string;
}

export interface ClubPlaylistFetchResult {
  tracks: ClubMusicTrack[];
  error: string | null;
}

export async function fetchClubPlaylistResult(): Promise<ClubPlaylistFetchResult> {
  if (typeof fetch !== 'function' || typeof window === 'undefined') {
    return { tracks: [BUILTIN_CLUB_TRACK], error: null };
  }
  const isJsdom = /jsdom/i.test(window.navigator?.userAgent ?? '');
  if (isJsdom) {
    return { tracks: [BUILTIN_CLUB_TRACK], error: null };
  }

  try {
    const res = await fetch(`${CLUB_AUDIO_MANIFEST_URL}?t=${Date.now()}`, {
      cache: 'no-store',
    });
    if (!res.ok) {
      return {
        tracks: [BUILTIN_CLUB_TRACK],
        error: `Gagal membaca daftar lagu folder (HTTP ${res.status}). Lagu bawaan tetap bisa diputar.`,
      };
    }
    const data = (await res.json()) as { tracks?: ManifestTrackEntry[] };
    const entries = Array.isArray(data?.tracks) ? data.tracks : [];
    const customTracks: ClubMusicTrack[] = [];

    for (const item of entries) {
      if (!item || typeof item.src !== 'string' || !item.src.startsWith('/audio/club/')) continue;
      const filename = typeof item.filename === 'string' ? item.filename : item.src.split('/').pop() ?? 'Custom Track';
      const title =
        typeof item.title === 'string' && item.title.trim().length > 0
          ? item.title.trim()
          : filename;
      const id =
        typeof item.id === 'string' && item.id.trim().length > 0
          ? item.id.trim()
          : `file:${filename}`;
      customTracks.push({
        id,
        title,
        subtitle: filename,
        src: item.src,
        isBuiltIn: false,
      });
    }

    return { tracks: [BUILTIN_CLUB_TRACK, ...customTracks], error: null };
  } catch {
    return {
      tracks: [BUILTIN_CLUB_TRACK],
      error: 'Tidak dapat memindai folder lagu custom saat ini. Lagu bawaan tetap tersedia.',
    };
  }
}

export async function fetchClubPlaylist(): Promise<ClubMusicTrack[]> {
  const result = await fetchClubPlaylistResult();
  return result.tracks;
}
