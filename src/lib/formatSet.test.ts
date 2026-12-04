import { formatSetDetail, formatSingleSet, summarizeSets } from './formatSet';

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

describe('formatSetDetail (US34)', () => {
  it('charge, reps et RPE', () => {
    expect(formatSetDetail({ load: 60, reps: 8, rpe: 8 }, 'poids_libre')).toBe('60 kg × 8 · RPE 8');
    expect(formatSetDetail({ load: 62.5, reps: 6, rpe: 8.5 }, 'poids_libre')).toBe(
      '62,5 kg × 6 · RPE 8,5',
    );
  });

  it('sans RPE : « RPE » n’est pas affiché', () => {
    expect(formatSetDetail({ load: 60, reps: 8 }, 'poids_libre')).toBe('60 kg × 8');
  });

  it('poids du corps : « PDC × 10 » ; lest et assistance signés', () => {
    expect(formatSetDetail({ load: 0, reps: 10 }, 'poids_du_corps')).toBe('PDC × 10');
    expect(formatSetDetail({ load: 10, reps: 6 }, 'leste')).toBe('+10 kg × 6');
    expect(formatSetDetail({ load: 0, reps: 6 }, 'leste')).toBe('PDC × 6');
    expect(formatSetDetail({ load: 15, reps: 8 }, 'deleste')).toBe('−15 kg × 8');
  });
});
