import { formatRest } from '../../lib/formatRest';

interface RestBannerProps {
  /** Secondes restantes. */
  remaining: number;
  onShift: (deltaSec: number) => void;
  onSkip: () => void;
}

const OUTLINE_BUTTON =
  'min-h-11 cursor-pointer rounded-lg border-2 border-on-accent px-2.5 font-semibold text-on-accent';

/**
 * Bandeau « Repos » (US28) : collé en haut de l'écran d'entraînement, sous l'en-tête, pendant le
 * défilement.
 */
export function RestBanner({ remaining, onShift, onSkip }: RestBannerProps) {
  return (
    <section
      aria-label="Repos"
      className="sticky top-[calc(3.5rem+env(safe-area-inset-top))] z-10 flex items-center gap-2 bg-accent px-4 py-2.5 text-on-accent"
    >
      <div className="flex flex-1 flex-col">
        <span aria-hidden="true" className="text-xs font-semibold tracking-wider uppercase">
          Repos
        </span>
        <span
          role="timer"
          aria-label="Temps de repos restant"
          className="text-3xl leading-tight font-bold tabular-nums"
        >
          {formatRest(remaining)}
        </span>
      </div>
      <button
        type="button"
        aria-label="Retirer 15 secondes"
        className={OUTLINE_BUTTON}
        onClick={() => onShift(-15)}
      >
        −15 s
      </button>
      <button
        type="button"
        aria-label="Ajouter 15 secondes"
        className={OUTLINE_BUTTON}
        onClick={() => onShift(15)}
      >
        +15 s
      </button>
      <button
        type="button"
        className="min-h-11 cursor-pointer rounded-lg bg-on-accent px-3 font-semibold text-accent"
        onClick={onSkip}
      >
        Passer
      </button>
    </section>
  );
}
