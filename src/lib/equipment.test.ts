import { EQUIPMENTS } from '../data/schemas';
import { equipmentOf } from './equipment';

describe('equipmentOf (US45)', () => {
  it.each([
    // Haltères
    ['Curl haltère', 'halteres'],
    ['Développé incliné haltères', 'halteres'],
    ['Squat bulgare', 'halteres'],
    ['Élévation latérale', 'halteres'],
    ['Élévations latérales', 'halteres'],
    ['Oiseau', 'halteres'],
    ['Curl marteau', 'halteres'],
    // Kettlebell
    ['Swing kettlebell', 'kettlebell'],
    // Poulie
    ['Extension triceps poulie', 'poulie'],
    ['Curl câble', 'poulie'],
    ['Écarté vis-à-vis', 'poulie'],
    ['Face pull', 'poulie'],
    ['Tirage vertical', 'poulie'],
    // Machine
    ['Pec deck machine', 'machine'],
    ['Presse à cuisses', 'machine'],
    ['Squat Smith', 'machine'],
    ['Développé barre guidée', 'machine'],
    ['Leg extension', 'machine'],
    ['Leg curl', 'machine'],
    // Barre
    ['Rowing barre', 'barre'],
    ['Front squat', 'barre'],
    ['Soulevé de terre roumain', 'barre'],
    ['Développé couché', 'barre'],
    ['Développé militaire', 'barre'],
    ['Hip thrust', 'barre'],
  ] as const)('« %s » → %s', (name, expected) => {
    expect(equipmentOf(name, 'poids_libre')).toBe(expected);
  });

  it('la première règle de la table gagne', () => {
    expect(equipmentOf('Développé couché haltères', 'poids_libre')).toBe('halteres');
    expect(equipmentOf('Développé couché machine convergente', 'poids_libre')).toBe('machine');
    expect(equipmentOf('Écarté poulie vis-à-vis', 'poids_libre')).toBe('poulie');
    expect(equipmentOf('Tractions assistées à la machine', 'deleste')).toBe('machine');
  });

  it('aucun mot reconnu : poids du corps pour les types au poids du corps, sinon autre', () => {
    expect(equipmentOf('Dips', 'poids_du_corps')).toBe('poids_du_corps');
    expect(equipmentOf('Dips', 'leste')).toBe('poids_du_corps');
    expect(equipmentOf('Tractions assistées', 'deleste')).toBe('poids_du_corps');
    expect(equipmentOf('Pec deck', 'poids_libre')).toBe('autre');
    expect(equipmentOf('Pec deck', undefined)).toBe('autre');
  });

  it('un mot reconnu ne se cache pas au milieu d’un autre', () => {
    expect(equipmentOf('Étirage des ischios', 'poids_libre')).toBe('autre');
  });

  it('donne toujours un code de la liste fermée', () => {
    expect(EQUIPMENTS).toContain(equipmentOf('', 'poids_libre'));
  });
});
