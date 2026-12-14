import { expect, test } from '@playwright/test';
import { seedFinishedWorkout } from './donnees';

test.describe('Historique d’un exercice depuis son menu ⋯ (US47)', () => {
  test('ouvre l’historique pendant un entraînement et retrouve les séances passées', async ({
    page,
  }) => {
    await seedFinishedWorkout(page, {
      name: 'Push A',
      startedAt: '2026-11-14T17:00:00.000Z',
      endedAt: '2026-11-14T18:00:00.000Z',
      exercises: [{ key: 'developpe-couche', sets: [{ load: 60, reps: 8 }] }],
    });
    await seedFinishedWorkout(page, {
      name: 'Entraînement libre',
      startedAt: '2026-11-26T17:00:00.000Z',
      endedAt: '2026-11-26T18:00:00.000Z',
      exercises: [{ key: 'developpe-couche', sets: [{ load: 80, reps: 8 }] }],
    });

    await page.getByRole('button', { name: 'Démarrer un entraînement libre' }).tap();
    await page.getByRole('button', { name: '+ Ajouter un exercice' }).tap();
    const picker = page.getByRole('dialog', { name: 'Ajouter un exercice' });
    await picker
      .getByRole('searchbox', { name: 'Rechercher un mouvement' })
      .fill('Développé couché');
    await picker.getByRole('button', { name: 'Ajouter Développé couché', exact: true }).tap();
    await picker.getByRole('button', { name: /^Terminé/ }).tap();

    await page.getByRole('button', { name: 'Actions pour Développé couché' }).tap();
    await page.getByRole('button', { name: 'Voir l’historique' }).tap();

    const sheet = page.getByRole('dialog', { name: 'Historique Développé couché' });
    const sessions = sheet.getByRole('list', { name: 'Séances de Développé couché' });
    await expect(sessions.getByText('26 nov.')).toBeVisible();
    await expect(sessions.getByText('14 nov.')).toBeVisible();
    await expect(sessions.getByText('Push A')).toBeVisible();
    await expect(sessions.getByText('80 kg × 8')).toBeVisible();
    await expect(sessions.getByText('60 kg × 8')).toBeVisible();

    // Fermer ne touche pas à la saisie en cours.
    await sheet.getByRole('button', { name: 'Fermer' }).tap();
    await expect(sheet).toBeHidden();
    await expect(
      page.getByRole('list', { name: 'Exercices' }).getByRole('heading', { level: 2 }),
    ).toHaveText(['Développé couché']);
  });
});
