# US20 — Créer le sélecteur d'exercice partagé

Epic : E2 Routines · Feature : F2.3 Sélecteur d'exercice · Points : 5
Configuration Claude Code : niveau 3 · opusplan · high · plan mode oui
Commande : claude --model opusplan --effort high --permission-mode plan
Dépend de : US09, US08

## Contexte
Le même sélecteur sert dans l'entraînement, l'éditeur de routine et l'édition d'historique. Il doit être unique et bien conçu.

## Objectif
En tant qu'utilisateur, je veux une modale pour chercher, filtrer et ajouter plusieurs exercices d'affilée, afin de composer vite mon entraînement ou ma routine.

## Périmètre
- Inclus : modale du bas : recherche, chips Muscle et Type, compteur de résultats, liste avec bouton Ajouter / Enlever, bouton « Terminé · n ajoutés » / « Fermer ».
- Hors périmètre : création d'un mouvement depuis la modale (après le MVP).

## Spécifications
- Recherche sans accents sur nom et muscles ; filtres combinables.
- Mouvements désactivés exclus (A1).
- Un mouvement déjà présent dans la cible affiche « Enlever » (bouton bleu, petite animation) ; un appui le retire.
- La modale reste ouverte après chaque ajout. Le compteur du bas suit ajouts et retraits.
- Composant paramétré par la cible (entraînement, routine, historique) et une fonction d'ajout/retrait.
- Retirer un exercice qui a des séries validées demande une confirmation.
- Écran de référence : docs/prototype.dc.html, modale « Ajouter un exercice ».

## Critères d'acceptation
- [x] Étant donné « dos » et le filtre Poids libre, alors seuls les mouvements de dos en poids libre apparaissent.
- [x] Quand j'ajoute 2 exercices, alors la modale reste ouverte et affiche « Terminé · 2 ajoutés ».
- [x] Un exercice déjà présent affiche « Enlever ».
- [x] Un mouvement désactivé n'apparaît jamais.
- [x] Retirer un exercice avec des séries validées demande confirmation.
- [x] (reporté de US13) Étant donné un mouvement désactivé depuis sa fiche puis réactivé, alors il réapparaît dans le sélecteur.

## Notes techniques
src/ui (composant partagé). Utilisé par US16, US22, US35.

> **Note du lot 3** : partir de `BottomSheet` (`src/ui`). Trois points :
>
> - **Bouton retour Android** : aujourd'hui il ne ferme pas une modale, il revient à la page précédente (pendant un entraînement, il quitte l'écran). À régler ici pour toutes les modales : à l'ouverture, ajouter une entrée d'historique sans changer l'adresse, fermer sur `popstate`, et faire `history.back()` quand on ferme par un bouton. Mettre l'aide dans `src/app/router/navigation.ts`, qui tient le rang des entrées, pas dans le composant.
> - **Compteur « Terminé · 2 ajoutés »** : `BottomSheet` n'a pas de pied fixe ; lui ajouter une prop `footer`.
> - **« Bouton bleu »** : le thème est neutre et n'a pas de bleu. Ajouter une variable `--jm-accent` dans `src/ui/theme.css` (modes clair et sombre) et sa paire de contraste dans `src/ui/theme.test.ts`, jamais une couleur en dur. Le prototype emploie ce bleu ailleurs (série validée US25, bandeau de repos US28, carte « En cours » US24) : le premier ticket qui en a besoin crée la variable, les suivants la réutilisent.
>
> Recherche et filtres : `TextField`, `Chip`, et la normalisation sans accents d'US09 (`src/lib`). Confirmation de retrait : `ConfirmDialog` avec `danger`.

## Comment tester
- Tests unitaires attendus : filtres combinés, état Ajouter/Enlever.
- Test e2e mobile attendu : ajout de 2 exercices puis Terminé.
- Vérification manuelle sur téléphone : modale au doigt.
- Reporté de US13 : test e2e « désactiver depuis la fiche puis vérifier l'absence dans le sélecteur », puis réactiver et vérifier le retour. Le filtre à utiliser est `listMovements({ includeArchived: false })` (`src/data/movements.ts`). Cocher ensuite les 2 critères « sélecteur » de US13.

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
