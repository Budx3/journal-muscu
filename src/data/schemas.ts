/**
 * Schémas Zod des données locales (US05).
 *
 * Ce fichier est la source de vérité du format des données : la base (garde d'écriture), l'export
 * (US37) et l'import (US40) s'appuient dessus. Les objets sont stricts : un champ inconnu est refusé.
 * Toute modification qui change la forme des données stockées impose une nouvelle version dans
 * migrations.ts, avec sa migration et son test.
 */
import { z } from 'zod';
import { fr } from 'zod/locales';

// Messages d'erreur Zod en français.
z.config(fr());

// --- Listes fermées : codes stables en base, libellés français à l'écran (B4) ---

export const MUSCLES = [
  'pectoraux',
  'dos',
  'epaules',
  'biceps',
  'triceps',
  'quadriceps',
  'ischios',
  'fessiers',
  'mollets',
  'abdos',
] as const;
export type Muscle = (typeof MUSCLES)[number];

export const MOVEMENT_TYPES = ['poids_libre', 'poids_du_corps', 'leste', 'deleste'] as const;
export type MovementType = (typeof MOVEMENT_TYPES)[number];

/**
 * Matériel (US45) : l'outil du mouvement (barre, haltères, poulie…). Indépendant de `type`, qui
 * décrit la charge : Dips lestés = type lesté + matériel poids du corps.
 */
export const EQUIPMENTS = [
  'barre',
  'halteres',
  'kettlebell',
  'poulie',
  'machine',
  'poids_du_corps',
  'autre',
] as const;
export type Equipment = (typeof EQUIPMENTS)[number];

export const WORKOUT_STATUSES = ['en_cours', 'termine'] as const;
export type WorkoutStatus = (typeof WORKOUT_STATUSES)[number];

// --- Briques communes ---

/** Identifiant interne : UUID généré par l'app (crypto.randomUUID). */
export const idSchema = z.uuid();
/**
 * Date et heure ISO 8601 en UTC, exactement au format de Date.toISOString() :
 * 2026-12-02T18:30:00.000Z. Une seule écriture possible par instant : les dates se comparent et se
 * trient comme du texte, et un import reconnaît un entraînement déjà présent (US40).
 */
export const isoDateTimeSchema = z.iso.datetime({ precision: 3 });
/** Clé de mouvement : minuscules, chiffres et tirets, sans accent (ex. developpe-couche-2). */
export const movementKeySchema = z
  .string()
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Clé invalide : minuscules, chiffres et tirets uniquement');
export const nameSchema = z.string().trim().min(1, 'Le nom est obligatoire');
export const muscleSchema = z.enum(MUSCLES);
export const movementTypeSchema = z.enum(MOVEMENT_TYPES);
export const equipmentSchema = z.enum(EQUIPMENTS);
export const workoutStatusSchema = z.enum(WORKOUT_STATUSES);

/** Charge ou poids en kg : décimal ≥ 0 (lest et assistance sont saisis en positif, B2). */
export const kgSchema = z.number().nonnegative();
/** Répétitions : entier ≥ 0. */
export const repsSchema = z.number().int().nonnegative();
/** RPE : de 1 à 10 par pas de 0,5 (B1). Toujours facultatif là où il est utilisé. */
export const rpeSchema = z.number().min(1).max(10).multipleOf(0.5);
/** Repos en secondes entières, de 0 à 600. */
export const restSecSchema = z.number().int().min(0).max(600);
/** Rang dans une liste, à partir de 0. */
export const orderSchema = z.number().int().nonnegative();

/** Muscles secondaires : sans doublon et sans le muscle principal. */
export function checkSecondaryMuscles(
  movement: { primaryMuscle: Muscle; secondaryMuscles: readonly Muscle[] },
  ctx: z.RefinementCtx,
): void {
  if (new Set(movement.secondaryMuscles).size !== movement.secondaryMuscles.length) {
    ctx.addIssue({
      code: 'custom',
      path: ['secondaryMuscles'],
      message: 'Un muscle secondaire est cité deux fois',
    });
  }
  if (movement.secondaryMuscles.includes(movement.primaryMuscle)) {
    ctx.addIssue({
      code: 'custom',
      path: ['secondaryMuscles'],
      message: 'Le muscle principal ne peut pas être aussi secondaire',
    });
  }
}

// --- movements ---

export const movementSchema = z
  .strictObject({
    id: idSchema,
    key: movementKeySchema,
    name: nameSchema,
    primaryMuscle: muscleSchema,
    secondaryMuscles: z.array(muscleSchema),
    type: movementTypeSchema,
    /** Matériel (US45), ajouté en version 2 de la base. */
    equipment: equipmentSchema,
    /** Photo compressée (US14). Jamais exportée. */
    image: z.instanceof(Blob).optional(),
    setupNotes: z.string(),
    notes: z.string(),
    /** Mouvement désactivé : gardé pour l'historique, exclu des choix (A1). */
    archived: z.boolean(),
    createdAt: isoDateTimeSchema,
    updatedAt: isoDateTimeSchema,
  })
  .superRefine(checkSecondaryMuscles);
export type Movement = z.infer<typeof movementSchema>;

// --- routines ---

/** Série prévue : sert à la routine, et de valeurs grisées dans l'entraînement. */
export const plannedSetSchema = z.strictObject({
  reps: repsSchema,
  load: kgSchema,
  rpe: rpeSchema.optional(),
});
export type PlannedSet = z.infer<typeof plannedSetSchema>;

