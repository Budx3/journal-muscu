import { expect, test, type Page } from '@playwright/test';

const DB_NAME = 'journal-muscu';

/** Nombre de mouvements en base, ou 0 tant que la base n'existe pas. */
function countMovements(page: Page): Promise<number> {
  return page.evaluate(async (name) => {
    const names = (await indexedDB.databases()).map((db) => db.name);
    if (!names.includes(name)) return 0;
    return new Promise<number>((resolve, reject) => {
      const request = indexedDB.open(name);
      request.onerror = () => reject(request.error);
      request.onsuccess = () => {
        const database = request.result;
        if (!database.objectStoreNames.contains('movements')) {
          database.close();
          resolve(0);
          return;
        }
        const count = database.transaction('movements').objectStore('movements').count();
        count.onsuccess = () => {
          database.close();
          resolve(count.result);
        };
      };
    });
  }, DB_NAME);
}

test.describe('Bibliothèque initiale (US43)', () => {
  test('premier lancement : au moins 30 mouvements, sans doublon après relance', async ({
    page,
  }) => {
    await page.goto('./');
    await expect.poll(() => countMovements(page)).toBeGreaterThanOrEqual(30);
    const count = await countMovements(page);

    await page.reload();
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    expect(await countMovements(page)).toBe(count);
  });

  test('base vide hors ligne : le fichier vient du precache', async ({ page, context }) => {
    await page.goto('./');
    await page.evaluate(async () => {
      await navigator.serviceWorker.ready;
    });
    await page.reload();
    await expect.poll(() => page.evaluate(() => !!navigator.serviceWorker.controller)).toBe(true);
    await expect.poll(() => countMovements(page)).toBeGreaterThanOrEqual(30);

    await context.setOffline(true);
    // L'app ferme sa connexion quand on supprime la base ; le rechargement la recrée.
    await page.evaluate(
      (name) =>
        new Promise<void>((resolve, reject) => {
          const request = indexedDB.deleteDatabase(name);
          request.onsuccess = () => resolve();
          request.onerror = () => reject(request.error);
        }),
      DB_NAME,
    );
    expect(await countMovements(page)).toBe(0);

    await page.reload();
    await expect.poll(() => countMovements(page)).toBeGreaterThanOrEqual(30);
    await context.setOffline(false);
  });
});
