import { useCallback, useEffect, useRef, useState } from 'react';
import { getCpuSpec, isDiskPhysicallyConnected } from '../../engine/hardware';
import { useSimulationStore } from '../../store';

export function BiosPostScreen() {
  const hardware = useSimulationStore((s) => s.hardware);
  const bios = useSimulationStore((s) => s.bios);
  const disks = useSimulationStore((s) => s.disks);
  const simulationSpeed = useSimulationStore((s) => s.simulationSpeed);
  const biosPasswordUnlocked = useSimulationStore((s) => s.biosPasswordUnlocked);

  const transitionTo = useSimulationStore((s) => s.transitionTo);
  const bootUsingPriorityOrder = useSimulationStore((s) => s.bootUsingPriorityOrder);
  const unlockBiosPassword = useSimulationStore((s) => s.unlockBiosPassword);
  const triggerHddActivity = useSimulationStore((s) => s.triggerHddActivity);

  const cpu = getCpuSpec(hardware.cpuId);
  const targetRamMb = hardware.ramGb * 1024;

  const [ramTestedMb, setRamTestedMb] = useState(0);
  const [step, setStep] = useState(0);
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
  }, []);

  useEffect(() => {
    if (bootPassPrompt) return;

    const handleKeyAction = (key: string) => {
      if (key === 'Delete' || key === 'DEL') {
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
      if (e.key === 'Delete' || e.key === 'F8' || e.key === 'F11' || e.key === 'Escape') {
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
  }, [bootPassPrompt, executeFinalPostAction, hardware.connections.keyboardConnected, step, transitionTo]);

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
  const effectiveThreads = bios.hyperThreading ? cpu.threads : cpu.cores;

  return (
    <div
      className="w-full h-full post-screen p-6 sm:p-8 flex flex-col justify-between text-[16px] sm:text-[17px] relative overflow-hidden"
      data-testid="bios-post-screen"
    >
      <div className="space-y-3.5">
        {/* Top AMIBIOS Header */}
        <div className="flex items-start justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2.5 text-white font-bold">
              <span className="inline-block bg-[#aa0000] text-white px-2 py-0.5 text-[14px] border border-[#ffffff]">
                AMI
              </span>
              <span>AMIBIOS (C) 2007 {hardware.biosVendor}</span>
            </div>
            <div className="text-[#a3a3a3]">
              {hardware.motherboard} ACPI BIOS Revision {hardware.biosVersion}
            </div>
            <div className="text-[#808080] text-[14px]">BIOS ID: {hardware.biosId}</div>
          </div>

          <div className="hidden sm:block text-right text-[14px] text-[#facc15] font-mono">
            <div>American Megatrends</div>
            <div className="text-[#a3a3a3]">CMOS / POST {hardware.biosVersion}</div>
          </div>
        </div>

        {/* CPU & Memory POST */}
        <div className="pt-2 space-y-1">
          <div>
            CPU : <span className="text-white">{cpu.name}</span> @ {cpu.clockGhz.toFixed(2)}GHz (
            {cpu.cores}C/{effectiveThreads}T)
          </div>
          <div>
            Speed : {cpu.clockGhz.toFixed(2)} GHz • GPU : {hardware.gpu}
          </div>
          <div>
            Memory Testing : <span className="text-white">{ramTestedMb}MB</span>{' '}
            {ramTestedMb >= targetRamMb ? (
              <span className="text-[#55ff55] font-bold">OK</span>
            ) : (
              <span className="dos-cursor" />
            )}
            <span className="text-[#9ca3af] ml-2">
              (DDR3-{hardware.ramSpeedMhz} Dual-Channel Mode)
            </span>
          </div>
        </div>

        {/* Device Detection Phase */}
        {step >= 1 && (
          <div className="pt-2 space-y-0.5">
            <div className="text-white">
              SATA Controller [{bios.sataControllerEnabled ? bios.sataMode : 'Disabled'}] ...
            </div>
            <div className="pl-3 space-y-0.5">
              <div>
                Primary SATA Device :{' '}
                {ssdConnected && ssd ? (
                  <span className="text-white">
                    {ssd.model} (SATA III){' '}
                    {bios.bootMode === 'UEFI' && ssd.hasWindowsBootManager
                      ? '[Windows Boot Manager]'
                      : ''}
                  </span>
                ) : (
                  <span className="text-[#ff5555]">Not Detected</span>
                )}
              </div>
              <div>
                CD-ROM / DVD Drive :{' '}
                {hardware.opticalAttached && bios.sataControllerEnabled ? (
                  <span className="text-white">{hardware.opticalDrive}</span>
                ) : (
                  <span className="text-[#737373]">Not Detected</span>
                )}
              </div>
            </div>
          </div>
        )}

        {step >= 2 && (
          <div className="pt-1 space-y-0.5">
            <div>
              Initializing USB Controllers ..{' '}
              <span className="text-white">
                {bios.usbControllerEnabled ? 'Done.' : 'Disabled.'}
              </span>
            </div>
            <div className="pl-3">
              USB Mass Storage :{' '}
              {usbConnected && usb ? (
                <span className="text-[#ffff55]">SanDisk USB (16 GB)</span>
              ) : (
                <span className="text-[#737373]">None</span>
              )}
            </div>
            <div className="pl-3">
              Keyboard :{' '}
              {hardware.connections.keyboardConnected ? (
                <span className="text-white">Detected</span>
              ) : (
                <span className="text-[#ff5555] font-bold">
                  Keyboard Error or No Keyboard Present
                </span>
              )}
            </div>
          </div>
        )}

        {step >= 3 && (
          <div className="pt-1 space-y-0.5">
            <div>
              Network Controller : <span className="text-white">{hardware.networkAdapter}</span> [
              {bios.onboardLan ? 'Enabled' : 'Disabled'}]
            </div>
            <div>
              Boot Mode : <span className="text-[#55ffff]">{bios.bootMode}</span> • 1st Boot
              Device : <span className="text-white">{bios.bootOrder[0]}</span>
            </div>
          </div>
        )}

        {step >= 4 && (
          <div className="pt-2 text-white">
            {pendingAction === 'SETUP'
              ? 'Entering SETUP...'
              : pendingAction === 'BOOT_MENU'
                ? 'Entering Boot Menu...'
                : 'Booting system...'}
            <span className="dos-cursor ml-1" />
          </div>
        )}
      </div>

      {/* Bottom POST Prompt Bar */}
      <div className="border-t border-[#333333] pt-3 flex flex-wrap items-center justify-between gap-2 text-[16px]">
        <div>
          Press <span className="text-white font-bold">DEL</span> to run Setup,{' '}
          <span className="text-white font-bold">F8</span> or{' '}
          <span className="text-white font-bold">F11</span> for BBS POPUP Boot Menu
        </div>
        <div className="text-[#9ca3af] text-[14.5px]">
          {pendingAction === 'SETUP' && (
            <span className="text-[#ffff55]">[DEL: Entering Setup]</span>
          )}
          {pendingAction === 'BOOT_MENU' && (
            <span className="text-[#55ffff]">[Boot Menu Selected]</span>
          )}
          {pendingAction === 'NONE' && hardware.biosId}
        </div>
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
