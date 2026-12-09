// @vitest-environment node
import { clearDatabase, movementFixture, workoutFixture } from '../test/dataFixtures';
import { newId } from '../lib/ids';
import { db, DB_NAME, JournalDb, openDatabase } from './db';
import { ValidationError } from './errors';
import { saveWorkout, startWorkout } from './workouts';
import { MIGRATIONS } from './migrations';
import type { Movement } from './schemas';

/** Une base neuve, d'un nom unique, pour ne pas dépendre des autres tests. */
function freshDb(): JournalDb {
  return new JournalDb(`test-${newId()}`);
}

describe('base locale au démarrage', () => {
  it("crée les 4 tables à la dernière version quand l'app démarre sur une base vide", async () => {
    const database = freshDb();
    expect(await openDatabase(database)).toBe(true);

    expect(database.verno).toBe(MIGRATIONS.length);
    expect(database.tables.map((table) => table.name).sort()).toEqual([
      'movements',
      'routines',
      'settings',
      'workouts',
    ]);
    for (const table of database.tables) expect(await table.count()).toBe(0);
    database.close();
  });

  it('déclare les index attendus', async () => {
    const database = freshDb();
    await database.open();

    const movements = database.movements.schema;
    expect(movements.primKey.name).toBe('id');
    expect(movements.idxByName.key?.unique).toBe(true);

    const workouts = database.workouts.schema;
    expect(Object.keys(workouts.idxByName).sort()).toEqual([
      'inProgressLock',
      'movementIds',
      'startedAt',
      'status',
    ]);
    expect(workouts.idxByName.movementIds?.multi).toBe(true);
    expect(workouts.idxByName.inProgressLock?.unique).toBe(true);

    expect(database.routines.schema.primKey.name).toBe('id');
    expect(database.settings.schema.primKey.name).toBe('id');
    database.close();
  });

  it("l'instance de l'app utilise la base « journal-muscu » et la dernière version", () => {
    expect(db.name).toBe(DB_NAME);
    expect(DB_NAME).toBe('journal-muscu');
    const lastVersion = MIGRATIONS[MIGRATIONS.length - 1]?.version;
    expect(db.verno).toBe(lastVersion);
  });

  it("passe à l'état « ouverte » une fois la base ouverte", async () => {
    const database = freshDb();
    expect(database.connectionStatus).toBe('ouverture');
    await openDatabase(database);
    expect(database.connectionStatus).toBe('ouverte');
    database.close();
  });

  it('réessaie après une erreur passagère', async () => {
    const database = freshDb();
    const realOpen = database.open.bind(database);
    const open = vi
      .spyOn(database, 'open')
      .mockRejectedValueOnce(new Error('UnknownError'))
      .mockImplementation(realOpen);

    expect(await openDatabase(database, { delayMs: 0 })).toBe(true);
    expect(open).toHaveBeenCalledTimes(2);
    expect(database.connectionStatus).toBe('ouverte');
    database.close();
  });

  it("journalise l'erreur et passe en « echec » si la base ne s'ouvre toujours pas", async () => {
    const database = freshDb();
    const failure = new Error('QuotaExceededError');
    const open = vi.spyOn(database, 'open').mockRejectedValue(failure);
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {});

    expect(await openDatabase(database, { delayMs: 0 })).toBe(false);
    expect(open).toHaveBeenCalledTimes(3);
    expect(database.connectionStatus).toBe('echec');
    expect(consoleError).toHaveBeenCalledWith("Impossible d'ouvrir la base locale", failure);
    consoleError.mockRestore();
  });

  it("refuse d'écrire si le téléphone a une base plus récente que le code (vieil onglet)", async () => {
    const name = `test-${newId()}`;
    const newer = new JournalDb(name, [
      ...MIGRATIONS,
      { version: MIGRATIONS.length + 1, stores: {} },
    ]);
    await newer.open();
    newer.close();

    const older = new JournalDb(name);
    expect(await openDatabase(older)).toBe(false);
    expect(older.connectionStatus).toBe('perimee');
    await expect(older.settings.put({ id: 'app', unit: 'kg' })).rejects.toMatchObject({
      name: 'DatabaseClosedError',
    });
  });

  it('reste ouverte quand Dexie a ajouté seul un index à la v1 (numéro natif 11)', async () => {
    const name = `test-${newId()}`;
    // Base v1 créée par un build antérieur, sans l'index inProgressLock.
    const earlier = new JournalDb(name, [
      {
        version: 1,
        stores: { ...MIGRATIONS[0]?.stores, workouts: 'id, status, startedAt, *movementIds' },
      },
    ]);
    await earlier.open();
    earlier.close();

    // Code en version 1, celui qui a vu ce cas.
    const current = new JournalDb(name, MIGRATIONS.slice(0, 1));
    expect(await openDatabase(current)).toBe(true);
    expect(current.backendDB().version).toBe(11);
    expect(current.connectionStatus).toBe('ouverte');
    expect(current.workouts.schema.idxByName.inProgressLock?.unique).toBe(true);
    current.close();
  });

  it('se ferme pour de bon quand une version plus récente migre la base ailleurs', async () => {
    const name = `test-${newId()}`;
    const current = new JournalDb(name);
    await openDatabase(current);

    // Un autre onglet ouvre la même base avec une version plus récente.
    const newer = new JournalDb(name, [
      ...MIGRATIONS,
      { version: MIGRATIONS.length + 1, stores: {} },
    ]);
    await newer.open();

    expect(current.connectionStatus).toBe('perimee');
    await expect(current.settings.put({ id: 'app', unit: 'kg' })).rejects.toMatchObject({
      name: 'DatabaseClosedError',
    });
    expect(await newer.settings.count()).toBe(0);
    newer.close();
  });
});

