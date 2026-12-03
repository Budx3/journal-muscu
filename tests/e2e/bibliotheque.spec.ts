import { expect, test, type Page } from '@playwright/test';

const DB_NAME = 'journal-muscu';

/** Nombre de mouvements en base, ou 0 tant que la base n'existe pas. */
function countMovements(page: Page): Promise<number> {
  return page.evaluate(async (name) => {
    const names = (await indexedDB.databases()).map((db) => db.name);
    if (!names.includes(name)) return 0;
    return new Promise<number>((resolve, reject) => {
      const request = indexedDB.open(name);
      request.onerror = () => reject(request.error);
      request.onsuccess = () => {
        const database = request.result;
        if (!database.objectStoreNames.contains('movements')) {
          database.close();
          resolve(0);
          return;
        }
        const count = database.transaction('movements').objectStore('movements').count();
        count.onsuccess = () => {
          database.close();
          resolve(count.result);
        };
      };
    });
  }, DB_NAME);
}

test.describe('Bibliothèque initiale (US43)', () => {
  test('premier lancement : au moins 30 mouvements, sans doublon après relance', async ({
    page,
  }) => {
    await page.goto('./');
    await expect.poll(() => countMovements(page)).toBeGreaterThanOrEqual(30);
    const count = await countMovements(page);

    await page.reload();
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    expect(await countMovements(page)).toBe(count);
  });

  test('base vide hors ligne : le fichier vient du precache', async ({ page, context }) => {
    await page.goto('./');
    await page.evaluate(async () => {
      await navigator.serviceWorker.ready;
    });
    await page.reload();
    await expect.poll(() => page.evaluate(() => !!navigator.serviceWorker.controller)).toBe(true);
    await expect.poll(() => countMovements(page)).toBeGreaterThanOrEqual(30);

    await context.setOffline(true);
    // L'app ferme sa connexion quand on supprime la base ; le rechargement la recrée.
    await page.evaluate(
      (name) =>
        new Promise<void>((resolve, reject) => {
          const request = indexedDB.deleteDatabase(name);
          request.onsuccess = () => resolve();
          request.onerror = () => reject(request.error);
        }),
      DB_NAME,
    );
    expect(await countMovements(page)).toBe(0);

    await page.reload();
    await expect.poll(() => countMovements(page)).toBeGreaterThanOrEqual(30);
    await context.setOffline(false);
  });
});

test.describe('Liste des mouvements (US09)', () => {
  const rows = (page: Page) => page.getByRole('list', { name: 'Mouvements' }).getByRole('link');

  test('premier lancement : la liste n’est pas vide', async ({ page }) => {
    await page.goto('./#/reglages/mouvements');
    await expect(rows(page).filter({ hasText: 'Développé couché' }).first()).toBeVisible();
    expect(await rows(page).count()).toBeGreaterThanOrEqual(30);
  });

  test('recherche, filtre et ouverture d’une fiche', async ({ page }) => {
    await page.goto('./#/reglages/mouvements');
    const search = page.getByRole('searchbox', { name: 'Rechercher un mouvement' });

    await search.fill('devel');
    await expect(rows(page).filter({ hasText: 'Développé militaire' })).toBeVisible();
    await expect(rows(page).filter({ hasText: 'Squat' })).toHaveCount(0);

    await page.getByRole('button', { name: 'Pectoraux', exact: true }).click();
    await expect(rows(page).filter({ hasText: 'Développé militaire' })).toHaveCount(0);

    await search.fill('zzz');
    await expect(page.getByText('Aucun mouvement ne correspond')).toBeVisible();

    await search.fill('devel');
    await rows(page).filter({ hasText: 'Développé incliné haltères' }).click();
    await expect(page).toHaveURL(/#\/mouvements\/[0-9a-f-]{36}$/);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Mouvement');
  });
});

test.describe('Fiche d’un mouvement (US10)', () => {
  test('ouverture depuis la liste', async ({ page }) => {
    await page.goto('./#/reglages/mouvements');
    await page.getByRole('link', { name: /^Squat bulgare/ }).click();

    await expect(page.getByRole('heading', { name: 'Squat bulgare' })).toBeVisible();
    await expect(page.getByText('Principal : Fessiers')).toBeVisible();
    await expect(page.getByText('Pas encore réalisé')).toBeVisible();
    await expect(page.getByRole('region', { name: 'Notes réglage' })).toHaveCount(0);

    await page.goBack();
    await expect(page.getByRole('list', { name: 'Mouvements' })).toBeVisible();
  });
});

test.describe('Créer un mouvement (US11)', () => {
  test('création puis présence dans la liste', async ({ page }) => {
    await page.goto('./#/reglages/mouvements');
    await page.getByRole('button', { name: '+ Nouveau mouvement' }).click();

    const save = page.getByRole('button', { name: 'Enregistrer le mouvement' });
    await expect(save).toBeDisabled();
    await page.getByRole('textbox', { name: 'Nom' }).fill('Tirage maison');
    const chip = (group: string, name: string) =>
      page.getByRole('group', { name: group }).getByRole('button', { name, exact: true });
    await chip('Muscle principal', 'Dos').tap();
    await chip('Muscles secondaires', 'Biceps').tap();
    await chip('Type', 'Poids libre').tap();
    await save.tap();

    await expect(page.getByText('Mouvement « Tirage maison » créé')).toBeVisible();
    await expect(page.getByRole('link', { name: /^Tirage maison/ })).toBeVisible();
    // Le retour Android ne rouvre pas le formulaire.
    await expect(page).toHaveURL(/#\/reglages\/mouvements$/);
  });
});

test.describe('Désactiver un mouvement (US13)', () => {
  test('désactiver puis réactiver depuis la fiche, badge dans la liste', async ({ page }) => {
    await page.goto('./#/reglages/mouvements');
    const row = page.getByRole('link', { name: /^Squat bulgare/ });
    await row.click();

    await page.getByRole('button', { name: 'Désactiver le mouvement' }).tap();
    await expect(page.getByText('Mouvement désactivé')).toBeVisible();
    await expect(page.getByText(/^Désactivé : masqué du sélecteur/)).toBeVisible();
    await page.goBack();
    await expect(row).toContainText('Désactivé');

    await row.click();
    await page.getByRole('button', { name: 'Réactiver le mouvement' }).tap();
    await expect(page.getByText('Mouvement réactivé')).toBeVisible();
    await page.goBack();
    await expect(row).toBeVisible();
    await expect(row).not.toContainText('Désactivé');
  });
});
