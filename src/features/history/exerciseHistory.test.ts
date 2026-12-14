import type { WorkoutSet } from '../../data/schemas';
import { newId } from '../../lib/ids';
import { doneSet, emptySet, workoutFixture } from '../../test/dataFixtures';
import { exerciseHistory } from './exerciseHistory';

const MOVEMENT = newId();

function workout(
  day: number,
  sets: WorkoutSet[],
  overrides: Parameters<typeof workoutFixture>[1] = {},
) {
  const base = workoutFixture([MOVEMENT], {
    startedAt: `2026-11-${day}T17:00:00.000Z`,
    endedAt: `2026-11-${day}T18:00:00.000Z`,
    ...overrides,
  });
  return {
    ...base,
    exercises: base.exercises.map((exercise) => ({ ...exercise, sets })),
  };
}

describe('exerciseHistory', () => {
  it('liste les séances du plus récent au plus ancien, avec le nom de séance', () => {
    const w1 = workout(14, [doneSet(0, 60, 8)], { name: 'Push A' });
    const w2 = workout(26, [doneSet(0, 62.5, 8)], { name: 'Entraînement libre' });
    const history = exerciseHistory([w1, w2], MOVEMENT, 'poids_libre');
    expect(history.sessions.map((s) => [s.workoutName, s.sets])).toEqual([
      ['Entraînement libre', [{ load: 62.5, reps: 8 }]],
      ['Push A', [{ load: 60, reps: 8 }]],
    ]);
  });

  it('ignore les séries non validées et les séances sans série validée de ce mouvement', () => {
    const empty = workout(10, [emptySet(0)]);
    const history = exerciseHistory([empty], MOVEMENT, 'poids_libre');
    expect(history.sessions).toEqual([]);
    expect(history.lastTime).toBeUndefined();
    expect(history.best).toBeUndefined();
  });

  it('aucune séance : état vide', () => {
    const history = exerciseHistory([], MOVEMENT, 'poids_libre');
    expect(history.sessions).toEqual([]);
    expect(history.lastTime).toBeUndefined();
    expect(history.best).toBeUndefined();
  });

  it('dernière fois : meilleure série de la dernière séance seulement', () => {
    const last = workout(26, [doneSet(0, 60, 8), doneSet(1, 60, 10)]);
    const older = workout(14, [doneSet(0, 80, 5)]);
    const history = exerciseHistory([last, older], MOVEMENT, 'poids_libre');
    expect(history.lastTime).toEqual({ load: 60, reps: 10 });
  });

  it('meilleure charge : sur tout l’historique, avec la séance où elle a été faite', () => {
    const last = workout(26, [doneSet(0, 60, 8)]);
    const older = workout(14, [doneSet(0, 80, 5)]);
    const history = exerciseHistory([last, older], MOVEMENT, 'poids_libre');
    expect(history.best).toEqual({ workoutId: older.id, set: { load: 80, reps: 5 } });
  });

  it('poids du corps : dernière fois et meilleure charge suivent le plus de reps', () => {
    const w = workout(26, [doneSet(0, 0, 10), doneSet(1, 0, 12)]);
    const history = exerciseHistory([w], MOVEMENT, 'poids_du_corps');
    expect(history.lastTime).toEqual({ load: 0, reps: 12 });
    expect(history.best?.set).toEqual({ load: 0, reps: 12 });
  });
});
