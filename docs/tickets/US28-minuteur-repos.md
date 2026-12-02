# US28 — Lancer le minuteur de repos à la validation d'une série

Epic : E3 Entraînement en salle · Feature : F3.3 Minuteur · Points : 8
Configuration Claude Code : niveau 4 · Opus · xhigh · plan mode oui + review à froid
Commande : claude --model opus --effort xhigh --permission-mode plan
Dépend de : US25

## Contexte
Le repos est la partie la plus fragile techniquement : l'écran se verrouille, l'app passe en arrière-plan, et un compte à rebours JavaScript s'y arrête.

## Objectif
En tant qu'utilisateur, je veux qu'un minuteur de repos démarre quand je valide une série et me prévienne à la fin, afin de reprendre au bon moment.

## Périmètre
- Inclus : démarrage auto à la validation, bandeau (temps restant, −15 s, +15 s, Passer), vibration à la fin, toast « Fin du repos ».
- Hors périmètre : notification écran verrouillé (après le MVP), réglage du repos (US29).

## Spécifications
- Durée = repos de l'exercice (restSec).
- On stocke l'heure de fin, pas un compte à rebours : au retour au premier plan, le temps restant est recalculé et juste.
- Si la fin est passée pendant l'arrière-plan, le bandeau disparaît au retour et le toast s'affiche.
- Vibration (Vibration API) seulement si l'app est au premier plan.
- Valider une nouvelle série relance le minuteur ; annuler une validation ne l'arrête pas.
- −15 s ne descend pas sous 0 ; Passer arrête le minuteur.
- Le bandeau reste visible en haut de l'écran d'entraînement pendant le défilement.
- L'état du minuteur survit à un rechargement (heure de fin enregistrée).
- Écran de référence : docs/prototype.dc.html, bandeau bleu « Repos ».

## Critères d'acceptation
- [ ] Étant donné un repos de 2:00, quand je valide une série, alors le bandeau affiche 2:00 et décompte.
- [ ] Étant donné 1:30 restant, quand je verrouille l'écran 60 s puis reviens, alors le bandeau affiche 0:30 (± 1 s).
- [ ] Étant donné la fin atteinte au premier plan, alors le téléphone vibre et le toast s'affiche.
- [ ] +15 s et −15 s modifient l'heure de fin ; Passer fait disparaître le bandeau.
- [ ] Après un rechargement de l'app, le minuteur reprend au bon temps restant.
- [ ] Étant donné un minuteur en cours, quand je valide une autre série, alors le minuteur repart avec le repos complet de l'exercice.

## Notes techniques
src/features/workout (minuteur basé sur l'heure de fin). Aucun setInterval comme source de vérité. Review à froid obligatoire.

## Comment tester
- Tests unitaires attendus : calcul du temps restant avec horloge simulée (avance du temps, arrière-plan).
- Test e2e mobile attendu : validation d'une série et présence du bandeau.
- Vérification manuelle sur téléphone : verrouiller le téléphone pendant un repos.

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
