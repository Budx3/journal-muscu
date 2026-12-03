import { useId, type InputHTMLAttributes } from 'react';

type NativeInputProps = Omit<
  InputHTMLAttributes<HTMLInputElement>,
  'value' | 'onChange' | 'id' | 'className'
>;

export interface TextFieldProps extends NativeInputProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  /** Aide sous le champ. */
  hint?: string;
  /** Erreur sous le champ ; le champ est alors annoncé invalide. */
  error?: string;
  /** Unité affichée après le champ (kg, s…). */
  suffix?: string;
  /** Libellé masqué à l'écran mais lu par les lecteurs d'écran (ligne serrée, US25). */
  hideLabel?: boolean;
  /** Champ étroit : texte centré, marges réduites (cellule d'une ligne de série, US25). */
  compact?: boolean;
}

/** Champ texte (US08), avec libellé, aide et erreur reliés au champ pour les lecteurs d'écran. */
export function TextField({
  label,
  value,
  onChange,
  hint,
  error,
  suffix,
  hideLabel = false,
  compact = false,
  ...props
}: TextFieldProps) {
  const id = useId();
  const hintId = `${id}-aide`;
  const errorId = `${id}-erreur`;
  const describedBy = [hint ? hintId : null, error ? errorId : null].filter(Boolean).join(' ');

  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={id} className={hideLabel ? 'sr-only' : 'text-sm font-medium text-ink'}>
        {label}
      </label>
      <div className="flex items-center gap-2">
        <input
          id={id}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy || undefined}
          className={[
            'min-h-11 w-full min-w-0 rounded-lg border bg-surface text-base text-ink',
            compact ? 'px-1 text-center' : 'px-3',
            'disabled:opacity-50',
            // Une erreur affichée ailleurs (ligne de série, US25) marque aussi le champ en rouge.
            error ? 'border-danger' : 'border-line aria-[invalid=true]:border-danger',
          ].join(' ')}
          {...props}
        />
        {suffix && <span className="text-ink-muted">{suffix}</span>}
      </div>
      {hint && (
        <p id={hintId} className="text-sm text-ink-muted">
          {hint}
        </p>
      )}
      {error && (
        <p id={errorId} className="text-sm text-danger">
          {error}
        </p>
      )}
    </div>
  );
}
