import type { Workout } from '../../data/schemas';

/** Modifications des exercices d'un entraînement : fonctions pures, à écrire avec `updateWorkout`. */

/** Repos d'un exercice ajouté à la main : 2:00, comme sur l'écran de référence. */
export const DEFAULT_REST_SEC = 120;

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
