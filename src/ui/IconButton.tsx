import type { ReactNode } from 'react';

const ICON_CLASSES =
  'inline-flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-full text-ink hover:bg-surface-muted';

interface IconCommonProps {
  /** Libellé lu par les lecteurs d'écran (l'icône seule n'en a pas). */
  label: string;
  children: ReactNode;
}

/** Bouton icône de 44 px (US08). */
export function IconButton({
  label,
  children,
  onClick,
}: IconCommonProps & { onClick: () => void }) {
  return (
    <button type="button" className={ICON_CLASSES} aria-label={label} onClick={onClick}>
      {children}
    </button>
  );
}

/** Lien icône de 44 px (US08). */
export function IconLink({ label, children, href }: IconCommonProps & { href: string }) {
  return (
    <a className={ICON_CLASSES} href={href} aria-label={label}>
      {children}
    </a>
  );
}
