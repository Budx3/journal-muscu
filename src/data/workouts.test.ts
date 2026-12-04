// @vitest-environment node
import type { DBCore, Middleware } from 'dexie';
import {
  clearDatabase,
  doneSet,
  emptySet,
  plannedSet,
  T0,
  T1,
  workoutFixture,
} from '../test/dataFixtures';
import { db } from './db';
import { RecordNotFoundError, ValidationError, WorkoutInProgressError } from './errors';
import { createMovement } from './movements';
import {
  deleteWorkout,
  getInProgressWorkout,
  getLastFinishedWorkout,
  getWorkout,
  listFinishedWorkouts,
  listWorkouts,
  listWorkoutsByMovement,
  saveWorkout,
  startWorkout,
} from './workouts';

let bench: string;
let squat: string;

beforeEach(async () => {
  await clearDatabase();
  bench = (
    await createMovement({
      name: 'Développé couché',
      primaryMuscle: 'pectoraux',
      type: 'poids_libre',
    })
  ).id;
  squat = (
    await createMovement({ name: 'Squat', primaryMuscle: 'quadriceps', type: 'poids_libre' })
  ).id;
});

describe('startWorkout', () => {
  it('crée un entraînement en cours, commencé maintenant', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date(T0));
    const workout = await startWorkout({ name: 'Entraînement libre', bodyweightKg: 78 });
    vi.useRealTimers();

    expect(workout).toMatchObject({
      name: 'Entraînement libre',
      status: 'en_cours',
      startedAt: T0,
      bodyweightKg: 78,
      exercises: [],
      movementIds: [],
    });
    expect(workout.endedAt).toBeUndefined();
    expect(await getInProgressWorkout()).toEqual(workout);
  });

  it('copie des séries vides avec leurs valeurs grisées (départ depuis une routine)', async () => {
    const routineId = crypto.randomUUID();
    const workout = await startWorkout({
      name: 'Push A',
      routineId,
      exercises: [
        {
          movementId: bench,
          order: 0,
          restSec: 150,
          note: '',
          sets: [emptySet(0, plannedSet(60, 8)), emptySet(1, plannedSet(60, 8, 8))],
        },
      ],
    });

    expect(workout.routineId).toBe(routineId);
    expect(workout.movementIds).toEqual([bench]);
    expect(workout.exercises[0]?.sets[1]).toEqual({
      order: 1,
      reps: null,
      load: null,
      done: false,
      planned: { load: 60, reps: 8, rpe: 8 },
    });
  });

  it('refuse un second entraînement en cours (A5)', async () => {
    const first = await startWorkout({ name: 'Entraînement libre' });

    const error = await startWorkout({ name: 'Push A' }).catch((caught: unknown) => caught);
    expect(error).toBeInstanceOf(WorkoutInProgressError);
    expect((error as WorkoutInProgressError).inProgressId).toBe(first.id);
    expect((error as Error).message).toBe('Un entraînement est déjà en cours');
    expect(await db.workouts.count()).toBe(1);
  });

  it('ne crée qu’un seul entraînement si deux démarrages arrivent en même temps', async () => {
    const results = await Promise.allSettled([
      startWorkout({ name: 'A' }),
      startWorkout({ name: 'B' }),
    ]);
    expect(results.filter((result) => result.status === 'fulfilled')).toHaveLength(1);
    expect(await db.workouts.where('status').equals('en_cours').count()).toBe(1);
  });

  it('refuse un exercice dont le mouvement n’existe pas', async () => {
    await expect(
      startWorkout({
        name: 'Push A',
        exercises: [{ movementId: crypto.randomUUID(), order: 0, restSec: 90, note: '', sets: [] }],
      }),
    ).rejects.toBeInstanceOf(RecordNotFoundError);
    expect(await db.workouts.count()).toBe(0);
  });
});

describe('saveWorkout', () => {
  it('enregistre chaque modification de l’entraînement en cours', async () => {
    const started = await startWorkout({ name: 'Entraînement libre' });
    const saved = await saveWorkout({
      ...started,
      exercises: [
        {
          movementId: squat,
          order: 0,
          restSec: 180,
          note: 'Ceinture',
          sets: [doneSet(0, 100, 5, 8)],
        },
      ],
    });

    expect(saved.movementIds).toEqual([squat]);
    expect(await getWorkout(started.id)).toEqual(saved);
  });

  it('refuse d’écrire un second entraînement en cours, même par saveWorkout', async () => {
    await startWorkout({ name: 'Entraînement libre' });
    await expect(
      saveWorkout(workoutFixture([], { status: 'en_cours', endedAt: undefined })),
    ).rejects.toBeInstanceOf(WorkoutInProgressError);

    const done = await saveWorkout(workoutFixture([bench]));
    await expect(
      saveWorkout({ ...done, status: 'en_cours', endedAt: undefined }),
    ).rejects.toBeInstanceOf(WorkoutInProgressError);
    expect((await getWorkout(done.id))?.status).toBe('termine');
  });

  it('permet d’en démarrer un nouveau une fois le premier terminé', async () => {
    const first = await startWorkout({ name: 'Entraînement libre', startedAt: T0 });
    await saveWorkout({ ...first, status: 'termine', endedAt: T1 });

    const second = await startWorkout({ name: 'Push A' });
    expect((await getInProgressWorkout())?.id).toBe(second.id);
  });

  it('refuse un entraînement invalide et laisse la base intacte', async () => {
    const started = await startWorkout({ name: 'Entraînement libre' });
    await expect(
      saveWorkout({
        ...started,
        exercises: [
          { movementId: bench, order: 0, restSec: 90, note: '', sets: [doneSet(0, 60, 8, 11)] },
        ],
      }),
    ).rejects.toBeInstanceOf(ValidationError);
    expect(await getWorkout(started.id)).toEqual(started);
  });
});

