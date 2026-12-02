import type { DBCore, DBCoreTransaction, Middleware } from 'dexie';
import type { z } from 'zod';
import { ValidationError } from './errors';
import { movementSchema, routineSchema, settingsSchema, workoutSchema } from './schemas';

/**
 * Garde d'écriture (US05) : intermédiaire Dexie par lequel passe toute écriture, quel que soit le
 * code appelant (add, put, bulkAdd, bulkPut, update, modify, upsert…).
 *
 * - Chaque objet écrit est validé par son schéma Zod ; un objet invalide fait échouer l'écriture
 *   avec une ValidationError lisible, et rien n'est écrit.
 * - Pour workouts, movementIds est recalculé depuis les exercices : l'index *movementIds ne peut
 *   pas diverger du contenu.
 *
 * Les règles qui demandent de lire d'autres lignes (un seul en cours, clé unique, mouvements
 * existants) sont dans les dépôts, dans une transaction.
 */

const SCHEMAS: Readonly<Record<string, z.ZodType>> = {
  movements: movementSchema,
  routines: routineSchema,
  workouts: workoutSchema,
  settings: settingsSchema,
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

/** Identifiants des mouvements cités, sans doublon, dans l'ordre des exercices. */
export function deriveMovementIds(exercises: unknown): string[] {
  if (!Array.isArray(exercises)) return [];
  const ids = new Set<string>();
  for (const exercise of exercises) {
    if (isRecord(exercise) && typeof exercise.movementId === 'string') ids.add(exercise.movementId);
  }
  return [...ids];
}

/** Valide (si demandé) puis met en forme l'objet tel qu'il sera stocké. */
export function prepareRecord(table: string, value: unknown, validate = true): unknown {
  const schema = SCHEMAS[table];
  if (!schema) return value;

  let input = value;
  if (table === 'workouts' && isRecord(value)) {
    // Champ calculé : on ignore ce que l'appelant fournit et on le recalcule après validation.
    const copy = { ...value };
    delete copy.movementIds;
    input = copy;
  }

  let output = input;
  if (validate) {
    const result = schema.safeParse(input);
    if (!result.success) throw new ValidationError(table, result.error);
    output = result.data;
  }

  if (table === 'workouts' && isRecord(output)) {
    return { ...output, movementIds: deriveMovementIds(output.exercises) };
  }
  return output;
}

/** Vrai pendant une migration : les données peuvent y avoir une forme intermédiaire. */
function isUpgradeTransaction(trans: DBCoreTransaction): boolean {
  // Avec IndexedDB, la transaction du niveau DBCore est l'IDBTransaction native.
  return (trans as unknown as Partial<IDBTransaction>).mode === 'versionchange';
}

export const writeGuard: Middleware<DBCore> = {
  stack: 'dbcore',
  name: 'writeGuard',
  create(down) {
    return {
      ...down,
      table(tableName) {
        const table = down.table(tableName);
        if (!(tableName in SCHEMAS)) return table;
        return {
          ...table,
          mutate(req) {
            if (req.type !== 'add' && req.type !== 'put') return table.mutate(req);
            try {
              const validate = !isUpgradeTransaction(req.trans);
              const values = req.values.map((value) => prepareRecord(tableName, value, validate));
              return table.mutate({ ...req, values });
            } catch (error) {
              return Promise.reject(error);
            }
          },
        };
      },
    };
  },
};
