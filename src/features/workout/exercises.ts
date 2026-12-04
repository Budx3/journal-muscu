import type { Workout } from '../../data/schemas';
import { DEFAULT_REST_SEC, stepRest } from '../../lib/restSteps';

/** Modifications des exercices d'un entraînement : fonctions pures, à écrire avec `updateWorkout`. */

/** Ajoute un exercice à la fin, avec une série vide. Un mouvement n'apparaît qu'une fois. */
export function addExercise(workout: Workout, movementId: string): Workout {
  if (workout.exercises.some((exercise) => exercise.movementId === movementId)) return workout;
  const exercise = {
    movementId,
    order: workout.exercises.length,
    restSec: DEFAULT_REST_SEC,
    note: '',
    sets: [{ order: 0, reps: null, load: null, done: false }],
  };
  return { ...workout, exercises: [...workout.exercises, exercise] };
}

export function removeExercise(workout: Workout, movementId: string): Workout {
  const exercises = workout.exercises
    .filter((exercise) => exercise.movementId !== movementId)
    .map((exercise, order) => ({ ...exercise, order }));
  return { ...workout, exercises };
}

export function hasValidatedSets(workout: Workout, movementId: string): boolean {
  return workout.exercises.some(
    (exercise) => exercise.movementId === movementId && exercise.sets.some((set) => set.done),
  );
}

/** Au moins une série validée dans tout l'entraînement (Terminer, US24). */
export function hasAnyValidatedSet(workout: Workout): boolean {
  return workout.exercises.some((exercise) => exercise.sets.some((set) => set.done));
}

/**
 * Règle le repos d'un exercice d'un palier (US29), à partir de la valeur en base : deux appuis
 * rapides comptent deux paliers. Seul l'entraînement change, jamais la routine d'origine.
 */
export function stepExerciseRest(
  workout: Workout,
  movementId: string,
  direction: 'up' | 'down',
): Workout {
  return {
    ...workout,
    exercises: workout.exercises.map((exercise) =>
      exercise.movementId === movementId
        ? { ...exercise, restSec: stepRest(exercise.restSec, direction) }
        : exercise,
    ),
  };
}
