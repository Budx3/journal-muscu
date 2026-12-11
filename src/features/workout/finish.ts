import {
  MUSCLES,
  type Movement,
  type MovementType,
  type Muscle,
  type Workout,
  type WorkoutSet,
} from '../../data/schemas';
import { totalVolume, type VolumeSet } from '../../lib/volume';

/**
 * Fin d'un entraînement (US31) : fonctions pures, à écrire avec `updateWorkout`.
 * - seules les séries validées sont gardées, renumérotées ;
 * - les exercices sans série validée sont retirés, les autres renumérotés ;
 * - les valeurs grisées (`planned`) ne servent plus : retirées, l'export reste simple (US37) ;
 * - statut `termine` et `endedAt`, jamais avant `startedAt` (exigé par la base).
 */
export function finishWorkout(workout: Workout, endedAt: string): Workout {
  const exercises = [...workout.exercises]
    .sort((a, b) => a.order - b.order)
    .map((exercise) => ({
      ...exercise,
      sets: [...exercise.sets]
        .filter((set) => set.done)
        .sort((a, b) => a.order - b.order)
        .map((set, order) => {
          const kept: WorkoutSet = { ...set, order };
          delete kept.planned;
          return kept;
        }),
    }))
    .filter((exercise) => exercise.sets.length > 0)
    .map((exercise, order) => ({ ...exercise, order }));
  return {
    ...workout,
    status: 'termine',
    endedAt: endedAt < workout.startedAt ? workout.startedAt : endedAt,
    exercises,
  };
}

export interface WorkoutSummary {
  /** Durée en minutes, arrondie, au moins 1. */
  durationMin: number;
  /** Nombre de séries validées. */
  sets: number;
  /** Volume en kg (B2) ; `null` si le poids de corps manque. */
  volumeKg: number | null;
}

/** Résumé de l'écran « Bravo » (US31). `typeOf` donne le type de chaque mouvement. */
export function summarizeWorkout(
  workout: Workout,
  typeOf: (movementId: string) => MovementType | undefined,
): WorkoutSummary {
  const sets: VolumeSet[] = workout.exercises.flatMap((exercise) => {
    const type = typeOf(exercise.movementId) ?? 'poids_libre';
    return exercise.sets
      .filter((set) => set.done)
      .map((set) => ({ type, load: set.load ?? 0, reps: set.reps ?? 0 }));
  });
  const end = workout.endedAt ?? workout.startedAt;
  const minutes = Math.round((Date.parse(end) - Date.parse(workout.startedAt)) / 60_000);
  return {
    durationMin: Math.max(1, minutes),
    sets: sets.length,
    volumeKg: totalVolume(sets, workout.bodyweightKg),
  };
}

/** Nombre de séries directes et indirectes d'un muscle (US48). */
export interface MuscleSetCount {
  muscle: Muscle;
  /** Muscle principal du mouvement. */
  direct: number;
  /** Muscle secondaire du mouvement. */
  indirect: number;
}

/**
 * Séries par muscle de l'écran « Bravo » (US48). Seules les séries validées comptent ; une série
 * compte 1 directe pour le muscle principal de son mouvement et 1 indirecte pour chacun de ses
 * muscles secondaires. `musclesOf` fournit les muscles d'un mouvement, désactivé compris ; un
 * mouvement qu'il ne connaît pas est ignoré. Un muscle sans aucune série n'apparaît pas. Trié par
 * directes décroissantes, puis indirectes décroissantes, puis par l'ordre de MUSCLES.
 */
export function setsPerMuscle(
  workout: Workout,
  musclesOf: (
    movementId: string,
  ) => Pick<Movement, 'primaryMuscle' | 'secondaryMuscles'> | undefined,
): MuscleSetCount[] {
  const counts = new Map<Muscle, { direct: number; indirect: number }>();
  const add = (muscle: Muscle, key: 'direct' | 'indirect') => {
    const count = counts.get(muscle) ?? { direct: 0, indirect: 0 };
    count[key]++;
    counts.set(muscle, count);
  };
  for (const exercise of workout.exercises) {
    const muscles = musclesOf(exercise.movementId);
    if (!muscles) continue;
    for (const set of exercise.sets) {
      if (!set.done) continue;
      add(muscles.primaryMuscle, 'direct');
      for (const secondary of muscles.secondaryMuscles) add(secondary, 'indirect');
    }
  }
  return MUSCLES.flatMap((muscle) => {
    const count = counts.get(muscle);
    return count && (count.direct > 0 || count.indirect > 0)
      ? [{ muscle, direct: count.direct, indirect: count.indirect }]
      : [];
  }).sort((a, b) => b.direct - a.direct || b.indirect - a.indirect);
}
