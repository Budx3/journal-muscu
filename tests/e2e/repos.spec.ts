import { expect, test } from '@playwright/test';

const T = new Date('2026-12-03T18:00:00.000Z');

test('valider une série lance le minuteur de repos, qui survit à un rechargement (US28)', async ({
  page,
}) => {
  // Heure figée : l'affichage ne bouge que quand on avance l'horloge.
  await page.clock.setFixedTime(T);
  await page.goto('./');
  await page.getByRole('button', { name: 'Démarrer un entraînement libre' }).tap();
  await page.getByRole('button', { name: '+ Ajouter un exercice' }).tap();
  const picker = page.getByRole('dialog', { name: 'Ajouter un exercice' });
  await picker.getByRole('searchbox', { name: 'Rechercher un mouvement' }).fill('squat bulgare');
  await picker.getByRole('button', { name: 'Ajouter Squat bulgare' }).tap();
  await picker.getByRole('button', { name: 'Terminé · 1 ajouté' }).tap();

  const card = page.getByRole('region', { name: 'Squat bulgare' });
  const banner = page.getByRole('region', { name: 'Repos' });
  const timer = banner.getByRole('timer', { name: 'Temps de repos restant' });
  await expect(banner).toBeHidden();

  // Repos par défaut d'un exercice ajouté à la main : 2:00.
  await card.getByRole('button', { name: 'Valider la série 1' }).tap();
  await expect(timer).toHaveText('2:00');
  await expect(banner.getByRole('button', { name: 'Passer' })).toBeVisible();

  // 30 s plus tard, l'app est rechargée : le repos reprend au bon temps restant.
  await page.clock.setFixedTime(new Date(T.getTime() + 30_000));
  await page.reload();
  await expect(timer).toHaveText('1:30');

  await banner.getByRole('button', { name: 'Passer' }).tap();
  await expect(banner).toBeHidden();
});
