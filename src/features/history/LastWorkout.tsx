import { useId } from 'react';
import { useLiveQuery } from '../../data/useLiveQuery';
import { getLastFinishedWorkout } from '../../data/workouts';
import { ListRow } from '../../ui/ListRow';
import { historyDetailPath } from './paths';
import { workoutLine } from './summary';

/** « Dernier entraînement » sur l'accueil (US33) ; rien tant qu'aucun n'est terminé. */
export function LastWorkout() {
  const headingId = useId();
  const last = useLiveQuery(getLastFinishedWorkout);
  const workout = last?.value;
  if (!workout) return null;

  return (
    <section aria-labelledby={headingId} className="flex flex-col gap-2">
      <h2 id={headingId} className="text-sm font-semibold text-ink-muted">
        Dernier entraînement
      </h2>
      <div className="overflow-hidden rounded-xl border border-line bg-surface">
        <ListRow
          title={workout.name}
          description={workoutLine(workout)}
          href={`#${historyDetailPath(workout.id)}`}
        />
      </div>
    </section>
  );
}
