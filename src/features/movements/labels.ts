import type { MovementType, Muscle } from '../../data/schemas';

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
