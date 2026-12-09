// @vitest-environment node
import {
  choosePrimary,
  EMPTY_DRAFT,
  equipmentForDraft,
  toggleSecondary,
  toMovementInput,
} from './movementDraft';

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
      // Matériel déduit du nom tant qu'il n'est pas choisi (US45).
      equipment: 'poulie',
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

describe('matériel du formulaire (US45)', () => {
  it('rien tant que le nom est vide', () => {
    expect(equipmentForDraft(EMPTY_DRAFT)).toBeUndefined();
  });

  it('pré-rempli depuis le nom, il suit la saisie', () => {
    expect(equipmentForDraft({ ...FILLED, name: 'Écarté' })).toBe('autre');
    expect(equipmentForDraft({ ...FILLED, name: 'Écarté poulie vis-à-vis' })).toBe('poulie');
    expect(equipmentForDraft({ ...FILLED, name: 'Dips', type: 'leste' })).toBe('poids_du_corps');
  });

  it('un choix manuel l’emporte sur la déduction, même si le nom change ensuite', () => {
    const chosen = { ...FILLED, name: 'Écarté poulie vis-à-vis', equipment: 'machine' } as const;
    expect(equipmentForDraft(chosen)).toBe('machine');
    expect(equipmentForDraft({ ...chosen, name: 'Écarté haltères' })).toBe('machine');
    expect(toMovementInput(chosen)?.equipment).toBe('machine');
  });
});
