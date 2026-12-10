import { act, render, screen } from '@testing-library/react';
import { createRef, type MutableRefObject } from 'react';
import {
  LOCATION_REVEAL_HOLD_MS,
  LOCATION_REVEAL_SETTLE_MS,
  LocationRevealCard,
  splitZoneLabel,
} from './LocationRevealCard';

function makeRef(): MutableRefObject<string | null> {
  const ref = createRef<string | null>() as MutableRefObject<string | null>;
  ref.current = null;
  return ref;
}

describe('LocationRevealCard', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it('splits zone labels into title and detail', () => {
    expect(splitZoneLabel('WARMINDO BETUAH · L1')).toEqual({ title: 'WARMINDO BETUAH', detail: 'L1' });
    expect(splitZoneLabel('JL. DIPATI UKUR')).toEqual({ title: 'JL. DIPATI UKUR', detail: null });
  });

  it('announces a zone after it settles, then hides it', () => {
    const ref = makeRef();
    render(<LocationRevealCard zoneLabel="TOMORO COFFEE" suppressed={false} lastRevealedRef={ref} />);
    expect(screen.queryByTestId('location-reveal')).toBeNull();

    act(() => vi.advanceTimersByTime(LOCATION_REVEAL_SETTLE_MS));
    expect(screen.getByTestId('location-reveal-title').textContent).toBe('TOMORO COFFEE');

    act(() => vi.advanceTimersByTime(LOCATION_REVEAL_HOLD_MS));
    expect(screen.queryByTestId('location-reveal')).toBeNull();
  });

  it('ignores boundary flicker and does not repeat the last announced zone', () => {
    const ref = makeRef();
    ref.current = 'JL. DIPATI UKUR';
    const { rerender } = render(
      <LocationRevealCard zoneLabel="JL. DIPATI UKUR" suppressed={false} lastRevealedRef={ref} />
    );
    act(() => vi.advanceTimersByTime(LOCATION_REVEAL_SETTLE_MS));
    expect(screen.queryByTestId('location-reveal')).toBeNull();

    rerender(<LocationRevealCard zoneLabel="RICHEESE FACTORY" suppressed={false} lastRevealedRef={ref} />);
    act(() => vi.advanceTimersByTime(LOCATION_REVEAL_SETTLE_MS / 2));
    rerender(<LocationRevealCard zoneLabel="JL. DIPATI UKUR" suppressed={false} lastRevealedRef={ref} />);
    act(() => vi.advanceTimersByTime(LOCATION_REVEAL_SETTLE_MS));
    expect(screen.queryByTestId('location-reveal')).toBeNull();
  });

  it('stays hidden while suppressed', () => {
    const ref = makeRef();
    render(<LocationRevealCard zoneLabel="TOMORO COFFEE" suppressed lastRevealedRef={ref} />);
    act(() => vi.advanceTimersByTime(LOCATION_REVEAL_SETTLE_MS * 2));
    expect(screen.queryByTestId('location-reveal')).toBeNull();
    expect(ref.current).toBeNull();
  });
});
