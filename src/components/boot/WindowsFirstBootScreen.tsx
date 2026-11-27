import { useEffect, useState } from 'react';
import { Win10Spinner } from '../common/Win10Spinner';
import { WindowsLogo } from '../common/WindowsLogo';
import { useLabStore, useSimulationStore } from '../../store';

const FIRST_BOOT_MESSAGES = [
  { label: 'Getting devices ready', showPercent: true },
  { label: 'Getting ready', showPercent: false },
  { label: 'Preparing devices', showPercent: false },
  { label: 'Preparing Windows', showPercent: false },
  { label: 'Applying system settings', showPercent: false },
];

export function WindowsFirstBootScreen() {
  const simState = useSimulationStore((s) => s.state);
  const oobeCompleted = useSimulationStore((s) => s.oobe.completed);
  const simulationSpeed = useSimulationStore((s) => s.simulationSpeed);
  const isSpectating = useLabStore((s) => s.isSpectating);

  const transitionTo = useSimulationStore((s) => s.transitionTo);
  const triggerHddActivity = useSimulationStore((s) => s.triggerHddActivity);

  const [msgIndex, setMsgIndex] = useState(0);
  const [devicePercent, setDevicePercent] = useState(0);

  // Handle SHUTDOWN state cleanly
  useEffect(() => {
    if (isSpectating || simState !== 'SHUTDOWN') return;
    const t = window.setTimeout(
      () => transitionTo('OFF'),
      simulationSpeed === 2 ? 900 : 1800
    );
    return () => window.clearTimeout(t);
  }, [isSpectating, simState, simulationSpeed, transitionTo]);

  // Handle normal subsequent boot (WINDOWS_STARTUP -> WINDOWS_LOGIN)
  useEffect(() => {
    if (isSpectating || simState !== 'WINDOWS_STARTUP') return;
    triggerHddActivity();
    const t = window.setTimeout(
      () => transitionTo('WINDOWS_LOGIN'),
      simulationSpeed === 2 ? 700 : 1400
    );
    return () => window.clearTimeout(t);
  }, [isSpectating, simState, simulationSpeed, transitionTo, triggerHddActivity]);

  // Handle WINDOWS_FIRST_BOOT stage progression
  useEffect(() => {
    if (isSpectating || simState !== 'WINDOWS_FIRST_BOOT') return;
    setMsgIndex(0);
    setDevicePercent(0);

    const tick = simulationSpeed === 2 ? 220 : 420;
    let step = 0;

    const interval = window.setInterval(() => {
      step += 1;
      triggerHddActivity();
      if (step <= 4) {
        setMsgIndex(0);
        setDevicePercent(step * 25);
      } else if (step <= 8) {
        setMsgIndex(step - 4);
      } else {
        window.clearInterval(interval);
        transitionTo(oobeCompleted ? 'WINDOWS_LOGIN' : 'OOBE_REGION');
      }
    }, tick);

    return () => window.clearInterval(interval);
  }, [isSpectating, oobeCompleted, simState, simulationSpeed, transitionTo, triggerHddActivity]);

  if (simState === 'SHUTDOWN') {
    return (
      <div
        className="w-full h-full win-ui bg-[#0078d7] text-white flex flex-col items-center justify-center gap-5"
        data-testid="windows-shutdown-screen"
      >
        <Win10Spinner size={42} />
        <div className="text-xl font-light tracking-wide">Shutting down</div>
      </div>
    );
  }

  if (simState === 'WINDOWS_STARTUP') {
    return (
      <div
        className="w-full h-full bg-black text-white win-ui flex flex-col items-center justify-center gap-12 p-6"
        data-testid="windows-startup-screen"
      >
        <WindowsLogo size={96} color="#00a4ef" />
        <Win10Spinner size={38} />
      </div>
    );
  }

  const current = FIRST_BOOT_MESSAGES[msgIndex] ?? FIRST_BOOT_MESSAGES[0];

  return (
    <div
      className="w-full h-full bg-black text-white win-ui flex flex-col items-center justify-center gap-10 p-6"
      data-testid="windows-first-boot-screen"
    >
      <WindowsLogo size={96} color="#00a4ef" />
      <div className="flex flex-col items-center gap-4">
        <Win10Spinner size={38} />
        <div className="text-[16px] font-light text-white tracking-wide">
          {current.label}
          {current.showPercent ? ` ${devicePercent}%` : ''}
        </div>
      </div>
    </div>
  );
}
