// @vitest-environment node
import { db } from '../../data/db';
import { WorkoutInProgressError } from '../../data/errors';
import { updateRoutine } from '../../data/routines';
import { updateSettings } from '../../data/settings';
import { getInProgressWorkout } from '../../data/workouts';
import {
  clearDatabase,
  emptySet,
  movementFixture,
  plannedSet,
  routineFixture,
} from '../../test/dataFixtures';
import { exercisesFromRoutine, startRoutineWorkout } from './startRoutineWorkout';

const bench = movementFixture({ key: 'developpe-couche', name: 'Développé couché' });
const press = movementFixture({ key: 'developpe-militaire', name: 'Développé militaire' });
const dips = movementFixture({ key: 'dips', name: 'Dips', type: 'poids_du_corps' });

const pushA = routineFixture(bench.id, {
  name: 'Push A',
  exercises: [
    { movementId: bench.id, order: 0, restSec: 150, plannedSets: [plannedSet(60, 8, 8)] },
    {
      movementId: press.id,
      order: 1,
      restSec: 120,
      plannedSets: [plannedSet(40, 10), plannedSet(40, 10)],
    },
    { movementId: dips.id, order: 2, restSec: 90, plannedSets: [plannedSet(0, 12)] },
  ],
});

beforeEach(async () => {
  await clearDatabase();
  await db.movements.bulkAdd([bench, press, dips]);
  await db.routines.add(pushA);
});

describe('exercisesFromRoutine (US23)', () => {
  it('copie les exercices dans l’ordre, chaque série prévue en série vide grisée, repos compris', () => {
    expect(exercisesFromRoutine(pushA)).toEqual([
      {
        movementId: bench.id,
        order: 0,
        restSec: 150,
        note: '',
        sets: [emptySet(0, plannedSet(60, 8, 8))],
      },
      {
        movementId: press.id,
        order: 1,
        restSec: 120,
        note: '',
        sets: [emptySet(0, plannedSet(40, 10)), emptySet(1, plannedSet(40, 10))],
      },
      {
        movementId: dips.id,
        order: 2,
        restSec: 90,
        note: '',
        sets: [emptySet(0, plannedSet(0, 12))],
      },
    ]);
  });

  it('suit le rang des exercices, pas leur place dans le tableau', () => {
    const shuffled = { ...pushA, exercises: [...pushA.exercises].reverse() };
    expect(exercisesFromRoutine(shuffled).map((exercise) => exercise.movementId)).toEqual([
      bench.id,
      press.id,
      dips.id,
    ]);
  });

  it('un exercice sans série prévue reçoit une série vide', () => {
    const routine = routineFixture(bench.id, {
      exercises: [{ movementId: bench.id, order: 0, restSec: 120, plannedSets: [] }],
    });
    expect(exercisesFromRoutine(routine)[0]?.sets).toEqual([emptySet(0)]);
  });
});

describe('startRoutineWorkout (US23)', () => {
  it('démarre un entraînement en cours nommé comme la routine, avec son routineId', async () => {
    await updateSettings({ bodyweightKg: 78 });
    await startRoutineWorkout(pushA.id);
    const workout = await getInProgressWorkout();
    expect(workout).toMatchObject({
      name: 'Push A',
      routineId: pushA.id,
      status: 'en_cours',
      bodyweightKg: 78,
    });
    expect(workout?.exercises).toHaveLength(3);
    expect(workout?.exercises.map((exercise) => exercise.sets.length)).toEqual([1, 2, 1]);
  });

  it('modifier la routine ensuite ne change pas l’entraînement en cours', async () => {
    await startRoutineWorkout(pushA.id);
    const before = await getInProgressWorkout();
    await updateRoutine(pushA.id, {
      name: 'Push B',
      exercises: [
        { movementId: bench.id, order: 0, restSec: 60, plannedSets: [plannedSet(100, 1)] },
      ],
    });
    expect(await getInProgressWorkout()).toEqual(before);
  });

  it('reporté de US13 : un mouvement désactivé est copié comme les autres', async () => {
    await db.movements.update(press.id, { archived: true });
    await startRoutineWorkout(pushA.id);
    const workout = await getInProgressWorkout();
    expect(workout?.exercises.map((exercise) => exercise.movementId)).toEqual([
      bench.id,
      press.id,
      dips.id,
    ]);
    expect(workout?.exercises[1]?.sets).toEqual([
      emptySet(0, plannedSet(40, 10)),
      emptySet(1, plannedSet(40, 10)),
    ]);
  });

  it('refuse un second entraînement en cours', async () => {
    await startRoutineWorkout(pushA.id);
    await expect(startRoutineWorkout(pushA.id)).rejects.toThrow(WorkoutInProgressError);
    expect(await db.workouts.count()).toBe(1);
  });
});
