import type {
  BiosConfig,
  DiskTableRow,
  FirmwareBootMode,
  HardwareConfig,
  PartitionValidationResult,
  VirtualDisk,
  VirtualFileEntry,
  VirtualPartition,
  WindowsEdition,
} from './types';
import { isDiskPhysicallyConnected } from './hardware';

export const MIDASFORCE_CAPACITY_MB = 244141; // 256,000,000,000 bytes -> 238.4 GiB (binary)
export const MIN_WINDOWS_INSTALL_MB = 20480; // 20 GB minimum for Windows 10 x64
export const EFI_SYSTEM_SIZE_MB = 100;
export const MSR_SIZE_MB = 16;
export const RECOVERY_SIZE_MB = 529;
export const RECOVERY_LARGE_SIZE_MB = 990;
export const LEGACY_SYSTEM_RESERVED_MB = 500;
export const WINDOWS_BASE_FOOTPRINT_MB = 18840; // ~18.4 GB installed Windows 10 x64

let partitionUidCounter = 100;
function nextPartitionId(diskId: number): string {
  partitionUidCounter += 1;
  return `p-${diskId}-${Date.now().toString(36)}-${partitionUidCounter}`;
}

export function formatSizeMB(mb: number): string {
  if (mb >= 1024) {
    const gb = mb / 1024;
    return `${gb.toFixed(1)} GB`;
  }
  return `${Math.round(mb).toFixed(1)} MB`;
}

/**
 * Single physical internal drive: MidasForce SSD 256 GB (238.4 GB binary),
 * plus removable SanDisk USB installation media (placed on desk until plugged in).
 */
export function createDefaultDisks(): VirtualDisk[] {
  return [
    {
      id: 0,
      key: 'disk-0',
      model: 'MidasForce SSD 256 GB',
      interfaceType: 'SATA',
      sataPort: 1,
      attached: true,
      requiresDriver: false,
      driverLoaded: false,
      capacityMB: MIDASFORCE_CAPACITY_MB, // 238.4 GB binary
      partitionStyle: 'UNINITIALIZED',
      writeProtected: false,
      isRemovable: false,
      bootable: false,
      hasWindowsBootManager: false,
      installationStatus: 'NONE',
      partitions: [],
    },
    {
      id: 1,
      key: 'usb-0',
      model: 'SanDisk',
      interfaceType: 'USB',
      attached: false,
      requiresDriver: false,
      driverLoaded: true,
      capacityMB: 15258, // 14.9 GB binary
      partitionStyle: 'MBR',
      writeProtected: false,
      isRemovable: true,
      bootable: true,
      hasWindowsBootManager: false,
      installationStatus: 'NONE',
      partitions: [
        {
          id: 'usb-p1',
          number: 1,
          label: 'ESD-USB',
          startMB: 0,
          sizeMB: 15258,
          usedMB: 4820,
          filesystem: 'FAT32',
          type: 'Primary',
          driveLetter: 'E',
          bootable: true,
          isWindowsTarget: false,
          files: [
            {
              name: 'boot',
              type: 'folder',
              modified: '10/18/2024 08:00 AM',
              children: [{ name: 'bcd', type: 'file', sizeKB: 256, modified: '10/18/2024 08:00 AM' }],
            },
            {
              name: 'efi',
              type: 'folder',
              modified: '10/18/2024 08:00 AM',
              children: [
                { name: 'bootx64.efi', type: 'file', sizeKB: 1540, modified: '10/18/2024 08:00 AM' },
              ],
            },
            {
              name: 'sources',
              type: 'folder',
              modified: '10/18/2024 08:00 AM',
              children: [
                {
                  name: 'install.wim',
                  type: 'file',
                  sizeKB: 4480210,
                  modified: '10/18/2024 08:00 AM',
                },
                {
                  name: 'boot.wim',
                  type: 'file',
                  sizeKB: 412800,
                  modified: '10/18/2024 08:00 AM',
                },
              ],
            },
            { name: 'bootmgr', type: 'file', sizeKB: 418, modified: '10/18/2024 08:00 AM' },
            { name: 'bootmgr.efi', type: 'file', sizeKB: 1510, modified: '10/18/2024 08:00 AM' },
            { name: 'setup.exe', type: 'file', sizeKB: 82, modified: '10/18/2024 08:00 AM' },
          ],
        },
      ],
    },
  ];
}

export function getVisibleDisks(
  disks: VirtualDisk[],
  hardware?: HardwareConfig,
  bios?: BiosConfig
): VirtualDisk[] {
  return disks.filter((d) => isDiskPhysicallyConnected(d, hardware, bios));
}

/**
 * Returns internal disks visible inside Windows Setup disk selection.
 * Excludes removable USB installation media and respects SATA RAID driver requirement.
 */
export function getSetupTargetDisks(
  disks: VirtualDisk[],
  hardware?: HardwareConfig,
  bios?: BiosConfig
): VirtualDisk[] {
  return disks.filter((d) => {
    if (d.isRemovable) return false;
    if (!isDiskPhysicallyConnected(d, hardware, bios)) return false;
    if (bios?.sataMode === 'RAID' && !d.driverLoaded) return false;
    return true;
  });
}

function renumberPartitions(partitions: VirtualPartition[]): VirtualPartition[] {
  return [...partitions]
    .sort((a, b) => a.startMB - b.startMB)
    .map((p, idx) => ({ ...p, number: idx + 1 }));
}

export function getUnallocatedRegions(
  disk: VirtualDisk
): Array<{ startMB: number; sizeMB: number }> {
  const sorted = [...disk.partitions].sort((a, b) => a.startMB - b.startMB);
  const regions: Array<{ startMB: number; sizeMB: number }> = [];
  let cursor = 0;

  for (const part of sorted) {
    if (part.startMB > cursor + 1) {
      regions.push({ startMB: cursor, sizeMB: part.startMB - cursor });
    }
    cursor = Math.max(cursor, part.startMB + part.sizeMB);
  }

  if (disk.capacityMB > cursor + 1) {
    regions.push({ startMB: cursor, sizeMB: disk.capacityMB - cursor });
  }

  return regions;
}

