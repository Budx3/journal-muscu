# US53 — Publier un APK signé à chaque version et l'installer avec Obtainium

Epic : E6 App native Android · Feature : F6.3 Distribution · Points : 5
Après le MVP : hors des 43 tickets et des 15 lots.
Configuration Claude Code : niveau 3 · opusplan · high · plan mode oui
Commande : claude --model opusplan --effort high --permission-mode plan
Dépend de : US49

## Contexte
L'APK debug d'US49 est signé avec une clé jetable, différente à chaque build : chaque nouvelle version oblige à désinstaller, donc à perdre ses données. Il faut une clé de signature stable et des versions publiées que le téléphone peut mettre à jour seul. Décision du 15/12 : clé de l'app gérée par Romain (gestionnaire de mots de passe + secret GitHub), puis confiée à Google via Play App Signing le jour où l'app passera sur le Play Store, pour que les deux canaux restent compatibles.

## Objectif
En tant qu'utilisateur, je veux qu'une nouvelle version de l'app arrive sur mon téléphone et se mette à jour sans désinstaller, afin de garder mes données d'une version à l'autre.

## Périmètre
- Inclus : configuration de signature release dans Gradle lue depuis des variables d'environnement, workflow de release déclenché par un tag `v*`, numéro de version automatique, APK signé attaché à la GitHub Release, procédure de création de la clé (exécutée par Romain), procédure d'installation via Obtainium, documentation.
- Hors périmètre : Play Store, bundle .aab, Play App Signing, vérification de développeur Android (2027) : ticket ultérieur.

## Spécifications
- La clé n'est jamais dans le dépôt, ni dans un log, ni dans un artefact. Le workflow la lit depuis 4 secrets GitHub : keystore en base64, mot de passe du keystore, alias, mot de passe de la clé.
- Création de la clé : Claude Code écrit la procédure (commande keytool, RSA 4096, validité ≥ 25 ans) dans docs/signature.md, mais ne la crée pas et ne manipule aucun mot de passe. Romain l'exécute, sauvegarde le keystore et les mots de passe dans son gestionnaire de mots de passe, puis crée les secrets GitHub lui-même.
- Version : versionName = version de package.json (et du tag) ; versionCode strictement croissant, calculé automatiquement. La méthode est à justifier dans le plan.
- Release : `git tag v0.x.y && git push --tags` déclenche le build, signe l'APK, crée la GitHub Release et y attache `journal-muscu-v0.x.y.apk`.
- Les builds de pull request restent en debug, sans accès aux secrets.
- Le dépôt journal-muscu est public : vérifier qu'aucun secret ne peut sortir dans les logs, y compris sur une PR venant d'un fork.
- Obtainium : docs/installation.md explique comment ajouter le dépôt dans Obtainium sur le téléphone pour être prévenu des nouvelles versions et les installer.

## Critères d'acceptation
- [ ] Sans secrets configurés, le workflow de release échoue avec un message clair, sans rien publier.
- [ ] Avec les secrets, un tag v0.1.0 produit une GitHub Release avec un APK signé.
- [ ] `apksigner verify --print-certs` sur l'APK montre le certificat de la clé de Romain, identique sur deux releases successives.
- [ ] L'APK v0.1.1 s'installe par-dessus la v0.1.0 sans désinstaller, et les données sont conservées.
- [ ] Obtainium sur l'A35 détecte la v0.1.1 et propose la mise à jour.
- [ ] Aucun secret dans le dépôt ni dans les logs (vérifier les logs du run).

## Notes techniques
Dossiers : android/app (signingConfig, versions), .github/workflows/ (nouveau workflow release), docs/. Aucune table Dexie touchée.
Attention : l'APK debug installé pendant US49 à US52 est signé avec une autre clé. Il faudra le désinstaller une seule fois avant d'installer la première release signée : exporter mes données juste avant.

## Comment tester
- Tests unitaires : non applicable.
- Test e2e mobile : non applicable.
- Vérification manuelle : release v0.1.0, installation, saisie d'un entraînement, release v0.1.1, mise à jour par Obtainium, l'entraînement est toujours là.

## Questions ouvertes
- Accès sensible : la création des secrets GitHub est faite par Romain, pas par Claude Code. Claude Code s'arrête et demande à ce moment-là.

## Règles de travail
- Tu choisis l'architecture et les outils.
- Demande-moi avant tout choix coûteux ou difficile à défaire : service payant, endroit où sont stockées mes données, accès à des comptes ou à des données sensibles, suppression de fichiers.
- Si ma demande est une mauvaise idée techniquement, dis-le.

## Livraison attendue
À la fin, en plus du résumé, je veux comprendre ce que tu as construit :
1. Un schéma de l'architecture (composants et flux de données), en Mermaid ou en ASCII.
2. Pourquoi ce choix plutôt qu'une alternative, en 3 à 5 lignes.
3. Un concept technique clé à retenir, expliqué depuis les bases, sans jargon non défini.
