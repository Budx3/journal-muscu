/** Export de l'historique en CSV pour un tableur français (US38). Une ligne par série validée. */
import type { Movement, Workout } from '../../data/schemas';
import { localDay } from '../../lib/localDay';
import { saveFile, type Delivery, type SaveFile } from '../../platform';
import { EQUIPMENT_LABELS, MOVEMENT_TYPE_LABELS, MUSCLE_LABELS } from '../movements/labels';
import { readStoredData } from './exportJson';

export const CSV_COLUMNS = [
  'date',
  'entrainement',
  'mouvement',
  'muscle_principal',
  'type',
  'materiel',
  'serie',
  'charge_kg',
  'reps',
  'rpe',
  'poids_corps_kg',
  'note',
] as const;

/** Marque d'ordre des octets : sans elle, Excel lit le fichier UTF-8 avec des accents faux. */
const BOM = '\uFEFF';

/** Décimales avec virgule ; case vide si la valeur manque. */
function number(value: number | null | undefined): string {
  return value === null || value === undefined ? '' : String(value).replace('.', ',');
}

/** Entre guillemets si le texte contient un séparateur, un guillemet ou un retour à la ligne. */
function escape(field: string): string {
  return /[;"\r\n]/.test(field) ? `"${field.replaceAll('"', '""')}"` : field;
}

const byOrder = <T extends { order: number }>(items: readonly T[]): T[] =>
  [...items].sort((a, b) => a.order - b.order);

/** Entraînements terminés, du plus ancien au plus récent ; la note d'exercice suit chaque série. */
export function buildCsv(workouts: readonly Workout[], movements: readonly Movement[]): string {
  const byId = new Map(movements.map((movement) => [movement.id, movement]));
  const rows = workouts
    .filter((workout) => workout.status === 'termine')
    .sort((a, b) => a.startedAt.localeCompare(b.startedAt))
    .flatMap((workout) =>
      byOrder(workout.exercises).flatMap((exercise) => {
        const movement = byId.get(exercise.movementId);
        if (!movement) throw new Error(`Mouvement introuvable : ${exercise.movementId}`);
        return byOrder(exercise.sets)
          .filter((set) => set.done)
          .map((set, index) => [
            localDay(new Date(workout.startedAt)),
            workout.name,
            movement.name,
            MUSCLE_LABELS[movement.primaryMuscle],
            MOVEMENT_TYPE_LABELS[movement.type],
            EQUIPMENT_LABELS[movement.equipment],
            String(index + 1),
            number(set.load),
            number(set.reps),
            number(set.rpe),
            number(workout.bodyweightKg),
            exercise.note,
          ]);
      }),
    );
  const lines = [CSV_COLUMNS, ...rows].map((row) => row.map(escape).join(';'));
  return `${BOM}${lines.join('\r\n')}\r\n`;
}

/** N'est pas une sauvegarde complète : la date du dernier export ne change pas. */
export async function exportHistoryAsCsv(
  now: Date = new Date(),
  save: SaveFile = saveFile,
): Promise<Delivery> {
  const { workouts, movements } = await readStoredData();
  return save(
    `journal-muscu-historique-${localDay(now)}.csv`,
    buildCsv(workouts, movements),
    'text/csv',
  );
}