describe("garde d'écriture", () => {
  beforeEach(clearDatabase);

  const invalid = (): Movement => movementFixture({ type: 'machine' as never });

  it.each<[string, (movement: Movement) => Promise<unknown>]>([
    ['add', (movement) => db.movements.add(movement)],
    ['put', (movement) => db.movements.put(movement)],
    ['bulkAdd', (movement) => db.movements.bulkAdd([movement])],
    ['bulkPut', (movement) => db.movements.bulkPut([movement])],
  ])('refuse un objet invalide écrit par %s', async (_label, write) => {
    await expect(write(invalid())).rejects.toBeInstanceOf(ValidationError);
    expect(await db.movements.count()).toBe(0);
  });

  it.each<[string, (id: string) => Promise<unknown>]>([
    ['update', (id) => db.movements.update(id, { type: 'machine' as never })],
    [
      'modify',
      (id) =>
        db.movements
          .where('id')
          .equals(id)
          .modify({ primaryMuscle: 'cou' as never }),
    ],
    ['modify (fonction)', () => db.movements.toCollection().modify((m) => void (m.name = ''))],
    ['upsert', (id) => db.movements.upsert(id, { archived: 'oui' as never })],
    ['bulkUpdate', (id) => db.movements.bulkUpdate([{ key: id, changes: { notes: 42 as never } }])],
  ])('refuse une modification invalide faite par %s', async (_label, write) => {
    const movement = movementFixture();
    await db.movements.add(movement);
    await expect(write(movement.id)).rejects.toBeInstanceOf(ValidationError);
    expect(await db.movements.get(movement.id)).toEqual(movement);
  });

  it('lève une ValidationError lisible : table, chemin du champ, message', async () => {
    const error = await db.movements.add(invalid()).catch((caught: unknown) => caught);
    expect(error).toBeInstanceOf(ValidationError);
    const validationError = error as ValidationError;
    expect(validationError.table).toBe('movements');
    expect(validationError.message).toMatch(/^Écriture refusée dans « movements » :\ntype : /);
    expect(validationError.issues).toHaveLength(1);
  });

  it('annule toute la transaction si une écriture est refusée (tout ou rien)', async () => {
    const valid = movementFixture();
    await expect(
      db.transaction('rw', db.movements, async () => {
        await db.movements.add(valid);
        await db.movements.add(movementFixture({ key: 'squat', reps: 3 } as never));
      }),
    ).rejects.toBeInstanceOf(ValidationError);
    expect(await db.movements.count()).toBe(0);
  });

  it('stocke la version validée (nom sans espaces autour)', async () => {
    const movement = movementFixture({ name: '  Squat  ' });
    await db.movements.add(movement);
    expect((await db.movements.get(movement.id))?.name).toBe('Squat');
  });

  it('conserve une photo (Blob)', async () => {
    const movement = movementFixture({ image: new Blob(['webp'], { type: 'image/webp' }) });
    await db.movements.add(movement);
    const image = (await db.movements.get(movement.id))?.image;
    expect(image).toBeInstanceOf(Blob);
    expect(await image?.text()).toBe('webp');
  });

  it('calcule movementIds depuis les exercices, sans doublon, et ignore la valeur fournie', async () => {
    const [a, b] = [newId(), newId()];
    await db.movements.bulkAdd([
      movementFixture({ id: a }),
      movementFixture({ id: b, key: 'squat' }),
    ]);
    const workout = workoutFixture([a, b, a]);
    await db.workouts.add({ ...workout, movementIds: ['faux'] });
    expect((await db.workouts.get(workout.id))?.movementIds).toEqual([a, b]);

    // Après une modification des exercices, l'index suit.
    await db.workouts.update(workout.id, { exercises: workout.exercises.slice(1, 2) });
    expect((await db.workouts.get(workout.id))?.movementIds).toEqual([b]);
    expect(await db.workouts.where('movementIds').equals(a).count()).toBe(0);
  });

  it('pose le verrou « en cours » seulement au statut en_cours', async () => {
    const started = await startWorkout({ name: 'Entraînement libre' });
    expect((await db.workouts.get(started.id))?.inProgressLock).toBe(1);

    await saveWorkout({ ...started, status: 'termine', endedAt: new Date().toISOString() });
    expect((await db.workouts.get(started.id))?.inProgressLock).toBeUndefined();
  });

  it('fait refuser par la base un second entraînement en cours écrit directement (A5)', async () => {
    await startWorkout({ name: 'Entraînement libre' });
    const second = workoutFixture([], { status: 'en_cours', endedAt: undefined });

    await expect(db.workouts.put({ ...second, movementIds: [] })).rejects.toMatchObject({
      name: 'ConstraintError',
    });
    await expect(
      db.workouts.bulkPut([{ ...second, movementIds: [], inProgressLock: undefined }]),
    ).rejects.toBeDefined();
    expect(await db.workouts.where('status').equals('en_cours').count()).toBe(1);
  });

  it('laisse passer les suppressions', async () => {
    const movement = movementFixture();
    await db.movements.add(movement);
    await db.movements.delete(movement.id);
    expect(await db.movements.count()).toBe(0);
  });
});