export function buildDiskTableRows(
  disks: VirtualDisk[],
  hardware?: HardwareConfig,
  bios?: BiosConfig
): DiskTableRow[] {
  const visible = getSetupTargetDisks(disks, hardware, bios);
  const rows: DiskTableRow[] = [];

  for (const disk of visible) {
    const sorted = [...disk.partitions].sort((a, b) => a.startMB - b.startMB);
    let cursor = 0;

    for (const part of sorted) {
      if (part.startMB > cursor + 1) {
        const unallocSize = part.startMB - cursor;
        rows.push({
          rowId: `disk-${disk.id}-unalloc-${cursor}`,
          kind: 'UNALLOCATED',
          diskId: disk.id,
          diskKey: disk.key,
          diskModel: disk.model,
          diskPartitionStyle: disk.partitionStyle,
          diskWriteProtected: disk.writeProtected,
          diskIsRemovable: disk.isRemovable,
          name: `Drive ${disk.id} Unallocated Space`,
          startMB: cursor,
          totalSizeMB: unallocSize,
          freeSpaceMB: unallocSize,
          typeLabel: 'Unallocated',
          filesystem: 'NONE',
        });
      }

      const labelText =
        part.type === 'System'
          ? 'System'
          : part.type === 'MSR (Reserved)'
            ? 'MSR (Reserved)'
            : part.type === 'Recovery'
              ? 'Recovery'
              : 'Primary';

      const suffix =
        part.label &&
        part.label !== labelText &&
        (part.type === 'Primary' || part.label === 'System Reserved')
          ? `: ${part.label}`
          : '';

      rows.push({
        rowId: `disk-${disk.id}-part-${part.id}`,
        kind: 'PARTITION',
        diskId: disk.id,
        diskKey: disk.key,
        diskModel: disk.model,
        diskPartitionStyle: disk.partitionStyle,
        diskWriteProtected: disk.writeProtected,
        diskIsRemovable: disk.isRemovable,
        partitionId: part.id,
        partitionNumber: part.number,
        name: `Drive ${disk.id} Partition ${part.number}${suffix}`,
        startMB: part.startMB,
        totalSizeMB: part.sizeMB,
        freeSpaceMB: Math.max(0, part.sizeMB - part.usedMB),
        typeLabel: labelText,
        filesystem: part.filesystem,
        partitionRole: part.type,
        isWindowsTarget: part.isWindowsTarget,
      });

      cursor = Math.max(cursor, part.startMB + part.sizeMB);
    }

    if (disk.capacityMB > cursor + 1 || sorted.length === 0) {
      const unallocSize = Math.max(0, disk.capacityMB - cursor);
      if (unallocSize > 0) {
        rows.push({
          rowId: `disk-${disk.id}-unalloc-${cursor}`,
          kind: 'UNALLOCATED',
          diskId: disk.id,
          diskKey: disk.key,
          diskModel: disk.model,
          diskPartitionStyle: disk.partitionStyle,
          diskWriteProtected: disk.writeProtected,
          diskIsRemovable: disk.isRemovable,
          name: `Drive ${disk.id} Unallocated Space`,
          startMB: cursor,
          totalSizeMB: unallocSize,
          freeSpaceMB: unallocSize,
          typeLabel: 'Unallocated',
          filesystem: 'NONE',
        });
      }
    }
  }

  return rows;
}

export function getAdjacentUnallocatedRight(
  disk: VirtualDisk,
  partitionId: string
): { startMB: number; sizeMB: number } | null {
  const part = disk.partitions.find((p) => p.id === partitionId);
  if (!part) return null;
  const endMB = part.startMB + part.sizeMB;
  const regions = getUnallocatedRegions(disk);
  const adjacent = regions.find((r) => Math.abs(r.startMB - endMB) <= 1);
  return adjacent ?? null;
}

export interface DiskOperationResult {
  ok: boolean;
  disks: VirtualDisk[];
  error?: string;
  createdPartitionId?: string;
  createdSystemPartitions?: boolean;
}

