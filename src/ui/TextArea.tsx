import { useId, type TextareaHTMLAttributes } from 'react';

type NativeTextAreaProps = Omit<
  TextareaHTMLAttributes<HTMLTextAreaElement>,
  'value' | 'onChange' | 'id' | 'className'
>;

interface TextAreaProps extends NativeTextAreaProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
}

/** Texte sur plusieurs lignes, avec son libellé (même apparence que `TextField`). */
export function TextArea({ label, value, onChange, rows = 3, ...props }: TextAreaProps) {
  const id = useId();
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={id} className="text-sm font-medium text-ink">
        {label}
      </label>
      <textarea
        id={id}
        value={value}
        rows={rows}
        onChange={(event) => onChange(event.target.value)}
        className="w-full rounded-lg border border-line bg-surface px-3 py-2 text-base text-ink"
        {...props}
      />
    </div>
  );
}
