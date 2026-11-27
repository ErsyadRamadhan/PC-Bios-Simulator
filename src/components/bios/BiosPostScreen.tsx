import { useCallback, useEffect, useRef, useState } from 'react';
import { getCpuSpec, isDiskPhysicallyConnected } from '../../engine/hardware';
import { useLabStore, useSimulationStore } from '../../store';
import { AmericanMegatrendsLogo } from './AmericanMegatrendsLogo';

export function BiosPostScreen() {
  const hardware = useSimulationStore((s) => s.hardware);
  const bios = useSimulationStore((s) => s.bios);
  const disks = useSimulationStore((s) => s.disks);
  const simulationSpeed = useSimulationStore((s) => s.simulationSpeed);
  const biosPasswordUnlocked = useSimulationStore((s) => s.biosPasswordUnlocked);
  const isSpectating = useLabStore((s) => s.isSpectating);

  const transitionTo = useSimulationStore((s) => s.transitionTo);
  const bootUsingPriorityOrder = useSimulationStore((s) => s.bootUsingPriorityOrder);
  const unlockBiosPassword = useSimulationStore((s) => s.unlockBiosPassword);
  const triggerHddActivity = useSimulationStore((s) => s.triggerHddActivity);

  const cpu = getCpuSpec(hardware.cpuId);
  const targetRamMb = hardware.ramGb * 1024;

  const [ramTestedMb, setRamTestedMb] = useState(isSpectating ? targetRamMb : 0);
  const [step, setStep] = useState(isSpectating ? 4 : 0);
  const [pendingAction, setPendingAction] = useState<'NONE' | 'SETUP' | 'BOOT_MENU' | 'CONTINUE'>(
    'NONE'
  );
  const [bootPassPrompt, setBootPassPrompt] = useState(false);
  const [bootPassInput, setBootPassInput] = useState('');
  const [bootPassError, setBootPassError] = useState('');

  const pendingActionRef = useRef(pendingAction);
  pendingActionRef.current = pendingAction;

  const requiresBootPass =
    bios.passwordCheck === 'Always' &&
    !biosPasswordUnlocked &&
    Boolean(bios.supervisorPassword || bios.userPassword);

  const executeFinalPostAction = useCallback(() => {
    if (requiresBootPass) {
      setBootPassPrompt(true);
      return;
    }

    const action = pendingActionRef.current;
    if (action === 'SETUP') {
      transitionTo('BIOS_SETUP');
    } else if (action === 'BOOT_MENU') {
      transitionTo('BOOT_MENU');
    } else {
      bootUsingPriorityOrder();
    }
  }, [bootUsingPriorityOrder, requiresBootPass, transitionTo]);

  const executeFinalRef = useRef(executeFinalPostAction);
  executeFinalRef.current = executeFinalPostAction;

  // Step through realistic POST & Hardware Detection sequence once per POST mount
  useEffect(() => {
    if (isSpectating) {
      setRamTestedMb(targetRamMb);
      setStep(4);
      return;
    }

    const unit = simulationSpeed === 2 ? 160 : 320;
    const timers: number[] = [];

    const ramSteps = 6;
    for (let i = 1; i <= ramSteps; i += 1) {
      timers.push(
        window.setTimeout(() => {
          setRamTestedMb(Math.round((targetRamMb / ramSteps) * i));
        }, i * Math.round(unit * 0.45))
      );
    }

    timers.push(
      window.setTimeout(() => {
        setStep(1);
        transitionTo('DEVICE_DETECTION');
        triggerHddActivity();
      }, unit * 3)
    );
    timers.push(
      window.setTimeout(() => {
        setStep(2);
        triggerHddActivity();
      }, unit * 5)
    );
    timers.push(window.setTimeout(() => setStep(3), unit * 7));
    timers.push(window.setTimeout(() => setStep(4), unit * 9));
    timers.push(
      window.setTimeout(() => {
        executeFinalRef.current();
      }, bios.quickBoot ? unit * 7 : unit * 12)
    );

    return () => {
      timers.forEach((id) => window.clearTimeout(id));
    };
    // Run once per POST mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isSpectating]);

  useEffect(() => {
    if (isSpectating || bootPassPrompt) return;

    const handleKeyAction = (key: string) => {
      if (key === 'Delete' || key === 'DEL' || key === 'F1') {
        setPendingAction('SETUP');
        if (step >= 2) {
          transitionTo('BIOS_SETUP');
        }
      } else if (key === 'F8' || key === 'F11') {
        setPendingAction('BOOT_MENU');
        if (step >= 2) {
          transitionTo('BOOT_MENU');
        }
      } else if (key === 'Escape' || key === 'ESC') {
        setPendingAction('CONTINUE');
        executeFinalPostAction();
      }
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (!hardware.connections.keyboardConnected) return;
      if (
        e.key === 'Delete' ||
        e.key === 'F1' ||
        e.key === 'F8' ||
        e.key === 'F11' ||
        e.key === 'Escape'
      ) {
        e.preventDefault();
        handleKeyAction(e.key);
      }
    };

    const onVirtualKey = (e: Event) => {
      if (!hardware.connections.keyboardConnected) return;
      const custom = e as CustomEvent<string>;
      handleKeyAction(custom.detail);
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('sim-bios-key', onVirtualKey);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('sim-bios-key', onVirtualKey);
    };
  }, [bootPassPrompt, executeFinalPostAction, hardware.connections.keyboardConnected, isSpectating, step, transitionTo]);

  const handlePasswordSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (
      bootPassInput === bios.supervisorPassword ||
      (bios.userPassword && bootPassInput === bios.userPassword)
    ) {
      unlockBiosPassword();
      setBootPassPrompt(false);
      setBootPassError('');
      const action = pendingActionRef.current;
      if (action === 'SETUP') transitionTo('BIOS_SETUP');
      else if (action === 'BOOT_MENU') transitionTo('BOOT_MENU');
      else bootUsingPriorityOrder();
    } else {
      setBootPassError('Invalid Password. Please try again.');
      setBootPassInput('');
    }
  };

  const ssd = disks.find((d) => d.key === 'disk-0');
  const usb = disks.find((d) => d.isRemovable);
  const ssdConnected = isDiskPhysicallyConnected(ssd, hardware, bios);
  const usbConnected = isDiskPhysicallyConnected(usb, hardware, bios);
  const usbDriveCount = usbConnected && usb ? 1 : 0;
  const kbCount = hardware.connections.keyboardConnected ? 1 : 0;
  const mouseCount = hardware.connections.mouseConnected ? 1 : 0;
  const cpuFreqMhz = Math.round(cpu.clockGhz * 1000);

  return (
    <div
      className="w-full h-full bg-[#000000] text-[#e5e7eb] post-screen p-7 sm:p-9 flex flex-col justify-between text-[18px] leading-[1.42] relative overflow-hidden"
      data-testid="bios-post-screen"
    >
      <div className="space-y-4">
        {/* Authentic American Megatrends Logo & Copyright Header */}
        <div className="space-y-4">
          <AmericanMegatrendsLogo />
          <div className="text-[#e5e7eb]">
            AMIBIOS(C)2021 {hardware.biosVendor}
          </div>
        </div>

        {/* Board, CPU & Memory Lines */}
        <div className="space-y-0.5 pt-1">
          <div>
            {hardware.motherboard} ACPI BIOS Revision {hardware.biosVersion}
          </div>
          <div>CPU: {cpu.name}</div>
          <div className="whitespace-pre">{`  Speed: ${cpuFreqMhz}MHz`}</div>
        </div>

        <div>
          Total Memory: {ramTestedMb}MB (DDR3-{hardware.ramSpeedMhz})
        </div>

        {/* USB & Storage Enumeration */}
        {step >= 1 && (
          <div>
            USB Devices total: {usbDriveCount} Drive, {kbCount} Keyboard, {mouseCount} Mouse, 0 Hub
          </div>
        )}

        {step >= 1 && (
          <div className="space-y-0.5">
            <div>Detected Devices...</div>
            <div>
              SATA_1:{' '}
              {ssdConnected && ssd
                ? `${ssd.model}${bios.bootMode === 'UEFI' && ssd.hasWindowsBootManager ? ' [Windows Boot Manager]' : ''}`
                : 'None'}
            </div>
            {hardware.opticalAttached && bios.sataControllerEnabled && (
              <div>SATA_2: {hardware.opticalDrive}</div>
            )}
            {step >= 2 && usbConnected && usb && <div>USB_1:  {usb.model} 16GB</div>}
            {step >= 2 && !hardware.connections.keyboardConnected && (
              <div>Keyboard/Interface Error</div>
            )}
          </div>
        )}
      </div>

      {/* Bottom Setup / Boot Prompt (stark monochrome AMIBIOS style matching photo) */}
      <div className="pt-4 space-y-0.5 text-[#e5e7eb]">
        {bios.sataMode === 'RAID' && !ssd?.driverLoaded && (
          <div>
            When RAID configuration was built, ensure to set SATA Configuration to RAID mode.
          </div>
        )}
        {pendingAction === 'SETUP' ? (
          <div>Entering SETUP...</div>
        ) : pendingAction === 'BOOT_MENU' ? (
          <div>Entering Boot Menu...</div>
        ) : (
          <>
            <div>Press DEL or F1 to Run SETUP</div>
            <div>Press F8 or F11 for Boot Menu</div>
          </>
        )}
      </div>

      {/* Password On Boot Modal */}
      {bootPassPrompt && (
        <div className="absolute inset-0 bg-black/80 flex items-center justify-center p-4 z-20">
          <form
            onSubmit={handlePasswordSubmit}
            className="bg-[#c0c0c0] text-black border-2 border-white p-5 w-full max-w-md shadow-lg space-y-4"
          >
            <div className="bg-[#000080] text-white font-bold px-3 py-1.5 text-center text-[16px]">
              ENTER SYSTEM PASSWORD
            </div>
            <label className="block space-y-1.5 text-[16px]">
              <span>Password:</span>
              <input
                type="password"
                autoFocus
                value={bootPassInput}
                onChange={(e) => setBootPassInput(e.target.value)}
                className="w-full bg-white text-black border border-black px-3 py-1.5 text-[16px] focus:outline-none"
              />
            </label>
            {bootPassError && <div className="text-[#aa0000] text-[16px] font-bold">{bootPassError}</div>}
            <div className="flex justify-end gap-2">
              <button
                type="submit"
                className="bg-[#000080] text-white px-4 py-1.5 text-[16px] font-bold cursor-pointer"
              >
                OK
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
