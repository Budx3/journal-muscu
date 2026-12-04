import { useEffect, useId, useState } from 'react';
import { goBack, goBackFromModal } from '../../app/router/navigation';
import { listMovements } from '../../data/movements';
import type { Movement, Workout } from '../../data/schemas';
import { useLiveQuery } from '../../data/useLiveQuery';
import { deleteWorkout, getWorkout, saveWorkout } from '../../data/workouts';
import { formatDuration } from '../../lib/formatDuration';
import { Button } from '../../ui/Button';
import { Card } from '../../ui/Card';
import { ConfirmDialog } from '../../ui/ConfirmDialog';
import { EmptyState } from '../../ui/EmptyState';
import { ExercisePicker } from '../../ui/ExercisePicker';
import { IconButton } from '../../ui/IconButton';
import { CloseIcon } from '../../ui/icons';
import { PLANNED_SET_GRID, SetRow } from '../../ui/SetRow';
import { TextField } from '../../ui/TextField';
import { useToast } from '../../ui/toast';
import { historyDetailPath } from './paths';
import {
  addDraftExercise,
  addDraftSet,
  checkTimes,
  draftFromWorkout,
  hasDraftSets,
  removeDraftExercise,
  removeDraftSet,
  setDraftSetField,
  workoutFromDraft,
  type DraftExercise,
  type TimeField,
  type WorkoutDraft,
} from './workoutDraft';

/** Mouvements désactivés compris : un exercice déjà présent garde son nom (A1). */
const allMovements = () => listMovements({ includeArchived: true });

/**
 * Éditer un entraînement passé (US35). L'entraînement est lu une seule fois ; tout se passe sur un
 * brouillon, écrit seulement par Enregistrer. La flèche ou le retour Android abandonnent le
 * brouillon. On y supprime aussi l'entraînement (US36, A5 : pas de bouton Abandonner ailleurs).
 */
export function EditWorkoutPage({ id }: { id: string }) {
  const [loaded, setLoaded] = useState<{ id: string; workout: Workout | undefined }>();

  useEffect(() => {
    let current = true;
    getWorkout(id).then(
      (workout) => {
        if (current) setLoaded({ id, workout });
      },
      (error: unknown) => console.error('Lecture de l’entraînement impossible', error),
    );
    return () => {
      current = false;
    };
  }, [id]);

  if (loaded?.id !== id) return <main className="p-4" />;
  if (loaded.workout?.status !== 'termine') {
    return (
      <main className="p-4">
        <EmptyState title="Entraînement introuvable" />
      </main>
    );
  }
  return <WorkoutEditor key={id} original={loaded.workout} />;
}

const TIME_FIELDS: readonly { field: TimeField; label: string; type: 'date' | 'time' }[] = [
  { field: 'startDate', label: 'Date de début', type: 'date' },
  { field: 'startTime', label: 'Heure de début', type: 'time' },
  { field: 'endDate', label: 'Date de fin', type: 'date' },
  { field: 'endTime', label: 'Heure de fin', type: 'time' },
];

