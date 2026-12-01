import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { MonitorTextureManager } from '../../lab3d/MonitorTextureManager';
import {
  buildKickEmbedUrl,
  buildYouTubeEmbedUrl,
  parseProjectorMediaKey,
} from '../../lab3d/youtubeUtils';
import {
  getWorkstationStateLabel,
  getWorkstationStore,
  useLabStore,
  type WorkstationId,
} from '../../store';
import { subscribeBiosScreenSnapshot } from '../../store/biosScreenSync';
import { subscribeDesktopScreenSnapshot } from '../../store/desktopScreenSync';

function ProjectorPcMirrorView({ pcId }: { pcId: WorkstationId }) {
  const store = getWorkstationStore(pcId);
  const simState = store((s) => s.state);
  const monitorPoweredOn = store((s) => s.monitorPoweredOn);
  const installer = store((s) => s.installer);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const textureMgrRef = useRef<MonitorTextureManager | null>(null);

  useEffect(() => {
    const mgr = new MonitorTextureManager();
    textureMgrRef.current = mgr;

    const paintNow = () => {
      const target = canvasRef.current;
      if (!target) return;
      const snap = getWorkstationStore(pcId).getState();
      mgr.syncWorkstation(pcId, snap);
      const src = mgr.getCanvas(pcId);
      let ctx: CanvasRenderingContext2D | null = null;
      try {
        ctx = target.getContext('2d');
      } catch {
        ctx = null;
      }
      if (!ctx) return;
      ctx.clearRect(0, 0, target.width, target.height);
      ctx.drawImage(src, 0, 0, target.width, target.height);
    };

    paintNow();
    const unsubStore = store.subscribe(paintNow);
    const unsubBios = subscribeBiosScreenSnapshot(paintNow);
    const unsubDesktop = subscribeDesktopScreenSnapshot(paintNow);
    const timer = window.setInterval(paintNow, 180);

    return () => {
      unsubStore();
      unsubBios();
      unsubDesktop();
      window.clearInterval(timer);
      mgr.dispose();
      textureMgrRef.current = null;
    };
  }, [pcId, store]);

  const stateLabel =
    simState === 'OFF'
      ? 'PC Mati'
      : !monitorPoweredOn
        ? 'Monitor Mati'
        : getWorkstationStateLabel(simState, installer);

  return (
    <div
      className="w-full h-full relative overflow-hidden pointer-events-none select-none bg-[#040812]"
      data-testid="projector-pc-mirror-screen"
    >
      <canvas
        ref={canvasRef}
        width={1024}
        height={576}
        className="w-full h-full object-contain block"
      />
      <div className="absolute top-2.5 left-3 px-2.5 py-0.5 rounded-[2px] bg-[#001866]/82 border border-[#93C5FD]/45 text-[11px] font-mono text-white tracking-wide pointer-events-none flex items-center gap-2">
        <span className="font-bold text-[#93C5FD]">MIRROR {pcId}</span>
        <span className="text-[#DBEAFE]">· {stateLabel}</span>
      </div>
      <div className="absolute top-2.5 right-2.5 px-2 py-0.5 rounded-[2px] bg-black/65 border border-white/15 text-[11px] font-mono text-[#93C5FD] tracking-wide pointer-events-none">
        HDMI 2 · PC LIVE
      </div>
    </div>
  );
}

/**
 * Optical video surface (YouTube & Kick.com) projected behind the WebGL alpha cutout on the 3D classroom whiteboard.
 * Uses GPU-light iframe attributes and postMessage controls so mute/volume/brightness never reload YouTube playback.
 */
