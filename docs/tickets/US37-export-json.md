# US37 — Exporter toutes les données en JSON

Epic : E5 Échange avec Claude et sauvegarde · Feature : F5.1 Exporter · Points : 3
Configuration Claude Code : niveau 2 · Sonnet · medium · plan mode oui
Commande : claude --model sonnet --effort medium --permission-mode plan
Dépend de : US05

## Contexte
L'export sert de sauvegarde (N4) et de matière pour l'analyse par Claude. Il suit le contrat v1 (B4).

## Objectif
En tant qu'utilisateur, je veux exporter toutes mes données dans un fichier JSON, afin de les sauvegarder ou de les donner à Claude.

## Périmètre
- Inclus : bouton « Exporter tout (JSON) » dans Réglages › Sauvegarde, fichier journal-muscu-AAAA-MM-JJ.json, mise à jour de lastExportAt.
- Hors périmètre : photos (hors du JSON en v1), import (US40).

## Spécifications
- Enveloppe : format « journal-muscu », version 1, exportedAt, movements[], routines[], workouts[] (terminés seulement).
- Codes stables pour muscles et types ; mouvements cités par movementKey, jamais par id interne.
- Dates ISO 8601. Le fichier exporté doit passer la validation Zod de l'import (aller-retour).
- Sur Android, téléchargement ou partage du fichier (Web Share si disponible).
- Message : « Les photos ne sont pas incluses ».

## Critères d'acceptation
- [ ] Le fichier exporté valide le schéma Zod de l'import.
- [ ] Aucun id interne n'apparaît dans routines et workouts.
- [ ] Après export, Réglages affiche « Dernière sauvegarde : aujourd'hui ».
- [ ] L'entraînement en cours n'est pas exporté.

## Notes techniques
src/features/exchange, schémas Zod d'US05. Décision B4.

> **Note du lot 2** : les ids internes sont des UUID : les remplacer par `movementKey` dans le fichier. Ne pas exporter `movementIds` (calculé par la base), `image` (Blob) ni `planned`. Les entraînements terminés ne gardent que des séries validées (US31), donc `reps` et `load` y sont des nombres. Les dates sont déjà en ISO 8601 UTC, à la milliseconde (format `toISOString()`).
>
> Le schéma du fichier se construit avec les briques de `src/data/schemas.ts` (`muscleSchema`, `kgSchema`, `rpeSchema`, `restSecSchema`…), puisqu'il cite les mouvements par clé et non par id.

> **Note du lot 3** : la section « Sauvegarde » existe dans `src/app/SettingsPage.tsx` (une `Card` avec `StorageStatus`) : y placer l'export, « Dernière sauvegarde » et, plus tard, l'import (US40) et le prompt (US41).

## Comment tester
- Tests unitaires attendus : conversion base → JSON, aller-retour export → validation.
- Test e2e mobile attendu : déclenchement d'un téléchargement.
- Vérification manuelle sur téléphone : export sur le téléphone, ouverture du fichier.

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
