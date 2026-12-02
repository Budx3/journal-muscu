import { HomePage } from './HomePage';
import { UpdatePrompt } from './UpdatePrompt';

export function App() {
  return (
    <>
      <HomePage />
      {/* Pas encore d'écran d'entraînement : il sera branché avec US22/US24. */}
      <UpdatePrompt onWorkoutScreen={false} />
    </>
  );
}
