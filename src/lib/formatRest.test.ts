import { formatRest } from './formatRest';

describe('formatRest', () => {
  it.each([
    [120, '2:00'],
    [90, '1:30'],
    [55, '0:55'],
    [5, '0:05'],
    [600, '10:00'],
    [0, '0:00'],
    [-3, '0:00'],
  ])('%i s → %s', (seconds, text) => {
    expect(formatRest(seconds)).toBe(text);
  });
});
