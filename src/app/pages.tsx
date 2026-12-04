import { EditWorkoutPage } from '../features/history/EditWorkoutPage';
import { HistoryPage } from '../features/history/HistoryPage';
import { WorkoutDetailPage } from '../features/history/WorkoutDetailPage';
import { EditMovementPage } from '../features/movements/EditMovementPage';
import { MovementPage } from '../features/movements/MovementPage';
import { MovementsPage } from '../features/movements/MovementsPage';
import { NewMovementPage } from '../features/movements/NewMovementPage';
import { EditRoutinePage } from '../features/routines/EditRoutinePage';
import { NewRoutinePage } from '../features/routines/NewRoutinePage';
import { RoutineFromWorkoutPage } from '../features/routines/RoutineFromWorkoutPage';
import { RoutinesPage } from '../features/routines/RoutinesPage';
import { SummaryPage } from '../features/workout/SummaryPage';
import { WorkoutPage } from '../features/workout/WorkoutPage';
import { EmptyState } from '../ui/EmptyState';
import { ComponentsPage } from './ComponentsPage';
import { HomePage } from './HomePage';
import type { RouteMatch } from './router/routes';
import { SettingsPage } from './SettingsPage';

/** Page provisoire d'une route dont l'écran arrive plus tard (E1 à E5). */
export function PlaceholderPage() {
  return (
    <main className="p-4">
      <EmptyState title="Écran à venir" />
    </main>
  );
}

/** Contenu de la page pour une route. */
export function RoutePage({ match }: { match: RouteMatch }) {
  switch (match.route.id) {
    case 'accueil':
      return <HomePage />;
    case 'entrainement':
      return <WorkoutPage />;
    case 'entrainement-resume':
      return <SummaryPage id={match.params.id ?? ''} />;
    case 'historique':
      return <HistoryPage />;
    case 'historique-detail':
      return <WorkoutDetailPage id={match.params.id ?? ''} />;
    case 'historique-editer':
      return <EditWorkoutPage id={match.params.id ?? ''} />;
    case 'reglages':
      return <SettingsPage />;
    case 'reglages-mouvements':
      return <MovementsPage />;
    case 'mouvement-nouveau':
      return <NewMovementPage />;
    case 'mouvement-detail':
      return <MovementPage id={match.params.id ?? ''} />;
    case 'mouvement-editer':
      return <EditMovementPage id={match.params.id ?? ''} />;
    case 'reglages-routines':
      return <RoutinesPage />;
    case 'routine-nouvelle':
      return <NewRoutinePage />;
    case 'routine-depuis-entrainement':
      return <RoutineFromWorkoutPage workoutId={match.params.id ?? ''} />;
    case 'routine-detail':
      return <EditRoutinePage id={match.params.id ?? ''} />;
    case 'composants':
      return <ComponentsPage />;
    default:
      return <PlaceholderPage />;
  }
}
