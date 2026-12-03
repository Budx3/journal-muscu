import type { PlannedSet, Workout, WorkoutExercise, WorkoutSet } from '../../data/schemas';
import type { SetField } from '../../lib/setFields';

export type { SetField };

/**
 * Modifications des séries d'un exercice (US25) : fonctions pures, à écrire avec `updateWorkout`.
 * Une série est repérée par son mouvement et son rang (`order`, de 0 à n − 1, sans trou).
 */

/** Valeurs grisées d'une série : la valeur prévue (routine ou ligne précédente), à défaut 0. */
export function placeholderOf(set: WorkoutSet): { load: number; reps: number } {
  return { load: set.planned?.load ?? 0, reps: set.planned?.reps ?? 0 };
}

function sortedSets(exercise: WorkoutExercise): WorkoutSet[] {
  return [...exercise.sets].sort((a, b) => a.order - b.order);
}

function changeExercise(
  workout: Workout,
  movementId: string,
  change: (sets: WorkoutSet[]) => WorkoutSet[],
): Workout {
  return {
    ...workout,
    exercises: workout.exercises.map((exercise) =>
      exercise.movementId === movementId
        ? {
            ...exercise,
            sets: change(sortedSets(exercise)).map((set, order) => ({ ...set, order })),
          }
        : exercise,
    ),
  };
}

function changeSet(
  workout: Workout,
  movementId: string,
  order: number,
  change: (set: WorkoutSet) => WorkoutSet,
): Workout {
  return changeExercise(workout, movementId, (sets) =>
    sets.map((set) => (set.order === order ? change(set) : set)),
  );
}

/**
 * Valide une série, ou annule sa validation. En validant, Kg et Reps vides reprennent la valeur
 * grisée ; le RPE vide reste vide (B1). Annuler garde les valeurs.
 */
export function toggleSet(workout: Workout, movementId: string, order: number): Workout {
  return changeSet(workout, movementId, order, (set) => {
    if (set.done) return { ...set, done: false };
    const placeholder = placeholderOf(set);
    return {
      ...set,
      load: set.load ?? placeholder.load,
      reps: set.reps ?? placeholder.reps,
      done: true,
    };
  });
}

/** La série est validée. */
export function isSetDone(workout: Workout, movementId: string, order: number): boolean {
  const exercise = workout.exercises.find((candidate) => candidate.movementId === movementId);
  return exercise?.sets.some((set) => set.order === order && set.done) ?? false;
}

/** Enregistre une valeur saisie ; `null` vide le champ (le RPE vide est absent de la série). */
export function setSetField(
  workout: Workout,
  movementId: string,
  order: number,
  field: SetField,
  value: number | null,
): Workout {
  return changeSet(workout, movementId, order, (set) => {
    if (field !== 'rpe') return { ...set, [field]: value };
    const next = { ...set };
    delete next.rpe;
    return value === null ? next : { ...next, rpe: value };
  });
}

/**
 * Ajoute une série à la fin. Ses valeurs grisées sont celles de la ligne précédente, champ par
 * champ : valeur saisie, sinon valeur grisée. Le RPE n'est pas repris (B1).
 */
export function addSet(workout: Workout, movementId: string): Workout {
  return changeExercise(workout, movementId, (sets) => {
    const previous = sets.at(-1);
    const planned: PlannedSet | undefined = previous && {
      load: previous.load ?? placeholderOf(previous).load,
      reps: previous.reps ?? placeholderOf(previous).reps,
    };
    const set: WorkoutSet = {
      order: sets.length,
      reps: null,
      load: null,
      done: false,
      ...(planned ? { planned } : {}),
    };
    return [...sets, set];
  });
}

/** Note libre de l'exercice (US27). */
export function setNote(workout: Workout, movementId: string, note: string): Workout {
  return {
    ...workout,
    exercises: workout.exercises.map((exercise) =>
      exercise.movementId === movementId ? { ...exercise, note } : exercise,
    ),
  };
}

/** Supprime une série ; les suivantes remontent d'un rang. */
export function removeSet(workout: Workout, movementId: string, order: number): Workout {
  return changeExercise(workout, movementId, (sets) => sets.filter((set) => set.order !== order));
}
