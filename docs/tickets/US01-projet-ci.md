# US01 — Initialiser le projet et la CI

Epic : E0 Socle technique · Feature : F0.1 Projet et CI/CD · Points : 2
Configuration Claude Code : niveau 3 · opusplan · high · plan mode oui
Commande : claude --model opusplan --effort high --permission-mode plan
Dépend de : aucune (B5 fait)

## Contexte
Premier ticket du MVP. Il pose la structure, les conventions et la CI que toutes les autres US vont copier. Une erreur ici se répète 40 fois.

## Objectif
En tant que développeur, je veux un dépôt où lint, tests et build passent en local et en CI à chaque push, afin que chaque ticket suivant soit vérifié automatiquement.

## Périmètre
- Inclus : projet Vite + React + TypeScript strict, arborescence de CLAUDE.md, ESLint + Prettier, Vitest + Testing Library + fake-indexeddb, Playwright en format mobile, workflow GitHub Actions, page d'accueil provisoire, README.
- Hors périmètre : déploiement Pages (US02), PWA (US03), Dexie et Zod (US05), Tailwind et thème (US08), navigation (US07).

## Spécifications
- Node LTS fixé dans .nvmrc, gestionnaire npm.
- Scripts : dev, build, preview, lint, format, test, e2e.
- tsconfig : strict et noUncheckedIndexedAccess.
- Dossiers src/app, src/features/{workout,routines,movements,history,exchange}, src/data, src/ui, src/lib, tests/e2e.
- Page d'accueil provisoire : titre « Entraînement ».
- Playwright : un seul projet, viewport d'un téléphone Android (Pixel 7).
- CI sur push et pull request : npm ci, lint, test, build, e2e.

## Critères d'acceptation
- [x] Sur un clone propre, npm ci puis lint, test et build passent sans erreur.
- [x] npm run e2e ouvre l'app en format mobile et trouve le titre « Entraînement ».
- [ ] Une PR déclenche le workflow ; une erreur de lint volontaire le fait échouer.
- [ ] L'arborescence correspond à CLAUDE.md.
- [ ] Le README donne les prérequis et les commandes.

## Notes techniques
Aucune table Dexie touchée. Pas de dépendance hors de la stack de CLAUDE.md.

## Comment tester
- Tests unitaires attendus : un test de rendu de la page d'accueil.
- Test e2e mobile attendu : ouverture de l'accueil.
- Vérification manuelle sur téléphone : onglet Actions du dépôt, workflow vert sur la PR.

## Questions ouvertes
Aucune.

## Règles de travail
- Tu choisis l'architecture et les outils.
- Demande-moi avant tout choix coûteux ou difficile à défaire : service payant, endroit où sont stockées mes données, accès à des comptes ou à des données sensibles, suppression de fichiers.
- Si ma demande est une mauvaise idée techniquement, dis-le.

## Livraison attendue
À la fin, en plus du résumé, je veux comprendre ce que tu as construit :
1. Un schéma de l'architecture (composants et flux de données), en Mermaid ou en ASCII.
2. Pourquoi ce choix plutôt qu'une alternative, en 3 à 5 lignes.
3. Un concept technique clé à retenir, expliqué depuis les bases, sans jargon non défini.
