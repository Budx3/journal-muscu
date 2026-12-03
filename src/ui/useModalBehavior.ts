import { useEffect, useRef, type RefObject } from 'react';

/**
 * Comportement commun des fenêtres modales (US08) : à l'ouverture, place le focus dans la fenêtre ;
 * Échap ferme ; à la fermeture, rend le focus à l'élément qui l'avait.
 */
export function useModalBehavior(
  open: boolean,
  onClose: () => void,
  initialFocus: RefObject<HTMLElement | null>,
) {
  // Dernière version de onClose, sans relancer l'effet (et donc sans voler le focus) à chaque rendu.
  const latestOnClose = useRef(onClose);
  useEffect(() => {
    latestOnClose.current = onClose;
  }, [onClose]);

  useEffect(() => {
    if (!open) return;
    const previous = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    initialFocus.current?.focus();

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') latestOnClose.current();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      previous?.focus();
    };
  }, [open, initialFocus]);
}
