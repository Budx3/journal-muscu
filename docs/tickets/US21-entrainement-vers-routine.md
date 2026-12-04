# US21 — Enregistrer un entraînement comme routine

Epic : E2 Routines · Feature : F2.4 Depuis un entraînement · Points : 2
Configuration Claude Code : niveau 2 · Sonnet · medium · plan mode oui
Commande : claude --model sonnet --effort medium --permission-mode plan
Dépend de : US16, US18, US31

## Contexte
Beaucoup de routines naissent d'un entraînement libre réussi.

## Objectif
En tant qu'utilisateur, je veux transformer un entraînement en routine, afin de le refaire sans tout ressaisir.

## Périmètre
- Inclus : bouton « Enregistrer comme routine » dans l'entraînement en cours et sur l'écran de fin.
- Hors périmètre : le même bouton dans le détail d'historique (US34).

## Spécifications
- Ouvre l'éditeur de routine pré-rempli : mêmes exercices dans le même ordre, séries réalisées converties en séries prévues, repos conservés.
- Nom pré-rempli avec le nom de l'entraînement, vide pour « Entraînement libre ».
- Rien n'est enregistré avant « Enregistrer cette routine » (US19).
- Après enregistrement, retour à l'écran d'origine.

## Critères d'acceptation
- [x] Étant donné un entraînement de 3 exercices, quand je l'enregistre comme routine, alors l'éditeur montre ces 3 exercices avec les charges et reps réalisées.
- [x] Les 2 points d'entrée ouvrent le même éditeur.
- [x] Étant donné un entraînement libre, alors le nom est vide.

## Notes techniques
Conversion workout → routine dans src/features/routines.

## Comment tester
- Tests unitaires attendus : conversion des séries réalisées en séries prévues.
- Test e2e mobile attendu : depuis l'écran de fin vers une nouvelle routine.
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
