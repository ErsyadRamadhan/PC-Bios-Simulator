import { beforeEach, describe, expect, it } from 'vitest';
import {
  MAX_SYNCED_WORLD_BIKES,
  mergeWorldBikeRecord,
  releaseBikesForDepartedPeer,
  sanitizeWorldBikeRecord,
  shouldAcceptWorldBikeUpdate,
} from './bikeSync';
import { multiplayerService } from './multiplayerService';
import { useMultiplayerStore } from './useMultiplayerStore';
import type {
  BikeHornBroadcastPayload,
  PlayerBikeHitBroadcastPayload,
  SharedWorldBikeRecord,
  WorldBikeEventPayload,
} from './types';

function makeBike(overrides: Partial<SharedWorldBikeRecord> = {}): SharedWorldBikeRecord {
  return {
    id: 'courtyard-1',
    sourceParkedId: 'courtyard-1',
    variant: 'MATIC',
    bodyHex: 0x1e3a8a,
    status: 'PARKED',
    riderId: null,
    x: 4.5,
    y: 0,
    z: 18.2,
    yaw: 1.2,
    leanZ: 0.085,
    updatedAt: 1000,
    updatedBy: 'peer-a',
    ...overrides,
  };
}

describe('Shared World Motorcycle Sync', () => {
  beforeEach(() => {
    useMultiplayerStore.getState().resetSessionState();
    multiplayerService.clearSyncedWorldBikes();
    multiplayerService.setHandlers({});
  });

  it('sanitizes incoming world bike records and clamps leanZ and skid velocities', () => {
    expect(sanitizeWorldBikeRecord(null)).toBeNull();
    expect(sanitizeWorldBikeRecord({ id: '', variant: 'MATIC', status: 'PARKED' })).toBeNull();
    expect(
      sanitizeWorldBikeRecord({
        ...makeBike(),
        variant: 'INVALID_BIKE' as never,
      })
    ).toBeNull();

    const clean = sanitizeWorldBikeRecord({
      ...makeBike(),
      status: 'FALLEN',
      leanZ: 9.9,
      slideVelX: -99,
      slideVelZ: 42,
      riderId: 'should-clear-when-not-ridden',
    });
    expect(clean).not.toBeNull();
    expect(clean?.leanZ).toBe(1.5);
    expect(clean?.slideVelX).toBe(-12);
    expect(clean?.slideVelZ).toBe(12);
    expect(clean?.riderId).toBeNull();
  });

  it('resolves simultaneous mounts deterministically by updatedAt then updatedBy tie-breaker', () => {
    const older = makeBike({ status: 'RIDDEN', riderId: 'peer-b', updatedAt: 1000, updatedBy: 'peer-b' });
    const newer = makeBike({ status: 'RIDDEN', riderId: 'peer-a', updatedAt: 1050, updatedBy: 'peer-a' });
    expect(shouldAcceptWorldBikeUpdate(older, newer)).toBe(true);
    expect(shouldAcceptWorldBikeUpdate(newer, older)).toBe(false);

    // Exact timestamp tie: lexicographically smaller updatedBy ('peer-a' < 'peer-b') wins everywhere
    const tieA = makeBike({ status: 'RIDDEN', riderId: 'peer-a', updatedAt: 2000, updatedBy: 'peer-a' });
    const tieB = makeBike({ status: 'RIDDEN', riderId: 'peer-b', updatedAt: 2000, updatedBy: 'peer-b' });
    expect(shouldAcceptWorldBikeUpdate(tieB, tieA)).toBe(true);
    expect(shouldAcceptWorldBikeUpdate(tieA, tieB)).toBe(false);
  });

  it('evicts oldest non-RIDDEN bikes first when exceeding MAX_SYNCED_WORLD_BIKES', () => {
    const map = new Map<string, SharedWorldBikeRecord>();
    // Insert 1 actively RIDDEN bike with the very oldest timestamp
    mergeWorldBikeRecord(
      map,
      makeBike({
        id: 'courtyard-ridden',
        status: 'RIDDEN',
        riderId: 'peer-active',
        updatedAt: 1,
        updatedBy: 'peer-active',
      })
    );
    // Fill up to cap with PARKED bikes
    for (let i = 1; i < MAX_SYNCED_WORLD_BIKES; i += 1) {
      mergeWorldBikeRecord(
        map,
        makeBike({
          id: `courtyard-p-${i}`,
          sourceParkedId: `courtyard-p-${i}`,
          status: 'PARKED',
          updatedAt: 100 + i,
          updatedBy: 'peer-a',
        })
      );
    }
    expect(map.size).toBe(MAX_SYNCED_WORLD_BIKES);

    // Adding one more evicts the oldest PARKED bike ('courtyard-p-1'), NOT the RIDDEN bike
    const res = mergeWorldBikeRecord(
      map,
      makeBike({
        id: 'courtyard-new',
        sourceParkedId: 'courtyard-new',
        status: 'PARKED',
        updatedAt: 9999,
        updatedBy: 'peer-a',
      })
    );
    expect(res.accepted).toBe(true);
    expect(res.evicted.map((b) => b.id)).toEqual(['courtyard-p-1']);
    expect(map.has('courtyard-ridden')).toBe(true);
    expect(map.has('courtyard-new')).toBe(true);
    expect(map.size).toBe(MAX_SYNCED_WORLD_BIKES);
  });

  it('parks or restores bikes owned by a departed peer cleanly', () => {
    const map = new Map<string, SharedWorldBikeRecord>();
    mergeWorldBikeRecord(
      map,
      makeBike({
        id: 'courtyard-7',
        sourceParkedId: 'courtyard-7',
        status: 'RIDDEN',
        riderId: 'peer-leave',
        updatedAt: 500,
        updatedBy: 'peer-leave',
      })
    );

    const parkedRes = releaseBikesForDepartedPeer(
      map,
      'peer-leave',
      { x: 12.3, y: 0.1, z: -22.5, yaw: 0.7 },
      1200
    );
    expect(parkedRes.parked).toHaveLength(1);
    expect(parkedRes.restored).toHaveLength(0);
    expect(map.get('courtyard-7')?.status).toBe('PARKED');
    expect(map.get('courtyard-7')?.riderId).toBeNull();
    expect(map.get('courtyard-7')?.x).toBe(12.3);

    // When no pose is available, restores original static parking slot and removes from map
    mergeWorldBikeRecord(
      map,
      makeBike({
        id: 'betuah-2',
        sourceParkedId: 'betuah-2',
        status: 'RIDDEN',
        riderId: 'peer-ghost',
        updatedAt: 500,
        updatedBy: 'peer-ghost',
      })
    );
    const restoreRes = releaseBikesForDepartedPeer(map, 'peer-ghost', null, 1300);
    expect(restoreRes.parked).toHaveLength(0);
    expect(restoreRes.restored.map((b) => b.id)).toEqual(['betuah-2']);
    expect(map.has('betuah-2')).toBe(false);
  });

  it('deduplicates and ignores self echoes for world bike events, snapshots, horns, and hits', () => {
    const selfId = useMultiplayerStore.getState().playerId;
    const peerId = 'peer-remote-99';

    const events: WorldBikeEventPayload[] = [];
    const snapshots: SharedWorldBikeRecord[][] = [];
    const horns: BikeHornBroadcastPayload[] = [];
    const hits: PlayerBikeHitBroadcastPayload[] = [];

    multiplayerService.setHandlers({
      onRemoteWorldBikeEvent: (e) => events.push(e),
      onRemoteWorldBikeSnapshot: (s) => snapshots.push(s),
      onRemoteBikeHorn: (h) => horns.push(h),
      onRemoteBikeHit: (hit) => hits.push(hit),
    });

    const remoteMountEnv = {
      eventId: 'evt-bike-mount-1',
      sender_id: peerId,
      sent_at: Date.now(),
      payload: {
        action: 'MOUNT' as const,
        bike: makeBike({
          id: 'courtyard-3',
          sourceParkedId: 'courtyard-3',
          status: 'RIDDEN',
          riderId: peerId,
          updatedAt: 5000,
          updatedBy: peerId,
        }),
      },
    };

    // Self echo ignored
    expect(
      multiplayerService.applyRemoteWorldBikeEvent({
        ...remoteMountEnv,
        eventId: 'evt-bike-self',
        sender_id: selfId,
      })
    ).toBe(false);

    // First remote event accepted, duplicate eventId ignored
    expect(multiplayerService.applyRemoteWorldBikeEvent(remoteMountEnv)).toBe(true);
    expect(multiplayerService.applyRemoteWorldBikeEvent(remoteMountEnv)).toBe(false);
    expect(events).toHaveLength(1);
    expect(multiplayerService.getSyncedWorldBikes().map((b) => b.id)).toEqual(['courtyard-3']);

    // Snapshot merges new bike while skipping older duplicate of courtyard-3
    const acceptedSnap = multiplayerService.applyRemoteWorldBikeSnapshot({
      eventId: 'evt-bike-snap-1',
      sender_id: peerId,
      sent_at: Date.now(),
      payload: [
        makeBike({ id: 'courtyard-3', updatedAt: 1000, updatedBy: peerId }),
        makeBike({ id: 'betuah-5', sourceParkedId: 'betuah-5', status: 'FALLEN', leanZ: 1.24, updatedAt: 6000, updatedBy: peerId }),
      ],
    });
    expect(acceptedSnap.map((b) => b.id)).toEqual(['betuah-5']);
    expect(snapshots).toHaveLength(1);

    // Horn dedup & self ignore
    const hornPayload: BikeHornBroadcastPayload = {
      eventId: 'evt-horn-1',
      player_id: peerId,
      x: 5,
      y: 1.66,
      z: 10,
      sent_at: Date.now(),
    };
    expect(multiplayerService.applyRemoteBikeHorn({ ...hornPayload, eventId: 'evt-horn-self', player_id: selfId })).toBe(false);
    expect(multiplayerService.applyRemoteBikeHorn(hornPayload)).toBe(true);
    expect(multiplayerService.applyRemoteBikeHorn(hornPayload)).toBe(false);
    expect(horns).toHaveLength(1);

    // Bike hit dedup & self ignore
    const hitPayload: PlayerBikeHitBroadcastPayload = {
      eventId: 'evt-hit-1',
      rider_id: peerId,
      rider_name: 'Racer',
      target_id: selfId,
      speed: 11.2,
      damage: 36,
      dir_x: 0,
      dir_z: -1,
      impact_pos: { x: 5, y: 0.9, z: 10 },
      rider_bike_id: 'courtyard-3',
      sent_at: Date.now(),
    };
    expect(multiplayerService.applyRemoteBikeHit({ ...hitPayload, eventId: 'evt-hit-self', rider_id: selfId })).toBe(false);
    expect(multiplayerService.applyRemoteBikeHit(hitPayload)).toBe(true);
    expect(multiplayerService.applyRemoteBikeHit(hitPayload)).toBe(false);
    expect(hits).toHaveLength(1);
  });
});
