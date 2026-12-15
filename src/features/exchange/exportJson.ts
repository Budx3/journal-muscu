/** Export de toutes les données au format d'échange JSON v1 (US37). */
import { db } from '../../data/db';
import { exchangeFileSchema, EXCHANGE_FORMAT, EXCHANGE_VERSION } from '../../data/exchangeSchemas';
import type { ExchangeFile } from '../../data/exchangeSchemas';
import type { Movement, PlannedSet, Routine, Workout } from '../../data/schemas';
import { updateSettings } from '../../data/settings';
import { localDay } from '../../lib/localDay';
import { saveFile, type Delivery, type SaveFile } from '../../platform';

export interface StoredData {
  movements: Movement[];
  routines: Routine[];
  workouts: Workout[];
}

/** Lecture des trois tables dans une même transaction : une image cohérente de la base. */
export function readStoredData(): Promise<StoredData> {
  return db.transaction('r', [db.movements, db.routines, db.workouts], async () => ({
    movements: await db.movements.orderBy('key').toArray(),
    routines: await db.routines.toArray(),
    workouts: await db.workouts.toArray(),
  }));
}

const byOrder = <T extends { order: number }>(items: readonly T[]): T[] =>
  [...items].sort((a, b) => a.order - b.order);

function toSet(set: { reps: number | null; load: number | null; rpe?: number }) {
  // Un entraînement terminé n'a que des séries validées : le schéma du fichier refuserait null.
  return {
    reps: set.reps,
    load: set.load,
    ...(set.rpe === undefined ? {} : { rpe: set.rpe }),
  } as PlannedSet;
}

/**
 * Convertit les données de la base en fichier d'échange : ids remplacés par les clés de mouvement,
 * entraînements terminés seulement, ni photo ni champ calculé. Le résultat est validé par le schéma
 * de l'import : on ne livre jamais une sauvegarde qui ne pourrait pas être relue.
 */
export function buildExportFile(data: StoredData, exportedAt: string): ExchangeFile {
  const keys = new Map(data.movements.map((movement) => [movement.id, movement.key]));
  const keyOf = (movementId: string): string => {
    const key = keys.get(movementId);
    if (key === undefined) throw new Error(`Mouvement introuvable : ${movementId}`);
    return key;
  };

  return exchangeFileSchema.parse({
    format: EXCHANGE_FORMAT,
    version: EXCHANGE_VERSION,
    exportedAt,
    movements: data.movements.map((movement) => ({
      key: movement.key,
      name: movement.name,
      primaryMuscle: movement.primaryMuscle,
      secondaryMuscles: movement.secondaryMuscles,
      type: movement.type,
      equipment: movement.equipment,
      setupNotes: movement.setupNotes,
      notes: movement.notes,
      archived: movement.archived,
    })),
    routines: [...data.routines]
      .sort((a, b) => a.createdAt.localeCompare(b.createdAt))
      .map((routine) => ({
        name: routine.name,
        exercises: byOrder(routine.exercises).map((exercise) => ({
          movementKey: keyOf(exercise.movementId),
          restSec: exercise.restSec,
          plannedSets: exercise.plannedSets,
        })),
      })),
    workouts: data.workouts
      .filter((workout) => workout.status === 'termine')
      .sort((a, b) => a.startedAt.localeCompare(b.startedAt))
      .map((workout) => ({
        name: workout.name,
        startedAt: workout.startedAt,
        endedAt: workout.endedAt,
        ...(workout.bodyweightKg === undefined ? {} : { bodyweightKg: workout.bodyweightKg }),
        exercises: byOrder(workout.exercises).map((exercise) => ({
          movementKey: keyOf(exercise.movementId),
          restSec: exercise.restSec,
          note: exercise.note,
          sets: byOrder(exercise.sets).map(toSet),
        })),
      })),
  });
}

/**
 * Exporte tout et note la date de sauvegarde, sauf si le partage est annulé. Le contenu est
 * construit ici ; la plateforme (web ou app native, US52) ne fait que l'écrire.
 */
export async function exportAllAsJson(
  now: Date = new Date(),
  save: SaveFile = saveFile,
): Promise<Delivery> {
  const exportedAt = now.toISOString();
  const file = buildExportFile(await readStoredData(), exportedAt);
  const delivery = await save(
    `journal-muscu-${localDay(now)}.json`,
    JSON.stringify(file, null, 2),
    'application/json',
  );
  if (delivery !== 'annule') await updateSettings({ lastExportAt: exportedAt });
  return delivery;
}
