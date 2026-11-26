import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { WorkstationId } from './workstationRegistry';

export type LabInteractionMode = 'START' | 'ROAMING' | 'TRANSITIONING' | 'WORKSTATION' | 'PAUSED';
export type InteractablePart =
  | 'MONITOR'
  | 'TOWER'
  | 'POWER_BUTTON'
  | 'USB_PORT'
  | 'RESET_BUTTON'
  | 'DESK_USB'
  | 'DESK_USB_DROP';
export type GraphicsQuality = 'LOW' | 'MEDIUM' | 'HIGH';

export interface HoveredTarget {
  pcId: WorkstationId;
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
  isFocusMode: boolean;
  pointerLocked: boolean;
  hoveredTarget: HoveredTarget | null;
  locatorOpen: boolean;
  hardwareModalOpen: boolean;
  teleportRequest: { pcId: WorkstationId; seq: number } | null;
  heldUsbPcId: WorkstationId | null;
}

export interface LabStoreActions {
  startRoaming: () => void;
  pauseLab: () => void;
  focusWorkstation: (pcId: WorkstationId) => void;
  finishTransitionToWorkstation: () => void;
  enterFocusMode: () => void;
  exitFocusMode: () => void;
  leaveWorkstation: () => void;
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
      isFocusMode: false,
      pointerLocked: false,
      hoveredTarget: null,
      locatorOpen: false,
      hardwareModalOpen: false,
      teleportRequest: null,
      heldUsbPcId: null,

      mouseSensitivity: 1.0,
      moveSpeed: 1.0,
      graphicsQuality: 'MEDIUM',
      audioVolume: 0.45,
      audioMuted: false,

      startRoaming: () =>
        set({
          interactionMode: 'ROAMING',
          focusedWorkstationId: null,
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
        }),

      focusWorkstation: (pcId) =>
        set({
          interactionMode: 'TRANSITIONING',
          focusedWorkstationId: pcId,
          isFocusMode: false,
          hoveredTarget: null,
          locatorOpen: false,
          hardwareModalOpen: false,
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

      finishTransitionToRoaming: () =>
        set({
          interactionMode: 'ROAMING',
          focusedWorkstationId: null,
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
          isFocusMode: false,
          pointerLocked: false,
          hoveredTarget: null,
          locatorOpen: false,
          hardwareModalOpen: false,
          teleportRequest: null,
          heldUsbPcId: null,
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
