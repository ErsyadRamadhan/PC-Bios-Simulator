import { useEffect, useState } from 'react';
import { Keyboard, Monitor, Smartphone, X } from 'lucide-react';
import { useMobileLayout } from '../../hooks/useMobileLayout';
import { useLabStore } from '../../store';
import { Button } from '../ui';

export function MobilePcRecommendationModal() {
  const interactionMode = useLabStore((s) => s.interactionMode);
  const { isMobilePhone } = useMobileLayout();
  const [dismissed, setDismissed] = useState(false);

  const visible = interactionMode === 'START' && isMobilePhone && !dismissed;

  useEffect(() => {
    if (!visible) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        setDismissed(true);
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [visible]);

  if (!visible) {
    return null;
  }

  return (
    <div
      className="fixed inset-0 z-50 bg-[#06142C]/82 flex items-center justify-center p-3 sm:p-4 app-ui backdrop-fade-enter"
      style={{
        paddingTop: 'max(0.75rem, env(safe-area-inset-top))',
        paddingBottom: 'max(0.75rem, env(safe-area-inset-bottom))',
        paddingLeft: 'max(0.75rem, env(safe-area-inset-left))',
        paddingRight: 'max(0.75rem, env(safe-area-inset-right))',
      }}
      data-testid="mobile-pc-recommendation-modal"
      role="dialog"
      aria-modal="true"
      aria-labelledby="mobile-pc-notice-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          setDismissed(true);
        }
      }}
    >
      <div className="w-full max-w-[390px] max-h-[calc(100dvh-1.5rem)] flex flex-col rounded-[4px] bg-white border border-[#8EB6E8] text-[#0B1D3A] shadow-[var(--shadow-lg)] modal-panel-enter overflow-hidden">
        <div className="flex items-center justify-between gap-2 px-4 py-3 bg-[#0046A8] text-white border-b-2 border-[#0B66E4] shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <Monitor className="w-4 h-4 text-[#DBEAFE] shrink-0" aria-hidden="true" />
            <span className="app-display text-[13.5px] font-bold tracking-wide truncate">
              Saran Perangkat
            </span>
          </div>
          <Button
            variant="icon"
            size="sm"
            onClick={() => setDismissed(true)}
            data-testid="mobile-pc-notice-close-icon"
            aria-label="Tutup pemberitahuan"
            className="text-white hover:bg-white/15 hover:text-white border-transparent hover:border-white/30 size-9 shrink-0"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </Button>
        </div>

        <div className="p-4 sm:p-5 space-y-3.5 overflow-y-auto app-scroll flex-1 min-h-0">
          <div className="flex items-center gap-3">
            <div className="size-11 rounded-[3px] bg-[#EAF2FF] border border-[#8EB6E8] flex items-center justify-center shrink-0">
              <Monitor className="w-5 h-5 text-[#0046A8]" aria-hidden="true" />
            </div>
            <h2
              id="mobile-pc-notice-title"
              className="app-display text-[17px] font-bold text-[#0046A8] leading-snug tracking-tight"
            >
              PAKE PC BIAR EXPERIENCE LEBIH ENAK
            </h2>
          </div>

          <p className="text-[12.5px] text-[#334E73] leading-relaxed">
            Simulasi lab 3D, navigasi AMIBIOS Setup, dan partisi Windows Setup jauh lebih nyaman
            menggunakan layar laptop/PC dengan keyboard fisik dan mouse.
          </p>

          <div className="rounded-[2px] bg-[#F4F8FF] border border-[#D6E4F7] px-3 py-2 flex items-start gap-2 text-[11.5px] text-[#334E73]">
            <div className="flex items-center gap-1 pt-0.5 text-[#0046A8] shrink-0">
              <Smartphone className="w-3.5 h-3.5" aria-hidden="true" />
              <Keyboard className="w-3.5 h-3.5" aria-hidden="true" />
            </div>
            <span className="leading-snug">
              Tetap bisa dicoba di HP memakai joystick sentuh dan keypad virtual BIOS.
            </span>
          </div>
        </div>

        <div className="px-4 py-3 bg-[#F4F8FF] border-t border-[#D6E4F7] shrink-0">
          <Button
            variant="primary"
            size="lg"
            onClick={() => setDismissed(true)}
            data-testid="mobile-pc-notice-close-btn"
            className="w-full min-h-[44px]"
          >
            Tutup &amp; Lanjut di HP
          </Button>
        </div>
      </div>
    </div>
  );
}
