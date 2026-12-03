import { expect, test } from '@playwright/test';

/** Couleur de fond calculée d'un élément. */
const background = (locator: import('@playwright/test').Locator) =>
  locator.evaluate((el) => getComputedStyle(el).backgroundColor);

test('changer une variable de couleur modifie tous les composants qui l’utilisent (US08)', async ({
  page,
}) => {
  await page.goto('./#/composants');
  const button = page.getByRole('button', { name: 'Principal' });
  const chip = page.getByRole('button', { name: 'Pectoraux' });
  await expect(chip).toHaveAttribute('aria-pressed', 'true');

  const before = await background(button);
  expect(await background(chip)).toBe(before);

  await page.evaluate(() =>
    document.documentElement.style.setProperty('--jm-primary', 'rgb(200, 30, 120)'),
  );

  await expect.poll(() => background(button)).toBe('rgb(200, 30, 120)');
  expect(await background(chip)).toBe('rgb(200, 30, 120)');
});

test('les cibles tactiles des composants font au moins 44 px (US08)', async ({ page }) => {
  await page.goto('./#/composants');
  for (const name of ['Principal', 'Secondaire', 'Discret', 'Danger', 'Désactivé', 'Dos']) {
    const box = await page.getByRole('button', { name, exact: true }).boundingBox();
    expect(box?.height ?? 0, name).toBeGreaterThanOrEqual(44);
  }
  const back = await page.getByRole('button', { name: 'Retour' }).boundingBox();
  expect(back?.height ?? 0).toBeGreaterThanOrEqual(44);
  expect(back?.width ?? 0).toBeGreaterThanOrEqual(44);
});
