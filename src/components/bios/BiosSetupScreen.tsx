import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  computeBootOrderFromPriorityGroups,
  createDefaultBiosConfig,
  formatBiosDisplayDate,
  getCpuSpec,
  isDiskPhysicallyConnected,
} from '../../engine/hardware';
import type { BiosConfig, BootPriorityGroup, LegacyDisketteOption } from '../../engine/types';
import { useSimulationStore, useWorkstationId } from '../../store';
import {
  clearBiosScreenSnapshot,
  getBiosScreenSnapshot,
  setBiosScreenSnapshot,
} from '../../store/biosScreenSync';

type BiosTab = 'Main' | 'Advanced' | 'Power' | 'Boot' | 'Tools' | 'Exit';
const TABS: readonly BiosTab[] = ['Main', 'Advanced', 'Power', 'Boot', 'Tools', 'Exit'];

type BiosSubmenuId =
  | null
  | 'MAIN_IDE_MASTER'
  | 'MAIN_IDE_SLAVE'
  | 'MAIN_PRIMARY_SATA'
  | 'MAIN_SATA_2'
  | 'MAIN_SATA_3'
  | 'MAIN_SATA_4'
  | 'MAIN_IDE'
  | 'MAIN_SYS_INFO'
  | 'ADV_JUMPERFREE'
  | 'ADV_USB'
  | 'ADV_USB_MASS'
  | 'ADV_CPU'
  | 'ADV_CHIPSET'
  | 'ADV_ONBOARD'
  | 'ADV_PCI'
  | 'PWR_HW_MONITOR'
  | 'BOOT_PRIORITY'
  | 'BOOT_HDD'
  | 'BOOT_SETTINGS'
  | 'BOOT_SECURITY'
  | 'TOOLS_EZFLASH'
  | 'TOOLS_SMART';

interface BiosRowItem {
  id: string;
  label: string;
  value?: string;
  help: string;
  readonly?: boolean;
  isSubmenu?: boolean;
  indent?: boolean;
  spacerBefore?: boolean;
  options?: string[];
  activeOption?: string;
  onActivate?: () => void;
  onStep?: (dir: -1 | 1) => void;
}

const SUBMENU_TITLES: Record<Exclude<BiosSubmenuId, null>, string> = {
  MAIN_IDE_MASTER: 'Primary IDE Master',
  MAIN_IDE_SLAVE: 'Primary IDE Slave',
  MAIN_PRIMARY_SATA: 'SATA 1',
  MAIN_SATA_2: 'SATA 2',
  MAIN_SATA_3: 'SATA 3',
  MAIN_SATA_4: 'SATA 4',
  MAIN_IDE: 'IDE Configuration',
  MAIN_SYS_INFO: 'System Information',
  ADV_JUMPERFREE: 'JumperFree Configuration',
  ADV_USB: 'USB Configuration',
  ADV_USB_MASS: 'USB Mass Storage Device Configuration',
  ADV_CPU: 'CPU Configuration',
  ADV_CHIPSET: 'Chipset',
  ADV_ONBOARD: 'Onboard Devices Configuration',
  ADV_PCI: 'PCIPnP',
  PWR_HW_MONITOR: 'Hardware Monitor',
  BOOT_PRIORITY: 'Boot Device Priority',
  BOOT_HDD: 'Hard Disk Drives',
  BOOT_SETTINGS: 'Boot Settings Configuration',
  BOOT_SECURITY: 'Security Settings',
  TOOLS_EZFLASH: 'ASUS EZ Flash 2',
  TOOLS_SMART: 'S.M.A.R.T. Drive Self-Test',
};

const LEGACY_DISKETTE_OPTIONS: readonly LegacyDisketteOption[] = [
  'Disabled',
  '360K , 5.25 in.',
  '1.2M , 5.25 in.',
  '720K , 3.5 in.',
  '1.44M, 3.5 in.',
  '2.88M, 3.5 in.',
];

const IDE_MODE_OPTIONS: readonly ('Disabled' | 'Compatible' | 'Enhanced')[] = [
  'Disabled',
  'Compatible',
  'Enhanced',
];
const ENHANCED_SUPPORT_OPTIONS: readonly ('S-ATA+P-ATA' | 'S-ATA' | 'P-ATA')[] = [
  'S-ATA+P-ATA',
  'S-ATA',
  'P-ATA',
];
const IDE_TIMEOUT_OPTIONS: readonly number[] = [0, 5, 10, 15, 20, 25, 30, 35];
const LEGACY_USB_OPTIONS: readonly ('Disabled' | 'Enabled' | 'Auto')[] = [
  'Disabled',
  'Enabled',
  'Auto',
];
const USB_20_MODE_OPTIONS: readonly ('FullSpeed' | 'HiSpeed')[] = ['FullSpeed', 'HiSpeed'];
const USB_EMU_OPTIONS: readonly ('Auto' | 'Floppy' | 'Forced FDD' | 'Hard Disk' | 'CDROM')[] = [
  'Auto',
  'Floppy',
  'Forced FDD',
  'Hard Disk',
  'CDROM',
];
const BOOT_GROUP_OPTIONS: readonly BootPriorityGroup[] = [
  'SSD',
  'USB',
  'REMOVABLE',
  'CDROM',
  'DISABLED',
];

