import { useId, type TextareaHTMLAttributes } from 'react';

type NativeTextAreaProps = Omit<
  TextareaHTMLAttributes<HTMLTextAreaElement>,
  'value' | 'onChange' | 'id' | 'className'
>;

interface TextAreaProps extends NativeTextAreaProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  /** Libellé masqué à l'écran mais lu par les lecteurs d'écran (US27). */
  hideLabel?: boolean;
  /**
   * Champ discret (note d'exercice, US27) : liseré léger, une ligne au repos, qui s'agrandit avec
   * le texte saisi.
   */
  discreet?: boolean;
}

/** Texte sur plusieurs lignes, avec son libellé (même apparence que `TextField`). */
export function TextArea({
  label,
  value,
  onChange,
  rows,
  hideLabel = false,
  discreet = false,
  ...props
}: TextAreaProps) {
  const id = useId();
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={id} className={hideLabel ? 'sr-only' : 'text-sm font-medium text-ink'}>
        {label}
      </label>
      <textarea
        id={id}
        value={value}
        rows={rows ?? (discreet ? 1 : 3)}
        onChange={(event) => onChange(event.target.value)}
        className={[
          'w-full rounded-lg border bg-surface px-3 py-2 text-base text-ink',
          discreet
            ? 'field-sizing-content min-h-11 resize-none border-line/50 placeholder:text-ink-muted'
            : 'border-line',
        ].join(' ')}
        {...props}
      />
    </div>
  );
}
