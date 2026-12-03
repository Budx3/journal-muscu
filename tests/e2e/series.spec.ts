import { expect, test, type Page } from '@playwright/test';

const DB_NAME = 'journal-muscu';

interface StoredSet {
  order: number;
  load: number | null;
  reps: number | null;
  rpe?: number;
  done: boolean;
  planned?: { load: number; reps: number };
}

/**
 * Prépare un entraînement en cours tel que le copie une routine (US23, pas encore livrée) :
 * Développé couché avec 3 séries prévues 8 × 60 kg, écrit directement dans la base locale.
 */
async function seedRoutineWorkout(page: Page): Promise<void> {
  await page.goto('./');
  // La bibliothèque initiale (US43) doit être chargée pour connaître l'id du mouvement.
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

  await page.evaluate(
    (name) =>
      new Promise<void>((resolve, reject) => {
        const open = indexedDB.open(name);
        open.onerror = () => reject(open.error);
        open.onsuccess = () => {
          const database = open.result;
          const tx = database.transaction(['movements', 'workouts'], 'readwrite');
          tx.onerror = () => reject(tx.error);
          tx.oncomplete = () => {
            database.close();
            resolve();
          };
          const lookup = tx.objectStore('movements').index('key').get('developpe-couche');
          lookup.onsuccess = () => {
            const movementId = (lookup.result as { id: string }).id;
            const planned = { load: 60, reps: 8 };
            tx.objectStore('workouts').put({
              id: crypto.randomUUID(),
              name: 'Push A',
              status: 'en_cours',
              startedAt: new Date().toISOString(),
              exercises: [
                {
                  movementId,
                  order: 0,
                  restSec: 120,
                  note: '',
                  sets: [0, 1, 2].map((order) => ({
                    order,
                    reps: null,
                    load: null,
                    done: false,
                    planned,
                  })),
                },
              ],
              // Champs calculés d'habitude par la garde d'écriture (US05).
              movementIds: [movementId],
              inProgressLock: 1,
            });
          };
        };
      }),
    DB_NAME,
  );
}

const storedSets = (page: Page) =>
  page.evaluate(
    (name) =>
      new Promise<StoredSet[]>((resolve, reject) => {
        const open = indexedDB.open(name);
        open.onerror = () => reject(open.error);
        open.onsuccess = () => {
          const database = open.result;
          const request = database.transaction('workouts').objectStore('workouts').getAll();
          request.onsuccess = () => {
            database.close();
            const [workout] = request.result as { exercises: { sets: StoredSet[] }[] }[];
            resolve(workout?.exercises[0]?.sets ?? []);
          };
        };
      }),
    DB_NAME,
  );

test('valider 3 séries d’un exercice de routine (US25)', async ({ page }) => {
  await seedRoutineWorkout(page);
  await page.reload();
  await page.getByRole('button', { name: 'Reprendre' }).tap();
  await expect(page).toHaveURL(/#\/entrainement$/);

  const card = page.getByRole('region', { name: 'Développé couché' });
  const load = (n: number) => card.getByRole('textbox', { name: `Charge en kg, série ${n}` });
  const reps = (n: number) => card.getByRole('textbox', { name: `Répétitions, série ${n}` });
  const rpe = (n: number) => card.getByRole('textbox', { name: `RPE, série ${n}` });

  await expect(load(1)).toHaveAttribute('placeholder', '60');
  await expect(reps(1)).toHaveAttribute('placeholder', '8');

  // Série 1 : rien saisi, les valeurs grisées sont reprises.
  await card.getByRole('button', { name: 'Valider la série 1' }).tap();
  // Série 2 : charge saisie à la virgule.
  await load(2).fill('62,5');
  await card.getByRole('button', { name: 'Valider la série 2' }).tap();
  // Série 3 : RPE saisi, charge et reps grisées.
  await rpe(3).fill('8,5');
  await card.getByRole('button', { name: 'Valider la série 3' }).tap();

  for (const n of [1, 2, 3]) {
    await expect(
      card.getByRole('button', { name: `Annuler la validation de la série ${n}` }),
    ).toBeVisible();
  }
  await expect
    .poll(() => storedSets(page))
    .toEqual([
      { order: 0, load: 60, reps: 8, done: true, planned: { load: 60, reps: 8 } },
      { order: 1, load: 62.5, reps: 8, done: true, planned: { load: 60, reps: 8 } },
      { order: 2, load: 60, reps: 8, rpe: 8.5, done: true, planned: { load: 60, reps: 8 } },
    ]);

  // Chaque action est déjà en base : un rechargement retrouve tout.
  await page.reload();
  await expect(load(2)).toHaveValue('62,5');
  await expect(rpe(3)).toHaveValue('8,5');
  await expect(
    card.getByRole('button', { name: 'Annuler la validation de la série 3' }),
  ).toBeVisible();
});
