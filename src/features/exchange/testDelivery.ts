import { vi } from 'vitest';

/** Doublures de test pour la livraison des fichiers : jsdom n'a ni partage ni adresses de Blob. */

/** À appeler dans un `describe` : retient les fichiers « téléchargés » pendant chaque test. */
export function captureDownloads() {
  let files: Blob[] = [];
  let names: string[] = [];
  beforeEach(() => {
    files = [];
    names = [];
    URL.createObjectURL = (blob: Blob) => {
      files.push(blob);
      return 'blob:test';
    };
    URL.revokeObjectURL = () => undefined;
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (
      this: HTMLAnchorElement,
    ) {
      names.push(this.download);
    });
  });
  afterEach(() => {
    vi.restoreAllMocks();
    Reflect.deleteProperty(navigator, 'canShare');
    Reflect.deleteProperty(navigator, 'share');
  });
  return { names: () => names, files: () => files };
}

export function stubShare(share: (data?: ShareData) => Promise<void>) {
  const mock = vi.fn(share);
  Object.defineProperty(navigator, 'canShare', { configurable: true, value: () => true });
  Object.defineProperty(navigator, 'share', { configurable: true, value: mock });
  return mock;
}
