import { formatDuration, workoutMinutes } from './formatDuration';

describe('formatDuration', () => {
  it('sous une heure : « 58 min »', () => {
    expect(formatDuration(58)).toBe('58 min');
  });

  it('une heure et plus : « 1 h 05 »', () => {
    expect(formatDuration(65)).toBe('1 h 05');
    expect(formatDuration(60)).toBe('1 h 00');
    expect(formatDuration(135)).toBe('2 h 15');
  });
});

describe('workoutMinutes', () => {
  it('arrondit à la minute', () => {
    expect(workoutMinutes('2026-11-28T17:00:00.000Z', '2026-11-28T17:57:40.000Z')).toBe(58);
  });

  it('au moins 1 minute', () => {
    expect(workoutMinutes('2026-11-28T17:00:00.000Z', '2026-11-28T17:00:10.000Z')).toBe(1);
  });

  it('null quand la fin n’est pas après le début', () => {
    expect(workoutMinutes('2026-11-28T17:00:00.000Z', '2026-11-28T17:00:00.000Z')).toBeNull();
    expect(workoutMinutes('2026-11-28T17:00:00.000Z', '2026-11-28T16:00:00.000Z')).toBeNull();
  });
});
