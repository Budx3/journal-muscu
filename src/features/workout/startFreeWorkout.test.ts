// @vitest-environment node
import { db } from '../../data/db';
import { WorkoutInProgressError } from '../../data/errors';
import { createMovement } from '../../data/movements';
import { getInProgressWorkout, updateWorkout } from '../../data/workouts';
import { clearDatabase, T0 } from '../../test/dataFixtures';
import { addExercise } from './exercises';
import { startFreeWorkout } from './startFreeWorkout';

beforeEach(clearDatabase);
afterEach(() => {
  vi.useRealTimers();
});

describe('startFreeWorkout (US22)', () => {
  it('écrit en base un entraînement libre en cours, commencé maintenant', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date(T0));
    await startFreeWorkout();
    vi.useRealTimers();

    expect(await getInProgressWorkout()).toMatchObject({
      name: 'Entraînement libre',
      status: 'en_cours',
      startedAt: T0,
      exercises: [],
    });
  });

  it('refuse un second entraînement en cours', async () => {
    await startFreeWorkout();
    await expect(startFreeWorkout()).rejects.toThrow(WorkoutInProgressError);
    expect(await db.workouts.count()).toBe(1);
  });

  it('deux modifications lancées en même temps sont toutes les deux gardées', async () => {
    const bench = await createMovement({
      name: 'Développé couché',
      primaryMuscle: 'pectoraux',
      type: 'poids_libre',
    });
    const squat = await createMovement({
      name: 'Squat',
      primaryMuscle: 'quadriceps',
      type: 'poids_libre',
    });
    const { id } = await startFreeWorkout();

    await Promise.all([
      updateWorkout(id, (workout) => addExercise(workout, bench.id)),
      updateWorkout(id, (workout) => addExercise(workout, squat.id)),
    ]);

    expect((await getInProgressWorkout())?.movementIds).toEqual([bench.id, squat.id]);
  });
});
