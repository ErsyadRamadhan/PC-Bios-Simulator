import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';
import { App } from './App';
import { buildDiskTableRows } from './engine/diskEngine';
import {
  getWorkstationStore,
  resetAllWorkstationsFactory,
  useLabStore,
  useSimulationStore,
} from './store';

describe('3D PC Laboratory & Diegetic Simulator Integration', () => {
  beforeEach(() => {
    resetAllWorkstationsFactory();
    useLabStore.getState().resetLabSession();
  });

  it('operates BIOS SETUP UTILITY strictly via keyboard while mouse interaction inside PC screen is disabled', async () => {
    const user = userEvent.setup();
    render(<App />);

    expect(screen.getByTestId('lab-start-screen')).toBeInTheDocument();
    expect(screen.queryByTestId('exam-briefing-screen')).not.toBeInTheDocument();

    // Open Workstation Locator & Operate PC-01 (outer 3D lab HUD still uses pointer)
    await user.click(screen.getByTestId('toggle-locator-btn'));
    expect(screen.getByTestId('workstation-locator-modal')).toBeInTheDocument();
    await user.click(screen.getByTestId('quick-operate-PC-01'));

    expect(useLabStore.getState().interactionMode).toBe('WORKSTATION');
    expect(useLabStore.getState().focusedWorkstationId).toBe('PC-01');
    expect(useLabStore.getState().isFocusMode).toBe(false);
    expect(screen.getByTestId('focus-mode-btn')).toHaveTextContent('Focus');
    expect(screen.queryByTestId('exit-focus-btn')).not.toBeInTheDocument();

    // Monitor surface shows pure dark glass when OFF; power button turns PC-01 on
    expect(screen.getByTestId('monitor-off-surface')).toBeInTheDocument();
    expect(screen.getByTestId('pc-keyboard-only-content')).toHaveClass('pointer-events-none');
    await user.click(screen.getByTestId('power-on-btn'));
    expect(getWorkstationStore('PC-01').getState().state).toBe('POWERING_ON');

    act(() => {
      useSimulationStore.getState().transitionTo('BIOS_POST');
      useSimulationStore.getState().transitionTo('BIOS_SETUP');
    });

    expect(await screen.findByTestId('bios-setup-screen')).toBeInTheDocument();
    expect(screen.getByText('BIOS SETUP UTILITY')).toBeInTheDocument();
    expect(screen.getByTestId('bios-tab-tools')).toHaveTextContent('Tools');
    expect(screen.getByTestId('bios-tab-exit')).toHaveTextContent('Exit');
    expect(screen.getByTestId('bios-copyright-footer')).toHaveTextContent(
      'v02.58 (C)Copyright 1985-2007, American Megatrends, Inc.'
    );
    expect(screen.getByText('F10 Save and Exit')).toBeInTheDocument();
    expect(screen.getByTestId('bios-item-primary-sata')).toHaveTextContent('[MidasForce SSD 256 GB]');

    // Pure keyboard navigation inside BIOS: Advanced -> SATA Configuration submenu
    await user.keyboard('{ArrowRight}');
    await user.keyboard('{ArrowDown}{ArrowDown}{Enter}');
    expect(screen.getByTestId('bios-item-sata-port-1')).toHaveTextContent('[MidasForce SSD 256 GB]');

    // Exit submenu via ESC -> navigate to Boot tab -> Boot Mode -> change to Legacy BIOS via Enter
    await user.keyboard('{Escape}');
    await user.keyboard('{ArrowRight}{ArrowRight}');
    expect(screen.getByTestId('bios-item-boot-mode')).toHaveTextContent('[UEFI]');
    await user.keyboard(
      '{ArrowDown}{ArrowDown}{ArrowDown}{ArrowDown}{ArrowDown}{ArrowDown}{ArrowDown}{ArrowDown}{ArrowDown}{Enter}'
    );
    expect(screen.getByTestId('bios-item-boot-mode')).toHaveTextContent('[Legacy BIOS]');

    // Toggle Focus / Exit Focus via outer HUD while preserving BIOS draft & keyboard-only focus lock
    await user.click(screen.getByTestId('focus-mode-btn'));
    expect(useLabStore.getState().isFocusMode).toBe(true);
    expect(screen.getByTestId('exit-focus-btn')).toHaveTextContent('Exit Focus');
    expect(screen.getByTestId('bios-item-boot-mode')).toHaveTextContent('[Legacy BIOS]');

    await user.click(screen.getByTestId('exit-focus-btn'));
    expect(useLabStore.getState().isFocusMode).toBe(false);
    expect(screen.getByTestId('focus-mode-btn')).toHaveTextContent('Focus');
    expect(screen.getByTestId('bios-item-boot-mode')).toHaveTextContent('[Legacy BIOS]');

    // Bare ESC inside BIOS opens Discard dialog (does NOT leave workstation); F10 + Enter saves & exits
    await user.keyboard('{F10}{Enter}');
    expect(getWorkstationStore('PC-01').getState().bios.bootMode).toBe('LEGACY');

    // Return to 3D lab and inspect PC-02 -> remains powered off & UEFI
    await user.click(screen.getByTestId('leave-workstation-btn'));
    expect(useLabStore.getState().interactionMode).toBe('ROAMING');

    await user.click(screen.getByTestId('toggle-locator-btn'));
    await user.click(screen.getByTestId('quick-operate-PC-02'));
    expect(screen.getByTestId('monitor-off-surface')).toBeInTheDocument();
    expect(getWorkstationStore('PC-02').getState().state).toBe('OFF');
    expect(getWorkstationStore('PC-02').getState().bios.bootMode).toBe('UEFI');
  });

  it('creates partitions in Windows Setup completely via keyboard without mouse', async () => {
    const user = userEvent.setup();
    useLabStore.getState().focusWorkstation('PC-04');
    useLabStore.getState().finishTransitionToWorkstation();

    const s = getWorkstationStore('PC-04').getState;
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
    expect(screen.getByTestId('disk-row-0-unallocated')).toHaveTextContent('238.4 GB');

    // Alt+N opens New partition size box, type size, Enter applies, Enter confirms system partitions modal
    await user.keyboard('{Alt>}n{/Alt}');
    const sizeInput = screen.getByTestId('partition-size-input');
    expect(sizeInput).toHaveFocus();
    await user.clear(sizeInput);
    await user.type(sizeInput, '100000{Enter}');

    expect(screen.getByTestId('confirm-syspart-ok')).toHaveFocus();
    await user.keyboard('{Enter}');

    expect(s().disks.find((d) => d.id === 0)?.partitions.length).toBe(3);
  });

  it('re-enables mouse/cursor interaction from OOBE & setup profile through Windows 10 Desktop', async () => {
    const user = userEvent.setup();
    useLabStore.getState().focusWorkstation('PC-01');
    useLabStore.getState().finishTransitionToWorkstation();

    const s = getWorkstationStore('PC-01').getState;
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

    render(<App />);
    // Setup profile / OOBE allows mouse clicking
    expect(screen.getByTestId('pc-keyboard-only-content')).not.toHaveClass('pointer-events-none');
    await user.click(screen.getByTestId('oobe-region-next'));
    expect(s().state).toBe('OOBE_KEYBOARD');

    act(() => {
      s().transitionTo('OOBE_NETWORK');
      s().transitionTo('OOBE_ACCOUNT');
      s().updateOobe({ username: 'LabTech', password: '' });
      s().transitionTo('OOBE_PRIVACY');
      s().transitionTo('OOBE_FINALIZATION');
      s().completeOobeSetup();
      s().attemptLogin('');
    });

    expect(screen.getByTestId('windows-desktop-screen')).toBeInTheDocument();
    expect(screen.getByTestId('pc-keyboard-only-content')).not.toHaveClass('pointer-events-none');

    // Mouse clicks work normally on Desktop icons, Start Menu, System Info & Disk Management
    await user.click(screen.getByTestId('desktop-icon-explorer'));
    expect(screen.getByTestId('explorer-drive-C')).toBeInTheDocument();

    await user.click(screen.getByTestId('taskbar-start-btn'));
    await user.click(screen.getByTestId('start-app-msinfo'));
    expect(screen.getByTestId('system-info-app')).toHaveTextContent('DESKTOP-PC01');
    expect(screen.getByTestId('system-info-app')).toHaveTextContent('Microsoft Windows 10 Pro');
    expect(screen.getByTestId('system-info-app')).toHaveTextContent('H61M-DS2');
    expect(screen.getByTestId('system-info-app')).toHaveTextContent('MidasForce SSD 256 GB');

    await user.click(screen.getByTestId('taskbar-start-btn'));
    await user.click(screen.getByTestId('start-app-diskmgmt'));
    expect(screen.getByTestId('disk-management-app')).toHaveTextContent('238.4 GB');
    expect(screen.getByTestId('disk-management-app')).toHaveTextContent('EFI System Partition');

    // Keyboard Escape still works to close active Desktop window cleanly without exiting PC
    await user.keyboard('{Escape}');
    expect(screen.queryByTestId('disk-management-app')).not.toBeInTheDocument();
    expect(useLabStore.getState().interactionMode).toBe('WORKSTATION');
  });
});
