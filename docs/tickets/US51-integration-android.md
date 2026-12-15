# US51 — Faire se comporter l'app comme une app Android

Epic : E6 App native Android · Feature : F6.1 Socle natif · Points : 3
Après le MVP : hors des 43 tickets et des 15 lots.
Configuration Claude Code : niveau 3 · opusplan · high · plan mode oui
Commande : claude --model opusplan --effort high --permission-mode plan
Dépend de : US49, US07

## Contexte
Dans une app Capacitor, le bouton ou geste « retour » d'Android ferme l'app par défaut, au lieu de suivre la navigation prévue en US07. L'app a aussi besoin d'une icône, d'un écran de démarrage et de respecter les zones de l'écran occupées par la barre d'état et la barre de navigation.

## Objectif
En tant qu'utilisateur, je veux que le retour Android, l'icône et l'affichage se comportent comme dans une vraie app, afin de ne jamais quitter l'app par erreur pendant un entraînement.

## Périmètre
- Inclus : gestion du retour Android branchée sur la pile de navigation existante (US07), affichage bord à bord et zones sûres (barre d'état, barre de navigation), icône et écran de démarrage générés à partir d'une image source.
- Hors périmètre : minuteur et notifications (lot C), mini-fenêtre (lot D).

## Spécifications
- Retour Android, mêmes règles que US07 :
  - sur une sous-page ou une modale ouverte : revenir d'un cran, ou fermer la modale ;
  - sur l'entraînement en cours : retour à l'accueil sans perte, carte « En cours » visible ;
  - sur l'accueil : l'app passe en arrière-plan. Elle ne se ferme pas : un entraînement en cours doit pouvoir continuer.
- Le contenu ne passe ni sous la barre d'état ni sous la barre de navigation, en mode gestes comme en mode 3 boutons.
- Icône et écran de démarrage : thème neutre (décision du cadrage : design plus tard). L'image source est un fichier du dépôt, pour pouvoir la remplacer plus tard sans toucher au code.
- Nouvelles dépendances autorisées si justifiées dans le plan (par exemple @capacitor/app pour l'événement retour).

## Critères d'acceptation
- [x] Sur l'A35, depuis une sous-page de Réglages, le retour remonte d'un cran à chaque appui, jusqu'à l'accueil.
- [x] Avec le sélecteur d'exercice ouvert, le retour le ferme sans quitter l'entraînement.
- [x] Depuis l'entraînement en cours, le retour mène à l'accueil et la carte « En cours » permet de reprendre.
- [x] Depuis l'accueil, le retour met l'app en arrière-plan ; en la rouvrant, l'entraînement en cours est intact.
- [ ] Aucun élément cliquable sous les barres système, en navigation par gestes et en navigation 3 boutons.
- [ ] L'icône et l'écran de démarrage apparaissent après installation.

## Notes techniques
Dossiers : src/app (navigation), android/ (ressources), racine (image source). Aucune table Dexie touchée.

## Comment tester
- Tests unitaires : la règle « quoi faire au retour » selon l'écran courant, en fonction pure testable sans Android.
- Test e2e mobile : non applicable au retour matériel ; vérifier que le e2e existant reste vert.
- Vérification manuelle sur téléphone : les 6 critères ci-dessus, dans les deux modes de navigation Android.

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
