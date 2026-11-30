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
import { BETUAH_TV_CHANNELS } from '../lab3d/betuahTvChannels';

export type { WhiteboardBrushSize, WhiteboardColor, WhiteboardTool };

export type CabinetItemId = 'SPARE_USB' | 'SCREWDRIVER' | 'MARKER' | 'LAN_CABLE';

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

export type LabInteractionMode =
  | 'START'
  | 'ROAMING'
  | 'TRANSITIONING'
  | 'WORKSTATION'
  | 'WHITEBOARD'
  | 'LECTURER_SEAT'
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
  | 'BETUAH_TV';
export type GraphicsQuality = 'LOW' | 'MEDIUM' | 'HIGH';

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
  betuahTvPoweredOn: boolean;
  betuahTvChannelIndex: number;
  betuahTvMuted: boolean;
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
  setBetuahTvPoweredOn: (on: boolean) => void;
  toggleBetuahTvPower: () => void;
  nextBetuahTvChannel: () => void;
  prevBetuahTvChannel: () => void;
  setBetuahTvMuted: (muted: boolean) => void;
  pickupUsb: (pcId: WorkstationId) => void;
  clearHeldUsb: () => void;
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
      betuahTvPoweredOn: false,
      betuahTvChannelIndex: 0,
      betuahTvMuted: false,

      mouseSensitivity: 1.0,
      moveSpeed: 1.0,
      graphicsQuality: 'MEDIUM',
      audioVolume: 0.45,
      audioMuted: false,

      startRoaming: () =>
        set({
          interactionMode: 'ROAMING',
          focusedWorkstationId: null,
          isSpectating: false,
          whiteboardFocused: false,
          lecturerSeated: false,
          isFocusMode: false,
          locatorOpen: false,
          hardwareModalOpen: false,
          acModalOpen: false,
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
          lecturerModal: null,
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

      setProjectorMuted: (muted) => set({ projectorMuted: muted }),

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
        set((s) => ({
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
        })),

      finishTransitionToRoaming: () =>
        set({
          interactionMode: 'ROAMING',
          focusedWorkstationId: null,
          isSpectating: false,
          whiteboardFocused: false,
          lecturerSeated: false,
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
          interactionMode: 'ROAMING',
          focusedWorkstationId: null,
          isSpectating: false,
          isFocusMode: false,
          locatorOpen: false,
          hardwareModalOpen: false,
          lecturerModal: null,
          projectorModalOpen: false,
          hoveredPart: null,
          hoveredPcId: null,
        })),

      setNearExitPortal: (near) =>
        set((s) => (s.nearExitPortal === near ? s : { nearExitPortal: near })),

      setBetuahFloor: (floor) =>
        set((s) => (s.betuahFloor === floor ? s : { betuahFloor: floor })),

      setBetuahWcDoorOpen: (open) => set({ betuahWcDoorOpen: open }),

      setBetuahTvPoweredOn: (on) => set({ betuahTvPoweredOn: on }),

      toggleBetuahTvPower: () => set((s) => ({ betuahTvPoweredOn: !s.betuahTvPoweredOn })),

      nextBetuahTvChannel: () =>
        set((s) => ({
          betuahTvPoweredOn: true,
          betuahTvChannelIndex: (s.betuahTvChannelIndex + 1) % BETUAH_TV_CHANNELS.length,
        })),

      prevBetuahTvChannel: () =>
        set((s) => ({
          betuahTvPoweredOn: true,
          betuahTvChannelIndex:
            (s.betuahTvChannelIndex - 1 + BETUAH_TV_CHANNELS.length) % BETUAH_TV_CHANNELS.length,
        })),

      setBetuahTvMuted: (muted) => set({ betuahTvMuted: muted }),

      pickupUsb: (pcId) =>
        set((s) => {
          const nextTaken = s.heldCabinetItem
            ? { ...s.cabinetItemsTaken, [s.heldCabinetItem]: false }
            : s.cabinetItemsTaken;
          return {
            heldUsbPcId: pcId,
            heldCabinetItem: null,
            heldAcRemote: false,
            cabinetItemsTaken: nextTaken,
          };
        }),

      clearHeldUsb: () => set({ heldUsbPcId: null }),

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
          betuahTvPoweredOn: false,
          betuahTvChannelIndex: 0,
          betuahTvMuted: false,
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
      }),
    }
  )
);
