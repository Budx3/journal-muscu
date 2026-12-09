import type { Transaction } from 'dexie';
import { equipmentOf } from '../lib/equipment';
import type { MovementType } from './schemas';

/**
 * Versions successives de la base (US05).
 *
 * Règle : toute évolution du schéma = une nouvelle entrée ici + sa migration + son test.
 * Ne jamais modifier une version déjà publiée : les téléphones ont déjà leurs données dans ce format.
 *
 * Pour ajouter la version N :
 * 1. Ajouter { version: N, stores: { <tables modifiées seulement> }, upgrade } à la fin de la liste.
 *    stores : syntaxe Dexie (clé primaire, puis index ; &x = unique, *x = multiple, null = supprimer).
 * 2. upgrade transforme les données existantes vers le nouveau format de schemas.ts.
 *    Pendant une migration, le garde d'écriture ne valide pas (formes intermédiaires autorisées).
 * 3. Écrire le test : base remplie en N-1, ouverture en N, données conservées et valides
 *    (voir migrations.test.ts).
 */
export interface Migration {
  version: number;
  stores: Record<string, string | null>;
  upgrade?: (tx: Transaction) => PromiseLike<unknown> | void;
}

export const MIGRATIONS: readonly Migration[] = [
  {
    version: 1,
    stores: {
      // key : clé stable unique (developpe-couche, developpe-couche-2…).
      movements: 'id, &key',
      routines: 'id',
      // status : retrouver l'entraînement en cours ; startedAt : historique trié ;
      // *movementIds : entraînements contenant un mouvement (index multiple, calculé par la base).
      // &inProgressLock : vaut 1 seulement au statut en_cours (calculé par la base) ; l'index
      // unique fait refuser par IndexedDB lui-même un second entraînement en cours (A5).
      workouts: 'id, status, startedAt, *movementIds, &inProgressLock',
      // Une seule ligne, d'identifiant « app ».
      settings: 'id',
    },
  },
  {
    // US45 : matériel du mouvement, déduit du nom. Aucun index ; les autres tables ne changent pas.
    version: 2,
    stores: {},
    upgrade: (tx) =>
      tx
        .table('movements')
        .toCollection()
        .modify((movement: { name: string; type: MovementType; equipment?: string }) => {
          movement.equipment ??= equipmentOf(movement.name, movement.type);
        }),
  },
];
