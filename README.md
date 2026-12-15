# Journal Muscu

Journal de musculation pour téléphone : une PWA qui fonctionne hors ligne, avec toutes les données stockées sur l'appareil.

**App en ligne : https://budx3.github.io/journal-muscu/**

## Prérequis

- Node.js LTS, version indiquée dans `.nvmrc` (avec nvm : `nvm use`).
- npm (fourni avec Node).

## Installation

```sh
npm ci
npx playwright install chromium
```

## Commandes

| Commande                | Rôle                                                       |
| ----------------------- | ---------------------------------------------------------- |
| `npm run dev`           | Lance l'app en local avec rechargement à chaud             |
| `npm run lint`          | Vérifie le code (ESLint) et la mise en forme               |
| `npm run format`        | Corrige la mise en forme (Prettier)                        |
| `npm test`              | Lance les tests unitaires (Vitest)                         |
| `npm run build`         | Vérifie les types et construit l'app dans `dist/`          |
| `npm run preview`       | Sert le build de production en local                       |
| `npm run e2e`           | Lance les tests e2e mobiles (Playwright)                   |
| `npm run build:android` | Construit la cible app Android et la copie dans `android/` |
| `npm run android:apk`   | Construit l'APK debug (Java 21 et SDK Android requis)      |

Les tests e2e tournent contre le build de production servi sous `/journal-muscu/` : lancer `npm run build` avant `npm run e2e`.

## Intégration continue et déploiement

À chaque push et chaque pull request, GitHub Actions lance `npm ci`, le lint, les tests, le build et les tests e2e (`.github/workflows/ci.yml`).

Sur un push vers `main`, si tout est vert, le build est publié sur GitHub Pages. Si la CI est rouge, rien n'est déployé. Aucun secret n'est nécessaire.

En local, l'app est servie à la racine (`/`) ; en production, sous `/journal-muscu/`.

## Hors ligne et installation

Le build contient un service worker (vite-plugin-pwa / Workbox) qui met en cache tous les fichiers de l'app : une fois ouverte une première fois, elle fonctionne en mode avion. Le service worker n'est pas actif en `npm run dev` ; pour le tester en local : `npm run build` puis `npm run preview`.

Les icônes de `public/` sont générées par `node scripts/generate-icons.mjs`.

## App Android (Capacitor)

La même app est emballée en app Android avec Capacitor ([stratégie](docs/strategie-native.md)). Le projet Android est dans `android/`.

- Build : `npm run build:android` (mode Vite `android`, sortie `dist-android/`, servie à la racine de la WebView, sans service worker), puis `npm run android:apk`.
- Icône et écran de démarrage : image source `assets/logo.png` (dessin clair sur fond transparent, 1024 px). Pour les changer, remplacer ce fichier puis lancer `npm run android:assets` et commiter les fichiers régénérés dans `android/`.
- Le bouton ou geste retour d'Android suit la navigation de l'app ; sur l'accueil, il met l'app en arrière-plan sans la fermer.
- La CI construit l'APK debug à chaque push et pull request : job « APK Android (debug) », artefact `app-debug-apk`.

### Installer l'APK de test sur le téléphone

1. Sur GitHub, onglet Actions, ouvrir le dernier run vert, télécharger l'artefact `app-debug-apk` (un zip contenant `app-debug.apk`) et copier l'APK sur le téléphone.
2. Samsung : désactiver temporairement Auto Blocker (Réglages › Sécurité et confidentialité › Auto Blocker), sinon l'installation hors store est refusée.
3. Ouvrir l'APK depuis Mes fichiers, autoriser l'installation pour cette app, installer.
4. Réactiver Auto Blocker.

L'APK debug et la PWA sont deux apps distinctes : leurs données ne sont pas partagées. Pour déboguer : `chrome://inspect` sur l'ordinateur, téléphone branché en USB avec le débogage USB activé.
