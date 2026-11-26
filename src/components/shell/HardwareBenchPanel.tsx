import { useState } from 'react';
import {
  Cpu,
  HardDrive,
  MemoryStick,
  Power,
  RotateCcw,
  Settings2,
  Usb,
  X,
  Disc,
  ShieldAlert,
  ArrowUp,
  ArrowDown,
} from 'lucide-react';
import {
  CPU_CATALOG,
  RAM_CAPACITY_OPTIONS,
  getBootCategoryLabel,
  getCpuSpec,
} from '../../engine/hardware';
import { formatSizeMB } from '../../engine/diskEngine';
import { useSimulationStore } from '../../store';

interface HardwareBenchPanelProps {
  open: boolean;
  onClose: () => void;
}

export function HardwareBenchPanel({ open, onClose }: HardwareBenchPanelProps) {
  const hardware = useSimulationStore((s) => s.hardware);
  const bios = useSimulationStore((s) => s.bios);
  const disks = useSimulationStore((s) => s.disks);
  const simState = useSimulationStore((s) => s.state);
  const simulationSpeed = useSimulationStore((s) => s.simulationSpeed);

  const setCpu = useSimulationStore((s) => s.setCpu);
  const setRamGb = useSimulationStore((s) => s.setRamGb);
  const toggleDiskAttached = useSimulationStore((s) => s.toggleDiskAttached);
  const toggleDiskWriteProtected = useSimulationStore((s) => s.toggleDiskWriteProtected);
  const toggleOpticalAttached = useSimulationStore((s) => s.toggleOpticalAttached);
  const toggleConnection = useSimulationStore((s) => s.toggleConnection);
  const applyDiskScenario = useSimulationStore((s) => s.applyDiskScenario);
  const updateBiosConfig = useSimulationStore((s) => s.updateBiosConfig);
  const setBootOrder = useSimulationStore((s) => s.setBootOrder);
  const setSimulationSpeed = useSimulationStore((s) => s.setSimulationSpeed);
  const resetPcFactory = useSimulationStore((s) => s.resetPcFactory);

  const [confirmReset, setConfirmReset] = useState(false);

  if (!open) return null;

  const currentCpu = getCpuSpec(hardware.cpuId);

  const moveBootItem = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= bios.bootOrder.length) return;
    const next = [...bios.bootOrder];
    const tmp = next[idx];
    next[idx] = next[target];
    next[target] = tmp;
    setBootOrder(next);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-end bg-black/70"
      role="dialog"
      aria-modal="true"
      aria-label="PC Hardware Configuration"
    >
      <div className="h-full w-full max-w-xl bg-[#16181d] text-[#e5e7eb] border-l border-[#2e333d] flex flex-col win-ui shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3 bg-[#101216] border-b border-[#2e333d]">
          <div className="flex items-center gap-2">
            <Settings2 className="w-4 h-4 text-[#60a5fa]" />
            <div>
              <h2 className="text-sm font-semibold tracking-wide text-white">
                PC Hardware Configuration
              </h2>
              <p className="text-[11px] text-[#9ca3af]">
                {hardware.motherboard} • {hardware.biosVendor} {hardware.biosVersion}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close hardware panel"
            className="p-1.5 text-[#9ca3af] hover:text-white hover:bg-[#262a33] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-4 space-y-5 text-xs">
          {/* Core Specs */}
          <section className="space-y-2">
            <h3 className="text-[11px] font-semibold uppercase tracking-wider text-[#9ca3af] flex items-center gap-1.5">
              <Cpu className="w-3.5 h-3.5" /> Processor &amp; Memory
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-[#1e2128] p-3 border border-[#2e333d]">
              <label className="block space-y-1">
                <span className="text-[#cbd5e1] font-medium">CPU Model</span>
                <select
                  value={hardware.cpuId}
                  onChange={(e) => setCpu(e.target.value)}
                  className="w-full bg-[#101216] border border-[#3b4252] px-2 py-1.5 text-white text-xs focus:outline-none focus:border-[#60a5fa]"
                >
                  {CPU_CATALOG.map((cpu) => (
                    <option key={cpu.id} value={cpu.id}>
                      {cpu.name} ({cpu.cores}C/{cpu.threads}T)
                    </option>
                  ))}
                </select>
                <p className="text-[11px] text-[#9ca3af]">
                  {currentCpu.clockGhz.toFixed(2)} GHz • {currentCpu.cores} Cores /{' '}
                  {bios.hyperThreading ? currentCpu.threads : currentCpu.cores} Threads •{' '}
                  {currentCpu.cacheMb} MB L3
                </p>
              </label>

              <label className="block space-y-1">
                <span className="text-[#cbd5e1] font-medium flex items-center gap-1">
                  <MemoryStick className="w-3.5 h-3.5" /> Installed RAM (DDR3)
                </span>
                <select
                  value={hardware.ramGb}
                  onChange={(e) => setRamGb(Number(e.target.value))}
                  className="w-full bg-[#101216] border border-[#3b4252] px-2 py-1.5 text-white text-xs focus:outline-none focus:border-[#60a5fa]"
                >
                  {RAM_CAPACITY_OPTIONS.map((gb) => (
                    <option key={gb} value={gb}>
                      {gb} GB DDR3-1600
                    </option>
                  ))}
                </select>
                <p className="text-[11px] text-[#9ca3af]">
                  POST Memory: {hardware.ramGb * 1024} MB
                </p>
              </label>
            </div>
          </section>

          {/* Single Internal SSD + Removable USB */}
          <section className="space-y-2">
            <h3 className="text-[11px] font-semibold uppercase tracking-wider text-[#9ca3af] flex items-center gap-1.5">
              <HardDrive className="w-3.5 h-3.5" /> Storage Drive &amp; USB Installation Media
            </h3>
            <div className="space-y-2">
              {disks.map((disk) => (
                <div
                  key={disk.key}
                  className="bg-[#1e2128] border border-[#2e333d] p-3 space-y-2"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-start gap-2">
                      {disk.isRemovable ? (
                        <Usb className="w-4 h-4 text-[#f59e0b] mt-0.5 shrink-0" />
                      ) : (
                        <HardDrive className="w-4 h-4 text-[#60a5fa] mt-0.5 shrink-0" />
                      )}
                      <div>
                        <div className="font-medium text-white flex items-center gap-1.5 flex-wrap">
                          <span>{disk.model}</span>
                          <span className="text-[10px] px-1.5 py-0.5 bg-[#101216] border border-[#3b4252] text-[#cbd5e1]">
                            {disk.isRemovable ? 'Removable USB' : 'SATA III'}
                          </span>
                          <span className="text-[10px] px-1.5 py-0.5 bg-[#101216] border border-[#3b4252] text-[#93c5fd]">
                            {disk.partitionStyle}
                          </span>
                        </div>
                        <p className="text-[11px] text-[#9ca3af]">
                          Usable Capacity: {formatSizeMB(disk.capacityMB)} • Partitions:{' '}
                          {disk.partitions.length}
                          {disk.hasWindowsBootManager ? ' • Windows Installed' : ''}
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => toggleDiskAttached(disk.key)}
                      data-testid={`hw-toggle-${disk.key}`}
                      className={`px-2.5 py-1 text-[11px] font-medium border cursor-pointer shrink-0 ${
                        disk.attached
                          ? 'bg-[#14532d] border-[#22c55e] text-[#dcfce7]'
                          : 'bg-[#3f1d1d] border-[#ef4444] text-[#fee2e2]'
                      }`}
                    >
                      {disk.attached ? 'Connected' : 'Disconnected'}
                    </button>
                  </div>

                  {!disk.isRemovable && (
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-[#2a2f3a]">
                      <label className="inline-flex items-center gap-1.5 text-[11px] text-[#cbd5e1] cursor-pointer">
                        <input
                          type="checkbox"
                          checked={disk.writeProtected}
                          onChange={() => toggleDiskWriteProtected(disk.key)}
                          className="accent-[#ef4444]"
                        />
                        <ShieldAlert className="w-3 h-3 text-[#f87171]" />
                        Write Protected
                      </label>

                      <div className="flex items-center gap-1">
                        <span className="text-[10px] text-[#9ca3af]">Disk Layout:</span>
                        <select
                          aria-label="MidasForce SSD layout preset"
                          defaultValue=""
                          onChange={(e) => {
                            const val = e.target.value as
                              | 'CLEAN_UNALLOCATED'
                              | 'MBR_PREPARTITIONED'
                              | 'GPT_RAW_UNFORMATTED'
                              | 'GPT_TOO_SMALL'
                              | '';
                            if (val) {
                              applyDiskScenario(disk.id, val);
                              e.target.value = '';
                            }
                          }}
                          className="bg-[#101216] border border-[#3b4252] px-1.5 py-0.5 text-[11px] text-[#e5e7eb]"
                        >
                          <option value="" disabled>
                            Reset / Preset...
                          </option>
                          <option value="CLEAN_UNALLOCATED">Clean Unallocated (238.5 GB)</option>
                          <option value="MBR_PREPARTITIONED">MBR Pre-Partitioned</option>
                          <option value="GPT_RAW_UNFORMATTED">GPT RAW (Unformatted)</option>
                          <option value="GPT_TOO_SMALL">GPT Too Small (10 GB)</option>
                        </select>
                      </div>
                    </div>
                  )}
                </div>
              ))}

              {/* Optical Drive */}
              <div className="bg-[#1e2128] border border-[#2e333d] p-3 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Disc className="w-4 h-4 text-[#a78bfa]" />
                  <div>
                    <div className="font-medium text-white">{hardware.opticalDrive}</div>
                    <div className="text-[11px] text-[#9ca3af]">SATA Port 2</div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={toggleOpticalAttached}
                  className={`px-2.5 py-1 text-[11px] font-medium border cursor-pointer ${
                    hardware.opticalAttached
                      ? 'bg-[#14532d] border-[#22c55e] text-[#dcfce7]'
                      : 'bg-[#3f1d1d] border-[#ef4444] text-[#fee2e2]'
                  }`}
                >
                  {hardware.opticalAttached ? 'Connected' : 'Disconnected'}
                </button>
              </div>
            </div>
          </section>

          {/* Physical Cable & Peripheral Switches */}
          <section className="space-y-2">
            <h3 className="text-[11px] font-semibold uppercase tracking-wider text-[#9ca3af]">
              Physical Cables &amp; Peripherals
            </h3>
            <div className="grid grid-cols-2 gap-1.5 bg-[#1e2128] border border-[#2e333d] p-2.5 text-[11px]">
              {(
                [
                  ['ssdSataDataConnected', 'SSD SATA Data Cable'],
                  ['ssdSataPowerConnected', 'SSD SATA Power Cable'],
                  ['monitorConnected', 'Monitor Display Cable'],
                  ['keyboardConnected', 'USB Keyboard'],
                  ['mouseConnected', 'USB Mouse'],
                ] as const
              ).map(([key, label]) => {
                const ok = hardware.connections[key];
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => toggleConnection(key)}
                    className={`px-2 py-1 border flex items-center justify-between cursor-pointer ${
                      ok
                        ? 'bg-[#122b1e] border-[#22c55e] text-[#dcfce7]'
                        : 'bg-[#3f1d1d] border-[#ef4444] text-[#fecaca]'
                    }`}
                  >
                    <span>{label}</span>
                    <span className="font-mono">{ok ? 'ON' : 'OFF'}</span>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Firmware Mode & Boot Order */}
          <section className="space-y-2">
            <h3 className="text-[11px] font-semibold uppercase tracking-wider text-[#9ca3af]">
              Firmware Boot Mode &amp; Boot Priority
            </h3>
            <div className="bg-[#1e2128] border border-[#2e333d] p-3 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-[#cbd5e1] font-medium">Firmware Mode</span>
                <div className="flex border border-[#3b4252]">
                  <button
                    type="button"
                    onClick={() => updateBiosConfig({ bootMode: 'UEFI' })}
                    className={`px-3 py-1 text-[11px] cursor-pointer ${
                      bios.bootMode === 'UEFI'
                        ? 'bg-[#0078d7] text-white font-semibold'
                        : 'bg-[#101216] text-[#9ca3af]'
                    }`}
                  >
                    UEFI (GPT)
                  </button>
                  <button
                    type="button"
                    onClick={() => updateBiosConfig({ bootMode: 'LEGACY' })}
                    className={`px-3 py-1 text-[11px] cursor-pointer ${
                      bios.bootMode === 'LEGACY'
                        ? 'bg-[#0078d7] text-white font-semibold'
                        : 'bg-[#101216] text-[#9ca3af]'
                    }`}
                  >
                    Legacy BIOS (MBR)
                  </button>
                </div>
              </div>

              <div className="space-y-1">
                <div className="text-[11px] text-[#9ca3af]">Boot Device Priority:</div>
                {bios.bootOrder.map((cat, idx) => (
                  <div
                    key={cat}
                    className="flex items-center justify-between bg-[#101216] border border-[#2e333d] px-2.5 py-1.5"
                  >
                    <span className="text-[11px] text-[#e5e7eb]">
                      <span className="text-[#60a5fa] font-mono mr-2">#{idx + 1}</span>
                      {getBootCategoryLabel(cat, disks, hardware, bios)}
                    </span>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => moveBootItem(idx, -1)}
                        aria-label={`Move ${cat} up`}
                        className="p-0.5 hover:bg-[#262a33] disabled:opacity-30 cursor-pointer"
                      >
                        <ArrowUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === bios.bootOrder.length - 1}
                        onClick={() => moveBootItem(idx, 1)}
                        aria-label={`Move ${cat} down`}
                        className="p-0.5 hover:bg-[#262a33] disabled:opacity-30 cursor-pointer"
                      >
                        <ArrowDown className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </section>

          {/* System Components */}
          <section className="space-y-2">
            <h3 className="text-[11px] font-semibold uppercase tracking-wider text-[#9ca3af]">
              System Components ({simState})
            </h3>
            <div className="bg-[#1e2128] border border-[#2e333d] p-3 grid grid-cols-2 gap-y-1.5 gap-x-4 text-[11px]">
              <span className="text-[#9ca3af]">Motherboard</span>
              <span className="text-white">{hardware.motherboard}</span>
              <span className="text-[#9ca3af]">BIOS Firmware</span>
              <span className="text-white">
                {hardware.biosVendor} {hardware.biosVersion}
              </span>
              <span className="text-[#9ca3af]">Graphics Card</span>
              <span className="text-white">{hardware.gpu}</span>
              <span className="text-[#9ca3af]">Network Controller</span>
              <span className="text-white">
                {hardware.networkAdapter} ({bios.onboardLan ? 'Enabled' : 'Disabled'})
              </span>
            </div>
          </section>

          {/* Simulation Speed & Reset PC */}
          <section className="space-y-2">
            <h3 className="text-[11px] font-semibold uppercase tracking-wider text-[#9ca3af]">
              Simulation Controls
            </h3>
            <div className="bg-[#1e2128] border border-[#2e333d] p-3 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-[#cbd5e1]">Timing Speed</span>
                <div className="flex border border-[#3b4252]">
                  <button
                    type="button"
                    onClick={() => setSimulationSpeed(1)}
                    className={`px-3 py-1 text-[11px] cursor-pointer ${
                      simulationSpeed === 1
                        ? 'bg-[#0078d7] text-white font-semibold'
                        : 'bg-[#101216] text-[#9ca3af]'
                    }`}
                  >
                    1x Realistic
                  </button>
                  <button
                    type="button"
                    onClick={() => setSimulationSpeed(2)}
                    className={`px-3 py-1 text-[11px] cursor-pointer ${
                      simulationSpeed === 2
                        ? 'bg-[#0078d7] text-white font-semibold'
                        : 'bg-[#101216] text-[#9ca3af]'
                    }`}
                  >
                    2x Fast
                  </button>
                </div>
              </div>

              <div className="pt-2 border-t border-[#2e333d]">
                {!confirmReset ? (
                  <button
                    type="button"
                    onClick={() => setConfirmReset(true)}
                    className="w-full py-2 px-3 bg-[#3f1d1d] hover:bg-[#5c2323] border border-[#dc2626] text-[#fecaca] font-medium flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    Reset PC (Factory Wipe &amp; Clear CMOS)
                  </button>
                ) : (
                  <div className="space-y-2 bg-[#2b1414] border border-[#dc2626] p-2.5">
                    <p className="text-[11px] text-[#fecaca]">
                      This clears all partitions on MidasForce SSD 256 GB, installed Windows state,
                      user accounts, and CMOS settings. Continue?
                    </p>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          resetPcFactory();
                          setConfirmReset(false);
                          onClose();
                        }}
                        className="flex-1 py-1.5 bg-[#dc2626] hover:bg-[#b91c1c] text-white font-semibold flex items-center justify-center gap-1 cursor-pointer"
                      >
                        <Power className="w-3.5 h-3.5" /> Confirm Full Reset
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmReset(false)}
                        className="px-3 py-1.5 bg-[#262a33] hover:bg-[#343946] text-white cursor-pointer"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
