import { Dexie, type Table } from 'dexie';
import { MIGRATIONS, type Migration } from './migrations';
import type { Movement, Routine, Settings, WorkoutRecord } from './schemas';
import { writeGuard } from './writeGuard';

/** Nom de la base IndexedDB sur le téléphone. Ne jamais le changer : les données y sont. */
export const DB_NAME = 'journal-muscu';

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
    for (const migration of migrations) {
      const version = this.version(migration.version).stores(migration.stores);
      if (migration.upgrade) version.upgrade(migration.upgrade);
    }
    this.use(writeGuard);
  }
}

/** Instance unique utilisée par l'app. */
export const db = new JournalDb();

/**
 * Ouvre la base au démarrage : crée les tables au premier lancement, applique les migrations
 * ensuite. Une erreur est journalisée sans faire planter l'app.
 */
export async function openDatabase(database: JournalDb = db): Promise<boolean> {
  try {
    await database.open();
    return true;
  } catch (error) {
    console.error("Impossible d'ouvrir la base locale", error);
    return false;
  }
}
