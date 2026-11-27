import { useMemo } from 'react';
import {
  formatSizeMB,
  getUnallocatedRegions,
  getVisibleDisks,
} from '../../engine/diskEngine';
import { useSimulationStore } from '../../store';

export function DiskManagementApp() {
  const disks = useSimulationStore((s) => s.disks);
  const hardware = useSimulationStore((s) => s.hardware);
  const bios = useSimulationStore((s) => s.bios);
  const visibleDisks = useMemo(() => getVisibleDisks(disks, hardware, bios), [bios, disks, hardware]);

  const volumes = useMemo(() => {
    const list: Array<{
      id: string;
      volume: string;
      layout: string;
      type: string;
      fs: string;
      status: string;
      capacityMB: number;
      freeMB: number;
      pctFree: number;
    }> = [];

    for (const d of visibleDisks) {
      for (const p of d.partitions) {
        const freeMB = Math.max(0, p.sizeMB - p.usedMB);
        const pctFree = p.sizeMB > 0 ? Math.round((freeMB / p.sizeMB) * 100) : 0;
        const statusFlags =
          p.type === 'System'
            ? d.partitionStyle === 'GPT'
              ? 'Healthy (EFI System Partition)'
              : 'Healthy (System, Active, Primary Partition)'
            : p.type === 'Recovery'
              ? 'Healthy (Recovery Partition)'
              : p.type === 'MSR (Reserved)'
                ? 'Healthy (MSR Reserved)'
                : p.isWindowsTarget
                  ? 'Healthy (Boot, Page File, Crash Dump, Primary Partition)'
                  : 'Healthy (Primary Partition)';

        list.push({
          id: p.id,
          volume: p.driveLetter ? `${p.label || 'Local Disk'} (${p.driveLetter}:)` : p.label || '',
          layout: 'Simple',
          type: 'Basic',
          fs: p.filesystem === 'NONE' ? '' : p.filesystem,
          status: statusFlags,
          capacityMB: p.sizeMB,
          freeMB,
          pctFree,
        });
      }
    }
    return list;
  }, [visibleDisks]);

  return (
    <div className="flex-1 flex flex-col min-h-0 text-[11.5px]" data-testid="disk-management-app">
      {/* Top Volume List */}
      <div className="h-[44%] border-b-2 border-[#c8c8c8] overflow-y-auto win-scroll bg-white">
        <table className="w-full text-left border-collapse">
          <thead className="bg-[#f0f0f0] border-b border-[#cccccc] text-[#222222] sticky top-0">
            <tr>
              <th className="py-1 px-2 font-normal border-r border-[#d9d9d9]">Volume</th>
              <th className="py-1 px-2 font-normal border-r border-[#d9d9d9]">Layout</th>
              <th className="py-1 px-2 font-normal border-r border-[#d9d9d9]">File System</th>
              <th className="py-1 px-2 font-normal border-r border-[#d9d9d9]">Status</th>
              <th className="py-1 px-2 font-normal border-r border-[#d9d9d9] text-right">
                Capacity
              </th>
              <th className="py-1 px-2 font-normal border-r border-[#d9d9d9] text-right">
                Free Space
              </th>
              <th className="py-1 px-2 font-normal text-right">% Free</th>
            </tr>
          </thead>
          <tbody>
            {volumes.map((v) => (
              <tr key={v.id} className="border-b border-[#f0f0f0] hover:bg-[#e5f3ff]">
                <td className="py-1 px-2 font-medium">{v.volume || '(System / Hidden)'}</td>
                <td className="py-1 px-2">{v.layout}</td>
                <td className="py-1 px-2">{v.fs || 'RAW'}</td>
                <td className="py-1 px-2">{v.status}</td>
                <td className="py-1 px-2 text-right whitespace-nowrap">
                  {formatSizeMB(v.capacityMB)}
                </td>
                <td className="py-1 px-2 text-right whitespace-nowrap">
                  {formatSizeMB(v.freeMB)}
                </td>
                <td className="py-1 px-2 text-right whitespace-nowrap">{v.pctFree}%</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Bottom Graphical Disk & Partition Layout */}
      <div className="flex-1 overflow-y-auto win-scroll bg-[#f7f7f7] p-3 space-y-3">
        {visibleDisks.map((disk) => {
          const unallocs = getUnallocatedRegions(disk).map((u) => ({
            kind: 'UNALLOCATED' as const,
            startMB: u.startMB,
            sizeMB: u.sizeMB,
            key: `u-${disk.id}-${u.startMB}`,
          }));
          const parts = disk.partitions.map((p) => ({
            kind: 'PARTITION' as const,
            startMB: p.startMB,
            sizeMB: p.sizeMB,
            key: p.id,
            part: p,
          }));
          const segments = [...parts, ...unallocs].sort((a, b) => a.startMB - b.startMB);

          return (
            <div key={disk.key} className="flex border border-[#bcbcbc] bg-white min-h-[78px]">
              {/* Left Disk Label */}
              <div className="w-36 bg-[#ececec] border-r border-[#bcbcbc] p-2 shrink-0 flex flex-col justify-center">
                <div className="font-semibold text-[#111111]">Disk {disk.id}</div>
                <div className="text-[10.5px] text-[#444444]">
                  {disk.isRemovable ? 'Removable' : 'Basic'} ({disk.partitionStyle})
                </div>
                <div className="text-[10.5px] text-[#444444]">{formatSizeMB(disk.capacityMB)}</div>
                <div className="text-[10px] text-[#107c10] font-medium">Online</div>
              </div>

              {/* Partition Blocks */}
              <div className="flex-1 flex p-1.5 gap-1 overflow-x-auto">
                {segments.map((seg) => {
                  const pct = Math.max(12, Math.round((seg.sizeMB / disk.capacityMB) * 100));
                  if (seg.kind === 'UNALLOCATED') {
                    return (
                      <div
                        key={seg.key}
                        style={{ flexGrow: pct, flexBasis: '110px' }}
                        className="border border-[#999999] flex flex-col min-w-[100px]"
                      >
                        <div className="h-2.5 bg-black" />
                        <div className="p-1.5 text-[10.5px]">
                          <div className="font-semibold">{formatSizeMB(seg.sizeMB)}</div>
                          <div className="text-[#555555]">Unallocated</div>
                        </div>
                      </div>
                    );
                  }

                  const p = seg.part;
                  return (
                    <div
                      key={seg.key}
                      style={{ flexGrow: pct, flexBasis: '125px' }}
                      className="border border-[#7a9cc6] flex flex-col min-w-[115px] bg-white"
                    >
                      <div className="h-2.5 bg-[#003399]" />
                      <div className="p-1.5 text-[10.5px] leading-tight space-y-0.5">
                        <div className="font-semibold truncate">
                          {p.driveLetter
                            ? `${p.label || 'Local Disk'} (${p.driveLetter}:)`
                            : p.label || p.type}
                        </div>
                        <div>
                          {formatSizeMB(p.sizeMB)} {p.filesystem !== 'NONE' ? p.filesystem : ''}
                        </div>
                        <div className="text-[#555555] truncate">
                          Healthy ({p.type})
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
