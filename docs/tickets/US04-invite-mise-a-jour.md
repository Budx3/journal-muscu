# US04 — Proposer la mise à jour quand une nouvelle version est publiée

Epic : E0 Socle technique · Feature : F0.2 PWA · Points : 2
Configuration Claude Code : niveau 2 · Sonnet · medium · plan mode oui
Commande : claude --model sonnet --effort medium --permission-mode plan
Dépend de : US03

## Contexte
Avec un service worker, l'ancienne version reste en cache. Sans invite, l'utilisateur ne voit jamais les nouveautés, ou les voit au mauvais moment.

## Objectif
En tant qu'utilisateur, je veux être prévenu qu'une nouvelle version est prête et choisir quand l'appliquer, afin de ne pas être interrompu en plein entraînement.

## Périmètre
- Inclus : détection d'une nouvelle version, bandeau « Nouvelle version disponible » avec « Mettre à jour » et « Plus tard ».
- Hors périmètre : journal des changements.

## Spécifications
- Le bandeau apparaît en bas de l'écran, sans bloquer la saisie.
- « Mettre à jour » recharge l'app sur la nouvelle version ; aucune donnée n'est perdue (tout est en IndexedDB).
- « Plus tard » masque le bandeau jusqu'au prochain lancement.
- Pendant un entraînement en cours, le bandeau ne s'affiche pas ; il attend l'accueil.

## Critères d'acceptation
- [ ] Étant donné une nouvelle version déployée, quand je rouvre l'app, alors le bandeau s'affiche.
- [ ] Quand j'appuie sur « Mettre à jour », alors l'app se recharge et affiche la nouvelle version.
- [x] Étant donné un entraînement en cours, alors le bandeau ne s'affiche pas sur l'écran d'entraînement.
- [ ] Après une mise à jour, l'entraînement en cours et l'historique sont intacts.

## Notes techniques
src/app (bandeau), src/ui (composant). Registre du service worker en mode prompt.

## Comment tester
- Tests unitaires attendus : logique d'affichage du bandeau (version dispo, entraînement en cours).
- Test e2e mobile attendu : aucun (difficile à simuler) ; à vérifier à la main.
- Vérification manuelle sur téléphone : déployer deux versions successives et vérifier le bandeau sur le téléphone.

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
