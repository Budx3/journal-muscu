import { useLiveQuery } from '../data/useLiveQuery';
import { getInProgressWorkout } from '../data/workouts';
import { BackupReminder } from '../features/exchange/BackupReminder';
import { LastWorkout } from '../features/history/LastWorkout';
import { HomeRoutines } from '../features/routines/HomeRoutines';
import { InProgressCard } from '../features/workout/InProgressCard';
import { startFreeWorkout } from '../features/workout/startFreeWorkout';
import { startRoutineWorkout } from '../features/workout/startRoutineWorkout';
import { useWorkoutLauncher } from '../features/workout/useWorkoutLauncher';
import { Button } from '../ui/Button';

/**
 * Accueil : entraînement en cours (US24), démarrage libre (US22), routines (US15, US23) et dernier
 * entraînement (US33), rappel de sauvegarde (US39). Un démarrage pendant un entraînement en cours
 * ouvre la fenêtre de blocage (US24).
 */
export function HomePage() {
  const inProgress = useLiveQuery(getInProgressWorkout);
  const { launch, dialog } = useWorkoutLauncher();

  return (
    <main className="flex flex-col gap-4 p-4">
      <BackupReminder />
      {inProgress?.value && <InProgressCard workout={inProgress.value} />}
      <Button fullWidth onClick={() => launch(startFreeWorkout)}>
        Démarrer un entraînement libre
      </Button>
      <HomeRoutines onLaunch={(routine) => launch(() => startRoutineWorkout(routine.id))} />
      <LastWorkout />
      {dialog}
    </main>
  );
}
