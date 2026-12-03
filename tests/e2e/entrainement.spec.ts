import { expect, test, type Page } from '@playwright/test';

const title = (page: Page) => page.getByRole('heading', { level: 1 });
const startButton = (page: Page) =>
  page.getByRole('button', { name: 'Démarrer un entraînement libre' });

test.describe('Entraînement libre (US22)', () => {
  test('démarrer, ajouter un exercice, fermer et rouvrir l’app', async ({ page, context }) => {
    await page.goto('./');
    await startButton(page).tap();
    await expect(page).toHaveURL(/#\/entrainement$/);
    await expect(title(page)).toHaveText('Entraînement en cours');
    await expect(page.getByText('Entraînement libre : ajoute ton premier exercice.')).toBeVisible();

    await page.getByRole('button', { name: '+ Ajouter un exercice' }).tap();
    const picker = page.getByRole('dialog', { name: 'Ajouter un exercice' });
    await picker.getByRole('searchbox', { name: 'Rechercher un mouvement' }).fill('squat bulgare');
    await picker.getByRole('button', { name: 'Ajouter Squat bulgare' }).tap();
    await picker.getByRole('button', { name: 'Terminé · 1 ajouté' }).tap();
    const exercises = page.getByRole('list', { name: 'Exercices' });
    await expect(exercises).toContainText('Squat bulgare');

    // Fermer l'app puis la rouvrir : nouvelle page, même base locale.
    await page.close();
    const reopened = await context.newPage();
    await reopened.goto('./');
    await expect(reopened.getByText('En cours : Entraînement libre')).toBeVisible();
    await reopened.getByRole('button', { name: 'Reprendre' }).tap();
    await expect(reopened.getByRole('list', { name: 'Exercices' })).toContainText('Squat bulgare');
  });
});
