import { formatDecimal, parseLoad, parseReps, parseRpe, RPE_ERROR } from './setFields';

describe('parseLoad', () => {
  it('accepte la virgule et le point', () => {
    expect(parseLoad('62,5')).toEqual({ ok: true, value: 62.5 });
    expect(parseLoad('62.5')).toEqual({ ok: true, value: 62.5 });
    expect(parseLoad('0')).toEqual({ ok: true, value: 0 });
  });

  it('un champ vide vaut null', () => {
    expect(parseLoad('')).toEqual({ ok: true, value: null });
    expect(parseLoad('  ')).toEqual({ ok: true, value: null });
  });

  it('refuse le négatif et le texte', () => {
    expect(parseLoad('-5').ok).toBe(false);
    expect(parseLoad('abc').ok).toBe(false);
  });
});

describe('parseReps', () => {
  it('accepte un entier ≥ 0', () => {
    expect(parseReps('8')).toEqual({ ok: true, value: 8 });
    expect(parseReps('0')).toEqual({ ok: true, value: 0 });
  });

  it('refuse un décimal', () => {
    expect(parseReps('8,5').ok).toBe(false);
  });
});

describe('parseRpe', () => {
  it('accepte de 1 à 10 par pas de 0,5', () => {
    expect(parseRpe('1')).toEqual({ ok: true, value: 1 });
    expect(parseRpe('7,5')).toEqual({ ok: true, value: 7.5 });
    expect(parseRpe('10')).toEqual({ ok: true, value: 10 });
    expect(parseRpe('')).toEqual({ ok: true, value: null });
  });

  it('refuse 11, 0,5 et 7,3 avec un message', () => {
    expect(parseRpe('11')).toEqual({ ok: false, error: RPE_ERROR });
    expect(parseRpe('0,5')).toEqual({ ok: false, error: RPE_ERROR });
    expect(parseRpe('7,3')).toEqual({ ok: false, error: RPE_ERROR });
  });
});

describe('formatDecimal', () => {
  it('écrit la virgule française et vide pour null', () => {
    expect(formatDecimal(62.5)).toBe('62,5');
    expect(formatDecimal(60)).toBe('60');
    expect(formatDecimal(null)).toBe('');
    expect(formatDecimal(undefined)).toBe('');
  });
});
