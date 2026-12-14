import type { MovementType, Workout } from '../../data/schemas';
import {
  bestSet,
  bestSetLocation,
  listRealizations,
  type BestSetLocation,
} from '../movements/history';
import type { PerformedSet } from '../../lib/formatSet';

/** Une séance passée contenant le mouvement, pour l'historique depuis le menu ⋯ (US47). */
export interface ExerciseSession {
  workoutId: string;
  startedAt: string;
  /** Nom de la routine, ou « Entraînement libre ». */
  workoutName: string;
  sets: PerformedSet[];
}

export interface ExerciseHistory {
  /** Du plus récent au plus ancien. */
  sessions: ExerciseSession[];
  /** Meilleure série de la dernière séance ; absent sans historique. */
  lastTime: PerformedSet | undefined;
  /** Meilleure série de tout l'historique, et sa séance ; absent sans historique. */
  best: BestSetLocation | undefined;
}

/**
 * Historique d'un exercice (US47) : séances passées, dernière fois et meilleure série. Lecture par
 * l'index *movementIds (listWorkoutsByMovement), comme getLastSets (US26) ; entraînements terminés
 * et séries validées seulement.
 */
export function exerciseHistory(
  workouts: readonly Workout[],
  movementId: string,
  type: MovementType,
): ExerciseHistory {
  const realizations = listRealizations(workouts, movementId);
  const names = new Map(workouts.map((workout) => [workout.id, workout.name]));
  const sessions = realizations.map((realization) => ({
    workoutId: realization.workoutId,
    startedAt: realization.startedAt,
    workoutName: names.get(realization.workoutId) ?? '',
    sets: realization.sets,
  }));
  const lastRealization = realizations[0];
  return {
    sessions,
    lastTime: lastRealization ? bestSet([lastRealization], type) : undefined,
    best: bestSetLocation(realizations, type),
  };
}
