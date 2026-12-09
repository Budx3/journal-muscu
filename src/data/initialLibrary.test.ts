// @vitest-environment node
/// <reference types="node" />
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { slugifyMovementName } from '../lib/movementKey';
import { clearDatabase, movementFixture } from '../test/dataFixtures';
import { db } from './db';
import { libraryFileSchema } from './exchangeSchemas';
import { seedInitialLibrary } from './initialLibrary';
import { EQUIPMENTS, MOVEMENT_TYPES, movementSchema, MUSCLES } from './schemas';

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

  it('donne le matériel de chacun des mouvements, de barre à poids du corps (US45)', () => {
    for (const movement of movements) expect(movement.equipment, movement.key).toBeDefined();
    expect(new Set(movements.map((m) => m.equipment))).toEqual(
      // Ni kettlebell ni « autre » dans la bibliothèque de départ.
      new Set(
        EQUIPMENTS.filter((equipment) => equipment !== 'kettlebell' && equipment !== 'autre'),
      ),
    );
    const byKey = Object.fromEntries(movements.map((m) => [m.key, m.equipment]));
    expect(byKey).toMatchObject({
      'developpe-couche': 'barre',
      'ecarte-halteres': 'halteres',
      'tirage-vertical': 'poulie',
      'presse-a-cuisses': 'machine',
      dips: 'poids_du_corps',
    });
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

  it('bibliothèque déjà chargée : n’ajoute rien au lancement suivant', async () => {
    const first = await seedInitialLibrary(load);
    expect(await seedInitialLibrary(load)).toBe(0);
    expect(await db.movements.count()).toBe(first);
  });

  it('table déjà remplie par un import (US40) : ajoute les absents, garde les présents', async () => {
    // Premier chargement raté, puis import d'un fichier de Claude citant le développé couché.
    const imported = movementFixture({ name: 'Développé couché (Claude)', notes: 'Importé' });
    const custom = movementFixture({ key: 'pec-deck', name: 'Pec deck' });
    await db.movements.bulkAdd([imported, custom]);
    const { movements } = libraryFileSchema.parse(file);

    expect(await seedInitialLibrary(load)).toBe(movements.length - 1);
    expect(await db.movements.count()).toBe(movements.length + 1);
    expect(await db.movements.get(imported.id)).toEqual(imported);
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

  it('enregistre le matériel du fichier ; un mouvement déjà en base garde le sien (US45)', async () => {
    const mine = movementFixture({
      key: 'dips',
      name: 'Dips',
      type: 'leste',
      equipment: 'machine',
    });
    await db.movements.add(mine);
    await seedInitialLibrary(load);

    expect(await db.movements.where('key').equals('dips').first()).toMatchObject({
      equipment: 'machine',
    });
    expect(await db.movements.where('key').equals('mollets-debout').first()).toMatchObject({
      equipment: 'machine',
    });
    expect(await db.movements.where('key').equals('curl-marteau').first()).toMatchObject({
      equipment: 'halteres',
    });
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
