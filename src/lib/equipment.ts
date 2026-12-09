import type { Equipment, MovementType } from '../data/schemas';
import { normalizeSearch } from './search';

/**
 * Mots du nom qui désignent un matériel (US45), lus dans l'ordre : la première règle qui
 * correspond gagne (« Squat bulgare » → haltères avant barre ; « Développé couché machine » →
 * machine avant barre). Les mots sont écrits sans accents, tirets remplacés par des espaces ; un
 * mot peut être suivi d'un pluriel ou d'un autre mot (« haltere » trouve « haltères »).
 */
const RULES: readonly (readonly [Equipment, readonly string[]])[] = [
  [
    'halteres',
    ['haltere', 'bulgare', 'elevation laterale', 'elevations laterales', 'oiseau', 'marteau'],
  ],
  ['kettlebell', ['kettlebell']],
  ['poulie', ['poulie', 'cable', 'vis a vis', 'face pull', 'tirage']],
  ['machine', ['machine', 'presse', 'smith', 'guidee', 'leg extension', 'leg curl']],
  [
    'barre',
    ['barre', 'squat', 'souleve de terre', 'developpe couche', 'developpe militaire', 'hip thrust'],
  ],
];

/** Types qui se font au poids du corps : sans mot reconnu, ils donnent « poids du corps ». */
const BODYWEIGHT_TYPES: readonly MovementType[] = ['poids_du_corps', 'leste', 'deleste'];

/** « Écarté poulie vis-à-vis » → « ecarte poulie vis a vis ». */
function words(name: string): string {
  return ` ${normalizeSearch(name)
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()} `;
}

/**
 * Matériel déduit du nom d'un mouvement (US45) : sert à la migration de la base, à l'import d'un
 * fichier sans matériel et au pré-remplissage du formulaire. Sans mot reconnu : « poids du corps »
 * si le type se fait au poids du corps, sinon « autre ».
 */
export function equipmentOf(name: string, type: MovementType | undefined): Equipment {
  const text = words(name);
  for (const [equipment, keywords] of RULES) {
    // Début de mot exigé : « tirage » ne se cache pas dans « étirage ».
    if (keywords.some((keyword) => text.includes(` ${keyword}`))) return equipment;
  }
  return type !== undefined && BODYWEIGHT_TYPES.includes(type) ? 'poids_du_corps' : 'autre';
}
