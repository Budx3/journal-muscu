import { requestPersistentStorage, type StorageProtection } from './persistentStorage';

function fakeStorage(persisted: boolean, persistResult: boolean) {
  return {
    persisted: vi.fn(() => Promise.resolve(persisted)),
    persist: vi.fn(() => Promise.resolve(persistResult)),
  };
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('requestPersistentStorage', () => {
  describe("quand l'API est absente", () => {
    it('renvoie « non garanti » sans erreur si navigator.storage n’existe pas', async () => {
      vi.stubGlobal('navigator', {});
      await expect(requestPersistentStorage()).resolves.toBe('non_garanti');
    });

    it('renvoie « non garanti » sans erreur si navigator lui-même n’existe pas', async () => {
      vi.stubGlobal('navigator', undefined);
      await expect(requestPersistentStorage()).resolves.toBe('non_garanti');
    });

    it.each([
      ['storage vide', {}],
      ['persist manquant', { persisted: () => Promise.resolve(false) }],
      ['persisted manquant', { persist: () => Promise.resolve(true) }],
    ])('renvoie « non garanti » sans erreur : %s', async (_label, storage) => {
      await expect(requestPersistentStorage(storage)).resolves.toBe('non_garanti');
    });
  });

  it('ne redemande pas si le stockage est déjà protégé', async () => {
    const storage = fakeStorage(true, true);
    await expect(requestPersistentStorage(storage)).resolves.toBe('protege');
    expect(storage.persist).not.toHaveBeenCalled();
  });

  it('demande la protection si elle n’est pas encore accordée', async () => {
    const storage = fakeStorage(false, true);
    await expect(requestPersistentStorage(storage)).resolves.toBe('protege');
    expect(storage.persist).toHaveBeenCalledTimes(1);
  });

  it('renvoie « non garanti » si Chrome refuse', async () => {
    await expect(requestPersistentStorage(fakeStorage(false, false))).resolves.toBe('non_garanti');
  });

  it('renvoie « non garanti » sans erreur si l’API échoue', async () => {
    const failing = {
      persisted: () => Promise.reject(new Error('SecurityError')),
      persist: () => Promise.resolve(true),
    };
    await expect(requestPersistentStorage(failing)).resolves.toBe('non_garanti');
  });

  it('utilise navigator.storage par défaut', async () => {
    const storage = fakeStorage(false, true);
    vi.stubGlobal('navigator', { storage });
    await expect(requestPersistentStorage()).resolves.toBe('protege');
    expect(storage.persist).toHaveBeenCalledTimes(1);
  });
});

describe('initStorageProtection', () => {
  it('ne fait la demande qu’une fois par lancement', async () => {
    vi.resetModules();
    const storage = fakeStorage(false, true);
    vi.stubGlobal('navigator', { storage });
    const { initStorageProtection } = await import('./persistentStorage');

    const results: StorageProtection[] = await Promise.all([
      initStorageProtection(),
      initStorageProtection(),
    ]);
    expect(results).toEqual(['protege', 'protege']);
    expect(await initStorageProtection()).toBe('protege');
    expect(storage.persisted).toHaveBeenCalledTimes(1);
    expect(storage.persist).toHaveBeenCalledTimes(1);
  });
});
