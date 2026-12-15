import type { CapacitorConfig } from '@capacitor/cli';

/**
 * App Android (US49) : la même app web, emballée dans une WebView Capacitor.
 * `webDir` reçoit le build de la cible android (`npm run build:android`, mode Vite `android`).
 */
const config: CapacitorConfig = {
  // Identifiant définitif une fois l'app publiée : ne plus jamais le changer.
  appId: 'io.github.budx3.journalmuscu',
  appName: 'Journal Muscu',
  webDir: 'dist-android',
};

export default config;
