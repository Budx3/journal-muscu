# US46 — Remplacer ou supprimer un exercice de l'entraînement et de la routine

Epic : E3 Entraînement en salle · Feature : F3.2 Saisie des séries · Points : 5
Après le MVP : hors des 43 tickets et des 15 lots.
Configuration Claude Code : niveau 2 · Sonnet · medium · plan mode oui
Commande : claude --model sonnet --effort medium --permission-mode plan
Dépend de : US16, US20, US22, US23, US25, US45

## Contexte
En salle, une machine prise ou un exercice qui ne passe pas obligent à changer de mouvement. Aujourd'hui :
- pendant l'entraînement (libre, US22, ou lancé depuis une routine, US23), un exercice ne se retire qu'en rouvrant « Ajouter un exercice » et en appuyant sur « Enlever » : c'est caché ;
- remplacer un exercice n'existe pas : il faut l'enlever, ajouter l'autre, puis le remonter à la bonne place ;
- dans l'éditeur de routine (US16), le bouton ✕ retire l'exercice, mais rien ne permet de le remplacer.

Maquette : `docs/design/US46/` (copie du canvas https://claude.ai/artifact/NDUyHSBq5N4u758fi2igvv, décembre 2026), à lire comme source :
- `menu-exercice.dc.html` : menu ⋯ d'une carte d'exercice et modale d'actions ;
- `remplacer.dc.html` : sélecteur en mode « Remplacer » ;
- `confirmations.dc.html` : confirmations quand des séries sont validées ;
- `routine.dc.html` : même menu dans l'éditeur de routine.

## Objectif
En tant qu'utilisateur, je veux remplacer ou supprimer un exercice directement depuis sa carte, pendant l'entraînement comme dans une routine, afin d'adapter ma séance en quelques secondes.

## Périmètre
- Inclus : menu ⋯ sur chaque carte d'exercice de l'entraînement en cours (libre ou depuis une routine) et de l'éditeur de routine ; action « Remplacer par un autre exercice » ; action « Supprimer de l'entraînement » / « Retirer de la routine » ; confirmation quand des séries validées seraient perdues.
- Hors périmètre : édition d'un entraînement passé (US35) ; modifier la routine d'origine depuis l'entraînement ; annuler après coup (pas de bouton « Annuler » temporaire).

## Spécifications

### Menu ⋯ de l'exercice
- Entraînement en cours : un bouton ⋯ (`MoreIcon`, 44 × 44 px) à droite de l'en-tête de chaque carte, après le repos. Nom accessible « Actions pour X ».
- Éditeur de routine : le bouton ✕ « Retirer X » de l'en-tête est remplacé par ce bouton ⋯, à la même place (poignée, ↑, ↓ et repos inchangés).
- Un appui ouvre une modale du bas (`BottomSheet`) titrée par le nom de l'exercice, avec :
  1. « Remplacer par un autre exercice » ;
  2. « Supprimer de l'entraînement » (entraînement) ou « Retirer de la routine » (routine), en couleur danger ;
  3. « Annuler ».

### Remplacer
- Ouvre le sélecteur d'exercice (US20) en mode remplacement :
  - titre « Remplacer » + nom de l'exercice remplacé, lien « Annuler » ; pas de compteur ni de bouton « Terminé » en bas ;
  - phrase d'aide : « Le nouvel exercice prend sa place, son repos et sa note. Ses séries repartent à vide. » (routine : « Le nouvel exercice prend sa place et son repos. Ses séries prévues sont gardées, charge à 0. », la routine n'ayant pas de note) ;
  - filtre « Muscle » présélectionné sur le groupe du muscle principal de l'exercice remplacé ; recherche et filtres utilisables comme d'habitude ;
  - chaque ligne a un bouton « Choisir » (nom accessible « Choisir X ») ; un appui remplace et ferme le sélecteur ;
  - l'exercice remplacé est grisé avec la mention « Actuel » ; un exercice déjà présent est grisé avec « Déjà dans la séance » (routine : « Déjà dans la routine ») : aucun des deux ne se choisit (un mouvement n'apparaît qu'une fois, US20).
- Entraînement en cours, l'exercice remplaçant :
  - garde la position (`order`), le repos (`restSec`) et la note de l'exercice remplacé ;
  - garde le même nombre de séries, toutes vides et non validées ; les valeurs prévues (`planned`) sont retirées, puisqu'elles visaient l'ancien mouvement ;
  - affiche sa propre colonne « Dernière fois » (US26).
- Éditeur de routine : même position et même repos ; les séries prévues gardent leur nombre et leurs répétitions, la charge passe à 0 et le RPE est retiré.
- Si l'exercice remplacé a au moins une série validée : confirmation avant de remplacer (voir Confirmations).
- Écrit en base immédiatement avec `updateWorkout` (US24) ; dans la routine, le changement reste dans le brouillon jusqu'à « Enregistrer » (US19).

