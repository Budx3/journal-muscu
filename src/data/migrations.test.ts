// @vitest-environment node
import type { Transaction } from 'dexie';
import {
  emptySet,
  movementFixture,
  plannedSet,
  routineFixture,
  settingsFixture,
  workoutFixture,
} from '../test/dataFixtures';
import { newId } from '../lib/ids';
import { JournalDb } from './db';
import { MIGRATIONS, type Migration } from './migrations';
import { movementSchema, routineSchema, settingsSchema, workoutSchema } from './schemas';

const TABLES = ['movements', 'routines', 'workouts', 'settings'] as const;

/** Contenu complet de la base, table par table. */
async function snapshot(database: JournalDb): Promise<Record<string, unknown[]>> {
  const entries = await Promise.all(
    TABLES.map(async (name) => [name, await database.table(name).toArray()] as const),
  );
  return Object.fromEntries(entries);
}

/** Après une migration, chaque ligne doit respecter les schémas actuels. */
async function expectAllRecordsValid(database: JournalDb): Promise<void> {
  for (const movement of await database.movements.toArray()) {
    expect(movementSchema.safeParse(movement).error).toBeUndefined();
  }
  for (const routine of await database.routines.toArray()) {
    expect(routineSchema.safeParse(routine).error).toBeUndefined();
  }
  for (const record of await database.workouts.toArray()) {
    // movementIds est un champ calculé par la base, absent du schéma.
    const workout: Record<string, unknown> = { ...record };
    delete workout.movementIds;
    delete workout.inProgressLock;
    expect(workoutSchema.safeParse(workout).error).toBeUndefined();
  }
  for (const settings of await database.settings.toArray()) {
    expect(settingsSchema.safeParse(settings).error).toBeUndefined();
  }
}

/** Base en version 1, remplie de données réalistes dans chaque table. */
async function seedV1(name: string): Promise<void> {
  const v1 = new JournalDb(name, MIGRATIONS);
  const bench = movementFixture({ image: new Blob(['webp'], { type: 'image/webp' }) });
  const squat = movementFixture({
    key: 'squat',
    name: 'Squat',
    primaryMuscle: 'quadriceps',
    secondaryMuscles: [],
  });
  const dips = movementFixture({
    key: 'dips',
    name: 'Dips',
    type: 'poids_du_corps',
    archived: true,
  });
  await v1.movements.bulkAdd([bench, squat, dips]);
  const routine = routineFixture(bench.id);
  await v1.routines.add(routine);
  await v1.workouts.bulkAdd([
    {
      ...workoutFixture([bench.id, squat.id], { bodyweightKg: 78, routineId: routine.id }),
      movementIds: [],
    },
    {
      ...workoutFixture([], {
        status: 'en_cours',
        endedAt: undefined,
        exercises: [
          {
            movementId: squat.id,
            order: 0,
            restSec: 180,
            note: '',
            sets: [emptySet(0, plannedSet(100, 5))],
          },
        ],
      }),
      movementIds: [],
    },
  ]);
  await v1.settings.add(
    settingsFixture({ bodyweightKg: 78, lastExportAt: '2026-11-01T08:00:00.000Z' }),
  );
  v1.close();
}

describe('version 1', () => {
  it('reste figée : changer le schéma impose une nouvelle version', () => {
    expect(MIGRATIONS[0]).toEqual({
      version: 1,
      stores: {
        movements: 'id, &key',
        routines: 'id',
        workouts: 'id, status, startedAt, *movementIds, &inProgressLock',
        settings: 'id',
      },
    });
  });

  it('les versions commencent à 1 et se suivent', () => {
    expect(MIGRATIONS.map((migration) => migration.version)).toEqual(
      MIGRATIONS.map((_, index) => index + 1),
    );
  });
});

describe('migration v1 → v2', () => {
  // v2 de test : nouveaux index, et une migration qui réécrit chaque ligne de chaque table.
  const testV2: Migration = {
    version: 2,
    stores: { movements: 'id, &key, primaryMuscle', routines: 'id, name' },
    upgrade: async (tx: Transaction) => {
      for (const table of TABLES)
        await tx
          .table(table)
          .toCollection()
          .modify(() => {});
    },
  };

  it('conserve toutes les données existantes', async () => {
    const name = `test-${newId()}`;
    await seedV1(name);
    const v1 = new JournalDb(name, MIGRATIONS);
    const before = await snapshot(v1);
    v1.close();

    const v2 = new JournalDb(name, [...MIGRATIONS, testV2]);
    await v2.open();

    expect(v2.verno).toBe(2);
    expect(await snapshot(v2)).toEqual(before);
    expect(before.movements).toHaveLength(3);
    expect(before.workouts).toHaveLength(2);
    // La photo a survécu à la réécriture.
    const images = (await v2.movements.toArray()).map((movement) => movement.image);
    expect(await images.find((image) => image)?.text()).toBe('webp');
    // Les nouveaux index sont utilisables, les anciens aussi.
    expect(await v2.movements.where('primaryMuscle').equals('quadriceps').count()).toBe(1);
    expect(await v2.routines.where('name').equals('Push A').count()).toBe(1);
    expect(await v2.workouts.where('status').equals('en_cours').count()).toBe(1);
    await expectAllRecordsValid(v2);
    v2.close();
  });

  it('laisse une migration passer par une forme intermédiaire, et recalcule movementIds', async () => {
    const name = `test-${newId()}`;
    await seedV1(name);

    // v2 : forme intermédiaire (champ inconnu des schémas) ; v3 : retour au format courant,
    // en retirant au passage le premier exercice de chaque entraînement.
    const v2: Migration = {
      version: 2,
      stores: {},
      upgrade: (tx) =>
        tx
          .table('workouts')
          .toCollection()
          .modify((workout: Record<string, unknown>) => {
            workout.temporaire = true;
          }),
    };
    const v3: Migration = {
      version: 3,
      stores: {},
      upgrade: (tx) =>
        tx
          .table('workouts')
          .toCollection()
          .modify((workout: { temporaire?: boolean; exercises: unknown[] }) => {
            delete workout.temporaire;
            workout.exercises = workout.exercises.slice(1);
          }),
    };

    const migrated = new JournalDb(name, [...MIGRATIONS, v2, v3]);
    await migrated.open();
    const workouts = await migrated.workouts.toArray();
    expect(
      workouts.every((workout) => workout.movementIds.length === workout.exercises.length),
    ).toBe(true);
    await expectAllRecordsValid(migrated);
    migrated.close();
  });
});
