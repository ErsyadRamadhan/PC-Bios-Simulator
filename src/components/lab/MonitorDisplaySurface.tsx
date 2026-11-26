import { useEffect, useRef } from 'react';
import { MonitorOff } from 'lucide-react';
import { soundEngine } from '../../audio/soundEngine';
import type { SimulationState } from '../../engine/types';
import { useLabStore, useSimulationStore, useWorkstationId } from '../../store';
import { Button } from '../ui';
import { usePcKeyboardNav } from './usePcKeyboardNav';
import { BiosPostScreen } from '../bios/BiosPostScreen';
import { BiosSetupScreen } from '../bios/BiosSetupScreen';
import { BootMenuScreen } from '../bios/BootMenuScreen';
import { ErrorRecoveryScreen } from '../bios/ErrorRecoveryScreen';
import { PowerOffScreen } from '../bios/PowerOffScreen';
import { PostInstallBootScreen } from '../boot/PostInstallBootScreen';
import { WindowsFirstBootScreen } from '../boot/WindowsFirstBootScreen';
import { WindowsDesktopScreen } from '../desktop/WindowsDesktopScreen';
import { DiskPartitionScreen } from '../installer/DiskPartitionScreen';
import { InstallingWindowsScreen } from '../installer/InstallingWindowsScreen';
import { UsbBootScreen } from '../installer/UsbBootScreen';
import { WindowsSetupScreens } from '../installer/WindowsSetupScreens';
import { OobeScreens } from '../oobe/OobeScreens';
import { WindowsLoginScreen } from '../oobe/WindowsLoginScreen';

export const MOUSE_ENABLED_PC_STAGES = new Set<SimulationState>([
  'INSTALL_RESTART',
  'OOBE_REGION',
  'OOBE_KEYBOARD',
  'OOBE_NETWORK',
  'OOBE_ACCOUNT',
  'OOBE_PRIVACY',
  'OOBE_FINALIZATION',
  'WINDOWS_LOGIN',
  'WINDOWS_DESKTOP',
]);

export interface MonitorDisplaySurfaceProps {
  onOpenHardware: () => void;
}

