# US12 — Modifier un mouvement

Epic : E1 Bibliothèque de mouvements · Feature : F1.3 Formulaire · Points : 2
Configuration Claude Code : niveau 1 · Sonnet · low · plan mode non
Commande : claude --model sonnet --effort low
Dépend de : US11

## Contexte
Les réglages de machine changent ; les notes doivent pouvoir être mises à jour.

## Objectif
En tant qu'utilisateur, je veux modifier un mouvement existant, afin de garder mes notes et ses informations à jour.

## Périmètre
- Inclus : bouton Modifier de la fiche, formulaire d'US11 pré-rempli.
- Hors périmètre : désactivation (US13).

## Spécifications
- La clé du mouvement ne change jamais, même si le nom change (B4).
- Les routines et l'historique affichent le nouveau nom (ils citent l'id, pas le nom).
- Toast « Mouvement mis à jour » et retour à la fiche.

## Critères d'acceptation
- [x] Étant donné un mouvement renommé, alors sa clé est inchangée.
- [ ] Étant donné un mouvement renommé et utilisé dans une routine, alors la routine affiche le nouveau nom. *(Écran vérifié dans US16 ; historique dans US34.)*
- [x] Les champs sont pré-remplis à l'ouverture.

## Notes techniques
Réutilise le formulaire d'US11. Table movements en écriture.

> **Note du lot 2** : passer par `updateMovement()` (`src/data/movements.ts`), qui garde toujours la clé, l'id et la date de création. Une écriture directe dans la table (`db.movements.put`) ne protège pas la clé.

> **Note du lot 3** : après enregistrement, `goBack(buildPath('/mouvements/:id', { id }))` (comme US11) pour que le retour Android ne rouvre pas le formulaire ; toast avec `useToast()`.

## Comment tester
- Tests unitaires attendus : clé inchangée au renommage.
- Test e2e mobile attendu : aucun.
- Vérification manuelle sur téléphone : modifier les notes réglage sur le téléphone.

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
