import { HomePage } from './HomePage';
import type { RouteMatch } from './router/routes';
import { SettingsPage } from './SettingsPage';

/** Page provisoire d'une route dont l'écran arrive plus tard (E1 à E5). */
export function PlaceholderPage() {
  return (
    <main className="page">
      <p className="page__placeholder">Écran à venir.</p>
    </main>
  );
}

/** Contenu de la page pour une route. */
export function RoutePage({ match }: { match: RouteMatch }) {
  switch (match.route.id) {
    case 'accueil':
      return <HomePage />;
    case 'reglages':
      return <SettingsPage />;
    default:
      return <PlaceholderPage />;
  }
}
