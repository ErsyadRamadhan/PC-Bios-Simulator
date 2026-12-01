export type SimulationState =
  | 'OFF'
  | 'POWERING_ON'
  | 'BIOS_POST'
  | 'DEVICE_DETECTION'
  | 'BIOS_SETUP'
  | 'BOOT_MENU'
  | 'USB_BOOT'
  | 'WINDOWS_SETUP'
  | 'ACTIVATION'
  | 'EDITION_SELECTION'
  | 'LICENSE'
  | 'INSTALLATION_TYPE'
  | 'DISK_SELECTION'
  | 'PARTITION_MANAGEMENT'
  | 'INSTALLATION'
  | 'INSTALL_RESTART'
  | 'POST_INSTALL_BOOT'
  | 'WINDOWS_FIRST_BOOT'
  | 'WINDOWS_STARTUP'
  | 'OOBE_REGION'
  | 'OOBE_KEYBOARD'
  | 'OOBE_NETWORK'
  | 'OOBE_ACCOUNT'
  | 'OOBE_PRIVACY'
  | 'OOBE_FINALIZATION'
  | 'WINDOWS_LOGIN'
  | 'WINDOWS_DESKTOP'
  | 'SHUTDOWN'
  | 'ERROR_RECOVERY';

export type FirmwareBootMode = 'UEFI' | 'LEGACY';

export type PartitionTableType = 'GPT' | 'MBR' | 'UNINITIALIZED';

export type FileSystemType = 'NTFS' | 'FAT32' | 'RAW' | 'NONE';

export type PartitionRole = 'System' | 'MSR (Reserved)' | 'Primary' | 'Recovery';

export type BootDeviceCategory = 'SSD' | 'USB' | 'DVD' | 'NETWORK';

export type BootPriorityGroup = 'SSD' | 'USB' | 'REMOVABLE' | 'CDROM' | 'DISABLED';

export type LegacyDisketteOption =
  | 'Disabled'
  | '360K , 5.25 in.'
  | '1.2M , 5.25 in.'
  | '720K , 3.5 in.'
  | '1.44M, 3.5 in.'
  | '2.88M, 3.5 in.';

export type WindowsEdition =
  | 'Windows 10 Home'
  | 'Windows 10 Home N'
  | 'Windows 10 Pro'
  | 'Windows 10 Pro N'
  | 'Windows 10 Education'
  | 'Windows 10 Enterprise';

export interface CpuSpec {
  id: string;
  name: string;
  clockGhz: number;
  cores: number;
  threads: number;
  cacheMb: number;
  baseTempC: number;
}

export interface PhysicalConnections {
  ssdSataDataConnected: boolean;
  ssdSataPowerConnected: boolean;
  monitorConnected: boolean;
  keyboardConnected: boolean;
  mouseConnected: boolean;
}

export interface HardwareConfig {
  motherboard: string; // 'H61M-DS2'
  biosVendor: string; // 'American Megatrends Inc.'
  biosVersion: string; // 'v02.61'
  biosId: string; // '63-0100-000001-00101111-H61M'
  cpuId: string;
  ramGb: number;
  ramSpeedMhz: number;
  gpu: string;
  opticalDrive: string;
  opticalAttached: boolean;
  networkAdapter: string;
  connections: PhysicalConnections;
}

export interface BiosConfig {
  systemDate: string; // YYYY-MM-DD
  systemTime: string; // HH:MM:SS
  legacyDisketteA: LegacyDisketteOption;
  // Advanced
  virtualization: boolean;
  hyperThreading: boolean;
  executeDisableBit: boolean;
  ideConfiguration: 'Disabled' | 'Compatible' | 'Enhanced';
  enhancedModeSupportOn: 'S-ATA+P-ATA' | 'S-ATA' | 'P-ATA';
  ideDetectTimeoutSec: number;
  sataControllerEnabled: boolean;
  sataMode: 'AHCI' | 'IDE' | 'RAID';
  smartMonitoring: boolean;
  usbControllerEnabled: boolean;
  usb20Controller: boolean;
  legacyUsbSupport: boolean;
  legacyUsbSupportMode: 'Disabled' | 'Enabled' | 'Auto';
  usb20ControllerMode: 'FullSpeed' | 'HiSpeed';
  usbMassStorageBoot: boolean;
  usbMassStorageEmulation: 'Auto' | 'Floppy' | 'Forced FDD' | 'Hard Disk' | 'CDROM';
  onboardLan: boolean;
  onboardLanBootRom: boolean;
  onboardAudio: boolean;
  primaryGraphicsAdapter: 'PCI Express' | 'Onboard';
  plugAndPlayOs: boolean;
  pciLatencyTimer: 32 | 64 | 128;
  acpiSuspendType: 'S3 (STR)' | 'S1 (POS)';
  acpiApicSupport: boolean;
  chassisIntrusion: boolean;
  spreadSpectrum: boolean;
  // Power
  powerOnByKeyboard: boolean;
  restoreOnAcLoss: 'Power Off' | 'Power On' | 'Last State';
  eistEnabled: boolean;
  // Boot
  bootMode: FirmwareBootMode;
  bootOrder: BootDeviceCategory[];
  bootPriorityGroups: [BootPriorityGroup, BootPriorityGroup, BootPriorityGroup];
  usbBootEnabled: boolean;
  cdromBootEnabled: boolean;
  networkBootEnabled: boolean;
  fullScreenLogo: boolean;
  quickBoot: boolean;
  bootupNumLock: boolean;
  waitForF1IfError: boolean;
  // Security
  supervisorPassword: string;
  userPassword: string;
  passwordCheck: 'Setup' | 'Always';
  bootSectorVirusProtection: boolean;
}

