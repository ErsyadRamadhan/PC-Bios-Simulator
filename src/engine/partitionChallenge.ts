import { MIDASFORCE_CAPACITY_MB, getSetupTargetDisks } from './diskEngine';
import type { BiosConfig, HardwareConfig, VirtualDisk } from './types';

export const PARTITION_TOLERANCE_GB = 5;
export const PARTITION_TARGET_COUNT = 3;

export interface PartitionTargetSpec {
  index: number;
  label: string;
  targetGB: number;
  toleranceGB: number;
}

export interface PartitionChallengeQuestion {
  id: string;
  totalDiskGB: number;
  toleranceGB: number;
  targets: PartitionTargetSpec[];
}

export interface PartitionItemEvaluation {
  target: PartitionTargetSpec;
  actualGB: number | null;
  actualMB: number | null;
  diffGB: number | null;
  passed: boolean;
}

export interface PartitionChallengeEvaluation {
  items: PartitionItemEvaluation[];
  primaryCount: number;
  expectedCount: number;
  countMatches: boolean;
  passedCount: number;
  completed: boolean;
}

const TARGET_LABELS = [
  'Partisi 1 (Sistem OS)',
  'Partisi 2 (Data)',
  'Partisi 3 (Backup / Sisa)',
] as const;

let challengeCounter = 0;

function pickFiveStep(minVal: number, maxVal: number, rng: () => number): number {
  const safeMin = Math.ceil(minVal / 5) * 5;
  const safeMax = Math.floor(maxVal / 5) * 5;
  if (safeMax <= safeMin) return safeMin;
  const steps = Math.floor((safeMax - safeMin) / 5) + 1;
  const stepIdx = Math.min(steps - 1, Math.floor(rng() * steps));
  return safeMin + stepIdx * 5;
}

/**
 * Generates 3 random Primary partition size targets in GB that sum to the
 * target internal disk's binary capacity (~238 GB for MidasForce SSD 256 GB),
 * ensuring enough headroom for UEFI/MBR system overhead and decimal MB entries
 * within +/-5 GB tolerance.
 */
export function generateRandomPartitionQuestion(
  capacityMB: number = MIDASFORCE_CAPACITY_MB,
  rng: () => number = Math.random,
  previousTargets?: number[]
): PartitionChallengeQuestion {
  const totalDiskGB = Math.max(90, Math.round(capacityMB / 1024));
  const scale = totalDiskGB / 238;

  const minP1 = totalDiskGB >= 200 ? 50 : Math.max(25, Math.floor((50 * scale) / 5) * 5);
  const maxP1 = totalDiskGB >= 200 ? 100 : Math.max(minP1, Math.floor((100 * scale) / 5) * 5);
  const minP2 = totalDiskGB >= 200 ? 45 : Math.max(25, Math.floor((45 * scale) / 5) * 5);
  const maxP2Cap = totalDiskGB >= 200 ? 95 : Math.max(minP2, Math.floor((95 * scale) / 5) * 5);
  const minP3Reserve = totalDiskGB >= 200 ? 43 : Math.max(25, Math.round(43 * scale));

  let chosen: [number, number, number] = [minP1, minP2, totalDiskGB - minP1 - minP2];

  for (let attempt = 0; attempt < 8; attempt += 1) {
    const p1MaxAllowed = Math.max(minP1, Math.min(maxP1, totalDiskGB - minP2 - minP3Reserve));
    const p1 = pickFiveStep(minP1, p1MaxAllowed, rng);

    const p2MaxAllowed = Math.max(minP2, Math.min(maxP2Cap, totalDiskGB - p1 - minP3Reserve));
    const p2 = pickFiveStep(minP2, p2MaxAllowed, rng);

    const p3 = totalDiskGB - p1 - p2;
    chosen = [p1, p2, p3];

    if (
      !previousTargets ||
      previousTargets.length !== PARTITION_TARGET_COUNT ||
      chosen.some((val, i) => val !== previousTargets[i])
    ) {
      break;
    }
  }

  challengeCounter += 1;

  return {
    id: `pq-${Date.now().toString(36)}-${challengeCounter}`,
    totalDiskGB,
    toleranceGB: PARTITION_TOLERANCE_GB,
    targets: chosen.map((targetGB, idx) => ({
      index: idx + 1,
      label: TARGET_LABELS[idx],
      targetGB,
      toleranceGB: PARTITION_TOLERANCE_GB,
    })),
  };
}

/**
 * Evaluates current Primary partitions on internal target disks against a
 * generated 3-partition challenge with +/-5 GB per-partition tolerance.
 */
export function evaluatePartitionQuestion(
  question: PartitionChallengeQuestion,
  disks: VirtualDisk[],
  hardware?: HardwareConfig,
  bios?: BiosConfig
): PartitionChallengeEvaluation {
  const targetDisks = getSetupTargetDisks(disks, hardware, bios);
  const primaryPartitions = targetDisks
    .flatMap((disk) =>
      disk.partitions
        .filter((p) => p.type === 'Primary')
        .map((part) => ({ diskId: disk.id, part }))
    )
    .sort((a, b) => (a.diskId !== b.diskId ? a.diskId - b.diskId : a.part.startMB - b.part.startMB))
    .map((entry) => entry.part);

  const items: PartitionItemEvaluation[] = question.targets.map((target, idx) => {
    const part = primaryPartitions[idx];
    if (!part) {
      return {
        target,
        actualGB: null,
        actualMB: null,
        diffGB: null,
        passed: false,
      };
    }

    const actualGB = part.sizeMB / 1024;
    const diffGB = actualGB - target.targetGB;
    const passed = Math.abs(diffGB) <= target.toleranceGB + 0.001;

    return {
      target,
      actualGB,
      actualMB: part.sizeMB,
      diffGB,
      passed,
    };
  });

  const primaryCount = primaryPartitions.length;
  const expectedCount = question.targets.length;
  const countMatches = primaryCount === expectedCount;
  const passedCount = items.filter((i) => i.passed).length;
  const completed = countMatches && items.every((i) => i.passed);

  return {
    items,
    primaryCount,
    expectedCount,
    countMatches,
    passedCount,
    completed,
  };
}
