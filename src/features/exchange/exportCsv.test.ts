import { db } from '../../data/db';
import { getSettings } from '../../data/settings';
import {
  clearDatabase,
  doneSet,
  emptySet,
  movementFixture,
  workoutFixture,
} from '../../test/dataFixtures';
import { buildCsv, exportHistoryAsCsv } from './exportCsv';
import { captureDownloads } from '../../platform/testFiles';

const bench = movementFixture();
// Midi en heure locale : la date écrite ne dépend pas du fuseau de la machine.
const noon = (day: number) => new Date(2026, 10, day, 12).toISOString();

const pushA = workoutFixture([], {
  name: 'Push A',
  startedAt: noon(28),
  endedAt: noon(28),
  bodyweightKg: 78.5,
  exercises: [
    {
      movementId: bench.id,
      order: 0,
      restSec: 120,
      note: '',
      sets: [doneSet(0, 62.5, 8, 8.5), doneSet(1, 60, 7)],
    },
  ],
});

const HEADER =
  'date;entrainement;mouvement;muscle_principal;type;materiel;serie;charge_kg;reps;rpe;poids_corps_kg;note';

const linesOf = (csv: string) => csv.slice(1).split('\r\n').slice(0, -1);

describe('génération CSV (US38)', () => {
  it('commence par le BOM UTF-8 et l’en-tête', () => {
    const csv = buildCsv([], []);
    expect(csv).toBe(`\uFEFF${HEADER}\r\n`);
  });

  it('écrit une ligne par série, avec la virgule décimale', () => {
    expect(linesOf(buildCsv([pushA], [bench]))).toEqual([
      HEADER,
      '2026-11-28;Push A;Développé couché;Pectoraux;Poids libre;Barre;1;62,5;8;8,5;78,5;',
      '2026-11-28;Push A;Développé couché;Pectoraux;Poids libre;Barre;2;60;7;;78,5;',
    ]);
  });

  it('échappe les points-virgules, les guillemets et les retours à la ligne', () => {
    const workout = workoutFixture([], {
      name: 'Haut ; bas',
      startedAt: noon(27),
      endedAt: noon(27),
      exercises: [
        {
          movementId: bench.id,
          order: 0,
          restSec: 120,
          note: 'Prise "large"\nlentement',
          sets: [doneSet(0, 60, 8)],
        },
      ],
    });
    expect(buildCsv([workout], [bench])).toContain(
      '2026-11-27;"Haut ; bas";Développé couché;Pectoraux;Poids libre;Barre;1;60;8;;;"Prise ""large""\nlentement"\r\n',
    );
  });

  it('classe du plus ancien au plus récent et ignore l’entraînement en cours', () => {
    const older = workoutFixture([bench.id], {
      name: 'Pull',
      startedAt: noon(20),
      endedAt: noon(20),
    });
    const running = workoutFixture([], {
      name: 'En cours',
      status: 'en_cours',
      startedAt: noon(29),
      endedAt: undefined,
      exercises: [
        {
          movementId: bench.id,
          order: 0,
          restSec: 60,
          note: '',
          sets: [doneSet(0, 50, 5), emptySet(1)],
        },
      ],
    });
    const names = linesOf(buildCsv([pushA, running, older], [bench])).map(
      (line) => line.split(';')[1],
    );
    expect(names).toEqual(['entrainement', 'Pull', 'Push A', 'Push A']);
  });
});

describe('export CSV (US38)', () => {
  const downloads = captureDownloads();

  beforeEach(async () => {
    await clearDatabase();
    await db.movements.add(bench);
    await db.workouts.add(pushA as never);
  });

  it('télécharge le fichier daté sans compter comme une sauvegarde', async () => {
    expect(await exportHistoryAsCsv(new Date(2026, 11, 4, 11))).toBe('telecharge');
    expect(downloads.names()).toEqual(['journal-muscu-historique-2026-12-04.csv']);
    expect(await downloads.files()[0]?.text()).toContain('62,5');
    expect((await getSettings()).lastExportAt).toBeUndefined();
  });
});
