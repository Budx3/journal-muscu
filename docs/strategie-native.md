# Journal Musculation — Stratégie app native Capacitor (v4, 2026-12-15)

Décision du 14/12 : passer d'une PWA seule à une app Android native via Capacitor, pour avoir notification de repos, bip, écran verrouillé, mini-fenêtre et écran toujours allumé. La PWA reste déployée sur GitHub Pages (ordinateur). iOS toujours hors scope.

## Contexte
- Téléphone de test : Samsung Galaxy A35 (SM-A356B), sous Android 17 d'après la WebView (Chrome 159).
- Pas d'Android Studio installé : les APK sont construits par GitHub Actions.
- À terme, l'app sera partagée : prévoir le Play Store. Auto Blocker de Samsung bloque les APK hors store par défaut ; USE_EXACT_ALARM n'est admise sur le Play Store que pour les apps réveil/agenda ; la vérification de développeur Android devient obligatoire, même hors store, en 2027 dans le monde (sauf installation via ADB sur ses propres appareils).

## Principe d'architecture
- Le minuteur de repos vit côté natif pendant que l'app est en arrière-plan : la WebView est gelée (constaté au spike, voir plus bas).
- Source de vérité inchangée : l'heure de fin du repos (endAt) en IndexedDB ; le JS transmet endAt au natif et se recale au retour au premier plan.
- Couche src/platform/ : interface RestAlarm (start, adjust, cancel, getState, keepAwake), implémentations web et native choisies par Capacitor.isNativePlatform().
- Plugin local en Kotlin (lot C) : notification compte à rebours sur l'écran verrouillé, alarme exacte à endAt, bip + vibration joués par le natif à l'échéance (pas seulement le son du canal), actions -15 s / +15 s / Passer, Picture-in-Picture de l'activité.
- Écran allumé : l'API Wake Lock web fonctionne dans la WebView (spike T5), pas de code natif nécessaire ; la redemander au retour au premier plan.
- Doze : en veille profonde, les alarmes « allowWhileIdle » sont limitées à une toutes les 9 min par app. Résultat du spike non concluant ; à retester passivement (relever l'heure des notifications dans le volet). Repli prévu : alarme de type réveil (setAlarmClock) ou service au premier plan.
- Bonus Live Update : disponible depuis Android 16, le téléphone est en Android 17.

## Signature (décision du 15/12)
- Maintenant : clé de l'app générée par Romain, sauvegardée dans son gestionnaire de mots de passe, copiée en secrets GitHub ; la CI signe les releases ; installation et mises à jour via Obtainium.
- Le jour du Play Store : Play App Signing en fournissant cette même clé à Google (outil PEPK), puis une clé d'envoi séparée pour la CI. Ne pas laisser Google générer une nouvelle clé, sinon les installations hors store ne pourraient plus se mettre à jour.

## Outils
Capacitor 8 (Node 22+, Android Studio Otter ou plus récent si besoin), JDK 21, Kotlin, Gradle · débogage chrome://inspect + Logcat · tests Vitest/Playwright inchangés + scénarios sur téléphone · distribution : GitHub Actions → APK dans GitHub Releases → Obtainium.
Leçons CI : ne pas utiliser android-actions/setup-android (casse ; le SDK Android est préinstallé sur ubuntu-latest) ; actions en v5 ; le dépôt par glisser-déposer sur le web GitHub perd des dossiers : passer par Git ou Claude Code.

## Étape 0 : spike de faisabilité (14/12) — résultats
App jetable « Test Repos » (plugin officiel local-notifications, aucun code natif).
- T1 permissions : OK. Alarmes exactes refusées par défaut, accordées en 10 s via le réglage.
- T2 repos 60 s écran verrouillé : OK, à la seconde, bip + vibration + texte lisible sur l'écran verrouillé.
- T3 3 repos enchaînés : 1re notification à la seconde ; son incertain sur les suivantes (vibration seule ?) → jouer le bip côté natif.
- T4 Doze : notifications délivrées, heure réelle non relevée. Non concluant.
- T5 Wake Lock web : OK.
- T6 bip Web Audio avec musique : bip OK, effet sur la musique à confirmer.
- T7 import JSON (186 Ko) + persistance après fermeture complète : OK.
- Constat clé : après ~1 min en arrière-plan, le JavaScript de la WebView est gelé ; les événements sont rejoués au retour au premier plan.
- Samsung n'a pas tué l'app en ~1 h en arrière-plan.

## Lots et tickets
- 0 Spike : fait.
- A Socle natif : US49 Capacitor + APK en CI (5) · US50 couche plateforme (3) · US51 intégration Android : retour, zones sûres, icône (3) · US52 fichiers natifs + migration des données (5).
- B Distribution : US53 APK signé, releases, Obtainium (5).
- C Repos natif (à écrire après le nouveau test T4) · D Mini-fenêtre PiP · E Live Update.
Epic E6 App native Android, 21 points pour A + B, tous en niveau 3 (opusplan high).
