/**
 * Jour où le rappel de l'accueil a été masqué (US39), gardé dans le stockage local du navigateur.
 * Ce n'est pas une donnée d'entraînement : elle n'est ni dans la base ni exportée.
 */
export const HIDDEN_DAY_KEY = 'journal-muscu.rappel-sauvegarde-masque';

export function readHiddenDay(): string | undefined {
  try {
    return localStorage.getItem(HIDDEN_DAY_KEY) ?? undefined;
  } catch {
    return undefined;
  }
}

export function writeHiddenDay(day: string): void {
  try {
    localStorage.setItem(HIDDEN_DAY_KEY, day);
  } catch {
    // Mode privé ou stockage plein : le rappel reviendra au prochain affichage de l'accueil.
  }
}
