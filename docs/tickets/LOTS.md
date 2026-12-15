# Lots de développement — scripts Claude Code

43 tickets regroupés en 15 lots. Un lot = une session Claude Code = un seul passage de tests à la fin.

## Règles de regroupement

- **Le niveau du lot est celui de son ticket le plus exigeant.** Un ticket L1 dans un lot L3 coûte un peu plus cher, mais évite une session et un passage de tests.
- **Environ 13 points maximum par lot.** Au-delà, la session perd le fil et la relecture devient pénible.
- **Les tickets L4 (US05, US28, US40) ont leur propre lot**, suivi d'une revue à froid dans une nouvelle session.
- **Les lots respectent les dépendances.** Dans l'ordre ci-dessous, chaque lot ne dépend que de lots déjà faits.

## Mode d'emploi

1. Ouvre un terminal dans le dossier `Journal Mus`.
2. Lance la commande du lot (modèle et effort sont dans la commande).
3. Colle le prompt. En mode plan, valide le plan proposé, puis laisse travailler.
4. À la fin, fais la vérification manuelle du lot sur le téléphone, une seule fois.
5. Lot suivant : nouvelle session (`/clear` ou nouveau terminal).

Si ta version de Claude Code refuse une option de la commande, vérifie avec `claude --help` et règle le modèle avec `/model` dans la session.

## Vue d'ensemble

| Lot | Tickets | Pts | Niveau |
|---|---|---|---|
| 1. Socle projet, CI et PWA | US01, US02, US03, US04 | 9 | L3 |
| 2. Base locale | US05, US06 | 6 | L4 |
| 3. En-tête, navigation et composants | US07, US08 | 10 | L3 |
| 4. Bibliothèque : chargement, liste, fiche | US43, US09, US10 | 8 | L2 |
| 5. Bibliothèque : créer, modifier, désactiver | US11, US12, US13 | 10 | L2 |
| 6. Photo et sélecteur partagé | US14, US20 | 10 | L3 |
| 7. Entraînement libre et poids de corps | US22, US42, US30, US32 | 8 | L2 |
| 8. Saisie des séries | US25, US27, US26 | 13 | L3 |
| 9. Minuteur de repos | US28, US29 | 10 | L4 |
| 10. Routines : accueil, éditeur, enregistrement | US15, US16, US19 | 10 | L2 |
| 11. Routines : glisser-déposer et séries prévues | US17, US18 | 10 | L3 |
| 12. Démarrer depuis une routine, reprendre, terminer | US23, US24, US31, US21 | 13 | L3 |
| 13. Historique | US33, US34, US35, US36 | 11 | L3 |
| 14. Export et rappel de sauvegarde | US37, US38, US39 | 7 | L2 |
| 15. Import depuis Claude | US40, US41 | 9 | L4 |

Total : 144 points.

Conseil PM : le lot 14 (export) ne dépend que de la base. Fais-le juste après le lot 9, avant d'utiliser l'app en salle pour de vrai, pour pouvoir sauvegarder tes données dès le premier entraînement.

---

## Lot 1 — Socle projet, CI et PWA

**4 tickets · 9 pts · L3 : opusplan · effort high · mode plan**  
Vérification manuelle : L'app s'installe sur le téléphone depuis GitHub Pages et s'ouvre en mode avion.

Commande :

```
claude --model opusplan --effort high --permission-mode plan
```

Prompt :

```
Lot 1 — Socle projet, CI et PWA (4 tickets, 9 points)

Lis docs/tickets/README.md, puis ces tickets, dans cet ordre :
- docs/tickets/US01-projet-ci.md — Initialiser le projet et la CI
- docs/tickets/US02-deploiement-pages.md — Déployer automatiquement sur GitHub Pages
- docs/tickets/US03-pwa-hors-ligne.md — Rendre l'app installable et utilisable hors ligne
- docs/tickets/US04-invite-mise-a-jour.md — Proposer la mise à jour quand une nouvelle version est publiée

Tu es en mode plan : présente UN seul plan pour tout le lot, ticket par ticket, puis attends ma validation.
Règles du lot :
- Implémente les tickets dans l'ordre ci-dessus. Un commit par ticket, message « USxx : titre du ticket ».
- Pour chaque ticket, écris les tests unitaires et e2e demandés dans sa section « Comment tester ».
- Coche dans chaque fichier de ticket les critères d'acceptation couverts par un test.
- Ne lance la suite complète (lint, tests unitaires, e2e Playwright, build) qu'à la fin du lot, puis corrige jusqu'à tout vert.
- Ne touche à aucun ticket hors de ce lot. Si une question ouverte ou une contradiction bloque, arrête-toi et pose-moi la question au lieu de choisir.

Termine par un récap court :
1. Tickets faits et commits.
2. Critères non couverts par un test, avec la raison.
3. Une seule liste de vérifications à faire à la main sur le téléphone pour tout le lot.
```

