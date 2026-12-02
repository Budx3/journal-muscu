import { defineConfig, devices } from '@playwright/test';

const PORT = 4173;
// Les e2e tournent contre le build de production, servi sous le même sous-chemin que GitHub Pages.
const BASE_URL = `http://localhost:${PORT}/journal-muscu/`;

export default defineConfig({
  testDir: './tests/e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? 'github' : 'list',
  use: {
    baseURL: BASE_URL,
    trace: 'on-first-retry',
  },
  projects: [{ name: 'Pixel 7', use: { ...devices['Pixel 7'] } }],
  webServer: {
    // Nécessite un `npm run build` préalable (fait par la CI juste avant).
    command: `npm run preview -- --port ${PORT} --strictPort`,
    url: BASE_URL,
    reuseExistingServer: !process.env.CI,
  },
});
