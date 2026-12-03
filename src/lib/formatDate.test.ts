import { formatDay } from './formatDate';

describe('formatDay', () => {
  const now = new Date('2026-12-03T12:00:00.000Z');

  it('année en cours : jour et mois', () => {
    expect(formatDay('2026-11-26T12:00:00.000Z', now)).toBe('26 nov.');
  });

  it('autre année : avec l’année', () => {
    expect(formatDay('2025-11-26T12:00:00.000Z', now)).toBe('26 nov. 2025');
  });
});
