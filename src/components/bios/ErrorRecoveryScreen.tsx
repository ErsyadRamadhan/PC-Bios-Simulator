import { useEffect, useState } from 'react';
import { getWorkstationStore, useSimulationStore, useWorkstationId } from '../../store';

interface ErrorRecoveryScreenProps {
  onOpenHardware?: () => void;
}

const WINDOWS_BOOTMGR_CODES = new Set([
  'BOOTMGR_CORRUPT',
  'UEFI_MBR_MISMATCH',
  'LEGACY_GPT_MISMATCH',
]);

/**
 * Authentic VGA text-mode boot failure screen matching real American Megatrends (AMIBIOS),
 * Realtek PXE ROM, and monochrome Windows Boot Manager screens without HTML boxes or UI buttons.
 */
export function ErrorRecoveryScreen(_props: ErrorRecoveryScreenProps) {
  const pcId = useWorkstationId();
  const error = useSimulationStore((s) => s.errorRecovery);
  const keyboardConnected = useSimulationStore((s) => s.hardware.connections.keyboardConnected);
  const bootUsingPriorityOrder = useSimulationStore((s) => s.bootUsingPriorityOrder);
  const rebootToBiosPost = useSimulationStore((s) => s.rebootToBiosPost);

  const errorCode = error?.code ?? 'NO_BOOTABLE_DEVICE';
  const isBootMgrError = WINDOWS_BOOTMGR_CODES.has(errorCode);
  const isPxeError = errorCode === 'PXE_E61';

  const [repeatCount, setRepeatCount] = useState(1);

  useEffect(() => {
    setRepeatCount(1);
  }, [errorCode]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (!keyboardConnected) return;

      if (e.ctrlKey && e.altKey && (e.key === 'Delete' || e.key === 'r' || e.key === 'R')) {
        e.preventDefault();
        rebootToBiosPost();
        return;
      }

      if (isBootMgrError) {
        if (e.key === 'Enter') {
          e.preventDefault();
          bootUsingPriorityOrder();
        } else if (e.key === 'Escape' && !e.shiftKey) {
          e.preventDefault();
          rebootToBiosPost();
        }
        return;
      }

      // Standard AMIBIOS "press a key" retry behavior
      if (['Shift', 'Control', 'Alt', 'Meta', 'CapsLock', 'Tab', 'Escape'].includes(e.key)) {
        return;
      }

      e.preventDefault();
      bootUsingPriorityOrder();

      // If no bootable media was attached yet, state remains ERROR_RECOVERY and the prompt repeats down the screen
      if (getWorkstationStore(pcId).getState().state === 'ERROR_RECOVERY') {
        setRepeatCount((c) => Math.min(10, c + 1));
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [bootUsingPriorityOrder, isBootMgrError, keyboardConnected, pcId, rebootToBiosPost]);

  if (isBootMgrError) {
    const bcdFile =
      errorCode === 'UEFI_MBR_MISMATCH' ? '\\EFI\\Microsoft\\Boot\\BCD' : '\\Boot\\BCD';
    const statusHex = errorCode === 'BOOTMGR_CORRUPT' ? '0xc000000f' : '0xc000000e';
    const infoText =
      errorCode === 'UEFI_MBR_MISMATCH'
        ? 'The Boot Configuration Data for your PC is missing or contains errors (UEFI firmware cannot boot MBR disk).'
        : errorCode === 'LEGACY_GPT_MISMATCH'
          ? 'An operating system wasn\u2019t found on an MBR-active partition (Legacy BIOS cannot boot GPT disk).'
          : 'The boot selection failed because a required device is inaccessible or BOOTMGR is missing.';

    return (
      <div
        className="w-full h-full bg-[#000000] text-[#c8c8c8] post-screen flex flex-col justify-between text-[17px] leading-[1.45] select-none"
        data-testid="error-recovery-screen"
      >
        <div>
          <div className="bg-[#c8c8c8] text-[#000000] font-bold text-center py-0.5 tracking-wide">
            Windows Boot Manager
          </div>
          <div className="p-7 sm:p-9 space-y-5 max-w-4xl">
            <p>
              Windows failed to start. A recent hardware or software change might be the cause. To
              fix the problem:
            </p>
            <div className="pl-4 space-y-1 text-[16px]">
              <div>1. Insert your Windows installation disc and restart your computer.</div>
              <div>2. Choose your language settings, and then click &quot;Next.&quot;</div>
              <div>3. Click &quot;Repair your computer.&quot;</div>
            </div>
            <div className="space-y-1 pt-2">
              <div>
                File: <span className="text-white">{bcdFile}</span>
              </div>
              <div>
                Status: <span className="text-white">{statusHex}</span>
              </div>
              <div className="pt-1">Info: {infoText}</div>
            </div>
          </div>
        </div>

        <div className="bg-[#c8c8c8] text-[#000000] font-bold px-6 py-0.5 flex items-center justify-between text-[16px]">
          <span>ENTER=Continue</span>
          <span>ESC=Exit</span>
        </div>
      </div>
    );
  }

  return (
    <div
      className="w-full h-full bg-[#000000] text-[#d4d4d4] post-screen p-7 sm:p-9 flex flex-col justify-start text-[18px] leading-[1.48] select-none overflow-hidden"
      data-testid="error-recovery-screen"
    >
      {isPxeError && (
        <div className="mb-5 space-y-0.5">
          <div>Intel UNDI, PXE-2.1 (build 083)</div>
          <div>Realtek PCIe GBE Family Controller Series v2.59</div>
          <div className="pt-3">PXE-E61: Media test failure, check cable.</div>
          <div>PXE-M0F: Exiting Realtek PXE ROM.</div>
        </div>
      )}

      <div className="space-y-4">
        {Array.from({ length: repeatCount }, (_, idx) => {
          const isLast = idx === repeatCount - 1;
          return (
            <div key={idx} data-testid="amibios-no-boot-line">
              <div>Reboot and Select proper Boot device</div>
              <div>
                or Insert Boot Media in selected Boot device and press a key
                {isLast && <span className="dos-underscore-cursor" />}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
