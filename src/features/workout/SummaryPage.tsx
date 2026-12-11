import { useCallback } from 'react';
import { navigate, replace } from '../../app/router/navigation';
import { listMovements } from '../../data/movements';
import { useLiveQuery } from '../../data/useLiveQuery';
import { getWorkout } from '../../data/workouts';
import { formatVolume } from '../../lib/volume';
import { Button } from '../../ui/Button';
import { Card } from '../../ui/Card';
import { EmptyState } from '../../ui/EmptyState';
import { setsPerMuscle, summarizeWorkout } from './finish';
import { routineFromWorkoutPath } from './paths';
import { SetsPerMuscleChart } from './SetsPerMuscleChart';

/** Mouvements désactivés compris : un exercice fait garde son type. */
const allMovements = () => listMovements({ includeArchived: true });

/**
 * Écran « Bravo » (US31) : résumé d'un entraînement terminé. Le quitter remplace la page, pour que
 * le retour Android ne ramène pas à l'entraînement terminé.
 */
export function SummaryPage({ id }: { id: string }) {
  const workout = useLiveQuery(useCallback(() => getWorkout(id), [id]));
  const movements = useLiveQuery(allMovements);

  if (!workout || !movements) return <main className="p-4" />;
  if (workout.value?.status !== 'termine') {
    return (
      <main className="p-4">
        <EmptyState title="Entraînement introuvable" />
      </main>
    );
  }

  const byId = new Map(movements.value.map((movement) => [movement.id, movement]));
  const summary = summarizeWorkout(workout.value, (movementId) => byId.get(movementId)?.type);
  const perMuscle = setsPerMuscle(workout.value, (movementId) => byId.get(movementId));

  return (
    <main className="flex flex-col gap-4 p-4">
      <h2 className="text-xl font-semibold">Entraînement enregistré</h2>
      <dl className="grid grid-cols-3 gap-2">
        <Stat label="Durée" value={`${summary.durationMin} min`} />
        <Stat label="Séries" value={String(summary.sets)} />
        <Stat label="Volume kg" value={formatVolume(summary.volumeKg)} />
      </dl>
      <SetsPerMuscleChart data={perMuscle} />
      {summary.volumeKg === null && (
        <p className="text-ink-muted">
          Volume non calculé : renseigne ton poids de corps dans les{' '}
          <a href="#/reglages" className="text-accent underline underline-offset-2">
            Réglages
          </a>
          .
        </p>
      )}
      <Button fullWidth onClick={() => replace('/')}>
        Retour à l’accueil
      </Button>
      <Button variant="secondaire" fullWidth onClick={() => replace('/historique')}>
        Voir l’historique
      </Button>
      {/* Après l'enregistrement de la routine (US21), l'éditeur revient ici. */}
      <Button variant="discret" fullWidth onClick={() => navigate(routineFromWorkoutPath(id))}>
        Enregistrer comme routine
      </Button>
    </main>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <Card className="flex flex-col-reverse items-center gap-1 px-2! text-center">
      <dt className="text-sm text-ink-muted">{label}</dt>
      <dd className="text-2xl font-bold tabular-nums">{value}</dd>
    </Card>
  );
}
