import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Cpu,
  Eraser,
  FolderPlus,
  HardDrive,
  Maximize2,
  RefreshCw,
  Trash2,
} from 'lucide-react';
import {
  buildDiskTableRows,
  formatSizeMB,
  getAdjacentUnallocatedRight,
  validateInstallTarget,
} from '../../engine/diskEngine';
import { useSimulationStore } from '../../store';
import { SetupWindowFrame } from './SetupWindowFrame';

export function DiskPartitionScreen() {
  const disks = useSimulationStore((s) => s.disks);
  const hardware = useSimulationStore((s) => s.hardware);
  const bios = useSimulationStore((s) => s.bios);
  const installer = useSimulationStore((s) => s.installer);

  const transitionTo = useSimulationStore((s) => s.transitionTo);
  const selectDiskRow = useSimulationStore((s) => s.selectDiskRow);
  const createPartition = useSimulationStore((s) => s.createPartition);
  const deletePartition = useSimulationStore((s) => s.deletePartition);
  const formatPartition = useSimulationStore((s) => s.formatPartition);
  const extendPartition = useSimulationStore((s) => s.extendPartition);
  const loadStorageDriver = useSimulationStore((s) => s.loadStorageDriver);
  const startWindowsInstallation = useSimulationStore((s) => s.startWindowsInstallation);

  const rows = useMemo(() => buildDiskTableRows(disks, hardware, bios), [bios, disks, hardware]);

  useEffect(() => {
    if (rows.length === 0) {
      if (installer.selectedRowId !== null) selectDiskRow(null);
      return;
    }
    const stillExists = rows.some((r) => r.rowId === installer.selectedRowId);
    if (!stillExists) {
      selectDiskRow(rows[0].rowId);
    }
  }, [installer.selectedRowId, rows, selectDiskRow]);

  const selectedRow = useMemo(
    () => rows.find((r) => r.rowId === installer.selectedRowId) ?? null,
    [installer.selectedRowId, rows]
  );

  const selectedDisk = useMemo(
    () => (selectedRow ? disks.find((d) => d.id === selectedRow.diskId) ?? null : null),
    [disks, selectedRow]
  );

  const validation = useMemo(
    () => validateInstallTarget(disks, selectedRow, bios.bootMode, hardware, bios),
    [bios, disks, hardware, selectedRow]
  );

  const adjacentUnalloc = useMemo(() => {
    if (!selectedDisk || !selectedRow || selectedRow.kind !== 'PARTITION' || !selectedRow.partitionId) {
      return null;
    }
    return getAdjacentUnallocatedRight(selectedDisk, selectedRow.partitionId);
  }, [selectedDisk, selectedRow]);

  const [inlineMode, setInlineMode] = useState<'NONE' | 'NEW' | 'EXTEND'>('NONE');
  const sizeInputRef = useRef<HTMLInputElement | null>(null);
  const [sizeInputMB, setSizeInputMB] = useState('');

  useEffect(() => {
    if (inlineMode !== 'NONE') {
      sizeInputRef.current?.focus();
    }
  }, [inlineMode]);
  const [actionError, setActionError] = useState('');
  const [refreshFlash, setRefreshFlash] = useState(false);

  const [confirmModal, setConfirmModal] = useState<
    null | 'DELETE' | 'FORMAT' | 'SYSTEM_PARTITIONS'
  >(null);
  const [pendingNewSizeMB, setPendingNewSizeMB] = useState<number>(0);
  const [detailsModalOpen, setDetailsModalOpen] = useState(false);
  const [loadDriverModalOpen, setLoadDriverModalOpen] = useState(false);

  const canDelete = Boolean(
    selectedRow &&
      selectedRow.kind === 'PARTITION' &&
      !selectedRow.diskIsRemovable &&
      !selectedRow.diskWriteProtected
  );
  const canFormat = Boolean(
    selectedRow &&
      selectedRow.kind === 'PARTITION' &&
      selectedRow.partitionRole !== 'MSR (Reserved)' &&
      !selectedRow.diskIsRemovable &&
      !selectedRow.diskWriteProtected
  );
  const canNew = Boolean(
    selectedRow &&
      selectedRow.kind === 'UNALLOCATED' &&
      !selectedRow.diskIsRemovable &&
      !selectedRow.diskWriteProtected &&
      selectedRow.totalSizeMB >= 16
  );
  const canExtend = Boolean(
    selectedRow &&
      selectedRow.kind === 'PARTITION' &&
      selectedRow.partitionRole === 'Primary' &&
      !selectedRow.diskIsRemovable &&
      !selectedRow.diskWriteProtected &&
      adjacentUnalloc &&
      adjacentUnalloc.sizeMB >= 1
  );

  const openNewInline = () => {
    if (!selectedRow || !canNew) return;
    setInlineMode('NEW');
    setSizeInputMB(String(Math.floor(selectedRow.totalSizeMB)));
    setActionError('');
  };

  const openExtendInline = () => {
    if (!selectedRow || !canExtend || !adjacentUnalloc) return;
    setInlineMode('EXTEND');
    setSizeInputMB(String(Math.floor(selectedRow.totalSizeMB + adjacentUnalloc.sizeMB)));
    setActionError('');
  };

  const handleApplyNew = () => {
    if (!selectedRow || !selectedDisk) return;
    const requested = Number(sizeInputMB);
    if (!Number.isFinite(requested) || requested < 16) {
      setActionError('Enter a valid partition size in MB (minimum 16 MB).');
      return;
    }
    if (requested > selectedRow.totalSizeMB) {
      setActionError(
        `Size cannot exceed available unallocated space (${Math.floor(selectedRow.totalSizeMB)} MB).`
      );
      return;
    }

    if (selectedDisk.partitions.length === 0 && requested >= 1024) {
      setPendingNewSizeMB(requested);
      setConfirmModal('SYSTEM_PARTITIONS');
      return;
    }

    const res = createPartition(selectedRow.diskId, selectedRow.startMB, requested, false);
    if (!res.ok) {
      setActionError(res.error ?? 'Failed to create partition.');
    } else {
      setInlineMode('NONE');
      setActionError('');
    }
  };

  const handleConfirmSystemPartitions = (createSystem: boolean) => {
    if (!selectedRow) return;
    const res = createPartition(
      selectedRow.diskId,
      selectedRow.startMB,
      pendingNewSizeMB,
      createSystem
    );
    setConfirmModal(null);
    if (!res.ok) {
      setActionError(res.error ?? 'Failed to create partition.');
    } else {
      setInlineMode('NONE');
      setActionError('');
    }
  };

  const handleApplyExtend = () => {
    if (!selectedRow || !selectedRow.partitionId) return;
    const desired = Number(sizeInputMB);
    const res = extendPartition(selectedRow.diskId, selectedRow.partitionId, desired);
    if (!res.ok) {
      setActionError(res.error ?? 'Unable to extend partition.');
    } else {
      setInlineMode('NONE');
      setActionError('');
    }
  };

  const handleConfirmDelete = () => {
    if (!selectedRow?.partitionId) return;
    const res = deletePartition(selectedRow.diskId, selectedRow.partitionId);
    setConfirmModal(null);
    setInlineMode('NONE');
    if (!res.ok) setActionError(res.error ?? 'Failed to delete partition.');
    else setActionError('');
  };

  const handleConfirmFormat = () => {
    if (!selectedRow?.partitionId) return;
    const res = formatPartition(selectedRow.diskId, selectedRow.partitionId);
    setConfirmModal(null);
    if (!res.ok) setActionError(res.error ?? 'Failed to format partition.');
    else setActionError('');
  };

  const handleRefresh = () => {
    setRefreshFlash(true);
    setActionError('');
    setInlineMode('NONE');
    window.setTimeout(() => setRefreshFlash(false), 300);
  };

  const handleNext = () => {
    if (!selectedRow || !validation.valid) return;
    const res = startWindowsInstallation(selectedRow);
    if (!res.ok) {
      setActionError(res.error ?? 'Could not start Windows installation on selected partition.');
    }
  };

  const ssd = disks.find((d) => d.key === 'disk-0');

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (confirmModal || detailsModalOpen || loadDriverModalOpen) {
        if (e.key === 'Escape') {
          e.preventDefault();
          setConfirmModal(null);
          setDetailsModalOpen(false);
          setLoadDriverModalOpen(false);
        }
        return;
      }

      if (inlineMode !== 'NONE') {
        if (e.key === 'Escape') {
          e.preventDefault();
          setInlineMode('NONE');
          setActionError('');
        }
        return;
      }

      const active = document.activeElement;
      const inInput = active instanceof HTMLElement && active.tagName === 'INPUT';
      if (!inInput && rows.length > 0 && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) {
        e.preventDefault();
        const currIdx = rows.findIndex((r) => r.rowId === selectedRow?.rowId);
        const baseIdx = currIdx === -1 ? 0 : currIdx;
        const nextIdx =
          e.key === 'ArrowDown'
            ? (baseIdx + 1) % rows.length
            : (baseIdx - 1 + rows.length) % rows.length;
        selectDiskRow(rows[nextIdx].rowId);
        setActionError('');
        return;
      }

      if (e.altKey) {
        const k = e.key.toLowerCase();
        if (k === 'r') {
          e.preventDefault();
          handleRefresh();
        } else if (k === 'd' && canDelete) {
          e.preventDefault();
          setConfirmModal('DELETE');
        } else if (k === 'f' && canFormat) {
          e.preventDefault();
          setConfirmModal('FORMAT');
        } else if (k === 'n' && canNew) {
          e.preventDefault();
          openNewInline();
        } else if (k === 'e' && canExtend) {
          e.preventDefault();
          openExtendInline();
        } else if (k === 'l') {
          e.preventDefault();
          setLoadDriverModalOpen(true);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  return (
    <SetupWindowFrame
      title="Windows Setup"
      testId="disk-partition-screen"
      onBack={() => transitionTo('INSTALLATION_TYPE')}
      footer={
        <>
          <div className="flex items-center gap-2 min-w-0">
            {!validation.valid ? (
              <button
                type="button"
                onClick={() => setDetailsModalOpen(true)}
                data-testid="partition-warning-banner"
                className="flex items-center gap-1.5 text-[11.5px] text-[#9b1c1c] hover:underline text-left cursor-pointer truncate"
              >
                <AlertTriangle className="w-3.5 h-3.5 text-[#d97706] shrink-0" />
                <span className="truncate">{validation.summary} (Show details)</span>
              </button>
            ) : (
              <span className="text-[11.5px] text-[#333333] truncate">
                {ssd?.model ?? 'MidasForce SSD 256 GB'} • {bios.bootMode} (
                {bios.bootMode === 'UEFI' ? 'GPT' : 'MBR'})
              </span>
            )}
          </div>
          <button
            type="button"
            disabled={!validation.valid}
            onClick={handleNext}
            data-testid="partition-next-btn"
            data-kbd-autofocus={validation.valid ? 'true' : undefined}
            className="win-classic-btn win-classic-btn-primary shrink-0"
          >
            Next
          </button>
        </>
      }
    >
      <div className="flex flex-col h-full space-y-2.5">
        <div className="flex items-baseline justify-between gap-2">
          <h1 className="text-[19px] font-normal text-[#003399]">
            Where do you want to install Windows?
          </h1>
          <span className="text-[11px] text-[#555555]">
            {ssd?.model} ({bios.bootMode})
          </span>
        </div>

        {/* Authentic Windows 10 Setup Disk & Partition Table */}
        <div
          className={`flex-1 min-h-[165px] border border-[#828790] bg-white overflow-y-auto win-scroll ${
            refreshFlash ? 'opacity-60' : ''
          }`}
        >
          <table className="w-full text-left border-collapse text-[12px]">
            <thead className="bg-[#f0f0f0] border-b border-[#c8c8c8] text-[#222222] sticky top-0 z-10">
              <tr>
                <th className="py-1.5 px-2.5 font-normal border-r border-[#d9d9d9]">Name</th>
                <th className="py-1.5 px-2.5 font-normal border-r border-[#d9d9d9] w-24 text-right">
                  Total Size
                </th>
                <th className="py-1.5 px-2.5 font-normal border-r border-[#d9d9d9] w-24 text-right">
                  Free Space
                </th>
                <th className="py-1.5 px-2.5 font-normal w-32">Type</th>
              </tr>
            </thead>
            <tbody>
              {rows.length === 0 && (
                <tr>
                  <td colSpan={4} className="py-8 px-4 text-center text-[#555555]">
                    We couldn&apos;t find any drives. To get a storage driver, click{' '}
                    <strong>Load driver</strong>.
                  </td>
                </tr>
              )}
              {rows.map((row) => {
                const isSelected = row.rowId === selectedRow?.rowId;
                return (
                  <tr
                    key={row.rowId}
                    onClick={() => {
                      selectDiskRow(row.rowId);
                      setInlineMode('NONE');
                      setActionError('');
                    }}
                    data-testid={`disk-row-${row.diskId}-${row.kind.toLowerCase()}${row.partitionNumber ? `-${row.partitionNumber}` : ''}`}
                    className={`cursor-pointer border-b border-[#f1f1f1] ${
                      isSelected
                        ? 'bg-[#0078d7] text-white'
                        : 'text-[#111111] hover:bg-[#e5f3ff]'
                    }`}
                  >
                    <td className="py-1.5 px-2.5">
                      <div className="flex items-center gap-1.5">
                        <HardDrive className="w-3.5 h-3.5 shrink-0 opacity-80" />
                        <span className="truncate font-normal">{row.name}</span>
                      </div>
                    </td>
                    <td className="py-1.5 px-2.5 text-right whitespace-nowrap">
                      {formatSizeMB(row.totalSizeMB)}
                    </td>
                    <td className="py-1.5 px-2.5 text-right whitespace-nowrap">
                      {formatSizeMB(row.freeSpaceMB)}
                    </td>
                    <td className="py-1.5 px-2.5 whitespace-nowrap">{row.typeLabel}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Authentic Partition Action Buttons */}
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 pt-0.5 text-[12px]">
          <button
            type="button"
            onClick={handleRefresh}
            data-testid="part-btn-refresh"
            className="inline-flex items-center gap-1 text-[#003399] hover:underline cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Refresh
          </button>

          <button
            type="button"
            disabled={!canDelete}
            onClick={() => setConfirmModal('DELETE')}
            data-testid="part-btn-delete"
            className="inline-flex items-center gap-1 text-[#003399] hover:underline disabled:text-[#999999] disabled:no-underline cursor-pointer disabled:cursor-not-allowed"
          >
            <Trash2 className="w-3.5 h-3.5" />
            Delete
          </button>

          <button
            type="button"
            disabled={!canFormat}
            onClick={() => setConfirmModal('FORMAT')}
            data-testid="part-btn-format"
            className="inline-flex items-center gap-1 text-[#003399] hover:underline disabled:text-[#999999] disabled:no-underline cursor-pointer disabled:cursor-not-allowed"
          >
            <Eraser className="w-3.5 h-3.5" />
            Format
          </button>

          <button
            type="button"
            disabled={!canNew}
            onClick={openNewInline}
            data-testid="part-btn-new"
            data-kbd-autofocus={!validation.valid && canNew ? 'true' : undefined}
            className="inline-flex items-center gap-1 text-[#003399] hover:underline disabled:text-[#999999] disabled:no-underline cursor-pointer disabled:cursor-not-allowed"
          >
            <FolderPlus className="w-3.5 h-3.5" />
            New
          </button>

          <button
            type="button"
            disabled={!canExtend}
            onClick={openExtendInline}
            data-testid="part-btn-extend"
            className="inline-flex items-center gap-1 text-[#003399] hover:underline disabled:text-[#999999] disabled:no-underline cursor-pointer disabled:cursor-not-allowed"
          >
            <Maximize2 className="w-3.5 h-3.5" />
            Extend
          </button>

          <button
            type="button"
            onClick={() => setLoadDriverModalOpen(true)}
            data-testid="part-btn-load-driver"
            className="inline-flex items-center gap-1 text-[#003399] hover:underline cursor-pointer"
          >
            <Cpu className="w-3.5 h-3.5" />
            Load driver
          </button>
        </div>

        {/* Inline Size Input for New / Extend */}
        {inlineMode !== 'NONE' && selectedRow && (
          <div
            className="bg-[#f4f7fb] border border-[#b4c7dc] px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-[12px]"
            data-testid={`inline-${inlineMode.toLowerCase()}-panel`}
          >
            <div className="flex items-center gap-2">
              <label htmlFor="partition-size-mb" className="font-medium text-[#111111]">
                {inlineMode === 'NEW' ? 'Size:' : 'New Total Size:'}
              </label>
              <input
                ref={sizeInputRef}
                id="partition-size-mb"
                type="number"
                min={16}
                max={
                  inlineMode === 'NEW'
                    ? Math.floor(selectedRow.totalSizeMB)
                    : Math.floor(selectedRow.totalSizeMB + (adjacentUnalloc?.sizeMB ?? 0))
                }
                value={sizeInputMB}
                data-kbd-autofocus="true"
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    if (inlineMode === 'NEW') handleApplyNew();
                    else handleApplyExtend();
                  }
                }}
                onChange={(e) => {
                  setSizeInputMB(e.target.value);
                  setActionError('');
                }}
                data-testid="partition-size-input"
                className="w-32 border border-[#7a7a7a] bg-white px-2 py-0.5 text-[12px] text-right font-mono"
              />
              <span className="text-[#444444]">
                MB (Max:{' '}
                {inlineMode === 'NEW'
                  ? Math.floor(selectedRow.totalSizeMB)
                  : Math.floor(selectedRow.totalSizeMB + (adjacentUnalloc?.sizeMB ?? 0))}{' '}
                MB)
              </span>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={inlineMode === 'NEW' ? handleApplyNew : handleApplyExtend}
                data-testid="partition-size-apply"
                className="win-classic-btn win-classic-btn-primary"
              >
                Apply
              </button>
              <button
                type="button"
                onClick={() => {
                  setInlineMode('NONE');
                  setActionError('');
                }}
                className="win-classic-btn"
              >
                Cancel
              </button>
            </div>
          </div>
        )}

        {actionError && (
          <div className="text-[11.5px] text-[#b91c1c] bg-[#fef2f2] border border-[#fecaca] px-2.5 py-1.5">
            {actionError}
          </div>
        )}
      </div>

      {/* Confirmation Modals */}
      {confirmModal && (
        <div
          className="fixed inset-0 bg-black/45 flex items-center justify-center p-4 z-40"
          data-kbd-modal="true"
        >
          <div className="bg-white text-[#1a1a1a] border border-[#0078d7] shadow-2xl w-full max-w-md">
            <div className="px-4 py-2 border-b border-[#e5e5e5] text-xs font-medium">
              Windows Setup
            </div>
            <div className="p-4 text-[12.5px] leading-relaxed space-y-2">
              {confirmModal === 'DELETE' && (
                <>
                  <p>
                    This partition might contain important files or applications from your computer
                    manufacturer. If you delete <strong>{selectedRow?.name}</strong>, any data
                    stored on it will be lost.
                  </p>
                  <p>Are you sure you want to delete this partition?</p>
                </>
              )}
              {confirmModal === 'FORMAT' && (
                <>
                  <p>
                    This partition might contain important files or applications. If you format{' '}
                    <strong>{selectedRow?.name}</strong>, any data stored on it will be erased.
                  </p>
                  <p>Continue formatting this partition as NTFS?</p>
                </>
              )}
              {confirmModal === 'SYSTEM_PARTITIONS' && (
                <>
                  <p>
                    To ensure that all Windows features work correctly, Windows might create
                    additional partitions for system files (
                    {bios.bootMode === 'UEFI'
                      ? '100 MB EFI System + 16 MB MSR'
                      : '500 MB System Reserved'}
                    ).
                  </p>
                </>
              )}
            </div>
            <div className="px-4 py-2.5 bg-[#f0f0f0] border-t border-[#dfdfdf] flex justify-end gap-2">
              {confirmModal === 'DELETE' && (
                <>
                  <button
                    type="button"
                    onClick={handleConfirmDelete}
                    data-testid="confirm-delete-ok"
                    data-kbd-autofocus="true"
                    className="win-classic-btn win-classic-btn-primary"
                  >
                    OK
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmModal(null)}
                    className="win-classic-btn"
                  >
                    Cancel
                  </button>
                </>
              )}
              {confirmModal === 'FORMAT' && (
                <>
                  <button
                    type="button"
                    onClick={handleConfirmFormat}
                    data-testid="confirm-format-ok"
                    data-kbd-autofocus="true"
                    className="win-classic-btn win-classic-btn-primary"
                  >
                    OK
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmModal(null)}
                    className="win-classic-btn"
                  >
                    Cancel
                  </button>
                </>
              )}
              {confirmModal === 'SYSTEM_PARTITIONS' && (
                <>
                  <button
                    type="button"
                    onClick={() => handleConfirmSystemPartitions(true)}
                    data-testid="confirm-syspart-ok"
                    data-kbd-autofocus="true"
                    className="win-classic-btn win-classic-btn-primary"
                  >
                    OK
                  </button>
                  <button
                    type="button"
                    onClick={() => handleConfirmSystemPartitions(false)}
                    data-testid="confirm-syspart-primary-only"
                    className="win-classic-btn"
                  >
                    Primary Only
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmModal(null)}
                    className="win-classic-btn"
                  >
                    Cancel
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Validation Error Details */}
      {detailsModalOpen && !validation.valid && (
        <div
          className="fixed inset-0 bg-black/45 flex items-center justify-center p-4 z-40"
          data-kbd-modal="true"
        >
          <div className="bg-white text-[#1a1a1a] border border-[#0078d7] shadow-2xl w-full max-w-md">
            <div className="px-4 py-2 border-b border-[#e5e5e5] text-xs font-medium">
              Windows Setup
            </div>
            <div className="p-4 flex items-start gap-3 text-[12.5px] leading-relaxed">
              <AlertTriangle className="w-6 h-6 text-[#d97706] shrink-0 mt-0.5" />
              <div className="space-y-1.5">
                <div className="font-semibold text-[#111111]">{validation.summary}</div>
                <p className="text-[#333333]">{validation.details}</p>
              </div>
            </div>
            <div className="px-4 py-2.5 bg-[#f0f0f0] border-t border-[#dfdfdf] flex justify-end">
              <button
                type="button"
                onClick={() => setDetailsModalOpen(false)}
                data-kbd-autofocus="true"
                className="win-classic-btn win-classic-btn-primary"
              >
                OK
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Load Storage Controller Driver Dialog */}
      {loadDriverModalOpen && (
        <div
          className="fixed inset-0 bg-black/45 flex items-center justify-center p-4 z-40"
          data-kbd-modal="true"
        >
          <div className="bg-white text-[#1a1a1a] border border-[#0078d7] shadow-2xl w-full max-w-md">
            <div className="px-4 py-2 border-b border-[#e5e5e5] text-xs font-medium">
              Load driver
            </div>
            <div className="p-4 space-y-3 text-[12.5px]">
              <p>
                Select the storage controller driver to install (H61M-DS2 SATA AHCI / RAID
                Controller):
              </p>
              <div className="border border-[#828790] bg-[#f9fafb] p-2.5 space-y-1">
                <div className="font-medium text-[#003399]">
                  Intel(R) Desktop SATA AHCI / RAID Controller (x64)
                </div>
                <div className="text-[11px] text-[#555555]">
                  {bios.sataMode === 'RAID' && !ssd?.driverLoaded
                    ? 'Required to detect MidasForce SSD 256 GB when SATA Mode is RAID.'
                    : 'Storage controller driver ready for MidasForce SSD 256 GB.'}
                </div>
              </div>
            </div>
            <div className="px-4 py-2.5 bg-[#f0f0f0] border-t border-[#dfdfdf] flex justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  loadStorageDriver();
                  setLoadDriverModalOpen(false);
                }}
                data-testid="load-driver-install-btn"
                data-kbd-autofocus="true"
                className="win-classic-btn win-classic-btn-primary"
              >
                Next
              </button>
              <button
                type="button"
                onClick={() => setLoadDriverModalOpen(false)}
                className="win-classic-btn"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </SetupWindowFrame>
  );
}
