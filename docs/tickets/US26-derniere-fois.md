# US26 — Afficher la colonne « Dernière fois »

Epic : E3 Entraînement en salle · Feature : F3.2 Saisie · Points : 3
Configuration Claude Code : niveau 2 · Sonnet · medium · plan mode oui
Commande : claude --model sonnet --effort medium --permission-mode plan
Dépend de : US25, US05

## Contexte
Savoir ce qu'on a fait la dernière fois est le premier réflexe en salle pour progresser.

## Objectif
En tant qu'utilisateur, je veux voir sur chaque ligne ce que j'ai fait à la même série la dernière fois, afin de savoir quoi viser.

## Périmètre
- Inclus : colonne « Dernière fois » sur chaque ligne de série.
- Hors périmètre : graphiques de progression (après le MVP).

## Spécifications
- Source : le dernier workout terminé contenant ce mouvement, série de même rang (A4).
- Affichage : « 60 kg × 8 », « PDC × 10 » pour le poids du corps (charge 0), « +10 kg × 6 » pour lesté, « −15 kg × 8 » pour délesté.
- « — » si pas de série de ce rang ou jamais réalisé.
- Seules les séries validées comptent ; l'entraînement en cours est ignoré.

## Critères d'acceptation
- [x] Étant donné un dernier entraînement avec 3 séries de développé couché, alors les lignes 1 à 3 affichent ces séries et la ligne 4 affiche « — ».
- [x] Étant donné un mouvement jamais réalisé, alors toutes les lignes affichent « — ».
- [x] La requête utilise l'index *movementIds.

## Notes techniques
Table workouts (index *movementIds) en lecture. Décision A4.

> **Note du lot 2** : `listWorkoutsByMovement(movementId)` (`src/data/workouts.ts`) utilise déjà l'index `*movementIds` et trie du plus récent au plus ancien. Il inclut l'entraînement en cours : filtrer `status === 'termine'` et les séries `done`.

## Comment tester
- Tests unitaires attendus : sélection du dernier workout et de la série de même rang, formatage par type.
- Test e2e mobile attendu : aucun.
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
