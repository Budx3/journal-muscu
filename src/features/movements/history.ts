import type { MovementType, Workout } from '../../data/schemas';
import type { PerformedSet } from '../../lib/formatSet';

/** Un mouvement dans un entraînement terminé. */
export interface Realization {
  workoutId: string;
  startedAt: string;
  sets: PerformedSet[];
}

/**
 * Réalisations d'un mouvement, la plus récente en premier : entraînements terminés et séries
 * validées seulement. Un mouvement présent deux fois dans un entraînement ne compte qu'une fois.
 */
export function listRealizations(workouts: readonly Workout[], movementId: string): Realization[] {
  return workouts
    .filter((workout) => workout.status === 'termine')
    .map((workout) => ({
      workoutId: workout.id,
      startedAt: workout.startedAt,
      sets: [...workout.exercises]
        .sort((a, b) => a.order - b.order)
        .filter((exercise) => exercise.movementId === movementId)
        .flatMap((exercise) => [...exercise.sets].sort((a, b) => a.order - b.order))
        .flatMap(({ done, load, reps }) =>
          done && load !== null && reps !== null ? [{ load, reps }] : [],
        ),
    }))
    .filter((realization) => realization.sets.length > 0)
    .sort((a, b) => b.startedAt.localeCompare(a.startedAt));
}

/** Meilleure série et l'entraînement où elle a été faite. */
export interface BestSetLocation {
  workoutId: string;
  set: PerformedSet;
}

/**
 * Meilleure série : la plus grande charge, puis le plus de reps à charge égale. En délesté la
 * charge est une assistance : c'est la plus petite qui l'emporte (précision de US10). À égalité
 * complète, la plus ancienne l'emporte (US47) : les réalisations sont parcourues de la plus
 * ancienne à la plus récente, et seul un gain strict remplace la meilleure série.
 */
export function bestSetLocation(
  realizations: readonly Realization[],
  type: MovementType,
): BestSetLocation | undefined {
  const sign = type === 'deleste' ? -1 : 1;
  let best: BestSetLocation | undefined;
  for (const realization of [...realizations].reverse()) {
    for (const set of realization.sets) {
      const gain = best ? sign * (set.load - best.set.load) || set.reps - best.set.reps : 1;
      if (gain > 0) best = { workoutId: realization.workoutId, set };
    }
  }
  return best;
}

export function bestSet(
  realizations: readonly Realization[],
  type: MovementType,
): PerformedSet | undefined {
  return bestSetLocation(realizations, type)?.set;
}
