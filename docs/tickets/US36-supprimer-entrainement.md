# US36 — Supprimer un entraînement

Epic : E4 Historique · Feature : F4.2 Corriger · Points : 2
Configuration Claude Code : niveau 1 · Sonnet · low · plan mode non
Commande : claude --model sonnet --effort low
Dépend de : US35

## Contexte
Sans bouton Abandonner, un entraînement lancé par erreur se supprime depuis l'historique (A5).

## Objectif
En tant qu'utilisateur, je veux supprimer un entraînement de l'historique, afin de retirer une erreur.

## Périmètre
- Inclus : bouton « Supprimer l'entraînement » dans l'édition, confirmation.
- Hors périmètre : —

## Spécifications
- Confirmation : « Supprimer définitivement cet entraînement ? » Annuler / Supprimer.
- Après suppression : retour à la liste, toast « Entraînement supprimé ».
- La colonne « Dernière fois » et les fiches mouvement se recalculent sans cet entraînement.

## Critères d'acceptation
- [x] Quand je confirme la suppression, alors l'entraînement disparaît de l'historique.
- [x] Quand j'annule, alors rien ne change.
- [x] La « Dernière fois » d'un mouvement ne pointe plus vers l'entraînement supprimé.

## Notes techniques
Table workouts. Décision A5.

> **Note du lot 3** : `ConfirmDialog` avec `danger` (le focus part sur Annuler). Après suppression : `goBack('/historique')` puis `useToast()` (« Entraînement supprimé »).

## Comment tester
- Tests unitaires attendus : suppression et recalcul.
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
