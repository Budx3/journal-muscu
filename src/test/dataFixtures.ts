import { db } from '../data/db';
import type { Movement, PlannedSet, Routine, Settings, Workout, WorkoutSet } from '../data/schemas';
import { newId } from '../lib/ids';

/** Données de test valides, à surcharger champ par champ. */

export const T0 = '2026-11-30T17:00:00.000Z';
export const T1 = '2026-11-30T18:05:00.000Z';

export function movementFixture(overrides: Partial<Movement> = {}): Movement {
  return {
    id: newId(),
    key: 'developpe-couche',
    name: 'Développé couché',
    primaryMuscle: 'pectoraux',
    secondaryMuscles: ['triceps', 'epaules'],
    type: 'poids_libre',
    equipment: 'barre',
    setupNotes: '',
    notes: '',
    archived: false,
    createdAt: T0,
    updatedAt: T0,
    ...overrides,
  };
}

export function plannedSet(load: number, reps: number, rpe?: number): PlannedSet {
  return rpe === undefined ? { load, reps } : { load, reps, rpe };
}

export function routineFixture(movementId: string, overrides: Partial<Routine> = {}): Routine {
  return {
    id: newId(),
    name: 'Push A',
    exercises: [
      { movementId, order: 0, restSec: 150, plannedSets: [plannedSet(60, 8), plannedSet(60, 8)] },
    ],
    createdAt: T0,
    updatedAt: T0,
    ...overrides,
  };
}

/** Série validée. */
export function doneSet(order: number, load: number, reps: number, rpe?: number): WorkoutSet {
  return { order, load, reps, done: true, ...(rpe === undefined ? {} : { rpe }) };
}

/** Série pas encore saisie, avec ses valeurs grisées. */
export function emptySet(order: number, planned?: PlannedSet): WorkoutSet {
  return { order, reps: null, load: null, done: false, ...(planned ? { planned } : {}) };
}

/** Entraînement terminé, avec une série validée par mouvement cité. */
export function workoutFixture(
  movementIds: string[] = [],
  overrides: Partial<Workout> = {},
): Workout {
  return {
    id: newId(),
    name: 'Push A',
    status: 'termine',
    startedAt: T0,
    endedAt: T1,
    exercises: movementIds.map((movementId, order) => ({
      movementId,
      order,
      restSec: 120,
      note: '',
      sets: [doneSet(0, 60, 8)],
    })),
    ...overrides,
  };
}

export function settingsFixture(overrides: Partial<Settings> = {}): Settings {
  return { id: 'app', unit: 'kg', ...overrides };
}

/** Vide toutes les tables de la base de l'app. */
export async function clearDatabase(): Promise<void> {
  await Promise.all(db.tables.map((table) => table.clear()));
}
