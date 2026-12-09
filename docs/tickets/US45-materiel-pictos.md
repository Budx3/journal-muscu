# US45 — Matériel des mouvements, pictogrammes et noms lisibles

Epic : E1 Bibliothèque de mouvements · Feature : F1.4 Repérage visuel · Points : 5
Après le MVP : hors des 43 tickets et des 15 lots (revue UX de décembre 2026).
Configuration Claude Code : niveau 3 · Opus · medium · plan mode oui
Commande : claude --model opus --effort medium --permission-mode plan
Dépend de : US05, US09, US11, US12, US14, US20, US37, US40, US41, US43

## Contexte
Sur le téléphone, le sélecteur d'exercice (US20) est difficile à lire :
- les noms longs sont coupés (« Développé couché b… ») : six variantes du développé couché sont impossibles à distinguer ;
- sans photo (US14), chaque ligne affiche un carré gris vide : rien n'aide à se repérer ;
- le bouton « Ajouter » prend beaucoup de largeur ; le texte paraît trop gros pour la place qui reste ;
- le modèle de données ne connaît pas le matériel : le champ `type` (poids libre, poids du corps, lesté, délesté) décrit la charge, pas l'outil (barre, haltères, poulie…).

Maquette : `docs/design/US45/` (copie du canvas https://claude.ai/artifact/KvtxcUvgaVGaHhXtzHQcmH, décembre 2026). Comme `docs/prototype.dc.html`, ces fichiers se lisent comme source (balisage, tracés SVG, couleurs) :
- `selecteur.dc.html` : sélecteur d'exercice proposé (390 × 844, mode sombre) ;
- `pictogrammes.dc.html` : les 7 dessins de matériel et les 10 teintes de muscle ;
- `poulie-variantes.dc.html` : variantes de la poulie, A retenue.
La maquette montre seulement le filtre « Muscle » ; le filtre « Matériel » décrit ci-dessous s'ajoute en dessous.

## Objectif
En tant qu'utilisateur, je veux reconnaître chaque mouvement d'un coup d'œil (matériel, muscle, nom complet), afin de choisir le bon exercice vite, en salle.

## Périmètre
- Inclus : nouveau champ « matériel » sur le mouvement (base, migration, formulaire, fiche, échange avec Claude, bibliothèque initiale) ; pictogramme par défaut des mouvements sans photo ; filtre « Matériel » à la place du filtre « Type » dans le sélecteur ; noms sur deux lignes ; lignes plus compactes dans le sélecteur d'exercice et la liste des mouvements.
- Hors périmètre : illustrations propres à chaque mouvement ; remplacement de l'emplacement « Image d'illustration » de la fiche ; taille de police système d'Android.

## Spécifications

### Modèle de données : champ `equipment`
- Nouveau champ obligatoire `equipment` sur `movementSchema`, liste fermée (codes stables en base, libellés français à l'écran, B4) :

| Code | Libellé |
| --- | --- |
| `barre` | Barre |
| `halteres` | Haltères |
| `kettlebell` | Kettlebell |
| `poulie` | Poulie |
| `machine` | Machine |
| `poids_du_corps` | Poids du corps |
| `autre` | Autre |

- `type` ne change pas : il garde son rôle pour la charge (poids de corps US42, lest, assistance). Les deux champs sont indépendants : Dips lestés = type lesté + matériel poids du corps ; Tractions assistées à la machine = type délesté + matériel machine.
- Migration Dexie (nouvelle version, `src/data/migrations.ts`) : chaque mouvement existant reçoit un matériel déduit de son nom (table ci-dessous). Aucune autre donnée ne change ; les entraînements et routines ne sont pas touchés.
- Création (US11) : sélecteur « Matériel » obligatoire, en chips, pré-rempli par la déduction depuis le nom tant que l'utilisateur ne l'a pas choisi lui-même.
- Modification (US12) : le matériel se change comme les autres champs.
- Fiche (US10) : le matériel s'affiche avec le muscle et le type.
- Bibliothèque initiale (US43) : `public/bibliotheque-initiale.json` donne le matériel de chacun des 35 mouvements. Un mouvement déjà en base garde le sien.
- Échange avec Claude :
  - export JSON (US37) : `equipment` exporté ;
  - export CSV (US38) : colonne « matériel » ajoutée après « type » ;
  - import JSON (US40) : `equipment` facultatif, pour accepter les fichiers produits avec l'ancien prompt ; absent, il est déduit du nom ; présent mais inconnu, le fichier est rejeté avec un message clair ;
  - prompt de format (US41) et `docs/format-echange.md` : le champ et ses valeurs sont décrits.
  - La version du format d'échange ne change pas (champ ajouté et facultatif à l'import).

### Déduction du matériel depuis le nom
Sert à la migration, à l'import sans matériel et au pré-remplissage du formulaire. Nom sans majuscules ni accents (`normalizeSearch`). Règles lues dans l'ordre, la première qui correspond gagne :

| Matériel | Mots du nom |
| --- | --- |
| Haltères | haltère(s), bulgare, élévation(s) latérale(s), oiseau, marteau |
| Kettlebell | kettlebell |
| Poulie | poulie, câble, vis-à-vis, face pull, tirage |
| Machine | machine, presse, smith, guidée, leg extension, leg curl |
| Barre | barre, squat, soulevé de terre, développé couché, développé militaire, hip thrust |
| Poids du corps | aucun mot reconnu et type poids du corps, lesté ou délesté |
| Autre | aucun mot reconnu |

### Pictogramme par défaut
- Un mouvement sans photo affiche un pictogramme à la place du carré gris. Une photo (US14) reste prioritaire.
- Le dessin dit le matériel (champ `equipment`) : poulie = variante A « tour à câble » ; autre = disque ; tracés dans `docs/design/US45/pictogrammes.dc.html`.
- La couleur dit le muscle principal : fond teinté (environ 20 % de la teinte sur la surface), trait dans la teinte. Une teinte par muscle, plus claire en mode sombre :

| Muscle | Clair | Sombre |
| --- | --- | --- |
| Pectoraux | #e11d48 | #fb7185 |
| Dos | #2563eb | #60a5fa |
| Épaules | #ea580c | #fb923c |
| Biceps | #9333ea | #c084fc |
| Triceps | #db2777 | #f472b6 |
| Quadriceps | #16a34a | #4ade80 |
| Ischios | #0d9488 | #2dd4bf |
| Fessiers | #ca8a04 | #facc15 |
| Mollets | #0891b2 | #22d3ee |
| Abdos | #64748b | #94a3b8 |

- Dessins SVG en trait, intégrés au code (aucune ressource réseau), dans le style de `src/ui/icons.tsx` ; tracés de référence dans l'artboard « Planche des pictogrammes ».
- Pictogramme décoratif (`aria-hidden`) : le nom et le muscle restent écrits à côté.

### Lignes du sélecteur d'exercice (US20)
- Vignette 48 px (au lieu de 40).
- Nom complet sur deux lignes au plus (`line-clamp-2`), 15 px, semi-gras ; jamais coupé en une seule ligne.
- Sous-titre 12 px : « Muscle · Matériel » (ex. « Pectoraux · Haltères ») ; si le type est lesté ou délesté, il est ajouté (ex. « Pectoraux · Poids du corps · Lesté »).
- Boutons « Ajouter » / « Enlever » plus étroits (environ 84 px, texte 14 px), cible tactile ≥ 44 px gardée ; noms accessibles inchangés (« Ajouter X », « Enlever X »).
- Filtre « Matériel » à la place du filtre « Type », sur le même principe (US20) : une ligne de chips à choix unique, « Tous » puis les 7 matériels ; il se combine avec la recherche et le filtre « Muscle ». Le filtre « Type » disparaît du sélecteur (le type reste dans la fiche et le formulaire). `filterMovements` filtre par matériel au lieu du type.
- La recherche trouve aussi le libellé du matériel (« poulie » trouve les mouvements à la poulie, même sans le mot dans le nom).
- Chips de filtre plus petites (32 px de haut, 13 px).

### Liste des mouvements (US09)
- Même vignette (pictogramme ou photo) et nom sur deux lignes au plus.

## Critères d'acceptation
- [x] Étant donné une base existante sans matériel, quand l'app se met à jour, alors chaque mouvement reçoit le matériel déduit de son nom, et entraînements, routines et photos sont intacts.
- [x] Je crée « Écarté poulie vis-à-vis » : le matériel est pré-rempli à Poulie ; je le change en Machine, c'est Machine qui est enregistré.
- [x] Je modifie le matériel d'un mouvement : son pictogramme change partout.
- [x] Un export JSON puis un import redonnent le même matériel ; un fichier sans `equipment` s'importe avec le matériel déduit ; un `equipment` inconnu est rejeté.
- [x] L'export CSV contient la colonne « matériel ».
- [x] Étant donné un mouvement sans photo nommé « Développé couché haltères », quand j'ouvre le sélecteur, alors sa ligne montre le pictogramme haltères dans la couleur des pectoraux.
- [x] Un mouvement avec photo affiche sa photo, pas le pictogramme.
- [x] « Développé couché barre prise large » s'affiche en entier sur deux lignes, sans « … », sur un écran de 390 px.
- [x] Chaque ligne de la table « Mots du nom » donne le bon matériel à la déduction ; un nom sans mot reconnu donne « Poids du corps » ou « Autre » selon le type.
- [x] Dans le sélecteur, le filtre « Matériel » sur Haltères, combiné à « Pectoraux », ne montre que les mouvements pectoraux aux haltères ; « Tous » les remontre tous.
- [x] Les boutons gardent leurs noms accessibles et une cible tactile d'au moins 44 px.
- [x] Mode clair et mode sombre : les pictogrammes restent visibles.

## Notes techniques
- `src/data/migrations.ts` : ne jamais modifier une version publiée, en ajouter une. Mettre à jour `schemas.ts`, `exchangeSchemas.ts` et les fixtures de test.
- Fonction pure `equipmentOf(name, type)` dans `src/lib`, testée seule, utilisée par la migration, l'import et le formulaire.
- Composant de pictogramme dans `src/features/movements` ; `MovementImage` reçoit une solution de repli quand il n'y a pas de photo, pour ne pas dupliquer le choix photo / pictogramme dans chaque liste.
- Les teintes vont dans `src/ui/theme.css` (variables `--jm-muscle-*`), comme les autres couleurs.

## Comment tester
- Tests unitaires attendus : migration (base de la version précédente → matériel rempli, reste intact) ; `equipmentOf` sur les cas de la table ; bibliothèque initiale valide avec matériel ; aller-retour export/import, import sans `equipment`, `equipment` inconnu ; formulaire (pré-remplissage puis choix manuel) ; `filterMovements` par matériel, combiné au groupe et à la recherche ; pictogramme ou photo selon le mouvement ; noms accessibles des boutons inchangés.
- Test e2e mobile attendu : créer un mouvement avec un matériel, le retrouver dans le sélecteur avec son pictogramme et son nom long visible en entier.
- Vérification manuelle sur téléphone : mise à jour de l'app avec mes vraies données (faire un export JSON avant), puis sélecteur filtré sur Pectoraux, en mode sombre, avec la taille de police système habituelle.

## Questions ouvertes
- Aucune.

## Règles de travail
- Tu choisis l'architecture et les outils.
- Demande-moi avant tout choix coûteux ou difficile à défaire : service payant, endroit où sont stockées mes données, accès à des comptes ou à des données sensibles, suppression de fichiers.
- Si ma demande est une mauvaise idée techniquement, dis-le.

## Livraison attendue
À la fin, en plus du résumé, je veux comprendre ce que tu as construit :
1. Un schéma de l'architecture (composants et flux de données), en Mermaid ou en ASCII.
2. Pourquoi ce choix plutôt qu'une alternative, en 3 à 5 lignes.
3. Un concept technique clé à retenir, expliqué depuis les bases, sans jargon non défini.

## Notes de réalisation
- Colonne CSV nommée `materiel`, sans accent, comme les autres en-têtes (`entrainement`, `muscle_principal`).
- Bibliothèque initiale : la déduction du nom, sauf trois choix explicites (Tractions assistées, Dips assistés et Mollets debout : Machine). Une base déjà installée reçoit, elle, la déduction (Poids du corps, Poids du corps, Autre) ; à corriger à la main si besoin.
- Chips compactes : 32 px à l'œil, zone d'appui gardée à 44 px. Chaque filtre tient sur une ligne qui défile de côté.
- Mode clair : avec les teintes du ticket, le trait des fessiers, quadriceps, épaules, mollets et ischios est sous 3:1 sur son fond teinté (2,4 à 2,95:1). Le pictogramme est décoratif, donc acceptable ; à foncer si c'est peu lisible en salle.