### Supprimer / retirer
- Entraînement en cours : l'exercice et ses séries disparaissent, les suivants sont renumérotés (`removeExercise`). Écrit immédiatement.
- Routine : même comportement que l'ancien bouton ✕ (`removeRoutineExercise`), dans le brouillon.
- Dernier exercice supprimé : l'état vide de l'entraînement s'affiche (US22).

### Confirmations
Seulement si l'exercice a au moins une série validée (entraînement en cours). Sans série validée, et toujours dans la routine, l'action est immédiate.
- Supprimer : « Supprimer « X » ? » / « Ses N séries validées seront retirées de l'entraînement. La routine d'origine ne change pas. » / boutons « Annuler » et « Supprimer » (danger). La seconde phrase n'apparaît que pour un entraînement lancé depuis une routine : un entraînement libre n'en a pas.
- Remplacer : « Remplacer « X » ? » / « Par « Y ». Ses N séries validées seront retirées de l'entraînement. » / boutons « Annuler » et « Remplacer » (danger). La confirmation vient après le choix de Y.
- Accord au singulier pour une seule série (« Sa série validée sera retirée… »).
- Reprend `ConfirmDialog`, comme pour « Enlever » dans le sélecteur.

### Ce qui ne change pas
- La routine d'origine n'est jamais modifiée depuis l'entraînement (copie, US23) ; « Enregistrer comme routine » (US21) reprend l'entraînement tel qu'il est après remplacement.
- Un repos en cours (US28) continue, même si son exercice est supprimé ou remplacé.
- Les autres exercices gardent leurs séries, notes et repos.

## Critères d'acceptation
- [x] Étant donné un entraînement avec 3 exercices, quand je remplace le 2e (sans série validée) par Y depuis son menu ⋯, alors Y est en 2e position avec le même repos, la même note et le même nombre de séries vides, et c'est conservé après fermeture de l'app.
- [x] Le sélecteur en mode remplacement montre l'exercice actuel et ceux déjà présents grisés, non choisissables, et présélectionne le muscle de l'exercice remplacé.
- [x] Remplacer un exercice qui a 2 séries validées demande confirmation ; « Annuler » ne change rien, « Remplacer » remplace et retire ces séries.
- [x] Supprimer un exercice sans série validée depuis le menu ⋯ le retire immédiatement et renumérote les suivants ; avec des séries validées, une confirmation est demandée.
- [x] Supprimer le dernier exercice affiche l'état vide.
- [x] Un entraînement lancé depuis une routine : remplacer ou supprimer ne modifie pas la routine.
- [x] Dans l'éditeur de routine, le menu ⋯ remplace le ✕ ; « Remplacer » garde position, repos, nombre de séries et répétitions (charge à 0) ; « Retirer » retire l'exercice ; rien n'est écrit avant « Enregistrer ».
- [x] Un repos en cours continue après la suppression ou le remplacement de son exercice.

## Notes techniques
- Fonctions pures, testées seules : `replaceExercise(workout, oldMovementId, newMovementId)` dans `src/features/workout/exercises.ts`, `replaceRoutineExercise(draft, oldMovementId, newMovementId)` dans `src/features/routines/routineDraft.ts`.
- `ExercisePicker` : mode de sélection unique par la prop `replacing?: { movement: Movement; onPick: (movement: Movement) => void }` ; recherche, filtres et lignes restent partagés. Le mode habituel ne change pas.
- Menu ⋯ : composant partagé `src/ui/ExerciseMenu.tsx`, utilisé par `ExerciseCard` et `RoutineEditor`. `BottomSheet` accepte une petite ligne au-dessus du titre (`eyebrow`) et un libellé de fermeture (`closeLabel`).
- Les e2e qui utilisaient « Retirer X » dans l'éditeur de routine passent par le menu ⋯.

## Comment tester
- Tests unitaires : `replaceExercise`, `replaceRoutineExercise`, sélecteur en mode remplacement, confirmations avec et sans séries validées, menu ⋯ dans les deux écrans.
- Test e2e mobile (`tests/e2e/remplacer-exercice.spec.ts`) : pendant un entraînement, remplacer un exercice depuis son menu ⋯, puis en supprimer un autre, recharger : l'ordre et les exercices sont conservés.
- Vérification manuelle sur téléphone : remplacer pendant un repos en cours ; remplacer dans un entraînement lancé depuis une routine puis vérifier la routine.

## Questions ouvertes
- Remplacer un exercice qui a des séries validées : les retirer (choix du ticket, implémenté) ou garder l'ancien exercice avec ses séries et ajouter le nouveau juste après ?
