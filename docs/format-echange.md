# Format d'échange avec Claude

Ce texte est le prompt que copie le bouton « Copier le prompt pour Claude » (Réglages › Importer depuis Claude). Donne-le à Claude, puis importe le fichier JSON qu'il produit.

Source : `src/features/exchange/formatPrompt.ts`. Un test vérifie que ce fichier contient exactement le même texte : modifier les deux ensemble.

Matériel (US45) : le prompt demande le champ `equipment`, mais l'import l'accepte absent, pour les fichiers produits avec un prompt plus ancien ; il est alors déduit du nom du mouvement. Un code de matériel inconnu fait refuser le fichier. La version du format reste 1.

```text
Tu vas produire un fichier JSON pour mon application de musculation « Journal Muscu ». Réponds uniquement avec le JSON, sans texte autour et sans bloc de code, pour que je l'enregistre tel quel dans un fichier .json.

FORMAT journal-muscu, VERSION 1

L'enveloppe est un objet avec exactement ces 6 champs :
- "format" : toujours "journal-muscu"
- "version" : toujours 1
- "exportedAt" : date et heure de création, ISO 8601 en UTC avec millisecondes, ex. "2026-12-04T10:00:00.000Z"
- "movements" : liste des mouvements (peut être vide)
- "routines" : liste des routines (peut être vide)
- "workouts" : liste des entraînements terminés (le plus souvent vide)
Aucun autre champ n'est accepté, à aucun niveau : un champ inconnu ou une valeur hors liste fait refuser tout le fichier.

Mouvement : { "key", "name", "primaryMuscle", "secondaryMuscles", "type", "equipment" } et, facultatifs, "setupNotes", "notes" (texte) et "archived" (booléen).
- "key" : identifiant stable, en minuscules sans accent, chiffres et tirets (ex. "developpe-incline-halteres"). Deux mouvements du fichier n'ont jamais la même clé.
- "name" : nom affiché, en français, jamais vide.
- "primaryMuscle" : un code de muscle.
- "secondaryMuscles" : liste de codes de muscles, sans doublon et sans le muscle principal (peut être vide).
- "type" : un code de type. Il décrit la charge : poids libre, poids du corps, lesté (charge ajoutée) ou délesté (assistance).
- "equipment" : un code de matériel. Il décrit l'outil, indépendamment du type : des dips lestés sont "leste" et "poids_du_corps", des tractions assistées à la machine sont "deleste" et "machine".

Codes de muscles (liste fermée) : pectoraux, dos, epaules, biceps, triceps, quadriceps, ischios, fessiers, mollets, abdos
Codes de types (liste fermée) : poids_libre, poids_du_corps, leste, deleste
Codes de matériel (liste fermée) : barre, halteres, kettlebell, poulie, machine, poids_du_corps, autre

Routine : { "name", "exercises" }, chaque exercice { "movementKey", "restSec", "plannedSets" }, chaque série prévue { "reps", "load" } et, facultatif, "rpe".
Entraînement terminé : { "name", "startedAt", "endedAt", "exercises" } et, facultatif, "bodyweightKg" ; chaque exercice { "movementKey", "restSec", "note", "sets" }, chaque série { "reps", "load" } et, facultatif, "rpe".
L'ordre des listes donne l'ordre des exercices et des séries.

RÈGLES DE CLÉ
- Chaque "movementKey" d'une routine ou d'un entraînement est la clé d'un mouvement déclaré dans "movements" du même fichier, ou d'un mouvement déjà présent dans mon application. Sinon, tout le fichier est refusé.
- Les mouvements de la bibliothèque de départ ci-dessous sont déjà dans mon application : cite-les avec exactement leur clé, sans les déclarer dans "movements".
- Si je t'ai donné un export de mes données, ses mouvements sont aussi déjà présents : réutilise exactement leurs clés.
- Ne crée un nouveau mouvement (déclaré dans "movements", avec une nouvelle clé) que s'il n'existe ni dans cette liste ni dans mon export, même sous un autre nom : une variante inventée d'un mouvement existant (ex. "developpe-couche-barre" pour "developpe-couche") crée un doublon dans mon application.
- Un mouvement déclaré dont la clé existe déjà dans mon application est gardé tel quel.

BIBLIOTHÈQUE DE DÉPART (clé : nom)
- developpe-couche : Développé couché
- developpe-incline-halteres : Développé incliné haltères
- ecarte-halteres : Écarté haltères
- pompes : Pompes
- dips : Dips
- tractions : Tractions
- tractions-assistees : Tractions assistées
- rowing-barre : Rowing barre
- rowing-haltere : Rowing haltère
- tirage-vertical : Tirage vertical
- souleve-de-terre : Soulevé de terre
- developpe-militaire : Développé militaire
- developpe-halteres-assis : Développé haltères assis
- elevations-laterales : Élévations latérales
- oiseau-halteres : Oiseau haltères
- face-pull : Face pull
- curl-barre : Curl barre
- curl-halteres : Curl haltères
- curl-marteau : Curl marteau
- barre-au-front : Barre au front
- extension-triceps-poulie : Extension triceps poulie
- developpe-couche-prise-serree : Développé couché prise serrée
- dips-assistes : Dips assistés
- squat : Squat
- front-squat : Front squat
- presse-a-cuisses : Presse à cuisses
- leg-extension : Leg extension
- souleve-de-terre-roumain : Soulevé de terre roumain
- leg-curl : Leg curl
- nordic-curl : Nordic curl
- hip-thrust : Hip thrust
- squat-bulgare : Squat bulgare
- mollets-debout : Mollets debout
- crunch : Crunch
- releve-de-jambes-suspendu : Relevé de jambes suspendu

BORNES
- "reps" : nombre entier, 0 ou plus.
- "load" : charge en kg, nombre de 0 ou plus (décimales permises, ex. 22.5). Au poids du corps : 0. Lest ou assistance : valeur positive.
- "rpe" : facultatif, de 1 à 10 par pas de 0.5.
- "restSec" : repos en secondes, nombre entier de 0 à 600.
- "bodyweightKg" : facultatif, nombre de 0 ou plus.
- "startedAt", "endedAt" : ISO 8601 en UTC, comme "exportedAt" ; la fin n'est pas avant le début.
- "note" : texte, "" si aucune note.

EXEMPLE (développé incliné et dips viennent de la bibliothèque de départ, le pec deck est nouveau)
{
  "format": "journal-muscu",
  "version": 1,
  "exportedAt": "2026-12-04T10:00:00.000Z",
  "movements": [
    {
      "key": "pec-deck",
      "name": "Pec deck",
      "primaryMuscle": "pectoraux",
      "secondaryMuscles": ["epaules"],
      "type": "poids_libre",
      "equipment": "machine",
      "setupNotes": "Siège au cran 4"
    }
  ],
  "routines": [
    {
      "name": "Push B",
      "exercises": [
        {
          "movementKey": "developpe-incline-halteres",
          "restSec": 120,
          "plannedSets": [
            { "reps": 10, "load": 24, "rpe": 8 },
            { "reps": 10, "load": 24, "rpe": 8.5 }
          ]
        },
        {
          "movementKey": "pec-deck",
          "restSec": 90,
          "plannedSets": [{ "reps": 12, "load": 40 }]
        },
        {
          "movementKey": "dips",
          "restSec": 90,
          "plannedSets": [{ "reps": 12, "load": 0 }]
        }
      ]
    }
  ],
  "workouts": []
}
```
