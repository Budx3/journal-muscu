/// <reference types="vitest/config" />
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { VitePWA } from 'vite-plugin-pwa';

/** Sous-chemin GitHub Pages : https://<pseudo>.github.io/journal-muscu/ */
const PROD_BASE = '/journal-muscu/';

export default defineConfig(({ command, isPreview }) => {
  // En local (dev) l'app est servie à la racine ; le build et `vite preview` sous le sous-chemin Pages.
  // (`vite preview` tourne avec command === 'serve' : il faut tester isPreview.)
  const base = command === 'build' || isPreview ? PROD_BASE : '/';

  return {
    base,
    plugins: [
      react(),
      tailwindcss(),
      VitePWA({
        // Mode « prompt » : la nouvelle version attend l'accord de l'utilisateur (bandeau, US04).
        registerType: 'prompt',
        injectRegister: false,
        includeAssets: ['apple-touch-icon.png'],
        manifest: {
          name: 'Journal Muscu',
          short_name: 'Journal Muscu',
          description: 'Journal de musculation hors ligne',
          lang: 'fr',
          start_url: base,
          scope: base,
          display: 'standalone',
          orientation: 'portrait',
          background_color: '#f5f5f4',
          theme_color: '#292524',
          icons: [
            { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
            { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
            { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
          ],
        },
        workbox: {
          // Precache de tout le build : en mode avion, l'app s'ouvre complètement.
          globPatterns: ['**/*.{js,css,html,json,png,svg,ico,webmanifest,woff2}'],
          navigateFallback: 'index.html',
          cleanupOutdatedCaches: true,
        },
      }),
    ],
    test: {
      globals: true,
      environment: 'jsdom',
      setupFiles: ['./src/test/setup.ts'],
      include: ['src/**/*.test.{ts,tsx}'],
    },
  };
});
