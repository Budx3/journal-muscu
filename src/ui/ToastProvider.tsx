import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { TOAST_DURATION_MS, ToastContext } from './toast';

interface ToastState {
  id: number;
  message: string;
}

/**
 * Toasts (US08) : un message à la fois, en bas de l'écran, qui disparaît seul après 2,2 s.
 * La zone `role="status"` reste en place pour que les lecteurs d'écran lisent chaque message.
 */
export function ToastProvider({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState<ToastState | null>(null);

  const show = useCallback((message: string) => {
    setToast((current) => ({ id: (current?.id ?? 0) + 1, message }));
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), TOAST_DURATION_MS);
    return () => clearTimeout(timer);
  }, [toast]);

  return (
    <ToastContext value={show}>
      {children}
      <div
        role="status"
        aria-live="polite"
        className="pointer-events-none fixed inset-x-0 bottom-[calc(1rem+env(safe-area-inset-bottom))] z-50 flex justify-center px-4"
      >
        {toast && (
          <p key={toast.id} className="rounded-lg bg-ink px-4 py-3 text-page shadow-lg">
            {toast.message}
          </p>
        )}
      </div>
    </ToastContext>
  );
}
