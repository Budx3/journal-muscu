import { copyText } from './copyText';

/** Remplace navigator.clipboard et document.execCommand le temps d'un test. */
function stub(
  clipboard: Partial<Clipboard> | undefined,
  execCommand: (command: string) => boolean,
) {
  Object.defineProperty(navigator, 'clipboard', { value: clipboard, configurable: true });
  Object.defineProperty(document, 'execCommand', { value: vi.fn(execCommand), configurable: true });
  return document.execCommand as unknown as ReturnType<typeof vi.fn>;
}

afterEach(() => {
  Object.defineProperty(navigator, 'clipboard', { value: undefined, configurable: true });
});

describe('copyText (US41)', () => {
  it('page sécurisée : passe par navigator.clipboard', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    const execCommand = stub({ writeText }, () => true);
    await copyText('prompt');
    expect(writeText).toHaveBeenCalledWith('prompt');
    expect(execCommand).not.toHaveBeenCalled();
  });

  it('HTTP sur le réseau local (pas de navigator.clipboard) : copie par sélection', async () => {
    const button = document.createElement('button');
    document.body.append(button);
    button.focus();
    let selected = '';
    const execCommand = stub(undefined, (command) => {
      const area = document.activeElement as HTMLTextAreaElement;
      selected = area.value.slice(area.selectionStart, area.selectionEnd);
      return command === 'copy';
    });

    await copyText('prompt complet');

    expect(execCommand).toHaveBeenCalledWith('copy');
    expect(selected).toBe('prompt complet');
    expect(document.querySelector('textarea')).toBeNull();
    expect(document.activeElement).toBe(button);
    button.remove();
  });

  it('navigator.clipboard refuse : se replie sur la copie par sélection', async () => {
    const writeText = vi.fn().mockRejectedValue(new DOMException('Refus', 'NotAllowedError'));
    const execCommand = stub({ writeText }, () => true);
    await copyText('prompt');
    expect(execCommand).toHaveBeenCalledWith('copy');
  });

  it('aucune méthode ne marche : lève une erreur', async () => {
    stub(undefined, () => false);
    await expect(copyText('prompt')).rejects.toThrow('Copie impossible');
  });
});
