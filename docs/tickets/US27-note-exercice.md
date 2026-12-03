# US27 — Ajouter une note à un exercice

Epic : E3 Entraînement en salle · Feature : F3.2 Saisie · Points : 2
Configuration Claude Code : niveau 1 · Sonnet · low · plan mode non
Commande : claude --model sonnet --effort low
Dépend de : US25, US08

## Contexte
Une sensation, une douleur ou un réglage changé se notent pendant l'entraînement.

## Objectif
En tant qu'utilisateur, je veux écrire une note libre sur un exercice pendant l'entraînement, afin de la retrouver dans l'historique.

## Périmètre
- Inclus : champ « Note pour l'exercice » discret sous le nom de l'exercice, retour visuel « Note enregistrée ».
- Hors périmètre : —

## Spécifications
- Liseré léger, placeholder clair ; une ligne au repos, s'agrandit à la saisie.
- À la sortie du champ, si la note a changé : liseré vert 1,5 s et « ✓ Note enregistrée » (composant d'US08).
- Pas d'animation si rien n'a changé.
- La note s'affiche en italique dans le détail d'historique (US34).

## Critères d'acceptation
- [ ] Quand je saisis une note et sors du champ, alors l'animation et le message s'affichent et la note est en base.
- [ ] Quand je sors du champ sans changer la note, alors aucune animation.
- [ ] La note apparaît dans le détail de l'entraînement terminé.

## Notes techniques
Champ note des exercices de workouts.

> **Note du lot 3** : `<SavedFeedback savedAt={savedAt} message="✓ Note enregistrée">` (`src/ui`). Mettre `savedAt = Date.now()` seulement après un `saveWorkout()` réussi **et** si la note a changé : c'est ce qui donne « pas d'animation si rien n'a changé ». La durée de 1,5 s et `role="status"` sont déjà gérés. `TextField` est sur une ligne : ajouter un `TextArea` dans `src/ui` (même libellé, aide, thème), et l'ajouter à la page `/#/composants`.

## Comment tester
- Tests unitaires attendus : déclenchement de l'animation seulement si changement.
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
