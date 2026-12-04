import type { Workout } from '../../data/schemas';
import { doneSet } from '../../test/dataFixtures';
import {
  addDraftExercise,
  addDraftSet,
  checkTimes,
  draftFromWorkout,
  END_BEFORE_START_ERROR,
  hasDraftSets,
  isoFromLocal,
  MISSING_TIME_ERROR,
  removeDraftExercise,
  removeDraftSet,
  setDraftSetField,
  workoutFromDraft,
  type WorkoutDraft,
} from './workoutDraft';

const BENCH = '11111111-1111-4111-8111-111111111111';
const SQUAT = '22222222-2222-4222-8222-222222222222';
const DIPS = '33333333-3333-4333-8333-333333333333';

/** Instant ISO d'une date et heure locales (fuseau de la machine de test). */
function local(date: string, time: string, seconds = ':00.000'): string {
  const iso = isoFromLocal(date, time);
  if (iso === null) throw new Error('horaire invalide');
  return iso.replace(':00.000Z', `${seconds}Z`);
}

/** Entraînement d'origine : début et fin avec des secondes, comme un vrai entraînement. */
const original: Workout = {
  id: '44444444-4444-4444-8444-444444444444',
  name: 'Push A',
  status: 'termine',
  startedAt: local('2026-11-28', '18:00', ':17.250'),
  endedAt: local('2026-11-28', '19:04', ':48.500'),
  routineId: '55555555-5555-4555-8555-555555555555',
  bodyweightKg: 78,
  exercises: [
    {
      movementId: BENCH,
      order: 0,
      restSec: 150,
      note: 'Prise large',
      sets: [doneSet(0, 60, 8, 8), doneSet(1, 62.5, 6)],
    },
    { movementId: SQUAT, order: 1, restSec: 180, note: '', sets: [doneSet(0, 100, 5)] },
  ],
};

const withTimes = (draft: WorkoutDraft, times: Partial<WorkoutDraft>): WorkoutDraft => ({
  ...draft,
  ...times,
});

function save(draft: WorkoutDraft): Workout {
  const times = checkTimes(draft, original);
  if (!times.ok) throw new Error(times.error);
  return workoutFromDraft(draft, original, times);
}

describe('brouillon d’un entraînement passé (US35)', () => {
  it('reprend nom, horaires locaux et séries ; enregistrer sans rien changer redonne l’original', () => {
    const draft = draftFromWorkout(original);
    expect(draft).toMatchObject({
      name: 'Push A',
      startDate: '2026-11-28',
      startTime: '18:00',
      endDate: '2026-11-28',
      endTime: '19:04',
    });
    expect(draft.exercises[0]?.sets[0]).toEqual({
      load: 60,
      reps: 8,
      rpe: 8,
      placeholder: { load: 0, reps: 0 },
    });
    expect(save(draft)).toEqual(original);
  });
});

describe('horaires (US35)', () => {
  const draft = draftFromWorkout(original);

  it('début 18:00 et fin 19:05 : durée de 65 minutes (« 1 h 05 »)', () => {
    const result = checkTimes(withTimes(draft, { endTime: '19:05' }), original);
    expect(result).toMatchObject({ ok: true, minutes: 65 });
  });

  it('horaires non touchés : instants d’origine à la milliseconde près', () => {
    expect(checkTimes(draft, original)).toMatchObject({
      startedAt: original.startedAt,
      endedAt: original.endedAt,
    });
  });

  it('horaire changé : nouvel instant, à la minute', () => {
    expect(checkTimes(withTimes(draft, { startTime: '17:30' }), original)).toMatchObject({
      ok: true,
      startedAt: local('2026-11-28', '17:30'),
      endedAt: original.endedAt,
    });
  });

  it('fin avant le début, ou égale : « La fin doit être après le début »', () => {
    expect(checkTimes(withTimes(draft, { endTime: '17:00' }), original)).toEqual({
      ok: false,
      error: END_BEFORE_START_ERROR,
    });
    expect(
      checkTimes(withTimes(draft, { startTime: '19:00', endTime: '19:00' }), original),
    ).toEqual({ ok: false, error: END_BEFORE_START_ERROR });
  });

  it('fin le lendemain : acceptée', () => {
    const result = checkTimes(
      withTimes(draft, { startTime: '23:30', endDate: '2026-11-29', endTime: '00:15' }),
      original,
    );
    expect(result).toMatchObject({ ok: true, minutes: 45 });
  });

  it('date ou heure effacée : refusé', () => {
    expect(checkTimes(withTimes(draft, { endDate: '' }), original)).toEqual({
      ok: false,
      error: MISSING_TIME_ERROR,
    });
    expect(checkTimes(withTimes(draft, { startTime: '' }), original)).toMatchObject({ ok: false });
  });
});

