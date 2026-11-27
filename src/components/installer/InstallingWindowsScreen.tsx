import { useEffect, useRef, useState } from 'react';
import { Check } from 'lucide-react';
import { useLabStore, useSimulationStore } from '../../store';
import { SetupWindowFrame } from './SetupWindowFrame';

export function InstallingWindowsScreen() {
  const simState = useSimulationStore((s) => s.state);
  const installer = useSimulationStore((s) => s.installer);
  const simulationSpeed = useSimulationStore((s) => s.simulationSpeed);
  const isSpectating = useLabStore((s) => s.isSpectating);

  const setInstallStages = useSimulationStore((s) => s.setInstallStages);
  const completeWindowsFileInstallation = useSimulationStore(
    (s) => s.completeWindowsFileInstallation
  );
  const restartAfterInstallation = useSimulationStore((s) => s.restartAfterInstallation);

  const [restartCountdown, setRestartCountdown] = useState(10);
  const stagesRef = useRef(installer.stages);
  stagesRef.current = installer.stages;

  // Drive progressive 5-stage Windows installation cleanly
  useEffect(() => {
    if (isSpectating || simState !== 'INSTALLATION') return;

    const tickMs = simulationSpeed === 2 ? 120 : 240;
    const timer = window.setInterval(() => {
      const currentStages = stagesRef.current;
      const activeIdx = currentStages.findIndex((st) => st.status !== 'done');

      if (activeIdx === -1) {
        completeWindowsFileInstallation();
        return;
      }

      const increments = [25, 9, 20, 20, 25];
      const stepDelta = increments[activeIdx] ?? 15;

      const updated = currentStages.map((st, idx) => {
        if (idx < activeIdx) return { ...st, progress: 100, status: 'done' as const };
        if (idx > activeIdx) return st;
        const nextProg = Math.min(100, st.progress + stepDelta);
        return {
          ...st,
          progress: nextProg,
          status: nextProg >= 100 ? ('done' as const) : ('active' as const),
        };
      });

      setInstallStages(updated);
    }, tickMs);

    return () => window.clearInterval(timer);
  }, [completeWindowsFileInstallation, isSpectating, setInstallStages, simState, simulationSpeed]);

  // Countdown during INSTALL_RESTART
  useEffect(() => {
    if (isSpectating || simState !== 'INSTALL_RESTART') return;
    setRestartCountdown(10);
    const interval = window.setInterval(() => {
      setRestartCountdown((prev) => (prev <= 1 ? 0 : prev - 1));
    }, simulationSpeed === 2 ? 500 : 1000);

    return () => window.clearInterval(interval);
  }, [isSpectating, simState, simulationSpeed]);

  useEffect(() => {
    if (!isSpectating && simState === 'INSTALL_RESTART' && restartCountdown === 0) {
      restartAfterInstallation();
    }
  }, [isSpectating, restartAfterInstallation, restartCountdown, simState]);

  const totalPercent = Math.round(
    installer.stages.reduce((acc, s) => acc + s.progress, 0) / installer.stages.length
  );

  if (simState === 'INSTALL_RESTART') {
    return (
      <SetupWindowFrame testId="install-restart-screen" disableClose>
        <div className="flex-1 flex flex-col justify-between py-2">
          <div className="space-y-4">
            <h1 className="text-[20px] font-normal text-[#003399]">
              Windows needs to restart to continue
            </h1>
            <p className="text-[13px] text-[#222222]">
              Restarting in {restartCountdown} second{restartCountdown === 1 ? '' : 's'}...
            </p>
            <div className="w-full h-4 bg-[#e6e6e6] border border-[#bcbcbc] overflow-hidden">
              <div
                className="h-full win-progress-bar transition-all duration-300"
                style={{ width: `${((10 - restartCountdown) / 10) * 100}%` }}
              />
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="button"
              onClick={restartAfterInstallation}
              data-testid="restart-now-btn"
              data-kbd-autofocus="true"
              className="win-classic-btn win-classic-btn-primary"
            >
              Restart now
            </button>
          </div>
        </div>
      </SetupWindowFrame>
    );
  }

  return (
    <SetupWindowFrame
      testId="installing-windows-screen"
      disableClose
      footer={
        <>
          <span className="text-[11px] text-[#555555]">
            Installing {installer.edition} to Disk {installer.targetDiskId ?? 0}
          </span>
          <span className="text-[11px] font-semibold text-[#111111]">{totalPercent}%</span>
        </>
      }
    >
      <div className="flex flex-col h-full justify-between">
        <div className="space-y-4">
          <h1 className="text-[20px] font-normal text-[#003399]">Installing Windows</h1>

          <div className="space-y-2.5 pt-2 pl-2">
            {installer.stages.map((stage) => {
              const isDone = stage.status === 'done';
              const isActive = stage.status === 'active';
              return (
                <div
                  key={stage.id}
                  className={`flex items-center justify-between gap-4 text-[13px] ${
                    isActive
                      ? 'font-semibold text-[#111111]'
                      : isDone
                        ? 'text-[#333333]'
                        : 'text-[#888888]'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <span className="w-4 h-4 flex items-center justify-center">
                      {isDone ? (
                        <Check className="w-4 h-4 text-[#107c10]" strokeWidth={3} />
                      ) : isActive ? (
                        <span className="w-2 h-2 rounded-full bg-[#0078d7] animate-pulse" />
                      ) : null}
                    </span>
                    <span>
                      {stage.label}
                      {isActive ? ` (${stage.progress}%)` : ''}
                    </span>
                  </div>

                  {/* Independent per-stage progress bar */}
                  <div className="w-32 h-2 bg-[#eaeaea] border border-[#cccccc] overflow-hidden shrink-0">
                    <div
                      className={`h-full transition-all duration-150 ${
                        isDone ? 'bg-[#107c10]' : 'bg-[#0078d7]'
                      }`}
                      style={{ width: `${stage.progress}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="space-y-2 pt-4">
          <div className="w-full h-3.5 bg-[#e6e6e6] border border-[#bcbcbc] overflow-hidden">
            <div
              className="h-full win-progress-bar transition-all duration-200"
              style={{ width: `${totalPercent}%` }}
            />
          </div>
          <p className="text-[11.5px] text-[#555555]">
            Your PC will restart several times. This might take a while.
          </p>
        </div>
      </div>
    </SetupWindowFrame>
  );
}
