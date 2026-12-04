# US40 — Importer un fichier JSON produit par Claude

Epic : E5 Échange avec Claude et sauvegarde · Feature : F5.2 Importer · Points : 8
Configuration Claude Code : niveau 4 · Opus · xhigh · plan mode oui + review à froid
Commande : claude --model opus --effort xhigh --permission-mode plan
Dépend de : US05, US37

## Contexte
Claude génère des routines et des mouvements au format du contrat v1. L'import écrit dans la base : une erreur peut corrompre les données de l'utilisateur.

## Objectif
En tant qu'utilisateur, je veux importer un fichier JSON de Claude avec un aperçu avant écriture, afin d'ajouter des routines et des mouvements sans risque.

## Périmètre
- Inclus : choix du fichier, validation stricte, aperçu, import, rapport.
- Hors périmètre : conversion depuis une version 2 future.

## Spécifications
- Validation Zod stricte : champ inconnu ou valeur hors liste = fichier rejeté, avec l'endroit de l'erreur (ex. « routines[0].exercises[2].restSec : 900 > 600 »).
- Aperçu : nombre de mouvements (dont nouveaux), routines et entraînements, avant toute écriture. Boutons Annuler / Importer.
- Fusion : mouvement de clé connue gardé tel quel (pas écrasé) ; routine de même nom importée avec « (2) » ; entraînement de même date de début ignoré.
- Une movementKey citée ni dans le fichier ni en base rejette le fichier (confirmé au lot 15).
- Import en une seule transaction : tout ou rien.
- Rapport final : « 2 mouvements ajoutés, 1 routine ajoutée, 0 entraînement ignoré ».

## Critères d'acceptation
- [x] Étant donné un fichier avec un muscle « cou », alors il est rejeté et l'erreur indique le chemin du champ.
- [x] Étant donné un fichier valide, alors l'aperçu s'affiche et rien n'est écrit avant Importer.
- [x] Étant donné une routine « Push A » déjà présente, alors la routine importée s'appelle « Push A (2) ».
- [x] Étant donné un mouvement de clé connue avec un autre nom, alors le mouvement en base est inchangé.
- [x] Étant donné une erreur au milieu de l'écriture, alors aucune donnée n'est écrite.
- [x] Un fichier exporté par US37 se réimporte sans erreur (entraînements ignorés car déjà présents).

## Notes techniques
src/features/exchange, schémas Zod d'US05. Décision B4. Review à froid obligatoire.

> **Note du lot 2** : le fichier cite les mouvements par `movementKey` : son schéma se construit avec les briques de `src/data/schemas.ts`, pas avec les schémas de table tels quels. Les dates stockées sont exactement au format `toISOString()` (millisecondes, UTC) : normaliser celles du fichier (`new Date(x).toISOString()`) avant validation et avant de comparer les dates de début, sinon `…00Z` et `…00.000Z` passeraient pour deux entraînements différents. `formatIssuePath()` donne le chemin au format attendu (`routines[0].exercises[2].restSec`). Toute écriture est revalidée par le garde d'écriture, et une erreur dans une transaction Dexie annule tout (tout ou rien). Écrire les entraînements importés au statut `termine` : un second entraînement en cours est refusé par l'index unique `&inProgressLock` (`ConstraintError`).

> **Revue à froid (lot 15)** : décisions de l'utilisateur, appliquées et testées.
> - Restauration : quand des mouvements déjà présents diffèrent du fichier, l'aperçu les liste et propose une case, décochée par défaut, « Les mettre à jour avec le fichier » (photo, clé et date de création gardées ; un champ facultatif absent du fichier garde sa valeur).
> - Routines : une routine identique (même nom à la casse et au suffixe « (n) » près, même contenu) est ignorée ; « (2) » seulement si le contenu diffère. Les noms se comparent sans tenir compte des majuscules.
> - Dates impossibles (30 février, 24:00) refusées au lieu d'être décalées.
> - Réponse de Claude entourée d'un bloc de code ou d'une phrase acceptée (du premier « { » au dernier « } »).
> - Rien à importer : message et bouton Importer désactivé.
> - Erreur d'écriture : « Import impossible : rien n'a été écrit », jamais le texte brut d'IndexedDB.

## Comment tester
- Tests unitaires attendus : validation (cas invalides), fusion (3 règles), transaction, aller-retour export/import.
- Test e2e mobile attendu : import d'un fichier de test avec aperçu.
- Vérification manuelle sur téléphone : import d'un fichier généré par Claude sur le téléphone.

## Questions ouvertes
Tranchée au lot 15 : une movementKey inconnue rejette tout le fichier, avec le chemin du champ.

## Règles de travail
- Tu choisis l'architecture et les outils.
- Demande-moi avant tout choix coûteux ou difficile à défaire : service payant, endroit où sont stockées mes données, accès à des comptes ou à des données sensibles, suppression de fichiers.
- Si ma demande est une mauvaise idée techniquement, dis-le.

## Livraison attendue
À la fin, en plus du résumé, je veux comprendre ce que tu as construit :
1. Un schéma de l'architecture (composants et flux de données), en Mermaid ou en ASCII.
2. Pourquoi ce choix plutôt qu'une alternative, en 3 à 5 lignes.
3. Un concept technique clé à retenir, expliqué depuis les bases, sans jargon non défini.
