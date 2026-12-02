// @vitest-environment node
import { clearDatabase, T0 } from '../test/dataFixtures';
import { db } from './db';
import { ValidationError } from './errors';
import { DEFAULT_SETTINGS, getSettings, updateSettings } from './settings';

beforeEach(clearDatabase);

describe('réglages', () => {
  it('renvoie les valeurs par défaut (kg) tant que rien n’est enregistré', async () => {
    expect(await getSettings()).toEqual({ id: 'app', unit: 'kg' });
    expect(await db.settings.count()).toBe(0);
  });

  it('enregistre le poids de corps puis la date d’export sans perdre le reste', async () => {
    await updateSettings({ bodyweightKg: 78 });
    await updateSettings({ lastExportAt: T0 });

    expect(await getSettings()).toEqual({
      id: 'app',
      unit: 'kg',
      bodyweightKg: 78,
      lastExportAt: T0,
    });
    expect(await db.settings.count()).toBe(1);
  });

  it('ne laisse changer ni l’identifiant ni l’unité', async () => {
    await updateSettings({ id: 'autre', unit: 'lb', bodyweightKg: 80 } as never);
    expect(await getSettings()).toEqual({ id: 'app', unit: 'kg', bodyweightKg: 80 });
  });

  it('refuse un poids de corps négatif', async () => {
    await expect(updateSettings({ bodyweightKg: -1 })).rejects.toBeInstanceOf(ValidationError);
    expect(await getSettings()).toEqual(DEFAULT_SETTINGS);
  });
});
