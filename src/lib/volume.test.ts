import { formatVolume, movedWeight, setVolume, totalVolume, type VolumeSet } from './volume';

const sets = (count: number, set: VolumeSet): VolumeSet[] =>
  Array.from({ length: count }, () => set);

describe('volume (B2, US31)', () => {
  it('poids libre : 3 × 8 × 60 kg font 1 440 kg', () => {
    expect(totalVolume(sets(3, { type: 'poids_libre', load: 60, reps: 8 }), undefined)).toBe(1440);
  });

  it('poids du corps : 78 kg et 3 × 10 dips font 2 340 kg, la charge saisie est ignorée', () => {
    expect(totalVolume(sets(3, { type: 'poids_du_corps', load: 0, reps: 10 }), 78)).toBe(2340);
    expect(setVolume({ type: 'poids_du_corps', load: 5, reps: 10 }, 78)).toBe(780);
  });

  it('lesté : (poids de corps + lest) × reps', () => {
    expect(setVolume({ type: 'leste', load: 20, reps: 5 }, 78)).toBe(490);
  });

  it('délesté : (poids de corps − assistance) × reps', () => {
    expect(setVolume({ type: 'deleste', load: 30, reps: 8 }, 78)).toBe(384);
  });

  it('délesté : une assistance de 90 kg pour 78 kg donne 0, jamais négatif', () => {
    expect(movedWeight('deleste', 90, 78)).toBe(0);
    expect(setVolume({ type: 'deleste', load: 90, reps: 8 }, 78)).toBe(0);
  });

  it('poids de corps inconnu : le volume des tractions lestées n’est pas calculé', () => {
    expect(setVolume({ type: 'leste', load: 10, reps: 6 }, undefined)).toBeNull();
    expect(
      totalVolume(
        [
          { type: 'poids_libre', load: 60, reps: 8 },
          { type: 'leste', load: 10, reps: 6 },
        ],
        undefined,
      ),
    ).toBeNull();
  });

  it('poids de corps inconnu : poids du corps et délesté ne sont pas calculés non plus', () => {
    expect(movedWeight('poids_du_corps', 0, undefined)).toBeNull();
    expect(movedWeight('deleste', 20, undefined)).toBeNull();
  });

  it('poids de corps inconnu : le poids libre reste calculé', () => {
    expect(totalVolume([{ type: 'poids_libre', load: 62.5, reps: 4 }], undefined)).toBe(250);
  });

  it('sans série validée, le volume vaut 0', () => {
    expect(totalVolume([], undefined)).toBe(0);
  });
});

describe('formatVolume', () => {
  it('sépare les milliers à la française et arrondit au kg', () => {
    expect(formatVolume(1440).replace(/\s/g, ' ')).toBe('1 440');
    expect(formatVolume(187.5)).toBe('188');
    expect(formatVolume(0)).toBe('0');
  });

  it('affiche « — » quand le volume n’est pas calculé', () => {
    expect(formatVolume(null)).toBe('—');
  });
});
