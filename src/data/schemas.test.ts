// @vitest-environment node
import {
  doneSet,
  emptySet,
  movementFixture,
  plannedSet,
  routineFixture,
  settingsFixture,
  T0,
  T1,
  workoutFixture,
} from '../test/dataFixtures';
import { newId } from '../lib/ids';
import {
  formatIssuePath,
  formatZodError,
  movementSchema,
  routineSchema,
  settingsSchema,
  workoutSchema,
} from './schemas';
import type { z } from 'zod';

/** Chemins des champs en erreur, au format lisible. */
function errorPaths(schema: z.ZodType, value: unknown): string[] {
  const result = schema.safeParse(value);
  if (result.success) return [];
  return result.error.issues.map((issue) => formatIssuePath(issue.path));
}

const MOVEMENT_ID = newId();

/** Entraînement en cours contenant une seule série. */
function workoutWithSet(set: Record<string, unknown>) {
  const workout = workoutFixture([MOVEMENT_ID], { status: 'en_cours', endedAt: undefined });
  return {
    ...workout,
    exercises: [{ ...workout.exercises[0], sets: [set] }],
  };
}

describe('movementSchema', () => {
  it('accepte un mouvement valide, avec ou sans photo', () => {
    expect(movementSchema.safeParse(movementFixture()).success).toBe(true);
    const withImage = movementFixture({ image: new Blob(['x'], { type: 'image/webp' }) });
    expect(movementSchema.safeParse(withImage).success).toBe(true);
  });

  it('retire les espaces autour du nom', () => {
    expect(movementSchema.parse(movementFixture({ name: '  Squat ' })).name).toBe('Squat');
  });

  it.each([
    ['type inconnu', { type: 'machine' }, 'type'],
    ['muscle inconnu', { primaryMuscle: 'cou' }, 'primaryMuscle'],
    ['muscle secondaire inconnu', { secondaryMuscles: ['cou'] }, 'secondaryMuscles[0]'],
    ['nom vide', { name: '   ' }, 'name'],
    ['clé avec accent', { key: 'développé' }, 'key'],
    ['clé avec majuscule', { key: 'Squat' }, 'key'],
    ['clé avec double tiret', { key: 'a--b' }, 'key'],
    ['clé qui finit par un tiret', { key: 'squat-' }, 'key'],
    ['id qui n’est pas un UUID', { id: '42' }, 'id'],
    ['date sans fuseau UTC', { createdAt: '2026-11-30 17:00' }, 'createdAt'],
    ['date avec décalage horaire', { updatedAt: '2026-11-30T18:00:00+01:00' }, 'updatedAt'],
    ['date sans millisecondes', { createdAt: '2026-11-30T17:00:00Z' }, 'createdAt'],
    ['date en microsecondes', { createdAt: '2026-11-30T17:00:00.000000Z' }, 'createdAt'],
    ['photo qui n’est pas un Blob', { image: 'data:image/png;base64,xx' }, 'image'],
    ['archived non booléen', { archived: 'non' }, 'archived'],
  ])('refuse : %s', (_label, overrides, path) => {
    expect(errorPaths(movementSchema, { ...movementFixture(), ...overrides })).toContain(path);
  });

  it('refuse un muscle principal aussi secondaire (US11) et un secondaire en double', () => {
    expect(
      errorPaths(movementSchema, movementFixture({ secondaryMuscles: ['pectoraux'] })),
    ).toEqual(['secondaryMuscles']);
    expect(
      errorPaths(movementSchema, movementFixture({ secondaryMuscles: ['triceps', 'triceps'] })),
    ).toEqual(['secondaryMuscles']);
  });

  it('refuse un champ inconnu', () => {
    expect(errorPaths(movementSchema, { ...movementFixture(), couleur: 'rouge' })).toEqual(['']);
  });

  it('refuse un champ obligatoire manquant', () => {
    const withoutNotes: Record<string, unknown> = { ...movementFixture() };
    delete withoutNotes.notes;
    expect(errorPaths(movementSchema, withoutNotes)).toEqual(['notes']);
  });
});

