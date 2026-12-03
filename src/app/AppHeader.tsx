import { InProgressChrono } from '../features/workout/InProgressChrono';
import { IconButton, IconLink } from '../ui/IconButton';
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
    <header className="sticky top-0 z-20 flex min-h-[calc(3.5rem+env(safe-area-inset-top))] items-center gap-1 bg-page px-1 pt-[env(safe-area-inset-top)]">
      {header !== 'accueil' && (
        <IconButton label="Retour" onClick={() => goBack(back)}>
          <ArrowLeftIcon />
        </IconButton>
      )}
      <h1
        className={`min-w-0 flex-1 truncate text-xl font-semibold ${header === 'accueil' ? 'pl-3' : ''}`}
      >
        {title}
      </h1>
      {header === 'entrainement' && <InProgressChrono />}
      {header === 'accueil' && (
        <IconLink label="Historique" href="#/historique">
          <HistoryIcon />
        </IconLink>
      )}
      {header !== 'sous-page' && (
        <IconLink label="Réglages" href="#/reglages">
          <SettingsIcon />
        </IconLink>
      )}
    </header>
  );
}
