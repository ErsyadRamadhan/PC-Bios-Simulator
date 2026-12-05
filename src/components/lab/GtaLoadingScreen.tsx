import { useEffect, useState } from 'react';
import type { SceneLoadProgress } from '../../store/useLabStore';

interface GtaLoadingSlide {
  readonly image: string;
  readonly locationTag: string;
  readonly headline: string;
  readonly tip: string;
  readonly motionClass: 'gta-slide-ken-burns-a' | 'gta-slide-ken-burns-b';
}

const GTA_LOADING_SLIDES: readonly GtaLoadingSlide[] = [
  {
    image: '/images/loading/gta-unikom-dipatiukur.jpg',
    locationTag: 'JL. DIPATI UKUR · KAMPUS UNIKOM BANDUNG',
    headline: 'KAMPUS DAGO KE GEDUNG BARU UNIKOM',
    tip: 'Keluar lewat Gerbang Utama Barat di Lapang Parkir menuju Jl. Dipati Ukur lurus 70m ke Gedung UNIKOM (Miracle & Smart Building 16 Lantai).',
    motionClass: 'gta-slide-ken-burns-a',
  },
  {
    image: '/images/loading/gta-lab-bios.jpg',
    locationTag: 'LAB HARDWARE KOMPUTER · PC-01 S/D PC-16',
    headline: 'PRAKTIKUM AMI BIOS & INSTALASI OS',
    tip: 'Colokkan USB SanDisk, nyalakan CPU, lalu atur Boot Priority di AMI BIOS Setup Utility sebelum membagi partisi SSD 256 GB.',
    motionClass: 'gta-slide-ken-burns-b',
  },
  {
    image: '/images/loading/gta-warmindo-dago.jpg',
    locationTag: 'SIMPANG DAGO · WARMINDO BETUAH & HITS RADIO',
    headline: 'KULINER BANDUNG & STUDIO 103.9 FM',
    tip: 'Mampir ke Studio Hits Radio 103.9 FM untuk ganti musik siaran, fotokopi & beli kopi di ujung Lorong, atau nongkrong di Warmindo Betuah.',
    motionClass: 'gta-slide-ken-burns-a',
  },
] as const;

export const INTRO_LOADING_DURATION_MS = 5000;

export function getFixedLoadingStage(
  elapsedMs: number,
  durationMs: number = INTRO_LOADING_DURATION_MS
): SceneLoadProgress {
  const safeDuration = Math.max(1, durationMs);
  if (elapsedMs >= safeDuration) {
    return {
      ready: true,
      percent: 100,
      stage: 'Siap Masuk Simulasi',
      detail: 'Selamat datang di Lab UNIKOM Bandung',
    };
  }
  const ratio = Math.max(0, Math.min(1, elapsedMs / safeDuration));
  const percent = Math.max(5, Math.min(99, Math.floor(ratio * 100)));
  if (percent < 25) {
    return {
      ready: false,
      percent,
      stage: 'Memuat Dunia Bandung & UNIKOM',
      detail: 'Menyiapkan peta Jl. Dipati Ukur & Kampus Dago',
    };
  }
  if (percent < 55) {
    return {
      ready: false,
      percent,
      stage: 'Menyiapkan Aset 3D & Lalu Lintas',
      detail: 'Memuat kendaraan, NPC, dan gedung UNIKOM',
    };
  }
  if (percent < 83) {
    return {
      ready: false,
      percent,
      stage: 'Mengkalibrasi Lab Komputer & BIOS',
      detail: 'Sinkronisasi workstation PC-01 s/d PC-16',
    };
  }
  return {
    ready: false,
    percent,
    stage: 'Memasuki Kampus Dago UNIKOM',
    detail: 'Menyiapkan audio kota & pencahayaan 3D',
  };
}

export function startFixedIntroLoadingTimer(
  onProgress: (progress: SceneLoadProgress) => void,
  durationMs: number = INTRO_LOADING_DURATION_MS
): () => void {
  const startedAt = Date.now();
  onProgress(getFixedLoadingStage(0, durationMs));

  const intervalId = window.setInterval(() => {
    const elapsed = Date.now() - startedAt;
    const next = getFixedLoadingStage(elapsed, durationMs);
    onProgress(next);
    if (next.ready) {
      window.clearInterval(intervalId);
    }
  }, 50);

  return () => {
    window.clearInterval(intervalId);
  };
}

