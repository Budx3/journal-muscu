# US03 — Rendre l'app installable et utilisable hors ligne

Epic : E0 Socle technique · Feature : F0.2 PWA · Points : 3
Configuration Claude Code : niveau 3 · opusplan · high · plan mode oui
Commande : claude --model opusplan --effort high --permission-mode plan
Dépend de : US02

## Contexte
En salle, le réseau est souvent absent. L'app doit s'ouvrir depuis l'écran d'accueil du téléphone et fonctionner sans connexion.

## Objectif
En tant qu'utilisateur, je veux installer l'app sur mon écran d'accueil et l'ouvrir en mode avion, afin de l'utiliser en salle sans réseau.

## Périmètre
- Inclus : vite-plugin-pwa (Workbox), manifeste (nom, icônes, couleurs neutres, affichage standalone), precache de tous les fichiers du build.
- Hors périmètre : invite de mise à jour (US04), notifications (après le MVP).

## Spécifications
- Nom affiché : « Journal Muscu ». Icônes 192 et 512 px simples et neutres.
- display = standalone, orientation portrait, start_url et scope sous /journal-muscu/.
- Toutes les ressources nécessaires au premier écran sont en precache : en mode avion, l'app s'ouvre complètement.
- Aucune requête réseau à l'exécution (polices incluses dans le build).

## Critères d'acceptation
- [ ] Étant donné Chrome Android sur l'URL Pages, quand j'ouvre le menu, alors « Installer l'application » est proposé.
- [x] Étant donné l'app installée, quand je passe en mode avion et que je l'ouvre, alors l'accueil s'affiche sans erreur.
- [ ] Le score PWA de Lighthouse ne signale aucun critère d'installabilité manquant.
- [ ] L'app installée s'ouvre sans barre d'adresse.

## Notes techniques
vite.config, dossier public/ pour les icônes. Aucune table Dexie touchée.

## Comment tester
- Tests unitaires attendus : aucun.
- Test e2e mobile attendu : vérifier la présence du manifeste et l'enregistrement du service worker.
- Vérification manuelle sur téléphone : installation sur le téléphone, puis ouverture en mode avion.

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
