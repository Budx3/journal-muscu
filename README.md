# Journal Muscu

Journal de musculation pour téléphone : une PWA qui fonctionne hors ligne, avec toutes les données stockées sur l'appareil.

## Prérequis

- Node.js LTS, version indiquée dans `.nvmrc` (avec nvm : `nvm use`).
- npm (fourni avec Node).

## Installation

```sh
npm ci
npx playwright install chromium
```

## Commandes

| Commande          | Rôle                                              |
| ----------------- | ------------------------------------------------- |
| `npm run dev`     | Lance l'app en local avec rechargement à chaud    |
| `npm run lint`    | Vérifie le code (ESLint) et la mise en forme      |
| `npm run format`  | Corrige la mise en forme (Prettier)               |
| `npm test`        | Lance les tests unitaires (Vitest)                |
| `npm run build`   | Vérifie les types et construit l'app dans `dist/` |
| `npm run preview` | Sert le build de production en local              |
| `npm run e2e`     | Lance les tests e2e mobiles (Playwright)          |

## Intégration continue

À chaque push et chaque pull request, GitHub Actions lance `npm ci`, le lint, les tests, le build et les tests e2e (`.github/workflows/ci.yml`).
