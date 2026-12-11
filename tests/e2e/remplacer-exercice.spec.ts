import { expect, test, type Page } from '@playwright/test';

/** Ajoute les mouvements cherchés, l'un après l'autre, puis ferme le sélecteur. */
async function addExercises(page: Page, names: string[]) {
  await page.getByRole('button', { name: '+ Ajouter un exercice' }).tap();
  const picker = page.getByRole('dialog', { name: 'Ajouter un exercice' });
  const search = picker.getByRole('searchbox', { name: 'Rechercher un mouvement' });
  for (const name of names) {
    await search.fill(name);
    await picker.getByRole('button', { name: `Ajouter ${name}`, exact: true }).tap();
  }
  await picker.getByRole('button', { name: /^Terminé/ }).tap();
}

test.describe('Remplacer ou supprimer un exercice (US46)', () => {
  test('remplacer puis supprimer depuis le menu ⋯ : l’ordre est conservé après rechargement', async ({
    page,
  }) => {
    await page.goto('./');
    await page.getByRole('button', { name: 'Démarrer un entraînement libre' }).tap();
    await addExercises(page, ['Squat bulgare', 'Développé couché', 'Rowing barre']);
    const exercises = page.getByRole('list', { name: 'Exercices' });
    const headings = exercises.getByRole('heading', { level: 2 });
    await expect(headings).toHaveText(['Squat bulgare', 'Développé couché', 'Rowing barre']);

    // Remplacer le 2e : le muscle de l'exercice remplacé est présélectionné.
    await page.getByRole('button', { name: 'Actions pour Développé couché' }).tap();
    await page.getByRole('button', { name: 'Remplacer par un autre exercice' }).tap();
    const picker = page.getByRole('dialog', { name: 'Remplacer Développé couché' });
    await expect(
      picker.getByRole('group', { name: 'Muscle' }).getByRole('button', { name: 'Pectoraux' }),
    ).toHaveAttribute('aria-pressed', 'true');
    await expect(picker.getByText('Actuel')).toBeVisible();
    await picker.getByRole('searchbox', { name: 'Rechercher un mouvement' }).fill('pompes');
    await picker.getByRole('button', { name: 'Choisir Pompes', exact: true }).tap();
    await expect(picker).toBeHidden();
    await expect(headings).toHaveText(['Squat bulgare', 'Pompes', 'Rowing barre']);

    // Supprimer le 1er : sans série validée, c'est immédiat.
    await page.getByRole('button', { name: 'Actions pour Squat bulgare' }).tap();
    await page.getByRole('button', { name: 'Supprimer de l’entraînement' }).tap();
    await expect(headings).toHaveText(['Pompes', 'Rowing barre']);

    await page.reload();
    await expect(
      page.getByRole('list', { name: 'Exercices' }).getByRole('heading', { level: 2 }),
    ).toHaveText(['Pompes', 'Rowing barre']);
  });
});
