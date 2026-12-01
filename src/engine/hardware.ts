import type {
  BiosConfig,
  BootDeviceCategory,
  BootOptionEntry,
  BootPriorityGroup,
  CpuSpec,
  HardwareConfig,
  InstallStage,
  InstallerState,
  OobeState,
  PhysicalConnections,
  VirtualDisk,
  WindowsEdition,
} from './types';

export const CPU_CATALOG: readonly CpuSpec[] = [
  {
    id: 'i3-3220',
    name: 'Intel(R) Core(TM) i3-3220 CPU',
    clockGhz: 3.3,
    cores: 2,
    threads: 4,
    cacheMb: 3,
    baseTempC: 36,
  },
  {
    id: 'i5-3570k',
    name: 'Intel(R) Core(TM) i5-3570K CPU',
    clockGhz: 3.4,
    cores: 4,
    threads: 4,
    cacheMb: 6,
    baseTempC: 39,
  },
  {
    id: 'i7-3770',
    name: 'Intel(R) Core(TM) i7-3770 CPU',
    clockGhz: 3.4,
    cores: 4,
    threads: 8,
    cacheMb: 8,
    baseTempC: 41,
  },
  {
    id: 'i7-3770k',
    name: 'Intel(R) Core(TM) i7-3770K CPU',
    clockGhz: 3.5,
    cores: 4,
    threads: 8,
    cacheMb: 8,
    baseTempC: 43,
  },
] as const;

export const RAM_CAPACITY_OPTIONS = [2, 4, 8, 16, 32] as const;

export const WINDOWS_EDITIONS: readonly {
  name: WindowsEdition;
  architecture: 'x64';
  dateModified: string;
}[] = [
  { name: 'Windows 10 Home', architecture: 'x64', dateModified: '10/18/2024' },
  { name: 'Windows 10 Home N', architecture: 'x64', dateModified: '10/18/2024' },
  { name: 'Windows 10 Pro', architecture: 'x64', dateModified: '10/18/2024' },
  { name: 'Windows 10 Pro N', architecture: 'x64', dateModified: '10/18/2024' },
  { name: 'Windows 10 Education', architecture: 'x64', dateModified: '10/18/2024' },
  { name: 'Windows 10 Enterprise', architecture: 'x64', dateModified: '10/18/2024' },
] as const;

export function getCpuSpec(cpuId: string): CpuSpec {
  return CPU_CATALOG.find((c) => c.id === cpuId) ?? CPU_CATALOG[2];
}

export function createDefaultConnections(): PhysicalConnections {
  return {
    ssdSataDataConnected: true,
    ssdSataPowerConnected: true,
    monitorConnected: true,
    keyboardConnected: true,
    mouseConnected: true,
  };
}

export function createDefaultHardware(): HardwareConfig {
  return {
    motherboard: 'H61M-DS2',
    biosVendor: 'American Megatrends, Inc.',
    biosVersion: 'v02.58',
    biosId: '63-0100-000001-00101111-H61M',
    cpuId: 'i7-3770',
    ramGb: 16,
    ramSpeedMhz: 1600,
    gpu: 'NVIDIA GeForce GTX 1070',
    opticalDrive: 'CD-ROM / DVD-RW Drive',
    opticalAttached: true,
    networkAdapter: 'Realtek PCIe GBE Family Controller',
    connections: createDefaultConnections(),
  };
}

/**
 * Physical & controller detection rule:
 * - Internal MidasForce SSD (disk-0) requires attached + SATA data cable + SATA power cable + SATA controller enabled.
 * - Removable SanDisk USB (usb-0) requires attached + USB controller enabled.
 */
export function isDiskPhysicallyConnected(
  disk: VirtualDisk | undefined,
  hardware?: HardwareConfig,
  bios?: BiosConfig
): boolean {
  if (!disk || !disk.attached) return false;
  const conn = hardware?.connections;
  if (disk.key === 'disk-0') {
    const sataCtrl = bios ? bios.sataControllerEnabled : true;
    const dataOk = conn ? conn.ssdSataDataConnected : true;
    const powerOk = conn ? conn.ssdSataPowerConnected : true;
    return sataCtrl && dataOk && powerOk;
  }
  if (disk.isRemovable) {
    const usbCtrl = bios ? bios.usbControllerEnabled : true;
    return usbCtrl;
  }
  return true;
}

