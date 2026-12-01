import { describe, expect, it } from 'vitest';
import {
  MIDASFORCE_CAPACITY_MB,
  applyDiskTestScenario,
  buildDiskTableRows,
  createDefaultDisks,
  createPartitionInUnallocated,
  deletePartitionFromDisk,
  extendPartitionOnDisk,
  finalizeWindowsInstallationOnDisk,
  formatPartitionOnDisk,
  formatSizeMB,
  prepareDiskForInstallation,
  validateInstallTarget,
  validateInstalledWindowsBoot,
} from './diskEngine';
import { createDefaultBiosConfig, createDefaultHardware } from './hardware';

describe('Virtual Disk & Partition Engine (Single MidasForce SSD 256 GB)', () => {
  it('initializes only MidasForce SSD 256 GB (238.4 GB binary) as internal disk and SanDisk as removable USB on desk', () => {
    const disks = createDefaultDisks();
    const internal = disks.filter((d) => !d.isRemovable);
    const removable = disks.filter((d) => d.isRemovable);

    expect(internal).toHaveLength(1);
    expect(internal[0].model).toBe('MidasForce SSD 256 GB');
    expect(internal[0].capacityMB).toBe(MIDASFORCE_CAPACITY_MB);
    expect(formatSizeMB(internal[0].capacityMB)).toBe('238.4 GB');

    expect(removable).toHaveLength(1);
    expect(removable[0].model).toBe('SanDisk');
    expect(removable[0].attached).toBe(false);

    // By default SATA controller is disabled in BIOS until enabled + restarted
    const defaultHiddenRows = buildDiskTableRows(
      disks,
      createDefaultHardware(),
      createDefaultBiosConfig()
    );
    expect(defaultHiddenRows).toHaveLength(0);

    // Once SATA Controller is enabled in BIOS, Windows Setup disk table displays ONLY Drive 0 (MidasForce SSD)
    const rows = buildDiskTableRows(disks, createDefaultHardware(), {
      ...createDefaultBiosConfig(),
      sataControllerEnabled: true,
    });
    expect(rows).toHaveLength(1);
    expect(rows[0].name).toBe('Drive 0 Unallocated Space');
    expect(formatSizeMB(rows[0].totalSizeMB)).toBe('238.4 GB');
    expect(rows[0].typeLabel).toBe('Unallocated');
  });

  it('creates UEFI+GPT automatic system partitions (EFI + MSR + Primary + Recovery) on MidasForce SSD', () => {
    const disks = createDefaultDisks();
    const row = buildDiskTableRows(disks)[0];

    const prep = prepareDiskForInstallation(disks, row, 'UEFI');
    expect(prep.ok).toBe(true);

    const ssd = prep.disks.find((d) => d.id === 0)!;
    expect(ssd.partitionStyle).toBe('GPT');
    expect(ssd.partitions.map((p) => p.type)).toEqual([
      'System',
      'MSR (Reserved)',
      'Primary',
      'Recovery',
    ]);
    expect(ssd.partitions[0].sizeMB).toBe(100);
    expect(ssd.partitions[0].filesystem).toBe('FAT32');
    expect(ssd.partitions[1].sizeMB).toBe(16);
    expect(ssd.partitions[2].filesystem).toBe('NTFS');

    const totalAllocated = ssd.partitions.reduce((sum, p) => sum + p.sizeMB, 0);
    expect(totalAllocated).toBeLessThanOrEqual(ssd.capacityMB);
  });

  it('creates Legacy BIOS+MBR automatic system partitions (System Reserved 500MB + Primary NTFS + Recovery)', () => {
    const disks = createDefaultDisks();
    const row = buildDiskTableRows(disks)[0];

    const prep = prepareDiskForInstallation(disks, row, 'LEGACY');
    expect(prep.ok).toBe(true);

    const ssd = prep.disks.find((d) => d.id === 0)!;
    expect(ssd.partitionStyle).toBe('MBR');
    expect(ssd.partitions.map((p) => p.type)).toEqual(['System', 'Primary', 'Recovery']);
    expect(ssd.partitions[0].sizeMB).toBe(500);
    expect(ssd.partitions[0].filesystem).toBe('NTFS');
    expect(ssd.partitions[2].filesystem).toBe('NTFS');

    const tableRows = buildDiskTableRows(prep.disks);
    expect(tableRows[0].name).toBe('Drive 0 Partition 1: System Reserved');
    expect(tableRows[0].typeLabel).toBe('System');
    expect(tableRows[1].name).toBe('Drive 0 Partition 2: Windows');
    expect(tableRows[1].typeLabel).toBe('Primary');
  });

  it('supports manual New, Extend, Format, and Delete on MidasForce SSD 256 GB', () => {
    let disks = createDefaultDisks();

    // Create 100,000 MB partition on Drive 0 (UEFI -> EFI + MSR + Primary)
    const createRes = createPartitionInUnallocated(disks, 0, 0, 100000, 'UEFI', true);
    expect(createRes.ok).toBe(true);
    expect(createRes.createdSystemPartitions).toBe(true);
    disks = createRes.disks;

    const primaryId = createRes.createdPartitionId!;
    let ssd = disks.find((d) => d.id === 0)!;
    expect(ssd.partitions.length).toBe(3);

    // Extend primary partition by 50,000 MB
    const primaryPart = ssd.partitions.find((p) => p.id === primaryId)!;
    const extendRes = extendPartitionOnDisk(disks, 0, primaryId, primaryPart.sizeMB + 50000);
    expect(extendRes.ok).toBe(true);
    disks = extendRes.disks;

    ssd = disks.find((d) => d.id === 0)!;
    expect(ssd.partitions.find((p) => p.id === primaryId)!.sizeMB).toBe(
      primaryPart.sizeMB + 50000
    );

    // Format primary partition as NTFS
    const formatRes = formatPartitionOnDisk(disks, 0, primaryId);
    expect(formatRes.ok).toBe(true);
    disks = formatRes.disks;
    expect(
      disks.find((d) => d.id === 0)!.partitions.find((p) => p.id === primaryId)!.filesystem
    ).toBe('NTFS');

    // Delete all partitions -> returns cleanly to UNINITIALIZED 238.5 GB
    for (const p of [...disks.find((d) => d.id === 0)!.partitions]) {
      const del = deletePartitionFromDisk(disks, 0, p.id);
      expect(del.ok).toBe(true);
      disks = del.disks;
    }

    ssd = disks.find((d) => d.id === 0)!;
    expect(ssd.partitions.length).toBe(0);
    expect(ssd.partitionStyle).toBe('UNINITIALIZED');
    const rows = buildDiskTableRows(disks);
    expect(rows.length).toBe(1);
    expect(rows[0].totalSizeMB).toBe(ssd.capacityMB);
  });

  it('enforces partition validation rules (MBR-on-UEFI, GPT-on-Legacy, RAW, Too Small, Write-Protected, RAID driver)', () => {
    const baseDisks = createDefaultDisks();
    const hw = createDefaultHardware();
    const bios = createDefaultBiosConfig();

    // 1. SATA RAID mode hides SSD until driver loaded
    const raidBios = { ...bios, sataMode: 'RAID' as const };
    expect(buildDiskTableRows(baseDisks, hw, raidBios)).toHaveLength(0);

    // 2. MBR disk on UEFI firmware blocked
    const mbrDisks = applyDiskTestScenario(baseDisks, 0, 'MBR_PREPARTITIONED');
    const mbrRow = buildDiskTableRows(mbrDisks)[0];
    const mbrOnUefi = validateInstallTarget(mbrDisks, mbrRow, 'UEFI');
    expect(mbrOnUefi.valid).toBe(false);
    expect(mbrOnUefi.code).toBe('MBR_ON_UEFI');

    // 3. GPT disk on Legacy firmware blocked
    const gptDisks = applyDiskTestScenario(baseDisks, 0, 'GPT_RAW_UNFORMATTED');
    const gptRow = buildDiskTableRows(gptDisks).find((r) => r.partitionRole === 'Primary')!;
    const gptOnLegacy = validateInstallTarget(gptDisks, gptRow, 'LEGACY');
    expect(gptOnLegacy.valid).toBe(false);
    expect(gptOnLegacy.code).toBe('GPT_ON_LEGACY');

    // 4. RAW unformatted partition on UEFI blocked until formatted
    const rawCheck = validateInstallTarget(gptDisks, gptRow, 'UEFI');
    expect(rawCheck.valid).toBe(false);
    expect(rawCheck.code).toBe('UNFORMATTED_PARTITION');

    const formatted = formatPartitionOnDisk(gptDisks, 0, gptRow.partitionId!).disks;
    const formattedRow = buildDiskTableRows(formatted).find(
      (r) => r.partitionId === gptRow.partitionId
    )!;
    expect(validateInstallTarget(formatted, formattedRow, 'UEFI').valid).toBe(true);

    // 5. Partition too small (10 GB) blocked
    const smallDisks = applyDiskTestScenario(baseDisks, 0, 'GPT_TOO_SMALL');
    const smallRow = buildDiskTableRows(smallDisks).find((r) => r.partitionRole === 'Primary')!;
    const smallCheck = validateInstallTarget(smallDisks, smallRow, 'UEFI');
    expect(smallCheck.valid).toBe(false);
    expect(smallCheck.code).toBe('INSUFFICIENT_SPACE');

    // 6. Write-protected disk blocked
    const wpDisks = baseDisks.map((d) => (d.id === 0 ? { ...d, writeProtected: true } : d));
    const wpRow = buildDiskTableRows(wpDisks)[0];
    const wpCheck = validateInstallTarget(wpDisks, wpRow, 'UEFI');
    expect(wpCheck.valid).toBe(false);
    expect(wpCheck.code).toBe('WRITE_PROTECTED');
  });

  it('validates boot integrity after Windows installation (UEFI/GPT vs Legacy mismatch & drive letters)', () => {
    const disks = createDefaultDisks();
    const hw = createDefaultHardware();
    const bios = {
      ...createDefaultBiosConfig(),
      sataControllerEnabled: true,
      bootMode: 'UEFI' as const,
    };

    const row = buildDiskTableRows(disks, hw, bios)[0];
    const prep = prepareDiskForInstallation(disks, row, 'UEFI', hw, bios);
    expect(prep.ok).toBe(true);

    const finalized = finalizeWindowsInstallationOnDisk(
      prep.disks,
      prep.targetDiskId!,
      prep.targetPartitionId!,
      'Windows 10 Pro',
      'User'
    );
    const ssd = finalized.find((d) => d.id === 0)!;
    expect(ssd.partitions.some((p) => p.driveLetter === 'C' && p.isWindowsTarget)).toBe(true);

    // Boot valid under UEFI
    expect(validateInstalledWindowsBoot(ssd, hw, bios).ok).toBe(true);

    // Switching BIOS to Legacy after UEFI/GPT install breaks boot cleanly with firmware mismatch
    const legacyCheck = validateInstalledWindowsBoot(ssd, hw, { ...bios, bootMode: 'LEGACY' });
    expect(legacyCheck.ok).toBe(false);
    if (!legacyCheck.ok) {
      expect(legacyCheck.code).toBe('LEGACY_GPT_MISMATCH');
    }
  });
});
