import { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Grid2x2,
  Lock,
  MapPin,
  Monitor,
  Pause,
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
      className={`rounded-[8px] border p-3 flex flex-col justify-between gap-2.5 transition-[background-color,border-color] duration-150 ${
        isOff
          ? 'bg-[#141821] border-white/[0.08] hover:border-white/[0.15] text-[#cbd5e1]'
          : 'bg-[#131d2d] border-[#3b82f6]/35 hover:border-[#3b82f6]/55 text-white'
      }`}
      data-testid={`locator-cell-${pcId}`}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="app-mono text-[12px] font-semibold text-[#e6eaf0]">{pcId}</span>
        <span
          className={`size-2 rounded-full shrink-0 ${
            isOff ? 'bg-[#64748b]/70' : 'bg-[#22c55e]'
          }`}
          title={isOff ? 'Powered Off' : 'Active'}
        />
      </div>

      <div className="space-y-0.5 min-w-0">
        <div className="text-[11.5px] font-medium text-[#e6eaf0] truncate">{label}</div>
        <div className="text-[10.5px] text-[#7c8598] truncate">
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
          <MapPin className="w-3 h-3 text-[#8a94a6]" />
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

  const mouseSensitivity = useLabStore((s) => s.mouseSensitivity);
  const moveSpeed = useLabStore((s) => s.moveSpeed);
  const graphicsQuality = useLabStore((s) => s.graphicsQuality);
  const audioVolume = useLabStore((s) => s.audioVolume);
  const audioMuted = useLabStore((s) => s.audioMuted);

  const startRoaming = useLabStore((s) => s.startRoaming);
  const pauseLab = useLabStore((s) => s.pauseLab);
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
      {/* Subtle Non-Intrusive Feedback Toast */}
      {toastMsg && (
        <div
          role="status"
          aria-live="polite"
          className="fixed top-4 left-1/2 -translate-x-1/2 z-50 app-ui modal-panel-enter inline-flex items-center gap-2 px-3.5 py-2 rounded-[8px] bg-[#141821]/95 backdrop-blur-md border border-white/[0.12] text-[12px] text-[#f3f5f8] shadow-[var(--shadow-md)]"
        >
          <CheckCircle2 className="w-3.5 h-3.5 text-[#4ade80] shrink-0" />
          <span>{toastMsg}</span>
        </div>
      )}

      {/* 1. First-Person Roaming Crosshair & Contextual Interaction Prompt */}
      {interactionMode === 'ROAMING' && !locatorOpen && (
        <div className="pointer-events-none fixed inset-0 z-10 flex flex-col justify-between p-4 app-ui">
          {/* Top bar */}
          <div className="flex items-center justify-between gap-3">
            <div className="inline-flex items-center gap-2 rounded-[8px] bg-[var(--surface-glass)] backdrop-blur-md border border-white/[0.09] px-3 h-8 text-[12px] text-[#d3d9e3] shadow-[var(--shadow-sm)]">
              <span className="size-1.5 rounded-full bg-[#3b82f6]" />
              <span className="font-medium text-[#f3f5f8]">3D PC Lab</span>
              <span className="text-white/20">·</span>
              <span className="app-mono text-[11px] text-[#8f98aa]">16 Workstations</span>
            </div>

            <div className="pointer-events-auto flex items-center gap-1.5 rounded-[9px] bg-[var(--surface-glass)] backdrop-blur-md border border-white/[0.09] p-1 shadow-[var(--shadow-sm)]">
              {!pointerLocked && (
                <Button variant="primary" size="sm" onClick={onRequestPointerLock}>
                  <Lock className="w-3 h-3" />
                  Lock Mouse Look
                </Button>
              )}
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setLocatorOpen(true)}
                data-testid="toggle-locator-btn"
              >
                <Grid2x2 className="w-3.5 h-3.5 text-[#8a94a6]" />
                <span>Workstations</span>
                <Kbd>Tab</Kbd>
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={pauseLab}
                data-testid="pause-lab-btn"
              >
                <Pause className="w-3.5 h-3.5" />
                <span>Menu</span>
                <Kbd>ESC</Kbd>
              </Button>
            </div>
          </div>

          {/* Center Crosshair + Target Prompt */}
          <div className="flex flex-col items-center justify-center relative">
            <div
              className={`rounded-full transition-all duration-150 ${
                hoveredTarget
                  ? 'size-2.5 bg-[#60a5fa] ring-2 ring-white/80'
                  : 'size-1.5 bg-white/85 ring-1 ring-black/60'
              }`}
            />

            {hoveredTarget && (
              <div
                className="mt-4 px-3.5 py-1.5 rounded-[8px] bg-[#0f131b]/92 backdrop-blur-md border border-white/[0.14] text-[12px] text-[#f3f5f8] app-mono shadow-[var(--shadow-md)] modal-panel-enter"
                data-testid="interaction-prompt"
              >
                {hoveredTarget.actionHint}
              </div>
            )}
          </div>

          {/* Bottom Controls Legend */}
          <div className="flex justify-center">
            <div className="inline-flex flex-wrap items-center justify-center gap-x-3 gap-y-1 rounded-[8px] bg-[var(--surface-glass)] backdrop-blur-md border border-white/[0.08] px-3 py-1.5 text-[11px] text-[#98a1b3] shadow-[var(--shadow-sm)]">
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
                <span className="inline-flex items-center gap-1.5">
                  <Kbd>G</Kbd> Place USB
                </span>
              )}
              <span className="inline-flex items-center gap-1.5">
                <Kbd>Tab</Kbd> Map
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Kbd>ESC</Kbd> Menu
              </span>
            </div>
          </div>
        </div>
      )}

      {/* 2. Start Entry Screen */}
      {interactionMode === 'START' && !locatorOpen && (
        <div
          className="fixed inset-0 z-30 bg-[#07090d]/78 backdrop-blur-sm flex items-center justify-center p-4 app-ui backdrop-fade-enter"
          data-testid="lab-start-screen"
        >
          <div className="w-full max-w-[480px] rounded-[12px] bg-[#11141b] border border-white/[0.1] p-6 text-[#e6eaf0] shadow-[var(--shadow-lg)] modal-panel-enter space-y-5">
            <div className="space-y-2">
              <div className="inline-flex items-center gap-2 text-[11.5px] font-medium text-[#60a5fa]">
                <Monitor className="w-3.5 h-3.5" />
                <span>3D Interactive Computer Laboratory</span>
              </div>
              <h1 className="text-[19px] font-semibold text-[#f8fafc] tracking-[-0.015em] leading-snug text-balance">
                PC BIOS &amp; Windows 10 Lab Environment
              </h1>
              <p className="text-[13px] text-[#9aa3b2] leading-relaxed text-pretty">
                Explore a 4×4 laboratory of 16 independent workstations (PC-01 through PC-16), each
                equipped with an internal MidasForce 256 GB SATA III SSD and a removable SanDisk
                USB installation drive placed on the desk.
              </p>
            </div>

            <div className="border-t border-b border-white/[0.08] py-3.5 grid grid-cols-2 gap-x-4 gap-y-2.5 text-[12px] text-[#a1a9b8]">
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
                <span>Operate PC / Pick Up &amp; Plug USB</span>
              </div>
              <div className="flex items-center gap-2">
                <Kbd>Tab</Kbd>
                <span>Workstation map</span>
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
                <Play className="w-3.5 h-3.5 fill-current" />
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
          className="fixed inset-0 z-30 bg-[#07090d]/80 backdrop-blur-sm flex items-center justify-center p-4 app-ui backdrop-fade-enter"
          data-testid="lab-pause-menu"
        >
          <div className="w-full max-w-[420px] rounded-[12px] bg-[#11141b] border border-white/[0.1] text-[#e6eaf0] shadow-[var(--shadow-lg)] modal-panel-enter overflow-hidden">
            {/* Modal Header */}
            <div className="flex items-center justify-between px-5 py-3.5 border-b border-white/[0.08]">
              <div className="flex items-center gap-2.5">
                <SlidersHorizontal className="w-4 h-4 text-[#60a5fa]" />
                <h2 className="text-[14px] font-semibold text-[#f8fafc]">
                  Laboratory Controls &amp; Settings
                </h2>
              </div>
              <Button
                variant="icon"
                size="sm"
                onClick={handleEnterOrResume}
                aria-label="Resume"
              >
                <X className="w-4 h-4" />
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
                <span className="text-[12.5px] text-[#d3d9e3] font-medium">Graphics Quality</span>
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
                      <VolumeX className="w-3.5 h-3.5 text-[#f87171]" />
                    ) : (
                      <Volume2 className="w-3.5 h-3.5 text-[#4ade80]" />
                    )}
                    <span>{audioMuted ? 'Muted' : 'Mute'}</span>
                  </Button>
                }
              />
            </div>

            {/* Footer Actions */}
            <div className="px-5 py-4 bg-[#0d1016] border-t border-white/[0.08] space-y-2.5">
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
                  <RotateCcw className="w-3.5 h-3.5" />
                  Reset All 16 Workstations
                </Button>
              ) : (
                <div className="rounded-[8px] bg-[#ef4444]/[0.09] border border-[#ef4444]/30 p-3 space-y-2.5">
                  <p className="text-[11.5px] text-[#fecaca] leading-relaxed">
                    Reset all 16 computers (PC-01 – PC-16) back to Powered Off &amp; unallocated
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

      {/* 4. Secondary Collapsible 4x4 Workstation Locator */}
      {locatorOpen && (
        <div
          className="fixed inset-0 z-40 bg-[#07090d]/82 backdrop-blur-sm flex items-center justify-center p-4 app-ui backdrop-fade-enter"
          data-testid="workstation-locator-modal"
        >
          <div className="w-full max-w-3xl max-h-[90dvh] rounded-[12px] bg-[#11141b] border border-white/[0.1] shadow-[var(--shadow-lg)] modal-panel-enter flex flex-col overflow-hidden">
            <div className="flex items-center justify-between px-5 py-3.5 border-b border-white/[0.08] shrink-0">
              <div className="space-y-0.5">
                <h2 className="text-[14.5px] font-semibold text-[#f8fafc]">
                  Laboratory Floor Plan (4×4 Grid · PC-01 to PC-16)
                </h2>
                <p className="text-[11.5px] text-[#8f98aa]">
                  Row 1 is closest to the front whiteboard; Row 4 is near the rear entrance.
                </p>
              </div>
              <Button
                variant="icon"
                size="sm"
                onClick={() => setLocatorOpen(false)}
                aria-label="Close locator"
              >
                <X className="w-4 h-4" />
              </Button>
            </div>

            <div className="p-4 overflow-y-auto app-scroll">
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
            className="fixed bottom-16 left-4 z-20 app-ui modal-panel-enter inline-flex items-center gap-2.5 rounded-[10px] bg-[#11141b]/95 backdrop-blur-md border border-[#e11d48]/40 px-3 py-2 text-[12px] text-[#f3f5f8] shadow-[var(--shadow-md)]"
            data-testid="held-usb-indicator"
          >
            <div className="size-7 rounded-[7px] bg-[#e11d48]/15 border border-[#e11d48]/40 flex items-center justify-center shrink-0">
              <Usb className="w-3.5 h-3.5 text-[#fb7185]" />
            </div>
            <div className="leading-tight pr-1">
              <div className="font-semibold text-[12px] text-[#f8fafc]">
                Holding SanDisk USB
              </div>
              <div className="text-[11px] text-[#9aa3b2]">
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
