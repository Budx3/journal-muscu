# US49 — Emballer l'app dans Capacitor et produire un APK en CI

Epic : E6 App native Android · Feature : F6.1 Socle natif · Points : 5
Après le MVP : hors des 43 tickets et des 15 lots.
Configuration Claude Code : niveau 3 · opusplan · high · plan mode oui
Commande : claude --model opusplan --effort high --permission-mode plan
Dépend de : US02, US03, US32

## Contexte
La PWA ne peut pas sonner ni notifier quand l'écran est verrouillé : Android gèle le JavaScript après environ 1 min en arrière-plan (constaté sur le Samsung A35, voir docs/strategie-native.md). On passe à une app Android via Capacitor, en gardant 95 % du code React. Ce ticket pose le socle : même app qu'aujourd'hui, mais installée comme une vraie app. Aucune fonction native nouvelle ici.

## Objectif
En tant qu'utilisateur, je veux installer l'app sur mon téléphone à partir d'un APK construit par la CI, et retrouver exactement la même app que la PWA, afin de préparer les fonctions natives (minuteur sur écran verrouillé).

## Périmètre
- Inclus : Capacitor 8 (core, cli, android), projet android/ généré et commité, configuration Vite pour les deux cibles (GitHub Pages et app), désactivation du service worker dans l'app native, scripts npm, job CI qui construit un APK debug et le joint au run, mise à jour de CLAUDE.md et du README.
- Hors périmètre : couche src/platform (US50), bouton retour et icône (US51), export et import de fichiers en natif (US52), signature et releases (US53), minuteur natif (lot C).

## Spécifications
- Une seule base de code, deux cibles :
  - web : build actuel, déployé sur GitHub Pages sous /journal-muscu/, inchangé ;
  - android : build avec un chemin de base adapté à la WebView Capacitor, copié dans android/ par `npx cap sync android`.
  Le choix du mécanisme (mode Vite, variable d'environnement…) est à justifier dans le plan.
- Le service worker de vite-plugin-pwa ne doit pas s'enregistrer dans l'app native : il servirait d'anciens fichiers après une mise à jour de l'APK. Il reste actif sur la cible web.
- Le dossier android/ est commité : il recevra du code Kotlin au lot C. Exclure seulement ce que Gradle régénère (build/, .gradle/, local.properties…).
- Scripts npm : `build:android` (build web pour la cible app + cap sync), `android:apk` (APK debug via Gradle).
- CI : nouveau job sur push et pull request, après le job web existant. Node 22, Java 21 (temurin), SDK Android déjà présent sur ubuntu-latest. Il produit `app-debug.apk` en artefact du run. Leçons du spike : ne pas utiliser android-actions/setup-android (il casse), utiliser les actions en v5.
- Identifiant de l'app (appId) et nom affiché : voir Questions ouvertes. L'appId ne pourra plus jamais changer une fois l'app publiée.

## Critères d'acceptation
- [ ] Sur un clone propre, `npm ci` puis `npm run build:android` puis `npm run android:apk` produisent un APK, sur le poste et en CI.
- [ ] L'APK installé sur le Samsung A35 affiche l'accueil « Entraînement » et tous les parcours existants fonctionnent comme dans la PWA.
- [x] Dans l'app native, aucun service worker n'est enregistré (vérifiable avec chrome://inspect › Application).
- [x] Le déploiement GitHub Pages fonctionne toujours, service worker compris.
- [ ] Les jobs lint, test, build et e2e existants restent verts ; le job Android est vert et publie l'APK en artefact.
- [ ] CLAUDE.md mentionne Capacitor dans la stack, le dossier android/ dans la structure et les nouvelles commandes ; le README explique comment installer l'APK de test.

## Notes techniques
Dossiers : racine (capacitor.config.ts, vite.config.ts, package.json), android/, .github/workflows/, src/app (enregistrement du service worker). Aucune table Dexie touchée.
Détection de la plateforme : `Capacitor.isNativePlatform()`.
Référence : docs/strategie-native.md (architecture, résultats du spike).

## Comment tester
- Tests unitaires : l'enregistrement du service worker est appelé sur le web et pas en natif (plateforme simulée).
- Test e2e mobile : inchangé, il doit rester vert sur la cible web.
- Vérification manuelle sur téléphone : installer l'APK du dernier run CI (désactiver Auto Blocker le temps de l'installation), parcourir accueil, entraînement, historique, réglages.

## Questions ouvertes
- appId : proposition `io.github.budx3.journalmuscu`. Romain doit le valider avant l'implémentation. Il est définitif.
- Nom affiché sous l'icône : proposition « Journal Muscu ».

## Règles de travail
- Tu choisis l'architecture et les outils.
- Demande-moi avant tout choix coûteux ou difficile à défaire : service payant, endroit où sont stockées mes données, accès à des comptes ou à des données sensibles, suppression de fichiers.
- Si ma demande est une mauvaise idée techniquement, dis-le.

## Livraison attendue
À la fin, en plus du résumé, je veux comprendre ce que tu as construit :
1. Un schéma de l'architecture (composants et flux de données), en Mermaid ou en ASCII.
2. Pourquoi ce choix plutôt qu'une alternative, en 3 à 5 lignes.
3. Un concept technique clé à retenir, expliqué depuis les bases, sans jargon non défini.
