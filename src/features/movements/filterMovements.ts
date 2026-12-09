import type { Equipment, Movement } from '../../data/schemas';
import { normalizeSearch } from '../../lib/search';
import { isInGroup, type MuscleGroupId } from './groups';
import { EQUIPMENT_LABELS, MUSCLE_LABELS } from './labels';

/** Filtre par matériel : un matériel précis, ou tous (sélecteur d'exercice, US20 puis US45). */
export type EquipmentFilter = Equipment | 'tous';

/**
 * Mouvements correspondant à la recherche (nom, muscles principal ou secondaires, libellé du
 * matériel), au groupe (muscle principal seulement) et au matériel. Les filtres se combinent ;
 * l'ordre reçu est conservé.
 */
export function filterMovements(
  movements: readonly Movement[],
  search: string,
  groupId: MuscleGroupId,
  equipment: EquipmentFilter = 'tous',
): Movement[] {
  const query = normalizeSearch(search);
  return movements.filter((movement) => {
    if (!isInGroup(movement.primaryMuscle, groupId)) return false;
    if (equipment !== 'tous' && movement.equipment !== equipment) return false;
    if (!query) return true;
    const muscles = [movement.primaryMuscle, ...movement.secondaryMuscles];
    return [
      movement.name,
      ...muscles.map((muscle) => MUSCLE_LABELS[muscle]),
      // « poulie » trouve les mouvements à la poulie, même sans le mot dans le nom.
      EQUIPMENT_LABELS[movement.equipment],
    ].some((text) => normalizeSearch(text).includes(query));
  });
}
