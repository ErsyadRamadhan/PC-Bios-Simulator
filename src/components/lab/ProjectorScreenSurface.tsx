import { buildYouTubeEmbedUrl } from '../../lab3d/youtubeUtils';
import { useLabStore } from '../../store';

/**
 * Optical YouTube video surface projected onto the 3D classroom whiteboard via CSS3D.
 * Remains strictly pointer-events-none so it never blocks roaming pointer lock or whiteboard strokes.
 */
export function ProjectorScreenSurface() {
  const projectorPoweredOn = useLabStore((s) => s.projectorPoweredOn);
  const projectorVideoId = useLabStore((s) => s.projectorVideoId);
  const projectorMuted = useLabStore((s) => s.projectorMuted);
  const projectorBrightness = useLabStore((s) => s.projectorBrightness);

  if (!projectorPoweredOn || !projectorVideoId) {
    return null;
  }

  const embedUrl = buildYouTubeEmbedUrl(projectorVideoId, projectorMuted);

  return (
    <div
      className="w-full h-full relative overflow-hidden pointer-events-none select-none"
      data-testid="projector-screen-surface"
      style={{ opacity: projectorBrightness }}
    >
      <iframe
        key={`${projectorVideoId}-${projectorMuted ? 'm' : 'u'}`}
        src={embedUrl}
        title="Projected YouTube Video"
        data-testid="projector-youtube-iframe"
        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
        className="w-full h-full border-0"
        style={{
          filter: 'contrast(0.94) brightness(1.08) saturate(0.92)',
        }}
      />

      {/* Luminous projector center falloff & soft optical border */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'radial-gradient(ellipse at center, rgba(255,255,255,0.06) 0%, rgba(224,242,254,0.08) 65%, rgba(15,23,42,0.28) 100%)',
          boxShadow: 'inset 0 0 28px rgba(15, 23, 42, 0.35)',
        }}
      />

      {/* Subtle LCD micro-pixel mesh */}
      <div
        className="absolute inset-0 pointer-events-none opacity-[0.04]"
        style={{
          backgroundImage:
            'repeating-linear-gradient(0deg, #000 0px, #000 1px, transparent 1px, transparent 4px), repeating-linear-gradient(90deg, #000 0px, #000 1px, transparent 1px, transparent 4px)',
        }}
      />

      {/* Projector OSD tag */}
      <div className="absolute top-3 right-3 px-2.5 py-1 rounded bg-black/55 border border-white/15 text-[12px] font-mono text-[#bae6fd] tracking-wide pointer-events-none">
        HDMI 1 · 1080p
      </div>
    </div>
  );
}
