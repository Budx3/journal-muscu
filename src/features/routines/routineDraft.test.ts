// @vitest-environment node
import { newId } from '../../lib/ids';
import { plannedSet, routineFixture } from '../../test/dataFixtures';
import {
  addRoutineExercise,
  draftFromRoutine,
  EMPTY_ROUTINE_DRAFT,
  removeRoutineExercise,
  routineToSave,
} from './routineDraft';

const [a, b, c] = [newId(), newId(), newId()];
const threeExercises = () =>
  [a, b, c].reduce((draft, id) => addRoutineExercise(draft, id), EMPTY_ROUTINE_DRAFT);

describe('routineDraft (US16)', () => {
  it('ajoute un exercice avec 3 séries prévues vides et 2:00 de repos', () => {
    const draft = addRoutineExercise(EMPTY_ROUTINE_DRAFT, a);
    const empty = { reps: 0, load: 0 };
    expect(draft.exercises).toEqual([
      { movementId: a, order: 0, restSec: 120, plannedSets: [empty, empty, empty] },
    ]);
    expect(EMPTY_ROUTINE_DRAFT.exercises).toEqual([]);
  });

  it('range les exercices à la suite', () => {
    expect(threeExercises().exercises.map((e) => [e.movementId, e.order])).toEqual([
      [a, 0],
      [b, 1],
      [c, 2],
    ]);
  });

  it('refuse deux fois le même mouvement', () => {
    const draft = threeExercises();
    expect(addRoutineExercise(draft, b)).toBe(draft);
  });

  it('retire un exercice et renumérote', () => {
    const draft = removeRoutineExercise(threeExercises(), b);
    expect(draft.exercises.map((e) => [e.movementId, e.order])).toEqual([
      [a, 0],
      [c, 1],
    ]);
  });

  it('reprend une routine existante dans l’ordre, avec ses séries et son repos', () => {
    const routine = routineFixture(a, {
      exercises: [
        { movementId: b, order: 1, restSec: 90, plannedSets: [] },
        { movementId: a, order: 0, restSec: 150, plannedSets: [plannedSet(60, 8)] },
      ],
    });
    const draft = draftFromRoutine(routine);
    expect(draft.name).toBe('Push A');
    expect(draft.exercises).toEqual([routine.exercises[1], routine.exercises[0]]);
  });
});

describe('routineToSave (US19)', () => {
  it.each(['', '   '])('nomme « Routine sans nom » un nom vide (« %s »)', (name) => {
    expect(routineToSave({ name, exercises: [] }).name).toBe('Routine sans nom');
  });

  it('retire les espaces autour du nom', () => {
    expect(routineToSave({ name: '  Push A ', exercises: [] }).name).toBe('Push A');
  });
});
