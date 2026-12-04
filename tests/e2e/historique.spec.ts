import { expect, test } from '@playwright/test';
import { seedFinishedWorkout } from './donnees';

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
