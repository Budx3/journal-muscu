# US14 — Ajouter une photo à un mouvement

Epic : E1 Bibliothèque de mouvements · Feature : F1.4 Photo · Points : 5
Configuration Claude Code : niveau 3 · opusplan · high · plan mode oui
Commande : claude --model opusplan --effort high --permission-mode plan
Dépend de : US11

## Contexte
Une photo de la machine ou du réglage aide en salle. Une photo brute de téléphone (3 à 5 Mo) saturerait vite le stockage local.

## Objectif
En tant qu'utilisateur, je veux prendre ou choisir une photo pour un mouvement, afin de reconnaître la machine et son réglage.

## Périmètre
- Inclus : choix galerie ou appareil photo, compression, stockage en Blob, affichage dans la fiche et la liste, remplacement et suppression de la photo.
- Hors périmètre : photos dans l'export JSON (après le MVP).

## Spécifications
- Compression côté téléphone en WebP, côté le plus long 1 024 px, cible environ 200 Ko.
- Stockage dans le champ image (Blob) de movements.
- Vignette dans la liste, image dans la fiche.
- Si la compression échoue, message clair et mouvement enregistré sans photo.

## Critères d'acceptation
- [x] Étant donné une photo de 4 Mo, quand je l'ajoute, alors l'image stockée fait moins de 300 Ko.
- [ ] Sur Android, le choix propose l'appareil photo et la galerie.
- [x] La photo s'affiche hors ligne.
- [x] Je peux remplacer ou retirer la photo.

## Notes techniques
src/features/movements, src/lib (compression). Table movements (image).

## Comment tester
- Tests unitaires attendus : fonction de compression (taille de sortie).
- Test e2e mobile attendu : ajout d'une image de test.
- Vérification manuelle sur téléphone : prendre une photo avec le téléphone.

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