export const routineExerciseSchema = z.strictObject({
  movementId: idSchema,
  order: orderSchema,
  restSec: restSecSchema,
  plannedSets: z.array(plannedSetSchema),
});
export type RoutineExercise = z.infer<typeof routineExerciseSchema>;

export const routineSchema = z.strictObject({
  id: idSchema,
  name: nameSchema,
  exercises: z.array(routineExerciseSchema),
  createdAt: isoDateTimeSchema,
  updatedAt: isoDateTimeSchema,
});
export type Routine = z.infer<typeof routineSchema>;

// --- workouts ---

/**
 * Série d'entraînement.
 * - reps et load valent null tant que la série n'est pas saisie (champ vide à l'écran, US25).
 * - planned garde les valeurs grisées : copie de la routine (US23) ou de la ligne précédente.
 * - Une série validée (done) a toujours reps et load renseignés.
 */
export const workoutSetSchema = z
  .strictObject({
    order: orderSchema,
    reps: repsSchema.nullable(),
    load: kgSchema.nullable(),
    rpe: rpeSchema.optional(),
    done: z.boolean(),
    planned: plannedSetSchema.optional(),
  })
  .superRefine((set, ctx) => {
    if (!set.done) return;
    if (set.reps === null) {
      ctx.addIssue({
        code: 'custom',
        path: ['reps'],
        message: 'Une série validée doit avoir des répétitions',
      });
    }
    if (set.load === null) {
      ctx.addIssue({
        code: 'custom',
        path: ['load'],
        message: 'Une série validée doit avoir une charge',
      });
    }
  });
export type WorkoutSet = z.infer<typeof workoutSetSchema>;

export const workoutExerciseSchema = z.strictObject({
  movementId: idSchema,
  order: orderSchema,
  restSec: restSecSchema,
  note: z.string(),
  sets: z.array(workoutSetSchema),
});
export type WorkoutExercise = z.infer<typeof workoutExerciseSchema>;

export const workoutSchema = z
  .strictObject({
    id: idSchema,
    name: nameSchema,
    status: workoutStatusSchema,
    startedAt: isoDateTimeSchema,
    /** Absent tant que l'entraînement est en cours, obligatoire une fois terminé. */
    endedAt: isoDateTimeSchema.optional(),
    /** Routine d'origine (US23). Copie, pas de lien vivant. */
    routineId: idSchema.optional(),
    /** Poids de corps copié au démarrage (US42). */
    bodyweightKg: kgSchema.optional(),
    exercises: z.array(workoutExerciseSchema),
  })
  .superRefine((workout, ctx) => {
    if (workout.status === 'en_cours' && workout.endedAt !== undefined) {
      ctx.addIssue({
        code: 'custom',
        path: ['endedAt'],
        message: 'Un entraînement en cours ne peut pas avoir de fin',
      });
    }
    if (workout.status === 'termine') {
      // Un entraînement terminé ne garde que des séries validées (US31) : l'export (US37) peut
      // compter sur des reps et charges toujours renseignées.
      workout.exercises.forEach((exercise, exerciseIndex) => {
        exercise.sets.forEach((set, setIndex) => {
          if (!set.done) {
            ctx.addIssue({
              code: 'custom',
              path: ['exercises', exerciseIndex, 'sets', setIndex, 'done'],
              message: 'Un entraînement terminé ne garde que des séries validées',
            });
          }
        });
      });
      if (workout.endedAt === undefined) {
        ctx.addIssue({
          code: 'custom',
          path: ['endedAt'],
          message: 'Un entraînement terminé doit avoir une fin',
        });
      } else if (Date.parse(workout.endedAt) < Date.parse(workout.startedAt)) {
        ctx.addIssue({
          code: 'custom',
          path: ['endedAt'],
          message: 'La fin ne peut pas précéder le début',
        });
      }
    }
  });
export type Workout = z.infer<typeof workoutSchema>;

/**
 * Forme stockée d'un workout : le workout, plus deux champs calculés par la base à chaque écriture
 * (garde d'écriture), à ne jamais remplir à la main :
 * - movementIds, pour l'index multiple *movementIds ;
 * - inProgressLock, présent (1) seulement au statut en_cours, pour l'index unique qui interdit un
 *   second entraînement en cours.
 */
export type WorkoutRecord = Workout & { movementIds: string[]; inProgressLock?: 1 };

// --- settings ---

/** Identifiant de l'unique ligne de réglages. */
export const SETTINGS_ID = 'app';

export const settingsSchema = z.strictObject({
  id: z.literal(SETTINGS_ID),
  unit: z.literal('kg'),
  /** Date du dernier export (US37, US39). */
  lastExportAt: isoDateTimeSchema.optional(),
  /** Poids de corps courant (US42). */
  bodyweightKg: kgSchema.optional(),
});
export type Settings = z.infer<typeof settingsSchema>;

// --- Erreurs lisibles ---

/** Chemin lisible d'un champ : exercises[0].sets[2].rpe */
export function formatIssuePath(path: readonly PropertyKey[]): string {
  return path
    .map((part, index) => {
      if (typeof part === 'number') return `[${part}]`;
      const name = String(part);
      return index === 0 ? name : `.${name}`;
    })
    .join('');
}

/** Une ligne par problème : « exercises[0].sets[0].rpe : Trop grand… ». */
export function formatZodError(error: z.ZodError): string {
  return error.issues
    .map((issue) => {
      const path = formatIssuePath(issue.path);
      return path ? `${path} : ${issue.message}` : issue.message;
    })
    .join('\n');
}
