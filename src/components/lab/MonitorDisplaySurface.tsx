import { useEffect, useRef, useState } from 'react';
import { MonitorOff } from 'lucide-react';
import { soundEngine } from '../../audio/soundEngine';
import type { SimulationState } from '../../engine/types';
import { useLabStore, useSimulationStore, useWorkstationId } from '../../store';
import {
  getBiosScreenSnapshot,
  subscribeBiosScreenSnapshot,
  type BiosViewTab,
} from '../../store/biosScreenSync';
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

const SPECTATE_BIOS_TABS: readonly BiosViewTab[] = ['Main', 'Advanced', 'Power', 'Boot', 'Tools', 'Exit'];

export function MonitorDisplaySurface({ onOpenHardware }: MonitorDisplaySurfaceProps) {
  const pcId = useWorkstationId();
  const simState = useSimulationStore((s) => s.state);
  const monitorPoweredOn = useSimulationStore((s) => s.monitorPoweredOn);
  const hardware = useSimulationStore((s) => s.hardware);
  const hardwareModalOpen = useLabStore((s) => s.hardwareModalOpen);
  const chatOpen = useLabStore((s) => s.chatOpen);
  const interactionMode = useLabStore((s) => s.interactionMode);
  const isSpectating = useLabStore((s) => s.isSpectating);

  const screenRootRef = useRef<HTMLDivElement | null>(null);
  const prevStateRef = useRef(simState);
  const [, setBiosMirrorTick] = useState(0);

  useEffect(() => {
    if (!isSpectating || simState !== 'BIOS_SETUP') return;
    return subscribeBiosScreenSnapshot(() => {
      setBiosMirrorTick((t) => t + 1);
    });
  }, [isSpectating, simState]);

  // Classic POST single short beep when booting into BIOS_POST
  useEffect(() => {
    if (!isSpectating && simState === 'BIOS_POST' && prevStateRef.current !== 'BIOS_POST') {
      soundEngine.playPostBeep();
    }
    prevStateRef.current = simState;
  }, [isSpectating, simState]);

  // Enforce physical keyboard connection + play subtle mechanical key audio (or block all input in Spectate)
  useEffect(() => {
    if (interactionMode !== 'WORKSTATION') return;

    const onKeyDownCapture = (e: KeyboardEvent) => {
      if (chatOpen) return;

      if (isSpectating) {
        if (e.key !== 'Escape') {
          e.stopPropagation();
          e.preventDefault();
        }
        return;
      }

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
  }, [chatOpen, hardware.connections.keyboardConnected, hardwareModalOpen, interactionMode, isSpectating, simState]);

  const isMouseStage = MOUSE_ENABLED_PC_STAGES.has(simState);
  const isKeyboardOnlyStage = isSpectating || !isMouseStage;
  const mouseDisconnectedInOs = !isSpectating && isMouseStage && !hardware.connections.mouseConnected;

  usePcKeyboardNav({
    rootRef: screenRootRef,
    enabled:
      interactionMode === 'WORKSTATION' &&
      !isSpectating &&
      !hardwareModalOpen &&
      !chatOpen &&
      simState !== 'OFF' &&
      monitorPoweredOn &&
      !isMouseStage,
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
          {!isSpectating && (
            <Button variant="primary" size="md" onClick={onOpenHardware} data-kbd-autofocus="true">
              Open Hardware Configuration
            </Button>
          )}
        </div>
      );
    }

    const biosMirror = isSpectating && simState === 'BIOS_SETUP' ? getBiosScreenSnapshot(pcId) : undefined;
    if (biosMirror) {
      return (
        <div
          className="w-full h-full bg-[#b4b4b4] text-[#0b1f72] font-mono flex flex-col justify-between p-2 text-[17px] leading-snug"
          data-testid="spectate-bios-mirror"
        >
          <div className="bg-[#001a94] text-white text-center py-1 font-bold tracking-wider">
            BIOS SETUP UTILITY (LIVE MIRROR)
          </div>
          <div className="flex items-center gap-3 bg-[#001a94] text-[#d6d9e5] px-4 py-1 text-[16px]">
            {SPECTATE_BIOS_TABS.map((tab) => (
              <span
                key={tab}
                className={`px-3 py-0.5 ${
                  biosMirror.activeTab === tab ? 'bg-[#b4b4b4] text-[#001a94] font-bold' : ''
                }`}
              >
                {tab}
              </span>
            ))}
          </div>
          <div className="flex-1 grid grid-cols-12 gap-2 border-2 border-[#0b1f72] p-3 mt-1 bg-[#c5c7cd]">
            <div className="col-span-8 pr-4 border-r border-[#6f7480] space-y-1 overflow-hidden">
              <div className="font-bold text-black pb-1 border-b border-[#858a96]">
                {biosMirror.sectionTitle}
              </div>
              {biosMirror.infoLines && biosMirror.infoLines.length > 0 && (
                <div className="pb-1.5 text-[15px] font-bold text-black space-y-0.5">
                  {biosMirror.infoLines.map((line, i) => (
                    <div key={`${line}-${i}`} className="whitespace-pre">
                      {line}
                    </div>
                  ))}
                </div>
              )}
              {biosMirror.rows.map((row, idx) => {
                const selected = idx === biosMirror.selectedIndex;
                return (
                  <div
                    key={`${row.label}-${idx}`}
                    className={`flex items-center justify-between py-0.5 ${
                      row.indent ? 'pl-6 pr-2' : 'px-2'
                    } ${row.spacerBefore ? 'mt-2.5' : ''} ${
                      selected ? 'bg-[#001a94] text-white font-bold' : 'text-[#0b1f72]'
                    }`}
                  >
                    <span className="truncate">{row.label}</span>
                    {row.value !== undefined && (
                      <span className="shrink-0 whitespace-pre">{row.value}</span>
                    )}
                  </div>
                );
              })}
            </div>
            <div className="col-span-4 pl-2 flex flex-col justify-between text-[15px] text-black">
              <div className="space-y-1.5">
                {biosMirror.options && biosMirror.options.length > 0 ? (
                  <div className="space-y-1">
                    <div className="bg-[#001a94] text-white text-center font-bold py-0.5 text-[14px]">
                      Options
                    </div>
                    <div className="space-y-0.5 text-[14px] font-bold">
                      {biosMirror.options.map((opt) => (
                        <div
                          key={opt}
                          className={
                            opt === biosMirror.activeOption
                              ? 'text-black underline'
                              : 'text-[#0b1f72]'
                          }
                        >
                          {opt}
                        </div>
                      ))}
                    </div>
                  </div>
                ) : (
                  <>
                    <div className="font-bold text-[#001a94]">{biosMirror.helpTitle}</div>
                    <div className="whitespace-pre-wrap text-[14px] text-[#1e2330]">
                      {biosMirror.helpText}
                    </div>
                  </>
                )}
              </div>
              {biosMirror.statusMsg && (
                <div className="border border-[#001a94] bg-[#dfe3ec] px-2 py-1 text-[13px] text-[#001a94]">
                  {biosMirror.statusMsg}
                </div>
              )}
            </div>
          </div>
          <div className="bg-[#001a94] text-white px-3 py-1 text-[14px] flex justify-between">
            <span>{biosMirror.shortcutActionLine}</span>
            <span>READ-ONLY SPECTATE</span>
          </div>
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
        if (!isSpectating && isMouseStage && simState !== 'OFF' && hardware.connections.mouseConnected) {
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
