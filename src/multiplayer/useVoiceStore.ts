import { create } from 'zustand';

export type VoiceRole = 'OFF' | 'LISTENER' | 'SPEAKER';

export type VoicePermissionState =
  | 'idle'
  | 'prompting'
  | 'granted'
  | 'denied'
  | 'no-device'
  | 'insecure';

export interface RemoteVoicePeerState {
  playerId: string;
  joined: boolean;
  micEnabled: boolean;
  muted: boolean;
  speaking: boolean;
  level: number;
  connectionState: RTCPeerConnectionState | 'idle';
  localMuted: boolean;
  localVolume: number;
  audible: boolean;
  occluded: boolean;
  distance: number | null;
}

export interface VoiceInputDevice {
  deviceId: string;
  label: string;
}

export interface VoiceLocalStatePatch {
  joined?: boolean;
  role?: VoiceRole;
  micEnabled?: boolean;
  micMuted?: boolean;
  pttActive?: boolean;
  localSpeaking?: boolean;
  localLevel?: number;
  permissionState?: VoicePermissionState;
  errorMessage?: string | null;
}

export interface VoiceStoreState {
  joined: boolean;
  role: VoiceRole;
  micEnabled: boolean;
  micMuted: boolean;
  pttActive: boolean;
  localSpeaking: boolean;
  localLevel: number;
  permissionState: VoicePermissionState;
  errorMessage: string | null;
  inputDevices: VoiceInputDevice[];
  peerStates: Record<string, RemoteVoicePeerState>;

  setLocalState: (patch: VoiceLocalStatePatch) => void;
  upsertPeerState: (
    playerId: string,
    patch: Partial<Omit<RemoteVoicePeerState, 'playerId'>>
  ) => void;
  patchPeerState: (
    playerId: string,
    patch: Partial<Omit<RemoteVoicePeerState, 'playerId'>>
  ) => void;
  removePeer: (playerId: string) => void;
  setPeerLocalMute: (playerId: string, muted: boolean) => void;
  setPeerLocalVolume: (playerId: string, volume: number) => void;
  setInputDevices: (devices: VoiceInputDevice[]) => void;
  resetVoiceRuntime: () => void;
}

function createDefaultPeerState(playerId: string): RemoteVoicePeerState {
  return {
    playerId,
    joined: false,
    micEnabled: false,
    muted: true,
    speaking: false,
    level: 0,
    connectionState: 'idle',
    localMuted: false,
    localVolume: 1,
    audible: false,
    occluded: false,
    distance: null,
  };
}

export const useVoiceStore = create<VoiceStoreState>((set) => ({
  joined: false,
  role: 'OFF',
  micEnabled: false,
  micMuted: true,
  pttActive: false,
  localSpeaking: false,
  localLevel: 0,
  permissionState: 'idle',
  errorMessage: null,
  inputDevices: [],
  peerStates: {},

  setLocalState: (patch) => set((state) => ({ ...state, ...patch })),

  upsertPeerState: (playerId, patch) =>
    set((state) => {
      if (!playerId) return state;
      const existing = state.peerStates[playerId] ?? createDefaultPeerState(playerId);
      return {
        peerStates: {
          ...state.peerStates,
          [playerId]: {
            ...existing,
            ...patch,
            playerId,
          },
        },
      };
    }),

  patchPeerState: (playerId, patch) =>
    set((state) => {
      const existing = state.peerStates[playerId];
      if (!existing) return state;
      return {
        peerStates: {
          ...state.peerStates,
          [playerId]: {
            ...existing,
            ...patch,
            playerId,
          },
        },
      };
    }),

  removePeer: (playerId) =>
    set((state) => {
      if (!playerId || !(playerId in state.peerStates)) return state;
      const next = { ...state.peerStates };
      delete next[playerId];
      return { peerStates: next };
    }),

  setPeerLocalMute: (playerId, muted) =>
    set((state) => {
      if (!playerId) return state;
      const existing = state.peerStates[playerId] ?? createDefaultPeerState(playerId);
      if (existing.localMuted === muted) return state;
      return {
        peerStates: {
          ...state.peerStates,
          [playerId]: {
            ...existing,
            localMuted: muted,
          },
        },
      };
    }),

  setPeerLocalVolume: (playerId, volume) =>
    set((state) => {
      if (!playerId) return state;
      const clamped = Math.max(0, Math.min(1.5, Number.isFinite(volume) ? volume : 1));
      const existing = state.peerStates[playerId] ?? createDefaultPeerState(playerId);
      if (Math.abs(existing.localVolume - clamped) < 0.001) return state;
      return {
        peerStates: {
          ...state.peerStates,
          [playerId]: {
            ...existing,
            localVolume: clamped,
          },
        },
      };
    }),

  setInputDevices: (inputDevices) => set({ inputDevices }),

  resetVoiceRuntime: () =>
    set({
      joined: false,
      role: 'OFF',
      micEnabled: false,
      micMuted: true,
      pttActive: false,
      localSpeaking: false,
      localLevel: 0,
      errorMessage: null,
      peerStates: {},
    }),
}));
