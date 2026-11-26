import { beforeEach, describe, expect, it } from 'vitest';
import { buildDiskTableRows } from '../engine/diskEngine';
import { useSimulationStore } from './useSimulationStore';

describe('Simulation Store End-to-End Lifecycle', () => {
  beforeEach(() => {
    useSimulationStore.getState().resetPcFactory();
  });

  it('prevents Windows Setup launch when SanDisk USB is disconnected', () => {
    const store = useSimulationStore.getState();
    store.setDiskAttached('usb-0', false);
    store.powerOn();
    store.transitionTo('BIOS_POST');
    store.transitionTo('DEVICE_DETECTION');
    store.bootUsingPriorityOrder();

    expect(useSimulationStore.getState().state).toBe('ERROR_RECOVERY');
    expect(useSimulationStore.getState().errorRecovery?.code).toBe('NO_BOOTABLE_DEVICE');
  });

  it('requires Boot Option #1 to be set to USB before booting Windows Setup even when SanDisk USB is plugged in', () => {
    const s = useSimulationStore.getState;
    s().setDiskAttached('usb-0', true);
    s().powerOn();
    s().transitionTo('BIOS_POST');
    s().transitionTo('DEVICE_DETECTION');
    s().bootUsingPriorityOrder();

    expect(s().state).toBe('ERROR_RECOVERY');
    expect(s().errorRecovery?.code).toBe('NO_BOOTABLE_DEVICE');

    // Even when SATA controller is enabled (blank SSD detected), SSD #1 must NOT auto-skip to USB #2
    s().updateBiosConfig({ sataControllerEnabled: true });
    s().bootUsingPriorityOrder();
    expect(s().state).toBe('ERROR_RECOVERY');

    // Setting Boot Option #1 to USB launches USB_BOOT
    s().updateBiosConfig({ bootOrder: ['USB', 'SSD', 'DVD', 'NETWORK'] });
    s().bootUsingPriorityOrder();
    expect(s().state).toBe('USB_BOOT');
  });

  it('completes full installation on MidasForce SSD 256 GB and verifies post-OOBE restart boot sequence', () => {
    const s = useSimulationStore.getState;

    // 1. Power On -> BIOS Setup -> Set USB #1 -> Save & Exit
    s().powerOn();
    expect(s().state).toBe('POWERING_ON');
    s().transitionTo('BIOS_POST');
    s().transitionTo('BIOS_SETUP');

    const draft = {
      ...s().bios,
      sataControllerEnabled: true,
      bootOrder: ['USB', 'SSD', 'DVD', 'NETWORK'] as const,
    };
    s().saveBiosAndExit({ ...draft, bootOrder: [...draft.bootOrder] });
    expect(s().state).toBe('POWERING_ON');
    expect(s().bios.sataControllerEnabled).toBe(true);
    expect(s().bios.bootOrder[0]).toBe('USB');

    // 2. Plug in SanDisk USB -> Boot USB -> Windows 10 Setup -> Custom -> Disk Selection (MidasForce SSD 256 GB)
    s().setDiskAttached('usb-0', true);
    s().transitionTo('BIOS_POST');
    s().transitionTo('DEVICE_DETECTION');
    s().bootUsingPriorityOrder();
    expect(s().state).toBe('USB_BOOT');

    s().transitionTo('WINDOWS_SETUP');
    s().transitionTo('ACTIVATION');
    s().skipProductKey();
    s().selectEditionAndContinue('Windows 10 Pro');
    s().acceptLicenseAndContinue();
    s().selectCustomInstall();
    expect(s().state).toBe('DISK_SELECTION');

    const ssdRow = buildDiskTableRows(s().disks, s().hardware, s().bios)[0];
    expect(ssdRow.diskModel).toBe('MidasForce SSD 256 GB');

    const startRes = s().startWindowsInstallation(ssdRow);
    expect(startRes.ok).toBe(true);
    expect(s().state).toBe('INSTALLATION');

    // 3. Complete install -> Restart -> Remove USB -> Boot MidasForce SSD -> First Boot
    s().completeWindowsFileInstallation();
    expect(s().state).toBe('INSTALL_RESTART');
    expect(s().disks.find((d) => d.id === 0)?.hasWindowsBootManager).toBe(true);

    s().restartAfterInstallation();
    expect(s().state).toBe('POST_INSTALL_BOOT');

    s().disconnectUsbAndBootSsd();
    expect(s().disks.find((d) => d.isRemovable)?.attached).toBe(false);
    expect(s().state).toBe('WINDOWS_FIRST_BOOT');

    // 4. OOBE -> Login -> Desktop
    s().transitionTo('OOBE_REGION');
    s().transitionTo('OOBE_KEYBOARD');
    s().transitionTo('OOBE_NETWORK');
    s().transitionTo('OOBE_ACCOUNT');
    s().updateOobe({ username: 'TechUser', password: 'secret123' });
    s().transitionTo('OOBE_PRIVACY');
    s().transitionTo('OOBE_FINALIZATION');
    s().completeOobeSetup();
    expect(s().state).toBe('WINDOWS_LOGIN');

    expect(s().attemptLogin('wrong').ok).toBe(false);
    expect(s().state).toBe('WINDOWS_LOGIN');

    expect(s().attemptLogin('secret123').ok).toBe(true);
    expect(s().state).toBe('WINDOWS_DESKTOP');

    // 5. Final Boot Verification: Restart from Desktop -> POST -> Windows Startup -> Login -> Desktop
    s().restartFromWindows();
    expect(s().state).toBe('POST_INSTALL_BOOT');
    s().continuePostInstallToWindows();
    expect(s().state).toBe('WINDOWS_STARTUP');
    s().transitionTo('WINDOWS_LOGIN');
    expect(s().attemptLogin('secret123').ok).toBe(true);
    expect(s().state).toBe('WINDOWS_DESKTOP');

    // 6. Clean Shutdown
    s().shutdownWindows();
    expect(s().state).toBe('SHUTDOWN');
    s().transitionTo('OFF');
    expect(s().state).toBe('OFF');
  });

  it('blocks SSD boot into ERROR_RECOVERY if MidasForce SATA cable is disconnected after install', () => {
    const s = useSimulationStore.getState;
    s().updateBiosConfig({ sataControllerEnabled: true });
    s().powerOn();
    s().transitionTo('BIOS_POST');
    s().transitionTo('USB_BOOT');
    s().transitionTo('WINDOWS_SETUP');
    s().transitionTo('ACTIVATION');
    s().skipProductKey();
    s().selectEditionAndContinue('Windows 10 Pro');
    s().acceptLicenseAndContinue();
    s().selectCustomInstall();
    const row = buildDiskTableRows(s().disks, s().hardware, s().bios)[0];
    s().startWindowsInstallation(row);
    s().completeWindowsFileInstallation();
    s().restartAfterInstallation();

    // Unplug SSD SATA Data cable
    s().toggleConnection('ssdSataDataConnected');
    s().continuePostInstallToWindows();
    expect(s().state).toBe('ERROR_RECOVERY');
    expect(s().errorRecovery?.code).toBe('BOOT_DISK_MISSING');
  });
});
