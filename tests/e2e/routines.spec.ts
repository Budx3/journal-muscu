import { expect, test, type Page } from '@playwright/test';

const DB_NAME = 'journal-muscu';

/** Attend la bibliothèque initiale (US43), puis écrit des routines directement dans la base. */
async function seedRoutines(page: Page, names: string[]): Promise<void> {
  await page.goto('./');
  await expect(page.getByText('Aucune routine enregistrée')).toBeVisible();
  await page.evaluate(
    ({ database, names }) =>
      new Promise<void>((resolve, reject) => {
        const open = indexedDB.open(database);
        open.onerror = () => reject(open.error);
        open.onsuccess = () => {
          const connection = open.result;
          const tx = connection.transaction('routines', 'readwrite');
          tx.onerror = () => reject(tx.error);
          tx.oncomplete = () => {
            connection.close();
            resolve();
          };
          names.forEach((name, index) => {
            const date = new Date(Date.UTC(2026, 10, index + 1)).toISOString();
            tx.objectStore('routines').put({
              id: crypto.randomUUID(),
              name,
              exercises: [],
              createdAt: date,
              updatedAt: date,
            });
          });
        };
      }),
    { database: DB_NAME, names },
  );
  // Écriture hors de Dexie : l'écran ne la voit qu'au rechargement.
  await page.reload();
}

