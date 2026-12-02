# US02 — Déployer automatiquement sur GitHub Pages

Epic : E0 Socle technique · Feature : F0.1 Projet et CI/CD · Points : 2
Configuration Claude Code : niveau 2 · Sonnet · medium · plan mode oui
Commande : claude --model sonnet --effort medium --permission-mode plan
Dépend de : US01

## Contexte
Chaque ticket doit être testable sur le téléphone quelques minutes après le merge. L'app est servie sous un sous-chemin (/journal-muscu/), ce qui piège les chemins absolus.

## Objectif
En tant qu'utilisateur, je veux que chaque merge sur main soit publié automatiquement, afin de tester la dernière version sur mon téléphone sans rien faire.

## Périmètre
- Inclus : job de déploiement GitHub Actions vers Pages, réglage du chemin de base Vite, lien de l'app dans le README.
- Hors périmètre : service worker et installation (US03).

## Spécifications
- Déploiement seulement sur push vers main, après lint, test et build verts.
- Chemin de base Vite = /journal-muscu/ en production, / en local.
- Routage en mode hash : un rechargement sur n'importe quelle page ne donne jamais de 404.
- Aucun secret nécessaire (jeton GitHub intégré).

## Critères d'acceptation
- [ ] Étant donné un merge sur main, quand la CI est verte, alors l'app est en ligne à https://<pseudo>.github.io/journal-muscu/ en moins de 5 minutes.
- [ ] Étant donné une CI rouge, quand on merge, alors rien n'est déployé.
- [x] Étant donné l'app ouverte sur le téléphone, quand je recharge la page, alors elle s'affiche sans 404.
- [x] Les fichiers JS et CSS sont chargés depuis /journal-muscu/ (aucune 404 dans la console).

## Notes techniques
Workflow .github/workflows. Aucune table Dexie touchée.

## Comment tester
- Tests unitaires attendus : aucun.
- Test e2e mobile attendu : le test e2e tourne contre le build de production (vite preview avec le chemin de base).
- Vérification manuelle sur téléphone : ouvrir l'URL Pages sur le téléphone après un merge.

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