export function MonitorDisplaySurface({ onOpenHardware }: MonitorDisplaySurfaceProps) {
  const pcId = useWorkstationId();
  const simState = useSimulationStore((s) => s.state);
  const monitorPoweredOn = useSimulationStore((s) => s.monitorPoweredOn);
  const hardware = useSimulationStore((s) => s.hardware);
  const hardwareModalOpen = useLabStore((s) => s.hardwareModalOpen);
  const interactionMode = useLabStore((s) => s.interactionMode);

  const screenRootRef = useRef<HTMLDivElement | null>(null);
  const prevStateRef = useRef(simState);

  // Classic POST single short beep when booting into BIOS_POST
  useEffect(() => {
    if (simState === 'BIOS_POST' && prevStateRef.current !== 'BIOS_POST') {
      soundEngine.playPostBeep();
    }
    prevStateRef.current = simState;
  }, [simState]);

  // Enforce physical keyboard connection + play subtle mechanical key audio
  useEffect(() => {
    if (interactionMode !== 'WORKSTATION') return;

    const onKeyDownCapture = (e: KeyboardEvent) => {
      if (hardwareModalOpen || simState === 'OFF') return;
      if (e.key === 'Escape' && e.shiftKey) return;

      if (!hardware.connections.keyboardConnected) {
        e.stopPropagation();
        if (e.key !== 'Escape') {
          e.preventDefault();
        }
        return;
      }

      if (!['Shift', 'Control', 'Alt', 'Meta', 'CapsLock'].includes(e.key)) {
        soundEngine.playKeyPress();
      }
    };

    window.addEventListener('keydown', onKeyDownCapture, true);
    return () => window.removeEventListener('keydown', onKeyDownCapture, true);
  }, [hardware.connections.keyboardConnected, hardwareModalOpen, interactionMode, simState]);

  const isMouseStage = MOUSE_ENABLED_PC_STAGES.has(simState);
  const isKeyboardOnlyStage = !isMouseStage;
  const mouseDisconnectedInOs = isMouseStage && !hardware.connections.mouseConnected;

  usePcKeyboardNav({
    rootRef: screenRootRef,
    enabled:
      interactionMode === 'WORKSTATION' &&
      !hardwareModalOpen &&
      simState !== 'OFF' &&
      monitorPoweredOn &&
      isKeyboardOnlyStage,
    simState,
    keyboardConnected: hardware.connections.keyboardConnected,
  });

  const renderScreen = () => {
    if (!hardware.connections.monitorConnected && simState !== 'OFF') {
      return (
        <div
          className="w-full h-full bg-[#0e0e0d] app-ui flex flex-col items-center justify-center p-6 text-center space-y-4"
          data-testid="monitor-disconnected-screen"
        >
          <div className="size-12 rounded-[4px] bg-[#1f1514] border border-[#5c2b27] flex items-center justify-center">
            <MonitorOff className="w-6 h-6 text-[#f28b82]" aria-hidden="true" />
          </div>
          <div className="space-y-1.5">
            <div className="text-[15px] font-semibold text-[#f2f1ec]">
              No Video Signal: {pcId} Monitor Cable Disconnected
            </div>
            <p className="text-[12.5px] text-[#b5b3a8] max-w-md leading-relaxed">
              The PC is powered on ({simState}), but the display cable to the monitor is unplugged.
            </p>
          </div>
          <Button variant="primary" size="md" onClick={onOpenHardware} data-kbd-autofocus="true">
            Open Hardware Configuration
          </Button>
        </div>
      );
    }

    switch (simState) {
      case 'OFF':
      case 'POWERING_ON':
        return <PowerOffScreen diegetic />;
      case 'BIOS_POST':
      case 'DEVICE_DETECTION':
        return <BiosPostScreen />;
      case 'BIOS_SETUP':
        return <BiosSetupScreen />;
      case 'BOOT_MENU':
        return <BootMenuScreen />;
      case 'USB_BOOT':
        return <UsbBootScreen />;
      case 'WINDOWS_SETUP':
      case 'ACTIVATION':
      case 'EDITION_SELECTION':
      case 'LICENSE':
      case 'INSTALLATION_TYPE':
        return <WindowsSetupScreens />;
      case 'DISK_SELECTION':
      case 'PARTITION_MANAGEMENT':
        return <DiskPartitionScreen />;
      case 'INSTALLATION':
      case 'INSTALL_RESTART':
        return <InstallingWindowsScreen />;
      case 'POST_INSTALL_BOOT':
        return <PostInstallBootScreen />;
      case 'WINDOWS_FIRST_BOOT':
      case 'WINDOWS_STARTUP':
      case 'SHUTDOWN':
        return <WindowsFirstBootScreen />;
      case 'OOBE_REGION':
      case 'OOBE_KEYBOARD':
      case 'OOBE_NETWORK':
      case 'OOBE_ACCOUNT':
      case 'OOBE_PRIVACY':
      case 'OOBE_FINALIZATION':
        return <OobeScreens />;
      case 'WINDOWS_LOGIN':
        return <WindowsLoginScreen />;
      case 'WINDOWS_DESKTOP':
        return <WindowsDesktopScreen />;
      case 'ERROR_RECOVERY':
        return <ErrorRecoveryScreen onOpenHardware={onOpenHardware} />;
    }
  };

  return (
    <div
      ref={screenRootRef}
      className={`w-full h-full bg-[#030406] relative overflow-clip select-none ${
        isKeyboardOnlyStage ? 'pc-keyboard-only-screen cursor-default' : ''
      }`}
      data-testid="diegetic-monitor-screen"
      onPointerDown={() => {
        if (isMouseStage && simState !== 'OFF' && hardware.connections.mouseConnected) {
          soundEngine.playMouseClick();
        }
      }}
      onPointerDownCapture={(e) => {
        if (isKeyboardOnlyStage) {
          e.preventDefault();
          e.stopPropagation();
        }
      }}
      onMouseDownCapture={(e) => {
        if (isKeyboardOnlyStage) {
          e.preventDefault();
          e.stopPropagation();
        }
      }}
      onDoubleClickCapture={(e) => {
        if (isKeyboardOnlyStage) {
          e.preventDefault();
          e.stopPropagation();
        }
      }}
      onContextMenuCapture={(e) => {
        if (isKeyboardOnlyStage) {
          e.preventDefault();
          e.stopPropagation();
        }
      }}
      onClickCapture={(e) => {
        // In keyboard-only stages, allow synthetic keyboard Enter/Space clicks (detail === 0) and block pointer clicks
        if (isKeyboardOnlyStage && (e.target === e.currentTarget || e.detail !== 0)) {
          e.preventDefault();
          e.stopPropagation();
        }
      }}
    >
      <div
        className={`w-full h-full ${
          isKeyboardOnlyStage || mouseDisconnectedInOs
            ? `pointer-events-none pc-keyboard-only-content ${
                mouseDisconnectedInOs ? 'opacity-85' : ''
              }`
            : ''
        }`}
        data-testid="pc-keyboard-only-content"
      >
        {renderScreen()}
      </div>

      {!monitorPoweredOn && (
        <div
          className="absolute inset-0 z-50 bg-[#020305] cursor-default select-none"
          data-testid="monitor-power-off-surface"
        />
      )}

      {monitorPoweredOn && mouseDisconnectedInOs && (
        <div className="absolute top-3 left-1/2 -translate-x-1/2 z-40 rounded-[4px] bg-[#1f1514] border border-[#5c2b27] text-[#f2f1ec] px-3.5 py-2 text-[12px] app-ui flex items-center gap-3 shadow-[var(--shadow-md)] modal-panel-enter">
          <span>
            <strong className="font-semibold text-[#f28b82]">USB Mouse Disconnected:</strong>{' '}
            Reconnect Mouse in Hardware Configuration.
          </span>
          <Button variant="destructiveSolid" size="xs" onClick={onOpenHardware}>
            Hardware
          </Button>
        </div>
      )}
    </div>
  );
}
