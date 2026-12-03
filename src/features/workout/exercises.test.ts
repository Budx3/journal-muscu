import { doneSet, workoutFixture } from '../../test/dataFixtures';
import { addExercise, hasValidatedSets, removeExercise } from './exercises';

const empty = workoutFixture([], { status: 'en_cours', endedAt: undefined });

describe('exercices de l’entraînement (US22)', () => {
  it('ajoute un exercice avec 2:00 de repos, sans note, et une série vide', () => {
    expect(addExercise(empty, 'm1').exercises).toEqual([
      {
        movementId: 'm1',
        order: 0,
        restSec: 120,
        note: '',
        sets: [{ order: 0, reps: null, load: null, done: false }],
      },
    ]);
  });

  it('ajoute à la suite et n’ajoute jamais deux fois le même mouvement', () => {
    const workout = addExercise(addExercise(addExercise(empty, 'm1'), 'm2'), 'm1');
    expect(workout.exercises.map((e) => [e.movementId, e.order])).toEqual([
      ['m1', 0],
      ['m2', 1],
    ]);
  });

  it('retire un exercice et renumérote les suivants', () => {
    const workout = removeExercise(addExercise(addExercise(empty, 'm1'), 'm2'), 'm1');
    expect(workout.exercises.map((e) => [e.movementId, e.order])).toEqual([['m2', 0]]);
  });

  it('sait si un exercice a une série validée', () => {
    const added = addExercise(empty, 'm1');
    expect(hasValidatedSets(added, 'm1')).toBe(false);
    const done = { ...added, exercises: [{ ...added.exercises[0]!, sets: [doneSet(0, 60, 8)] }] };
    expect(hasValidatedSets(done, 'm1')).toBe(true);
    expect(hasValidatedSets(done, 'inconnu')).toBe(false);
  });
});
