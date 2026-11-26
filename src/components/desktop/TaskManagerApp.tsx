import { useEffect, useState } from 'react';
import { getCpuSpec, isDiskPhysicallyConnected } from '../../engine/hardware';
import { useSimulationStore } from '../../store';

const BASE_PROCESSES = [
  { name: 'System', cpu: 0.4, memMb: 36, disk: '0.1 MB/s' },
  { name: 'Windows Explorer', cpu: 1.2, memMb: 118, disk: '0.2 MB/s' },
  { name: 'Desktop Window Manager', cpu: 1.8, memMb: 94, disk: '0.0 MB/s' },
  { name: 'Antimalware Service Executable', cpu: 0.9, memMb: 185, disk: '0.3 MB/s' },
  { name: 'Service Host: Local System', cpu: 0.5, memMb: 72, disk: '0.0 MB/s' },
  { name: 'Task Manager', cpu: 1.1, memMb: 44, disk: '0.0 MB/s' },
  { name: 'Runtime Broker', cpu: 0.2, memMb: 31, disk: '0.0 MB/s' },
];

export function TaskManagerApp() {
  const hardware = useSimulationStore((s) => s.hardware);
  const bios = useSimulationStore((s) => s.bios);
  const disks = useSimulationStore((s) => s.disks);

  const cpu = getCpuSpec(hardware.cpuId);
  const logicalProcessors = bios.hyperThreading ? cpu.threads : cpu.cores;

  const [tab, setTab] = useState<'PERFORMANCE' | 'PROCESSES'>('PERFORMANCE');
  const [cpuHistory, setCpuHistory] = useState<number[]>(() => [
    12, 14, 18, 15, 11, 16, 20, 14, 12, 15, 17, 13, 12, 14, 16, 15, 13, 11, 14, 12,
  ]);
  const [memUsedGb, setMemUsedGb] = useState(() =>
    Math.min(hardware.ramGb * 0.72, Math.max(1.3, hardware.ramGb * 0.18))
  );
  const [uptimeSec, setUptimeSec] = useState(42);

  useEffect(() => {
    const id = window.setInterval(() => {
      setUptimeSec((s) => s + 1);
      setCpuHistory((prev) => {
        const last = prev[prev.length - 1] ?? 14;
        const delta = Math.round((Math.sin(Date.now() / 1100) + Math.cos(Date.now() / 650)) * 4);
        const next = Math.max(4, Math.min(68, last + delta));
        return [...prev.slice(1), next];
      });
      setMemUsedGb((prev) => {
        const base = Math.min(hardware.ramGb * 0.75, Math.max(1.25, hardware.ramGb * 0.17));
        const jitter = Math.sin(Date.now() / 2200) * 0.08;
        return Number(Math.max(0.9, Math.min(hardware.ramGb - 0.2, (prev + base) / 2 + jitter)).toFixed(2));
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [hardware.ramGb]);

  const currentCpuPct = cpuHistory[cpuHistory.length - 1] ?? 12;
  const memPct = Math.round((memUsedGb / hardware.ramGb) * 100);
  const ssd = disks.find((d) => d.key === 'disk-0');
  const ssdConnected = isDiskPhysicallyConnected(ssd, hardware, bios);

  const points = cpuHistory
    .map((val, idx) => {
      const x = (idx / (cpuHistory.length - 1)) * 280;
      const y = 90 - (val / 100) * 86;
      return `${x},${y}`;
    })
    .join(' ');

  const hh = String(Math.floor(uptimeSec / 3600)).padStart(2, '0');
  const mm = String(Math.floor((uptimeSec % 3600) / 60)).padStart(2, '0');
  const ss = String(uptimeSec % 60).padStart(2, '0');

  return (
    <div className="flex-1 flex flex-col min-h-0 text-[12px]" data-testid="task-manager-app">
      {/* Tabs */}
      <div className="flex border-b border-[#d9d9d9] bg-[#f5f5f5] px-2 pt-1 shrink-0">
        <button
          type="button"
          onClick={() => setTab('PROCESSES')}
          className={`px-3 py-1.5 border-t border-l border-r cursor-pointer ${
            tab === 'PROCESSES'
              ? 'bg-white border-[#d9d9d9] text-black font-medium -mb-px'
              : 'border-transparent text-[#555555] hover:bg-[#eaeaea]'
          }`}
        >
          Processes
        </button>
        <button
          type="button"
          onClick={() => setTab('PERFORMANCE')}
          className={`px-3 py-1.5 border-t border-l border-r cursor-pointer ${
            tab === 'PERFORMANCE'
              ? 'bg-white border-[#d9d9d9] text-black font-medium -mb-px'
              : 'border-transparent text-[#555555] hover:bg-[#eaeaea]'
          }`}
        >
          Performance
        </button>
      </div>

      {tab === 'PROCESSES' ? (
        <div className="flex-1 overflow-y-auto win-scroll">
          <table className="w-full text-left border-collapse">
            <thead className="bg-[#f9f9f9] border-b border-[#e5e5e5] sticky top-0">
              <tr>
                <th className="py-1.5 px-3 font-normal">Name</th>
                <th className="py-1.5 px-3 font-normal text-right bg-[#fff4ce]/60">
                  {currentCpuPct}% CPU
                </th>
                <th className="py-1.5 px-3 font-normal text-right bg-[#fff4ce]/60">
                  {memPct}% Memory
                </th>
                <th className="py-1.5 px-3 font-normal text-right">Disk</th>
              </tr>
            </thead>
            <tbody>
              {BASE_PROCESSES.map((p) => (
                <tr key={p.name} className="border-b border-[#f0f0f0] hover:bg-[#e5f3ff]">
                  <td className="py-1.5 px-3">{p.name}</td>
                  <td className="py-1.5 px-3 text-right font-mono">{p.cpu.toFixed(1)}%</td>
                  <td className="py-1.5 px-3 text-right font-mono">{p.memMb.toFixed(1)} MB</td>
                  <td className="py-1.5 px-3 text-right font-mono">{p.disk}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="flex-1 overflow-y-auto win-scroll p-4 space-y-4">
          {/* CPU Header + Graph */}
          <div className="space-y-2">
            <div className="flex items-baseline justify-between flex-wrap gap-2">
              <div className="text-lg font-light text-[#111111]">CPU</div>
              <div className="text-xs font-medium text-[#005a9e]">{cpu.name}</div>
            </div>

            <div className="border border-[#117dbb] bg-[#fbfdff] p-2">
              <svg viewBox="0 0 280 92" className="w-full h-24">
                <line x1="0" y1="23" x2="280" y2="23" stroke="#d9ebf7" strokeWidth="1" />
                <line x1="0" y1="46" x2="280" y2="46" stroke="#d9ebf7" strokeWidth="1" />
                <line x1="0" y1="69" x2="280" y2="69" stroke="#d9ebf7" strokeWidth="1" />
                <polygon
                  points={`0,92 ${points} 280,92`}
                  fill="rgba(17, 125, 187, 0.16)"
                />
                <polyline
                  points={points}
                  fill="none"
                  stroke="#117dbb"
                  strokeWidth="1.8"
                />
              </svg>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1">
              <div>
                <div className="text-[11px] text-[#666666]">Utilization</div>
                <div className="text-base font-normal">{currentCpuPct}%</div>
              </div>
              <div>
                <div className="text-[11px] text-[#666666]">Speed</div>
                <div className="text-base font-normal">{cpu.clockGhz.toFixed(2)} GHz</div>
              </div>
              <div>
                <div className="text-[11px] text-[#666666]">Cores / Logical</div>
                <div className="text-base font-normal">
                  {cpu.cores} / {logicalProcessors}
                </div>
              </div>
              <div>
                <div className="text-[11px] text-[#666666]">Virtualization</div>
                <div className="text-base font-normal">
                  {bios.virtualization ? 'Enabled' : 'Disabled'}
                </div>
              </div>
            </div>
          </div>

          {/* Memory & Storage Summary */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-[#e5e5e5]">
            <div className="border border-[#dcdcdc] p-3 space-y-1.5">
              <div className="flex justify-between items-baseline">
                <span className="font-semibold text-[#6b21a8]">Memory</span>
                <span className="text-[11px] text-[#555555]">
                  {hardware.ramGb}.0 GB DDR3-{hardware.ramSpeedMhz}
                </span>
              </div>
              <div className="w-full h-3 bg-[#f3e8ff] border border-[#c084fc]">
                <div className="h-full bg-[#9333ea]" style={{ width: `${memPct}%` }} />
              </div>
              <div className="text-[11px] text-[#444444]">
                In use: <strong>{memUsedGb.toFixed(2)} GB</strong> • Available:{' '}
                <strong>{Math.max(0, hardware.ramGb - memUsedGb).toFixed(2)} GB</strong> ({memPct}%)
              </div>
            </div>

            <div className="border border-[#dcdcdc] p-3 space-y-1 text-[11px]">
              <div className="font-semibold text-[#15803d]">Disk 0 (C:) &amp; System</div>
              <div>Primary Drive: {ssdConnected && ssd ? ssd.model : 'Disconnected'}</div>
              <div>GPU: {hardware.gpu}</div>
              <div>
                Up time: <span className="font-mono">0:{hh}:{mm}:{ss}</span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
