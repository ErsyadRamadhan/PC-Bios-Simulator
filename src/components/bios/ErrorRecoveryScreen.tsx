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
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [transitionTo]);

  return (
    <div
      className="w-full h-full post-screen p-6 sm:p-8 flex flex-col justify-between text-[13px]"
      data-testid="error-recovery-screen"
    >
      <div className="space-y-4 max-w-2xl">
        <div className="text-[#ff5555] font-bold">
          BOOT FAILURE [{error?.code ?? 'BOOT_ERROR'}] — {error?.title ?? 'Boot Failure'}
        </div>

        <pre className="whitespace-pre-wrap font-mono text-white text-sm leading-relaxed">
          {error?.message ??
            'Reboot and Select proper Boot device\nor Insert Boot Media in selected Boot device and press a key_'}
        </pre>

        <div className="border border-[#404040] bg-[#111111] p-3 text-xs text-[#d4d4d4] leading-relaxed">
          <div className="text-[#ffff55] font-bold mb-1">System Info:</div>
          <div>
            {error?.hint ??
              'Verify MidasForce SSD 256 GB or Kingston DataTraveler USB is connected and check BIOS Boot Priority.'}
          </div>
        </div>

        <div className="flex flex-wrap gap-2.5 pt-2">
          <button
            type="button"
            onClick={rebootToBiosPost}
            className="bg-[#0000aa] hover:bg-[#0000cc] text-white border border-white px-4 py-1.5 text-xs font-bold cursor-pointer"
          >
            Reboot PC (POST)
          </button>
          <button
            type="button"
            onClick={() => transitionTo('BOOT_MENU')}
            className="bg-[#c0c0c0] hover:bg-white text-black border border-white px-4 py-1.5 text-xs font-bold cursor-pointer"
          >
            Boot Menu (F8)
          </button>
          <button
            type="button"
            onClick={() => transitionTo('BIOS_SETUP')}
            className="bg-[#333333] hover:bg-[#555555] text-white border border-[#aaaaaa] px-4 py-1.5 text-xs font-bold cursor-pointer"
          >
            BIOS Setup Utility (DEL)
          </button>
          <button
            type="button"
            onClick={onOpenHardware}
            className="bg-[#1e3a5f] hover:bg-[#274c7d] text-[#93c5fd] border border-[#60a5fa] px-4 py-1.5 text-xs font-bold cursor-pointer"
          >
            Hardware Configuration
          </button>
        </div>
      </div>

      <div className="text-[#737373] text-[11px]">
        Press DEL for BIOS Setup Utility or F8 / F11 for Boot Menu
      </div>
    </div>
  );
}
