# US42 — Saisir le poids de corps et le copier dans l'entraînement

Epic : E3 Entraînement en salle · Feature : F3.1 Démarrer et reprendre · Points : 2
Configuration Claude Code : niveau 2 · Sonnet · medium · plan mode oui
Commande : claude --model sonnet --effort medium --permission-mode plan
Dépend de : US05, US07, US08

## Contexte
Le volume des exercices au poids du corps, lestés et délestés dépend du poids de corps (B2). Le poids varie : on garde celui du jour dans chaque entraînement.

## Objectif
En tant qu'utilisateur, je veux renseigner mon poids de corps dans les Réglages, afin que mes volumes soient justes.

## Périmètre
- Inclus : Réglages › Profil : champ « Poids de corps (kg) », retour visuel « Poids enregistré », copie dans bodyweightKg du workout au lancement.
- Hors périmètre : historique du poids (après le MVP).

## Spécifications
- Décimal ≥ 0, facultatif.
- À la sortie du champ, si la valeur a changé : liseré vert et « ✓ Poids enregistré : 78 kg » (composant d'US08).
- Le poids est copié dans le workout au démarrage ; le modifier ensuite ne change pas les entraînements passés ni en cours.
- Écran de référence : docs/prototype.dc.html, écran « Réglages », section Profil.

## Critères d'acceptation
- [ ] Quand je saisis 78 et sors du champ, alors le message s'affiche et settings.bodyweightKg vaut 78.
- [ ] Quand je démarre un entraînement, alors son bodyweightKg vaut 78.
- [ ] Quand je passe à 80 ensuite, alors l'entraînement déjà démarré garde 78.

## Notes techniques
Tables settings et workouts. Décision B2.

> **Note du lot 3** : section « Profil » à ajouter dans `src/app/SettingsPage.tsx`. Champ : `NumberField` (`mode="decimal"`, `suffix="kg"`) et la fonction de conversion de `src/lib` d'US25 (la créer ici si US42 passe avant). Retour visuel : `` <SavedFeedback savedAt={savedAt} message={`✓ Poids enregistré : ${kg} kg`}> ``, avec `savedAt = Date.now()` seulement après une écriture réussie et si la valeur a changé.

## Comment tester
- Tests unitaires attendus : copie au lancement, non-rétroactivité.
- Test e2e mobile attendu : saisie du poids puis démarrage.
- Vérification manuelle sur téléphone : —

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
