import { newId, nowIso } from '../lib/ids';
import { db } from './db';
import { RecordNotFoundError, WorkoutInProgressError } from './errors';
import { assertMovementsExist } from './references';
import type { Workout, WorkoutRecord } from './schemas';

/**
 * Dépôt des entraînements (US05).
 * Règle A5 : un seul entraînement au statut en_cours. Le dépôt la vérifie dans la même transaction
 * que l'écriture et lève WorkoutInProgressError ; l'index unique &inProgressLock la fait aussi
 * respecter par IndexedDB pour toute autre écriture (ConstraintError).
 */

export type NewWorkout = Pick<Workout, 'name'> &
  Partial<Pick<Workout, 'startedAt' | 'routineId' | 'bodyweightKg' | 'exercises'>>;

async function getOrThrow(id: string): Promise<WorkoutRecord> {
  const workout = await db.workouts.get(id);
  if (!workout) throw new RecordNotFoundError(`Entraînement introuvable : ${id}`);
  return workout;
}

/** Refuse si un autre entraînement que `id` est en cours. */
async function assertNoOtherInProgress(id: string): Promise<void> {
  const inProgressIds = await db.workouts.where('status').equals('en_cours').primaryKeys();
  const otherId = inProgressIds.find((inProgressId) => inProgressId !== id);
  if (otherId !== undefined) throw new WorkoutInProgressError(otherId);
}

async function write(workout: Workout): Promise<WorkoutRecord> {
  if (workout.status === 'en_cours') await assertNoOtherInProgress(workout.id);
  await assertMovementsExist(workout.exercises.map((exercise) => exercise.movementId));
  await db.workouts.put(workout as WorkoutRecord);
  return getOrThrow(workout.id);
}

/**
 * Démarre un entraînement (statut en_cours, début maintenant par défaut).
 * Lève WorkoutInProgressError si un entraînement est déjà en cours.
 */
export function startWorkout(input: NewWorkout): Promise<WorkoutRecord> {
  return db.transaction('rw', [db.workouts, db.movements], async () =>
    write({
      id: newId(),
      name: input.name,
      status: 'en_cours',
      startedAt: input.startedAt ?? nowIso(),
      ...(input.routineId !== undefined ? { routineId: input.routineId } : {}),
      ...(input.bodyweightKg !== undefined ? { bodyweightKg: input.bodyweightKg } : {}),
      exercises: input.exercises ?? [],
    }),
  );
}

/**
 * Enregistre un entraînement complet (création ou remplacement).
 * Lève WorkoutInProgressError si l'écriture créerait un second entraînement en cours.
 * movementIds est recalculé par la base : inutile de le fournir.
 */
export function saveWorkout(workout: Workout): Promise<WorkoutRecord> {
  return db.transaction('rw', [db.workouts, db.movements], async () => write(workout));
}

/**
 * Modifie un entraînement : lecture, changement et écriture dans la même transaction, pour que deux
 * saisies rapprochées ne s'écrasent pas. `change` doit être synchrone.
 */
export function updateWorkout(
  id: string,
  change: (workout: Workout) => Workout,
): Promise<WorkoutRecord> {
  return db.transaction('rw', [db.workouts, db.movements], async () =>
    write(change(await getOrThrow(id))),
  );
}

export function getWorkout(id: string): Promise<WorkoutRecord | undefined> {
  return db.workouts.get(id);
}

/** L'entraînement en cours, s'il existe. */
export function getInProgressWorkout(): Promise<WorkoutRecord | undefined> {
  return db.workouts.where('status').equals('en_cours').first();
}

/** Tous les entraînements, du plus récent au plus ancien (index startedAt). */
export function listWorkouts(): Promise<WorkoutRecord[]> {
  return db.workouts.orderBy('startedAt').reverse().toArray();
}

/** Historique (US33) : entraînements terminés seulement, du plus récent au plus ancien. */
export function listFinishedWorkouts(): Promise<WorkoutRecord[]> {
  return db.workouts
    .orderBy('startedAt')
    .reverse()
    .filter((workout) => workout.status === 'termine')
    .toArray();
}

/** Dernier entraînement terminé (accueil, US33). */
export async function getLastFinishedWorkout(): Promise<WorkoutRecord | undefined> {
  return db.workouts
    .orderBy('startedAt')
    .reverse()
    .filter((workout) => workout.status === 'termine')
    .first();
}

/**
 * Entraînements contenant un mouvement, du plus récent au plus ancien.
 * Utilise l'index multiple *movementIds : pas de parcours de toute la table.
 * Inclut l'entraînement en cours : filtrer sur status si besoin (US26).
 */
export async function listWorkoutsByMovement(movementId: string): Promise<WorkoutRecord[]> {
  const workouts = await db.workouts.where('movementIds').equals(movementId).toArray();
  return workouts.sort((a, b) => b.startedAt.localeCompare(a.startedAt));
}

export function deleteWorkout(id: string): Promise<void> {
  return db.workouts.delete(id);
}

/** Nombre d'entraînements terminés (rappel de sauvegarde, US39). */
export function countFinishedWorkouts(): Promise<number> {
  return db.workouts.where('status').equals('termine').count();
}
