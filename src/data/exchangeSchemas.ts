/**
 * Format d'échange JSON v1 « journal-muscu » (décision B4) : bibliothèque initiale (US43), puis
 * export (US37) et import (US40), qui y ajouteront routines et entraînements.
 *
 * Un mouvement y est cité par sa clé, jamais par un id interne ; ni dates ni photo.
 */
import { z } from 'zod';
import {
  checkSecondaryMuscles,
  isoDateTimeSchema,
  movementKeySchema,
  movementTypeSchema,
  muscleSchema,
  nameSchema,
} from './schemas';

export const EXCHANGE_FORMAT = 'journal-muscu';
export const EXCHANGE_VERSION = 1;

export const exchangeMovementSchema = z
  .strictObject({
    key: movementKeySchema,
    name: nameSchema,
    primaryMuscle: muscleSchema,
    secondaryMuscles: z.array(muscleSchema),
    type: movementTypeSchema,
    setupNotes: z.string().optional(),
    notes: z.string().optional(),
    archived: z.boolean().optional(),
  })
  .superRefine(checkSecondaryMuscles);
export type ExchangeMovement = z.infer<typeof exchangeMovementSchema>;

const movementListSchema = z.array(exchangeMovementSchema).superRefine((movements, ctx) => {
  const seen = new Set<string>();
  movements.forEach((movement, index) => {
    if (seen.has(movement.key)) {
      ctx.addIssue({
        code: 'custom',
        path: [index, 'key'],
        message: `Clé en double : ${movement.key}`,
      });
    }
    seen.add(movement.key);
  });
});

/** Fichier ne contenant que des mouvements. */
export const libraryFileSchema = z.strictObject({
  format: z.literal(EXCHANGE_FORMAT),
  version: z.literal(EXCHANGE_VERSION),
  exportedAt: isoDateTimeSchema,
  movements: movementListSchema,
});
export type LibraryFile = z.infer<typeof libraryFileSchema>;
