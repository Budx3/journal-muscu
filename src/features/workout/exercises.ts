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

/**
 * Remplace un exercice par un autre mouvement (US46). Le remplaçant garde la position, le repos et
 * la note, et le même nombre de séries, toutes vides et non validées : les valeurs prévues visaient
 * l'ancien mouvement, elles sont retirées. Un mouvement déjà présent n'est pas accepté (US20).
 */
export function replaceExercise(
  workout: Workout,
  oldMovementId: string,
  newMovementId: string,
): Workout {
  const present = (id: string) => workout.exercises.some((exercise) => exercise.movementId === id);
  if (!present(oldMovementId) || present(newMovementId)) return workout;
  return {
    ...workout,
    exercises: workout.exercises.map((exercise) =>
      exercise.movementId === oldMovementId
        ? {
            ...exercise,
            movementId: newMovementId,
            sets: exercise.sets.map(({ order }) => ({
              order,
              reps: null,
              load: null,
              done: false,
            })),
          }
        : exercise,
    ),
  };
}

/** Nombre de séries validées d'un exercice : elles seraient perdues en le retirant (US46). */
export function countValidatedSets(workout: Workout, movementId: string): number {
  const exercise = workout.exercises.find((item) => item.movementId === movementId);
  return exercise?.sets.filter((set) => set.done).length ?? 0;
}

export function hasValidatedSets(workout: Workout, movementId: string): boolean {
  return countValidatedSets(workout, movementId) > 0;
}

/** « Ses 2 séries validées seront retirées… », au singulier pour une seule (US46). */
export function lostSetsMessage(count: number): string {
  return count > 1
    ? `Ses ${count} séries validées seront retirées de l’entraînement.`
    : 'Sa série validée sera retirée de l’entraînement.';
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
