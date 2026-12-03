import { useId, useRef, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { useModalBehavior } from './useModalBehavior';

interface BottomSheetProps {
  open: boolean;
  title: string;
  onClose: () => void;
  children: ReactNode;
}

/** Modale du bas (US08) : glisse depuis le bas de l'écran ; fond, Échap ou bouton Fermer la ferment. */
export function BottomSheet({ open, title, onClose, children }: BottomSheetProps) {
  const titleId = useId();
  const panel = useRef<HTMLDivElement>(null);
  useModalBehavior(open, onClose, panel);

  if (!open) return null;

  return createPortal(
    <div className="fixed inset-0 z-40 flex items-end">
      <div className="absolute inset-0 bg-ink/40" aria-hidden="true" onClick={onClose} />
      <div
        ref={panel}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        className="relative max-h-[85vh] w-full overflow-y-auto rounded-t-2xl bg-surface px-4 pt-2 pb-[calc(1rem+env(safe-area-inset-bottom))] text-ink shadow-lg"
      >
        <div className="flex items-center justify-between gap-2">
          <h2 id={titleId} className="text-lg font-semibold">
            {title}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="min-h-11 cursor-pointer px-2 text-ink-muted"
          >
            Fermer
          </button>
        </div>
        {children}
      </div>
    </div>,
    document.body,
  );
}
