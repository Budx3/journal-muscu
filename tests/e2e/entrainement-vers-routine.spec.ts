import { expect, test } from '@playwright/test';
import { openHomeWithLibrary } from './donnees';

test.describe('Enregistrer un entraînement comme routine (US21)', () => {
  test('depuis l’écran de fin vers une nouvelle routine, puis retour au résumé', async ({
    page,
  }) => {
    await openHomeWithLibrary(page);
    await page.getByRole('button', { name: 'Démarrer un entraînement libre' }).tap();
    await page.getByRole('button', { name: '+ Ajouter un exercice' }).tap();
    const picker = page.getByRole('dialog', { name: 'Ajouter un exercice' });
    await picker.getByRole('searchbox', { name: 'Rechercher un mouvement' }).fill('squat bulgare');
    await picker.getByRole('button', { name: 'Ajouter Squat bulgare', exact: true }).tap();
    await picker.getByRole('button', { name: 'Terminé · 1 ajouté' }).tap();

    const card = page.getByRole('region', { name: 'Squat bulgare' });
    await card.getByRole('textbox', { name: 'Charge en kg, série 1' }).fill('24');
    await card.getByRole('textbox', { name: 'Répétitions, série 1' }).fill('10');
    await card.getByRole('button', { name: 'Valider la série 1' }).tap();
    await expect(
      card.getByRole('button', { name: 'Annuler la validation de la série 1' }),
    ).toBeVisible();
    await page.getByRole('button', { name: 'Terminer l’entraînement' }).tap();

    await expect(page.getByRole('heading', { name: 'Entraînement enregistré' })).toBeVisible();
    const summaryUrl = page.url();
    await page.getByRole('button', { name: 'Enregistrer comme routine' }).tap();

    await expect(page).toHaveURL(/#\/routines\/depuis-entrainement\/[0-9a-f-]+$/);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Nouvelle routine');
    const name = page.getByRole('textbox', { name: 'Nom de la routine' });
    await expect(name).toHaveValue('');
    const exercise = page.getByRole('region', { name: 'Squat bulgare' });
    await expect(
      exercise.getByRole('textbox', { name: 'Charge prévue en kg, série 1' }),
    ).toHaveValue('24');
    await expect(
      exercise.getByRole('textbox', { name: 'Répétitions prévues, série 1' }),
    ).toHaveValue('10');

    await name.fill('Jambes');
    await page.getByRole('button', { name: 'Enregistrer cette routine' }).tap();
    await expect(page.getByText('Routine « Jambes » enregistrée')).toBeVisible();
    await expect(page).toHaveURL(summaryUrl);
    await expect(page.getByRole('heading', { name: 'Entraînement enregistré' })).toBeVisible();

    await page.getByRole('button', { name: 'Retour à l’accueil' }).tap();
    await expect(page.getByRole('article', { name: 'Jambes' })).toContainText('1 exercice');
  });
});
