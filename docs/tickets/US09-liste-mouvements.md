# US09 — Lister, rechercher et filtrer les mouvements

Epic : E1 Bibliothèque de mouvements · Feature : F1.1 Liste et bibliothèque initiale · Points : 3
Configuration Claude Code : niveau 2 · Sonnet · medium · plan mode oui
Commande : claude --model sonnet --effort medium --permission-mode plan
Dépend de : US05, US07, US08

## Contexte
La bibliothèque compte une trentaine de mouvements ou plus. Il faut trouver le bon en deux secondes.

## Objectif
En tant qu'utilisateur, je veux voir mes mouvements, les chercher par nom et les filtrer par groupe musculaire, afin de retrouver vite celui que je cherche.

## Périmètre
- Inclus : écran Réglages › Mouvements : recherche, chips de groupe, liste, bouton « + Nouveau mouvement ».
- Hors périmètre : fiche (US10), formulaire (US11), désactivation (US13).

## Spécifications
- Recherche sans tenir compte des accents ni de la casse, sur le nom et les muscles.
- Groupes de filtre : Tous, Pectoraux, Dos, Épaules, Bras (biceps, triceps), Jambes (quadriceps, ischios, fessiers, mollets), Abdos.
- Tri alphabétique. Un mouvement désactivé reste listé avec un badge « Désactivé » (A1).
- État vide : « Aucun mouvement ne correspond ».
- Écran de référence : docs/prototype.dc.html, écran « Mouvements ».

## Critères d'acceptation
- [x] Étant donné « devel » saisi, alors « Développé couché » apparaît.
- [x] Étant donné « epaules » saisi sans accent, alors les mouvements d'épaules apparaissent.
- [x] Étant donné le filtre Bras, alors seuls les mouvements dont le muscle principal est biceps ou triceps apparaissent.
- [x] Un mouvement désactivé affiche le badge « Désactivé ».
- [x] Un appui sur une ligne ouvre la fiche.

## Notes techniques
src/features/movements, src/lib (recherche sans accents). Table movements en lecture.

> **Note du lot 3** : brancher l'écran dans `RoutePage` (`src/app/pages.tsx`), à la place de la page provisoire de `reglages-mouvements`. Composants prêts dans `src/ui` : `TextField` (recherche), `Chip` (groupes de filtre, déjà annoncés on/off), `ListRow` (lignes), `EmptyState` (« Aucun mouvement ne correspond »). `ListRow` n'a pas d'emplacement pour un badge : lui ajouter une prop (par ex. `badge`) plutôt que créer une autre ligne, et l'ajouter à la page `/#/composants`. Le prototype met le badge « désactivé » en orange : le thème neutre n'en a pas, ajouter une variable `--jm-warning` dans `src/ui/theme.css` (modes clair et sombre) et sa paire de contraste dans `src/ui/theme.test.ts` (elle servira aussi à US13, US16 et US39). Lien vers la fiche : `href={'#' + buildPath('/mouvements/:id', { id })}` (`src/app/router/routes.ts`), qui encode l'id. Le test e2e `tests/e2e/navigation.spec.ts` ouvre la fiche par son adresse : il peut désormais appuyer sur une ligne.

## Comment tester
- Tests unitaires attendus : normalisation de recherche, correspondance groupe ↔ muscles.
- Test e2e mobile attendu : recherche + filtre + ouverture d'une fiche.
- Vérification manuelle sur téléphone : liste sur le téléphone.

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