---

## Lot 2 — Base locale

**2 tickets · 6 pts · L4 : Opus · effort xhigh · mode plan + revue à froid**  
Vérification manuelle : Rien de visible : la revue à froid remplace le test manuel.

Commande :

```
claude --model opus --effort xhigh --permission-mode plan
```

Prompt :

```
Lot 2 — Base locale (2 tickets, 6 points)

Lis docs/tickets/README.md, puis ces tickets, dans cet ordre :
- docs/tickets/US05-dexie-zod-migrations.md — Créer la base locale, les schémas et les migrations
- docs/tickets/US06-stockage-persistant.md — Demander le stockage persistant

Tu es en mode plan : présente UN seul plan pour tout le lot, ticket par ticket, puis attends ma validation.
Règles du lot :
- Implémente les tickets dans l'ordre ci-dessus. Un commit par ticket, message « USxx : titre du ticket ».
- Pour chaque ticket, écris les tests unitaires et e2e demandés dans sa section « Comment tester ».
- Coche dans chaque fichier de ticket les critères d'acceptation couverts par un test.
- Ne lance la suite complète (lint, tests unitaires, e2e Playwright, build) qu'à la fin du lot, puis corrige jusqu'à tout vert.
- Ne touche à aucun ticket hors de ce lot. Si une question ouverte ou une contradiction bloque, arrête-toi et pose-moi la question au lieu de choisir.

Termine par un récap court :
1. Tickets faits et commits.
2. Critères non couverts par un test, avec la raison.
3. Une seule liste de vérifications à faire à la main sur le téléphone pour tout le lot.
```

Revue à froid (nouvelle session, même commande) :

```
Revue à froid du lot 2 (US05, US06).

Tu n'as pas écrit ce code. Lis les tickets concernés dans docs/tickets/, puis le diff des commits de ces tickets.
Ne modifie rien. Cherche :
- les critères d'acceptation mal ou pas testés ;
- les cas limites oubliés (rechargement de l'app, écran verrouillé, données vides, erreur au milieu d'une écriture) ;
- tout risque de perte ou de corruption de données.
Donne une liste classée : bloquant, à corriger, remarque. Pour chaque point : fichier, ligne, scénario qui casse.
```

---

## Lot 3 — En-tête, navigation et composants

**2 tickets · 10 pts · L3 : opusplan · effort high · mode plan**  
Vérification manuelle : Naviguer entre accueil, historique et réglages sur le téléphone.

Commande :

```
claude --model opusplan --effort high --permission-mode plan
```

Prompt :

```
Lot 3 — En-tête, navigation et composants (2 tickets, 10 points)

Lis docs/tickets/README.md, puis ces tickets, dans cet ordre :
- docs/tickets/US07-navigation.md — Mettre en place l'en-tête et la navigation
- docs/tickets/US08-composants-theme.md — Créer les composants partagés et le thème neutre

Tu es en mode plan : présente UN seul plan pour tout le lot, ticket par ticket, puis attends ma validation.
Règles du lot :
- Implémente les tickets dans l'ordre ci-dessus. Un commit par ticket, message « USxx : titre du ticket ».
- Pour chaque ticket, écris les tests unitaires et e2e demandés dans sa section « Comment tester ».
- Coche dans chaque fichier de ticket les critères d'acceptation couverts par un test.
- Ne lance la suite complète (lint, tests unitaires, e2e Playwright, build) qu'à la fin du lot, puis corrige jusqu'à tout vert.
- Ne touche à aucun ticket hors de ce lot. Si une question ouverte ou une contradiction bloque, arrête-toi et pose-moi la question au lieu de choisir.

Termine par un récap court :
1. Tickets faits et commits.
2. Critères non couverts par un test, avec la raison.
3. Une seule liste de vérifications à faire à la main sur le téléphone pour tout le lot.
```

---

