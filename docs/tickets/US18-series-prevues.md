# US18 — Saisir les séries prévues et le repos d'un exercice de routine

Epic : E2 Routines · Feature : F2.2 Éditeur de routine · Points : 5
Configuration Claude Code : niveau 2 · Sonnet · medium · plan mode oui
Commande : claude --model sonnet --effort medium --permission-mode plan
Dépend de : US16, US25

## Contexte
Les séries prévues servent de valeurs grisées pendant l'entraînement (A2). Elles se saisissent avec les mêmes lignes qu'un entraînement vierge.

## Objectif
En tant qu'utilisateur, je veux définir pour chaque exercice de routine ses séries prévues (kg, reps, RPE) et son repos, afin que mes entraînements soient pré-remplis.

## Périmètre
- Inclus : lignes de série (#, Kg, Reps, RPE, ×), ajout de série, réglage du repos par exercice.
- Hors périmètre : validation de série et minuteur (US25, US28).

## Spécifications
- Mêmes composants de ligne que l'entraînement, sans colonne « Dernière fois » ni case de validation.
- RPE optionnel (B1), placeholder « — ». Charge et reps : placeholder 0.
- Ajouter une série copie les valeurs de la précédente.
- Repos : même réglage par paliers qu'US29 (5 s jusqu'à 1:00, 15 s jusqu'à 3:00, puis 1 min, max 10:00).
- Écran de référence : docs/prototype.dc.html, écran « Modifier la routine ».

## Critères d'acceptation
- [ ] Étant donné un exercice, quand je saisis 3 séries de 8 × 60 kg, alors elles sont enregistrées comme plannedSets.
- [ ] Une série sans RPE est valide.
- [ ] Le repos réglé à 2:30 est enregistré en 150 s.
- [ ] Ajouter une série recopie les valeurs de la précédente.

## Notes techniques
Réutilise la ligne de série d'US25. Table routines (plannedSets, restSec).

> **Note du lot 2** : dans une routine, les séries prévues (`plannedSets`) ont `reps` et `load` obligatoires (nombres, jamais `null`) : un champ laissé vide doit être converti ou bloqué avant l'enregistrement. Repos en secondes entières, de 0 à 600. Enregistrer avec `createRoutine()` / `updateRoutine()` (`src/data/routines.ts`).

## Comment tester
- Tests unitaires attendus : paliers de repos, copie de la série précédente.
- Test e2e mobile attendu : saisie de séries prévues puis enregistrement.
- Vérification manuelle sur téléphone : saisie au doigt.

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
