# US38 — Exporter l'historique en CSV

Epic : E5 Échange avec Claude et sauvegarde · Feature : F5.1 Exporter · Points : 2
Configuration Claude Code : niveau 1 · Sonnet · low · plan mode non
Commande : claude --model sonnet --effort low
Dépend de : US37

## Contexte
Le CSV permet d'ouvrir l'historique dans un tableur.

## Objectif
En tant qu'utilisateur, je veux exporter mon historique en CSV, afin de l'analyser dans un tableur.

## Périmètre
- Inclus : bouton « Exporter l'historique (CSV) », une ligne par série.
- Hors périmètre : —

## Spécifications
- Colonnes : date, entrainement, mouvement, muscle_principal, type, serie, charge_kg, reps, rpe, poids_corps_kg, note.
- Séparateur point-virgule, décimales avec virgule, UTF-8 avec BOM (ouverture correcte dans Excel FR).
- Nom : journal-muscu-historique-AAAA-MM-JJ.csv.

## Critères d'acceptation
- [ ] Le fichier s'ouvre dans Excel et Google Sheets avec les accents corrects.
- [ ] Une série de 62,5 kg apparaît « 62,5 ».
- [ ] Il y a une ligne par série validée.

## Notes techniques
src/features/exchange.

## Comment tester
- Tests unitaires attendus : génération CSV (échappement des points-virgules et guillemets).
- Test e2e mobile attendu : aucun.
- Vérification manuelle sur téléphone : ouvrir le CSV dans un tableur.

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
