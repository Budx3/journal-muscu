import { useEffect, useRef, type RefObject } from 'react';
import { openModalEntry } from '../app/router/navigation';

/**
 * Comportement commun des fenêtres modales (US08) : à l'ouverture, place le focus dans la fenêtre ;
 * Échap ferme ; à la fermeture, rend le focus à l'élément qui l'avait.
 *
 * Bouton retour Android (US20) : chaque modale ouverte tient une entrée d'historique ; le retour
 * ferme la modale du dessus au lieu de quitter la page. Échap ne ferme, lui aussi, que celle du
 * dessus (une confirmation ouverte sur une modale du bas).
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
    const entry = openModalEntry(() => latestOnClose.current());

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && entry.isTop()) latestOnClose.current();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      entry.release();
      previous?.focus();
    };
  }, [open, initialFocus]);
}
