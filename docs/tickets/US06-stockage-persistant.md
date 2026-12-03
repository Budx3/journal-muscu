# US06 — Demander le stockage persistant

Epic : E0 Socle technique · Feature : F0.3 Données locales · Points : 1
Configuration Claude Code : niveau 1 · Sonnet · low · plan mode non
Commande : claude --model sonnet --effort low
Dépend de : US05

## Contexte
Sans stockage persistant, Chrome peut effacer IndexedDB quand le téléphone manque de place. Les données n'existent qu'ici (N4).

## Objectif
En tant qu'utilisateur, je veux que mes données ne soient pas effacées par le navigateur, afin de ne pas perdre mon historique.

## Périmètre
- Inclus : appel à navigator.storage.persist() au démarrage, affichage de l'état dans les Réglages.
- Hors périmètre : sauvegarde et export (US37 à US39).

## Spécifications
- Demande faite au premier lancement, puis vérifiée à chaque démarrage.
- Réglages › Sauvegarde affiche « Stockage protégé » ou « Stockage non garanti : exporte régulièrement ».
- Si l'API n'existe pas, l'app fonctionne normalement et affiche « non garanti ».

## Critères d'acceptation
- [ ] Étant donné l'app installée sur Chrome Android, quand je l'ouvre, alors navigator.storage.persisted() renvoie true.
- [x] Les Réglages affichent l'état du stockage.
- [x] Si l'API est absente, aucune erreur n'est levée.

## Notes techniques
src/data ou src/app (démarrage), écran Réglages.

> **Note du lot 2** : l'écran Réglages n'existe pas encore (US07, lot 3). Choix de l'utilisateur : l'affichage est prêt mais pas encore visible. Le composant `StorageStatus` (`src/app/StorageStatus.tsx`) affiche l'état ; US07 le place dans Réglages › Sauvegarde, et le critère « Les Réglages affichent l'état du stockage » se coche à ce moment-là.
>
> Interprétation de « demande au premier lancement, puis vérifiée à chaque démarrage » : `persist()` est redemandé à chaque démarrage tant que Chrome ne l'a pas accordé (Chrome n'affiche jamais de fenêtre), puis seulement vérifié. Code : `src/data/persistentStorage.ts`, appelé dans `src/main.tsx`.

## Comment tester
- Tests unitaires attendus : comportement quand l'API est absente.
- Test e2e mobile attendu : aucun.
- Vérification manuelle sur téléphone : Réglages sur le téléphone : « Stockage protégé ».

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
