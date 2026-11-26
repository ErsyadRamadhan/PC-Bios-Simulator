import { useEffect, useState, type ReactNode } from 'react';
import { ArrowLeft, X } from 'lucide-react';
import { useSimulationStore } from '../../store';

interface SetupWindowFrameProps {
  title?: string;
  onBack?: () => void;
  disableClose?: boolean;
  footerVariant?: 'classic' | 'plain';
  children: ReactNode;
  footer?: ReactNode;
  testId?: string;
}

function WinSetupTitleIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" className="shrink-0" aria-hidden="true">
      <rect x="2" y="2" width="12" height="10" rx="1" fill="#e9f2fb" stroke="#476c98" strokeWidth="1" />
      <rect x="2.5" y="2.5" width="11" height="2.5" fill="#4f8cc9" />
      <circle cx="9.5" cy="9.5" r="4.2" fill="#82c96e" stroke="#2f6b24" strokeWidth="0.9" />
      <circle cx="9.5" cy="9.5" r="1.4" fill="#e9f2fb" stroke="#2f6b24" strokeWidth="0.6" />
    </svg>
  );
}

export function SetupWindowFrame({
  title = 'Windows Setup',
  onBack,
  disableClose = false,
  footerVariant = 'classic',
  children,
  footer,
  testId,
}: SetupWindowFrameProps) {
  const [confirmExit, setConfirmExit] = useState(false);
  const rebootToBiosPost = useSimulationStore((s) => s.rebootToBiosPost);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (confirmExit) {
        if (e.key === 'Escape' && !e.shiftKey) {
          e.preventDefault();
          setConfirmExit(false);
          return;
        }
        if (e.altKey && e.key.toLowerCase() === 'y') {
          e.preventDefault();
          setConfirmExit(false);
          rebootToBiosPost();
          return;
        }
        if (e.altKey && e.key.toLowerCase() === 'n') {
          e.preventDefault();
          setConfirmExit(false);
          return;
        }
        return;
      }

      if (e.defaultPrevented) return;
      if (e.altKey && e.key === 'ArrowLeft' && onBack) {
        e.preventDefault();
        onBack();
        return;
      }
      if (e.key === 'Escape' && !e.shiftKey && !disableClose) {
        e.preventDefault();
        setConfirmExit(true);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [confirmExit, disableClose, onBack, rebootToBiosPost]);

  return (
    <div
      className="w-full h-full win-ui flex items-center justify-center p-3 sm:p-6 relative overflow-hidden"
      style={{
        background:
          'radial-gradient(circle at 50% 35%, #233b86 0%, #16245e 52%, #0e1640 100%)',
      }}
      data-testid={testId}
    >
      {/* Classic Windows 10 Setup Aero White Dialog */}
      <div className="w-full max-w-[680px] h-full max-h-[510px] bg-white text-[#1a1a1a] border border-[#5c789a] rounded-t-[6px] shadow-[0_14px_38px_rgba(0,0,0,0.58)] flex flex-col overflow-hidden">
        {/* Aero Title Bar */}
        <div className="h-9 bg-gradient-to-b from-[#dce7f4] via-[#c8d8eb] to-[#b8cce4] border-b border-[#9ab0cb] flex items-start justify-between px-2.5 shrink-0">
          <div className="flex items-center gap-2 h-full">
            {onBack && (
              <button
                type="button"
                onClick={onBack}
                aria-label="Back"
                className="w-6 h-6 flex items-center justify-center rounded-full bg-gradient-to-b from-[#5ab4f8] via-[#2277d2] to-[#134e99] border border-[#124586] shadow-[inset_0_1px_1px_rgba(255,255,255,0.75)] hover:brightness-110 text-white cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5 stroke-[2.4]" />
              </button>
            )}
            <WinSetupTitleIcon />
            <span className="text-[12.5px] text-[#13223f] font-normal">{title}</span>
          </div>

          <button
            type="button"
            disabled={disableClose}
            onClick={() => setConfirmExit(true)}
            aria-label="Close Windows Setup"
            className="w-11 h-5 rounded-b-[3px] flex items-center justify-center bg-gradient-to-b from-[#e48679] via-[#cb4b3d] to-[#b12c1f] border border-t-0 border-[#842016] shadow-[inset_0_1px_0_rgba(255,255,255,0.45)] text-white hover:brightness-110 disabled:opacity-35 cursor-pointer"
          >
            <X className="w-3.5 h-3.5 stroke-[2.4]" />
          </button>
        </div>

        {/* Main Dialog Content */}
        <div className="flex-1 min-h-0 flex flex-col overflow-y-auto win-scroll px-7 py-5">
          {children}
        </div>

        {/* Footer Bar */}
        {footer &&
          (footerVariant === 'plain' ? (
            <div className="px-7 pb-5 pt-2 bg-white flex items-center justify-end gap-3 shrink-0">
              {footer}
            </div>
          ) : (
            <div className="px-6 py-3 bg-[#f5f5f5] border-t border-[#e0e0e0] flex items-center justify-between gap-3 shrink-0">
              {footer}
            </div>
          ))}
      </div>

      {/* Authentic Exit Windows Setup Confirm Dialog */}
      {confirmExit && (
        <div
          className="absolute inset-0 bg-black/45 flex items-center justify-center p-4 z-30"
          data-kbd-modal="true"
        >
          <div className="bg-white text-black border border-[#0078d7] shadow-xl w-full max-w-sm">
            <div className="px-3 py-2 border-b border-[#e5e5e5] text-xs font-medium">
              Windows Setup
            </div>
            <div className="p-4 text-[13px] text-[#222222]">
              Are you sure you want to quit Windows Setup and return to BIOS / reboot?
            </div>
            <div className="px-4 py-2.5 bg-[#f0f0f0] border-t border-[#dfdfdf] flex justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  setConfirmExit(false);
                  rebootToBiosPost();
                }}
                className="win-setup-aero-btn"
              >
                <span className="underline">Y</span>es
              </button>
              <button
                type="button"
                onClick={() => setConfirmExit(false)}
                data-kbd-autofocus="true"
                className="win-setup-aero-btn"
              >
                <span className="underline">N</span>o
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
