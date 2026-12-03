import { formatChrono } from './formatChrono';

const ms = (hours: number, minutes: number, seconds: number) =>
  ((hours * 60 + minutes) * 60 + seconds) * 1000;

describe('formatChrono (US30)', () => {
  it.each([
    [0, '00:00'],
    [999, '00:00'],
    [ms(0, 0, 9), '00:09'],
    [ms(0, 4, 7), '04:07'],
    [ms(0, 59, 59), '59:59'],
    [ms(1, 0, 0), '1:00:00'],
    [ms(0, 65, 3), '1:05:03'],
    [ms(12, 0, 1), '12:00:01'],
  ])('%i ms → %s', (duration, text) => {
    expect(formatChrono(duration)).toBe(text);
  });

  it('ne descend jamais sous zéro (horloge du téléphone reculée)', () => {
    expect(formatChrono(-5000)).toBe('00:00');
  });
});
