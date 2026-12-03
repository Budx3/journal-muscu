import type { HTMLAttributes } from 'react';

/** Carte (US08) : surface bordée qui regroupe un contenu. */
export function Card({ className = '', ...props }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={`rounded-xl border border-line bg-surface p-4 text-ink ${className}`}
      {...props}
    />
  );
}
