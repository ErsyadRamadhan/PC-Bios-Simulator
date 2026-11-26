import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  HardDrive,
  Maximize2,
  Minimize2,
  Power,
  RotateCw,
  Settings2,
  Usb,
} from 'lucide-react';
import { soundEngine } from '../../audio/soundEngine';
import {
  getWorkstationStateLabel,
  useLabStore,
  useSimulationStore,
  useWorkstationId,
} from '../../store';
import { Button, Kbd, type ButtonSize } from '../ui';
import { MOUSE_ENABLED_PC_STAGES } from './MonitorDisplaySurface';

export function WorkstationOperatorBar() {
  const pcId = useWorkstationId();
  const simState = useSimulationStore((s) => s.state);
  const bios = useSimulationStore((s) => s.bios);
  const disks = useSimulationStore((s) => s.disks);
  const installer = useSimulationStore((s) => s.installer);
  const hddActivityTick = useSimulationStore((s) => s.hddActivityTick);

  const powerOn = useSimulationStore((s) => s.powerOn);
  const forcePowerOff = useSimulationStore((s) => s.forcePowerOff);
  const rebootToBiosPost = useSimulationStore((s) => s.rebootToBiosPost);
  const toggleDiskAttached = useSimulationStore((s) => s.toggleDiskAttached);

  const isFocusMode = useLabStore((s) => s.isFocusMode);
  const heldUsbPcId = useLabStore((s) => s.heldUsbPcId);
  const hoveredTarget = useLabStore((s) => s.hoveredTarget);
  const enterFocusMode = useLabStore((s) => s.enterFocusMode);
  const exitFocusMode = useLabStore((s) => s.exitFocusMode);
  const clearHeldUsb = useLabStore((s) => s.clearHeldUsb);
  const leaveWorkstation = useLabStore((s) => s.leaveWorkstation);
  const setHardwareModalOpen = useLabStore((s) => s.setHardwareModalOpen);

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

  const isPcEscCaptured = simState !== 'OFF' && simState !== 'POWERING_ON';
  const isMouseStage = MOUSE_ENABLED_PC_STAGES.has(simState);

  const inputModeLabel = isMouseStage ? 'Mouse & Keyboard' : 'Keyboard Only';
  const inputShortcutHint =
    simState === 'OFF' || simState === 'POWERING_ON'
      ? 'Power On PC first'
      : simState === 'BIOS_SETUP' ||
          simState === 'BIOS_POST' ||
          simState === 'DEVICE_DETECTION' ||
          simState === 'BOOT_MENU'
        ? '←→↑↓ · Enter / +/- · F10 Save'
        : simState === 'WINDOWS_DESKTOP'
          ? 'Click / Drag · Alt+S Start · Alt+F4 Close'
          : isMouseStage
            ? 'Click or Tab / Enter'
            : 'Tab / ↑↓ · Enter / Space · ESC Back/Cancel';

  const sendBiosKey = (key: string) => {
    soundEngine.playKeyPress();
    window.dispatchEvent(new CustomEvent('sim-bios-key', { detail: key }));
  };

  const stateLabel = getWorkstationStateLabel(simState, installer);

  const renderPeripheralControls = (btnSize: ButtonSize) => (
    <>
      <div className="flex items-center gap-2 pr-2 border-r border-white/[0.1]">
        <div className="flex items-center gap-1.5" title={isPoweredOn ? 'Power LED: ON' : 'Power LED: Standby'}>
          <span
            className={`size-2 rounded-full transition-colors duration-150 ${
              isPoweredOn ? 'bg-[#22c55e]' : 'bg-[#f59e0b]/70'
            }`}
          />
          <span className="text-[11px] font-medium text-[#b4bccb]">PWR</span>
        </div>
        <span title="SSD Activity LED" className="inline-flex">
          <HardDrive
            className={`w-3.5 h-3.5 transition-colors duration-150 ${
              hddLedOn ? 'text-[#fb923c]' : 'text-[#5b6475]'
            }`}
          />
        </span>
      </div>

      <Button
        variant={isPoweredOn ? 'destructive' : 'success'}
        size={btnSize}
        onClick={() => {
          if (isPoweredOn) {
            soundEngine.playPowerClick(false);
            forcePowerOff();
          } else {
            soundEngine.playPowerClick(true);
            powerOn();
          }
        }}
        data-testid={isPoweredOn ? 'bezel-power-btn' : 'power-on-btn'}
      >
        <Power className="w-3.5 h-3.5" />
        <span>{isPoweredOn ? 'Power Off' : 'Power On PC'}</span>
      </Button>

      {isPoweredOn && (
        <Button
          variant="secondary"
          size={btnSize}
          onClick={() => {
            soundEngine.playRestartRelay();
            rebootToBiosPost();
          }}
          title="Reset PC"
        >
          <RotateCw className="w-3.5 h-3.5 text-[#9aa3b2]" />
          <span className="hidden sm:inline">Reset</span>
        </Button>
      )}

      {usbDisk && (
        <Button
          variant={
            usbAttached ? 'warning' : heldUsbPcId !== null ? 'primary' : 'secondary'
          }
          size={btnSize}
          onClick={() => {
            soundEngine.playUsbAction(!usbAttached);
            toggleDiskAttached(usbDisk.key);
            if (!usbAttached && heldUsbPcId !== null) {
              clearHeldUsb();
            }
          }}
          data-testid="bezel-usb-toggle"
        >
          <Usb className="w-3.5 h-3.5" />
          <span>
            {usbAttached
              ? 'SanDisk USB Connected'
              : heldUsbPcId !== null
                ? 'Plug In SanDisk USB'
                : 'Insert SanDisk USB'}
          </span>
        </Button>
      )}

      {showBiosShortcuts && (
        <div className="flex items-center gap-1.5 pl-2 border-l border-white/[0.1]">
          {simState !== 'BIOS_SETUP' ? (
            <>
              <Button
                variant="secondary"
                size={btnSize}
                onClick={() => sendBiosKey('Delete')}
                data-testid="bezel-key-del"
                className="app-mono"
              >
                DEL: Setup
              </Button>
              <Button
                variant="secondary"
                size={btnSize}
                onClick={() => sendBiosKey('F8')}
                data-testid="bezel-key-f8"
                className="app-mono"
              >
                F8: Boot Menu
              </Button>
            </>
          ) : (
            <>
              <Button
                variant="ghost"
                size={btnSize}
                onClick={() => sendBiosKey('F1')}
                className="app-mono border border-white/[0.1] text-[#d3d9e3]"
              >
                F1: Help
              </Button>
              <Button
                variant="destructive"
                size={btnSize}
                onClick={() => sendBiosKey('F10')}
                className="app-mono"
              >
                F10: Save &amp; Exit
              </Button>
            </>
          )}
        </div>
      )}

      <Button
        variant="secondary"
        size={btnSize}
        onClick={() => setHardwareModalOpen(true)}
        data-testid="open-hardware-bench-btn"
      >
        <Settings2 className="w-3.5 h-3.5 text-[#60a5fa]" />
        <span>Hardware &amp; Cables</span>
      </Button>
    </>
  );

  // FOCUS MODE: Dedicated 36px bottom control strip beneath the fullscreen GUI
  if (isFocusMode) {
    return (
      <div
        onMouseDown={(e) => e.preventDefault()}
        className="fixed bottom-0 left-0 right-0 h-9 z-30 bg-[#0d1016] border-t border-white/[0.09] px-3 flex items-center justify-between gap-2 text-[11px] text-[#cbd5e1] app-ui focus-bar-enter"
        data-testid="focus-mode-bar"
      >
        <div className="flex items-center gap-2 min-w-0">
          <Button
            variant="primary"
            size="xs"
            onClick={exitFocusMode}
            data-testid="exit-focus-btn"
          >
            <Minimize2 className="w-3 h-3" />
            <span>Exit Focus</span>
          </Button>

          <Button
            variant="secondary"
            size="xs"
            onClick={leaveWorkstation}
            data-testid="leave-workstation-btn"
          >
            <ArrowLeft className="w-3 h-3 text-[#9aa3b2]" />
            <span>Back to Lab</span>
          </Button>

          <div className="hidden md:flex items-center gap-2 pl-2 border-l border-white/[0.09] min-w-0">
            <span className="app-mono text-[11px] font-semibold text-[#60a5fa] shrink-0">
              {pcId}
            </span>
            <span className="text-white/20">·</span>
            <span className="app-mono text-[11px] text-[#a1a9b8] truncate" data-testid="sim-state-badge">
              {stateLabel} · {bios.bootMode}
            </span>
            <span
              className={`hidden xl:inline-flex items-center gap-1.5 pl-2 border-l border-white/[0.09] text-[10.5px] shrink-0 ${
                isMouseStage ? 'text-[#38bdf8]' : 'text-[#eab308]'
              }`}
            >
              <span>{inputModeLabel}:</span>
              <span className="app-mono text-[#cbd5e1]">{inputShortcutHint}</span>
            </span>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0 overflow-x-auto">
          {renderPeripheralControls('xs')}
        </div>
      </div>
    );
  }

  // NORMAL MONITOR VIEW: Corners & slim bottom edge so physical Acer monitor, ACER logo, stand, desk & room remain unobstructed
  return (
    <div
      className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between px-3.5 py-2.5 app-ui normal-hud-enter"
      data-testid="normal-monitor-view-hud"
    >
      {/* Top Corners: Back to Lab (left) & Focus button (right) */}
      <div className="flex items-center justify-between gap-3">
        <div
          onMouseDown={(e) => e.preventDefault()}
          className="pointer-events-auto inline-flex items-center gap-2.5 rounded-[9px] bg-[var(--surface-glass)] backdrop-blur-md border border-white/[0.1] px-2 py-1.5 text-[12px] text-[#e6eaf0] shadow-[var(--shadow-md)] min-w-0"
        >
          <Button
            variant="secondary"
            size="sm"
            onClick={leaveWorkstation}
            data-testid="leave-workstation-btn"
          >
            <ArrowLeft className="w-3.5 h-3.5 text-[#9aa3b2]" />
            <span>Back to Lab</span>
            <Kbd>{isPcEscCaptured ? 'Shift+ESC' : 'ESC'}</Kbd>
          </Button>

          <div className="flex items-center gap-2 pr-1.5 min-w-0">
            <span className="app-mono text-[11.5px] font-semibold text-[#60a5fa] shrink-0">
              {pcId}
            </span>
            <span className="text-white/20">·</span>
            <span
              className="app-mono text-[11px] text-[#a1a9b8] truncate"
              data-testid="sim-state-badge"
            >
              {stateLabel} · {bios.bootMode}
            </span>
            <span
              className={`hidden lg:inline-flex items-center gap-1.5 pl-2 border-l border-white/[0.09] text-[10.5px] shrink-0 ${
                isMouseStage ? 'text-[#38bdf8]' : 'text-[#eab308]'
              }`}
            >
              <span>{inputModeLabel}</span>
              <span className="app-mono text-[#9aa3b2]">({inputShortcutHint})</span>
            </span>
          </div>
        </div>

        <Button
          variant="primary"
          size="md"
          onClick={enterFocusMode}
          onMouseDown={(e) => e.preventDefault()}
          data-testid="focus-mode-btn"
          className="pointer-events-auto shadow-[var(--shadow-md)]"
        >
          <Maximize2 className="w-3.5 h-3.5" />
          <span>Focus</span>
        </Button>
      </div>

      {/* Slim Bottom Peripheral Strip (kept low so ACER bezel logo & stand base remain clear) */}
      <div className="flex flex-col items-center gap-1.5">
        {hoveredTarget && (
          <div className="px-3 py-1 rounded-[7px] bg-[#0f131b]/92 backdrop-blur-md border border-white/[0.12] text-[11px] text-[#f3f5f8] app-mono shadow-[var(--shadow-sm)]">
            {hoveredTarget.actionHint}
          </div>
        )}
        <div
          onMouseDown={(e) => e.preventDefault()}
          className="pointer-events-auto rounded-[10px] bg-[var(--surface-glass)] backdrop-blur-md border border-white/[0.1] px-2.5 py-1.5 flex flex-wrap items-center justify-center gap-1.5 text-[11.5px] text-[#a1a9b8] shadow-[var(--shadow-md)] max-w-full"
        >
          {renderPeripheralControls('sm')}
        </div>
      </div>
    </div>
  );
}
