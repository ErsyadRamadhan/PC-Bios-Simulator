import { useEffect, useState, type FormEvent } from 'react';
import { Power, Projector, Sun, Volume2, VolumeX, X, Youtube } from 'lucide-react';
import { parseYouTubeVideoId } from '../../lab3d/youtubeUtils';
import { useLabStore } from '../../store';
import { Button, Kbd, SliderField, StatusBadge } from '../ui';

export function ProjectorControlModal() {
  const projectorModalOpen = useLabStore((s) => s.projectorModalOpen);
  const projectorPoweredOn = useLabStore((s) => s.projectorPoweredOn);
  const projectorYoutubeUrl = useLabStore((s) => s.projectorYoutubeUrl);
  const projectorVideoId = useLabStore((s) => s.projectorVideoId);
  const projectorMuted = useLabStore((s) => s.projectorMuted);
  const projectorBrightness = useLabStore((s) => s.projectorBrightness);

  const setProjectorModalOpen = useLabStore((s) => s.setProjectorModalOpen);
  const setProjectorPoweredOn = useLabStore((s) => s.setProjectorPoweredOn);
  const setProjectorVideo = useLabStore((s) => s.setProjectorVideo);
  const setProjectorMuted = useLabStore((s) => s.setProjectorMuted);
  const setProjectorBrightness = useLabStore((s) => s.setProjectorBrightness);

  const [urlInput, setUrlInput] = useState(projectorYoutubeUrl);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (projectorModalOpen) {
      setUrlInput(projectorYoutubeUrl);
      setErrorMsg('');
    }
  }, [projectorModalOpen, projectorYoutubeUrl]);

  if (!projectorModalOpen) return null;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = urlInput.trim();
    if (!trimmed) {
      setErrorMsg('Masukkan link YouTube terlebih dahulu.');
      return;
    }
    const id = parseYouTubeVideoId(trimmed);
    if (!id) {
      setErrorMsg('Link YouTube tidak valid. Contoh: https://www.youtube.com/watch?v=...');
      return;
    }
    setErrorMsg('');
    setProjectorVideo(trimmed, id);
    setProjectorModalOpen(false);
  };

  return (
    <div
      className="fixed inset-0 z-40 bg-[#0e0e0d]/78 flex items-center justify-center p-4 app-ui backdrop-fade-enter"
      data-testid="projector-control-modal"
    >
      <div className="w-full max-w-[460px] rounded-[4px] bg-[#161614] border border-[#353530] text-[#f2f1ec] shadow-[var(--shadow-lg)] modal-panel-enter overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3.5 bg-[#121210] border-b border-[#272723]">
          <div className="flex items-center gap-2.5 min-w-0">
            <Projector className="w-4 h-4 text-[#b5b3a8] shrink-0" aria-hidden="true" />
            <h2 className="text-[14px] font-semibold text-[#f2f1ec] truncate">
              Projector Control (HDMI 1)
            </h2>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <StatusBadge tone={projectorPoweredOn ? 'success' : 'neutral'}>
              {projectorPoweredOn ? 'ON' : 'STANDBY'}
            </StatusBadge>
            <Button
              variant="icon"
              size="sm"
              onClick={() => setProjectorModalOpen(false)}
              aria-label="Close projector control"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </Button>
          </div>
        </div>

        {/* Body */}
        <div className="p-5 space-y-4">
          {/* Power Toggle */}
          <div className="flex items-center justify-between rounded-[2px] bg-[#1a1a17] border border-[#2e2e29] px-3.5 py-2.5">
            <div className="space-y-0.5">
              <div className="text-[12.5px] font-medium text-[#f2f1ec]">Daya Proyektor</div>
              <div className="text-[11px] text-[#939186]">
                {projectorPoweredOn
                  ? 'Lampu proyektor aktif menyorot papan tulis'
                  : 'Proyektor dalam mode standby'}
              </div>
            </div>
            <Button
              variant={projectorPoweredOn ? 'destructive' : 'success'}
              size="sm"
              onClick={() => setProjectorPoweredOn(!projectorPoweredOn)}
              data-testid="projector-power-btn"
            >
              <Power className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{projectorPoweredOn ? 'Matikan' : 'Nyalakan'}</span>
            </Button>
          </div>

          {/* YouTube Link Input */}
          <form onSubmit={handleSubmit} className="space-y-2.5">
            <label
              htmlFor="projector-yt-input"
              className="flex items-center gap-1.5 text-[12.5px] font-medium text-[#e5e3da]"
            >
              <Youtube className="w-4 h-4 text-[#b5b3a8]" aria-hidden="true" />
              <span>Link YouTube untuk Diproyeksikan</span>
            </label>
            <input
              id="projector-yt-input"
              type="text"
              autoFocus
              value={urlInput}
              onChange={(e) => {
                setUrlInput(e.target.value);
                setErrorMsg('');
              }}
              placeholder="https://www.youtube.com/watch?v=... atau youtu.be/..."
              data-testid="projector-youtube-input"
              className="w-full rounded-[2px] bg-[#10100f] border border-[#383832] px-3 py-2 text-[12.5px] text-[#f2f1ec] placeholder:text-[#939186] focus:outline-none focus:border-[#f07b3f] focus:ring-1 focus:ring-[#f07b3f]"
            />
            {errorMsg && <div className="text-[11.5px] text-[#f28b82]">{errorMsg}</div>}

            <div className="flex items-center gap-2 pt-0.5">
              <Button
                type="submit"
                variant="primary"
                size="md"
                data-testid="projector-apply-btn"
                className="flex-1"
              >
                Proyeksikan ke Papan Tulis
              </Button>
              {projectorVideoId && (
                <Button
                  type="button"
                  variant="secondary"
                  size="md"
                  onClick={() => {
                    setProjectorVideo('', null);
                    setUrlInput('');
                  }}
                  data-testid="projector-stop-btn"
                >
                  Hentikan Video
                </Button>
              )}
            </div>
          </form>

          {/* Brightness & Audio Controls */}
          <div className="border-t border-[#272723] pt-3.5 space-y-3">
            <SliderField
              label="Kecerahan Lensa"
              valueLabel={`${Math.round(projectorBrightness * 100)}%`}
              min={0.7}
              max={1}
              step={0.05}
              value={projectorBrightness}
              onChange={setProjectorBrightness}
              rightSlot={<Sun className="w-3.5 h-3.5 text-[#939186]" aria-hidden="true" />}
            />

            <div className="flex items-center justify-between">
              <span className="text-[12.5px] text-[#e5e3da] font-medium">Audio Proyektor</span>
              <Button
                variant="secondary"
                size="xs"
                onClick={() => setProjectorMuted(!projectorMuted)}
                data-testid="projector-mute-btn"
              >
                {projectorMuted ? (
                  <>
                    <VolumeX className="w-3.5 h-3.5 text-[#f28b82]" aria-hidden="true" />
                    <span>Muted</span>
                  </>
                ) : (
                  <>
                    <Volume2 className="w-3.5 h-3.5 text-[#7ad998]" aria-hidden="true" />
                    <span>Sound On</span>
                  </>
                )}
              </Button>
            </div>
          </div>
        </div>

        {/* Footer Hint */}
        <div className="px-5 py-3 bg-[#121210] border-t border-[#272723] flex items-center justify-between text-[11px] text-[#939186]">
          <span>Arahkan ke proyektor / saklar kiri papan tulis, lalu tekan E</span>
          <span className="inline-flex items-center gap-1">
            <Kbd>ESC</Kbd> Tutup
          </span>
        </div>
      </div>
    </div>
  );
}
