# US47 — Historique d'un exercice depuis son menu ⋯

Epic : E3 Entraînement en salle · Feature : F3.2 Saisie des séries · Points : 3
Après le MVP : hors des 43 tickets et des 15 lots.
Configuration Claude Code : niveau 2 · Sonnet · medium · plan mode oui
Commande : claude --model sonnet --effort medium --permission-mode plan
Dépend de : US16, US25, US26, US46

## Contexte
Pendant la séance, la colonne « Dernière fois » (US26) ne montre que la dernière séance, série par série. Pour choisir sa charge, il faut souvent voir plus loin : les séances précédentes, la meilleure série, la progression. Aujourd'hui il faut quitter l'entraînement et fouiller l'historique.

Maquette : `docs/design/US47-US48/` (copie du canvas https://claude.ai/artifact/5nnx3NLCYNmTqJUd7iFHMe, décembre 2026), à lire comme source :
- `historique-exercice.dc.html` : modale de l'historique ;
- `menu-exercice.dc.html` : menu ⋯ avec la nouvelle action.

## Objectif
En tant qu'utilisateur, je veux voir depuis le menu ⋯ d'un exercice ses séances passées (jour, charge, répétitions), afin de choisir ma charge sans quitter l'entraînement ou la routine.

## Périmètre
- Inclus : action « Voir l'historique » dans le menu ⋯ (US46) de l'entraînement en cours et de l'éditeur de routine ; modale d'historique de l'exercice.
- Hors périmètre : graphique de progression ; modifier une séance passée depuis cette modale (US35) ; historique dans la fiche mouvement (possible plus tard avec le même composant).

## Spécifications

### Menu ⋯
- Nouvelle action en premier : « Voir l'historique » (icône horloge), au-dessus de « Remplacer » et « Supprimer / Retirer ».
- Même action dans l'entraînement en cours (libre ou depuis une routine) et dans l'éditeur de routine.

### Modale « Historique »
- Modale du bas (`BottomSheet`), haute (environ 90 % de l'écran), avec défilement interne : petit titre « Historique », titre = nom de l'exercice, lien « Fermer ».
- Ouvrir et fermer la modale ne change rien à l'écran dessous : saisies, repos en cours (US28), brouillon de routine intacts.
- Deux tuiles en haut :
  - « Dernière fois » : la meilleure série de la dernière séance et son jour ;
  - « Meilleure charge » : la meilleure série de tout l'historique et son jour.
- Puis la liste des séances, de la plus récente à la plus ancienne :
  - en-tête : jour court (« Ven. 5 déc. », avec l'année si ce n'est pas l'année en cours) et nom de l'entraînement (nom de la routine ou « Entraînement libre ») ;
  - séries validées seulement, dans l'ordre, en petites étiquettes « 80 × 8 », écrites avec `formatPerformedSet` (PDC, lest « +10 kg × 6 », assistance « −15 kg × 8 ») ;
  - la série de la tuile « Meilleure charge » est mise en avant (fond accent).
- 10 dernières séances ; un bouton « Voir plus » en charge 10 de plus.
- Seuls les entraînements terminés comptent ; l'entraînement en cours est ignoré (comme US26).
- Aucune séance : état vide « Pas encore d'historique pour cet exercice ».

### Meilleure série
- Poids libre et lesté : la plus forte charge (ajoutée) ; à charge égale, le plus de répétitions.
- Poids du corps : le plus de répétitions ; la tuile s'appelle « Meilleure série ».
- Délesté : la plus faible assistance ; à assistance égale, le plus de répétitions ; la tuile s'appelle « Meilleure série ».
- À égalité complète, la plus ancienne (le premier jour où elle a été faite).

## Critères d'acceptation
- [x] Étant donné 3 entraînements terminés contenant le développé couché, quand j'ouvre « Voir l'historique » depuis son menu ⋯ pendant un entraînement, alors je vois les 3 séances, de la plus récente à la plus ancienne, avec jour, nom et séries validées.
- [x] Une série non validée d'une séance passée n'apparaît pas ; une séance sans série validée de cet exercice n'apparaît pas.
- [x] La tuile « Meilleure charge » et la série en avant correspondent à la règle de la meilleure série, pour chacun des 4 types.
- [x] Avec 15 séances, 10 s'affichent ; « Voir plus » affiche les 5 autres.
- [x] Fermer la modale laisse l'entraînement exactement comme avant, repos en cours compris.
- [x] L'action existe aussi dans l'éditeur de routine, sans toucher au brouillon.
- [x] Exercice jamais fait : état vide.

## Notes techniques
- Lecture par l'index `*movementIds` (`listWorkoutsByMovement`), comme `getLastSets` (US26) ; pas de parcours de toute la table.
- Fonction pure `exerciseHistory(workouts, movementId, type)` (séances, meilleure série, dernière fois) dans `src/features/history`, testée seule. S'appuie sur `listRealizations` et `bestSetLocation` de `src/features/movements/history.ts` (US10) ; cette dernière a été corrigée pour qu'une égalité complète retienne la plus ancienne séance, au lieu de la plus récente — ça profite aussi à la fiche mouvement.
- Composant réutilisable `src/ui/ExerciseHistorySheet.tsx` ; `ExerciseMenu` reçoit une action de plus (`onHistory`).

## Comment tester
- Tests unitaires : `exerciseHistory` (ordre, séries validées seules, séance vide ignorée, meilleure série pour les 4 types, égalités), `bestSetLocation` (égalité → la plus ancienne), modale (tuiles, liste, « Voir plus », état vide), menu ⋯ avec l'action dans les deux écrans.
- Test e2e mobile (`tests/e2e/historique-exercice.spec.ts`) : deux entraînements terminés avec le même exercice, en lancer un troisième, ouvrir l'historique depuis le menu ⋯ et retrouver les deux séances.
- Vérification manuelle sur téléphone : ouvrir l'historique pendant un repos en cours.
