import { matchRoute, parentPath } from './routes';

/**
 * Que faire au bouton ou geste retour d'Android (US51) : mêmes règles que la navigation (US07).
 * - `fermer-modale` : une modale est ouverte (sélecteur d'exercice, menu ⋯, confirmation) ;
 * - `page-precedente` : revenir d'un cran, comme la flèche de l'en-tête (`goBack(parent)`) ;
 * - `arriere-plan` : sur l'accueil, l'app passe en arrière-plan sans se fermer.
 */
export type BackAction =
  | { kind: 'fermer-modale' }
  | { kind: 'page-precedente'; parent: string }
  | { kind: 'arriere-plan' };

interface BackContext {
  /** Chemin courant (`/reglages/mouvements`). */
  path: string;
  /** Nombre de modales ouvertes au-dessus de la page. */
  modalDepth: number;
}

/** Fonction pure : la décision ne dépend que de l'écran courant. */
export function decideBack({ path, modalDepth }: BackContext): BackAction {
  if (modalDepth > 0) return { kind: 'fermer-modale' };
  const match = matchRoute(path);
  if (match?.route.id === 'accueil') return { kind: 'arriere-plan' };
  // Adresse inconnue : l'app la remplace par l'accueil, le retour y mène aussi.
  return { kind: 'page-precedente', parent: match ? (parentPath(match) ?? '/') : '/' };
}
