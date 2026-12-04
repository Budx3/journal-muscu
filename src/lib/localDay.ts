/** Jour local d'une date, au format AAAA-MM-JJ (noms des fichiers exportés, CSV, rappel). */
export function localDay(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

const DAY_MS = 24 * 60 * 60 * 1000;

/** Numéro de jour du calendrier local : insensible à l'heure et aux changements d'heure. */
function dayNumber(date: Date): number {
  return Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / DAY_MS;
}

/** Jours calendaires écoulés depuis une date ISO : 0 le jour même, 1 dès le lendemain. */
export function daysSince(iso: string, now: Date): number {
  return Math.max(0, dayNumber(now) - dayNumber(new Date(iso)));
}

/** « aujourd’hui », « il y a 1 jour », « il y a 16 jours ». */
export function formatDaysAgo(days: number): string {
  if (days === 0) return 'aujourd’hui';
  return days === 1 ? 'il y a 1 jour' : `il y a ${days} jours`;
}
