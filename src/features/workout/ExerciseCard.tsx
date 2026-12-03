import { useId } from 'react';
import type { Workout, WorkoutExercise } from '../../data/schemas';
import { Button } from '../../ui/Button';
import { Card } from '../../ui/Card';
import { ExerciseNote } from './ExerciseNote';
import { SetRow, SET_GRID } from './SetRow';
import { addSet, removeSet, setNote, setSetField, toggleSet } from './sets';

interface ExerciseCardProps {
  exercise: WorkoutExercise;
  name: string;
  /** Écrit une modification de l'entraînement en base ; `false` si l'écriture a échoué. */
  save: (change: (current: Workout) => Workout) => Promise<boolean>;
}

/** Carte d'un exercice de l'entraînement en cours (US25) : nom, note (US27), séries, ajout. */
export function ExerciseCard({ exercise, name, save }: ExerciseCardProps) {
  const headingId = useId();
  const { movementId } = exercise;
  const sets = [...exercise.sets].sort((a, b) => a.order - b.order);

  return (
    <Card>
      <section aria-labelledby={headingId} className="flex flex-col gap-2">
        <h2 id={headingId} className="font-semibold">
          {name}
        </h2>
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
              set={set}
              lastTime="—"
              onChange={(field, value) =>
                save((current) => setSetField(current, movementId, set.order, field, value))
              }
              onToggle={() => save((current) => toggleSet(current, movementId, set.order))}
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
