/** Durée de repos en secondes : « 2:00 », « 0:55 », « 10:00 ». Jamais négative. */
export function formatRest(seconds: number): string {
  const total = Math.max(0, Math.round(seconds));
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`;
}
