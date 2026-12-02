import { expect, test } from '@playwright/test';

test("ouvre l'accueil en format mobile et affiche le titre", async ({ page }) => {
  await page.goto('./');
  await expect(page.getByRole('heading', { level: 1, name: 'Entraînement' })).toBeVisible();
  const width = page.viewportSize()?.width ?? 0;
  expect(width).toBeLessThan(500);
});
