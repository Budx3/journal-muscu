import { useEffect, useRef, useState, type RefObject } from 'react';
import { goBackFromModal, navigate, replace } from '../../app/router/navigation';
import { listMovements } from '../../data/movements';
import type { Movement, Workout, WorkoutRecord } from '../../data/schemas';
import { useLiveQuery } from '../../data/useLiveQuery';
import { deleteWorkout, getInProgressWorkout, updateWorkout } from '../../data/workouts';
import { nowIso } from '../../lib/ids';
import { Button } from '../../ui/Button';
import { Card } from '../../ui/Card';
import { ConfirmDialog } from '../../ui/ConfirmDialog';
import { ExerciseHistorySheet } from '../../ui/ExerciseHistorySheet';
import { ExercisePicker } from '../../ui/ExercisePicker';
import { useToast } from '../../ui/toast';
import { ExerciseCard } from './ExerciseCard';
import {
  addExercise,
  countValidatedSets,
  hasAnyValidatedSet,
  hasValidatedSets,
  lostSetsMessage,
  removeExercise,
  replaceExercise,
} from './exercises';
import { finishWorkout } from './finish';
import { routineFromWorkoutPath, summaryPath } from './paths';
import { RestBanner } from './RestBanner';
import { restLabel } from './restTimer';
import { useRestTimer } from './restTimerContext';
import { useWakeLock } from './useWakeLock';

/** Suppression ou remplacement en attente de confirmation : des séries validées seraient perdues. */
type PendingChange =
  | { kind: 'supprimer'; movement: Movement; lostSets: number }
  | { kind: 'remplacer'; movement: Movement; by: Movement; lostSets: number };

/** Mouvements désactivés compris : un exercice déjà ajouté garde son nom. */
const allMovements = () => listMovements({ includeArchived: true });

/** Écran de l'entraînement en cours (US22). Tout vient de la base : rien n'est gardé en mémoire. */
export function WorkoutPage() {
  const current = useLiveQuery(getInProgressWorkout);
  const none = current !== undefined && current.value === undefined;
  /** Vrai quand l'écran se ferme lui-même (Terminer) : il choisit alors où aller. */
  const leavingRef = useRef(false);

  // Adresse tapée sans entraînement en cours : retour à l'accueil.
  useEffect(() => {
    if (none && !leavingRef.current) replace('/');
  }, [none]);

  return current?.value ? <WorkoutScreen workout={current.value} leavingRef={leavingRef} /> : null;
}

interface WorkoutScreenProps {
  workout: WorkoutRecord;
  leavingRef: RefObject<boolean>;
}

