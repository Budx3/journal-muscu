import { FALLBACK_MOVEMENT_KEY, slugifyMovementName, uniqueMovementKey } from './movementKey';

describe('slugifyMovementName', () => {
  it.each([
    ['Développé couché', 'developpe-couche'],
    ['  Squat  ', 'squat'],
    ['Élévations latérales (haltères)', 'elevations-laterales-halteres'],
    ['Tirage poulie haute - prise large', 'tirage-poulie-haute-prise-large'],
    ['Curl biceps 21', 'curl-biceps-21'],
    ['Hip thrust à la machine', 'hip-thrust-a-la-machine'],
    ['Nœud Œuf', 'noeud-oeuf'],
    ['Crunch « bicyclette »', 'crunch-bicyclette'],
    ['DIPS___lestés', 'dips-lestes'],
  ])('« %s » → %s', (name, key) => {
    expect(slugifyMovementName(name)).toBe(key);
  });

  it('se replie sur « mouvement » quand le nom ne contient ni lettre ni chiffre', () => {
    expect(slugifyMovementName('???')).toBe(FALLBACK_MOVEMENT_KEY);
    expect(slugifyMovementName('')).toBe(FALLBACK_MOVEMENT_KEY);
  });

  it('produit toujours une clé au format attendu', () => {
    for (const name of ['Développé couché', '--a--', 'É', '42', 'x y']) {
      expect(slugifyMovementName(name)).toMatch(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
    }
  });
});

describe('uniqueMovementKey', () => {
  it('garde la clé si elle est libre', () => {
    expect(uniqueMovementKey('developpe-couche', new Set())).toBe('developpe-couche');
  });

  it('ajoute -2, puis -3… en cas de collision', () => {
    expect(uniqueMovementKey('developpe-couche', new Set(['developpe-couche']))).toBe(
      'developpe-couche-2',
    );
    expect(
      uniqueMovementKey('developpe-couche', new Set(['developpe-couche', 'developpe-couche-2'])),
    ).toBe('developpe-couche-3');
  });

  it('saute un suffixe déjà pris par un autre nom', () => {
    // « Développé couché 2 » a pris developpe-couche-2.
    const taken = new Set(['developpe-couche', 'developpe-couche-2']);
    expect(uniqueMovementKey('developpe-couche', taken)).toBe('developpe-couche-3');
  });
});
