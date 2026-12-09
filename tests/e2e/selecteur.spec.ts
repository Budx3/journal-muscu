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

    // « dos » + Barre : seuls les mouvements de dos à la barre (filtre Matériel, US45).
    await picker.getByRole('searchbox', { name: 'Rechercher un mouvement' }).fill('dos');
    await picker
      .getByRole('group', { name: 'Matériel' })
      .getByRole('button', { name: 'Barre', exact: true })
      .tap();
    await expect(proposed(picker).first()).toBeVisible();
    for (const text of await proposed(picker).allInnerTexts()) {
      expect(text).toMatch(/· Barre/);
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

test.describe('Matériel, pictogrammes et noms lisibles (US45)', () => {
  // Largeur du téléphone de la maquette.
  test.use({ viewport: { width: 390, height: 844 } });

  const NAME = 'Développé couché barre prise large';

  test('un mouvement créé avec son matériel se retrouve avec son pictogramme et son nom entier', async ({
    page,
  }) => {
    await page.goto('./#/mouvements/nouveau');
    const chip = (group: string, name: string) =>
      page.getByRole('group', { name: group }).getByRole('button', { name, exact: true });
    await page.getByRole('textbox', { name: 'Nom' }).fill(NAME);
    await chip('Muscle principal', 'Pectoraux').tap();
    await chip('Type', 'Poids libre').tap();
    // Pré-rempli depuis le nom.
    await expect(chip('Matériel', 'Barre')).toHaveAttribute('aria-pressed', 'true');
    await chip('Matériel', 'Haltères').tap();
    await expect(chip('Matériel', 'Haltères')).toHaveAttribute('aria-pressed', 'true');
    await page.getByRole('button', { name: 'Enregistrer le mouvement' }).tap();
    await expect(page.getByText(`Mouvement « ${NAME} » créé`)).toBeVisible();

    await page.goto('./#/composants');
    const picker = await openPicker(page);
    await picker
      .getByRole('group', { name: 'Muscle' })
      .getByRole('button', { name: 'Pectoraux', exact: true })
      .tap();
    await picker
      .getByRole('group', { name: 'Matériel' })
      .getByRole('button', { name: 'Haltères', exact: true })
      .tap();
    const row = proposed(picker).filter({ hasText: NAME });
    await expect(row).toHaveCount(1);
    await expect(row).toContainText('Pectoraux · Haltères');

    // Pictogramme haltères, dans la teinte des pectoraux, 48 px.
    const pictogram = row.locator('[data-pictogram]');
    await expect(pictogram).toHaveAttribute('data-pictogram', 'halteres');
    await expect(pictogram).toHaveCSS('color', 'rgb(225, 29, 72)');
    const box = await pictogram.boundingBox();
    expect(box?.width).toBe(48);

    // Nom entier, sur deux lignes au plus, sans « … ».
    const name = row.getByText(NAME, { exact: true });
    const size = await name.evaluate((el) => ({
      scroll: el.scrollHeight,
      client: el.clientHeight,
      lineHeight: parseFloat(getComputedStyle(el).lineHeight),
    }));
    expect(size.scroll).toBeLessThanOrEqual(size.client);
    expect(size.client).toBeLessThanOrEqual(2 * size.lineHeight + 1);

    // Bouton plus étroit, cible tactile gardée.
    const add = row.getByRole('button', { name: `Ajouter ${NAME}` });
    const addBox = await add.boundingBox();
    expect(addBox?.height ?? 0).toBeGreaterThanOrEqual(44);
    expect(addBox?.width ?? 0).toBeLessThan(100);

    // Mode sombre : teinte plus claire, toujours visible.
    await page.emulateMedia({ colorScheme: 'dark' });
    await expect(pictogram).toHaveCSS('color', 'rgb(251, 113, 133)');
  });
});
