# US33 — Lister les entraînements passés

Epic : E4 Historique · Feature : F4.1 Consulter · Points : 2
Configuration Claude Code : niveau 1 · Sonnet · low · plan mode non
Commande : claude --model sonnet --effort low
Dépend de : US31, US07

## Contexte
L'historique est accessible depuis l'icône de l'accueil.

## Objectif
En tant qu'utilisateur, je veux voir la liste de mes entraînements, afin de retrouver ce que j'ai fait.

## Périmètre
- Inclus : écran Historique : nom, date, durée, nombre de séries ; « Dernier entraînement » sur l'accueil.
- Hors périmètre : filtres et recherche (après le MVP).

## Spécifications
- Du plus récent au plus ancien. Seuls les workouts terminés.
- Date courte (« 28 nov. »), durée « 58 min » ou « 1 h 05 ».
- État vide : « Aucun entraînement enregistré ».
- Écran de référence : docs/prototype.dc.html, écran « Historique ».

## Critères d'acceptation
- [x] Étant donné 3 entraînements, alors ils s'affichent du plus récent au plus ancien.
- [x] L'entraînement en cours n'apparaît pas.
- [x] L'accueil affiche le dernier entraînement.

## Notes techniques
Table workouts (index startedAt).

> **Note du lot 3** : remplacer la page provisoire de `historique` dans `RoutePage` (`src/app/pages.tsx`). Lignes : `ListRow` (date en titre, durée en description) vers `'#' + buildPath('/historique/:id', { id })`. État vide : `EmptyState`.

## Comment tester
- Tests unitaires attendus : formatage date et durée, tri.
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
