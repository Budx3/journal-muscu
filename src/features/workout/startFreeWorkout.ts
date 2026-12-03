import type { WorkoutRecord } from '../../data/schemas';
import { startWorkout } from '../../data/workouts';

/**
 * Démarre un entraînement libre (US22), écrit aussitôt en base.
 * Lève WorkoutInProgressError si un entraînement est déjà en cours.
 */
export function startFreeWorkout(): Promise<WorkoutRecord> {
  return startWorkout({ name: 'Entraînement libre' });
}
