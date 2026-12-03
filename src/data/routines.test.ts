// @vitest-environment node
import { clearDatabase, plannedSet, routineFixture, T0, T1 } from '../test/dataFixtures';
import { db } from './db';
import { RecordNotFoundError, ValidationError } from './errors';
import { createMovement } from './movements';
import { createRoutine, deleteRoutine, getRoutine, listRoutines, updateRoutine } from './routines';
import type { RoutineExercise } from './schemas';

beforeEach(clearDatabase);

async function benchId(): Promise<string> {
  return (
    await createMovement({
      name: 'Développé couché',
      primaryMuscle: 'pectoraux',
      type: 'poids_libre',
    })
  ).id;
}

function exercise(movementId: string, overrides: Partial<RoutineExercise> = {}): RoutineExercise {
  return {
    movementId,
    order: 0,
    restSec: 150,
    plannedSets: [plannedSet(60, 8), plannedSet(60, 8), plannedSet(60, 8)],
    ...overrides,
  };
}

describe('routines', () => {
  it('crée une routine avec ses séries prévues (RPE facultatif) et son repos en secondes', async () => {
    const movementId = await benchId();
    const routine = await createRoutine({ name: 'Push A', exercises: [exercise(movementId)] });

    expect(routine.exercises[0]?.plannedSets).toEqual([
      { load: 60, reps: 8 },
      { load: 60, reps: 8 },
      { load: 60, reps: 8 },
    ]);
    expect(routine.exercises[0]?.restSec).toBe(150);
    expect(await getRoutine(routine.id)).toEqual(routine);
  });

  it('crée une routine vide', async () => {
    const routine = await createRoutine({ name: 'Jambes' });
    expect(routine.exercises).toEqual([]);
  });

  it('refuse une routine qui cite un mouvement inconnu', async () => {
    const unknown = crypto.randomUUID();
    await expect(
      createRoutine({ name: 'Push A', exercises: [exercise(unknown)] }),
    ).rejects.toBeInstanceOf(RecordNotFoundError);
    expect(await db.routines.count()).toBe(0);
  });

  it('refuse un repos au-delà de 600 s', async () => {
    const movementId = await benchId();
    await expect(
      createRoutine({ name: 'Push A', exercises: [exercise(movementId, { restSec: 900 })] }),
    ).rejects.toThrow(/exercises\[0\]\.restSec/);
  });

  it('modifie le nom et les exercices en gardant la date de création', async () => {
    const movementId = await benchId();
    const created = await createRoutine({ name: 'Push A' });
    const updated = await updateRoutine(created.id, {
      name: 'Push B',
      exercises: [exercise(movementId, { plannedSets: [plannedSet(62.5, 6, 8.5)] })],
    });

    expect(updated.name).toBe('Push B');
    expect(updated.exercises[0]?.plannedSets).toEqual([{ load: 62.5, reps: 6, rpe: 8.5 }]);
    expect(updated.createdAt).toBe(created.createdAt);
  });

  it('refuse une modification invalide et laisse la routine intacte', async () => {
    const created = await createRoutine({ name: 'Push A' });
    await expect(updateRoutine(created.id, { name: '' })).rejects.toBeInstanceOf(ValidationError);
    expect(await getRoutine(created.id)).toEqual(created);
  });

  it('liste dans l’ordre de création et supprime', async () => {
    const movementId = await benchId();
    // Ni l'ordre alphabétique, ni l'ordre d'écriture : seule la date de création compte.
    const later = routineFixture(movementId, { name: 'Bras', createdAt: T1 });
    const first = routineFixture(movementId, { name: 'Pull', createdAt: T0 });
    await db.routines.bulkAdd([later, first]);
    expect((await listRoutines()).map((routine) => routine.name)).toEqual(['Pull', 'Bras']);

    await deleteRoutine(first.id);
    expect((await listRoutines()).map((routine) => routine.name)).toEqual(['Bras']);
  });
});
