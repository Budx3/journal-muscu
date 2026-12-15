import { readFile } from 'node:fs/promises';
import { expect, test } from '@playwright/test';
import { seedFinishedWorkout } from './donnees';

test.describe('Exporter en JSON (US37)', () => {
  test('le bouton télécharge le fichier et note la sauvegarde', async ({ page }) => {
    // La feuille de partage du système ne se pilote pas : on teste le téléchargement.
    await page.addInitScript(() => {
      Object.defineProperty(navigator, 'canShare', { value: undefined });
    });
    await seedFinishedWorkout(page, {
      name: 'Push A',
      startedAt: '2026-11-28T17:00:00.000Z',
      endedAt: '2026-11-28T18:05:00.000Z',
      exercises: [{ key: 'developpe-couche', sets: [{ load: 62.5, reps: 8 }] }],
    });
    await page.goto('./#/reglages');

    const downloading = page.waitForEvent('download');
    await page.getByRole('button', { name: 'Exporter tout (JSON)' }).tap();
    const download = await downloading;

    expect(download.suggestedFilename()).toMatch(/^journal-muscu-\d{4}-\d{2}-\d{2}\.json$/);
    const file = JSON.parse(await readFile(await download.path(), 'utf8'));
    expect(file).toMatchObject({
      format: 'journal-muscu',
      version: 1,
      workouts: [{ name: 'Push A', exercises: [{ movementKey: 'developpe-couche' }] }],
    });
    await expect(page.getByText('Dernière sauvegarde : aujourd’hui')).toBeVisible();
  });
});

test.describe('Exporter l’historique en CSV (US38, inchangé sur le web : US52)', () => {
  test('le bouton télécharge le CSV sans changer la date de sauvegarde', async ({ page }) => {
    await page.addInitScript(() => {
      Object.defineProperty(navigator, 'canShare', { value: undefined });
    });
    await seedFinishedWorkout(page, {
      name: 'Push A',
      startedAt: '2026-11-28T17:00:00.000Z',
      endedAt: '2026-11-28T18:05:00.000Z',
      exercises: [{ key: 'developpe-couche', sets: [{ load: 62.5, reps: 8 }] }],
    });
    await page.goto('./#/reglages');

    const downloading = page.waitForEvent('download');
    await page.getByRole('button', { name: 'Exporter l’historique (CSV)' }).tap();
    const download = await downloading;

    expect(download.suggestedFilename()).toMatch(
      /^journal-muscu-historique-\d{4}-\d{2}-\d{2}\.csv$/,
    );
    const bytes = await readFile(await download.path());
    expect([...bytes.subarray(0, 3)]).toEqual([0xef, 0xbb, 0xbf]);
    expect(bytes.toString('utf8')).toContain('Push A');
    await expect(page.getByText('Aucune sauvegarde pour le moment')).toBeVisible();
  });
});
