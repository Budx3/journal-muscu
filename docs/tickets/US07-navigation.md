# US07 — Mettre en place l'en-tête et la navigation

Epic : E0 Socle technique · Feature : F0.4 Navigation et UI · Points : 5
Configuration Claude Code : niveau 3 · opusplan · high · plan mode oui
Commande : claude --model opusplan --effort high --permission-mode plan
Dépend de : US01

## Contexte
L'atelier design a supprimé la barre d'onglets. L'accueil est l'écran Entraînement ; Historique et Réglages s'ouvrent par des icônes. Le retour Android doit suivre la pile de navigation.

## Objectif
En tant qu'utilisateur, je veux naviguer entre l'accueil, l'historique, les réglages et leurs sous-pages, et revenir en arrière avec la flèche ou le bouton retour du téléphone, afin de ne jamais être perdu.

## Périmètre
- Inclus : routes en mode hash, en-tête commun, icônes Historique et Réglages, flèche retour, pages vides pour chaque route.
- Hors périmètre : contenu des écrans (E1 à E5).

## Spécifications
- Routes : / (accueil), /entrainement, /historique, /historique/:id, /historique/:id/editer, /reglages, /reglages/mouvements, /mouvements/:id, /mouvements/nouveau, /mouvements/:id/editer, /reglages/routines, /routines/nouvelle, /routines/:id.
- Accueil : titre + icônes Historique et Réglages en haut à droite, pas de flèche retour.
- Entraînement en cours : flèche retour (vers l'accueil sans perte) + icône Réglages.
- Sous-pages : flèche retour à gauche, titre de la page.
- Le bouton retour Android et la flèche donnent le même résultat.
- Écran de référence : docs/prototype.dc.html, en-tête de chaque écran.

## Critères d'acceptation
- [x] Étant donné l'accueil, quand j'appuie sur l'icône Historique, alors j'arrive sur l'historique et la flèche me ramène à l'accueil.
- [x] Étant donné Réglages › Mouvements › une fiche, quand j'appuie trois fois sur retour Android, alors je reviens à l'accueil.
- [x] L'accueil n'affiche pas de flèche retour.
- [x] Un rechargement sur /#/reglages/mouvements affiche cette page.
- [x] Les icônes ont un libellé accessible (Historique, Réglages).

## Notes techniques
src/app (routes, en-tête, layout). Aucune table Dexie touchée.

> **Note du lot 2** : la page /reglages doit afficher, dans sa section « Sauvegarde », le composant `StorageStatus` (`src/app/StorageStatus.tsx`, US06), qui est déjà prêt et testé. Une fois placé, cocher dans US06 le critère « Les Réglages affichent l'état du stockage » et retirer le commentaire de `src/app/App.tsx`.

## Comment tester
- Tests unitaires attendus : rendu de l'en-tête selon la route (flèche, icônes).
- Test e2e mobile attendu : parcours accueil → réglages → mouvements → retour × 2.
- Vérification manuelle sur téléphone : bouton retour Android sur le téléphone.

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