test.describe('Routines sur l’accueil (US15)', () => {
  test('supprimer une routine depuis le menu ⋯, avec confirmation', async ({ page }) => {
    await seedRoutines(page, ['Push A', 'Pull A', 'Legs']);
    const cards = page.getByRole('article');
    await expect(cards).toHaveCount(3);

    await page.getByRole('button', { name: 'Options de Push A' }).tap();
    await page
      .getByRole('dialog', { name: 'Push A' })
      .getByRole('button', { name: 'Supprimer' })
      .tap();
    const confirm = page.getByRole('alertdialog', { name: 'Supprimer « Push A » ?' });
    await confirm.getByRole('button', { name: 'Supprimer' }).tap();

    await expect(page.getByText('Routine « Push A » supprimée')).toBeVisible();
    await expect(cards).toHaveCount(2);
    await page.reload();
    await expect(cards).toHaveCount(2);
    await expect(page.getByRole('article', { name: 'Push A' })).toHaveCount(0);
  });

  test('Éditer ouvre l’éditeur, et un seul retour ramène à l’accueil', async ({ page }) => {
    await seedRoutines(page, ['Push A']);
    await page.getByRole('button', { name: 'Options de Push A' }).tap();
    await page.getByRole('button', { name: 'Éditer' }).tap();
    await expect(page).toHaveURL(/#\/routines\/[0-9a-f-]+$/);
    await page.goBack();
    await expect(page.getByRole('article', { name: 'Push A' })).toBeVisible();
    await expect(page.getByRole('dialog')).toHaveCount(0);
    const state = await page.evaluate(() => history.state as { rang: number; modale?: number });
    expect(state.modale ?? 0).toBe(0);
    expect(state.rang).toBe(0);
  });
});

test.describe('Éditeur de routine (US16)', () => {
  test('création d’une routine de 2 exercices', async ({ page }) => {
    await page.goto('./');
    await page.getByRole('button', { name: 'Créer ma première routine' }).tap();
    await expect(page.getByRole('heading', { level: 1, name: 'Nouvelle routine' })).toBeVisible();
    await page.getByRole('textbox', { name: 'Nom de la routine' }).fill('Push A');

    await page.getByRole('button', { name: '+ Ajouter un exercice' }).tap();
    const picker = page.getByRole('dialog', { name: 'Ajouter un exercice' });
    const proposed = picker.getByRole('list', { name: 'Mouvements proposés' });
    await proposed.getByRole('button', { name: 'Ajouter Développé couché', exact: true }).tap();
    await proposed.getByRole('button', { name: 'Ajouter Squat bulgare', exact: true }).tap();
    await picker.getByRole('button', { name: 'Terminé · 2 ajoutés' }).tap();

    const exercises = page
      .getByRole('list', { name: 'Exercices de la routine' })
      .getByRole('heading', { level: 3 });
    await expect(exercises).toHaveText(['1. Développé couché', '2. Squat bulgare']);

    // Enregistrer (US19) : retour à l'accueil, la routine y est, même après rechargement.
    await page.getByRole('button', { name: 'Enregistrer cette routine' }).tap();
    await expect(page.getByText('Routine « Push A » enregistrée')).toBeVisible();
    await expect(page.getByRole('heading', { level: 1, name: 'Entraînement' })).toBeVisible();
    await page.reload();
    await expect(page.getByRole('article', { name: 'Push A' })).toContainText('2 exercices');
  });

  test('supprimer la routine depuis l’éditeur ramène à l’accueil', async ({ page }) => {
    await seedRoutines(page, ['Push A']);
    await page.getByRole('button', { name: 'Options de Push A' }).tap();
    await page.getByRole('button', { name: 'Éditer' }).tap();
    await page.getByRole('button', { name: 'Supprimer la routine' }).tap();
    await page.getByRole('alertdialog').getByRole('button', { name: 'Supprimer' }).tap();

    await expect(page.getByRole('heading', { level: 1, name: 'Entraînement' })).toBeVisible();
    await expect(page.getByText('Aucune routine enregistrée')).toBeVisible();
    const state = await page.evaluate(() => history.state as { rang: number; modale?: number });
    expect(state.modale ?? 0).toBe(0);
    expect(state.rang).toBe(0);
  });
});

test.describe('Séries prévues et repos (US18)', () => {
  test('saisir 3 séries de 8 × 60 kg et 2:30 de repos, puis enregistrer', async ({ page }) => {
    await page.goto('./');
    await page.getByRole('button', { name: 'Créer ma première routine' }).tap();
    await page.getByRole('textbox', { name: 'Nom de la routine' }).fill('Push A');
    await page.getByRole('button', { name: '+ Ajouter un exercice' }).tap();
    const picker = page.getByRole('dialog', { name: 'Ajouter un exercice' });
    await picker
      .getByRole('list', { name: 'Mouvements proposés' })
      .getByRole('button', { name: 'Ajouter Développé couché', exact: true })
      .tap();
    await picker.getByRole('button', { name: 'Terminé · 1 ajouté' }).tap();

    const card = page.getByRole('region', { name: 'Développé couché' });
    const field = (label: string, set: number) =>
      card.getByRole('textbox', { name: `${label}, série ${set}` });

    // Série 1 saisie, la suivante recopiée par « + Ajouter une série ».
    await card.getByRole('button', { name: 'Supprimer la série 3' }).tap();
    await card.getByRole('button', { name: 'Supprimer la série 2' }).tap();
    await field('Charge prévue en kg', 1).tap();
    await page.keyboard.type('60');
    await field('Répétitions prévues', 1).tap();
    await page.keyboard.type('8');
    await card.getByRole('button', { name: '+ Ajouter une série' }).tap();
    await card.getByRole('button', { name: '+ Ajouter une série' }).tap();
    await expect(field('Charge prévue en kg', 3)).toHaveValue('60');
    await expect(field('Répétitions prévues', 3)).toHaveValue('8');
    await expect(field('RPE prévu', 3)).toHaveValue('');

    await card.getByRole('button', { name: /temps de repos \(2:00\)/ }).tap();
    await card.getByRole('button', { name: 'Augmenter le repos' }).tap();
    await card.getByRole('button', { name: 'Augmenter le repos' }).tap();
    await card.getByRole('button', { name: 'OK' }).tap();
    await expect(card.getByRole('button', { name: /temps de repos \(2:30\)/ })).toBeVisible();

    await page.getByRole('button', { name: 'Enregistrer cette routine' }).tap();
    await expect(page.getByText('Routine « Push A » enregistrée')).toBeVisible();

    const saved = await page.evaluate(
      (database) =>
        new Promise<unknown>((resolve, reject) => {
          const open = indexedDB.open(database);
          open.onerror = () => reject(open.error);
          open.onsuccess = () => {
            const read = open.result.transaction('routines').objectStore('routines').getAll();
            read.onerror = () => reject(read.error);
            read.onsuccess = () => {
              open.result.close();
              const [routine] = read.result as { exercises: unknown[] }[];
              resolve(routine?.exercises[0]);
            };
          };
        }),
      DB_NAME,
    );
    expect(saved).toMatchObject({
      restSec: 150,
      plannedSets: [
        { load: 60, reps: 8 },
        { load: 60, reps: 8 },
        { load: 60, reps: 8 },
      ],
    });

    // Rouvrir la routine : les valeurs sont là.
    await page.reload();
    await page.getByRole('button', { name: 'Options de Push A' }).tap();
    await page.getByRole('button', { name: 'Éditer' }).tap();
    await expect(field('Charge prévue en kg', 3)).toHaveValue('60');
    await expect(card.getByRole('button', { name: /temps de repos \(2:30\)/ })).toBeVisible();
  });
});
