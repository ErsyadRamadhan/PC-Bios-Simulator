import { beforeEach, describe, expect, it } from 'vitest';
import { getSupabaseClient, isSupabaseConfigured } from './supabaseClient';
import { GLOBAL_CHANNEL_NAME, multiplayerService } from './multiplayerService';
import { useMultiplayerStore } from './useMultiplayerStore';
import type { GlobalWorldSnapshotRpcResult, PlayerStateBroadcastPayload } from './types';

function makeRemoteState(
  playerId: string,
  username: string,
  sentAt = Date.now()
): PlayerStateBroadcastPayload {
  return {
    eventId: `state-${playerId}-${sentAt}`,
    player_id: playerId,
    username,
    avatar_color: '#38bdf8',
    position: { x: 1.4, y: 1.66, z: 2.8 },
    rotation: { yaw: 0.4, pitch: -0.1 },
    animation_state: 'walk',
    seated_pc_id: null,
    sent_at: sentAt,
  };
}

describe('Global Multiplayer Client & Store', () => {
  beforeEach(() => {
    useMultiplayerStore.getState().resetSessionState();
  });

  it('uses a single global channel name and isolates WebSockets inside jsdom tests', () => {
    expect(GLOBAL_CHANNEL_NAME).toBe('global-lab-world');
    expect(isSupabaseConfigured()).toBe(false);
    expect(getSupabaseClient()).toBeNull();
  });

  it('requires a non-empty username before connecting and sanitizes length', async () => {
    const emptyRes = await multiplayerService.connect('   ');
    expect(emptyRes.ok).toBe(false);
    expect(emptyRes.error).toBe('INVALID_USERNAME');

    const offlineRes = await multiplayerService.connect('   TechnicianLongUsernameOverLimit   ');
    expect(offlineRes.ok).toBe(false);
    expect(offlineRes.error).toBe('SUPABASE_NOT_CONFIGURED');
    expect(useMultiplayerStore.getState().username.length).toBeLessThanOrEqual(24);
    expect(useMultiplayerStore.getState().hasEnteredName).toBe(true);
  });

  it('keeps distinct remote players even when usernames are identical and prunes stale states', () => {
    const store = useMultiplayerStore.getState();
    const selfId = store.playerId;

    store.upsertRemoteState(makeRemoteState(selfId, 'Alpha'));
    expect(Object.keys(useMultiplayerStore.getState().remoteStates)).toHaveLength(0);

    const p1 = '11111111-1111-4111-8111-111111111111';
    const p2 = '22222222-2222-4222-8222-222222222222';
    const stale = '33333333-3333-4333-8333-333333333333';

    store.upsertRemoteState(makeRemoteState(p1, 'SameName', Date.now()));
    store.upsertRemoteState(makeRemoteState(p2, 'SameName', Date.now()));
    store.upsertRemoteState(makeRemoteState(stale, 'StaleTech', Date.now() - 25000));

    expect(Object.keys(useMultiplayerStore.getState().remoteStates)).toHaveLength(3);
    useMultiplayerStore.getState().pruneRemoteStates(15000);

    const remaining = useMultiplayerStore.getState().remoteStates;
    expect(remaining[p1]?.username).toBe('SameName');
    expect(remaining[p2]?.username).toBe('SameName');
    expect(remaining[stale]).toBeUndefined();
  });

  it('applies authoritative world snapshots and cleans up departed players without duplicates', () => {
    const p1 = '44444444-4444-4444-8444-444444444444';
    const p2 = '55555555-5555-4555-8555-555555555555';

    useMultiplayerStore.getState().upsertRemoteState(makeRemoteState(p1, 'Peer1'));
    useMultiplayerStore.getState().upsertRemoteState(makeRemoteState(p2, 'Peer2'));

    const snapshot: GlobalWorldSnapshotRpcResult = {
      ok: true,
      session_token: 'tok-global-1',
      players: [
        {
          player_id: p1,
          username: 'Peer1',
          avatar_color: '#22c55e',
          pos_x: 0.5,
          pos_y: 1.66,
          pos_z: 3.2,
          rot_yaw: 0.1,
          rot_pitch: -0.05,
          animation_state: 'seated',
          seated_pc_id: 'PC-04',
          connection_status: 'online',
          joined_at: new Date().toISOString(),
          last_seen: new Date().toISOString(),
        },
      ],
      world: {
        world_key: 'main',
        projector: {
          poweredOn: true,
          youtubeUrl: '',
          videoId: null,
          muted: false,
          brightness: 0.95,
        },
        whiteboard: { hasDefaultNotes: true, strokes: [] },
        workstations: {},
        updated_at: new Date().toISOString(),
      },
    };

    useMultiplayerStore.getState().applyWorldSnapshot(snapshot);
    let state = useMultiplayerStore.getState();
    expect(state.sessionToken).toBe('tok-global-1');
    expect(state.players).toHaveLength(1);
    expect(state.remoteStates[p1]).toBeDefined();
    expect(state.remoteStates[p2]).toBeUndefined();

    state.removeRemotePlayer(p1);
    state = useMultiplayerStore.getState();
    expect(state.players).toHaveLength(0);
    expect(state.remoteStates[p1]).toBeUndefined();
  });
});
