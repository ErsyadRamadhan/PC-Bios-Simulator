import type { WorkstationId } from './workstationRegistry';

export type BiosViewTab = 'Main' | 'Advanced' | 'Power' | 'Boot' | 'Tools' | 'Exit';

export interface BiosSnapshotRow {
  label: string;
  value?: string;
  readonly?: boolean;
  indent?: boolean;
  spacerBefore?: boolean;
}

export interface BiosScreenSnapshot {
  activeTab: BiosViewTab;
  submenu: string | null;
  sectionTitle: string;
  infoLines?: string[];
  selectedIndex: number;
  rows: BiosSnapshotRow[];
  helpTitle: string;
  helpText: string;
  options?: string[];
  activeOption?: string;
  shortcutActionLine: string;
  statusMsg: string;
  rev: number;
}

const snapshotMap = new Map<WorkstationId, BiosScreenSnapshot>();
const listeners = new Set<() => void>();
let revCounter = 1;

function emitBiosSnapshotChange(): void {
  for (const listener of listeners) {
    listener();
  }
}

export function subscribeBiosScreenSnapshot(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function setBiosScreenSnapshot(
  pcId: WorkstationId,
  data: Omit<BiosScreenSnapshot, 'rev'>
): void {
  revCounter += 1;
  snapshotMap.set(pcId, { ...data, rev: revCounter });
  emitBiosSnapshotChange();
}

export function getBiosScreenSnapshot(pcId: WorkstationId): BiosScreenSnapshot | undefined {
  return snapshotMap.get(pcId);
}

export function clearBiosScreenSnapshot(pcId: WorkstationId): void {
  snapshotMap.delete(pcId);
  emitBiosSnapshotChange();
}

export function clearAllBiosScreenSnapshots(): void {
  snapshotMap.clear();
  emitBiosSnapshotChange();
}
