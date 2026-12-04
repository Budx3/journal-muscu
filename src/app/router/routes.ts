/**
 * Table des routes de l'app (US07). Fonctions pures : aucune lecture de `window` ici.
 *
 * Type d'en-tête :
 * - `accueil` : titre + icônes Historique et Réglages, pas de flèche retour ;
 * - `entrainement` : flèche retour + icône Réglages ;
 * - `sous-page` : flèche retour + titre.
 */
export type HeaderKind = 'accueil' | 'entrainement' | 'sous-page';

export type RouteId =
  | 'accueil'
  | 'entrainement'
  | 'entrainement-resume'
  | 'historique'
  | 'historique-detail'
  | 'historique-editer'
  | 'reglages'
  | 'reglages-mouvements'
  | 'mouvement-nouveau'
  | 'mouvement-detail'
  | 'mouvement-editer'
  | 'reglages-routines'
  | 'routine-nouvelle'
  | 'routine-depuis-entrainement'
  | 'routine-detail'
  | 'composants';

export interface RouteDefinition {
  id: RouteId;
  /** Motif du chemin ; `:nom` capture un segment. */
  pattern: string;
  title: string;
  header: HeaderKind;
  /** Page où mène la flèche quand il n'y a pas de page de l'app derrière (ouverture directe). */
  parent: string | null;
}

/** L'ordre compte : `/mouvements/nouveau` doit passer avant `/mouvements/:id`. */
export const ROUTES: readonly RouteDefinition[] = [
  { id: 'accueil', pattern: '/', title: 'Entraînement', header: 'accueil', parent: null },
  {
    id: 'entrainement',
    pattern: '/entrainement',
    title: 'Entraînement en cours',
    header: 'entrainement',
    parent: '/',
  },
  // Écran « Bravo » après Terminer (US31) ; on y arrive en remplaçant l'écran d'entraînement.
  {
    id: 'entrainement-resume',
    pattern: '/entrainement/termine/:id',
    title: 'Bravo',
    header: 'sous-page',
    parent: '/',
  },
  {
    id: 'historique',
    pattern: '/historique',
    title: 'Historique',
    header: 'sous-page',
    parent: '/',
  },
  {
    id: 'historique-detail',
    pattern: '/historique/:id',
    title: 'Détail de l’entraînement',
    header: 'sous-page',
    parent: '/historique',
  },
  {
    id: 'historique-editer',
    pattern: '/historique/:id/editer',
    title: 'Modifier l’entraînement',
    header: 'sous-page',
    parent: '/historique/:id',
  },
  { id: 'reglages', pattern: '/reglages', title: 'Réglages', header: 'sous-page', parent: '/' },
  {
    id: 'reglages-mouvements',
    pattern: '/reglages/mouvements',
    title: 'Mouvements',
    header: 'sous-page',
    parent: '/reglages',
  },
  {
    id: 'mouvement-nouveau',
    pattern: '/mouvements/nouveau',
    title: 'Nouveau mouvement',
    header: 'sous-page',
    parent: '/reglages/mouvements',
  },
  {
    id: 'mouvement-detail',
    pattern: '/mouvements/:id',
    title: 'Mouvement',
    header: 'sous-page',
    parent: '/reglages/mouvements',
  },
  {
    id: 'mouvement-editer',
    pattern: '/mouvements/:id/editer',
    title: 'Modifier le mouvement',
    header: 'sous-page',
    parent: '/mouvements/:id',
  },
  {
    id: 'reglages-routines',
    pattern: '/reglages/routines',
    title: 'Routines',
    header: 'sous-page',
    parent: '/reglages',
  },
  {
    id: 'routine-nouvelle',
    pattern: '/routines/nouvelle',
    title: 'Nouvelle routine',
    header: 'sous-page',
    parent: '/reglages/routines',
  },
  // Enregistrer un entraînement comme routine (US21) : depuis l'entraînement ou son résumé.
  {
    id: 'routine-depuis-entrainement',
    pattern: '/routines/depuis-entrainement/:id',
    title: 'Nouvelle routine',
    header: 'sous-page',
    parent: '/',
  },
  {
    id: 'routine-detail',
    pattern: '/routines/:id',
    title: 'Modifier la routine',
    header: 'sous-page',
    parent: '/reglages/routines',
  },
  // Démonstration des composants partagés (US08), reliée à aucun écran.
  {
    id: 'composants',
    pattern: '/composants',
    title: 'Composants',
    header: 'sous-page',
    parent: '/',
  },
];

export interface RouteMatch {
  route: RouteDefinition;
  params: Record<string, string>;
  path: string;
}

/** Découpe un chemin en segments non vides : `/a/b/` → `['a', 'b']`. */
function segments(path: string): string[] {
  return path.split('/').filter((part) => part !== '');
}

function matchPattern(pattern: string, path: string): Record<string, string> | null {
  const expected = segments(pattern);
  const actual = segments(path);
  if (expected.length !== actual.length) return null;
  const params: Record<string, string> = {};
  for (const [index, part] of expected.entries()) {
    const value = actual[index] ?? '';
    if (part.startsWith(':')) {
      let decoded: string;
      try {
        decoded = decodeURIComponent(value);
      } catch {
        return null;
      }
      params[part.slice(1)] = decoded;
    } else if (part !== value) {
      return null;
    }
  }
  return params;
}

/** Trouve la route d'un chemin, ou `null` si aucune ne correspond. */
export function matchRoute(path: string, routes: readonly RouteDefinition[] = ROUTES) {
  for (const route of routes) {
    const params = matchPattern(route.pattern, path);
    if (params) return { route, params, path } satisfies RouteMatch;
  }
  return null;
}

/** Remplit un motif avec des paramètres : (`/mouvements/:id`, {id: 'a b'}) → `/mouvements/a%20b`. */
export function buildPath(pattern: string, params: Record<string, string>): string {
  const filled = segments(pattern).map((part) =>
    part.startsWith(':') ? encodeURIComponent(params[part.slice(1)] ?? '') : part,
  );
  return `/${filled.join('/')}`;
}

/** Chemin de la page parente d'une route trouvée, ou `null` pour l'accueil. */
export function parentPath(match: RouteMatch): string | null {
  return match.route.parent === null ? null : buildPath(match.route.parent, match.params);
}

/** Chemin contenu dans un hash d'URL : `#/reglages` → `/reglages`, `''` → `/`. */
export function pathFromHash(hash: string): string {
  const raw = hash.startsWith('#') ? hash.slice(1) : hash;
  if (raw === '') return '/';
  return raw.startsWith('/') ? raw : `/${raw}`;
}
