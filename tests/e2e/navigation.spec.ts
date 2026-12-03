import { expect, test, type Page } from '@playwright/test';

const title = (page: Page) => page.getByRole('heading', { level: 1 });

test.describe('Navigation (US07)', () => {
  test('accueil → réglages → mouvements, puis retour × 2 revient à l’accueil', async ({ page }) => {
    await page.goto('./');
    await expect(title(page)).toHaveText('Entraînement');
    await expect(page.getByRole('button', { name: 'Retour' })).toHaveCount(0);

    await page.getByRole('link', { name: 'Réglages' }).click();
    await expect(title(page)).toHaveText('Réglages');
    await page.getByRole('link', { name: 'Mouvements' }).click();
    await expect(title(page)).toHaveText('Mouvements');

    // page.goBack() : même effet que le bouton retour Android.
    await page.goBack();
    await expect(title(page)).toHaveText('Réglages');
    await page.goBack();
    await expect(title(page)).toHaveText('Entraînement');
  });

  test('Réglages › Mouvements › une fiche, retour × 3 revient à l’accueil', async ({ page }) => {
    await page.goto('./');
    await page.getByRole('link', { name: 'Réglages' }).click();
    await page.getByRole('link', { name: 'Mouvements' }).click();
    await expect(title(page)).toHaveText('Mouvements');
    // La liste des mouvements arrive avec US09 : on ouvre la fiche par son adresse.
    await page.evaluate(() => {
      window.location.hash = '/mouvements/m1';
    });
    await expect(title(page)).toHaveText('Mouvement');

    await page.goBack();
    await expect(title(page)).toHaveText('Mouvements');
    await page.goBack();
    await expect(title(page)).toHaveText('Réglages');
    await page.goBack();
    await expect(title(page)).toHaveText('Entraînement');
  });

  test('l’icône Historique ouvre l’historique et la flèche ramène à l’accueil', async ({
    page,
  }) => {
    await page.goto('./');
    await page.getByRole('link', { name: 'Historique' }).click();
    await expect(title(page)).toHaveText('Historique');
    await page.getByRole('button', { name: 'Retour' }).click();
    await expect(title(page)).toHaveText('Entraînement');
  });

  test('un rechargement sur /#/reglages/mouvements affiche cette page', async ({ page }) => {
    await page.goto('./#/reglages/mouvements');
    await expect(title(page)).toHaveText('Mouvements');
    await page.reload();
    await expect(title(page)).toHaveText('Mouvements');
    // Ouverte directement : la flèche mène à la page parente sans sortir de l'app.
    await page.getByRole('button', { name: 'Retour' }).click();
    await expect(title(page)).toHaveText('Réglages');
  });
});
