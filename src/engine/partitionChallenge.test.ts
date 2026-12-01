import { describe, expect, it } from 'vitest';
import {
  MIDASFORCE_CAPACITY_MB,
  createDefaultDisks,
  createPartitionInUnallocated,
} from './diskEngine';
import { createDefaultBiosConfig, createDefaultHardware } from './hardware';
import {
  PARTITION_TOLERANCE_GB,
  evaluatePartitionQuestion,
  generateRandomPartitionQuestion,
} from './partitionChallenge';

describe('Partition Random Challenge Engine', () => {
  it('generates 3 targets summing to 238 GB with >= 35 GB each and varies rerolls', () => {
    const q1 = generateRandomPartitionQuestion(MIDASFORCE_CAPACITY_MB, () => 0.25);
    expect(q1.totalDiskGB).toBe(238);
    expect(q1.toleranceGB).toBe(PARTITION_TOLERANCE_GB);
    expect(q1.targets).toHaveLength(3);

    const sum1 = q1.targets.reduce((acc, t) => acc + t.targetGB, 0);
    expect(sum1).toBe(238);
    for (const target of q1.targets) {
      expect(target.targetGB).toBeGreaterThanOrEqual(35);
      expect(target.toleranceGB).toBe(5);
    }

    const q2 = generateRandomPartitionQuestion(
      MIDASFORCE_CAPACITY_MB,
      (() => {
        const vals = [0.1, 0.2, 0.9, 0.8];
        let i = 0;
        return () => vals[i++ % vals.length];
      })(),
      q1.targets.map((t) => t.targetGB)
    );
    expect(q2.targets.map((t) => t.targetGB)).not.toEqual(q1.targets.map((t) => t.targetGB));
  });

  it('supports advanced remainder ("Sisa") placement at Awal (1), Tengah (2), and Akhir (3)', () => {
    const cases: Array<{ idx: 0 | 1 | 2; pos: 'AWAL' | 'TENGAH' | 'AKHIR' }> = [
      { idx: 0, pos: 'AWAL' },
      { idx: 1, pos: 'TENGAH' },
      { idx: 2, pos: 'AKHIR' },
    ];
    const hw = createDefaultHardware();
    const bios = {
      ...createDefaultBiosConfig(),
      sataControllerEnabled: true,
      bootMode: 'LEGACY' as const,
    };

    for (const { idx, pos } of cases) {
      const q = generateRandomPartitionQuestion(MIDASFORCE_CAPACITY_MB, () => 0.5, undefined, idx);
      expect(q.remainderIndex).toBe(idx);
      expect(q.remainderPosition).toBe(pos);
      expect(q.targets.filter((t) => t.isRemainder)).toHaveLength(1);
      expect(q.targets[idx].isRemainder).toBe(true);
      expect(q.targets[idx].label).toContain('Sisa');
      expect(q.targets.reduce((acc, t) => acc + t.targetGB, 0)).toBe(238);

      // Fixed slots are clean multiples of 5 GB
      q.targets.forEach((t, i) => {
        if (i !== idx) {
          expect(t.isRemainder).toBe(false);
          expect(t.targetGB % 5).toBe(0);
        }
      });

      // Solving with exact calculated GB * 1024 MB passes COMPLETED for every remainder slot
      const [g1, g2] = q.targets.map((t) => t.targetGB);
      let disks = createDefaultDisks();
      disks = createPartitionInUnallocated(disks, 0, 0, g1 * 1024, 'LEGACY', true).disks;
      disks = createPartitionInUnallocated(disks, 0, g1 * 1024, g2 * 1024, 'LEGACY', true).disks;
      const remStart = (g1 + g2) * 1024;
      disks = createPartitionInUnallocated(
        disks,
        0,
        remStart,
        MIDASFORCE_CAPACITY_MB - remStart,
        'LEGACY',
        true
      ).disks;

      const evalRes = evaluatePartitionQuestion(q, disks, hw, bios);
      expect(evalRes.completed).toBe(true);
    }
  });

  it('evaluates 0/3 on empty disk and COMPLETED on 3 Primary partitions within +/-5 GB for UEFI GPT and Legacy MBR', () => {
    const question = generateRandomPartitionQuestion(MIDASFORCE_CAPACITY_MB, () => 0.4);
    const [t1, t2] = question.targets.map((t) => t.targetGB);
    const hw = createDefaultHardware();
    const uefiBios = {
      ...createDefaultBiosConfig(),
      sataControllerEnabled: true,
      bootMode: 'UEFI' as const,
    };

    // Empty disk -> 0/3
    let disks = createDefaultDisks();
    let res = evaluatePartitionQuestion(question, disks, hw, uefiBios);
    expect(res.passedCount).toBe(0);
    expect(res.primaryCount).toBe(0);
    expect(res.completed).toBe(false);

    // UEFI GPT: create 3 Primary partitions using decimal 1000 MB/GB student input
    const c1 = createPartitionInUnallocated(disks, 0, 0, t1 * 1000, 'UEFI', true);
    expect(c1.ok).toBe(true);
    disks = c1.disks;

    res = evaluatePartitionQuestion(question, disks, hw, uefiBios);
    expect(res.passedCount).toBe(1);
    expect(res.completed).toBe(false);

    const c2 = createPartitionInUnallocated(disks, 0, t1 * 1000, t2 * 1000, 'UEFI', true);
    expect(c2.ok).toBe(true);
    disks = c2.disks;

    const remStart = (t1 + t2) * 1000;
    const remSize = MIDASFORCE_CAPACITY_MB - remStart;
    const c3 = createPartitionInUnallocated(disks, 0, remStart, remSize, 'UEFI', true);
    expect(c3.ok).toBe(true);
    disks = c3.disks;

    res = evaluatePartitionQuestion(question, disks, hw, uefiBios);
    expect(res.primaryCount).toBe(3);
    expect(res.countMatches).toBe(true);
    expect(res.passedCount).toBe(3);
    expect(res.completed).toBe(true);

    // Legacy MBR check (1 System Reserved + 3 Primary)
    const mbrBios = { ...uefiBios, bootMode: 'LEGACY' as const };
    let mbrDisks = createDefaultDisks();
    mbrDisks = createPartitionInUnallocated(mbrDisks, 0, 0, t1 * 1024, 'LEGACY', true).disks;
    mbrDisks = createPartitionInUnallocated(mbrDisks, 0, t1 * 1024, t2 * 1024, 'LEGACY', true).disks;
    const mbrRemStart = (t1 + t2) * 1024;
    mbrDisks = createPartitionInUnallocated(
      mbrDisks,
      0,
      mbrRemStart,
      MIDASFORCE_CAPACITY_MB - mbrRemStart,
      'LEGACY',
      true
    ).disks;

    const mbrRes = evaluatePartitionQuestion(question, mbrDisks, hw, mbrBios);
    expect(mbrRes.primaryCount).toBe(3);
    expect(mbrRes.completed).toBe(true);
  });

  it('enforces exact +/-5 GB tolerance boundary and rejects extra 4th Primary partition', () => {
    const question = {
      id: 'fixed-test',
      totalDiskGB: 238,
      toleranceGB: 5,
      targets: [
        { index: 1, label: 'Partisi 1 (Sistem OS)', targetGB: 80, toleranceGB: 5 },
        { index: 2, label: 'Partisi 2 (Data)', targetGB: 80, toleranceGB: 5 },
        { index: 3, label: 'Partisi 3 (Backup / Sisa)', targetGB: 78, toleranceGB: 5 },
      ],
    };
    const hw = createDefaultHardware();
    const bios = {
      ...createDefaultBiosConfig(),
      sataControllerEnabled: true,
      bootMode: 'UEFI' as const,
    };

    // 75.0 GB exactly on P1 (with EFI+MSR=116 MB inside first create -> pass exact 75*1024 + 116)
    let disks = createDefaultDisks();
    disks = createPartitionInUnallocated(disks, 0, 0, 75 * 1024 + 116, 'UEFI', true).disks;
    // Out of range: 85.1 GB on P2 -> Math.abs(5.1) > 5 -> fails!
    const p2Start = 75 * 1024 + 116;
    const p2Size = Math.round(85.1 * 1024);
    disks = createPartitionInUnallocated(disks, 0, p2Start, p2Size, 'UEFI', true).disks;
    const p3Start = p2Start + p2Size;
    const p3Size = 77 * 1024;
    disks = createPartitionInUnallocated(disks, 0, p3Start, p3Size, 'UEFI', true).disks;

    const boundaryRes = evaluatePartitionQuestion(question, disks, hw, bios);
    expect(boundaryRes.items[0].passed).toBe(true);
    expect(boundaryRes.items[1].passed).toBe(false);
    expect(boundaryRes.completed).toBe(false);

    // Fix P2 to 80 GB and split P3 + P4 (4 Primary partitions total -> fails countMatches)
    let fourDisks = createDefaultDisks();
    fourDisks = createPartitionInUnallocated(fourDisks, 0, 0, 80 * 1024 + 116, 'UEFI', true).disks;
    let cur = 80 * 1024 + 116;
    fourDisks = createPartitionInUnallocated(fourDisks, 0, cur, 80 * 1024, 'UEFI', true).disks;
    cur += 80 * 1024;
    fourDisks = createPartitionInUnallocated(fourDisks, 0, cur, 74 * 1024, 'UEFI', true).disks;
    cur += 74 * 1024;
    fourDisks = createPartitionInUnallocated(fourDisks, 0, cur, 3 * 1024, 'UEFI', true).disks;

    const fourRes = evaluatePartitionQuestion(question, fourDisks, hw, bios);
    expect(fourRes.passedCount).toBe(3);
    expect(fourRes.primaryCount).toBe(4);
    expect(fourRes.countMatches).toBe(false);
    expect(fourRes.completed).toBe(false);
  });
});
