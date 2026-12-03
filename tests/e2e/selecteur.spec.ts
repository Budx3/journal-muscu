import { expect, test, type Page } from '@playwright/test';

/** Ouvre le sélecteur depuis la page de démonstration des composants. */
async function openPicker(page: Page) {
  await page.getByRole('button', { name: '+ Ajouter un exercice' }).tap();
  const picker = page.getByRole('dialog', { name: 'Ajouter un exercice' });
  await expect(picker.getByRole('list', { name: 'Mouvements proposés' })).toBeVisible();
  return picker;
}

const proposed = (picker: ReturnType<Page['getByRole']>) =>
  picker.getByRole('list', { name: 'Mouvements proposés' }).getByRole('listitem');

test.describe('Sélecteur d’exercice (US20)', () => {
  test('ajout de 2 exercices puis Terminé', async ({ page }) => {
    await page.goto('./#/composants');
    const picker = await openPicker(page);
    const footer = picker.getByRole('button', { name: /^(Terminé|Fermer)/ }).last();
    await expect(footer).toHaveText('Fermer');

    // « dos » + Poids libre : seuls les mouvements de dos en poids libre.
    await picker.getByRole('searchbox', { name: 'Rechercher un mouvement' }).fill('dos');
    await picker
      .getByRole('group', { name: 'Type' })
      .getByRole('button', { name: 'Poids libre', exact: true })
      .tap();
    await expect(proposed(picker).first()).toBeVisible();
    for (const text of await proposed(picker).allInnerTexts()) {
      expect(text).toMatch(/· Poids libre/);
    }

    await proposed(picker)
      .nth(0)
      .getByRole('button', { name: /^Ajouter / })
      .tap();
    await expect(picker).toBeVisible();
    await expect(footer).toHaveText('Terminé · 1 ajouté');
    await proposed(picker)
      .nth(1)
      .getByRole('button', { name: /^Ajouter / })
      .tap();
    await expect(picker).toBeVisible();
    await expect(footer).toHaveText('Terminé · 2 ajoutés');
    await expect(
      proposed(picker)
        .nth(0)
        .getByRole('button', { name: /^Enlever / }),
    ).toBeVisible();

    await footer.tap();
    await expect(picker).toBeHidden();
    await expect(
      page.getByRole('list', { name: 'Exercices choisis' }).getByRole('listitem'),
    ).toHaveCount(2);

    // Un exercice déjà présent affiche « Enlever » à la réouverture.
    await openPicker(page);
    await expect(page.getByRole('button', { name: /^Enlever / })).toHaveCount(2);
  });

  test('le retour du téléphone ferme la modale sans quitter la page', async ({ page }) => {
    await page.goto('./#/reglages');
    await page.goto('./#/composants');
    const picker = await openPicker(page);
    await page.goBack();
    await expect(picker).toBeHidden();
    await expect(page).toHaveURL(/#\/composants$/);

    // Fermer par le bouton ne laisse pas d'entrée : le retour suivant quitte bien la page.
    await openPicker(page);
    await picker
      .getByRole('button', { name: /^(Terminé|Fermer)/ })
      .last()
      .tap();
    await expect(picker).toBeHidden();
    // L'entrée de la modale est retirée juste après la fermeture.
    await expect
      .poll(() => page.evaluate(() => (history.state as { modale?: number } | null)?.modale ?? 0))
      .toBe(0);
    await page.goBack();
    await expect(page).toHaveURL(/#\/reglages$/);
  });

  test('retirer un exercice avec des séries validées demande confirmation', async ({ page }) => {
    await page.goto('./#/composants');
    await page.getByRole('checkbox', { name: 'Simuler des séries validées' }).check();
    const picker = await openPicker(page);
    await proposed(picker)
      .first()
      .getByRole('button', { name: /^Ajouter / })
      .tap();
    await proposed(picker)
      .first()
      .getByRole('button', { name: /^Enlever / })
      .tap();

    const confirm = page.getByRole('alertdialog');
    await expect(confirm).toContainText('Ses séries validées seront retirées');
    await confirm.getByRole('button', { name: 'Retirer' }).tap();
    await expect(confirm).toBeHidden();
    await expect(picker).toBeVisible();
    await expect(
      proposed(picker)
        .first()
        .getByRole('button', { name: /^Ajouter / }),
    ).toBeVisible();
  });

  test('désactivé depuis la fiche : absent du sélecteur, puis de retour une fois réactivé (US13)', async ({
    page,
  }) => {
    const name = 'Squat bulgare';
    const toggleFromSheet = async (action: string, toast: string) => {
      await page.goto('./#/reglages/mouvements');
      await page.getByRole('link', { name: new RegExp(`^${name}`) }).click();
      await page.getByRole('button', { name: action }).tap();
      await expect(page.getByText(toast)).toBeVisible();
    };
    const searchPicker = async () => {
      await page.goto('./#/composants');
      const picker = await openPicker(page);
      await picker
        .getByRole('searchbox', { name: 'Rechercher un mouvement' })
        .fill('squat bulgare');
      return picker;
    };

    await toggleFromSheet('Désactiver le mouvement', 'Mouvement désactivé');
    let picker = await searchPicker();
    await expect(picker.getByText(/Aucun mouvement ne correspond/)).toBeVisible();
    await expect(picker.getByRole('button', { name: `Ajouter ${name}` })).toHaveCount(0);

    await toggleFromSheet('Réactiver le mouvement', 'Mouvement réactivé');
    picker = await searchPicker();
    await expect(picker.getByRole('button', { name: `Ajouter ${name}` })).toBeVisible();
  });
});
