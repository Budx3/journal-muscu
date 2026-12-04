import { RecordNotFoundError } from '../../data/errors';
import { getRoutine } from '../../data/routines';
import type { Routine, WorkoutExercise, WorkoutRecord } from '../../data/schemas';
import { getSettings } from '../../data/settings';
import { startWorkout } from '../../data/workouts';

/**
 * Exercices d'un entraînement lancé depuis une routine (US23) : copie complète, sans lien vivant.
 * Chaque série prévue devient une série vide dont les valeurs prévues sont grisées (US25) ; les
 * repos sont copiés. Un exercice sans série prévue reçoit une série vide, comme un ajout à la main.
 * Les mouvements désactivés sont copiés comme les autres.
 */
export function exercisesFromRoutine(routine: Routine): WorkoutExercise[] {
  return [...routine.exercises]
    .sort((a, b) => a.order - b.order)
    .map((exercise, order) => ({
      movementId: exercise.movementId,
      order,
      restSec: exercise.restSec,
      note: '',
      sets:
        exercise.plannedSets.length === 0
          ? [{ order: 0, reps: null, load: null, done: false }]
          : exercise.plannedSets.map((planned, setOrder) => ({
              order: setOrder,
              reps: null,
              load: null,
              done: false,
              planned: { ...planned },
            })),
    }));
}

/**
 * Démarre un entraînement depuis une routine (US23), écrit aussitôt en base : nom et routineId de
 * la routine, poids de corps du jour copié (US42).
 * Lève WorkoutInProgressError si un entraînement est déjà en cours.
 */
export async function startRoutineWorkout(routineId: string): Promise<WorkoutRecord> {
  const routine = await getRoutine(routineId);
  if (!routine) throw new RecordNotFoundError(`Routine introuvable : ${routineId}`);
  const { bodyweightKg } = await getSettings();
  return startWorkout({
    name: routine.name,
    routineId: routine.id,
    bodyweightKg,
    exercises: exercisesFromRoutine(routine),
  });
}
