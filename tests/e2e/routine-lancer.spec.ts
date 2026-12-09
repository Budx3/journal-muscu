import { expect, test } from '@playwright/test';
import { seedRoutine, storedWorkouts } from './donnees';

test.describe('Démarrer depuis une routine (US23)', () => {
  test('lancer Push A pré-remplit l’entraînement, une copie que la routine ne change plus', async ({
    page,
  }) => {
    await seedRoutine(page, 'Push A', [
      {
        key: 'developpe-couche',
        restSec: 150,
        planned: [
          { load: 60, reps: 8 },
          { load: 60, reps: 8 },
          { load: 60, reps: 8 },
        ],
      },
      { key: 'developpe-militaire', planned: [{ load: 40, reps: 10 }] },
      { key: 'dips', planned: [{ load: 10, reps: 12 }] },
    ]);

    await page
      .getByRole('article', { name: 'Push A' })
      .getByRole('button', { name: 'Lancer' })
      .tap();
    await expect(page).toHaveURL(/#\/entrainement$/);
    const exercises = page.getByRole('list', { name: 'Exercices' });
    await expect(exercises.getByRole('heading', { level: 2 })).toHaveText([
      'Développé couché',
      'Développé militaire',
      'Dips',
    ]);

    const bench = page.getByRole('region', { name: 'Développé couché' });
    for (const n of [1, 2, 3]) {
      const load = bench.getByRole('textbox', { name: `Charge en kg, série ${n}` });
      await expect(load).toHaveValue('');
      await expect(load).toHaveAttribute('placeholder', '60');
      await expect(bench.getByRole('textbox', { name: `Répétitions, série ${n}` })).toHaveAttribute(
        'placeholder',
        '8',
      );
    }
    await expect(
      page
        .getByRole('region', { name: 'Dips' })
        .getByRole('textbox', { name: 'Charge en kg, série 1' }),
    ).toHaveAttribute('placeholder', '10');

    const [workout] = await storedWorkouts(page);
    expect(workout).toMatchObject({ name: 'Push A', status: 'en_cours' });
    expect(workout?.routineId).toMatch(/^[0-9a-f-]{36}$/);

    // Modifier la routine pendant l'entraînement : l'entraînement en cours ne change pas.
    await page.getByRole('button', { name: 'Retour' }).tap();
    await page.getByRole('button', { name: 'Options de Push A' }).tap();
    await page.getByRole('button', { name: 'Éditer' }).tap();
    await page.getByRole('button', { name: 'Actions pour Dips' }).tap();
    await page.getByRole('button', { name: 'Retirer de la routine' }).tap();
    await page.getByRole('button', { name: 'Enregistrer cette routine' }).tap();
    await expect(page.getByRole('article', { name: 'Push A' })).toContainText('2 exercices');

    await page.getByRole('button', { name: 'Reprendre' }).tap();
    await expect(exercises.getByRole('heading', { level: 2 })).toHaveText([
      'Développé couché',
      'Développé militaire',
      'Dips',
    ]);
  });
});
