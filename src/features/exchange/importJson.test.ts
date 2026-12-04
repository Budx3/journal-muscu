import { db } from '../../data/db';
import type { ExchangeFile } from '../../data/exchangeSchemas';
import {
  clearDatabase,
  doneSet,
  movementFixture,
  routineFixture,
  T0,
  T1,
  workoutFixture,
} from '../../test/dataFixtures';
import { buildExportFile, readStoredData } from './exportJson';
import {
  applyImport,
  formatImportReport,
  ImportRejectedError,
  normalizeDates,
  parseImportText,
  planImport,
  previewImport,
  uniqueRoutineName,
} from './importJson';

const bench = movementFixture();

/** Fichier valide : un mouvement connu (développé couché), un nouveau, une routine. */
function fileFixture(overrides: Partial<ExchangeFile> = {}): ExchangeFile {
  return {
    format: 'journal-muscu',
    version: 1,
    exportedAt: '2026-12-04T10:00:00.000Z',
    movements: [
      {
        key: 'developpe-incline-halteres',
        name: 'Développé incliné haltères',
        primaryMuscle: 'pectoraux',
        secondaryMuscles: ['epaules', 'triceps'],
        type: 'poids_libre',
      },
    ],
    routines: [
      {
        name: 'Push B',
        exercises: [
          {
            movementKey: 'developpe-incline-halteres',
            restSec: 120,
            plannedSets: [{ reps: 10, load: 24 }],
          },
          { movementKey: 'developpe-couche', restSec: 150, plannedSets: [{ reps: 8, load: 60 }] },
        ],
      },
    ],
    workouts: [],
    ...overrides,
  };
}

const text = (value: unknown) => JSON.stringify(value);

async function counts() {
  return {
    movements: await db.movements.count(),
    routines: await db.routines.count(),
    workouts: await db.workouts.count(),
  };
}

beforeEach(async () => {
  await clearDatabase();
  await db.movements.add(bench);
});

describe('Lecture et validation stricte (US40)', () => {
  it('accepte un fichier valide', () => {
    const result = parseImportText(text(fileFixture()));
    expect(result.ok).toBe(true);
  });

  it('refuse un muscle « cou » et indique le chemin du champ', () => {
    const file = fileFixture();
    const raw = { ...file, movements: [{ ...file.movements[0], primaryMuscle: 'cou' }] };
    const result = parseImportText(text(raw));
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.errors).toHaveLength(1);
    expect(result.errors[0]).toMatch(/^movements\[0\]\.primaryMuscle : /);
  });

  it('refuse un repos de 900 s avec le chemin routines[0].exercises[1].restSec', () => {
    const file = fileFixture();
    const routine = file.routines[0]!;
    const exercises = [routine.exercises[0], { ...routine.exercises[1], restSec: 900 }];
    const result = parseImportText(text({ ...file, routines: [{ ...routine, exercises }] }));
    expect(result).toMatchObject({ ok: false });
    if (result.ok) return;
    expect(result.errors[0]).toMatch(/^routines\[0\]\.exercises\[1\]\.restSec : /);
  });

  it('refuse un champ inconnu', () => {
    const file = fileFixture();
    const raw = { ...file, routines: [{ ...file.routines[0], couleur: 'rouge' }] };
    const result = parseImportText(text(raw));
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.errors.join('\n')).toContain('routines[0]');
    expect(result.errors.join('\n')).toContain('couleur');
  });

  it('refuse une autre version du format', () => {
    const result = parseImportText(text({ ...fileFixture(), version: 2 }));
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.errors[0]).toMatch(/^version : /);
  });

  it('refuse un texte qui n’est pas du JSON', () => {
    expect(parseImportText('{ pas du json')).toEqual({
      ok: false,
      errors: ['Fichier illisible : ce n’est pas du JSON'],
    });
  });

  it('refuse un RPE hors pas de 0,5', () => {
    const file = fileFixture();
    const routine = file.routines[0]!;
    const exercises = [{ ...routine.exercises[0], plannedSets: [{ reps: 8, load: 20, rpe: 8.3 }] }];
    const result = parseImportText(text({ ...file, routines: [{ ...routine, exercises }] }));
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.errors[0]).toMatch(/^routines\[0\]\.exercises\[0\]\.plannedSets\[0\]\.rpe : /);
  });

  it('refuse un mouvement cité ni dans le fichier ni en base, avec son chemin', async () => {
    const file = fileFixture();
    const routine = file.routines[0]!;
    const exercises = [
      ...routine.exercises,
      { movementKey: 'tirage-inconnu', restSec: 90, plannedSets: [] },
    ];
    const result = await previewImport(text({ ...file, routines: [{ ...routine, exercises }] }));
    expect(result).toEqual({
      ok: false,
      errors: ['routines[0].exercises[2].movementKey : Mouvement inconnu : tirage-inconnu'],
    });
  });
});

