import { act, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  GtaLoadingScreen,
  INTRO_LOADING_DURATION_MS,
  getFixedLoadingStage,
  startFixedIntroLoadingTimer,
} from './GtaLoadingScreen';
import { useLabStore } from '../../store/useLabStore';

function LoadingScreenHarness() {
  const progress = useLabStore((s) => s.sceneLoadProgress);
  return <GtaLoadingScreen progress={progress} />;
}

describe('GtaLoadingScreen fixed 5-second intro loading', () => {
  afterEach(() => {
    vi.useRealTimers();
    useLabStore.getState().resetLabSession();
  });

  it('uses an exact 5000ms duration and progresses cleanly through stages', () => {
    expect(INTRO_LOADING_DURATION_MS).toBe(5000);

    const s0 = getFixedLoadingStage(0);
    expect(s0.ready).toBe(false);
    expect(s0.percent).toBe(5);

    const s1500 = getFixedLoadingStage(1500);
    expect(s1500.ready).toBe(false);
    expect(s1500.percent).toBe(30);

    const s3000 = getFixedLoadingStage(3000);
    expect(s3000.ready).toBe(false);
    expect(s3000.percent).toBe(60);

    const s4500 = getFixedLoadingStage(4500);
    expect(s4500.ready).toBe(false);
    expect(s4500.percent).toBe(90);

    const s5000 = getFixedLoadingStage(5000);
    expect(s5000.ready).toBe(true);
    expect(s5000.percent).toBe(100);
  });

  it('keeps the GTA loading overlay visible for the full 5 seconds and unmounts after fade-out', () => {
    vi.useFakeTimers();

    let stopTimer: () => void = () => {};
    act(() => {
      stopTimer = startFixedIntroLoadingTimer((progress) => {
        useLabStore.getState().setSceneLoadProgress(progress);
      });
    });

    render(<LoadingScreenHarness />);
    expect(screen.getByTestId('scene-loading-overlay')).toBeInTheDocument();
    expect(useLabStore.getState().sceneLoadProgress.ready).toBe(false);

    // Midpoint (2.5s): still loading
    act(() => {
      vi.advanceTimersByTime(2500);
    });
    expect(screen.getByTestId('scene-loading-overlay')).toBeInTheDocument();
    expect(useLabStore.getState().sceneLoadProgress.ready).toBe(false);
    expect(useLabStore.getState().sceneLoadProgress.percent).toBe(50);

    // Just before 5s (4.9s): still loading
    act(() => {
      vi.advanceTimersByTime(2400);
    });
    expect(screen.getByTestId('scene-loading-overlay')).toBeInTheDocument();
    expect(useLabStore.getState().sceneLoadProgress.ready).toBe(false);

    // Exactly at 5s (5.0s): marked ready at 100%
    act(() => {
      vi.advanceTimersByTime(100);
    });
    expect(useLabStore.getState().sceneLoadProgress.ready).toBe(true);
    expect(useLabStore.getState().sceneLoadProgress.percent).toBe(100);

    // After 420ms fade-out: overlay unmounts cleanly
    act(() => {
      vi.advanceTimersByTime(450);
    });
    expect(screen.queryByTestId('scene-loading-overlay')).not.toBeInTheDocument();

    stopTimer();
  });
});
