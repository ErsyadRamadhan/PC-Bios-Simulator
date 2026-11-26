import { create } from 'zustand';
import { persist, subscribeWithSelector } from 'zustand/middleware';
import {
  applyDiskTestScenario,
  createDefaultDisks,
  createPartitionInUnallocated,
  deletePartitionFromDisk,
  extendPartitionOnDisk,
  finalizeWindowsInstallationOnDisk,
  formatPartitionOnDisk,
  getInstalledWindowsDisk,
  prepareDiskForInstallation,
  syncInstalledUsernameFiles,
  validateInstalledWindowsBoot,
} from '../engine/diskEngine';
import {
  createDefaultBiosConfig,
  createDefaultConnections,
  createDefaultHardware,
  createDefaultInstallerState,
  createDefaultInstallStages,
  createDefaultOobeState,
  isDiskPhysicallyConnected,
  validateProductKeyFormat,
} from '../engine/hardware';
import { resolveHydratedState, validateTransition } from '../engine/stateMachine';
import type {
  BiosConfig,
  BootDeviceCategory,
  DiskTableRow,
  ErrorRecoveryState,
  HardwareConfig,
  InstallStage,
  InstallerState,
  OobeState,
  PhysicalConnections,
  PrivacySettings,
  SimulationState,
  VirtualDisk,
  WindowsEdition,
} from '../engine/types';

export interface SimulationStoreState {
  state: SimulationState;
  lastTransitionError: string | null;
  hardware: HardwareConfig;
  bios: BiosConfig;
  disks: VirtualDisk[];
  installer: InstallerState;
  oobe: OobeState;
  errorRecovery: ErrorRecoveryState | null;
  postInstallPhase: boolean;
  biosPasswordUnlocked: boolean;
  hddActivityTick: number;
  simulationSpeed: 1 | 2;
}

export interface SimulationStoreActions {
  transitionTo: (next: SimulationState) => boolean;
  powerOn: () => void;
  forcePowerOff: () => void;
  rebootToBiosPost: () => void;
  shutdownWindows: () => void;
  triggerHddActivity: () => void;
  setSimulationSpeed: (speed: 1 | 2) => void;
  unlockBiosPassword: () => void;

  // Boot resolution
  enterErrorRecovery: (err: ErrorRecoveryState) => void;
  bootFromSelectedDevice: (category: BootDeviceCategory, diskKey?: string) => void;
  bootUsingPriorityOrder: () => void;
  continuePostInstallToWindows: () => void;
  disconnectUsbAndBootSsd: () => void;

  // Hardware & Physical Connections
  setCpu: (cpuId: string) => void;
  setRamGb: (ramGb: number) => void;
  toggleDiskAttached: (diskKey: string) => void;
  setDiskAttached: (diskKey: string, attached: boolean) => void;
  toggleDiskWriteProtected: (diskKey: string) => void;
  toggleOpticalAttached: () => void;
  toggleConnection: (key: keyof PhysicalConnections) => void;
  applyDiskScenario: (
    diskId: number,
    scenario: 'CLEAN_UNALLOCATED' | 'MBR_PREPARTITIONED' | 'GPT_RAW_UNFORMATTED' | 'GPT_TOO_SMALL'
  ) => void;

  // BIOS Setup
  updateBiosConfig: (partial: Partial<BiosConfig>) => void;
  setBootOrder: (order: BootDeviceCategory[]) => void;
  loadBiosDefaults: () => void;
  saveBiosChanges: (draft: BiosConfig) => void;
  saveBiosAndExit: (draft: BiosConfig) => void;
  discardBiosAndExit: () => void;

