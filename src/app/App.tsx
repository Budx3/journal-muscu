import { DatabaseBanner } from './DatabaseBanner';
import { HomePage } from './HomePage';
import { UpdatePrompt } from './UpdatePrompt';

export function App() {
  return (
    <>
      <HomePage />
      {/* Réglages › Sauvegarde : <StorageStatus /> (US06) est prêt, US07 le place dans Réglages. */}
      {/* Pas encore d'écran d'entraînement : il sera branché avec US22/US24. */}
      <UpdatePrompt onWorkoutScreen={false} />
      <DatabaseBanner />
    </>
  );
}