describe('routineSchema', () => {
  it('accepte une routine valide, séries sans RPE comprises', () => {
    const routine = routineFixture(MOVEMENT_ID, {
      exercises: [
        {
          movementId: MOVEMENT_ID,
          order: 0,
          restSec: 150,
          plannedSets: [plannedSet(60, 8), plannedSet(62.5, 6, 8.5)],
        },
      ],
    });
    expect(routineSchema.safeParse(routine).success).toBe(true);
  });

  it('accepte une routine vide', () => {
    expect(routineSchema.safeParse(routineFixture(MOVEMENT_ID, { exercises: [] })).success).toBe(
      true,
    );
  });

  it.each([
    [0, true],
    [600, true],
    [601, false],
    [-5, false],
    [2.5, false],
  ])('repos de %s s : valide = %s', (restSec, valid) => {
    const routine = routineFixture(MOVEMENT_ID);
    const exercise = { ...routine.exercises[0], restSec };
    expect(routineSchema.safeParse({ ...routine, exercises: [exercise] }).success).toBe(valid);
  });

  it.each([
    ['charge négative', { load: -1, reps: 8 }, 'exercises[0].plannedSets[0].load'],
    ['reps décimales', { load: 60, reps: 7.5 }, 'exercises[0].plannedSets[0].reps'],
    ['RPE 11', { load: 60, reps: 8, rpe: 11 }, 'exercises[0].plannedSets[0].rpe'],
    ['tempo', { load: 60, reps: 8, tempo: '3-1-1' }, 'exercises[0].plannedSets[0]'],
  ])('refuse une série prévue : %s', (_label, set, path) => {
    const routine = routineFixture(MOVEMENT_ID);
    const exercise = { ...routine.exercises[0], plannedSets: [set] };
    expect(errorPaths(routineSchema, { ...routine, exercises: [exercise] })).toContain(path);
  });
});

describe('workoutSchema', () => {
  it('accepte un entraînement terminé valide, charge décimale comprise', () => {
    const workout = workoutWithSet(doneSet(0, 62.5, 8, 7.5));
    expect(workoutSchema.safeParse(workout).success).toBe(true);
  });

  it('accepte un entraînement en cours sans fin, avec routine et poids de corps', () => {
    const workout = workoutFixture([MOVEMENT_ID], {
      status: 'en_cours',
      endedAt: undefined,
      routineId: newId(),
      bodyweightKg: 78.4,
    });
    expect(workoutSchema.safeParse(workout).success).toBe(true);
  });

  it.each([1, 5.5, 10])('accepte un RPE de %s', (rpe) => {
    expect(workoutSchema.safeParse(workoutWithSet(doneSet(0, 60, 8, rpe))).success).toBe(true);
  });

  it.each([0.5, 7.25, 10.5, 11])('refuse un RPE de %s', (rpe) => {
    expect(errorPaths(workoutSchema, workoutWithSet(doneSet(0, 60, 8, rpe)))).toEqual([
      'exercises[0].sets[0].rpe',
    ]);
  });

  it('refuse des reps décimales ou négatives et une charge négative', () => {
    expect(errorPaths(workoutSchema, workoutWithSet(doneSet(0, 60, 7.5)))).toEqual([
      'exercises[0].sets[0].reps',
    ]);
    expect(errorPaths(workoutSchema, workoutWithSet(doneSet(0, 60, -1)))).toEqual([
      'exercises[0].sets[0].reps',
    ]);
    expect(errorPaths(workoutSchema, workoutWithSet(doneSet(0, -2.5, 8)))).toEqual([
      'exercises[0].sets[0].load',
    ]);
  });

  it('accepte une série pas encore saisie (vide), avec ou sans valeurs grisées', () => {
    expect(workoutSchema.safeParse(workoutWithSet(emptySet(0))).success).toBe(true);
    expect(workoutSchema.safeParse(workoutWithSet(emptySet(0, plannedSet(60, 8, 8)))).success).toBe(
      true,
    );
    // Saisie partielle : la charge tapée, les reps encore vides.
    expect(
      workoutSchema.safeParse(workoutWithSet({ order: 0, load: 62.5, reps: null, done: false }))
        .success,
    ).toBe(true);
  });

  it('refuse une série validée sans reps ou sans charge', () => {
    expect(
      errorPaths(workoutSchema, workoutWithSet({ order: 0, load: null, reps: null, done: true })),
    ).toEqual(['exercises[0].sets[0].reps', 'exercises[0].sets[0].load']);
  });

  it('refuse des valeurs grisées invalides', () => {
    expect(errorPaths(workoutSchema, workoutWithSet(emptySet(0, plannedSet(60, 8, 12))))).toEqual([
      'exercises[0].sets[0].planned.rpe',
    ]);
  });

  it('refuse un tempo (B3) et tout champ inconnu', () => {
    expect(errorPaths(workoutSchema, workoutWithSet({ ...doneSet(0, 60, 8), tempo: 3 }))).toEqual([
      'exercises[0].sets[0]',
    ]);
  });

  it('refuse un statut inconnu', () => {
    expect(errorPaths(workoutSchema, workoutFixture([], { status: 'abandonne' as never }))).toEqual(
      ['status'],
    );
  });

  it('exige une fin pour un entraînement terminé, et aucune pour un en cours', () => {
    expect(errorPaths(workoutSchema, workoutFixture([], { endedAt: undefined }))).toEqual([
      'endedAt',
    ]);
    expect(errorPaths(workoutSchema, workoutFixture([], { status: 'en_cours' }))).toEqual([
      'endedAt',
    ]);
  });

  it('refuse un entraînement terminé qui garde une série non validée', () => {
    const workout = workoutFixture([MOVEMENT_ID]);
    const exercise = {
      ...workout.exercises[0],
      sets: [doneSet(0, 60, 8), emptySet(1, plannedSet(60, 8))],
    };
    expect(errorPaths(workoutSchema, { ...workout, exercises: [exercise] })).toEqual([
      'exercises[0].sets[1].done',
    ]);
  });

  it('refuse une fin avant le début', () => {
    expect(errorPaths(workoutSchema, workoutFixture([], { startedAt: T1, endedAt: T0 }))).toEqual([
      'endedAt',
    ]);
  });

  it('refuse un poids de corps négatif et un repos hors bornes', () => {
    expect(errorPaths(workoutSchema, workoutFixture([], { bodyweightKg: -1 }))).toEqual([
      'bodyweightKg',
    ]);
    const workout = workoutFixture([MOVEMENT_ID]);
    const exercise = { ...workout.exercises[0], restSec: 900 };
    expect(errorPaths(workoutSchema, { ...workout, exercises: [exercise] })).toEqual([
      'exercises[0].restSec',
    ]);
  });
});

