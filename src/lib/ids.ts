/** Nouvel identifiant interne : UUID aléatoire, connu avant l'écriture et jamais réutilisé. */
export function newId(): string {
  // randomUUID n'existe que sur HTTPS ou localhost. En HTTP sur le réseau local (test depuis le
  // téléphone), on construit le même UUID v4 avec getRandomValues, disponible partout.
  if (typeof crypto.randomUUID === 'function') return crypto.randomUUID();
  const bytes = Array.from(crypto.getRandomValues(new Uint8Array(16)), (byte, index) => {
    if (index === 6) return (byte & 0x0f) | 0x40; // version 4
    if (index === 8) return (byte & 0x3f) | 0x80; // variante RFC 4122
    return byte;
  });
  const hex = bytes.map((byte) => byte.toString(16).padStart(2, '0')).join('');
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

/** Instant présent au format stocké en base : ISO 8601 en UTC (2026-12-02T18:30:00.000Z). */
export function nowIso(): string {
  return new Date().toISOString();
}
