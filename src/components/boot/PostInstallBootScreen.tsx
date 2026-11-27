import { useEffect, useState } from 'react';
import { getInstalledWindowsDisk } from '../../engine/diskEngine';
import { getCpuSpec, isDiskPhysicallyConnected } from '../../engine/hardware';
import { useLabStore, useSimulationStore } from '../../store';
import { AmericanMegatrendsLogo } from '../bios/AmericanMegatrendsLogo';

export function PostInstallBootScreen() {
  const hardware = useSimulationStore((s) => s.hardware);
  const bios = useSimulationStore((s) => s.bios);
  const disks = useSimulationStore((s) => s.disks);
  const simulationSpeed = useSimulationStore((s) => s.simulationSpeed);
  const isSpectating = useLabStore((s) => s.isSpectating);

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
    isSpectating ? 'POST' : 'POWER_TRANSITION'
  );
  const [countdown, setCountdown] = useState(5);

  useEffect(() => {
    if (isSpectating) {
      setPhase('POST');
      return;
    }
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
  }, [isSpectating, showUsbPrompt, simulationSpeed, triggerHddActivity]);

  useEffect(() => {
    if (isSpectating || phase !== 'USB_PROMPT') return;
    setCountdown(5);
    const interval = window.setInterval(() => {
      setCountdown((prev) => (prev <= 1 ? 0 : prev - 1));
    }, simulationSpeed === 2 ? 450 : 900);

    return () => window.clearInterval(interval);
  }, [isSpectating, phase, simulationSpeed]);

  useEffect(() => {
    if (!isSpectating && phase === 'USB_PROMPT' && countdown === 0) {
      setPhase('WIN_BOOT_MGR');
    }
  }, [countdown, isSpectating, phase]);

  useEffect(() => {
    if (isSpectating || phase !== 'WIN_BOOT_MGR') return;
    const t = window.setTimeout(
      () => {
        continuePostInstallToWindows();
      },
      simulationSpeed === 2 ? 550 : 1050
    );
    return () => window.clearTimeout(t);
  }, [continuePostInstallToWindows, isSpectating, phase, simulationSpeed]);

  useEffect(() => {
    if (isSpectating) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (!hardware.connections.keyboardConnected) return;
      if (e.key === 'Delete' || e.key === 'F1') {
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
    isSpectating,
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
  const cpuFreqMhz = Math.round(cpu.clockGhz * 1000);
  const usbDriveCount = usbConnected && usb ? 1 : 0;
  const kbCount = hardware.connections.keyboardConnected ? 1 : 0;
  const mouseCount = hardware.connections.mouseConnected ? 1 : 0;

  return (
    <div
      className="w-full h-full bg-[#000000] text-[#e5e7eb] post-screen p-7 sm:p-9 flex flex-col justify-between text-[17px] leading-[1.42]"
      data-testid="post-install-boot-screen"
    >
      <div className="space-y-4">
        <div className="space-y-3">
          <AmericanMegatrendsLogo compact />
          <div>AMIBIOS(C)2021 {hardware.biosVendor}</div>
        </div>

        <div className="space-y-0.5">
          <div>
            {hardware.motherboard} ACPI BIOS Revision {hardware.biosVersion}
          </div>
          <div>CPU: {cpu.name}</div>
          <div className="whitespace-pre">{`  Speed: ${cpuFreqMhz}MHz`}</div>
        </div>

        <div>
          Total Memory: {hardware.ramGb * 1024}MB (DDR3-{hardware.ramSpeedMhz})
        </div>

        <div>
          USB Devices total: {usbDriveCount} Drive, {kbCount} Keyboard, {mouseCount} Mouse, 0 Hub
        </div>

        <div className="space-y-0.5">
          <div>Detected Devices...</div>
          <div>
            SATA_1:{' '}
            {ssdDetected && ssd
              ? `${ssd.model}${bios.bootMode === 'UEFI' && ssd.hasWindowsBootManager ? ' [Windows Boot Manager]' : ''}`
              : 'None'}
          </div>
          {usbConnected && usb && <div>USB_1:  {usb.model} 16GB</div>}
        </div>

        {phase === 'USB_PROMPT' && (
          <div className="pt-4 space-y-3">
            <div className="text-white text-[17px]">
              Press any key to boot from USB{'.'.repeat(Math.max(1, 6 - countdown))}
              <span className="dos-cursor ml-1" />
            </div>
            <div className="text-[14px] text-[#d4d4d4]">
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
          <div className="pt-4 space-y-0.5 text-[#e5e7eb]">
            <div>
              {bios.bootMode === 'UEFI'
                ? `Starting Windows Boot Manager (${installedDisk?.model ?? 'MidasForce SSD 256 GB'})...`
                : `Booting from ${installedDisk?.model ?? 'MidasForce SSD 256 GB'}...`}
            </div>
            <div className="text-[14px] text-[#a3a3a3]">
              Loader:{' '}
              {bios.bootMode === 'UEFI' ? '\\EFI\\Microsoft\\Boot\\bootmgfw.efi' : '\\bootmgr'}
            </div>
          </div>
        )}
      </div>

      <div className="text-[#e5e7eb] text-[15px] pt-2">
        <div>Press DEL or F1 to Run SETUP</div>
        <div>Press F8 or F11 for Boot Menu</div>
      </div>
    </div>
  );
}
