import { useCallback, useId } from 'react';
import type { MovementType, Workout, WorkoutExercise } from '../../data/schemas';
import { useLiveQuery } from '../../data/useLiveQuery';
import { Button } from '../../ui/Button';
import { Card } from '../../ui/Card';
import { ExerciseMenu } from '../../ui/ExerciseMenu';
import { ExerciseNote } from './ExerciseNote';
import { stepExerciseRest } from './exercises';
import { formatLastTime, getLastSets } from './lastTime';
import { RestSetting } from '../../ui/RestSetting';
import { SetRow, SET_GRID } from '../../ui/SetRow';
import {
  addSet,
  isSetDone,
  placeholderOf,
  removeSet,
  setNote,
  setSetField,
  toggleSet,
} from './sets';

interface ExerciseCardProps {
  exercise: WorkoutExercise;
  name: string;
  /** Type du mouvement, pour la colonne « Dernière fois » (US26) ; absent tant qu'il n'est pas lu. */
  type: MovementType | undefined;
  /** Écrit une modification de l'entraînement en base ; `false` si l'écriture a échoué. */
  save: (change: (current: Workout) => Workout) => Promise<boolean>;
  /** Une série vient d'être validée et enregistrée : le repos démarre (US28). */
  /** Série validée, numérotée à partir de 1. */
  onSetValidated: (setNumber: number) => void;
  /** Menu ⋯ (US46) : la page ouvre le sélecteur ou supprime, avec confirmation si besoin. */
  onReplace: () => void;
  onRemove: () => void;
  /** « Voir l'historique » (US47) : la page ouvre la modale pour cet exercice. */
  onHistory: () => void;
}

/** Carte d’un exercice de l’entraînement en cours (US25) : nom, repos (US29), note (US27), séries. */
export function ExerciseCard({
  exercise,
  name,
  type,
  save,
  onSetValidated,
  onReplace,
  onRemove,
  onHistory,
}: ExerciseCardProps) {
  const headingId = useId();
  const { movementId } = exercise;
  const lastSets = useLiveQuery(useCallback(() => getLastSets(movementId), [movementId]));
  const sets = [...exercise.sets].sort((a, b) => a.order - b.order);

  return (
    <Card>
      <section aria-labelledby={headingId} className="flex flex-col gap-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 id={headingId} className="font-semibold">
            {name}
          </h2>
          <div className="flex items-center gap-1">
            <RestSetting
              restSec={exercise.restSec}
              onStep={(direction) =>
                void save((current) => stepExerciseRest(current, movementId, direction))
              }
            />
            <ExerciseMenu
              name={name}
              context="Exercice"
              removeLabel="Supprimer de l’entraînement"
              onHistory={onHistory}
              onReplace={onReplace}
              onRemove={onRemove}
            />
          </div>
        </div>
        <ExerciseNote
          exerciseName={name}
          initial={exercise.note}
          onSave={(note) => save((current) => setNote(current, movementId, note))}
        />
        <div aria-hidden="true" className={`${SET_GRID} text-center text-xs text-ink-muted`}>
          <span>#</span>
          <span>Dernière fois</span>
          <span>Kg</span>
          <span>Reps</span>
          <span>RPE</span>
          <span>OK</span>
          <span />
        </div>
        <ol aria-label={`Séries de ${name}`} className="flex flex-col gap-1">
          {sets.map((set) => (
            <SetRow
              // Une ligne ajoutée ou supprimée renumérote les suivantes : on repart de la base.
              key={`${sets.length}-${set.order}`}
              number={set.order + 1}
              values={{ load: set.load, reps: set.reps, rpe: set.rpe ?? null }}
              placeholder={placeholderOf(set)}
              onChange={(field, value) =>
                save((current) => setSetField(current, movementId, set.order, field, value))
              }
              workout={{
                lastTime: type && lastSets ? formatLastTime(lastSets.value[set.order], type) : '—',
                done: set.done,
                onToggle: () => {
                  // Validée ou annulée selon la base, pas l'écran (deux appuis rapides).
                  // Annuler une validation n'arrête pas le repos en cours.
                  let validated = false;
                  void save((current) => {
                    const next = toggleSet(current, movementId, set.order);
                    validated = isSetDone(next, movementId, set.order);
                    return next;
                  }).then((saved) => {
                    if (saved && validated) onSetValidated(set.order + 1);
                  });
                },
              }}
              onRemove={() => save((current) => removeSet(current, movementId, set.order))}
            />
          ))}
        </ol>
        <Button
          variant="secondaire"
          fullWidth
          className="border-dashed"
          onClick={() => save((current) => addSet(current, movementId))}
        >
          + Ajouter une série
        </Button>
      </section>
    </Card>
  );
}