## Lot 4 — Bibliothèque : chargement, liste, fiche

**3 tickets · 8 pts · L2 : Sonnet · effort medium · mode plan**  
Vérification manuelle : Au premier lancement, la bibliothèque est remplie ; recherche et filtres marchent.

Commande :

```
claude --model sonnet --effort medium --permission-mode plan
```

Prompt :

```
Lot 4 — Bibliothèque : chargement, liste, fiche (3 tickets, 8 points)

Lis docs/tickets/README.md, puis ces tickets, dans cet ordre :
- docs/tickets/US43-bibliotheque-initiale.md — Charger la bibliothèque initiale au premier lancement
- docs/tickets/US09-liste-mouvements.md — Lister, rechercher et filtrer les mouvements
- docs/tickets/US10-fiche-mouvement.md — Afficher la fiche d'un mouvement

Tu es en mode plan : présente UN seul plan pour tout le lot, ticket par ticket, puis attends ma validation.
Règles du lot :
- Implémente les tickets dans l'ordre ci-dessus. Un commit par ticket, message « USxx : titre du ticket ».
- Pour chaque ticket, écris les tests unitaires et e2e demandés dans sa section « Comment tester ».
- Coche dans chaque fichier de ticket les critères d'acceptation couverts par un test.
- Ne lance la suite complète (lint, tests unitaires, e2e Playwright, build) qu'à la fin du lot, puis corrige jusqu'à tout vert.
- Ne touche à aucun ticket hors de ce lot. Si une question ouverte ou une contradiction bloque, arrête-toi et pose-moi la question au lieu de choisir.

Termine par un récap court :
1. Tickets faits et commits.
2. Critères non couverts par un test, avec la raison.
3. Une seule liste de vérifications à faire à la main sur le téléphone pour tout le lot.
```

---

## Lot 5 — Bibliothèque : créer, modifier, désactiver

**3 tickets · 10 pts · L2 : Sonnet · effort medium · mode plan**  
Vérification manuelle : Créer, modifier puis désactiver un mouvement ; il disparaît du sélecteur.

Commande :

```
claude --model sonnet --effort medium --permission-mode plan
```

Prompt :

```
Lot 5 — Bibliothèque : créer, modifier, désactiver (3 tickets, 10 points)

Lis docs/tickets/README.md, puis ces tickets, dans cet ordre :
- docs/tickets/US11-creer-mouvement.md — Créer un mouvement
- docs/tickets/US12-modifier-mouvement.md — Modifier un mouvement
- docs/tickets/US13-desactiver-mouvement.md — Désactiver et réactiver un mouvement

Tu es en mode plan : présente UN seul plan pour tout le lot, ticket par ticket, puis attends ma validation.
Règles du lot :
- Implémente les tickets dans l'ordre ci-dessus. Un commit par ticket, message « USxx : titre du ticket ».
- Pour chaque ticket, écris les tests unitaires et e2e demandés dans sa section « Comment tester ».
- Coche dans chaque fichier de ticket les critères d'acceptation couverts par un test.
- Ne lance la suite complète (lint, tests unitaires, e2e Playwright, build) qu'à la fin du lot, puis corrige jusqu'à tout vert.
- Ne touche à aucun ticket hors de ce lot. Si une question ouverte ou une contradiction bloque, arrête-toi et pose-moi la question au lieu de choisir.

Termine par un récap court :
1. Tickets faits et commits.
2. Critères non couverts par un test, avec la raison.
3. Une seule liste de vérifications à faire à la main sur le téléphone pour tout le lot.
```

---

## Lot 6 — Photo et sélecteur partagé

**2 tickets · 10 pts · L3 : opusplan · effort high · mode plan**  
Vérification manuelle : Prendre une photo d'un mouvement ; ouvrir le sélecteur, ajouter puis enlever.

Commande :

```
claude --model opusplan --effort high --permission-mode plan
```

Prompt :

