import { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowUp,
  Disc,
  FileText,
  Folder,
  HardDrive,
  Monitor,
  Usb,
} from 'lucide-react';
import { formatSizeMB, getVisibleDisks } from '../../engine/diskEngine';
import type { VirtualFileEntry } from '../../engine/types';
import { useSimulationStore } from '../../store';

interface MountedDrive {
  letter: string;
  label: string;
  diskModel: string;
  totalMB: number;
  usedMB: number;
  filesystem: string;
  kind: 'FIXED' | 'OPTICAL' | 'USB';
  files: VirtualFileEntry[];
}

export function FileExplorerApp() {
  const disks = useSimulationStore((s) => s.disks);
  const hardware = useSimulationStore((s) => s.hardware);
  const bios = useSimulationStore((s) => s.bios);

  const [currentDriveLetter, setCurrentDriveLetter] = useState<string | null>(null);
  const [folderPath, setFolderPath] = useState<string[]>([]);

  const mountedDrives = useMemo<MountedDrive[]>(() => {
    const list: MountedDrive[] = [];
    const visible = getVisibleDisks(disks, hardware, bios);
    const usedLetters = new Set<string>();

    for (const disk of visible) {
      for (const p of disk.partitions) {
        if (!p.driveLetter) continue;
        usedLetters.add(p.driveLetter);
        list.push({
          letter: p.driveLetter,
          label: p.label || (p.driveLetter === 'C' ? 'Windows' : 'Local Disk'),
          diskModel: disk.model,
          totalMB: p.sizeMB,
          usedMB: p.usedMB,
          filesystem: p.filesystem,
          kind: disk.isRemovable ? 'USB' : 'FIXED',
          files: p.files,
        });
      }
    }

    if (hardware.opticalAttached && bios.sataControllerEnabled) {
      let opticalLetterCode = 'D'.charCodeAt(0);
      while (usedLetters.has(String.fromCharCode(opticalLetterCode))) {
        opticalLetterCode += 1;
      }
      list.push({
        letter: String.fromCharCode(opticalLetterCode),
        label: 'DVD RW Drive',
        diskModel: hardware.opticalDrive,
        totalMB: 0,
        usedMB: 0,
        filesystem: 'UDF',
        kind: 'OPTICAL',
        files: [],
      });
    }

    return list.sort((a, b) => a.letter.localeCompare(b.letter));
  }, [bios, disks, hardware]);

  const activeDrive = mountedDrives.find((d) => d.letter === currentDriveLetter) ?? null;

  const currentEntries = useMemo<VirtualFileEntry[]>(() => {
    if (!activeDrive) return [];
    let entries = activeDrive.files;
    for (const seg of folderPath) {
      const next = entries.find((e) => e.type === 'folder' && e.name === seg);
      if (!next || !next.children) return [];
      entries = next.children;
    }
    return entries;
  }, [activeDrive, folderPath]);

  const addressBar = !activeDrive
    ? 'This PC'
    : `${activeDrive.letter}:\\${folderPath.join('\\')}`;

  const goUp = () => {
    if (folderPath.length > 0) {
      setFolderPath((p) => p.slice(0, -1));
    } else if (currentDriveLetter) {
      setCurrentDriveLetter(null);
    }
  };

  return (
    <div className="flex-1 flex flex-col min-h-0 text-[12px]" data-testid="file-explorer-app">
      {/* Toolbar / Address Bar */}
      <div className="px-2.5 py-1.5 bg-[#f5f6f7] border-b border-[#d9d9d9] flex items-center gap-2 shrink-0">
        <button
          type="button"
          onClick={goUp}
          disabled={!currentDriveLetter}
          aria-label="Back"
          className="p-1 hover:bg-[#e5e5e5] disabled:opacity-35 cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onClick={goUp}
          disabled={!currentDriveLetter}
          aria-label="Up one level"
          className="p-1 hover:bg-[#e5e5e5] disabled:opacity-35 cursor-pointer"
        >
          <ArrowUp className="w-3.5 h-3.5" />
        </button>
        <div className="flex-1 bg-white border border-[#cccccc] px-2.5 py-1 text-[#111111] truncate">
          {addressBar}
        </div>
      </div>

      {/* Main Split: Left Nav + Right Content */}
      <div className="flex-1 min-h-0 flex">
        {/* Navigation Pane */}
        <aside className="w-48 border-r border-[#e5e5e5] bg-[#fafafa] p-2 space-y-1 overflow-y-auto shrink-0">
          <button
            type="button"
            onClick={() => {
              setCurrentDriveLetter(null);
              setFolderPath([]);
            }}
            className={`w-full text-left px-2 py-1 flex items-center gap-1.5 cursor-pointer ${
              !currentDriveLetter ? 'bg-[#cce8ff] text-black font-medium' : 'hover:bg-[#e5f3ff]'
            }`}
          >
            <Monitor className="w-3.5 h-3.5 text-[#0078d7]" />
            <span>This PC</span>
          </button>

          <div className="pl-3 space-y-0.5">
            {mountedDrives.map((d) => (
              <button
                key={d.letter}
                type="button"
                onClick={() => {
                  setCurrentDriveLetter(d.letter);
                  setFolderPath([]);
                }}
                className={`w-full text-left px-2 py-1 flex items-center gap-1.5 truncate cursor-pointer ${
                  currentDriveLetter === d.letter
                    ? 'bg-[#cce8ff] text-black font-medium'
                    : 'hover:bg-[#e5f3ff]'
                }`}
              >
                {d.kind === 'OPTICAL' ? (
                  <Disc className="w-3.5 h-3.5 text-[#555555] shrink-0" />
                ) : d.kind === 'USB' ? (
                  <Usb className="w-3.5 h-3.5 text-[#d97706] shrink-0" />
                ) : (
                  <HardDrive className="w-3.5 h-3.5 text-[#0078d7] shrink-0" />
                )}
                <span className="truncate">
                  {d.label} ({d.letter}:)
                </span>
              </button>
            ))}
          </div>
        </aside>

        {/* Right Pane */}
        <div className="flex-1 overflow-y-auto win-scroll p-4">
          {!activeDrive ? (
            <div className="space-y-4">
              <div className="text-[12px] font-semibold text-[#003399] border-b border-[#e5e5e5] pb-1">
                Devices and drives ({mountedDrives.length})
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {mountedDrives.map((drive) => {
                  const freeMB = Math.max(0, drive.totalMB - drive.usedMB);
                  const pctUsed =
                    drive.totalMB > 0
                      ? Math.min(100, Math.round((drive.usedMB / drive.totalMB) * 100))
                      : 0;

                  return (
                    <button
                      key={drive.letter}
                      type="button"
                      onClick={() => {
                        setCurrentDriveLetter(drive.letter);
                        setFolderPath([]);
                      }}
                      data-testid={`explorer-drive-${drive.letter}`}
                      className="flex items-start gap-3 p-2.5 border border-transparent hover:border-[#99d1ff] hover:bg-[#e5f3ff] text-left cursor-pointer"
                    >
                      {drive.kind === 'OPTICAL' ? (
                        <Disc className="w-9 h-9 text-[#4b5563] shrink-0" />
                      ) : drive.kind === 'USB' ? (
                        <Usb className="w-9 h-9 text-[#d97706] shrink-0" />
                      ) : (
                        <HardDrive className="w-9 h-9 text-[#0078d7] shrink-0" />
                      )}
                      <div className="flex-1 min-w-0 space-y-1">
                        <div className="font-medium text-[#111111] truncate">
                          {drive.label} ({drive.letter}:)
                        </div>
                        {drive.kind !== 'OPTICAL' ? (
                          <>
                            <div className="w-full h-3 bg-[#e6e6e6] border border-[#bcbcbc]">
                              <div
                                className={`h-full ${pctUsed > 85 ? 'bg-[#da2626]' : 'bg-[#26a0da]'}`}
                                style={{ width: `${Math.max(2, pctUsed)}%` }}
                              />
                            </div>
                            <div className="text-[11px] text-[#555555]">
                              {formatSizeMB(freeMB)} free of {formatSizeMB(drive.totalMB)} (
                              {drive.filesystem})
                            </div>
                          </>
                        ) : (
                          <div className="text-[11px] text-[#555555]">
                            {drive.diskModel} · No disc inserted
                          </div>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="space-y-1">
              {currentEntries.length === 0 ? (
                <div className="py-10 text-center text-[#666666]">This folder is empty.</div>
              ) : (
                <table className="w-full text-left border-collapse">
                  <thead className="border-b border-[#e5e5e5] text-[#555555]">
                    <tr>
                      <th className="py-1 px-2 font-normal">Name</th>
                      <th className="py-1 px-2 font-normal w-36">Date modified</th>
                      <th className="py-1 px-2 font-normal w-24">Type</th>
                      <th className="py-1 px-2 font-normal w-24 text-right">Size</th>
                    </tr>
                  </thead>
                  <tbody>
                    {currentEntries.map((entry) => (
                      <tr
                        key={entry.name}
                        onClick={() => {
                          if (entry.type === 'folder') {
                            setFolderPath((p) => [...p, entry.name]);
                          }
                        }}
                        className="hover:bg-[#e5f3ff] cursor-pointer"
                      >
                        <td className="py-1 px-2 flex items-center gap-1.5">
                          {entry.type === 'folder' ? (
                            <Folder className="w-3.5 h-3.5 text-[#eab308] fill-[#fde047]" />
                          ) : (
                            <FileText className="w-3.5 h-3.5 text-[#555555]" />
                          )}
                          <span>{entry.name}</span>
                        </td>
                        <td className="py-1 px-2 text-[#555555]">{entry.modified}</td>
                        <td className="py-1 px-2 text-[#555555]">
                          {entry.type === 'folder' ? 'File folder' : 'File'}
                        </td>
                        <td className="py-1 px-2 text-right text-[#555555]">
                          {entry.sizeKB !== undefined
                            ? `${entry.sizeKB.toLocaleString()} KB`
                            : ''}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Status Bar */}
      <div className="px-3 py-1 bg-[#f5f6f7] border-t border-[#e0e0e0] text-[11px] text-[#444444] shrink-0">
        {!activeDrive
          ? `${mountedDrives.length} items`
          : `${currentEntries.length} items in ${addressBar}`}
      </div>
    </div>
  );
}