export function createPartitionInUnallocated(
  disks: VirtualDisk[],
  diskId: number,
  unallocatedStartMB: number,
  requestedSizeMB: number,
  firmwareMode: FirmwareBootMode,
  createSystemPartitionsIfEmpty: boolean
): DiskOperationResult {
  const disk = disks.find((d) => d.id === diskId);
  if (!disk || !disk.attached) {
    return { ok: false, disks, error: 'Selected disk is not detected.' };
  }
  if (disk.isRemovable) {
    return {
      ok: false,
      disks,
      error: 'Setup does not support partitioning removable USB installation media.',
    };
  }
  if (disk.writeProtected) {
    return { ok: false, disks, error: 'The selected disk is write-protected.' };
  }

  const regions = getUnallocatedRegions(disk);
  const region = regions.find((r) => Math.abs(r.startMB - unallocatedStartMB) <= 1);
  if (!region) {
    return { ok: false, disks, error: 'Selected unallocated space is no longer available.' };
  }

  const sizeMB = Math.floor(requestedSizeMB);
  if (!Number.isFinite(sizeMB) || sizeMB < 16) {
    return {
      ok: false,
      disks,
      error: 'Invalid partition size. Enter a size of at least 16 MB.',
    };
  }
  if (sizeMB > region.sizeMB) {
    return {
      ok: false,
      disks,
      error: `Partition size (${sizeMB} MB) exceeds available unallocated space (${Math.floor(region.sizeMB)} MB).`,
    };
  }

  const targetStyle =
    disk.partitionStyle === 'UNINITIALIZED'
      ? firmwareMode === 'UEFI'
        ? 'GPT'
        : 'MBR'
      : disk.partitionStyle;

  const newPartitions: VirtualPartition[] = [];
  let createdPrimaryId = '';
  let createdSystemPartitions = false;

  const isEmptyDisk = disk.partitions.length === 0;
  const shouldCreateSystem =
    createSystemPartitionsIfEmpty &&
    isEmptyDisk &&
    ((targetStyle === 'GPT' && sizeMB >= EFI_SYSTEM_SIZE_MB + MSR_SIZE_MB + 512) ||
      (targetStyle === 'MBR' && sizeMB >= LEGACY_SYSTEM_RESERVED_MB + 512));

  if (shouldCreateSystem) {
    createdSystemPartitions = true;
    let cursor = region.startMB;

    if (targetStyle === 'GPT') {
      const efiPart: VirtualPartition = {
        id: nextPartitionId(disk.id),
        number: 1,
        label: 'EFI System',
        startMB: cursor,
        sizeMB: EFI_SYSTEM_SIZE_MB,
        usedMB: 30,
        filesystem: 'FAT32',
        type: 'System',
        bootable: true,
        isWindowsTarget: false,
        files: [],
      };
      cursor += EFI_SYSTEM_SIZE_MB;

      const msrPart: VirtualPartition = {
        id: nextPartitionId(disk.id),
        number: 2,
        label: '',
        startMB: cursor,
        sizeMB: MSR_SIZE_MB,
        usedMB: MSR_SIZE_MB,
        filesystem: 'NONE',
        type: 'MSR (Reserved)',
        bootable: false,
        isWindowsTarget: false,
        files: [],
      };
      cursor += MSR_SIZE_MB;

      const primarySize = sizeMB - EFI_SYSTEM_SIZE_MB - MSR_SIZE_MB;
      const primaryPart: VirtualPartition = {
        id: nextPartitionId(disk.id),
        number: 3,
        label: '',
        startMB: cursor,
        sizeMB: primarySize,
        usedMB: Math.min(80, Math.max(16, Math.round(primarySize * 0.0002))),
        filesystem: 'NTFS',
        type: 'Primary',
        bootable: false,
        isWindowsTarget: false,
        files: [],
      };
      createdPrimaryId = primaryPart.id;
      newPartitions.push(efiPart, msrPart, primaryPart);
    } else {
      const sysReserved: VirtualPartition = {
        id: nextPartitionId(disk.id),
        number: 1,
        label: 'System Reserved',
        startMB: cursor,
        sizeMB: LEGACY_SYSTEM_RESERVED_MB,
        usedMB: 45,
        filesystem: 'NTFS',
        type: 'System',
        bootable: true,
        isWindowsTarget: false,
        files: [],
      };
      cursor += LEGACY_SYSTEM_RESERVED_MB;

      const primarySize = sizeMB - LEGACY_SYSTEM_RESERVED_MB;
      const primaryPart: VirtualPartition = {
        id: nextPartitionId(disk.id),
        number: 2,
        label: '',
        startMB: cursor,
        sizeMB: primarySize,
        usedMB: Math.min(80, Math.max(16, Math.round(primarySize * 0.0002))),
        filesystem: 'NTFS',
        type: 'Primary',
        bootable: false,
        isWindowsTarget: false,
        files: [],
      };
      createdPrimaryId = primaryPart.id;
      newPartitions.push(sysReserved, primaryPart);
    }
  } else {
    if (targetStyle === 'MBR' && disk.partitions.length >= 4) {
      return {
        ok: false,
        disks,
        error: 'Cannot create a new partition. MBR disks support a maximum of 4 primary partitions.',
      };
    }

    const primaryPart: VirtualPartition = {
      id: nextPartitionId(disk.id),
      number: disk.partitions.length + 1,
      label: '',
      startMB: region.startMB,
      sizeMB,
      usedMB: Math.min(80, Math.max(16, Math.round(sizeMB * 0.0002))),
      filesystem: 'NTFS',
      type: 'Primary',
      bootable: false,
      isWindowsTarget: false,
      files: [],
    };
    createdPrimaryId = primaryPart.id;
    newPartitions.push(primaryPart);
  }

  const nextDisks = disks.map((d) => {
    if (d.id !== diskId) return d;
    return {
      ...d,
      partitionStyle: targetStyle,
      partitions: renumberPartitions([...d.partitions, ...newPartitions]),
    };
  });

  return {
    ok: true,
    disks: nextDisks,
    createdPartitionId: createdPrimaryId,
    createdSystemPartitions,
  };
}

export function deletePartitionFromDisk(
  disks: VirtualDisk[],
  diskId: number,
  partitionId: string
): DiskOperationResult {
  const disk = disks.find((d) => d.id === diskId);
  if (!disk || !disk.attached) {
    return { ok: false, disks, error: 'Disk not found.' };
  }
  if (disk.isRemovable) {
    return {
      ok: false,
      disks,
      error: 'Cannot delete partitions on the active Windows installation USB drive.',
    };
  }
  if (disk.writeProtected) {
    return { ok: false, disks, error: 'The selected disk is write-protected.' };
  }

  const exists = disk.partitions.some((p) => p.id === partitionId);
  if (!exists) {
    return { ok: false, disks, error: 'Partition not found.' };
  }

  const remaining = renumberPartitions(disk.partitions.filter((p) => p.id !== partitionId));
  const nextDisks = disks.map((d) => {
    if (d.id !== diskId) return d;
    const stillHasWin = remaining.some((p) => p.isWindowsTarget);
    const stillHasSys = remaining.some((p) => p.type === 'System');
    return {
      ...d,
      partitionStyle: remaining.length === 0 ? 'UNINITIALIZED' : d.partitionStyle,
      hasWindowsBootManager: stillHasWin && stillHasSys ? d.hasWindowsBootManager : false,
      bootable: stillHasWin && stillHasSys ? d.bootable : false,
      installationStatus: stillHasWin ? d.installationStatus : 'NONE',
      partitions: remaining,
    };
  });

  return { ok: true, disks: nextDisks };
}

export function formatPartitionOnDisk(
  disks: VirtualDisk[],
  diskId: number,
  partitionId: string
): DiskOperationResult {
  const disk = disks.find((d) => d.id === diskId);
  if (!disk || !disk.attached) {
    return { ok: false, disks, error: 'Disk not found.' };
  }
  if (disk.isRemovable) {
    return {
      ok: false,
      disks,
      error: 'Cannot format the active Windows installation USB drive.',
    };
  }
  if (disk.writeProtected) {
    return { ok: false, disks, error: 'The selected disk is write-protected.' };
  }

  const target = disk.partitions.find((p) => p.id === partitionId);
  if (!target) {
    return { ok: false, disks, error: 'Partition not found.' };
  }
  if (target.type === 'MSR (Reserved)') {
    return {
      ok: false,
      disks,
      error:
        'Microsoft Reserved (MSR) partitions do not contain a filesystem and cannot be formatted.',
    };
  }

  const overheadMB = Math.min(100, Math.max(16, Math.round(target.sizeMB * 0.0002)));
  const nextDisks = disks.map((d) => {
    if (d.id !== diskId) return d;
    const updated = d.partitions.map((p) => {
      if (p.id !== partitionId) return p;
      return {
        ...p,
        filesystem:
          p.type === 'System' && d.partitionStyle === 'GPT'
            ? ('FAT32' as const)
            : ('NTFS' as const),
        usedMB: Math.min(overheadMB, p.sizeMB),
        files: [],
        isWindowsTarget: false,
      };
    });
    const stillHasWin = updated.some((p) => p.isWindowsTarget);
    return {
      ...d,
      hasWindowsBootManager: stillHasWin ? d.hasWindowsBootManager : false,
      installationStatus: stillHasWin ? d.installationStatus : 'NONE',
      partitions: updated,
    };
  });

  return { ok: true, disks: nextDisks };
}

