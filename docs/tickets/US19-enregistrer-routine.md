# US19 — Enregistrer une routine

Epic : E2 Routines · Feature : F2.2 Éditeur de routine · Points : 2
Configuration Claude Code : niveau 1 · Sonnet · low · plan mode non
Commande : claude --model sonnet --effort low
Dépend de : US16

## Contexte
L'éditeur travaille sur un brouillon ; rien n'est écrit tant que l'utilisateur n'enregistre pas.

## Objectif
En tant qu'utilisateur, je veux enregistrer ma routine, afin de la retrouver sur l'accueil.

## Périmètre
- Inclus : bouton « Enregistrer cette routine », validation, retour à l'écran précédent.
- Hors périmètre : —

## Spécifications
- Au moins un exercice requis, sinon toast « Ajoute au moins un exercice ».
- Nom vide → « Routine sans nom ».
- Quitter sans enregistrer (flèche retour) abandonne le brouillon sans confirmation.
- Toast « Routine « X » enregistrée ».

## Critères d'acceptation
- [ ] Étant donné un brouillon valide, quand j'enregistre, alors la routine apparaît sur l'accueil.
- [ ] Étant donné aucun exercice, alors rien n'est enregistré et le toast s'affiche.
- [ ] Étant donné des modifications non enregistrées, quand je fais retour, alors la routine est inchangée.

## Notes techniques
Table routines en écriture.

> **Note du lot 3** : après enregistrement, revenir avec `goBack('/')` et non `navigate()` : on revient là d'où l'on venait (accueil ou Réglages › Routines) et le retour Android ne rouvre pas l'éditeur. Toasts : `useToast()`.

## Comment tester
- Tests unitaires attendus : validation et nom par défaut.
- Test e2e mobile attendu : aucun (couvert par US16).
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
