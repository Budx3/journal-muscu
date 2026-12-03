interface ChipProps {
  label: string;
  selected: boolean;
  onToggle: (selected: boolean) => void;
  disabled?: boolean;
}

/** Filtre on/off (US08), annoncé comme bouton bascule (`aria-pressed`). */
export function Chip({ label, selected, onToggle, disabled = false }: ChipProps) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      disabled={disabled}
      onClick={() => onToggle(!selected)}
      className={[
        'inline-flex min-h-11 cursor-pointer items-center rounded-full border px-4 text-sm font-medium',
        'disabled:cursor-not-allowed disabled:opacity-50',
        selected ? 'border-primary bg-primary text-on-primary' : 'border-line bg-surface text-ink',
      ].join(' ')}
    >
      {label}
    </button>
  );
}