describe('Dates normalisées avant validation (US40)', () => {
  it('écrit les dates au format stocké, quel que soit le fuseau', () => {
    expect(
      normalizeDates({
        exportedAt: '2026-12-04T10:00Z',
        workouts: [{ startedAt: '2026-11-30T18:00:00+01:00', endedAt: '2026-11-30T18:05:00Z' }],
      }),
    ).toEqual({
      exportedAt: '2026-12-04T10:00:00.000Z',
      workouts: [{ startedAt: T0, endedAt: T1 }],
    });
  });

  it('laisse une date sans fuseau telle quelle : elle est refusée', () => {
    const raw = { ...fileFixture(), exportedAt: '2026-12-04T10:00:00' };
    expect(normalizeDates(raw)).toMatchObject({ exportedAt: '2026-12-04T10:00:00' });
    expect(parseImportText(text(raw)).ok).toBe(false);
  });
});

describe('Aperçu : rien n’est écrit (US40)', () => {
  it('compte les mouvements (dont nouveaux), routines et entraînements', async () => {
    const before = await counts();
    const result = await previewImport(text(fileFixture()));
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    const { plan } = result.value;
    expect(plan.newMovements.map((movement) => movement.name)).toEqual([
      'Développé incliné haltères',
    ]);
    expect(plan.knownMovementCount).toBe(0);
    expect(plan.routines).toMatchObject([{ name: 'Push B', exerciseCount: 2 }]);
    expect(plan.newWorkouts).toEqual([]);
    expect(await counts()).toEqual(before);
  });
});

describe('Fusion (US40)', () => {
  it('routine « Push A » déjà présente : la routine importée s’appelle « Push A (2) »', async () => {
    await db.routines.add(routineFixture(bench.id, { name: 'Push A' }));
    const file = fileFixture({
      routines: [{ ...fileFixture().routines[0]!, name: 'Push A' }],
    });
    await applyImport(file);
    const names = (await db.routines.toArray()).map((routine) => routine.name).sort();
    expect(names).toEqual(['Push A', 'Push A (2)']);
  });

  it('numérote à la suite, y compris entre routines du même fichier', () => {
    expect(uniqueRoutineName('Push A', new Set(['Push A', 'Push A (2)']))).toBe('Push A (3)');
    expect(uniqueRoutineName('Pull', new Set(['Push A']))).toBe('Pull');
    const routine = fileFixture().routines[0]!;
    const plan = planImport(fileFixture({ routines: [routine, routine] }), {
      movementIdsByKey: new Map([['developpe-couche', bench.id]]),
      routineNames: new Set(),
      workoutStarts: new Set(),
    });
    expect(plan.ok && plan.value.routines.map((item) => item.name)).toEqual([
      'Push B',
      'Push B (2)',
    ]);
  });

  it('mouvement de clé connue avec un autre nom : le mouvement en base est inchangé', async () => {
    const file = fileFixture({
      movements: [
        ...fileFixture().movements,
        {
          key: 'developpe-couche',
          name: 'Bench press',
          primaryMuscle: 'triceps',
          secondaryMuscles: [],
          type: 'leste',
          notes: 'écrasé ?',
        },
      ],
    });
    const report = await applyImport(file);
    expect(report.movementsAdded).toBe(1);
    expect(await db.movements.get(bench.id)).toEqual(bench);
    // La routine importée cite le mouvement existant.
    const routine = (await db.routines.toArray())[0]!;
    expect(routine.exercises[1]?.movementId).toBe(bench.id);
  });

  it('entraînement de même date de début : ignoré, même écrite autrement', async () => {
    await db.workouts.add(workoutFixture([bench.id], { startedAt: T0 }) as never);
    const workout = {
      name: 'Push A',
      startedAt: '2026-11-30T17:00:00Z',
      endedAt: '2026-11-30T18:05:00Z',
      exercises: [
        {
          movementKey: 'developpe-couche',
          restSec: 120,
          note: '',
          sets: [{ reps: 8, load: 60 }],
        },
      ],
    };
    const later = { ...workout, startedAt: '2026-12-01T17:00:00Z', endedAt: '2026-12-01T18:00Z' };
    const parsed = parseImportText(text(fileFixture({ workouts: [workout, later, later] })));
    if (!parsed.ok) throw new Error(parsed.errors.join('\n'));
    const report = await applyImport(parsed.value);
    expect(report).toMatchObject({ workoutsAdded: 1, workoutsSkipped: 2 });
    const stored = await db.workouts.orderBy('startedAt').toArray();
    expect(stored.map((item) => item.startedAt)).toEqual([T0, '2026-12-01T17:00:00.000Z']);
    expect(stored[1]).toMatchObject({
      status: 'termine',
      movementIds: [bench.id],
      exercises: [{ order: 0, sets: [{ order: 0, reps: 8, load: 60, done: true }] }],
    });
  });
});

