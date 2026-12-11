import { expect, test } from '@playwright/test';
import { seedRoutine } from './donnees';

test.describe('Récap de fin : graphique des séries par muscle (US48)', () => {
  test('termine un entraînement et retrouve la carte avec les bons muscles', async ({ page }) => {
    await seedRoutine(page, 'Push A', [
      {
        key: 'developpe-couche',
        planned: [
          { load: 60, reps: 8 },
          { load: 60, reps: 8 },
        ],
      },
      { key: 'extension-triceps-poulie', planned: [{ load: 20, reps: 10 }] },
    ]);
    await page
      .getByRole('article', { name: 'Push A' })
      .getByRole('button', { name: 'Lancer' })
      .tap();

    const bench = page.getByRole('region', { name: 'Développé couché' });
    await bench.getByRole('button', { name: 'Valider la série 1' }).tap();
    await bench.getByRole('button', { name: 'Valider la série 2' }).tap();
    const triceps = page.getByRole('region', { name: 'Extension triceps poulie' });
    await triceps.getByRole('button', { name: 'Valider la série 1' }).tap();

    await page.getByRole('button', { name: 'Terminer l’entraînement' }).tap();

    await expect(page.getByRole('heading', { name: 'Séries par muscle' })).toBeVisible();
    await expect(page.getByText('Pectoraux : 2 séries directes')).toBeVisible();
    await expect(page.getByText('Triceps : 1 série directe, 2 indirectes')).toBeVisible();
    await expect(page.getByText('Épaules : 2 séries indirectes')).toBeVisible();
  });
});
