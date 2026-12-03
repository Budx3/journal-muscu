import { expect, test, type Locator, type Page } from '@playwright/test';

const DB_NAME = 'journal-muscu';

/**
 * Attend la bibliothèque initiale (US43), puis écrit une routine avec les `count` premiers
 * mouvements actifs, par ordre alphabétique. Renvoie leurs noms, dans l'ordre de la routine.
 */
async function seedRoutine(page: Page, count: number): Promise<string[]> {
  await page.goto('./');
  await expect(page.getByText('Aucune routine enregistrée')).toBeVisible();
  const names = await page.evaluate(
    ({ database, count }) =>
      new Promise<string[]>((resolve, reject) => {
        const open = indexedDB.open(database);
        open.onerror = () => reject(open.error);
        open.onsuccess = () => {
          const connection = open.result;
          const read = connection.transaction('movements').objectStore('movements').getAll();
          read.onerror = () => reject(read.error);
          read.onsuccess = () => {
            const movements = (read.result as { id: string; name: string; archived: boolean }[])
              .filter((movement) => !movement.archived)
              .sort((a, b) => a.name.localeCompare(b.name))
              .slice(0, count);
            const date = new Date(Date.UTC(2026, 10, 1)).toISOString();
            const tx = connection.transaction('routines', 'readwrite');
            tx.onerror = () => reject(tx.error);
            tx.oncomplete = () => {
              connection.close();
              resolve(movements.map((movement) => movement.name));
            };
            tx.objectStore('routines').put({
              id: crypto.randomUUID(),
              name: 'Push A',
              exercises: movements.map((movement, order) => ({
                movementId: movement.id,
                order,
                restSec: 120,
                plannedSets: [{ load: 60, reps: 8 }],
              })),
              createdAt: date,
              updatedAt: date,
            });
          };
        };
      }),
    { database: DB_NAME, count },
  );
  await page.reload();
  return names;
}

async function openEditor(page: Page): Promise<void> {
  await page.getByRole('button', { name: 'Options de Push A' }).tap();
  await page.getByRole('button', { name: 'Éditer' }).tap();
  await expect(page.getByRole('textbox', { name: 'Nom de la routine' })).toHaveValue('Push A');
}

const titles = (page: Page) =>
  page.getByRole('list', { name: 'Exercices de la routine' }).getByRole('heading', { level: 3 });

async function center(locator: Locator): Promise<{ x: number; y: number }> {
  const box = await locator.boundingBox();
  if (!box) throw new Error('Élément invisible');
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
}

/**
 * Glisse un doigt de `from` à `to` (coordonnées dans l'écran), en plusieurs étapes, par le
 * protocole de Chromium : Playwright sait taper, pas glisser au doigt.
 */
async function touchDrag(
  page: Page,
  from: { x: number; y: number },
  to: { x: number; y: number },
): Promise<void> {
  const cdp = await page.context().newCDPSession(page);
  const touch = (type: 'touchStart' | 'touchMove' | 'touchEnd', x: number, y: number) =>
    cdp.send('Input.dispatchTouchEvent', {
      type,
      touchPoints: type === 'touchEnd' ? [] : [{ x: Math.round(x), y: Math.round(y) }],
    });
  await touch('touchStart', from.x, from.y);
  const steps = 12;
  for (let step = 1; step <= steps; step += 1) {
    await touch(
      'touchMove',
      from.x + ((to.x - from.x) * step) / steps,
      from.y + ((to.y - from.y) * step) / steps,
    );
  }
  // Doigt immobile avant de le lever, comme au dépôt d'une carte : pas d'élan (« fling »).
  await page.waitForTimeout(150);
  await touch('touchMove', to.x, to.y);
  await touch('touchEnd', to.x, to.y);
  await cdp.detach();
}

test.describe('Réordonner une routine (US17)', () => {
  test('glisser au doigt le 3e exercice en tête, puis enregistrer', async ({ page }) => {
    const [a, b, c] = await seedRoutine(page, 3);
    await openEditor(page);
    await expect(titles(page)).toHaveText([`1. ${a}`, `2. ${b}`, `3. ${c}`]);

    const handles = page.getByTestId('poignee');
    const start = await center(handles.nth(2));
    const firstCard = await titles(page).first().boundingBox();
    if (!firstCard) throw new Error('Carte invisible');
    await touchDrag(page, start, { x: start.x, y: firstCard.y - 10 });

    await expect(titles(page)).toHaveText([`1. ${c}`, `2. ${a}`, `3. ${b}`]);

    // L'ordre est conservé après enregistrement (US19).
    await page.getByRole('button', { name: 'Enregistrer cette routine' }).tap();
    await expect(page.getByText('Routine « Push A » enregistrée')).toBeVisible();
    await page.reload();
    await openEditor(page);
    await expect(titles(page)).toHaveText([`1. ${c}`, `2. ${a}`, `3. ${b}`]);
  });

  test('faire défiler en touchant une carte hors de la poignée ne déplace rien', async ({
    page,
  }) => {
    const names = await seedRoutine(page, 14);
    await openEditor(page);
    const expected = names.map((name, index) => `${index + 1}. ${name}`);
    await expect(titles(page)).toHaveText(expected);

    const start = await center(titles(page).nth(4));
    await touchDrag(page, start, { x: start.x, y: start.y - 300 });

    await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(100);
    await expect(titles(page)).toHaveText(expected);
  });

  test('glisser à la souris le 1er exercice en dernier', async ({ page }) => {
    const [a, b, c] = await seedRoutine(page, 3);
    await openEditor(page);
    const start = await center(page.getByTestId('poignee').first());
    const lastCard = await titles(page).last().boundingBox();
    if (!lastCard) throw new Error('Carte invisible');
    await page.mouse.move(start.x, start.y);
    await page.mouse.down();
    await page.mouse.move(start.x, lastCard.y + lastCard.height + 20, { steps: 10 });
    await page.mouse.up();

    await expect(titles(page)).toHaveText([`1. ${b}`, `2. ${c}`, `3. ${a}`]);
  });
});
