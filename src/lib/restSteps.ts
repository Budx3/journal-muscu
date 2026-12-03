/**
 * Paliers de réglage du repos (US29), partagés avec l'éditeur de routine (US18).
 * 5 s jusqu'à 1:00, 15 s jusqu'à 3:00, puis 1 min ; de 0:05 à 10:00.
 */
export const MIN_REST_SEC = 5;
export const MAX_REST_SEC = 600;

/** Palier utilisé en montant depuis `seconds` (à 1:00, on monte de 15 s). */
function stepUp(seconds: number): number {
  if (seconds < 60) return 5;
  if (seconds < 180) return 15;
  return 60;
}

/** Palier utilisé en descendant depuis `seconds` (à 1:00, on descend de 5 s). */
function stepDown(seconds: number): number {
  if (seconds <= 60) return 5;
  if (seconds <= 180) return 15;
  return 60;
}

const clamp = (seconds: number) => Math.min(MAX_REST_SEC, Math.max(MIN_REST_SEC, seconds));

/**
 * Repos suivant en appuyant sur + ou −. Une valeur hors grille (venue d'un import) rejoint le
 * palier suivant dans le sens demandé.
 */
export function stepRest(seconds: number, direction: 'up' | 'down'): number {
  if (direction === 'up') {
    const step = stepUp(seconds);
    return clamp(Math.floor(seconds / step) * step + step);
  }
  const step = stepDown(seconds);
  return clamp(Math.ceil(seconds / step) * step - step);
}

/** Repos d'un exercice ajouté à la main (entraînement ou routine) : 2:00. */
export const DEFAULT_REST_SEC = 120;
