import { db } from '../../data/db';
import { saveWorkout } from '../../data/workouts';
import { newId } from '../../lib/ids';
import {
  clearDatabase,
  doneSet,
  emptySet,
  movementFixture,
  workoutFixture,
} from '../../test/dataFixtures';
import { formatLastTime, getLastSets, pickLastSets } from './lastTime';

const bench = movementFixture();
const squat = movementFixture({ key: 'squat', name: 'Squat' });

function finished(startedAt: string, endedAt: string, sets = [doneSet(0, 60, 8)]) {
  return workoutFixture([], {
    startedAt,
    endedAt,
    exercises: [{ movementId: bench.id, order: 0, restSec: 120, note: '', sets }],
  });
}

describe('pickLastSets', () => {
  it('prend le dernier entraînement terminé, séries dans l’ordre', () => {
    const latest = finished('2026-12-01T17:00:00.000Z', '2026-12-01T18:00:00.000Z', [
      doneSet(1, 62.5, 8),
      doneSet(0, 60, 8),
      doneSet(2, 65, 6),
    ]);
    const older = finished('2026-11-28T17:00:00.000Z', '2026-11-28T18:00:00.000Z');
    expect(pickLastSets([latest, older], bench.id)).toEqual([
      { load: 60, reps: 8 },
      { load: 62.5, reps: 8 },
      { load: 65, reps: 6 },
    ]);
  });

  it('ignore l’entraînement en cours et ses séries non validées', () => {
    const inProgress = workoutFixture([], {
      status: 'en_cours',
      endedAt: undefined,
      startedAt: '2026-12-03T17:00:00.000Z',
      exercises: [
        {
          movementId: bench.id,
          order: 0,
          restSec: 120,
          note: '',
          sets: [doneSet(0, 100, 1), emptySet(1)],
        },
      ],
    });
    const last = finished('2026-12-01T17:00:00.000Z', '2026-12-01T18:00:00.000Z');
    expect(pickLastSets([inProgress, last], bench.id)).toEqual([{ load: 60, reps: 8 }]);
  });

  it('mouvement jamais réalisé : aucune série', () => {
    expect(pickLastSets([], bench.id)).toEqual([]);
  });
});

describe('getLastSets', () => {
  beforeEach(async () => {
    await clearDatabase();
    await db.movements.bulkAdd([bench, squat]);
  });

  it('3 séries de développé couché la dernière fois : lignes 1 à 3 remplies, ligne 4 « — »', async () => {
    await saveWorkout(
      finished('2026-11-28T17:00:00.000Z', '2026-11-28T18:00:00.000Z', [doneSet(0, 50, 10)]),
    );
    await saveWorkout(
      finished('2026-12-01T17:00:00.000Z', '2026-12-01T18:00:00.000Z', [
        doneSet(0, 60, 8),
        doneSet(1, 62.5, 8),
        doneSet(2, 65, 6),
      ]),
    );
    const sets = await getLastSets(bench.id);
    expect([0, 1, 2, 3].map((rank) => formatLastTime(sets[rank], 'poids_libre'))).toEqual([
      '60 kg × 8',
      '62,5 kg × 8',
      '65 kg × 6',
      '—',
    ]);
  });

  it('mouvement jamais réalisé : toutes les lignes affichent « — »', async () => {
    await saveWorkout(finished('2026-12-01T17:00:00.000Z', '2026-12-01T18:00:00.000Z'));
    const sets = await getLastSets(squat.id);
    expect([0, 1, 2].map((rank) => formatLastTime(sets[rank], 'poids_libre'))).toEqual([
      '—',
      '—',
      '—',
    ]);
  });

  it('la requête utilise l’index *movementIds', async () => {
    const where = vi.spyOn(db.workouts, 'where');
    await getLastSets(newId());
    expect(where).toHaveBeenCalledWith('movementIds');
    where.mockRestore();
  });
});

describe('formatLastTime', () => {
  it('formate selon le type de mouvement', () => {
    expect(formatLastTime({ load: 60, reps: 8 }, 'poids_libre')).toBe('60 kg × 8');
    expect(formatLastTime({ load: 0, reps: 10 }, 'poids_du_corps')).toBe('PDC × 10');
    expect(formatLastTime({ load: 10, reps: 6 }, 'leste')).toBe('+10 kg × 6');
    expect(formatLastTime({ load: 15, reps: 8 }, 'deleste')).toBe('−15 kg × 8');
    expect(formatLastTime({ load: 0, reps: 5 }, 'leste')).toBe('PDC × 5');
    expect(formatLastTime(undefined, 'poids_libre')).toBe('—');
  });
});
