import { Card } from '../ui/Card';
import { ListRow } from '../ui/ListRow';
import { StorageStatus } from './StorageStatus';

/** Réglages (US07) : accès aux mouvements et aux routines, état du stockage (US06). */
export function SettingsPage() {
  return (
    <main className="flex flex-col gap-6 p-4">
      <nav aria-label="Réglages">
        <ul className="divide-y divide-line overflow-hidden rounded-xl border border-line bg-surface">
          <li>
            <ListRow title="Mouvements" href="#/reglages/mouvements" />
          </li>
          <li>
            <ListRow title="Routines" href="#/reglages/routines" />
          </li>
        </ul>
      </nav>
      <section aria-labelledby="reglages-sauvegarde" className="flex flex-col gap-2">
        <h2 id="reglages-sauvegarde" className="px-1 text-sm font-semibold text-ink-muted">
          Sauvegarde
        </h2>
        <Card>
          <StorageStatus />
        </Card>
      </section>
    </main>
  );
}
