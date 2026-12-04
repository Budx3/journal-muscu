# US35 — Éditer un entraînement passé

Epic : E4 Historique · Feature : F4.2 Corriger · Points : 5
Configuration Claude Code : niveau 3 · opusplan · high · plan mode oui
Commande : claude --model opusplan --effort high --permission-mode plan
Dépend de : US34, US20, US25

## Contexte
Une erreur de saisie ou un oubli doit pouvoir se corriger après coup.

## Objectif
En tant qu'utilisateur, je veux corriger un entraînement passé (nom, horaires, exercices, séries), afin que mon historique soit juste.

## Périmètre
- Inclus : écran d'édition : nom, sélecteurs de début et de fin, durée calculée, exercices (retirer, ajouter via le sélecteur), séries (modifier, ajouter, supprimer), Enregistrer.
- Hors périmètre : suppression de l'entraînement (US36).

## Spécifications
- Début et fin : sélecteurs date + heure ; durée calculée et affichée (A6).
- Fin avant début : message « La fin doit être après le début » et Enregistrer désactivé.
- Les modifications sont sur un brouillon ; rien n'est écrit avant Enregistrer.
- Un exercice sans série est retiré à l'enregistrement.
- Mêmes règles de saisie qu'US25 (bornes, RPE optionnel).
- Écran de référence : docs/prototype.dc.html, écran « Éditer l'entraînement ».

## Critères d'acceptation
- [x] Étant donné début 18:00 et fin 19:05, alors la durée affichée est 1 h 05.
- [x] Étant donné une fin avant le début, alors Enregistrer est désactivé.
- [x] Quand je modifie une charge puis enregistre, alors le détail affiche la nouvelle valeur.
- [x] Quand je quitte sans enregistrer, alors rien ne change.

## Notes techniques
Table workouts en écriture. Réutilise US20 et la ligne de série d'US25. Décision A6.

> **Note du lot 3** : dates et heures : `TextField` accepte `type="date"` et `type="time"` (sélecteurs natifs Android). Conversion des nombres : fonction de `src/lib` d'US25. Après Enregistrer, `goBack(buildPath('/historique/:id', { id }))` pour que le retour Android ne rouvre pas l'éditeur. Quitter sans enregistrer : la flèche abandonne le brouillon.

## Comment tester
- Tests unitaires attendus : validation des horaires, calcul de durée, nettoyage des exercices vides.
- Test e2e mobile attendu : modifier une charge et enregistrer.
- Vérification manuelle sur téléphone : sélecteurs date/heure sur Android.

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
