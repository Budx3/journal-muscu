# US23 — Démarrer un entraînement depuis une routine

Epic : E3 Entraînement en salle · Feature : F3.1 Démarrer et reprendre · Points : 3
Configuration Claude Code : niveau 2 · Sonnet · medium · plan mode oui
Commande : claude --model sonnet --effort medium --permission-mode plan
Dépend de : US15, US18, US22

## Contexte
Lancer sa routine doit pré-remplir tout l'entraînement.

## Objectif
En tant qu'utilisateur, je veux lancer une routine, afin d'avoir mes exercices et mes séries prévues prêts à remplir.

## Périmètre
- Inclus : bouton Lancer des cartes routines, copie de la routine dans un nouveau workout.
- Hors périmètre : —

## Spécifications
- Copie (pas de lien vivant) : modifier la routine ensuite ne change jamais l'entraînement ni l'historique.
- Chaque série prévue devient une série vide dont les valeurs prévues servent de valeurs grisées (US25). Repos copiés.
- routineId renseigné, nom = nom de la routine.

## Critères d'acceptation
- [ ] Étant donné Push A (3 exercices), quand je lance, alors l'entraînement contient ces 3 exercices avec leurs séries prévues en grisé.
- [ ] Quand je modifie Push A pendant l'entraînement, alors l'entraînement en cours ne change pas.
- [ ] Le workout porte le routineId.
- [ ] (reporté de US13) Étant donné une routine contenant un mouvement désactivé, quand je la lance, alors cet exercice est copié comme les autres.

## Notes techniques
Tables routines (lecture) et workouts (écriture).

> **Note du lot 2** : chaque série prévue devient `{ order, reps: null, load: null, done: false, planned: { reps, load, rpe? } }` : `null` = champ vide, `planned` = valeurs grisées. Démarrer avec `startWorkout({ name, routineId, bodyweightKg, exercises })` (`src/data/workouts.ts`), qui refuse un second entraînement en cours (`WorkoutInProgressError`).

## Comment tester
- Tests unitaires attendus : copie routine → workout.
- Test e2e mobile attendu : lancer Push A.
- Vérification manuelle sur téléphone : —
- Reporté de US13 : test unitaire de copie avec un mouvement désactivé (la routine reste lançable).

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
