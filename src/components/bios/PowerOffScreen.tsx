import { useEffect } from 'react';
import { Power } from 'lucide-react';
import { useLabStore, useSimulationStore } from '../../store';

export interface PowerOffScreenProps {
  diegetic?: boolean;
}

export function PowerOffScreen({ diegetic = false }: PowerOffScreenProps) {
  const simState = useSimulationStore((s) => s.state);
  const hardware = useSimulationStore((s) => s.hardware);
  const powerOn = useSimulationStore((s) => s.powerOn);
  const transitionTo = useSimulationStore((s) => s.transitionTo);
  const simulationSpeed = useSimulationStore((s) => s.simulationSpeed);
  const isSpectating = useLabStore((s) => s.isSpectating);

  useEffect(() => {
    if (isSpectating || simState !== 'POWERING_ON') return;
    const timer = window.setTimeout(
      () => {
        transitionTo('BIOS_POST');
      },
      simulationSpeed === 2 ? 500 : 1000
    );
    return () => window.clearTimeout(timer);
  }, [isSpectating, simState, simulationSpeed, transitionTo]);

  if (simState === 'POWERING_ON') {
    return (
      <div className="w-full h-full bg-[#000000] flex flex-col items-center justify-center post-screen text-[#9ca3af] select-none">
        <div className="text-xs tracking-wider text-[#808080]">
          Monitor Signal Active — Initializing System Hardware...
        </div>
      </div>
    );
  }

  if (diegetic) {
    return <div className="w-full h-full bg-[#030406] select-none" data-testid="monitor-off-surface" />;
  }

  return (
    <div className="w-full h-full bg-[#07080a] flex flex-col items-center justify-center post-screen select-none relative">
      <div className="border border-[#232832] bg-[#0c0e12] px-8 py-7 text-center max-w-md space-y-5">
        <div className="text-[11px] tracking-[0.18em] uppercase text-[#6b7280]">
          Monitor Standby — No Signal
        </div>
        <div className="space-y-1">
          <div className="text-sm text-[#e5e7eb] font-bold">
            {hardware.motherboard} • {hardware.biosVendor}
          </div>
          <div className="text-xs text-[#9ca3af]">
            BIOS {hardware.biosVersion} • Virtual PC Powered Off
          </div>
        </div>
        <button
          type="button"
          onClick={powerOn}
          data-testid="power-on-btn"
          className="mx-auto inline-flex items-center gap-2.5 px-6 py-2.5 bg-[#111827] hover:bg-[#1f2937] text-white border border-[#374151] hover:border-[#22c55e] text-xs tracking-wider uppercase cursor-pointer transition-colors"
        >
          <Power className="w-4 h-4 text-[#22c55e]" />
          Power On PC
        </button>
        <p className="text-[11px] text-[#6b7280]">
          During POST, press <span className="text-[#d1d5db]">DEL</span> for BIOS Setup Utility or{' '}
          <span className="text-[#d1d5db]">F8 / F11</span> for Boot Menu.
        </p>
      </div>
    </div>
  );
}
