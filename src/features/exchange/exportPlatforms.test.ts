import { Filesystem } from '@capacitor/filesystem';
import { db } from '../../data/db';
import { getSettings } from '../../data/settings';
import { clearDatabase, doneSet, movementFixture, workoutFixture } from '../../test/dataFixtures';
import { saveFileNative } from '../../platform/nativeFiles';
import { captureDownloads } from '../../platform/testFiles';
import { saveFileWeb } from '../../platform/webFiles';
import { exportHistoryAsCsv } from './exportCsv';
import { exportAllAsJson } from './exportJson';
import { parseImportText } from './importJson';

/** Dans l'app native, les plugins écrivent le texte reçu : on le retient. */
vi.mock('@capacitor/filesystem', () => ({
  Directory: { Documents: 'DOCUMENTS', Cache: 'CACHE' },
  Encoding: { UTF8: 'utf8' },
  Filesystem: { writeFile: vi.fn(() => Promise.resolve({ uri: 'file:///Documents/f' })) },
}));
vi.mock('@capacitor/share', () => ({ Share: { share: vi.fn(() => Promise.resolve({})) } }));

const NOW = new Date(2026, 11, 15, 18, 30);
const bench = movementFixture({ setupNotes: 'Banc cran 3 ; « prise » large' });
const workout = workoutFixture([], {
  name: 'Push A',
  bodyweightKg: 78.5,
  exercises: [
    {
      movementId: bench.id,
      order: 0,
      restSec: 150,
      note: 'Épaule ok, "léger"',
      sets: [doneSet(0, 62.5, 8, 8.5), doneSet(1, 62.5, 7)],
    },
  ],
});

beforeEach(async () => {
  await clearDatabase();
  await db.movements.add(bench);
  await db.workouts.add(workout as never);
});

/** Octets écrits par le web (fichier téléchargé) et par l'app native (texte en UTF-8). */
async function bytesOf(file: Blob | undefined): Promise<number[]> {
  if (!file) throw new Error('Aucun fichier téléchargé');
  return [...new Uint8Array(await file.arrayBuffer())];
}
function nativeWrite(): { path: string; data: string } {
  const call = vi.mocked(Filesystem.writeFile).mock.lastCall?.[0];
  if (!call || typeof call.data !== 'string') throw new Error('Aucune écriture native');
  return { path: call.path, data: call.data };
}
const utf8 = (text: string) => [...new TextEncoder().encode(text)];

describe('même fichier sur le web et dans l’app native (US52)', () => {
  const downloads = captureDownloads();

  it('JSON : même nom, mêmes octets, relisible par l’import', async () => {
    await exportAllAsJson(NOW, saveFileWeb);
    await exportAllAsJson(NOW, saveFileNative);
    const native = nativeWrite();

    expect(native.path).toBe('journal-muscu-2026-12-15.json');
    expect(downloads.names()).toEqual([native.path]);
    expect(utf8(native.data)).toEqual(await bytesOf(downloads.files()[0]));
    expect(parseImportText(native.data).ok).toBe(true);
  });

  it('CSV : même nom, mêmes octets, marque UTF-8 comprise', async () => {
    await exportHistoryAsCsv(NOW, saveFileWeb);
    await exportHistoryAsCsv(NOW, saveFileNative);
    const native = nativeWrite();

    expect(native.path).toBe('journal-muscu-historique-2026-12-15.csv');
    expect(downloads.names()).toEqual([native.path]);
    expect(utf8(native.data)).toEqual(await bytesOf(downloads.files()[0]));
    expect(utf8(native.data).slice(0, 3)).toEqual([0xef, 0xbb, 0xbf]);
  });

  it('un export enregistré dans Documents compte comme une sauvegarde', async () => {
    expect(await exportAllAsJson(NOW, saveFileNative)).toBe('enregistre');
    expect((await getSettings()).lastExportAt).toBe(NOW.toISOString());
  });
});
