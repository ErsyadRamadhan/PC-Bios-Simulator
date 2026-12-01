import type { DesktopAppId, WindowInstance } from '../components/desktop/DesktopWindow';
import type { WorkstationId } from './workstationRegistry';

export interface DesktopScreenSnapshot {
  windows: WindowInstance[];
  activeWindowId: DesktopAppId | null;
  startMenuOpen: boolean;
  nightLight: boolean;
  clockDisplay: string;
  rev: number;
}

const snapshotMap = new Map<WorkstationId, DesktopScreenSnapshot>();
const listeners = new Set<() => void>();
let revCounter = 1;

function emitDesktopSnapshotChange(): void {
  for (const listener of listeners) {
    listener();
  }
}

export function subscribeDesktopScreenSnapshot(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function setDesktopScreenSnapshot(
  pcId: WorkstationId,
  data: Omit<DesktopScreenSnapshot, 'rev'>
): void {
  revCounter += 1;
  snapshotMap.set(pcId, {
    windows: data.windows.map((w) => ({ ...w })),
    activeWindowId: data.activeWindowId,
    startMenuOpen: data.startMenuOpen,
    nightLight: data.nightLight,
    clockDisplay: data.clockDisplay,
    rev: revCounter,
  });
  emitDesktopSnapshotChange();
}

export function getDesktopScreenSnapshot(pcId: WorkstationId): DesktopScreenSnapshot | undefined {
  return snapshotMap.get(pcId);
}

export function clearDesktopScreenSnapshot(pcId: WorkstationId): void {
  snapshotMap.delete(pcId);
  emitDesktopSnapshotChange();
}

export function clearAllDesktopScreenSnapshots(): void {
  snapshotMap.clear();
  emitDesktopSnapshotChange();
}
