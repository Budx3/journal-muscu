import type { Equipment, Movement, MovementType, Muscle } from '../../data/schemas';

/** Libellés français des codes stockés en base (B4). */
export const MUSCLE_LABELS: Record<Muscle, string> = {
  pectoraux: 'Pectoraux',
  dos: 'Dos',
  epaules: 'Épaules',
  biceps: 'Biceps',
  triceps: 'Triceps',
  quadriceps: 'Quadriceps',
  ischios: 'Ischios',
  fessiers: 'Fessiers',
  mollets: 'Mollets',
  abdos: 'Abdos',
};

export const MOVEMENT_TYPE_LABELS: Record<MovementType, string> = {
  poids_libre: 'Poids libre',
  poids_du_corps: 'Poids du corps',
  leste: 'Lesté',
  deleste: 'Délesté',
};

export const EQUIPMENT_LABELS: Record<Equipment, string> = {
  barre: 'Barre',
  halteres: 'Haltères',
  kettlebell: 'Kettlebell',
  poulie: 'Poulie',
  machine: 'Machine',
  poids_du_corps: 'Poids du corps',
  autre: 'Autre',
};

/**
 * Ligne sous le nom d'un mouvement (US45) : « Pectoraux · Haltères ». Le type n'est ajouté que
 * s'il change la charge : « Pectoraux · Poids du corps · Lesté ».
 */
export function movementSubtitle(
  movement: Pick<Movement, 'primaryMuscle' | 'equipment' | 'type'>,
): string {
  const parts = [MUSCLE_LABELS[movement.primaryMuscle], EQUIPMENT_LABELS[movement.equipment]];
  if (movement.type === 'leste' || movement.type === 'deleste') {
    parts.push(MOVEMENT_TYPE_LABELS[movement.type]);
  }
  return parts.join(' · ');
}