```
Lot 6 — Photo et sélecteur partagé (2 tickets, 10 points)

Lis docs/tickets/README.md, puis ces tickets, dans cet ordre :
- docs/tickets/US14-photo-mouvement.md — Ajouter une photo à un mouvement
- docs/tickets/US20-selecteur-exercice.md — Créer le sélecteur d'exercice partagé

Tu es en mode plan : présente UN seul plan pour tout le lot, ticket par ticket, puis attends ma validation.
Règles du lot :
- Implémente les tickets dans l'ordre ci-dessus. Un commit par ticket, message « USxx : titre du ticket ».
- Pour chaque ticket, écris les tests unitaires et e2e demandés dans sa section « Comment tester ».
- Coche dans chaque fichier de ticket les critères d'acceptation couverts par un test.
- Ne lance la suite complète (lint, tests unitaires, e2e Playwright, build) qu'à la fin du lot, puis corrige jusqu'à tout vert.
- Ne touche à aucun ticket hors de ce lot. Si une question ouverte ou une contradiction bloque, arrête-toi et pose-moi la question au lieu de choisir.

Termine par un récap court :
1. Tickets faits et commits.
2. Critères non couverts par un test, avec la raison.
3. Une seule liste de vérifications à faire à la main sur le téléphone pour tout le lot.
```

---

## Lot 7 — Entraînement libre et poids de corps

**4 tickets · 8 pts · L2 : Sonnet · effort medium · mode plan**  
Vérification manuelle : Démarrer un entraînement libre, voir le chrono, l'écran reste allumé.

Commande :

```
claude --model sonnet --effort medium --permission-mode plan
```

Prompt :

```
Lot 7 — Entraînement libre et poids de corps (4 tickets, 8 points)

Lis docs/tickets/README.md, puis ces tickets, dans cet ordre :
- docs/tickets/US22-entrainement-libre.md — Démarrer un entraînement libre
- docs/tickets/US42-poids-de-corps.md — Saisir le poids de corps et le copier dans l'entraînement
- docs/tickets/US30-chrono.md — Afficher le chrono de l'entraînement
- docs/tickets/US32-ecran-allume.md — Garder l'écran allumé pendant l'entraînement

Tu es en mode plan : présente UN seul plan pour tout le lot, ticket par ticket, puis attends ma validation.
Règles du lot :
- Implémente les tickets dans l'ordre ci-dessus. Un commit par ticket, message « USxx : titre du ticket ».
- Pour chaque ticket, écris les tests unitaires et e2e demandés dans sa section « Comment tester ».
- Coche dans chaque fichier de ticket les critères d'acceptation couverts par un test.
- Ne lance la suite complète (lint, tests unitaires, e2e Playwright, build) qu'à la fin du lot, puis corrige jusqu'à tout vert.
- Ne touche à aucun ticket hors de ce lot. Si une question ouverte ou une contradiction bloque, arrête-toi et pose-moi la question au lieu de choisir.

Termine par un récap court :
1. Tickets faits et commits.
2. Critères non couverts par un test, avec la raison.
3. Une seule liste de vérifications à faire à la main sur le téléphone pour tout le lot.
```

---

## Lot 8 — Saisie des séries

**3 tickets · 13 pts · L3 : opusplan · effort high · mode plan**  
Vérification manuelle : Faire un vrai entraînement de 3 exercices : séries, notes, colonne Dernière fois.

Commande :

```
claude --model opusplan --effort high --permission-mode plan
```

Prompt :

```
Lot 8 — Saisie des séries (3 tickets, 13 points)

Lis docs/tickets/README.md, puis ces tickets, dans cet ordre :
- docs/tickets/US25-lignes-de-serie.md — Saisir et valider les séries
- docs/tickets/US27-note-exercice.md — Ajouter une note à un exercice
- docs/tickets/US26-derniere-fois.md — Afficher la colonne « Dernière fois »

Tu es en mode plan : présente UN seul plan pour tout le lot, ticket par ticket, puis attends ma validation.
Règles du lot :
- Implémente les tickets dans l'ordre ci-dessus. Un commit par ticket, message « USxx : titre du ticket ».
- Pour chaque ticket, écris les tests unitaires et e2e demandés dans sa section « Comment tester ».
- Coche dans chaque fichier de ticket les critères d'acceptation couverts par un test.
- Ne lance la suite complète (lint, tests unitaires, e2e Playwright, build) qu'à la fin du lot, puis corrige jusqu'à tout vert.
- Ne touche à aucun ticket hors de ce lot. Si une question ouverte ou une contradiction bloque, arrête-toi et pose-moi la question au lieu de choisir.

Termine par un récap court :
1. Tickets faits et commits.
2. Critères non couverts par un test, avec la raison.
3. Une seule liste de vérifications à faire à la main sur le téléphone pour tout le lot.
```

---

## Lot 9 — Minuteur de repos

