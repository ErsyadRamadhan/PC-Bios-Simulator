import { useCallback, useEffect, useMemo, useRef } from 'react';
import { buildYouTubeEmbedUrl } from '../../lab3d/youtubeUtils';
import { useLabStore } from '../../store';

/**
 * Optical YouTube video surface projected behind the WebGL alpha cutout on the 3D classroom whiteboard.
 * Uses GPU-light iframe attributes and postMessage controls so mute/brightness never reload the video.
 */
export function ProjectorScreenSurface() {
  const mainPowerOn = useLabStore((s) => s.mainPowerOn);
  const labNetworkOnline = useLabStore((s) => s.labNetworkOnline);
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

  if (!mainPowerOn || !projectorPoweredOn) {
    return null;
  }

  // Classic classroom InFocus blue "No Signal" standby screen when powered on & idle
  if (!projectorVideoId) {
    return (
      <div
        className="w-full h-full relative overflow-hidden pointer-events-none select-none text-white flex flex-col items-center justify-center p-8 text-center"
        style={{
          background: 'radial-gradient(circle at 50% 48%, #0B4BE0 0%, #0033B8 58%, #00238A 100%)',
        }}
        data-testid="projector-idle-screen"
      >
        <div className="absolute top-3 left-3.5 px-2.5 py-1 rounded-[2px] bg-[#001866]/70 border border-[#60A5FA]/40 font-mono text-[11px] font-semibold tracking-wider text-[#DBEAFE]">
          InFocus · LAB-UNIKOM
        </div>
        <div className="absolute top-3 right-3.5 px-2.5 py-1 rounded-[2px] bg-[#001866]/70 border border-[#60A5FA]/40 font-mono text-[11px] font-semibold tracking-wider text-[#93C5FD]">
          HDMI 1 · NO SIGNAL
        </div>

        <div className="rounded-[4px] border-2 border-[#93C5FD]/60 bg-[#001E7A]/65 px-8 py-6 shadow-[0_12px_32px_rgba(0,12,56,0.45)] max-w-md space-y-2">
          <div className="font-mono text-xs uppercase tracking-[0.24em] text-[#93C5FD]">
            HDMI 1 : STANDBY
          </div>
          <div className="text-3xl font-bold tracking-wide text-white">
            No Signal
          </div>
          <p className="text-sm text-[#DBEAFE] leading-relaxed">
            Menunggu sumber input. Tekan [E] pada proyektor untuk memutar video YouTube.
          </p>
        </div>
      </div>
    );
  }

  if (!labNetworkOnline) {
    return (
      <div
        className="w-full h-full relative overflow-hidden pointer-events-none select-none bg-[#060d1b] text-white flex flex-col items-center justify-center p-8 text-center"
        data-testid="projector-no-network-screen"
      >
        <div className="rounded border border-[#ef4444]/60 bg-[#7f1d1d]/30 px-4 py-1.5 font-mono text-xs uppercase tracking-widest text-[#fca5a5] mb-3">
          NO NETWORK SIGNAL
        </div>
        <div className="text-xl font-bold tracking-wide text-white">
          Jaringan Laboratorium Terputus
        </div>
        <p className="text-sm text-[#cbd5e1] mt-2 max-w-md">
          Core Router pada Rack Server 42U (belakang kanan) sedang dimatikan. Nyalakan router
          untuk melanjutkan pemutaran video YouTube.
        </p>
        <div className="absolute top-2.5 right-2.5 px-2 py-0.5 rounded bg-black/60 border border-white/15 text-[11px] font-mono text-[#fca5a5] tracking-wide">
          HDMI 1 · OFFLINE
        </div>
      </div>
    );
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
