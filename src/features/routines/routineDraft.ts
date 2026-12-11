import type { PlannedSet, Routine, RoutineExercise, Workout } from '../../data/schemas';
import { DEFAULT_REST_SEC, stepRest } from '../../lib/restSteps';
import type { SetField } from '../../lib/setFields';
import { FREE_WORKOUT_NAME } from '../workout/names';

/** Brouillon de l'éditeur de routine (US16) : fonctions pures, rien n'est écrit en base. */
export interface RoutineDraft {
  name: string;
  /** Toujours rangés : `order` vaut la position dans la liste. */
  exercises: RoutineExercise[];
}

export const EMPTY_ROUTINE_DRAFT: RoutineDraft = { name: '', exercises: [] };

/** Séries prévues d'un exercice ajouté ; « vide » s'écrit 0, la base exige des nombres. */
const DEFAULT_PLANNED_SETS = 3;

export function draftFromRoutine(routine: Routine): RoutineDraft {
  return {
    name: routine.name,
    exercises: [...routine.exercises].sort((a, b) => a.order - b.order),
  };
}

/**
 * Brouillon tiré d'un entraînement (US21), en cours ou terminé : mêmes exercices dans le même ordre,
 * repos conservés, chaque série devenue une série prévue. Une valeur saisie l'emporte sur la valeur
 * grisée, à défaut 0 (la base exige des nombres) ; le RPE suit la même règle, sinon il est absent.
 * Un entraînement terminé ne garde que ses séries validées (US31). Nom vide pour un entraînement
 * libre, à choisir avant d'enregistrer.
 */
export function draftFromWorkout(workout: Workout): RoutineDraft {
  return {
    name: workout.name === FREE_WORKOUT_NAME ? '' : workout.name,
    exercises: [...workout.exercises]
      .sort((a, b) => a.order - b.order)
      .map((exercise, order) => ({
        movementId: exercise.movementId,
        order,
        restSec: exercise.restSec,
        plannedSets: [...exercise.sets]
          .sort((a, b) => a.order - b.order)
          .map((set) => {
            const rpe = set.rpe ?? set.planned?.rpe;
            const planned: PlannedSet = {
              reps: set.reps ?? set.planned?.reps ?? 0,
              load: set.load ?? set.planned?.load ?? 0,
            };
            return rpe === undefined ? planned : { ...planned, rpe };
          }),
      })),
  };
}

/** Ajoute un exercice à la fin. Un mouvement n'apparaît qu'une fois par routine. */
export function addRoutineExercise(draft: RoutineDraft, movementId: string): RoutineDraft {
  if (draft.exercises.some((exercise) => exercise.movementId === movementId)) return draft;
  const exercise: RoutineExercise = {
    movementId,
    order: draft.exercises.length,
    restSec: DEFAULT_REST_SEC,
    plannedSets: Array.from({ length: DEFAULT_PLANNED_SETS }, () => ({ reps: 0, load: 0 })),
  };
  return { ...draft, exercises: [...draft.exercises, exercise] };
}

export function removeRoutineExercise(draft: RoutineDraft, movementId: string): RoutineDraft {
  const exercises = draft.exercises
    .filter((exercise) => exercise.movementId !== movementId)
    .map((exercise, order) => ({ ...exercise, order }));
  return { ...draft, exercises };
}

/**
 * Remplace un exercice par un autre mouvement (US46), dans le brouillon. Même position, même repos ;
 * les séries prévues gardent leur nombre et leurs répétitions, la charge passe à 0 (elle visait
 * l'ancien mouvement) et le RPE est retiré. Un mouvement déjà présent n'est pas accepté (US20).
 */
export function replaceRoutineExercise(
  draft: RoutineDraft,
  oldMovementId: string,
  newMovementId: string,
): RoutineDraft {
  const present = (id: string) => draft.exercises.some((exercise) => exercise.movementId === id);
  if (!present(oldMovementId) || present(newMovementId)) return draft;
  return changeExercise(draft, oldMovementId, (exercise) => ({
    ...exercise,
    movementId: newMovementId,
    plannedSets: exercise.plannedSets.map(({ reps }) => ({ reps, load: 0 })),
  }));
}

/** Nom donné à une routine enregistrée sans nom. */
export const UNNAMED_ROUTINE = 'Routine sans nom';

/** La routine telle qu'elle sera écrite (US19). */
export function routineToSave(draft: RoutineDraft): RoutineDraft {
  return { ...draft, name: draft.name.trim() || UNNAMED_ROUTINE };
}

/**
 * Déplace l'exercice de la position `from` à la position `to` (US17) et renumérote `order`.
 * Une position hors de la liste laisse le brouillon tel quel.
 */
export function moveRoutineExercise(draft: RoutineDraft, from: number, to: number): RoutineDraft {
  const count = draft.exercises.length;
  if (from === to || from < 0 || to < 0 || from >= count || to >= count) return draft;
  const exercises = [...draft.exercises];
  const [moved] = exercises.splice(from, 1);
  if (!moved) return draft;
  exercises.splice(to, 0, moved);
  return { ...draft, exercises: exercises.map((exercise, order) => ({ ...exercise, order })) };
}

function changeExercise(
  draft: RoutineDraft,
  movementId: string,
  change: (exercise: RoutineExercise) => RoutineExercise,
): RoutineDraft {
  return {
    ...draft,
    exercises: draft.exercises.map((exercise) =>
      exercise.movementId === movementId ? change(exercise) : exercise,
    ),
  };
}

function changeSets(
  draft: RoutineDraft,
  movementId: string,
  change: (sets: PlannedSet[]) => PlannedSet[],
): RoutineDraft {
  return changeExercise(draft, movementId, (exercise) => ({
    ...exercise,
    plannedSets: change(exercise.plannedSets),
  }));
}

/**
 * Enregistre une valeur prévue (US18). Kg et Reps vides valent 0, comme leur valeur grisée : la
 * base les exige. Un RPE vide est absent (B1).
 */
export function setPlannedSetField(
  draft: RoutineDraft,
  movementId: string,
  index: number,
  field: SetField,
  value: number | null,
): RoutineDraft {
  return changeSets(draft, movementId, (sets) =>
    sets.map((set, position) => {
      if (position !== index) return set;
      if (field !== 'rpe') return { ...set, [field]: value ?? 0 };
      const next = { ...set };
      delete next.rpe;
      return value === null ? next : { ...next, rpe: value };
    }),
  );
}

/** Ajoute une série prévue à la fin, copie de la précédente (Kg, Reps et RPE) ; sinon 0 × 0. */
export function addPlannedSet(draft: RoutineDraft, movementId: string): RoutineDraft {
  return changeSets(draft, movementId, (sets) => {
    const previous = sets.at(-1);
    return [...sets, previous ? { ...previous } : { reps: 0, load: 0 }];
  });
}

/** Supprime une série prévue ; les suivantes remontent d'un rang. */
export function removePlannedSet(
  draft: RoutineDraft,
  movementId: string,
  index: number,
): RoutineDraft {
  return changeSets(draft, movementId, (sets) => sets.filter((_, position) => position !== index));
}

/** Monte ou descend le repos d'un palier, comme pendant l'entraînement (US29). */
export function stepRoutineRest(
  draft: RoutineDraft,
  movementId: string,
  direction: 'up' | 'down',
): RoutineDraft {
  return changeExercise(draft, movementId, (exercise) => ({
    ...exercise,
    restSec: stepRest(exercise.restSec, direction),
  }));
}