**2 tickets · 10 pts · L4 : Opus · effort xhigh · mode plan + revue à froid**  
Vérification manuelle : Valider une série, verrouiller l'écran 1 min, revenir : le temps est juste.

Commande :

```
claude --model opus --effort xhigh --permission-mode plan
```

Prompt :

```
Lot 9 — Minuteur de repos (2 tickets, 10 points)

Lis docs/tickets/README.md, puis ces tickets, dans cet ordre :
- docs/tickets/US28-minuteur-repos.md — Lancer le minuteur de repos à la validation d'une série
- docs/tickets/US29-reglage-repos.md — Régler le repos d'un exercice pendant l'entraînement

Tu es en mode plan : présente UN seul plan pour tout le lot, ticket par ticket, puis attends ma validation.
Règles du lot :
- Implémente les tickets dans l'ordre ci-dessus. Un commit par ticket, message « USxx : titre du ticket ».
- Pour chaque ticket, écris les tests unitaires et e2e demandés dans sa section « Comment tester ».
- Coche dans chaque fichier de ticket les critères d'acceptation couverts par un test.
- Ne lance la suite complète (lint, tests unitaires, e2e Playwright, build) qu'à la fin du lot, puis corrige jusqu'à tout vert.
- Ne touche à aucun ticket hors de ce lot. Si une question ouverte ou une contradiction bloque, arrête-toi et pose-moi la question au lieu de choisir.

Termine par un récap court :
1. Tickets faits et commits.
2. Critères non couverts par un test, avec la raison.
3. Une seule liste de vérifications à faire à la main sur le téléphone pour tout le lot.
```

Revue à froid (nouvelle session, même commande) :

```
Revue à froid du lot 9 (US28, US29).

Tu n'as pas écrit ce code. Lis les tickets concernés dans docs/tickets/, puis le diff des commits de ces tickets.
Ne modifie rien. Cherche :
- les critères d'acceptation mal ou pas testés ;
- les cas limites oubliés (rechargement de l'app, écran verrouillé, données vides, erreur au milieu d'une écriture) ;
- tout risque de perte ou de corruption de données.
Donne une liste classée : bloquant, à corriger, remarque. Pour chaque point : fichier, ligne, scénario qui casse.
```

---

## Lot 10 — Routines : accueil, éditeur, enregistrement

**3 tickets · 10 pts · L2 : Sonnet · effort medium · mode plan**  
Vérification manuelle : Créer une routine de 3 exercices et la voir sur l'accueil.

Commande :

```
claude --model sonnet --effort medium --permission-mode plan
```

Prompt :

```
Lot 10 — Routines : accueil, éditeur, enregistrement (3 tickets, 10 points)

Lis docs/tickets/README.md, puis ces tickets, dans cet ordre :
- docs/tickets/US15-routines-accueil.md — Afficher les routines sur l'accueil
- docs/tickets/US16-editeur-routine.md — Créer et éditer une routine
- docs/tickets/US19-enregistrer-routine.md — Enregistrer une routine

Tu es en mode plan : présente UN seul plan pour tout le lot, ticket par ticket, puis attends ma validation.
Règles du lot :
- Implémente les tickets dans l'ordre ci-dessus. Un commit par ticket, message « USxx : titre du ticket ».
- Pour chaque ticket, écris les tests unitaires et e2e demandés dans sa section « Comment tester ».
- Coche dans chaque fichier de ticket les critères d'acceptation couverts par un test.
- Ne lance la suite complète (lint, tests unitaires, e2e Playwright, build) qu'à la fin du lot, puis corrige jusqu'à tout vert.
- Ne touche à aucun ticket hors de ce lot. Si une question ouverte ou une contradiction bloque, arrête-toi et pose-moi la question au lieu de choisir.

Termine par un récap court :
1. Tickets faits et commits.
2. Critères non couverts par un test, avec la raison.
3. Une seule liste de vérifications à faire à la main sur le téléphone pour tout le lot.
```

---

## Lot 11 — Routines : glisser-déposer et séries prévues

**2 tickets · 10 pts · L3 : opusplan · effort high · mode plan**  
Vérification manuelle : Réordonner une routine au doigt, saisir les séries prévues.

Commande :

```
claude --model opusplan --effort high --permission-mode plan
```

Prompt :

