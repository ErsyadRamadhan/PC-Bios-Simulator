import { beforeEach, describe, expect, it } from 'vitest';
import { buildDiskTableRows, formatSizeMB } from '../engine/diskEngine';
import { useLabStore } from './useLabStore';
import {
  WORKSTATION_IDS,
  getWorkstationStorageKey,
  getWorkstationStore,
  resetAllWorkstationsFactory,
  tickBackgroundWorkstations,
} from './workstationRegistry';

describe('Multi-Workstation Registry (PC-01 to PC-16)', () => {
  beforeEach(() => {
    resetAllWorkstationsFactory();
  });

  it('initializes all 16 independent workstations with single MidasForce SSD 256 GB (238.4 GB)', () => {
    expect(WORKSTATION_IDS).toHaveLength(16);
    for (const pcId of WORKSTATION_IDS) {
      const s = getWorkstationStore(pcId).getState();
      expect(s.state).toBe('OFF');
      const internal = s.disks.filter((d) => !d.isRemovable);
      expect(internal).toHaveLength(1);
      expect(internal[0].model).toBe('MidasForce SSD 256 GB');
      expect(formatSizeMB(internal[0].capacityMB)).toBe('238.4 GB');
    }
  });

  it('keeps state changes on PC-01 completely isolated from PC-02 through PC-16', () => {
    const pc1 = getWorkstationStore('PC-01').getState;
    const pc2 = getWorkstationStore('PC-02').getState;

    pc1().powerOn();
    pc1().transitionTo('BIOS_POST');
    pc1().transitionTo('BIOS_SETUP');
    pc1().saveBiosAndExit({ ...pc1().bios, bootMode: 'LEGACY', bootOrder: ['USB', 'SSD', 'DVD', 'NETWORK'] });
    pc1().transitionTo('BIOS_POST');
    pc1().transitionTo('USB_BOOT');
    pc1().transitionTo('WINDOWS_SETUP');
    pc1().transitionTo('ACTIVATION');
    pc1().skipProductKey();
    pc1().selectEditionAndContinue('Windows 10 Pro');
    pc1().acceptLicenseAndContinue();
    pc1().selectCustomInstall();
    const row = buildDiskTableRows(pc1().disks, pc1().hardware, pc1().bios)[0];
    pc1().startWindowsInstallation(row);

    expect(pc1().state).toBe('INSTALLATION');
    expect(pc1().bios.bootMode).toBe('LEGACY');
    expect(pc1().disks.find((d) => d.id === 0)?.partitionStyle).toBe('MBR');

    // PC-02 through PC-16 remain untouched
    expect(pc2().state).toBe('OFF');
    expect(pc2().bios.bootMode).toBe('UEFI');
    expect(pc2().disks.find((d) => d.id === 0)?.partitionStyle).toBe('UNINITIALIZED');
    expect(getWorkstationStore('PC-16').getState().state).toBe('OFF');
  });

  it('advances background INSTALLATION on PC-01 while player is focused on PC-02', () => {
    const pc1 = getWorkstationStore('PC-01').getState;
    pc1().powerOn();
    pc1().transitionTo('BIOS_POST');
    pc1().transitionTo('USB_BOOT');
    pc1().transitionTo('WINDOWS_SETUP');
    pc1().transitionTo('ACTIVATION');
    pc1().skipProductKey();
    pc1().selectEditionAndContinue('Windows 10 Pro');
    pc1().acceptLicenseAndContinue();
    pc1().selectCustomInstall();
    const row = buildDiskTableRows(pc1().disks, pc1().hardware, pc1().bios)[0];
    pc1().startWindowsInstallation(row);

    for (let i = 0; i < 30; i += 1) {
      tickBackgroundWorkstations('PC-02');
      if (pc1().state === 'INSTALL_RESTART') break;
    }

    expect(pc1().state).toBe('INSTALL_RESTART');
    expect(pc1().disks.find((d) => d.id === 0)?.hasWindowsBootManager).toBe(true);
  });

  it('persists independent workstation data under distinct localStorage keys', () => {
    const pc3 = getWorkstationStore('PC-03').getState;
    pc3().powerOn();
    pc3().updateBiosConfig({ bootMode: 'LEGACY' });

    const rawPc3 = localStorage.getItem(getWorkstationStorageKey('PC-03'));
    const rawPc4 = localStorage.getItem(getWorkstationStorageKey('PC-04'));

    expect(rawPc3).toContain('"bootMode":"LEGACY"');
    expect(rawPc4 ?? '').not.toContain('"bootMode":"LEGACY"');
  });

  it('places SanDisk USB unplugged on every desk initially and supports manual pickup -> plug-in lifecycle', () => {
    useLabStore.getState().resetLabSession();

    for (const pcId of WORKSTATION_IDS) {
      const usb = getWorkstationStore(pcId)
        .getState()
        .disks.find((d) => d.isRemovable);
      expect(usb).toBeDefined();
      expect(usb?.model).toBe('SanDisk');
      expect(usb?.attached).toBe(false);
    }

    expect(useLabStore.getState().heldUsbPcId).toBeNull();
    useLabStore.getState().pickupUsb('PC-01');
    expect(useLabStore.getState().heldUsbPcId).toBe('PC-01');

    getWorkstationStore('PC-01').getState().setDiskAttached('usb-0', true);
    useLabStore.getState().clearHeldUsb();
    expect(useLabStore.getState().heldUsbPcId).toBeNull();
    expect(
      getWorkstationStore('PC-01')
        .getState()
        .disks.find((d) => d.key === 'usb-0')?.attached
    ).toBe(true);

    useLabStore.getState().pickupUsb('PC-02');
    useLabStore.getState().resetLabSession();
    expect(useLabStore.getState().heldUsbPcId).toBeNull();
  });
});
