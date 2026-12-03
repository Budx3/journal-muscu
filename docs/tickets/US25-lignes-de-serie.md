# US25 — Saisir et valider les séries

Epic : E3 Entraînement en salle · Feature : F3.2 Saisie · Points : 8
Configuration Claude Code : niveau 3 · opusplan · high · plan mode oui
Commande : claude --model opusplan --effort high --permission-mode plan
Dépend de : US22 (la ligne de série naît ici ; US18 et US23 la réutilisent)

## Contexte
Cœur de l'usage en salle : saisir vite, avec le moins d'appuis possible. Les valeurs prévues apparaissent en grisé et sont reprises à la validation, sauf le RPE (B1).

## Objectif
En tant qu'utilisateur, je veux saisir charge, reps et RPE pour chaque série et la valider d'un appui, afin de noter mon entraînement sans effort.

## Périmètre
- Inclus : carte d'exercice : lignes (#, Dernière fois, Kg, Reps, RPE, ✓, ×), ajout et suppression de série, validation et annulation.
- Hors périmètre : colonne Dernière fois (US26), note (US27), minuteur (US28), réglage du repos (US29).

## Spécifications
- Champs vides par défaut, avec en placeholder gris la valeur prévue (routine) ou 0. RPE : placeholder « — ».
- Valider (✓) une série : les champs Kg et Reps vides reprennent la valeur grisée ; le RPE vide reste vide (B1). La ligne passe en état validé (✓ bleu).
- Un second appui sur ✓ annule la validation (les valeurs restent).
- « + Ajouter une série » : nouvelle ligne dont les valeurs grisées sont celles de la ligne précédente.
- × supprime la série (sans confirmation si non validée, avec confirmation si validée).
- Clavier numérique : décimal pour Kg et RPE, entier pour Reps. Kg ≥ 0, reps entières ≥ 0, RPE 1 à 10 par 0,5.
- Lest et assistance saisis dans Kg, toujours positifs (B2).
- Écran de référence : docs/prototype.dc.html, écran « Entraînement ».

## Critères d'acceptation
- [x] Étant donné une série prévue 8 × 60 kg, quand je valide sans rien saisir, alors la série enregistrée vaut 60 kg × 8 et RPE vide.
- [x] Étant donné 62,5 saisi en Kg, quand je valide, alors 62,5 est enregistré.
- [x] Étant donné RPE 11 saisi, alors la saisie est refusée avec un message.
- [x] Quand j'ajoute une série après une série validée à 60 × 8, alors la nouvelle affiche 60 et 8 en grisé.
- [x] Supprimer une série validée demande confirmation.
- [x] Chaque action est enregistrée immédiatement (US24).

## Notes techniques
src/features/workout (composant LigneSerie réutilisé par US18). Table workouts. Décisions B1, B2.

> **Note du lot 2** : en base, un champ vide vaut `reps: null` / `load: null` ; un RPE vide est absent. Les valeurs grisées sont dans `planned` (à défaut, 0). Valider = recopier les valeurs grisées dans les champs vides, puis `done: true` : la base refuse une série validée sans reps ou sans charge. Pour « + Ajouter une série », mettre dans `planned` les valeurs de la ligne précédente. Enregistrer chaque action avec `saveWorkout()` (`src/data/workouts.ts`).

> **Note du lot 3** : `NumberField` (`src/ui`) rend le texte tapé tel quel (« 62,5 ») : écrire une fonction pure de conversion dans `src/lib` (virgule → point, vide → `null`, bornes), partagée avec US18, US35 et US42. Garder un champ texte avec clavier numérique (`mode="decimal"` pour Kg et RPE, `"numeric"` pour Reps) : `type="number"` refuse la virgule sur certains claviers. `placeholder` passe jusqu'au champ. Dans une ligne serrée, le libellé visible gêne : ajouter à `TextField` une option de libellé masqué (lu par les lecteurs d'écran) plutôt que l'enlever. ✓ et × : `IconButton` (44 px). Le ✓ bleu de la série validée : variable `--jm-accent` (voir la note d'US20), à créer ici si US25 passe avant. Suppression d'une série validée : `ConfirmDialog` avec `danger`.

## Comment tester
- Tests unitaires attendus : reprise des valeurs grisées, RPE non recopié, bornes de saisie.
- Test e2e mobile attendu : valider 3 séries d'un exercice de routine.
- Vérification manuelle sur téléphone : saisie au pouce, clavier numérique.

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
