# US39 — Rappeler de sauvegarder après 14 jours

Epic : E5 Échange avec Claude et sauvegarde · Feature : F5.1 Exporter · Points : 2
Configuration Claude Code : niveau 1 · Sonnet · low · plan mode non
Commande : claude --model sonnet --effort low
Dépend de : US37

## Contexte
Les données n'existent que dans le téléphone (N4). Un rappel limite le risque de perte.

## Objectif
En tant qu'utilisateur, je veux être prévenu quand je n'ai pas sauvegardé depuis 14 jours, afin de ne pas perdre mes données.

## Périmètre
- Inclus : carte d'alerte dans Réglages › Sauvegarde, rappel discret sur l'accueil.
- Hors périmètre : sauvegarde automatique (après le MVP).

## Spécifications
- Si lastExportAt date de plus de 14 jours, ou n'existe pas alors qu'il y a au moins un entraînement : carte orange « Dernière sauvegarde il y a N jours ».
- Sur l'accueil : rappel discret avec lien vers l'export, masquable jusqu'au lendemain.
- Le rappel disparaît après un export.

## Critères d'acceptation
- [ ] Étant donné un dernier export il y a 16 jours, alors la carte affiche « il y a 16 jours ».
- [ ] Après un export, le rappel disparaît.
- [ ] Étant donné aucun entraînement, alors aucun rappel.

## Notes techniques
Table settings (lastExportAt).

> **Note du lot 3** : carte orange : réutiliser la variable `--jm-warning` créée pour le badge « désactivé » (note d'US09) ; si elle n'existe pas encore, l'ajouter dans `src/ui/theme.css` (modes clair et sombre) avec sa paire de contraste dans `src/ui/theme.test.ts`, jamais une couleur en dur. Rappel sur l'accueil : dans l'accueil d'US15.

## Comment tester
- Tests unitaires attendus : calcul du délai et conditions d'affichage.
- Test e2e mobile attendu : aucun.
- Vérification manuelle sur téléphone : —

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