export function extendPartitionOnDisk(
  disks: VirtualDisk[],
  diskId: number,
  partitionId: string,
  newTotalSizeMB: number
): DiskOperationResult {
  const disk = disks.find((d) => d.id === diskId);
  if (!disk || !disk.attached) {
    return { ok: false, disks, error: 'Disk not found.' };
  }
  if (disk.isRemovable) {
    return { ok: false, disks, error: 'Cannot extend removable USB partitions.' };
  }
  if (disk.writeProtected) {
    return { ok: false, disks, error: 'The selected disk is write-protected.' };
  }

  const part = disk.partitions.find((p) => p.id === partitionId);
  if (!part) {
    return { ok: false, disks, error: 'Partition not found.' };
  }
  if (part.type !== 'Primary') {
    return {
      ok: false,
      disks,
      error: 'Only Primary partitions can be extended.',
    };
  }

  const adjacent = getAdjacentUnallocatedRight(disk, partitionId);
  if (!adjacent || adjacent.sizeMB < 1) {
    return {
      ok: false,
      disks,
      error: 'There is no adjacent unallocated space immediately following this partition.',
    };
  }

  const desiredTotal = Math.floor(newTotalSizeMB);
  const maxAllowed = Math.floor(part.sizeMB + adjacent.sizeMB);
  if (!Number.isFinite(desiredTotal) || desiredTotal <= part.sizeMB) {
    return {
      ok: false,
      disks,
      error: `New size must be greater than current size (${Math.floor(part.sizeMB)} MB).`,
    };
  }
  if (desiredTotal > maxAllowed) {
    return {
      ok: false,
      disks,
      error: `New size exceeds maximum expandable capacity (${maxAllowed} MB).`,
    };
  }

  const nextDisks = disks.map((d) => {
    if (d.id !== diskId) return d;
    return {
      ...d,
      partitions: d.partitions.map((p) =>
        p.id === partitionId ? { ...p, sizeMB: desiredTotal } : p
      ),
    };
  });

  return { ok: true, disks: nextDisks };
}

