import { Directory, Encoding, Filesystem } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';
import { saveFileNative } from './nativeFiles';

vi.mock('@capacitor/filesystem', () => ({
  Directory: { Documents: 'DOCUMENTS', Cache: 'CACHE' },
  Encoding: { UTF8: 'utf8' },
  Filesystem: { writeFile: vi.fn() },
}));
vi.mock('@capacitor/share', () => ({ Share: { share: vi.fn() } }));

const writeFile = vi.mocked(Filesystem.writeFile);
const share = vi.mocked(Share.share);
const DOCUMENTS_URI = 'file:///storage/emulated/0/Documents/a.json';
const CACHE_URI = 'file:///data/user/0/app/cache/a.json';
const cancel = () => Promise.reject(new Error('Share canceled'));

/** Documents accepte l'écriture ou la refuse ; le cache l'accepte toujours. */
function documentsWritable(writable: boolean) {
  writeFile.mockImplementation(({ directory }) =>
    directory === Directory.Documents && !writable
      ? Promise.reject(new Error('EACCES'))
      : Promise.resolve({ uri: directory === Directory.Documents ? DOCUMENTS_URI : CACHE_URI }),
  );
}

beforeEach(() => {
  writeFile.mockReset();
  share.mockReset();
  share.mockResolvedValue({});
  vi.spyOn(console, 'warn').mockImplementation(() => undefined);
});

describe('enregistrement natif (US52)', () => {
  it('écrit le texte tel quel, en UTF-8, dans Documents, sous le nom donné', async () => {
    documentsWritable(true);
    await saveFileNative('journal-muscu-2026-12-15.json', '﻿{"é":1}');
    expect(writeFile).toHaveBeenCalledOnce();
    expect(writeFile).toHaveBeenCalledWith({
      path: 'journal-muscu-2026-12-15.json',
      data: '﻿{"é":1}',
      directory: Directory.Documents,
      encoding: Encoding.UTF8,
      recursive: true,
    });
  });

  it('ouvre ensuite la feuille de partage sur le fichier enregistré', async () => {
    documentsWritable(true);
    expect(await saveFileNative('a.json', '{}')).toBe('enregistre');
    expect(share).toHaveBeenCalledWith(expect.objectContaining({ files: [DOCUMENTS_URI] }));
  });

  it('partage fermé ou refusé : le fichier reste enregistré', async () => {
    documentsWritable(true);
    share.mockImplementationOnce(cancel);
    expect(await saveFileNative('a.json', '{}')).toBe('enregistre');
    share.mockRejectedValueOnce(new Error('Aucune app'));
    expect(await saveFileNative('a.json', '{}')).toBe('enregistre');
  });

  it('Documents refusé : passe par le cache et propose le partage', async () => {
    documentsWritable(false);
    expect(await saveFileNative('a.json', '{}')).toBe('partage');
    expect(writeFile).toHaveBeenLastCalledWith(
      expect.objectContaining({ directory: Directory.Cache, data: '{}' }),
    );
    expect(share).toHaveBeenCalledWith(expect.objectContaining({ files: [CACHE_URI] }));
  });

  it('Documents refusé et partage fermé : rien n’est gardé', async () => {
    documentsWritable(false);
    share.mockImplementationOnce(cancel);
    expect(await saveFileNative('a.json', '{}')).toBe('annule');
  });

  it('Documents refusé et partage en erreur : l’export échoue', async () => {
    documentsWritable(false);
    share.mockRejectedValueOnce(new Error('Aucune app'));
    await expect(saveFileNative('a.json', '{}')).rejects.toThrow('Aucune app');
  });

  it('aucune écriture possible : l’export échoue', async () => {
    writeFile.mockRejectedValue(new Error('EACCES'));
    await expect(saveFileNative('a.json', '{}')).rejects.toThrow();
    expect(share).not.toHaveBeenCalled();
  });
});
