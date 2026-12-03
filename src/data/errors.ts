import type { z } from 'zod';
import { formatZodError } from './schemas';

/** Écriture refusée car l'objet ne respecte pas son schéma Zod. */
export class ValidationError extends Error {
  readonly table: string;
  readonly issues: z.core.$ZodIssue[];

  constructor(table: string, error: z.ZodError) {
    super(`Écriture refusée dans « ${table} » :\n${formatZodError(error)}`);
    this.name = 'ValidationError';
    this.table = table;
    this.issues = error.issues;
  }
}

/** Un seul entraînement en cours à la fois (A5). */
export class WorkoutInProgressError extends Error {
  /** Identifiant de l'entraînement déjà en cours. */
  readonly inProgressId: string;

  constructor(inProgressId: string) {
    super('Un entraînement est déjà en cours');
    this.name = 'WorkoutInProgressError';
    this.inProgressId = inProgressId;
  }
}

/** Élément introuvable, ou référence vers un élément qui n'existe pas. */
export class RecordNotFoundError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'RecordNotFoundError';
  }
}
