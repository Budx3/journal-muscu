import { parseNumber } from './parseNumber';

/**
 * Conversion des champs d'une série (US25), partagée avec US18, US35 et US42 : texte tapé (virgule
 * ou point) → nombre, vide → `null`, avec les bornes des données (Kg ≥ 0, reps entières ≥ 0, RPE de
 * 1 à 10 par 0,5).
 */
/** Champs saisis d'une série. */
export type SetField = 'load' | 'reps' | 'rpe';

export type FieldResult = { ok: true; value: number | null } | { ok: false; error: string };

export const LOAD_ERROR = 'Charge : un nombre positif, ex. 62,5';
export const REPS_ERROR = 'Reps : un nombre entier, ex. 8';
export const RPE_ERROR = 'RPE de 1 à 10, par pas de 0,5';

function parseWith(text: string, error: string, accept: (value: number) => boolean): FieldResult {
  const parsed = parseNumber(text);
  if (parsed.kind === 'vide') return { ok: true, value: null };
  if (parsed.kind === 'invalide' || !accept(parsed.value)) return { ok: false, error };
  return { ok: true, value: parsed.value };
}

/** Charge en kg, décimale, ≥ 0 (lest et assistance en positif, B2). */
export function parseLoad(text: string): FieldResult {
  return parseWith(text, LOAD_ERROR, () => true);
}

/** Répétitions : entier ≥ 0. */
export function parseReps(text: string): FieldResult {
  return parseWith(text, REPS_ERROR, (value) => Number.isInteger(value));
}

/** RPE : de 1 à 10 par pas de 0,5 (B1). */
export function parseRpe(text: string): FieldResult {
  return parseWith(
    text,
    RPE_ERROR,
    (value) => value >= 1 && value <= 10 && Number.isInteger(value * 2),
  );
}

/** Nombre tel qu'on l'écrit en français : 62.5 → « 62,5 ». `null` ou absent → texte vide. */
export function formatDecimal(value: number | null | undefined): string {
  return value === null || value === undefined ? '' : String(value).replace('.', ',');
}
