# US10 — Afficher la fiche d'un mouvement

Epic : E1 Bibliothèque de mouvements · Feature : F1.2 Fiche · Points : 3
Configuration Claude Code : niveau 2 · Sonnet · medium · plan mode oui
Commande : claude --model sonnet --effort medium --permission-mode plan
Dépend de : US09

## Contexte
La fiche sert en salle à retrouver ses réglages de machine et ses dernières performances.

## Objectif
En tant qu'utilisateur, je veux voir la fiche d'un mouvement (photo, muscles, type, notes, meilleure série, dernières réalisations), afin de savoir comment régler et quoi viser.

## Périmètre
- Inclus : écran fiche : image, nom, muscles principal et secondaires, type, notes réglage, notes, meilleure série, 5 dernières réalisations, boutons Modifier et Désactiver/Réactiver (action branchée en US13).
- Hors périmètre : modification (US12), désactivation (US13).

## Spécifications
- Meilleure série = la série terminée avec la plus grande charge, puis le plus de reps à charge égale.
- Précision (décidée au lot 4) : en délesté la charge est une assistance, la meilleure série est celle de la plus petite assistance, puis le plus de reps.
- Dernières réalisations : date et résumé (ex. « 3 × 8 à 60 kg »), depuis les workouts terminés.
- « Pas encore réalisé » si aucun historique. Placeholder d'image si pas de photo.
- Écran de référence : docs/prototype.dc.html, écran « Mouvement ».

## Critères d'acceptation
- [x] Étant donné un mouvement réalisé 3 fois, alors la fiche affiche ces 3 réalisations, la plus récente en premier.
- [x] La meilleure série respecte la règle de calcul.
- [x] Étant donné un mouvement jamais réalisé, alors « Pas encore réalisé » s'affiche.
- [x] Les notes vides ne laissent pas de bloc vide.

## Notes techniques
src/features/movements. Tables movements et workouts (index *movementIds) en lecture.

> **Note du lot 3** : l'en-tête affiche le titre de la route (« Mouvement »), pas le nom du mouvement. Pour afficher le nom dans l'en-tête, donner à `AppHeader` un titre optionnel fourni par la page plutôt que dupliquer l'en-tête. L'id arrive dans `match.params.id`. Id inconnu (adresse tapée à la main) : `EmptyState` « Mouvement introuvable ».

## Comment tester
- Tests unitaires attendus : calcul de la meilleure série et du résumé.
- Test e2e mobile attendu : ouverture d'une fiche depuis la liste.
- Vérification manuelle sur téléphone : fiche avec et sans historique.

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