describe('Écriture en une seule transaction (US40)', () => {
  it('écrit mouvements et routines, avec les identifiants internes', async () => {
    const report = await applyImport(fileFixture());
    expect(formatImportReport(report)).toBe(
      '1 mouvement ajouté, 1 routine ajoutée, 0 entraînement ignoré',
    );
    const added = await db.movements.where('key').equals('developpe-incline-halteres').first();
    expect(added).toMatchObject({ setupNotes: '', notes: '', archived: false });
    const routine = (await db.routines.toArray())[0]!;
    expect(routine.exercises.map((exercise) => [exercise.movementId, exercise.order])).toEqual([
      [added?.id, 0],
      [bench.id, 1],
    ]);
  });

  it('erreur au milieu de l’écriture : aucune donnée n’est écrite', async () => {
    const workout = workoutFixture([], { startedAt: '2026-12-01T17:00:00.000Z' });
    const file = fileFixture({
      workouts: [
        {
          name: workout.name,
          startedAt: workout.startedAt,
          endedAt: '2026-12-01T18:00:00.000Z',
          exercises: [
            {
              movementKey: 'developpe-incline-halteres',
              restSec: 90,
              note: '',
              sets: [{ reps: 10, load: 22 }],
            },
          ],
        },
      ],
    });
    const before = await counts();
    const spy = vi.spyOn(db.workouts, 'bulkAdd').mockRejectedValueOnce(new Error('Panne'));
    try {
      await expect(applyImport(file)).rejects.toThrow('Panne');
    } finally {
      spy.mockRestore();
    }
    expect(await counts()).toEqual(before);
  });

  it('refuse à l’écriture un fichier devenu invalide, sans rien écrire', async () => {
    const file = fileFixture();
    await db.movements.clear();
    await expect(applyImport(file)).rejects.toBeInstanceOf(ImportRejectedError);
    expect(await counts()).toEqual({ movements: 0, routines: 0, workouts: 0 });
  });
});

describe('Aller-retour avec l’export US37', () => {
  it('un fichier exporté se réimporte sans erreur, entraînements ignorés', async () => {
    const dips = movementFixture({
      key: 'dips',
      name: 'Dips',
      type: 'poids_du_corps',
      secondaryMuscles: [],
      archived: true,
    });
    await db.movements.add(dips);
    await db.routines.add(routineFixture(bench.id, { name: 'Push A' }));
    await db.workouts.add(
      workoutFixture([], {
        bodyweightKg: 78.5,
        exercises: [
          {
            movementId: bench.id,
            order: 0,
            restSec: 150,
            note: 'Large',
            sets: [doneSet(0, 60, 8)],
          },
          { movementId: dips.id, order: 1, restSec: 90, note: '', sets: [doneSet(0, 0, 12, 8.5)] },
        ],
      }) as never,
    );
    const exported = buildExportFile(await readStoredData(), '2026-12-04T10:00:00.000Z');
    const before = await counts();

    const preview = await previewImport(JSON.stringify(exported, null, 2));
    expect(preview.ok).toBe(true);
    if (!preview.ok) return;
    const report = await applyImport(preview.value.file);

    expect(formatImportReport(report)).toBe(
      '0 mouvement ajouté, 1 routine ajoutée, 0 entraînement ajouté, 1 entraînement ignoré',
    );
    expect(await counts()).toEqual({ ...before, routines: before.routines + 1 });
    expect((await db.routines.toArray()).map((routine) => routine.name).sort()).toEqual([
      'Push A',
      'Push A (2)',
    ]);
  });
});

describe('Rapport', () => {
  it('accorde au pluriel à partir de 2', () => {
    expect(
      formatImportReport({
        movementsAdded: 2,
        routinesAdded: 1,
        workoutsAdded: 3,
        workoutsSkipped: 0,
        hasWorkouts: true,
      }),
    ).toBe(
      '2 mouvements ajoutés, 1 routine ajoutée, 3 entraînements ajoutés, 0 entraînement ignoré',
    );
  });
});