function WorkoutScreen({ workout, leavingRef }: WorkoutScreenProps) {
  // Écran allumé pendant la saisie (US32), libéré en quittant la page ou à la fin.
  useWakeLock();
  const showToast = useToast();
  // Minuteur de repos (US28), tenu par l'app : relancé à chaque série validée.
  const rest = useRestTimer();
  const [pickerOpen, setPickerOpen] = useState(false);
  const [confirmingEmpty, setConfirmingEmpty] = useState(false);
  /** Exercice à remplacer : le sélecteur est ouvert en mode remplacement (US46). */
  const [replacing, setReplacing] = useState<Movement | null>(null);
  /** Exercice dont on voit l'historique (US47). */
  const [viewingHistory, setViewingHistory] = useState<Movement | null>(null);
  const [pending, setPending] = useState<PendingChange | null>(null);
  const movements = useLiveQuery(allMovements);
  const byId = new Map(movements?.value.map((movement) => [movement.id, movement]));
  const exercises = [...workout.exercises].sort((a, b) => a.order - b.order);

  /** Chaque modification est écrite en base immédiatement ; `false` si l'écriture a échoué. */
  function save(change: (current: Workout) => Workout): Promise<boolean> {
    return updateWorkout(workout.id, change).then(
      () => true,
      (error: unknown) => {
        console.error('Enregistrement de l’entraînement impossible', error);
        showToast('Enregistrement impossible');
        return false;
      },
    );
  }

  /**
   * Supprimer un exercice depuis son menu ⋯ (US46) : immédiat sans série validée, sinon confirmé.
   * Un repos en cours continue : il ne dépend pas de l'exercice.
   */
  function askRemove(movement: Movement) {
    const lostSets = countValidatedSets(workout, movement.id);
    if (lostSets > 0) setPending({ kind: 'supprimer', movement, lostSets });
    else void save((current) => removeExercise(current, movement.id));
  }

  /** Remplacer (US46) : la confirmation, si besoin, vient après le choix du remplaçant. */
  function askReplace(movement: Movement, by: Movement) {
    const lostSets = countValidatedSets(workout, movement.id);
    if (lostSets > 0) setPending({ kind: 'remplacer', movement, by, lostSets });
    else void save((current) => replaceExercise(current, movement.id, by.id));
  }

  function confirmPending() {
    if (!pending) return;
    const { movement } = pending;
    if (pending.kind === 'supprimer') void save((current) => removeExercise(current, movement.id));
    else {
      const byId = pending.by.id;
      void save((current) => replaceExercise(current, movement.id, byId));
    }
    setPending(null);
  }

  /** Terminer (US24, US31) : sans série validée, il faut confirmer la suppression. */
  function finish() {
    if (!hasAnyValidatedSet(workout)) {
      setConfirmingEmpty(true);
      return;
    }
    void complete();
  }

  /** Fige l'entraînement (statut termine, séries validées seules) puis ouvre le résumé. */
  async function complete() {
    if (leavingRef.current) return;
    leavingRef.current = true;
    try {
      rest.skip();
      await updateWorkout(workout.id, (current) => finishWorkout(current, nowIso()));
      // Le résumé prend la place de l'entraînement : le retour Android n'y ramène pas.
      replace(summaryPath(workout.id));
    } catch (error) {
      leavingRef.current = false;
      console.error('Fin de l’entraînement impossible', error);
      showToast('Enregistrement impossible');
    }
  }

  /** Entraînement vide terminé : il est supprimé et n'apparaîtra pas dans l'historique (A5). */
  async function discard() {
    if (leavingRef.current) return;
    leavingRef.current = true;
    try {
      rest.skip();
      await deleteWorkout(workout.id);
      // La confirmation est encore ouverte : on quitte son entrée d'historique avec la page, et le
      // retour Android ne ramène pas à l'entraînement supprimé.
      goBackFromModal('/');
    } catch (error) {
      leavingRef.current = false;
      setConfirmingEmpty(false);
      console.error('Suppression de l’entraînement impossible', error);
      showToast('Suppression impossible');
    }
  }

  return (
    <>
      {rest.remaining !== undefined && (
        <RestBanner remaining={rest.remaining} onShift={rest.shift} onSkip={rest.skip} />
      )}
      <main className="flex flex-col gap-3 p-4 pb-24">
        {exercises.length === 0 ? (
          <Card>
            <p className="text-ink-muted">Entraînement libre : ajoute ton premier exercice.</p>
          </Card>
        ) : (
          <ul aria-label="Exercices" className="flex flex-col gap-3">
            {exercises.map((exercise) => {
              const movement = byId.get(exercise.movementId);
              return (
                <li key={exercise.movementId}>
                  <ExerciseCard
                    exercise={exercise}
                    name={movement?.name ?? ''}
                    type={movement?.type}
                    save={save}
                    onSetValidated={(setNumber) =>
                      rest.start(
                        workout.id,
                        exercise.restSec,
                        restLabel(movement?.name ?? '', setNumber),
                      )
                    }
                    onReplace={() => movement && setReplacing(movement)}
                    onRemove={() => movement && askRemove(movement)}
                    onHistory={() => movement && setViewingHistory(movement)}
                  />
                </li>
              );
            })}
          </ul>
        )}
        <Button variant="secondaire" fullWidth onClick={() => setPickerOpen(true)}>
          + Ajouter un exercice
        </Button>
        <ExercisePicker
          open={pickerOpen}
          onClose={() => setPickerOpen(false)}
          target="entrainement"
          selectedIds={exercises.map((exercise) => exercise.movementId)}
          onAdd={(movement) => save((current) => addExercise(current, movement.id))}
          onRemove={(movementId) => save((current) => removeExercise(current, movementId))}
          hasValidatedSets={(movementId) => hasValidatedSets(workout, movementId)}
        />
        {replacing && (
          <ExercisePicker
            open
            onClose={() => setReplacing(null)}
            target="entrainement"
            selectedIds={exercises.map((exercise) => exercise.movementId)}
            replacing={{ movement: replacing, onPick: (by) => askReplace(replacing, by) }}
          />
        )}
        <ConfirmDialog
          open={pending !== null}
          title={
            pending
              ? `${pending.kind === 'supprimer' ? 'Supprimer' : 'Remplacer'} « ${pending.movement.name} » ?`
              : ''
          }
          message={pending ? pendingMessage(pending, workout.routineId !== undefined) : ''}
          confirmLabel={pending?.kind === 'remplacer' ? 'Remplacer' : 'Supprimer'}
          danger
          onConfirm={confirmPending}
          onCancel={() => setPending(null)}
        />
        <ExerciseHistorySheet
          open={viewingHistory !== null}
          onClose={() => setViewingHistory(null)}
          movementId={viewingHistory?.id ?? ''}
          movementName={viewingHistory?.name ?? ''}
          movementType={viewingHistory?.type ?? 'poids_libre'}
        />
        <Button fullWidth onClick={finish}>
          Terminer l’entraînement
        </Button>
        {exercises.length > 0 && (
          <Button
            variant="secondaire"
            fullWidth
            onClick={() => navigate(routineFromWorkoutPath(workout.id))}
          >
            Enregistrer comme routine
          </Button>
        )}
        <ConfirmDialog
          open={confirmingEmpty}
          title="Aucune série validée"
          message="Terminer supprime cet entraînement : il n’apparaîtra pas dans l’historique."
          confirmLabel="Supprimer"
          cancelLabel="Continuer"
          danger
          onConfirm={() => void discard()}
          onCancel={() => setConfirmingEmpty(false)}
        />
      </main>
    </>
  );
}

/**
 * Texte de la confirmation (US46). « La routine d'origine ne change pas » n'a de sens que pour un
 * entraînement lancé depuis une routine.
 */
function pendingMessage(pending: PendingChange, fromRoutine: boolean): string {
  const lost = lostSetsMessage(pending.lostSets);
  if (pending.kind === 'remplacer') return `Par « ${pending.by.name} ». ${lost}`;
  return fromRoutine ? `${lost} La routine d’origine ne change pas.` : lost;
}
