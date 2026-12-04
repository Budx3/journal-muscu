import { useLiveQuery } from '../../data/useLiveQuery';
import { listFinishedWorkouts } from '../../data/workouts';
import { EmptyState } from '../../ui/EmptyState';
import { ListRow } from '../../ui/ListRow';
import { historyDetailPath } from './paths';
import { workoutLine } from './summary';

/** Historique (US33) : entraînements terminés, du plus récent au plus ancien. */
export function HistoryPage() {
  const workouts = useLiveQuery(listFinishedWorkouts);

  if (!workouts) return <main className="p-4" />;
  return (
    <main className="flex flex-col gap-4 p-4">
      {workouts.value.length === 0 ? (
        <EmptyState title="Aucun entraînement enregistré" />
      ) : (
        <ul
          aria-label="Entraînements"
          className="divide-y divide-line overflow-hidden rounded-xl border border-line bg-surface"
        >
          {workouts.value.map((workout) => (
            <li key={workout.id}>
              <ListRow
                title={workout.name}
                description={workoutLine(workout)}
                href={`#${historyDetailPath(workout.id)}`}
              />
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
