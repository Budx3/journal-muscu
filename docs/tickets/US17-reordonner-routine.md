# US17 — Réordonner les exercices d'une routine par glisser-déposer

Epic : E2 Routines · Feature : F2.2 Éditeur de routine · Points : 5
Configuration Claude Code : niveau 3 · opusplan · high · plan mode oui
Commande : claude --model opusplan --effort high --permission-mode plan
Dépend de : US16

## Contexte
L'ordre de la routine est l'ordre de l'entraînement (A3). Le glisser-déposer tactile est piégeux sur mobile (défilement, appui long).

## Objectif
En tant qu'utilisateur, je veux déplacer un exercice en le faisant glisser par sa poignée, afin de changer l'ordre de mon entraînement.

## Périmètre
- Inclus : poignée ⋮⋮ sur chaque exercice, glisser-déposer tactile et souris, mise à jour des numéros.
- Hors périmètre : réordonner pendant l'entraînement (après le MVP, [US44](US44-reordonner-entrainement.md), qui reprend le même principe).

## Spécifications
- Le glissement démarre seulement depuis la poignée ; ailleurs, la page défile normalement.
- Retour visuel pendant le glissement (élément soulevé, emplacement cible).
- Alternative accessible : déplacer avec le clavier (ou boutons haut/bas lus par le lecteur d'écran).

## Critères d'acceptation
- [x] Étant donné 3 exercices, quand je glisse le 3e en première position, alors l'ordre devient 3, 1, 2 et les numéros se mettent à jour.
- [x] Faire défiler la liste en touchant une carte hors poignée ne déplace rien.
- [x] L'ordre est conservé après enregistrement (US19).
- [x] Le déplacement est possible sans glisser (accessibilité).

## Notes techniques
Une bibliothèque de glisser-déposer peut être proposée dans le plan (ex. dnd-kit), à justifier.

## Comment tester
- Tests unitaires attendus : fonction de réordonnancement.
- Test e2e mobile attendu : glisser un exercice (Playwright, pointeur tactile).
- Vérification manuelle sur téléphone : glisser au doigt sur le téléphone.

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
