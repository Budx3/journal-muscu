# US29 — Régler le repos d'un exercice pendant l'entraînement

Epic : E3 Entraînement en salle · Feature : F3.3 Minuteur · Points : 2
Configuration Claude Code : niveau 1 · Sonnet · low · plan mode non
Commande : claude --model sonnet --effort low
Dépend de : US28

## Contexte
Le repos prévu ne convient pas toujours le jour J.

## Objectif
En tant qu'utilisateur, je veux ajuster le repos d'un exercice pendant l'entraînement, afin que le prochain minuteur ait la bonne durée.

## Périmètre
- Inclus : pastille « Repos 2:00 ✎ », réglage −/+ par paliers, OK.
- Hors périmètre : minuteur en cours (garde ses boutons ±15 s).

## Spécifications
- Paliers : 5 s jusqu'à 1:00, 15 s jusqu'à 3:00, puis 1 min ; minimum 0:05, maximum 10:00.
- Le nouveau repos s'applique au prochain minuteur de cet exercice ; la routine d'origine n'est pas modifiée.

## Critères d'acceptation
- [ ] Étant donné 1:00, quand j'appuie sur +, alors 1:15 ; sur − depuis 1:00, alors 0:55.
- [ ] Étant donné 3:00, quand j'appuie sur +, alors 4:00.
- [ ] Le maximum est 10:00 et le minimum 0:05.
- [ ] La routine d'origine garde son repos.

## Notes techniques
Fonction de paliers partagée avec US18.

## Comment tester
- Tests unitaires attendus : paliers et bornes.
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
