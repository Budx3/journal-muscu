import { useEffect, useState, type ReactNode } from 'react';

/** Durée du retour visuel « enregistré » (US08). */
export const SAVED_FEEDBACK_MS = 1500;

interface SavedFeedbackProps {
  /**
   * Moment du dernier enregistrement (`Date.now()`), ou `null`. Chaque nouvelle valeur relance le
   * retour visuel : liseré vert qui s'estompe en 1,5 s et message court.
   */
  savedAt: number | null;
  message?: string;
  children: ReactNode;
}

/** Retour visuel « enregistré » réutilisable (US08), utilisé par US27 et US42. */
export function SavedFeedback({ savedAt, message = 'Enregistré', children }: SavedFeedbackProps) {
  const [expiredAt, setExpiredAt] = useState<number | null>(null);
  const active = savedAt !== null && expiredAt !== savedAt;

  useEffect(() => {
    if (savedAt === null) return;
    const timer = setTimeout(() => setExpiredAt(savedAt), SAVED_FEEDBACK_MS);
    return () => clearTimeout(timer);
  }, [savedAt]);

  return (
    <div className="relative rounded-xl">
      {children}
      {active && (
        <span
          // La clé relance l'animation à chaque enregistrement, sans recréer le contenu.
          key={savedAt}
          data-testid="liseré-enregistré"
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 animate-saved rounded-[inherit] border-2 border-success"
        />
      )}
      <p role="status" className="min-h-5 text-sm text-success">
        {active ? message : ''}
      </p>
    </div>
  );
}
