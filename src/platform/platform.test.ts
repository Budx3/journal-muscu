import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { selectRestAlarm, selectSaveFile } from './index';
import { saveFileNative } from './nativeFiles';
import { saveFileWeb } from './webFiles';
import { createNativeRestAlarm } from './nativeRestAlarm';
import type { RestAlarm } from './restAlarm';
import { REST_END_VIBRATION, createWebRestAlarm } from './webRestAlarm';

describe('sélection de la plateforme (US50)', () => {
  it('web dans un navigateur', () => {
    expect(selectRestAlarm(false).kind).toBe('web');
  });

  it("native dans l'app Android", () => {
    expect(selectRestAlarm(true).kind).toBe('native');
  });
});

describe('implémentation web (US50)', () => {
  it('retient le repos reçu : start, adjust puis cancel', () => {
    const alarm = createWebRestAlarm();
    expect(alarm.getState()).toBeNull();
    alarm.start(1_000_000, 'Squat · série 2');
    expect(alarm.getState()).toEqual({ endAt: 1_000_000, label: 'Squat · série 2' });
    alarm.adjust(1_015_000);
    expect(alarm.getState()).toEqual({ endAt: 1_015_000, label: 'Squat · série 2' });
    alarm.cancel();
    expect(alarm.getState()).toBeNull();
  });

  it('adjust sans repos en cours ne crée rien', () => {
    const alarm = createWebRestAlarm();
    alarm.adjust(1_000_000);
    expect(alarm.getState()).toBeNull();
  });

  it('ring fait vibrer, et une vibration refusée ne casse rien', () => {
    const vibrate = vi.fn();
    Object.defineProperty(navigator, 'vibrate', { value: vibrate, configurable: true });
    createWebRestAlarm().ring();
    expect(vibrate).toHaveBeenCalledWith(REST_END_VIBRATION);
    Object.defineProperty(navigator, 'vibrate', {
      value: () => {
        throw new Error('refusé');
      },
      configurable: true,
    });
    expect(() => createWebRestAlarm().ring()).not.toThrow();
  });
});

describe('implémentation native (US50)', () => {
  it('délègue tout au web en attendant le lot C', () => {
    const web: RestAlarm = {
      kind: 'web',
      start: vi.fn(),
      adjust: vi.fn(),
      cancel: vi.fn(),
      getState: vi.fn(() => ({ endAt: 5, label: 'x' })),
      ring: vi.fn(),
      keepAwake: vi.fn(),
    };
    const native = createNativeRestAlarm(web);
    native.start(1, 'a');
    native.adjust(2);
    native.cancel();
    native.ring();
    native.keepAwake(true);
    expect(web.start).toHaveBeenCalledWith(1, 'a');
    expect(web.adjust).toHaveBeenCalledWith(2);
    expect(web.cancel).toHaveBeenCalledOnce();
    expect(web.ring).toHaveBeenCalledOnce();
    expect(web.keepAwake).toHaveBeenCalledWith(true);
    expect(native.getState()).toEqual({ endAt: 5, label: 'x' });
  });
});

/** Fichiers source de `dir`, récursivement. */
function sourceFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return sourceFiles(path);
    return /\.(ts|tsx)$/.test(name) && !/\.test\.tsx?$/.test(name) ? [path] : [];
  });
}

describe('enregistrement des fichiers selon la plateforme (US52)', () => {
  it('web dans un navigateur, Documents et partage natif dans l’app Android', () => {
    expect(selectSaveFile(false)).toBe(saveFileWeb);
    expect(selectSaveFile(true)).toBe(saveFileNative);
  });
});

describe('frontière de la couche plateforme (US50)', () => {
  it('aucun appel direct à navigator.vibrate ni navigator.wakeLock hors de src/platform', () => {
    const src = join(process.cwd(), 'src');
    const offenders = sourceFiles(src)
      .filter((path) => !relative(src, path).startsWith(`platform${sep}`))
      .filter((path) => /navigator\s*\.\s*(vibrate|wakeLock)/.test(readFileSync(path, 'utf-8')))
      .map((path) => relative(src, path));
    expect(offenders).toEqual([]);
  });

  it('aucun import de Capacitor hors de src/platform (US52)', () => {
    const src = join(process.cwd(), 'src');
    const offenders = sourceFiles(src)
      .filter((path) => !relative(src, path).startsWith(`platform${sep}`))
      .filter((path) => /from\s+['"]@capacitor\//.test(readFileSync(path, 'utf-8')))
      .map((path) => relative(src, path));
    expect(offenders).toEqual([]);
  });
});

describe("permissions de l'app Android (US50)", () => {
  it('déclare la vibration, sinon la WebView ignore navigator.vibrate', () => {
    const manifest = readFileSync(
      join(process.cwd(), 'android', 'app', 'src', 'main', 'AndroidManifest.xml'),
      'utf-8',
    );
    expect(manifest).toContain('<uses-permission android:name="android.permission.VIBRATE" />');
  });
});

describe('aucune permission de stockage large (US52)', () => {
  /** Manifeste de l'app et ceux des plugins Capacitor, fusionnés dans l'APK. */
  function manifests(): string[] {
    const plugins = join(process.cwd(), 'node_modules', '@capacitor');
    const pluginManifests = readdirSync(plugins)
      .map((name) => join(plugins, name, 'android', 'src', 'main', 'AndroidManifest.xml'))
      .filter((path) => existsSync(path));
    return [
      join(process.cwd(), 'android', 'app', 'src', 'main', 'AndroidManifest.xml'),
      ...pluginManifests,
    ];
  }

  it('ni accès à tous les fichiers, ni lecture ou écriture du stockage partagé', () => {
    const storage =
      /android\.permission\.(MANAGE_EXTERNAL_STORAGE|READ_EXTERNAL_STORAGE|WRITE_EXTERNAL_STORAGE|READ_MEDIA_\w+)/;
    const offenders = manifests().filter((path) => storage.test(readFileSync(path, 'utf-8')));
    expect(manifests().length).toBeGreaterThan(1);
    expect(offenders).toEqual([]);
  });
});
