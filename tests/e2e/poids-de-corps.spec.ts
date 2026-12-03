import { expect, test, type Page } from '@playwright/test';

/** Poids de corps copié dans chaque entraînement, lu directement dans la base locale. */
const workoutWeights = (page: Page) =>
  page.evaluate(
    () =>
      new Promise<(number | undefined)[]>((resolve, reject) => {
        const open = indexedDB.open('journal-muscu');
        open.onerror = () => reject(open.error);
        open.onsuccess = () => {
          const database = open.result;
          const request = database.transaction('workouts').objectStore('workouts').getAll();
          request.onerror = () => reject(request.error);
          request.onsuccess = () => {
            database.close();
            resolve((request.result as { bodyweightKg?: number }[]).map((w) => w.bodyweightKg));
          };
        };
      }),
  );

test('saisie du poids de corps puis démarrage d’un entraînement (US42)', async ({ page }) => {
  await page.goto('./#/reglages');
  const field = page.getByRole('textbox', { name: 'Poids de corps (kg)' });
  await field.fill('78');
  await field.blur();
  await expect(page.getByText('✓ Poids enregistré : 78 kg')).toBeVisible();

  await page.getByRole('button', { name: 'Retour' }).tap();
  await page.getByRole('button', { name: 'Démarrer un entraînement libre' }).tap();
  await expect(page).toHaveURL(/#\/entrainement$/);
  expect(await workoutWeights(page)).toEqual([78]);

  await page.goto('./#/reglages');
  await expect(field).toHaveValue('78');
  await field.fill('80');
  await field.blur();
  await expect(page.getByText('✓ Poids enregistré : 80 kg')).toBeVisible();
  expect(await workoutWeights(page)).toEqual([78]);
});