describe('lecture', () => {
  it('liste du plus récent au plus ancien', async () => {
    await saveWorkout(
      workoutFixture([], {
        name: 'Lundi',
        startedAt: '2026-11-23T17:00:00.000Z',
        endedAt: '2026-11-23T18:00:00.000Z',
      }),
    );
    await saveWorkout(
      workoutFixture([], {
        name: 'Mercredi',
        startedAt: '2026-11-25T17:00:00.000Z',
        endedAt: '2026-11-25T18:00:00.000Z',
      }),
    );
    await saveWorkout(
      workoutFixture([], {
        name: 'Mardi',
        startedAt: '2026-11-24T17:00:00.000Z',
        endedAt: '2026-11-24T18:00:00.000Z',
      }),
    );

    expect((await listWorkouts()).map((workout) => workout.name)).toEqual([
      'Mercredi',
      'Mardi',
      'Lundi',
    ]);
  });

  it('supprime un entraînement', async () => {
    const workout = await saveWorkout(workoutFixture([bench]));
    await deleteWorkout(workout.id);
    expect(await getWorkout(workout.id)).toBeUndefined();
  });
});

describe('historique (US33)', () => {
  const finished = (name: string, day: number) =>
    workoutFixture([], {
      name,
      startedAt: `2026-11-${day}T17:00:00.000Z`,
      endedAt: `2026-11-${day}T18:00:00.000Z`,
    });

  it('liste les terminés du plus récent au plus ancien, sans l’entraînement en cours', async () => {
    await saveWorkout(finished('Lundi', 23));
    await saveWorkout(finished('Mercredi', 25));
    await saveWorkout(finished('Mardi', 24));
    await startWorkout({ name: 'En cours', startedAt: '2026-11-26T17:00:00.000Z' });

    expect((await listFinishedWorkouts()).map((workout) => workout.name)).toEqual([
      'Mercredi',
      'Mardi',
      'Lundi',
    ]);
    expect((await getLastFinishedWorkout())?.name).toBe('Mercredi');
  });

  it('aucun entraînement terminé : liste vide, pas de dernier', async () => {
    await startWorkout({ name: 'En cours' });
    expect(await listFinishedWorkouts()).toEqual([]);
    expect(await getLastFinishedWorkout()).toBeUndefined();
  });
});

describe('workouts contenant un mouvement', () => {
  it('renvoie ceux qui contiennent le mouvement, du plus récent au plus ancien', async () => {
    const old = await saveWorkout(
      workoutFixture([bench, squat], {
        startedAt: '2026-11-20T17:00:00.000Z',
        endedAt: '2026-11-20T18:00:00.000Z',
      }),
    );
    const recent = await saveWorkout(
      workoutFixture([bench], {
        startedAt: '2026-11-27T17:00:00.000Z',
        endedAt: '2026-11-27T18:00:00.000Z',
      }),
    );
    await saveWorkout(workoutFixture([squat]));

    expect((await listWorkoutsByMovement(bench)).map((workout) => workout.id)).toEqual([
      recent.id,
      old.id,
    ]);
    expect(await listWorkoutsByMovement(crypto.randomUUID())).toEqual([]);
  });

  it('utilise l’index *movementIds', async () => {
    const usedIndexes: (string | null)[] = [];
    const indexSpy: Middleware<DBCore> = {
      stack: 'dbcore',
      name: 'indexSpy',
      create(down) {
        return {
          ...down,
          table(tableName) {
            const table = down.table(tableName);
            if (tableName !== 'workouts') return table;
            return {
              ...table,
              query(req) {
                usedIndexes.push(req.query.index.name);
                return table.query(req);
              },
              openCursor(req) {
                usedIndexes.push(req.query.index.name);
                return table.openCursor(req);
              },
            };
          },
        };
      },
    };
    await saveWorkout(workoutFixture([bench]));

    db.close();
    db.use(indexSpy);
    await db.open();
    try {
      expect(await listWorkoutsByMovement(bench)).toHaveLength(1);
    } finally {
      db.close();
      db.unuse({ stack: 'dbcore', name: 'indexSpy' });
      await db.open();
    }

    expect(usedIndexes).toEqual(['movementIds']);
    expect(db.workouts.schema.idxByName.movementIds?.multi).toBe(true);
  });
});
