import type { NewMovement } from '../../data/movements';
import type { Movement, MovementType, Muscle } from '../../data/schemas';

/** Saisie en cours du formulaire d'un mouvement (US11, US12). */
export interface MovementDraft {
  name: string;
  primaryMuscle?: Muscle;
  secondaryMuscles: Muscle[];
  type?: MovementType;
  setupNotes: string;
  notes: string;
}

export const EMPTY_DRAFT: MovementDraft = {
  name: '',
  secondaryMuscles: [],
  setupNotes: '',
  notes: '',
};

export function draftFromMovement(movement: Movement): MovementDraft {
  const { name, primaryMuscle, secondaryMuscles, type, setupNotes, notes } = movement;
  return { name, primaryMuscle, secondaryMuscles, type, setupNotes, notes };
}

/** Choisit le muscle principal, qui ne peut pas rester aussi secondaire. */
export function choosePrimary(draft: MovementDraft, muscle: Muscle): MovementDraft {
  return {
    ...draft,
    primaryMuscle: muscle,
    secondaryMuscles: draft.secondaryMuscles.filter((other) => other !== muscle),
  };
}

export function toggleSecondary(draft: MovementDraft, muscle: Muscle): MovementDraft {
  if (muscle === draft.primaryMuscle) return draft;
  const secondaryMuscles = draft.secondaryMuscles.includes(muscle)
    ? draft.secondaryMuscles.filter((other) => other !== muscle)
    : [...draft.secondaryMuscles, muscle];
  return { ...draft, secondaryMuscles };
}

/** Données à enregistrer, ou `null` tant que le nom, le muscle principal ou le type manque. */
export function toMovementInput(draft: MovementDraft) {
  const name = draft.name.trim();
  const { primaryMuscle, type, secondaryMuscles, setupNotes, notes } = draft;
  if (!name || !primaryMuscle || !type) return null;
  return { name, primaryMuscle, type, secondaryMuscles, setupNotes, notes } satisfies NewMovement;
}

export type MovementInput = NonNullable<ReturnType<typeof toMovementInput>>;
