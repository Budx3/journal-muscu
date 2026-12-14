import { doneSet, emptySet, workoutFixture } from '../../test/dataFixtures';
import { newId } from '../../lib/ids';
import type { WorkoutSet } from '../../data/schemas';
import { bestSet, bestSetLocation, listRealizations } from './history';

const MOVEMENT = newId();

function workout(day: number, sets: WorkoutSet[], status: 'termine' | 'en_cours' = 'termine') {
  const base = workoutFixture([MOVEMENT], {
    startedAt: `2026-11-${day}T17:00:00.000Z`,
    endedAt: `2026-11-${day}T18:00:00.000Z`,
  });
  return {
    ...base,
    status,
    exercises: base.exercises.map((exercise) => ({ ...exercise, sets })),
  };
}

const realizationsOf = (sets: WorkoutSet[]) => listRealizations([workout(10, sets)], MOVEMENT);

describe('listRealizations', () => {
  it('la plus récente en premier', () => {
    const list = listRealizations(
      [workout(14, [doneSet(0, 60, 8)]), workout(26, [doneSet(0, 62.5, 8)])],
      MOVEMENT,
    );
    expect(list.map((r) => r.startedAt.slice(8, 10))).toEqual(['26', '14']);
  });

  it('ignore l’entraînement en cours, les séries non validées et les autres mouvements', () => {
    const running = workout(28, [doneSet(0, 100, 5)], 'en_cours');
    expect(listRealizations([running], MOVEMENT)).toEqual([]);
    expect(realizationsOf([emptySet(0)])).toEqual([]);
    expect(listRealizations([workout(10, [doneSet(0, 60, 8)])], newId())).toEqual([]);
  });

  it('réunit un mouvement présent deux fois dans le même entraînement', () => {
    const base = workoutFixture([MOVEMENT, MOVEMENT]);
    const [realization, ...others] = listRealizations([base], MOVEMENT);
    expect(others).toEqual([]);
    expect(realization?.sets).toHaveLength(2);
  });
});

describe('bestSet', () => {
  it('la plus grande charge, même avec moins de reps', () => {
    const list = realizationsOf([doneSet(0, 60, 12), doneSet(1, 62.5, 5)]);
    expect(bestSet(list, 'poids_libre')).toEqual({ load: 62.5, reps: 5 });
  });

  it('à charge égale, le plus de reps, sur toutes les réalisations', () => {
    const list = listRealizations(
      [workout(14, [doneSet(0, 60, 10)]), workout(26, [doneSet(0, 60, 8)])],
      MOVEMENT,
    );
    expect(bestSet(list, 'poids_libre')).toEqual({ load: 60, reps: 10 });
  });

  it('délesté : la plus petite assistance, puis le plus de reps', () => {
    const list = realizationsOf([doneSet(0, 30, 12), doneSet(1, 15, 5), doneSet(2, 15, 7)]);
    expect(bestSet(list, 'deleste')).toEqual({ load: 15, reps: 7 });
  });

  it('poids du corps : le plus de reps', () => {
    const list = realizationsOf([doneSet(0, 0, 10), doneSet(1, 0, 12)]);
    expect(bestSet(list, 'poids_du_corps')).toEqual({ load: 0, reps: 12 });
  });

  it('aucune réalisation : aucune meilleure série', () => {
    expect(bestSet([], 'poids_libre')).toBeUndefined();
  });

  it('à égalité complète, la plus ancienne l’emporte', () => {
    const older = workout(14, [doneSet(0, 60, 8)]);
    const newer = workout(26, [doneSet(0, 60, 8)]);
    const list = listRealizations([newer, older], MOVEMENT);
    expect(bestSetLocation(list, 'poids_libre')).toEqual({
      workoutId: older.id,
      set: { load: 60, reps: 8 },
    });
  });
});
