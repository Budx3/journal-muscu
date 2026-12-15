import { useEffect } from 'react';
import { moveAppToBackground, onBackButton } from '../platform/backButton';
import { decideBack } from './router/back';
import { currentModalDepth, currentPath, goBack } from './router/navigation';

/** Exécute la règle de retour (US51) sur l'écran courant. */
export function handleAndroidBack() {
  const action = decideBack({ path: currentPath(), modalDepth: currentModalDepth() });
  switch (action.kind) {
    case 'fermer-modale':
      // La modale du dessus tient une entrée d'historique : la retirer la ferme (US20).
      window.history.back();
      return;
    case 'page-precedente':
      goBack(action.parent);
      return;
    case 'arriere-plan':
      moveAppToBackground();
      return;
  }
}

/** Branche le retour Android sur la navigation de l'app, le temps que l'app est affichée. */
export function useAndroidBack() {
  useEffect(() => onBackButton(handleAndroidBack), []);
}
