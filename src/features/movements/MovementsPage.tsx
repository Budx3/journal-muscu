import { useState } from 'react';
import { listMovements } from '../../data/movements';
import { useLiveQuery } from '../../data/useLiveQuery';
import { navigate } from '../../app/router/navigation';
import { buildPath } from '../../app/router/routes';
import { Button } from '../../ui/Button';
import { Chip } from '../../ui/Chip';
import { EmptyState } from '../../ui/EmptyState';
import { ListRow } from '../../ui/ListRow';
import { TextField } from '../../ui/TextField';
import { filterMovements } from './filterMovements';
import { MUSCLE_GROUPS, type MuscleGroupId } from './groups';
import { MOVEMENT_TYPE_LABELS, MUSCLE_LABELS } from './labels';
import { MovementImage } from './MovementImage';

const allMovements = () => listMovements();

/** Réglages › Mouvements (US09) : recherche, filtre par groupe musculaire, liste. */
export function MovementsPage() {
  const [search, setSearch] = useState('');
  const [groupId, setGroupId] = useState<MuscleGroupId>('tous');
  const movements = useLiveQuery(allMovements);
  const visible = movements && filterMovements(movements.value, search, groupId);

  return (
    <main className="flex flex-col gap-4 p-4">
      <TextField
        label="Rechercher un mouvement"
        type="search"
        value={search}
        onChange={setSearch}
        autoComplete="off"
      />
      <div role="group" aria-label="Groupe musculaire" className="flex flex-wrap gap-2">
        {MUSCLE_GROUPS.map((group) => (
          <Chip
            key={group.id}
            label={group.label}
            selected={group.id === groupId}
            // Un seul groupe à la fois : appuyer sur le groupe actif le garde.
            onToggle={() => setGroupId(group.id)}
          />
        ))}
      </div>
      {visible && visible.length === 0 && <EmptyState title="Aucun mouvement ne correspond" />}
      {visible && visible.length > 0 && (
        <ul
          aria-label="Mouvements"
          className="divide-y divide-line overflow-hidden rounded-xl border border-line bg-surface"
        >
          {visible.map((movement) => (
            <li key={movement.id}>
              <ListRow
                title={movement.name}
                description={`${MUSCLE_LABELS[movement.primaryMuscle]} · ${MOVEMENT_TYPE_LABELS[movement.type]}`}
                badge={movement.archived ? 'Désactivé' : undefined}
                leading={
                  <MovementImage image={movement.image} className="size-10 shrink-0 rounded-lg" />
                }
                href={`#${buildPath('/mouvements/:id', { id: movement.id })}`}
              />
            </li>
          ))}
        </ul>
      )}
      <Button variant="secondaire" fullWidth onClick={() => navigate('/mouvements/nouveau')}>
        + Nouveau mouvement
      </Button>
    </main>
  );
}
