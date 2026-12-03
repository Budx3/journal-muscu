import type { ComponentPropsWithRef } from 'react';

export type ButtonVariant = 'principal' | 'secondaire' | 'discret' | 'danger';

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  principal: 'bg-primary text-on-primary',
  secondaire: 'border border-line bg-surface text-ink',
  discret: 'bg-transparent text-ink underline-offset-4 enabled:hover:underline',
  danger: 'bg-danger text-on-danger',
};

interface ButtonProps extends ComponentPropsWithRef<'button'> {
  variant?: ButtonVariant;
  /** Prend toute la largeur disponible. */
  fullWidth?: boolean;
}

/**
 * Bouton partagé (US08). Désactivé via l'attribut natif `disabled` : aucun clic n'est transmis et
 * les lecteurs d'écran l'annoncent comme désactivé.
 */
export function Button({
  variant = 'principal',
  fullWidth = false,
  type = 'button',
  className = '',
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={[
        'inline-flex min-h-11 items-center justify-center gap-2 rounded-lg px-4 text-base font-semibold',
        'cursor-pointer disabled:cursor-not-allowed disabled:opacity-50',
        VARIANT_CLASSES[variant],
        fullWidth ? 'w-full' : '',
        className,
      ].join(' ')}
      {...props}
    />
  );
}
