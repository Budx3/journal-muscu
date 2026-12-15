# Installer l'app et la mettre à jour avec Obtainium (US53)

Chaque version de l'app est publiée sous forme d'APK signé dans les [GitHub Releases](https://github.com/Budx3/journal-muscu/releases) du dépôt. Obtainium surveille ces releases, prévient quand une nouvelle version sort et l'installe **par-dessus** l'app : les données sont conservées, puisque chaque version est signée avec la même clé ([signature.md](signature.md)).

## Première fois : quitter l'APK de test

L'APK debug des runs CI (lots 16 et 17) est signé avec une autre clé : Android refuse d'installer la release par-dessus. Il faut le désinstaller **une seule fois**, ce qui efface ses données :

1. Dans l'APK de test : Réglages › Sauvegarde › « Exporter tout (JSON) ». Vérifier que le fichier est dans Mes fichiers › Documents (ou l'envoyer sur Drive).
2. Noter les compteurs : mouvements (Réglages › Mouvements), routines (Réglages › Routines), entraînements (Historique).
3. Désinstaller l'APK de test.

## Installer Obtainium

Obtainium est une app libre, hors Play Store. L'installer depuis sa page officielle ([github.com/ImranR98/Obtainium](https://github.com/ImranR98/Obtainium), section Releases) ou depuis F-Droid. Samsung : désactiver Auto Blocker (Réglages › Sécurité et confidentialité › Auto Blocker) le temps de l'installation.

## Ajouter Journal Muscu dans Obtainium

1. Obtainium › **Ajouter une app**.
2. URL source : `https://github.com/Budx3/journal-muscu`.
3. Laisser les options par défaut (pas de préversions). Si Obtainium demande quel fichier prendre : `journal-muscu-vX.Y.Z.apk`.
4. **Ajouter**, puis **Installer**. Android demande d'autoriser Obtainium à installer des apps : accepter. Auto Blocker doit être désactivé pendant l'installation.
5. Réactiver Auto Blocker.
6. Ouvrir Journal Muscu, Réglages › Importer depuis Claude, choisir le fichier exporté à l'étape « Première fois », importer, et vérifier les compteurs.

## Mises à jour

Obtainium vérifie les nouvelles versions régulièrement (et à chaque ouverture) et envoie une notification. Pour mettre à jour : ouvrir Obtainium, **Mettre à jour**, confirmer. L'app est remplacée sans désinstallation, les données restent. Si Auto Blocker est actif, Samsung refuse l'installation : le désactiver le temps de la mise à jour.

## En cas de problème

- « Application non installée » ou conflit de signature : une version signée avec une autre clé est déjà installée (l'APK de test). Exporter, la désinstaller, réinstaller depuis Obtainium, importer.
- Obtainium ne voit pas la nouvelle version : vérifier sur GitHub que la release existe et contient bien l'APK (onglet Actions, workflow « Release »).
