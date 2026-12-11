import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  PLAYER_MAX_HEALTH,
  WASTED_RESPAWN_DELAY_MS,
  useLabStore,
} from '../../store';
import { PlayerHealthOverlay } from './PlayerHealthOverlay';
import { WORLD_SPAWN_IN_LAB_ROOM } from '../../lab3d/worldSpawn';

describe('PlayerHealthOverlay & Player Health Store', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    useLabStore.getState().resetLabSession();
    useLabStore.getState().startRoaming();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('reduces HP on vehicle hit, flashes damage vignette, heals via food, and enters WASTED at 0 HP', () => {
    render(<PlayerHealthOverlay />);

    expect(useLabStore.getState().playerHealth).toBe(PLAYER_MAX_HEALTH);
    expect(screen.queryByTestId('wasted-overlay')).not.toBeInTheDocument();

    act(() => {
      useLabStore.getState().applyPlayerDamage(35, 'Tertabrak Mobil di Jl. Dipati Ukur');
    });

    expect(useLabStore.getState().playerHealth).toBe(65);
    expect(useLabStore.getState().playerWasted).toBe(false);
    expect(screen.getByTestId('player-damage-flash')).toBeInTheDocument();
    expect(screen.getByTestId('player-damage-flash')).toHaveTextContent('-35 HP');

    // Eating a Betuah food bite restores +10 HP (clamped at 100)
    act(() => {
      useLabStore.getState().orderBetuahFood('INDOMIE_GORENG');
      useLabStore.getState().consumeBetuahFoodBite();
    });
    expect(useLabStore.getState().playerHealth).toBe(75);

    // Lethal hit drops HP to 0 and shows GTA-style WASTED overlay
    act(() => {
      useLabStore.getState().applyPlayerDamage(80, 'Tertabrak Mobil di Jl. Dipati Ukur');
    });

    expect(useLabStore.getState().playerHealth).toBe(0);
    expect(useLabStore.getState().playerWasted).toBe(true);
    const wastedOverlay = screen.getByTestId('wasted-overlay');
    expect(wastedOverlay).toHaveTextContent('WASTED');
    expect(wastedOverlay).toHaveTextContent('Tertabrak Mobil di Jl. Dipati Ukur');
    const wastedImg = screen.getByTestId('wasted-banner-img');
    expect(wastedImg).toHaveAttribute('src', '/images/wasted-banner.png');
  });

  it('automatically respawns player at initial Lab spawn with full HP after WASTED delay', () => {
    useLabStore.setState({
      activeLocation: 'BETUAH',
      playerInLabRoom: false,
    });
    render(<PlayerHealthOverlay />);

    const prevRespawnSeq = useLabStore.getState().playerRespawnSeq;

    act(() => {
      useLabStore.getState().applyPlayerDamage(100, 'Tertabrak Motor di Jl. Dipati Ukur');
    });
    expect(screen.getByTestId('wasted-overlay')).toBeInTheDocument();

    act(() => {
      vi.advanceTimersByTime(WASTED_RESPAWN_DELAY_MS + 50);
    });

    const state = useLabStore.getState();
    expect(state.playerWasted).toBe(false);
    expect(state.playerHealth).toBe(PLAYER_MAX_HEALTH);
    expect(state.activeLocation).toBe('LAB');
    // Respawn is the kost room now, not the Lab classroom
    expect(state.playerInLabRoom).toBe(WORLD_SPAWN_IN_LAB_ROOM);
    expect(WORLD_SPAWN_IN_LAB_ROOM).toBe(false);
    expect(state.playerRespawnSeq).toBe(prevRespawnSeq + 1);
    expect(screen.queryByTestId('wasted-overlay')).not.toBeInTheDocument();
  });

  it('allows early manual respawn via button after short lock-out', () => {
    render(<PlayerHealthOverlay />);

    act(() => {
      useLabStore.getState().applyPlayerDamage(100, 'Tabrakan Motor di Jl. Dipati Ukur');
    });

    // Button is locked briefly so accidental key presses don't skip WASTED immediately
    expect(screen.queryByTestId('wasted-respawn-btn')).not.toBeInTheDocument();

    act(() => {
      vi.advanceTimersByTime(950);
    });

    const respawnBtn = screen.getByTestId('wasted-respawn-btn');
    fireEvent.click(respawnBtn);

    expect(useLabStore.getState().playerWasted).toBe(false);
    expect(useLabStore.getState().playerHealth).toBe(PLAYER_MAX_HEALTH);
    expect(useLabStore.getState().playerInLabRoom).toBe(WORLD_SPAWN_IN_LAB_ROOM);
  });

  it('shows crosshair hitmarker & combat badge when landing a melee punch and displays attacker name on WASTED', () => {
    render(<PlayerHealthOverlay />);

    act(() => {
      useLabStore.getState().recordMeleeHitFeedback('Raka', 26, 2);
    });

    expect(screen.getByTestId('melee-hitmarker')).toBeInTheDocument();
    expect(screen.getByTestId('melee-hit-badge')).toHaveTextContent('HOOK! -26 HP → Raka');

    act(() => {
      useLabStore.getState().applyPlayerDamage(100, 'Dipukul Raka');
    });

    const wasted = screen.getByTestId('wasted-overlay');
    expect(wasted).toHaveTextContent('WASTED');
    expect(wasted).toHaveTextContent('Dipukul Raka');
  });
});
