import type { MovementType, Workout, WorkoutSet } from '../../data/schemas';
import { totalVolume, type VolumeSet } from '../../lib/volume';

/**
 * Fin d'un entraînement (US31) : fonctions pures, à écrire avec `updateWorkout`.
 * - seules les séries validées sont gardées, renumérotées ;
 * - les exercices sans série validée sont retirés, les autres renumérotés ;
 * - les valeurs grisées (`planned`) ne servent plus : retirées, l'export reste simple (US37) ;
 * - statut `termine` et `endedAt`, jamais avant `startedAt` (exigé par la base).
 */
export function finishWorkout(workout: Workout, endedAt: string): Workout {
  const exercises = [...workout.exercises]
    .sort((a, b) => a.order - b.order)
    .map((exercise) => ({
      ...exercise,
      sets: [...exercise.sets]
        .filter((set) => set.done)
        .sort((a, b) => a.order - b.order)
        .map((set, order) => {
          const kept: WorkoutSet = { ...set, order };
          delete kept.planned;
          return kept;
        }),
    }))
    .filter((exercise) => exercise.sets.length > 0)
    .map((exercise, order) => ({ ...exercise, order }));
  return {
    ...workout,
    status: 'termine',
    endedAt: endedAt < workout.startedAt ? workout.startedAt : endedAt,
    exercises,
  };
}

export interface WorkoutSummary {
  /** Durée en minutes, arrondie, au moins 1. */
  durationMin: number;
  /** Nombre de séries validées. */
  sets: number;
  /** Volume en kg (B2) ; `null` si le poids de corps manque. */
  volumeKg: number | null;
}

/** Résumé de l'écran « Bravo » (US31). `typeOf` donne le type de chaque mouvement. */
export function summarizeWorkout(
  workout: Workout,
  typeOf: (movementId: string) => MovementType | undefined,
): WorkoutSummary {
  const sets: VolumeSet[] = workout.exercises.flatMap((exercise) => {
    const type = typeOf(exercise.movementId) ?? 'poids_libre';
    return exercise.sets
      .filter((set) => set.done)
      .map((set) => ({ type, load: set.load ?? 0, reps: set.reps ?? 0 }));
  });
  const end = workout.endedAt ?? workout.startedAt;
  const minutes = Math.round((Date.parse(end) - Date.parse(workout.startedAt)) / 60_000);
  return {
    durationMin: Math.max(1, minutes),
    sets: sets.length,
    volumeKg: totalVolume(sets, workout.bodyweightKg),
  };
}
