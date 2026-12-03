import { StorageStatus } from './StorageStatus';

/** Réglages (US07) : accès aux mouvements et aux routines, état du stockage (US06). */
export function SettingsPage() {
  return (
    <main className="page">
      <nav aria-label="Réglages">
        <ul className="link-list">
          <li>
            <a href="#/reglages/mouvements">Mouvements</a>
          </li>
          <li>
            <a href="#/reglages/routines">Routines</a>
          </li>
        </ul>
      </nav>
      <section aria-labelledby="reglages-sauvegarde">
        <h2 id="reglages-sauvegarde">Sauvegarde</h2>
        <StorageStatus />
      </section>
    </main>
  );
}