  // Windows Setup & Partition Management
  updateInstaller: (partial: Partial<InstallerState>) => void;
  submitProductKey: (key: string) => { ok: boolean; error?: string };
  skipProductKey: () => void;
  selectEditionAndContinue: (edition: WindowsEdition) => void;
  acceptLicenseAndContinue: () => void;
  selectCustomInstall: () => void;
  enterPartitionManagementMode: () => void;
  selectDiskRow: (rowId: string | null) => void;
  createPartition: (
    diskId: number,
    unallocatedStartMB: number,
    requestedSizeMB: number,
    createSystemIfEmpty: boolean
  ) => {
    ok: boolean;
    error?: string;
    createdPartitionId?: string;
    createdSystemPartitions?: boolean;
  };
  deletePartition: (diskId: number, partitionId: string) => { ok: boolean; error?: string };
  formatPartition: (diskId: number, partitionId: string) => { ok: boolean; error?: string };
  extendPartition: (
    diskId: number,
    partitionId: string,
    newTotalSizeMB: number
  ) => { ok: boolean; error?: string };
  loadStorageDriver: () => void;
  startWindowsInstallation: (row: DiskTableRow) => { ok: boolean; error?: string };
  setInstallStages: (stages: InstallStage[]) => void;
  completeWindowsFileInstallation: () => void;
  restartAfterInstallation: () => void;

  // OOBE & Login
  updateOobe: (partial: Partial<OobeState>) => void;
  updatePrivacy: (partial: Partial<PrivacySettings>) => void;
  completeOobeSetup: () => void;
  attemptLogin: (passwordInput: string) => { ok: boolean; error?: string };
  signOutWindows: () => void;
  restartFromWindows: () => void;

  // Factory Reset
  resetPcFactory: () => void;
}

export type SimulationStore = SimulationStoreState & SimulationStoreActions;

function createInitialState(): SimulationStoreState {
  return {
    state: 'OFF',
    lastTransitionError: null,
    hardware: createDefaultHardware(),
    bios: createDefaultBiosConfig(),
    disks: createDefaultDisks(),
    installer: createDefaultInstallerState(),
    oobe: createDefaultOobeState(),
    errorRecovery: null,
    postInstallPhase: false,
    biosPasswordUnlocked: false,
    hddActivityTick: 0,
    simulationSpeed: 1,
  };
}

function isCleanSingleSsdLayout(disks: unknown): disks is VirtualDisk[] {
  if (!Array.isArray(disks) || disks.length !== 2) return false;
  const ssd = disks.find((d) => d?.key === 'disk-0');
  const usb = disks.find((d) => d?.isRemovable);
  return Boolean(ssd && usb && ssd.model === 'MidasForce SSD 256 GB');
}

export const STORAGE_KEY = 'pc-bios-win10-simulator-v1';

