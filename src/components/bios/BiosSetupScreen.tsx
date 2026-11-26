import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  createDefaultBiosConfig,
  getBootCategoryLabel,
  getCpuSpec,
  isDiskPhysicallyConnected,
} from '../../engine/hardware';
import type { BiosConfig, BootDeviceCategory } from '../../engine/types';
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
  | 'MAIN_PRIMARY_SATA'
  | 'ADV_CPU'
  | 'ADV_IDE'
  | 'ADV_SATA'
  | 'ADV_USB'
  | 'ADV_ONBOARD'
  | 'ADV_PCI'
  | 'ADV_ACPI'
  | 'ADV_HARDWARE'
  | 'PWR_HW_MONITOR'
  | 'BOOT_PRIORITY'
  | 'BOOT_HDD'
  | 'BOOT_REMOVABLE'
  | 'BOOT_CDROM'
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
  onActivate?: () => void;
  onStep?: (dir: -1 | 1) => void;
}

const SUBMENU_TITLES: Record<Exclude<BiosSubmenuId, null>, string> = {
  MAIN_PRIMARY_SATA: 'Primary SATA Device',
  ADV_CPU: 'CPU Configuration',
  ADV_IDE: 'IDE Configuration',
  ADV_SATA: 'SATA Configuration',
  ADV_USB: 'USB Configuration',
  ADV_ONBOARD: 'Onboard Devices Configuration',
  ADV_PCI: 'PCI Configuration',
  ADV_ACPI: 'ACPI Configuration',
  ADV_HARDWARE: 'Hardware Configuration',
  PWR_HW_MONITOR: 'Hardware Monitor',
  BOOT_PRIORITY: 'Boot Device Priority',
  BOOT_HDD: 'Hard Disk Drives',
  BOOT_REMOVABLE: 'Removable Devices',
  BOOT_CDROM: 'CD-ROM Drives',
  BOOT_SETTINGS: 'Boot Settings Configuration',
  BOOT_SECURITY: 'Security Settings',
  TOOLS_EZFLASH: 'ASUS EZ Flash 2',
  TOOLS_SMART: 'S.M.A.R.T. Drive Self-Test',
};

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
  }));
  const [draft, setDraft] = useState<BiosConfig>(() => ({
    ...committedBios,
    bootOrder: [...committedBios.bootOrder],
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
  // Real motherboard behavior: drive enumeration reflects POST-time CMOS settings until Save & Exit + Reboot
  const ssdConnected = isDiskPhysicallyConnected(ssd, hardware, postBios);
  const usbConnected = isDiskPhysicallyConnected(usb, hardware, postBios);
  const sataActiveAtPost = postBios.sataControllerEnabled;
  const bootDisplayBios: BiosConfig = { ...postBios, bootMode: draft.bootMode };

  const openSubmenu = useCallback((id: Exclude<BiosSubmenuId, null>) => {
    setSubmenu(id);
    setSelectedIndex(0);
  }, []);

  const cycleBootOptionAt = useCallback(
    (slotIndex: number, dir: -1 | 1 = 1) => {
      setDraft((prev) => {
        const allCategories: BootDeviceCategory[] = ['SSD', 'USB', 'DVD', 'NETWORK'];
        const current = prev.bootOrder[slotIndex];
        const currIdx = allCategories.indexOf(current);
        const nextCat =
          allCategories[(currIdx + dir + allCategories.length) % allCategories.length];
        const nextOrder = [...prev.bootOrder];
        const existingPos = nextOrder.indexOf(nextCat);
        if (existingPos !== -1) {
          nextOrder[existingPos] = current;
        }
        nextOrder[slotIndex] = nextCat;
        return { ...prev, bootOrder: nextOrder };
      });
    },
    []
  );

  const rows: BiosRowItem[] = useMemo(() => {
    const toggle = (key: keyof BiosConfig) => () =>
      setDraft((p) => ({ ...p, [key]: !p[key] }));

    const cycleSataMode = () =>
      setDraft((p) => {
        const modes: Array<'AHCI' | 'IDE' | 'RAID'> = ['AHCI', 'IDE', 'RAID'];
        return { ...p, sataMode: modes[(modes.indexOf(p.sataMode) + 1) % modes.length] };
      });

    const cycleAcpiSuspend = () =>
      setDraft((p) => ({
        ...p,
        acpiSuspendType: p.acpiSuspendType === 'S3 (STR)' ? 'S1 (POS)' : 'S3 (STR)',
      }));

    const cycleAcLoss = () =>
      setDraft((p) => {
        const opts: Array<'Power Off' | 'Power On' | 'Last State'> = [
          'Power Off',
          'Power On',
          'Last State',
        ];
        return { ...p, restoreOnAcLoss: opts[(opts.indexOf(p.restoreOnAcLoss) + 1) % 3] };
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
          onActivate: toggle('smartMonitoring'),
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
          onActivate: toggle('virtualization'),
          onStep: toggle('virtualization'),
        },
        {
          id: 'cpu-ht',
          label: 'Hyper-Threading Technology',
          value: `[${draft.hyperThreading ? 'Enabled' : 'Disabled'}]`,
          help: 'Enables logical processor threads in Windows.',
          onActivate: toggle('hyperThreading'),
          onStep: toggle('hyperThreading'),
        },
        {
          id: 'cpu-xd',
          label: 'Execute Disable Bit',
          value: `[${draft.executeDisableBit ? 'Enabled' : 'Disabled'}]`,
          help: 'Hardware memory protection required by Windows 10 64-bit.',
          onActivate: toggle('executeDisableBit'),
          onStep: toggle('executeDisableBit'),
        },
        {
          id: 'cpu-eist',
          label: 'Intel(R) SpeedStep(tm) tech',
          value: `[${draft.eistEnabled ? 'Enabled' : 'Disabled'}]`,
          help: 'Dynamic frequency and voltage scaling.',
          onActivate: toggle('eistEnabled'),
          onStep: toggle('eistEnabled'),
        },
      ];
    }

    if (submenu === 'ADV_IDE') {
      const cycleIde = () =>
        setDraft((p) => ({
          ...p,
          ideConfiguration: p.ideConfiguration === 'Enhanced' ? 'Compatible' : 'Enhanced',
        }));
      return [
        {
          id: 'ide-cfg',
          label: 'ATA/IDE Configuration',
          value: `[${draft.ideConfiguration}]`,
          help: 'Enhanced enables native SATA/AHCI ports; Compatible emulates legacy PATA channels.',
          onActivate: cycleIde,
          onStep: cycleIde,
        },
        {
          id: 'ide-sata-as',
          label: 'Configure SATA as',
          value: `[${draft.sataMode}]`,
          help: 'Select SATA host controller mode (AHCI recommended for MidasForce SSD & Windows 10).',
          onActivate: cycleSataMode,
          onStep: cycleSataMode,
        },
      ];
    }

    if (submenu === 'ADV_SATA') {
      return [
        {
          id: 'sata-ctrl',
          label: 'OnChip SATA Controller',
          value: `[${draft.sataControllerEnabled ? 'Enabled' : 'Disabled'}]`,
          help: 'Enable or disable onboard SATA III controller. Changes apply after Save & Exit (F10) and restart.',
          onActivate: toggle('sataControllerEnabled'),
          onStep: toggle('sataControllerEnabled'),
        },
        {
          id: 'sata-mode',
          label: 'SATA Mode Selection',
          value: `[${draft.sataMode}]`,
          help: 'AHCI (standard), IDE (legacy), or RAID (requires Load Driver in Windows Setup).',
          onActivate: cycleSataMode,
          onStep: cycleSataMode,
        },
        {
          id: 'sata-port-1',
          label: 'SATA Port 1',
          value: ssdConnected && ssd ? `[${ssd.model}]` : '[Not Present]',
          help: 'Primary SATA III channel status detected at POST. Enable SATA Controller and Save & Exit to detect.',
          readonly: true,
        },
        {
          id: 'sata-port-2',
          label: 'SATA Port 2',
          value:
            hardware.opticalAttached && sataActiveAtPost
              ? `[${hardware.opticalDrive}]`
              : '[Not Present]',
          help: 'Optical drive connected to SATA Port 2.',
          readonly: true,
        },
        {
          id: 'sata-smart',
          label: 'S.M.A.R.T. Status Check',
          value: `[${draft.smartMonitoring ? 'Enabled' : 'Disabled'}]`,
          help: 'Monitor SSD health telemetry during POST.',
          onActivate: toggle('smartMonitoring'),
          onStep: toggle('smartMonitoring'),
        },
      ];
    }

    if (submenu === 'ADV_USB') {
      return [
        {
          id: 'usb-ctrl',
          label: 'USB Functions',
          value: `[${draft.usbControllerEnabled ? 'Enabled' : 'Disabled'}]`,
          help: 'Enable or disable onboard USB host controllers.',
          onActivate: toggle('usbControllerEnabled'),
          onStep: toggle('usbControllerEnabled'),
        },
        {
          id: 'usb-legacy',
          label: 'Legacy USB Support',
          value: `[${draft.legacyUsbSupport ? 'Enabled' : 'Disabled'}]`,
          help: 'Enables USB keyboard and storage support in BIOS and pre-OS environments.',
          onActivate: toggle('legacyUsbSupport'),
          onStep: toggle('legacyUsbSupport'),
        },
        {
          id: 'usb-mass',
          label: 'USB Mass Storage Device Boot',
          value: `[${draft.usbMassStorageBoot ? 'Enabled' : 'Disabled'}]`,
          help: 'Allow booting from connected USB flash drives.',
          onActivate: toggle('usbMassStorageBoot'),
          onStep: toggle('usbMassStorageBoot'),
        },
        {
          id: 'usb-detected',
          label: 'Detected Mass Storage',
          value: usbConnected && usb ? usb.model : 'None',
          help: 'Currently attached USB mass storage media.',
          readonly: true,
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
          onActivate: toggle('onboardLan'),
          onStep: toggle('onboardLan'),
        },
        {
          id: 'onboard-pxe',
          label: 'Onboard LAN Boot ROM',
          value: `[${draft.onboardLanBootRom ? 'Enabled' : 'Disabled'}]`,
          help: 'Enable PXE network boot option in Boot Priority.',
          onActivate: toggle('onboardLanBootRom'),
          onStep: toggle('onboardLanBootRom'),
        },
        {
          id: 'onboard-audio',
          label: 'High Definition Audio',
          value: `[${draft.onboardAudio ? 'Enabled' : 'Disabled'}]`,
          help: 'Enable or disable onboard HD Audio codec.',
          onActivate: toggle('onboardAudio'),
          onStep: toggle('onboardAudio'),
        },
      ];
    }

    if (submenu === 'ADV_PCI') {
      const cycleGfx = () =>
        setDraft((p) => ({
          ...p,
          primaryGraphicsAdapter:
            p.primaryGraphicsAdapter === 'PCI Express' ? 'Onboard' : 'PCI Express',
        }));
      const cycleLatency = () =>
        setDraft((p) => {
          const vals: Array<32 | 64 | 128> = [32, 64, 128];
          return {
            ...p,
            pciLatencyTimer: vals[(vals.indexOf(p.pciLatencyTimer) + 1) % vals.length],
          };
        });
      return [
        {
          id: 'pci-gfx',
          label: 'Primary Graphics Adapter',
          value: `[${draft.primaryGraphicsAdapter}]`,
          help: 'Select primary video display controller.',
          onActivate: cycleGfx,
          onStep: cycleGfx,
        },
        {
          id: 'pci-pnp',
          label: 'Plug & Play O/S',
          value: `[${draft.plugAndPlayOs ? 'Yes' : 'No'}]`,
          help: 'Select Yes if Windows manages PCI resource allocation.',
          onActivate: toggle('plugAndPlayOs'),
          onStep: toggle('plugAndPlayOs'),
        },
        {
          id: 'pci-lat',
          label: 'PCI Latency Timer',
          value: `[${draft.pciLatencyTimer}]`,
          help: 'PCI bus clock cycles allotted per device.',
          onActivate: cycleLatency,
          onStep: cycleLatency,
        },
      ];
    }

    if (submenu === 'ADV_ACPI') {
      return [
        {
          id: 'acpi-suspend',
          label: 'Suspend Mode',
          value: `[${draft.acpiSuspendType}]`,
          help: 'S3 (Suspend to RAM) or S1 (Power On Suspend).',
          onActivate: cycleAcpiSuspend,
          onStep: cycleAcpiSuspend,
        },
        {
          id: 'acpi-apic',
          label: 'ACPI APIC Support',
          value: `[${draft.acpiApicSupport ? 'Enabled' : 'Disabled'}]`,
          help: 'Include ACPI APIC table pointer in RSDT pointer list.',
          onActivate: toggle('acpiApicSupport'),
          onStep: toggle('acpiApicSupport'),
        },
      ];
    }

    if (submenu === 'ADV_HARDWARE') {
      return [
        {
          id: 'hw-chassis',
          label: 'Chassis Intrusion Detection',
          value: `[${draft.chassisIntrusion ? 'Enabled' : 'Disabled'}]`,
          help: 'Log chassis cover open events.',
          onActivate: toggle('chassisIntrusion'),
          onStep: toggle('chassisIntrusion'),
        },
        {
          id: 'hw-spread',
          label: 'Clock Spread Spectrum',
          value: `[${draft.spreadSpectrum ? 'Enabled' : 'Disabled'}]`,
          help: 'Reduces EMI emissions from motherboard clock generator.',
          onActivate: toggle('spreadSpectrum'),
          onStep: toggle('spreadSpectrum'),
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
      return [
        {
          id: 'sub-boot-1',
          label: '1st Boot Device',
          value: `[${getBootCategoryLabel(draft.bootOrder[0], disks, hardware, bootDisplayBios)}]`,
          help: 'Primary boot device checked after POST. Press +/- or Enter to change.',
          onActivate: () => cycleBootOptionAt(0, 1),
          onStep: (dir) => cycleBootOptionAt(0, dir),
        },
        {
          id: 'sub-boot-2',
          label: '2nd Boot Device',
          value: `[${getBootCategoryLabel(draft.bootOrder[1], disks, hardware, bootDisplayBios)}]`,
          help: 'Secondary boot device.',
          onActivate: () => cycleBootOptionAt(1, 1),
          onStep: (dir) => cycleBootOptionAt(1, dir),
        },
        {
          id: 'sub-boot-3',
          label: '3rd Boot Device',
          value: `[${getBootCategoryLabel(draft.bootOrder[2], disks, hardware, bootDisplayBios)}]`,
          help: 'Tertiary boot device.',
          onActivate: () => cycleBootOptionAt(2, 1),
          onStep: (dir) => cycleBootOptionAt(2, dir),
        },
      ];
    }

    if (submenu === 'BOOT_HDD') {
      const swapSsdAndUsb = () => {
        setDraft((prev) => {
          const order = [...prev.bootOrder];
          const ssdIdx = order.indexOf('SSD');
          const usbIdx = order.indexOf('USB');
          if (ssdIdx !== -1 && usbIdx !== -1) {
            const tmp = order[ssdIdx];
            order[ssdIdx] = order[usbIdx];
            order[usbIdx] = tmp;
          }
          return { ...prev, bootOrder: order };
        });
      };

      const ssdLabel = ssdConnected && ssd ? `[SATA:${ssd.model}]` : '[Not Detected]';
      const usbLabel = usbConnected && usb ? `[USB:${usb.model}]` : '[Not Connected]';
      const usbFirst =
        usbConnected &&
        draft.bootOrder.indexOf('USB') !== -1 &&
        draft.bootOrder.indexOf('USB') < draft.bootOrder.indexOf('SSD');

      if (!usbConnected || !usb) {
        return [
          {
            id: 'hdd-1st',
            label: '1st Drive',
            value: ssdLabel,
            help: 'Single installed internal drive on SATA Port 1.',
            readonly: true,
          },
        ];
      }

      return [
        {
          id: 'hdd-1st',
          label: '1st Drive',
          value: usbFirst ? usbLabel : ssdLabel,
          help: 'Specifies the 1st drive checked at boot. Set to [USB:SanDisk] to boot Windows installer from USB (Enter or +/- to swap).',
          onActivate: swapSsdAndUsb,
          onStep: swapSsdAndUsb,
        },
        {
          id: 'hdd-2nd',
          label: '2nd Drive',
          value: usbFirst ? ssdLabel : usbLabel,
          help: 'Secondary storage drive in boot priority.',
          onActivate: swapSsdAndUsb,
          onStep: swapSsdAndUsb,
        },
      ];
    }

    if (submenu === 'BOOT_REMOVABLE') {
      return [
        {
          id: 'rem-1st',
          label: '1st Removable Device',
          value: usbConnected && usb ? `[${usb.model}]` : '[Not Connected]',
          help: 'USB removable flash drives currently attached to the system.',
          readonly: true,
        },
        {
          id: 'rem-usb-boot',
          label: 'USB Boot Support',
          value: `[${draft.usbBootEnabled ? 'Enabled' : 'Disabled'}]`,
          help: 'Allow booting from removable USB storage.',
          onActivate: toggle('usbBootEnabled'),
          onStep: toggle('usbBootEnabled'),
        },
      ];
    }

    if (submenu === 'BOOT_CDROM') {
      return [
        {
          id: 'cd-1st',
          label: '1st Optical Drive',
          value:
            hardware.opticalAttached && sataActiveAtPost
              ? `[${hardware.opticalDrive}]`
              : '[Not Detected]',
          help: 'SATA optical drive.',
          readonly: true,
        },
        {
          id: 'cd-boot-en',
          label: 'CD-ROM Boot',
          value: `[${draft.cdromBootEnabled ? 'Enabled' : 'Disabled'}]`,
          help: 'Allow booting from CD/DVD media.',
          onActivate: toggle('cdromBootEnabled'),
          onStep: toggle('cdromBootEnabled'),
        },
      ];
    }

    if (submenu === 'BOOT_SETTINGS') {
      const toggleMode = () =>
        setDraft((p) => ({ ...p, bootMode: p.bootMode === 'UEFI' ? 'LEGACY' : 'UEFI' }));
      return [
        {
          id: 'bs-mode',
          label: 'Boot Mode Select',
          value: `[${draft.bootMode === 'UEFI' ? 'UEFI' : 'Legacy BIOS'}]`,
          help: 'UEFI uses GPT disks & Windows Boot Manager; Legacy BIOS uses MBR disks.',
          onActivate: toggleMode,
          onStep: toggleMode,
        },
        {
          id: 'bs-logo',
          label: 'Full Screen Logo',
          value: `[${draft.fullScreenLogo ? 'Enabled' : 'Disabled'}]`,
          help: 'Display OEM logo or detailed AMIBIOS POST diagnostic screen.',
          onActivate: toggle('fullScreenLogo'),
          onStep: toggle('fullScreenLogo'),
        },
        {
          id: 'bs-quick',
          label: 'Quick Boot',
          value: `[${draft.quickBoot ? 'Enabled' : 'Disabled'}]`,
          help: 'Shortens POST memory and device timeout delays.',
          onActivate: toggle('quickBoot'),
          onStep: toggle('quickBoot'),
        },
        {
          id: 'bs-numlock',
          label: 'Bootup Num-Lock',
          value: `[${draft.bootupNumLock ? 'On' : 'Off'}]`,
          help: 'Initial Num-Lock state after POST.',
          onActivate: toggle('bootupNumLock'),
          onStep: toggle('bootupNumLock'),
        },
        {
          id: 'bs-f1',
          label: "Wait For 'F1' If Error",
          value: `[${draft.waitForF1IfError ? 'Enabled' : 'Disabled'}]`,
          help: 'Pause POST if a hardware error occurs.',
          onActivate: toggle('waitForF1IfError'),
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
          onActivate: togglePassCheck,
          onStep: togglePassCheck,
        },
        {
          id: 'sec-virus',
          label: 'Boot Sector Virus Protection',
          value: `[${draft.bootSectorVirusProtection ? 'Enabled' : 'Disabled'}]`,
          help: 'Warn when an OS installer attempts to write to MBR boot sector.',
          onActivate: toggle('bootSectorVirusProtection'),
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
          onActivate: toggle('smartMonitoring'),
          onStep: toggle('smartMonitoring'),
        },
      ];
    }

    // ================= TOP-LEVEL TABS =================
    if (activeTab === 'Main') {
      return [
        {
          id: 'sys-time',
          label: 'System Time',
          value: `[${draft.systemTime}]`,
          help: 'Use [Enter] to edit system time (HH:MM:SS).',
          onActivate: () => {
            setDateTimeInput(draft.systemTime);
            setDateEditModal('TIME');
          },
        },
        {
          id: 'sys-date',
          label: 'System Date',
          value: `[${draft.systemDate}]`,
          help: 'Use [Enter] to edit system date (YYYY-MM-DD).',
          onActivate: () => {
            setDateTimeInput(draft.systemDate);
            setDateEditModal('DATE');
          },
        },
        {
          id: 'bios-vendor',
          label: 'BIOS Vendor',
          value: hardware.biosVendor,
          help: 'Firmware BIOS manufacturer.',
          readonly: true,
        },
        {
          id: 'bios-ver',
          label: 'BIOS Version',
          value: hardware.biosVersion,
          help: 'System BIOS firmware revision.',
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
        },
        {
          id: 'cpu-speed',
          label: 'Processor Speed',
          value: `${cpu.clockGhz.toFixed(2)} GHz`,
          help: 'Base processor operating clock.',
          readonly: true,
        },
        {
          id: 'mem-info',
          label: 'Installed Memory',
          value: `${hardware.ramGb * 1024} MB (DDR3-${hardware.ramSpeedMhz})`,
          help: 'Usable system memory verified during POST.',
          readonly: true,
        },
        {
          id: 'primary-sata',
          label: '► Primary SATA Device',
          value: ssdConnected && ssd ? `[${ssd.model}]` : '[Not Detected]',
          help: 'Press Enter to inspect MidasForce SSD 256 GB SATA III parameters and S.M.A.R.T.',
          isSubmenu: true,
          onActivate: () => openSubmenu('MAIN_PRIMARY_SATA'),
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

    if (activeTab === 'Advanced') {
      return [
        {
          id: 'adv-cpu',
          label: '► CPU Configuration',
          help: 'Configure Virtualization, Hyper-Threading, Execute Disable Bit, and SpeedStep.',
          isSubmenu: true,
          onActivate: () => openSubmenu('ADV_CPU'),
        },
        {
          id: 'adv-ide',
          label: '► IDE Configuration',
          help: 'Configure ATA/IDE operating mode and SATA controller emulation.',
          isSubmenu: true,
          onActivate: () => openSubmenu('ADV_IDE'),
        },
        {
          id: 'adv-sata',
          label: '► SATA Configuration',
          value: `[${draft.sataControllerEnabled ? draft.sataMode : 'Disabled'}]`,
          help: 'Inspect MidasForce SSD 256 GB on SATA Port 1 and configure AHCI/IDE/RAID mode.',
          isSubmenu: true,
          onActivate: () => openSubmenu('ADV_SATA'),
        },
        {
          id: 'adv-usb',
          label: '► USB Configuration',
          value: `[${draft.usbControllerEnabled ? 'Enabled' : 'Disabled'}]`,
          help: 'Configure USB Controller, Legacy USB Support, and USB Mass Storage Boot.',
          isSubmenu: true,
          onActivate: () => openSubmenu('ADV_USB'),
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
          label: '► PCI Configuration',
          help: 'Configure Primary Graphics Adapter, Plug & Play O/S, and PCI Latency Timer.',
          isSubmenu: true,
          onActivate: () => openSubmenu('ADV_PCI'),
        },
        {
          id: 'adv-acpi',
          label: '► ACPI Configuration',
          help: 'Configure ACPI Suspend State and APIC support.',
          isSubmenu: true,
          onActivate: () => openSubmenu('ADV_ACPI'),
        },
        {
          id: 'adv-hw',
          label: '► Hardware Configuration',
          help: 'Configure Chassis Intrusion and Clock Spread Spectrum.',
          isSubmenu: true,
          onActivate: () => openSubmenu('ADV_HARDWARE'),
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
          onActivate: cycleAcpiSuspend,
          onStep: cycleAcpiSuspend,
        },
        {
          id: 'pwr-ac-loss',
          label: 'Restore on AC Power Loss',
          value: `[${draft.restoreOnAcLoss}]`,
          help: 'System state when AC power is reapplied after outage.',
          onActivate: cycleAcLoss,
          onStep: cycleAcLoss,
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
      const toggleMode = () =>
        setDraft((p) => ({ ...p, bootMode: p.bootMode === 'UEFI' ? 'LEGACY' : 'UEFI' }));

      const usbFirstInHdd =
        usbConnected &&
        Boolean(usb) &&
        draft.bootOrder.indexOf('USB') !== -1 &&
        draft.bootOrder.indexOf('USB') < draft.bootOrder.indexOf('SSD');
      const hddSummaryValue =
        usbFirstInHdd && usb
          ? `[USB:${usb.model}]`
          : ssdConnected && ssd
            ? `[SATA:${ssd.model}]`
            : '[Not Detected]';

      return [
        {
          id: 'boot-prio-sub',
          label: '► Boot Device Priority',
          help: 'Open submenu to configure boot search order (#1, #2, #3).',
          isSubmenu: true,
          onActivate: () => openSubmenu('BOOT_PRIORITY'),
        },
        {
          id: 'boot-hdd-sub',
          label: '► Hard Disk Drives',
          value: hddSummaryValue,
          help: 'View detected internal hard disk / SSD drives.',
          isSubmenu: true,
          onActivate: () => openSubmenu('BOOT_HDD'),
        },
        {
          id: 'boot-rem-sub',
          label: '► Removable Devices',
          value: usbConnected && usb ? `[${usb.model}]` : '[None]',
          help: 'View connected removable USB devices.',
          isSubmenu: true,
          onActivate: () => openSubmenu('BOOT_REMOVABLE'),
        },
        {
          id: 'boot-cd-sub',
          label: '► CD-ROM Drives',
          value:
            hardware.opticalAttached && sataActiveAtPost ? `[${hardware.opticalDrive}]` : '[None]',
          help: 'View optical CD/DVD drives.',
          isSubmenu: true,
          onActivate: () => openSubmenu('BOOT_CDROM'),
        },
        {
          id: 'boot-cfg-sub',
          label: '► Boot Settings Configuration',
          value: `[${draft.bootMode}]`,
          help: 'Configure UEFI/Legacy Boot Mode, Full Screen Logo, Quick Boot, and Num-Lock.',
          isSubmenu: true,
          onActivate: () => openSubmenu('BOOT_SETTINGS'),
        },
        {
          id: 'boot-sec-sub',
          label: '► Security',
          help: 'Configure Supervisor Password, User Password, and boot sector protection.',
          isSubmenu: true,
          onActivate: () => openSubmenu('BOOT_SECURITY'),
        },
        {
          id: 'boot-opt-1',
          label: 'Boot Option #1',
          value: `[${getBootCategoryLabel(draft.bootOrder[0], disks, hardware, bootDisplayBios)}]`,
          help: '1st boot device. Set to USB to boot Windows 10 Installation Media.',
          onActivate: () => cycleBootOptionAt(0, 1),
          onStep: (dir: -1 | 1) => cycleBootOptionAt(0, dir),
        },
        {
          id: 'boot-opt-2',
          label: 'Boot Option #2',
          value: `[${getBootCategoryLabel(draft.bootOrder[1], disks, hardware, bootDisplayBios)}]`,
          help: '2nd boot device if Boot Option #1 is unavailable.',
          onActivate: () => cycleBootOptionAt(1, 1),
          onStep: (dir: -1 | 1) => cycleBootOptionAt(1, dir),
        },
        {
          id: 'boot-opt-3',
          label: 'Boot Option #3',
          value: `[${getBootCategoryLabel(draft.bootOrder[2], disks, hardware, bootDisplayBios)}]`,
          help: '3rd boot device.',
          onActivate: () => cycleBootOptionAt(2, 1),
          onStep: (dir: -1 | 1) => cycleBootOptionAt(2, dir),
        },
        {
          id: 'boot-mode',
          label: 'Boot Mode',
          value: `[${draft.bootMode === 'UEFI' ? 'UEFI' : 'Legacy BIOS'}]`,
          help: 'UEFI uses GPT and Windows Boot Manager; Legacy BIOS uses MBR.',
          onActivate: toggleMode,
          onStep: toggleMode,
        },
        {
          id: 'boot-logo',
          label: 'Full Screen Logo',
          value: `[${draft.fullScreenLogo ? 'Enabled' : 'Disabled'}]`,
          help: 'Show full-screen logo instead of POST messages.',
          onActivate: toggle('fullScreenLogo'),
          onStep: toggle('fullScreenLogo'),
        },
        {
          id: 'boot-quick',
          label: 'Quick Boot',
          value: `[${draft.quickBoot ? 'Enabled' : 'Disabled'}]`,
          help: 'Skip extended memory/device wait delays during POST.',
          onActivate: toggle('quickBoot'),
          onStep: toggle('quickBoot'),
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
    bootDisplayBios,
    cpu,
    cycleBootOptionAt,
    disks,
    draft,
    hardware,
    openSubmenu,
    postBios,
    sataActiveAtPost,
    saveBiosChanges,
    sensorTick,
    ssd,
    ssdConnected,
    submenu,
    usb,
    usbConnected,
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
      ? `${activeTab} > ${SUBMENU_TITLES[submenu]}`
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
      selectedIndex,
      rows: rows.map((r) => ({
        label: r.label,
        value: r.value,
        readonly: r.readonly,
      })),
      helpTitle: activeItem?.label ?? '',
      helpText: activeItem?.help ?? '',
      shortcutActionLine,
      statusMsg,
    });
  }, [activeTab, pcId, rows, selectedIndex, statusMsg, submenu]);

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
        const nextIdx = (TABS.indexOf(activeTab) + 1) % TABS.length;
        setActiveTab(TABS[nextIdx]);
        setSubmenu(null);
        setSelectedIndex(0);
      } else if (key === 'ArrowLeft') {
        const prevIdx = (TABS.indexOf(activeTab) - 1 + TABS.length) % TABS.length;
        setActiveTab(TABS[prevIdx]);
        setSubmenu(null);
        setSelectedIndex(0);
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
          setSubmenu(null);
          setSelectedIndex(0);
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
    hardware.connections.keyboardConnected,
    helpModalOpen,
    lockedBySupervisor,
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
            BIOS SETUP UTILITY — Password Required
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
          KEYBOARD DISCONNECTED — Reconnect Keyboard in Hardware Configuration
        </div>
      )}

      {/* Classic Navigation Bar */}
      <div className="bg-[#000080] border-b border-[#000000] px-3 flex items-center gap-1 overflow-x-auto shrink-0 text-[17.5px]">
        {TABS.map((tab) => {
          const isActive = tab === activeTab;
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
                  ? `${activeTab} > ${SUBMENU_TITLES[submenu]}`
                  : activeTab === 'Main'
                    ? 'System Overview'
                    : `${activeTab} Settings`}
              </span>
              {submenu && (
                <button
                  type="button"
                  onClick={() => {
                    setSubmenu(null);
                    setSelectedIndex(0);
                  }}
                  data-testid="bios-submenu-back"
                  className="text-[#000080] underline cursor-pointer font-normal"
                >
                  [ESC: Back]
                </button>
              )}
            </div>

            <div className="flex-1 overflow-y-auto space-y-1 pr-1">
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
                    className={`w-full text-left px-3 py-1 flex items-center justify-between gap-4 cursor-pointer text-[17.5px] leading-snug ${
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
                        className={`shrink-0 ${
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

          {/* Right Context Help & Keyboard Legend Pane (Authentic AMIBIOS Layout) */}
          <div className="border-t md:border-t-0 md:border-l-2 border-[#0000aa] p-3.5 flex flex-col justify-between text-[16px] text-[#0000aa] bg-[#c0c0c0]">
            <div className="space-y-2">
              <div className="font-bold text-[17px] text-[#000080] border-b border-[#808080] pb-1">
                {currentItem?.label}
              </div>
              <p className="leading-relaxed text-[15.5px] text-[#000080]">{currentItem?.help}</p>
            </div>

            <div className="border-t border-[#808080] pt-3 space-y-1 text-[15.5px] text-[#0000aa] font-mono">
              <div className="whitespace-pre">{'←→     Select Screen'}</div>
              <div className="whitespace-pre">{'↑↓     Select Item'}</div>
              <div className="whitespace-pre">
                {currentItem?.isSubmenu
                  ? 'Enter  Go to Sub Screen'
                  : currentItem?.onStep
                    ? '+-     Change Option'
                    : 'Enter  Select'}
              </div>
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
                onClick={() => setConfirmDialog('LOAD_DEFAULTS')}
                data-testid="bios-f9-defaults"
                className="block w-full text-left whitespace-pre hover:text-[#000000] hover:underline cursor-pointer"
              >
                {'F9     Load Defaults'}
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
                    setSubmenu(null);
                    setSelectedIndex(0);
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