```
Lot 11 — Routines : glisser-déposer et séries prévues (2 tickets, 10 points)

Lis docs/tickets/README.md, puis ces tickets, dans cet ordre :
- docs/tickets/US17-reordonner-routine.md — Réordonner les exercices d'une routine par glisser-déposer
- docs/tickets/US18-series-prevues.md — Saisir les séries prévues et le repos d'un exercice de routine

Tu es en mode plan : présente UN seul plan pour tout le lot, ticket par ticket, puis attends ma validation.
Règles du lot :
- Implémente les tickets dans l'ordre ci-dessus. Un commit par ticket, message « USxx : titre du ticket ».
- Pour chaque ticket, écris les tests unitaires et e2e demandés dans sa section « Comment tester ».
- Coche dans chaque fichier de ticket les critères d'acceptation couverts par un test.
- Ne lance la suite complète (lint, tests unitaires, e2e Playwright, build) qu'à la fin du lot, puis corrige jusqu'à tout vert.
- Ne touche à aucun ticket hors de ce lot. Si une question ouverte ou une contradiction bloque, arrête-toi et pose-moi la question au lieu de choisir.

Termine par un récap court :
1. Tickets faits et commits.
2. Critères non couverts par un test, avec la raison.
3. Une seule liste de vérifications à faire à la main sur le téléphone pour tout le lot.
```

---

## Lot 12 — Démarrer depuis une routine, reprendre, terminer

**4 tickets · 13 pts · L3 : opusplan · effort high · mode plan**  
Vérification manuelle : Lancer une routine, fermer l'app, reprendre, terminer, enregistrer comme routine.

Commande :

```
claude --model opusplan --effort high --permission-mode plan
```

Prompt :

```
Lot 12 — Démarrer depuis une routine, reprendre, terminer (4 tickets, 13 points)

Lis docs/tickets/README.md, puis ces tickets, dans cet ordre :
- docs/tickets/US23-depuis-routine.md — Démarrer un entraînement depuis une routine
- docs/tickets/US24-reprise-un-seul-en-cours.md — Reprendre l'entraînement en cours et gérer l'entraînement vide
- docs/tickets/US31-terminer-resume.md — Terminer l'entraînement et afficher le résumé
- docs/tickets/US21-entrainement-vers-routine.md — Enregistrer un entraînement comme routine

Tu es en mode plan : présente UN seul plan pour tout le lot, ticket par ticket, puis attends ma validation.
Règles du lot :
- Implémente les tickets dans l'ordre ci-dessus. Un commit par ticket, message « USxx : titre du ticket ».
- Pour chaque ticket, écris les tests unitaires et e2e demandés dans sa section « Comment tester ».
- Coche dans chaque fichier de ticket les critères d'acceptation couverts par un test.
- Ne lance la suite complète (lint, tests unitaires, e2e Playwright, build) qu'à la fin du lot, puis corrige jusqu'à tout vert.
- Ne touche à aucun ticket hors de ce lot. Si une question ouverte ou une contradiction bloque, arrête-toi et pose-moi la question au lieu de choisir.

Termine par un récap court :
1. Tickets faits et commits.
2. Critères non couverts par un test, avec la raison.
3. Une seule liste de vérifications à faire à la main sur le téléphone pour tout le lot.
```

---

## Lot 13 — Historique

**4 tickets · 11 pts · L3 : opusplan · effort high · mode plan**  
Vérification manuelle : Ouvrir un entraînement passé, corriger une date, le supprimer.

Commande :

```
claude --model opusplan --effort high --permission-mode plan
```

Prompt :

```
Lot 13 — Historique (4 tickets, 11 points)

Lis docs/tickets/README.md, puis ces tickets, dans cet ordre :
- docs/tickets/US33-liste-historique.md — Lister les entraînements passés
- docs/tickets/US34-detail-entrainement.md — Afficher le détail d'un entraînement
- docs/tickets/US35-editer-entrainement.md — Éditer un entraînement passé
- docs/tickets/US36-supprimer-entrainement.md — Supprimer un entraînement

Tu es en mode plan : présente UN seul plan pour tout le lot, ticket par ticket, puis attends ma validation.
Règles du lot :
- Implémente les tickets dans l'ordre ci-dessus. Un commit par ticket, message « USxx : titre du ticket ».
- Pour chaque ticket, écris les tests unitaires et e2e demandés dans sa section « Comment tester ».
- Coche dans chaque fichier de ticket les critères d'acceptation couverts par un test.
- Ne lance la suite complète (lint, tests unitaires, e2e Playwright, build) qu'à la fin du lot, puis corrige jusqu'à tout vert.
- Ne touche à aucun ticket hors de ce lot. Si une question ouverte ou une contradiction bloque, arrête-toi et pose-moi la question au lieu de choisir.

Termine par un récap court :
1. Tickets faits et commits.
2. Critères non couverts par un test, avec la raison.
3. Une seule liste de vérifications à faire à la main sur le téléphone pour tout le lot.
```

