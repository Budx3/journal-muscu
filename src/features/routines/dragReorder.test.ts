// @vitest-environment node
import { AUTO_SCROLL_EDGE, autoScrollSpeed, dropIndex, shiftOf } from './dragReorder';

/** Trois cartes de 100 px séparées de 12 px : milieux à 50, 162 et 274. */
const boxes = [
  { top: 0, height: 100 },
  { top: 112, height: 100 },
  { top: 224, height: 100 },
];

describe('dropIndex (US17)', () => {
  it('sans mouvement, la carte reste à sa place', () => {
    expect(dropIndex(boxes, 2, 274)).toBe(2);
    expect(dropIndex(boxes, 0, 50)).toBe(0);
  });

  it('3e carte remontée au-dessus du milieu de la 1re : position 1', () => {
    expect(dropIndex(boxes, 2, 40)).toBe(0);
  });

  it('3e carte entre les milieux des deux premières : position 2', () => {
    expect(dropIndex(boxes, 2, 100)).toBe(1);
  });

  it('1re carte descendue sous le milieu de la dernière : dernière position', () => {
    expect(dropIndex(boxes, 0, 300)).toBe(2);
  });

  it('au-delà des bords, la cible reste dans la liste', () => {
    expect(dropIndex(boxes, 1, -500)).toBe(0);
    expect(dropIndex(boxes, 1, 5000)).toBe(2);
  });
});

describe('shiftOf (US17)', () => {
  it('en remontant la 3e carte en tête, les deux premières descendent d’un cran', () => {
    expect([0, 1, 2].map((index) => shiftOf(index, 2, 0, 112))).toEqual([112, 112, 0]);
  });

  it('en descendant la 1re carte en 2e position, seule la 2e remonte', () => {
    expect([0, 1, 2].map((index) => shiftOf(index, 0, 1, 112))).toEqual([0, -112, 0]);
  });

  it('sans changement de position, rien ne bouge', () => {
    expect([0, 1, 2].map((index) => shiftOf(index, 1, 1, 112))).toEqual([0, 0, 0]);
  });
});

describe('autoScrollSpeed (US17)', () => {
  it('ne défile pas loin des bords', () => {
    expect(autoScrollSpeed(400, 800)).toBe(0);
    expect(autoScrollSpeed(AUTO_SCROLL_EDGE, 800)).toBe(0);
  });

  it('remonte près du haut, descend près du bas, plus vite au bord', () => {
    expect(autoScrollSpeed(60, 800)).toBeLessThan(0);
    expect(autoScrollSpeed(780, 800)).toBeGreaterThan(0);
    expect(autoScrollSpeed(0, 800)).toBeLessThan(autoScrollSpeed(60, 800));
    expect(autoScrollSpeed(800, 800)).toBeGreaterThan(autoScrollSpeed(780, 800));
  });
});
