import { db } from './db';
import { RecordNotFoundError } from './errors';

/**
 * Refuse une écriture qui cite un mouvement absent de la base.
 * À appeler dans une transaction qui inclut la table movements.
 */
export async function assertMovementsExist(movementIds: Iterable<string>): Promise<void> {
  const ids = [...new Set(movementIds)];
  if (ids.length === 0) return;
  const found = await db.movements.bulkGet(ids);
  const missing = ids.filter((_, index) => found[index] === undefined);
  if (missing.length > 0) {
    throw new RecordNotFoundError(`Mouvement inconnu : ${missing.join(', ')}`);
  }
}