export function validateInstallTarget(
  disks: VirtualDisk[],
  row: DiskTableRow | null,
  firmwareMode: FirmwareBootMode,
  hardware?: HardwareConfig,
  bios?: BiosConfig
): PartitionValidationResult {
  const installableDisks = getSetupTargetDisks(disks, hardware, bios);
  if (installableDisks.length === 0) {
    return {
      valid: false,
      code: 'NO_DISK_DETECTED',
      summary: "We couldn't find any drives. To get a storage driver, click Load driver.",
      details:
        bios?.sataMode === 'RAID'
          ? 'MidasForce SSD 256 GB requires a RAID storage driver because BIOS SATA Mode is set to RAID. Click Load driver to install the controller driver.'
          : 'No internal drive is detected. Verify MidasForce SSD 256 GB SATA Data/Power cables and BIOS SATA Controller setting.',
    };
  }

  if (!row) {
    return {
      valid: false,
      code: 'NO_DISK_DETECTED',
      summary: 'Select a drive or partition to install Windows.',
      details: 'Choose an unallocated space or formatted NTFS primary partition to continue.',
    };
  }

  const disk = disks.find((d) => d.id === row.diskId);
  if (!disk || !isDiskPhysicallyConnected(disk, hardware, bios)) {
    return {
      valid: false,
      code: 'NO_DISK_DETECTED',
      summary: 'Windows cannot be installed to this disk.',
      details: 'The selected disk is no longer connected or detected by the storage controller.',
    };
  }

  if (disk.isRemovable) {
    return {
      valid: false,
      code: 'USB_TARGET_UNSUPPORTED',
      summary: `Windows cannot be installed to Drive ${disk.id} Partition ${row.partitionNumber ?? 1}.`,
      details:
        'Windows cannot be installed to this disk. Setup does not support configuration of or installation to disks connected through a USB or IEEE 1394 port.',
    };
  }

  if (disk.writeProtected) {
    return {
      valid: false,
      code: 'WRITE_PROTECTED',
      summary: `Windows cannot be installed to Drive ${disk.id}.`,
      details:
        'Windows cannot be installed to this disk. The selected disk is write-protected. Clear write protection in Hardware Configuration to proceed.',
    };
  }

  if (disk.partitionStyle !== 'UNINITIALIZED') {
    if (firmwareMode === 'UEFI' && disk.partitionStyle === 'MBR') {
      return {
        valid: false,
        code: 'MBR_ON_UEFI',
        summary: `Windows cannot be installed to Drive ${disk.id}.`,
        details:
          'Windows cannot be installed to this disk. The selected disk has an MBR partition table. On EFI systems, Windows can only be installed to GPT disks.',
      };
    }

    if (firmwareMode === 'LEGACY' && disk.partitionStyle === 'GPT') {
      return {
        valid: false,
        code: 'GPT_ON_LEGACY',
        summary: `Windows cannot be installed to Drive ${disk.id}.`,
        details:
          'Windows cannot be installed to this disk. The selected disk is of the GPT partition style. Legacy BIOS systems require an MBR partition table.',
      };
    }
  }

  if (row.kind === 'UNALLOCATED') {
    const requiredOverhead =
      firmwareMode === 'UEFI'
        ? EFI_SYSTEM_SIZE_MB + MSR_SIZE_MB + RECOVERY_SIZE_MB
        : LEGACY_SYSTEM_RESERVED_MB + RECOVERY_SIZE_MB;
    const minNeeded =
      MIN_WINDOWS_INSTALL_MB + (disk.partitions.length === 0 ? requiredOverhead : 0);

    if (row.totalSizeMB < minNeeded) {
      return {
        valid: false,
        code: 'INSUFFICIENT_SPACE',
        summary: `Windows cannot be installed to Drive ${disk.id} Unallocated Space.`,
        details: `Windows cannot be installed to this partition. Windows needs at least ${formatSizeMB(minNeeded)} of available disk space, but only ${formatSizeMB(row.totalSizeMB)} is available.`,
      };
    }

    if (disk.partitionStyle === 'MBR' && disk.partitions.length >= 4) {
      return {
        valid: false,
        code: 'INVALID_PARTITION_SIZE',
        summary: `Windows cannot be installed to Drive ${disk.id} Unallocated Space.`,
        details:
          'Cannot create a new partition in the selected unallocated space because this MBR disk already contains the maximum of 4 partitions.',
      };
    }

    return { valid: true, canAutoPartition: true };
  }

  const part = disk.partitions.find((p) => p.id === row.partitionId);
  if (!part) {
    return {
      valid: false,
      code: 'NO_DISK_DETECTED',
      summary: 'Selected partition could not be found.',
      details: 'Click Refresh to reload the current virtual disk layout.',
    };
  }

  if (part.type !== 'Primary') {
    return {
      valid: false,
      code: 'RESERVED_PARTITION',
      summary: `Windows cannot be installed to Drive ${disk.id} Partition ${part.number}.`,
      details: `Windows cannot be installed to this partition. The selected partition is a "${part.type}" partition reserved for system use.`,
    };
  }

  if (part.filesystem === 'RAW' || part.filesystem === 'NONE') {
    return {
      valid: false,
      code: 'UNFORMATTED_PARTITION',
      summary: `Windows cannot be installed to Drive ${disk.id} Partition ${part.number}.`,
      details:
        'Windows cannot be installed to this partition. The selected partition is not formatted as NTFS. Click Format to format the partition as NTFS.',
    };
  }

  if (part.filesystem !== 'NTFS') {
    return {
      valid: false,
      code: 'UNSUPPORTED_FILESYSTEM',
      summary: `Windows cannot be installed to Drive ${disk.id} Partition ${part.number}.`,
      details: `Windows cannot be installed to this partition. The selected partition is formatted as ${part.filesystem}, which is unsupported. Format the partition as NTFS to continue.`,
    };
  }

  if (part.sizeMB < MIN_WINDOWS_INSTALL_MB) {
    return {
      valid: false,
      code: 'INSUFFICIENT_SPACE',
      summary: `Windows cannot be installed to Drive ${disk.id} Partition ${part.number}.`,
      details: `Windows cannot be installed to this partition. Windows needs at least ${formatSizeMB(MIN_WINDOWS_INSTALL_MB)} of available disk space. This partition is only ${formatSizeMB(part.sizeMB)}.`,
    };
  }

  const freeMB = Math.max(0, part.sizeMB - part.usedMB);
  if (freeMB < MIN_WINDOWS_INSTALL_MB) {
    return {
      valid: false,
      code: 'INSUFFICIENT_SPACE',
      summary: `Windows cannot be installed to Drive ${disk.id} Partition ${part.number}.`,
      details: `Windows cannot be installed to this partition. Windows needs at least ${formatSizeMB(MIN_WINDOWS_INSTALL_MB)} of free space, but only ${formatSizeMB(freeMB)} is free. Format or extend the partition.`,
    };
  }

  const hasSystemPart = disk.partitions.some((p) => p.type === 'System');
  if (!hasSystemPart) {
    const neededSysMB =
      firmwareMode === 'UEFI' ? EFI_SYSTEM_SIZE_MB + MSR_SIZE_MB : LEGACY_SYSTEM_RESERVED_MB;
    const unallocRegions = getUnallocatedRegions(disk);
    const canFitSystem = unallocRegions.some((r) => r.sizeMB >= neededSysMB);
    if (!canFitSystem) {
      return {
        valid: false,
        code: 'MISSING_SYSTEM_PARTITION',
        summary: `Windows cannot be installed to Drive ${disk.id} Partition ${part.number}.`,
        details: `A required ${firmwareMode === 'UEFI' ? 'EFI System Partition (100 MB) + MSR (16 MB)' : 'System Reserved Partition (500 MB)'} is missing on Drive ${disk.id}, and there is insufficient unallocated space to create it. Delete partitions or leave unallocated space on the disk.`,
      };
    }
  }

  return { valid: true, canAutoPartition: false };
}

export interface PrepareInstallResult {
  ok: boolean;
  disks: VirtualDisk[];
  targetDiskId?: number;
  targetPartitionId?: string;
  error?: string;
}

