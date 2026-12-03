# US16 — Créer et éditer une routine

Epic : E2 Routines · Feature : F2.2 Éditeur de routine · Points : 5
Configuration Claude Code : niveau 2 · Sonnet · medium · plan mode oui
Commande : claude --model sonnet --effort medium --permission-mode plan
Dépend de : US15, US20

## Contexte
Une routine est un modèle d'entraînement : une liste ordonnée d'exercices.

## Objectif
En tant qu'utilisateur, je veux nommer une routine et y ajouter ou retirer des exercices, afin de préparer mes entraînements types.

## Périmètre
- Inclus : écran éditeur : nom, liste des exercices numérotés, ajout via le sélecteur (US20), retrait (×), Supprimer la routine (si existante).
- Hors périmètre : réordonnancement (US17), séries prévues et repos (US18), enregistrement (US19).

## Spécifications
- Un mouvement n'apparaît qu'une fois par routine.
- Un exercice ajouté reçoit 3 séries prévues vides et 2:00 de repos par défaut.
- Mouvement désactivé : badge « désactivé » (US13).
- Écran de référence : docs/prototype.dc.html, écran « Nouvelle routine ».

## Critères d'acceptation
- [x] Étant donné l'éditeur, quand j'ajoute 3 exercices via le sélecteur, alors ils apparaissent numérotés 1 à 3.
- [x] Quand j'appuie sur × d'un exercice, alors il est retiré et la numérotation se met à jour.
- [x] Un même mouvement ne peut pas être ajouté deux fois.
- [x] Étant donné une routine existante, quand j'appuie sur Supprimer la routine puis confirme, alors elle disparaît de l'accueil et les entraînements passés faits avec elle sont conservés.
- [x] Étant donné une routine ouverte dans l'éditeur, quand je retire un exercice puis quitte sans enregistrer, alors la routine en base est inchangée.
- [x] (reporté de US12) Étant donné un mouvement utilisé dans une routine puis renommé, alors la routine affiche le nouveau nom.
- [x] (reporté de US13) Étant donné un mouvement désactivé utilisé dans une routine, alors l'éditeur l'affiche avec le badge « désactivé ».

## Notes techniques
src/features/routines. Table routines.

> **Note du lot 3** : écrans sur `/routines/nouvelle` et `/routines/:id`, à brancher dans `RoutePage` (`src/app/pages.tsx`). Le brouillon vit dans l'état de la page : la flèche retour (`goBack`) l'abandonne sans rien écrire, ce qui couvre « quitter sans enregistrer ». Supprimer la routine : `ConfirmDialog` avec `danger`.

## Comment tester
- Tests unitaires attendus : ajout/retrait, unicité.
- Test e2e mobile attendu : création d'une routine de 2 exercices.
- Vérification manuelle sur téléphone : éditeur sur le téléphone.
- Reporté de US12 et US13 : tests des deux critères ci-dessus sur l'éditeur. Cocher ensuite le critère « routine » de US12.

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
