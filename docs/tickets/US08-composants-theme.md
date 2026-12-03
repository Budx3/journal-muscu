# US08 — Créer les composants partagés et le thème neutre

Epic : E0 Socle technique · Feature : F0.4 Navigation et UI · Points : 5
Configuration Claude Code : niveau 2 · Sonnet · medium · plan mode oui
Commande : claude --model sonnet --effort medium --permission-mode plan
Dépend de : US01

## Contexte
Les écrans du prototype réutilisent les mêmes briques. Les créer une fois évite 40 variantes. Le design viendra plus tard (N3) : le thème doit pouvoir changer sans toucher aux écrans.

## Objectif
En tant que développeur, je veux une bibliothèque de composants de base et un thème neutre en variables CSS, afin de monter chaque écran vite et de façon cohérente.

## Périmètre
- Inclus : Tailwind, variables CSS de thème, composants Bouton (principal, secondaire, discret, danger, désactivé), Chip (filtre on/off), Carte, Modale du bas, Boîte de confirmation, Toast, Champ texte et nombre, Ligne de liste avec chevron, état vide.
- Hors périmètre : sélecteur d'exercice (US20), ligne de série (US25).

## Spécifications
- Cibles tactiles ≥ 44 px.
- Contraste texte ≥ 4,5:1.
- Toast : 2,2 s, en bas, lu par les lecteurs d'écran (role=status).
- Retour visuel « enregistré » réutilisable : liseré vert qui s'estompe en 1,5 s + message court (utilisé par US27 et US42).
- Écran de référence : docs/prototype.dc.html (style indicatif, pas à copier).

## Critères d'acceptation
- [x] Chaque composant a une page de démonstration ou un test de rendu.
- [x] Changer une variable de couleur modifie tous les composants qui l'utilisent.
- [x] Les boutons désactivés ne déclenchent rien et sont annoncés comme désactivés.
- [x] Le toast disparaît seul après 2,2 s.

## Notes techniques
src/ui. Aucune table Dexie touchée.

## Comment tester
- Tests unitaires attendus : rendu et états de chaque composant.
- Test e2e mobile attendu : aucun.
- Vérification manuelle sur téléphone : parcourir les composants sur le téléphone.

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
