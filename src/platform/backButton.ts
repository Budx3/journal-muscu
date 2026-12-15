import { App } from '@capacitor/app';
import { isNativePlatform } from './native';

/**
 * Bouton ou geste retour d'Android (US51). Dès qu'un écouteur est posé, Capacitor ne ferme plus
 * l'app au retour : l'app décide. Sur le web, le navigateur gère lui-même le retour : rien à faire.
 * Renvoie la fonction qui retire l'écouteur.
 */
export function onBackButton(handler: () => void): () => void {
  if (!isNativePlatform()) return () => {};
  const listener = App.addListener('backButton', handler);
  return () => void listener.then((handle) => handle.remove());
}

/** Met l'app en arrière-plan sans la fermer : un entraînement en cours continue. */
export function moveAppToBackground(): void {
  void App.minimizeApp();
}
