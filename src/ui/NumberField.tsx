import { TextField, type TextFieldProps } from './TextField';

interface NumberFieldProps extends Omit<TextFieldProps, 'type' | 'inputMode'> {
  /** `decimal` (charges : clavier avec virgule) ou `numeric` (répétitions, secondes). */
  mode?: 'decimal' | 'numeric';
}

/**
 * Champ nombre (US08). Un champ texte avec clavier numérique plutôt que `type="number"` : la
 * valeur reste celle tapée (virgule comprise, comme sur un clavier français) ; l'écran la convertit.
 */
export function NumberField({ mode = 'decimal', ...props }: NumberFieldProps) {
  return <TextField type="text" inputMode={mode} autoComplete="off" {...props} />;
}
