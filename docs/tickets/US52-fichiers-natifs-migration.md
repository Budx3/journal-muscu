# US52 — Exporter et importer des fichiers dans l'app native, et migrer mes données

Epic : E6 App native Android · Feature : F6.2 Données dans l'app native · Points : 5
Après le MVP : hors des 43 tickets et des 15 lots.
Configuration Claude Code : niveau 3 · opusplan · high · plan mode oui
Commande : claude --model opusplan --effort high --permission-mode plan
Dépend de : US49, US50, US37, US38, US39, US40

## Contexte
L'app native a son propre stockage, séparé de Chrome : mes données de la PWA n'y sont pas. Le chemin prévu est d'exporter en JSON depuis la PWA, puis d'importer dans l'app (validé au spike : import d'un fichier de 186 Ko et conservation après fermeture). En revanche, l'export (US37, US38) repose sur un téléchargement de navigateur, qui ne fonctionne en général pas dans une WebView Capacitor.

## Objectif
En tant qu'utilisateur, je veux exporter mes données depuis l'app native et y importer celles de la PWA, afin de ne rien perdre en changeant d'app et de garder mes sauvegardes.

## Périmètre
- Inclus : export JSON et CSV fonctionnels dans l'app native (enregistrer le fichier sur le téléphone et/ou le partager), vérification de l'import JSON (US40) dans l'app native, procédure de migration documentée dans le README.
- Hors périmètre : la logique d'import et de fusion (US40, inchangée), les formats (contrat JSON v1, inchangé), toute synchronisation automatique.

## Spécifications
- Même bouton « Exporter » que sur le web. En natif, l'utilisateur doit pouvoir au minimum :
  - enregistrer le fichier dans un dossier visible (Téléchargements ou Documents) ;
  - ou l'envoyer via la feuille de partage Android (Drive, mail…).
  Le choix exact, et les dépendances (@capacitor/filesystem, @capacitor/share…), sont à justifier dans le plan.
- Le nom de fichier reste celui d'aujourd'hui (journal-muscu-AAAA-MM-JJ.json) et le contenu est identique octet pour octet à l'export web.
- Le rappel d'export à 14 jours (US39) devient plus important : désinstaller l'app efface ses données. Son texte le dit, sans alarmer.
- Pas d'accès large au stockage : aucune permission de type « accès à tous les fichiers ».
- README, section « Passer de la PWA à l'app » : exporter depuis la PWA, installer l'APK, importer, vérifier les compteurs.

## Critères d'acceptation
- [ ] Dans l'APK, « Exporter JSON » produit un fichier que je retrouve dans l'app Mes fichiers ou que je peux partager vers Drive.
- [x] Le fichier exporté depuis l'app native se réimporte sans erreur dans la PWA, et inversement.
- [ ] L'export CSV fonctionne de la même façon.
- [ ] Mes vraies données importées depuis la PWA donnent les mêmes nombres de mouvements, routines et entraînements dans l'app.
- [x] Aucune permission de stockage large dans le manifeste Android.
- [x] Sur le web, export et import fonctionnent exactement comme avant.

## Notes techniques
Dossiers : src/features/exchange, src/platform (ajouter une fonction de sauvegarde de fichier à la couche plateforme d'US50), android/. Tables Dexie lues seulement, aucune écriture nouvelle. Contrat JSON v1 : docs/format-echange.md.

## Comment tester
- Tests unitaires : le contenu exporté est identique quelle que soit la plateforme (la plateforme ne fait que l'écrire).
- Test e2e mobile : export et import web existants inchangés.
- Vérification manuelle sur téléphone : migration réelle de mes données de la PWA vers l'app, puis aller-retour app → PWA.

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