function WorkoutEditor({ original }: { original: Workout }) {
  const showToast = useToast();
  const movements = useLiveQuery(allMovements);
  const byId = new Map(movements?.value.map((movement) => [movement.id, movement]));
  const [draft, setDraft] = useState<WorkoutDraft>(() => draftFromWorkout(original));
  const [pickerOpen, setPickerOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  /** Lignes de série qui affichent une saisie refusée. */
  const [invalidRows, setInvalidRows] = useState<ReadonlySet<string>>(new Set());

  const times = checkTimes(draft, original);
  const nameError = draft.name.trim() === '' ? 'Le nom est obligatoire' : undefined;
  const canSave = times.ok && nameError === undefined && invalidRows.size === 0 && !saving;

  function markInvalid(key: string, invalid: boolean) {
    setInvalidRows((current) => {
      if (current.has(key) === invalid) return current;
      const next = new Set(current);
      if (invalid) next.add(key);
      else next.delete(key);
      return next;
    });
  }

  async function save() {
    if (!times.ok || !canSave) return;
    setSaving(true);
    try {
      await saveWorkout(workoutFromDraft(draft, original, times));
      // L'édition quitte l'historique du navigateur : le retour Android ne la rouvre pas.
      goBack(historyDetailPath(original.id));
    } catch (error) {
      setSaving(false);
      console.error('Enregistrement de l’entraînement impossible', error);
      showToast('Enregistrement impossible');
    }
  }

  /**
   * Suppression confirmée (US36) : retour à la liste en quittant l'édition et le détail, pour que
   * le retour Android ne ramène pas à l'entraînement supprimé.
   */
  async function remove() {
    if (saving) return;
    setSaving(true);
    try {
      await deleteWorkout(original.id);
      goBackFromModal('/historique', 2);
      showToast('Entraînement supprimé');
    } catch (error) {
      setSaving(false);
      setConfirmingDelete(false);
      console.error('Suppression de l’entraînement impossible', error);
      showToast('Suppression impossible');
    }
  }

  return (
    <main className="flex flex-col gap-4 p-4 pb-24">
      <TextField
        label="Nom"
        value={draft.name}
        onChange={(name) => setDraft((current) => ({ ...current, name }))}
        error={nameError}
        autoComplete="off"
      />
      <div className="grid grid-cols-2 gap-3">
        {TIME_FIELDS.map(({ field, label, type }) => (
          <TextField
            key={field}
            label={label}
            type={type}
            value={draft[field]}
            onChange={(value) => setDraft((current) => ({ ...current, [field]: value }))}
            aria-invalid={times.ok ? undefined : true}
          />
        ))}
      </div>
      {times.ok ? (
        <p className="text-ink-muted">
          Durée calculée : <strong className="text-ink">{formatDuration(times.minutes)}</strong>
        </p>
      ) : (
        <p role="alert" className="text-sm font-semibold text-danger">
          {times.error}
        </p>
      )}
      <h2 className="text-sm font-semibold text-ink-muted">Exercices</h2>
      {draft.exercises.length === 0 ? (
        <Card>
          <p className="text-ink-muted">Aucun exercice.</p>
        </Card>
      ) : (
        <ul aria-label="Exercices" className="flex flex-col gap-3">
          {draft.exercises.map((exercise) => (
            <li key={exercise.movementId}>
              <EditExerciseCard
                exercise={exercise}
                movement={byId.get(exercise.movementId)}
                setDraft={setDraft}
                markInvalid={markInvalid}
              />
            </li>
          ))}
        </ul>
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
        target="historique"
        selectedIds={draft.exercises.map((exercise) => exercise.movementId)}
        onAdd={(movement) => setDraft((current) => addDraftExercise(current, movement.id))}
        onRemove={(movementId) => setDraft((current) => removeDraftExercise(current, movementId))}
        hasValidatedSets={(movementId) => hasDraftSets(draft, movementId)}
      />
      <Button fullWidth disabled={!canSave} onClick={() => void save()}>
        Enregistrer les modifications
      </Button>
      <Button
        variant="discret"
        fullWidth
        className="text-danger!"
        onClick={() => setConfirmingDelete(true)}
      >
        Supprimer l’entraînement
      </Button>
      <ConfirmDialog
        open={confirmingDelete}
        title="Supprimer définitivement cet entraînement ?"
        message="Il disparaîtra de l’historique, de la colonne « Dernière fois » et des fiches mouvement."
        confirmLabel="Supprimer"
        danger
        onConfirm={() => void remove()}
        onCancel={() => setConfirmingDelete(false)}
      />
    </main>
  );
}

interface EditExerciseCardProps {
  exercise: DraftExercise;
  movement: Movement | undefined;
  setDraft: (change: (current: WorkoutDraft) => WorkoutDraft) => void;
  markInvalid: (key: string, invalid: boolean) => void;
}

function EditExerciseCard({ exercise, movement, setDraft, markInvalid }: EditExerciseCardProps) {
  const headingId = useId();
  const { movementId, sets } = exercise;
  const name = movement?.name ?? '';

  return (
    <Card>
      <section aria-labelledby={headingId} className="flex flex-col gap-2">
        <div className="flex items-center justify-between gap-2">
          <h3 id={headingId} className="font-semibold">
            {name}
          </h3>
          <IconButton
            label={`Retirer ${name}`}
            onClick={() => setDraft((current) => removeDraftExercise(current, movementId))}
          >
            <CloseIcon />
          </IconButton>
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
        <ol aria-label={`Séries de ${name}`} className="flex flex-col gap-1">
          {sets.map((set, index) => {
            // Une ligne ajoutée ou supprimée renumérote les suivantes : on repart du brouillon.
            const key = `${movementId}-${sets.length}-${index}`;
            return (
              <SetRow
                key={key}
                performed
                number={index + 1}
                values={{ load: set.load, reps: set.reps, rpe: set.rpe }}
                placeholder={set.placeholder}
                onChange={(field, value) =>
                  setDraft((current) => setDraftSetField(current, movementId, index, field, value))
                }
                onRemove={() => setDraft((current) => removeDraftSet(current, movementId, index))}
                onInvalidChange={(invalid) => markInvalid(key, invalid)}
              />
            );
          })}
        </ol>
        <Button
          variant="secondaire"
          fullWidth
          className="border-dashed"
          onClick={() => setDraft((current) => addDraftSet(current, movementId))}
        >
          + Ajouter une série
        </Button>
      </section>
    </Card>
  );
}
