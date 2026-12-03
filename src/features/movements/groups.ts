import { MUSCLES, type Muscle } from '../../data/schemas';

export type MuscleGroupId = 'tous' | 'pectoraux' | 'dos' | 'epaules' | 'bras' | 'jambes' | 'abdos';

export interface MuscleGroup {
  id: MuscleGroupId;
  label: string;
  muscles: readonly Muscle[];
}

/** Groupes de filtre de la liste des mouvements (US09). */
export const MUSCLE_GROUPS: readonly MuscleGroup[] = [
  { id: 'tous', label: 'Tous', muscles: MUSCLES },
  { id: 'pectoraux', label: 'Pectoraux', muscles: ['pectoraux'] },
  { id: 'dos', label: 'Dos', muscles: ['dos'] },
  { id: 'epaules', label: 'Épaules', muscles: ['epaules'] },
  { id: 'bras', label: 'Bras', muscles: ['biceps', 'triceps'] },
  { id: 'jambes', label: 'Jambes', muscles: ['quadriceps', 'ischios', 'fessiers', 'mollets'] },
  { id: 'abdos', label: 'Abdos', muscles: ['abdos'] },
];

export function isInGroup(muscle: Muscle, groupId: MuscleGroupId): boolean {
  return MUSCLE_GROUPS.some((group) => group.id === groupId && group.muscles.includes(muscle));
}