export function prepareDiskForInstallation(
  disks: VirtualDisk[],
  row: DiskTableRow,
  firmwareMode: FirmwareBootMode,
  hardware?: HardwareConfig,
  bios?: BiosConfig
): PrepareInstallResult {
  const validation = validateInstallTarget(disks, row, firmwareMode, hardware, bios);
  if (!validation.valid) {
    return { ok: false, disks, error: validation.details ?? validation.summary };
  }

  const disk = disks.find((d) => d.id === row.diskId);
  if (!disk) {
    return { ok: false, disks, error: 'Target disk not found.' };
  }

  const targetStyle =
    disk.partitionStyle === 'UNINITIALIZED'
      ? firmwareMode === 'UEFI'
        ? 'GPT'
        : 'MBR'
      : disk.partitionStyle;

  let targetPartitionId = '';

  const nextDisks = disks.map((d) => {
    if (d.id !== disk.id) {
      return d;
    }

    let updatedPartitions = [...d.partitions];

    if (row.kind === 'UNALLOCATED') {
      const hasSystem = updatedPartitions.some((p) => p.type === 'System');
      let cursor = row.startMB;
      let remaining = row.totalSizeMB;

      if (targetStyle === 'GPT') {
        if (!hasSystem) {
          updatedPartitions.push({
            id: nextPartitionId(d.id),
            number: 0,
            label: 'EFI System',
            startMB: cursor,
            sizeMB: EFI_SYSTEM_SIZE_MB,
            usedMB: 30,
            filesystem: 'FAT32',
            type: 'System',
            bootable: true,
            isWindowsTarget: false,
            files: [],
          });
          cursor += EFI_SYSTEM_SIZE_MB;
          remaining -= EFI_SYSTEM_SIZE_MB;

          updatedPartitions.push({
            id: nextPartitionId(d.id),
            number: 0,
            label: '',
            startMB: cursor,
            sizeMB: MSR_SIZE_MB,
            usedMB: MSR_SIZE_MB,
            filesystem: 'NONE',
            type: 'MSR (Reserved)',
            bootable: false,
            isWindowsTarget: false,
            files: [],
          });
          cursor += MSR_SIZE_MB;
          remaining -= MSR_SIZE_MB;
        }

        const recoverySize = remaining > 60000 ? RECOVERY_LARGE_SIZE_MB : RECOVERY_SIZE_MB;
        const primarySize = remaining - recoverySize;

        const primaryPart: VirtualPartition = {
          id: nextPartitionId(d.id),
          number: 0,
          label: 'Windows',
          startMB: cursor,
          sizeMB: primarySize,
          usedMB: 120,
          filesystem: 'NTFS',
          type: 'Primary',
          bootable: false,
          isWindowsTarget: true,
          files: [],
        };
        targetPartitionId = primaryPart.id;
        cursor += primarySize;

        const recoveryPart: VirtualPartition = {
          id: nextPartitionId(d.id),
          number: 0,
          label: 'Recovery',
          startMB: cursor,
          sizeMB: recoverySize,
          usedMB: Math.round(recoverySize * 0.65),
          filesystem: 'NTFS',
          type: 'Recovery',
          bootable: false,
          isWindowsTarget: false,
          files: [],
        };

        updatedPartitions.push(primaryPart, recoveryPart);
      } else {
        if (!hasSystem) {
          updatedPartitions.push({
            id: nextPartitionId(d.id),
            number: 0,
            label: 'System Reserved',
            startMB: cursor,
            sizeMB: LEGACY_SYSTEM_RESERVED_MB,
            usedMB: 45,
            filesystem: 'NTFS',
            type: 'System',
            bootable: true,
            isWindowsTarget: false,
            files: [],
          });
          cursor += LEGACY_SYSTEM_RESERVED_MB;
          remaining -= LEGACY_SYSTEM_RESERVED_MB;
        }

        const canIncludeRecovery =
          updatedPartitions.length <= 2 && remaining > MIN_WINDOWS_INSTALL_MB + RECOVERY_SIZE_MB;
        const recoverySize = canIncludeRecovery ? RECOVERY_SIZE_MB : 0;
        const primarySize = remaining - recoverySize;

        const primaryPart: VirtualPartition = {
          id: nextPartitionId(d.id),
          number: 0,
          label: 'Windows',
          startMB: cursor,
          sizeMB: primarySize,
          usedMB: 120,
          filesystem: 'NTFS',
          type: 'Primary',
          bootable: !hasSystem ? false : true,
          isWindowsTarget: true,
          files: [],
        };
        targetPartitionId = primaryPart.id;
        cursor += primarySize;
        updatedPartitions.push(primaryPart);

        if (canIncludeRecovery) {
          updatedPartitions.push({
            id: nextPartitionId(d.id),
            number: 0,
            label: 'Recovery',
            startMB: cursor,
            sizeMB: recoverySize,
            usedMB: Math.round(recoverySize * 0.65),
            filesystem: 'NTFS',
            type: 'Recovery',
            bootable: false,
            isWindowsTarget: false,
            files: [],
          });
        }
      }
    } else if (row.partitionId) {
      targetPartitionId = row.partitionId;

      const hasSystem = updatedPartitions.some((p) => p.type === 'System');
      if (!hasSystem) {
        const needed =
          targetStyle === 'GPT' ? EFI_SYSTEM_SIZE_MB + MSR_SIZE_MB : LEGACY_SYSTEM_RESERVED_MB;
        const region = getUnallocatedRegions(d).find((r) => r.sizeMB >= needed);
        if (region) {
          if (targetStyle === 'GPT') {
            updatedPartitions.push(
              {
                id: nextPartitionId(d.id),
                number: 0,
                label: 'EFI System',
                startMB: region.startMB,
                sizeMB: EFI_SYSTEM_SIZE_MB,
                usedMB: 30,
                filesystem: 'FAT32',
                type: 'System',
                bootable: true,
                isWindowsTarget: false,
                files: [],
              },
              {
                id: nextPartitionId(d.id),
                number: 0,
                label: '',
                startMB: region.startMB + EFI_SYSTEM_SIZE_MB,
                sizeMB: MSR_SIZE_MB,
                usedMB: MSR_SIZE_MB,
                filesystem: 'NONE',
                type: 'MSR (Reserved)',
                bootable: false,
                isWindowsTarget: false,
                files: [],
              }
            );
          } else {
            updatedPartitions.push({
              id: nextPartitionId(d.id),
              number: 0,
              label: 'System Reserved',
              startMB: region.startMB,
              sizeMB: LEGACY_SYSTEM_RESERVED_MB,
              usedMB: 45,
              filesystem: 'NTFS',
              type: 'System',
              bootable: true,
              isWindowsTarget: false,
              files: [],
            });
          }
        }
      }

      updatedPartitions = updatedPartitions.map((p) => ({
        ...p,
        isWindowsTarget: p.id === targetPartitionId,
        label: p.id === targetPartitionId ? p.label || 'Windows' : p.label,
      }));
    }

    return {
      ...d,
      partitionStyle: targetStyle,
      installationStatus: 'INSTALLING' as const,
      partitions: renumberPartitions(updatedPartitions),
    };
  });

  return {
    ok: true,
    disks: nextDisks,
    targetDiskId: disk.id,
    targetPartitionId,
  };
}

