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

/**
 * Meilleure série : la plus grande charge, puis le plus de reps à charge égale. En délesté la
 * charge est une assistance : c'est la plus petite qui l'emporte (précision de US10).
 */
export function bestSet(
  realizations: readonly Realization[],
  type: MovementType,
): PerformedSet | undefined {
  const sign = type === 'deleste' ? -1 : 1;
  let best: PerformedSet | undefined;
  for (const set of realizations.flatMap((realization) => realization.sets)) {
    const gain = best ? sign * (set.load - best.load) || set.reps - best.reps : 1;
    if (gain > 0) best = set;
  }
  return best;
}
