import type { NewMovement } from '../../data/movements';
import type { Equipment, Movement, MovementType, Muscle } from '../../data/schemas';
import { equipmentOf } from '../../lib/equipment';

/** Saisie en cours du formulaire d'un mouvement (US11, US12). */
export interface MovementDraft {
  name: string;
  primaryMuscle?: Muscle;
  secondaryMuscles: Muscle[];
  type?: MovementType;
  /**
   * Matériel choisi par l'utilisateur (US45). Tant qu'il est absent, le formulaire propose celui
   * déduit du nom (equipmentForDraft), qui suit la saisie.
   */
  equipment?: Equipment;
  setupNotes: string;
  notes: string;
  /** Photo déjà compressée (US14). */
  image?: Blob;
}

export const EMPTY_DRAFT: MovementDraft = {
  name: '',
  secondaryMuscles: [],
  setupNotes: '',
  notes: '',
};

export function draftFromMovement(movement: Movement): MovementDraft {
  const { name, primaryMuscle, secondaryMuscles, type, equipment, setupNotes, notes, image } =
    movement;
  return { name, primaryMuscle, secondaryMuscles, type, equipment, setupNotes, notes, image };
}

/**
 * Matériel affiché et enregistré : le choix de l'utilisateur, sinon la déduction depuis le nom
 * (US45). Rien tant que le nom est vide.
 */
export function equipmentForDraft(draft: MovementDraft): Equipment | undefined {
  if (draft.equipment !== undefined) return draft.equipment;
  const name = draft.name.trim();
  return name ? equipmentOf(name, draft.type) : undefined;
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

/**
 * Données à enregistrer, ou `null` tant que le nom, le muscle principal, le type ou le matériel
 * manque.
 * `image` vaut toujours une clé : `undefined` retire la photo à la modification (US14).
 */
export function toMovementInput(draft: MovementDraft) {
  const name = draft.name.trim();
  const { primaryMuscle, type, secondaryMuscles, setupNotes, notes, image } = draft;
  const equipment = equipmentForDraft(draft);
  if (!name || !primaryMuscle || !type || !equipment) return null;
  return {
    name,
    primaryMuscle,
    type,
    equipment,
    secondaryMuscles,
    setupNotes,
    notes,
    image,
  } satisfies NewMovement;
}

export type MovementInput = NonNullable<ReturnType<typeof toMovementInput>>;
