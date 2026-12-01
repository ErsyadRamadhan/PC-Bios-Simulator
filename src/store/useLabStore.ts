import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type {
  WhiteboardBrushSize,
  WhiteboardColor,
  WhiteboardTool,
} from '../lab3d/WhiteboardCanvas';
import type { PartitionChallengeQuestion } from '../engine/partitionChallenge';
import type { WorkstationId } from './workstationRegistry';
import type { WorldLocation } from '../lab3d/betuahLayout';
import {
  BETUAH_TV_CHANNELS,
  sanitizeDirectVideoUrl,
  type BetuahTvMode,
} from '../lab3d/betuahTvChannels';
import type { PlayerEmoteId } from '../multiplayer/types';

export type { WhiteboardBrushSize, WhiteboardColor, WhiteboardTool };

export type CabinetItemId = 'SPARE_USB' | 'SCREWDRIVER' | 'MARKER' | 'LAN_CABLE';

export type BetuahFoodItemId =
  | 'INDOMIE_GORENG'
  | 'INDOMIE_REBUS'
  | 'NASI_GORENG'
  | 'ES_TEH'
  | 'TEH_PUCUK'
  | 'AIR_MINERAL'
  | 'FLORIDINA'
  | 'KOPI_BOTOL';

export interface BetuahMenuItemSpec {
  id: BetuahFoodItemId;
  name: string;
  shortLabel: string;
  priceRp: number;
  isDrink: boolean;
  source: 'CASHIER' | 'FRIDGE';
  bites: number;
  description: string;
}

export const BETUAH_MENU_ITEMS: readonly BetuahMenuItemSpec[] = [
  {
    id: 'INDOMIE_GORENG',
    name: 'Indomie Goreng Telur',
    shortLabel: 'Indomie Goreng',
    priceRp: 10000,
    isDrink: false,
    source: 'CASHIER',
    bites: 4,
    description: 'Mie goreng hangat dengan telur mata sapi, bawang goreng, dan irisan cabai.',
  },
  {
    id: 'INDOMIE_REBUS',
    name: 'Indomie Rebus Kuah Telur',
    shortLabel: 'Indomie Rebus',
    priceRp: 11000,
    isDrink: false,
    source: 'CASHIER',
    bites: 4,
    description: 'Mie kuah kari panas lengkap dengan telur, potongan sawi hijau, dan cabai.',
  },
  {
    id: 'NASI_GORENG',
    name: 'Nasi Goreng Betuah',
    shortLabel: 'Nasi Goreng',
    priceRp: 14000,
    isDrink: false,
    source: 'CASHIER',
    bites: 4,
    description: 'Nasi goreng spesial hangat dengan telur mata sapi, acar timun, tomat, dan kerupuk.',
  },
  {
    id: 'ES_TEH',
    name: 'Es Teh Manis Jumbo',
    shortLabel: 'Es Teh Manis',
    priceRp: 4000,
    isDrink: true,
    source: 'CASHIER',
    bites: 4,
    description: 'Es teh manis segar gelas tinggi dengan es batu dan sedotan.',
  },
  {
    id: 'TEH_PUCUK',
    name: 'Teh Pucuk Harum Dingin',
    shortLabel: 'Teh Pucuk',
    priceRp: 4000,
    isDrink: true,
    source: 'FRIDGE',
    bites: 4,
    description: 'Minuman teh melati botol 350ml dingin langsung dari kulkas kaca Betuah.',
  },
  {
    id: 'AIR_MINERAL',
    name: 'Air Mineral Dingin 600ml',
    shortLabel: 'Air Mineral',
    priceRp: 3500,
    isDrink: true,
    source: 'FRIDGE',
    bites: 4,
    description: 'Air mineral botol dingin menyegarkan, pas untuk teman makan mie pedas.',
  },
  {
    id: 'FLORIDINA',
    name: 'Floridina Jeruk Dingin',
    shortLabel: 'Floridina Jeruk',
    priceRp: 4000,
    isDrink: true,
    source: 'FRIDGE',
    bites: 4,
    description: 'Minuman sari buah jeruk segar dengan bulir jeruk asli dingin dari chiller.',
  },
  {
    id: 'KOPI_BOTOL',
    name: 'Kopi Susu Botol Dingin',
    shortLabel: 'Kopi Botol',
    priceRp: 6000,
    isDrink: true,
    source: 'FRIDGE',
    bites: 4,
    description: 'Kopi susu dingin siap minum buat tambah fokus praktikum BIOS di lab.',
  },
];

export const BETUAH_CASHIER_ITEMS: readonly BetuahMenuItemSpec[] = BETUAH_MENU_ITEMS.filter(
  (item) => item.source === 'CASHIER'
);

export const BETUAH_FRIDGE_ITEMS: readonly BetuahMenuItemSpec[] = BETUAH_MENU_ITEMS.filter(
  (item) => item.source === 'FRIDGE'
);

export function getBetuahMenuItem(id: BetuahFoodItemId | null | undefined): BetuahMenuItemSpec | null {
  if (!id) return null;
  return BETUAH_MENU_ITEMS.find((item) => item.id === id) ?? null;
}

export interface PlacedBetuahFoodItem {
  id: string;
  item: BetuahFoodItemId;
  x: number;
  y: number;
  z: number;
  yaw: number;
  bitesLeft: number;
}

export interface LabAnnouncement {
  id: string;
  text: string;
  sender: string;
  sentAt: number;
}

export interface SharedPartitionChallengeState {
  id: string;
  question: PartitionChallengeQuestion;
  issuedBy: string;
  issuedAt: number;
}

export interface BetuahSeatPose {
  x: number;
  y: number;
  z: number;
  yaw: number;
  floor: 1 | 2;
}

export type BetuahFanId =
  | 'l1-ceiling'
  | 'l2-ceiling'
  | 'l2-west-mid'
  | 'l2-west-north'
  | 'l2-center-pillar'
  | 'l2-dishwash'
  | 'l1-west'
  | 'l1-east';

export const DEFAULT_BETUAH_FANS_ON: Record<BetuahFanId, boolean> = {
  'l1-ceiling': true,
  'l2-ceiling': true,
  'l2-west-mid': true,
  'l2-west-north': true,
  'l2-center-pillar': true,
  'l2-dishwash': true,
  'l1-west': true,
  'l1-east': true,
};

export type LabInteractionMode =
  | 'START'
  | 'ROAMING'
  | 'TRANSITIONING'
  | 'WORKSTATION'
  | 'WHITEBOARD'
  | 'LECTURER_SEAT'
  | 'BETUAH_SEAT'
  | 'PAUSED';
