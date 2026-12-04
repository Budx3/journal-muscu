import { useEffect, useId, useRef, useState } from 'react';
import {
  formatDecimal,
  parseLoad,
  parseReps,
  parseRpe,
  type FieldResult,
  type SetField,
} from '../lib/setFields';
import { ConfirmDialog } from './ConfirmDialog';
import { IconButton } from './IconButton';
import { CheckIcon, CloseIcon } from './icons';
import { NumberField } from './NumberField';

/** Colonnes d'une ligne de série d'entraînement : #, Dernière fois, Kg, Reps, RPE, ✓, ×. */
export const SET_GRID =
  'grid grid-cols-[1.5rem_4.5rem_minmax(0,1fr)_minmax(0,1fr)_minmax(0,1fr)_2.75rem_2.75rem] items-center gap-1';

/** Colonnes d'une série prévue de routine (US18) : #, Kg, Reps, RPE, ×. */
export const PLANNED_SET_GRID =
  'grid grid-cols-[1.5rem_minmax(0,1fr)_minmax(0,1fr)_minmax(0,1fr)_2.75rem] items-center gap-1';

const PARSERS: Record<SetField, (text: string) => FieldResult> = {
  load: parseLoad,
  reps: parseReps,
  rpe: parseRpe,
};

const REQUIRED_WHEN_DONE: Record<'load' | 'reps', string> = {
  load: 'Série validée : la charge est obligatoire',
  reps: 'Série validée : les reps sont obligatoires',
};

/** Valeurs enregistrées d'une ligne ; `null` = champ vide. */
export type SetRowValues = Record<SetField, number | null>;

/** Partie propre à l'entraînement (US25) : colonne « Dernière fois » et validation. */
interface WorkoutPart {
  /** Texte de la colonne « Dernière fois » (US26). */
  lastTime: string;
  done: boolean;
  onToggle: () => void;
}

interface SetRowProps {
  /** Numéro affiché, à partir de 1. */
  number: number;
  values: SetRowValues;
  /** Valeurs grisées de Kg et Reps. */
  placeholder: { load: number; reps: number };
  onChange: (field: SetField, value: number | null) => void;
  onRemove: () => void;
  /** Ligne d'entraînement ; absent : série prévue d'une routine (US18), sans validation. */
  workout?: WorkoutPart;
  /**
   * Série réalisée d'un entraînement passé (US35) : grille sans validation, comme une série prévue,
   * mais avec les libellés de l'entraînement. Ignoré quand `workout` est fourni.
   */
  performed?: boolean;
  /** Une saisie refusée est affichée (`true`) ou ne l'est plus (`false`, aussi au démontage). */
  onInvalidChange?: (invalid: boolean) => void;
}

const LABELS: Record<'entrainement' | 'routine', Record<SetField, string>> = {
  entrainement: { load: 'Charge en kg', reps: 'Répétitions', rpe: 'RPE' },
  routine: { load: 'Charge prévue en kg', reps: 'Répétitions prévues', rpe: 'RPE prévu' },
};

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
 * Ligne de série (US25), réutilisée pour les séries prévues de l'éditeur de routine (US18). Chaque
 * saisie valide est transmise tout de suite (`onChange`) : rien n'est perdu si l'app est fermée.
 * Une saisie refusée reste affichée, marquée `aria-invalid`, sans être transmise.
 */
export function SetRow({
  number,
  values,
  placeholder,
  onChange,
  onRemove,
  workout,
  performed = false,
  onInvalidChange,
}: SetRowProps) {
  const done = workout?.done ?? false;
  const labels = LABELS[workout || performed ? 'entrainement' : 'routine'];
  const messageId = useId();
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [errors, setErrors] = useState<Partial<Record<SetField, string>>>({});
  const texts = {
    load: useFieldText(values.load, 'load'),
    reps: useFieldText(values.reps, 'reps'),
    rpe: useFieldText(values.rpe, 'rpe'),
  };
  const message = errors.load ?? errors.reps ?? errors.rpe;
  const invalid = message !== undefined;

  // Le parent (US35) bloque Enregistrer tant qu'une saisie est refusée : il ne verrait sinon que la
  // dernière valeur acceptée, pas celle affichée.
  const invalidListener = useRef(onInvalidChange);
  useEffect(() => {
    invalidListener.current = onInvalidChange;
  });
  useEffect(() => {
    if (!invalid) return;
    const listener = invalidListener.current;
    listener?.(true);
    return () => listener?.(false);
  }, [invalid]);

  function change(field: SetField, text: string) {
    texts[field].setText(text);
    const parsed = PARSERS[field](text);
    let error: string | undefined;
    if (!parsed.ok) error = parsed.error;
    else if (done && parsed.value === null && field !== 'rpe') {
      error = REQUIRED_WHEN_DONE[field];
    }
    setErrors((current) => ({ ...current, [field]: error }));
    if (error === undefined && parsed.ok && parsed.value !== values[field]) {
      texts[field].sent(parsed.value);
      onChange(field, parsed.value);
    }
  }

  function field(name: SetField, placeholderText: string) {
    const invalid = errors[name] !== undefined;
    return (
      <NumberField
        label={`${labels[name]}, série ${number}`}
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

  const removeButton = (
    <IconButton
      label={`Supprimer la série ${number}`}
      onClick={() => (done ? setConfirmOpen(true) : onRemove())}
    >
      <CloseIcon className="size-5" />
    </IconButton>
  );

  return (
    <li className="flex flex-col gap-1">
      {workout ? (
        <div className={SET_GRID}>
          <span className="text-center font-semibold">{number}</span>
          <span className="text-center text-xs leading-tight text-ink-muted">
            {workout.lastTime}
          </span>
          {field('load', formatDecimal(placeholder.load))}
          {field('reps', formatDecimal(placeholder.reps))}
          {field('rpe', '—')}
          <IconButton
            label={
              done ? `Annuler la validation de la série ${number}` : `Valider la série ${number}`
            }
            variant={done ? 'accent' : 'contour'}
            onClick={() => {
              // Une saisie refusée bloque la validation : on n'enregistre pas une valeur invisible.
              if (message === undefined) workout.onToggle();
            }}
          >
            <CheckIcon className="size-5" />
          </IconButton>
          {removeButton}
        </div>
      ) : (
        <div className={PLANNED_SET_GRID}>
          <span className="text-center font-semibold">{number}</span>
          {field('load', formatDecimal(placeholder.load))}
          {field('reps', formatDecimal(placeholder.reps))}
          {field('rpe', '—')}
          {removeButton}
        </div>
      )}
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
