import { useSyncExternalStore } from 'react';
import { pathFromHash } from './routes';

/**
 * Navigation en mode hash (US07), sans bibliothèque : l'historique du navigateur fait la pile.
 *
 * Chaque entrée d'historique affichée par l'app reçoit un rang (`state.rang`) : 0 pour la première,
 * puis +1 à chaque nouvelle page. Un rang > 0 veut dire qu'une page de l'app est derrière : la
 * flèche retour fait alors exactement comme le bouton retour Android (`history.back()`).
 */
interface NavigationState {
  rang: number;
}

function readRank(state: unknown): number | null {
  if (typeof state === 'object' && state !== null && 'rang' in state) {
    const rank = (state as NavigationState).rang;
    if (typeof rank === 'number') return rank;
  }
  return null;
}

const listeners = new Set<() => void>();
let currentRank = 0;

function notify() {
  for (const listener of listeners) listener();
}

/**
 * Met à jour le rang de l'entrée courante. Une entrée sans rang vient d'être créée (lien,
 * saisie d'adresse, ouverture de l'app) : elle prend le rang suivant.
 */
function syncRank(isFirstSync: boolean) {
  const rank = readRank(window.history.state);
  if (rank !== null) {
    currentRank = rank;
    return;
  }
  currentRank = isFirstSync ? 0 : currentRank + 1;
  window.history.replaceState({ rang: currentRank } satisfies NavigationState, '');
}

function handleChange() {
  syncRank(false);
  notify();
}

function subscribe(listener: () => void) {
  if (listeners.size === 0) {
    syncRank(true);
    window.addEventListener('hashchange', handleChange);
    window.addEventListener('popstate', handleChange);
  }
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0) {
      window.removeEventListener('hashchange', handleChange);
      window.removeEventListener('popstate', handleChange);
    }
  };
}

/** Chemin courant (`/reglages/mouvements`). */
export function currentPath(): string {
  return pathFromHash(window.location.hash);
}

/** Chemin courant, mis à jour à chaque navigation. */
export function useCurrentPath(): string {
  return useSyncExternalStore(subscribe, currentPath);
}

/** Va vers une page en ajoutant une entrée à l'historique. */
export function navigate(path: string) {
  window.location.hash = path;
}

/** Remplace la page courante sans ajouter d'entrée à l'historique. */
export function replace(path: string) {
  window.history.replaceState({ rang: currentRank } satisfies NavigationState, '', `#${path}`);
  notify();
}

/** Vrai si une page de l'app est derrière la page courante. */
export function canGoBackInApp(): boolean {
  return currentRank > 0;
}

/**
 * Flèche retour : même résultat que le bouton retour Android quand c'est possible ; sinon (page
 * ouverte directement), remplace la page par sa parente pour ne pas sortir de l'app.
 */
export function goBack(fallbackPath: string) {
  if (canGoBackInApp()) {
    window.history.back();
  } else {
    replace(fallbackPath);
  }
}
