import { useRef, useState } from 'react';
import { goBack, goBackFromModal } from '../../app/router/navigation';
import { listMovements } from '../../data/movements';
import type { Movement } from '../../data/schemas';
import { createRoutine, deleteRoutine, updateRoutine } from '../../data/routines';
import { useLiveQuery } from '../../data/useLiveQuery';
import { Button } from '../../ui/Button';
import { Card } from '../../ui/Card';
import { ConfirmDialog } from '../../ui/ConfirmDialog';
import { ExerciseHistorySheet } from '../../ui/ExerciseHistorySheet';
import { ExercisePicker } from '../../ui/ExercisePicker';
import { ExerciseMenu } from '../../ui/ExerciseMenu';
import { ChevronDownIcon, ChevronUpIcon, GripIcon } from '../../ui/icons';
import { RestSetting } from '../../ui/RestSetting';
import { PLANNED_SET_GRID, SetRow } from '../../ui/SetRow';
import { TextField } from '../../ui/TextField';
import { useToast } from '../../ui/toast';
import {
  addPlannedSet,
  addRoutineExercise,
  moveRoutineExercise,
  removePlannedSet,
  removeRoutineExercise,
  replaceRoutineExercise,
  routineToSave,
  setPlannedSetField,
  stepRoutineRest,
  type RoutineDraft,
} from './routineDraft';
import { useDragReorder } from './useDragReorder';

/** Boutons Monter / Descendre : lus par le lecteur d'écran, visibles au focus clavier (US17). */
const MOVE_BUTTON =
  'sr-only inline-flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-full text-ink hover:bg-surface-muted focus:not-sr-only aria-disabled:cursor-not-allowed aria-disabled:opacity-40';

/** Kg et Reps à 0 s'affichent vides, avec 0 en gris : on tape « 8 », pas « 08 ». */
const shown = (value: number) => (value === 0 ? null : value);

/** Mouvements désactivés compris : la routine les garde, avec un badge. */
const allMovements = () => listMovements({ includeArchived: true });

interface RoutineEditorProps {
  /** Lu une seule fois : le brouillon vit ensuite dans la page, la flèche retour l'abandonne. */
  initialDraft: RoutineDraft;
  /** Absent pour une nouvelle routine. */
  routineId?: string;
}

/**
 * Éditeur de routine (US16) : nom, liste ordonnée des exercices (US17), séries prévues et repos de
 * chacun (US18). Écrit au seul bouton (US19).
 */
