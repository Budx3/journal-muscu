import { expect, test } from '@playwright/test';

const DB_NAME = 'journal-muscu';

interface StoreDescription {
  keyPath: string | string[] | null;
  indexes: { name: string; unique: boolean; multiEntry: boolean }[];
}

test("crée la base locale et ses 4 tables au démarrage de l'app (US05)", async ({ page }) => {
  await page.goto('./');

  // Attendre que l'app ait créé la base (sinon l'ouverture ci-dessous en créerait une vide).
  await expect
    .poll(() => page.evaluate(async () => (await indexedDB.databases()).map((db) => db.name)))
    .toContain(DB_NAME);

  const schema = await page.evaluate(
    (name) =>
      new Promise<{ version: number; stores: Record<string, StoreDescription> }>(
        (resolve, reject) => {
          const request = indexedDB.open(name);
          request.onerror = () => reject(request.error);
          request.onsuccess = () => {
            const database = request.result;
            const names = Array.from(database.objectStoreNames);
            const tx = database.transaction(names, 'readonly');
            const stores: Record<string, StoreDescription> = {};
            for (const storeName of names) {
              const store = tx.objectStore(storeName);
              stores[storeName] = {
                keyPath: store.keyPath,
                indexes: Array.from(store.indexNames).map((indexName) => {
                  const index = store.index(indexName);
                  return { name: indexName, unique: index.unique, multiEntry: index.multiEntry };
                }),
              };
            }
            const version = database.version;
            database.close();
            resolve({ version, stores });
          };
        },
      ),
    DB_NAME,
  );

  // Dexie enregistre sa version N sous le numéro N × 10 dans IndexedDB : 20 depuis la version 2
  // (matériel des mouvements, US45).
  expect(schema.version).toBe(20);
  expect(Object.keys(schema.stores).sort()).toEqual([
    'movements',
    'routines',
    'settings',
    'workouts',
  ]);
  expect(schema.stores.movements).toEqual({
    keyPath: 'id',
    indexes: [{ name: 'key', unique: true, multiEntry: false }],
  });
  expect(schema.stores.routines).toEqual({ keyPath: 'id', indexes: [] });
  expect(schema.stores.settings).toEqual({ keyPath: 'id', indexes: [] });
  expect(schema.stores.workouts?.keyPath).toBe('id');
  expect(schema.stores.workouts?.indexes).toEqual(
    expect.arrayContaining([
      { name: 'movementIds', unique: false, multiEntry: true },
      { name: 'startedAt', unique: false, multiEntry: false },
      { name: 'status', unique: false, multiEntry: false },
      { name: 'inProgressLock', unique: true, multiEntry: false },
    ]),
  );
  expect(schema.stores.workouts?.indexes).toHaveLength(4);
});
