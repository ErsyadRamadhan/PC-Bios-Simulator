import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  buildKickEmbedUrl,
  buildYouTubeEmbedUrl,
  parseProjectorMediaKey,
} from '../../lab3d/youtubeUtils';
import { useLabStore } from '../../store';

/**
 * Live 3D screen surface projected onto the Betuah Lantai 2 Wall TV via CSS3D
 * whenever YouTube, Kick.com, or a custom/local Video is active.
 */
export function BetuahTvScreenSurface() {
  const activeLocation = useLabStore((s) => s.activeLocation);
  const betuahInClub = useLabStore((s) => s.betuahInClub);
  const poweredOn = useLabStore((s) => s.betuahTvPoweredOn);
  const mode = useLabStore((s) => s.betuahTvMode);
  const mediaId = useLabStore((s) => s.betuahTvMediaId);
  const videoSrc = useLabStore((s) => s.betuahTvVideoSrc);
  const mediaTitle = useLabStore((s) => s.betuahTvMediaTitle);
  const startedAt = useLabStore((s) => s.betuahTvStartedAt);
  const muted = useLabStore((s) => s.betuahTvMuted);
  const volume = useLabStore((s) => s.betuahTvVolume);
  const audioMuted = useLabStore((s) => s.audioMuted);
  const audioVolume = useLabStore((s) => s.audioVolume);

  const iframeRef = useRef<HTMLIFrameElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [videoError, setVideoError] = useState(false);
  const [osdVisible, setOsdVisible] = useState(false);
  const hasMountedRef = useRef(false);

  const effectiveMuted = muted || audioMuted || volume === 0;
  const effectiveVolume = Math.round(
    Math.max(0, Math.min(100, volume * Math.max(0, Math.min(1, audioVolume))))
  );

  const parsedYoutubeOrKick = useMemo(
    () => (mode === 'YOUTUBE' ? parseProjectorMediaKey(mediaId) : null),
    [mediaId, mode]
  );

  const syncYoutubeVolume = useCallback(() => {
    const win = iframeRef.current?.contentWindow;
    if (!win || !parsedYoutubeOrKick || parsedYoutubeOrKick.provider !== 'youtube') return;
    try {
      win.postMessage(
        JSON.stringify({ event: 'command', func: 'setVolume', args: [effectiveVolume] }),
        '*'
      );
      win.postMessage(
        JSON.stringify({
          event: 'command',
          func: effectiveMuted ? 'mute' : 'unMute',
          args: [],
        }),
        '*'
      );
    } catch {
      // ignore cross-origin postMessage restrictions
    }
  }, [effectiveMuted, effectiveVolume, parsedYoutubeOrKick]);

  useEffect(() => {
    syncYoutubeVolume();
    const vid = videoRef.current;
    if (vid) {
      vid.muted = effectiveMuted;
      vid.volume = effectiveVolume / 100;
    }
    if (!hasMountedRef.current) {
      hasMountedRef.current = true;
      return;
    }
    setOsdVisible(true);
    const id = window.setTimeout(() => setOsdVisible(false), 1600);
    return () => window.clearTimeout(id);
  }, [effectiveMuted, effectiveVolume, syncYoutubeVolume]);

  useEffect(() => {
    setVideoError(false);
  }, [videoSrc, mode]);

  const startSeconds = useMemo(() => {
    if (!startedAt || !parsedYoutubeOrKick || parsedYoutubeOrKick.provider !== 'youtube') return 0;
    const elapsed = Math.floor((Date.now() - startedAt) / 1000);
    return elapsed > 2 ? elapsed : 0;
  }, [parsedYoutubeOrKick, startedAt]);

  const embedUrl = useMemo(() => {
    if (!poweredOn || mode !== 'YOUTUBE' || !parsedYoutubeOrKick) return null;
    if (parsedYoutubeOrKick.provider === 'kick') {
      return buildKickEmbedUrl(parsedYoutubeOrKick.kind, parsedYoutubeOrKick.id, effectiveMuted);
    }
    if (parsedYoutubeOrKick.provider === 'youtube') {
      return buildYouTubeEmbedUrl(parsedYoutubeOrKick.id, false, startSeconds);
    }
    return null;
  }, [effectiveMuted, mode, parsedYoutubeOrKick, poweredOn, startSeconds]);

  if (activeLocation !== 'BETUAH' || betuahInClub || !poweredOn || mode === 'CHANNEL') {
    return null;
  }

  return (
    <div
      className="w-full h-full relative overflow-hidden bg-[#050810] pointer-events-none select-none"
      data-testid="betuah-tv-screen-surface"
    >
      {mode === 'YOUTUBE' && embedUrl && (
        <iframe
          ref={iframeRef}
          key={`${parsedYoutubeOrKick?.key ?? ''}-${startedAt ?? 0}`}
          src={embedUrl}
          title="Smart TV Betuah Stream"
          allow="autoplay; encrypted-media; picture-in-picture"
          referrerPolicy="strict-origin-when-cross-origin"
          onLoad={() => {
            syncYoutubeVolume();
            window.setTimeout(syncYoutubeVolume, 450);
          }}
          className="w-full h-full border-0 pointer-events-none"
          data-testid="betuah-tv-youtube-iframe"
        />
      )}

      {mode === 'VIDEO' && videoSrc && !videoError && (
        <video
          ref={videoRef}
          key={videoSrc}
          src={videoSrc}
          autoPlay
          loop
          playsInline
          muted={effectiveMuted}
          onLoadedMetadata={() => {
            const vid = videoRef.current;
            if (vid) {
              vid.muted = effectiveMuted;
              vid.volume = effectiveVolume / 100;
            }
          }}
          onError={() => setVideoError(true)}
          className="w-full h-full object-contain bg-black pointer-events-none"
          data-testid="betuah-tv-video-element"
        />
      )}

      {mode === 'VIDEO' && videoError && (
        <div
          className="w-full h-full flex flex-col items-center justify-center gap-2 bg-[#0B1426] text-white px-6 text-center"
          data-testid="betuah-tv-video-error"
        >
          <div className="text-[18px] font-bold font-mono text-[#FCA5A5]">
            VIDEO TIDAK DAPAT DIPUTAR
          </div>
          <div className="text-[12px] text-[#CBD5E1] font-mono max-w-[85%] truncate">
            Pastikan URL mengarah langsung ke file .mp4 / .webm atau pilih file lokal.
          </div>
        </div>
      )}

      {/* Subtle corner TV badge */}
      <div className="absolute top-2 left-2.5 px-2 py-0.5 rounded-[2px] bg-black/65 border border-white/15 text-[11px] font-mono text-[#FDE68A] tracking-wide pointer-events-none">
        {mode === 'YOUTUBE'
          ? parsedYoutubeOrKick?.provider === 'kick'
            ? 'TV · KICK'
            : 'TV · YOUTUBE'
          : 'TV · VIDEO'}
        {mediaTitle ? ` · ${mediaTitle.slice(0, 26)}` : ''}
      </div>

      {/* Brief Volume OSD when changed */}
      {osdVisible && (
        <div
          className="absolute bottom-3 left-1/2 -translate-x-1/2 px-3 py-1 rounded-[2px] bg-black/80 border border-[#93C5FD]/50 text-white font-mono text-[12px] flex items-center gap-2 pointer-events-none"
          data-testid="betuah-tv-volume-osd"
        >
          <span>{effectiveMuted ? 'MUTE' : `VOL ${volume}%`}</span>
          <div className="w-24 h-1.5 bg-white/20 rounded-full overflow-hidden">
            <div
              className="h-full bg-[#F59E0B]"
              style={{ width: `${effectiveMuted ? 0 : volume}%` }}
            />
          </div>
        </div>
      )}
    </div>
  );
}
