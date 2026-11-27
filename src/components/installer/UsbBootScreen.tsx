import { useEffect, useState } from 'react';
import { isDiskPhysicallyConnected } from '../../engine/hardware';
import { useLabStore, useSimulationStore } from '../../store';
import { Win10Spinner } from '../common/Win10Spinner';
import { WindowsLogo } from '../common/WindowsLogo';

export function UsbBootScreen() {
  const disks = useSimulationStore((s) => s.disks);
  const hardware = useSimulationStore((s) => s.hardware);
  const bios = useSimulationStore((s) => s.bios);
  const simulationSpeed = useSimulationStore((s) => s.simulationSpeed);
  const isSpectating = useLabStore((s) => s.isSpectating);

  const transitionTo = useSimulationStore((s) => s.transitionTo);
  const enterErrorRecovery = useSimulationStore((s) => s.enterErrorRecovery);
  const triggerHddActivity = useSimulationStore((s) => s.triggerHddActivity);

  const [phase, setPhase] = useState<'LOADING_FILES' | 'WIN_LOGO'>('LOADING_FILES');
  const [percent, setPercent] = useState(isSpectating ? 60 : 0);

  const usb = disks.find((d) => d.isRemovable);

  useEffect(() => {
    if (isSpectating) return;
    if (
      !isDiskPhysicallyConnected(usb, hardware, bios) ||
      !bios.usbBootEnabled ||
      !bios.usbMassStorageBoot
    ) {
      enterErrorRecovery({
        code: 'USB_REMOVED',
        title: 'USB Boot Media Unavailable',
        message: 'SanDisk USB was disconnected or USB Boot is disabled in BIOS.',
        hint: 'Plug the SanDisk USB into the front USB port (or Hardware Configuration) and enable USB Boot in BIOS Setup.',
      });
      return;
    }

    const tickMs = simulationSpeed === 2 ? 90 : 180;
    const interval = window.setInterval(() => {
      triggerHddActivity();
      setPercent((prev) => {
        if (prev >= 100) return 100;
        return Math.min(100, prev + 20);
      });
    }, tickMs);

    return () => window.clearInterval(interval);
  }, [
    bios,
    enterErrorRecovery,
    hardware,
    isSpectating,
    simulationSpeed,
    triggerHddActivity,
    usb,
  ]);

  useEffect(() => {
    if (isSpectating || percent < 100) return;
    if (phase === 'LOADING_FILES') {
      const t = window.setTimeout(() => setPhase('WIN_LOGO'), simulationSpeed === 2 ? 250 : 500);
      return () => window.clearTimeout(t);
    }
    const t = window.setTimeout(
      () => transitionTo('WINDOWS_SETUP'),
      simulationSpeed === 2 ? 700 : 1400
    );
    return () => window.clearTimeout(t);
  }, [isSpectating, percent, phase, simulationSpeed, transitionTo]);

  if (phase === 'LOADING_FILES') {
    return (
      <div
        className="w-full h-full post-screen flex flex-col justify-between p-6 sm:p-10"
        data-testid="usb-boot-screen"
      >
        <div className="text-xs text-[#a3a3a3]">
          Booting from {bios.bootMode === 'UEFI' ? 'UEFI: ' : ''}SanDisk (Windows 10
          Installation Media)...
        </div>

        <div className="max-w-xl w-full mx-auto space-y-2 pb-8">
          <div className="text-xs text-[#e5e5e5]">Windows is loading files...</div>
          <div className="w-full h-3 bg-[#1a1a1a] border border-[#808080] p-0.5">
            <div
              className="h-full bg-[#d4d4d4] transition-all duration-150"
              style={{ width: `${percent}%` }}
            />
          </div>
          <div className="text-[11px] text-[#808080] flex justify-between">
            <span>\sources\boot.wim</span>
            <span>{percent}%</span>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      className="w-full h-full bg-black flex flex-col items-center justify-center gap-12"
      data-testid="usb-boot-logo"
    >
      <WindowsLogo size={92} color="#00a4ef" />
      <Win10Spinner size={38} />
    </div>
  );
}
