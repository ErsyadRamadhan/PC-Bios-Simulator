import { createContext, useContext, type ReactNode } from 'react';
import { useLabStore } from './useLabStore';
import type { WorkstationId } from './workstationRegistry';

const WorkstationContext = createContext<WorkstationId | null>(null);

export interface WorkstationProviderProps {
  pcId: WorkstationId;
  children: ReactNode;
}

export function WorkstationProvider({ pcId, children }: WorkstationProviderProps) {
  return <WorkstationContext.Provider value={pcId}>{children}</WorkstationContext.Provider>;
}

export function useWorkstationId(): WorkstationId {
  const ctxId = useContext(WorkstationContext);
  const focusedId = useLabStore((s) => s.focusedWorkstationId);
  return ctxId ?? focusedId ?? 'PC-01';
}
