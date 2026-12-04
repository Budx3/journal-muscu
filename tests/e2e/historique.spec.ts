import { expect, test } from '@playwright/test';
import { seedFinishedWorkout, storedWorkouts } from './donnees';

test.describe('Historique (US34)', () => {
  test('ouvrir le détail d’un entraînement depuis la liste', async ({ page }) => {
    await seedFinishedWorkout(page, {
      name: 'Push A',
      startedAt: '2026-11-28T17:00:00.000Z',
      endedAt: '2026-11-28T18:05:00.000Z',
      exercises: [
        {
          key: 'developpe-couche',
          note: 'Prise un peu plus large',
          sets: [
            { load: 60, reps: 8, rpe: 8 },
            { load: 60, reps: 7 },
          ],
        },
      ],
    });

    await page.getByRole('link', { name: 'Historique' }).tap();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Historique');
    await page
      .getByRole('list', { name: 'Entraînements' })
      .getByRole('link', { name: /Push A/ })
      .tap();

    await expect(page).toHaveURL(/#\/historique\/[0-9a-f-]+$/);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Détail de l’entraînement');
    const card = page.getByRole('region', { name: 'Développé couché' });
    await expect(card.getByText('Prise un peu plus large')).toBeVisible();
    await expect(card.getByRole('listitem')).toHaveText([
      'Série 1 · 60 kg × 8 · RPE 8',
      'Série 2 · 60 kg × 7',
    ]);
    await expect(page.getByRole('button', { name: 'Éditer l’entraînement' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Enregistrer comme routine' })).toBeVisible();
  });
});

test.describe('Éditer un entraînement passé (US35)', () => {
  test('modifier une charge et enregistrer', async ({ page }) => {
    const id = await seedFinishedWorkout(page, {
      name: 'Push A',
      startedAt: '2026-11-28T17:00:00.000Z',
      endedAt: '2026-11-28T18:05:00.000Z',
      exercises: [
        {
          key: 'developpe-couche',
          sets: [
            { load: 60, reps: 8 },
            { load: 60, reps: 7 },
          ],
        },
      ],
    });
    await page.goto(`./#/historique/${id}`);
    await page.getByRole('button', { name: 'Éditer l’entraînement' }).tap();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Modifier l’entraînement');

    const load = page
      .getByRole('region', { name: 'Développé couché' })
      .getByRole('textbox', { name: 'Charge en kg, série 2' });
    await load.fill('62,5');
    await page.getByRole('button', { name: 'Enregistrer les modifications' }).tap();

    await expect(page).toHaveURL(new RegExp(`#/historique/${id}$`));
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Détail de l’entraînement');
    await expect(
      page.getByRole('region', { name: 'Développé couché' }).getByRole('listitem'),
    ).toHaveText(['Série 1 · 60 kg × 8', 'Série 2 · 62,5 kg × 7']);
    const [stored] = await storedWorkouts(page);
    expect(stored?.exercises[0]?.sets[1]).toMatchObject({ load: 62.5, reps: 7, done: true });

    // Le retour Android ne rouvre pas l'éditeur.
    await page.goBack();
    await expect(page.getByRole('heading', { level: 1 })).not.toHaveText('Modifier l’entraînement');
  });
});
