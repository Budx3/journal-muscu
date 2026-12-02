/** Nouvel identifiant interne : UUID aléatoire, connu avant l'écriture et jamais réutilisé. */
export function newId(): string {
  return crypto.randomUUID();
}

/** Instant présent au format stocké en base : ISO 8601 en UTC (2026-12-02T18:30:00.000Z). */
export function nowIso(): string {
  return new Date().toISOString();
}
