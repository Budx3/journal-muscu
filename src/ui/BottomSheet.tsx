import { useId, useRef, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { useModalBehavior } from './useModalBehavior';

interface BottomSheetProps {
  open: boolean;
  title: string;
  onClose: () => void;
  children: ReactNode;
  /** Pied fixe, toujours visible pendant que le contenu défile (ex. « Terminé · 2 ajoutés »). */
  footer?: ReactNode;
  /** Hauteur fixe (86 % de l'écran) : la fenêtre ne saute pas quand la liste change de taille. */
  tall?: boolean;
  /** Petite ligne au-dessus du titre (« Remplacer », « Exercice », US46), lue avec lui. */
  eyebrow?: string;
  /** Libellé du bouton de l'en-tête (« Fermer » par défaut) ; `null` le retire (US46). */
  closeLabel?: string | null;
}

/**
 * Modale du bas (US08) : glisse depuis le bas de l'écran ; fond, Échap, bouton Fermer ou retour
 * Android (US20) la ferment.
 */
export function BottomSheet({
  open,
  title,
  onClose,
  children,
  footer,
  tall = false,
  eyebrow,
  closeLabel = 'Fermer',
}: BottomSheetProps) {
  const titleId = useId();
  const eyebrowId = useId();
  const panel = useRef<HTMLDivElement>(null);
  useModalBehavior(open, onClose, panel);

  if (!open) return null;

  const safeBottom = 'pb-[calc(1rem+env(safe-area-inset-bottom))]';

  return createPortal(
    <div className="fixed inset-0 z-40 flex items-end">
      <div className="absolute inset-0 bg-ink/40" aria-hidden="true" onClick={onClose} />
      <div
        ref={panel}
        role="dialog"
        aria-modal="true"
        aria-labelledby={eyebrow ? `${eyebrowId} ${titleId}` : titleId}
        tabIndex={-1}
        className={[
          'relative flex w-full flex-col rounded-t-2xl bg-surface text-ink shadow-lg',
          tall ? 'h-[86vh]' : 'max-h-[85vh]',
        ].join(' ')}
      >
        <div className="flex items-center justify-between gap-2 px-4 pt-2">
          <div className={`flex min-w-0 flex-col ${closeLabel === null ? 'py-2' : ''}`}>
            {eyebrow && (
              <p id={eyebrowId} className="text-sm text-ink-muted">
                {eyebrow}
              </p>
            )}
            <h2 id={titleId} className="text-lg font-semibold break-words">
              {title}
            </h2>
          </div>
          {closeLabel !== null && (
            <button
              type="button"
              onClick={onClose}
              className="min-h-11 shrink-0 cursor-pointer px-2 text-ink-muted"
            >
              {closeLabel}
            </button>
          )}
        </div>
        <div className={`min-h-0 flex-1 overflow-y-auto px-4 ${footer ? 'pb-4' : safeBottom}`}>
          {children}
        </div>
        {footer && <div className={`border-t border-line px-4 pt-3 ${safeBottom}`}>{footer}</div>}
      </div>
    </div>,
    document.body,
  );
}
