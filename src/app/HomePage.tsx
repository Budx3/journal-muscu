import { useState } from 'react';
import { WorkoutInProgressError } from '../data/errors';
import { useLiveQuery } from '../data/useLiveQuery';
import { getInProgressWorkout } from '../data/workouts';
import { HomeRoutines } from '../features/routines/HomeRoutines';
import { InProgressCard } from '../features/workout/InProgressCard';
import { startFreeWorkout } from '../features/workout/startFreeWorkout';
import { Button } from '../ui/Button';
import { useToast } from '../ui/toast';
import { navigate } from './router/navigation';

/** Accueil : entraînement en cours, démarrage libre (US22) et routines (US15). */
export function HomePage() {
  const showToast = useToast();
  const inProgress = useLiveQuery(getInProgressWorkout);
  const [starting, setStarting] = useState(false);

  async function startFree() {
    setStarting(true);
    try {
      await startFreeWorkout();
      navigate('/entrainement');
    } catch (error) {
      if (error instanceof WorkoutInProgressError) {
        showToast('Un entraînement est déjà en cours');
      } else {
        console.error('Démarrage de l’entraînement impossible', error);
        showToast('Démarrage impossible');
      }
    } finally {
      setStarting(false);
    }
  }

  return (
    <main className="flex flex-col gap-4 p-4">
      {inProgress?.value && <InProgressCard workout={inProgress.value} />}
      <Button fullWidth disabled={starting} onClick={() => void startFree()}>
        Démarrer un entraînement libre
      </Button>
      <HomeRoutines />
    </main>
  );
}
