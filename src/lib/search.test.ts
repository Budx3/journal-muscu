import { normalizeSearch } from './search';

describe('normalizeSearch', () => {
  it.each([
    ['Développé Couché', 'developpe couche'],
    ['ÉPAULES', 'epaules'],
    ['  Nœud  ', 'noeud'],
    ['', ''],
  ])('« %s » → « %s »', (input, expected) => {
    expect(normalizeSearch(input)).toBe(expected);
  });
});
