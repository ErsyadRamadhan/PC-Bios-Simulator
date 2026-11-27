import { useCallback, useEffect, useMemo, useRef } from 'react';
import { buildYouTubeEmbedUrl } from '../../lab3d/youtubeUtils';
import { useLabStore } from '../../store';

/**
 * Optical YouTube video surface projected behind the WebGL alpha cutout on the 3D classroom whiteboard.
 * Uses GPU-light iframe attributes and postMessage controls so mute/brightness never reload the video.
 */
export function ProjectorScreenSurface() {
  const projectorPoweredOn = useLabStore((s) => s.projectorPoweredOn);
  const projectorVideoId = useLabStore((s) => s.projectorVideoId);
  const projectorMuted = useLabStore((s) => s.projectorMuted);
  const projectorStartedAt = useLabStore((s) => s.projectorStartedAt);

  const iframeRef = useRef<HTMLIFrameElement | null>(null);

  const sendPlayerCommand = useCallback((func: string, args: unknown[] = []) => {
    const win = iframeRef.current?.contentWindow;
    if (!win) return;
    try {
      win.postMessage(JSON.stringify({ event: 'command', func, args }), '*');
    } catch {
      // Ignore cross-origin frame postMessage failures while loading
    }
  }, []);

  const embedUrl = useMemo(() => {
    if (!projectorVideoId) return '';
    const elapsedSec = projectorStartedAt
      ? Math.max(0, Math.floor((Date.now() - projectorStartedAt) / 1000))
      : 0;
    // Always start embed muted so Chromium/Firefox autoplay never blocks late-joining users
    return buildYouTubeEmbedUrl(projectorVideoId, true, elapsedSec);
  }, [projectorVideoId, projectorStartedAt]);

  useEffect(() => {
    if (!projectorPoweredOn || !projectorVideoId) return;
    if (projectorMuted) {
      sendPlayerCommand('mute');
    } else {
      sendPlayerCommand('unMute');
      sendPlayerCommand('playVideo');
    }
  }, [projectorMuted, projectorPoweredOn, projectorVideoId, sendPlayerCommand]);

  useEffect(() => {
    if (!projectorPoweredOn || !projectorVideoId || projectorMuted) return;
    const handleGesture = () => {
      sendPlayerCommand('unMute');
      sendPlayerCommand('playVideo');
    };
    window.addEventListener('pointerdown', handleGesture, { passive: true });
    window.addEventListener('keydown', handleGesture, { passive: true });
    return () => {
      window.removeEventListener('pointerdown', handleGesture);
      window.removeEventListener('keydown', handleGesture);
    };
  }, [projectorMuted, projectorPoweredOn, projectorVideoId, sendPlayerCommand]);

  if (!projectorPoweredOn || !projectorVideoId) {
    return null;
  }

  return (
    <div
      className="w-full h-full relative overflow-hidden pointer-events-none select-none bg-black"
      data-testid="projector-screen-surface"
    >
      <iframe
        ref={iframeRef}
        key={projectorVideoId}
        src={embedUrl}
        title="Projected YouTube Video"
        data-testid="projector-youtube-iframe"
        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
        onLoad={() => {
          sendPlayerCommand(projectorMuted ? 'mute' : 'unMute');
          sendPlayerCommand('playVideo');
        }}
        className="w-full h-full border-0"
      />

      {/* Lightweight Projector OSD tag */}
      <div className="absolute top-2.5 right-2.5 px-2 py-0.5 rounded bg-black/60 border border-white/15 text-[11px] font-mono text-[#bae6fd] tracking-wide pointer-events-none">
        HDMI 1
      </div>
    </div>
  );
}
