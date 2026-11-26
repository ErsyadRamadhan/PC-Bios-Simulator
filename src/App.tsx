import { useEffect, useState } from 'react';
import { HardDrive, MonitorOff, Power, RotateCw, Settings2, Usb } from 'lucide-react';
import { BiosPostScreen } from './components/bios/BiosPostScreen';
import { BiosSetupScreen } from './components/bios/BiosSetupScreen';
import { BootMenuScreen } from './components/bios/BootMenuScreen';
import { ErrorRecoveryScreen } from './components/bios/ErrorRecoveryScreen';
import { PowerOffScreen } from './components/bios/PowerOffScreen';
import { PostInstallBootScreen } from './components/boot/PostInstallBootScreen';
import { WindowsFirstBootScreen } from './components/boot/WindowsFirstBootScreen';
import { WindowsDesktopScreen } from './components/desktop/WindowsDesktopScreen';
import { DiskPartitionScreen } from './components/installer/DiskPartitionScreen';
import { InstallingWindowsScreen } from './components/installer/InstallingWindowsScreen';
import { UsbBootScreen } from './components/installer/UsbBootScreen';
import { WindowsSetupScreens } from './components/installer/WindowsSetupScreens';
import { OobeScreens } from './components/oobe/OobeScreens';
import { WindowsLoginScreen } from './components/oobe/WindowsLoginScreen';
import { HardwareBenchPanel } from './components/shell/HardwareBenchPanel';
import { useSimulationStore } from './store';

