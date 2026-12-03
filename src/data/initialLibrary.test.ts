// @vitest-environment node
/// <reference types="node" />
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { slugifyMovementName } from '../lib/movementKey';
import { clearDatabase, movementFixture } from '../test/dataFixtures';
import { db } from './db';
import { libraryFileSchema } from './exchangeSchemas';
import { seedInitialLibrary } from './initialLibrary';
import { MOVEMENT_TYPES, movementSchema, MUSCLES } from './schemas';

const file: unknown = JSON.parse(
  readFileSync(resolve(process.cwd(), 'public/bibliotheque-initiale.json'), 'utf8'),
);
const load = async () => file;

beforeEach(clearDatabase);
afterEach(() => vi.restoreAllMocks());

describe('fichier de la bibliothèque initiale (US43)', () => {
  const { movements } = libraryFileSchema.parse(file);

  it('contient au moins 30 mouvements', () => {
    expect(movements.length).toBeGreaterThanOrEqual(30);
  });

  it('couvre les 10 muscles (en principal) et les 4 types', () => {
    expect(new Set(movements.map((m) => m.primaryMuscle))).toEqual(new Set(MUSCLES));
    expect(new Set(movements.map((m) => m.type))).toEqual(new Set(MOVEMENT_TYPES));
  });

  it('donne à chaque mouvement la clé que l’app générerait depuis son nom', () => {
    for (const movement of movements) {
      expect(movement.key).toBe(slugifyMovementName(movement.name));
    }
  });
});

describe('seedInitialLibrary', () => {
  it('base vide : charge tous les mouvements, valides', async () => {
    const added = await seedInitialLibrary(load);

    const movements = await db.movements.toArray();
    expect(added).toBeGreaterThanOrEqual(30);
    expect(movements).toHaveLength(added);
    for (const movement of movements) {
      expect(movementSchema.safeParse(movement).error).toBeUndefined();
    }
  });

  it('base avec des mouvements : n’ajoute rien et ne lit pas le fichier', async () => {
    const existing = movementFixture();
    await db.movements.add(existing);
    const spy = vi.fn(load);

    expect(await seedInitialLibrary(spy)).toBe(0);
    expect(await db.movements.toArray()).toEqual([existing]);
    expect(spy).not.toHaveBeenCalled();
  });

  it('deux chargements simultanés ne créent pas de doublon', async () => {
    const [first, second] = await Promise.all([seedInitialLibrary(load), seedInitialLibrary(load)]);

    expect(await db.movements.count()).toBe(first + second);
    expect(Math.min(first, second)).toBe(0);
  });

  it.each([
    ['fichier invalide', async () => ({ format: 'journal-muscu', version: 1, movements: [{}] })],
    ['fichier illisible', async () => Promise.reject(new SyntaxError('JSON incomplet'))],
  ])('%s : rien n’est écrit, l’erreur est journalisée, rien n’est levé', async (_label, bad) => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});

    expect(await seedInitialLibrary(bad)).toBe(0);
    expect(await db.movements.count()).toBe(0);
    expect(log).toHaveBeenCalledWith('Bibliothèque initiale non chargée', expect.any(Error));
  });

  it('refuse un fichier avec une clé en double', async () => {
    const { movements } = libraryFileSchema.parse(file);
    const result = libraryFileSchema.safeParse({
      ...(file as object),
      movements: [movements[0], movements[0]],
    });
    expect(result.success).toBe(false);
  });
});