export function getTodayDateString(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getCurrentTimeString(): string {
  const now = new Date();
  const hh = String(now.getHours()).padStart(2, '0');
  const mm = String(now.getMinutes()).padStart(2, '0');
  const ss = String(now.getSeconds()).padStart(2, '0');
  return `${hh}:${mm}:${ss}`;
}

export function formatBiosDisplayDate(isoDate: string): string {
  const parts = isoDate.split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return isoDate;
  const [yyyy, mm, dd] = parts;
  const dateObj = new Date(yyyy, mm - 1, dd);
  if (Number.isNaN(dateObj.getTime())) return isoDate;
  const weekdays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const;
  const dayName = weekdays[dateObj.getDay()] ?? 'Sun';
  return `${dayName} ${String(mm).padStart(2, '0')}/${String(dd).padStart(2, '0')}/${yyyy}`;
}

export function createDefaultBiosConfig(): BiosConfig {
  return {
    systemDate: getTodayDateString(),
    systemTime: getCurrentTimeString(),
    legacyDisketteA: '1.44M, 3.5 in.',
    virtualization: true,
    hyperThreading: true,
    executeDisableBit: true,
    ideConfiguration: 'Disabled',
    enhancedModeSupportOn: 'S-ATA',
    ideDetectTimeoutSec: 35,
    sataControllerEnabled: false,
    sataMode: 'AHCI',
    smartMonitoring: true,
    usbControllerEnabled: true,
    usb20Controller: true,
    legacyUsbSupport: true,
    legacyUsbSupportMode: 'Auto',
    usb20ControllerMode: 'HiSpeed',
    usbMassStorageBoot: true,
    usbMassStorageEmulation: 'Auto',
    onboardLan: true,
    onboardLanBootRom: false,
    onboardAudio: true,
    primaryGraphicsAdapter: 'PCI Express',
    plugAndPlayOs: false,
    pciLatencyTimer: 64,
    acpiSuspendType: 'S3 (STR)',
    acpiApicSupport: true,
    chassisIntrusion: false,
    spreadSpectrum: true,
    powerOnByKeyboard: false,
    restoreOnAcLoss: 'Power Off',
    eistEnabled: true,
    bootMode: 'LEGACY',
    bootOrder: ['SSD', 'USB', 'DVD', 'NETWORK'],
    bootPriorityGroups: ['REMOVABLE', 'HDD_GROUP', 'CDROM'],
    usbBootEnabled: true,
    cdromBootEnabled: true,
    networkBootEnabled: false,
    fullScreenLogo: false,
    quickBoot: false,
    bootupNumLock: true,
    waitForF1IfError: true,
    supervisorPassword: '',
    userPassword: '',
    passwordCheck: 'Setup',
    bootSectorVirusProtection: false,
  };
}

export function createDefaultInstallStages(): InstallStage[] {
  return [
    { id: 'copying', label: 'Copying Windows files', progress: 0, status: 'pending' },
    {
      id: 'getting_ready',
      label: 'Getting files ready for installation',
      progress: 0,
      status: 'pending',
    },
    { id: 'features', label: 'Installing features', progress: 0, status: 'pending' },
    { id: 'updates', label: 'Installing updates', progress: 0, status: 'pending' },
    { id: 'finishing', label: 'Finishing up', progress: 0, status: 'pending' },
  ];
}

export function createDefaultInstallerState(): InstallerState {
  return {
    setupSubStep: 'LANGUAGE',
    language: 'English (United States)',
    timeCurrency: 'English (United States)',
    keyboardMethod: 'US',
    productKey: '',
    isActivated: false,
    edition: 'Windows 10 Pro',
    licenseAccepted: false,
    installType: null,
    selectedRowId: null,
    targetDiskId: null,
    targetPartitionId: null,
    stages: createDefaultInstallStages(),
    installCompleted: false,
  };
}

export function createDefaultOobeState(): OobeState {
  return {
    region: 'United States',
    keyboardLayout: 'US',
    secondKeyboardLayout: null,
    networkConnected: true,
    networkName: 'Ethernet (Realtek PCIe GBE)',
    accountType: 'LOCAL',
    microsoftEmail: '',
    username: '',
    password: '',
    passwordHint: '',
    privacy: {
      location: true,
      findMyDevice: true,
      diagnosticData: true,
      tailoredExperiences: false,
      advertisingId: false,
      speechRecognition: false,
    },
    completed: false,
  };
}

export function computeBootOrderFromPriorityGroups(
  groups: readonly BootPriorityGroup[],
  usbFirstInHdd: boolean
): BootDeviceCategory[] {
  const hdd1: BootDeviceCategory = usbFirstInHdd ? 'USB' : 'SSD';
  const hdd2: BootDeviceCategory = usbFirstInHdd ? 'SSD' : 'USB';
  const result: BootDeviceCategory[] = [];

  const pushUnique = (cat: BootDeviceCategory) => {
    if (!result.includes(cat)) {
      result.push(cat);
    }
  };

  for (const group of groups) {
    if (group === 'HDD_GROUP') {
      pushUnique(hdd1);
      pushUnique(hdd2);
    } else if (group === 'CDROM') {
      pushUnique('DVD');
    }
    // 'REMOVABLE' (legacy floppy/removable slot) and 'DISABLED' fall through to the next populated group
  }

  for (const fallback of ['SSD', 'USB', 'DVD', 'NETWORK'] as const) {
    pushUnique(fallback);
  }

  return result;
}

export function getBootCategoryLabel(
  category: BootDeviceCategory,
  disks: VirtualDisk[],
  hardware: HardwareConfig,
  bios: BiosConfig
): string {
  const ssd = disks.find((d) => d.key === 'disk-0');
  const usb = disks.find((d) => d.isRemovable);

  switch (category) {
    case 'SSD':
      if (!isDiskPhysicallyConnected(ssd, hardware, bios)) return 'SATA: [Not Detected]';
      if (
        bios.bootMode === 'UEFI' &&
        ssd!.hasWindowsBootManager &&
        ssd!.installationStatus === 'INSTALLED'
      ) {
        return `Windows Boot Manager (${ssd!.model})`;
      }
      return `SATA: ${ssd!.model}`;
    case 'USB':
      if (!isDiskPhysicallyConnected(usb, hardware, bios) || !usb) return 'USB: [Not Connected]';
      if (!bios.usbBootEnabled || !bios.usbMassStorageBoot) return 'USB: [Disabled]';
      return `${bios.bootMode === 'UEFI' ? 'UEFI: ' : ''}${usb.model}`;
    case 'DVD':
      if (!hardware.opticalAttached || !bios.sataControllerEnabled) return 'CD-ROM: [Not Detected]';
      if (!bios.cdromBootEnabled) return 'CD-ROM: [Disabled]';
      return hardware.opticalDrive;
    case 'NETWORK':
      if (!bios.onboardLan) return 'Network: [LAN Disabled]';
      if (!bios.networkBootEnabled && !bios.onboardLanBootRom) return 'Network: [PXE Disabled]';
      return `PXE: ${hardware.networkAdapter}`;
  }
}

export function buildBootMenuEntries(
  disks: VirtualDisk[],
  hardware: HardwareConfig,
  bios: BiosConfig
): BootOptionEntry[] {
  const entries: BootOptionEntry[] = [];
  const ssd = disks.find((d) => d.key === 'disk-0');
  const usb = disks.find((d) => d.isRemovable);

  for (const cat of bios.bootOrder) {
    if (cat === 'SSD') {
      if (isDiskPhysicallyConnected(ssd, hardware, bios) && ssd) {
        const showBootMgr =
          bios.bootMode === 'UEFI' &&
          ssd.hasWindowsBootManager &&
          ssd.installationStatus === 'INSTALLED';
        entries.push({
          id: 'boot-ssd',
          category: 'SSD',
          label: showBootMgr ? `Windows Boot Manager (${ssd.model})` : ssd.model,
          deviceModel: ssd.model,
          diskKey: ssd.key,
          available: true,
          isWindowsBootManager: showBootMgr,
        });
      }
    } else if (cat === 'USB') {
      if (
        isDiskPhysicallyConnected(usb, hardware, bios) &&
        usb &&
        bios.usbBootEnabled &&
        bios.usbMassStorageBoot
      ) {
        entries.push({
          id: 'boot-usb',
          category: 'USB',
          label: bios.bootMode === 'UEFI' ? `UEFI: ${usb.model}` : usb.model,
          deviceModel: usb.model,
          diskKey: usb.key,
          available: true,
          isWindowsBootManager: false,
        });
      }
    } else if (cat === 'DVD') {
      if (hardware.opticalAttached && bios.sataControllerEnabled && bios.cdromBootEnabled) {
        entries.push({
          id: 'boot-dvd',
          category: 'DVD',
          label: 'CD-ROM Drive',
          deviceModel: hardware.opticalDrive,
          available: true,
        });
      }
    } else if (cat === 'NETWORK') {
      if (bios.onboardLan && (bios.networkBootEnabled || bios.onboardLanBootRom)) {
        entries.push({
          id: 'boot-network',
          category: 'NETWORK',
          label: 'Network Boot',
          deviceModel: hardware.networkAdapter,
          available: true,
        });
      }
    }
  }

  return entries;
}

export function validateProductKeyFormat(key: string): boolean {
  const cleaned = key.trim().toUpperCase();
  return /^[A-Z0-9]{5}-[A-Z0-9]{5}-[A-Z0-9]{5}-[A-Z0-9]{5}-[A-Z0-9]{5}$/.test(cleaned);
}
