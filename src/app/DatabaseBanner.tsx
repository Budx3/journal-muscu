import { useSyncExternalStore } from 'react';
import { db, type JournalDb } from '../data/db';
import '../ui/UpdateBanner.css';

interface DatabaseBannerProps {
  /** Base surveillée ; remplacée seulement dans les tests. */
  database?: JournalDb;
}

/**
 * Prévient quand les données ne peuvent pas être enregistrées (US05) : base impossible à ouvrir,
 * ou base migrée par une version plus récente de l'app ouverte ailleurs.
 */
export function DatabaseBanner({ database = db }: DatabaseBannerProps) {
  const status = useSyncExternalStore(
    database.subscribeConnectionStatus,
    () => database.connectionStatus,
  );

  if (status === 'echec') {
    return (
      <section className="update-banner" role="alert" aria-label="Données">
        <p className="update-banner__text">
          Impossible d’ouvrir tes données : rien ne sera enregistré. Ferme puis rouvre l’app.
        </p>
      </section>
    );
  }

  if (status === 'perimee') {
    return (
      <section className="update-banner" role="alert" aria-label="Données">
        <p className="update-banner__text">
          Une version plus récente de l’app est ouverte ailleurs. Recharge pour continuer.
        </p>
        <div className="update-banner__actions">
          <button
            type="button"
            className="update-banner__update"
            onClick={() => window.location.reload()}
          >
            Recharger
          </button>
        </div>
      </section>
    );
  }

  return null;
}
