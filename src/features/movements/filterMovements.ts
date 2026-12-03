import type { Movement, MovementType } from '../../data/schemas';
import { normalizeSearch } from '../../lib/search';
import { isInGroup, type MuscleGroupId } from './groups';
import { MUSCLE_LABELS } from './labels';

/** Filtre par type : un type précis, ou tous (sélecteur d'exercice, US20). */
export type MovementTypeFilter = MovementType | 'tous';

/**
 * Mouvements correspondant à la recherche (nom et muscles, principal ou secondaires), au groupe
 * (muscle principal seulement) et au type. Les filtres se combinent ; l'ordre reçu est conservé.
 */
export function filterMovements(
  movements: readonly Movement[],
  search: string,
  groupId: MuscleGroupId,
  type: MovementTypeFilter = 'tous',
): Movement[] {
  const query = normalizeSearch(search);
  return movements.filter((movement) => {
    if (!isInGroup(movement.primaryMuscle, groupId)) return false;
    if (type !== 'tous' && movement.type !== type) return false;
    if (!query) return true;
    const muscles = [movement.primaryMuscle, ...movement.secondaryMuscles];
    return [movement.name, ...muscles.map((muscle) => MUSCLE_LABELS[muscle])].some((text) =>
      normalizeSearch(text).includes(query),
    );
  });
}
