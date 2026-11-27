import { create } from 'zustand';
import { isSupabaseConfigured } from './supabaseClient';
import type {
  ConnectionState,
  GlobalPlayerRecord,
  GlobalWorldSnapshotRpcResult,
  GlobalWorldStateRecord,
  PlayerStateBroadcastPayload,
} from './types';

const AVATAR_PALETTE = [
  '#f07b3f',
  '#22c55e',
  '#38bdf8',
  '#eab308',
  '#a855f7',
  '#ec4899',
  '#14b8a6',
  '#f43f5e',
];

function createUuidV4(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = Math.floor(Math.random() * 16);
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

function getOrCreatePlayerId(): string {
  try {
    if (typeof sessionStorage !== 'undefined') {
      const existing = sessionStorage.getItem('bios_global_player_id');
      if (existing && /^[0-9a-f-]{36}$/i.test(existing)) {
        return existing;
      }
      const created = createUuidV4();
      sessionStorage.setItem('bios_global_player_id', created);
      return created;
    }
  } catch {
    // Ignore storage restriction errors in sandboxed/test contexts
  }
  return createUuidV4();
}

function getStoredUsername(): string {
  try {
    if (typeof sessionStorage !== 'undefined') {
      return (sessionStorage.getItem('bios_global_username') ?? '').trim().slice(0, 24);
    }
  } catch {
    // Ignore storage restriction errors
  }
  return '';
}

function pickAvatarColor(playerId: string): string {
  let hash = 0;
  for (let i = 0; i < playerId.length; i += 1) {
    hash = (hash * 31 + playerId.charCodeAt(i)) >>> 0;
  }
  return AVATAR_PALETTE[hash % AVATAR_PALETTE.length];
}

const initialPlayerId = getOrCreatePlayerId();
const initialUsername = getStoredUsername();
const initialColor = pickAvatarColor(initialPlayerId);

export interface MultiplayerStoreState {
  configured: boolean;
  playerId: string;
  username: string;
  avatarColor: string;
  hasEnteredName: boolean;
  connectionState: ConnectionState;
  lastError: string | null;
  players: GlobalPlayerRecord[];
  worldState: GlobalWorldStateRecord | null;
  onlinePlayerIds: string[];
  remoteStates: Record<string, PlayerStateBroadcastPayload>;
  sessionToken: string | null;
  lastHeartbeatAt: number | null;

  setUsername: (name: string) => string;
  setHasEnteredName: (entered: boolean) => void;
  setConnectionState: (state: ConnectionState, error?: string | null) => void;
  setLastError: (error: string | null) => void;
  setOnlinePlayerIds: (ids: string[]) => void;
  upsertRemoteState: (state: PlayerStateBroadcastPayload) => void;
  removeRemotePlayer: (playerId: string) => void;
  pruneRemoteStates: (maxAgeMs?: number) => void;
  setPlayers: (players: GlobalPlayerRecord[]) => void;
  setWorldState: (world: GlobalWorldStateRecord | null) => void;
  setLastHeartbeatAt: (ts: number) => void;
  applyWorldSnapshot: (snap: GlobalWorldSnapshotRpcResult) => void;
  resetSessionState: () => void;
}

export const useMultiplayerStore = create<MultiplayerStoreState>((set) => ({
  configured: isSupabaseConfigured(),
  playerId: initialPlayerId,
  username: initialUsername,
  avatarColor: initialColor,
  hasEnteredName: initialUsername.length > 0,
  connectionState: 'offline',
  lastError: null,
  players: [],
  worldState: null,
  onlinePlayerIds: [],
  remoteStates: {},
  sessionToken: null,
  lastHeartbeatAt: null,

  setUsername: (name) => {
    const clean = name.trim().slice(0, 24);
    try {
      if (typeof sessionStorage !== 'undefined') {
        sessionStorage.setItem('bios_global_username', clean);
      }
    } catch {
      // Ignore storage error
    }
    set({
      username: clean,
      hasEnteredName: clean.length > 0,
      lastError: clean.length > 0 ? null : 'USERNAME_REQUIRED',
    });
    return clean;
  },

  setHasEnteredName: (hasEnteredName) => set({ hasEnteredName }),

  setConnectionState: (connectionState, error = null) =>
    set({ connectionState, lastError: error }),

  setLastError: (lastError) => set({ lastError }),

  setOnlinePlayerIds: (onlinePlayerIds) => set({ onlinePlayerIds }),

  upsertRemoteState: (remote) =>
    set((state) => {
      if (!remote.player_id || remote.player_id === state.playerId) return state;
      return {
        remoteStates: {
          ...state.remoteStates,
          [remote.player_id]: remote,
        },
      };
    }),

  removeRemotePlayer: (targetId) =>
    set((state) => {
      if (!targetId || targetId === state.playerId) return state;
      const nextRemote = { ...state.remoteStates };
      const hadRemote = targetId in nextRemote;
      if (hadRemote) delete nextRemote[targetId];
      const nextPlayers = state.players.filter((p) => p.player_id !== targetId);
      if (!hadRemote && nextPlayers.length === state.players.length) return state;
      return {
        remoteStates: nextRemote,
        players: nextPlayers,
      };
    }),

  pruneRemoteStates: (maxAgeMs = 15000) =>
    set((state) => {
      const now = Date.now();
      const activeIds = new Set(state.players.map((p) => p.player_id));
      let changed = false;
      const next: Record<string, PlayerStateBroadcastPayload> = {};
      for (const [uid, remote] of Object.entries(state.remoteStates)) {
        const stillInWorld = activeIds.size === 0 || activeIds.has(uid);
        if (stillInWorld && now - remote.sent_at <= maxAgeMs) {
          next[uid] = remote;
        } else {
          changed = true;
        }
      }
      return changed ? { remoteStates: next } : state;
    }),

  setPlayers: (players) => set({ players }),

  setWorldState: (worldState) => set({ worldState }),

  setLastHeartbeatAt: (lastHeartbeatAt) => set({ lastHeartbeatAt }),

  applyWorldSnapshot: (snap) =>
    set((state) => {
      if (!snap.ok) return state;
      const nextPlayers = (snap.players ?? state.players).filter(
        (p) => p.connection_status === 'online'
      );
      const onlineIds = new Set(nextPlayers.map((p) => p.player_id));
      const filteredRemote: Record<string, PlayerStateBroadcastPayload> = {};
      for (const [uid, remote] of Object.entries(state.remoteStates)) {
        if (onlineIds.has(uid)) {
          filteredRemote[uid] = remote;
        }
      }
      return {
        players: nextPlayers,
        worldState: snap.world ?? state.worldState,
        sessionToken: snap.session_token ?? state.sessionToken,
        remoteStates: filteredRemote,
        lastError: null,
      };
    }),

  resetSessionState: () =>
    set({
      connectionState: 'offline',
      lastError: null,
      players: [],
      worldState: null,
      onlinePlayerIds: [],
      remoteStates: {},
      sessionToken: null,
      lastHeartbeatAt: null,
    }),
}));
