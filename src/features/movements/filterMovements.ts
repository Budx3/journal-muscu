import type { Movement } from '../../data/schemas';
import { normalizeSearch } from '../../lib/search';
import { isInGroup, type MuscleGroupId } from './groups';
import { MUSCLE_LABELS } from './labels';

/**
 * Mouvements correspondant à la recherche (nom et muscles, principal ou secondaires) et au groupe
 * (muscle principal seulement). L'ordre reçu est conservé.
 */
export function filterMovements(
  movements: readonly Movement[],
  search: string,
  groupId: MuscleGroupId,
): Movement[] {
  const query = normalizeSearch(search);
  return movements.filter((movement) => {
    if (!isInGroup(movement.primaryMuscle, groupId)) return false;
    if (!query) return true;
    const muscles = [movement.primaryMuscle, ...movement.secondaryMuscles];
    return [movement.name, ...muscles.map((muscle) => MUSCLE_LABELS[muscle])].some((text) =>
      normalizeSearch(text).includes(query),
    );
  });
}
