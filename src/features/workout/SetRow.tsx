import { useId, useState } from 'react';
import type { WorkoutSet } from '../../data/schemas';
import {
  formatDecimal,
  parseLoad,
  parseReps,
  parseRpe,
  type FieldResult,
} from '../../lib/setFields';
import { ConfirmDialog } from '../../ui/ConfirmDialog';
import { IconButton } from '../../ui/IconButton';
import { CheckIcon, CloseIcon } from '../../ui/icons';
import { NumberField } from '../../ui/NumberField';
import { placeholderOf, type SetField } from './sets';

/** Colonnes d'une ligne de série : #, Dernière fois, Kg, Reps, RPE, ✓, ×. */
export const SET_GRID =
  'grid grid-cols-[1.5rem_4.5rem_minmax(0,1fr)_minmax(0,1fr)_minmax(0,1fr)_2.75rem_2.75rem] items-center gap-1';

const PARSERS: Record<SetField, (text: string) => FieldResult> = {
  load: parseLoad,
  reps: parseReps,
  rpe: parseRpe,
};

const REQUIRED_WHEN_DONE: Record<'load' | 'reps', string> = {
  load: 'Série validée : la charge est obligatoire',
  reps: 'Série validée : les reps sont obligatoires',
};

interface SetRowProps {
  set: WorkoutSet;
  /** Texte de la colonne « Dernière fois » (US26). */
  lastTime: string;
  onChange: (field: SetField, value: number | null) => void;
  onToggle: () => void;
  onRemove: () => void;
}

/** Valeur enregistrée d'un champ (`null` si vide). */
function storedValue(set: WorkoutSet, field: SetField): number | null {
  return field === 'rpe' ? (set.rpe ?? null) : set[field];
}

/**
 * Texte d'un champ : celui tapé, gardé tel quel (« 62, » en cours de frappe), qui ne suit la base
 * que si la valeur enregistrée change ailleurs (validation, suppression d'une ligne au-dessus…).
 *
 * Chaque frappe valide est écrite : « 6 », « 62 », « 62,5 ». Les échos de ces écritures reviennent
 * de la base après coup ; tant que la dernière valeur envoyée n'est pas revenue, les valeurs lues
 * sont des échos intermédiaires et ne doivent pas écraser la frappe.
 */
function useFieldText(stored: number | null, field: SetField) {
  const [text, setText] = useState(() => formatDecimal(stored));
  const [lastStored, setLastStored] = useState(stored);
  const [pending, setPending] = useState<{ value: number | null }>();
  if (stored !== lastStored) {
    setLastStored(stored);
    if (pending) {
      if (stored === pending.value) setPending(undefined);
    } else {
      const parsed = PARSERS[field](text);
      if (!parsed.ok || parsed.value !== stored) setText(formatDecimal(stored));
    }
  }
  return {
    text,
    setText,
    /** Une valeur vient d'être envoyée à la base. */
    sent: (value: number | null) => setPending({ value }),
    /** Sortie du champ : on suit de nouveau la base (une écriture échouée ne bloque rien). */
    release: () => setPending(undefined),
  };
}

/**
 * Ligne de série (US25), réutilisée par l'éditeur de routine (US18). Chaque saisie valide est
 * transmise tout de suite (`onChange`) : rien n'est perdu si l'app est fermée.
 */
export function SetRow({ set, lastTime, onChange, onToggle, onRemove }: SetRowProps) {
  const number = set.order + 1;
  const messageId = useId();
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [errors, setErrors] = useState<Partial<Record<SetField, string>>>({});
  const texts = {
    load: useFieldText(set.load, 'load'),
    reps: useFieldText(set.reps, 'reps'),
    rpe: useFieldText(set.rpe ?? null, 'rpe'),
  };
  const placeholder = placeholderOf(set);
  const message = errors.load ?? errors.reps ?? errors.rpe;

  function change(field: SetField, text: string) {
    texts[field].setText(text);
    const parsed = PARSERS[field](text);
    let error: string | undefined;
    if (!parsed.ok) error = parsed.error;
    else if (set.done && parsed.value === null && field !== 'rpe') {
      error = REQUIRED_WHEN_DONE[field];
    }
    setErrors((current) => ({ ...current, [field]: error }));
    if (error === undefined && parsed.ok && parsed.value !== storedValue(set, field)) {
      texts[field].sent(parsed.value);
      onChange(field, parsed.value);
    }
  }

  function field(name: SetField, label: string, placeholderText: string) {
    const invalid = errors[name] !== undefined;
    return (
      <NumberField
        label={`${label}, série ${number}`}
        hideLabel
        compact
        mode={name === 'reps' ? 'numeric' : 'decimal'}
        enterKeyHint="next"
        placeholder={placeholderText}
        value={texts[name].text}
        onBlur={() => texts[name].release()}
        onChange={(text) => change(name, text)}
        aria-invalid={invalid ? true : undefined}
        aria-describedby={invalid ? messageId : undefined}
      />
    );
  }

  return (
    <li className="flex flex-col gap-1">
      <div className={SET_GRID}>
        <span className="text-center font-semibold">{number}</span>
        <span className="text-center text-xs leading-tight text-ink-muted">{lastTime}</span>
        {field('load', 'Charge en kg', formatDecimal(placeholder.load))}
        {field('reps', 'Répétitions', formatDecimal(placeholder.reps))}
        {field('rpe', 'RPE', '—')}
        <IconButton
          label={
            set.done ? `Annuler la validation de la série ${number}` : `Valider la série ${number}`
          }
          variant={set.done ? 'accent' : 'contour'}
          onClick={() => {
            // Une saisie refusée bloque la validation : on n'enregistre pas une valeur invisible.
            if (message === undefined) onToggle();
          }}
        >
          <CheckIcon className="size-5" />
        </IconButton>
        <IconButton
          label={`Supprimer la série ${number}`}
          onClick={() => (set.done ? setConfirmOpen(true) : onRemove())}
        >
          <CloseIcon className="size-5" />
        </IconButton>
      </div>
      {message && (
        <p id={messageId} role="alert" className="text-sm text-danger">
          {message}
        </p>
      )}
      <ConfirmDialog
        open={confirmOpen}
        title={`Supprimer la série ${number} ?`}
        message="Cette série est validée : ses valeurs seront perdues."
        confirmLabel="Supprimer"
        danger
        onConfirm={() => {
          setConfirmOpen(false);
          onRemove();
        }}
        onCancel={() => setConfirmOpen(false)}
      />
    </li>
  );
}
