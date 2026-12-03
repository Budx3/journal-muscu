import { formatSingleSet, summarizeSets } from './formatSet';

const set = (load: number, reps: number) => ({ load, reps });

describe('summarizeSets', () => {
  it('regroupe les séries identiques', () => {
    expect(summarizeSets([set(60, 8), set(60, 8), set(60, 8)], 'poids_libre')).toBe(
      '3 × 8 à 60 kg',
    );
  });

  it('détaille les séries différentes, dans l’ordre', () => {
    expect(summarizeSets([set(60, 8), set(60, 8), set(62.5, 6)], 'poids_libre')).toBe(
      '2 × 8 à 60 kg, 1 × 6 à 62,5 kg',
    );
  });

  it.each([
    ['poids_du_corps', 0, '1 × 10'],
    ['leste', 10, '1 × 10 à +10 kg'],
    ['leste', 0, '1 × 10'],
    ['deleste', 15, '1 × 10 à −15 kg'],
    ['poids_libre', 0, '1 × 10 à 0 kg'],
  ] as const)('%s, charge %d → « %s »', (type, load, expected) => {
    expect(summarizeSets([set(load, 10)], type)).toBe(expected);
  });
});

describe('formatSingleSet', () => {
  it.each([
    ['poids_libre', 62.5, 8, '8 × 62,5 kg'],
    ['poids_du_corps', 0, 12, '12 reps'],
    ['poids_du_corps', 0, 1, '1 rep'],
    ['leste', 12.5, 6, '6 × +12,5 kg'],
    ['deleste', 15, 8, '8 × −15 kg'],
  ] as const)('%s %d kg × %d → « %s »', (type, load, reps, expected) => {
    expect(formatSingleSet({ load, reps }, type)).toBe(expected);
  });
});
