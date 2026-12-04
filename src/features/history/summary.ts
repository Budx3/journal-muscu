import type { Workout } from '../../data/schemas';
import { formatDay } from '../../lib/formatDate';
import { formatDuration, workoutMinutes } from '../../lib/formatDuration';

/** Nombre de séries d'un entraînement terminé (toutes validées, US31). */
export function countSets(workout: Workout): number {
  return workout.exercises.reduce((total, exercise) => total + exercise.sets.length, 0);
}

/** « 1 série », « 12 séries ». */
export function setCountLabel(count: number): string {
  return `${count} série${count > 1 ? 's' : ''}`;
}

/** Durée affichée d'un entraînement terminé : « 58 min », « 1 h 05 ». */
export function workoutDuration(workout: Workout): string {
  return formatDuration(
    workoutMinutes(workout.startedAt, workout.endedAt ?? workout.startedAt) ?? 1,
  );
}

/** Ligne de l'historique (US33) : « 28 nov. · 58 min · 12 séries ». */
export function workoutLine(workout: Workout, now: Date = new Date()): string {
  return [
    formatDay(workout.startedAt, now),
    workoutDuration(workout),
    setCountLabel(countSets(workout)),
  ].join(' · ');
}
