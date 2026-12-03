import { expect, test } from '@playwright/test';

test('charge JS et CSS depuis /journal-muscu/ sans aucune 404', async ({ page }) => {
  const failures: string[] = [];
  const assets: string[] = [];
  page.on('response', (response) => {
    const url = new URL(response.url());
    if (response.status() >= 400) failures.push(`${response.status()} ${url.pathname}`);
    if (/\.(js|css)$/.test(url.pathname)) assets.push(url.pathname);
  });

  await page.goto('./');
  await expect(page.getByRole('heading', { level: 1, name: 'Entraînement' })).toBeVisible();

  expect(failures).toEqual([]);
  expect(assets.length).toBeGreaterThan(0);
  for (const path of assets) expect(path.startsWith('/journal-muscu/')).toBe(true);
});

test("un rechargement sur une route en mode hash s'affiche sans 404", async ({ page }) => {
  const response = await page.goto('./#/historique');
  expect(response?.status()).toBe(200);
  await page.reload();
  // Depuis US07, la route hash est respectée : c'est la page Historique qui s'affiche.
  await expect(page.getByRole('heading', { level: 1, name: 'Historique' })).toBeVisible();
});