---

## Lot 14 — Export et rappel de sauvegarde

**3 tickets · 7 pts · L2 : Sonnet · effort medium · mode plan**  
Vérification manuelle : Exporter en JSON et CSV, ouvrir le CSV sur le PC.

Commande :

```
claude --model sonnet --effort medium --permission-mode plan
```

Prompt :

```
Lot 14 — Export et rappel de sauvegarde (3 tickets, 7 points)

Lis docs/tickets/README.md, puis ces tickets, dans cet ordre :
- docs/tickets/US37-export-json.md — Exporter toutes les données en JSON
- docs/tickets/US38-export-csv.md — Exporter l'historique en CSV
- docs/tickets/US39-rappel-sauvegarde.md — Rappeler de sauvegarder après 14 jours

Tu es en mode plan : présente UN seul plan pour tout le lot, ticket par ticket, puis attends ma validation.
Règles du lot :
- Implémente les tickets dans l'ordre ci-dessus. Un commit par ticket, message « USxx : titre du ticket ».
- Pour chaque ticket, écris les tests unitaires et e2e demandés dans sa section « Comment tester ».
- Coche dans chaque fichier de ticket les critères d'acceptation couverts par un test.
- Ne lance la suite complète (lint, tests unitaires, e2e Playwright, build) qu'à la fin du lot, puis corrige jusqu'à tout vert.
- Ne touche à aucun ticket hors de ce lot. Si une question ouverte ou une contradiction bloque, arrête-toi et pose-moi la question au lieu de choisir.

Termine par un récap court :
1. Tickets faits et commits.
2. Critères non couverts par un test, avec la raison.
3. Une seule liste de vérifications à faire à la main sur le téléphone pour tout le lot.
```

---

## Lot 15 — Import depuis Claude

**2 tickets · 9 pts · L4 : Opus · effort xhigh · mode plan + revue à froid**  
Vérification manuelle : Copier le prompt, faire produire un fichier par Claude, l'importer.

Commande :

```
claude --model opus --effort xhigh --permission-mode plan
```

Prompt :

```
Lot 15 — Import depuis Claude (2 tickets, 9 points)

Lis docs/tickets/README.md, puis ces tickets, dans cet ordre :
- docs/tickets/US40-import-json.md — Importer un fichier JSON produit par Claude
- docs/tickets/US41-prompt-format.md — Fournir le prompt de format pour Claude

Tu es en mode plan : présente UN seul plan pour tout le lot, ticket par ticket, puis attends ma validation.
Règles du lot :
- Implémente les tickets dans l'ordre ci-dessus. Un commit par ticket, message « USxx : titre du ticket ».
- Pour chaque ticket, écris les tests unitaires et e2e demandés dans sa section « Comment tester ».
- Coche dans chaque fichier de ticket les critères d'acceptation couverts par un test.
- Ne lance la suite complète (lint, tests unitaires, e2e Playwright, build) qu'à la fin du lot, puis corrige jusqu'à tout vert.
- Ne touche à aucun ticket hors de ce lot. Si une question ouverte ou une contradiction bloque, arrête-toi et pose-moi la question au lieu de choisir.

Termine par un récap court :
1. Tickets faits et commits.
2. Critères non couverts par un test, avec la raison.
3. Une seule liste de vérifications à faire à la main sur le téléphone pour tout le lot.
```

Revue à froid (nouvelle session, même commande) :

```
Revue à froid du lot 15 (US40, US41).

Tu n'as pas écrit ce code. Lis les tickets concernés dans docs/tickets/, puis le diff des commits de ces tickets.
Ne modifie rien. Cherche :
- les critères d'acceptation mal ou pas testés ;
- les cas limites oubliés (rechargement de l'app, écran verrouillé, données vides, erreur au milieu d'une écriture) ;
- tout risque de perte ou de corruption de données.
Donne une liste classée : bloquant, à corriger, remarque. Pour chaque point : fichier, ligne, scénario qui casse.
```