export function ProjectorScreenSurface() {
  const activeLocation = useLabStore((s) => s.activeLocation);
  const mainPowerOn = useLabStore((s) => s.mainPowerOn);
  const labNetworkOnline = useLabStore((s) => s.labNetworkOnline);
  const projectorPoweredOn = useLabStore((s) => s.projectorPoweredOn);
  const projectorVideoId = useLabStore((s) => s.projectorVideoId);
  const projectorMuted = useLabStore((s) => s.projectorMuted);
  const projectorVolume = useLabStore((s) => s.projectorVolume);
  const projectorStartedAt = useLabStore((s) => s.projectorStartedAt);

  const inLab = activeLocation === 'LAB';

  const iframeRef = useRef<HTMLIFrameElement | null>(null);
  const media = useMemo(() => parseProjectorMediaKey(projectorVideoId), [projectorVideoId]);
  const isYouTube = media?.provider === 'youtube';
  const isKick = media?.provider === 'kick';
  const isPcMirror = media?.provider === 'pc';
  const effectiveMuted = projectorMuted || projectorVolume <= 0;

  const [showVolumeOsd, setShowVolumeOsd] = useState(false);
  const prevAudioRef = useRef<{ vol: number; muted: boolean }>({
    vol: projectorVolume,
    muted: projectorMuted,
  });

  // Show classic InFocus on-screen volume OSD briefly whenever volume or mute is adjusted
  useEffect(() => {
    const prev = prevAudioRef.current;
    const changed = prev.vol !== projectorVolume || prev.muted !== projectorMuted;
    prevAudioRef.current = { vol: projectorVolume, muted: projectorMuted };
    if (!changed || !mainPowerOn || !projectorPoweredOn) return;

    setShowVolumeOsd(true);
    const id = window.setTimeout(() => setShowVolumeOsd(false), 2200);
    return () => window.clearTimeout(id);
  }, [mainPowerOn, projectorMuted, projectorPoweredOn, projectorVolume]);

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
    if (!media || media.provider === 'pc') return '';
    if (media.provider === 'kick') {
      return buildKickEmbedUrl(media.kind, media.id, effectiveMuted);
    }
    const elapsedSec = projectorStartedAt
      ? Math.max(0, Math.floor((Date.now() - projectorStartedAt) / 1000))
      : 0;
    // Always start YouTube embed muted so Chromium/Firefox autoplay never blocks late-joining users
    return buildYouTubeEmbedUrl(media.id, true, elapsedSec);
  }, [effectiveMuted, media, projectorStartedAt]);

  useEffect(() => {
    if (!inLab || !projectorPoweredOn || !isYouTube) return;
    sendPlayerCommand('setVolume', [projectorVolume]);
    if (effectiveMuted) {
      sendPlayerCommand('mute');
    } else {
      sendPlayerCommand('unMute');
      sendPlayerCommand('playVideo');
    }
  }, [effectiveMuted, inLab, isYouTube, projectorPoweredOn, projectorVolume, sendPlayerCommand]);

  useEffect(() => {
    if (!inLab || !projectorPoweredOn || !isYouTube || effectiveMuted) return;
    const handleGesture = () => {
      sendPlayerCommand('setVolume', [projectorVolume]);
      sendPlayerCommand('unMute');
      sendPlayerCommand('playVideo');
    };
    window.addEventListener('pointerdown', handleGesture, { passive: true });
    window.addEventListener('keydown', handleGesture, { passive: true });
    return () => {
      window.removeEventListener('pointerdown', handleGesture);
      window.removeEventListener('keydown', handleGesture);
    };
  }, [effectiveMuted, inLab, isYouTube, projectorPoweredOn, projectorVolume, sendPlayerCommand]);

  if (!inLab || !mainPowerOn || !projectorPoweredOn) {
    return null;
  }

  const volumeOsdBar = showVolumeOsd ? (
    <div
      data-testid="projector-volume-osd"
      className="absolute bottom-5 left-1/2 -translate-x-1/2 px-4 py-2 rounded-[3px] bg-[#001866]/88 border border-[#93C5FD]/65 text-white font-mono shadow-[0_8px_24px_rgba(0,0,0,0.45)] flex items-center gap-3 pointer-events-none"
    >
      <span className="text-[11px] font-bold tracking-wider text-[#BAE6FD]">
        {effectiveMuted ? 'MUTE' : 'VOL'}
      </span>
      <div className="flex items-center gap-1">
        {Array.from({ length: 10 }, (_, idx) => {
          const filled = !effectiveMuted && projectorVolume >= (idx + 1) * 10;
          return (
            <span
              key={idx}
              className={`w-2.5 h-3.5 rounded-[1px] ${
                filled ? 'bg-[#38BDF8]' : 'bg-white/20'
              }`}
            />
          );
        })}
      </div>
      <span className="text-[11px] font-bold tabular-nums min-w-[34px] text-right">
        {effectiveMuted ? '0%' : `${projectorVolume}%`}
      </span>
    </div>
  ) : null;

  // Classic classroom InFocus blue "No Signal" standby screen when powered on & idle
  if (!media) {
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
            Menunggu sumber input. Tekan [E] pada proyektor untuk memutar YouTube atau Kick.com.
          </p>
        </div>
        {volumeOsdBar}
      </div>
    );
  }

  // Local HDMI mirror from any lab workstation (PC-01..PC-16) — works even without internet
  if (isPcMirror && media) {
    return (
      <div className="w-full h-full relative overflow-hidden pointer-events-none select-none">
        <ProjectorPcMirrorView pcId={media.id} />
        {volumeOsdBar}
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
          untuk melanjutkan pemutaran video.
        </p>
        <div className="absolute top-2.5 right-2.5 px-2 py-0.5 rounded bg-black/60 border border-white/15 text-[11px] font-mono text-[#fca5a5] tracking-wide">
          HDMI 1 · OFFLINE
        </div>
      </div>
    );
  }

  const osdLabel = isKick
    ? media.kind === 'clip'
      ? 'HDMI 1 · KICK CLIP'
      : 'HDMI 1 · KICK LIVE'
    : 'HDMI 1';

  return (
    <div
      className="w-full h-full relative overflow-hidden pointer-events-none select-none bg-black"
      data-testid="projector-screen-surface"
    >
      <iframe
        ref={iframeRef}
        key={media.key}
        src={embedUrl}
        title={isKick ? 'Projected Kick.com Stream' : 'Projected YouTube Video'}
        data-testid={isKick ? 'projector-kick-iframe' : 'projector-youtube-iframe'}
        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
        allowFullScreen
        onLoad={() => {
          if (isYouTube) {
            sendPlayerCommand('setVolume', [projectorVolume]);
            sendPlayerCommand(effectiveMuted ? 'mute' : 'unMute');
            sendPlayerCommand('playVideo');
          }
        }}
        className="w-full h-full border-0"
      />

      {/* Lightweight Projector OSD tag */}
      <div
        className={`absolute top-2.5 right-2.5 px-2 py-0.5 rounded bg-black/60 border border-white/15 text-[11px] font-mono tracking-wide pointer-events-none ${
          isKick ? 'text-[#86efac]' : 'text-[#bae6fd]'
        }`}
      >
        {osdLabel}
      </div>
      {volumeOsdBar}
    </div>
  );
}
