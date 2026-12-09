// @vitest-environment node
import { newId } from '../../lib/ids';
import type { Workout } from '../../data/schemas';
import { doneSet, plannedSet, routineFixture, T0, T1 } from '../../test/dataFixtures';
import {
  addPlannedSet,
  addRoutineExercise,
  draftFromRoutine,
  draftFromWorkout,
  EMPTY_ROUTINE_DRAFT,
  moveRoutineExercise,
  removePlannedSet,
  removeRoutineExercise,
  replaceRoutineExercise,
  routineToSave,
  setPlannedSetField,
  stepRoutineRest,
  type RoutineDraft,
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

describe('moveRoutineExercise (US17)', () => {
  const order = (draft: ReturnType<typeof threeExercises>) =>
    draft.exercises.map((e) => [e.movementId, e.order]);

  it('3e exercice en première position : l’ordre devient 3, 1, 2, renuméroté', () => {
    expect(order(moveRoutineExercise(threeExercises(), 2, 0))).toEqual([
      [c, 0],
      [a, 1],
      [b, 2],
    ]);
  });

  it('1er exercice en dernière position : 2, 3, 1', () => {
    expect(order(moveRoutineExercise(threeExercises(), 0, 2))).toEqual([
      [b, 0],
      [c, 1],
      [a, 2],
    ]);
  });

  it('garde les séries prévues et le repos de l’exercice déplacé', () => {
    const draft = threeExercises();
    const moved = moveRoutineExercise(draft, 1, 0).exercises[0];
    expect(moved).toEqual({ ...draft.exercises[1], order: 0 });
  });

  it.each([
    [1, 1],
    [-1, 0],
    [0, 3],
    [3, 0],
  ])('de %i vers %i : brouillon inchangé', (from, to) => {
    const draft = threeExercises();
    expect(moveRoutineExercise(draft, from, to)).toBe(draft);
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

describe('Séries prévues (US18)', () => {
  const sets = (draft: RoutineDraft, id = a) =>
    draft.exercises.find((exercise) => exercise.movementId === id)?.plannedSets;

  function fill(draft: RoutineDraft, index: number, load: number, reps: number): RoutineDraft {
    const withLoad = setPlannedSetField(draft, a, index, 'load', load);
    return setPlannedSetField(withLoad, a, index, 'reps', reps);
  }

  it('3 séries de 8 × 60 kg deviennent les plannedSets de l’exercice', () => {
    let draft = threeExercises();
    for (const index of [0, 1, 2]) draft = fill(draft, index, 60, 8);
    expect(sets(draft)).toEqual([
      { load: 60, reps: 8 },
      { load: 60, reps: 8 },
      { load: 60, reps: 8 },
    ]);
    expect(sets(draft, b)).toEqual(sets(threeExercises(), b));
  });

  it('une série sans RPE est valide : le RPE est absent, pas null', () => {
    let draft = fill(threeExercises(), 0, 60, 8);
    draft = setPlannedSetField(draft, a, 0, 'rpe', 8.5);
    expect(sets(draft)?.[0]).toEqual({ load: 60, reps: 8, rpe: 8.5 });
    draft = setPlannedSetField(draft, a, 0, 'rpe', null);
    expect(sets(draft)?.[0]).toEqual({ load: 60, reps: 8 });
    expect(sets(draft)?.[0]).not.toHaveProperty('rpe');
  });

  it('Kg et Reps vidés valent 0, jamais null', () => {
    let draft = fill(threeExercises(), 0, 60, 8);
    draft = setPlannedSetField(draft, a, 0, 'load', null);
    draft = setPlannedSetField(draft, a, 0, 'reps', null);
    expect(sets(draft)?.[0]).toEqual({ load: 0, reps: 0 });
  });

  it('ajouter une série recopie les valeurs de la précédente, RPE compris', () => {
    let draft = removePlannedSet(removePlannedSet(threeExercises(), a, 2), a, 1);
    draft = setPlannedSetField(fill(draft, 0, 62.5, 10), a, 0, 'rpe', 8);
    draft = addPlannedSet(draft, a);
    expect(sets(draft)).toEqual([
      { load: 62.5, reps: 10, rpe: 8 },
      { load: 62.5, reps: 10, rpe: 8 },
    ]);
    // Copie indépendante : modifier la nouvelle ne change pas la précédente.
    draft = setPlannedSetField(draft, a, 1, 'load', 65);
    expect(sets(draft)?.[0]?.load).toBe(62.5);
  });

  it('sans série, la série ajoutée vaut 0 × 0', () => {
    let draft = threeExercises();
    for (const index of [2, 1, 0]) draft = removePlannedSet(draft, a, index);
    expect(sets(draft)).toEqual([]);
    expect(sets(addPlannedSet(draft, a))).toEqual([{ load: 0, reps: 0 }]);
  });

  it('supprimer une série fait remonter les suivantes', () => {
    let draft = threeExercises();
    draft = fill(fill(fill(draft, 0, 40, 12), 1, 50, 10), 2, 60, 8);
    expect(sets(removePlannedSet(draft, a, 1))).toEqual([
      { load: 40, reps: 12 },
      { load: 60, reps: 8 },
    ]);
  });
});

describe('Repos d’un exercice de routine (US18)', () => {
  const rest = (draft: RoutineDraft) => draft.exercises[0]?.restSec;
  const step = (draft: RoutineDraft, ...directions: ('up' | 'down')[]) =>
    directions.reduce((current, direction) => stepRoutineRest(current, a, direction), draft);
  const withRest = (restSec: number): RoutineDraft => ({
    name: '',
    exercises: [{ movementId: a, order: 0, restSec, plannedSets: [] }],
  });

  it('réglé à 2:30 depuis 2:00 : enregistré en 150 s', () => {
    expect(rest(step(threeExercises(), 'up', 'up'))).toBe(150);
  });

  it('paliers de 5 s jusqu’à 1:00, 15 s jusqu’à 3:00, puis 1 min', () => {
    expect(rest(step(withRest(55), 'up'))).toBe(60);
    expect(rest(step(withRest(60), 'up'))).toBe(75);
    expect(rest(step(withRest(60), 'down'))).toBe(55);
    expect(rest(step(withRest(180), 'up'))).toBe(240);
    expect(rest(step(withRest(180), 'down'))).toBe(165);
    expect(rest(step(withRest(240), 'down'))).toBe(180);
  });

  it('borné de 0:05 à 10:00', () => {
    expect(rest(step(withRest(600), 'up'))).toBe(600);
    expect(rest(step(withRest(5), 'down'))).toBe(5);
  });

  it('ne change que l’exercice visé', () => {
    const draft = stepRoutineRest(threeExercises(), b, 'up');
    expect(draft.exercises.map((exercise) => exercise.restSec)).toEqual([120, 135, 120]);
  });
});

describe('draftFromWorkout (US21)', () => {
  const workout = (overrides: Partial<Workout> = {}): Workout => ({
    id: newId(),
    name: 'Push A',
    status: 'en_cours',
    startedAt: T0,
    exercises: [
      {
        movementId: b,
        order: 1,
        restSec: 90,
        note: 'note',
        sets: [{ order: 0, load: null, reps: null, done: false }],
      },
      {
        movementId: a,
        order: 0,
        restSec: 150,
        note: '',
        sets: [
          { ...doneSet(1, 62.5, 6, 9), planned: plannedSet(60, 8) },
          { ...doneSet(0, 60, 8), planned: plannedSet(60, 8, 8) },
          { order: 2, load: 65, reps: null, done: false, planned: plannedSet(60, 8) },
        ],
      },
    ],
    ...overrides,
  });

  it('mêmes exercices dans le même ordre, repos conservés, séries réalisées en séries prévues', () => {
    expect(draftFromWorkout(workout())).toEqual({
      name: 'Push A',
      exercises: [
        {
          movementId: a,
          order: 0,
          restSec: 150,
          plannedSets: [plannedSet(60, 8, 8), plannedSet(62.5, 6, 9), plannedSet(65, 8)],
        },
        { movementId: b, order: 1, restSec: 90, plannedSets: [plannedSet(0, 0)] },
      ],
    });
  });

  it('entraînement terminé : seules ses séries validées, sans valeur grisée, deviennent prévues', () => {
    const done = workout({
      status: 'termine',
      endedAt: T1,
      exercises: [
        {
          movementId: c,
          order: 0,
          restSec: 120,
          note: '',
          sets: [doneSet(0, 100, 5), doneSet(1, 100, 4)],
        },
      ],
    });
    expect(draftFromWorkout(done).exercises).toEqual([
      {
        movementId: c,
        order: 0,
        restSec: 120,
        plannedSets: [plannedSet(100, 5), plannedSet(100, 4)],
      },
    ]);
  });

  it('un entraînement libre donne un nom vide', () => {
    expect(draftFromWorkout(workout({ name: 'Entraînement libre' })).name).toBe('');
  });
});

describe('remplacer un exercice de la routine (US46)', () => {
  const draft = (): RoutineDraft => ({
    name: 'Push A',
    exercises: [
      { movementId: a, order: 0, restSec: 120, plannedSets: [] },
      {
        movementId: b,
        order: 1,
        restSec: 150,
        plannedSets: [plannedSet(80, 8, 8), plannedSet(80, 6)],
      },
    ],
  });

  it('garde position, repos, nombre de séries et répétitions ; charge à 0, RPE retiré', () => {
    const y = newId();
    expect(replaceRoutineExercise(draft(), b, y).exercises[1]).toEqual({
      movementId: y,
      order: 1,
      restSec: 150,
      plannedSets: [
        { reps: 8, load: 0 },
        { reps: 6, load: 0 },
      ],
    });
  });

  it('refuse un mouvement déjà présent, ou un exercice absent', () => {
    const before = draft();
    expect(replaceRoutineExercise(before, b, a)).toBe(before);
    expect(replaceRoutineExercise(before, c, newId())).toBe(before);
  });
});
