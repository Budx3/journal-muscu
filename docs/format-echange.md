# Format d'échange avec Claude

Ce texte est le prompt que copie le bouton « Copier le prompt pour Claude » (Réglages › Importer depuis Claude). Donne-le à Claude, puis importe le fichier JSON qu'il produit.

Source : `src/features/exchange/formatPrompt.ts`. Un test vérifie que ce fichier contient exactement le même texte : modifier les deux ensemble.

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

Mouvement : { "key", "name", "primaryMuscle", "secondaryMuscles", "type" } et, facultatifs, "setupNotes", "notes" (texte) et "archived" (booléen).
- "key" : identifiant stable, en minuscules sans accent, chiffres et tirets (ex. "developpe-incline-halteres"). Deux mouvements du fichier n'ont jamais la même clé.
- "name" : nom affiché, en français, jamais vide.
- "primaryMuscle" : un code de muscle.
- "secondaryMuscles" : liste de codes de muscles, sans doublon et sans le muscle principal (peut être vide).
- "type" : un code de type.

Codes de muscles (liste fermée) : pectoraux, dos, epaules, biceps, triceps, quadriceps, ischios, fessiers, mollets, abdos
Codes de types (liste fermée) : poids_libre, poids_du_corps, leste, deleste

Routine : { "name", "exercises" }, chaque exercice { "movementKey", "restSec", "plannedSets" }, chaque série prévue { "reps", "load" } et, facultatif, "rpe".
Entraînement terminé : { "name", "startedAt", "endedAt", "exercises" } et, facultatif, "bodyweightKg" ; chaque exercice { "movementKey", "restSec", "note", "sets" }, chaque série { "reps", "load" } et, facultatif, "rpe".
L'ordre des listes donne l'ordre des exercices et des séries.

RÈGLES DE CLÉ
- Chaque "movementKey" d'une routine ou d'un entraînement est la clé d'un mouvement déclaré dans "movements" du même fichier, ou d'un mouvement déjà présent dans mon application. Sinon, tout le fichier est refusé.
- Dans le doute, déclare le mouvement dans "movements" : si sa clé existe déjà dans mon application, le mouvement existant est gardé tel quel.
- Si je t'ai donné un export de mes données, réutilise exactement ses clés, sans les modifier.

BORNES
- "reps" : nombre entier, 0 ou plus.
- "load" : charge en kg, nombre de 0 ou plus (décimales permises, ex. 22.5). Au poids du corps : 0. Lest ou assistance : valeur positive.
- "rpe" : facultatif, de 1 à 10 par pas de 0.5.
- "restSec" : repos en secondes, nombre entier de 0 à 600.
- "bodyweightKg" : facultatif, nombre de 0 ou plus.
- "startedAt", "endedAt" : ISO 8601 en UTC, comme "exportedAt" ; la fin n'est pas avant le début.
- "note" : texte, "" si aucune note.

EXEMPLE
{
  "format": "journal-muscu",
  "version": 1,
  "exportedAt": "2026-12-04T10:00:00.000Z",
  "movements": [
    {
      "key": "developpe-incline-halteres",
      "name": "Développé incliné haltères",
      "primaryMuscle": "pectoraux",
      "secondaryMuscles": ["epaules", "triceps"],
      "type": "poids_libre"
    },
    {
      "key": "dips",
      "name": "Dips",
      "primaryMuscle": "triceps",
      "secondaryMuscles": ["pectoraux"],
      "type": "poids_du_corps"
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
