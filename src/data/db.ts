import { Dexie, type Table } from 'dexie';
import { MIGRATIONS, type Migration } from './migrations';
import type { Movement, Routine, Settings, WorkoutRecord } from './schemas';
import { writeGuard } from './writeGuard';

/** Nom de la base IndexedDB sur le téléphone. Ne jamais le changer : les données y sont. */
export const DB_NAME = 'journal-muscu';

/**
 * État de la connexion, affiché par DatabaseBanner :
 * - ouverture : pas encore ouverte ;
 * - ouverte : tout va bien ;
 * - echec : impossible d'ouvrir, rien ne serait enregistré ;
 * - perimee : une version plus récente de l'app a migré la base ailleurs (autre onglet) ; ce code
 *   ancien ne doit plus écrire, il faut recharger.
 */
export type ConnectionStatus = 'ouverture' | 'ouverte' | 'echec' | 'perimee';

/**
 * Base locale (US05) : 4 tables, versions décrites dans migrations.ts, toute écriture validée par
 * le garde d'écriture. Le code des écrans passe par les dépôts (movements.ts, routines.ts,
 * workouts.ts, settings.ts) plutôt que par les tables.
 *
 * Piège Dexie : la fonction passée à db.transaction doit être déclarée `async`. Sinon Dexie ne
 * suit pas les `await` et la transaction se ferme trop tôt (PrematureCommitError).
 */
export class JournalDb extends Dexie {
  declare movements: Table<Movement, string>;
  declare routines: Table<Routine, string>;
  declare workouts: Table<WorkoutRecord, string>;
  declare settings: Table<Settings, string>;

  /** Le nom et la liste des versions ne changent que dans les tests. */
  constructor(name: string = DB_NAME, migrations: readonly Migration[] = MIGRATIONS) {
    super(name);
    this.codeVersion = Math.max(...migrations.map((migration) => migration.version));
    for (const migration of migrations) {
      const version = this.version(migration.version).stores(migration.stores);
      if (migration.upgrade) version.upgrade(migration.upgrade);
    }
    this.use(writeGuard);

    // Une version plus récente de l'app migre la base (autre onglet, app installée) : on ferme
    // pour de bon. Sans cela, Dexie rouvrirait seul la base et cet ancien code écrirait des
    // données au format précédent dans la base migrée.
    this.on('versionchange', () => {
      this.close({ disableAutoOpen: true });
      this.setConnectionStatus('perimee');
      return false;
    });
  }

  /** Dernière version connue de ce code (la base sur le téléphone peut être plus récente). */
  readonly codeVersion: number;
  connectionStatus: ConnectionStatus = 'ouverture';
  private readonly statusListeners = new Set<() => void>();

  setConnectionStatus(status: ConnectionStatus): void {
    this.connectionStatus = status;
    for (const listener of this.statusListeners) listener();
  }

  /** Abonnement aux changements d'état (pour useSyncExternalStore). */
  subscribeConnectionStatus = (listener: () => void): (() => void) => {
    this.statusListeners.add(listener);
    return () => this.statusListeners.delete(listener);
  };
}

/** Instance unique utilisée par l'app. */
export const db = new JournalDb();

const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

/**
 * Ouvre la base au démarrage : crée les tables au premier lancement, applique les migrations
 * ensuite. Réessaie en cas d'erreur passagère (Dexie ne rouvre pas seul après un échec). Si la base
 * reste fermée, l'état passe à « echec » : DatabaseBanner prévient l'utilisateur.
 */
export async function openDatabase(
  database: JournalDb = db,
  { attempts = 3, delayMs = 500 }: { attempts?: number; delayMs?: number } = {},
): Promise<boolean> {
  let lastError: unknown;
  for (let attempt = 1; attempt <= attempts; attempt++) {
    try {
      await database.open();
      // Dexie enregistre la version N sous un numéro natif de N × 10 à N × 10 + 9 : il ajoute 1 quand
      // il complète seul un schéma (ex. index ajouté sans changer de version, 10 → 11). S'il trouve
      // une base plus récente, il l'ouvre sans changer verno, d'où la lecture du numéro natif.
      if (Math.floor(database.backendDB().version / 10) > database.codeVersion) {
        // Base déjà migrée par une version plus récente de l'app : cet ancien code ne doit pas
        // y écrire au format précédent.
        database.close({ disableAutoOpen: true });
        database.setConnectionStatus('perimee');
        return false;
      }
      database.setConnectionStatus('ouverte');
      return true;
    } catch (error) {
      lastError = error;
      if (attempt < attempts) await wait(delayMs);
    }
  }
  console.error("Impossible d'ouvrir la base locale", lastError);
  database.setConnectionStatus('echec');
  return false;
}
