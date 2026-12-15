import { useEffect, useRef, useState } from 'react';
import { restAlarm } from '../../platform';
import { useToast } from '../../ui/toast';
import {
  isOver,
  msUntilNextChange,
  remainingSec,
  shiftRest,
  startRest,
  type RestTimer,
} from './restTimer';
import { readRestTimer, writeRestTimer } from './restTimerStore';

export const REST_END_MESSAGE = 'Fin du repos';
export { REST_END_VIBRATION } from '../../platform/webRestAlarm';
/**
 * Une fin constatée plus tard que ce délai a eu lieu en arrière-plan (minuteries gelées) ou app
 * fermée : on ne fait pas vibrer au retour, seul le toast s'affiche.
 */
const FOREGROUND_END_TOLERANCE_MS = 2000;

export interface RestTimerControls {
  /** Secondes restantes ; `undefined` sans repos en cours. */
  remaining: number | undefined;
  /**
   * Démarre un repos complet pour un entraînement, ou le relance s'il est en cours. `label`
   * (mouvement et série) est transmis à la plateforme pour la future notification.
   */
  start: (workoutId: string, restSec: number, label?: string) => void;
  /** +15 s ou −15 s. */
  shift: (deltaSec: number) => void;
  /** Passer : arrête le repos. */
  skip: () => void;
}

/**
 * Minuteur de repos de l'entraînement en cours (US28), `workoutId` (absent tant qu'il n'est pas lu,
 * ou sans entraînement en cours). Monté au niveau de l'app par `RestTimerProvider` : la fin du repos
 * est annoncée même si l'on a quitté l'écran d'entraînement.
 *
 * La seule source de vérité est l'heure de fin, enregistrée à chaque changement. Une minuterie ne
 * sert qu'à rafraîchir l'affichage à chaque nouvelle seconde ; au retour au premier plan, tout est
 * recalculé depuis l'heure courante.
 *
 * La plateforme (US50, `restAlarm`) reçoit chaque heure de fin (start, adjust, cancel) ; elle n'est
 * qu'un exécutant, recalé sur l'heure de fin enregistrée si elle l'a perdue (rechargement).
 */
export function useRestTimerEngine(workoutId: string | undefined): RestTimerControls {
  const showToast = useToast();
  const [timer, setTimer] = useState<RestTimer | undefined>(readRestTimer);
  const [now, setNow] = useState(() => Date.now());
  /** Repos dont la fin a déjà été annoncée (l'effet peut être rejoué). */
  const announced = useRef<RestTimer>(undefined);
  // Un repos resté d'un autre entraînement n'est pas celui-ci.
  const active = workoutId !== undefined && timer?.workoutId === workoutId ? timer : undefined;

  function apply(next: RestTimer | undefined, at: number) {
    writeRestTimer(next);
    setTimer(next);
    setNow(at);
  }

  useEffect(() => {
    if (!active) return;
    const current = active;
    let next: ReturnType<typeof setTimeout> | undefined;

    function check() {
      clearTimeout(next);
      // En arrière-plan, rien à montrer : on refait le compte au retour au premier plan.
      if (document.visibilityState !== 'visible') return;
      const at = Date.now();
      if (!isOver(current, at)) {
        setNow(at);
        next = setTimeout(check, msUntilNextChange(current, at));
        return;
      }
      if (announced.current === current) return;
      announced.current = current;
      writeRestTimer(undefined);
      setTimer(undefined);
      if (at - current.endsAt <= FOREGROUND_END_TOLERANCE_MS) restAlarm.ring();
      showToast(REST_END_MESSAGE);
    }

    check();
    document.addEventListener('visibilitychange', check);
    return () => {
      clearTimeout(next);
      document.removeEventListener('visibilitychange', check);
    };
  }, [active, showToast]);

  // Recalage de la plateforme sur l'heure de fin enregistrée : repos retrouvé après un
  // rechargement, repos terminé, ou entraînement terminé (plus de repos actif).
  const activeEndAt = active?.endsAt;
  useEffect(() => {
    const state = restAlarm.getState();
    if (activeEndAt === undefined) {
      if (state) restAlarm.cancel();
    } else if (!state) {
      restAlarm.start(activeEndAt, '');
    } else if (state.endAt !== activeEndAt) {
      restAlarm.adjust(activeEndAt);
    }
  }, [activeEndAt]);

  return {
    remaining: active ? remainingSec(active, now) : undefined,
    start: (startedFor, restSec, label = '') => {
      const at = Date.now();
      const next = startRest(startedFor, restSec, at);
      restAlarm.start(next.endsAt, label);
      apply(next, at);
    },
    shift: (deltaSec) => {
      if (!active) return;
      const at = Date.now();
      const next = shiftRest(active, deltaSec, at);
      restAlarm.adjust(next.endsAt);
      apply(next, at);
    },
    skip: () => {
      restAlarm.cancel();
      apply(undefined, Date.now());
    },
  };
}
