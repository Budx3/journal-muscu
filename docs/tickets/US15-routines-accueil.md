# US15 — Afficher les routines sur l'accueil

Epic : E2 Routines · Feature : F2.1 Routines à l'accueil · Points : 3
Configuration Claude Code : niveau 2 · Sonnet · medium · plan mode oui
Commande : claude --model sonnet --effort medium --permission-mode plan
Dépend de : US07, US08, US05

## Contexte
L'accueil est l'écran principal. Lancer sa routine doit prendre un seul appui.

## Objectif
En tant qu'utilisateur, je veux voir mes routines sur l'accueil avec un bouton Lancer et un menu d'actions, afin de démarrer vite ou de gérer une routine.

## Périmètre
- Inclus : cartes routines (nom, nombre d'exercices, bouton Lancer, menu ⋯ Éditer / Supprimer avec confirmation), lien « + Créer une routine » sous la liste, état vide.
- Hors périmètre : lancement effectif (US23), éditeur (US16).

## Spécifications
- Ordre : ordre de création.
- Supprimer demande « Supprimer « Push A » ? » dans le menu ; l'historique n'est pas touché.
- État vide : carte « Aucune routine enregistrée » avec « Créer ma première routine ».
- Lien « + Créer une routine » discret, aligné à droite, sous la dernière carte.
- Écran de référence : docs/prototype.dc.html, écran « Accueil ».

## Critères d'acceptation
- [x] Étant donné 3 routines, alors 3 cartes s'affichent avec Lancer et ⋯.
- [x] Quand je choisis Supprimer puis confirme, alors la carte disparaît et l'historique est intact.
- [x] Étant donné aucune routine, alors l'état vide s'affiche.
- [x] Éditer ouvre l'éditeur de la routine.

## Notes techniques
src/features/routines. Table routines.

> **Note du lot 3** : remplacer `src/app/HomePage.tsx` (contenu provisoire, et son test). Le titre « Entraînement » et les icônes sont déjà dans l'en-tête. Cartes : `Card`. Menu ⋯ : `IconButton` avec un libellé explicite (« Options de Push A ») qui ouvre une `BottomSheet` de `ListRow` (Éditer, Supprimer). Suppression : `ConfirmDialog` avec `danger`. État vide : `EmptyState` dans une `Card`. Lien discret : `Button variant="discret"` ou lien `#/routines/nouvelle`. Lancer : `navigate('/entrainement')`.

## Comment tester
- Tests unitaires attendus : rendu des cartes et de l'état vide.
- Test e2e mobile attendu : suppression d'une routine avec confirmation.
- Vérification manuelle sur téléphone : menu ⋯ au doigt.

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
