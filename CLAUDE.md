# Journal Muscu — consignes pour Claude Code

PWA de journal de musculation, utilisée sur téléphone Android, hors ligne. Toutes les données restent sur le téléphone (IndexedDB). Aucun serveur.
La même base de code est aussi emballée en app Android avec Capacitor (epic E6, `docs/strategie-native.md`).

## Stack

- Vite + React + TypeScript strict (`strict`, `noUncheckedIndexedAccess`), npm, Node LTS (`.nvmrc`).
- ESLint + Prettier.
- Vitest + Testing Library + fake-indexeddb pour les tests unitaires.
- Playwright pour les e2e, un seul projet au format téléphone (Pixel 7).
- vite-plugin-pwa (Workbox) pour le hors ligne et les mises à jour.
- Dexie + Zod pour la base locale (US05), Tailwind pour le thème (US08), routage en mode hash (US07).
- Hébergement : GitHub Pages sous `/journal-muscu/`.
- Capacitor 8 (core, cli, android ; plugins app, filesystem, share) pour l'app Android : projet `android/` commité, APK construit par la CI (Java 21). Détection de la plateforme : `Capacitor.isNativePlatform()`, uniquement dans `src/platform`.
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
src/platform            fonctions de l'appareil (web ou natif) : seul endroit qui parle à Capacitor
android                 projet Android Capacitor (commité ; build/ et .gradle/ ignorés)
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
- `npm run build:android` : build de la cible app (mode Vite `android`, dans `dist-android/`, sans service worker) puis `cap sync android`.
- `npm run android:apk` : APK debug via Gradle (`android/app/build/outputs/apk/debug/app-debug.apk`) ; nécessite Java 21 et le SDK Android, sinon passer par la CI.
- `npm run android:assets` : régénère l'icône et l'écran de démarrage Android depuis `assets/logo.png` (résultat commité dans `android/`).

## Règles

- Les chemins d'assets restent relatifs au chemin de base Vite : jamais de `/` absolu en dur.
- Aucune requête réseau à l'exécution : tout est dans le build.
- Le service worker ne s'enregistre que sur le web, jamais dans l'app native.
- Un ticket = un commit « USxx : titre du ticket ». Cocher dans le ticket les critères couverts par un test.
