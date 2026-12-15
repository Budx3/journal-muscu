import { useEffect } from 'react';
import { useAndroidBack } from './androidBack';
import { AppHeader } from './AppHeader';
import { DatabaseBanner } from './DatabaseBanner';
import { RoutePage } from './pages';
import { replace, useCurrentPath } from './router/navigation';
import { matchRoute } from './router/routes';
import { UpdatePrompt } from './UpdatePrompt';
import { RestTimerProvider } from '../features/workout/RestTimerProvider';
import { ToastProvider } from '../ui/ToastProvider';

export function App() {
  const path = useCurrentPath();
  const match = matchRoute(path);
  // App Android : le retour suit la navigation au lieu de fermer l'app (US51).
  useAndroidBack();

  // Adresse inconnue : retour à l'accueil, sans laisser l'adresse fausse dans l'historique.
  useEffect(() => {
    if (!match) replace('/');
  }, [match]);

  return (
    <ToastProvider>
      <RestTimerProvider>
        {match && (
          <>
            <AppHeader match={match} />
            <RoutePage match={match} />
          </>
        )}
      </RestTimerProvider>
      <UpdatePrompt onWorkoutScreen={match?.route.id === 'entrainement'} />
      <DatabaseBanner />
    </ToastProvider>
  );
}
