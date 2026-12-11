import type { Workout } from '../../data/schemas';
import { doneSet, emptySet, plannedSet, workoutFixture } from '../../test/dataFixtures';
import {
  addExercise,
  countValidatedSets,
  hasValidatedSets,
  lostSetsMessage,
  removeExercise,
  replaceExercise,
} from './exercises';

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

describe('remplacer un exercice (US46)', () => {
  /** Trois exercices ; le 2e a une note, 150 s de repos, une série validée et une série prévue. */
  const workout = (): Workout => ({
    ...empty,
    exercises: [
      { movementId: 'a', order: 0, restSec: 120, note: '', sets: [emptySet(0)] },
      {
        movementId: 'b',
        order: 1,
        restSec: 150,
        note: 'Prise serrée',
        sets: [doneSet(0, 80, 8, 8), emptySet(1, plannedSet(80, 8, 9))],
      },
      { movementId: 'c', order: 2, restSec: 90, note: '', sets: [doneSet(0, 20, 12)] },
    ],
  });

  it('garde la position, le repos, la note et le nombre de séries, toutes vides', () => {
    const replaced = replaceExercise(workout(), 'b', 'y');
    expect(replaced.exercises[1]).toEqual({
      movementId: 'y',
      order: 1,
      restSec: 150,
      note: 'Prise serrée',
      sets: [
        { order: 0, reps: null, load: null, done: false },
        { order: 1, reps: null, load: null, done: false },
      ],
    });
  });

  it('retire les valeurs prévues et ne touche pas aux autres exercices', () => {
    const before = workout();
    const replaced = replaceExercise(before, 'b', 'y');
    expect(replaced.exercises[1]?.sets.some((set) => 'planned' in set || 'rpe' in set)).toBe(false);
    expect(replaced.exercises[0]).toEqual(before.exercises[0]);
    expect(replaced.exercises[2]).toEqual(before.exercises[2]);
  });

  it('refuse un mouvement déjà présent, ou un exercice absent', () => {
    const before = workout();
    expect(replaceExercise(before, 'b', 'c')).toBe(before);
    expect(replaceExercise(before, 'b', 'b')).toBe(before);
    expect(replaceExercise(before, 'inconnu', 'y')).toBe(before);
  });

  it('compte les séries validées et accorde le message au nombre', () => {
    expect(countValidatedSets(workout(), 'a')).toBe(0);
    expect(countValidatedSets(workout(), 'b')).toBe(1);
    expect(countValidatedSets(workout(), 'inconnu')).toBe(0);
    expect(lostSetsMessage(1)).toBe('Sa série validée sera retirée de l’entraînement.');
    expect(lostSetsMessage(2)).toBe('Ses 2 séries validées seront retirées de l’entraînement.');
  });
});