describe('séries et exercices (US35)', () => {
  it('modifier une charge', () => {
    const draft = setDraftSetField(draftFromWorkout(original), BENCH, 1, 'load', 65);
    expect(save(draft).exercises[0]?.sets[1]).toEqual(doneSet(1, 65, 6));
  });

  it('RPE vidé : retiré de la série', () => {
    const draft = setDraftSetField(draftFromWorkout(original), BENCH, 0, 'rpe', null);
    expect(save(draft).exercises[0]?.sets[0]).toEqual(doneSet(0, 60, 8));
  });

  it('ligne ajoutée : grisée sur la précédente, un champ vide prend la valeur grisée', () => {
    let draft = addDraftSet(draftFromWorkout(original), BENCH);
    expect(draft.exercises[0]?.sets[2]?.placeholder).toEqual({ load: 62.5, reps: 6 });
    draft = setDraftSetField(draft, BENCH, 2, 'reps', 5);
    expect(save(draft).exercises[0]?.sets[2]).toEqual(doneSet(2, 62.5, 5));
  });

  it('ligne dont Kg et Reps sont vides : ignorée', () => {
    const draft = addDraftSet(draftFromWorkout(original), BENCH);
    expect(save(draft).exercises[0]?.sets).toHaveLength(2);
  });

  it('supprimer une série : les suivantes sont renumérotées', () => {
    const draft = removeDraftSet(draftFromWorkout(original), BENCH, 0);
    expect(save(draft).exercises[0]?.sets).toEqual([doneSet(0, 62.5, 6)]);
  });

  it('un exercice sans série est retiré à l’enregistrement, les autres renumérotés', () => {
    let draft = draftFromWorkout(original);
    draft = removeDraftSet(draft, BENCH, 0);
    draft = removeDraftSet(draft, BENCH, 0);
    draft = addDraftExercise(draft, DIPS);
    const saved = save(draft);
    expect(saved.exercises.map((exercise) => [exercise.movementId, exercise.order])).toEqual([
      [SQUAT, 0],
    ]);
  });

  it('ajouter puis saisir un exercice ; retirer un exercice', () => {
    let draft = addDraftExercise(draftFromWorkout(original), DIPS);
    expect(addDraftExercise(draft, DIPS)).toBe(draft);
    expect(hasDraftSets(draft, DIPS)).toBe(false);
    draft = setDraftSetField(draft, DIPS, 0, 'reps', 12);
    expect(hasDraftSets(draft, DIPS)).toBe(true);
    draft = removeDraftExercise(draft, SQUAT);
    const saved = save(draft);
    expect(saved.exercises).toEqual([
      expect.objectContaining({ movementId: BENCH, order: 0 }),
      { movementId: DIPS, order: 1, restSec: 120, note: '', sets: [doneSet(0, 0, 12)] },
    ]);
  });

  it('nom nettoyé, routine et poids de corps gardés, statut terminé', () => {
    const saved = save({ ...draftFromWorkout(original), name: '  Push B ' });
    expect(saved).toMatchObject({
      name: 'Push B',
      status: 'termine',
      routineId: original.routineId,
      bodyweightKg: 78,
    });
  });
});