export type InteractablePart =
  | 'MONITOR'
  | 'MONITOR_POWER_BUTTON'
  | 'TOWER'
  | 'POWER_BUTTON'
  | 'USB_PORT'
  | 'RESET_BUTTON'
  | 'DESK_USB'
  | 'DESK_USB_DROP'
  | 'WHITEBOARD'
  | 'PROJECTOR'
  | 'LIGHT_SWITCH'
  | 'AC_UNIT'
  | 'AC_REMOTE_HOLDER'
  | 'GLASS_DOOR'
  | 'GLASS_DOOR_LOCK'
  | 'SERVER_RACK_DOOR'
  | 'SERVER_ROUTER_SWITCH'
  | 'MCB_MAIN_BREAKER'
  | 'LECTURER_CHAIR'
  | 'LECTURER_LAPTOP'
  | 'ATTENDANCE_BOOK'
  | 'CABINET_DOOR'
  | 'CABINET_ITEM_USB'
  | 'CABINET_ITEM_SCREWDRIVER'
  | 'CABINET_ITEM_MARKER'
  | 'CABINET_ITEM_CABLE'
  | 'LAB_EXIT_PORTAL'
  | 'BETUAH_EXIT_PORTAL'
  | 'BETUAH_WC_DOOR'
  | 'BETUAH_CLUB_DOOR'
  | 'BETUAH_DJ_CONSOLE'
  | 'BETUAH_TV'
  | 'BETUAH_FAN'
  | 'BETUAH_CHAIR'
  | 'BETUAH_CASHIER'
  | 'BETUAH_FRIDGE'
  | 'BETUAH_TABLE'
  | 'BETUAH_PLACED_FOOD';
export type GraphicsQuality = 'LOW' | 'MEDIUM' | 'HIGH';
export type TouchControlsMode = 'AUTO' | 'ON' | 'OFF';

export interface HoveredTarget {
  pcId: WorkstationId | null;
  part: InteractablePart;
  actionHint: string;
}

export interface LabSettings {
  mouseSensitivity: number;
  moveSpeed: number;
  graphicsQuality: GraphicsQuality;
  audioVolume: number;
  audioMuted: boolean;
  touchControlsMode: TouchControlsMode;
}

export interface LabStoreState extends LabSettings {
  interactionMode: LabInteractionMode;
  focusedWorkstationId: WorkstationId | null;
  isSpectating: boolean;
  isFocusMode: boolean;
  pointerLocked: boolean;
  hoveredTarget: HoveredTarget | null;
  locatorOpen: boolean;
  hardwareModalOpen: boolean;
  teleportRequest: { pcId: WorkstationId; seq: number } | null;
  heldUsbPcId: WorkstationId | null;
  whiteboardFocused: boolean;
  whiteboardTool: WhiteboardTool;
  whiteboardColor: WhiteboardColor;
  whiteboardBrushSize: WhiteboardBrushSize;
  projectorModalOpen: boolean;
  projectorPoweredOn: boolean;
  projectorYoutubeUrl: string;
  projectorVideoId: string | null;
  projectorStartedAt: number | null;
  projectorMuted: boolean;
  projectorVolume: number;
  projectorBrightness: number;
  ceilingLightsOn: boolean;
  mainPowerOn: boolean;
  acPoweredOn: boolean;
  acTemperature: number;
  acSwingOn: boolean;
  acModalOpen: boolean;
  glassDoorOpen: boolean;
  glassDoorLocked: boolean;
  serverRackDoorOpen: boolean;
  labNetworkOnline: boolean;
  cabinetDoorOpen: boolean;
  cabinetItemsTaken: Record<CabinetItemId, boolean>;
  heldCabinetItem: CabinetItemId | null;
  heldAcRemote: boolean;
  lecturerSeated: boolean;
  lecturerModal: null | 'LAPTOP' | 'ATTENDANCE';
  activeAnnouncement: LabAnnouncement | null;
  sharedPartitionChallenge: SharedPartitionChallengeState | null;
  partitionCompletedByPc: Partial<Record<WorkstationId, boolean>>;
  activeLocation: WorldLocation;
  locationChangeSeq: number;
  nearExitPortal: boolean;
  betuahFloor: 1 | 2;
  betuahWcDoorOpen: boolean;
  betuahClubDoorLocked: boolean;
  betuahClubDoorOpen: boolean;
  betuahInClub: boolean;
  betuahDjModalOpen: boolean;
  betuahClubTrackId: string;
  betuahClubTrackSrc: string | null;
  betuahClubTrackTitle: string;
  betuahClubMusicPlaying: boolean;
  betuahClubTrackStartedAt: number;
  betuahTvPoweredOn: boolean;
  betuahTvChannelIndex: number;
  betuahTvMuted: boolean;
  betuahTvVolume: number;
  betuahTvModalOpen: boolean;
  betuahTvMode: BetuahTvMode;
  betuahTvMediaUrl: string;
  betuahTvMediaId: string | null;
  betuahTvVideoSrc: string | null;
  betuahTvMediaTitle: string;
  betuahTvStartedAt: number | null;
  betuahFansOn: Record<BetuahFanId, boolean>;
  betuahSeatPose: BetuahSeatPose | null;
  betuahCashierModalOpen: boolean;
  betuahFridgeModalOpen: boolean;
  heldBetuahFood: BetuahFoodItemId | null;
  betuahFoodBitesLeft: number;
  placedBetuahFoods: PlacedBetuahFoodItem[];
  betuahFoodToast: { text: string; seq: number } | null;
  mobilePcKeyboardOpen: boolean;
  chatOpen: boolean;
  activeEmote: PlayerEmoteId | null;
}

