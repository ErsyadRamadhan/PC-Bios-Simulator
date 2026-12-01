import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ClipboardCheck,
  Dices,
  HardDrive,
  RotateCcw,
} from 'lucide-react';
import { soundEngine } from '../../audio/soundEngine';
import { MIDASFORCE_CAPACITY_MB, getSetupTargetDisks } from '../../engine/diskEngine';
import {
  evaluatePartitionQuestion,
  generateRandomPartitionQuestion,
  type PartitionChallengeQuestion,
} from '../../engine/partitionChallenge';
import { useLabStore, useSimulationStore, useWorkstationId } from '../../store';
import { Button, StatusBadge } from '../ui';

export function PartitionQuestionPopup() {
  const pcId = useWorkstationId();
  const simState = useSimulationStore((s) => s.state);
  const disks = useSimulationStore((s) => s.disks);
  const hardware = useSimulationStore((s) => s.hardware);
  const bios = useSimulationStore((s) => s.bios);

  const isSpectating = useLabStore((s) => s.isSpectating);
  const isFocusMode = useLabStore((s) => s.isFocusMode);
  const hardwareModalOpen = useLabStore((s) => s.hardwareModalOpen);
  const locatorOpen = useLabStore((s) => s.locatorOpen);
  const sharedPartitionChallenge = useLabStore((s) => s.sharedPartitionChallenge);
  const setPartitionCompleted = useLabStore((s) => s.setPartitionCompleted);

  const [questionsByPc, setQuestionsByPc] = useState<
    Record<string, PartitionChallengeQuestion | null>
  >({});
  const [collapsed, setCollapsed] = useState(
    () => typeof window !== 'undefined' && window.innerWidth < 768
  );
  const appliedChallengeIdRef = useRef<string | null>(null);

  useEffect(() => {
    if (!sharedPartitionChallenge || sharedPartitionChallenge.id === appliedChallengeIdRef.current) {
      return;
    }
    appliedChallengeIdRef.current = sharedPartitionChallenge.id;
    setQuestionsByPc((prev) => ({ ...prev, [pcId]: sharedPartitionChallenge.question }));
    setCollapsed(false);
  }, [pcId, sharedPartitionChallenge]);

  const isPartitionStage =
    simState === 'DISK_SELECTION' || simState === 'PARTITION_MANAGEMENT';

  const targetDisk = useMemo(
    () => getSetupTargetDisks(disks, hardware, bios)[0] ?? null,
    [bios, disks, hardware]
  );

  const activeQuestion = questionsByPc[pcId] ?? null;

  const evaluation = useMemo(() => {
    if (!activeQuestion) return null;
    return evaluatePartitionQuestion(activeQuestion, disks, hardware, bios);
  }, [activeQuestion, bios, disks, hardware]);

  useEffect(() => {
    if (activeQuestion && evaluation) {
      setPartitionCompleted(pcId, evaluation.completed);
    }
  }, [activeQuestion, evaluation, pcId, setPartitionCompleted]);

  if (!isPartitionStage || isSpectating || hardwareModalOpen || locatorOpen) {
    return null;
  }

  const startOrRerollQuestion = () => {
    soundEngine.playKeyPress();
    const prevTargets = activeQuestion?.targets.map((t) => t.targetGB);
    const next = generateRandomPartitionQuestion(
      targetDisk?.capacityMB ?? MIDASFORCE_CAPACITY_MB,
      Math.random,
      prevTargets
    );
    setQuestionsByPc((prev) => ({ ...prev, [pcId]: next }));
    setCollapsed(false);
  };

  const resetQuestion = () => {
    soundEngine.playKeyPress();
    setQuestionsByPc((prev) => ({ ...prev, [pcId]: null }));
  };

  const isCompleted = Boolean(evaluation?.completed);

  const topOffsetClass = isFocusMode ? 'top-2.5' : 'top-13';

  if (collapsed) {
    return (
      <div
        onMouseDown={(e) => e.preventDefault()}
        className={`fixed right-2.5 ${topOffsetClass} z-30 max-w-[calc(100vw-1rem)] app-ui modal-panel-enter`}
        data-testid="partition-question-popup"
      >
        <button
          type="button"
          onClick={() => setCollapsed(false)}
          data-testid="toggle-partition-question-collapse"
          className={`inline-flex items-center gap-2 min-h-[36px] rounded-[3px] border px-3 py-1.5 text-[11.5px] font-semibold shadow-[var(--shadow-md)] transition-colors ${
            isCompleted
              ? 'bg-[#047857] border-[#059669] text-white'
              : 'bg-[#0046A8] border-[#0B66E4] text-white hover:bg-[#00388A]'
          }`}
        >
          {isCompleted ? (
            <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
          ) : (
            <ClipboardCheck className="w-3.5 h-3.5" aria-hidden="true" />
          )}
          <span className="app-display tracking-wide">
            {activeQuestion
              ? isCompleted
                ? 'Soal Partisi: COMPLETED'
                : `Soal Partisi (${evaluation?.passedCount ?? 0}/3)`
              : 'Soal Partisi Disk'}
          </span>
          <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
        </button>
      </div>
    );
  }

  return (
    <div
      onMouseDown={(e) => e.preventDefault()}
      data-testid="partition-question-popup"
      className={`fixed right-2 ${topOffsetClass} z-30 w-[min(264px,calc(100vw-1rem))] max-h-[calc(100dvh-140px)] flex flex-col rounded-[4px] bg-white/96 border text-[#0B1D3A] shadow-[var(--shadow-lg)] modal-panel-enter overflow-hidden app-ui ${
        isCompleted ? 'border-[#059669]' : 'border-[#8EB6E8]'
      }`}
    >
      {/* Header */}
      <div
        className={`flex items-center justify-between gap-1.5 px-2.5 py-2 text-white shrink-0 border-b ${
          isCompleted ? 'bg-[#047857] border-[#059669]' : 'bg-[#0046A8] border-[#0B66E4]'
        }`}
      >
        <div className="flex items-center gap-1.5 min-w-0">
          {isCompleted ? (
            <CheckCircle2 className="w-3.5 h-3.5 text-[#A7F3D0] shrink-0" aria-hidden="true" />
          ) : (
            <ClipboardCheck className="w-3.5 h-3.5 text-[#DBEAFE] shrink-0" aria-hidden="true" />
          )}
          <div className="min-w-0">
            <div className="app-display text-[12px] font-bold leading-tight truncate">
              Soal Partisi Disk
            </div>
            <div className="app-mono text-[9.5px] text-white/90 truncate">
              {pcId} · +/-5 GB
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {activeQuestion && (
            <span
              data-testid="partition-question-status"
              className={`inline-flex items-center gap-1 rounded-[2px] px-1.5 py-0.5 app-mono text-[10px] font-bold uppercase ${
                isCompleted
                  ? 'bg-white text-[#047857]'
                  : 'bg-[#0A1D3D] text-[#DBEAFE] border border-white/25'
              }`}
            >
              {isCompleted ? (
                <>
                  <Check className="w-3 h-3" aria-hidden="true" />
                  <span>COMPLETED</span>
                </>
              ) : (
                <span>{evaluation?.passedCount ?? 0}/3</span>
              )}
            </span>
          )}
          <button
            type="button"
            onClick={() => setCollapsed(true)}
            data-testid="toggle-partition-question-collapse"
            aria-label="Perkecil jendela soal partisi"
            className="size-6 rounded-[2px] inline-flex items-center justify-center text-white/90 hover:bg-white/15 hover:text-white cursor-pointer"
          >
            <ChevronUp className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      {!activeQuestion ? (
        <div className="p-3.5 space-y-3">
          <div className="rounded-[2px] bg-[#F4F8FF] border border-[#C5D9F2] p-2.5 space-y-1.5">
            <div className="flex items-center gap-1.5 text-[11.5px] font-semibold text-[#0046A8]">
              <HardDrive className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>Latihan 3 Partisi Primary (Advanced)</span>
            </div>
            <p className="text-[11.5px] text-[#334E73] leading-relaxed">
              Acak soal 3 partisi Primary dengan posisi{' '}
              <span className="font-semibold text-[#0046A8]">Sisa</span> acak di{' '}
              <span className="font-semibold text-[#0046A8]">Awal / Tengah / Akhir</span>. Toleransi:{' '}
              <span className="font-semibold text-[#0046A8]">+/-5 GB</span>.
            </p>
          </div>

          <Button
            variant="primary"
            size="md"
            onClick={startOrRerollQuestion}
            data-testid="start-partition-question-btn"
            className="w-full"
          >
            <Dices className="w-4 h-4" aria-hidden="true" />
            <span>Mulai Soal Acak</span>
          </Button>
        </div>
      ) : (
        <div className="p-2.5 space-y-2 overflow-y-auto app-scroll">
          <div className="flex items-center justify-between gap-2 text-[10px] app-mono text-[#526C91] px-0.5">
            <span className="whitespace-nowrap">Disk: {activeQuestion.totalDiskGB} GB (3 Primary)</span>
            <span
              data-testid="partition-remainder-position"
              className="whitespace-nowrap shrink-0 font-semibold text-[#0046A8]"
            >
              Sisa: {activeQuestion.remainderPosition ?? 'AKHIR'}
            </span>
          </div>

          {/* 3 Target Partition Checklist */}
          <div className="space-y-1.5">
            {evaluation?.items.map((item) => {
              const { target, actualGB, diffGB, passed } = item;
              const isRem = Boolean(target.isRemainder);
              const minRange = target.targetGB - target.toleranceGB;
              const maxRange = target.targetGB + target.toleranceGB;
              const approxMB = target.targetGB * 1024;

              let statusText = isRem ? 'Belum dibuat (hitung sisa disk)' : 'Belum dibuat';
              let statusToneClass = 'text-[#526C91]';
              if (actualGB !== null && diffGB !== null) {
                if (passed) {
                  statusText = `Sesuai: ${actualGB.toFixed(1)} GB`;
                  statusToneClass = 'text-[#047857] font-semibold';
                } else if (isRem) {
                  statusText =
                    diffGB < 0
                      ? `Saat ini: ${actualGB.toFixed(1)} GB (terlalu kecil dari sisa)`
                      : `Saat ini: ${actualGB.toFixed(1)} GB (melebihi sisa disk)`;
                  statusToneClass = diffGB < 0 ? 'text-[#B91C1C] font-medium' : 'text-[#B45309] font-medium';
                } else if (diffGB < 0) {
                  statusText = `Saat ini: ${actualGB.toFixed(1)} GB (kurang ${Math.abs(diffGB).toFixed(1)} GB)`;
                  statusToneClass = 'text-[#B91C1C] font-medium';
                } else {
                  statusText = `Saat ini: ${actualGB.toFixed(1)} GB (lebih ${diffGB.toFixed(1)} GB)`;
                  statusToneClass = 'text-[#B45309] font-medium';
                }
              }

              return (
                <div
                  key={target.index}
                  data-testid={`partition-target-row-${target.index}`}
                  data-is-remainder={isRem ? 'true' : 'false'}
                  className={`rounded-[3px] border p-2 transition-colors duration-120 ${
                    passed
                      ? 'bg-[#ECFDF5] border-[#6EE7B7]'
                      : isRem
                        ? 'bg-[#FFFBEB] border-[#FCD34D]'
                        : 'bg-[#F4F8FF] border-[#C5D9F2]'
                  }`}
                >
                  <div className="flex items-start justify-between gap-1.5">
                    <div className="flex items-start gap-2 min-w-0">
                      <span
                        className={`mt-0.5 size-4.5 rounded-[2px] inline-flex items-center justify-center shrink-0 app-mono text-[10px] font-bold ${
                          passed
                            ? 'bg-[#059669] text-white'
                            : isRem
                              ? 'bg-[#D97706] text-white'
                              : 'bg-[#0046A8] text-white'
                        }`}
                        aria-hidden="true"
                      >
                        {passed ? <Check className="w-3 h-3" /> : target.index}
                      </span>
                      <div className="min-w-0">
                        <div className="text-[11px] font-semibold text-[#0B1D3A] leading-tight">
                          {target.label}
                        </div>
                        {isRem ? (
                          <div className="app-mono text-[9.5px] text-[#92400E] mt-0.5 leading-snug">
                            {target.index === 3
                              ? 'Gunakan seluruh sisa ruang unallocated'
                              : `Hitung: ~${activeQuestion.totalDiskGB} GB - 2 partisi lain`}
                          </div>
                        ) : (
                          <div className="app-mono text-[9.5px] text-[#526C91] mt-0.5 whitespace-nowrap">
                            {minRange}-{maxRange} GB (~{approxMB.toLocaleString('en-US')} MB)
                          </div>
                        )}
                      </div>
                    </div>

                    <StatusBadge
                      tone={passed ? 'success' : isRem ? 'warning' : 'info'}
                      className="shrink-0"
                    >
                      {isRem ? 'SISA' : `${target.targetGB} GB`}
                    </StatusBadge>
                  </div>

                  <div className={`mt-1 pl-6.5 app-mono text-[10px] ${statusToneClass}`}>
                    {statusText}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Primary Partition Count Check */}
          <div
            data-testid="partition-count-check"
            className={`rounded-[2px] border px-2.5 py-1.5 flex items-center justify-between text-[11px] app-mono ${
              evaluation?.countMatches
                ? 'bg-[#ECFDF5] border-[#6EE7B7] text-[#047857] font-semibold'
                : evaluation && evaluation.primaryCount > evaluation.expectedCount
                  ? 'bg-[#FEF2F2] border-[#FCA5A5] text-[#B91C1C] font-semibold'
                  : 'bg-white border-[#D6E4F7] text-[#334E73]'
            }`}
          >
            <span>Total Partisi Primary</span>
            <span>
              {evaluation?.primaryCount ?? 0} / {evaluation?.expectedCount ?? 3}
            </span>
          </div>

          {/* Completed Result Banner */}
          {isCompleted && (
            <div
              data-testid="partition-question-completed"
              className="rounded-[3px] border border-[#059669] bg-[#ECFDF5] p-2.5 flex items-start gap-2 text-[#047857]"
            >
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
              <div className="space-y-0.5">
                <div className="app-display text-[12px] font-bold tracking-wide">COMPLETED</div>
                <div className="text-[11px] leading-snug">
                  Semua 3 partisi sesuai instruksi (toleransi +/-5 GB). Pilih partisi OS dan klik Next.
                </div>
              </div>
            </div>
          )}

          {/* Footer Controls */}
          <div className="flex items-center gap-1.5 pt-0.5">
            <Button
              variant="secondary"
              size="xs"
              onClick={startOrRerollQuestion}
              data-testid="reroll-partition-question-btn"
              className="flex-1"
            >
              <Dices className="w-3.5 h-3.5 text-[#0046A8]" aria-hidden="true" />
              <span>Acak Soal</span>
            </Button>
            <Button
              variant="ghost"
              size="xs"
              onClick={resetQuestion}
              data-testid="reset-partition-question-btn"
            >
              <RotateCcw className="w-3 h-3" aria-hidden="true" />
              <span>Tutup Soal</span>
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
