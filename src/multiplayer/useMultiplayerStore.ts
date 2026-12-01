import { create } from 'zustand';
import { isSupabaseConfigured } from './supabaseClient';
import type {
  ConnectionState,
  GlobalPlayerRecord,
  GlobalWorldSnapshotRpcResult,
  GlobalWorldStateRecord,
  PlayerStateBroadcastPayload,
  SharedChatMessage,
} from './types';

export const MAX_CHAT_MESSAGE_LENGTH = 240;
export const MAX_CHAT_HISTORY = 120;

const SAFE_HEX_COLOR_RE = /^#[0-9a-fA-F]{6}$/;
const SAFE_PC_ID_RE = /^PC-(0[1-9]|1[0-6])$/;

export function sanitizeChatText(raw: string): string {
  return raw
    .replace(/[\u0000-\u001F\u007F-\u009F]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, MAX_CHAT_MESSAGE_LENGTH);
}

export function sanitizeChatMessage(raw: Partial<SharedChatMessage> | null | undefined): SharedChatMessage | null {
  if (!raw || typeof raw !== 'object') return null;
  const text = sanitizeChatText(typeof raw.text === 'string' ? raw.text : '');
  if (!text) return null;
  const id =
    typeof raw.id === 'string' && raw.id.trim().length > 0
      ? raw.id.trim().slice(0, 64)
      : `chat-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
  const sender_id =
    typeof raw.sender_id === 'string' && raw.sender_id.trim().length > 0
      ? raw.sender_id.trim().slice(0, 64)
      : 'system';
  const rawName = typeof raw.username === 'string' ? raw.username : '';
  const username =
    rawName
      .replace(/[\u0000-\u001F\u007F-\u009F]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 24) || 'Praktikan';
  const avatar_color =
    typeof raw.avatar_color === 'string' && SAFE_HEX_COLOR_RE.test(raw.avatar_color)
      ? raw.avatar_color
      : '#0046A8';
  const location = raw.location === 'LAB' || raw.location === 'BETUAH' ? raw.location : undefined;
  const seated_pc_id =
    typeof raw.seated_pc_id === 'string' && SAFE_PC_ID_RE.test(raw.seated_pc_id)
      ? (raw.seated_pc_id as SharedChatMessage['seated_pc_id'])
      : null;
  const kind = raw.kind === 'system' ? 'system' : 'chat';
  const sent_at =
    typeof raw.sent_at === 'number' && Number.isFinite(raw.sent_at) && raw.sent_at > 0
      ? raw.sent_at
      : Date.now();

  let reply_to: SharedChatMessage['reply_to'] = null;
  if (raw.reply_to && typeof raw.reply_to === 'object') {
    const rText = sanitizeChatText(typeof raw.reply_to.text === 'string' ? raw.reply_to.text : '').slice(0, 120);
    const rId =
      typeof raw.reply_to.id === 'string' ? raw.reply_to.id.trim().slice(0, 64) : '';
    const rUser =
      (typeof raw.reply_to.username === 'string' ? raw.reply_to.username : '')
        .replace(/[\u0000-\u001F\u007F-\u009F]/g, ' ')
        .replace(/\s+/g, ' ')
        .trim()
        .slice(0, 24) || 'Praktikan';
    if (rId && rText) {
      reply_to = { id: rId, username: rUser, text: rText };
    }
  }

  return {
    id,
    sender_id,
    username,
    avatar_color,
    text,
    reply_to,
    location,
    seated_pc_id,
    kind,
    sent_at,
  };
}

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
  chatMessages: SharedChatMessage[];
  unreadChatCount: number;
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
  addChatMessage: (msg: SharedChatMessage, options?: { incrementUnread?: boolean }) => void;
  mergeChatHistory: (messages: SharedChatMessage[]) => void;
  clearUnreadChat: () => void;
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
  chatMessages: [],
  unreadChatCount: 0,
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

  addChatMessage: (rawMsg, options) =>
    set((state) => {
      const msg = sanitizeChatMessage(rawMsg);
      if (!msg) return state;
      if (state.chatMessages.some((m) => m.id === msg.id)) {
        return state;
      }
      const next = [...state.chatMessages, msg];
      const trimmed = next.length > MAX_CHAT_HISTORY ? next.slice(next.length - MAX_CHAT_HISTORY) : next;
      const shouldBump = Boolean(options?.incrementUnread) && msg.kind === 'chat';
      return {
        chatMessages: trimmed,
        unreadChatCount: shouldBump ? Math.min(99, state.unreadChatCount + 1) : state.unreadChatCount,
      };
    }),

  mergeChatHistory: (messages) =>
    set((state) => {
      if (!Array.isArray(messages) || messages.length === 0) return state;
      const byId = new Map<string, SharedChatMessage>();
      for (const existing of state.chatMessages) {
        byId.set(existing.id, existing);
      }
      let added = false;
      for (const raw of messages) {
        const clean = sanitizeChatMessage(raw);
        if (clean && !byId.has(clean.id)) {
          byId.set(clean.id, clean);
          added = true;
        }
      }
      if (!added) return state;
      const sorted = Array.from(byId.values()).sort((a, b) => a.sent_at - b.sent_at);
      const trimmed =
        sorted.length > MAX_CHAT_HISTORY ? sorted.slice(sorted.length - MAX_CHAT_HISTORY) : sorted;
      return { chatMessages: trimmed };
    }),

  clearUnreadChat: () =>
    set((state) => (state.unreadChatCount === 0 ? state : { unreadChatCount: 0 })),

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
      chatMessages: [],
      unreadChatCount: 0,
      sessionToken: null,
      lastHeartbeatAt: null,
    }),
}));
