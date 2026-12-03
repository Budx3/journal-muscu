# US13 — Désactiver et réactiver un mouvement

Epic : E1 Bibliothèque de mouvements · Feature : F1.3 Formulaire · Points : 3
Configuration Claude Code : niveau 2 · Sonnet · medium · plan mode oui
Commande : claude --model sonnet --effort medium --permission-mode plan
Dépend de : US10

## Contexte
Supprimer un mouvement casserait l'historique (A1). On le désactive pour le sortir des choix sans perdre les données.

## Objectif
En tant qu'utilisateur, je veux désactiver un mouvement que je ne fais plus, et le réactiver si besoin, afin d'alléger mes choix sans perdre mon historique.

## Périmètre
- Inclus : boutons Désactiver / Réactiver sur la fiche, badge « Désactivé » dans la liste et dans l'éditeur de routine.
- Hors périmètre : suppression définitive (n'existe pas dans le MVP).

## Spécifications
- Désactivé : absent du sélecteur d'exercice (US20), présent dans la liste avec badge, conservé dans l'historique et les routines.
- Dans une routine, un mouvement désactivé garde un badge « désactivé » (précision proposée v4) et reste lançable.
- Message sur la fiche : « Désactivé : masqué du sélecteur d'exercice, conservé dans l'historique et les routines. »
- Toast « Mouvement désactivé » / « Mouvement réactivé ».

## Critères d'acceptation
- [x] Étant donné un mouvement désactivé, alors il n'apparaît pas dans le sélecteur d'exercice. *(Vérifié dans US20.)*
- [ ] Étant donné un mouvement désactivé utilisé dans l'historique, alors l'historique l'affiche normalement. *(Vérifié dans US34.)*
- [x] Quand je réactive, alors il réapparaît dans le sélecteur. *(Vérifié dans US20.)*
- [x] Aucune action ne supprime un mouvement de la base.

## Notes techniques
Champ archived de movements. Décision A1.

## Comment tester
- Tests unitaires attendus : filtre des mouvements actifs.
- Test e2e mobile attendu : désactiver puis réactiver depuis la fiche, badge dans la liste. L'absence dans le sélecteur est testée dans US20, qui le crée.
- Vérification manuelle sur téléphone : désactiver/réactiver depuis la fiche.

## Questions ouvertes
Aucune. Précision confirmée : badge « désactivé » dans les routines, qui restent lançables (codé et testé dans US16 et US23).

## Règles de travail
- Tu choisis l'architecture et les outils.
- Demande-moi avant tout choix coûteux ou difficile à défaire : service payant, endroit où sont stockées mes données, accès à des comptes ou à des données sensibles, suppression de fichiers.
- Si ma demande est une mauvaise idée techniquement, dis-le.

## Livraison attendue
À la fin, en plus du résumé, je veux comprendre ce que tu as construit :
1. Un schéma de l'architecture (composants et flux de données), en Mermaid ou en ASCII.
2. Pourquoi ce choix plutôt qu'une alternative, en 3 à 5 lignes.
3. Un concept technique clé à retenir, expliqué depuis les bases, sans jargon non défini.
