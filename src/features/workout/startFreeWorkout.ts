import type { WorkoutRecord } from '../../data/schemas';
import { getSettings } from '../../data/settings';
import { startWorkout } from '../../data/workouts';
import { FREE_WORKOUT_NAME } from './names';

/**
 * Démarre un entraînement libre (US22), écrit aussitôt en base. Le poids de corps du jour y est
 * copié (US42) : le modifier ensuite ne change pas cet entraînement.
 * Lève WorkoutInProgressError si un entraînement est déjà en cours.
 */
export async function startFreeWorkout(): Promise<WorkoutRecord> {
  const { bodyweightKg } = await getSettings();
  return startWorkout({ name: FREE_WORKOUT_NAME, bodyweightKg });
}
