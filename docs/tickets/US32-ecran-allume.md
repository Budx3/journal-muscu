# US32 — Garder l'écran allumé pendant l'entraînement

Epic : E3 Entraînement en salle · Feature : F3.4 Chrono et fin · Points : 2
Configuration Claude Code : niveau 2 · Sonnet · medium · plan mode oui
Commande : claude --model sonnet --effort medium --permission-mode plan
Dépend de : US22

## Contexte
Déverrouiller le téléphone entre chaque série est pénible.

## Objectif
En tant qu'utilisateur, je veux que l'écran reste allumé pendant l'entraînement, afin de saisir sans déverrouiller.

## Périmètre
- Inclus : Wake Lock pendant l'écran d'entraînement.
- Hors périmètre : —

## Spécifications
- Demande du verrou à l'ouverture de l'écran d'entraînement, libération en le quittant ou à la fin.
- Le navigateur relâche le verrou en arrière-plan : le redemander au retour au premier plan.
- Si l'API est absente, aucune erreur.

## Critères d'acceptation
- [ ] Étant donné l'écran d'entraînement ouvert 3 minutes sans toucher, alors l'écran ne s'éteint pas.
- [ ] Après un passage en arrière-plan puis retour, le verrou est redemandé.
- [ ] Sur l'accueil, l'écran s'éteint normalement.

## Notes techniques
src/features/workout (hook useWakeLock).

## Comment tester
- Tests unitaires attendus : demande/libération selon la visibilité (API simulée).
- Test e2e mobile attendu : aucun.
- Vérification manuelle sur téléphone : poser le téléphone 3 minutes sur l'écran d'entraînement.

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
