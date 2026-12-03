/** Texte comparable pour une recherche : sans majuscules ni accents (« Épaulé » → « epaule »). */
export function normalizeSearch(text: string): string {
  return (
    text
      .toLowerCase()
      // Ligatures que la décomposition Unicode ne sépare pas.
      .replace(/œ/g, 'oe')
      .replace(/æ/g, 'ae')
      .normalize('NFD')
      .replace(/\p{Diacritic}/gu, '')
      .trim()
  );
}
