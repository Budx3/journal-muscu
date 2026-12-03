# US24 — Reprendre l'entraînement en cours et gérer l'entraînement vide

Epic : E3 Entraînement en salle · Feature : F3.1 Démarrer et reprendre · Points : 5
Configuration Claude Code : niveau 3 · opusplan · high · plan mode oui
Commande : claude --model opusplan --effort high --permission-mode plan
Dépend de : US22, US23

## Contexte
L'app peut être fermée en plein entraînement. Il n'y a pas d'abandon : un seul entraînement en cours, et « Terminer » sur un entraînement vide le supprime (A5).

## Objectif
En tant qu'utilisateur, je veux retrouver mon entraînement en cours après avoir quitté l'écran ou fermé l'app, et ne jamais en avoir deux en même temps, afin de ne rien perdre.

## Périmètre
- Inclus : enregistrement à chaque saisie, flèche retour vers l'accueil sans perte, carte « En cours » + Reprendre, blocage d'un second lancement, Terminer sur entraînement vide.
- Hors périmètre : résumé de fin (US31).

## Spécifications
- Chaque modification est écrite en base immédiatement.
- Flèche retour depuis l'entraînement → accueil avec carte « En cours : nom · chrono » et bouton Reprendre.
- Au démarrage de l'app, s'il existe un workout en_cours, la carte s'affiche.
- Lancer une routine ou un entraînement libre pendant un entraînement en cours → fenêtre « Un entraînement est déjà en cours » avec Reprendre / Fermer.
- « Terminer » sans aucune série validée → confirmation « Aucune série validée : terminer supprime cet entraînement » (Continuer / Supprimer).
- Écran de référence : docs/prototype.dc.html, écrans « Accueil » (carte En cours) et « Entraînement ».

## Critères d'acceptation
- [ ] Étant donné un entraînement en cours avec 2 séries saisies, quand je ferme puis rouvre l'app, alors la carte « En cours » s'affiche et Reprendre retrouve les 2 séries.
- [ ] Étant donné un entraînement en cours, quand j'appuie sur Lancer d'une routine, alors la fenêtre de blocage s'affiche et aucun second workout n'est créé.
- [ ] Étant donné aucune série validée, quand j'appuie sur Terminer puis Supprimer, alors le workout est supprimé et n'apparaît pas dans l'historique.
- [ ] La flèche retour depuis l'entraînement ne perd aucune donnée.

## Notes techniques
Règle « un seul en_cours » appliquée en base (US05). Décision A5.

> **Note du lot 2** : `getInProgressWorkout()` donne l'entraînement en cours au démarrage. `startWorkout()` et `saveWorkout()` lèvent `WorkoutInProgressError` (avec `inProgressId`) si un autre entraînement est en cours : l'attraper pour afficher la fenêtre « Un entraînement est déjà en cours ». Chaque modification : `saveWorkout(workout)`. Suppression d'un entraînement vide : `deleteWorkout(id)`. Tout est dans `src/data/workouts.ts`.

> **Note du lot 3** : la flèche de `/entrainement` fait déjà `goBack('/')` et revient à l'accueil ; tout étant en base, rien n'est perdu. Fenêtre de blocage : `ConfirmDialog` avec `confirmLabel="Reprendre"` et `cancelLabel="Fermer"`. Terminer sans série : `ConfirmDialog` avec `danger`, `cancelLabel="Continuer"`, `confirmLabel="Supprimer"` ; après suppression, `replace('/')` pour que le retour Android ne mène pas à un entraînement supprimé.

## Comment tester
- Tests unitaires attendus : règle un seul en cours, suppression de l'entraînement vide.
- Test e2e mobile attendu : fermer/rouvrir puis reprendre ; tentative de second lancement.
- Vérification manuelle sur téléphone : tuer l'app sur le téléphone en plein entraînement.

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
