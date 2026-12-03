import type { ReactNode } from 'react';
import { useLiveQuery } from '../../data/useLiveQuery';
import { getInProgressWorkout } from '../../data/workouts';
import { RestTimerContext } from './restTimerContext';
import { useRestTimerEngine } from './useRestTimerEngine';

/**
 * Minuteur de repos (US28), monté une fois pour toute l'app : le repos continue et sa fin est
 * annoncée (vibration, toast) même si l'on a quitté l'écran d'entraînement. Le bandeau, lui, n'est
 * affiché que sur cet écran. À placer sous le `ToastProvider`.
 */
export function RestTimerProvider({ children }: { children: ReactNode }) {
  const current = useLiveQuery(getInProgressWorkout);
  const controls = useRestTimerEngine(current?.value?.id);
  return <RestTimerContext value={controls}>{children}</RestTimerContext>;
}
