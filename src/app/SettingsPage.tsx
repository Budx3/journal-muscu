import { BackupSection } from '../features/exchange/BackupSection';
import { ImportSection } from '../features/exchange/ImportSection';
import { Card } from '../ui/Card';
import { ListRow } from '../ui/ListRow';
import { BodyweightField } from './BodyweightField';
import { StorageStatus } from './StorageStatus';

/** Réglages (US07) : profil (US42), mouvements, routines, stockage (US06), sauvegarde (US37)
 * et import depuis Claude (US40). */
export function SettingsPage() {
  return (
    <main className="flex flex-col gap-6 p-4">
      <section aria-labelledby="reglages-profil" className="flex flex-col gap-2">
        <h2 id="reglages-profil" className="px-1 text-sm font-semibold text-ink-muted">
          Profil
        </h2>
        <BodyweightField />
      </section>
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
        <BackupSection />
      </section>
      <section aria-labelledby="reglages-import" className="flex flex-col gap-2">
        <h2 id="reglages-import" className="px-1 text-sm font-semibold text-ink-muted">
          Importer depuis Claude
        </h2>
        <ImportSection />
      </section>
    </main>
  );
}
