import { newId, nowIso } from '../lib/ids';
import { db } from './db';
import { RecordNotFoundError } from './errors';
import { assertMovementsExist } from './references';
import type { Routine } from './schemas';

/** Dépôt des routines (US05). */

export type NewRoutine = Pick<Routine, 'name'> & Partial<Pick<Routine, 'exercises'>>;
export type RoutineChanges = Partial<Pick<Routine, 'name' | 'exercises'>>;

async function getOrThrow(id: string): Promise<Routine> {
  const routine = await db.routines.get(id);
  if (!routine) throw new RecordNotFoundError(`Routine introuvable : ${id}`);
  return routine;
}

export function createRoutine(input: NewRoutine): Promise<Routine> {
  return db.transaction('rw', [db.routines, db.movements], async () => {
    const exercises = input.exercises ?? [];
    await assertMovementsExist(exercises.map((exercise) => exercise.movementId));
    const now = nowIso();
    const id = newId();
    await db.routines.add({ id, name: input.name, exercises, createdAt: now, updatedAt: now });
    return getOrThrow(id);
  });
}

export function updateRoutine(id: string, changes: RoutineChanges): Promise<Routine> {
  return db.transaction('rw', [db.routines, db.movements], async () => {
    const current = await getOrThrow(id);
    const next: Routine = {
      ...current,
      ...changes,
      id: current.id,
      createdAt: current.createdAt,
      updatedAt: nowIso(),
    };
    await assertMovementsExist(next.exercises.map((exercise) => exercise.movementId));
    await db.routines.put(next);
    return getOrThrow(id);
  });
}

export function getRoutine(id: string): Promise<Routine | undefined> {
  return db.routines.get(id);
}

/** Routines dans l'ordre de création (US15) ; les dates ISO se trient comme du texte. */
export async function listRoutines(): Promise<Routine[]> {
  const routines = await db.routines.toArray();
  return routines.sort((a, b) => a.createdAt.localeCompare(b.createdAt));
}

/** Supprime une routine. Les entraînements lancés depuis elle restent intacts (copie, US23). */
export function deleteRoutine(id: string): Promise<void> {
  return db.routines.delete(id);
}
