import type { ReactNode } from 'react';

interface EmptyStateProps {
  title: string;
  message?: string;
  /** Action proposée (souvent un bouton). */
  action?: ReactNode;
}

/** État vide (US08) : liste sans élément, avec une phrase et une action. */
export function EmptyState({ title, message, action }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center gap-2 px-6 py-10 text-center">
      <p className="text-lg font-semibold text-ink">{title}</p>
      {message && <p className="text-ink-muted">{message}</p>}
      {action && <div className="mt-2">{action}</div>}
    </div>
  );
}
