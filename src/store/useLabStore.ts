import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type {
  WhiteboardBrushSize,
  WhiteboardColor,
  WhiteboardTool,
} from '../lab3d/WhiteboardCanvas';
import type { WorkstationId } from './workstationRegistry';

export type { WhiteboardBrushSize, WhiteboardColor, WhiteboardTool };

export type LabInteractionMode =
  | 'START'
  | 'ROAMING'
  | 'TRANSITIONING'
  | 'WORKSTATION'
  | 'WHITEBOARD'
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
  | 'PROJECTOR';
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
  finishTransitionToRoaming: () => void;
  setPointerLocked: (locked: boolean) => void;
  setHoveredTarget: (target: HoveredTarget | null) => void;
  setLocatorOpen: (open: boolean) => void;
  setHardwareModalOpen: (open: boolean) => void;
  requestApproachWorkstation: (pcId: WorkstationId) => void;
  pickupUsb: (pcId: WorkstationId) => void;
  clearHeldUsb: () => void;
  updateSettings: (partial: Partial<LabSettings>) => void;
  resetLabSession: () => void;
}

export type LabStore = LabStoreState & LabStoreActions;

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
          isFocusMode: false,
          locatorOpen: false,
          hardwareModalOpen: false,
        }),

      pauseLab: () =>
        set({
          interactionMode: 'PAUSED',
          isFocusMode: false,
          pointerLocked: false,
          hoveredTarget: null,
          projectorModalOpen: false,
        }),

      focusWorkstation: (pcId) =>
        set({
          interactionMode: 'TRANSITIONING',
          focusedWorkstationId: pcId,
          isSpectating: false,
          whiteboardFocused: false,
          isFocusMode: false,
          hoveredTarget: null,
          locatorOpen: false,
          hardwareModalOpen: false,
          projectorModalOpen: false,
        }),

      spectateWorkstation: (pcId) =>
        set({
          interactionMode: 'TRANSITIONING',
          focusedWorkstationId: pcId,
          isSpectating: true,
          whiteboardFocused: false,
          isFocusMode: false,
          hoveredTarget: null,
          locatorOpen: false,
          hardwareModalOpen: false,
          projectorModalOpen: false,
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
          isFocusMode: false,
          hoveredTarget: null,
          locatorOpen: false,
          hardwareModalOpen: false,
          projectorModalOpen: false,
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

      finishTransitionToRoaming: () =>
        set({
          interactionMode: 'ROAMING',
          focusedWorkstationId: null,
          isSpectating: false,
          whiteboardFocused: false,
          isFocusMode: false,
          hardwareModalOpen: false,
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

      pickupUsb: (pcId) => set({ heldUsbPcId: pcId }),

      clearHeldUsb: () => set({ heldUsbPcId: null }),

      updateSettings: (partial) => set((s) => ({ ...s, ...partial })),

      resetLabSession: () =>
        set({
          interactionMode: 'START',
          focusedWorkstationId: null,
          isSpectating: false,
          whiteboardFocused: false,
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
