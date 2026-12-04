// @vitest-environment node
import { db } from '../../data/db';
import type { Workout } from '../../data/schemas';
import { listWorkouts, startWorkout, updateWorkout } from '../../data/workouts';
import {
  clearDatabase,
  doneSet,
  emptySet,
  movementFixture,
  plannedSet,
  T0,
  T1,
} from '../../test/dataFixtures';
import { finishWorkout, summarizeWorkout } from './finish';

const bench = movementFixture({ key: 'developpe-couche' });
const dips = movementFixture({ key: 'dips', name: 'Dips', type: 'poids_du_corps' });
const pullUps = movementFixture({ key: 'tractions', name: 'Tractions', type: 'leste' });

function inProgress(overrides: Partial<Workout> = {}): Workout {
  return {
    id: '7b0f4f3c-5d55-4a51-9b38-0d5f1c3a2e10',
    name: 'Push A',
    status: 'en_cours',
    startedAt: T0,
    exercises: [
      {
        movementId: bench.id,
        order: 0,
        restSec: 150,
        note: 'Bon jour',
        sets: [
          { ...doneSet(0, 60, 8), planned: plannedSet(60, 8) },
          emptySet(1, plannedSet(60, 8)),
          { ...doneSet(2, 62.5, 6, 9), planned: plannedSet(60, 8) },
        ],
      },
      {
        movementId: dips.id,
        order: 1,
        restSec: 90,
        note: '',
        sets: [{ order: 0, load: 0, reps: 10, done: false }],
      },
      { movementId: pullUps.id, order: 2, restSec: 120, note: '', sets: [doneSet(0, 10, 6)] },
    ],
    ...overrides,
  };
}

describe('finishWorkout (US31)', () => {
  it('garde les séries validées, retire les exercices vides et les valeurs grisées', () => {
    expect(finishWorkout(inProgress(), T1)).toEqual({
      ...inProgress(),
      status: 'termine',
      endedAt: T1,
      exercises: [
        {
          movementId: bench.id,
          order: 0,
          restSec: 150,
          note: 'Bon jour',
          sets: [doneSet(0, 60, 8), doneSet(1, 62.5, 6, 9)],
        },
        { movementId: pullUps.id, order: 1, restSec: 120, note: '', sets: [doneSet(0, 10, 6)] },
      ],
    });
  });

  it('la fin ne précède jamais le début (horloge du téléphone reculée)', () => {
    expect(finishWorkout(inProgress(), '2026-11-30T16:00:00.000Z').endedAt).toBe(T0);
  });
});

describe('Terminer en base (US31)', () => {
  beforeEach(async () => {
    await clearDatabase();
    await db.movements.bulkAdd([bench, dips, pullUps]);
  });

  it('le workout passe au statut termine et fait partie de l’historique', async () => {
    const started = await startWorkout({ name: 'Push A', startedAt: T0 });
    await updateWorkout(started.id, (workout) => ({
      ...workout,
      exercises: inProgress().exercises,
    }));
    await updateWorkout(started.id, (workout) => finishWorkout(workout, T1));

    const [saved] = await listWorkouts();
    expect(saved).toMatchObject({ id: started.id, status: 'termine', endedAt: T1 });
    expect(saved?.movementIds).toEqual([bench.id, pullUps.id]);
    expect(saved).not.toHaveProperty('inProgressLock');
  });
});

describe('summarizeWorkout (US31)', () => {
  const types = new Map([
    [bench.id, bench.type],
    [dips.id, dips.type],
    [pullUps.id, pullUps.type],
  ]);
  const typeOf = (id: string) => types.get(id);

  it('durée, séries validées et volume', () => {
    const workout = finishWorkout(inProgress({ bodyweightKg: 78 }), T1);
    expect(summarizeWorkout(workout, typeOf)).toEqual({
      durationMin: 65,
      sets: 3,
      volumeKg: 60 * 8 + 62.5 * 6 + (78 + 10) * 6,
    });
  });

  it('poids de corps inconnu et tractions lestées : volume non calculé', () => {
    expect(summarizeWorkout(finishWorkout(inProgress(), T1), typeOf).volumeKg).toBeNull();
  });

  it('au moins 1 minute', () => {
    const workout = finishWorkout(inProgress(), '2026-11-30T17:00:10.000Z');
    expect(summarizeWorkout(workout, typeOf).durationMin).toBe(1);
  });
});
