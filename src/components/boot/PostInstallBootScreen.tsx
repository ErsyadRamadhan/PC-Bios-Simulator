import { useEffect, useState } from 'react';
import { getInstalledWindowsDisk } from '../../engine/diskEngine';
import { getCpuSpec, isDiskPhysicallyConnected } from '../../engine/hardware';
import { useSimulationStore } from '../../store';

export function PostInstallBootScreen() {
  const hardware = useSimulationStore((s) => s.hardware);
  const bios = useSimulationStore((s) => s.bios);
  const disks = useSimulationStore((s) => s.disks);
  const simulationSpeed = useSimulationStore((s) => s.simulationSpeed);

  const transitionTo = useSimulationStore((s) => s.transitionTo);
  const continuePostInstallToWindows = useSimulationStore((s) => s.continuePostInstallToWindows);
  const disconnectUsbAndBootSsd = useSimulationStore((s) => s.disconnectUsbAndBootSsd);
  const triggerHddActivity = useSimulationStore((s) => s.triggerHddActivity);

  const cpu = getCpuSpec(hardware.cpuId);
  const ssd = disks.find((d) => d.key === 'disk-0');
  const usb = disks.find((d) => d.isRemovable);
  const installedDisk = getInstalledWindowsDisk(disks, hardware, bios);
  const usbConnected = isDiskPhysicallyConnected(usb, hardware, bios);
  const showUsbPrompt = Boolean(
    usbConnected && bios.usbBootEnabled && bios.usbMassStorageBoot
  );

  const [phase, setPhase] = useState<'POWER_TRANSITION' | 'POST' | 'USB_PROMPT' | 'WIN_BOOT_MGR'>(
    'POWER_TRANSITION'
  );
  const [countdown, setCountdown] = useState(5);

  useEffect(() => {
    const unit = simulationSpeed === 2 ? 400 : 800;
    const t1 = window.setTimeout(() => {
      setPhase('POST');
      triggerHddActivity();
    }, unit * 0.65);
    const t2 = window.setTimeout(() => {
      triggerHddActivity();
      if (showUsbPrompt) {
        setPhase('USB_PROMPT');
      } else {
        setPhase('WIN_BOOT_MGR');
      }
    }, unit * 2.1);

    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, [showUsbPrompt, simulationSpeed, triggerHddActivity]);

  useEffect(() => {
    if (phase !== 'USB_PROMPT') return;
    setCountdown(5);
    const interval = window.setInterval(() => {
      setCountdown((prev) => (prev <= 1 ? 0 : prev - 1));
    }, simulationSpeed === 2 ? 450 : 900);

    return () => window.clearInterval(interval);
  }, [phase, simulationSpeed]);

  useEffect(() => {
    if (phase === 'USB_PROMPT' && countdown === 0) {
      setPhase('WIN_BOOT_MGR');
    }
  }, [countdown, phase]);

  useEffect(() => {
    if (phase !== 'WIN_BOOT_MGR') return;
    const t = window.setTimeout(
      () => {
        continuePostInstallToWindows();
      },
      simulationSpeed === 2 ? 550 : 1050
    );
    return () => window.clearTimeout(t);
  }, [continuePostInstallToWindows, phase, simulationSpeed]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (!hardware.connections.keyboardConnected) return;
      if (e.key === 'Delete') {
        e.preventDefault();
        transitionTo('BIOS_SETUP');
        return;
      }
      if (e.key === 'F8' || e.key === 'F11') {
        e.preventDefault();
        transitionTo('BOOT_MENU');
        return;
      }
      if (phase === 'USB_PROMPT') {
        if (e.key === 'r' || e.key === 'R') {
          e.preventDefault();
          disconnectUsbAndBootSsd();
          return;
        }
        if (e.key === 'Enter') {
          e.preventDefault();
          continuePostInstallToWindows();
          return;
        }
        if (!['Shift', 'Control', 'Alt', 'Meta', 'Tab'].includes(e.key)) {
          e.preventDefault();
          transitionTo('USB_BOOT');
        }
      }
    };

    const onVirtualKey = (e: Event) => {
      if (!hardware.connections.keyboardConnected) return;
      const key = (e as CustomEvent<string>).detail;
      if (key === 'Delete' || key === 'DEL') transitionTo('BIOS_SETUP');
      else if (key === 'F8' || key === 'F11') transitionTo('BOOT_MENU');
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('sim-bios-key', onVirtualKey);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('sim-bios-key', onVirtualKey);
    };
  }, [
    continuePostInstallToWindows,
    disconnectUsbAndBootSsd,
    hardware.connections.keyboardConnected,
    phase,
    transitionTo,
  ]);

  if (phase === 'POWER_TRANSITION') {
    return (
      <div
        className="w-full h-full bg-black flex items-center justify-center post-screen text-xs text-[#6b7280]"
        data-testid="post-install-boot-screen"
      >
        Restarting System...
      </div>
    );
  }

  const ssdDetected = isDiskPhysicallyConnected(ssd, hardware, bios);

  return (
    <div
      className="w-full h-full post-screen p-6 sm:p-8 flex flex-col justify-between text-[13px]"
      data-testid="post-install-boot-screen"
    >
      <div className="space-y-3">
        <div>
          <div className="text-white font-bold">
            AMIBIOS (C) 2012 {hardware.biosVendor} — {hardware.motherboard} {hardware.biosVersion}
          </div>
          <div className="text-[#a3a3a3]">
            CPU: {cpu.name} • Memory: {hardware.ramGb * 1024}MB OK
          </div>
        </div>

        <div className="space-y-1 pt-2">
          <div className="text-white">Detected Storage &amp; Boot Devices:</div>
          <div className="pl-3">
            Primary SATA Device :{' '}
            {ssdDetected && ssd ? (
              <>
                <span className="text-white">{ssd.model}</span>{' '}
                {bios.bootMode === 'UEFI' && ssd.hasWindowsBootManager && (
                  <span className="text-[#55ff55]">[Windows Boot Manager]</span>
                )}
              </>
            ) : (
              <span className="text-[#ff5555]">Not Detected</span>
            )}
          </div>
          {usbConnected && usb && (
            <div className="pl-3">
              USB Mass Storage : <span className="text-[#ffff55]">{usb.model} USB</span>
            </div>
          )}
        </div>

        {phase === 'USB_PROMPT' && (
          <div className="pt-5 space-y-3 border-t border-[#333333]">
            <div className="text-white text-sm">
              Press any key to boot from USB{'.'.repeat(Math.max(1, 6 - countdown))}
              <span className="dos-cursor ml-1" />
            </div>
            <div className="text-xs text-[#a3a3a3]">
              Booting {installedDisk ? installedDisk.model : 'MidasForce SSD 256 GB'} in {countdown}
              s...
            </div>
            <div className="flex flex-wrap gap-2 pt-1">
              <button
                type="button"
                onClick={disconnectUsbAndBootSsd}
                data-testid="post-install-disconnect-usb-btn"
                className="bg-[#14532d] text-[#dcfce7] border border-[#22c55e] px-3 py-1 text-xs font-bold"
              >
                [R] Remove USB &amp; Boot MidasForce SSD
              </button>
              <button
                type="button"
                onClick={continuePostInstallToWindows}
                data-testid="continue-to-windows-btn"
                className="bg-[#0000aa] text-white border border-white px-3 py-1 text-xs font-bold"
              >
                [Enter] Continue to Windows Boot Manager
              </button>
              <button
                type="button"
                onClick={() => transitionTo('USB_BOOT')}
                data-testid="post-install-boot-usb-again-btn"
                className="bg-[#333333] text-[#ffff55] border border-[#737373] px-3 py-1 text-xs"
              >
                [Space] Boot from USB (Press key)
              </button>
            </div>
          </div>
        )}

        {phase === 'WIN_BOOT_MGR' && (
          <div className="pt-5 space-y-1 border-t border-[#333333]">
            <div className="text-[#55ff55] font-bold">
              {bios.bootMode === 'UEFI'
                ? `Starting Windows Boot Manager (${installedDisk?.model ?? 'MidasForce SSD 256 GB'})...`
                : `Booting from ${installedDisk?.model ?? 'MidasForce SSD 256 GB'}...`}
            </div>
            <div className="text-xs text-[#a3a3a3]">
              Loader:{' '}
              {bios.bootMode === 'UEFI' ? '\\EFI\\Microsoft\\Boot\\bootmgfw.efi' : '\\bootmgr'}
            </div>
          </div>
        )}
      </div>

      <div className="text-[#808080] text-[11px] border-t border-[#262626] pt-2">
        Press DEL for BIOS Setup Utility • F8 / F11 for Boot Menu
      </div>
    </div>
  );
}
