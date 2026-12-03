// @vitest-environment node
import { choosePrimary, EMPTY_DRAFT, toggleSecondary, toMovementInput } from './movementDraft';

const FILLED = {
  ...EMPTY_DRAFT,
  name: '  Écarté poulie ',
  primaryMuscle: 'pectoraux',
  type: 'poids_libre',
} as const;

describe('validation du formulaire (US11)', () => {
  it('nom, muscle principal et type suffisent ; le nom est nettoyé', () => {
    expect(toMovementInput({ ...FILLED, secondaryMuscles: [] })).toMatchObject({
      name: 'Écarté poulie',
      primaryMuscle: 'pectoraux',
      type: 'poids_libre',
    });
  });

  it.each([
    ['nom vide', { name: '' }],
    ['nom fait d’espaces', { name: '   ' }],
    ['muscle principal absent', { primaryMuscle: undefined }],
    ['type absent', { type: undefined }],
  ])('refuse : %s', (_label, missing) => {
    expect(toMovementInput({ ...FILLED, secondaryMuscles: [], ...missing })).toBeNull();
  });
});

describe('exclusion principal / secondaire (US11)', () => {
  it('choisir un muscle en principal le retire des secondaires', () => {
    const draft = { ...EMPTY_DRAFT, secondaryMuscles: ['pectoraux' as const, 'triceps' as const] };
    expect(choosePrimary(draft, 'pectoraux').secondaryMuscles).toEqual(['triceps']);
  });

  it('le muscle principal ne peut pas être ajouté en secondaire', () => {
    const draft = choosePrimary(EMPTY_DRAFT, 'dos');
    expect(toggleSecondary(draft, 'dos').secondaryMuscles).toEqual([]);
  });

  it('un secondaire s’ajoute puis se retire', () => {
    const added = toggleSecondary(EMPTY_DRAFT, 'biceps');
    expect(added.secondaryMuscles).toEqual(['biceps']);
    expect(toggleSecondary(added, 'biceps').secondaryMuscles).toEqual([]);
  });
});