export function App() {
  const simState = useSimulationStore((s) => s.state);
  const hardware = useSimulationStore((s) => s.hardware);
  const bios = useSimulationStore((s) => s.bios);
  const disks = useSimulationStore((s) => s.disks);
  const hddActivityTick = useSimulationStore((s) => s.hddActivityTick);

  const powerOn = useSimulationStore((s) => s.powerOn);
  const forcePowerOff = useSimulationStore((s) => s.forcePowerOff);
  const rebootToBiosPost = useSimulationStore((s) => s.rebootToBiosPost);
  const toggleDiskAttached = useSimulationStore((s) => s.toggleDiskAttached);

  const [hardwareOpen, setHardwareOpen] = useState(false);
  const [hddLedOn, setHddLedOn] = useState(false);

  useEffect(() => {
    if (hddActivityTick === 0) return;
    setHddLedOn(true);
    const id = window.setTimeout(() => setHddLedOn(false), 260);
    return () => window.clearTimeout(id);
  }, [hddActivityTick]);

  const usbDisk = disks.find((d) => d.isRemovable);
  const usbAttached = Boolean(usbDisk?.attached);
  const isPoweredOn = simState !== 'OFF';
  const showBiosShortcuts =
    simState === 'BIOS_POST' ||
    simState === 'DEVICE_DETECTION' ||
    simState === 'POST_INSTALL_BOOT' ||
    simState === 'BIOS_SETUP';

  const sendBiosKey = (key: string) => {
    window.dispatchEvent(new CustomEvent('sim-bios-key', { detail: key }));
  };

  const isMouseControlledStage = [
    'WINDOWS_SETUP',
    'ACTIVATION',
    'EDITION_SELECTION',
    'LICENSE',
    'INSTALLATION_TYPE',
    'DISK_SELECTION',
    'PARTITION_MANAGEMENT',
    'OOBE_REGION',
    'OOBE_KEYBOARD',
    'OOBE_NETWORK',
    'OOBE_ACCOUNT',
    'OOBE_PRIVACY',
    'WINDOWS_LOGIN',
    'WINDOWS_DESKTOP',
  ].includes(simState);

  const renderMonitorScreen = () => {
    if (!hardware.connections.monitorConnected && simState !== 'OFF') {
      return (
        <div
          className="w-full h-full bg-[#050608] post-screen flex flex-col items-center justify-center p-6 text-center space-y-4"
          data-testid="monitor-disconnected-screen"
        >
          <MonitorOff className="w-10 h-10 text-[#ef4444]" />
          <div className="space-y-1">
            <div className="text-sm font-bold text-white uppercase tracking-widest">
              No Video Signal — Monitor Cable Disconnected
            </div>
            <p className="text-xs text-[#9ca3af] max-w-md">
              The PC is powered on ({simState}), but the display cable to the monitor is unplugged.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setHardwareOpen(true)}
            className="px-4 py-1.5 bg-[#1e3a5f] hover:bg-[#274c7d] text-white border border-[#60a5fa] text-xs cursor-pointer"
          >
            Open Hardware Configuration
          </button>
        </div>
      );
    }

    switch (simState) {
      case 'OFF':
      case 'POWERING_ON':
        return <PowerOffScreen />;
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
        return <ErrorRecoveryScreen onOpenHardware={() => setHardwareOpen(true)} />;
    }
  };

  const mouseDisconnectedInOs =
    isMouseControlledStage && !hardware.connections.mouseConnected;

  return (
    <div className="h-screen w-screen bg-[#0c0d10] flex flex-col overflow-hidden">
      {/* Main Virtual PC Display Viewport (Pure BIOS / OS Canvas) */}
      <main className="flex-1 min-h-0 p-1.5 sm:p-2.5 flex items-center justify-center relative">
        <div className="w-full h-full max-w-[1440px] bg-black border-[3px] border-[#23262e] shadow-[0_0_0_1px_#050506] overflow-hidden relative">
          <div
            className={`w-full h-full ${mouseDisconnectedInOs ? 'pointer-events-none opacity-85' : ''}`}
          >
            {renderMonitorScreen()}
          </div>

          {mouseDisconnectedInOs && (
            <div className="absolute top-3 left-1/2 -translate-x-1/2 z-40 bg-[#3b1212] border border-[#ef4444] text-[#fecaca] px-4 py-2 text-xs win-ui flex items-center gap-3 shadow-xl">
              <span>
                <strong>USB Mouse Disconnected:</strong> Reconnect Mouse in Hardware Configuration.
              </span>
              <button
                type="button"
                onClick={() => setHardwareOpen(true)}
                className="px-2.5 py-1 bg-[#7f1d1d] hover:bg-[#991b1b] text-white border border-[#fca5a5] font-semibold cursor-pointer shrink-0"
              >
                Hardware
              </button>
            </div>
          )}
        </div>
      </main>

      {/* Physical Monitor Bezel / Chassis Control Strip (Outside OS Canvas) */}
      <div className="h-10 bg-[#14161b] border-t border-[#262a33] px-3 flex items-center justify-between gap-2 text-[11px] text-[#9ca3af] win-ui shrink-0">
        {/* Left: Status LEDs, USB Quick-Toggle & Current Stage */}
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="flex items-center gap-1.5 shrink-0">
            <span
              className={`w-2 h-2 rounded-full ${
                isPoweredOn
                  ? 'bg-[#22c55e] shadow-[0_0_6px_#22c55e]'
                  : 'bg-[#f59e0b]/60'
              }`}
              title={isPoweredOn ? 'Power LED: ON' : 'Power LED: Standby'}
            />
            <span className="hidden lg:inline text-[#d1d5db] font-medium">PWR</span>
          </div>

          <div className="flex items-center gap-1 shrink-0" title="Disk Activity LED">
            <HardDrive
              className={`w-3.5 h-3.5 ${hddLedOn ? 'text-[#f97316]' : 'text-[#4b5563]'}`}
            />
          </div>

          {usbDisk && (
            <button
              type="button"
              onClick={() => toggleDiskAttached(usbDisk.key)}
              title={
                usbAttached
                  ? 'Click to unplug Kingston DataTraveler USB'
                  : 'Click to plug in Kingston DataTraveler USB'
              }
              data-testid="bezel-usb-toggle"
              className={`px-2 py-0.5 border flex items-center gap-1 cursor-pointer shrink-0 ${
                usbAttached
                  ? 'bg-[#292312] border-[#eab308]/60 text-[#fde047]'
                  : 'bg-[#1a1d24] border-[#374151] text-[#9ca3af]'
              }`}
            >
              <Usb className="w-3 h-3" />
              <span className="hidden sm:inline">
                {usbAttached ? 'USB Connected' : 'USB Removed'}
              </span>
            </button>
          )}

          <span className="hidden md:inline text-[#4b5563]">|</span>
          <span
            className="font-mono text-[10.5px] text-[#cbd5e1] truncate"
            data-testid="sim-state-badge"
          >
            {simState} • {bios.bootMode}
          </span>
        </div>

        {/* Center: Virtual BIOS Hotkeys */}
        {showBiosShortcuts && (
          <div className="flex items-center gap-1.5">
            {simState !== 'BIOS_SETUP' ? (
              <>
                <button
                  type="button"
                  onClick={() => sendBiosKey('Delete')}
                  data-testid="bezel-key-del"
                  className="px-2 py-0.5 bg-[#262a33] hover:bg-[#374151] text-white border border-[#4b5563] font-mono text-[10.5px] cursor-pointer"
                >
                  DEL: Setup
                </button>
                <button
                  type="button"
                  onClick={() => sendBiosKey('F8')}
                  data-testid="bezel-key-f8"
                  className="px-2 py-0.5 bg-[#262a33] hover:bg-[#374151] text-white border border-[#4b5563] font-mono text-[10.5px] cursor-pointer"
                >
                  F8: Boot Menu
                </button>
                <button
                  type="button"
                  onClick={() => sendBiosKey('Escape')}
                  className="hidden sm:inline-block px-2 py-0.5 bg-[#262a33] hover:bg-[#374151] text-[#d1d5db] border border-[#4b5563] font-mono text-[10.5px] cursor-pointer"
                >
                  ESC
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => sendBiosKey('F1')}
                  className="hidden sm:inline-block px-2 py-0.5 bg-[#1e3a5f] hover:bg-[#274c7d] text-[#fef08a] border border-[#60a5fa] font-mono text-[10.5px] cursor-pointer"
                >
                  F1: Help
                </button>
                <button
                  type="button"
                  onClick={() => sendBiosKey('F10')}
                  className="px-2 py-0.5 bg-[#7f1d1d] hover:bg-[#991b1b] text-[#fef08a] border border-[#ef4444] font-mono text-[10.5px] cursor-pointer"
                >
                  F10: Save &amp; Exit
                </button>
              </>
            )}
          </div>
        )}

        {/* Right: Hardware Configuration, Reset & Power */}
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => setHardwareOpen(true)}
            data-testid="open-hardware-bench-btn"
            className="px-2.5 py-1 bg-[#1f242d] hover:bg-[#2d3340] text-[#e5e7eb] border border-[#374151] flex items-center gap-1.5 cursor-pointer"
          >
            <Settings2 className="w-3.5 h-3.5 text-[#60a5fa]" />
            <span className="hidden sm:inline">Hardware</span>
          </button>

          {isPoweredOn && (
            <button
              type="button"
              onClick={rebootToBiosPost}
              title="Reset PC"
              className="px-2 py-1 bg-[#1f242d] hover:bg-[#2d3340] text-[#e5e7eb] border border-[#374151] flex items-center gap-1 cursor-pointer"
            >
              <RotateCw className="w-3.5 h-3.5" />
            </button>
          )}

          <button
            type="button"
            onClick={isPoweredOn ? forcePowerOff : powerOn}
            title={isPoweredOn ? 'Power Off' : 'Power On'}
            data-testid="bezel-power-btn"
            className={`px-2.5 py-1 border flex items-center gap-1 cursor-pointer ${
              isPoweredOn
                ? 'bg-[#3f1d1d] hover:bg-[#5c2323] border-[#ef4444] text-[#fecaca]'
                : 'bg-[#14532d] hover:bg-[#166534] border-[#22c55e] text-[#dcfce7]'
            }`}
          >
            <Power className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">{isPoweredOn ? 'Off' : 'Power'}</span>
          </button>
        </div>
      </div>

      {/* Hardware Configuration Drawer */}
      <HardwareBenchPanel open={hardwareOpen} onClose={() => setHardwareOpen(false)} />
    </div>
  );
}

export default App;
