import { expect, type Page } from '@playwright/test';

/**
 * Accès direct à la base locale pour préparer ou vérifier les e2e du lot 12 (US23, US24, US31,
 * US21). Écrire hors de Dexie : l'écran ne voit le changement qu'au rechargement.
 */

const DB_NAME = 'journal-muscu';

export interface SeedExercise {
  /** Clé du mouvement dans la bibliothèque initiale (US43). */
  key: string;
  restSec?: number;
  planned: { load: number; reps: number }[];
}

export interface StoredWorkout {
  id: string;
  name: string;
  status: string;
  routineId?: string;
  endedAt?: string;
  exercises: {
    movementId: string;
    restSec: number;
    sets: { load: number | null; reps: number | null; done: boolean }[];
  }[];
}

/** Ouvre l'accueil et attend que la bibliothèque initiale soit en base. */
export async function openHomeWithLibrary(page: Page): Promise<void> {
  await page.goto('./');
  await expect(page.getByRole('button', { name: 'Démarrer un entraînement libre' })).toBeVisible();
  await expect
    .poll(() =>
      page.evaluate(
        (name) =>
          new Promise<number>((resolve, reject) => {
            const open = indexedDB.open(name);
            open.onerror = () => reject(open.error);
            open.onsuccess = () => {
              const database = open.result;
              const request = database.transaction('movements').objectStore('movements').count();
              request.onsuccess = () => {
                database.close();
                resolve(request.result);
              };
            };
          }),
        DB_NAME,
      ),
    )
    .toBeGreaterThan(0);
}

/** Écrit une routine en base (mouvements repérés par leur clé), puis recharge l'accueil. */
export async function seedRoutine(
  page: Page,
  name: string,
  exercises: SeedExercise[],
): Promise<void> {
  await openHomeWithLibrary(page);
  await page.evaluate(
    ({ database, name, exercises }) =>
      new Promise<void>((resolve, reject) => {
        const open = indexedDB.open(database);
        open.onerror = () => reject(open.error);
        open.onsuccess = () => {
          const connection = open.result;
          const tx = connection.transaction(['movements', 'routines'], 'readwrite');
          tx.onerror = () => reject(tx.error);
          tx.oncomplete = () => {
            connection.close();
            resolve();
          };
          const index = tx.objectStore('movements').index('key');
          const ids: string[] = [];
          const lookups = exercises.map((exercise, position) => {
            const request = index.get(exercise.key);
            request.onsuccess = () => {
              ids[position] = (request.result as { id: string }).id;
              if (ids.filter(Boolean).length < exercises.length) return;
              const now = new Date().toISOString();
              tx.objectStore('routines').put({
                id: crypto.randomUUID(),
                name,
                exercises: exercises.map((item, order) => ({
                  movementId: ids[order],
                  order,
                  restSec: item.restSec ?? 120,
                  plannedSets: item.planned,
                })),
                createdAt: now,
                updatedAt: now,
              });
            };
            return request;
          });
          if (lookups.length === 0) tx.commit();
        };
      }),
    { database: DB_NAME, name, exercises },
  );
  await page.reload();
}

/** Tous les entraînements en base. */
export function storedWorkouts(page: Page): Promise<StoredWorkout[]> {
  return page.evaluate(
    (name) =>
      new Promise<StoredWorkout[]>((resolve, reject) => {
        const open = indexedDB.open(name);
        open.onerror = () => reject(open.error);
        open.onsuccess = () => {
          const database = open.result;
          const request = database.transaction('workouts').objectStore('workouts').getAll();
          request.onerror = () => reject(request.error);
          request.onsuccess = () => {
            database.close();
            resolve(request.result as StoredWorkout[]);
          };
        };
      }),
    DB_NAME,
  );
}