export interface LabStoreActions {
  startRoaming: () => void;
  pauseLab: () => void;
  focusWorkstation: (pcId: WorkstationId) => void;
  spectateWorkstation: (pcId: WorkstationId) => void;
  finishTransitionToWorkstation: () => void;
  enterFocusMode: () => void;
  exitFocusMode: () => void;
  leaveWorkstation: () => void;
  focusWhiteboard: () => void;
  finishTransitionToWhiteboard: () => void;
  leaveWhiteboard: () => void;
  setWhiteboardTool: (tool: WhiteboardTool) => void;
  setWhiteboardColor: (color: WhiteboardColor) => void;
  setWhiteboardBrushSize: (size: WhiteboardBrushSize) => void;
  setProjectorModalOpen: (open: boolean) => void;
  setProjectorPoweredOn: (on: boolean) => void;
  setProjectorVideo: (url: string, videoId: string | null) => void;
  applyRemoteProjectorState: (proj: {
    poweredOn: boolean;
    youtubeUrl: string;
    videoId: string | null;
    brightness: number;
    startedAt?: number | null;
  }) => void;
  setProjectorMuted: (muted: boolean) => void;
  setProjectorVolume: (volume: number) => void;
  setProjectorBrightness: (brightness: number) => void;
  setCeilingLightsOn: (on: boolean) => void;
  toggleCeilingLights: () => void;
  setMainPowerOn: (on: boolean) => void;
  setAcPoweredOn: (on: boolean) => void;
  setAcTemperature: (temp: number) => void;
  setAcSwingOn: (on: boolean) => void;
  setAcModalOpen: (open: boolean) => void;
  setGlassDoorOpen: (open: boolean) => void;
  setGlassDoorLocked: (locked: boolean) => void;
  setServerRackDoorOpen: (open: boolean) => void;
  setLabNetworkOnline: (online: boolean) => void;
  setCabinetDoorOpen: (open: boolean) => void;
  pickupCabinetItem: (item: CabinetItemId) => void;
  returnCabinetItem: () => void;
  consumeHeldCabinetItem: () => void;
  pickupAcRemote: () => void;
  returnAcRemote: () => void;
  focusLecturerSeat: () => void;
  finishTransitionToLecturerSeat: () => void;
  leaveLecturerSeat: () => void;
  setLecturerModal: (modal: null | 'LAPTOP' | 'ATTENDANCE') => void;
  setActiveAnnouncement: (ann: LabAnnouncement | null) => void;
  setSharedPartitionChallenge: (challenge: SharedPartitionChallengeState | null) => void;
  setPartitionCompleted: (pcId: WorkstationId, completed: boolean) => void;
  applyRemoteRoomEnvironment: (
    env: Partial<{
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
      cabinetItemsTaken: Record<CabinetItemId, boolean>;
      betuahWcDoorOpen: boolean;
      betuahClubDoorLocked: boolean;
      betuahClubDoorOpen: boolean;
      betuahClubTrackId: string;
      betuahClubTrackSrc: string | null;
      betuahClubTrackTitle: string;
      betuahClubMusicPlaying: boolean;
      betuahClubTrackStartedAt: number;
      betuahTvPoweredOn: boolean;
      betuahTvChannelIndex: number;
      betuahTvMode: BetuahTvMode;
      betuahTvMediaUrl: string;
      betuahTvMediaId: string | null;
      betuahTvVideoSrc: string | null;
      betuahTvMediaTitle: string;
      betuahTvStartedAt: number | null;
      betuahFansOn: Partial<Record<BetuahFanId, boolean>>;
    }>
  ) => void;
  finishTransitionToRoaming: () => void;
  setPointerLocked: (locked: boolean) => void;
  setHoveredTarget: (target: HoveredTarget | null) => void;
  setLocatorOpen: (open: boolean) => void;
  setHardwareModalOpen: (open: boolean) => void;
  requestApproachWorkstation: (pcId: WorkstationId) => void;
  teleportToLocation: (target: WorldLocation) => void;
  setNearExitPortal: (near: boolean) => void;
  setBetuahFloor: (floor: 1 | 2) => void;
  setBetuahWcDoorOpen: (open: boolean) => void;
  setBetuahClubDoorState: (locked: boolean, open: boolean) => void;
  setBetuahInClub: (inClub: boolean) => void;
  setBetuahDjModalOpen: (open: boolean) => void;
  setBetuahClubTrack: (track: {
    id: string;
    src: string | null;
    title: string;
    startedAt: number;
    playing?: boolean;
  }) => void;
  setBetuahClubMusicPlaying: (playing: boolean, startedAt?: number) => void;
  setBetuahTvPoweredOn: (on: boolean) => void;
  toggleBetuahTvPower: () => void;
  nextBetuahTvChannel: () => void;
  prevBetuahTvChannel: () => void;
  selectBetuahTvChannel: (index: number) => void;
  setBetuahTvMuted: (muted: boolean) => void;
  setBetuahTvVolume: (volume: number) => void;
  setBetuahTvModalOpen: (open: boolean) => void;
  setBetuahTvYoutubeMedia: (url: string, mediaId: string, title?: string) => void;
  setBetuahTvVideoMedia: (src: string, title?: string) => void;
  toggleBetuahFan: (fanId: BetuahFanId) => void;
  setBetuahFanOn: (fanId: BetuahFanId, on: boolean) => void;
  sitAtBetuahChair: (pose: BetuahSeatPose) => void;
  finishTransitionToBetuahSeat: () => void;
  leaveBetuahSeat: () => void;
  setBetuahCashierModalOpen: (open: boolean) => void;
  setBetuahFridgeModalOpen: (open: boolean) => void;
  orderBetuahFood: (item: BetuahFoodItemId) => void;
  takeFridgeDrink: (item: BetuahFoodItemId) => void;
  consumeBetuahFoodBite: () => void;
  eatPlacedBetuahFood: (placedId: string) => void;
  clearHeldBetuahFood: () => void;
  clearBetuahFoodToast: () => void;
  placeHeldBetuahFood: (pose: { x: number; y: number; z: number; yaw: number }) => void;
  addPlacedBetuahFood: (entry: PlacedBetuahFoodItem) => void;
  pickupUsb: (pcId: WorkstationId) => void;
  clearHeldUsb: () => void;
  setMobilePcKeyboardOpen: (open: boolean) => void;
  setChatOpen: (open: boolean) => void;
  toggleChat: () => void;
  setActiveEmote: (emote: PlayerEmoteId | null) => void;
  toggleEmote: (emote: PlayerEmoteId) => void;
  updateSettings: (partial: Partial<LabSettings>) => void;
  resetLabSession: () => void;
}

export type LabStore = LabStoreState & LabStoreActions;

const DEFAULT_CABINET_ITEMS_TAKEN: Record<CabinetItemId, boolean> = {
  SPARE_USB: false,
  SCREWDRIVER: false,
  MARKER: false,
  LAN_CABLE: false,
};

export const LAB_SETTINGS_STORAGE_KEY = 'pc-lab-settings-v1';