export function RoutineEditor({ initialDraft, routineId }: RoutineEditorProps) {
  const showToast = useToast();
  const [draft, setDraft] = useState(initialDraft);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  /** Exercice à remplacer (US46) : dans le brouillon, sans confirmation, comme le retrait. */
  const [replacing, setReplacing] = useState<Movement | null>(null);
  /** Exercice dont on voit l'historique (US47) : ne touche pas au brouillon. */
  const [viewingHistory, setViewingHistory] = useState<Movement | null>(null);
  /** Une seule écriture à la fois : un double appui ne crée pas deux routines. */
  const writing = useRef(false);
  const mainRef = useRef<HTMLElement>(null);
  const movements = useLiveQuery(allMovements);
  const byId = new Map(movements?.value.map((movement) => [movement.id, movement]));
  /** Dernier déplacement, annoncé par le lecteur d'écran. */
  const [announcement, setAnnouncement] = useState('');
  const count = draft.exercises.length;

  function move(from: number, to: number) {
    const exercise = draft.exercises[from];
    if (!exercise || to < 0 || to >= count || to === from) return;
    setDraft((current) => moveRoutineExercise(current, from, to));
    const name = byId.get(exercise.movementId)?.name ?? 'Exercice';
    setAnnouncement(`${name} déplacé en position ${to + 1} sur ${count}`);
  }

  const drag = useDragReorder(move);

  async function remove(id: string) {
    if (writing.current) return;
    writing.current = true;
    try {
      await deleteRoutine(id);
      showToast(`Routine « ${initialDraft.name} » supprimée`);
      // La confirmation est encore ouverte : on quitte son entrée d'historique avec la page.
      goBackFromModal('/');
    } catch (error) {
      writing.current = false;
      setConfirmingDelete(false);
      console.error('Suppression de la routine impossible', error);
      showToast('Suppression impossible');
    }
  }

  async function save() {
    if (writing.current) return;
    if (draft.exercises.length === 0) {
      showToast('Ajoute au moins un exercice');
      return;
    }
    // Une saisie refusée n'est pas dans le brouillon : on ne l'enregistre pas en silence.
    const invalid = mainRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]');
    if (invalid) {
      showToast('Corrige les valeurs en rouge');
      invalid.focus();
      return;
    }
    writing.current = true;
    const routine = routineToSave(draft);
    try {
      if (routineId === undefined) await createRoutine(routine);
      else await updateRoutine(routineId, routine);
      showToast(`Routine « ${routine.name} » enregistrée`);
      // Retour là d'où l'on venait ; le verrou reste posé jusqu'à la fermeture de la page.
      goBack('/');
    } catch (error) {
      writing.current = false;
      console.error('Enregistrement de la routine impossible', error);
      showToast('Enregistrement impossible');
    }
  }

  return (
    <main ref={mainRef} className="flex flex-col gap-3 p-4">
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
            const dragged = drag.view?.from === index;
            const { movementId, plannedSets } = exercise;
            return (
              <li key={exercise.movementId} style={drag.itemStyle(index)}>
                <Card className={`py-2! ${dragged ? 'scale-[1.02] border-accent shadow-xl' : ''}`}>
                  <section aria-label={name || 'Exercice'} className="flex flex-col gap-2">
                    <div className="flex items-center gap-1">
                      <span
                        aria-hidden="true"
                        data-testid="poignee"
                        className="-ml-2 inline-flex size-11 shrink-0 cursor-grab touch-none items-center justify-center text-ink-muted select-none active:cursor-grabbing"
                        data-index={index}
                        {...drag.handlers}
                      >
                        <GripIcon />
                      </span>
                      <h3 className="min-w-0 flex-1 font-semibold break-words">
                        {index + 1}. {name}
                        {movement?.archived && (
                          <span className="ml-2 rounded border border-warning px-1 text-xs text-warning">
                            désactivé
                          </span>
                        )}
                      </h3>
                      <button
                        type="button"
                        className={MOVE_BUTTON}
                        aria-label={`Monter ${name}`}
                        aria-disabled={index === 0 ? true : undefined}
                        onClick={() => move(index, index - 1)}
                      >
                        <ChevronUpIcon />
                      </button>
                      <button
                        type="button"
                        className={MOVE_BUTTON}
                        aria-label={`Descendre ${name}`}
                        aria-disabled={index === count - 1 ? true : undefined}
                        onClick={() => move(index, index + 1)}
                      >
                        <ChevronDownIcon />
                      </button>
                      <ExerciseMenu
                        name={name}
                        context="Exercice de la routine"
                        removeLabel="Retirer de la routine"
                        onHistory={() => movement && setViewingHistory(movement)}
                        onReplace={() => movement && setReplacing(movement)}
                        onRemove={() =>
                          setDraft((current) => removeRoutineExercise(current, movementId))
                        }
                      />
                    </div>
                    <div className="flex">
                      <RestSetting
                        restSec={exercise.restSec}
                        onStep={(direction) =>
                          setDraft((current) => stepRoutineRest(current, movementId, direction))
                        }
                      />
                    </div>
                    <div
                      aria-hidden="true"
                      className={`${PLANNED_SET_GRID} text-center text-xs text-ink-muted`}
                    >
                      <span>#</span>
                      <span>Kg</span>
                      <span>Reps</span>
                      <span>RPE</span>
                      <span />
                    </div>
                    <ol aria-label={`Séries prévues de ${name}`} className="flex flex-col gap-1">
                      {plannedSets.map((set, setIndex) => (
                        <SetRow
                          // Une ligne ajoutée ou supprimée renumérote les suivantes : on repart du brouillon.
                          key={`${plannedSets.length}-${setIndex}`}
                          number={setIndex + 1}
                          values={{
                            load: shown(set.load),
                            reps: shown(set.reps),
                            rpe: set.rpe ?? null,
                          }}
                          placeholder={{ load: 0, reps: 0 }}
                          onChange={(field, value) =>
                            setDraft((current) =>
                              setPlannedSetField(current, movementId, setIndex, field, value),
                            )
                          }
                          onRemove={() =>
                            setDraft((current) => removePlannedSet(current, movementId, setIndex))
                          }
                        />
                      ))}
                    </ol>
                    <Button
                      variant="secondaire"
                      fullWidth
                      className="border-dashed"
                      onClick={() => setDraft((current) => addPlannedSet(current, movementId))}
                    >
                      + Ajouter une série
                    </Button>
                  </section>
                </Card>
              </li>
            );
          })}
        </ol>
      )}
      <p aria-live="polite" className="sr-only">
        {announcement}
      </p>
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
      {replacing && (
        <ExercisePicker
          open
          onClose={() => setReplacing(null)}
          target="routine"
          selectedIds={draft.exercises.map((exercise) => exercise.movementId)}
          replacing={{
            movement: replacing,
            onPick: (by) =>
              setDraft((current) => replaceRoutineExercise(current, replacing.id, by.id)),
          }}
        />
      )}
      <ExerciseHistorySheet
        open={viewingHistory !== null}
        onClose={() => setViewingHistory(null)}
        movementId={viewingHistory?.id ?? ''}
        movementName={viewingHistory?.name ?? ''}
        movementType={viewingHistory?.type ?? 'poids_libre'}
      />
      <Button fullWidth onClick={() => void save()}>
        Enregistrer cette routine
      </Button>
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
