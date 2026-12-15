import { db } from '../../data/db';
import { exchangeFileSchema } from '../../data/exchangeSchemas';
import { getSettings } from '../../data/settings';
import {
  clearDatabase,
  doneSet,
  emptySet,
  movementFixture,
  plannedSet,
  routineFixture,
  T0,
  T1,
  workoutFixture,
} from '../../test/dataFixtures';
import { buildExportFile, exportAllAsJson, readStoredData } from './exportJson';
import { captureDownloads, stubShare } from '../../platform/testFiles';

const bench = movementFixture({ image: new Blob(['photo']), setupNotes: 'Banc cran 3' });
const dips = movementFixture({
  key: 'dips',
  name: 'Dips',
  type: 'poids_du_corps',
  secondaryMuscles: [],
  archived: true,
});
const routine = routineFixture(bench.id, { name: 'Push A' });
const finished = workoutFixture([], {
  name: 'Push A',
  routineId: routine.id,
  bodyweightKg: 78.5,
  exercises: [
    {
      movementId: dips.id,
      order: 1,
      restSec: 90,
      note: '',
      sets: [doneSet(0, 0, 12)],
    },
    {
      movementId: bench.id,
      order: 0,
      restSec: 150,
      note: 'Prise large',
      sets: [{ ...doneSet(1, 62.5, 7), planned: plannedSet(60, 8) }, doneSet(0, 62.5, 8, 8.5)],
    },
  ],
});
const inProgress = workoutFixture([], {
  name: 'En cours',
  status: 'en_cours',
  endedAt: undefined,
  exercises: [{ movementId: bench.id, order: 0, restSec: 60, note: '', sets: [emptySet(0)] }],
});

const EXPORTED_AT = '2026-12-04T10:00:00.000Z';
const UUID = /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/;

beforeEach(async () => {
  await clearDatabase();
  await db.movements.bulkAdd([bench, dips]);
  await db.routines.add(routine);
  await db.workouts.bulkAdd([finished, inProgress] as never);
});

const build = async () => buildExportFile(await readStoredData(), EXPORTED_AT);

describe('conversion base → JSON (US37)', () => {
  it('cite les mouvements par clé, dans l’ordre des exercices et des séries', async () => {
    const file = await build();
    expect(file).toMatchObject({ format: 'journal-muscu', version: 1, exportedAt: EXPORTED_AT });
    expect(file.movements).toEqual([
      {
        key: 'developpe-couche',
        name: 'Développé couché',
        primaryMuscle: 'pectoraux',
        secondaryMuscles: ['triceps', 'epaules'],
        type: 'poids_libre',
        equipment: 'barre',
        setupNotes: 'Banc cran 3',
        notes: '',
        archived: false,
      },
      expect.objectContaining({ key: 'dips', archived: true }),
    ]);
    expect(file.routines).toEqual([
      {
        name: 'Push A',
        exercises: [
          {
            movementKey: 'developpe-couche',
            restSec: 150,
            plannedSets: [plannedSet(60, 8), plannedSet(60, 8)],
          },
        ],
      },
    ]);
    expect(file.workouts).toEqual([
      {
        name: 'Push A',
        startedAt: T0,
        endedAt: T1,
        bodyweightKg: 78.5,
        exercises: [
          {
            movementKey: 'developpe-couche',
            restSec: 150,
            note: 'Prise large',
            sets: [
              { reps: 8, load: 62.5, rpe: 8.5 },
              { reps: 7, load: 62.5 },
            ],
          },
          { movementKey: 'dips', restSec: 90, note: '', sets: [{ reps: 12, load: 0 }] },
        ],
      },
    ]);
  });

  it('n’exporte pas l’entraînement en cours', async () => {
    expect((await build()).workouts.map((workout) => workout.name)).toEqual(['Push A']);
  });

  it('n’écrit aucun id interne', async () => {
    const file = await build();
    expect(JSON.stringify(file)).not.toMatch(UUID);
  });

  it('aller-retour : le texte exporté valide le schéma de l’import', async () => {
    const file = await build();
    const read = exchangeFileSchema.safeParse(JSON.parse(JSON.stringify(file)));
    expect(read.error).toBeUndefined();
    expect(read.data).toEqual(file);
  });
});

describe('export complet (US37)', () => {
  const downloads = captureDownloads();
  const now = new Date(2026, 11, 4, 11, 0);

  it('télécharge journal-muscu-AAAA-MM-JJ.json et note la date de sauvegarde', async () => {
    expect(await exportAllAsJson(now)).toBe('telecharge');
    expect(downloads.names()).toEqual(['journal-muscu-2026-12-04.json']);
    const text = await downloads.files()[0]?.text();
    expect(exchangeFileSchema.safeParse(JSON.parse(text ?? '')).success).toBe(true);
    expect((await getSettings()).lastExportAt).toBe(now.toISOString());
  });

  it('partage annulé : la date de sauvegarde ne change pas', async () => {
    stubShare(() => Promise.reject(new DOMException('Annulé', 'AbortError')));
    expect(await exportAllAsJson(now)).toBe('annule');
    expect((await getSettings()).lastExportAt).toBeUndefined();
  });
});
