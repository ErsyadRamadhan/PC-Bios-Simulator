import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';
import { App } from './App';
import { buildDiskTableRows } from './engine/diskEngine';
import { useSimulationStore } from './store';

describe('App UI Integration', () => {
  beforeEach(() => {
    useSimulationStore.getState().resetPcFactory();
  });

  it('starts powered off with no exam UI, powers on, and renders authentic BIOS SETUP UTILITY with nested submenus', async () => {
    const user = userEvent.setup();
    render(<App />);

    expect(screen.getByTestId('power-on-btn')).toBeInTheDocument();
    expect(screen.queryByTestId('exam-briefing-screen')).not.toBeInTheDocument();
    expect(screen.queryByTestId('open-exam-audit-btn')).not.toBeInTheDocument();

    await user.click(screen.getByTestId('power-on-btn'));
    expect(useSimulationStore.getState().state).toBe('POWERING_ON');

    act(() => {
      useSimulationStore.getState().transitionTo('BIOS_POST');
      useSimulationStore.getState().transitionTo('BIOS_SETUP');
    });

    expect(await screen.findByTestId('bios-setup-screen')).toBeInTheDocument();
    expect(screen.getByText('BIOS SETUP UTILITY')).toBeInTheDocument();
    expect(screen.getByText('F10 Save and Exit')).toBeInTheDocument();

    // Check Main tab shows MidasForce SSD 256 GB
    expect(screen.getByTestId('bios-item-primary-sata')).toHaveTextContent('[MidasForce SSD 256 GB]');

    // Open Advanced -> SATA Configuration submenu
    await user.click(screen.getByTestId('bios-tab-advanced'));
    await user.click(screen.getByTestId('bios-item-adv-sata'));
    expect(screen.getByTestId('bios-item-sata-port-1')).toHaveTextContent('[MidasForce SSD 256 GB]');

    // Return to Boot tab, toggle Boot Mode, and Save & Exit via F10
    await user.click(screen.getByTestId('bios-tab-boot'));
    expect(screen.getByTestId('bios-item-boot-mode')).toHaveTextContent('[UEFI]');
    await user.click(screen.getByTestId('bios-item-boot-mode'));
    expect(screen.getByTestId('bios-item-boot-mode')).toHaveTextContent('[Legacy BIOS]');

    await user.click(screen.getByTestId('bios-f10-save'));
    await user.click(screen.getByTestId('bios-confirm-yes'));
    expect(useSimulationStore.getState().bios.bootMode).toBe('LEGACY');
  });

  it('shows only Drive 0 Unallocated Space (238.5 GB) in Windows Setup and supports partition operations', async () => {
    const user = userEvent.setup();
    const s = useSimulationStore.getState;
    s().powerOn();
    s().transitionTo('BIOS_POST');
    s().transitionTo('USB_BOOT');
    s().transitionTo('WINDOWS_SETUP');
    s().transitionTo('ACTIVATION');
    s().skipProductKey();
    s().selectEditionAndContinue('Windows 10 Pro');
    s().acceptLicenseAndContinue();
    s().selectCustomInstall();

    render(<App />);
    expect(screen.getByTestId('disk-partition-screen')).toBeInTheDocument();
    expect(screen.getByTestId('disk-row-0-unallocated')).toHaveTextContent('Drive 0 Unallocated Space');
    expect(screen.getByTestId('disk-row-0-unallocated')).toHaveTextContent('238.5 GB');

    // Create partition -> EFI + MSR + Primary
    await user.click(screen.getByTestId('disk-row-0-unallocated'));
    await user.click(screen.getByTestId('part-btn-new'));

    const sizeInput = screen.getByTestId('partition-size-input');
    await user.clear(sizeInput);
    await user.type(sizeInput, '100000');
    await user.click(screen.getByTestId('partition-size-apply'));
    await user.click(screen.getByTestId('confirm-syspart-ok'));

    expect(s().disks.find((d) => d.id === 0)?.partitions.length).toBe(3);
  });

  it('renders Windows 10 Desktop apps reflecting single MidasForce SSD 256 GB and coherent BIOS identity', async () => {
    const user = userEvent.setup();
    const s = useSimulationStore.getState;

    s().powerOn();
    s().transitionTo('BIOS_POST');
    s().transitionTo('USB_BOOT');
    s().transitionTo('WINDOWS_SETUP');
    s().transitionTo('ACTIVATION');
    s().skipProductKey();
    s().selectEditionAndContinue('Windows 10 Pro');
    s().acceptLicenseAndContinue();
    s().selectCustomInstall();
    const ssdRow = buildDiskTableRows(s().disks, s().hardware, s().bios)[0];
    s().startWindowsInstallation(ssdRow);
    s().completeWindowsFileInstallation();
    s().restartAfterInstallation();
    s().disconnectUsbAndBootSsd();
    s().transitionTo('OOBE_REGION');
    s().transitionTo('OOBE_KEYBOARD');
    s().transitionTo('OOBE_NETWORK');
    s().transitionTo('OOBE_ACCOUNT');
    s().updateOobe({ username: 'DemoUser', password: '' });
    s().transitionTo('OOBE_PRIVACY');
    s().transitionTo('OOBE_FINALIZATION');
    s().completeOobeSetup();
    s().attemptLogin('');

    render(<App />);
    expect(screen.getByTestId('windows-desktop-screen')).toBeInTheDocument();

    // Open File Explorer (This PC) -> C: Windows drive
    await user.click(screen.getByTestId('desktop-icon-explorer'));
    expect(screen.getByTestId('explorer-drive-C')).toBeInTheDocument();

    // Open System Information -> confirms H61M-DS2, AMIBIOS v02.61, MidasForce SSD 256 GB
    await user.click(screen.getByTestId('taskbar-start-btn'));
    await user.click(screen.getByTestId('start-app-msinfo'));
    expect(screen.getByTestId('system-info-app')).toHaveTextContent('Microsoft Windows 10 Pro');
    expect(screen.getByTestId('system-info-app')).toHaveTextContent('H61M-DS2');
    expect(screen.getByTestId('system-info-app')).toHaveTextContent('American Megatrends Inc. v02.61');
    expect(screen.getByTestId('system-info-app')).toHaveTextContent('MidasForce SSD 256 GB');

    // Open Disk Management -> displays Disk 0 (238.5 GB) with EFI System Partition
    await user.click(screen.getByTestId('taskbar-start-btn'));
    await user.click(screen.getByTestId('start-app-diskmgmt'));
    expect(screen.getByTestId('disk-management-app')).toHaveTextContent('238.5 GB');
    expect(screen.getByTestId('disk-management-app')).toHaveTextContent('EFI System Partition');
  });
});
