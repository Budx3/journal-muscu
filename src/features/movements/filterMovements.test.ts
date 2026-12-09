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

  describe('filtre par matériel (US45, à la place du type)', () => {
    const row = movementFixture({
      name: 'Rowing barre',
      primaryMuscle: 'dos',
      secondaryMuscles: ['biceps'],
      equipment: 'barre',
    });
    const pullUp = movementFixture({
      name: 'Traction',
      primaryMuscle: 'dos',
      secondaryMuscles: ['biceps'],
      type: 'poids_du_corps',
      equipment: 'poids_du_corps',
    });
    const dumbbellPress = movementFixture({ name: 'Développé haltères', equipment: 'halteres' });
    const pulldown = movementFixture({
      name: 'Tirage vertical',
      primaryMuscle: 'dos',
      secondaryMuscles: [],
      equipment: 'poulie',
    });
    const library = [...all, row, pullUp, dumbbellPress, pulldown];

    it('« dos » et Barre : seuls les mouvements de dos à la barre', () => {
      expect(filterMovements(library, 'dos', 'tous', 'barre')).toEqual([row]);
    });

    it('matériel, groupe et recherche se combinent', () => {
      expect(filterMovements(library, '', 'pectoraux', 'halteres')).toEqual([dumbbellPress]);
      expect(filterMovements(library, '', 'dos', 'poids_du_corps')).toEqual([pullUp]);
      expect(filterMovements(library, 'traction', 'dos', 'barre')).toEqual([]);
      expect(filterMovements(library, '', 'tous', 'tous')).toEqual(library);
    });

    it('le type ne filtre plus : un mouvement lesté reste dans son matériel', () => {
      const dips = movementFixture({ name: 'Dips', type: 'leste', equipment: 'poids_du_corps' });
      expect(filterMovements([dips], '', 'tous', 'poids_du_corps')).toEqual([dips]);
    });

    it('la recherche trouve le libellé du matériel, sans accents', () => {
      expect(filterMovements(library, 'poulie', 'tous')).toEqual([pulldown]);
      expect(filterMovements(library, 'HALTERES', 'tous')).toEqual([dumbbellPress]);
    });
  });
});
