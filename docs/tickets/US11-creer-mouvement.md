# US11 — Créer un mouvement

Epic : E1 Bibliothèque de mouvements · Feature : F1.3 Formulaire · Points : 5
Configuration Claude Code : niveau 2 · Sonnet · medium · plan mode oui
Commande : claude --model sonnet --effort medium --permission-mode plan
Dépend de : US09

## Contexte
L'utilisateur s'entraîne en home gym avec ses propres machines : il doit pouvoir ajouter ses mouvements.

## Objectif
En tant qu'utilisateur, je veux créer un mouvement avec ses muscles, son type et mes notes de réglage, afin de l'utiliser dans mes entraînements.

## Périmètre
- Inclus : formulaire : photo (branchée en US14), nom, muscle principal (un), muscles secondaires (plusieurs), type, notes réglage, notes ; bouton Enregistrer.
- Hors périmètre : photo (US14), modification (US12).

## Spécifications
- Nom, muscle principal et type obligatoires : bouton Enregistrer désactivé tant qu'ils manquent, avec la mention « Nom, muscle principal et type requis ».
- Le muscle principal ne peut pas être aussi secondaire (le choisir le retire des secondaires).
- Libellés français à l'écran, codes stables en base (B4). Clé générée depuis le nom (US05).
- Après enregistrement : retour à la liste et toast « Mouvement « X » créé ».
- Écran de référence : docs/prototype.dc.html, écran « Nouveau mouvement ».

## Critères d'acceptation
- [ ] Étant donné nom, muscle et type remplis, quand j'enregistre, alors le mouvement apparaît dans la liste.
- [ ] Étant donné un nom vide, alors Enregistrer est désactivé.
- [ ] Étant donné Pectoraux choisi en principal, alors Pectoraux n'est plus proposé en secondaire.
- [ ] Le mouvement est stocké avec les codes (pectoraux, poids_libre) et une clé valide.

## Notes techniques
src/features/movements. Table movements en écriture.

> **Note du lot 3** : `TextField` (avec `hint` / `error`), `Chip` pour les muscles, `Button disabled` pour Enregistrer (déjà annoncé désactivé). Toast : `useToast()` (`src/ui/toast.ts`), le `ToastProvider` est déjà dans `App`. Après enregistrement, revenir avec `goBack('/reglages/mouvements')` (`src/app/router/navigation.ts`) et non `navigate()` : sinon le retour Android rouvre le formulaire.

## Comment tester
- Tests unitaires attendus : validation du formulaire, exclusion principal/secondaire.
- Test e2e mobile attendu : création d'un mouvement puis présence dans la liste.
- Vérification manuelle sur téléphone : saisie au doigt sur le téléphone.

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
