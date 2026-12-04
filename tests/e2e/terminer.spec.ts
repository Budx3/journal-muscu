import { expect, test } from '@playwright/test';
import { seedRoutine, storedWorkouts } from './donnees';

test.describe('Terminer l’entraînement (US31)', () => {
  test('valider 3 × 8 × 60 kg, terminer, voir le résumé puis revenir à l’accueil', async ({
    page,
  }) => {
    await seedRoutine(page, 'Push A', [
      {
        key: 'developpe-couche',
        planned: [
          { load: 60, reps: 8 },
          { load: 60, reps: 8 },
          { load: 60, reps: 8 },
          { load: 60, reps: 8 },
        ],
      },
      { key: 'squat', planned: [{ load: 100, reps: 5 }] },
    ]);
    await page
      .getByRole('article', { name: 'Push A' })
      .getByRole('button', { name: 'Lancer' })
      .tap();

    const card = page.getByRole('region', { name: 'Développé couché' });
    for (const n of [1, 2, 3]) {
      await card.getByRole('button', { name: `Valider la série ${n}` }).tap();
      await expect(
        card.getByRole('button', { name: `Annuler la validation de la série ${n}` }),
      ).toBeVisible();
    }
    // Le repos démarré par la validation ne gêne pas la fin.
    await page.getByRole('button', { name: 'Terminer l’entraînement' }).tap();

    await expect(page).toHaveURL(/#\/entrainement\/termine\/[0-9a-f-]+$/);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Bravo');
    await expect(page.getByRole('heading', { name: 'Entraînement enregistré' })).toBeVisible();
    await expect(page.getByText('Volume kg').locator('xpath=following-sibling::dd')).toHaveText(
      /^1\s440$/,
    );
    await expect(page.getByText('Séries').locator('xpath=following-sibling::dd')).toHaveText('3');

    // Seules les séries validées restent ; le squat sans série validée est retiré.
    const [workout] = await storedWorkouts(page);
    expect(workout?.status).toBe('termine');
    expect(workout?.endedAt).toBeDefined();
    expect(workout?.exercises).toHaveLength(1);
    expect(workout?.exercises[0]?.sets).toHaveLength(3);

    await page.getByRole('button', { name: 'Retour à l’accueil' }).tap();
    await expect(
      page.getByRole('heading', { level: 1, name: 'Entraînement', exact: true }),
    ).toBeVisible();
    await expect(page.getByText(/^En cours :/)).toHaveCount(0);
  });
});
