import { navigate } from '../../app/router/navigation';
import type { Workout } from '../../data/schemas';
import { Button } from '../../ui/Button';
import { Card } from '../../ui/Card';

/** Carte « En cours » de l'accueil (US22) : retrouver l'entraînement démarré. */
export function InProgressCard({ workout }: { workout: Workout }) {
  return (
    <section aria-label="Entraînement en cours">
      <Card className="flex items-center gap-3 border-accent!">
        <div className="min-w-0 flex-1">
          <p className="truncate font-semibold">En cours : {workout.name}</p>
        </div>
        <Button onClick={() => navigate('/entrainement')}>Reprendre</Button>
      </Card>
    </section>
  );
}
