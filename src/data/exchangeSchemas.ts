/**
 * Format d'échange JSON v1 « journal-muscu » (décision B4) : bibliothèque initiale (US43), export
 * (US37) et import (US40).
 *
 * Un mouvement y est cité par sa clé, jamais par un id interne ; ni dates de mouvement ni photo.
 * L'ordre des tableaux donne l'ordre des exercices et des séries.
 */
import { z } from 'zod';
import {
  checkSecondaryMuscles,
  equipmentSchema,
  isoDateTimeSchema,
  kgSchema,
  movementKeySchema,
  movementTypeSchema,
  muscleSchema,
  nameSchema,
  plannedSetSchema,
  restSecSchema,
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
    /**
     * Matériel (US45). Facultatif : un fichier produit avec l'ancien prompt reste accepté, le
     * matériel est alors déduit du nom (equipmentOf). Un code inconnu fait refuser le fichier.
     */
    equipment: equipmentSchema.optional(),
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

export const exchangeRoutineSchema = z.strictObject({
  name: nameSchema,
  exercises: z.array(
    z.strictObject({
      movementKey: movementKeySchema,
      restSec: restSecSchema,
      plannedSets: z.array(plannedSetSchema),
    }),
  ),
});
export type ExchangeRoutine = z.infer<typeof exchangeRoutineSchema>;

/** Entraînement terminé : toutes ses séries sont validées, reps et charge sont donc renseignées. */
export const exchangeWorkoutSchema = z
  .strictObject({
    name: nameSchema,
    startedAt: isoDateTimeSchema,
    endedAt: isoDateTimeSchema,
    bodyweightKg: kgSchema.optional(),
    exercises: z.array(
      z.strictObject({
        movementKey: movementKeySchema,
        restSec: restSecSchema,
        note: z.string(),
        // Mêmes champs et mêmes bornes qu'une série prévue : reps, load, rpe facultatif.
        sets: z.array(plannedSetSchema),
      }),
    ),
  })
  .superRefine((workout, ctx) => {
    if (Date.parse(workout.endedAt) < Date.parse(workout.startedAt)) {
      ctx.addIssue({
        code: 'custom',
        path: ['endedAt'],
        message: 'La fin ne peut pas précéder le début',
      });
    }
  });
export type ExchangeWorkout = z.infer<typeof exchangeWorkoutSchema>;

/** Fichier complet : ce que l'export écrit (US37) et que l'import valide (US40). */
export const exchangeFileSchema = libraryFileSchema.extend({
  routines: z.array(exchangeRoutineSchema),
  workouts: z.array(exchangeWorkoutSchema),
});
export type ExchangeFile = z.infer<typeof exchangeFileSchema>;
