/**
 * Minuteur de repos (US28) : fonctions pures, sans horloge propre.
 *
 * On ne garde que l'heure de fin (`endsAt`, en millisecondes depuis 1970). Le temps restant est
 * toujours recalculé depuis l'heure courante : il reste juste même si l'app a été mise en
 * arrière-plan, l'écran verrouillé ou l'app rechargée entre-temps.
 */
export interface RestTimer {
  /** Entraînement en cours au démarrage du repos : un repos d'un autre entraînement est ignoré. */
  workoutId: string;
  endsAt: number;
}

/** Démarre (ou relance) un repos complet. */
export function startRest(workoutId: string, restSec: number, now: number): RestTimer {
  return { workoutId, endsAt: now + restSec * 1000 };
}

/**
 * Secondes restantes, arrondies au-dessus : un repos de 2:00 affiche 2:00 au départ, et 0 seulement
 * à la fin.
 */
export function remainingSec(timer: RestTimer, now: number): number {
  return Math.max(0, Math.ceil((timer.endsAt - now) / 1000));
}

/** Le repos est terminé. */
export function isOver(timer: RestTimer, now: number): boolean {
  return now >= timer.endsAt;
}

/** +15 s ou −15 s : déplace l'heure de fin, jamais avant l'heure courante (pas sous 0). */
export function shiftRest(timer: RestTimer, deltaSec: number, now: number): RestTimer {
  return { ...timer, endsAt: Math.max(now, timer.endsAt + deltaSec * 1000) };
}

/** Délai avant que le temps restant affiché change (prochaine seconde, ou la fin). */
export function msUntilNextChange(timer: RestTimer, now: number): number {
  const left = timer.endsAt - now;
  if (left <= 0) return 0;
  return left % 1000 || 1000;
}

/** Libellé d'un repos pour la plateforme (future notification, US50) : « Squat · série 2 ». */
export function restLabel(movementName: string, setNumber: number): string {
  return movementName === '' ? `Série ${setNumber}` : `${movementName} · série ${setNumber}`;
}
