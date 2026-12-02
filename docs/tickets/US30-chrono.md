# US30 — Afficher le chrono de l'entraînement

Epic : E3 Entraînement en salle · Feature : F3.4 Chrono et fin · Points : 2
Configuration Claude Code : niveau 1 · Sonnet · low · plan mode non
Commande : claude --model sonnet --effort low
Dépend de : US22

## Contexte
Connaître la durée écoulée aide à gérer son temps en salle.

## Objectif
En tant qu'utilisateur, je veux voir la durée de mon entraînement en direct, afin de savoir où j'en suis.

## Périmètre
- Inclus : chrono dans l'en-tête de l'entraînement et sur la carte « En cours » de l'accueil.
- Hors périmètre : —

## Spécifications
- Format mm:ss, puis h:mm:ss au-delà d'une heure.
- Calculé depuis startedAt : juste après fermeture et réouverture.
- Chiffres à chasse fixe (pas de tremblement).

## Critères d'acceptation
- [ ] Étant donné un entraînement démarré il y a 65 min, alors le chrono affiche 1:05:xx.
- [ ] Après fermeture et réouverture de l'app, le chrono reste juste.
- [ ] Étant donné un entraînement démarré il y a 4 min 07 s, alors le chrono affiche 04:07 (mm:ss sous une heure, h:mm:ss au-delà).
- [ ] Le chrono de la carte « En cours » de l'accueil et celui de l'en-tête affichent la même valeur.

## Notes techniques
src/lib (formatage). Lecture de startedAt.

## Comment tester
- Tests unitaires attendus : formatage mm:ss et h:mm:ss.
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
