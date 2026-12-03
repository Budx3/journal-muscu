import { useRef, useState } from 'react';
import { goBackFromModal } from '../../app/router/navigation';
import { listMovements } from '../../data/movements';
import { deleteRoutine } from '../../data/routines';
import { useLiveQuery } from '../../data/useLiveQuery';
import { Button } from '../../ui/Button';
import { Card } from '../../ui/Card';
import { ConfirmDialog } from '../../ui/ConfirmDialog';
import { ExercisePicker } from '../../ui/ExercisePicker';
import { IconButton } from '../../ui/IconButton';
import { CloseIcon } from '../../ui/icons';
import { TextField } from '../../ui/TextField';
import { useToast } from '../../ui/toast';
import { addRoutineExercise, removeRoutineExercise, type RoutineDraft } from './routineDraft';

/** Mouvements désactivés compris : la routine les garde, avec un badge. */
const allMovements = () => listMovements({ includeArchived: true });

interface RoutineEditorProps {
  /** Lu une seule fois : le brouillon vit ensuite dans la page, la flèche retour l'abandonne. */
  initialDraft: RoutineDraft;
  /** Absent pour une nouvelle routine. */
  routineId?: string;
}

/** Éditeur de routine (US16) : nom et liste ordonnée des exercices. */
export function RoutineEditor({ initialDraft, routineId }: RoutineEditorProps) {
  const showToast = useToast();
  const [draft, setDraft] = useState(initialDraft);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const deleting = useRef(false);
  const movements = useLiveQuery(allMovements);
  const byId = new Map(movements?.value.map((movement) => [movement.id, movement]));

  async function remove(id: string) {
    if (deleting.current) return;
    deleting.current = true;
    try {
      await deleteRoutine(id);
      showToast(`Routine « ${initialDraft.name} » supprimée`);
      // La confirmation est encore ouverte : on quitte son entrée d'historique avec la page.
      goBackFromModal('/');
    } catch (error) {
      deleting.current = false;
      setConfirmingDelete(false);
      console.error('Suppression de la routine impossible', error);
      showToast('Suppression impossible');
    }
  }

  return (
    <main className="flex flex-col gap-3 p-4">
      <TextField
        label="Nom de la routine"
        value={draft.name}
        onChange={(name) => setDraft((current) => ({ ...current, name }))}
        placeholder="Ex. Push A"
        autoComplete="off"
      />
      <h2 className="px-1 text-sm font-semibold text-ink-muted">
        Exercices (ordre de l’entraînement)
      </h2>
      {draft.exercises.length === 0 ? (
        <Card>
          <p className="text-ink-muted">Aucun exercice pour l’instant.</p>
        </Card>
      ) : (
        <ol aria-label="Exercices de la routine" className="flex flex-col gap-3">
          {draft.exercises.map((exercise, index) => {
            const movement = byId.get(exercise.movementId);
            const name = movement?.name ?? '';
            return (
              <li key={exercise.movementId}>
                <Card className="flex items-center gap-2 py-2!">
                  <p className="min-w-0 flex-1 font-semibold break-words">
                    {index + 1}. {name}
                    {movement?.archived && (
                      <span className="ml-2 rounded border border-warning px-1 text-xs text-warning">
                        désactivé
                      </span>
                    )}
                  </p>
                  <IconButton
                    label={`Retirer ${name}`}
                    onClick={() =>
                      setDraft((current) => removeRoutineExercise(current, exercise.movementId))
                    }
                  >
                    <CloseIcon />
                  </IconButton>
                </Card>
              </li>
            );
          })}
        </ol>
      )}
      <Button
        variant="secondaire"
        fullWidth
        className="border-dashed"
        onClick={() => setPickerOpen(true)}
      >
        + Ajouter un exercice
      </Button>
      <ExercisePicker
        open={pickerOpen}
        onClose={() => setPickerOpen(false)}
        target="routine"
        selectedIds={draft.exercises.map((exercise) => exercise.movementId)}
        onAdd={(movement) => setDraft((current) => addRoutineExercise(current, movement.id))}
        onRemove={(movementId) => setDraft((current) => removeRoutineExercise(current, movementId))}
      />
      {routineId !== undefined && (
        <>
          <Button
            variant="discret"
            fullWidth
            className="text-danger!"
            onClick={() => setConfirmingDelete(true)}
          >
            Supprimer la routine
          </Button>
          <ConfirmDialog
            open={confirmingDelete}
            title={`Supprimer « ${initialDraft.name} » ?`}
            message="Tes entraînements passés sont conservés."
            confirmLabel="Supprimer"
            danger
            onConfirm={() => void remove(routineId)}
            onCancel={() => setConfirmingDelete(false)}
          />
        </>
      )}
    </main>
  );
}
