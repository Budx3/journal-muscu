# US50 — Isoler les fonctions de l'appareil derrière une couche plateforme

Epic : E6 App native Android · Feature : F6.1 Socle natif · Points : 3
Après le MVP : hors des 43 tickets et des 15 lots.
Configuration Claude Code : niveau 3 · opusplan · high · plan mode oui
Commande : claude --model opusplan --effort high --permission-mode plan
Dépend de : US49, US28, US32

## Contexte
Le minuteur de repos (US28) et le maintien de l'écran allumé (US32) appellent aujourd'hui directement les API du navigateur. Au lot C, le minuteur passera par du code natif dans l'app, tout en continuant de marcher dans la PWA sur ordinateur. Il faut un point unique où l'app choisit la bonne implémentation, avant d'écrire le natif.

## Objectif
En tant que développeur, je veux que les écrans parlent à une interface `RestAlarm` plutôt qu'aux API du navigateur, afin de brancher le natif au lot C sans toucher aux écrans.

## Périmètre
- Inclus : dossier src/platform, interface RestAlarm, implémentation web (le comportement actuel, déplacé), sélection de l'implémentation selon la plateforme, migration des appels existants du minuteur et du Wake Lock.
- Hors périmètre : implémentation native du minuteur, notifications, alarme (lot C, ticket à venir). Aucun changement de comportement visible.

## Spécifications
- Interface (noms indicatifs, à affiner dans le plan) :
  - `start(endAt, label)` : un repos se termine à l'heure endAt ; label = mouvement et série, pour la future notification ;
  - `adjust(newEndAt)` : après −15 s / +15 s ;
  - `cancel()` : Passer, ou fin de l'entraînement ;
  - `getState()` : ce que la plateforme croit en cours, pour se recaler au retour au premier plan ;
  - `keepAwake(on)` : maintien de l'écran allumé.
- La source de vérité reste endAt en IndexedDB (décision du cadrage : « minuteur sur heure de fin »). La couche plateforme n'est qu'un exécutant : elle ne stocke rien.
- Implémentation web : exactement le comportement actuel (vibration au premier plan, Wake Lock redemandé au retour au premier plan). Le spike a montré que l'API Wake Lock web fonctionne aussi dans la WebView Android : on la garde pour les deux cibles.
- Implémentation native : pour l'instant, elle délègue à l'implémentation web. Le lot C la remplira.
- Les écrans et hooks n'importent plus jamais navigator.vibrate ni navigator.wakeLock directement.

## Critères d'acceptation
- [ ] Le minuteur, les boutons −15 s / +15 s / Passer et le maintien de l'écran fonctionnent comme avant, sur le web et dans l'APK.
- [x] Une recherche dans src/ hors de src/platform ne trouve aucun appel direct à navigator.vibrate ni navigator.wakeLock.
- [x] Les tests existants de US28 et US32 passent sans modification de leurs attentes.
- [x] La sélection web/native est couverte par un test unitaire.

## Notes techniques
Dossiers : src/platform (nouveau), src/features/workout (minuteur, Wake Lock). Aucune table Dexie touchée. Décision de référence : docs/strategie-native.md, section Principe d'architecture.

## Comment tester
- Tests unitaires : sélection de l'implémentation ; l'implémentation web reçoit start, adjust et cancel avec les bonnes heures de fin.
- Test e2e mobile : parcours minuteur existant inchangé.
- Vérification manuelle sur téléphone : un repos avec −15 s, +15 s puis Passer, dans l'APK.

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