export function BiosSetupScreen() {
  const pcId = useWorkstationId();
  const hardware = useSimulationStore((s) => s.hardware);
  const committedBios = useSimulationStore((s) => s.bios);
  const disks = useSimulationStore((s) => s.disks);
  const biosPasswordUnlocked = useSimulationStore((s) => s.biosPasswordUnlocked);

  const saveBiosChanges = useSimulationStore((s) => s.saveBiosChanges);
  const saveBiosAndExit = useSimulationStore((s) => s.saveBiosAndExit);
  const discardBiosAndExit = useSimulationStore((s) => s.discardBiosAndExit);
  const unlockBiosPassword = useSimulationStore((s) => s.unlockBiosPassword);

  const initialSnap = getBiosScreenSnapshot(pcId);
  const [postBios] = useState<BiosConfig>(() => ({
    ...committedBios,
    bootOrder: [...committedBios.bootOrder],
    bootPriorityGroups: [...committedBios.bootPriorityGroups] as [
      BootPriorityGroup,
      BootPriorityGroup,
      BootPriorityGroup,
    ],
  }));
  const [draft, setDraft] = useState<BiosConfig>(() => ({
    ...committedBios,
    bootOrder: [...committedBios.bootOrder],
    bootPriorityGroups: [...committedBios.bootPriorityGroups] as [
      BootPriorityGroup,
      BootPriorityGroup,
      BootPriorityGroup,
    ],
  }));
  const [activeTab, setActiveTab] = useState<BiosTab>(() => initialSnap?.activeTab ?? 'Main');
  const [submenu, setSubmenu] = useState<BiosSubmenuId>(
    () => (initialSnap?.submenu as BiosSubmenuId | null) ?? null
  );
  const [selectedIndex, setSelectedIndex] = useState(() => initialSnap?.selectedIndex ?? 0);
  const [statusMsg, setStatusMsg] = useState('');

  // Dialogs inside BIOS Setup
  const [confirmDialog, setConfirmDialog] = useState<
    null | 'SAVE_EXIT' | 'DISCARD_EXIT' | 'LOAD_DEFAULTS' | 'DISCARD_ONLY' | 'SAVE_ONLY'
  >(null);
  const [confirmChoice, setConfirmChoice] = useState<'OK' | 'CANCEL'>('OK');
  const [passwordModal, setPasswordModal] = useState<null | 'SUPERVISOR' | 'USER'>(null);
  const [passInput, setPassInput] = useState('');
  const [dateEditModal, setDateEditModal] = useState<null | 'DATE' | 'TIME'>(null);
  const [dateTimeInput, setDateTimeInput] = useState('');
  const [helpModalOpen, setHelpModalOpen] = useState(false);
  const [optionPopup, setOptionPopup] = useState<null | {
    title: string;
    options: readonly string[];
    selectedIdx: number;
    onSelect: (val: string) => void;
  }>(null);

  useEffect(() => {
    if (confirmDialog) {
      setConfirmChoice('OK');
    }
  }, [confirmDialog]);

  useEffect(() => {
    if (!passwordModal && !dateEditModal) return;
    const onModalKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        setPasswordModal(null);
        setDateEditModal(null);
      }
    };
    window.addEventListener('keydown', onModalKeyDown);
    return () => window.removeEventListener('keydown', onModalKeyDown);
  }, [dateEditModal, passwordModal]);

  // Supervisor password lock on BIOS entry
  const [setupPassInput, setSetupPassInput] = useState('');
  const [setupPassErr, setSetupPassErr] = useState('');
  const lockedBySupervisor = Boolean(committedBios.supervisorPassword) && !biosPasswordUnlocked;

  // Live hardware telemetry & CMOS clock
  const [sensorTick, setSensorTick] = useState(0);
  useEffect(() => {
    const id = window.setInterval(() => {
      setSensorTick((t) => t + 1);
      setDraft((prev) => {
        const parts = prev.systemTime.split(':').map(Number);
        if (parts.length !== 3 || parts.some(Number.isNaN)) return prev;
        let [hh, mm, ss] = parts;
        ss += 1;
        if (ss >= 60) {
          ss = 0;
          mm += 1;
        }
        if (mm >= 60) {
          mm = 0;
          hh = (hh + 1) % 24;
        }
        const nextTime = `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}:${String(ss).padStart(2, '0')}`;
        return { ...prev, systemTime: nextTime };
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, []);

  const cpu = getCpuSpec(hardware.cpuId);
  const ssd = disks.find((d) => d.key === 'disk-0');
  const usb = disks.find((d) => d.isRemovable);
  // Authentic POST-time CMOS drive detection (both Main and Boot only list drives detected at POST,
  // so enabling ATA/IDE Configuration or USB Functions requires F10 Save & Exit + Reboot first)
  const ssdConnected = isDiskPhysicallyConnected(ssd, hardware, postBios);
  const usbConnected = isDiskPhysicallyConnected(usb, hardware, postBios);
  const ssdVisibleInHdd = ssdConnected;
  const usbVisibleInHdd = usbConnected;
  const usbFirstInHdd =
    usbVisibleInHdd &&
    (!ssdVisibleInHdd ||
      (draft.bootOrder.indexOf('USB') !== -1 &&
        draft.bootOrder.indexOf('USB') < draft.bootOrder.indexOf('SSD')));

  const openSubmenu = useCallback((id: Exclude<BiosSubmenuId, null>) => {
    setSubmenu(id);
    setSelectedIndex(0);
  }, []);

  const exitSubmenu = useCallback(() => {
    if (submenu === 'ADV_USB_MASS') {
      setSubmenu('ADV_USB');
      setSelectedIndex(0);
    } else {
      setSubmenu(null);
      setSelectedIndex(0);
    }
  }, [submenu]);

  const openOptionsPopup = useCallback(
    (options: readonly string[], currentValue: string, onSelect: (val: string) => void) => {
      const curIdx = options.indexOf(currentValue);
      setOptionPopup({
        title: 'Options',
        options,
        selectedIdx: curIdx === -1 ? 0 : curIdx,
        onSelect,
      });
    },
    []
  );

  const setBootPrioritySlotTo = useCallback(
    (slotIndex: 0 | 1 | 2, targetGroup: BootPriorityGroup) => {
      setDraft((prev) => {
        const nextGroups = [...prev.bootPriorityGroups] as [
          BootPriorityGroup,
          BootPriorityGroup,
          BootPriorityGroup,
        ];
        const current = nextGroups[slotIndex];
        if (current === targetGroup) return prev;
        if (targetGroup !== 'DISABLED') {
          const existingPos = nextGroups.indexOf(targetGroup);
          if (existingPos !== -1 && existingPos !== slotIndex) {
            nextGroups[existingPos] = current;
          }
        }
        nextGroups[slotIndex] = targetGroup;
        return {
          ...prev,
          bootPriorityGroups: nextGroups,
          bootOrder: computeBootOrderFromPriorityGroups(nextGroups),
        };
      });
    },
    []
  );

  const setHddFirstDrive = useCallback(
    (wantUsbFirst: boolean) => {
      setDraft((prev) => {
        const prevUsbFirst =
          usbVisibleInHdd &&
          (!ssdVisibleInHdd ||
            (prev.bootOrder.indexOf('USB') !== -1 &&
              prev.bootOrder.indexOf('USB') < prev.bootOrder.indexOf('SSD')));
        if (wantUsbFirst === prevUsbFirst) return prev;
        const nextGroups = [...prev.bootPriorityGroups] as [
          BootPriorityGroup,
          BootPriorityGroup,
          BootPriorityGroup,
        ];
        const ssdIdx = nextGroups.indexOf('SSD');
        const usbIdx = nextGroups.indexOf('USB');
        if (ssdIdx !== -1 && usbIdx !== -1) {
          nextGroups[ssdIdx] = 'USB';
          nextGroups[usbIdx] = 'SSD';
        } else if (ssdIdx !== -1 && wantUsbFirst) {
          nextGroups[ssdIdx] = 'USB';
        } else if (usbIdx !== -1 && !wantUsbFirst) {
          nextGroups[usbIdx] = 'SSD';
        }
        const nextOrder = computeBootOrderFromPriorityGroups(nextGroups);
        const oSsd = nextOrder.indexOf('SSD');
        const oUsb = nextOrder.indexOf('USB');
        if (
          oSsd !== -1 &&
          oUsb !== -1 &&
          ((wantUsbFirst && oUsb > oSsd) || (!wantUsbFirst && oSsd > oUsb))
        ) {
          const tmp = nextOrder[oSsd];
          nextOrder[oSsd] = nextOrder[oUsb];
          nextOrder[oUsb] = tmp;
        }
        return {
          ...prev,
          bootPriorityGroups: nextGroups,
          bootOrder: nextOrder,
        };
      });
    },
    [ssdVisibleInHdd, usbVisibleInHdd]
  );

  const cycleBootPrioritySlot = useCallback(
    (slotIndex: 0 | 1 | 2, dir: -1 | 1 = 1) => {
      const availableOptions: BootPriorityGroup[] = BOOT_GROUP_OPTIONS.filter((g) => {
        if (g === 'SSD' && !ssdVisibleInHdd) return false;
        if (g === 'USB' && !usbVisibleInHdd) return false;
        return true;
      });
      if (availableOptions.length === 0) return;

      setDraft((prev) => {
        const nextGroups = [...prev.bootPriorityGroups] as [
          BootPriorityGroup,
          BootPriorityGroup,
          BootPriorityGroup,
        ];
        const current = nextGroups[slotIndex];
        const currIdx = availableOptions.indexOf(current);
        const safeIdx = currIdx === -1 ? 0 : currIdx;
        const nextVal =
          availableOptions[(safeIdx + dir + availableOptions.length) % availableOptions.length];
        if (nextVal !== 'DISABLED') {
          const existingPos = nextGroups.indexOf(nextVal);
          if (existingPos !== -1 && existingPos !== slotIndex) {
            nextGroups[existingPos] = current;
          }
        }
        nextGroups[slotIndex] = nextVal;
        return {
          ...prev,
          bootPriorityGroups: nextGroups,
          bootOrder: computeBootOrderFromPriorityGroups(nextGroups),
        };
      });
    },
    [ssdVisibleInHdd, usbVisibleInHdd]
  );

  const infoLines: string[] = useMemo(() => {
    if (submenu !== 'ADV_USB') return [];
    const parts: string[] = [];
    if (draft.usbControllerEnabled) {
      if (usb && usb.attached) parts.push('1 Drive');
      if (hardware.connections.keyboardConnected) parts.push('1 Keyboard');
      if (hardware.connections.mouseConnected) parts.push('1 Mouse');
    }
    const enabledSummary = parts.length > 0 ? parts.join(', ') : 'None';
    return [
      'Module Version - 2.24.2-13.4',
      'USB Devices Enabled :',
      `  ${enabledSummary}`,
    ];
  }, [
    draft.usbControllerEnabled,
    hardware.connections.keyboardConnected,
    hardware.connections.mouseConnected,
    submenu,
    usb,
  ]);

  const rows: BiosRowItem[] = useMemo(() => {
    const toggle = (key: keyof BiosConfig) => () =>
      setDraft((p) => ({ ...p, [key]: !p[key] }));

    const boolPopup = (
      key: keyof BiosConfig,
      current: boolean,
      labels: readonly [string, string] = ['Disabled', 'Enabled']
    ) => () =>
      openOptionsPopup(labels, current ? labels[1] : labels[0], (val) => {
        setDraft((p) => ({ ...p, [key]: val === labels[1] }));
      });

    const cycleSataMode = (dir: -1 | 1 = 1) =>
      setDraft((p) => {
        const modes: Array<'AHCI' | 'IDE' | 'RAID'> = ['AHCI', 'IDE', 'RAID'];
        return {
          ...p,
          sataMode: modes[(modes.indexOf(p.sataMode) + dir + modes.length) % modes.length],
        };
      });

    const sataModePopup = () =>
      openOptionsPopup(['AHCI', 'IDE', 'RAID'], draft.sataMode, (val) => {
        setDraft((p) => ({ ...p, sataMode: val as 'AHCI' | 'IDE' | 'RAID' }));
      });

    const cycleAcpiSuspend = () =>
      setDraft((p) => ({
        ...p,
        acpiSuspendType: p.acpiSuspendType === 'S3 (STR)' ? 'S1 (POS)' : 'S3 (STR)',
      }));

    const cycleAcLoss = (dir: -1 | 1 = 1) =>
      setDraft((p) => {
        const opts: Array<'Power Off' | 'Power On' | 'Last State'> = [
          'Power Off',
          'Power On',
          'Last State',
        ];
        return {
          ...p,
          restoreOnAcLoss: opts[(opts.indexOf(p.restoreOnAcLoss) + dir + opts.length) % opts.length],
        };
      });

    const cpuTemp = cpu.baseTempC + (sensorTick % 3) - 1;
    const mbTemp = 33 + (sensorTick % 2);
    const cpuFan = 1320 + ((sensorTick * 17) % 55);
    const sysFan = 960 + ((sensorTick * 13) % 40);

    // ================= NESTED SUBMENUS =================
    if (submenu === 'MAIN_PRIMARY_SATA') {
      return [
        {
          id: 'sata-dev-type',
          label: 'Device',
          value: ssdConnected && ssd ? 'Hard Disk' : 'Not Detected',
          help: 'Storage device type attached to Primary SATA Port 1.',
          readonly: true,
        },
        {
          id: 'sata-dev-model',
          label: 'Vendor / Model',
          value: ssdConnected && ssd ? ssd.model : '[None]',
          help: 'Single installed solid-state drive detected on SATA III controller.',
          readonly: true,
        },
        {
          id: 'sata-dev-cap',
          label: 'Size',
          value: ssdConnected ? '256 GB (238.4 GB Usable)' : '0 MB',
          help: 'Formatted binary capacity vs marketed 256 GB capacity.',
          readonly: true,
        },
        {
          id: 'sata-dev-iface',
          label: 'Interface',
          value: ssdConnected ? 'SATA III 6.0Gb/s' : 'N/A',
          help: 'Serial ATA interface link speed.',
          readonly: true,
        },
        {
          id: 'sata-dev-lba',
          label: 'LBA Mode / Block Mode',
          value: ssdConnected ? 'Supported / 16 Sectors' : 'N/A',
          help: 'Logical Block Addressing support.',
          readonly: true,
        },
        {
          id: 'sata-dev-smart',
          label: 'S.M.A.R.T. Monitoring',
          value: `[${draft.smartMonitoring ? 'Enabled' : 'Disabled'}]`,
          help: 'Enable Self-Monitoring, Analysis, and Reporting Technology for MidasForce SSD.',
          options: ['Disabled', 'Enabled'],
          activeOption: draft.smartMonitoring ? 'Enabled' : 'Disabled',
          onActivate: boolPopup('smartMonitoring', draft.smartMonitoring),
          onStep: toggle('smartMonitoring'),
        },
      ];
    }

    if (submenu === 'ADV_CPU') {
      return [
        {
          id: 'sub-cpu-brand',
          label: 'Processor Type',
          value: cpu.name,
          help: 'Installed LGA1155 processor model.',
          readonly: true,
        },
        {
          id: 'sub-cpu-l3',
          label: 'Cache L3',
          value: `${cpu.cacheMb * 1024} KB`,
          help: 'Shared L3 processor cache size.',
          readonly: true,
        },
        {
          id: 'cpu-vt',
          label: 'Intel Virtualization Tech',
          value: `[${draft.virtualization ? 'Enabled' : 'Disabled'}]`,
          help: 'Allows a hardware platform to run multiple operating systems simultaneously (VT-x).',
          options: ['Disabled', 'Enabled'],
          activeOption: draft.virtualization ? 'Enabled' : 'Disabled',
          onActivate: boolPopup('virtualization', draft.virtualization),
          onStep: toggle('virtualization'),
        },
        {
          id: 'cpu-ht',
          label: 'Hyper-Threading Technology',
          value: `[${draft.hyperThreading ? 'Enabled' : 'Disabled'}]`,
          help: 'Enables logical processor threads in Windows.',
          options: ['Disabled', 'Enabled'],
          activeOption: draft.hyperThreading ? 'Enabled' : 'Disabled',
          onActivate: boolPopup('hyperThreading', draft.hyperThreading),
          onStep: toggle('hyperThreading'),
        },
        {
          id: 'cpu-xd',
          label: 'Execute Disable Bit',
          value: `[${draft.executeDisableBit ? 'Enabled' : 'Disabled'}]`,
          help: 'Hardware memory protection required by Windows 10 64-bit.',
          options: ['Disabled', 'Enabled'],
          activeOption: draft.executeDisableBit ? 'Enabled' : 'Disabled',
          onActivate: boolPopup('executeDisableBit', draft.executeDisableBit),
          onStep: toggle('executeDisableBit'),
        },
        {
          id: 'cpu-eist',
          label: 'Intel(R) SpeedStep(tm) tech',
          value: `[${draft.eistEnabled ? 'Enabled' : 'Disabled'}]`,
          help: 'Dynamic frequency and voltage scaling.',
          options: ['Disabled', 'Enabled'],
          activeOption: draft.eistEnabled ? 'Enabled' : 'Disabled',
          onActivate: boolPopup('eistEnabled', draft.eistEnabled),
          onStep: toggle('eistEnabled'),
        },
      ];
    }

    if (submenu === 'MAIN_IDE') {
      const effectiveIdeMode: 'Disabled' | 'Compatible' | 'Enhanced' = draft.sataControllerEnabled
        ? draft.ideConfiguration === 'Disabled'
          ? 'Enhanced'
          : draft.ideConfiguration
        : 'Disabled';

      const cycleIdeMode = (dir: -1 | 1 = 1) =>
        setDraft((p) => {
          const cur: 'Disabled' | 'Compatible' | 'Enhanced' = p.sataControllerEnabled
            ? p.ideConfiguration === 'Disabled'
              ? 'Enhanced'
              : p.ideConfiguration
            : 'Disabled';
          const idx = IDE_MODE_OPTIONS.indexOf(cur);
          const next = IDE_MODE_OPTIONS[(idx + dir + IDE_MODE_OPTIONS.length) % IDE_MODE_OPTIONS.length];
          return {
            ...p,
            ideConfiguration: next,
            sataControllerEnabled: next !== 'Disabled',
          };
        });

      const cycleEnhancedSupport = (dir: -1 | 1 = 1) =>
        setDraft((p) => {
          const idx = ENHANCED_SUPPORT_OPTIONS.indexOf(p.enhancedModeSupportOn);
          const next =
            ENHANCED_SUPPORT_OPTIONS[
              (idx + dir + ENHANCED_SUPPORT_OPTIONS.length) % ENHANCED_SUPPORT_OPTIONS.length
            ];
          return { ...p, enhancedModeSupportOn: next };
        });

      const cycleTimeout = (dir: -1 | 1 = 1) =>
        setDraft((p) => {
          const idx = IDE_TIMEOUT_OPTIONS.indexOf(p.ideDetectTimeoutSec);
          const safeIdx = idx === -1 ? IDE_TIMEOUT_OPTIONS.length - 1 : idx;
          const next =
            IDE_TIMEOUT_OPTIONS[
              (safeIdx + dir + IDE_TIMEOUT_OPTIONS.length) % IDE_TIMEOUT_OPTIONS.length
            ];
          return { ...p, ideDetectTimeoutSec: next };
        });

      const ideRows: BiosRowItem[] = [
        {
          id: 'ide-cfg',
          label: 'ATA/IDE Configuration',
          value: `[${effectiveIdeMode}]`,
          help: 'Set to Enhanced to detect attached SATA hard disks (MidasForce SSD).',
          options: [...IDE_MODE_OPTIONS],
          activeOption: effectiveIdeMode,
          onActivate: () =>
            openOptionsPopup(IDE_MODE_OPTIONS, effectiveIdeMode, (val) => {
              const next = val as 'Disabled' | 'Compatible' | 'Enhanced';
              setDraft((p) => ({
                ...p,
                ideConfiguration: next,
                sataControllerEnabled: next !== 'Disabled',
              }));
            }),
          onStep: (dir) => cycleIdeMode(dir),
        },
      ];

      if (effectiveIdeMode === 'Enhanced') {
        ideRows.push({
          id: 'ide-enhanced-mode',
          label: 'Enhanced Mode Support On',
          value: `[${draft.enhancedModeSupportOn}]`,
          help: 'Select channels supported in Enhanced ATA/IDE mode.',
          indent: true,
          options: [...ENHANCED_SUPPORT_OPTIONS],
          activeOption: draft.enhancedModeSupportOn,
          onActivate: () =>
            openOptionsPopup(ENHANCED_SUPPORT_OPTIONS, draft.enhancedModeSupportOn, (val) => {
              setDraft((p) => ({
                ...p,
                enhancedModeSupportOn: val as 'S-ATA+P-ATA' | 'S-ATA' | 'P-ATA',
              }));
            }),
          onStep: (dir) => cycleEnhancedSupport(dir),
        });
      }

      ideRows.push(
        {
          id: 'ide-timeout',
          label: 'IDE Detect Time Out (Sec)',
          value: `[${draft.ideDetectTimeoutSec}]`,
          help: 'Select the time out value for detecting ATA/ATAPI devices.',
          spacerBefore: true,
          options: IDE_TIMEOUT_OPTIONS.map(String),
          activeOption: String(draft.ideDetectTimeoutSec),
          onActivate: () =>
            openOptionsPopup(
              IDE_TIMEOUT_OPTIONS.map(String),
              String(draft.ideDetectTimeoutSec),
              (val) => {
                setDraft((p) => ({ ...p, ideDetectTimeoutSec: Number(val) }));
              }
            ),
          onStep: (dir) => cycleTimeout(dir),
        },
        {
          id: 'ide-sata-as',
          label: 'Configure SATA as',
          value: `[${draft.sataMode}]`,
          help: 'Select SATA host controller mode (AHCI recommended for MidasForce SSD & Windows 10).',
          options: ['AHCI', 'IDE', 'RAID'],
          activeOption: draft.sataMode,
          onActivate: sataModePopup,
          onStep: (dir) => cycleSataMode(dir),
        }
      );

      return ideRows;
    }

    if (submenu === 'ADV_JUMPERFREE') {
      return [
        {
          id: 'jf-ai',
          label: 'AI Overclocking',
          value: '[Auto]',
          help: 'Select target CPU/memory tuning mode.',
          readonly: true,
        },
        {
          id: 'jf-dram',
          label: 'DRAM Frequency',
          value: '[Auto]',
          help: 'Automatically configures DDR3 memory frequency from SPD.',
          readonly: true,
        },
        {
          id: 'hw-spread',
          label: 'Clock Spread Spectrum',
          value: `[${draft.spreadSpectrum ? 'Enabled' : 'Disabled'}]`,
          help: 'Reduces EMI emissions from motherboard clock generator.',
          options: ['Disabled', 'Enabled'],
          activeOption: draft.spreadSpectrum ? 'Enabled' : 'Disabled',
          onActivate: boolPopup('spreadSpectrum', draft.spreadSpectrum),
          onStep: toggle('spreadSpectrum'),
        },
      ];
    }

    if (submenu === 'ADV_USB') {
      const cycleLegacyUsb = (dir: -1 | 1 = 1) =>
        setDraft((p) => {
          const idx = LEGACY_USB_OPTIONS.indexOf(p.legacyUsbSupportMode);
          const next =
            LEGACY_USB_OPTIONS[
              (idx + dir + LEGACY_USB_OPTIONS.length) % LEGACY_USB_OPTIONS.length
            ];
          return {
            ...p,
            legacyUsbSupportMode: next,
            legacyUsbSupport: next !== 'Disabled',
          };
        });

      const cycleUsb20Mode = (dir: -1 | 1 = 1) =>
        setDraft((p) => {
          const idx = USB_20_MODE_OPTIONS.indexOf(p.usb20ControllerMode);
          const next =
            USB_20_MODE_OPTIONS[
              (idx + dir + USB_20_MODE_OPTIONS.length) % USB_20_MODE_OPTIONS.length
            ];
          return { ...p, usb20ControllerMode: next };
        });

      const usbRows: BiosRowItem[] = [
        {
          id: 'usb-ctrl',
          label: 'USB Functions',
          value: `[${draft.usbControllerEnabled ? 'Enabled' : 'Disabled'}]`,
          help: 'Enable or disable onboard USB host controllers.',
          options: ['Disabled', 'Enabled'],
          activeOption: draft.usbControllerEnabled ? 'Enabled' : 'Disabled',
          onActivate: boolPopup('usbControllerEnabled', draft.usbControllerEnabled),
          onStep: toggle('usbControllerEnabled'),
        },
      ];

      if (draft.usbControllerEnabled) {
        usbRows.push(
          {
            id: 'usb-20-ctrl',
            label: 'USB 2.0 Controller',
            value: `[${draft.usb20Controller ? 'Enabled' : 'Disabled'}]`,
            help: 'Enable or disable USB 2.0 EHCI controller.',
            options: ['Disabled', 'Enabled'],
            activeOption: draft.usb20Controller ? 'Enabled' : 'Disabled',
            onActivate: boolPopup('usb20Controller', draft.usb20Controller),
            onStep: toggle('usb20Controller'),
          },
          {
            id: 'usb-legacy',
            label: 'Legacy USB Support',
            value: `[${draft.legacyUsbSupportMode}]`,
            help: 'Enables support for legacy USB devices. Auto disables legacy support if no USB devices are connected.',
            options: [...LEGACY_USB_OPTIONS],
            activeOption: draft.legacyUsbSupportMode,
            onActivate: () =>
              openOptionsPopup(LEGACY_USB_OPTIONS, draft.legacyUsbSupportMode, (val) => {
                const next = val as 'Disabled' | 'Enabled' | 'Auto';
                setDraft((p) => ({
                  ...p,
                  legacyUsbSupportMode: next,
                  legacyUsbSupport: next !== 'Disabled',
                }));
              }),
            onStep: (dir) => cycleLegacyUsb(dir),
          },
          {
            id: 'usb-20-mode',
            label: 'USB 2.0 Controller Mode',
            value: `[${draft.usb20ControllerMode}]`,
            help: 'Configures the USB 2.0 controller in HiSpeed (480Mbps) or FullSpeed (12Mbps).',
            options: [...USB_20_MODE_OPTIONS],
            activeOption: draft.usb20ControllerMode,
            onActivate: () =>
              openOptionsPopup(USB_20_MODE_OPTIONS, draft.usb20ControllerMode, (val) => {
                setDraft((p) => ({ ...p, usb20ControllerMode: val as 'FullSpeed' | 'HiSpeed' }));
              }),
            onStep: (dir) => cycleUsb20Mode(dir),
          },
          {
            id: 'usb-mass-sub',
            label: '► USB Mass Storage Device Configuration',
            help: 'Configure USB mass storage device emulation and boot support.',
            isSubmenu: true,
            spacerBefore: true,
            onActivate: () => openSubmenu('ADV_USB_MASS'),
          }
        );
      }

      return usbRows;
    }

    if (submenu === 'ADV_USB_MASS') {
      const cycleEmu = (dir: -1 | 1 = 1) =>
        setDraft((p) => {
          const idx = USB_EMU_OPTIONS.indexOf(p.usbMassStorageEmulation);
          const next =
            USB_EMU_OPTIONS[(idx + dir + USB_EMU_OPTIONS.length) % USB_EMU_OPTIONS.length];
          return { ...p, usbMassStorageEmulation: next };
        });

      return [
        {
          id: 'usb-mass-delay',
          label: 'USB Mass Storage Reset Delay',
          value: '[20 Sec]',
          help: 'Number of seconds POST waits for the USB mass storage device after start unit command.',
          readonly: true,
        },
        {
          id: 'usb-detected',
          label: 'Device #1',
          value: usb?.attached && draft.usbControllerEnabled ? 'USB:SanDisk' : 'None',
          help: 'Currently attached USB mass storage media.',
          readonly: true,
        },
        {
          id: 'usb-mass-emu',
          label: 'Emulation Type',
          value: `[${draft.usbMassStorageEmulation}]`,
          help: 'If Auto, USB devices less than 530MB are emulated as Floppy and remaining as Hard Disk.',
          options: [...USB_EMU_OPTIONS],
          activeOption: draft.usbMassStorageEmulation,
          onActivate: () =>
            openOptionsPopup(USB_EMU_OPTIONS, draft.usbMassStorageEmulation, (val) => {
              setDraft((p) => ({
                ...p,
                usbMassStorageEmulation: val as
                  | 'Auto'
                  | 'Floppy'
                  | 'Forced FDD'
                  | 'Hard Disk'
                  | 'CDROM',
              }));
            }),
          onStep: (dir) => cycleEmu(dir),
        },
        {
          id: 'usb-mass',
          label: 'USB Mass Storage Boot',
          value: `[${draft.usbMassStorageBoot ? 'Enabled' : 'Disabled'}]`,
          help: 'Allow booting from connected USB mass storage devices.',
          options: ['Disabled', 'Enabled'],
          activeOption: draft.usbMassStorageBoot ? 'Enabled' : 'Disabled',
          onActivate: boolPopup('usbMassStorageBoot', draft.usbMassStorageBoot),
          onStep: toggle('usbMassStorageBoot'),
        },
      ];
    }

    if (submenu === 'ADV_CHIPSET') {
      const cycleGfx = () =>
        setDraft((p) => ({
          ...p,
          primaryGraphicsAdapter:
            p.primaryGraphicsAdapter === 'PCI Express' ? 'Onboard' : 'PCI Express',
        }));

      const toggleSataCtrl = () =>
        setDraft((p) => {
          const nextEnabled = !p.sataControllerEnabled;
          return {
            ...p,
            sataControllerEnabled: nextEnabled,
            ideConfiguration: nextEnabled ? 'Enhanced' : 'Disabled',
          };
        });

      return [
        {
          id: 'pci-gfx',
          label: 'Primary Graphics Adapter',
          value: `[${draft.primaryGraphicsAdapter}]`,
          help: 'Select primary video display controller.',
          options: ['PCI Express', 'Onboard'],
          activeOption: draft.primaryGraphicsAdapter,
          onActivate: () =>
            openOptionsPopup(['PCI Express', 'Onboard'], draft.primaryGraphicsAdapter, (val) => {
              setDraft((p) => ({
                ...p,
                primaryGraphicsAdapter: val as 'PCI Express' | 'Onboard',
              }));
            }),
          onStep: cycleGfx,
        },
        {
          id: 'sata-ctrl',
          label: 'OnChip SATA Controller',
          value: `[${draft.sataControllerEnabled ? 'Enabled' : 'Disabled'}]`,
          help: 'Enable or disable onboard SATA controller (synced with Main > IDE Configuration).',
          options: ['Disabled', 'Enabled'],
          activeOption: draft.sataControllerEnabled ? 'Enabled' : 'Disabled',
          onActivate: () =>
            openOptionsPopup(
              ['Disabled', 'Enabled'],
              draft.sataControllerEnabled ? 'Enabled' : 'Disabled',
              (val) => {
                const nextEnabled = val === 'Enabled';
                setDraft((p) => ({
                  ...p,
                  sataControllerEnabled: nextEnabled,
                  ideConfiguration: nextEnabled ? 'Enhanced' : 'Disabled',
                }));
              }
            ),
          onStep: toggleSataCtrl,
        },
        {
          id: 'sata-mode',
          label: 'SATA Mode Selection',
          value: `[${draft.sataMode}]`,
          help: 'AHCI (standard), IDE (legacy), or RAID (requires Load Driver in Windows Setup).',
          options: ['AHCI', 'IDE', 'RAID'],
          activeOption: draft.sataMode,
          onActivate: sataModePopup,
          onStep: (dir) => cycleSataMode(dir),
        },
        {
          id: 'acpi-apic',
          label: 'ACPI APIC Support',
          value: `[${draft.acpiApicSupport ? 'Enabled' : 'Disabled'}]`,
          help: 'Include ACPI APIC table pointer in RSDT pointer list.',
          options: ['Disabled', 'Enabled'],
          activeOption: draft.acpiApicSupport ? 'Enabled' : 'Disabled',
          onActivate: boolPopup('acpiApicSupport', draft.acpiApicSupport),
          onStep: toggle('acpiApicSupport'),
        },
        {
          id: 'hw-chassis',
          label: 'Chassis Intrusion Detection',
          value: `[${draft.chassisIntrusion ? 'Enabled' : 'Disabled'}]`,
          help: 'Log chassis cover open events.',
          options: ['Disabled', 'Enabled'],
          activeOption: draft.chassisIntrusion ? 'Enabled' : 'Disabled',
          onActivate: boolPopup('chassisIntrusion', draft.chassisIntrusion),
          onStep: toggle('chassisIntrusion'),
        },
      ];
    }

    if (submenu === 'ADV_ONBOARD') {
      return [
        {
          id: 'onboard-lan',
          label: 'Onboard Realtek GbE LAN',
          value: `[${draft.onboardLan ? 'Enabled' : 'Disabled'}]`,
          help: 'Enable or disable integrated Ethernet adapter.',
          options: ['Disabled', 'Enabled'],
          activeOption: draft.onboardLan ? 'Enabled' : 'Disabled',
          onActivate: boolPopup('onboardLan', draft.onboardLan),
          onStep: toggle('onboardLan'),
        },
        {
          id: 'onboard-pxe',
          label: 'Onboard LAN Boot ROM',
          value: `[${draft.onboardLanBootRom ? 'Enabled' : 'Disabled'}]`,
          help: 'Enable PXE network boot option in Boot Priority.',
          options: ['Disabled', 'Enabled'],
          activeOption: draft.onboardLanBootRom ? 'Enabled' : 'Disabled',
          onActivate: boolPopup('onboardLanBootRom', draft.onboardLanBootRom),
          onStep: toggle('onboardLanBootRom'),
        },
        {
          id: 'onboard-audio',
          label: 'High Definition Audio',
          value: `[${draft.onboardAudio ? 'Enabled' : 'Disabled'}]`,
          help: 'Enable or disable onboard HD Audio codec.',
          options: ['Disabled', 'Enabled'],
          activeOption: draft.onboardAudio ? 'Enabled' : 'Disabled',
          onActivate: boolPopup('onboardAudio', draft.onboardAudio),
          onStep: toggle('onboardAudio'),
        },
      ];
    }

    if (submenu === 'ADV_PCI') {
      const cycleLatency = (dir: -1 | 1 = 1) =>
        setDraft((p) => {
          const vals: Array<32 | 64 | 128> = [32, 64, 128];
          return {
            ...p,
            pciLatencyTimer: vals[(vals.indexOf(p.pciLatencyTimer) + dir + vals.length) % vals.length],
          };
        });
      return [
        {
          id: 'pci-pnp',
          label: 'Plug And Play O/S',
          value: `[${draft.plugAndPlayOs ? 'Yes' : 'No'}]`,
          help: 'No: lets the BIOS configure all the devices in the system. Yes: lets the OS configure Plug and Play devices.',
          options: ['No', 'Yes'],
          activeOption: draft.plugAndPlayOs ? 'Yes' : 'No',
          onActivate: boolPopup('plugAndPlayOs', draft.plugAndPlayOs, ['No', 'Yes']),
          onStep: toggle('plugAndPlayOs'),
        },
        {
          id: 'pci-lat',
          label: 'PCI Latency Timer',
          value: `[${draft.pciLatencyTimer}]`,
          help: 'Value in units of PCI clocks for PCI device latency timer register.',
          options: ['32', '64', '128'],
          activeOption: String(draft.pciLatencyTimer),
          onActivate: () =>
            openOptionsPopup(['32', '64', '128'], String(draft.pciLatencyTimer), (val) => {
              setDraft((p) => ({ ...p, pciLatencyTimer: Number(val) as 32 | 64 | 128 }));
            }),
          onStep: (dir) => cycleLatency(dir),
        },
      ];
    }

    if (submenu === 'PWR_HW_MONITOR') {
      return [
        {
          id: 'mon-cpu-temp',
          label: 'CPU Temperature',
          value: `${cpuTemp}°C / ${Math.round(cpuTemp * 1.8 + 32)}°F`,
          help: 'Real-time CPU thermal sensor.',
          readonly: true,
        },
        {
          id: 'mon-mb-temp',
          label: 'System / Motherboard Temp',
          value: `${mbTemp}°C / ${Math.round(mbTemp * 1.8 + 32)}°F`,
          help: 'H61 chipset ambient sensor.',
          readonly: true,
        },
        {
          id: 'mon-cpu-fan',
          label: 'CPU Fan Speed',
          value: `${cpuFan} RPM`,
          help: 'CPU cooler PWM tachometer.',
          readonly: true,
        },
        {
          id: 'mon-sys-fan',
          label: 'System Fan Speed',
          value: `${sysFan} RPM`,
          help: 'Chassis fan speed.',
          readonly: true,
        },
        {
          id: 'mon-vcore',
          label: 'CPU Vcore',
          value: '1.168 V',
          help: 'Processor core supply voltage.',
          readonly: true,
        },
        {
          id: 'mon-3v3',
          label: '3.3V / 5V / 12V Rails',
          value: '3.31V / 5.04V / 12.09V',
          help: 'ATX PSU voltage rail readings.',
          readonly: true,
        },
      ];
    }

    if (submenu === 'BOOT_PRIORITY') {
      const formatGroupLabel = (group: BootPriorityGroup): string => {
        if (group === 'SSD') {
          return ssdVisibleInHdd ? '[HDD:4M-MidasForce ]' : '[Not Detected]';
        }
        if (group === 'USB') {
          return usbVisibleInHdd ? '[USB:SanDisk]' : '[Not Connected]';
        }
        if (group === 'REMOVABLE') return '[Removable Dev.]';
        if (group === 'CDROM') {
          return hardware.opticalAttached && draft.cdromBootEnabled
            ? '[ATAPI CD-ROM]'
            : '[Disabled]';
        }
        return '[Disabled]';
      };

      const priorityPopupEntries: Array<{ group: BootPriorityGroup; label: string }> = [];
      if (ssdVisibleInHdd) {
        priorityPopupEntries.push({ group: 'SSD', label: 'HDD:4M-MidasForce ' });
      }
      if (usbVisibleInHdd) {
        priorityPopupEntries.push({ group: 'USB', label: 'USB:SanDisk' });
      }
      priorityPopupEntries.push({ group: 'REMOVABLE', label: 'Removable Dev.' });
      if (hardware.opticalAttached && draft.cdromBootEnabled) {
        priorityPopupEntries.push({ group: 'CDROM', label: 'ATAPI CD-ROM' });
      }
      priorityPopupEntries.push({ group: 'DISABLED', label: 'Disabled' });

      const openPriorityPopup = (slotIndex: 0 | 1 | 2) => () => {
        const currentGroup = draft.bootPriorityGroups[slotIndex];
        const labels = priorityPopupEntries.map((e) => e.label);
        const curEntry = priorityPopupEntries.find((e) => e.group === currentGroup);
        openOptionsPopup(labels, curEntry?.label ?? 'Disabled', (chosenLabel) => {
          const found = priorityPopupEntries.find((e) => e.label === chosenLabel);
          if (found) {
            setBootPrioritySlotTo(slotIndex, found.group);
          }
        });
      };

      const priorityHelp =
        'Specifies the boot sequence from the available devices.\n\nA device enclosed in parenthesis has been disabled in the corresponding type menu.';

      return [
        {
          id: 'sub-boot-1',
          label: '1st Boot Device',
          value: formatGroupLabel(draft.bootPriorityGroups[0]),
          help: priorityHelp,
          onActivate: openPriorityPopup(0),
          onStep: (dir) => cycleBootPrioritySlot(0, dir),
        },
        {
          id: 'sub-boot-2',
          label: '2nd Boot Device',
          value: formatGroupLabel(draft.bootPriorityGroups[1]),
          help: priorityHelp,
          onActivate: openPriorityPopup(1),
          onStep: (dir) => cycleBootPrioritySlot(1, dir),
        },
        {
          id: 'sub-boot-3',
          label: '3rd Boot Device',
          value: formatGroupLabel(draft.bootPriorityGroups[2]),
          help: priorityHelp,
          onActivate: openPriorityPopup(2),
          onStep: (dir) => cycleBootPrioritySlot(2, dir),
        },
      ];
    }

    if (submenu === 'BOOT_HDD') {
      const swapSsdAndUsb = () => setHddFirstDrive(!usbFirstInHdd);

      const hddName = 'HDD:4M-MidasForce ';
      const usbName = 'USB:SanDisk';
      const hddLabel = `[${hddName}]`;
      const usbLabel = `[${usbName}]`;

      if (ssdVisibleInHdd && usbVisibleInHdd) {
        const hddOptions = [hddName, usbName] as const;
        return [
          {
            id: 'hdd-1st',
            label: '1st Drive',
            value: usbFirstInHdd ? usbLabel : hddLabel,
            help: 'Specifies the boot sequence from the available devices.',
            onActivate: () =>
              openOptionsPopup(hddOptions, usbFirstInHdd ? usbName : hddName, (val) => {
                setHddFirstDrive(val === usbName);
              }),
            onStep: swapSsdAndUsb,
          },
          {
            id: 'hdd-2nd',
            label: '2nd Drive',
            value: usbFirstInHdd ? hddLabel : usbLabel,
            help: 'Specifies the boot sequence from the available devices.',
            onActivate: () =>
              openOptionsPopup(hddOptions, usbFirstInHdd ? hddName : usbName, (val) => {
                setHddFirstDrive(val === hddName);
              }),
            onStep: swapSsdAndUsb,
          },
        ];
      }

      if (ssdVisibleInHdd) {
        return [
          {
            id: 'hdd-1st',
            label: '1st Drive',
            value: hddLabel,
            help: 'Specifies the boot sequence from the available devices. Plug in the SanDisk USB on the desk to list [USB:SanDisk].',
            readonly: true,
          },
        ];
      }

      if (usbVisibleInHdd) {
        return [
          {
            id: 'hdd-1st',
            label: '1st Drive',
            value: usbLabel,
            help: 'Specifies the boot sequence from the available devices. Set Main > IDE Configuration > ATA/IDE Configuration to Enhanced, then F10 Save & Exit and reboot to detect [HDD:4M-MidasForce ].',
            readonly: true,
          },
        ];
      }

      return [
        {
          id: 'hdd-1st',
          label: '1st Drive',
          value: '[Not Detected]',
          help: 'No hard disk drives detected at POST. Enable ATA/IDE Configuration in Main > IDE Configuration, save (F10) and reboot, or connect USB drive before power on.',
          readonly: true,
        },
      ];
    }

    if (submenu === 'BOOT_SETTINGS') {
      const toggleMode = () =>
        setDraft((p) => ({ ...p, bootMode: p.bootMode === 'UEFI' ? 'LEGACY' : 'UEFI' }));
      return [
        {
          id: 'boot-mode',
          label: 'Boot Mode Select',
          value: `[${draft.bootMode === 'UEFI' ? 'UEFI' : 'Legacy BIOS'}]`,
          help: 'UEFI uses GPT disks & Windows Boot Manager; Legacy BIOS uses MBR disks.',
          options: ['UEFI', 'Legacy BIOS'],
          activeOption: draft.bootMode === 'UEFI' ? 'UEFI' : 'Legacy BIOS',
          onActivate: () =>
            openOptionsPopup(
              ['UEFI', 'Legacy BIOS'],
              draft.bootMode === 'UEFI' ? 'UEFI' : 'Legacy BIOS',
              (val) => {
                setDraft((p) => ({ ...p, bootMode: val === 'UEFI' ? 'UEFI' : 'LEGACY' }));
              }
            ),
          onStep: toggleMode,
        },
        {
          id: 'bs-logo',
          label: 'Full Screen Logo',
          value: `[${draft.fullScreenLogo ? 'Enabled' : 'Disabled'}]`,
          help: 'Display OEM logo or detailed AMIBIOS POST diagnostic screen.',
          options: ['Disabled', 'Enabled'],
          activeOption: draft.fullScreenLogo ? 'Enabled' : 'Disabled',
          onActivate: boolPopup('fullScreenLogo', draft.fullScreenLogo),
          onStep: toggle('fullScreenLogo'),
        },
        {
          id: 'bs-quick',
          label: 'Quick Boot',
          value: `[${draft.quickBoot ? 'Enabled' : 'Disabled'}]`,
          help: 'Shortens POST memory and device timeout delays.',
          options: ['Disabled', 'Enabled'],
          activeOption: draft.quickBoot ? 'Enabled' : 'Disabled',
          onActivate: boolPopup('quickBoot', draft.quickBoot),
          onStep: toggle('quickBoot'),
        },
        {
          id: 'bs-numlock',
          label: 'Bootup Num-Lock',
          value: `[${draft.bootupNumLock ? 'On' : 'Off'}]`,
          help: 'Initial Num-Lock state after POST.',
          options: ['Off', 'On'],
          activeOption: draft.bootupNumLock ? 'On' : 'Off',
          onActivate: boolPopup('bootupNumLock', draft.bootupNumLock, ['Off', 'On']),
          onStep: toggle('bootupNumLock'),
        },
        {
          id: 'bs-f1',
          label: "Wait For 'F1' If Error",
          value: `[${draft.waitForF1IfError ? 'Enabled' : 'Disabled'}]`,
          help: 'Pause POST if a hardware error occurs.',
          options: ['Disabled', 'Enabled'],
          activeOption: draft.waitForF1IfError ? 'Enabled' : 'Disabled',
          onActivate: boolPopup('waitForF1IfError', draft.waitForF1IfError),
          onStep: toggle('waitForF1IfError'),
        },
      ];
    }

    if (submenu === 'BOOT_SECURITY') {
      const togglePassCheck = () =>
        setDraft((p) => ({
          ...p,
          passwordCheck: p.passwordCheck === 'Setup' ? 'Always' : 'Setup',
        }));

      return [
        {
          id: 'sec-sup',
          label: 'Supervisor Password',
          value: draft.supervisorPassword ? 'Installed' : 'Not Installed',
          help: 'Press Enter to install, change, or clear Supervisor Password.',
          onActivate: () => {
            setPassInput('');
            setPasswordModal('SUPERVISOR');
          },
        },
        {
          id: 'sec-usr',
          label: 'User Password',
          value: draft.userPassword ? 'Installed' : 'Not Installed',
          help: 'Press Enter to install, change, or clear User Password.',
          onActivate: () => {
            setPassInput('');
            setPasswordModal('USER');
          },
        },
        {
          id: 'sec-chk',
          label: 'Password Check',
          value: `[${draft.passwordCheck}]`,
          help: 'Setup: require password only when entering BIOS Setup. Always: require password on every boot.',
          options: ['Setup', 'Always'],
          activeOption: draft.passwordCheck,
          onActivate: () =>
            openOptionsPopup(['Setup', 'Always'], draft.passwordCheck, (val) => {
              setDraft((p) => ({ ...p, passwordCheck: val as 'Setup' | 'Always' }));
            }),
          onStep: togglePassCheck,
        },
        {
          id: 'sec-virus',
          label: 'Boot Sector Virus Protection',
          value: `[${draft.bootSectorVirusProtection ? 'Enabled' : 'Disabled'}]`,
          help: 'Warn when an OS installer attempts to write to MBR boot sector.',
          options: ['Disabled', 'Enabled'],
          activeOption: draft.bootSectorVirusProtection ? 'Enabled' : 'Disabled',
          onActivate: boolPopup('bootSectorVirusProtection', draft.bootSectorVirusProtection),
          onStep: toggle('bootSectorVirusProtection'),
        },
        {
          id: 'sec-clear-all',
          label: 'Clear All BIOS Passwords',
          value: '[Enter]',
          help: 'Remove both Supervisor and User passwords from draft CMOS.',
          onActivate: () => {
            setDraft((p) => ({ ...p, supervisorPassword: '', userPassword: '' }));
            setStatusMsg('All passwords cleared.');
          },
        },
      ];
    }

    if (submenu === 'TOOLS_EZFLASH') {
      return [
        {
          id: 'ez-mb',
          label: 'Motherboard Model',
          value: hardware.motherboard,
          help: 'Target system board for BIOS firmware image verification.',
          readonly: true,
        },
        {
          id: 'ez-rom',
          label: 'Current BIOS Version',
          value: hardware.biosVersion,
          help: 'Installed American Megatrends ROM firmware version.',
          readonly: true,
        },
        {
          id: 'ez-date',
          label: 'BIOS Build Date',
          value: '11/04/2007',
          help: 'AMIBIOS core build date.',
          readonly: true,
        },
        {
          id: 'ez-status',
          label: 'Flash Status',
          value: '[Ready]',
          help: 'Firmware EEPROM write protection is unlocked for flash updates.',
          readonly: true,
        },
      ];
    }

    if (submenu === 'TOOLS_SMART') {
      return [
        {
          id: 'smart-model',
          label: 'Primary Storage Drive',
          value: ssdConnected && ssd ? ssd.model : '[Not Detected]',
          help: 'Single installed SATA III storage drive.',
          readonly: true,
        },
        {
          id: 'smart-health',
          label: 'Drive Health Status',
          value: ssdConnected ? '[PASSED]' : '[N/A]',
          help: 'Self-Monitoring, Analysis, and Reporting Technology overall status.',
          readonly: true,
        },
        {
          id: 'smart-iface',
          label: 'Interface Speed',
          value: ssdConnected ? 'SATA III 6.0Gb/s' : 'N/A',
          help: 'Negotiated SATA PHY link speed.',
          readonly: true,
        },
        {
          id: 'smart-toggle',
          label: 'S.M.A.R.T. Monitoring',
          value: `[${draft.smartMonitoring ? 'Enabled' : 'Disabled'}]`,
          help: 'Enable or disable S.M.A.R.T. telemetry checking during POST.',
          options: ['Disabled', 'Enabled'],
          activeOption: draft.smartMonitoring ? 'Enabled' : 'Disabled',
          onActivate: boolPopup('smartMonitoring', draft.smartMonitoring),
          onStep: toggle('smartMonitoring'),
        },
      ];
    }

    if (
      submenu === 'MAIN_IDE_MASTER' ||
      submenu === 'MAIN_IDE_SLAVE' ||
      submenu === 'MAIN_SATA_2' ||
      submenu === 'MAIN_SATA_3' ||
      submenu === 'MAIN_SATA_4'
    ) {
      return [
        {
          id: 'slot-dev',
          label: 'Device',
          value: ': Not Detected',
          help: 'No ATA/ATAPI storage device detected on this channel.',
          readonly: true,
        },
        {
          id: 'slot-type',
          label: 'Type',
          value: '[Auto]',
          help: 'Select the type of device connected to this channel.',
          readonly: true,
        },
        {
          id: 'slot-lba',
          label: 'LBA/Large Mode',
          value: '[Auto]',
          help: 'Enable or disable LBA/Large Mode.',
          readonly: true,
        },
        {
          id: 'slot-block',
          label: 'Block (Multi-Sector Transfer)',
          value: '[Auto]',
          help: 'Enables or disables data multi-sector transfers.',
          readonly: true,
        },
        {
          id: 'slot-pio',
          label: 'PIO Mode',
          value: '[Auto]',
          help: 'Select PIO mode.',
          readonly: true,
        },
        {
          id: 'slot-dma',
          label: 'DMA Mode',
          value: '[Auto]',
          help: 'Select DMA mode.',
          readonly: true,
        },
        {
          id: 'slot-smart',
          label: 'SMART Monitoring',
          value: '[Auto]',
          help: 'Self-Monitoring, Analysis, and Reporting Technology.',
          readonly: true,
        },
        {
          id: 'slot-32bit',
          label: '32Bit Data Transfer',
          value: '[Enabled]',
          help: 'Enable or disable 32-bit data transfer.',
          readonly: true,
        },
      ];
    }

    if (submenu === 'MAIN_SYS_INFO') {
      return [
        {
          id: 'bios-vendor',
          label: 'BIOS Vendor',
          value: hardware.biosVendor,
          help: 'Firmware BIOS manufacturer.',
          readonly: true,
        },
        {
          id: 'bios-ver',
          label: 'Version',
          value: hardware.biosVersion,
          help: 'System BIOS firmware revision.',
          readonly: true,
        },
        {
          id: 'bios-build-date',
          label: 'Build Date',
          value: '11/04/2007',
          help: 'AMIBIOS core build date.',
          readonly: true,
        },
        {
          id: 'bios-id',
          label: 'BIOS ID',
          value: hardware.biosId,
          help: 'Motherboard BIOS build identifier.',
          readonly: true,
        },
        {
          id: 'cpu-type',
          label: 'Processor Type',
          value: cpu.name,
          help: `${cpu.cores} Cores, ${draft.hyperThreading ? cpu.threads : cpu.cores} Threads, ${cpu.cacheMb}MB L3 Cache.`,
          readonly: true,
          spacerBefore: true,
        },
        {
          id: 'cpu-speed',
          label: 'Processor Speed',
          value: `${Math.round(cpu.clockGhz * 1000)}MHz (${cpu.clockGhz.toFixed(2)} GHz)`,
          help: 'Base processor operating clock.',
          readonly: true,
        },
        {
          id: 'mem-info',
          label: 'System Memory (Usable)',
          value: `${hardware.ramGb * 1024} MB (DDR3-${hardware.ramSpeedMhz})`,
          help: 'Usable system memory verified during POST.',
          readonly: true,
          spacerBefore: true,
        },
        {
          id: 'usb-info',
          label: 'USB Device Information',
          value: usbConnected && usb ? `${usb.model} (16 GB)` : 'None Detected',
          help: 'Removable USB mass storage devices detected on USB controller.',
          readonly: true,
        },
      ];
    }

    // ================= TOP-LEVEL TABS =================
    if (activeTab === 'Main') {
      const cycleLegacyDiskette = (dir: -1 | 1 = 1) =>
        setDraft((p) => {
          const idx = LEGACY_DISKETTE_OPTIONS.indexOf(p.legacyDisketteA);
          const safeIdx = idx === -1 ? 4 : idx;
          const next =
            LEGACY_DISKETTE_OPTIONS[
              (safeIdx + dir + LEGACY_DISKETTE_OPTIONS.length) % LEGACY_DISKETTE_OPTIONS.length
            ];
          return { ...p, legacyDisketteA: next };
        });

      const openDiskettePopup = () => {
        const curIdx = LEGACY_DISKETTE_OPTIONS.indexOf(draft.legacyDisketteA);
        setOptionPopup({
          title: 'Options',
          options: LEGACY_DISKETTE_OPTIONS,
          selectedIdx: curIdx === -1 ? 4 : curIdx,
          onSelect: (val) => {
            setDraft((p) => ({ ...p, legacyDisketteA: val as LegacyDisketteOption }));
          },
        });
      };

      return [
        {
          id: 'sys-time',
          label: 'System Time',
          value: `[${draft.systemTime}]`,
          help: 'Use [ENTER], [TAB] or [SHIFT-TAB] to select a field.\n\nUse [+] or [-] to configure system Time.',
          onActivate: () => {
            setDateTimeInput(draft.systemTime);
            setDateEditModal('TIME');
          },
        },
        {
          id: 'sys-date',
          label: 'System Date',
          value: `[${formatBiosDisplayDate(draft.systemDate)}]`,
          help: 'Use [ENTER], [TAB] or [SHIFT-TAB] to select a field.\n\nUse [+] or [-] to configure system Date.',
          onActivate: () => {
            setDateTimeInput(draft.systemDate);
            setDateEditModal('DATE');
          },
        },
        {
          id: 'legacy-diskette',
          label: 'Legacy Diskette A',
          value: `[${draft.legacyDisketteA}]`,
          help: 'Select the type of floppy drive installed.',
          onActivate: openDiskettePopup,
          onStep: (dir) => cycleLegacyDiskette(dir),
        },
        {
          id: 'ide-master',
          label: '► Primary IDE Master',
          value: ': [Not Detected]',
          help: 'While entering setup, BIOS auto detects the presence of IDE devices.',
          isSubmenu: true,
          spacerBefore: true,
          onActivate: () => openSubmenu('MAIN_IDE_MASTER'),
        },
        {
          id: 'ide-slave',
          label: '► Primary IDE Slave',
          value: ': [Not Detected]',
          help: 'While entering setup, BIOS auto detects the presence of IDE devices.',
          isSubmenu: true,
          onActivate: () => openSubmenu('MAIN_IDE_SLAVE'),
        },
        {
          id: 'primary-sata',
          label: '► SATA 1',
          value: ssdConnected && ssd ? ': [MidasForce SSD 256]' : ': [Not Detected]',
          help: 'Press Enter to inspect SATA 1 device parameters and S.M.A.R.T. monitoring.',
          isSubmenu: true,
          onActivate: () => openSubmenu('MAIN_PRIMARY_SATA'),
        },
        {
          id: 'sata-2',
          label: '► SATA 2',
          value: ': [Not Detected]',
          help: 'While entering setup, BIOS auto detects the presence of SATA devices.',
          isSubmenu: true,
          onActivate: () => openSubmenu('MAIN_SATA_2'),
        },
        {
          id: 'sata-3',
          label: '► SATA 3',
          value: ': [Not Detected]',
          help: 'While entering setup, BIOS auto detects the presence of SATA devices.',
          isSubmenu: true,
          onActivate: () => openSubmenu('MAIN_SATA_3'),
        },
        {
          id: 'sata-4',
          label: '► SATA 4',
          value: ': [Not Detected]',
          help: 'While entering setup, BIOS auto detects the presence of SATA devices.',
          isSubmenu: true,
          onActivate: () => openSubmenu('MAIN_SATA_4'),
        },
        {
          id: 'main-ide',
          label: '► IDE Configuration',
          help: 'Configure ATA/IDE controller mode. Set ATA/IDE Configuration to Enhanced to detect the installed hard disk.',
          isSubmenu: true,
          spacerBefore: true,
          onActivate: () => openSubmenu('MAIN_IDE'),
        },
        {
          id: 'main-sysinfo',
          label: '► System Information',
          help: 'View BIOS version, build date, processor, and system memory information.',
          isSubmenu: true,
          spacerBefore: true,
          onActivate: () => openSubmenu('MAIN_SYS_INFO'),
        },
      ];
    }

    if (activeTab === 'Advanced') {
      return [
        {
          id: 'adv-jumperfree',
          label: '► JumperFree Configuration',
          help: 'Configure CPU/memory overclocking and spread spectrum settings.',
          isSubmenu: true,
          onActivate: () => openSubmenu('ADV_JUMPERFREE'),
        },
        {
          id: 'adv-usb',
          label: '► USB Configuration',
          help: 'Configure the USB support.',
          isSubmenu: true,
          onActivate: () => openSubmenu('ADV_USB'),
        },
        {
          id: 'adv-cpu',
          label: '► CPU Configuration',
          help: 'Configure Virtualization, Hyper-Threading, Execute Disable Bit, and SpeedStep.',
          isSubmenu: true,
          spacerBefore: true,
          onActivate: () => openSubmenu('ADV_CPU'),
        },
        {
          id: 'adv-chipset',
          label: '► Chipset',
          help: 'Configure North Bridge, South Bridge, and OnChip SATA controller settings.',
          isSubmenu: true,
          onActivate: () => openSubmenu('ADV_CHIPSET'),
        },
        {
          id: 'adv-onboard',
          label: '► Onboard Devices Configuration',
          help: 'Configure integrated Realtek Ethernet LAN, PXE Boot ROM, and HD Audio.',
          isSubmenu: true,
          onActivate: () => openSubmenu('ADV_ONBOARD'),
        },
        {
          id: 'adv-pci',
          label: '► PCIPnP',
          help: 'Configure Plug and Play O/S and PCI Latency Timer settings.',
          isSubmenu: true,
          onActivate: () => openSubmenu('ADV_PCI'),
        },
      ];
    }

    if (activeTab === 'Power') {
      return [
        {
          id: 'pwr-acpi',
          label: 'ACPI Suspend Type',
          value: `[${draft.acpiSuspendType}]`,
          help: 'Select ACPI sleep state: S3 (Suspend to RAM) or S1 (Power on Suspend).',
          options: ['S1 (POS)', 'S3 (STR)'],
          activeOption: draft.acpiSuspendType,
          onActivate: () =>
            openOptionsPopup(['S1 (POS)', 'S3 (STR)'], draft.acpiSuspendType, (val) => {
              setDraft((p) => ({ ...p, acpiSuspendType: val as 'S3 (STR)' | 'S1 (POS)' }));
            }),
          onStep: cycleAcpiSuspend,
        },
        {
          id: 'pwr-ac-loss',
          label: 'Restore on AC Power Loss',
          value: `[${draft.restoreOnAcLoss}]`,
          help: 'System state when AC power is reapplied after outage.',
          options: ['Power Off', 'Power On', 'Last State'],
          activeOption: draft.restoreOnAcLoss,
          onActivate: () =>
            openOptionsPopup(
              ['Power Off', 'Power On', 'Last State'],
              draft.restoreOnAcLoss,
              (val) => {
                setDraft((p) => ({
                  ...p,
                  restoreOnAcLoss: val as 'Power Off' | 'Power On' | 'Last State',
                }));
              }
            ),
          onStep: (dir) => cycleAcLoss(dir),
        },
        {
          id: 'pwr-hw-mon',
          label: '► Hardware Monitor',
          help: 'Press Enter to open dedicated Hardware Monitor voltage & thermal submenu.',
          isSubmenu: true,
          onActivate: () => openSubmenu('PWR_HW_MONITOR'),
        },
        {
          id: 'pwr-cpu-temp',
          label: 'CPU Temperature',
          value: `${cpuTemp}°C / ${Math.round(cpuTemp * 1.8 + 32)}°F`,
          help: 'Current processor thermal diode reading.',
          readonly: true,
        },
        {
          id: 'pwr-mb-temp',
          label: 'Motherboard Temperature',
          value: `${mbTemp}°C / ${Math.round(mbTemp * 1.8 + 32)}°F`,
          help: 'H61M-DS2 chipset sensor temperature.',
          readonly: true,
        },
        {
          id: 'pwr-cpu-fan',
          label: 'CPU Fan Speed',
          value: `${cpuFan} RPM`,
          help: 'CPU heatsink fan tachometer.',
          readonly: true,
        },
        {
          id: 'pwr-sys-fan',
          label: 'System Fan Speed',
          value: `${sysFan} RPM`,
          help: 'Chassis exhaust fan speed.',
          readonly: true,
        },
        {
          id: 'pwr-vcore',
          label: 'CPU Voltage',
          value: '1.168 V',
          help: 'Processor core supply voltage (Vcore).',
          readonly: true,
        },
      ];
    }

    if (activeTab === 'Boot') {
      return [
        {
          id: 'boot-prio-sub',
          label: '► Boot Device Priority',
          help: 'Specifies the Boot Device Priority sequence.\n\nA virtual floppy disk drive (Floppy Drive B:) may appear when you set the CD-ROM drive as the first boot device.',
          isSubmenu: true,
          onActivate: () => openSubmenu('BOOT_PRIORITY'),
        },
        {
          id: 'boot-hdd-sub',
          label: '► Hard Disk Drives',
          help: 'Specifies the boot sequence from the available hard disk drives.',
          isSubmenu: true,
          onActivate: () => openSubmenu('BOOT_HDD'),
        },
        {
          id: 'boot-cfg-sub',
          label: '► Boot Settings Configuration',
          help: 'Configure Boot Mode (UEFI / Legacy BIOS), Quick Boot, Full Screen Logo, and Num-Lock.',
          isSubmenu: true,
          spacerBefore: true,
          onActivate: () => openSubmenu('BOOT_SETTINGS'),
        },
        {
          id: 'boot-sec-sub',
          label: '► Security',
          help: 'Configure Supervisor Password, User Password, and boot sector protection.',
          isSubmenu: true,
          onActivate: () => openSubmenu('BOOT_SECURITY'),
        },
      ];
    }

    if (activeTab === 'Tools') {
      return [
        {
          id: 'tools-ezflash',
          label: '► ASUS EZ Flash 2',
          value: `[${hardware.biosVersion}]`,
          help: 'Inspect BIOS firmware version, build date, and EEPROM flash status.',
          isSubmenu: true,
          onActivate: () => openSubmenu('TOOLS_EZFLASH'),
        },
        {
          id: 'tools-smart',
          label: '► Drive S.M.A.R.T. Status',
          value: ssdConnected && ssd ? '[OK]' : '[N/A]',
          help: 'Check MidasForce SSD 256 GB health telemetry and S.M.A.R.T. status.',
          isSubmenu: true,
          onActivate: () => openSubmenu('TOOLS_SMART'),
        },
        {
          id: 'tools-save-profile',
          label: 'Save CMOS to Profile 1',
          value: '[Enter]',
          help: 'Write current CMOS settings directly to Profile 1 without exiting BIOS.',
          onActivate: () => {
            saveBiosChanges(draft);
            setStatusMsg('Saved to CMOS Profile 1.');
          },
        },
        {
          id: 'tools-load-defaults',
          label: 'Load Setup Defaults',
          value: '[Enter]',
          help: 'Restore factory default configuration values (Shortcut: F9).',
          onActivate: () => setConfirmDialog('LOAD_DEFAULTS'),
        },
      ];
    }

    // Exit tab
    return [
      {
        id: 'exit-save',
        label: 'Save Changes and Exit',
        help: 'Save CMOS configuration and reset system. Shortcut: F10.',
        onActivate: () => setConfirmDialog('SAVE_EXIT'),
      },
      {
        id: 'exit-discard-exit',
        label: 'Discard Changes and Exit',
        help: 'Exit BIOS Setup Utility without saving changes. Shortcut: ESC.',
        onActivate: () => setConfirmDialog('DISCARD_EXIT'),
      },
      {
        id: 'exit-defaults',
        label: 'Load Setup Defaults',
        help: 'Restore factory default values for all BIOS Setup options. Shortcut: F9.',
        onActivate: () => setConfirmDialog('LOAD_DEFAULTS'),
      },
      {
        id: 'exit-discard-only',
        label: 'Discard Changes',
        help: 'Discard unsaved changes made in the current session without exiting.',
        onActivate: () => setConfirmDialog('DISCARD_ONLY'),
      },
      {
        id: 'exit-save-only',
        label: 'Save Changes',
        help: 'Write current configuration changes to CMOS without exiting Setup.',
        onActivate: () => setConfirmDialog('SAVE_ONLY'),
      },
    ];
  }, [
    activeTab,
    cpu,
    cycleBootPrioritySlot,
    draft,
    hardware,
    openOptionsPopup,
    openSubmenu,
    saveBiosChanges,
    sensorTick,
    setBootPrioritySlotTo,
    setHddFirstDrive,
    ssd,
    ssdConnected,
    ssdVisibleInHdd,
    submenu,
    usb,
    usbConnected,
    usbFirstInHdd,
    usbVisibleInHdd,
  ]);

  useEffect(() => {
    if (selectedIndex >= rows.length) {
      setSelectedIndex(0);
    }
  }, [rows.length, selectedIndex]);

  const executeConfirmDialog = useCallback(() => {
    if (confirmDialog === 'SAVE_EXIT') {
      clearBiosScreenSnapshot(pcId);
      saveBiosAndExit(draft);
    } else if (confirmDialog === 'DISCARD_EXIT') {
      clearBiosScreenSnapshot(pcId);
      discardBiosAndExit();
    } else if (confirmDialog === 'LOAD_DEFAULTS') {
      setDraft(createDefaultBiosConfig());
      setStatusMsg('Setup Defaults Loaded.');
    } else if (confirmDialog === 'DISCARD_ONLY') {
      setDraft({
        ...committedBios,
        bootOrder: [...committedBios.bootOrder],
        bootPriorityGroups: [...committedBios.bootPriorityGroups] as [
          BootPriorityGroup,
          BootPriorityGroup,
          BootPriorityGroup,
        ],
      });
      setStatusMsg('Changes Discarded.');
    } else if (confirmDialog === 'SAVE_ONLY') {
      saveBiosChanges(draft);
      setStatusMsg('Changes Saved to CMOS.');
    }
    setConfirmDialog(null);
  }, [
    committedBios,
    confirmDialog,
    discardBiosAndExit,
    draft,
    pcId,
    saveBiosAndExit,
    saveBiosChanges,
  ]);

  // Publish live BIOS view state so the 3D lab monitor texture matches Focus/Monitor view 1:1 when stepping out
  useEffect(() => {
    const activeItem = rows[selectedIndex] ?? rows[0];
    const sectionTitle = submenu
      ? SUBMENU_TITLES[submenu]
      : activeTab === 'Main'
        ? 'System Overview'
        : `${activeTab} Settings`;
    const shortcutActionLine = activeItem?.isSubmenu
      ? 'Enter  Go to Sub Screen'
      : activeItem?.onStep
        ? '+-     Change Option'
        : 'Enter  Select';

    setBiosScreenSnapshot(pcId, {
      activeTab,
      submenu,
      sectionTitle,
      infoLines: infoLines.length > 0 ? infoLines : undefined,
      selectedIndex,
      rows: rows.map((r) => ({
        label: r.label,
        value: r.value,
        readonly: r.readonly,
        indent: r.indent,
        spacerBefore: r.spacerBefore,
      })),
      helpTitle: activeItem?.label ?? '',
      helpText: activeItem?.help ?? '',
      options: activeItem?.options,
      activeOption: activeItem?.activeOption,
      shortcutActionLine,
      statusMsg,
    });
  }, [activeTab, infoLines, pcId, rows, selectedIndex, statusMsg, submenu]);

  // Primary keyboard navigation
  useEffect(() => {
    if (lockedBySupervisor || passwordModal || dateEditModal) return;

    const handleBiosAction = (key: string) => {
      if (!hardware.connections.keyboardConnected) return;

      if (helpModalOpen) {
        if (key === 'Escape' || key === 'ESC' || key === 'F1' || key === 'Enter') {
          setHelpModalOpen(false);
        }
        return;
      }

      if (optionPopup) {
        if (key === 'ArrowDown') {
          setOptionPopup((prev) =>
            prev ? { ...prev, selectedIdx: (prev.selectedIdx + 1) % prev.options.length } : null
          );
        } else if (key === 'ArrowUp') {
          setOptionPopup((prev) =>
            prev
              ? {
                  ...prev,
                  selectedIdx: (prev.selectedIdx - 1 + prev.options.length) % prev.options.length,
                }
              : null
          );
        } else if (key === 'Enter' || key === ' ') {
          optionPopup.onSelect(optionPopup.options[optionPopup.selectedIdx]);
          setOptionPopup(null);
        } else if (key === 'Escape' || key === 'ESC') {
          setOptionPopup(null);
        }
        return;
      }

      if (confirmDialog) {
        if (key === 'ArrowLeft' || key === 'ArrowRight' || key === 'Tab') {
          setConfirmChoice((c) => (c === 'OK' ? 'CANCEL' : 'OK'));
        } else if (key === 'Enter' || key === ' ') {
          if (confirmChoice === 'OK') {
            executeConfirmDialog();
          } else {
            setConfirmDialog(null);
          }
        } else if (key === 'y' || key === 'Y') {
          executeConfirmDialog();
        } else if (key === 'Escape' || key === 'n' || key === 'N') {
          setConfirmDialog(null);
        }
        return;
      }

      if (key === 'F1') {
        setHelpModalOpen(true);
      } else if (key === 'ArrowRight') {
        if (submenu === null) {
          const nextIdx = (TABS.indexOf(activeTab) + 1) % TABS.length;
          setActiveTab(TABS[nextIdx]);
          setSelectedIndex(0);
        }
      } else if (key === 'ArrowLeft') {
        if (submenu === null) {
          const prevIdx = (TABS.indexOf(activeTab) - 1 + TABS.length) % TABS.length;
          setActiveTab(TABS[prevIdx]);
          setSelectedIndex(0);
        }
      } else if (key === 'ArrowDown') {
        setSelectedIndex((i) => (i + 1) % rows.length);
      } else if (key === 'ArrowUp') {
        setSelectedIndex((i) => (i - 1 + rows.length) % rows.length);
      } else if (key === 'Enter' || key === ' ') {
        rows[selectedIndex]?.onActivate?.();
      } else if (key === '+' || key === '=' || key === 'F6') {
        rows[selectedIndex]?.onStep?.(1);
      } else if (key === '-' || key === '_' || key === 'F5') {
        rows[selectedIndex]?.onStep?.(-1);
      } else if (key === 'F10') {
        setConfirmDialog('SAVE_EXIT');
      } else if (key === 'F9') {
        setConfirmDialog('LOAD_DEFAULTS');
      } else if (key === 'Escape' || key === 'ESC') {
        if (submenu !== null) {
          exitSubmenu();
        } else {
          setConfirmDialog('DISCARD_EXIT');
        }
      }
    };

    const onKeyDown = (e: KeyboardEvent) => {
      const handled = [
        'ArrowLeft',
        'ArrowRight',
        'ArrowUp',
        'ArrowDown',
        'Tab',
        'Enter',
        ' ',
        '+',
        '-',
        '=',
        'F1',
        'F5',
        'F6',
        'F9',
        'F10',
        'Escape',
        'y',
        'Y',
        'n',
        'N',
      ];
      if (handled.includes(e.key)) {
        e.preventDefault();
        handleBiosAction(e.key);
      }
    };

    const onVirtualKey = (e: Event) => {
      const custom = e as CustomEvent<string>;
      handleBiosAction(custom.detail);
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('sim-bios-key', onVirtualKey);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('sim-bios-key', onVirtualKey);
    };
  }, [
    activeTab,
    confirmDialog,
    confirmChoice,
    dateEditModal,
    executeConfirmDialog,
    exitSubmenu,
    hardware.connections.keyboardConnected,
    helpModalOpen,
    lockedBySupervisor,
    optionPopup,
    passwordModal,
    rows,
    selectedIndex,
    submenu,
  ]);

  if (lockedBySupervisor) {
    return (
      <div className="w-full h-full bios-screen flex items-center justify-center p-4">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (setupPassInput === committedBios.supervisorPassword) {
              unlockBiosPassword();
              setSetupPassErr('');
            } else {
              setSetupPassErr('Invalid Supervisor Password.');
              setSetupPassInput('');
            }
          }}
          className="bg-[#c0c0c0] text-black border-2 border-white p-6 w-full max-w-lg space-y-4"
        >
          <div className="bg-[#000080] text-white px-3 py-1.5 text-center text-[17px] font-bold">
            BIOS SETUP UTILITY - Password Required
          </div>
          <label className="block space-y-1.5 text-[16px]">
            <span>Enter Supervisor Password:</span>
            <input
              type="password"
              autoFocus
              value={setupPassInput}
              onChange={(e) => setSetupPassInput(e.target.value)}
              className="w-full bg-white text-black border border-black px-3 py-1.5 text-[16px] focus:outline-none"
            />
          </label>
          {setupPassErr && <div className="text-[#aa0000] text-[16px] font-bold">{setupPassErr}</div>}
          <div className="flex justify-end gap-3 text-[16px]">
            <button
              type="button"
              onClick={discardBiosAndExit}
              className="border border-black px-5 py-1.5 bg-[#d4d4d4] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="border border-black px-5 py-1.5 bg-[#000080] text-white font-bold cursor-pointer"
            >
              OK
            </button>
          </div>
        </form>
      </div>
    );
  }

  const currentItem = rows[selectedIndex] ?? rows[0];

  return (
    <div
      className="w-full h-full bios-screen flex flex-col text-[17.5px] relative overflow-hidden"
      data-testid="bios-setup-screen"
    >
      {/* Top Classic BIOS Header */}
      <div className="bg-[#0000aa] text-white text-center py-1.5 text-[20px] font-bold tracking-[0.08em] border-b border-[#c0c0c0] shrink-0">
        BIOS SETUP UTILITY
      </div>

      {!hardware.connections.keyboardConnected && (
        <div className="bg-[#aa0000] text-[#ffff55] text-center py-1 text-[15px] font-bold border-b border-black shrink-0">
          KEYBOARD DISCONNECTED: Reconnect Keyboard in Hardware Configuration
        </div>
      )}

      {/* Classic Navigation Bar (submenus show only parent tab highlighted, matching AMIBIOS v02.58) */}
      <div className="bg-[#000080] border-b border-[#000000] px-3 flex items-center gap-1 overflow-x-auto shrink-0 text-[17.5px]">
        {TABS.map((tab) => {
          const isActive = tab === activeTab;
          const hiddenInSubmenu = submenu !== null && !isActive;
          return (
            <button
              key={tab}
              type="button"
              onClick={() => {
                setActiveTab(tab);
                setSubmenu(null);
                setSelectedIndex(0);
              }}
              data-testid={`bios-tab-${tab.toLowerCase()}`}
              className={`px-5 py-1 font-bold cursor-pointer ${
                isActive
                  ? 'bg-[#c0c0c0] text-[#0000aa]'
                  : hiddenInSubmenu
                    ? 'text-transparent pointer-events-none select-none'
                    : 'text-[#c0c0c0] hover:text-white'
              }`}
            >
              {tab}
            </button>
          );
        })}
        {statusMsg && (
          <span className="ml-auto text-[#ffff55] text-[15px] pr-2">{statusMsg}</span>
        )}
      </div>

      {/* Main Content Area: Classic Gray Two-Column BIOS Panel */}
      <div className="flex-1 min-h-0 bg-[#0000aa] p-2 pb-1.5 flex">
        <div className="flex-1 min-h-0 bg-[#c0c0c0] text-[#0000aa] border border-white outline outline-1 outline-black grid grid-cols-1 md:grid-cols-[1fr_360px]">
          {/* Left Settings / Submenu Column */}
          <div className="flex flex-col min-h-0 overflow-hidden p-3">
            {/* Submenu / Screen Title Bar */}
            <div className="border-b-2 border-[#000080] pb-1.5 mb-2 flex items-center justify-between text-[17.5px] font-bold text-[#000000]">
              <span>
                {submenu
                  ? SUBMENU_TITLES[submenu]
                  : activeTab === 'Main'
                    ? 'System Overview'
                    : `${activeTab} Settings`}
              </span>
              {submenu && (
                <button
                  type="button"
                  onClick={exitSubmenu}
                  data-testid="bios-submenu-back"
                  className="text-[#000080] underline cursor-pointer font-normal"
                >
                  [ESC: Back]
                </button>
              )}
            </div>

            {infoLines.length > 0 && (
              <div
                data-testid="bios-info-lines"
                className="mb-2.5 px-3 space-y-0.5 text-[16px] text-[#000000] font-bold"
              >
                {infoLines.map((line, i) => (
                  <div key={`${line}-${i}`} className="whitespace-pre">
                    {line}
                  </div>
                ))}
              </div>
            )}

            <div className="flex-1 overflow-y-auto space-y-0.5 pr-1">
              {rows.map((item, idx) => {
                const isSelected = idx === selectedIndex;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setSelectedIndex(idx);
                      if (!item.readonly) {
                        item.onActivate?.();
                      }
                    }}
                    data-testid={`bios-item-${item.id}`}
                    className={`w-full text-left py-0.5 flex items-center justify-between gap-4 cursor-pointer text-[16.5px] leading-snug ${
                      item.indent ? 'pl-7 pr-3' : 'px-3'
                    } ${item.spacerBefore ? 'mt-2.5' : ''} ${
                      isSelected
                        ? 'bg-[#000080] text-white font-bold'
                        : item.readonly
                          ? 'text-[#333333] hover:bg-[#b0b0b0]'
                          : 'text-[#0000aa] hover:bg-[#b0b0b0]'
                    }`}
                  >
                    <span className="truncate">{item.label}</span>
                    {item.value && (
                      <span
                        className={`shrink-0 whitespace-pre ${
                          isSelected
                            ? 'text-[#ffff55]'
                            : item.readonly
                              ? 'text-[#000000]'
                              : 'text-[#000000] font-bold'
                        }`}
                      >
                        {item.value}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right Context Help & Keyboard Legend Pane (Authentic AMIBIOS v02.58 Layout) */}
          <div className="border-t md:border-t-0 md:border-l-2 border-[#0000aa] p-3.5 flex flex-col justify-between text-[16px] text-[#0000aa] bg-[#c0c0c0]">
            <div className="space-y-3">
              {currentItem?.options && currentItem.options.length > 0 ? (
                <div className="space-y-2" data-testid="bios-options-panel">
                  <div className="bg-[#000080] text-white text-center py-0.5 text-[16px] font-bold tracking-wide">
                    Options
                  </div>
                  <div className="space-y-0.5 px-1 text-[16px] font-bold">
                    {currentItem.options.map((opt) => {
                      const isCurrent = opt === currentItem.activeOption;
                      return (
                        <div
                          key={opt}
                          className={isCurrent ? 'text-[#000000] underline' : 'text-[#0000aa]'}
                        >
                          {opt}
                        </div>
                      );
                    })}
                  </div>
                  {currentItem.help && (
                    <p className="pt-2 border-t border-[#808080] leading-relaxed text-[14.5px] text-[#000080] whitespace-pre-line">
                      {currentItem.help}
                    </p>
                  )}
                </div>
              ) : (
                <p className="leading-relaxed text-[15.5px] font-bold text-[#000080] whitespace-pre-line">
                  {currentItem?.help}
                </p>
              )}
            </div>

            <div className="border-t border-[#808080] pt-3 space-y-1 text-[15.5px] text-[#0000aa] font-mono">
              <div className="whitespace-pre">{'←→     Select Screen'}</div>
              <div className="whitespace-pre">{'↑↓     Select Item'}</div>
              <div className="whitespace-pre">
                {currentItem?.id === 'sys-time' || currentItem?.id === 'sys-date'
                  ? '+-     Change Field'
                  : currentItem?.isSubmenu
                    ? 'Enter  Go to Sub Screen'
                    : currentItem?.onStep
                      ? '+-     Change Option'
                      : 'Enter  Select'}
              </div>
              {(currentItem?.id === 'sys-time' || currentItem?.id === 'sys-date') && (
                <div className="whitespace-pre">{'Tab    Select Field'}</div>
              )}
              <button
                type="button"
                onClick={() => setHelpModalOpen(true)}
                data-testid="bios-f1-help"
                className="block w-full text-left whitespace-pre hover:text-[#000000] hover:underline cursor-pointer"
              >
                {'F1     General Help'}
              </button>
              <button
                type="button"
                onClick={() => setConfirmDialog('SAVE_EXIT')}
                data-testid="bios-f10-save"
                className="block w-full text-left whitespace-pre hover:text-[#000000] hover:underline cursor-pointer"
              >
                {'F10    Save and Exit'}
              </button>
              <button
                type="button"
                onClick={() => {
                  if (submenu !== null) {
                    exitSubmenu();
                  } else {
                    setConfirmDialog('DISCARD_EXIT');
                  }
                }}
                data-testid="bios-esc-exit"
                className="block w-full text-left whitespace-pre hover:text-[#000000] hover:underline cursor-pointer"
              >
                {'ESC    Exit'}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Authentic AMIBIOS Floating Options Popup (Gambar 41 - Legacy Diskette A) */}
      {optionPopup && (
        <div
          className="absolute inset-0 bg-black/25 flex items-center justify-center p-4 z-20"
          data-testid="bios-option-popup"
        >
          <div className="bg-[#000080] text-white border-2 border-[#c0c0c0] outline outline-2 outline-black shadow-[6px_6px_0_rgba(0,0,0,0.65)] min-w-[260px] p-1">
            <div className="border border-white p-2 space-y-1">
              <div className="text-center font-bold text-[#ffff55] border-b border-white pb-1 mb-1 text-[16.5px]">
                {optionPopup.title}
              </div>
              {optionPopup.options.map((opt, idx) => {
                const isSel = idx === optionPopup.selectedIdx;
                return (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => {
                      optionPopup.onSelect(opt);
                      setOptionPopup(null);
                    }}
                    data-testid={`bios-popup-opt-${idx}`}
                    className={`block w-full text-left px-3 py-0.5 text-[16px] font-bold whitespace-pre cursor-pointer ${
                      isSel
                        ? 'bg-[#c0c0c0] text-[#000080]'
                        : 'text-white hover:bg-[#0000aa]'
                    }`}
                  >
                    {opt}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Single Classic Blue AMI Copyright Footer Bar */}
      <div
        data-testid="bios-copyright-footer"
        className="bg-[#0000aa] text-white border-t-2 border-[#c0c0c0] px-4 py-1.5 text-center text-[16px] font-bold tracking-wide shrink-0"
      >
        {hardware.biosVersion} (C)Copyright 1985-2007, {hardware.biosVendor}
      </div>

      {/* F1 General Help Dialog */}
      {helpModalOpen && (
        <div className="absolute inset-0 bg-black/55 flex items-center justify-center p-4 z-20">
          <div className="bg-[#c0c0c0] text-black border-2 border-white outline outline-1 outline-black p-6 w-full max-w-xl space-y-4 text-[16px]">
            <div className="bg-[#000080] text-white px-3 py-1.5 text-[17px] font-bold text-center">
              General Help (F1)
            </div>
            <div className="grid grid-cols-[150px_1fr] gap-y-1.5">
              <span className="font-bold">← / →</span>
              <span>Select Screen</span>
              <span className="font-bold">↑ / ↓</span>
              <span>Select Item</span>
              <span className="font-bold">Enter</span>
              <span>Go to Sub Screen / Select</span>
              <span className="font-bold">+ / -</span>
              <span>Change Field Value</span>
              <span className="font-bold">F9</span>
              <span>Load Setup Defaults</span>
              <span className="font-bold">F10</span>
              <span>Save Configuration and Exit</span>
              <span className="font-bold">ESC</span>
              <span>Return / Exit Setup</span>
            </div>
            <div className="flex justify-center pt-1">
              <button
                type="button"
                onClick={() => setHelpModalOpen(false)}
                className="bg-[#000080] text-white border border-black px-6 py-1 text-[16px] font-bold cursor-pointer"
              >
                [ Ok ]
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Confirmation Dialogs (F10 / F9 / ESC / Save Changes) */}
      {confirmDialog && (
        <div className="absolute inset-0 bg-black/50 flex items-center justify-center p-4 z-20">
          <div className="bg-[#000080] border-2 border-white text-white p-6 w-full max-w-lg space-y-5">
            <div className="text-center font-bold text-[#ffff55] text-[17px]">
              {confirmDialog === 'SAVE_EXIT' && 'Save configuration changes and exit now?'}
              {confirmDialog === 'DISCARD_EXIT' && 'Discard changes and exit setup?'}
              {confirmDialog === 'LOAD_DEFAULTS' && 'Load setup default values?'}
              {confirmDialog === 'DISCARD_ONLY' && 'Discard changes made in this session?'}
              {confirmDialog === 'SAVE_ONLY' && 'Save configuration changes to CMOS?'}
            </div>
            <div className="flex justify-center gap-5 text-[16px] font-bold">
              <button
                type="button"
                onClick={executeConfirmDialog}
                data-testid="bios-confirm-yes"
                className={`border px-6 py-1 ${
                  confirmChoice === 'OK'
                    ? 'bg-white text-black border-[#ffff55] outline outline-2 outline-[#ffff55]'
                    : 'bg-[#0000aa] text-white border-white'
                }`}
              >
                [ Ok ]
              </button>
              <button
                type="button"
                onClick={() => setConfirmDialog(null)}
                data-testid="bios-confirm-cancel"
                className={`border px-6 py-1 ${
                  confirmChoice === 'CANCEL'
                    ? 'bg-white text-black border-[#ffff55] outline outline-2 outline-[#ffff55]'
                    : 'bg-[#0000aa] text-white border-white'
                }`}
              >
                [ Cancel ]
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Password Configuration Dialog */}
      {passwordModal && (
        <div className="absolute inset-0 bg-black/60 flex items-center justify-center p-4 z-20">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (passwordModal === 'SUPERVISOR') {
                setDraft((p) => ({ ...p, supervisorPassword: passInput }));
                setStatusMsg(
                  passInput ? 'Supervisor Password Installed.' : 'Supervisor Password Cleared.'
                );
              } else {
                setDraft((p) => ({ ...p, userPassword: passInput }));
                setStatusMsg(passInput ? 'User Password Installed.' : 'User Password Cleared.');
              }
              setPasswordModal(null);
            }}
            className="bg-[#c0c0c0] text-black border-2 border-white p-5 w-full max-w-md space-y-4"
          >
            <div className="bg-[#000080] text-white px-3 py-1.5 font-bold text-center text-[16.5px]">
              {passwordModal === 'SUPERVISOR' ? 'Change Supervisor Password' : 'Change User Password'}
            </div>
            <label className="block space-y-1.5 text-[16px]">
              <span>Enter New Password (blank to clear):</span>
              <input
                type="password"
                autoFocus
                value={passInput}
                onChange={(e) => setPassInput(e.target.value)}
                className="w-full bg-white text-black border border-black px-3 py-1.5 text-[16px] focus:outline-none"
              />
            </label>
            <div className="flex justify-end gap-3 text-[16px] font-bold">
              <button
                type="button"
                onClick={() => setPasswordModal(null)}
                className="border border-black px-4 py-1 bg-[#d4d4d4] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="border border-black px-4 py-1 bg-[#000080] text-white cursor-pointer"
              >
                Ok
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Date / Time Edit Dialog */}
      {dateEditModal && (
        <div className="absolute inset-0 bg-black/60 flex items-center justify-center p-4 z-20">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (dateEditModal === 'DATE' && /^\d{4}-\d{2}-\d{2}$/.test(dateTimeInput)) {
                setDraft((p) => ({ ...p, systemDate: dateTimeInput }));
                setStatusMsg('System Date Updated.');
              } else if (dateEditModal === 'TIME' && /^\d{2}:\d{2}:\d{2}$/.test(dateTimeInput)) {
                setDraft((p) => ({ ...p, systemTime: dateTimeInput }));
                setStatusMsg('System Time Updated.');
              }
              setDateEditModal(null);
            }}
            className="bg-[#c0c0c0] text-black border-2 border-white p-5 w-full max-w-md space-y-4"
          >
            <div className="bg-[#000080] text-white px-3 py-1.5 font-bold text-center text-[16.5px]">
              Edit System {dateEditModal === 'DATE' ? 'Date (YYYY-MM-DD)' : 'Time (HH:MM:SS)'}
            </div>
            <input
              type="text"
              autoFocus
              value={dateTimeInput}
              onChange={(e) => setDateTimeInput(e.target.value)}
              className="w-full bg-white text-black border border-black px-3 py-1.5 text-[16px] focus:outline-none"
            />
            <div className="flex justify-end gap-3 text-[16px] font-bold">
              <button
                type="button"
                onClick={() => setDateEditModal(null)}
                className="border border-black px-4 py-1 bg-[#d4d4d4] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="border border-black px-4 py-1 bg-[#000080] text-white cursor-pointer"
              >
                Ok
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
