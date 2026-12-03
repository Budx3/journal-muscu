import { useState } from 'react';
import { formatRest } from '../lib/formatRest';
import { Button } from './Button';

interface RestSettingProps {
  /** Repos de l'exercice, en secondes. */
  restSec: number;
  /** Monte ou descend d'un palier. */
  onStep: (direction: 'up' | 'down') => void;
}

const STEP_BUTTON =
  'inline-flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-line bg-surface text-xl font-bold text-ink';

/**
 * Repos d'un exercice : pastille « Repos 2:00 ✎ », qui ouvre un réglage −/+ par paliers.
 * - Entraînement (US29) : chaque appui est enregistré ; le prochain repos de l'exercice en tient
 *   compte, le repos en cours garde sa durée.
 * - Éditeur de routine (US18) : chaque appui change le brouillon, écrit à l'enregistrement.
 */
export function RestSetting({ restSec, onStep }: RestSettingProps) {
  const [editing, setEditing] = useState(false);
  const label = formatRest(restSec);

  if (!editing) {
    return (
      <button
        type="button"
        aria-label={`Modifier le temps de repos (${label})`}
        className="inline-flex min-h-11 shrink-0 cursor-pointer items-center rounded-full border border-line bg-surface px-3 text-sm font-medium text-ink tabular-nums"
        onClick={() => setEditing(true)}
      >
        Repos {label} ✎
      </button>
    );
  }

  return (
    <div
      role="group"
      aria-label="Temps de repos"
      className="flex w-full items-center gap-2 rounded-lg bg-surface-muted p-2"
    >
      <span className="flex-1 text-sm font-semibold">Repos</span>
      <button
        type="button"
        aria-label="Diminuer le repos"
        className={STEP_BUTTON}
        onClick={() => onStep('down')}
      >
        −
      </button>
      <output aria-live="polite" className="min-w-13 text-center text-lg font-bold tabular-nums">
        {label}
      </output>
      <button
        type="button"
        aria-label="Augmenter le repos"
        className={STEP_BUTTON}
        onClick={() => onStep('up')}
      >
        +
      </button>
      <Button onClick={() => setEditing(false)}>OK</Button>
    </div>
  );
}
