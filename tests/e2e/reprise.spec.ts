import { expect, test, type Page } from '@playwright/test';
import { openHomeWithLibrary, seedRoutine, storedWorkouts } from './donnees';

const startFree = (page: Page) =>
  page.getByRole('button', { name: 'Démarrer un entraînement libre' }).tap();

async function addExercise(page: Page, search: string, name: string) {
  await page.getByRole('button', { name: '+ Ajouter un exercice' }).tap();
  const picker = page.getByRole('dialog', { name: 'Ajouter un exercice' });
  await picker.getByRole('searchbox', { name: 'Rechercher un mouvement' }).fill(search);
  await picker.getByRole('button', { name: `Ajouter ${name}`, exact: true }).tap();
  await picker.getByRole('button', { name: 'Terminé · 1 ajouté' }).tap();
}

test.describe('Reprendre l’entraînement en cours (US24)', () => {
  test('2 séries saisies, flèche retour, fermer et rouvrir l’app, Reprendre les retrouve', async ({
    page,
    context,
  }) => {
    await openHomeWithLibrary(page);
    await startFree(page);
    await addExercise(page, 'squat bulgare', 'Squat bulgare');
    const card = page.getByRole('region', { name: 'Squat bulgare' });
    await card.getByRole('textbox', { name: 'Charge en kg, série 1' }).fill('20');
    await card.getByRole('textbox', { name: 'Répétitions, série 1' }).fill('10');
    await card.getByRole('button', { name: 'Valider la série 1' }).tap();
    await card.getByRole('button', { name: '+ Ajouter une série' }).tap();
    await card.getByRole('textbox', { name: 'Charge en kg, série 2' }).fill('22,5');
    await card.getByRole('textbox', { name: 'Répétitions, série 2' }).fill('8');
    await expect
      .poll(async () => (await storedWorkouts(page))[0]?.exercises[0]?.sets)
      .toEqual([
        expect.objectContaining({ load: 20, reps: 10, done: true }),
        expect.objectContaining({ load: 22.5, reps: 8, done: false }),
      ]);

    // Flèche retour : accueil avec la carte « En cours », rien n'est perdu.
    await page.getByRole('button', { name: 'Retour' }).tap();
    await expect(
      page.getByRole('heading', { level: 1, name: 'Entraînement', exact: true }),
    ).toBeVisible();
    await expect(page.getByText('En cours : Entraînement libre')).toBeVisible();

    // Fermer l'app puis la rouvrir.
    await page.close();
    const reopened = await context.newPage();
    await reopened.goto('./');
    await expect(reopened.getByText('En cours : Entraînement libre')).toBeVisible();
    await reopened.getByRole('button', { name: 'Reprendre' }).tap();
    const again = reopened.getByRole('region', { name: 'Squat bulgare' });
    await expect(again.getByRole('textbox', { name: 'Charge en kg, série 1' })).toHaveValue('20');
    await expect(again.getByRole('textbox', { name: 'Répétitions, série 1' })).toHaveValue('10');
    await expect(
      again.getByRole('button', { name: 'Annuler la validation de la série 1' }),
    ).toBeVisible();
    await expect(again.getByRole('textbox', { name: 'Charge en kg, série 2' })).toHaveValue('22,5');
    await expect(again.getByRole('textbox', { name: 'Répétitions, série 2' })).toHaveValue('8');
  });

  test('Lancer une routine pendant un entraînement en cours ouvre la fenêtre de blocage', async ({
    page,
  }) => {
    await seedRoutine(page, 'Push A', [
      { key: 'developpe-couche', planned: [{ load: 60, reps: 8 }] },
    ]);
    await startFree(page);
    await page.getByRole('button', { name: 'Retour' }).tap();

    await page
      .getByRole('article', { name: 'Push A' })
      .getByRole('button', { name: 'Lancer' })
      .tap();
    const dialog = page.getByRole('alertdialog', { name: 'Un entraînement est déjà en cours' });
    await expect(dialog).toContainText('« Entraînement libre » n’est pas terminé.');
    expect(await storedWorkouts(page)).toHaveLength(1);

    await dialog.getByRole('button', { name: 'Fermer' }).tap();
    await expect(dialog).toHaveCount(0);
    await startFree(page);
    await expect(dialog).toBeVisible();
    await dialog.getByRole('button', { name: 'Reprendre' }).tap();
    await expect(page).toHaveURL(/#\/entrainement$/);
    await expect(page.getByText('Entraînement libre : ajoute ton premier exercice.')).toBeVisible();
    expect(await storedWorkouts(page)).toHaveLength(1);
  });

  test('Terminer sans série validée puis Supprimer efface l’entraînement', async ({ page }) => {
    await openHomeWithLibrary(page);
    await startFree(page);
    await addExercise(page, 'squat bulgare', 'Squat bulgare');
    await page.getByRole('button', { name: 'Terminer l’entraînement' }).tap();
    const dialog = page.getByRole('alertdialog', { name: 'Aucune série validée' });
    await dialog.getByRole('button', { name: 'Supprimer' }).tap();

    await expect(
      page.getByRole('heading', { level: 1, name: 'Entraînement', exact: true }),
    ).toBeVisible();
    await expect(page.getByText(/^En cours :/)).toHaveCount(0);
    expect(await storedWorkouts(page)).toEqual([]);
    // Le retour Android ne ramène pas à l'entraînement supprimé.
    const state = await page.evaluate(() => history.state as { rang: number; modale?: number });
    expect(state).toEqual({ rang: 0 });
  });
});
