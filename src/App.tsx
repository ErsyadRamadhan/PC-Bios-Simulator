import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { soundEngine } from './audio/soundEngine';
import { LabHud } from './components/lab/LabHud';
import { MonitorDisplaySurface } from './components/lab/MonitorDisplaySurface';
import { WorkstationOperatorBar } from './components/lab/WorkstationOperatorBar';
import { HardwareBenchPanel } from './components/shell/HardwareBenchPanel';
import { LabSceneEngine } from './lab3d/LabSceneEngine';
import {
  WorkstationProvider,
  getWorkstationStore,
  tickBackgroundWorkstations,
  useLabStore,
} from './store';

export function App() {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<LabSceneEngine | null>(null);
  const [screenMountEl, setScreenMountEl] = useState<HTMLDivElement | null>(null);

  const interactionMode = useLabStore((s) => s.interactionMode);
  const focusedWorkstationId = useLabStore((s) => s.focusedWorkstationId);
  const hardwareModalOpen = useLabStore((s) => s.hardwareModalOpen);
  const audioMuted = useLabStore((s) => s.audioMuted);
  const locatorOpen = useLabStore((s) => s.locatorOpen);

  const startRoaming = useLabStore((s) => s.startRoaming);
  const pauseLab = useLabStore((s) => s.pauseLab);
  const exitFocusMode = useLabStore((s) => s.exitFocusMode);
  const leaveWorkstation = useLabStore((s) => s.leaveWorkstation);
  const setLocatorOpen = useLabStore((s) => s.setLocatorOpen);
  const setHardwareModalOpen = useLabStore((s) => s.setHardwareModalOpen);

  // Initialize 3D Computer Laboratory WebGL + CSS3D Scene
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const engine = new LabSceneEngine(el);
    engineRef.current = engine;
    setScreenMountEl(engine.screenMountEl);

    return () => {
      engine.dispose();
      engineRef.current = null;
      setScreenMountEl(null);
      soundEngine.dispose();
    };
  }, []);

  // Central autonomous tick for non-focused workstations (POST, Windows install progress, restarts)
  useEffect(() => {
    const id = window.setInterval(() => {
      tickBackgroundWorkstations(useLabStore.getState().focusedWorkstationId);
    }, 400);
    return () => window.clearInterval(id);
  }, []);

  // Subtle ambient fan hum while operating an active powered-on workstation
  useEffect(() => {
    if (interactionMode !== 'WORKSTATION' || !focusedWorkstationId || audioMuted) {
      soundEngine.updateAmbientFan(false);
      return;
    }

    const store = getWorkstationStore(focusedWorkstationId);
    soundEngine.updateAmbientFan(store.getState().state !== 'OFF');

    const unsub = store.subscribe(
      (s) => s.state,
      (nextState) => {
        soundEngine.updateAmbientFan(nextState !== 'OFF');
      }
    );

    return () => {
      unsub();
      soundEngine.updateAmbientFan(false);
    };
  }, [audioMuted, focusedWorkstationId, interactionMode]);

  // Global ESC / Shift+ESC / Tab navigation between 3D room, Pause Menu, Locator, and Workstation
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Tab') {
        if (interactionMode === 'ROAMING' || interactionMode === 'PAUSED' || interactionMode === 'START') {
          e.preventDefault();
          const nextOpen = !useLabStore.getState().locatorOpen;
          setLocatorOpen(nextOpen);
          if (nextOpen) {
            engineRef.current?.exitPointerLock();
          }
        }
        return;
      }

      if (e.key !== 'Escape') return;

      if (locatorOpen) {
        e.preventDefault();
        setLocatorOpen(false);
        return;
      }

      if (interactionMode === 'WORKSTATION' && focusedWorkstationId) {
        if (hardwareModalOpen) {
          e.preventDefault();
          setHardwareModalOpen(false);
          return;
        }

        const simState = getWorkstationStore(focusedWorkstationId).getState().state;
        const allowBareEscapeLeave = simState === 'OFF' || simState === 'POWERING_ON';

        if (allowBareEscapeLeave || e.shiftKey) {
          e.preventDefault();
          if (useLabStore.getState().isFocusMode) {
            exitFocusMode();
          } else {
            leaveWorkstation();
          }
        }
        return;
      }

      if (interactionMode === 'ROAMING') {
        e.preventDefault();
        pauseLab();
        engineRef.current?.exitPointerLock();
      } else if (interactionMode === 'PAUSED') {
        e.preventDefault();
        startRoaming();
        engineRef.current?.requestPointerLock();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    exitFocusMode,
    focusedWorkstationId,
    hardwareModalOpen,
    interactionMode,
    leaveWorkstation,
    locatorOpen,
    pauseLab,
    setHardwareModalOpen,
    setLocatorOpen,
    startRoaming,
  ]);

  const activePcId = focusedWorkstationId ?? 'PC-01';

  return (
    <div className="w-screen h-dvh relative overflow-clip bg-[var(--surface-canvas)]" data-testid="lab-root">
      {/* 3D WebGL + CSS3D Canvas Container */}
      <div ref={containerRef} className="w-full h-full relative" />

      {/* Diegetic Monitor Surface projected directly onto the active 3D monitor screen quad */}
      {screenMountEl &&
        focusedWorkstationId &&
        createPortal(
          <WorkstationProvider pcId={focusedWorkstationId}>
            <MonitorDisplaySurface onOpenHardware={() => setHardwareModalOpen(true)} />
          </WorkstationProvider>,
          screenMountEl
        )}

      {/* Subtle Operator Overlay & Physical Peripheral Bar while seated at a workstation */}
      {interactionMode === 'WORKSTATION' && focusedWorkstationId && (
        <WorkstationProvider pcId={focusedWorkstationId}>
          <WorkstationOperatorBar />
        </WorkstationProvider>
      )}

      {/* Game HUD, Start Overlay, Crosshair, Settings & 4x4 Locator */}
      <LabHud onRequestPointerLock={() => engineRef.current?.requestPointerLock()} />

      {/* Per-Workstation Hardware & Physical Cables Drawer */}
      <WorkstationProvider pcId={activePcId}>
        <HardwareBenchPanel
          open={hardwareModalOpen}
          onClose={() => setHardwareModalOpen(false)}
        />
      </WorkstationProvider>
    </div>
  );
}

export default App;