---

# Après le MVP — App native Android (epic E6)

Stratégie et résultats du spike : `docs/strategie-native.md`. Avant le lot 16, valider l'appId (question ouverte d'US49) : il est définitif.

| Lot | Tickets | Pts | Niveau |
|---|---|---|---|
| 16. Socle natif | US49, US50, US51 | 11 | L3 |
| 17. Données et distribution | US52, US53 | 10 | L3 |

---

## Lot 16 — Socle natif

**3 tickets · 11 pts · L3 : opusplan · effort high · mode plan**  
Vérification manuelle : L'APK du run CI s'installe sur l'A35, tous les parcours marchent comme dans la PWA, le retour Android ne ferme jamais l'app par erreur, la PWA sur GitHub Pages marche toujours.

Commande :

```
claude --model opusplan --effort high --permission-mode plan
```

Prompt :

```
Lot 16 — Socle natif (3 tickets, 11 points)

Lis docs/tickets/README.md et docs/strategie-native.md, puis ces tickets, dans cet ordre :
- docs/tickets/US49-socle-capacitor.md — Emballer l'app dans Capacitor et produire un APK en CI
- docs/tickets/US50-couche-plateforme.md — Isoler les fonctions de l'appareil derrière une couche plateforme
- docs/tickets/US51-integration-android.md — Faire se comporter l'app comme une app Android

Tu es en mode plan : présente UN seul plan pour tout le lot, ticket par ticket, puis attends ma validation.
Règles du lot :
- Implémente les tickets dans l'ordre ci-dessus. Un commit par ticket, message « USxx : titre du ticket ».
- Pour chaque ticket, écris les tests unitaires et e2e demandés dans sa section « Comment tester ».
- Coche dans chaque fichier de ticket les critères d'acceptation couverts par un test.
- Ne lance la suite complète (lint, tests unitaires, e2e Playwright, build) qu'à la fin du lot, puis corrige jusqu'à tout vert.
- Ne touche à aucun ticket hors de ce lot. Si une question ouverte ou une contradiction bloque, arrête-toi et pose-moi la question au lieu de choisir.

Termine par un récap court :
1. Tickets faits et commits.
2. Critères non couverts par un test, avec la raison.
3. Une seule liste de vérifications à faire à la main sur le téléphone pour tout le lot.
```

---

## Lot 17 — Données et distribution

**2 tickets · 10 pts · L3 : opusplan · effort high · mode plan**  
Vérification manuelle : Mes données migrées de la PWA vers l'app avec les mêmes compteurs ; export retrouvé dans Mes fichiers ; release v0.1.1 installée par-dessus v0.1.0 via Obtainium sans perte de données.
À faire par Romain pendant le lot : créer la clé de signature et les 4 secrets GitHub (US53, procédure dans docs/signature.md). Exporter ses données avant d'installer la première release signée.

Commande :

```
claude --model opusplan --effort high --permission-mode plan
```

Prompt :

```
Lot 17 — Données et distribution (2 tickets, 10 points)

Lis docs/tickets/README.md et docs/strategie-native.md, puis ces tickets, dans cet ordre :
- docs/tickets/US52-fichiers-natifs-migration.md — Exporter et importer des fichiers dans l'app native, et migrer mes données
- docs/tickets/US53-apk-signe-releases.md — Publier un APK signé à chaque version et l'installer avec Obtainium

Tu es en mode plan : présente UN seul plan pour tout le lot, ticket par ticket, puis attends ma validation.
Règles du lot :
- Implémente les tickets dans l'ordre ci-dessus. Un commit par ticket, message « USxx : titre du ticket ».
- Pour chaque ticket, écris les tests unitaires et e2e demandés dans sa section « Comment tester ».
- Coche dans chaque fichier de ticket les critères d'acceptation couverts par un test.
- Ne lance la suite complète (lint, tests unitaires, e2e Playwright, build) qu'à la fin du lot, puis corrige jusqu'à tout vert.
- Ne touche à aucun ticket hors de ce lot. Si une question ouverte ou une contradiction bloque, arrête-toi et pose-moi la question au lieu de choisir.

Termine par un récap court :
1. Tickets faits et commits.
2. Critères non couverts par un test, avec la raison.
3. Une seule liste de vérifications à faire à la main sur le téléphone pour tout le lot.
```
