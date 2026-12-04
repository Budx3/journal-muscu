import type { MovementType } from '../data/schemas';

/** Série réalisée : charge (toujours ≥ 0, B2) et répétitions. */
export interface PerformedSet {
  load: number;
  reps: number;
}

export function formatKg(kg: number): string {
  return `${kg.toLocaleString('fr-FR', { maximumFractionDigits: 2 })} kg`;
}

/**
 * Charge à afficher selon le type : « 60 kg », « +10 kg » (lest), « −15 kg » (assistance).
 * `null` quand il n'y a rien à dire (aucun lest ni assistance).
 */
export function formatLoad(load: number, type: MovementType): string | null {
  if (type === 'poids_libre') return formatKg(load);
  if (load === 0) return null;
  return `${type === 'deleste' ? '−' : '+'}${formatKg(load)}`;
}

/** Une série : « 8 × 62,5 kg », « 6 × +12,5 kg », « 12 reps ». */
export function formatSingleSet({ load, reps }: PerformedSet, type: MovementType): string {
  const loadText = formatLoad(load, type);
  if (loadText === null) return `${reps} ${reps > 1 ? 'reps' : 'rep'}`;
  return `${reps} × ${loadText}`;
}

/** Résumé d'une réalisation, séries identiques qui se suivent regroupées : « 3 × 8 à 60 kg ». */
export function summarizeSets(sets: readonly PerformedSet[], type: MovementType): string {
  const groups: { set: PerformedSet; count: number }[] = [];
  for (const set of sets) {
    const last = groups.at(-1);
    if (last && last.set.load === set.load && last.set.reps === set.reps) last.count++;
    else groups.push({ set, count: 1 });
  }
  return groups
    .map(({ set, count }) => {
      const loadText = formatLoad(set.load, type);
      return `${count} × ${set.reps}${loadText === null ? '' : ` à ${loadText}`}`;
    })
    .join(', ');
}

/** Charge et reps d'une série faite : « 60 kg × 8 », « PDC × 10 », « +10 kg × 6 », « −15 kg × 8 ». */
export function formatPerformedSet({ load, reps }: PerformedSet, type: MovementType): string {
  return `${formatLoad(load, type) ?? 'PDC'} × ${reps}`;
}

/** Série d'un entraînement passé (US34) : « 60 kg × 8 · RPE 8 » ; le RPE seulement s'il est saisi. */
export function formatSetDetail(set: PerformedSet & { rpe?: number }, type: MovementType): string {
  const performed = formatPerformedSet(set, type);
  if (set.rpe === undefined) return performed;
  return `${performed} · RPE ${set.rpe.toLocaleString('fr-FR')}`;
}
