# US43 — Charger la bibliothèque initiale au premier lancement

Epic : E1 Bibliothèque de mouvements · Feature : F1.1 Liste et bibliothèque initiale · Points : 2
Configuration Claude Code : niveau 2 · Sonnet · medium · plan mode oui
Commande : claude --model sonnet --effort medium --permission-mode plan
Dépend de : US05

## Contexte
Sans mouvements, l'app est inutilisable au premier lancement (N2). La bibliothèque est un fichier au format du contrat JSON v1.

## Objectif
En tant qu'utilisateur, je veux trouver une bibliothèque d'une trentaine de mouvements dès le premier lancement, afin de commencer à m'entraîner tout de suite.

## Périmètre
- Inclus : fichier public/bibliotheque-initiale.json au format du contrat v1 (movements seulement), chargement si la table movements est vide.
- Hors périmètre : import manuel (US40).

## Spécifications
- Chargement uniquement si la table movements est vide ; jamais de doublon au relancement.
- Le fichier est validé par les mêmes schémas Zod que l'import.
- Au moins 30 mouvements couvrant les 10 muscles et les 4 types.
- Le fichier est inclus dans le precache (fonctionne hors ligne).

## Critères d'acceptation
- [ ] Étant donné une base vide, quand j'ouvre l'app, alors au moins 30 mouvements sont présents.
- [ ] Étant donné une base avec des mouvements, quand je relance, alors rien n'est ajouté.
- [ ] Étant donné un fichier invalide, alors l'app démarre quand même et journalise l'erreur.
- [ ] Chacun des 10 muscles a au moins un mouvement.

## Notes techniques
src/data (amorçage), public/. Table movements en écriture.

> **Note du lot 2** : si le fichier fournit les clés, écrire les mouvements dans une transaction avec `db.movements.bulkAdd()`, ids et dates générés par `newId()` / `nowIso()` (`src/lib/ids.ts`) : le garde valide chaque mouvement et l'index unique refuse une clé en double. Sinon, `createMovement()` (`src/data/movements.ts`) génère la clé depuis le nom.

## Comment tester
- Tests unitaires attendus : chargement si vide, pas de rechargement, fichier valide contre le schéma.
- Test e2e mobile attendu : premier lancement : la liste des mouvements n'est pas vide.
- Vérification manuelle sur téléphone : premier lancement sur le téléphone.

## Questions ouvertes
La liste exacte des mouvements est générée avec Claude et relue par l'utilisateur avant le merge.

## Règles de travail
- Tu choisis l'architecture et les outils.
- Demande-moi avant tout choix coûteux ou difficile à défaire : service payant, endroit où sont stockées mes données, accès à des comptes ou à des données sensibles, suppression de fichiers.
- Si ma demande est une mauvaise idée techniquement, dis-le.

## Livraison attendue
À la fin, en plus du résumé, je veux comprendre ce que tu as construit :
1. Un schéma de l'architecture (composants et flux de données), en Mermaid ou en ASCII.
2. Pourquoi ce choix plutôt qu'une alternative, en 3 à 5 lignes.
3. Un concept technique clé à retenir, expliqué depuis les bases, sans jargon non défini.
