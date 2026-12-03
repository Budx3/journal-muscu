import { MAX_REST_SEC, MIN_REST_SEC, stepRest } from './restSteps';

describe('Paliers du repos (US29)', () => {
  it('à 1:00 : + donne 1:15, − donne 0:55', () => {
    expect(stepRest(60, 'up')).toBe(75);
    expect(stepRest(60, 'down')).toBe(55);
  });

  it('à 3:00 : + donne 4:00, − donne 2:45', () => {
    expect(stepRest(180, 'up')).toBe(240);
    expect(stepRest(180, 'down')).toBe(165);
  });

  it.each([
    [30, 35, 25],
    [55, 60, 50],
    [75, 90, 60],
    [120, 135, 105],
    [165, 180, 150],
    [240, 300, 180],
  ])('%i s : + %i s, − %i s', (seconds, up, down) => {
    expect(stepRest(seconds, 'up')).toBe(up);
    expect(stepRest(seconds, 'down')).toBe(down);
  });

  it('le maximum est 10:00 et le minimum 0:05', () => {
    expect(MAX_REST_SEC).toBe(600);
    expect(MIN_REST_SEC).toBe(5);
    expect(stepRest(600, 'up')).toBe(600);
    expect(stepRest(540, 'up')).toBe(600);
    expect(stepRest(5, 'down')).toBe(5);
    expect(stepRest(10, 'down')).toBe(5);
  });

  it('une valeur hors grille rejoint le palier suivant', () => {
    expect(stepRest(130, 'up')).toBe(135);
    expect(stepRest(130, 'down')).toBe(120);
    expect(stepRest(0, 'up')).toBe(5);
    expect(stepRest(0, 'down')).toBe(5);
    expect(stepRest(700, 'down')).toBe(600);
  });
});
