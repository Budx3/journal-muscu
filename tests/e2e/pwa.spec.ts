import { expect, test, type Page } from '@playwright/test';

const HEADING = { level: 1, name: 'Entraînement' } as const;

/** Attend que le service worker soit actif et contrôle la page (precache terminé). */
async function waitForServiceWorker(page: Page) {
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  if (!(await page.evaluate(() => !!navigator.serviceWorker.controller))) {
    await page.reload();
  }
  await expect.poll(() => page.evaluate(() => !!navigator.serviceWorker.controller)).toBe(true);
}

test('expose un manifeste installable sous /journal-muscu/', async ({ page, request }) => {
  await page.goto('./');
  const href = await page.locator('link[rel="manifest"]').getAttribute('href');
  expect(href).toBeTruthy();

  const response = await request.get(new URL(href ?? '', page.url()).href);
  expect(response.ok()).toBe(true);
  const manifest = await response.json();

  expect(manifest).toMatchObject({
    name: 'Journal Muscu',
    display: 'standalone',
    orientation: 'portrait',
    start_url: '/journal-muscu/',
    scope: '/journal-muscu/',
  });
  const sizes = (manifest.icons as { sizes: string }[]).map((icon) => icon.sizes);
  expect(sizes).toEqual(expect.arrayContaining(['192x192', '512x512']));

  for (const icon of manifest.icons as { src: string }[]) {
    const iconResponse = await request.get(new URL(icon.src, response.url()).href);
    expect(iconResponse.ok()).toBe(true);
    expect(iconResponse.headers()['content-type']).toContain('image/png');
  }
});

test('enregistre un service worker dont la portée est /journal-muscu/', async ({ page }) => {
  await page.goto('./');
  const scope = await page.evaluate(async () => (await navigator.serviceWorker.ready).scope);
  expect(new URL(scope).pathname).toBe('/journal-muscu/');
});

test("s'ouvre complètement hors ligne une fois installée", async ({ page, context }) => {
  await page.goto('./');
  await waitForServiceWorker(page);

  await context.setOffline(true);
  await page.reload();
  await expect(page.getByRole('heading', HEADING)).toBeVisible();
  await context.setOffline(false);
});
