import type { Workout, WorkoutExercise, WorkoutSet } from '../../data/schemas';
import type { SetField } from '../../lib/setFields';
import { workoutMinutes } from '../../lib/formatDuration';
import { DEFAULT_REST_SEC } from '../../lib/restSteps';

/**
 * Brouillon de l'édition d'un entraînement passé (US35) : fonctions pures. Rien n'est écrit en base
 * avant Enregistrer ; quitter l'écran abandonne le brouillon.
 *
 * Règles des séries, sans validation (toutes les séries d'un entraînement terminé sont faites) :
 * - un champ Kg ou Reps vide prend la valeur grisée (comme une validation, US25) ;
 * - une ligne dont Kg et Reps sont vides est ignorée ;
 * - un exercice sans série est retiré.
 */

export interface DraftSet {
  load: number | null;
  reps: number | null;
  rpe: number | null;
  /** Valeurs grisées : 0 pour une série d'origine, la ligne précédente pour une série ajoutée. */
  placeholder: { load: number; reps: number };
}

export interface DraftExercise {
  movementId: string;
  restSec: number;
  note: string;
  sets: DraftSet[];
}

export type TimeField = 'startDate' | 'startTime' | 'endDate' | 'endTime';

export interface WorkoutDraft extends Record<TimeField, string> {
  name: string;
  exercises: DraftExercise[];
}

const pad = (value: number) => String(value).padStart(2, '0');