function createWindowsFileTree(edition: WindowsEdition, username: string): VirtualFileEntry[] {
  const dateStr = '11/26/2026 03:30 PM';
  return [
    { name: 'PerfLogs', type: 'folder', modified: dateStr, children: [] },
    {
      name: 'Program Files',
      type: 'folder',
      modified: dateStr,
      children: [
        { name: 'Common Files', type: 'folder', modified: dateStr, children: [] },
        { name: 'Internet Explorer', type: 'folder', modified: dateStr, children: [] },
        { name: 'Windows Defender', type: 'folder', modified: dateStr, children: [] },
        { name: 'WindowsApps', type: 'folder', modified: dateStr, children: [] },
      ],
    },
    {
      name: 'Program Files (x86)',
      type: 'folder',
      modified: dateStr,
      children: [
        { name: 'Microsoft', type: 'folder', modified: dateStr, children: [] },
        { name: 'Windows Media Player', type: 'folder', modified: dateStr, children: [] },
      ],
    },
    {
      name: 'Users',
      type: 'folder',
      modified: dateStr,
      children: [
        { name: 'Public', type: 'folder', modified: dateStr, children: [] },
        {
          name: username || 'User',
          type: 'folder',
          modified: dateStr,
          children: [
            { name: 'Desktop', type: 'folder', modified: dateStr, children: [] },
            { name: 'Documents', type: 'folder', modified: dateStr, children: [] },
            { name: 'Downloads', type: 'folder', modified: dateStr, children: [] },
            { name: 'Pictures', type: 'folder', modified: dateStr, children: [] },
          ],
        },
      ],
    },
    {
      name: 'Windows',
      type: 'folder',
      modified: dateStr,
      children: [
        {
          name: 'System32',
          type: 'folder',
          modified: dateStr,
          children: [
            { name: 'ntoskrnl.exe', type: 'file', sizeKB: 11240, modified: dateStr },
            { name: 'hal.dll', type: 'file', sizeKB: 642, modified: dateStr },
            { name: 'winload.efi', type: 'file', sizeKB: 1940, modified: dateStr },
            { name: 'cmd.exe', type: 'file', sizeKB: 290, modified: dateStr },
            { name: 'taskmgr.exe', type: 'file', sizeKB: 4120, modified: dateStr },
            { name: 'diskmgmt.msc', type: 'file', sizeKB: 164, modified: dateStr },
            { name: 'msinfo32.exe', type: 'file', sizeKB: 382, modified: dateStr },
          ],
        },
        { name: 'explorer.exe', type: 'file', sizeKB: 4612, modified: dateStr },
        { name: 'win.ini', type: 'file', sizeKB: 1, modified: dateStr },
        {
          name: `${edition.replace(/\s+/g, '_')}.xml`,
          type: 'file',
          sizeKB: 18,
          modified: dateStr,
        },
      ],
    },
    { name: 'pagefile.sys', type: 'file', sizeKB: 2516582, modified: dateStr },
  ];
}

export function finalizeWindowsInstallationOnDisk(
  disks: VirtualDisk[],
  targetDiskId: number,
  targetPartitionId: string,
  edition: WindowsEdition,
  username = 'User'
): VirtualDisk[] {
  const usedLetters = new Set<string>(['C']);
  let nextLetterCode = 'D'.charCodeAt(0);

  const allocateDriveLetter = (): string => {
    while (usedLetters.has(String.fromCharCode(nextLetterCode))) {
      nextLetterCode += 1;
    }
    const letter = String.fromCharCode(nextLetterCode);
    usedLetters.add(letter);
    return letter;
  };

  // First pass: assign C: and any secondary internal partitions D:, E:...
  const internalAssigned = disks.map((disk) => {
    if (disk.isRemovable) return disk;

    const isTargetDisk = disk.id === targetDiskId;
    const updatedPartitions = disk.partitions.map((p) => {
      if (isTargetDisk && p.id === targetPartitionId) {
        return {
          ...p,
          label: 'Windows',
          driveLetter: 'C',
          usedMB: Math.min(p.sizeMB - 512, WINDOWS_BASE_FOOTPRINT_MB),
          isWindowsTarget: true,
          bootable: true,
          files: createWindowsFileTree(edition, username),
        };
      }

      if (p.type === 'Primary' && (p.filesystem === 'NTFS' || p.filesystem === 'FAT32')) {
        const letter = allocateDriveLetter();
        return {
          ...p,
          label: p.label || (letter === 'D' ? 'Data' : 'Local Disk'),
          driveLetter: letter,
          files:
            p.files.length > 0
              ? p.files
              : [
                  {
                    name: 'System Volume Information',
                    type: 'folder' as const,
                    modified: '11/26/2026 03:30 PM',
                  },
                ],
        };
      }

      return p;
    });

    return {
      ...disk,
      hasWindowsBootManager: isTargetDisk ? true : disk.hasWindowsBootManager,
      bootable: isTargetDisk ? true : disk.bootable,
      installationStatus: isTargetDisk ? ('INSTALLED' as const) : disk.installationStatus,
      partitions: updatedPartitions,
    };
  });

  // Reserve optical drive letter (next available, e.g. D: or E:), then USB gets next letter
  allocateDriveLetter(); // Optical Drive slot
  const usbLetter = allocateDriveLetter();

  return internalAssigned.map((disk) => {
    if (!disk.isRemovable) return disk;
    return {
      ...disk,
      partitions: disk.partitions.map((p) => ({ ...p, driveLetter: usbLetter })),
    };
  });
}

export function syncInstalledUsernameFiles(
  disks: VirtualDisk[],
  edition: WindowsEdition,
  username: string
): VirtualDisk[] {
  return disks.map((d) => ({
    ...d,
    partitions: d.partitions.map((p) =>
      p.isWindowsTarget ? { ...p, files: createWindowsFileTree(edition, username) } : p
    ),
  }));
}

/**
 * Validates that Windows is installed on the MidasForce SSD, physically connected,
 * has an intact System + Windows C: partition, AND matches current BIOS firmware boot mode.
 */
