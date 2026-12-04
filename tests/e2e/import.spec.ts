import { expect, test } from '@playwright/test';
import { openHomeWithLibrary } from './donnees';

/** Fichier tel que Claude le produit : un mouvement nouveau, un connu (bibliothèque), une routine. */
const claudeFile = {
  format: 'journal-muscu',
  version: 1,
  exportedAt: '2026-12-04T10:00:00Z',
  movements: [
    {
      key: 'pull-over-poulie-haute',
      name: 'Pull-over poulie haute',
      primaryMuscle: 'dos',
      secondaryMuscles: ['triceps'],
      type: 'poids_libre',
    },
  ],
  routines: [
    {
      name: 'Pull B',
      exercises: [
        {
          movementKey: 'pull-over-poulie-haute',
          restSec: 90,
          plannedSets: [{ reps: 12, load: 25, rpe: 8 }],
        },
        { movementKey: 'tractions', restSec: 150, plannedSets: [{ reps: 8, load: 0 }] },
      ],
    },
  ],
  workouts: [],
};

test.describe('Importer un fichier de Claude (US40)', () => {
  test('aperçu, puis import et rapport ; la routine apparaît sur l’accueil', async ({ page }) => {
    await openHomeWithLibrary(page);
    await page.goto('./#/reglages');

    await page.getByLabel('Fichier JSON à importer').setInputFiles({
      name: 'routine-pull-b.json',
      mimeType: 'application/json',
      buffer: Buffer.from(JSON.stringify(claudeFile)),
    });

    const preview = page.getByRole('region', { name: 'Aperçu de l’import' });
    await expect(preview.getByText('routine-pull-b.json')).toBeVisible();
    await expect(preview.getByText('Format journal-muscu v1 · valide')).toBeVisible();
    await expect(
      preview.getByText('1 mouvement, dont 1 nouveau : Pull-over poulie haute'),
    ).toBeVisible();
    await expect(preview.getByText('1 routine : Pull B (2 exercices)')).toBeVisible();

    await preview.getByRole('button', { name: 'Importer' }).tap();
    await expect(page.getByRole('status').filter({ hasText: 'Import réussi' })).toHaveText(
      'Import réussi : 1 mouvement ajouté, 1 routine ajoutée, 0 entraînement ignoré',
    );

    await page.goto('./');
    await expect(page.getByText('Pull B')).toBeVisible();
  });

  test('fichier invalide : refusé avec le chemin du champ, rien d’importé', async ({ page }) => {
    await openHomeWithLibrary(page);
    await page.goto('./#/reglages');
    const invalid = {
      ...claudeFile,
      movements: [{ ...claudeFile.movements[0], primaryMuscle: 'cou' }],
    };
    await page.getByLabel('Fichier JSON à importer').setInputFiles({
      name: 'cou.json',
      mimeType: 'application/json',
      buffer: Buffer.from(JSON.stringify(invalid)),
    });

    const alert = page.getByRole('alert').filter({ hasText: 'Fichier refusé' });
    await expect(alert).toContainText('movements[0].primaryMuscle');
    await expect(page.getByRole('button', { name: 'Importer' })).toHaveCount(0);
  });
});
