import { useLiveQuery } from '../../data/useLiveQuery';
import { getInProgressWorkout } from '../../data/workouts';
import { Chrono } from './Chrono';

/** Chrono de l'entraînement en cours, pour l'en-tête de son écran (US30). */
export function InProgressChrono() {
  const current = useLiveQuery(getInProgressWorkout);
  if (!current?.value) return null;
  return <Chrono startedAt={current.value.startedAt} className="px-1 font-semibold" />;
}
