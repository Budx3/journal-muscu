import { parseNumber } from './parseNumber';

describe('parseNumber (US42)', () => {
  it.each([
    ['78', 78],
    ['78,5', 78.5],
    ['78.5', 78.5],
    [' 80 ', 80],
    ['0', 0],
    ['80,', 80],
    [',5', 0.5],
  ])('lit « %s »', (text, value) => {
    expect(parseNumber(text)).toEqual({ kind: 'nombre', value });
  });

  it.each(['', '   '])('« %s » est un champ vide', (text) => {
    expect(parseNumber(text)).toEqual({ kind: 'vide' });
  });

  it.each(['-5', 'abc', '7,8,5', '1e3', '12 kg', ',', '9'.repeat(400)])('refuse « %s »', (text) => {
    expect(parseNumber(text)).toEqual({ kind: 'invalide' });
  });
});
