import { useEffect } from 'react';
import { useSimulationStore } from '../../store';

interface ErrorRecoveryScreenProps {
  onOpenHardware: () => void;
}

export function ErrorRecoveryScreen({ onOpenHardware }: ErrorRecoveryScreenProps) {
  const error = useSimulationStore((s) => s.errorRecovery);
  const transitionTo = useSimulationStore((s) => s.transitionTo);
  const rebootToBiosPost = useSimulationStore((s) => s.rebootToBiosPost);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Delete') {
        e.preventDefault();
        transitionTo('BIOS_SETUP');
      } else if (e.key === 'F8' || e.key === 'F11') {
        e.preventDefault();
        transitionTo('BOOT_MENU');
      } else if (e.key === 'r' || e.key === 'R') {
        e.preventDefault();
        rebootToBiosPost();
      } else if (e.key === 'h' || e.key === 'H') {
        e.preventDefault();
        onOpenHardware();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onOpenHardware, rebootToBiosPost, transitionTo]);

  return (
    <div
      className="w-full h-full post-screen p-7 sm:p-9 flex flex-col justify-between text-[16px]"
      data-testid="error-recovery-screen"
    >
      <div className="space-y-4 max-w-3xl">
        <div className="text-[#ff5555] font-bold">
          BOOT FAILURE [{error?.code ?? 'BOOT_ERROR'}] — {error?.title ?? 'Boot Failure'}
        </div>

        <pre className="whitespace-pre-wrap font-mono text-white text-[17px] leading-relaxed">
          {error?.message ??
            'Reboot and Select proper Boot device\nor Insert Boot Media in selected Boot device and press a key_'}
        </pre>

        <div className="border border-[#404040] bg-[#111111] p-4 text-[15px] text-[#d4d4d4] leading-relaxed">
          <div className="text-[#ffff55] font-bold mb-1">System Info:</div>
          <div>
            {error?.hint ??
              'Verify MidasForce SSD 256 GB or SanDisk USB is connected and check BIOS Boot Priority.'}
          </div>
        </div>

        <div className="flex flex-wrap gap-3 pt-2">
          <button
            type="button"
            onClick={rebootToBiosPost}
            data-kbd-autofocus="true"
            className="bg-[#0000aa] text-white border border-white px-5 py-2 text-[15px] font-bold"
          >
            [R] Reboot PC (POST)
          </button>
          <button
            type="button"
            onClick={() => transitionTo('BOOT_MENU')}
            className="bg-[#c0c0c0] text-black border border-white px-5 py-2 text-[15px] font-bold"
          >
            [F8] Boot Menu
          </button>
          <button
            type="button"
            onClick={() => transitionTo('BIOS_SETUP')}
            className="bg-[#333333] text-white border border-[#aaaaaa] px-5 py-2 text-[15px] font-bold"
          >
            [DEL] BIOS Setup Utility
          </button>
          <button
            type="button"
            onClick={onOpenHardware}
            className="bg-[#1e3a5f] text-[#93c5fd] border border-[#60a5fa] px-5 py-2 text-[15px] font-bold"
          >
            [H] Hardware Configuration
          </button>
        </div>
      </div>

      <div className="text-[#737373] text-[14px]">
        Keyboard Only: [R] Reboot • [F8] Boot Menu • [DEL] BIOS Setup • [H] Hardware • Tab/↑↓ + Enter
      </div>
    </div>
  );
}