export const useLabStore = create<LabStore>()(
  persist(
    (set, get) => ({
      interactionMode: 'START',
      focusedWorkstationId: null,
      isSpectating: false,
      isFocusMode: false,
      pointerLocked: false,
      hoveredTarget: null,
      locatorOpen: false,
      hardwareModalOpen: false,
      teleportRequest: null,
      heldUsbPcId: null,
      whiteboardFocused: false,
      whiteboardTool: 'MARKER',
      whiteboardColor: '#111827',
      whiteboardBrushSize: 'MD',
      projectorModalOpen: false,
      projectorPoweredOn: true,
      projectorYoutubeUrl: '',
      projectorVideoId: null,
      projectorStartedAt: null,
      projectorMuted: false,
      projectorVolume: 80,
      projectorBrightness: 0.95,
      ceilingLightsOn: true,
      mainPowerOn: true,
      acPoweredOn: true,
      acTemperature: 22,
      acSwingOn: true,
      acModalOpen: false,
      glassDoorOpen: false,
      glassDoorLocked: false,
      serverRackDoorOpen: false,
      labNetworkOnline: true,
      cabinetDoorOpen: false,
      cabinetItemsTaken: { ...DEFAULT_CABINET_ITEMS_TAKEN },
      heldCabinetItem: null,
      heldAcRemote: false,
      lecturerSeated: false,
      lecturerModal: null,
      activeAnnouncement: null,
      sharedPartitionChallenge: null,
      partitionCompletedByPc: {},
      activeLocation: 'LAB',
      locationChangeSeq: 0,
      nearExitPortal: false,
      betuahFloor: 1,
      betuahWcDoorOpen: false,
      betuahClubDoorLocked: true,
      betuahClubDoorOpen: false,
      betuahInClub: false,
      betuahDjModalOpen: false,
      betuahClubTrackId: 'builtin-deephouse',
      betuahClubTrackSrc: null,
      betuahClubTrackTitle: 'Deep House 126 BPM (Built-in)',
      betuahClubMusicPlaying: true,
      betuahClubTrackStartedAt: 0,
      betuahTvPoweredOn: false,
      betuahTvChannelIndex: 0,
      betuahTvMuted: false,
      betuahTvVolume: 80,
      betuahTvModalOpen: false,
      betuahTvMode: 'CHANNEL',
      betuahTvMediaUrl: '',
      betuahTvMediaId: null,
      betuahTvVideoSrc: null,
      betuahTvMediaTitle: '',
      betuahTvStartedAt: null,
      betuahFansOn: { ...DEFAULT_BETUAH_FANS_ON },
      betuahSeatPose: null,
      betuahCashierModalOpen: false,
      betuahFridgeModalOpen: false,
      heldBetuahFood: null,
      betuahFoodBitesLeft: 0,
      placedBetuahFoods: [],
      betuahFoodToast: null,
      mobilePcKeyboardOpen: true,
      chatOpen: false,
      activeEmote: null,

      mouseSensitivity: 1.0,
      moveSpeed: 1.0,
      graphicsQuality: 'MEDIUM',
      audioVolume: 0.45,
      audioMuted: false,
      touchControlsMode: 'AUTO',

      startRoaming: () =>
        set({
          interactionMode: 'ROAMING',
          focusedWorkstationId: null,
          isSpectating: false,
          whiteboardFocused: false,
          lecturerSeated: false,
          betuahSeatPose: null,
          isFocusMode: false,
          locatorOpen: false,
          hardwareModalOpen: false,
          acModalOpen: false,
          betuahDjModalOpen: false,
          betuahCashierModalOpen: false,
          betuahFridgeModalOpen: false,
          betuahTvModalOpen: false,
          lecturerModal: null,
        }),

      pauseLab: () =>
        set({
          interactionMode: 'PAUSED',
          isFocusMode: false,
          pointerLocked: false,
          hoveredTarget: null,
          projectorModalOpen: false,
          acModalOpen: false,
          betuahDjModalOpen: false,
          betuahCashierModalOpen: false,
          betuahFridgeModalOpen: false,
          betuahTvModalOpen: false,
          lecturerModal: null,
          chatOpen: false,
          activeEmote: null,
        }),

      focusWorkstation: (pcId) =>
        set({
          interactionMode: 'TRANSITIONING',
          focusedWorkstationId: pcId,
          isSpectating: false,
          whiteboardFocused: false,
          lecturerSeated: false,
          isFocusMode: false,
          hoveredTarget: null,
          locatorOpen: false,
          hardwareModalOpen: false,
          projectorModalOpen: false,
          acModalOpen: false,
          lecturerModal: null,
          activeEmote: null,
        }),

      spectateWorkstation: (pcId) =>
        set({
          interactionMode: 'TRANSITIONING',
          focusedWorkstationId: pcId,
          isSpectating: true,
          whiteboardFocused: false,
          lecturerSeated: false,
          isFocusMode: false,
          hoveredTarget: null,
          locatorOpen: false,
          hardwareModalOpen: false,
          projectorModalOpen: false,
          acModalOpen: false,
          lecturerModal: null,
        }),

      finishTransitionToWorkstation: () => {
        if (get().focusedWorkstationId) {
          set({ interactionMode: 'WORKSTATION' });
        }
      },

      enterFocusMode: () => {
        if (get().interactionMode === 'WORKSTATION' && get().focusedWorkstationId) {
          set({ isFocusMode: true });
        }
      },

      exitFocusMode: () => set({ isFocusMode: false }),

      leaveWorkstation: () =>
        set({
          interactionMode: 'TRANSITIONING',
          isFocusMode: false,
          hardwareModalOpen: false,
          hoveredTarget: null,
        }),

      focusWhiteboard: () =>
        set({
          interactionMode: 'TRANSITIONING',
          focusedWorkstationId: null,
          isSpectating: false,
          whiteboardFocused: true,
          lecturerSeated: false,
          isFocusMode: false,
          hoveredTarget: null,
          activeEmote: null,
          locatorOpen: false,
          hardwareModalOpen: false,
          projectorModalOpen: false,
          acModalOpen: false,
          lecturerModal: null,
        }),

      finishTransitionToWhiteboard: () => {
        if (get().whiteboardFocused) {
          set({ interactionMode: 'WHITEBOARD' });
        }
      },

      leaveWhiteboard: () =>
        set({
          interactionMode: 'TRANSITIONING',
          whiteboardFocused: false,
          hoveredTarget: null,
        }),

      setWhiteboardTool: (tool) => set({ whiteboardTool: tool }),

      setWhiteboardColor: (color) => set({ whiteboardColor: color, whiteboardTool: 'MARKER' }),

      setWhiteboardBrushSize: (size) => set({ whiteboardBrushSize: size }),

      setProjectorModalOpen: (open) => set({ projectorModalOpen: open }),

      setProjectorPoweredOn: (on) => set({ projectorPoweredOn: on }),

      setProjectorVideo: (url, videoId) =>
        set((s) => ({
          projectorYoutubeUrl: url,
          projectorVideoId: videoId,
          projectorPoweredOn: videoId !== null ? true : s.projectorPoweredOn,
          projectorStartedAt: videoId !== null ? Date.now() : null,
        })),

      applyRemoteProjectorState: (proj) =>
        set({
          projectorPoweredOn: proj.poweredOn,
          projectorYoutubeUrl: proj.youtubeUrl ?? '',
          projectorVideoId: proj.videoId ?? null,
          projectorBrightness:
            typeof proj.brightness === 'number' && Number.isFinite(proj.brightness)
              ? proj.brightness
              : 0.95,
          projectorStartedAt: proj.videoId ? (proj.startedAt ?? Date.now()) : null,
        }),

      setProjectorMuted: (muted) =>
        set((s) => ({
          projectorMuted: muted,
          projectorVolume: !muted && s.projectorVolume === 0 ? 50 : s.projectorVolume,
        })),

      setProjectorVolume: (volume) => {
        const clamped = Math.min(100, Math.max(0, Math.round(volume)));
        set({
          projectorVolume: clamped,
          projectorMuted: clamped === 0,
        });
      },

      setProjectorBrightness: (brightness) => set({ projectorBrightness: brightness }),

      setCeilingLightsOn: (on) => set({ ceilingLightsOn: on }),

      toggleCeilingLights: () => set((s) => ({ ceilingLightsOn: !s.ceilingLightsOn })),

      setMainPowerOn: (on) => set({ mainPowerOn: on }),

      setAcPoweredOn: (on) => set({ acPoweredOn: on }),

      setAcTemperature: (temp) =>
        set({ acTemperature: Math.min(28, Math.max(16, Math.round(temp))) }),

      setAcSwingOn: (on) => set({ acSwingOn: on }),

      setAcModalOpen: (open) => set({ acModalOpen: open }),

      setGlassDoorOpen: (open) =>
        set((s) => (s.glassDoorLocked && open ? s : { glassDoorOpen: open })),

      setGlassDoorLocked: (locked) =>
        set((s) => ({
          glassDoorLocked: locked,
          glassDoorOpen: locked ? false : s.glassDoorOpen,
        })),

      setServerRackDoorOpen: (open) => set({ serverRackDoorOpen: open }),

      setLabNetworkOnline: (online) => set({ labNetworkOnline: online }),

      setCabinetDoorOpen: (open) => set({ cabinetDoorOpen: open }),

      pickupCabinetItem: (item) =>
        set((s) => {
          const nextTaken = { ...s.cabinetItemsTaken };
          if (s.heldCabinetItem) {
            nextTaken[s.heldCabinetItem] = false;
          }
          nextTaken[item] = true;
          return {
            heldUsbPcId: null,
            heldAcRemote: false,
            heldCabinetItem: item,
            cabinetItemsTaken: nextTaken,
          };
        }),

      returnCabinetItem: () =>
        set((s) => {
          if (!s.heldCabinetItem) return s;
          return {
            heldCabinetItem: null,
            cabinetItemsTaken: {
              ...s.cabinetItemsTaken,
              [s.heldCabinetItem]: false,
            },
          };
        }),

      consumeHeldCabinetItem: () => set({ heldCabinetItem: null }),

      pickupAcRemote: () =>
        set((s) => {
          const nextTaken = s.heldCabinetItem
            ? { ...s.cabinetItemsTaken, [s.heldCabinetItem]: false }
            : s.cabinetItemsTaken;
          return {
            heldUsbPcId: null,
            heldCabinetItem: null,
            cabinetItemsTaken: nextTaken,
            heldAcRemote: true,
            heldBetuahFood: null,
            betuahFoodBitesLeft: 0,
          };
        }),

      returnAcRemote: () => set({ heldAcRemote: false }),

      focusLecturerSeat: () =>
        set({
          interactionMode: 'TRANSITIONING',
          focusedWorkstationId: null,
          isSpectating: false,
          whiteboardFocused: false,
          lecturerSeated: true,
          isFocusMode: false,
          hoveredTarget: null,
          locatorOpen: false,
          hardwareModalOpen: false,
          projectorModalOpen: false,
          acModalOpen: false,
          lecturerModal: null,
        }),

      finishTransitionToLecturerSeat: () => {
        if (get().lecturerSeated) {
          set({ interactionMode: 'LECTURER_SEAT' });
        }
      },

      leaveLecturerSeat: () =>
        set({
          interactionMode: 'TRANSITIONING',
          lecturerSeated: false,
          lecturerModal: null,
          hoveredTarget: null,
        }),

      setLecturerModal: (modal) => set({ lecturerModal: modal }),

      setActiveAnnouncement: (ann) => set({ activeAnnouncement: ann }),

      setSharedPartitionChallenge: (challenge) => set({ sharedPartitionChallenge: challenge }),

      setPartitionCompleted: (pcId, completed) =>
        set((s) => ({
          partitionCompletedByPc: {
            ...s.partitionCompletedByPc,
            [pcId]: completed,
          },
        })),

      applyRemoteRoomEnvironment: (env) =>
        set((s) => {
          const nextClubLocked =
            typeof env.betuahClubDoorLocked === 'boolean'
              ? env.betuahClubDoorLocked
              : s.betuahClubDoorLocked;
          const nextClubOpen = nextClubLocked
            ? false
            : typeof env.betuahClubDoorOpen === 'boolean'
              ? env.betuahClubDoorOpen
              : s.betuahClubDoorOpen;
          const chCount = BETUAH_TV_CHANNELS.length;
          const nextTvChannel =
            typeof env.betuahTvChannelIndex === 'number' && Number.isFinite(env.betuahTvChannelIndex)
              ? ((Math.round(env.betuahTvChannelIndex) % chCount) + chCount) % chCount
              : s.betuahTvChannelIndex;

          return {
            ...(typeof env.mainPowerOn === 'boolean' ? { mainPowerOn: env.mainPowerOn } : {}),
            ...(typeof env.ceilingLightsOn === 'boolean'
              ? { ceilingLightsOn: env.ceilingLightsOn }
              : {}),
            ...(typeof env.acPoweredOn === 'boolean' ? { acPoweredOn: env.acPoweredOn } : {}),
            ...(typeof env.acTemperature === 'number'
              ? { acTemperature: Math.min(28, Math.max(16, Math.round(env.acTemperature))) }
              : {}),
            ...(typeof env.acSwingOn === 'boolean' ? { acSwingOn: env.acSwingOn } : {}),
            ...(typeof env.glassDoorOpen === 'boolean' ? { glassDoorOpen: env.glassDoorOpen } : {}),
            ...(typeof env.glassDoorLocked === 'boolean'
              ? { glassDoorLocked: env.glassDoorLocked }
              : {}),
            ...(typeof env.serverRackDoorOpen === 'boolean'
              ? { serverRackDoorOpen: env.serverRackDoorOpen }
              : {}),
            ...(typeof env.labNetworkOnline === 'boolean'
              ? { labNetworkOnline: env.labNetworkOnline }
              : {}),
            ...(typeof env.cabinetDoorOpen === 'boolean'
              ? { cabinetDoorOpen: env.cabinetDoorOpen }
              : {}),
            ...(env.cabinetItemsTaken
              ? { cabinetItemsTaken: { ...s.cabinetItemsTaken, ...env.cabinetItemsTaken } }
              : {}),
            ...(typeof env.betuahWcDoorOpen === 'boolean'
              ? { betuahWcDoorOpen: env.betuahWcDoorOpen }
              : {}),
            ...(typeof env.betuahClubDoorLocked === 'boolean' ||
            typeof env.betuahClubDoorOpen === 'boolean'
              ? {
                  betuahClubDoorLocked: nextClubLocked,
                  betuahClubDoorOpen: nextClubOpen,
                }
              : {}),
            ...(typeof env.betuahClubTrackId === 'string'
              ? { betuahClubTrackId: env.betuahClubTrackId }
              : {}),
            ...(env.betuahClubTrackSrc === null || typeof env.betuahClubTrackSrc === 'string'
              ? { betuahClubTrackSrc: env.betuahClubTrackSrc }
              : {}),
            ...(typeof env.betuahClubTrackTitle === 'string'
              ? { betuahClubTrackTitle: env.betuahClubTrackTitle }
              : {}),
            ...(typeof env.betuahClubMusicPlaying === 'boolean'
              ? { betuahClubMusicPlaying: env.betuahClubMusicPlaying }
              : {}),
            ...(typeof env.betuahClubTrackStartedAt === 'number' &&
            Number.isFinite(env.betuahClubTrackStartedAt)
              ? { betuahClubTrackStartedAt: env.betuahClubTrackStartedAt }
              : {}),
            ...(typeof env.betuahTvPoweredOn === 'boolean'
              ? { betuahTvPoweredOn: env.betuahTvPoweredOn }
              : {}),
            ...(typeof env.betuahTvChannelIndex === 'number'
              ? { betuahTvChannelIndex: nextTvChannel }
              : {}),
            ...(env.betuahTvMode === 'CHANNEL' ||
            env.betuahTvMode === 'YOUTUBE' ||
            env.betuahTvMode === 'VIDEO'
              ? {
                  betuahTvMode:
                    env.betuahTvMode === 'VIDEO' && !sanitizeDirectVideoUrl(env.betuahTvVideoSrc ?? '')
                      ? s.betuahTvMode
                      : env.betuahTvMode,
                }
              : {}),
            ...(typeof env.betuahTvMediaUrl === 'string'
              ? { betuahTvMediaUrl: env.betuahTvMediaUrl.slice(0, 2048) }
              : {}),
            ...(env.betuahTvMediaId !== undefined
              ? { betuahTvMediaId: env.betuahTvMediaId }
              : {}),
            ...(env.betuahTvVideoSrc !== undefined
              ? {
                  betuahTvVideoSrc:
                    env.betuahTvVideoSrc === null
                      ? null
                      : sanitizeDirectVideoUrl(env.betuahTvVideoSrc) ?? s.betuahTvVideoSrc,
                }
              : {}),
            ...(typeof env.betuahTvMediaTitle === 'string'
              ? { betuahTvMediaTitle: env.betuahTvMediaTitle.slice(0, 80) }
              : {}),
            ...(env.betuahTvStartedAt !== undefined
              ? { betuahTvStartedAt: env.betuahTvStartedAt }
              : {}),
            ...(env.betuahFansOn
              ? { betuahFansOn: { ...s.betuahFansOn, ...env.betuahFansOn } }
              : {}),
          };
        }),

      finishTransitionToRoaming: () =>
        set({
          interactionMode: 'ROAMING',
          focusedWorkstationId: null,
          isSpectating: false,
          whiteboardFocused: false,
          lecturerSeated: false,
          betuahSeatPose: null,
          lecturerModal: null,
          isFocusMode: false,
          hardwareModalOpen: false,
          acModalOpen: false,
        }),

      setPointerLocked: (locked) => set({ pointerLocked: locked }),

      setHoveredTarget: (target) => {
        const prev = get().hoveredTarget;
        if (
          prev?.pcId === target?.pcId &&
          prev?.part === target?.part &&
          prev?.actionHint === target?.actionHint
        ) {
          return;
        }
        set({ hoveredTarget: target });
      },

      setLocatorOpen: (open) => set({ locatorOpen: open }),

      setHardwareModalOpen: (open) => set({ hardwareModalOpen: open }),

      requestApproachWorkstation: (pcId) =>
        set((s) => ({
          interactionMode: 'ROAMING',
          focusedWorkstationId: null,
          isSpectating: false,
          isFocusMode: false,
          locatorOpen: false,
          hardwareModalOpen: false,
          teleportRequest: { pcId, seq: (s.teleportRequest?.seq ?? 0) + 1 },
        })),

      teleportToLocation: (target) =>
        set((s) => ({
          activeLocation: target,
          locationChangeSeq: s.locationChangeSeq + 1,
          nearExitPortal: false,
          betuahFloor: 1,
          betuahInClub: false,
          betuahDjModalOpen: false,
          betuahSeatPose: null,
          interactionMode: 'ROAMING',
          focusedWorkstationId: null,
          isSpectating: false,
          isFocusMode: false,
          locatorOpen: false,
          hardwareModalOpen: false,
          lecturerModal: null,
          projectorModalOpen: false,
          hoveredTarget: null,
        })),

      setNearExitPortal: (near) =>
        set((s) => (s.nearExitPortal === near ? s : { nearExitPortal: near })),

      setBetuahFloor: (floor) =>
        set((s) => (s.betuahFloor === floor ? s : { betuahFloor: floor })),

      setBetuahWcDoorOpen: (open) => set({ betuahWcDoorOpen: open }),

      setBetuahClubDoorState: (locked, open) =>
        set({ betuahClubDoorLocked: locked, betuahClubDoorOpen: locked ? false : open }),

      setBetuahInClub: (inClub) =>
        set((s) => (s.betuahInClub === inClub ? s : { betuahInClub: inClub })),

      setBetuahDjModalOpen: (open) => set({ betuahDjModalOpen: open }),

      setBetuahClubTrack: (track) =>
        set({
          betuahClubTrackId: track.id,
          betuahClubTrackSrc: track.src,
          betuahClubTrackTitle: track.title,
          betuahClubTrackStartedAt: track.startedAt,
          betuahClubMusicPlaying: track.playing ?? true,
        }),

      setBetuahClubMusicPlaying: (playing, startedAt) =>
        set({
          betuahClubMusicPlaying: playing,
          ...(typeof startedAt === 'number' ? { betuahClubTrackStartedAt: startedAt } : {}),
        }),

      setBetuahTvPoweredOn: (on) => set({ betuahTvPoweredOn: on }),

      toggleBetuahTvPower: () => set((s) => ({ betuahTvPoweredOn: !s.betuahTvPoweredOn })),

      nextBetuahTvChannel: () =>
        set((s) => ({
          betuahTvPoweredOn: true,
          betuahTvMode: 'CHANNEL',
          betuahTvChannelIndex: (s.betuahTvChannelIndex + 1) % BETUAH_TV_CHANNELS.length,
        })),

      prevBetuahTvChannel: () =>
        set((s) => ({
          betuahTvPoweredOn: true,
          betuahTvMode: 'CHANNEL',
          betuahTvChannelIndex:
            (s.betuahTvChannelIndex - 1 + BETUAH_TV_CHANNELS.length) % BETUAH_TV_CHANNELS.length,
        })),

      selectBetuahTvChannel: (index) =>
        set({
          betuahTvPoweredOn: true,
          betuahTvMode: 'CHANNEL',
          betuahTvChannelIndex:
            ((Math.round(index) % BETUAH_TV_CHANNELS.length) + BETUAH_TV_CHANNELS.length) %
            BETUAH_TV_CHANNELS.length,
        }),

      setBetuahTvMuted: (muted) => set({ betuahTvMuted: muted }),

      setBetuahTvVolume: (volume) =>
        set((s) => {
          const clamped = Math.max(0, Math.min(100, Math.round(volume)));
          return {
            betuahTvVolume: clamped,
            betuahTvMuted: clamped === 0 ? true : s.betuahTvMuted && clamped > 0 ? false : s.betuahTvMuted,
          };
        }),

      setBetuahTvModalOpen: (open) => set({ betuahTvModalOpen: open }),

      setBetuahTvYoutubeMedia: (url, mediaId, title = '') =>
        set({
          betuahTvPoweredOn: true,
          betuahTvMode: 'YOUTUBE',
          betuahTvMediaUrl: url.trim(),
          betuahTvMediaId: mediaId,
          betuahTvMediaTitle: title.trim() || 'YouTube / Kick',
          betuahTvStartedAt: Date.now(),
        }),

      setBetuahTvVideoMedia: (src, title = '') =>
        set({
          betuahTvPoweredOn: true,
          betuahTvMode: 'VIDEO',
          betuahTvVideoSrc: src,
          betuahTvMediaTitle: title.trim() || 'Video TV',
          betuahTvStartedAt: Date.now(),
        }),

      toggleBetuahFan: (fanId) =>
        set((s) => ({
          betuahFansOn: {
            ...s.betuahFansOn,
            [fanId]: !(s.betuahFansOn[fanId] ?? true),
          },
        })),

      setBetuahFanOn: (fanId, on) =>
        set((s) =>
          s.betuahFansOn[fanId] === on
            ? s
            : { betuahFansOn: { ...s.betuahFansOn, [fanId]: on } }
        ),

      sitAtBetuahChair: (pose) =>
        set({
          interactionMode: 'TRANSITIONING',
          focusedWorkstationId: null,
          isSpectating: false,
          whiteboardFocused: false,
          lecturerSeated: false,
          betuahSeatPose: pose,
          betuahFloor: pose.floor,
          isFocusMode: false,
          hoveredTarget: null,
          locatorOpen: false,
          hardwareModalOpen: false,
          projectorModalOpen: false,
          acModalOpen: false,
          lecturerModal: null,
        }),

      finishTransitionToBetuahSeat: () => {
        if (get().betuahSeatPose !== null) {
          set({ interactionMode: 'BETUAH_SEAT' });
        }
      },

      leaveBetuahSeat: () =>
        set({
          interactionMode: 'TRANSITIONING',
          betuahSeatPose: null,
          hoveredTarget: null,
        }),

      setBetuahCashierModalOpen: (open) => set({ betuahCashierModalOpen: open }),

      setBetuahFridgeModalOpen: (open) => set({ betuahFridgeModalOpen: open }),

      orderBetuahFood: (item) =>
        set((s) => {
          const spec = getBetuahMenuItem(item);
          const nextTaken = s.heldCabinetItem
            ? { ...s.cabinetItemsTaken, [s.heldCabinetItem]: false }
            : s.cabinetItemsTaken;
          const seq = (s.betuahFoodToast?.seq ?? 0) + 1;
          return {
            betuahCashierModalOpen: false,
            betuahFridgeModalOpen: false,
            heldBetuahFood: item,
            betuahFoodBitesLeft: spec?.bites ?? 4,
            betuahFoodToast: {
              text: `${spec?.name ?? 'Pesanan'} siap! Tekan F untuk ${spec?.isDrink ? 'minum' : 'makan'} atau taruh di meja.`,
              seq,
            },
            heldUsbPcId: null,
            heldCabinetItem: null,
            heldAcRemote: false,
            cabinetItemsTaken: nextTaken,
          };
        }),

      takeFridgeDrink: (item) =>
        set((s) => {
          const spec = getBetuahMenuItem(item);
          const nextTaken = s.heldCabinetItem
            ? { ...s.cabinetItemsTaken, [s.heldCabinetItem]: false }
            : s.cabinetItemsTaken;
          const seq = (s.betuahFoodToast?.seq ?? 0) + 1;
          return {
            betuahFridgeModalOpen: false,
            betuahCashierModalOpen: false,
            heldBetuahFood: item,
            betuahFoodBitesLeft: spec?.bites ?? 4,
            betuahFoodToast: {
              text: `Mengambil ${spec?.name ?? 'minuman dingin'} dari kulkas Betuah.`,
              seq,
            },
            heldUsbPcId: null,
            heldCabinetItem: null,
            heldAcRemote: false,
            cabinetItemsTaken: nextTaken,
          };
        }),

      consumeBetuahFoodBite: () =>
        set((s) => {
          if (!s.heldBetuahFood) return s;
          const spec = getBetuahMenuItem(s.heldBetuahFood);
          const nextBites = Math.max(0, s.betuahFoodBitesLeft - 1);
          const seq = (s.betuahFoodToast?.seq ?? 0) + 1;
          if (nextBites <= 0) {
            return {
              heldBetuahFood: null,
              betuahFoodBitesLeft: 0,
              betuahFoodToast: {
                text: spec?.isDrink
                  ? `${spec.shortLabel} habis! Segar kembali.`
                  : `${spec?.shortLabel ?? 'Makanan'} habis! Kenyang & siap lanjut praktikum.`,
                seq,
              },
            };
          }
          return {
            betuahFoodBitesLeft: nextBites,
            betuahFoodToast: {
              text: spec?.isDrink
                ? `Meneguk ${spec.shortLabel} dingin (${nextBites}/${spec.bites})`
                : `Menyantap ${spec?.shortLabel ?? 'makanan'} (${nextBites}/${spec?.bites ?? 4})`,
              seq,
            },
          };
        }),

      eatPlacedBetuahFood: (placedId) =>
        set((s) => {
          const target = s.placedBetuahFoods.find((p) => p.id === placedId);
          if (!target) return s;
          const spec = getBetuahMenuItem(target.item);
          const nextBites = Math.max(0, (target.bitesLeft ?? spec?.bites ?? 4) - 1);
          const seq = (s.betuahFoodToast?.seq ?? 0) + 1;
          if (nextBites <= 0) {
            return {
              placedBetuahFoods: s.placedBetuahFoods.filter((p) => p.id !== placedId),
              betuahFoodToast: {
                text: spec?.isDrink
                  ? `${spec.shortLabel} di meja habis! Segar kembali.`
                  : `${spec?.shortLabel ?? 'Makanan'} di meja habis! Kenyang & siap lanjut praktikum.`,
                seq,
              },
            };
          }
          return {
            placedBetuahFoods: s.placedBetuahFoods.map((p) =>
              p.id === placedId ? { ...p, bitesLeft: nextBites } : p
            ),
            betuahFoodToast: {
              text: spec?.isDrink
                ? `Minum ${spec.shortLabel} di meja (${nextBites}/${spec.bites})`
                : `Makan ${spec?.shortLabel ?? 'makanan'} di meja (${nextBites}/${spec?.bites ?? 4})`,
              seq,
            },
          };
        }),

      clearHeldBetuahFood: () => set({ heldBetuahFood: null, betuahFoodBitesLeft: 0 }),

      clearBetuahFoodToast: () => set({ betuahFoodToast: null }),

      placeHeldBetuahFood: (pose) =>
        set((s) => {
          if (!s.heldBetuahFood) return s;
          const spec = getBetuahMenuItem(s.heldBetuahFood);
          const entry: PlacedBetuahFoodItem = {
            id: `food-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
            item: s.heldBetuahFood,
            x: pose.x,
            y: pose.y,
            z: pose.z,
            yaw: pose.yaw,
            bitesLeft: Math.max(1, s.betuahFoodBitesLeft || spec?.bites || 4),
          };
          const seq = (s.betuahFoodToast?.seq ?? 0) + 1;
          return {
            heldBetuahFood: null,
            betuahFoodBitesLeft: 0,
            placedBetuahFoods: [...s.placedBetuahFoods, entry].slice(-16),
            betuahFoodToast: {
              text: `${spec?.shortLabel ?? 'Pesanan'} ditaruh di meja. Klik lagi untuk makan/minum di tempat!`,
              seq,
            },
          };
        }),

      addPlacedBetuahFood: (entry) =>
        set((s) => ({
          placedBetuahFoods: [...s.placedBetuahFoods, entry].slice(-16),
        })),

      pickupUsb: (pcId) =>
        set((s) => {
          const nextTaken = s.heldCabinetItem
            ? { ...s.cabinetItemsTaken, [s.heldCabinetItem]: false }
            : s.cabinetItemsTaken;
          return {
            heldUsbPcId: pcId,
            heldCabinetItem: null,
            heldAcRemote: false,
            heldBetuahFood: null,
            betuahFoodBitesLeft: 0,
            cabinetItemsTaken: nextTaken,
          };
        }),

      clearHeldUsb: () => set({ heldUsbPcId: null }),

      setMobilePcKeyboardOpen: (open) => set({ mobilePcKeyboardOpen: open }),

      setChatOpen: (open) => set({ chatOpen: open }),

      toggleChat: () => set((s) => ({ chatOpen: !s.chatOpen })),

      setActiveEmote: (emote) => set({ activeEmote: emote }),

      toggleEmote: (emote) =>
        set((s) => ({ activeEmote: s.activeEmote === emote ? null : emote })),

      updateSettings: (partial) => set((s) => ({ ...s, ...partial })),

      resetLabSession: () =>
        set({
          interactionMode: 'START',
          focusedWorkstationId: null,
          isSpectating: false,
          whiteboardFocused: false,
          lecturerSeated: false,
          lecturerModal: null,
          isFocusMode: false,
          pointerLocked: false,
          hoveredTarget: null,
          locatorOpen: false,
          hardwareModalOpen: false,
          teleportRequest: null,
          heldUsbPcId: null,
          whiteboardTool: 'MARKER',
          whiteboardColor: '#111827',
          whiteboardBrushSize: 'MD',
          projectorModalOpen: false,
          projectorPoweredOn: true,
          projectorYoutubeUrl: '',
          projectorVideoId: null,
          projectorStartedAt: null,
          projectorMuted: false,
          projectorVolume: 80,
          projectorBrightness: 0.95,
          ceilingLightsOn: true,
          mainPowerOn: true,
          acPoweredOn: true,
          acTemperature: 22,
          acSwingOn: true,
          acModalOpen: false,
          glassDoorOpen: false,
          glassDoorLocked: false,
          serverRackDoorOpen: false,
          labNetworkOnline: true,
          cabinetDoorOpen: false,
          cabinetItemsTaken: { ...DEFAULT_CABINET_ITEMS_TAKEN },
          heldCabinetItem: null,
          heldAcRemote: false,
          activeAnnouncement: null,
          sharedPartitionChallenge: null,
          partitionCompletedByPc: {},
          activeLocation: 'LAB',
          locationChangeSeq: 0,
          nearExitPortal: false,
          betuahFloor: 1,
          betuahWcDoorOpen: false,
          betuahClubDoorLocked: true,
          betuahClubDoorOpen: false,
          betuahInClub: false,
          betuahDjModalOpen: false,
          betuahClubTrackId: 'builtin-deephouse',
          betuahClubTrackSrc: null,
          betuahClubTrackTitle: 'Deep House 126 BPM (Built-in)',
          betuahClubMusicPlaying: true,
          betuahClubTrackStartedAt: 0,
          betuahTvPoweredOn: false,
          betuahTvChannelIndex: 0,
          betuahTvMuted: false,
          betuahTvVolume: 80,
          betuahTvModalOpen: false,
          betuahTvMode: 'CHANNEL',
          betuahTvMediaUrl: '',
          betuahTvMediaId: null,
          betuahTvVideoSrc: null,
          betuahTvMediaTitle: '',
          betuahTvStartedAt: null,
          betuahFansOn: { ...DEFAULT_BETUAH_FANS_ON },
          betuahSeatPose: null,
          betuahCashierModalOpen: false,
          betuahFridgeModalOpen: false,
          heldBetuahFood: null,
          betuahFoodBitesLeft: 0,
          placedBetuahFoods: [],
          betuahFoodToast: null,
          mobilePcKeyboardOpen: true,
          chatOpen: false,
          activeEmote: null,
          touchControlsMode: 'AUTO',
        }),
    }),
    {
      name: LAB_SETTINGS_STORAGE_KEY,
      version: 1,
      partialize: (s) => ({
        mouseSensitivity: s.mouseSensitivity,
        moveSpeed: s.moveSpeed,
        graphicsQuality: s.graphicsQuality,
        audioVolume: s.audioVolume,
        audioMuted: s.audioMuted,
        touchControlsMode: s.touchControlsMode,
      }),
    }
  )
);
