# Tickets du MVP — Journal Musculation

43 tickets, 144 points (Fibonacci), au format du modèle de l'onglet « Pilotage Claude Code » du cadrage technique.
Un ticket = une US = une session Claude Code = une branche = une PR.

Niveaux Claude Code : niveau 1 = 13 US · niveau 2 = 18 US · niveau 3 = 9 US · niveau 4 = 3 US.

Ordre conseillé : E0, puis E1, puis E2 et E3, enfin E4 et E5. Dans chaque epic, suivre la colonne « Dépend de ».

Phrase de lancement (remplacer USxx et le nom de fichier) :

> Lis CLAUDE.md puis docs/tickets/USxx-....md. Propose un plan et attends ma validation. Ensuite implémente sur la branche usxx-nom-court, lance lint, tests et build, ouvre la PR avec gh, et termine par la section Livraison attendue.

Écran de référence : `docs/prototype.dc.html` est une copie du wireframe MVP (décembre 2026). Il ne s'ouvre pas seul (format de l'outil de design) : il se lit comme source (balisage des écrans, textes, règles de démonstration). Le style y est indicatif ; les couleurs de l'app viennent du thème (`src/ui/theme.css`, US08).

## Questions ouvertes à trancher

- ~~US40 : Que faire d'une movementKey inconnue ?~~ Tranchée au lot 15 : rejet du fichier.
- US43 : La liste exacte des mouvements est générée avec Claude et relue par l'utilisateur avant le merge.

## E0 — Socle technique (25 pts)

| US | Titre | Feature | Pts | Niveau | Dépend de |
| --- | --- | --- | --- | --- | --- |
| [US01](US01-projet-ci.md) | Initialiser le projet et la CI | F0.1 | 2 | 3 | aucune (B5 fait) |
| [US02](US02-deploiement-pages.md) | Déployer automatiquement sur GitHub Pages | F0.1 | 2 | 2 | US01 |
| [US03](US03-pwa-hors-ligne.md) | Rendre l'app installable et utilisable hors ligne | F0.2 | 3 | 3 | US02 |
| [US04](US04-invite-mise-a-jour.md) | Proposer la mise à jour quand une nouvelle version est publiée | F0.2 | 2 | 2 | US03 |
| [US05](US05-dexie-zod-migrations.md) | Créer la base locale, les schémas et les migrations | F0.3 | 5 | 4 | US01 |
| [US06](US06-stockage-persistant.md) | Demander le stockage persistant | F0.3 | 1 | 1 | US05 |
| [US07](US07-navigation.md) | Mettre en place l'en-tête et la navigation | F0.4 | 5 | 3 | US01 |
| [US08](US08-composants-theme.md) | Créer les composants partagés et le thème neutre | F0.4 | 5 | 2 | US01 |

## E1 — Bibliothèque de mouvements (23 pts)

| US | Titre | Feature | Pts | Niveau | Dépend de |
| --- | --- | --- | --- | --- | --- |
| [US09](US09-liste-mouvements.md) | Lister, rechercher et filtrer les mouvements | F1.1 | 3 | 2 | US05, US07, US08 |
| [US10](US10-fiche-mouvement.md) | Afficher la fiche d'un mouvement | F1.2 | 3 | 2 | US09 |
| [US11](US11-creer-mouvement.md) | Créer un mouvement | F1.3 | 5 | 2 | US09 |
| [US12](US12-modifier-mouvement.md) | Modifier un mouvement | F1.3 | 2 | 1 | US11 |
| [US13](US13-desactiver-mouvement.md) | Désactiver et réactiver un mouvement | F1.3 | 3 | 2 | US10 |
| [US14](US14-photo-mouvement.md) | Ajouter une photo à un mouvement | F1.4 | 5 | 3 | US11 |
| [US43](US43-bibliotheque-initiale.md) | Charger la bibliothèque initiale au premier lancement | F1.1 | 2 | 2 | US05 |

## E2 — Routines (27 pts)

| US | Titre | Feature | Pts | Niveau | Dépend de |
| --- | --- | --- | --- | --- | --- |
| [US15](US15-routines-accueil.md) | Afficher les routines sur l'accueil | F2.1 | 3 | 2 | US07, US08, US05 |
| [US16](US16-editeur-routine.md) | Créer et éditer une routine | F2.2 | 5 | 2 | US15, US20 |
| [US17](US17-reordonner-routine.md) | Réordonner les exercices d'une routine par glisser-déposer | F2.2 | 5 | 3 | US16 |
| [US18](US18-series-prevues.md) | Saisir les séries prévues et le repos d'un exercice de routine | F2.2 | 5 | 2 | US16, US25 |
| [US19](US19-enregistrer-routine.md) | Enregistrer une routine | F2.2 | 2 | 1 | US16 |
| [US20](US20-selecteur-exercice.md) | Créer le sélecteur d'exercice partagé | F2.3 | 5 | 3 | US09, US08 |
| [US21](US21-entrainement-vers-routine.md) | Enregistrer un entraînement comme routine | F2.4 | 2 | 2 | US16, US18, US31 |

## E3 — Entraînement en salle (42 pts)

