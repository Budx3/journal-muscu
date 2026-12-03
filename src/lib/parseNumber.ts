export type ParsedNumber =
  { kind: 'vide' } | { kind: 'invalide' } | { kind: 'nombre'; value: number };

/** Nombre décimal ≥ 0 tapé dans un champ : virgule ou point, comme sur un clavier français. */
export function parseNumber(text: string): ParsedNumber {
  const trimmed = text.trim();
  if (trimmed === '') return { kind: 'vide' };
  if (!/^(\d+([.,]\d*)?|[.,]\d+)$/.test(trimmed)) return { kind: 'invalide' };
  const value = Number(trimmed.replace(',', '.'));
  return Number.isFinite(value) ? { kind: 'nombre', value } : { kind: 'invalide' };
}
