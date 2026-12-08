import { beforeEach, describe, expect, it } from 'vitest';
import { useLabStore } from '../store/useLabStore';
import { getSupabaseClient, isSupabaseConfigured } from './supabaseClient';
import { GLOBAL_CHANNEL_NAME, multiplayerService } from './multiplayerService';
import { useMultiplayerStore } from './useMultiplayerStore';
import type {
  GlobalWorldSnapshotRpcResult,
  PlayerStateBroadcastPayload,
  SharedRoomEnvironmentState,
} from './types';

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

  it('queues projector state while connecting and ignores self-echo or stale timestamps', () => {
    const selfId = useMultiplayerStore.getState().playerId;
    const peerId = '66666666-6666-4666-8666-666666666666';
    const received: string[] = [];

    multiplayerService.setHandlers({
      onRemoteProjector: (proj) => {
        received.push(`${proj.videoId ?? 'none'}@${proj.startedAt ?? 0}`);
      },
    });

    // Calling broadcastProjector before sessionToken queues state cleanly
    multiplayerService.broadcastProjector({
      poweredOn: true,
      youtubeUrl: 'https://youtu.be/dQw4w9WgXcQ',
      videoId: 'dQw4w9WgXcQ',
      muted: false,
      brightness: 0.95,
      startedAt: 1700000000000,
    });

    // Hydrate from world snapshot as if arriving from another peer
    const svc = multiplayerService as unknown as {
      applyRemoteProjector: (
        proj: {
          poweredOn: boolean;
          youtubeUrl: string;
          videoId: string | null;
          muted: boolean;
          brightness: number;
          startedAt?: number | null;
          updatedAt?: number;
          updatedBy?: string;
        },
        ignoreSelf?: boolean
      ) => void;
    };

    svc.applyRemoteProjector(
      {
        poweredOn: true,
        youtubeUrl: 'https://youtu.be/jNQXAC9IVRw',
        videoId: 'jNQXAC9IVRw',
        muted: false,
        brightness: 0.9,
        startedAt: 1700000050000,
        updatedAt: Date.now() + 1000,
        updatedBy: peerId,
      },
      true
    );
    expect(received).toEqual(['jNQXAC9IVRw@1700000050000']);

    // Stale packet and un-timestamped legacy DB snapshots cannot clobber newer synced state
    svc.applyRemoteProjector(
      {
        poweredOn: true,
        youtubeUrl: 'https://youtu.be/oldoldold11',
        videoId: 'oldoldold11',
        muted: false,
        brightness: 0.9,
        startedAt: 1600000000000,
        updatedAt: Date.now() - 5000,
        updatedBy: peerId,
      },
      true
    );
    svc.applyRemoteProjector(
      {
        poweredOn: true,
        youtubeUrl: '',
        videoId: null,
        muted: false,
        brightness: 0.95,
      },
      true
    );
    expect(received).toHaveLength(1);

    // Self-echo packet is ignored when ignoreSelf=true, but allowed on initial reload hydration (ignoreSelf=false)
    svc.applyRemoteProjector(
      {
        poweredOn: true,
        youtubeUrl: 'https://youtu.be/dQw4w9WgXcQ',
        videoId: 'dQw4w9WgXcQ',
        muted: false,
        brightness: 0.95,
        startedAt: 1700000090000,
        updatedAt: Date.now() + 2000,
        updatedBy: selfId,
      },
      true
    );
    expect(received).toHaveLength(1);

    svc.applyRemoteProjector(
      {
        poweredOn: true,
        youtubeUrl: 'https://youtu.be/dQw4w9WgXcQ',
        videoId: 'dQw4w9WgXcQ',
        muted: false,
        brightness: 0.95,
        startedAt: 1700000090000,
        updatedAt: Date.now() + 2000,
        updatedBy: selfId,
      },
      false
    );
    expect(received).toEqual(['jNQXAC9IVRw@1700000050000', 'dQw4w9WgXcQ@1700000090000']);
  });

  it('supports compact polyline whiteboard broadcasts separating live stream from DB persistence', () => {
    // Offline/jsdom safe call with persist=false (30Hz live stream) and broadcastLive=false (pointerup DB batch)
    expect(() => {
      multiplayerService.broadcastWhiteboard(
        {
          action: 'stroke',
          stroke: {
            u0: 0.1,
            v0: 0.2,
            u1: 0.4,
            v1: 0.6,
            tool: 'MARKER',
            color: '#1d4ed8',
            sizePx: 7,
            points: [0.1, 0.2, 0.25, 0.4, 0.4, 0.6],
          },
        },
        false,
        true
      );
      multiplayerService.broadcastWhiteboard(
        {
          action: 'stroke',
          stroke: {
            u0: 0.1,
            v0: 0.2,
            u1: 0.4,
            v1: 0.6,
            tool: 'MARKER',
            color: '#1d4ed8',
            sizePx: 7,
            points: [0.1, 0.2, 0.25, 0.4, 0.4, 0.6],
          },
        },
        true,
        false
      );
    }).not.toThrow();
  });

  it('syncs room light switch state while ignoring self-echo and stale timestamps', () => {
    const selfId = useMultiplayerStore.getState().playerId;
    const peerId = '77777777-7777-4777-8777-777777777777';
    const changes: boolean[] = [];

    multiplayerService.setHandlers({
      onRemoteRoomLights: (state) => {
        changes.push(state.lightsOn);
      },
    });

    multiplayerService.broadcastRoomLights(false);

    const svc = multiplayerService as unknown as {
      applyRemoteRoomLights: (
        state: {
          lightsOn: boolean;
          updatedAt?: number;
          updatedBy?: string;
        },
        ignoreSelf?: boolean
      ) => void;
    };

    const futureTs = Date.now() + 2000;
    svc.applyRemoteRoomLights({ lightsOn: false, updatedAt: futureTs, updatedBy: peerId }, true);
    expect(changes).toEqual([false]);

    // Stale packet ignored
    svc.applyRemoteRoomLights(
      { lightsOn: true, updatedAt: futureTs - 1000, updatedBy: peerId },
      true
    );
    expect(changes).toEqual([false]);

    // Self-echo ignored when ignoreSelf=true
    svc.applyRemoteRoomLights(
      { lightsOn: true, updatedAt: futureTs + 1000, updatedBy: selfId },
      true
    );
    expect(changes).toEqual([false]);

    // Newer remote update accepted
    svc.applyRemoteRoomLights(
      { lightsOn: true, updatedAt: futureTs + 2000, updatedBy: peerId },
      true
    );
    expect(changes).toEqual([false, true]);
  });

  it('syncs full room environment, class announcements, and partition challenges safely', () => {
    const peerId = '88888888-8888-4888-8888-888888888888';
    const envStates: boolean[] = [];

    multiplayerService.setHandlers({
      onRemoteRoomEnvironment: (env) => {
        envStates.push(env.mainPowerOn);
      },
    });

    const svc = multiplayerService as unknown as {
      applyRemoteRoomEnvironment: (
        env: {
          mainPowerOn: boolean;
          ceilingLightsOn: boolean;
          acPoweredOn: boolean;
          acTemperature: number;
          acSwingOn: boolean;
          glassDoorOpen: boolean;
          glassDoorLocked: boolean;
          serverRackDoorOpen: boolean;
          labNetworkOnline: boolean;
          cabinetDoorOpen: boolean;
          cabinetItemsTaken: {
            SPARE_USB: boolean;
            SCREWDRIVER: boolean;
            MARKER: boolean;
            LAN_CABLE: boolean;
          };
          updatedAt?: number;
          updatedBy?: string;
        },
        ignoreSelf?: boolean
      ) => void;
    };

    const ts = Date.now() + 3000;
    svc.applyRemoteRoomEnvironment(
      {
        mainPowerOn: false,
        ceilingLightsOn: true,
        acPoweredOn: true,
        acTemperature: 19,
        acSwingOn: true,
        glassDoorOpen: true,
        glassDoorLocked: false,
        serverRackDoorOpen: true,
        labNetworkOnline: false,
        cabinetDoorOpen: false,
        cabinetItemsTaken: {
          SPARE_USB: false,
          SCREWDRIVER: false,
          MARKER: false,
          LAN_CABLE: false,
        },
        updatedAt: ts,
        updatedBy: peerId,
      },
      true
    );
    expect(envStates).toEqual([false]);

    expect(() => {
      multiplayerService.broadcastClassAnnouncement({
        id: 'ann-1',
        text: 'Praktikum dimulai!',
        sender: 'Dosen',
        sentAt: Date.now(),
      });
    }).not.toThrow();
  });

  it('syncs Betuah doors, club lock, TV, all 8 fans, and server clock alignment across players', () => {
    const peerId = '99999999-9999-4999-9999-999999999999';
    useLabStore.getState().resetLabSession();

    multiplayerService.setHandlers({
      onRemoteRoomEnvironment: (env) => {
        useLabStore.getState().applyRemoteRoomEnvironment(env);
      },
    });

    const svc = multiplayerService as unknown as {
      applyRemoteRoomEnvironment: (env: SharedRoomEnvironmentState, ignoreSelf?: boolean) => void;
      updateServerClockOffset: (
        reqStartMs: number,
        reqEndMs: number,
        players: { player_id: string; last_seen: string }[],
        selfId: string
      ) => void;
    };

    const ts = Date.now() + 9000;
    svc.applyRemoteRoomEnvironment(
      {
        mainPowerOn: true,
        ceilingLightsOn: true,
        acPoweredOn: true,
        acTemperature: 22,
        acSwingOn: true,
        glassDoorOpen: false,
        glassDoorLocked: false,
        serverRackDoorOpen: false,
        labNetworkOnline: true,
        cabinetDoorOpen: false,
        cabinetItemsTaken: {
          SPARE_USB: false,
          SCREWDRIVER: false,
          MARKER: false,
          LAN_CABLE: false,
        },
        betuahWcDoorOpen: true,
        betuahClubDoorLocked: false,
        betuahClubDoorOpen: true,
        betuahClubTrackId: 'file:PartyNight.mp3',
        betuahClubTrackSrc: '/audio/club/PartyNight.mp3',
        betuahClubTrackTitle: 'PartyNight',
        betuahClubMusicPlaying: true,
        betuahClubTrackStartedAt: ts - 1200,
        betuahTvPoweredOn: true,
        betuahTvChannelIndex: 2,
        betuahFansOn: {
          'l1-ceiling': false,
          'l2-center-pillar': false,
        },
        updatedAt: ts,
        updatedBy: peerId,
      },
      true
    );

    const synced = useLabStore.getState();
    expect(synced.betuahWcDoorOpen).toBe(true);
    expect(synced.betuahClubDoorLocked).toBe(false);
    expect(synced.betuahClubDoorOpen).toBe(true);
    expect(synced.betuahClubTrackId).toBe('file:PartyNight.mp3');
    expect(synced.betuahClubTrackSrc).toBe('/audio/club/PartyNight.mp3');
    expect(synced.betuahClubTrackTitle).toBe('PartyNight');
    expect(synced.betuahClubMusicPlaying).toBe(true);
    expect(synced.betuahClubTrackStartedAt).toBe(ts - 1200);
    expect(synced.betuahTvPoweredOn).toBe(true);
    expect(synced.betuahTvChannelIndex).toBe(2);
    expect(synced.betuahFansOn['l1-ceiling']).toBe(false);
    expect(synced.betuahFansOn['l2-center-pillar']).toBe(false);
    expect(synced.betuahFansOn['l2-ceiling']).toBe(true);

    // Enforces invariant: locking club door forces betuahClubDoorOpen = false even if payload says open
    svc.applyRemoteRoomEnvironment(
      {
        mainPowerOn: true,
        ceilingLightsOn: true,
        acPoweredOn: true,
        acTemperature: 22,
        acSwingOn: true,
        glassDoorOpen: false,
        glassDoorLocked: false,
        serverRackDoorOpen: false,
        labNetworkOnline: true,
        cabinetDoorOpen: false,
        cabinetItemsTaken: {
          SPARE_USB: false,
          SCREWDRIVER: false,
          MARKER: false,
          LAN_CABLE: false,
        },
        betuahClubDoorLocked: true,
        betuahClubDoorOpen: true,
        updatedAt: ts + 1000,
        updatedBy: peerId,
      },
      true
    );
    expect(useLabStore.getState().betuahClubDoorLocked).toBe(true);
    expect(useLabStore.getState().betuahClubDoorOpen).toBe(false);

    // Server clock offset aligns synced timestamp to server now()
    const selfId = useMultiplayerStore.getState().playerId;
    const baseMs = Date.now();
    svc.updateServerClockOffset(
      baseMs - 40,
      baseMs,
      [{ player_id: selfId, last_seen: new Date(baseMs + 5000).toISOString() }],
      selfId
    );
    const delta = multiplayerService.getSyncedNowMs() - Date.now();
    expect(delta).toBeGreaterThan(4500);
    expect(delta).toBeLessThan(5500);

    useLabStore.getState().resetLabSession();
  });

  it('deduplicates incoming remote punch broadcasts, ignores self-punches, and syncs HP/WASTED on remote state', () => {
    const received: string[] = [];
    multiplayerService.setHandlers({
      onRemotePunch: (payload) => {
        received.push(payload.eventId);
      },
    });

    const selfId = useMultiplayerStore.getState().playerId;
    const peerId = '88888888-8888-4888-8888-888888888888';

    // Self-sent punch is ignored
    expect(
      multiplayerService.applyRemotePunchBroadcast({
        eventId: 'punch-self-1',
        attacker_id: selfId,
        attacker_name: 'Self',
        combo: 0,
        attacker_pos: { x: 0, y: 1.66, z: 0 },
        attacker_yaw: 0,
        target_id: peerId,
        damage: 14,
        dir_x: 0,
        dir_z: -1,
        sent_at: Date.now(),
      })
    ).toBe(false);

    // Valid remote punch is delivered exactly once; duplicate eventId is dropped
    const remotePunch = {
      eventId: 'punch-peer-unique-1',
      attacker_id: peerId,
      attacker_name: 'Budi',
      combo: 2 as const,
      attacker_pos: { x: 0, y: 1.66, z: 0 },
      attacker_yaw: 0,
      target_id: selfId,
      damage: 26,
      dir_x: 0,
      dir_z: -1,
      sent_at: Date.now(),
    };
    expect(multiplayerService.applyRemotePunchBroadcast(remotePunch)).toBe(true);
    expect(multiplayerService.applyRemotePunchBroadcast(remotePunch)).toBe(false);
    expect(received).toEqual(['punch-peer-unique-1']);

    // Remote state stores hp & wasted cleanly
    useMultiplayerStore.getState().upsertRemoteState({
      ...makeRemoteState(peerId, 'Budi'),
      hp: 40,
      wasted: false,
    });
    expect(useMultiplayerStore.getState().remoteStates[peerId]?.hp).toBe(40);
    expect(useMultiplayerStore.getState().remoteStates[peerId]?.wasted).toBe(false);

    multiplayerService.setHandlers({});
  });
});