export const useSimulationStore = create<SimulationStore>()(
  subscribeWithSelector(
    persist(
      (set, get) => ({
        ...createInitialState(),

        transitionTo: (next) => {
          const current = get().state;
          const result = validateTransition(current, next);
          if (!result.ok) {
            set({ lastTransitionError: result.reason });
            return false;
          }
          set((s) => ({
            state: result.next,
            lastTransitionError: null,
            errorRecovery: next === 'ERROR_RECOVERY' ? s.errorRecovery : null,
          }));
          return true;
        },

        powerOn: () => {
          if (get().state !== 'OFF') return;
          set({ biosPasswordUnlocked: false, errorRecovery: null });
          get().transitionTo('POWERING_ON');
        },

        forcePowerOff: () => {
          const prev = get().state;
          if (prev === 'INSTALLATION') {
            set((s) => ({
              disks: s.disks.map((d) =>
                d.installationStatus === 'INSTALLING'
                  ? { ...d, installationStatus: 'NONE', hasWindowsBootManager: false }
                  : d
              ),
              installer: {
                ...s.installer,
                stages: createDefaultInstallStages(),
                installCompleted: false,
              },
            }));
          }

          set({
            state: 'OFF',
            lastTransitionError: null,
            errorRecovery: null,
            biosPasswordUnlocked: false,
          });
        },

        rebootToBiosPost: () => {
          const prev = get().state;
          if (prev === 'INSTALLATION') {
            set((s) => ({
              disks: s.disks.map((d) =>
                d.installationStatus === 'INSTALLING'
                  ? { ...d, installationStatus: 'NONE', hasWindowsBootManager: false }
                  : d
              ),
              installer: {
                ...s.installer,
                stages: createDefaultInstallStages(),
                installCompleted: false,
              },
            }));
          }

          set({ biosPasswordUnlocked: false, errorRecovery: null });
          const current = get().state;
          if (current !== 'OFF') {
            get().transitionTo('OFF');
          }
          get().transitionTo('POWERING_ON');
        },

        shutdownWindows: () => {
          get().transitionTo('SHUTDOWN');
        },

        triggerHddActivity: () => {
          set((s) => ({ hddActivityTick: s.hddActivityTick + 1 }));
        },

        setSimulationSpeed: (speed) => set({ simulationSpeed: speed }),

        unlockBiosPassword: () => set({ biosPasswordUnlocked: true }),

        enterErrorRecovery: (err) => {
          const current = get().state;
          const check = validateTransition(current, 'ERROR_RECOVERY');
          if (check.ok) {
            set({ state: 'ERROR_RECOVERY', errorRecovery: err, lastTransitionError: null });
          } else {
            set({ lastTransitionError: check.reason });
          }
        },

        bootFromSelectedDevice: (category) => {
          const { disks, bios, oobe, hardware } = get();

          if (category === 'USB') {
            const usb = disks.find((d) => d.isRemovable);
            if (
              !isDiskPhysicallyConnected(usb, hardware, bios) ||
              !bios.usbBootEnabled ||
              !bios.usbMassStorageBoot
            ) {
              get().enterErrorRecovery({
                code: 'BOOT_NO_USB',
                title: 'USB Boot Failed',
                message:
                  'Kingston DataTraveler was not found or USB Boot is disabled in BIOS Setup.',
                hint: 'Connect the Kingston DataTraveler USB drive in Hardware Configuration and ensure USB Boot is enabled in BIOS Setup.',
              });
              return;
            }

            set({
              installer: {
                ...get().installer,
                setupSubStep: 'LANGUAGE',
              },
            });
            get().transitionTo('USB_BOOT');
            return;
          }

          if (category === 'SSD') {
            const ssd = disks.find((d) => d.key === 'disk-0');
            const bootCheck = validateInstalledWindowsBoot(ssd, hardware, bios);
            if (!bootCheck.ok) {
              get().enterErrorRecovery({
                code: bootCheck.code,
                title: bootCheck.title,
                message: bootCheck.message,
                hint: bootCheck.hint,
              });
              return;
            }

            if (oobe.completed) {
              get().transitionTo('WINDOWS_STARTUP');
            } else {
              get().transitionTo('WINDOWS_FIRST_BOOT');
            }
            return;
          }

          if (category === 'DVD') {
            get().enterErrorRecovery({
              code: 'NO_OPTICAL_MEDIA',
              title: 'No Bootable Disc Found',
              message: `Boot failure: No bootable disc detected in ${hardware.opticalDrive}.`,
              hint: 'Select Kingston DataTraveler USB or MidasForce SSD 256 GB from the Boot Menu.',
            });
            return;
          }

          if (category === 'NETWORK') {
            get().enterErrorRecovery({
              code: 'PXE_E61',
              title: 'PXE Network Boot Failed',
              message:
                'PXE-E61: Media test failure, check cable.\nPXE-M0F: Exiting Realtek PXE ROM.',
              hint: 'No PXE boot server found on network. Select USB or MidasForce SSD 256 GB instead.',
            });
          }
        },

        bootUsingPriorityOrder: () => {
          const { disks, bios, oobe, postInstallPhase, hardware } = get();
          const ssd = disks.find((d) => d.key === 'disk-0');
          const usb = disks.find((d) => d.isRemovable);
          const usbBootable = Boolean(
            isDiskPhysicallyConnected(usb, hardware, bios) &&
              bios.usbBootEnabled &&
              bios.usbMassStorageBoot
          );
          const winBootCheck = validateInstalledWindowsBoot(ssd, hardware, bios);

          // If Windows is validly installed on MidasForce SSD:
          if (winBootCheck.ok) {
            const usbIndex = bios.bootOrder.indexOf('USB');
            const ssdIndex = bios.bootOrder.indexOf('SSD');

            if (usbBootable && (postInstallPhase || (usbIndex !== -1 && usbIndex < ssdIndex))) {
              get().transitionTo('POST_INSTALL_BOOT');
              return;
            }

            if (oobe.completed) {
              get().transitionTo('WINDOWS_STARTUP');
            } else {
              get().transitionTo('WINDOWS_FIRST_BOOT');
            }
            return;
          }

          // If Windows was installed on MidasForce SSD but has a firmware mode mismatch or disconnected cable,
          // and USB is NOT booting first, surface the accurate boot error:
          if (ssd?.hasWindowsBootManager && ssd.installationStatus === 'INSTALLED' && !usbBootable) {
            get().enterErrorRecovery({
              code: winBootCheck.code,
              title: winBootCheck.title,
              message: winBootCheck.message,
              hint: winBootCheck.hint,
            });
            return;
          }

          // No valid OS boot -> scan bootOrder in priority order
          for (const category of bios.bootOrder) {
            if (category === 'USB' && usbBootable) {
              set({
                installer: {
                  ...get().installer,
                  setupSubStep: 'LANGUAGE',
                },
              });
              get().transitionTo('USB_BOOT');
              return;
            }
            if (category === 'SSD' && ssd?.hasWindowsBootManager && !winBootCheck.ok) {
              get().enterErrorRecovery({
                code: winBootCheck.code,
                title: winBootCheck.title,
                message: winBootCheck.message,
                hint: winBootCheck.hint,
              });
              return;
            }
          }

          get().enterErrorRecovery({
            code: 'NO_BOOTABLE_DEVICE',
            title: 'No Bootable Device Detected',
            message:
              'Reboot and Select proper Boot device\nor Insert Boot Media in selected Boot device and press a key_',
            hint: !usb?.attached
              ? 'Kingston DataTraveler USB is disconnected and no OS is installed on MidasForce SSD 256 GB. Connect the USB installer in Hardware Configuration and reboot.'
              : !bios.usbBootEnabled || !bios.usbMassStorageBoot || !bios.usbControllerEnabled
                ? 'USB Boot or USB Controller is disabled in BIOS Setup. Press DEL to enter BIOS Setup and enable USB Boot.'
                : 'No bootable operating system or installation media was found.',
          });
        },

        continuePostInstallToWindows: () => {
          const { disks, oobe, hardware, bios } = get();
          const ssd = disks.find((d) => d.key === 'disk-0');
          const bootCheck = validateInstalledWindowsBoot(ssd, hardware, bios);
          if (!bootCheck.ok) {
            get().enterErrorRecovery({
              code: bootCheck.code,
              title: bootCheck.title,
              message: bootCheck.message,
              hint: bootCheck.hint,
            });
            return;
          }

          set({ postInstallPhase: false });
          if (oobe.completed) {
            get().transitionTo('WINDOWS_STARTUP');
          } else {
            get().transitionTo('WINDOWS_FIRST_BOOT');
          }
        },

        disconnectUsbAndBootSsd: () => {
          set((s) => ({
            disks: s.disks.map((d) => (d.isRemovable ? { ...d, attached: false } : d)),
            postInstallPhase: false,
          }));
          get().continuePostInstallToWindows();
        },

        // Hardware actions
        setCpu: (cpuId) =>
          set((s) => ({
            hardware: { ...s.hardware, cpuId },
          })),

        setRamGb: (ramGb) =>
          set((s) => ({
            hardware: { ...s.hardware, ramGb },
          })),

        toggleDiskAttached: (diskKey) =>
          set((s) => ({
            disks: s.disks.map((d) =>
              d.key === diskKey ? { ...d, attached: !d.attached } : d
            ),
          })),

        setDiskAttached: (diskKey, attached) =>
          set((s) => ({
            disks: s.disks.map((d) => (d.key === diskKey ? { ...d, attached } : d)),
          })),

        toggleDiskWriteProtected: (diskKey) =>
          set((s) => ({
            disks: s.disks.map((d) =>
              d.key === diskKey ? { ...d, writeProtected: !d.writeProtected } : d
            ),
          })),

        toggleOpticalAttached: () =>
          set((s) => ({
            hardware: { ...s.hardware, opticalAttached: !s.hardware.opticalAttached },
          })),

        toggleConnection: (key) =>
          set((s) => ({
            hardware: {
              ...s.hardware,
              connections: {
                ...s.hardware.connections,
                [key]: !s.hardware.connections[key],
              },
            },
          })),

        applyDiskScenario: (diskId, scenario) =>
          set((s) => ({
            disks: applyDiskTestScenario(s.disks, diskId, scenario),
          })),

        // BIOS Setup actions
        updateBiosConfig: (partial) =>
          set((s) => ({
            bios: { ...s.bios, ...partial },
          })),

        setBootOrder: (order) =>
          set((s) => ({
            bios: { ...s.bios, bootOrder: order },
          })),

        loadBiosDefaults: () =>
          set({
            bios: createDefaultBiosConfig(),
          }),

        saveBiosChanges: (draft) => {
          set({ bios: draft });
        },

        saveBiosAndExit: (draft) => {
          set({ bios: draft, biosPasswordUnlocked: false });
          get().transitionTo('POWERING_ON');
        },

        discardBiosAndExit: () => {
          set({ biosPasswordUnlocked: false });
          get().transitionTo('POWERING_ON');
        },

        // Windows Setup & Partition Management
        updateInstaller: (partial) =>
          set((s) => ({
            installer: { ...s.installer, ...partial },
          })),

        submitProductKey: (key) => {
          const trimmed = key.trim().toUpperCase();
          if (!validateProductKeyFormat(trimmed)) {
            return {
              ok: false,
              error:
                "That product key didn't work. Check the 25-character key format (XXXXX-XXXXX-XXXXX-XXXXX-XXXXX) or click \"I don't have a product key\".",
            };
          }
          set((s) => ({
            installer: {
              ...s.installer,
              productKey: trimmed,
              isActivated: true,
            },
          }));
          get().transitionTo('EDITION_SELECTION');
          return { ok: true };
        },

        skipProductKey: () => {
          set((s) => ({
            installer: {
              ...s.installer,
              productKey: '',
              isActivated: false,
            },
          }));
          get().transitionTo('EDITION_SELECTION');
        },

        selectEditionAndContinue: (edition) => {
          set((s) => ({
            installer: { ...s.installer, edition },
          }));
          get().transitionTo('LICENSE');
        },

        acceptLicenseAndContinue: () => {
          set((s) => ({
            installer: { ...s.installer, licenseAccepted: true },
          }));
          get().transitionTo('INSTALLATION_TYPE');
        },

        selectCustomInstall: () => {
          set((s) => ({
            installer: { ...s.installer, installType: 'CUSTOM' },
          }));
          get().transitionTo('DISK_SELECTION');
        },

        enterPartitionManagementMode: () => {
          if (get().state === 'DISK_SELECTION') {
            get().transitionTo('PARTITION_MANAGEMENT');
          }
        },

        selectDiskRow: (rowId) =>
          set((s) => ({
            installer: { ...s.installer, selectedRowId: rowId },
          })),

        createPartition: (diskId, unallocatedStartMB, requestedSizeMB, createSystemIfEmpty) => {
          get().enterPartitionManagementMode();
          const res = createPartitionInUnallocated(
            get().disks,
            diskId,
            unallocatedStartMB,
            requestedSizeMB,
            get().bios.bootMode,
            createSystemIfEmpty
          );
          if (res.ok) {
            set((s) => ({
              disks: res.disks,
              hddActivityTick: s.hddActivityTick + 1,
              installer: {
                ...s.installer,
                selectedRowId: res.createdPartitionId
                  ? `disk-${diskId}-part-${res.createdPartitionId}`
                  : s.installer.selectedRowId,
              },
            }));
          }
          return {
            ok: res.ok,
            error: res.error,
            createdPartitionId: res.createdPartitionId,
            createdSystemPartitions: res.createdSystemPartitions,
          };
        },

        deletePartition: (diskId, partitionId) => {
          get().enterPartitionManagementMode();
          const res = deletePartitionFromDisk(get().disks, diskId, partitionId);
          if (res.ok) {
            set((s) => ({
              disks: res.disks,
              hddActivityTick: s.hddActivityTick + 1,
              installer: { ...s.installer, selectedRowId: null },
            }));
          }
          return { ok: res.ok, error: res.error };
        },

        formatPartition: (diskId, partitionId) => {
          get().enterPartitionManagementMode();
          const res = formatPartitionOnDisk(get().disks, diskId, partitionId);
          if (res.ok) {
            set((s) => ({
              disks: res.disks,
              hddActivityTick: s.hddActivityTick + 1,
            }));
          }
          return { ok: res.ok, error: res.error };
        },

        extendPartition: (diskId, partitionId, newTotalSizeMB) => {
          get().enterPartitionManagementMode();
          const res = extendPartitionOnDisk(get().disks, diskId, partitionId, newTotalSizeMB);
          if (res.ok) {
            set((s) => ({
              disks: res.disks,
              hddActivityTick: s.hddActivityTick + 1,
            }));
          }
          return { ok: res.ok, error: res.error };
        },

        loadStorageDriver: () => {
          get().enterPartitionManagementMode();
          set((s) => ({
            disks: s.disks.map((d) => (!d.isRemovable ? { ...d, driverLoaded: true } : d)),
            hddActivityTick: s.hddActivityTick + 1,
          }));
        },

        startWindowsInstallation: (row) => {
          const prep = prepareDiskForInstallation(
            get().disks,
            row,
            get().bios.bootMode,
            get().hardware,
            get().bios
          );
          if (!prep.ok || prep.targetDiskId === undefined || !prep.targetPartitionId) {
            return { ok: false, error: prep.error ?? 'Unable to prepare disk for installation.' };
          }

          set((s) => ({
            disks: prep.disks,
            hddActivityTick: s.hddActivityTick + 1,
            installer: {
              ...s.installer,
              targetDiskId: prep.targetDiskId ?? null,
              targetPartitionId: prep.targetPartitionId ?? null,
              stages: createDefaultInstallStages(),
              installCompleted: false,
            },
            oobe: {
              ...createDefaultOobeState(),
              region: s.installer.language.includes('Indonesian') ? 'Indonesia' : 'United States',
              keyboardLayout: s.installer.keyboardMethod,
              networkConnected: s.bios.onboardLan,
            },
          }));
          get().transitionTo('INSTALLATION');
          return { ok: true };
        },

        setInstallStages: (stages) =>
          set((s) => ({
            installer: { ...s.installer, stages },
            hddActivityTick: s.hddActivityTick + 1,
          })),

        completeWindowsFileInstallation: () => {
          const { disks, installer } = get();
          if (installer.targetDiskId === null || !installer.targetPartitionId) {
            get().enterErrorRecovery({
              code: 'INSTALL_TARGET_LOST',
              title: 'Installation Target Missing',
              message: 'Target partition could not be finalized.',
              hint: 'Restart Windows Setup and choose a valid partition on MidasForce SSD 256 GB.',
            });
            return;
          }

          const finalizedDisks = finalizeWindowsInstallationOnDisk(
            disks,
            installer.targetDiskId,
            installer.targetPartitionId,
            installer.edition
          );

          set((s) => ({
            disks: finalizedDisks,
            postInstallPhase: true,
            installer: {
              ...s.installer,
              installCompleted: true,
            },
          }));
          get().transitionTo('INSTALL_RESTART');
        },

        restartAfterInstallation: () => {
          set({ postInstallPhase: true });
          get().transitionTo('POST_INSTALL_BOOT');
        },

        // OOBE & Login
        updateOobe: (partial) =>
          set((s) => ({
            oobe: { ...s.oobe, ...partial },
          })),

        updatePrivacy: (partial) =>
          set((s) => ({
            oobe: {
              ...s.oobe,
              privacy: { ...s.oobe.privacy, ...partial },
            },
          })),

        completeOobeSetup: () => {
          const { disks, installer, oobe } = get();
          const finalUsername =
            oobe.username.trim() ||
            (oobe.microsoftEmail ? oobe.microsoftEmail.split('@')[0] : 'User');
          const syncedDisks = syncInstalledUsernameFiles(disks, installer.edition, finalUsername);

          set((s) => ({
            disks: syncedDisks,
            oobe: {
              ...s.oobe,
              username: finalUsername,
              completed: true,
            },
          }));
          get().transitionTo('WINDOWS_LOGIN');
        },

        attemptLogin: (passwordInput) => {
          const expected = get().oobe.password;
          if (expected && passwordInput !== expected) {
            return {
              ok: false,
              error: 'The password is incorrect. Try again.',
            };
          }
          get().transitionTo('WINDOWS_DESKTOP');
          return { ok: true };
        },

        signOutWindows: () => {
          get().transitionTo('WINDOWS_LOGIN');
        },

        restartFromWindows: () => {
          set({ postInstallPhase: false });
          get().transitionTo('POST_INSTALL_BOOT');
        },

        resetPcFactory: () => {
          const fresh = createInitialState();
          set(fresh);
          try {
            localStorage.removeItem(STORAGE_KEY);
          } catch {
            // ignore storage errors
          }
        },
      }),
      {
        name: STORAGE_KEY,
        version: 3,
        partialize: (s) => ({
          state: s.state,
          hardware: s.hardware,
          bios: s.bios,
          disks: s.disks,
          installer: s.installer,
          oobe: s.oobe,
          errorRecovery: s.errorRecovery,
          postInstallPhase: s.postInstallPhase,
          simulationSpeed: s.simulationSpeed,
        }),
        migrate: (persistedState: unknown) => {
          const p = (persistedState ?? {}) as Partial<SimulationStoreState>;
          if (!isCleanSingleSsdLayout(p.disks)) {
            return createInitialState();
          }
          return {
            ...createInitialState(),
            ...p,
            hardware: {
              ...createDefaultHardware(),
              ...(p.hardware ?? {}),
              connections: {
                ...createDefaultConnections(),
                ...(p.hardware?.connections ?? {}),
              },
            },
            bios: {
              ...createDefaultBiosConfig(),
              ...(p.bios ?? {}),
            },
          };
        },
        merge: (persistedState, currentState) => {
          const p = (persistedState ?? {}) as Partial<SimulationStoreState>;
          if (!isCleanSingleSsdLayout(p.disks)) {
            return { ...currentState, ...createInitialState() };
          }
          const mergedHardware: HardwareConfig = {
            ...currentState.hardware,
            ...(p.hardware ?? {}),
            connections: {
              ...createDefaultConnections(),
              ...(p.hardware?.connections ?? {}),
            },
          };
          const mergedBios: BiosConfig = {
            ...currentState.bios,
            ...(p.bios ?? {}),
          };
          const mergedOobe = { ...currentState.oobe, ...(p.oobe ?? {}) };
          const hasInstalled = Boolean(
            getInstalledWindowsDisk(p.disks, mergedHardware, mergedBios)
          );
          const safeState = p.state
            ? resolveHydratedState(p.state, hasInstalled, mergedOobe.completed)
            : currentState.state;

          return {
            ...currentState,
            ...p,
            state: safeState,
            hardware: mergedHardware,
            bios: mergedBios,
            disks: p.disks,
            installer: { ...currentState.installer, ...(p.installer ?? {}) },
            oobe: mergedOobe,
          };
        },
      }
    )
  )
);