export function validateInstalledWindowsBoot(
  disk: VirtualDisk | undefined,
  hardware?: HardwareConfig,
  bios?: BiosConfig
): { ok: true; disk: VirtualDisk } | { ok: false; code: string; title: string; message: string; hint: string } {
  if (!disk || !isDiskPhysicallyConnected(disk, hardware, bios)) {
    return {
      ok: false,
      code: 'BOOT_DISK_MISSING',
      title: 'Drive Not Detected',
      message: 'MidasForce SSD 256 GB was not detected by SATA controller.',
      hint: 'Check SATA Data/Power cables and BIOS SATA Controller settings.',
    };
  }

  if (!disk.hasWindowsBootManager || disk.installationStatus !== 'INSTALLED') {
    return {
      ok: false,
      code: 'NO_BOOTABLE_OS',
      title: 'No Operating System Found',
      message:
        'Reboot and Select proper Boot device\nor Insert Boot Media in selected Boot device and press a key_',
      hint: `No operating system is installed on ${disk.model}. Boot from SanDisk USB to install Windows 10.`,
    };
  }

  const winPart = disk.partitions.find(
    (p) => p.isWindowsTarget && p.filesystem === 'NTFS' && p.type === 'Primary'
  );
  const sysPart = disk.partitions.find((p) => p.type === 'System');

  if (!winPart || !sysPart) {
    return {
      ok: false,
      code: 'BOOTMGR_CORRUPT',
      title: 'Windows Boot Configuration Missing',
      message: 'BOOTMGR or EFI System Partition is missing on MidasForce SSD 256 GB.',
      hint: 'Reinstall Windows 10 using the SanDisk USB installer.',
    };
  }

  if (bios) {
    if (bios.bootMode === 'UEFI' && disk.partitionStyle === 'MBR') {
      return {
        ok: false,
        code: 'UEFI_MBR_MISMATCH',
        title: 'Firmware Boot Mode Mismatch',
        message:
          'Windows is installed on an MBR partition table, but BIOS Boot Mode is currently set to UEFI.',
        hint: 'Enter BIOS Setup (DEL) → Boot → Boot Settings Configuration and switch Boot Mode back to Legacy BIOS.',
      };
    }
    if (bios.bootMode === 'LEGACY' && disk.partitionStyle === 'GPT') {
      return {
        ok: false,
        code: 'LEGACY_GPT_MISMATCH',
        title: 'Firmware Boot Mode Mismatch',
        message:
          'Windows is installed on a GPT partition table, but BIOS Boot Mode is currently set to Legacy BIOS.',
        hint: 'Enter BIOS Setup (DEL) → Boot → Boot Settings Configuration and switch Boot Mode back to UEFI.',
      };
    }
  }

  return { ok: true, disk };
}

export function getInstalledWindowsDisk(
  disks: VirtualDisk[],
  hardware?: HardwareConfig,
  bios?: BiosConfig
): VirtualDisk | undefined {
  const ssd = disks.find((d) => !d.isRemovable);
  const check = validateInstalledWindowsBoot(ssd, hardware, bios);
  return check.ok ? check.disk : undefined;
}

/**
 * Helper presets for inspecting MBR-on-UEFI, RAW unformatted, or small-partition conditions
 * on the single MidasForce SSD 256 GB.
 */
export function applyDiskTestScenario(
  disks: VirtualDisk[],
  diskId: number,
  scenario: 'CLEAN_UNALLOCATED' | 'MBR_PREPARTITIONED' | 'GPT_RAW_UNFORMATTED' | 'GPT_TOO_SMALL'
): VirtualDisk[] {
  return disks.map((d) => {
    if (d.id !== diskId || d.isRemovable) return d;

    if (scenario === 'CLEAN_UNALLOCATED') {
      return {
        ...d,
        partitionStyle: 'UNINITIALIZED',
        hasWindowsBootManager: false,
        bootable: false,
        installationStatus: 'NONE',
        partitions: [],
      };
    }

    if (scenario === 'MBR_PREPARTITIONED') {
      return {
        ...d,
        partitionStyle: 'MBR',
        hasWindowsBootManager: false,
        bootable: false,
        installationStatus: 'NONE',
        partitions: [
          {
            id: nextPartitionId(d.id),
            number: 1,
            label: 'Existing Data',
            startMB: 0,
            sizeMB: Math.floor(d.capacityMB * 0.5),
            usedMB: 1024,
            filesystem: 'NTFS',
            type: 'Primary',
            bootable: false,
            isWindowsTarget: false,
            files: [],
          },
        ],
      };
    }

    if (scenario === 'GPT_RAW_UNFORMATTED') {
      return {
        ...d,
        partitionStyle: 'GPT',
        hasWindowsBootManager: false,
        bootable: false,
        installationStatus: 'NONE',
        partitions: [
          {
            id: nextPartitionId(d.id),
            number: 1,
            label: 'EFI System',
            startMB: 0,
            sizeMB: EFI_SYSTEM_SIZE_MB,
            usedMB: 30,
            filesystem: 'FAT32',
            type: 'System',
            bootable: true,
            isWindowsTarget: false,
            files: [],
          },
          {
            id: nextPartitionId(d.id),
            number: 2,
            label: '',
            startMB: EFI_SYSTEM_SIZE_MB,
            sizeMB: MSR_SIZE_MB,
            usedMB: MSR_SIZE_MB,
            filesystem: 'NONE',
            type: 'MSR (Reserved)',
            bootable: false,
            isWindowsTarget: false,
            files: [],
          },
          {
            id: nextPartitionId(d.id),
            number: 3,
            label: 'Unformatted Volume',
            startMB: EFI_SYSTEM_SIZE_MB + MSR_SIZE_MB,
            sizeMB: d.capacityMB - EFI_SYSTEM_SIZE_MB - MSR_SIZE_MB,
            usedMB: 0,
            filesystem: 'RAW',
            type: 'Primary',
            bootable: false,
            isWindowsTarget: false,
            files: [],
          },
        ],
      };
    }

    return {
      ...d,
      partitionStyle: 'GPT',
      hasWindowsBootManager: false,
      bootable: false,
      installationStatus: 'NONE',
      partitions: [
        {
          id: nextPartitionId(d.id),
          number: 1,
          label: 'EFI System',
          startMB: 0,
          sizeMB: EFI_SYSTEM_SIZE_MB,
          usedMB: 30,
          filesystem: 'FAT32',
          type: 'System',
          bootable: true,
          isWindowsTarget: false,
          files: [],
        },
        {
          id: nextPartitionId(d.id),
          number: 2,
          label: '',
          startMB: EFI_SYSTEM_SIZE_MB,
          sizeMB: MSR_SIZE_MB,
          usedMB: MSR_SIZE_MB,
          filesystem: 'NONE',
          type: 'MSR (Reserved)',
          bootable: false,
          isWindowsTarget: false,
          files: [],
        },
        {
          id: nextPartitionId(d.id),
          number: 3,
          label: 'Small Partition',
          startMB: EFI_SYSTEM_SIZE_MB + MSR_SIZE_MB,
          sizeMB: 10240,
          usedMB: 40,
          filesystem: 'NTFS',
          type: 'Primary',
          bootable: false,
          isWindowsTarget: false,
          files: [],
        },
      ],
    };
  });
}
