import { useLabStore } from './useLabStore';
import { useWorkstationId } from './WorkstationContext';
import {
  getWorkstationStorageKey,
  getWorkstationStore,
  type SimulationStore,
  type SimulationStoreActions,
  type SimulationStoreState,
} from './workstationRegistry';

export type { SimulationStore, SimulationStoreActions, SimulationStoreState };
export const STORAGE_KEY = getWorkstationStorageKey('PC-01');

function getActiveBoundStore() {
  const pcId = useLabStore.getState().focusedWorkstationId ?? 'PC-01';
  return getWorkstationStore(pcId);
}

function useSimulationStoreBase<T>(selector: (state: SimulationStore) => T): T {
  const pcId = useWorkstationId();
  const store = getWorkstationStore(pcId);
  return store(selector);
}

export const useSimulationStore = Object.assign(useSimulationStoreBase, {
  getState: (): SimulationStore => getActiveBoundStore().getState(),
  setState: (
    partial:
      | SimulationStore
      | Partial<SimulationStore>
      | ((state: SimulationStore) => SimulationStore | Partial<SimulationStore>),
    replace?: boolean
  ) => {
    const activeStore = getActiveBoundStore();
    if (replace) {
      activeStore.setState(partial as SimulationStore, true);
    } else {
      activeStore.setState(partial);
    }
  },
  subscribe: (
    listener: (state: SimulationStore, prevState: SimulationStore) => void
  ): (() => void) => getActiveBoundStore().subscribe(listener),
});
