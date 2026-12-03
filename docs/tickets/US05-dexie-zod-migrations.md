# US05 — Créer la base locale, les schémas et les migrations

Epic : E0 Socle technique · Feature : F0.3 Données locales · Points : 5
Configuration Claude Code : niveau 4 · Opus · xhigh · plan mode oui + review à froid
Commande : claude --model opus --effort xhigh --permission-mode plan
Dépend de : US01

## Contexte
Le schéma de données vivra avec les données réelles de l'utilisateur. Toute erreur se paie plus tard par une migration. Le contrat JSON v1 (B4) et les arbitrages B1, B2, B3, A1 sont fixés.

## Objectif
En tant que développeur, je veux une base Dexie typée et validée par Zod, versionnée avec migrations, afin que toutes les features lisent et écrivent les mêmes données de façon sûre.

## Périmètre
- Inclus : tables movements, routines, workouts, settings ; schémas Zod ; fonctions d'accès (dépôts) ; mécanisme de migration ; tests.
- Hors périmètre : écrans (E1 à E4), import et export (US37, US40), bibliothèque initiale (US43).

## Spécifications
- movements : id, key (unique), name, primaryMuscle, secondaryMuscles[], type, image (Blob, optionnel), setupNotes, notes, archived, createdAt, updatedAt.
- routines : id, name, exercises[{ movementId, order, restSec, plannedSets[{ reps, load, rpe? }] }], createdAt, updatedAt.
- workouts : id, name, status (en_cours | termine), startedAt, endedAt, routineId?, bodyweightKg?, exercises[{ movementId, order, restSec, note, sets[{ order, reps, load, rpe?, done }] }] ; index multiple *movementIds.
- settings : lastExportAt, unité (kg), bodyweightKg.
- Listes fermées en codes stables : muscles pectoraux, dos, epaules, biceps, triceps, quadriceps, ischios, fessiers, mollets, abdos ; types poids_libre, poids_du_corps, leste, deleste.
- Contraintes : charges et poids en kg décimales ≥ 0 ; reps entières ≥ 0 ; RPE optionnel de 1 à 10 par pas de 0,5 (B1) ; repos 0 à 600 s ; pas de tempo (B3).
- Clé de mouvement : minuscules, chiffres, tirets, sans accent, générée depuis le nom à la création, jamais modifiée ; en cas de collision, suffixe -2, -3…
- Un seul workout au statut en_cours à la fois (A5) : l'écriture d'un second est refusée.
- Toute évolution du schéma = nouvelle version Dexie + migration + test.

## Critères d'acceptation
- [x] Étant donné une base vide, quand l'app démarre, alors les 4 tables existent en version 1.
- [x] Étant donné un objet invalide (RPE 11, reps décimales, type inconnu), quand on l'écrit, alors l'écriture est refusée avec une erreur Zod lisible.
- [x] Étant donné deux mouvements « Développé couché », alors les clés sont developpe-couche et developpe-couche-2.
- [x] Étant donné un workout en_cours, quand on en crée un second, alors l'écriture est refusée.
- [x] Une migration de test v1 → v2 conserve toutes les données existantes.
- [x] La requête « workouts contenant le mouvement X » utilise l'index *movementIds.

## Notes techniques
src/data (db.ts, schemas.ts, migrations, dépôts). Décisions : B1, B2, B3, B4, A1, A5. Le contrat JSON (US37, US40) réutilisera ces schémas Zod.

> **Note du lot 2** : décision prise avec l'utilisateur au lancement du lot. Une série d'entraînement est `{ order, reps, load, rpe?, done, planned? }`. `reps` et `load` valent `null` tant que la série n'est pas saisie ; une série validée (`done`) a toujours `reps` et `load`. `planned` garde les valeurs grisées `{ reps, load, rpe? }` (US23, US25).
>
> Code : `src/data` (schemas.ts, db.ts, writeGuard.ts, migrations.ts, dépôts movements.ts, routines.ts, workouts.ts, settings.ts) et `src/lib/movementKey.ts`. Les écrans passent par les dépôts, pas par les tables.
>
> Revue à froid (corrigé) : la base réessaie de s'ouvrir puis affiche un bandeau (`DatabaseBanner`) si elle échoue ; un ancien code se ferme et demande de recharger quand une version plus récente a migré la base ; l'index unique `&inProgressLock` fait respecter « un seul en cours » par IndexedDB ; un entraînement terminé ne garde que des séries validées.

## Comment tester
- Tests unitaires attendus : validation de chaque schéma (cas valides et invalides), génération de clé, règle d'un seul en cours, migration v1 → v2, requête par mouvement.
- Test e2e mobile attendu : aucun (pas d'écran).
- Vérification manuelle sur téléphone : DevTools Chrome › Application › IndexedDB : tables et index présents.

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
