import type { Muscle } from '../../data/schemas';
import { MUSCLE_LABELS } from '../movements/labels';
import { Card } from '../../ui/Card';
import type { MuscleSetCount } from './finish';

/** Classes Tailwind écrites en entier (JIT), teinte --jm-muscle-* de src/ui/theme.css (US45). */
const MUSCLE_BAR_CLASSES: Record<Muscle, { direct: string; indirect: string }> = {
  pectoraux: { direct: 'bg-muscle-pectoraux', indirect: 'bg-muscle-pectoraux/35' },
  dos: { direct: 'bg-muscle-dos', indirect: 'bg-muscle-dos/35' },
  epaules: { direct: 'bg-muscle-epaules', indirect: 'bg-muscle-epaules/35' },
  biceps: { direct: 'bg-muscle-biceps', indirect: 'bg-muscle-biceps/35' },
  triceps: { direct: 'bg-muscle-triceps', indirect: 'bg-muscle-triceps/35' },
  quadriceps: { direct: 'bg-muscle-quadriceps', indirect: 'bg-muscle-quadriceps/35' },
  ischios: { direct: 'bg-muscle-ischios', indirect: 'bg-muscle-ischios/35' },
  fessiers: { direct: 'bg-muscle-fessiers', indirect: 'bg-muscle-fessiers/35' },
  mollets: { direct: 'bg-muscle-mollets', indirect: 'bg-muscle-mollets/35' },
  abdos: { direct: 'bg-muscle-abdos', indirect: 'bg-muscle-abdos/35' },
};

/** « Triceps : 4 séries directes, 9 indirectes » (lecteur d'écran, US48). */
function rowSentence({ muscle, direct, indirect }: MuscleSetCount): string {
  const label = MUSCLE_LABELS[muscle];
  const directText = `${direct} ${direct === 1 ? 'série directe' : 'séries directes'}`;
  if (direct > 0 && indirect > 0) return `${label} : ${directText}, ${indirect} indirectes`;
  if (indirect > 0)
    return `${label} : ${indirect} ${indirect === 1 ? 'série indirecte' : 'séries indirectes'}`;
  return `${label} : ${directText}`;
}

/**
 * Carte « Séries par muscle » de l'écran « Bravo » (US48) : une barre par muscle (directes pleines,
 * indirectes à 35 % d'opacité), proportionnelle au plus grand total. `null` sans série validée : la
 * page l'affiche sans condition.
 */
export function SetsPerMuscleChart({ data }: { data: readonly MuscleSetCount[] }) {
  if (data.length === 0) return null;
  const maxTotal = Math.max(...data.map((row) => row.direct + row.indirect));

  return (
    <Card className="flex flex-col gap-3">
      <div className="flex items-baseline justify-between gap-2">
        <h3 className="font-semibold">Séries par muscle</h3>
        <span className="text-xs text-ink-muted">séries validées</span>
      </div>
      <div aria-hidden="true" className="flex flex-col gap-2.5">
        {data.map((row) => (
          <div
            key={row.muscle}
            className="grid grid-cols-[5.25rem_minmax(0,1fr)_3.25rem] items-center gap-2"
          >
            <span className="text-sm font-semibold">{MUSCLE_LABELS[row.muscle]}</span>
            <div className="flex h-4.5 overflow-hidden rounded">
              <span
                className={MUSCLE_BAR_CLASSES[row.muscle].direct}
                style={{ width: `${(row.direct / maxTotal) * 100}%` }}
              />
              <span
                className={MUSCLE_BAR_CLASSES[row.muscle].indirect}
                style={{ width: `${(row.indirect / maxTotal) * 100}%` }}
              />
            </div>
            <span className="text-right text-sm tabular-nums">
              {row.direct}
              {row.indirect > 0 && <span className="text-ink-muted"> +{row.indirect}</span>}
            </span>
          </div>
        ))}
      </div>
      <ul className="sr-only">
        {data.map((row) => (
          <li key={row.muscle}>{rowSentence(row)}</li>
        ))}
      </ul>
      <p className="text-xs text-ink-muted">Directes (muscle principal) · + indirectes</p>
    </Card>
  );
}
