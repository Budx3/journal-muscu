# US44 — Réordonner les exercices pendant l'entraînement

Epic : E3 Entraînement en salle · Feature : F3.2 Saisie des séries · Points : 3
Après le MVP : hors des 43 tickets et des 15 lots.
Configuration Claude Code : niveau 2 · Sonnet · medium · plan mode oui
Commande : claude --model sonnet --effort medium --permission-mode plan
Dépend de : US17, US24, US25

## Contexte
En salle, une machine occupée oblige souvent à changer l'ordre prévu. L'éditeur de routine sait déjà réordonner par glisser-déposer (US17) ; l'entraînement en cours, non.

## Objectif
En tant qu'utilisateur, je veux déplacer un exercice de l'entraînement en cours en le faisant glisser par sa poignée, afin de suivre l'ordre réel de ma séance.

## Périmètre
- Inclus : poignée ⋮⋮ sur chaque carte d'exercice de l'entraînement, glisser-déposer tactile et souris, alternative sans glisser, enregistrement immédiat.
- Hors périmètre : réordonner les séries d'un exercice ; modifier la routine d'origine.

## Spécifications

### Principe du glisser-déposer (repris d'US17)
- Le glissement démarre seulement depuis la poignée : elle porte `touch-action: none` et capture le pointeur (`setPointerCapture`). Ailleurs, la carte laisse la page défiler normalement.
- Événements de pointeur du navigateur (doigt et souris), sans bibliothèque : `pointerdown` mesure les cartes, `pointermove` déplace la carte glissée, `pointerup` dépose, `pointercancel` annule sans rien changer.
- Position cible : nombre d'autres cartes dont le milieu est au-dessus du milieu de la carte glissée (`dropIndex`).
- Retour visuel : la carte glissée suit le doigt, soulevée (ombre, bordure accent) ; les cartes entre l'origine et la cible glissent d'un cran pour montrer l'emplacement (`shiftOf`).
- Défilement automatique de la page quand le doigt approche du haut ou du bas de l'écran (`autoScrollSpeed`).
- Appui long sur la poignée : pas de menu contextuel.
- Alternative accessible : boutons « Monter X » / « Descendre X », lus par le lecteur d'écran et visibles au focus clavier, désactivés en `aria-disabled` aux extrémités (le focus reste sur le bouton) ; déplacement annoncé (« X déplacé en position 2 sur 4 »).
- Code à réutiliser : `src/features/routines/useDragReorder.ts` et `src/features/routines/dragReorder.ts`. Les déplacer dans `src/ui` (et `src/lib` pour les calculs purs), puisqu'ils servent alors à deux fonctionnalités.

### Propre à l'entraînement
- Les cartes sont hautes (repos, note, séries) : pendant le glissement, les replier à leur titre, sinon un déplacement d'un cran demande un long trajet du doigt. Mesurer les cartes après repli.
- Un champ en cours de saisie perd le focus au début du glissement (le clavier se ferme).
- Écrit en base au lâcher, avec `updateWorkout` et `order` renuméroté de 0 à n − 1 (US24 : chaque modification est écrite immédiatement).
- L'exercice garde ses séries (validées ou non), sa note, son repos et sa colonne « Dernière fois ».
- Le minuteur de repos en cours n'est pas touché.
- La routine d'origine ne change pas (copie, US23) ; « Enregistrer comme routine » (US21) reprend l'ordre réel de l'entraînement.

## Critères d'acceptation
- [ ] Étant donné 3 exercices en cours, quand je glisse le 3e en première position, alors l'ordre devient 3, 1, 2, les numéros se mettent à jour et l'ordre est conservé après fermeture de l'app.
- [ ] Faire défiler l'entraînement en touchant une carte hors poignée (champs compris) ne déplace rien.
- [ ] Les séries validées, la note et le repos suivent l'exercice déplacé ; un repos en cours continue.
- [ ] La routine d'origine garde son ordre.
- [ ] Le déplacement est possible sans glisser (accessibilité).

## Notes techniques
Ne pas recopier le code d'US17 : le partager. Les e2e d'US17 (`tests/e2e/routine-ordre.spec.ts`) montrent comment simuler un doigt avec Playwright (`Input.dispatchTouchEvent`), avec une pause du doigt avant de le lever : sans elle, Chrome lance la page (« fling ») et l'appui suivant ne fait que l'arrêter.

## Comment tester
- Tests unitaires attendus : déplacement d'un exercice dans l'entraînement (ordre, séries, note, repos conservés).
- Test e2e mobile attendu : glisser un exercice au doigt pendant l'entraînement, recharger, l'ordre est conservé.
- Vérification manuelle sur téléphone : glisser au doigt avec des cartes remplies, pendant un repos.

## Questions ouvertes
- Replier les cartes pendant le glissement, ou passer par un mode « Réordonner » qui affiche une liste compacte ?

## Règles de travail
- Tu choisis l'architecture et les outils.
- Demande-moi avant tout choix coûteux ou difficile à défaire : service payant, endroit où sont stockées mes données, accès à des comptes ou à des données sensibles, suppression de fichiers.
- Si ma demande est une mauvaise idée techniquement, dis-le.

## Livraison attendue
À la fin, en plus du résumé, je veux comprendre ce que tu as construit :
1. Un schéma de l'architecture (composants et flux de données), en Mermaid ou en ASCII.
2. Pourquoi ce choix plutôt qu'une alternative, en 3 à 5 lignes.
3. Un concept technique clé à retenir, expliqué depuis les bases, sans jargon non défini.