| US | Titre | Feature | Pts | Niveau | Dépend de |
| --- | --- | --- | --- | --- | --- |
| [US22](US22-entrainement-libre.md) | Démarrer un entraînement libre | F3.1 | 2 | 1 | US07, US05, US20 |
| [US23](US23-depuis-routine.md) | Démarrer un entraînement depuis une routine | F3.1 | 3 | 2 | US15, US18, US22 |
| [US24](US24-reprise-un-seul-en-cours.md) | Reprendre l'entraînement en cours et gérer l'entraînement vide | F3.1 | 5 | 3 | US22, US23 |
| [US25](US25-lignes-de-serie.md) | Saisir et valider les séries | F3.2 | 8 | 3 | US22 |
| [US26](US26-derniere-fois.md) | Afficher la colonne « Dernière fois » | F3.2 | 3 | 2 | US25, US05 |
| [US27](US27-note-exercice.md) | Ajouter une note à un exercice | F3.2 | 2 | 1 | US25, US08 |
| [US28](US28-minuteur-repos.md) | Lancer le minuteur de repos à la validation d'une série | F3.3 | 8 | 4 | US25 |
| [US29](US29-reglage-repos.md) | Régler le repos d'un exercice pendant l'entraînement | F3.3 | 2 | 1 | US28 |
| [US30](US30-chrono.md) | Afficher le chrono de l'entraînement | F3.4 | 2 | 1 | US22 |
| [US31](US31-terminer-resume.md) | Terminer l'entraînement et afficher le résumé | F3.4 | 3 | 2 | US25, US24, US42 |
| [US32](US32-ecran-allume.md) | Garder l'écran allumé pendant l'entraînement | F3.4 | 2 | 2 | US22 |
| [US42](US42-poids-de-corps.md) | Saisir le poids de corps et le copier dans l'entraînement | F3.1 | 2 | 2 | US05, US07, US08 |

## E4 — Historique (11 pts)

| US | Titre | Feature | Pts | Niveau | Dépend de |
| --- | --- | --- | --- | --- | --- |
| [US33](US33-liste-historique.md) | Lister les entraînements passés | F4.1 | 2 | 1 | US31, US07 |
| [US34](US34-detail-entrainement.md) | Afficher le détail d'un entraînement | F4.1 | 2 | 1 | US33, US21 |
| [US35](US35-editer-entrainement.md) | Éditer un entraînement passé | F4.2 | 5 | 3 | US34, US20, US25 |
| [US36](US36-supprimer-entrainement.md) | Supprimer un entraînement | F4.2 | 2 | 1 | US35 |

## E5 — Échange avec Claude et sauvegarde (16 pts)

| US | Titre | Feature | Pts | Niveau | Dépend de |
| --- | --- | --- | --- | --- | --- |
| [US37](US37-export-json.md) | Exporter toutes les données en JSON | F5.1 | 3 | 2 | US05 |
| [US38](US38-export-csv.md) | Exporter l'historique en CSV | F5.1 | 2 | 1 | US37 |
| [US39](US39-rappel-sauvegarde.md) | Rappeler de sauvegarder après 14 jours | F5.1 | 2 | 1 | US37 |
| [US40](US40-import-json.md) | Importer un fichier JSON produit par Claude | F5.2 | 8 | 4 | US05, US37 |
| [US41](US41-prompt-format.md) | Fournir le prompt de format pour Claude | F5.3 | 1 | 1 | US40 |

## Après le MVP

Hors des 43 tickets et des 15 lots ci-dessus.

| US | Titre | Feature | Pts | Niveau | Dépend de |
| --- | --- | --- | --- | --- | --- |
| [US44](US44-reordonner-entrainement.md) | Réordonner les exercices pendant l'entraînement | F3.2 | 3 | 2 | US17, US24, US25 |
| [US45](US45-materiel-pictos.md) | Matériel des mouvements, pictogrammes et noms lisibles | F1.4 | 5 | 3 | US05, US09, US11, US12, US14, US20, US37, US40, US41, US43 |
| [US46](US46-remplacer-supprimer-exercice.md) | Remplacer ou supprimer un exercice de l'entraînement et de la routine | F3.2 | 5 | 2 | US16, US20, US22, US23, US25, US45 |

## E6 — App native Android (21 pts)

Après le MVP. Passage de la PWA à une app Android via Capacitor, pour le minuteur sur écran verrouillé (lot C, à venir). Stratégie, résultats du spike sur le Samsung A35 et décisions : `docs/strategie-native.md`.

| US | Titre | Feature | Pts | Niveau | Dépend de |
| --- | --- | --- | --- | --- | --- |
| [US49](US49-socle-capacitor.md) | Emballer l'app dans Capacitor et produire un APK en CI | F6.1 | 5 | 3 | US02, US03, US32 |
| [US50](US50-couche-plateforme.md) | Isoler les fonctions de l'appareil derrière une couche plateforme | F6.1 | 3 | 3 | US49, US28, US32 |
| [US51](US51-integration-android.md) | Faire se comporter l'app comme une app Android | F6.1 | 3 | 3 | US49, US07 |
| [US52](US52-fichiers-natifs-migration.md) | Exporter et importer des fichiers dans l'app native, et migrer mes données | F6.2 | 5 | 3 | US49, US50, US37, US38, US39, US40 |
| [US53](US53-apk-signe-releases.md) | Publier un APK signé à chaque version et l'installer avec Obtainium | F6.3 | 5 | 3 | US49 |

Question ouverte : appId de l'app (US49), à valider par Romain avant le lot 16. Il est définitif.
