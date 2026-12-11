# US48 — Récap de fin : graphique des séries par muscle

Epic : E3 Entraînement en salle · Feature : F3.4 Chrono et fin · Points : 3
Après le MVP : hors des 43 tickets et des 15 lots.
Configuration Claude Code : niveau 2 · Sonnet · medium · plan mode oui
Commande : claude --model sonnet --effort medium --permission-mode plan
Dépend de : US31, US45

## Contexte
L'écran « Bravo » (US31) donne la durée, le nombre de séries et le volume. Il ne dit pas quels muscles ont travaillé, ni combien. C'est la base pour suivre un objectif de séries par muscle, prévu plus tard.

Maquette : `docs/design/US47-US48/recap-series-par-muscle.dc.html` (copie du canvas https://claude.ai/artifact/5nnx3NLCYNmTqJUd7iFHMe, décembre 2026), à lire comme source.

## Objectif
En tant qu'utilisateur, je veux voir à la fin de l'entraînement un graphique du nombre de séries par muscle, afin de savoir d'un coup d'œil ce que j'ai travaillé.

## Périmètre
- Inclus : carte « Séries par muscle » sur l'écran « Bravo », sous les trois chiffres.
- Hors périmètre : objectifs de séries par muscle ; même graphique dans le détail d'une séance passée (WorkoutDetailPage) ou par semaine (possible plus tard avec le même composant).

## Spécifications

### Comptage
- Seules les séries validées comptent (comme le total « Séries »).
- Une série compte 1 série directe pour le muscle principal du mouvement, et 1 série indirecte pour chacun de ses muscles secondaires.
- Mouvements désactivés compris (un exercice fait garde ses muscles), comme pour le volume.
- Un muscle sans aucune série n'apparaît pas.

### Graphique
- Carte titrée « Séries par muscle », mention « séries validées ».
- Une ligne par muscle : libellé, barre horizontale, valeur.
- Barre en deux parties : directes en couleur pleine, indirectes dans la même teinte à environ 35 % d'opacité. Teinte = `--jm-muscle-*` (US45).
- Longueur proportionnelle au total (directes + indirectes) ; le muscle au plus grand total remplit la piste.
- Valeur à droite : « 6 », ou « 4 +9 » quand il y a des indirectes (le « +9 » plus petit et grisé).
- Tri : directes décroissantes, puis indirectes décroissantes, puis ordre de `MUSCLES`.
- Légende sous les barres : « Directes (muscle principal) » et « + indirectes ».
- Graphique fait à la main en HTML/CSS (aucune bibliothèque de graphiques : hors de la liste des dépendances).
- Accessible : les nombres sont du texte lisible par le lecteur d'écran (liste « Triceps : 4 séries directes, 9 indirectes ») ; les barres sont décoratives (`aria-hidden`).
- Aucune série validée : la carte n'apparaît pas (l'entraînement est de toute façon supprimé, US24).

## Critères d'acceptation
- [x] Étant donné un entraînement terminé avec 3 séries validées de développé couché (pectoraux ; secondaires triceps, épaules) et 4 d'extension triceps poulie (triceps), alors la carte montre les comptes Pectoraux 3, Triceps 4 +3, Épaules 0 +3, dans l'ordre Triceps, Pectoraux, Épaules (règle de tri par directes décroissantes — voir la question tranchée ci-dessous, l'ordre de l'énoncé du ticket n'étant pas celui du tri).
- [x] Une série non validée ne compte pas.
- [x] La barre la plus longue correspond au plus grand total ; les autres sont proportionnelles.
- [x] Les nombres sont lisibles par un lecteur d'écran.
- [x] Mode clair et mode sombre : barres visibles et distinctes (directes / indirectes).

## Notes techniques
- Fonction pure `setsPerMuscle(workout, musclesOf)` dans `src/features/workout/finish.ts` (à côté de `summarizeWorkout`), testée seule ; `musclesOf(movementId)` donne `{ primaryMuscle, secondaryMuscles }` (le sous-ensemble de `Movement` dont `SummaryPage` dispose déjà).
- Composant `SetsPerMuscleChart` dans `src/features/workout`, sans dépendance au reste de l'écran (prend directement le résultat de `setsPerMuscle`), réutilisable ailleurs. Rend `null` sans donnée : la page l'affiche sans condition.

## Comment tester
- Tests unitaires : `setsPerMuscle` (directes, indirectes, séries non validées, mouvement désactivé, mouvement inconnu ignoré, tri), composant (largeurs proportionnelles, valeur « 4 +9 », texte accessible, carte absente sans série).
- Test e2e mobile (`tests/e2e/recap-series-muscle.spec.ts`) : terminer un entraînement et retrouver la carte « Séries par muscle » avec les bons muscles.
- Vérification manuelle sur téléphone : lisibilité en mode sombre et en mode clair.

## Questions ouvertes
- Faut-il plus tard compter une série indirecte comme une demi-série (convention répandue, mais discutée) ? Le ticket garde les deux nombres séparés pour ne pas trancher.
- L'énoncé du ticket citait l'ordre Pectoraux, Triceps, Épaules pour l'exemple des critères d'acceptation, mais la règle de tri énoncée juste avant (directes décroissantes, puis indirectes décroissantes) donne Triceps, Pectoraux, Épaules pour ce même exemple. Décision prise avec l'utilisateur : la règle explicite fait foi.