/** Date locale d'un instant ISO, au format des champs date : « 2026-11-28 ». */
export function localDate(iso: string): string {
  const date = new Date(iso);
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** Heure locale d'un instant ISO, au format des champs heure : « 18:05 ». */
export function localTime(iso: string): string {
  const date = new Date(iso);
  return `${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

/** Instant ISO (UTC) d'une date et d'une heure locales ; `null` si l'un des deux manque. */
export function isoFromLocal(date: string, time: string): string | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !/^\d{2}:\d{2}$/.test(time)) return null;
  const instant = new Date(`${date}T${time}`);
  return Number.isNaN(instant.getTime()) ? null : instant.toISOString();
}

export function draftFromWorkout(workout: Workout): WorkoutDraft {
  const endedAt = workout.endedAt ?? workout.startedAt;
  return {
    name: workout.name,
    startDate: localDate(workout.startedAt),
    startTime: localTime(workout.startedAt),
    endDate: localDate(endedAt),
    endTime: localTime(endedAt),
    exercises: [...workout.exercises]
      .sort((a, b) => a.order - b.order)
      .map((exercise) => ({
        movementId: exercise.movementId,
        restSec: exercise.restSec,
        note: exercise.note,
        sets: [...exercise.sets]
          .sort((a, b) => a.order - b.order)
          .map((set) => ({
            load: set.load,
            reps: set.reps,
            rpe: set.rpe ?? null,
            placeholder: { load: 0, reps: 0 },
          })),
      })),
  };
}

export type TimesCheck =
  { ok: true; startedAt: string; endedAt: string; minutes: number } | { ok: false; error: string };

export const MISSING_TIME_ERROR = 'Renseigne la date et l’heure de début et de fin';
export const END_BEFORE_START_ERROR = 'La fin doit être après le début';

/**
 * Début et fin du brouillon. Un horaire que l'on n'a pas touché garde l'instant d'origine à la
 * milliseconde près : l'import (US40) reconnaît un entraînement à son début.
 */
export function checkTimes(draft: WorkoutDraft, original: Workout): TimesCheck {
  const originalEnd = original.endedAt ?? original.startedAt;
  const startedAt =
    draft.startDate === localDate(original.startedAt) &&
    draft.startTime === localTime(original.startedAt)
      ? original.startedAt
      : isoFromLocal(draft.startDate, draft.startTime);
  const endedAt =
    draft.endDate === localDate(originalEnd) && draft.endTime === localTime(originalEnd)
      ? originalEnd
      : isoFromLocal(draft.endDate, draft.endTime);
  if (startedAt === null || endedAt === null) return { ok: false, error: MISSING_TIME_ERROR };
  const minutes = workoutMinutes(startedAt, endedAt);
  if (minutes === null) return { ok: false, error: END_BEFORE_START_ERROR };
  return { ok: true, startedAt, endedAt, minutes };
}

function changeExercise(
  draft: WorkoutDraft,
  movementId: string,
  change: (exercise: DraftExercise) => DraftExercise,
): WorkoutDraft {
  return {
    ...draft,
    exercises: draft.exercises.map((exercise) =>
      exercise.movementId === movementId ? change(exercise) : exercise,
    ),
  };
}

/** Ajoute un exercice à la fin, avec une ligne vide. Un mouvement n'apparaît qu'une fois. */
export function addDraftExercise(draft: WorkoutDraft, movementId: string): WorkoutDraft {
  if (draft.exercises.some((exercise) => exercise.movementId === movementId)) return draft;
  const exercise: DraftExercise = {
    movementId,
    restSec: DEFAULT_REST_SEC,
    note: '',
    sets: [{ load: null, reps: null, rpe: null, placeholder: { load: 0, reps: 0 } }],
  };
  return { ...draft, exercises: [...draft.exercises, exercise] };
}

export function removeDraftExercise(draft: WorkoutDraft, movementId: string): WorkoutDraft {
  return {
    ...draft,
    exercises: draft.exercises.filter((exercise) => exercise.movementId !== movementId),
  };
}

/** Ajoute une ligne ; ses valeurs grisées sont celles de la ligne précédente (US25). */
export function addDraftSet(draft: WorkoutDraft, movementId: string): WorkoutDraft {
  return changeExercise(draft, movementId, (exercise) => {
    const previous = exercise.sets.at(-1);
    const placeholder = previous
      ? {
          load: previous.load ?? previous.placeholder.load,
          reps: previous.reps ?? previous.placeholder.reps,
        }
      : { load: 0, reps: 0 };
    return {
      ...exercise,
      sets: [...exercise.sets, { load: null, reps: null, rpe: null, placeholder }],
    };
  });
}

export function removeDraftSet(
  draft: WorkoutDraft,
  movementId: string,
  index: number,
): WorkoutDraft {
  return changeExercise(draft, movementId, (exercise) => ({
    ...exercise,
    sets: exercise.sets.filter((_, position) => position !== index),
  }));
}

export function setDraftSetField(
  draft: WorkoutDraft,
  movementId: string,
  index: number,
  field: SetField,
  value: number | null,
): WorkoutDraft {
  return changeExercise(draft, movementId, (exercise) => ({
    ...exercise,
    sets: exercise.sets.map((set, position) =>
      position === index ? { ...set, [field]: value } : set,
    ),
  }));
}

/** L'exercice a au moins une ligne saisie : le retirer depuis le sélecteur demande confirmation. */
export function hasDraftSets(draft: WorkoutDraft, movementId: string): boolean {
  return draft.exercises.some(
    (exercise) =>
      exercise.movementId === movementId &&
      exercise.sets.some((set) => set.load !== null || set.reps !== null),
  );
}

function toWorkoutSets(sets: readonly DraftSet[]): WorkoutSet[] {
  return sets
    .filter((set) => set.load !== null || set.reps !== null)
    .map((set, order) => ({
      order,
      load: set.load ?? set.placeholder.load,
      reps: set.reps ?? set.placeholder.reps,
      ...(set.rpe === null ? {} : { rpe: set.rpe }),
      done: true,
    }));
}

/**
 * Entraînement à enregistrer : nom, horaires vérifiés, séries nettoyées. Les exercices sans série
 * sont retirés ; l'entraînement reste terminé.
 */
export function workoutFromDraft(
  draft: WorkoutDraft,
  original: Workout,
  times: { startedAt: string; endedAt: string },
): Workout {
  const exercises: WorkoutExercise[] = draft.exercises
    .map((exercise) => ({
      movementId: exercise.movementId,
      restSec: exercise.restSec,
      note: exercise.note,
      sets: toWorkoutSets(exercise.sets),
    }))
    .filter((exercise) => exercise.sets.length > 0)
    .map((exercise, order) => ({ ...exercise, order }));
  return {
    ...original,
    name: draft.name.trim(),
    status: 'termine',
    startedAt: times.startedAt,
    endedAt: times.endedAt,
    exercises,
  };
}
