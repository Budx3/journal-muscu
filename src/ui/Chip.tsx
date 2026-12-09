interface ChipProps {
  label: string;
  selected: boolean;
  onToggle: (selected: boolean) => void;
  disabled?: boolean;
  /**
   * Compacte (sélecteur d'exercice, US45) : 32 px de haut à l'œil, mais la zone d'appui garde
   * 44 px (pseudo-élément qui déborde de 6 px en haut et en bas).
   */
  compact?: boolean;
}

/** Filtre on/off (US08), annoncé comme bouton bascule (`aria-pressed`). */
export function Chip({ label, selected, onToggle, disabled = false, compact = false }: ChipProps) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      disabled={disabled}
      onClick={() => onToggle(!selected)}
      className={[
        'inline-flex shrink-0 cursor-pointer items-center rounded-full border font-medium whitespace-nowrap',
        compact
          ? 'relative min-h-8 px-3 text-[13px] before:absolute before:inset-x-0 before:-inset-y-1.5'
          : 'min-h-11 px-4 text-sm',
        'disabled:cursor-not-allowed disabled:opacity-50',
        selected ? 'border-primary bg-primary text-on-primary' : 'border-line bg-surface text-ink',
      ].join(' ')}
    >
      {label}
    </button>
  );
}
