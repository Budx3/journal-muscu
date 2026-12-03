import { z } from 'zod';
import { idSchema } from '../../data/schemas';
import type { RestTimer } from './restTimer';

/**
 * Repos en cours (US28), gardé dans le stockage local du navigateur pour survivre à un
 * rechargement. Ce n'est pas une donnée d'entraînement : elle n'est ni dans la base ni exportée.
 */
export const REST_TIMER_KEY = 'journal-muscu.repos';

const restTimerSchema = z.strictObject({
  workoutId: idSchema,
  endsAt: z.number().int().nonnegative(),
});

/** Repos enregistré ; `undefined` s'il n'y en a pas ou s'il est illisible. */
export function readRestTimer(): RestTimer | undefined {
  try {
    const text = localStorage.getItem(REST_TIMER_KEY);
    if (text === null) return undefined;
    const parsed = restTimerSchema.safeParse(JSON.parse(text));
    return parsed.success ? parsed.data : undefined;
  } catch {
    return undefined;
  }
}

/** Enregistre le repos, ou l'efface (`undefined`). Un stockage indisponible n'empêche rien. */
export function writeRestTimer(timer: RestTimer | undefined): void {
  try {
    if (timer) localStorage.setItem(REST_TIMER_KEY, JSON.stringify(timer));
    else localStorage.removeItem(REST_TIMER_KEY);
  } catch {
    // Mode privé ou stockage plein : le minuteur marche, il ne survivra pas à un rechargement.
  }
}
