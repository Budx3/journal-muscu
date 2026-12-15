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
  /** Entrée ajoutée par une modale ouverte (US20) : 1 pour la première, 2 au-dessus… */
  modale?: number;
}

function readRank(state: unknown): number | null {
  if (typeof state === 'object' && state !== null && 'rang' in state) {
    const rank = (state as NavigationState).rang;
    if (typeof rank === 'number') return rank;
  }
  return null;
}

/** Profondeur de modale de l'entrée courante : 0 quand aucune modale n'a ajouté cette entrée. */
function readModalDepth(state: unknown): number {
  if (typeof state === 'object' && state !== null && 'modale' in state) {
    const depth = (state as NavigationState).modale;
    if (typeof depth === 'number') return depth;
  }
  return 0;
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

/** Nombre de modales ouvertes au-dessus de la page courante (US20). */
export function currentModalDepth(): number {
  return readModalDepth(window.history.state);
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

/**
 * Va vers une page depuis une modale ouverte (menu ⋯, US15) : la nouvelle page prend la place de
 * l'entrée de la modale. Avec `navigate`, cette entrée resterait derrière et le retour suivant ne
 * ferait rien de visible. La modale doit se fermer dans la foulée.
 */
export function navigateFromModal(path: string) {
  if (readModalDepth(window.history.state) > 0) window.location.replace(`#${path}`);
  else navigate(path);
}

/**
 * `goBack` depuis une modale encore ouverte (supprimer une routine depuis son éditeur, US16) :
 * retire d'un coup l'entrée de la modale et celle de la page. Fermer d'abord la modale puis reculer
 * ferait se croiser deux retours.
 *
 * `pages` : nombre de pages de l'app à quitter (2 pour supprimer un entraînement depuis son
 * édition, US36 : l'édition et le détail). S'il y en a moins derrière (page ouverte directement),
 * on recule autant que possible et la page atteinte est remplacée par `fallbackPath`.
 */
export function goBackFromModal(fallbackPath: string, pages = 1) {
  const depth = readModalDepth(window.history.state);
  const available = Math.min(pages, currentRank);
  const steps = depth + available;
  if (steps === 0) {
    replace(fallbackPath);
    return;
  }
  if (available < pages) {
    window.addEventListener('popstate', () => replace(fallbackPath), { once: true });
  }
  // Ce recul retire déjà les entrées des modales : celles qui se démontent avant qu'il arrive
  // (navigateur lent) ne doivent pas reculer une fois de plus.
  cancelPendingBack();
  backInFlight = true;
  window.addEventListener('popstate', () => (backInFlight = false), { once: true });
  window.history.go(-steps);
}

/** Entrée d'historique tenue par une modale ouverte. */
export interface ModalEntry {
  /** Vrai si cette modale est celle du dessus (Échap ne ferme qu'elle). */
  isTop: () => boolean;
  /** À appeler quand la modale se ferme : retire son entrée si elle est encore là. */
  release: () => void;
}

/** Retour différé d'une modale qui vient de se fermer ; `keep` est la profondeur à retrouver. */
let pendingBack: { keep: number; timer: ReturnType<typeof setTimeout> } | null = null;

/** Vrai entre le recul lancé par `goBackFromModal` et son arrivée (événement popstate). */
let backInFlight = false;

function cancelPendingBack() {
  if (pendingBack) clearTimeout(pendingBack.timer);
  pendingBack = null;
}

/**
 * Bouton retour Android et modales (US20). À l'ouverture, ajoute une entrée d'historique sans
 * changer l'adresse : le retour Android ferme alors la modale (`onBack`) au lieu de quitter la page.
 * Fermer par un bouton appelle `release`, qui fait `history.back()` pour retirer l'entrée.
 *
 * Le retour est différé d'un instant : une modale rouverte aussitôt (double montage de React en
 * développement) reprend son entrée au lieu d'en empiler une nouvelle.
 */
export function openModalEntry(onBack: () => void): ModalEntry {
  const current = readModalDepth(window.history.state);
  let depth: number;
  if (pendingBack) {
    // Une modale vient de se fermer et son retour n'a pas encore eu lieu : la nouvelle reprend
    // l'entrée courante au lieu d'empiler. (Si plusieurs modales se sont fermées d'un coup, des
    // entrées sans modale restent derrière : cas rare, sans autre effet qu'un retour à vide.)
    clearTimeout(pendingBack.timer);
    depth = pendingBack.keep + 1;
    pendingBack = null;
    if (depth !== current) {
      const rang = readRank(window.history.state) ?? currentRank;
      window.history.replaceState({ rang, modale: depth } satisfies NavigationState, '');
    }
  } else {
    depth = current + 1;
    const rang = readRank(window.history.state) ?? currentRank;
    window.history.pushState({ rang, modale: depth } satisfies NavigationState, '');
  }

  const onPopState = () => {
    if (readModalDepth(window.history.state) < depth) {
      window.removeEventListener('popstate', onPopState);
      onBack();
    }
  };
  window.addEventListener('popstate', onPopState);

  return {
    isTop: () => readModalDepth(window.history.state) === depth,
    release: () => {
      window.removeEventListener('popstate', onPopState);
      if (backInFlight || readModalDepth(window.history.state) < depth) return;
      const keep = Math.min(depth - 1, pendingBack?.keep ?? depth - 1);
      if (pendingBack) clearTimeout(pendingBack.timer);
      pendingBack = {
        keep,
        timer: setTimeout(() => {
          pendingBack = null;
          const steps = readModalDepth(window.history.state) - keep;
          if (steps > 0) window.history.go(-steps);
        }, 0),
      };
    },
  };
}