export interface GtaLoadingScreenProps {
  progress: SceneLoadProgress;
}

/**
 * Full-bleed GTA V-style cinematic loading screen featuring slow Ken Burns key art slides,
 * crisp Bandung/UNIKOM location & gameplay tips in the bottom-left, and the iconic rotating
 * circular loading ring + stage telemetry in the bottom-right.
 */
export function GtaLoadingScreen({ progress }: GtaLoadingScreenProps) {
  const [slideIndex, setSlideIndex] = useState(() => Math.floor(Math.random() * GTA_LOADING_SLIDES.length));
  const [fadingOut, setFadingOut] = useState(false);
  const [mounted, setMounted] = useState(!progress.ready);

  useEffect(() => {
    if (!progress.ready) {
      setMounted(true);
      setFadingOut(false);
      return;
    }
    if (!mounted) return;
    setFadingOut(true);
    const id = window.setTimeout(() => {
      setMounted(false);
      setFadingOut(false);
    }, 420);
    return () => window.clearTimeout(id);
  }, [progress.ready, mounted]);

  useEffect(() => {
    if (!mounted) return;
    const id = window.setInterval(() => {
      setSlideIndex((prev) => (prev + 1) % GTA_LOADING_SLIDES.length);
    }, 2400);
    return () => window.clearInterval(id);
  }, [mounted]);

  if (!mounted) return null;

  const activeSlide = GTA_LOADING_SLIDES[slideIndex];
  const clampedPercent = Math.max(5, Math.min(100, Math.round(progress.percent)));

  return (
    <div
      className={`fixed inset-0 z-50 bg-[#05080f] overflow-hidden select-none app-ui transition-opacity duration-400 ${
        fadingOut ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
      data-testid="scene-loading-overlay"
      role="status"
      aria-live="polite"
    >
      {/* Full-bleed crossfading GTA V key-art slides with slow Ken Burns pan & zoom */}
      {GTA_LOADING_SLIDES.map((slide, idx) => {
        const isActive = idx === slideIndex;
        return (
          <div
            key={slide.image}
            className={`absolute inset-0 transition-opacity duration-1000 ease-out ${
              isActive ? 'opacity-100' : 'opacity-0'
            }`}
            aria-hidden={!isActive}
          >
            <img
              src={slide.image}
              alt={slide.headline}
              className={`w-full h-full object-cover object-center ${
                isActive ? slide.motionClass : ''
              }`}
              draggable={false}
            />
          </div>
        );
      })}

      {/* Classic GTA V cinematic edge vignette & bottom gradient for razor-sharp typography */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'linear-gradient(180deg, rgba(4,7,14,0.58) 0%, rgba(4,7,14,0.08) 32%, rgba(4,7,14,0.18) 58%, rgba(4,7,14,0.92) 100%)',
        }}
      />
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'radial-gradient(ellipse at center, transparent 48%, rgba(3,6,12,0.68) 100%)',
        }}
      />

      {/* Top-left subtle GTA-inspired title crest */}
      <div
        className="absolute top-5 left-5 sm:top-8 sm:left-10 flex items-center gap-3"
        style={{ paddingTop: 'env(safe-area-inset-top)' }}
      >
        <div className="w-1 h-9 bg-[#FACC15] shadow-[0_0_12px_rgba(250,204,21,0.55)]" />
        <div className="leading-none">
          <div className="app-display text-[19px] sm:text-[23px] font-black tracking-[0.08em] uppercase text-white drop-shadow-[0_2px_8px_rgba(0,0,0,0.85)]">
            LAB UNIKOM <span className="text-[#FACC15]">BANDUNG</span>
          </div>
          <div className="app-mono text-[10px] sm:text-[11px] font-semibold tracking-[0.22em] uppercase text-white/75 mt-1">
            DAGO · DIPATI UKUR · OPEN-WORLD SIMULATOR
          </div>
        </div>
      </div>

      {/* Top-right slide indicator dots */}
      <div
        className="absolute top-6 right-5 sm:top-9 sm:right-10 flex items-center gap-2"
        aria-hidden="true"
      >
        {GTA_LOADING_SLIDES.map((s, idx) => (
          <span
            key={s.image}
            className={`h-1 rounded-full transition-all duration-300 ${
              idx === slideIndex ? 'w-7 bg-[#FACC15]' : 'w-2 bg-white/35'
            }`}
          />
        ))}
      </div>

      {/* Bottom HUD Bar: GTA V Corner Tip (Left) + Iconic Loading Spinner & Progress (Right) */}
      <div
        className="absolute inset-x-0 bottom-0 px-5 sm:px-10 pb-6 sm:pb-9 flex flex-col sm:flex-row sm:items-end justify-between gap-5"
        style={{ paddingBottom: 'max(1.5rem, env(safe-area-inset-bottom))' }}
      >
        {/* Bottom-Left Location & Gameplay Tip */}
        <div className="max-w-[560px] space-y-1.5 border-l-[3px] border-[#FACC15] pl-3.5 sm:pl-4">
          <div className="app-mono text-[10.5px] sm:text-[11px] font-bold tracking-[0.16em] uppercase text-[#FACC15] drop-shadow-[0_1px_4px_rgba(0,0,0,0.9)]">
            {activeSlide.locationTag}
          </div>
          <div className="app-display text-[17px] sm:text-[21px] font-extrabold tracking-[0.03em] uppercase text-white leading-tight drop-shadow-[0_2px_10px_rgba(0,0,0,0.9)]">
            {activeSlide.headline}
          </div>
          <p className="text-[12.5px] sm:text-[13.5px] text-white/88 leading-relaxed drop-shadow-[0_1px_6px_rgba(0,0,0,0.95)] text-pretty">
            {activeSlide.tip}
          </p>
        </div>

        {/* Bottom-Right Iconic GTA V Circular Spinner + Stage Status */}
        <div className="flex items-center gap-3.5 self-end shrink-0">
          <div className="text-right leading-tight">
            <div className="app-display text-[14px] sm:text-[16px] font-bold tracking-[0.06em] uppercase text-white drop-shadow-[0_2px_6px_rgba(0,0,0,0.9)]">
              {progress.stage}
            </div>
            <div className="app-mono text-[11px] sm:text-[11.5px] text-white/75 mt-0.5 tabular-nums">
              {progress.detail} · <span className="text-[#FACC15] font-bold">{clampedPercent}%</span>
            </div>
          </div>

          {/* Iconic GTA V segmented circular loading ring */}
          <div className="relative size-10 sm:size-11 shrink-0" aria-hidden="true">
            <svg
              className="size-full animate-spin"
              style={{ animationDuration: '1.15s' }}
              viewBox="0 0 44 44"
              fill="none"
            >
              <circle
                cx="22"
                cy="22"
                r="17"
                stroke="rgba(255,255,255,0.22)"
                strokeWidth="3.5"
              />
              <circle
                cx="22"
                cy="22"
                r="17"
                stroke="#FACC15"
                strokeWidth="3.5"
                strokeLinecap="round"
                strokeDasharray="68 42"
              />
            </svg>
            <span className="absolute inset-0 flex items-center justify-center app-mono text-[9.5px] font-bold text-white tabular-nums">
              {clampedPercent}
            </span>
          </div>
        </div>
      </div>

      {/* Razor-thin full-width GTA V bottom-edge progress bar */}
      <div
        className="absolute inset-x-0 bottom-0 h-[3px] bg-white/15"
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={clampedPercent}
        aria-label="Progres pemuatan aset 3D dan kompilasi shader"
      >
        <div
          className="h-full bg-gradient-to-r from-[#0B66E4] via-[#38BDF8] to-[#FACC15] transition-[width] duration-300 ease-out shadow-[0_0_10px_rgba(250,204,21,0.75)]"
          style={{ width: `${clampedPercent}%` }}
        />
      </div>
    </div>
  );
}
