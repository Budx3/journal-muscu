import { workoutSchema, type Workout, type WorkoutSet } from '../../data/schemas';
import { doneSet, emptySet, plannedSet, workoutFixture } from '../../test/dataFixtures';
import { newId } from '../../lib/ids';
import { addSet, isSetDone, removeSet, setSetField, toggleSet } from './sets';

const movementId = newId();

function workoutWith(sets: WorkoutSet[]): Workout {
  return workoutFixture([], {
    status: 'en_cours',
    endedAt: undefined,
    exercises: [{ movementId, order: 0, restSec: 120, note: '', sets }],
  });
}

const setsOf = (workout: Workout) => workout.exercises[0]?.sets ?? [];

describe('toggleSet', () => {
  it('série prévue 8 × 60 kg validée sans saisie : 60 kg × 8, RPE vide', () => {
    const workout = toggleSet(workoutWith([emptySet(0, plannedSet(60, 8, 8))]), movementId, 0);
    expect(setsOf(workout)[0]).toEqual({
      order: 0,
      load: 60,
      reps: 8,
      done: true,
      planned: plannedSet(60, 8, 8),
    });
    // Le RPE prévu n'est jamais recopié (B1) : la série n'a pas de RPE.
    expect(setsOf(workout)[0]).not.toHaveProperty('rpe');
    expect(workoutSchema.safeParse(workout).success).toBe(true);
  });

  it('garde les valeurs saisies (62,5 kg) et ne complète que les champs vides', () => {
    let workout = workoutWith([emptySet(0, plannedSet(60, 8))]);
    workout = setSetField(workout, movementId, 0, 'load', 62.5);
    workout = setSetField(workout, movementId, 0, 'rpe', 8.5);
    workout = toggleSet(workout, movementId, 0);
    expect(setsOf(workout)[0]).toMatchObject({ load: 62.5, reps: 8, rpe: 8.5, done: true });
  });

  it('sans valeur prévue, les champs vides prennent 0', () => {
    const workout = toggleSet(workoutWith([emptySet(0)]), movementId, 0);
    expect(setsOf(workout)[0]).toMatchObject({ load: 0, reps: 0, done: true });
  });

  it('un second appui annule la validation et garde les valeurs', () => {
    const workout = toggleSet(workoutWith([doneSet(0, 60, 8, 9)]), movementId, 0);
    expect(setsOf(workout)[0]).toEqual({ order: 0, load: 60, reps: 8, rpe: 9, done: false });
  });
});

describe('setSetField', () => {
  it('vider le RPE l’enlève de la série', () => {
    const workout = setSetField(workoutWith([doneSet(0, 60, 8, 9)]), movementId, 0, 'rpe', null);
    expect(setsOf(workout)[0]).not.toHaveProperty('rpe');
  });

  it('vider la charge la remet à null', () => {
    let workout = workoutWith([emptySet(0)]);
    workout = setSetField(workout, movementId, 0, 'load', 40);
    workout = setSetField(workout, movementId, 0, 'load', null);
    expect(setsOf(workout)[0]?.load).toBeNull();
  });
});

describe('addSet', () => {
  it('après une série validée à 60 × 8, la nouvelle affiche 60 et 8 en grisé', () => {
    const workout = addSet(workoutWith([doneSet(0, 60, 8, 9)]), movementId);
    expect(setsOf(workout)[1]).toEqual({
      order: 1,
      load: null,
      reps: null,
      done: false,
      planned: { load: 60, reps: 8 },
    });
  });

  it('reprend champ par champ la valeur saisie, sinon la valeur grisée', () => {
    let workout = workoutWith([emptySet(0, plannedSet(50, 10))]);
    workout = setSetField(workout, movementId, 0, 'load', 55);
    workout = addSet(workout, movementId);
    expect(setsOf(workout)[1]?.planned).toEqual({ load: 55, reps: 10 });
  });

  it('première série d’un exercice vide : pas de valeur prévue', () => {
    const workout = addSet(workoutWith([]), movementId);
    expect(setsOf(workout)).toEqual([{ order: 0, load: null, reps: null, done: false }]);
  });
});

describe('removeSet', () => {
  it('supprime la série et renumérote les suivantes', () => {
    const workout = removeSet(
      workoutWith([doneSet(0, 60, 8), doneSet(1, 62.5, 8), doneSet(2, 65, 6)]),
      movementId,
      1,
    );
    expect(setsOf(workout)).toEqual([doneSet(0, 60, 8), doneSet(1, 65, 6)]);
  });
});

describe('isSetDone', () => {
  it('suit la série dans l’entraînement donné : deux appuis rapides valident puis annulent', () => {
    const once = toggleSet(workoutWith([emptySet(0)]), movementId, 0);
    expect(isSetDone(once, movementId, 0)).toBe(true);
    const twice = toggleSet(once, movementId, 0);
    expect(isSetDone(twice, movementId, 0)).toBe(false);
    expect(isSetDone(once, newId(), 0)).toBe(false);
  });
});
