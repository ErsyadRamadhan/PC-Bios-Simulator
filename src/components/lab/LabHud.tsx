import { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Grid2x2,
  Lock,
  MapPin,
  Pause,
  PenTool,
  Play,
  RotateCcw,
  SlidersHorizontal,
  Usb,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { soundEngine } from '../../audio/soundEngine';
import {
  WORKSTATION_IDS,
  getWorkstationStateLabel,
  getWorkstationStore,
  resetAllWorkstationsFactory,
  useLabStore,
  type GraphicsQuality,
  type WorkstationId,
} from '../../store';
import { Button, Kbd, SegmentedControl, SliderField } from '../ui';

const QUALITY_OPTIONS: readonly { value: GraphicsQuality; label: string }[] = [
  { value: 'LOW', label: 'Low' },
  { value: 'MEDIUM', label: 'Medium' },
  { value: 'HIGH', label: 'High' },
];

function WorkstationLocatorCell({ pcId }: { pcId: WorkstationId }) {
  const store = getWorkstationStore(pcId);
  const simState = store((s) => s.state);
  const installer = store((s) => s.installer);
  const usbAttached = store((s) => Boolean(s.disks.find((d) => d.isRemovable)?.attached));

  const focusWorkstation = useLabStore((s) => s.focusWorkstation);
  const requestApproachWorkstation = useLabStore((s) => s.requestApproachWorkstation);

  const label = getWorkstationStateLabel(simState, installer);
  const isOff = simState === 'OFF';

  return (
    <div
      className={`rounded-[2px] border p-3 flex flex-col justify-between gap-2.5 transition-[background-color,border-color] duration-120 ${
        isOff
          ? 'bg-[#1a1a17] border-[#2e2e29] hover:border-[#42423b] text-[#e5e3da]'
          : 'bg-[#211b17] border-[#b8400c] hover:border-[#f07b3f] text-[#f2f1ec]'
      }`}
      data-testid={`locator-cell-${pcId}`}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="app-mono text-[12px] font-semibold text-[#f2f1ec]">{pcId}</span>
        {!isOff ? (
          <span
            className="inline-flex items-center gap-1.5 text-[10px] app-mono font-medium text-[#7ad998]"
            title="Powered On"
          >
            <span className="size-1.5 rounded-full bg-[#3fb968]" aria-hidden="true" />
            ON
          </span>
        ) : (
          <span className="text-[10px] app-mono text-[#939186]" title="Powered Off">
            OFF
          </span>
        )}
      </div>

      <div className="space-y-0.5 min-w-0">
        <div className="text-[11.5px] font-medium text-[#f2f1ec] truncate">{label}</div>
        <div className="text-[10.5px] text-[#939186] app-mono truncate">
          SSD 256 GB · {usbAttached ? 'USB In' : 'No USB'}
        </div>
      </div>

      <div className="flex items-center gap-1.5 pt-0.5">
        <Button
          variant="secondary"
          size="xs"
          onClick={() => requestApproachWorkstation(pcId)}
          className="flex-1"
        >
          <MapPin className="w-3 h-3" aria-hidden="true" />
          Walk
        </Button>
        <Button
          variant="primary"
          size="xs"
          onClick={() => focusWorkstation(pcId)}
          data-testid={`quick-operate-${pcId}`}
          className="flex-1"
        >
          Operate
        </Button>
      </div>
    </div>
  );
}

export interface LabHudProps {
  onRequestPointerLock: () => void;
}

export function LabHud({ onRequestPointerLock }: LabHudProps) {
  const interactionMode = useLabStore((s) => s.interactionMode);
  const isFocusMode = useLabStore((s) => s.isFocusMode);
  const pointerLocked = useLabStore((s) => s.pointerLocked);
  const hoveredTarget = useLabStore((s) => s.hoveredTarget);
  const heldUsbPcId = useLabStore((s) => s.heldUsbPcId);
  const locatorOpen = useLabStore((s) => s.locatorOpen);
  const projectorModalOpen = useLabStore((s) => s.projectorModalOpen);

  const mouseSensitivity = useLabStore((s) => s.mouseSensitivity);
  const moveSpeed = useLabStore((s) => s.moveSpeed);
  const graphicsQuality = useLabStore((s) => s.graphicsQuality);
  const audioVolume = useLabStore((s) => s.audioVolume);
  const audioMuted = useLabStore((s) => s.audioMuted);

  const startRoaming = useLabStore((s) => s.startRoaming);
  const pauseLab = useLabStore((s) => s.pauseLab);
  const focusWhiteboard = useLabStore((s) => s.focusWhiteboard);
  const clearHeldUsb = useLabStore((s) => s.clearHeldUsb);
  const setLocatorOpen = useLabStore((s) => s.setLocatorOpen);
  const updateSettings = useLabStore((s) => s.updateSettings);

  const [confirmResetAll, setConfirmResetAll] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!toastMsg) return;
    const id = window.setTimeout(() => setToastMsg(null), 2600);
    return () => window.clearTimeout(id);
  }, [toastMsg]);

  const handleEnterOrResume = () => {
    startRoaming();
    onRequestPointerLock();
  };

  return (
    <>
      {/* Non-Intrusive Status Feedback Toast */}
      {toastMsg && (
        <div
          role="status"
          aria-live="polite"
          className="fixed top-4 left-1/2 -translate-x-1/2 z-50 app-ui modal-panel-enter inline-flex items-center gap-2 px-3.5 py-2 rounded-[2px] bg-[#161614] border border-[#353530] text-[12px] text-[#f2f1ec] shadow-[var(--shadow-md)]"
        >
          <CheckCircle2 className="w-3.5 h-3.5 text-[#7ad998] shrink-0" aria-hidden="true" />
          <span>{toastMsg}</span>
        </div>
      )}

      {/* 1. First-Person Roaming Reticle & Instrument Strips */}
      {interactionMode === 'ROAMING' && !locatorOpen && !projectorModalOpen && (
        <div className="pointer-events-none fixed inset-0 z-10 flex flex-col justify-between p-4 app-ui">
          {/* Top Bar */}
          <div className="flex items-center justify-between gap-3">
            <div className="inline-flex items-center gap-2 rounded-[4px] bg-[#161614] border border-[#353530] px-3 h-8 text-[12px] text-[#b5b3a8] shadow-[var(--shadow-sm)]">
              <span className="app-mono font-semibold text-[#f07b3f]">LAB-01</span>
              <span className="text-[#484840]">/</span>
              <span className="app-mono text-[11px] text-[#f2f1ec]">16 Workstations</span>
            </div>

            <div className="pointer-events-auto flex items-center gap-1 rounded-[4px] bg-[#161614] border border-[#353530] p-1 shadow-[var(--shadow-sm)]">
              {!pointerLocked && (
                <Button variant="primary" size="sm" onClick={onRequestPointerLock}>
                  <Lock className="w-3 h-3" aria-hidden="true" />
                  Lock Mouse Look
                </Button>
              )}
              <Button
                variant="secondary"
                size="sm"
                onClick={focusWhiteboard}
                data-testid="open-whiteboard-btn"
              >
                <PenTool className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Whiteboard</span>
              </Button>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setLocatorOpen(true)}
                data-testid="toggle-locator-btn"
              >
                <Grid2x2 className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Workstations</span>
                <Kbd>Tab</Kbd>
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={pauseLab}
                data-testid="pause-lab-btn"
              >
                <Pause className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Menu</span>
                <Kbd>ESC</Kbd>
              </Button>
            </div>
          </div>

          {/* Center Reticle + Target Prompt */}
          <div className="flex flex-col items-center justify-center relative">
            <div
              className={`rounded-full transition-[width,height,background-color,box-shadow] duration-120 ease-out ${
                hoveredTarget
                  ? 'size-3 bg-transparent border-2 border-[#f07b3f] ring-1 ring-[#0e0e0d]/80'
                  : 'size-1.5 bg-[#f2f1ec] ring-1 ring-[#0e0e0d]/80'
              }`}
            />

            {hoveredTarget && (
              <div
                className="mt-4 px-3 py-1.5 rounded-[2px] bg-[#161614] border border-[#484840] text-[12px] text-[#f2f1ec] app-mono shadow-[var(--shadow-md)] modal-panel-enter"
                data-testid="interaction-prompt"
              >
                {hoveredTarget.actionHint}
              </div>
            )}
          </div>

          {/* Bottom Controls Legend */}
          <div className="flex justify-center">
            <div className="inline-flex flex-wrap items-center justify-center gap-x-3.5 gap-y-1 rounded-[4px] bg-[#161614]/95 border border-[#353530] px-3 py-1.5 text-[11px] text-[#b5b3a8] shadow-[var(--shadow-sm)]">
              <span className="inline-flex items-center gap-1.5">
                <Kbd>WASD</Kbd> Move
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Kbd>Shift</Kbd> Sprint
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Kbd>Click / E</Kbd> Interact
              </span>
              {heldUsbPcId && (
                <span className="inline-flex items-center gap-1.5 text-[#f07b3f]">
                  <Kbd>G</Kbd> Place USB
                </span>
              )}
              <span className="inline-flex items-center gap-1.5">
                <Kbd>Tab</Kbd> Floor Plan
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Kbd>ESC</Kbd> Menu
              </span>
            </div>
          </div>
        </div>
      )}

      {/* 2. Start Entry Screen: Bottom-Left Architectural Sheet leaving the live 3D Lab visible */}
      {interactionMode === 'START' && !locatorOpen && (
        <div
          className="fixed inset-0 z-30 bg-gradient-to-tr from-[#0e0e0d]/92 via-[#0e0e0d]/40 to-transparent flex items-end justify-start p-5 sm:p-8 app-ui backdrop-fade-enter"
          data-testid="lab-start-screen"
        >
          <div className="w-full max-w-[440px] rounded-[4px] bg-[#161614] border border-[#353530] border-t-2 border-t-[#b8400c] p-6 text-[#f2f1ec] shadow-[var(--shadow-lg)] modal-panel-enter space-y-5">
            <div className="space-y-2">
              <h1 className="text-[20px] font-semibold text-[#f2f1ec] tracking-[-0.015em] leading-snug text-balance">
                PC BIOS &amp; Windows 10 Lab
              </h1>
              <div className="app-mono text-[11px] text-[#b5b3a8]">
                16 Workstations (PC-01 to PC-16) · MidasForce SSD 256 GB · SanDisk USB
              </div>
              <p className="text-[13px] text-[#b5b3a8] leading-relaxed text-pretty pt-0.5">
                Walk up to any desk to power on the tower, configure firmware in AMI BIOS Setup,
                partition storage, and deploy Windows 10.
              </p>
            </div>

            <div className="border-t border-b border-[#272723] py-3.5 grid grid-cols-2 gap-x-4 gap-y-2 text-[12px] text-[#b5b3a8]">
              <div className="flex items-center gap-2">
                <Kbd>WASD</Kbd>
                <span>Move</span>
              </div>
              <div className="flex items-center gap-2">
                <Kbd>Mouse</Kbd>
                <span>Look around</span>
              </div>
              <div className="flex items-center gap-2">
                <Kbd>Shift</Kbd>
                <span>Move faster</span>
              </div>
              <div className="flex items-center gap-2">
                <Kbd>Click / E</Kbd>
                <span>Operate / USB / Projector</span>
              </div>
              <div className="flex items-center gap-2">
                <Kbd>Tab</Kbd>
                <span>Floor plan</span>
              </div>
              <div className="flex items-center gap-2">
                <Kbd>ESC</Kbd>
                <span>Pause / Step back</span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <Button
                variant="primary"
                size="lg"
                onClick={handleEnterOrResume}
                data-testid="enter-lab-btn"
                className="flex-1 min-w-[180px]"
              >
                <Play className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
                Enter Laboratory
              </Button>

              <Button
                variant="secondary"
                size="lg"
                onClick={() => setLocatorOpen(true)}
                data-testid="toggle-locator-btn"
              >
                Select Workstation
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* 3. Pause & Settings Overlay */}
      {interactionMode === 'PAUSED' && !locatorOpen && (
        <div
          className="fixed inset-0 z-30 bg-[#0e0e0d]/78 flex items-center justify-center p-4 app-ui backdrop-fade-enter"
          data-testid="lab-pause-menu"
        >
          <div className="w-full max-w-[420px] rounded-[4px] bg-[#161614] border border-[#353530] text-[#f2f1ec] shadow-[var(--shadow-lg)] modal-panel-enter overflow-hidden">
            {/* Modal Header */}
            <div className="flex items-center justify-between px-5 py-3.5 bg-[#121210] border-b border-[#272723]">
              <div className="flex items-center gap-2.5">
                <SlidersHorizontal className="w-4 h-4 text-[#b5b3a8]" aria-hidden="true" />
                <h2 className="text-[14px] font-semibold text-[#f2f1ec]">
                  Laboratory Controls &amp; Settings
                </h2>
              </div>
              <Button
                variant="icon"
                size="sm"
                onClick={handleEnterOrResume}
                aria-label="Resume"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </Button>
            </div>

            {/* Settings Content */}
            <div className="p-5 space-y-4">
              <SliderField
                label="Mouse Sensitivity"
                valueLabel={`${mouseSensitivity.toFixed(1)}x`}
                min={0.2}
                max={2.5}
                step={0.1}
                value={mouseSensitivity}
                onChange={(v) => updateSettings({ mouseSensitivity: v })}
              />

              <SliderField
                label="Movement Speed"
                valueLabel={`${moveSpeed.toFixed(1)}x`}
                min={0.5}
                max={2.0}
                step={0.1}
                value={moveSpeed}
                onChange={(v) => updateSettings({ moveSpeed: v })}
              />

              <div className="flex items-center justify-between gap-3 pt-1">
                <span className="text-[12.5px] text-[#e5e3da] font-medium">Graphics Quality</span>
                <SegmentedControl
                  value={graphicsQuality}
                  options={QUALITY_OPTIONS}
                  onChange={(q) => updateSettings({ graphicsQuality: q })}
                  ariaLabel="Graphics Quality"
                />
              </div>

              <SliderField
                label="Audio Volume"
                valueLabel={audioMuted ? 'Muted' : `${Math.round(audioVolume * 100)}%`}
                min={0}
                max={1}
                step={0.05}
                value={audioVolume}
                onChange={(v) => updateSettings({ audioVolume: v, audioMuted: false })}
                rightSlot={
                  <Button
                    variant="ghost"
                    size="xs"
                    onClick={() => updateSettings({ audioMuted: !audioMuted })}
                    aria-label={audioMuted ? 'Unmute audio' : 'Mute audio'}
                  >
                    {audioMuted ? (
                      <VolumeX className="w-3.5 h-3.5 text-[#f28b82]" aria-hidden="true" />
                    ) : (
                      <Volume2 className="w-3.5 h-3.5 text-[#7ad998]" aria-hidden="true" />
                    )}
                    <span>{audioMuted ? 'Muted' : 'Mute'}</span>
                  </Button>
                }
              />
            </div>

            {/* Footer Actions */}
            <div className="px-5 py-4 bg-[#121210] border-t border-[#272723] space-y-2.5">
              <div className="flex items-center gap-2">
                <Button
                  variant="primary"
                  size="md"
                  onClick={handleEnterOrResume}
                  className="flex-1"
                >
                  Resume Laboratory
                </Button>
                <Button
                  variant="secondary"
                  size="md"
                  onClick={() => setLocatorOpen(true)}
                >
                  Workstation Map
                </Button>
              </div>

              {!confirmResetAll ? (
                <Button
                  variant="destructive"
                  size="sm"
                  onClick={() => setConfirmResetAll(true)}
                  className="w-full"
                >
                  <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                  Reset All 16 Workstations
                </Button>
              ) : (
                <div className="rounded-[2px] bg-[#1f1514] border border-[#5c2b27] p-3 space-y-2.5">
                  <p className="text-[11.5px] text-[#f28b82] leading-relaxed">
                    Reset all 16 computers (PC-01 to PC-16) back to Powered Off and unallocated
                    MidasForce SSD?
                  </p>
                  <div className="flex items-center gap-2">
                    <Button
                      variant="destructiveSolid"
                      size="sm"
                      onClick={() => {
                        resetAllWorkstationsFactory();
                        setConfirmResetAll(false);
                        setToastMsg('All 16 workstations have been factory reset.');
                      }}
                      className="flex-1"
                    >
                      Confirm Reset All
                    </Button>
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => setConfirmResetAll(false)}
                    >
                      Cancel
                    </Button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* 4. 4x4 Workstation Floor Plan */}
      {locatorOpen && (
        <div
          className="fixed inset-0 z-40 bg-[#0e0e0d]/82 flex items-center justify-center p-4 app-ui backdrop-fade-enter"
          data-testid="workstation-locator-modal"
        >
          <div className="w-full max-w-3xl max-h-[90dvh] rounded-[4px] bg-[#161614] border border-[#353530] shadow-[var(--shadow-lg)] modal-panel-enter flex flex-col overflow-hidden">
            <div className="flex items-center justify-between px-5 py-3.5 bg-[#121210] border-b border-[#272723] shrink-0">
              <div className="space-y-0.5">
                <h2 className="text-[14.5px] font-semibold text-[#f2f1ec]">
                  Laboratory Floor Plan (4×4 Grid · PC-01 to PC-16)
                </h2>
                <p className="text-[11.5px] text-[#939186]">
                  Row 1 faces the front whiteboard; Row 4 sits near the rear entrance.
                </p>
              </div>
              <Button
                variant="icon"
                size="sm"
                onClick={() => setLocatorOpen(false)}
                aria-label="Close locator"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </Button>
            </div>

            <div className="p-4 overflow-y-auto app-scroll space-y-2.5">
              <div className="rounded-[2px] bg-[#10100f] border border-[#272723] py-1.5 px-3 text-center app-mono text-[10.5px] text-[#939186]">
                Front Whiteboard &amp; Ceiling Projector
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {WORKSTATION_IDS.map((pcId) => (
                  <WorkstationLocatorCell key={pcId} pcId={pcId} />
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 5. Held SanDisk USB Indicator */}
      {heldUsbPcId !== null &&
        !locatorOpen &&
        (interactionMode === 'ROAMING' || (interactionMode === 'WORKSTATION' && !isFocusMode)) && (
          <div
            className="fixed bottom-16 left-4 z-20 app-ui modal-panel-enter inline-flex items-center gap-2.5 rounded-[4px] bg-[#161614] border border-[#353530] border-l-2 border-l-[#f07b3f] px-3 py-2 text-[12px] text-[#f2f1ec] shadow-[var(--shadow-md)]"
            data-testid="held-usb-indicator"
          >
            <div className="size-7 rounded-[2px] bg-[#1e1e1b] border border-[#353530] flex items-center justify-center shrink-0">
              <Usb className="w-3.5 h-3.5 text-[#f07b3f]" aria-hidden="true" />
            </div>
            <div className="leading-tight pr-1">
              <div className="font-semibold text-[12px] text-[#f2f1ec]">
                Holding SanDisk USB
              </div>
              <div className="text-[11px] text-[#939186]">
                Click front USB port to plug in
              </div>
            </div>
            <Button
              variant="secondary"
              size="xs"
              onClick={() => {
                soundEngine.playUsbAction(false);
                clearHeldUsb();
              }}
              data-testid="place-usb-desk-btn"
            >
              <span>Place on Desk</span>
              <Kbd>G</Kbd>
            </Button>
          </div>
        )}
    </>
  );
}
