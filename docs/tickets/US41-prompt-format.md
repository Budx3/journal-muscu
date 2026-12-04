# US41 — Fournir le prompt de format pour Claude

Epic : E5 Échange avec Claude et sauvegarde · Feature : F5.3 Documenter · Points : 1
Configuration Claude Code : niveau 1 · Sonnet · low · plan mode non
Commande : claude --model sonnet --effort low
Dépend de : US40

## Contexte
Pour que Claude produise des fichiers importables, il faut lui donner le format exact.

## Objectif
En tant qu'utilisateur, je veux copier un prompt qui décrit le format attendu, afin que Claude génère des fichiers que l'app accepte.

## Périmètre
- Inclus : bouton « Copier le prompt pour Claude », texte du prompt, docs/format-echange.md.
- Hors périmètre : —

## Spécifications
- Le prompt décrit l'enveloppe, les listes de codes, les règles de clé et les bornes, avec un exemple court.
- Copie dans le presse-papiers et toast « Prompt de format copié ».
- Le même texte est dans docs/format-echange.md.

## Critères d'acceptation
- [x] Quand j'appuie sur le bouton, alors le prompt est dans le presse-papiers.
- [ ] Un fichier produit par Claude avec ce prompt s'importe sans erreur (test manuel).
- [x] Le prompt contient la version du format (1) et la liste fermée des 10 codes de muscles et des 4 codes de types, identique à celle du schéma Zod (vérifié par un test unitaire).

## Notes techniques
src/features/exchange, docs/.

> **Revue à froid (lot 15)** : le prompt liste les clés et noms de la bibliothèque de départ (public/bibliotheque-initiale.json, vérifié par un test) et demande de ne créer un mouvement que s'il n'y est pas, pour éviter les doublons.

## Comment tester
- Tests unitaires attendus : aucun.
- Test e2e mobile attendu : aucun.
- Vérification manuelle sur téléphone : donner le prompt à Claude et importer le résultat.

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
