import { useEffect, useRef, useState } from 'react';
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
/** Vibration de fin de repos : deux impulsions. */
export const REST_END_VIBRATION = [300, 150, 300];
/**
 * Une fin constatée plus tard que ce délai a eu lieu en arrière-plan (minuteries gelées) ou app
 * fermée : on ne fait pas vibrer au retour, seul le toast s'affiche.
 */
const FOREGROUND_END_TOLERANCE_MS = 2000;

export interface RestTimerControls {
  /** Secondes restantes ; `undefined` sans repos en cours. */
  remaining: number | undefined;
  /** Démarre un repos complet pour un entraînement, ou le relance s'il est en cours. */
  start: (workoutId: string, restSec: number) => void;
  /** +15 s ou −15 s. */
  shift: (deltaSec: number) => void;
  /** Passer : arrête le repos. */
  skip: () => void;
}

function vibrate() {
  try {
    if ('vibrate' in navigator) navigator.vibrate(REST_END_VIBRATION);
  } catch {
    // Vibration refusée par le navigateur : le toast suffit.
  }
}

/**
 * Minuteur de repos de l'entraînement en cours (US28), `workoutId` (absent tant qu'il n'est pas lu,
 * ou sans entraînement en cours). Monté au niveau de l'app par `RestTimerProvider` : la fin du repos
 * est annoncée même si l'on a quitté l'écran d'entraînement.
 *
 * La seule source de vérité est l'heure de fin, enregistrée à chaque changement. Une minuterie ne
 * sert qu'à rafraîchir l'affichage à chaque nouvelle seconde ; au retour au premier plan, tout est
 * recalculé depuis l'heure courante.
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
      if (at - current.endsAt <= FOREGROUND_END_TOLERANCE_MS) vibrate();
      showToast(REST_END_MESSAGE);
    }

    check();
    document.addEventListener('visibilitychange', check);
    return () => {
      clearTimeout(next);
      document.removeEventListener('visibilitychange', check);
    };
  }, [active, showToast]);

  return {
    remaining: active ? remainingSec(active, now) : undefined,
    start: (startedFor, restSec) => {
      const at = Date.now();
      apply(startRest(startedFor, restSec, at), at);
    },
    shift: (deltaSec) => {
      if (!active) return;
      const at = Date.now();
      apply(shiftRest(active, deltaSec, at), at);
    },
    skip: () => apply(undefined, Date.now()),
  };
}
