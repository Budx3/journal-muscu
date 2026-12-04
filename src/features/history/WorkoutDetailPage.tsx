import { useCallback, useId } from 'react';
import { navigate } from '../../app/router/navigation';
import { listMovements } from '../../data/movements';
import type { Movement, WorkoutExercise } from '../../data/schemas';
import { useLiveQuery } from '../../data/useLiveQuery';
import { getWorkout } from '../../data/workouts';
import { formatSetDetail } from '../../lib/formatSet';
import { Button } from '../../ui/Button';
import { Card } from '../../ui/Card';
import { EmptyState } from '../../ui/EmptyState';
import { routineFromWorkoutPath } from '../workout/paths';
import { historyEditPath } from './paths';
import { workoutLine } from './summary';

/** Mouvements désactivés compris (A1) : l'historique les affiche normalement, sous leur nom actuel. */
const allMovements = () => listMovements({ includeArchived: true });

/**
 * Détail d'un entraînement passé (US34) : en lecture, depuis la base. Les noms des mouvements sont
 * lus à l'affichage : un mouvement renommé (US12) apparaît sous son nouveau nom.
 */
export function WorkoutDetailPage({ id }: { id: string }) {
  const workout = useLiveQuery(useCallback(() => getWorkout(id), [id]));
  const movements = useLiveQuery(allMovements);

  if (!workout || !movements) return <main className="p-4" />;
  if (workout.value?.status !== 'termine') {
    return (
      <main className="p-4">
        <EmptyState title="Entraînement introuvable" />
      </main>
    );
  }

  const byId = new Map(movements.value.map((movement) => [movement.id, movement]));
  const exercises = [...workout.value.exercises].sort((a, b) => a.order - b.order);

  return (
    <main className="flex flex-col gap-4 p-4">
      <div>
        <h2 className="text-xl font-semibold">{workout.value.name}</h2>
        <p className="text-ink-muted">{workoutLine(workout.value)}</p>
      </div>
      <ul aria-label="Exercices" className="flex flex-col gap-3">
        {exercises.map((exercise) => (
          <li key={exercise.movementId}>
            <ExerciseDetail exercise={exercise} movement={byId.get(exercise.movementId)} />
          </li>
        ))}
      </ul>
      <Button variant="secondaire" fullWidth onClick={() => navigate(historyEditPath(id))}>
        Éditer l’entraînement
      </Button>
      {/* Même éditeur que US21 ; après l'enregistrement, il revient ici. */}
      <Button variant="secondaire" fullWidth onClick={() => navigate(routineFromWorkoutPath(id))}>
        Enregistrer comme routine
      </Button>
    </main>
  );
}

function ExerciseDetail({
  exercise,
  movement,
}: {
  exercise: WorkoutExercise;
  movement: Movement | undefined;
}) {
  const headingId = useId();
  const name = movement?.name ?? '';
  const sets = [...exercise.sets].sort((a, b) => a.order - b.order);

  return (
    <Card>
      <section aria-labelledby={headingId} className="flex flex-col gap-2">
        <h3 id={headingId} className="font-semibold">
          {name}
        </h3>
        {exercise.note !== '' && <p className="text-ink-muted italic">{exercise.note}</p>}
        <ol aria-label={`Séries de ${name}`} className="flex flex-col">
          {sets.map((set) => (
            <li
              key={set.order}
              className="flex justify-between gap-2 border-t border-line py-2 text-sm"
            >
              <span>Série {set.order + 1}</span>
              <span className="sr-only"> · </span>
              <span className="text-ink-muted tabular-nums">
                {formatSetDetail(
                  {
                    load: set.load ?? 0,
                    reps: set.reps ?? 0,
                    ...(set.rpe === undefined ? {} : { rpe: set.rpe }),
                  },
                  movement?.type ?? 'poids_libre',
                )}
              </span>
            </li>
          ))}
        </ol>
      </section>
    </Card>
  );
}
