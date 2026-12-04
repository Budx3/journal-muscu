import { doneSet, workoutFixture } from '../../test/dataFixtures';
import { countSets, setCountLabel, workoutLine } from './summary';

const now = new Date('2026-12-03T12:00:00.000Z');

describe('ligne de l’historique (US33)', () => {
  it('date courte, durée et nombre de séries', () => {
    const workout = workoutFixture(['a', 'b'], {
      startedAt: '2026-11-28T17:00:00.000Z',
      endedAt: '2026-11-28T17:58:00.000Z',
    });
    expect(workoutLine(workout, now)).toBe('28 nov. · 58 min · 2 séries');
  });

  it('durée d’une heure et plus : « 1 h 05 »', () => {
    const workout = workoutFixture(['a'], {
      startedAt: '2026-11-28T17:00:00.000Z',
      endedAt: '2026-11-28T18:05:00.000Z',
    });
    expect(workoutLine(workout, now)).toBe('28 nov. · 1 h 05 · 1 série');
  });

  it('compte toutes les séries de tous les exercices', () => {
    const workout = workoutFixture(['a', 'b']);
    workout.exercises[0]?.sets.push(doneSet(1, 60, 8), doneSet(2, 60, 7));
    expect(countSets(workout)).toBe(4);
    expect(setCountLabel(4)).toBe('4 séries');
  });
});
