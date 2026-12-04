import type { MovementType } from '../data/schemas';

/**
 * Volume d'un entraînement (B2, US31), en kg : somme de (poids déplacé × reps) des séries validées.
 * Le poids déplacé dépend du type de mouvement ; lest et assistance sont saisis en positif :
 * - poids libre : la charge ;
 * - poids du corps : le poids de corps ;
 * - lesté : poids de corps + lest ;
 * - délesté : poids de corps − assistance, jamais négatif.
 * `null` quand le poids de corps est nécessaire et inconnu.
 */

export interface VolumeSet {
  type: MovementType;
  /** Charge saisie : charge, lest ou assistance selon le type. */
  load: number;
  reps: number;
}

/** Poids déplacé à chaque répétition ; `null` si le poids de corps manque. */
export function movedWeight(
  type: MovementType,
  load: number,
  bodyweightKg: number | undefined,
): number | null {
  if (type === 'poids_libre') return load;
  if (bodyweightKg === undefined) return null;
  if (type === 'poids_du_corps') return bodyweightKg;
  if (type === 'leste') return bodyweightKg + load;
  return Math.max(0, bodyweightKg - load);
}

/** Volume d'une série ; `null` si le poids de corps manque. */
export function setVolume(set: VolumeSet, bodyweightKg: number | undefined): number | null {
  const weight = movedWeight(set.type, set.load, bodyweightKg);
  return weight === null ? null : weight * set.reps;
}

/** Volume total ; `null` dès qu'une série demande le poids de corps et qu'il est inconnu. */
export function totalVolume(sets: readonly VolumeSet[], bodyweightKg: number | undefined) {
  let total = 0;
  for (const set of sets) {
    const volume = setVolume(set, bodyweightKg);
    if (volume === null) return null;
    total += volume;
  }
  return total;
}

const KG = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 0 });

/** Volume affiché : « 1 440 » (espace des milliers), « — » s'il n'est pas calculé. */
export function formatVolume(volumeKg: number | null): string {
  return volumeKg === null ? '—' : KG.format(Math.round(volumeKg));
}
