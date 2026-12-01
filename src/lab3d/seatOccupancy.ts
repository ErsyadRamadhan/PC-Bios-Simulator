import { LECTURER_SEAT_POSE } from './labLayout';
import { useMultiplayerStore } from '../multiplayer/useMultiplayerStore';
import type { WorkstationId } from '../store/workstationRegistry';

export interface SeatPoint3D {
  x: number;
  y: number;
  z: number;
}

export interface RemoteSeatOccupant {
  playerId: string;
  username: string;
}

export const LECTURER_CHAIR_OCCUPANCY_POS: SeatPoint3D = {
  x: 3.72,
  y: LECTURER_SEAT_POSE.pos.y,
  z: -6.8,
};

interface ResolvedRemotePlayer {
  playerId: string;
  username: string;
  x: number;
  y: number;
  z: number;
  animationState: string;
  seatedPcId: WorkstationId | null;
}

function collectOnlineRemotePlayers(): ResolvedRemotePlayer[] {
  const { playerId, players, remoteStates } = useMultiplayerStore.getState();
  const byId = new Map<string, ResolvedRemotePlayer>();

  for (const p of players) {
    if (!p || p.player_id === playerId || p.connection_status !== 'online') continue;
    const live = remoteStates[p.player_id];
    byId.set(p.player_id, {
      playerId: p.player_id,
      username: live?.username || p.username || 'Praktikan',
      x: live ? live.position.x : p.pos_x,
      y: live ? live.position.y : p.pos_y,
      z: live ? live.position.z : p.pos_z,
      animationState: live ? live.animation_state : p.animation_state,
      seatedPcId: live ? live.seated_pc_id : p.seated_pc_id,
    });
  }

  for (const [rid, live] of Object.entries(remoteStates)) {
    if (!live || rid === playerId || byId.has(rid)) continue;
    byId.set(rid, {
      playerId: rid,
      username: live.username || 'Praktikan',
      x: live.position.x,
      y: live.position.y,
      z: live.position.z,
      animationState: live.animation_state,
      seatedPcId: live.seated_pc_id,
    });
  }

  return Array.from(byId.values());
}

/**
 * Checks whether any other online player is currently seated on a chair near `target`.
 * Uses both real-time WebSocket `remoteStates` and presence `players` records.
 */
export function getRemoteSeatOccupantAt(
  target: SeatPoint3D,
  options: {
    radiusXZ?: number;
    maxDeltaY?: number;
    requireSeatedState?: boolean;
  } = {}
): RemoteSeatOccupant | null {
  const { radiusXZ = 0.45, maxDeltaY = 0.85, requireSeatedState = true } = options;
  const remotes = collectOnlineRemotePlayers();

  for (const r of remotes) {
    if (requireSeatedState && r.animationState !== 'seated') continue;
    const distXZ = Math.hypot(r.x - target.x, r.z - target.z);
    const deltaY = Math.abs(r.y - target.y);
    if (distXZ <= radiusXZ && deltaY <= maxDeltaY) {
      return { playerId: r.playerId, username: r.username };
    }
  }
  return null;
}

/** Returns the username of another player currently seated on this Betuah chair, or null. */
export function getRemoteBetuahSeatOccupant(pose: SeatPoint3D): RemoteSeatOccupant | null {
  return getRemoteSeatOccupantAt(pose, {
    radiusXZ: 0.45,
    maxDeltaY: 0.85,
    requireSeatedState: true,
  });
}

/** Returns the username of another player currently seated on the Lab Lecturer chair, or null. */
export function getRemoteLecturerSeatOccupant(): RemoteSeatOccupant | null {
  return getRemoteSeatOccupantAt(LECTURER_CHAIR_OCCUPANCY_POS, {
    radiusXZ: 0.72,
    maxDeltaY: 0.9,
    requireSeatedState: true,
  });
}

/** Returns the occupant of a Lab workstation PC chair (checking both presence & live remoteStates). */
export function getRemoteWorkstationSeatOccupant(pcId: WorkstationId): RemoteSeatOccupant | null {
  const remotes = collectOnlineRemotePlayers();
  for (const r of remotes) {
    if (r.seatedPcId === pcId) {
      return { playerId: r.playerId, username: r.username };
    }
  }
  return null;
}

/**
 * Deterministic tie-breaker if two players sit on the exact same chair in the same frame:
 * the player with lexicographically smaller playerId keeps the seat; the other yields.
 */
export function shouldYieldSeatToOccupant(occupant: RemoteSeatOccupant | null): boolean {
  if (!occupant) return false;
  const selfId = useMultiplayerStore.getState().playerId;
  if (!selfId) return true;
  return occupant.playerId < selfId;
}
