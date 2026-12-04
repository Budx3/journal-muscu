import { useId, useState } from 'react';
import { navigate, navigateFromModal } from '../../app/router/navigation';
import { buildPath } from '../../app/router/routes';
import { WorkoutInProgressError } from '../../data/errors';
import { deleteRoutine, listRoutines } from '../../data/routines';
import type { Routine } from '../../data/schemas';
import { useLiveQuery } from '../../data/useLiveQuery';
import { BottomSheet } from '../../ui/BottomSheet';
import { Button } from '../../ui/Button';
import { Card } from '../../ui/Card';
import { ConfirmDialog } from '../../ui/ConfirmDialog';
import { EmptyState } from '../../ui/EmptyState';
import { IconButton } from '../../ui/IconButton';
import { MoreIcon } from '../../ui/icons';
import { ListRow } from '../../ui/ListRow';
import { useToast } from '../../ui/toast';
import { startRoutineWorkout } from '../workout/startRoutineWorkout';
import { exerciseCountLabel } from './labels';

/** Routines de l'accueil (US15) : une carte par routine, Lancer en un appui, menu ⋯. */
export function HomeRoutines() {
  const showToast = useToast();
  const routines = useLiveQuery(listRoutines);
  const [menu, setMenu] = useState<Routine | null>(null);
  const [pendingDelete, setPendingDelete] = useState<Routine | null>(null);

  if (!routines) return null;

  async function remove(routine: Routine) {
    setPendingDelete(null);
    try {
      await deleteRoutine(routine.id);
      showToast(`Routine « ${routine.name} » supprimée`);
    } catch (error) {
      console.error('Suppression de la routine impossible', error);
      showToast('Suppression impossible');
    }
  }

  const create = () => navigate('/routines/nouvelle');

  /** Lancer (US23) : copie la routine dans un nouvel entraînement, puis l'ouvre. */
  async function launch(routine: Routine) {
    try {
      await startRoutineWorkout(routine.id);
      navigate('/entrainement');
    } catch (error) {
      if (error instanceof WorkoutInProgressError) {
        showToast('Un entraînement est déjà en cours');
      } else {
        console.error('Démarrage de l’entraînement impossible', error);
        showToast('Démarrage impossible');
      }
    }
  }

  return (
    <>
      {routines.value.length === 0 ? (
        <Card className="border-dashed">
          <EmptyState
            title="Aucune routine enregistrée"
            message="Enregistre tes entraînements types pour les lancer en un geste, déjà pré-remplis."
            action={
              <Button variant="secondaire" onClick={create}>
                Créer ma première routine
              </Button>
            }
          />
        </Card>
      ) : (
        <div className="flex flex-col gap-3">
          {routines.value.map((routine) => (
            <RoutineCard
              key={routine.id}
              routine={routine}
              onMenu={() => setMenu(routine)}
              onLaunch={() => void launch(routine)}
            />
          ))}
          <Button variant="discret" className="self-end text-sm text-ink-muted!" onClick={create}>
            + Créer une routine
          </Button>
        </div>
      )}
      <BottomSheet open={menu !== null} title={menu?.name ?? ''} onClose={() => setMenu(null)}>
        <ul className="-mx-4 divide-y divide-line">
          <li>
            <ListRow
              title="Éditer"
              onClick={() => {
                if (menu) navigateFromModal(buildPath('/routines/:id', { id: menu.id }));
                setMenu(null);
              }}
            />
          </li>
          <li>
            <ListRow
              title="Supprimer"
              onClick={() => {
                setPendingDelete(menu);
                setMenu(null);
              }}
            />
          </li>
        </ul>
      </BottomSheet>
      <ConfirmDialog
        open={pendingDelete !== null}
        title={`Supprimer « ${pendingDelete?.name ?? ''} » ?`}
        message="Tes entraînements passés sont conservés."
        confirmLabel="Supprimer"
        danger
        onConfirm={() => {
          if (pendingDelete) void remove(pendingDelete);
        }}
        onCancel={() => setPendingDelete(null)}
      />
    </>
  );
}

interface RoutineCardProps {
  routine: Routine;
  onMenu: () => void;
  onLaunch: () => void;
}

function RoutineCard({ routine, onMenu, onLaunch }: RoutineCardProps) {
  const headingId = useId();
  return (
    <article aria-labelledby={headingId}>
      <Card className="flex flex-col gap-3">
        <div className="flex items-start gap-2">
          <div className="min-w-0 flex-1">
            <h2 id={headingId} className="font-semibold break-words">
              {routine.name}
            </h2>
            <p className="text-ink-muted">{exerciseCountLabel(routine.exercises.length)}</p>
          </div>
          <IconButton label={`Options de ${routine.name}`} onClick={onMenu}>
            <MoreIcon />
          </IconButton>
        </div>
        <Button fullWidth onClick={onLaunch}>
          Lancer
        </Button>
      </Card>
    </article>
  );
}