describe('settingsSchema', () => {
  it('accepte les réglages par défaut et complets', () => {
    expect(settingsSchema.safeParse(settingsFixture()).success).toBe(true);
    expect(
      settingsSchema.safeParse(settingsFixture({ lastExportAt: T0, bodyweightKg: 78 })).success,
    ).toBe(true);
  });

  it('refuse une autre unité, un autre identifiant et un poids négatif', () => {
    expect(errorPaths(settingsSchema, { ...settingsFixture(), unit: 'lb' })).toEqual(['unit']);
    expect(errorPaths(settingsSchema, { ...settingsFixture(), id: 'autre' })).toEqual(['id']);
    expect(errorPaths(settingsSchema, settingsFixture({ bodyweightKg: -78 }))).toEqual([
      'bodyweightKg',
    ]);
  });
});

describe('erreurs lisibles', () => {
  it('formate le chemin du champ', () => {
    expect(formatIssuePath(['exercises', 0, 'sets', 2, 'rpe'])).toBe('exercises[0].sets[2].rpe');
    expect(formatIssuePath([])).toBe('');
  });

  it('donne une ligne « chemin : message » en français par problème', () => {
    const result = workoutSchema.safeParse(workoutWithSet(doneSet(0, 60, 7.5, 11)));
    expect(result.success).toBe(false);
    if (result.success) return;
    const message = formatZodError(result.error);
    const lines = message.split('\n');
    expect(lines).toHaveLength(2);
    expect(lines[0]).toMatch(/^exercises\[0\]\.sets\[0\]\.reps : /);
    expect(lines[1]).toMatch(/^exercises\[0\]\.sets\[0\]\.rpe : /);
    // Messages Zod en français (locale fr).
    expect(message).toMatch(/entier/i);
    expect(message).toMatch(/grand/i);
  });
});
