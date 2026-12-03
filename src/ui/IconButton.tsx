import type { ReactNode } from 'react';

const BASE_CLASSES =
  'inline-flex size-11 shrink-0 cursor-pointer items-center justify-center font-bold';
const ICON_CLASSES = `${BASE_CLASSES} rounded-full text-ink hover:bg-surface-muted`;

/**
 * - `discret` : icône seule (par défaut) ;
 * - `contour` : bouton bordé, action à faire (✓ d'une série à valider, US25) ;
 * - `accent` : bouton plein bleu, état actif (✓ d'une série validée, US25).
 */
export type IconButtonVariant = 'discret' | 'contour' | 'accent';

const VARIANT_CLASSES: Record<IconButtonVariant, string> = {
  discret: ICON_CLASSES,
  contour: `${BASE_CLASSES} rounded-lg border-2 border-ink bg-surface text-ink`,
  accent: `${BASE_CLASSES} rounded-lg border-2 border-accent bg-accent text-on-accent`,
};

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
  variant = 'discret',
}: IconCommonProps & { onClick: () => void; variant?: IconButtonVariant }) {
  return (
    <button type="button" className={VARIANT_CLASSES[variant]} aria-label={label} onClick={onClick}>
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
