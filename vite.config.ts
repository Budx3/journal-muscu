/// <reference types="vitest/config" />
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

/** Sous-chemin GitHub Pages : https://<pseudo>.github.io/journal-muscu/ */
const PROD_BASE = '/journal-muscu/';

export default defineConfig(({ command, isPreview }) => ({
  // En local (dev) l'app est servie à la racine ; le build et `vite preview` sous le sous-chemin Pages.
  // (`vite preview` tourne avec command === 'serve' : il faut tester isPreview.)
  base: command === 'build' || isPreview ? PROD_BASE : '/',
  plugins: [react()],
  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
    include: ['src/**/*.test.{ts,tsx}'],
  },
}));
