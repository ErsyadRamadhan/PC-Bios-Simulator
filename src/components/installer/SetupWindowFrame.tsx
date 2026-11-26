import { useEffect, useState, type ReactNode } from 'react';
import { ArrowLeft, X } from 'lucide-react';
import { WindowsLogo } from '../common/WindowsLogo';
import { useSimulationStore } from '../../store';

interface SetupWindowFrameProps {
  title?: string;
  onBack?: () => void;
  disableClose?: boolean;
  children: ReactNode;
  footer?: ReactNode;
  testId?: string;
}

export function SetupWindowFrame({
  title = 'Windows Setup',
  onBack,
  disableClose = false,
  children,
  footer,
  testId,
}: SetupWindowFrameProps) {
  const [confirmExit, setConfirmExit] = useState(false);
  const rebootToBiosPost = useSimulationStore((s) => s.rebootToBiosPost);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.defaultPrevented) return;
      if (e.altKey && e.key === 'ArrowLeft' && onBack && !confirmExit) {
        e.preventDefault();
        onBack();
        return;
      }
      if (e.key === 'Escape' && !e.shiftKey) {
        if (confirmExit) {
          e.preventDefault();
          setConfirmExit(false);
        } else if (!disableClose) {
          e.preventDefault();
          setConfirmExit(true);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [confirmExit, disableClose, onBack]);

  return (
    <div
      className="w-full h-full win-ui flex items-center justify-center p-3 sm:p-6 relative overflow-hidden"
      style={{
        background:
          'radial-gradient(circle at 50% 35%, #233b86 0%, #16245e 52%, #0e1640 100%)',
      }}
      data-testid={testId}
    >
      {/* Classic Windows 10 Setup White Dialog */}
      <div className="w-full max-w-[680px] h-full max-h-[510px] bg-white text-[#1a1a1a] border border-[#005a9e] shadow-[0_12px_36px_rgba(0,0,0,0.55)] flex flex-col overflow-hidden">
        {/* Title Bar */}
        <div className="h-8 bg-white border-b border-[#e5e5e5] flex items-center justify-between px-2 shrink-0">
          <div className="flex items-center gap-1.5">
            {onBack && (
              <button
                type="button"
                onClick={onBack}
                aria-label="Back"
                className="w-6 h-6 flex items-center justify-center rounded-full bg-[#0078d7] hover:bg-[#0063b1] text-white cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
              </button>
            )}
            <WindowsLogo size={14} color="#0078d7" />
            <span className="text-[12px] text-[#111111] font-normal">{title}</span>
          </div>

          <button
            type="button"
            disabled={disableClose}
            onClick={() => setConfirmExit(true)}
            aria-label="Close Windows Setup"
            className="w-8 h-6 flex items-center justify-center text-[#444444] hover:bg-[#e81123] hover:text-white disabled:opacity-30 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Main Dialog Content */}
        <div className="flex-1 min-h-0 flex flex-col overflow-y-auto win-scroll px-6 py-5">
          {children}
        </div>

        {/* Footer Bar */}
        {footer && (
          <div className="px-6 py-3 bg-[#f5f5f5] border-t border-[#e0e0e0] flex items-center justify-between gap-3 shrink-0">
            {footer}
          </div>
        )}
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
                className="win-classic-btn win-classic-btn-primary"
              >
                Yes
              </button>
              <button
                type="button"
                onClick={() => setConfirmExit(false)}
                data-kbd-autofocus="true"
                className="win-classic-btn"
              >
                No
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
