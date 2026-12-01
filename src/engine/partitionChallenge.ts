import { MIDASFORCE_CAPACITY_MB, getSetupTargetDisks } from './diskEngine';
import type { BiosConfig, HardwareConfig, VirtualDisk } from './types';

export const PARTITION_TOLERANCE_GB = 5;
export const PARTITION_TARGET_COUNT = 3;

export type RemainderPosition = 'AWAL' | 'TENGAH' | 'AKHIR';

export interface PartitionTargetSpec {
  index: number;
  label: string;
  targetGB: number;
  toleranceGB: number;
  isRemainder?: boolean;
}

export interface PartitionChallengeQuestion {
  id: string;
  totalDiskGB: number;
  toleranceGB: number;
  remainderIndex?: 0 | 1 | 2;
  remainderPosition?: RemainderPosition;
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

const BASE_ROLE_LABELS = [
  'Partisi 1 (Sistem OS)',
  'Partisi 2 (Data)',
  'Partisi 3 (Backup)',
] as const;

const REMAINDER_ROLE_LABELS = [
  'Partisi 1 (Sistem OS · Sisa)',
  'Partisi 2 (Data · Sisa)',
  'Partisi 3 (Backup · Sisa)',
] as const;

const REMAINDER_POSITIONS: readonly RemainderPosition[] = ['AWAL', 'TENGAH', 'AKHIR'];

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
 * target internal disk's binary capacity (~238 GB for MidasForce SSD 256 GB).
 * The "Sisa" (remainder) slot is randomized across Awal (1), Tengah (2), or Akhir (3)
 * so students practice computing remaining disk capacity in MB/GB for any slot order.
 */
export function generateRandomPartitionQuestion(
  capacityMB: number = MIDASFORCE_CAPACITY_MB,
  rng: () => number = Math.random,
  previousTargets?: number[],
  forcedRemainderIndex?: 0 | 1 | 2
): PartitionChallengeQuestion {
  const totalDiskGB = Math.max(90, Math.round(capacityMB / 1024));
  const scale = totalDiskGB / 238;

  const minFixedA = totalDiskGB >= 200 ? 50 : Math.max(25, Math.floor((50 * scale) / 5) * 5);
  const maxFixedA = totalDiskGB >= 200 ? 100 : Math.max(minFixedA, Math.floor((100 * scale) / 5) * 5);
  const minFixedB = totalDiskGB >= 200 ? 45 : Math.max(25, Math.floor((45 * scale) / 5) * 5);
  const maxFixedBCap = totalDiskGB >= 200 ? 95 : Math.max(minFixedB, Math.floor((95 * scale) / 5) * 5);
  const minRemReserve = totalDiskGB >= 200 ? 48 : Math.max(25, Math.round(48 * scale));

  let chosen: [number, number, number] = [minFixedA, minFixedB, totalDiskGB - minFixedA - minFixedB];
  let remainderIndex: 0 | 1 | 2 = forcedRemainderIndex ?? 2;

  for (let attempt = 0; attempt < 10; attempt += 1) {
    const slot =
      forcedRemainderIndex !== undefined
        ? forcedRemainderIndex
        : (Math.min(2, Math.floor(rng() * 3)) as 0 | 1 | 2);

    const fixedAMaxAllowed = Math.max(
      minFixedA,
      Math.min(maxFixedA, totalDiskGB - minFixedB - minRemReserve)
    );
    const fixedA = pickFiveStep(minFixedA, fixedAMaxAllowed, rng);

    const fixedBMaxAllowed = Math.max(
      minFixedB,
      Math.min(maxFixedBCap, totalDiskGB - fixedA - minRemReserve)
    );
    const fixedB = pickFiveStep(minFixedB, fixedBMaxAllowed, rng);

    const rem = totalDiskGB - fixedA - fixedB;
    const candidate: [number, number, number] =
      slot === 0
        ? [rem, fixedA, fixedB]
        : slot === 1
          ? [fixedA, rem, fixedB]
          : [fixedA, fixedB, rem];

    chosen = candidate;
    remainderIndex = slot;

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
    remainderIndex,
    remainderPosition: REMAINDER_POSITIONS[remainderIndex],
    targets: chosen.map((targetGB, idx) => {
      const isRemainder = idx === remainderIndex;
      return {
        index: idx + 1,
        label: isRemainder ? REMAINDER_ROLE_LABELS[idx] : BASE_ROLE_LABELS[idx],
        targetGB,
        toleranceGB: PARTITION_TOLERANCE_GB,
        isRemainder,
      };
    }),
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
