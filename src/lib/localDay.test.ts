import { daysSince, formatDaysAgo, localDay } from './localDay';

// Dates construites en heure locale : le résultat ne dépend pas du fuseau de la machine.
const at = (day: number, hour: number) => new Date(2026, 11, day, hour);

describe('localDay', () => {
  it('écrit le jour local en AAAA-MM-JJ', () => {
    expect(localDay(new Date(2026, 0, 5, 23, 30))).toBe('2026-01-05');
  });
});

describe('daysSince', () => {
  it('compte les jours du calendrier, pas les tranches de 24 h', () => {
    expect(daysSince(at(4, 8).toISOString(), at(4, 22))).toBe(0);
    expect(daysSince(at(3, 23).toISOString(), at(4, 1))).toBe(1);
    expect(daysSince(at(1, 12).toISOString(), at(17, 12))).toBe(16);
  });

  it('ne descend pas sous zéro si l’horloge a reculé', () => {
    expect(daysSince(at(6, 12).toISOString(), at(4, 12))).toBe(0);
  });
});

describe('formatDaysAgo', () => {
  it('accorde le nombre de jours', () => {
    expect([0, 1, 16].map(formatDaysAgo)).toEqual([
      'aujourd’hui',
      'il y a 1 jour',
      'il y a 16 jours',
    ]);
  });
});
