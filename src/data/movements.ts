import { equipmentOf } from '../lib/equipment';
import { newId, nowIso } from '../lib/ids';
import { slugifyMovementName, uniqueMovementKey } from '../lib/movementKey';
import { db } from './db';
import { RecordNotFoundError } from './errors';
import type { Movement } from './schemas';

/** Dépôt des mouvements (US05). Un mouvement n'est jamais supprimé : on l'archive (A1). */

/** Sans matériel, il est déduit du nom (US45). */
export type NewMovement = Pick<Movement, 'name' | 'primaryMuscle' | 'type'> &
  Partial<Pick<Movement, 'equipment' | 'secondaryMuscles' | 'image' | 'setupNotes' | 'notes'>>;

/** Champs modifiables : ni l'id, ni la clé, ni les dates. */
export type MovementChanges = Partial<Omit<Movement, 'id' | 'key' | 'createdAt' | 'updatedAt'>>;

async function getOrThrow(id: string): Promise<Movement> {
  const movement = await db.movements.get(id);
  if (!movement) throw new RecordNotFoundError(`Mouvement introuvable : ${id}`);
  return movement;
}

/**
 * Crée un mouvement. Sa clé est générée depuis le nom (developpe-couche), avec -2, -3… si elle est
 * déjà prise, y compris par un mouvement archivé.
 */
export function createMovement(input: NewMovement): Promise<Movement> {
  return db.transaction('rw', db.movements, async () => {
    const base = slugifyMovementName(input.name);
    const takenKeys = new Set(
      (await db.movements.where('key').startsWith(base).keys()).map(String),
    );
    const now = nowIso();
    const movement: Movement = {
      id: newId(),
      key: uniqueMovementKey(base, takenKeys),
      name: input.name,
      primaryMuscle: input.primaryMuscle,
      secondaryMuscles: input.secondaryMuscles ?? [],
      type: input.type,
      equipment: input.equipment ?? equipmentOf(input.name, input.type),
      ...(input.image ? { image: input.image } : {}),
      setupNotes: input.setupNotes ?? '',
      notes: input.notes ?? '',
      archived: false,
      createdAt: now,
      updatedAt: now,
    };
    await db.movements.add(movement);
    return getOrThrow(movement.id);
  });
}

/**
 * Modifie un mouvement. La clé ne change jamais, même si le nom change (B4). Un champ facultatif
 * passé à `undefined` est retiré (ex. `{ image: undefined }` retire la photo, US14).
 */
export function updateMovement(id: string, changes: MovementChanges): Promise<Movement> {
  return db.transaction('rw', db.movements, async () => {
    const current = await getOrThrow(id);
    const next: Record<string, unknown> = {
      ...current,
      ...changes,
      id: current.id,
      key: current.key,
      createdAt: current.createdAt,
      updatedAt: nowIso(),
    };
    for (const [field, value] of Object.entries(next)) {
      if (value === undefined) delete next[field];
    }
    await db.movements.put(next as Movement);
    return getOrThrow(id);
  });
}

export function getMovement(id: string): Promise<Movement | undefined> {
  return db.movements.get(id);
}

export function getMovementByKey(key: string): Promise<Movement | undefined> {
  return db.movements.where('key').equals(key).first();
}

/** Mouvements triés par nom ; les archivés sont inclus sauf demande contraire. */
export async function listMovements(
  options: { includeArchived?: boolean } = {},
): Promise<Movement[]> {
  const { includeArchived = true } = options;
  const movements = await db.movements.toArray();
  return movements
    .filter((movement) => includeArchived || !movement.archived)
    .sort((a, b) => a.name.localeCompare(b.name, 'fr'));
}
