import { MUSCLES } from '../../data/schemas';
import { movementFixture } from '../../test/dataFixtures';
import { filterMovements } from './filterMovements';
import { isInGroup, MUSCLE_GROUPS } from './groups';

describe('groupes de filtre', () => {
  it.each([
    ['pectoraux', ['pectoraux']],
    ['dos', ['dos']],
    ['epaules', ['epaules']],
    ['bras', ['biceps', 'triceps']],
    ['jambes', ['quadriceps', 'ischios', 'fessiers', 'mollets']],
    ['abdos', ['abdos']],
    ['tous', [...MUSCLES]],
  ] as const)('%s ↔ muscles', (groupId, expected) => {
    expect(MUSCLES.filter((muscle) => isInGroup(muscle, groupId))).toEqual(expected);
  });

  it('proposés dans l’ordre du ticket', () => {
    expect(MUSCLE_GROUPS.map((group) => group.label)).toEqual([
      'Tous',
      'Pectoraux',
      'Dos',
      'Épaules',
      'Bras',
      'Jambes',
      'Abdos',
    ]);
  });
});

describe('filterMovements', () => {
  const bench = movementFixture({ name: 'Développé couché' });
  const curl = movementFixture({
    name: 'Curl barre',
    primaryMuscle: 'biceps',
    secondaryMuscles: [],
  });
  const raise = movementFixture({
    name: 'Élévations latérales',
    primaryMuscle: 'epaules',
    secondaryMuscles: [],
  });
  const all = [curl, bench, raise];

  it('cherche dans le nom sans accents ni casse', () => {
    expect(filterMovements(all, 'DEVEL', 'tous')).toEqual([bench]);
  });

  it('cherche dans les muscles principal et secondaires', () => {
    expect(filterMovements(all, 'epaules', 'tous')).toEqual([bench, raise]);
  });

  it('filtre sur le muscle principal seulement', () => {
    // Le développé couché a les triceps en secondaire : il n'est pas dans « Bras ».
    expect(filterMovements(all, '', 'bras')).toEqual([curl]);
  });

  it('combine recherche et groupe', () => {
    expect(filterMovements(all, 'epaules', 'epaules')).toEqual([raise]);
    expect(filterMovements(all, 'curl', 'dos')).toEqual([]);
  });

  describe('filtre par type (US20)', () => {
    const row = movementFixture({
      name: 'Rowing barre',
      primaryMuscle: 'dos',
      secondaryMuscles: ['biceps'],
      type: 'poids_libre',
    });
    const pullUp = movementFixture({
      name: 'Traction',
      primaryMuscle: 'dos',
      secondaryMuscles: ['biceps'],
      type: 'poids_du_corps',
    });
    const library = [...all, row, pullUp];

    it('« dos » et Poids libre : seuls les mouvements de dos en poids libre', () => {
      expect(filterMovements(library, 'dos', 'tous', 'poids_libre')).toEqual([row]);
    });

    it('type, groupe et recherche se combinent', () => {
      expect(filterMovements(library, '', 'dos', 'poids_du_corps')).toEqual([pullUp]);
      expect(filterMovements(library, 'traction', 'dos', 'poids_libre')).toEqual([]);
      expect(filterMovements(library, '', 'tous', 'tous')).toEqual(library);
    });
  });
});
