# US31 — Terminer l'entraînement et afficher le résumé

Epic : E3 Entraînement en salle · Feature : F3.4 Chrono et fin · Points : 3
Configuration Claude Code : niveau 2 · Sonnet · medium · plan mode oui
Commande : claude --model sonnet --effort medium --permission-mode plan
Dépend de : US25, US24, US42

## Contexte
La fin d'entraînement fige les données et donne un retour motivant. Le volume dépend du type de mouvement et du poids de corps (B2).

## Objectif
En tant qu'utilisateur, je veux terminer mon entraînement et voir un résumé (durée, séries, volume), afin de mesurer mon travail.

## Périmètre
- Inclus : bouton Terminer, passage au statut termine, écran « Entraînement enregistré » (durée, séries, volume), boutons Retour à l'accueil, Voir l'historique, Enregistrer comme routine.
- Hors périmètre : entraînement vide (US24).

## Spécifications
- Seules les séries validées sont conservées ; les exercices sans série validée sont retirés.
- endedAt = maintenant.
- Volume (B2) : poids libre = charge × reps ; poids du corps = poids de corps × reps ; lesté = (poids + lest) × reps ; délesté = max(0, poids − assistance) × reps (précision proposée).
- Si un exercice demande le poids de corps et qu'il est inconnu, le volume affiche « — » et « Volume non calculé : renseigne ton poids de corps dans les Réglages ».
- Écran de référence : docs/prototype.dc.html, écran « Bravo ».

## Critères d'acceptation
- [x] Étant donné 3 séries validées de 8 × 60 kg en poids libre, alors le volume affiché est 1 440 kg.
- [x] Étant donné un poids de corps de 78 kg et 3 × 10 dips, alors le volume est 2 340 kg.
- [x] Étant donné une assistance de 90 kg et un poids de 78 kg, alors le volume de la série est 0.
- [x] Étant donné un poids de corps inconnu et des tractions lestées, alors le volume affiche « — ».
- [x] Après Terminer, le workout a le statut termine et apparaît dans l'historique.

## Notes techniques
src/features/workout (calcul du volume dans src/lib). Décision B2.

> **Note du lot 2** : au statut `termine`, la base exige `endedAt` (postérieur à `startedAt`). Retirer les séries non validées et les exercices devenus vides avant `saveWorkout()` : la base refuse un entraînement terminé qui garde une série non validée. Le champ `planned` (valeurs grisées) ne sert plus après Terminer : le retirer garde l'export simple (US37).

> **Note du lot 3** : l'écran « Bravo » n'a pas de route dans la liste d'US07. L'afficher dans `/entrainement` après Terminer, ou ajouter une route (par ex. `/entrainement/resume`) dans `src/app/router/routes.ts` avec son test. En quittant le résumé, utiliser `replace` pour que le retour Android ne ramène pas à l'entraînement terminé. Lien vers le poids de corps : `#/reglages`.

## Comment tester
- Tests unitaires attendus : calcul du volume pour les 4 types et le poids inconnu.
- Test e2e mobile attendu : terminer un entraînement et voir le résumé.
- Vérification manuelle sur téléphone : —

## Questions ouvertes
Aucune. Tranché au lot 12 : le volume délesté n'est jamais négatif (max(0, poids − assistance) × reps).

## Règles de travail
- Tu choisis l'architecture et les outils.
- Demande-moi avant tout choix coûteux ou difficile à défaire : service payant, endroit où sont stockées mes données, accès à des comptes ou à des données sensibles, suppression de fichiers.
- Si ma demande est une mauvaise idée techniquement, dis-le.

## Livraison attendue
À la fin, en plus du résumé, je veux comprendre ce que tu as construit :
1. Un schéma de l'architecture (composants et flux de données), en Mermaid ou en ASCII.
2. Pourquoi ce choix plutôt qu'une alternative, en 3 à 5 lignes.
3. Un concept technique clé à retenir, expliqué depuis les bases, sans jargon non défini.
