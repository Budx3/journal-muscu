# Journal Muscu — consignes pour Claude Code

PWA de journal de musculation, utilisée sur téléphone Android, hors ligne. Toutes les données restent sur le téléphone (IndexedDB). Aucun serveur.

## Stack

- Vite + React + TypeScript strict (`strict`, `noUncheckedIndexedAccess`), npm, Node LTS (`.nvmrc`).
- ESLint + Prettier.
- Vitest + Testing Library + fake-indexeddb pour les tests unitaires.
- Playwright pour les e2e, un seul projet au format téléphone (Pixel 7).
- vite-plugin-pwa (Workbox) pour le hors ligne et les mises à jour.
- Dexie + Zod pour la base locale (US05), Tailwind pour le thème (US08), routage en mode hash (US07).
- Hébergement : GitHub Pages sous `/journal-muscu/`.
- Pas de dépendance hors de cette liste sans accord.

## Arborescence

```
src/app                 coquille de l'app : point d'entrée, pages globales, bandeaux
src/features/workout    entraînement en cours
src/features/routines   routines
src/features/movements  bibliothèque de mouvements
src/features/history    historique
src/features/exchange   export / import (échange avec Claude)
src/data                base locale, schémas, migrations
src/ui                  composants partagés
src/lib                 utilitaires purs
tests/e2e               tests Playwright
docs/tickets            tickets du MVP
```

Les tests unitaires sont placés à côté du code (`*.test.ts(x)`).

## Commandes

- `npm run dev` : serveur de développement.
- `npm run lint` : ESLint + vérification Prettier. `npm run format` corrige la mise en forme.
- `npm test` : tests unitaires.
- `npm run build` : vérification des types + build de production.
- `npm run e2e` : tests Playwright contre le build de production (lancer `npm run build` avant).

## Règles

- Les chemins d'assets restent relatifs au chemin de base Vite : jamais de `/` absolu en dur.
- Aucune requête réseau à l'exécution : tout est dans le build.
- Un ticket = un commit « USxx : titre du ticket ». Cocher dans le ticket les critères couverts par un test.
