import { ArrowLeftIcon, HistoryIcon, SettingsIcon } from '../ui/icons';
import { goBack } from './router/navigation';
import { parentPath, type RouteMatch } from './router/routes';

interface AppHeaderProps {
  match: RouteMatch;
}

/** En-tête commun (US07) : son contenu dépend du type d'en-tête de la route. */
export function AppHeader({ match }: AppHeaderProps) {
  const { header, title } = match.route;
  const back = parentPath(match) ?? '/';

  return (
    <header className="app-header">
      {header !== 'accueil' && (
        <button
          type="button"
          className="app-header__icon"
          aria-label="Retour"
          onClick={() => goBack(back)}
        >
          <ArrowLeftIcon />
        </button>
      )}
      <h1 className="app-header__title">{title}</h1>
      <div className="app-header__actions">
        {header === 'accueil' && (
          <a className="app-header__icon" href="#/historique" aria-label="Historique">
            <HistoryIcon />
          </a>
        )}
        {header !== 'sous-page' && (
          <a className="app-header__icon" href="#/reglages" aria-label="Réglages">
            <SettingsIcon />
          </a>
        )}
      </div>
    </header>
  );
}
