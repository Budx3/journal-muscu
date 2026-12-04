import { useEffect, useRef, useState, type RefObject } from 'react';
import { goBackFromModal, navigate, replace } from '../../app/router/navigation';
import { listMovements } from '../../data/movements';
import type { Workout, WorkoutRecord } from '../../data/schemas';
import { useLiveQuery } from '../../data/useLiveQuery';
import { deleteWorkout, getInProgressWorkout, updateWorkout } from '../../data/workouts';
import { nowIso } from '../../lib/ids';
import { Button } from '../../ui/Button';
import { Card } from '../../ui/Card';
import { ConfirmDialog } from '../../ui/ConfirmDialog';
import { ExercisePicker } from '../../ui/ExercisePicker';
import { useToast } from '../../ui/toast';
import { ExerciseCard } from './ExerciseCard';
import { addExercise, hasAnyValidatedSet, hasValidatedSets, removeExercise } from './exercises';
import { finishWorkout } from './finish';
import { routineFromWorkoutPath, summaryPath } from './paths';
import { RestBanner } from './RestBanner';
import { useRestTimer } from './restTimerContext';
import { useWakeLock } from './useWakeLock';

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
            {exercises.map((exercise) => (
              <li key={exercise.movementId}>
                <ExerciseCard
                  exercise={exercise}
                  name={byId.get(exercise.movementId)?.name ?? ''}
                  type={byId.get(exercise.movementId)?.type}
                  save={save}
                  onSetValidated={() => rest.start(workout.id, exercise.restSec)}
                />
              </li>
            ))}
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
