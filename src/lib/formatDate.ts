/** Jour d'un entraînement : « 26 nov. », avec l'année si ce n'est pas l'année en cours. */
export function formatDay(iso: string, now: Date = new Date()): string {
  const date = new Date(iso);
  return date.toLocaleDateString('fr-FR', {
    day: 'numeric',
    month: 'short',
    ...(date.getFullYear() === now.getFullYear() ? {} : { year: 'numeric' }),
  });
}
