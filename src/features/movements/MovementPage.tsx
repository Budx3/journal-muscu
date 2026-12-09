import { useCallback, type ReactNode } from 'react';
import { navigate } from '../../app/router/navigation';
import { buildPath } from '../../app/router/routes';
import { getMovement, updateMovement } from '../../data/movements';
import type { Movement } from '../../data/schemas';
import { useLiveQuery } from '../../data/useLiveQuery';
import { listWorkoutsByMovement } from '../../data/workouts';
import { formatDay } from '../../lib/formatDate';
import { formatSingleSet, summarizeSets } from '../../lib/formatSet';
import { Button } from '../../ui/Button';
import { Card } from '../../ui/Card';
import { EmptyState } from '../../ui/EmptyState';
import { useToast } from '../../ui/toast';
import { bestSet, listRealizations, type Realization } from './history';
import { EQUIPMENT_LABELS, MOVEMENT_TYPE_LABELS, MUSCLE_LABELS } from './labels';
import { MovementImage } from './MovementImage';

const SHOWN_REALIZATIONS = 5;

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section aria-label={title} className="flex flex-col gap-2">
      <h3 className="px-1 text-sm font-semibold text-ink-muted">{title}</h3>
      {children}
    </section>
  );
}

function Notes({ title, text }: { title: string; text: string }) {
  if (!text.trim()) return null;
  return (
    <Section title={title}>
      <Card>
        <p className="break-words whitespace-pre-wrap">{text}</p>
      </Card>
    </Section>
  );
}

function History({ movement, realizations }: { movement: Movement; realizations: Realization[] }) {
  const best = bestSet(realizations, movement.type);
  return (
    <Section title="Historique">
      <Card className="flex flex-col gap-2">
        {best ? (
          <>
            <p className="font-semibold">
              Meilleure série : {formatSingleSet(best, movement.type)}
            </p>
            <ul aria-label="Dernières réalisations" className="flex flex-col gap-2">
              {realizations.slice(0, SHOWN_REALIZATIONS).map((realization) => (
                <li
                  key={realization.workoutId}
                  className="flex justify-between gap-3 border-t border-line pt-2 text-sm"
                >
                  <span className="shrink-0">{formatDay(realization.startedAt)}</span>
                  <span className="text-right text-ink-muted">
                    {summarizeSets(realization.sets, movement.type)}
                  </span>
                </li>
              ))}
            </ul>
          </>
        ) : (
          <p className="text-ink-muted">Pas encore réalisé</p>
        )}
      </Card>
    </Section>
  );
}

/** Désactiver ou réactiver (US13). Un mouvement n'est jamais supprimé (A1). */
function ArchiveButton({ movement }: { movement: Movement }) {
  const toast = useToast();

  async function toggle() {
    const archived = !movement.archived;
    try {
      await updateMovement(movement.id, { archived });
      toast(archived ? 'Mouvement désactivé' : 'Mouvement réactivé');
    } catch (error) {
      console.error('Changement d’état du mouvement impossible', error);
      toast('Enregistrement impossible. Réessaie.');
    }
  }

  return (
    <Button
      variant={movement.archived ? 'secondaire' : 'discret'}
      className={movement.archived ? '' : 'text-danger!'}
      fullWidth
      onClick={() => void toggle()}
    >
      {movement.archived ? 'Réactiver le mouvement' : 'Désactiver le mouvement'}
    </Button>
  );
}

/** Fiche d'un mouvement (US10). */
export function MovementPage({ id }: { id: string }) {
  const query = useCallback(async () => {
    const [movement, workouts] = await Promise.all([getMovement(id), listWorkoutsByMovement(id)]);
    return { movement, realizations: listRealizations(workouts, id) };
  }, [id]);
  const result = useLiveQuery(query);

  if (!result) return <main className="p-4" />;
  const { movement, realizations } = result.value;
  if (!movement) {
    return (
      <main className="p-4">
        <EmptyState title="Mouvement introuvable" />
      </main>
    );
  }

  const secondary = movement.secondaryMuscles.map((muscle) => MUSCLE_LABELS[muscle]).join(', ');

  return (
    <main className="flex flex-col gap-4 p-4">
      <MovementImage
        image={movement.image}
        className="h-40 w-full rounded-xl"
        placeholder="Image d’illustration"
        alt={`Photo : ${movement.name}`}
      />
      <h2 className="text-2xl font-semibold break-words">{movement.name}</h2>
      <p className="text-ink-muted">
        Principal : {MUSCLE_LABELS[movement.primaryMuscle]} · Secondaires : {secondary || 'aucun'} ·{' '}
        {MOVEMENT_TYPE_LABELS[movement.type]} · Matériel : {EQUIPMENT_LABELS[movement.equipment]}
      </p>
      {movement.archived && (
        <p className="text-sm font-semibold text-warning">
          Désactivé : masqué du sélecteur d’exercice, conservé dans l’historique et les routines.
        </p>
      )}
      <Notes title="Notes réglage" text={movement.setupNotes} />
      <Notes title="Notes" text={movement.notes} />
      <History movement={movement} realizations={realizations} />
      <Button
        variant="secondaire"
        fullWidth
        onClick={() => navigate(buildPath('/mouvements/:id/editer', { id }))}
      >
        Modifier le mouvement
      </Button>
      <ArchiveButton movement={movement} />
    </main>
  );
}
