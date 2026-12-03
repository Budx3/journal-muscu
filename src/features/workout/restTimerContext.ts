import { createContext, useContext } from 'react';
import type { RestTimerControls } from './useRestTimerEngine';

export const RestTimerContext = createContext<RestTimerControls | null>(null);

/** Minuteur de repos de l'entraînement en cours (US28). À utiliser sous un `RestTimerProvider`. */
export function useRestTimer(): RestTimerControls {
  const controls = useContext(RestTimerContext);
  if (!controls) throw new Error('useRestTimer doit être utilisé sous un RestTimerProvider');
  return controls;
}
