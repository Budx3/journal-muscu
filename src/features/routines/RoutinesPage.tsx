import { navigate } from '../../app/router/navigation';
import { buildPath } from '../../app/router/routes';
import { listRoutines } from '../../data/routines';
import { useLiveQuery } from '../../data/useLiveQuery';
import { Button } from '../../ui/Button';
import { EmptyState } from '../../ui/EmptyState';
import { ListRow } from '../../ui/ListRow';
import { exerciseCountLabel } from './labels';

/** Réglages › Routines (US16) : créer, et ouvrir une routine pour la modifier ou la supprimer. */
export function RoutinesPage() {
  const routines = useLiveQuery(listRoutines);

  return (
    <main className="flex flex-col gap-4 p-4">
      <Button fullWidth onClick={() => navigate('/routines/nouvelle')}>
        + Nouvelle routine
      </Button>
      {routines && routines.value.length === 0 && <EmptyState title="Aucune routine enregistrée" />}
      {routines && routines.value.length > 0 && (
        <ul
          aria-label="Routines"
          className="divide-y divide-line overflow-hidden rounded-xl border border-line bg-surface"
        >
          {routines.value.map((routine) => (
            <li key={routine.id}>
              <ListRow
                title={routine.name}
                description={exerciseCountLabel(routine.exercises.length)}
                href={`#${buildPath('/routines/:id', { id: routine.id })}`}
              />
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
