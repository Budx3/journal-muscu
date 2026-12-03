# US22 — Démarrer un entraînement libre

Epic : E3 Entraînement en salle · Feature : F3.1 Démarrer et reprendre · Points : 2
Configuration Claude Code : niveau 1 · Sonnet · low · plan mode non
Commande : claude --model sonnet --effort low
Dépend de : US07, US05, US20

## Contexte
Tous les entraînements ne suivent pas une routine.

## Objectif
En tant qu'utilisateur, je veux démarrer un entraînement vide et ajouter mes exercices au fil de l'eau, afin de m'entraîner librement.

## Périmètre
- Inclus : bouton « Démarrer un entraînement libre », création du workout en_cours, écran d'entraînement vide avec « + Ajouter un exercice ».
- Hors périmètre : poids de corps (US42), chrono (US30).

## Spécifications
- Nom : « Entraînement libre ». Statut en_cours, startedAt = maintenant.
- Message « Entraînement libre : ajoute ton premier exercice. »
- Un seul entraînement en cours (US24).

## Critères d'acceptation
- [ ] Quand j'appuie sur « Démarrer un entraînement libre », alors un workout en_cours est créé et l'écran d'entraînement s'ouvre.
- [ ] Le bouton « + Ajouter un exercice » ouvre le sélecteur.
- [ ] L'entraînement créé a pour début l'heure actuelle et apparaît dans la carte « En cours » de l'accueil.
- [ ] Étant donné un entraînement libre juste démarré, quand je ferme l'app puis la rouvre, alors il est toujours là (écrit en base, pas gardé en mémoire).

## Notes techniques
src/features/workout. Table workouts.

> **Note du lot 2** : créer l'entraînement avec `startWorkout({ name: 'Entraînement libre', bodyweightKg })` (`src/data/workouts.ts`). La règle « un seul en cours » (A5) est appliquée par ce dépôt, qui lève `WorkoutInProgressError` si un entraînement est déjà en cours. Ne pas écrire directement dans `db.workouts`.

> **Note du lot 3** : la route `/entrainement` existe, avec son en-tête (flèche + Réglages). Démarrer : `navigate('/entrainement')`. `UpdatePrompt` sait déjà qu'on est sur l'écran d'entraînement (`src/app/App.tsx`) : rien à brancher pour masquer le bandeau de mise à jour. Si aucun entraînement n'est en cours sur `/entrainement` (adresse tapée), `replace('/')`.

## Comment tester
- Tests unitaires attendus : création du workout.
- Test e2e mobile attendu : démarrage d'un entraînement libre.
- Vérification manuelle sur téléphone : —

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
