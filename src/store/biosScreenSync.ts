import type { WorkstationId } from './workstationRegistry';

export type BiosViewTab = 'Main' | 'Advanced' | 'Power' | 'Boot' | 'Tools' | 'Exit';

export interface BiosSnapshotRow {
  label: string;
  value?: string;
  readonly?: boolean;
}

export interface BiosScreenSnapshot {
  activeTab: BiosViewTab;
  submenu: string | null;
  sectionTitle: string;
  selectedIndex: number;
  rows: BiosSnapshotRow[];
  helpTitle: string;
  helpText: string;
  shortcutActionLine: string;
  statusMsg: string;
  rev: number;
}

const snapshotMap = new Map<WorkstationId, BiosScreenSnapshot>();
let revCounter = 1;

export function setBiosScreenSnapshot(
  pcId: WorkstationId,
  data: Omit<BiosScreenSnapshot, 'rev'>
): void {
  revCounter += 1;
  snapshotMap.set(pcId, { ...data, rev: revCounter });
}

export function getBiosScreenSnapshot(pcId: WorkstationId): BiosScreenSnapshot | undefined {
  return snapshotMap.get(pcId);
}

export function clearBiosScreenSnapshot(pcId: WorkstationId): void {
  snapshotMap.delete(pcId);
}

export function clearAllBiosScreenSnapshots(): void {
  snapshotMap.clear();
}
