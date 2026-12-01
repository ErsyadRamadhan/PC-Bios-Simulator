import type {
  BiosConfig,
  ErrorRecoveryState,
  InstallerState,
  OobeState,
  SimulationState,
  VirtualDisk,
} from '../engine/types';
import type { BiosScreenSnapshot } from '../store/biosScreenSync';
import type { DesktopScreenSnapshot } from '../store/desktopScreenSync';
import type { BetuahFanId, WhiteboardTool } from '../store/useLabStore';
import type { WorkstationId } from '../store/workstationRegistry';

export type AnimationState = 'idle' | 'walk' | 'sprint' | 'seated' | 'whiteboard';

export type ConnectionState =
  | 'offline'
  | 'connecting'
  | 'connected'
  | 'reconnecting'
  | 'error';

export interface PlayerPosition {
  x: number;
  y: number;
  z: number;
}

export interface PlayerRotation {
  yaw: number;
  pitch: number;
}

export interface GlobalPlayerRecord {
  player_id: string;
  username: string;
  avatar_color: string;
  pos_x: number;
  pos_y: number;
  pos_z: number;
  rot_yaw: number;
  rot_pitch: number;
  animation_state: AnimationState;
  seated_pc_id: WorkstationId | null;
  connection_status: 'online' | 'reconnecting' | 'offline';
  joined_at: string;
  last_seen: string;
}

export interface SharedProjectorState {
  poweredOn: boolean;
  youtubeUrl: string;
  videoId: string | null;
  muted: boolean;
  brightness: number;
  startedAt?: number | null;
  updatedAt?: number;
  updatedBy?: string;
}

export interface SharedRoomLightsState {
  lightsOn: boolean;
  updatedAt?: number;
  updatedBy?: string;
}

export interface SharedRoomEnvironmentState {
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
  betuahWcDoorOpen?: boolean;
  betuahClubDoorLocked?: boolean;
  betuahClubDoorOpen?: boolean;
  betuahClubTrackId?: string;
  betuahClubTrackSrc?: string | null;
  betuahClubTrackTitle?: string;
  betuahClubMusicPlaying?: boolean;
  betuahClubTrackStartedAt?: number;
  betuahTvPoweredOn?: boolean;
  betuahTvChannelIndex?: number;
  betuahFansOn?: Partial<Record<BetuahFanId, boolean>>;
  updatedAt?: number;
  updatedBy?: string;
}

export interface SharedClassAnnouncement {
  id: string;
  text: string;
  sender: string;
  sentAt: number;
}

export type ChatMessageKind = 'chat' | 'system';

export interface SharedChatMessage {
  id: string;
  sender_id: string;
  username: string;
  avatar_color: string;
  text: string;
  location?: 'LAB' | 'BETUAH';
  seated_pc_id?: WorkstationId | null;
  kind: ChatMessageKind;
  sent_at: number;
}

export interface SharedPartitionChallengeBroadcast {
  id: string;
  question: import('../engine/partitionChallenge').PartitionChallengeQuestion;
  issuedBy: string;
  issuedAt: number;
}

export interface WhiteboardStrokePayload {
  u0: number;
  v0: number;
  u1: number;
  v1: number;
  tool: WhiteboardTool;
  color: string;
  sizePx: number;
  points?: number[];
}

export interface SharedWhiteboardState {
  hasDefaultNotes: boolean;
  strokes: WhiteboardStrokePayload[];
}

export interface RemoteWorkstationStatePayload {
  pcId: WorkstationId;
  state: SimulationState;
  monitorPoweredOn: boolean;
  bios: BiosConfig;
  disks: VirtualDisk[];
  installer: InstallerState;
  oobe: OobeState;
  errorRecovery: ErrorRecoveryState | null;
  biosScreen: Omit<BiosScreenSnapshot, 'rev'> | null;
  desktopScreen: Omit<DesktopScreenSnapshot, 'rev'> | null;
  updatedBy: string;
  updatedAt: number;
}

export interface GlobalWorldStateRecord {
  world_key: string;
  projector: SharedProjectorState;
  whiteboard: SharedWhiteboardState;
  workstations: Partial<Record<WorkstationId, RemoteWorkstationStatePayload>>;
  updated_at: string;
}

export interface GlobalWorldSnapshotRpcResult {
  ok: boolean;
  error?: string;
  holder_id?: string;
  players?: GlobalPlayerRecord[];
  world?: GlobalWorldStateRecord;
  session_token?: string;
}

export interface PlayerStateBroadcastPayload {
  eventId: string;
  player_id: string;
  username: string;
  avatar_color: string;
  position: PlayerPosition;
  rotation: PlayerRotation;
  animation_state: AnimationState;
  seated_pc_id: WorkstationId | null;
  sent_at: number;
}

export interface PlayerJoinedBroadcastPayload {
  eventId: string;
  player_id: string;
  username: string;
  avatar_color: string;
  position: PlayerPosition;
  rotation: PlayerRotation;
  animation_state: AnimationState;
  sent_at: number;
}

export interface PlayerLeftBroadcastPayload {
  eventId: string;
  player_id: string;
  sent_at: number;
}

export interface BroadcastEnvelope<T = unknown> {
  eventId: string;
  sender_id: string;
  sent_at: number;
  payload: T;
}

export interface WhiteboardBroadcastPayload {
  action: 'stroke' | 'clear' | 'reset';
  stroke?: WhiteboardStrokePayload;
}

export interface PresenceMeta {
  player_id: string;
  username: string;
  avatar_color: string;
  connected_at: string;
}
