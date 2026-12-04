import { useEffect, useState } from 'react';
import type { Workout } from '../../data/schemas';
import { getWorkout } from '../../data/workouts';
import { EmptyState } from '../../ui/EmptyState';
import { RoutineEditor } from './RoutineEditor';
import { draftFromWorkout } from './routineDraft';

/**
 * Enregistrer un entraînement comme routine (US21) : l'éditeur de routine (US16), pré-rempli
 * depuis l'entraînement. Même page depuis l'entraînement en cours et depuis le résumé (US31).
 * L'entraînement est lu une seule fois ; rien n'est écrit avant « Enregistrer cette routine »
 * (US19), qui ramène ensuite à l'écran d'origine.
 */
export function RoutineFromWorkoutPage({ workoutId }: { workoutId: string }) {
  const [loaded, setLoaded] = useState<{ id: string; workout: Workout | undefined }>();

  useEffect(() => {
    let current = true;
    getWorkout(workoutId).then(
      (workout) => {
        if (current) setLoaded({ id: workoutId, workout });
      },
      (error: unknown) => console.error('Lecture de l’entraînement impossible', error),
    );
    return () => {
      current = false;
    };
  }, [workoutId]);

  if (loaded?.id !== workoutId) return <main className="p-4" />;
  if (!loaded.workout) {
    return (
      <main className="p-4">
        <EmptyState title="Entraînement introuvable" />
      </main>
    );
  }
  return <RoutineEditor key={workoutId} initialDraft={draftFromWorkout(loaded.workout)} />;
}
