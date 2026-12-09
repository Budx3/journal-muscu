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
    // « Tirage » : matériel pré-rempli à Poulie (US45).
    await expect(chip('Matériel', 'Poulie')).toHaveAttribute('aria-pressed', 'true');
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

/** Photo de test d'environ 4 Mo, 4 000 × 3 000 px, générée dans le navigateur (JPEG). */
async function makePhoto(page: Page): Promise<Buffer> {
  const base64 = await page.evaluate(async () => {
    const canvas = document.createElement('canvas');
    canvas.width = 4000;
    canvas.height = 3000;
    const context = canvas.getContext('2d');
    if (!context) throw new Error('canvas indisponible');
    const gradient = context.createLinearGradient(0, 0, 4000, 3000);
    gradient.addColorStop(0, '#4a6b8a');
    gradient.addColorStop(1, '#c9a46b');
    context.fillStyle = gradient;
    context.fillRect(0, 0, 4000, 3000);
    // Grain d'appareil photo : rend l'image difficile à compresser, comme une vraie photo.
    const pixels = context.getImageData(0, 0, 4000, 3000);
    let seed = 42;
    for (let i = 0; i < pixels.data.length; i += 4) {
      for (let c = 0; c < 3; c++) {
        seed = (seed * 1103515245 + 12345) & 0x7fffffff;
        pixels.data[i + c] = (pixels.data[i + c] ?? 0) + ((seed >> 16) % 48) - 24;
      }
    }
    context.putImageData(pixels, 0, 0);
    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, 'image/jpeg', 0.92),
    );
    if (!blob) throw new Error('encodage impossible');
    const bytes = new Uint8Array(await blob.arrayBuffer());
    let binary = '';
    for (let i = 0; i < bytes.length; i += 0x8000) {
      binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
    }
    return btoa(binary);
  });
  return Buffer.from(base64, 'base64');
}

/** Taille et format de la photo stockée pour un mouvement. */
function storedImage(page: Page, name: string) {
  return page.evaluate(
    ({ dbName, movementName }) =>
      new Promise<{ size: number; type: string } | null>((resolve, reject) => {
        const request = indexedDB.open(dbName);
        request.onerror = () => reject(request.error);
        request.onsuccess = () => {
          const database = request.result;
          const all = database.transaction('movements').objectStore('movements').getAll();
          all.onsuccess = () => {
            database.close();
            const movement = (all.result as { name: string; image?: Blob }[]).find(
              (m) => m.name === movementName,
            );
            resolve(
              movement?.image ? { size: movement.image.size, type: movement.image.type } : null,
            );
          };
        };
      }),
    { dbName: DB_NAME, movementName: name },
  );
}

test.describe('Photo d’un mouvement (US14)', () => {
  test('ajout d’une photo de 4 Mo, affichage hors ligne, puis retrait', async ({
    page,
    context,
  }) => {
    await page.goto('./#/mouvements/nouveau');
    // Service worker actif : l'app se rouvre hors ligne.
    await page.evaluate(async () => {
      await navigator.serviceWorker.ready;
    });
    await page.reload();
    await expect.poll(() => page.evaluate(() => !!navigator.serviceWorker.controller)).toBe(true);

    const photo = await makePhoto(page);
    expect(photo.length).toBeGreaterThanOrEqual(4_000_000);

    const name = 'Presse photo';
    await page.getByRole('textbox', { name: 'Nom' }).fill(name);
    const chip = (group: string, label: string) =>
      page.getByRole('group', { name: group }).getByRole('button', { name: label, exact: true });
    await chip('Muscle principal', 'Quadriceps').tap();
    await chip('Type', 'Poids libre').tap();

    const chooser = page.waitForEvent('filechooser');
    await page.getByRole('button', { name: '+ Ajouter une photo' }).tap();
    await (await chooser).setFiles({ name: 'machine.jpg', mimeType: 'image/jpeg', buffer: photo });
    await expect(page.getByRole('img', { name: 'Photo du mouvement' })).toBeVisible();
    await page.getByRole('button', { name: 'Enregistrer le mouvement' }).tap();
    await expect(page.getByText(`Mouvement « ${name} » créé`)).toBeVisible();

    const stored = await storedImage(page, name);
    expect(stored?.type).toBe('image/webp');
    expect(stored?.size).toBeLessThan(300_000);

    // Vignette dans la liste, image dans la fiche.
    const row = page.getByRole('link', { name: new RegExp(`^${name}`) });
    await expect(row.locator('img')).toBeVisible();
    await row.click();
    const image = page.getByRole('img', { name: `Photo : ${name}` });
    await expect(image).toBeVisible();

    // Hors ligne, la photo vient de la base locale.
    await context.setOffline(true);
    await page.reload();
    await expect(image).toBeVisible();
    await expect.poll(() => image.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBe(1024);
    await context.setOffline(false);

    await page.getByRole('button', { name: 'Modifier le mouvement' }).tap();
    await page.getByRole('button', { name: 'Retirer la photo' }).tap();
    await expect(page.getByRole('button', { name: '+ Ajouter une photo' })).toBeVisible();
    await page.getByRole('button', { name: 'Enregistrer le mouvement' }).tap();
    await expect(page.getByText('Mouvement mis à jour')).toBeVisible();
    await expect(page.getByText('Image d’illustration')).toBeVisible();
    await expect(image).toHaveCount(0);
    expect(await storedImage(page, name)).toBeNull();
  });
});
