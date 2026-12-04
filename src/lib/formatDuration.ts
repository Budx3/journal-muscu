/**
 * Durée d'un entraînement en minutes, arrondie, au moins 1 (comme le résumé, US31). `null` si la
 * fin n'est pas après le début.
 */
export function workoutMinutes(startIso: string, endIso: string): number | null {
  const diff = Date.parse(endIso) - Date.parse(startIso);
  if (!(diff > 0)) return null;
  return Math.max(1, Math.round(diff / 60_000));
}

/** « 58 min » sous une heure, « 1 h 05 » ensuite. */
export function formatDuration(minutes: number): string {
  if (minutes < 60) return `${minutes} min`;
  return `${Math.floor(minutes / 60)} h ${String(minutes % 60).padStart(2, '0')}`;
}
