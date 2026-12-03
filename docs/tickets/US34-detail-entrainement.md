# US34 — Afficher le détail d'un entraînement

Epic : E4 Historique · Feature : F4.1 Consulter · Points : 2
Configuration Claude Code : niveau 1 · Sonnet · low · plan mode non
Commande : claude --model sonnet --effort low
Dépend de : US33, US21

## Contexte
Revoir un entraînement passé, série par série, avec les notes.

## Objectif
En tant qu'utilisateur, je veux voir le détail d'un entraînement, afin de revoir mes séries et mes notes.

## Périmètre
- Inclus : écran détail : nom, date, durée, séries ; par exercice : note en italique et séries (« Série 1 · 60 kg × 8 · RPE 8 ») ; boutons Éditer et Enregistrer comme routine.
- Hors périmètre : édition (US35).

## Spécifications
- RPE affiché seulement s'il est renseigné.
- Poids du corps : « PDC × 10 ».
- Écran de référence : docs/prototype.dc.html, écran « Détail de l'entraînement ».

## Critères d'acceptation
- [ ] Étant donné une série sans RPE, alors « RPE » n'est pas affiché.
- [ ] La note de l'exercice s'affiche sous son nom.
- [ ] Les boutons Éditer et Enregistrer comme routine sont présents.
- [ ] Quand j'appuie sur Enregistrer comme routine, alors l'éditeur de routine s'ouvre pré-rempli avec les exercices de cet entraînement (même conversion que US21).
- [ ] (reporté de US13) Étant donné un mouvement désactivé, alors le détail d'un entraînement qui l'utilise l'affiche normalement.
- [ ] (reporté de US12) Étant donné un mouvement renommé, alors le détail d'un entraînement passé affiche le nouveau nom.

## Notes techniques
Table workouts en lecture.

## Comment tester
- Tests unitaires attendus : formatage des séries.
- Test e2e mobile attendu : ouverture d'un détail depuis la liste.
- Vérification manuelle sur téléphone : —
- Reporté de US12 et US13 : tests des deux critères ci-dessus sur l'écran de détail.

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
