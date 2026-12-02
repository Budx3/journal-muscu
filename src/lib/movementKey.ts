/**
 * Clé stable d'un mouvement (US05) : générée depuis le nom à la création, jamais modifiée ensuite.
 * Elle sert à citer un mouvement dans les fichiers échangés avec Claude (B4).
 */

/** Clé de repli quand le nom ne contient ni lettre ni chiffre. */
export const FALLBACK_MOVEMENT_KEY = 'mouvement';

/** « Développé couché » → « developpe-couche » : minuscules, chiffres, tirets, sans accent. */
export function slugifyMovementName(name: string): string {
  const slug = name
    .toLowerCase()
    // Ligatures que la décomposition Unicode ne sépare pas.
    .replace(/œ/g, 'oe')
    .replace(/æ/g, 'ae')
    .replace(/ß/g, 'ss')
    // Sépare les lettres de leurs accents, puis retire les accents.
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return slug || FALLBACK_MOVEMENT_KEY;
}

/** Ajoute -2, -3… tant que la clé est déjà prise. */
export function uniqueMovementKey(base: string, takenKeys: ReadonlySet<string>): string {
  if (!takenKeys.has(base)) return base;
  for (let suffix = 2; ; suffix++) {
    const candidate = `${base}-${suffix}`;
    if (!takenKeys.has(candidate)) return candidate;
  }
}
