import { useEffect } from 'react';
import { AppHeader } from './AppHeader';
import { DatabaseBanner } from './DatabaseBanner';
import { RoutePage } from './pages';
import { replace, useCurrentPath } from './router/navigation';
import { matchRoute } from './router/routes';
import { UpdatePrompt } from './UpdatePrompt';
import { ToastProvider } from '../ui/ToastProvider';

export function App() {
  const path = useCurrentPath();
  const match = matchRoute(path);

  // Adresse inconnue : retour à l'accueil, sans laisser l'adresse fausse dans l'historique.
  useEffect(() => {
    if (!match) replace('/');
  }, [match]);

  return (
    <ToastProvider>
      {match && (
        <>
          <AppHeader match={match} />
          <RoutePage match={match} />
        </>
      )}
      <UpdatePrompt onWorkoutScreen={match?.route.id === 'entrainement'} />
      <DatabaseBanner />
    </ToastProvider>
  );
}
