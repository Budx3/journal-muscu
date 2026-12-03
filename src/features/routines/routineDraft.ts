import type { Routine, RoutineExercise } from '../../data/schemas';
import { DEFAULT_REST_SEC } from '../../lib/restSteps';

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