export interface VirtualFileEntry {
  name: string;
  type: 'folder' | 'file';
  sizeKB?: number;
  modified: string;
  children?: VirtualFileEntry[];
}

export interface VirtualPartition {
  id: string;
  number: number;
  label: string;
  startMB: number;
  sizeMB: number;
  usedMB: number;
  filesystem: FileSystemType;
  type: PartitionRole;
  driveLetter?: string;
  bootable: boolean;
  isWindowsTarget: boolean;
  files: VirtualFileEntry[];
}

export interface VirtualDisk {
  id: number;
  key: string;
  model: string;
  interfaceType: 'SATA' | 'USB';
  sataPort?: number;
  attached: boolean;
  requiresDriver: boolean;
  driverLoaded: boolean;
  capacityMB: number;
  partitionStyle: PartitionTableType;
  writeProtected: boolean;
  isRemovable: boolean;
  bootable: boolean;
  hasWindowsBootManager: boolean;
  installationStatus: 'NONE' | 'INSTALLING' | 'INSTALLED';
  partitions: VirtualPartition[];
}

export interface DiskTableRow {
  rowId: string;
  kind: 'PARTITION' | 'UNALLOCATED';
  diskId: number;
  diskKey: string;
  diskModel: string;
  diskPartitionStyle: PartitionTableType;
  diskWriteProtected: boolean;
  diskIsRemovable: boolean;
  partitionId?: string;
  partitionNumber?: number;
  name: string;
  startMB: number;
  totalSizeMB: number;
  freeSpaceMB: number;
  typeLabel: string;
  filesystem: FileSystemType;
  partitionRole?: PartitionRole;
  isWindowsTarget?: boolean;
}

export type ValidationErrorCode =
  | 'NO_DISK_DETECTED'
  | 'USB_TARGET_UNSUPPORTED'
  | 'WRITE_PROTECTED'
  | 'MBR_ON_UEFI'
  | 'GPT_ON_LEGACY'
  | 'RESERVED_PARTITION'
  | 'INSUFFICIENT_SPACE'
  | 'UNFORMATTED_PARTITION'
  | 'UNSUPPORTED_FILESYSTEM'
  | 'MISSING_SYSTEM_PARTITION'
  | 'INVALID_PARTITION_SIZE';

export interface PartitionValidationResult {
  valid: boolean;
  code?: ValidationErrorCode;
  summary?: string;
  details?: string;
  canAutoPartition?: boolean;
}

export interface InstallStage {
  id: 'copying' | 'getting_ready' | 'features' | 'updates' | 'finishing';
  label: string;
  progress: number; // 0..100
  status: 'pending' | 'active' | 'done';
}

export interface InstallerState {
  setupSubStep: 'LANGUAGE' | 'INSTALL_NOW' | 'STARTING' | 'REPAIR';
  language: string;
  timeCurrency: string;
  keyboardMethod: string;
  productKey: string;
  isActivated: boolean;
  edition: WindowsEdition;
  licenseAccepted: boolean;
  installType: 'CUSTOM' | 'UPGRADE' | null;
  selectedRowId: string | null;
  targetDiskId: number | null;
  targetPartitionId: string | null;
  stages: InstallStage[];
  installCompleted: boolean;
}

export interface PrivacySettings {
  location: boolean;
  findMyDevice: boolean;
  diagnosticData: boolean;
  tailoredExperiences: boolean;
  advertisingId: boolean;
  speechRecognition: boolean;
}

export interface OobeState {
  region: string;
  keyboardLayout: string;
  secondKeyboardLayout: string | null;
  networkConnected: boolean;
  networkName: string;
  accountType: 'LOCAL' | 'MICROSOFT';
  microsoftEmail: string;
  username: string;
  password: string;
  passwordHint: string;
  privacy: PrivacySettings;
  completed: boolean;
}

export interface ErrorRecoveryState {
  code: string;
  title: string;
  message: string;
  hint: string;
}

export interface BootOptionEntry {
  id: string;
  category: BootDeviceCategory;
  label: string;
  deviceModel: string;
  diskKey?: string;
  available: boolean;
  isWindowsBootManager?: boolean;
}
