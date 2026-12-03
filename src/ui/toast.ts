import { createContext, useContext } from 'react';

/** Durée d'affichage d'un toast (US08). */
export const TOAST_DURATION_MS = 2200;

export type ShowToast = (message: string) => void;

export const ToastContext = createContext<ShowToast | null>(null);

/** Affiche un message court en bas de l'écran. À utiliser sous un `ToastProvider`. */
export function useToast(): ShowToast {
  const show = useContext(ToastContext);
  if (!show) throw new Error('useToast doit être utilisé sous un ToastProvider');
  return show;
}
