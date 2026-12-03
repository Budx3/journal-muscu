import type { MovementType, Workout } from '../../data/schemas';
import { listWorkoutsByMovement } from '../../data/workouts';
import { formatLoad, type PerformedSet } from '../../lib/formatSet';

/**
 * Colonne « Dernière fois » (US26, décision A4) : la série de même rang dans le dernier
 * entraînement terminé contenant ce mouvement. Seules les séries validées comptent ; l'entraînement
 * en cours est ignoré.
 */

/**
 * Séries validées du mouvement dans le dernier entraînement terminé, dans l'ordre des séries.
 * `workouts` est trié du plus récent au plus ancien (comme `listWorkoutsByMovement`).
 */
export function pickLastSets(workouts: readonly Workout[], movementId: string): PerformedSet[] {
  for (const workout of workouts) {
    if (workout.status !== 'termine') continue;
    const exercise = workout.exercises.find((item) => item.movementId === movementId);
    if (!exercise) continue;
    return [...exercise.sets]
      .sort((a, b) => a.order - b.order)
      .flatMap((set) =>
        set.done && set.load !== null && set.reps !== null
          ? [{ load: set.load, reps: set.reps }]
          : [],
      );
  }
  return [];
}

/** Lecture par l'index *movementIds (pas de parcours de toute la table). */
export async function getLastSets(movementId: string): Promise<PerformedSet[]> {
  return pickLastSets(await listWorkoutsByMovement(movementId), movementId);
}

/**
 * « 60 kg × 8 », « PDC × 10 » (charge 0 au poids du corps), « +10 kg × 6 » (lesté),
 * « −15 kg × 8 » (délesté), « — » sans série de ce rang.
 */
export function formatLastTime(set: PerformedSet | undefined, type: MovementType): string {
  if (!set) return '—';
  return `${formatLoad(set.load, type) ?? 'PDC'} × ${set.reps}`;
}
