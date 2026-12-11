import { useCallback, useState } from 'react';
import type { MovementType } from '../data/schemas';
import { useLiveQuery } from '../data/useLiveQuery';
import { listWorkoutsByMovement } from '../data/workouts';
import { exerciseHistory, type ExerciseSession } from '../features/history/exerciseHistory';
import { formatDay } from '../lib/formatDate';
import { formatPerformedSet, type PerformedSet } from '../lib/formatSet';
import { BottomSheet } from './BottomSheet';
import { Button } from './Button';
import { EmptyState } from './EmptyState';

interface ExerciseHistorySheetProps {
  open: boolean;
  onClose: () => void;
  movementId: string;
  movementName: string;
  movementType: MovementType;
}

const PAGE_SIZE = 10;

/** « Meilleure série » pour poids du corps et délesté (B3) ; « Meilleure charge » sinon. */
const BEST_TILE_LABEL: Record<MovementType, string> = {
  poids_libre: 'Meilleure charge',
  leste: 'Meilleure charge',
  poids_du_corps: 'Meilleure série',
  deleste: 'Meilleure série',
};

/**
 * Historique d'un exercice depuis son menu ⋯ (US47) : tuiles « Dernière fois » et meilleure série,
 * puis les séances du plus récent au plus ancien, 10 par 10. Une modale du bas indépendante de
 * l'écran dessous : l'ouvrir ou la fermer ne change rien à la saisie en cours.
 */
export function ExerciseHistorySheet({
  open,
  onClose,
  movementId,
  movementName,
  movementType,
}: ExerciseHistorySheetProps) {
  const [shown, setShown] = useState(PAGE_SIZE);
  const workouts = useLiveQuery(
    useCallback(() => listWorkoutsByMovement(movementId), [movementId]),
  );
  const history = workouts && exerciseHistory(workouts.value, movementId, movementType);

  function close() {
    setShown(PAGE_SIZE);
    onClose();
  }

  return (
    <BottomSheet open={open} tall eyebrow="Historique" title={movementName} onClose={close}>
      {!history ? null : history.sessions.length === 0 ? (
        <EmptyState title="Pas encore d’historique pour cet exercice" />
      ) : (
        <div className="flex flex-col gap-4 py-2">
          <div className="flex gap-2">
            <Tile
              label="Dernière fois"
              set={history.lastTime}
              day={history.sessions[0]?.startedAt}
              type={movementType}
            />
            <Tile
              label={BEST_TILE_LABEL[movementType]}
              set={history.best?.set}
              day={history.sessions.find((s) => s.workoutId === history.best?.workoutId)?.startedAt}
              type={movementType}
            />
          </div>
          <ul
            aria-label={`Séances de ${movementName}`}
            className="flex flex-col divide-y divide-line"
          >
            {history.sessions.slice(0, shown).map((session) => (
              <SessionRow
                key={session.workoutId}
                session={session}
                type={movementType}
                best={history.best?.workoutId === session.workoutId ? history.best.set : undefined}
              />
            ))}
          </ul>
          {shown < history.sessions.length && (
            <Button variant="secondaire" fullWidth onClick={() => setShown((n) => n + PAGE_SIZE)}>
              Voir plus
            </Button>
          )}
        </div>
      )}
    </BottomSheet>
  );
}

function SessionRow({
  session,
  type,
  best,
}: {
  session: ExerciseSession;
  type: MovementType;
  best: PerformedSet | undefined;
}) {
  const bestIndex = best
    ? session.sets.findIndex((set) => set.load === best.load && set.reps === best.reps)
    : -1;
  return (
    <li className="flex flex-col gap-1.5 py-2.5">
      <div className="flex items-baseline justify-between gap-2">
        <p className="font-semibold">{formatDay(session.startedAt)}</p>
        <p className="text-sm text-ink-muted">{session.workoutName}</p>
      </div>
      <div className="flex flex-wrap gap-1.5">
        {session.sets.map((set, index) => (
          <span
            key={index}
            className={`rounded-md px-2 py-1 text-sm tabular-nums ${
              index === bestIndex ? 'bg-accent font-semibold text-on-accent' : 'bg-surface-muted'
            }`}
          >
            {formatPerformedSet(set, type)}
          </span>
        ))}
      </div>
    </li>
  );
}

function Tile({
  label,
  set,
  day,
  type,
}: {
  label: string;
  set: PerformedSet | undefined;
  day: string | undefined;
  type: MovementType;
}) {
  return (
    <div className="flex-1 rounded-xl bg-surface-muted p-3">
      <p className="text-xs text-ink-muted">{label}</p>
      {set && day ? (
        <>
          <p className="mt-0.5 text-lg font-bold tabular-nums">{formatPerformedSet(set, type)}</p>
          <p className="mt-0.5 text-xs text-ink-muted">{formatDay(day)}</p>
        </>
      ) : (
        <p className="mt-0.5 text-ink-muted">—</p>
      )}
    </div>
  );
}
